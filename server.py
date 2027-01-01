#!/usr/bin/env python3
"""
Our Cozy Flat — Lightweight Zero-Dependency Static + Real-Time 2-Player Sync Server
Runs with standard Python 3 only (`python3 server.py`).

Features:
- Serves the webgame static files cleanly on LAN & localhost
- Real-time Server-Sent Events (/api/events?room=...&client=...) for instant partner sync
- Shared persistent room state (/api/state?room=...) saved in ./rooms_data/
- Presence heartbeats so both partners see when the other is online together!
"""

import json
import os
import queue
import re
import socket
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

PORT = int(os.environ.get("PORT", "8765"))
HOST = os.environ.get("HOST", "0.0.0.0")
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOMS_DIR = os.path.join(BASE_DIR, "rooms_data")
os.makedirs(ROOMS_DIR, exist_ok=True)

ROOM_RE = re.compile(r"^[A-Za-z0-9_-]{2,36}$")

# Thread-safe room registry: room_id -> { client_id: { "queue": Queue, "role": str, "name": str, "ts": float } }
rooms_lock = threading.Lock()
rooms_clients = {}
rooms_state = {}


def sanitize_room(room_id):
    if not room_id:
        return None
    cleaned = room_id.strip()
    if not ROOM_RE.match(cleaned):
        return None
    return cleaned.lower()


def room_file(room_id):
    return os.path.join(ROOMS_DIR, f"{room_id}.json")


def load_room_state(room_id):
    if room_id in rooms_state:
        return rooms_state[room_id]
    path = room_file(room_id)
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
                rooms_state[room_id] = data
                return data
        except Exception:
            pass
    return None


def save_room_state(room_id, state):
    rooms_state[room_id] = state
    try:
        with open(room_file(room_id), "w", encoding="utf-8") as f:
            json.dump(state, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


def get_presence(room_id):
    clients = rooms_clients.get(room_id, {})
    return [
        {"clientId": cid, "role": info.get("role", "him"), "name": info.get("name", "")}
        for cid, info in clients.items()
    ]


def broadcast(room_id, payload, exclude_client=None):
    with rooms_lock:
        clients = dict(rooms_clients.get(room_id, {}))
    msg = f"data: {json.dumps(payload, ensure_ascii=False)}\n\n".encode("utf-8")
    for cid, info in clients.items():
        if exclude_client and cid == exclude_client:
            continue
        try:
            info["queue"].put_nowait(msg)
        except queue.Full:
            pass


class CozyFlatHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        # Prevent stale JS/CSS caching on mobile phones when game updates roll out
        if self.path.endswith((".html", ".css", ".js")) or "?" in self.path or self.path == "/":
            self.send_header("Cache-Control", "no-cache, must-revalidate")
        super().end_headers()

    def log_message(self, format, *args):
        # Keep logs clean and readable
        pass

    def _send_json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json({"ok": True, "mode": "python-sse", "lanIp": get_lan_ip(), "port": PORT})
            return

        if parsed.path == "/api/state":
            qs = parse_qs(parsed.query)
            room_id = sanitize_room((qs.get("room") or [""])[0])
            if not room_id:
                self._send_json({"error": "Invalid room code"}, 400)
                return
            with rooms_lock:
                st = load_room_state(room_id)
                pres = get_presence(room_id)
            self._send_json({"room": room_id, "state": st, "presence": pres})
            return

        if parsed.path == "/api/events":
            qs = parse_qs(parsed.query)
            room_id = sanitize_room((qs.get("room") or [""])[0])
            client_id = ((qs.get("client") or [""])[0]).strip()[:48]
            role = ((qs.get("role") or ["him"])[0]).strip()[:12]
            name = ((qs.get("name") or [""])[0]).strip()[:32]
            if not room_id or not client_id:
                self._send_json({"error": "Missing room or client"}, 400)
                return

            q = queue.Queue(maxsize=64)
            with rooms_lock:
                rooms_clients.setdefault(room_id, {})[client_id] = {
                    "queue": q,
                    "role": role,
                    "name": name,
                    "ts": time.time(),
                }
                pres = get_presence(room_id)
                st = load_room_state(room_id)

            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "keep-alive")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()

            try:
                # Send initial hello + current room state + presence
                init_msg = {
                    "type": "welcome",
                    "room": room_id,
                    "presence": pres,
                    "state": st,
                }
                self.wfile.write(f"data: {json.dumps(init_msg, ensure_ascii=False)}\n\n".encode("utf-8"))
                self.wfile.flush()

                # Notify partner that we joined!
                broadcast(
                    room_id,
                    {"type": "presence", "presence": pres, "joined": {"clientId": client_id, "role": role, "name": name}},
                    exclude_client=client_id,
                )

                while True:
                    try:
                        chunk = q.get(timeout=18.0)
                        self.wfile.write(chunk)
                        self.wfile.flush()
                    except queue.Empty:
                        # Keep-alive comment ping
                        self.wfile.write(b": ping\n\n")
                        self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError, OSError):
                pass
            finally:
                with rooms_lock:
                    room_map = rooms_clients.get(room_id)
                    if room_map and client_id in room_map:
                        del room_map[client_id]
                        if not room_map:
                            del rooms_clients[room_id]
                    pres_after = get_presence(room_id)
                broadcast(room_id, {"type": "presence", "presence": pres_after})
            return

        # Block direct browsing of rooms_data/
        if parsed.path.startswith("/rooms_data"):
            self.send_error(403)
            return

        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/send":
            self.send_error(404)
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(min(length, 131072))
            body = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json({"error": "Invalid JSON"}, 400)
            return

        room_id = sanitize_room(body.get("room"))
        client_id = str(body.get("clientId", ""))[:48]
        event = body.get("event")
        state = body.get("state")

        if not room_id or not client_id:
            self._send_json({"error": "Missing room or clientId"}, 400)
            return

        if isinstance(state, dict):
            with rooms_lock:
                save_room_state(room_id, state)

        if isinstance(event, dict):
            event["fromClient"] = client_id
            event["serverTs"] = time.time()
            broadcast(room_id, event, exclude_client=client_id)

        self._send_json({"ok": True})


def get_lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        if ip and not ip.startswith("127."):
            return ip
    except Exception:
        pass
    # Fallback on macOS / local interfaces without external UDP
    import subprocess
    for iface in ("en0", "en1"):
        try:
            out = subprocess.check_output(["ipconfig", "getifaddr", iface], stderr=subprocess.DEVNULL, text=True).strip()
            if out and not out.startswith("127."):
                return out
        except Exception:
            pass
    return "127.0.0.1"


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), CozyFlatHandler)
    lan_ip = get_lan_ip()
    print(f"Our Cozy Flat Sync Server running!")
    print(f"  Local:   http://127.0.0.1:{PORT}/")
    print(f"  Wi-Fi:   http://{lan_ip}:{PORT}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down gently...")
        server.server_close()
