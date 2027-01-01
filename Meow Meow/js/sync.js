// Hybrid Real-Time 2-Player Couple Sync Client!
// Automatically uses the best available live transport:
// 1. Server-Sent Events (/api/events + /api/send) when hosted via server.py (Wi-Fi / Tunnel / Cloud Python)
// 2. PeerJS WebRTC P2P + BroadcastChannel when hosted on static HTTPS web hosts (Netlify Drop / Vercel / GitHub Pages / Cloudflare Pages)!

const ROOM_STORAGE_KEY = 'our_cozy_flat_room_v1';

function randomCode() {
  const words = ['MEOW', 'COZY', 'LOVE', 'HUGS', 'KISS', 'STAR', 'HOME'];
  const w = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(1000 + Math.random() * 9000);
  return `${w}-${n}`;
}

function makeClientId() {
  return `c_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

// URL-safe UTF-8 base64 helpers so nicknames & love letters travel cleanly inside the invite link!
export function encodeNotePayload(obj) {
  try {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch (_) {
    return '';
  }
}

export function decodeNotePayload(str) {
  try {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64 + '==='.slice((b64.length + 3) % 4);
    const bin = atob(pad);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (_) {
    return null;
  }
}

export class CoupleSyncClient {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.clientId = makeClientId();
    this.room = '';
    this.role = 'him'; // 'him' | 'her'
    this.mode = 'offline'; // 'python-sse' | 'p2p-webrtc' | 'local-tab' | 'offline'
    this.partnerOnline = false;
    this.partnerCount = 0;
    this.lanUrl = '';
    this.serverAvailable = false;

    this._sse = null;
    this._bc = null;
    this._peer = null;
    this._conn = null;
    this._peerRetryTimer = null;
    this._reconnectTimer = null;

    this._initRoomFromUrlOrStorage();
  }

  _initRoomFromUrlOrStorage() {
    const params = new URLSearchParams(window.location.search);
    const urlRoom = (params.get('room') || '').trim();
    const urlRole = (params.get('as') || '').trim().toLowerCase();
    const urlNote = params.get('note') || '';

    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(ROOM_STORAGE_KEY) || '{}');
    } catch (_) {}

    this.room = (urlRoom || saved.room || randomCode()).toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 28) || randomCode();
    this.role = (urlRole === 'her' || urlRole === 'him') ? urlRole : (saved.role || 'him');
    this.incomingProfile = urlNote ? decodeNotePayload(urlNote) : null;
    this.joinedViaInvite = Boolean(urlRoom);

    this._persistRoom();
  }

  _persistRoom() {
    try {
      localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify({ room: this.room, role: this.role }));
    } catch (_) {}
  }

  getShareUrl(profile, targetRole = null) {
    const base = `${window.location.origin}${window.location.pathname}`;
    const partnerRole = targetRole || (this.role === 'him' ? 'her' : 'him');
    const url = new URL(base);
    url.searchParams.set('room', this.room);
    url.searchParams.set('as', partnerRole);
    if (profile) {
      const encoded = encodeNotePayload({
        herName: profile.herName,
        himName: profile.himName,
        loveNote: profile.loveNote,
        secretNote: profile.secretNote
      });
      if (encoded) url.searchParams.set('note', encoded);
    }
    return url.toString();
  }

  getLanShareUrl(profile, targetRole = null) {
    if (!this.lanUrl) return '';
    const full = new URL(this.getShareUrl(profile, targetRole));
    const lan = new URL(this.lanUrl);
    full.protocol = lan.protocol;
    full.host = lan.host;
    return full.toString();
  }

  async connect(profile, initialStateFn) {
    this._profile = profile;
    this._getState = initialStateFn;
    this.disconnect();

    // Always enable same-browser BroadcastChannel for instant zero-latency local sync
    this._setupBroadcastChannel();

    // 1. Probe if our lightweight Python SSE sync server is active!
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (res.ok) {
        const info = await res.json();
        if (info && info.ok) {
          this.serverAvailable = true;
          this.mode = 'python-sse';
          if (info.lanIp && info.lanIp !== '127.0.0.1') {
            this.lanUrl = `http://${info.lanIp}:${info.port || location.port || 8765}/`;
          }
          this._connectSSE();
          this._emitStatus();
          return;
        }
      }
    } catch (_) {
      // Static web host (Netlify / Vercel / GitHub Pages / Cloudflare) — use PeerJS P2P!
    }

    // 2. Fallback for static HTTPS hosting: WebRTC P2P via PeerJS!
    this.serverAvailable = false;
    this._connectPeerJS();
  }

  setRoomAndRole(roomCode, role, profile, initialStateFn) {
    const clean = (roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 28);
    if (clean.length >= 2) this.room = clean;
    if (role === 'him' || role === 'her') this.role = role;
    this._persistRoom();

    // Keep browser URL cleanly synced with room code (without reloading)
    const url = new URL(window.location.href);
    url.searchParams.set('room', this.room);
    url.searchParams.set('as', this.role);
    window.history.replaceState({}, '', url.toString());

    this.connect(profile, initialStateFn);
  }

  disconnect() {
    if (this._sse) {
      this._sse.close();
      this._sse = null;
    }
    if (this._bc) {
      this._bc.close();
      this._bc = null;
    }
    if (this._conn) {
      try { this._conn.close(); } catch (_) {}
      this._conn = null;
    }
    if (this._peer) {
      try { this._peer.destroy(); } catch (_) {}
      this._peer = null;
    }
    clearTimeout(this._peerRetryTimer);
    clearTimeout(this._reconnectTimer);
    this.partnerOnline = false;
    this.partnerCount = 0;
  }

  _setupBroadcastChannel() {
    if (typeof BroadcastChannel === 'undefined') return;
    this._bc = new BroadcastChannel(`cozy_flat_room_${this.room.toLowerCase()}`);
    this._bc.onmessage = (ev) => {
      const data = ev.data;
      if (!data || data.fromClient === this.clientId) return;
      if (data.type === 'bc_ping') {
        this.partnerOnline = true;
        this._emitStatus();
        this._bc.postMessage({ type: 'bc_pong', fromClient: this.clientId, role: this.role, state: this._getState ? this._getState() : null });
        return;
      }
      if (data.type === 'bc_pong') {
        this.partnerOnline = true;
        this._emitStatus();
        if (data.state && this.callbacks.onRemoteState) this.callbacks.onRemoteState(data.state);
        return;
      }
      this._handleIncoming(data);
    };
    this._bc.postMessage({ type: 'bc_ping', fromClient: this.clientId, role: this.role });
  }

  _connectSSE() {
    const name = this._profile ? (this.role === 'her' ? this._profile.herName : this._profile.himName) : '';
    const url = `/api/events?room=${encodeURIComponent(this.room)}&client=${encodeURIComponent(this.clientId)}&role=${encodeURIComponent(this.role)}&name=${encodeURIComponent(name)}`;
    const es = new EventSource(url);
    this._sse = es;

    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'welcome') {
          this._updatePresenceList(msg.presence || []);
          if (msg.state && this.callbacks.onRemoteState) {
            this.callbacks.onRemoteState(msg.state);
          } else if (this._getState) {
            // Seed brand-new room with our current state!
            this.sendEvent({ type: 'state_sync' }, this._getState());
          }
          return;
        }
        if (msg.type === 'presence') {
          this._updatePresenceList(msg.presence || []);
          if (msg.joined && this.callbacks.onPartnerJoined) {
            this.callbacks.onPartnerJoined(msg.joined);
          }
          return;
        }
        this._handleIncoming(msg);
      } catch (_) {}
    };

    es.onerror = () => {
      if (this._sse === es) {
        es.close();
        this._sse = null;
        clearTimeout(this._reconnectTimer);
        this._reconnectTimer = setTimeout(() => this._connectSSE(), 3000);
      }
    };
  }

  _updatePresenceList(list) {
    const others = list.filter((p) => p.clientId !== this.clientId);
    this.partnerCount = others.length;
    this.partnerOnline = others.length > 0;
    this._emitStatus();
  }

  // Static-host WebRTC PeerJS connection (zero backend server needed on Netlify / Vercel / GitHub Pages!)
  async _connectPeerJS() {
    this.mode = 'p2p-webrtc';
    this._emitStatus();
    try {
      if (!window.Peer) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
          s.async = true;
          s.onload = resolve;
          s.onerror = reject;
          document.head.appendChild(s);
        });
      }
    } catch (_) {
      this.mode = 'local-tab';
      this._emitStatus();
      return;
    }

    const safeRoom = this.room.toLowerCase().replace(/[^a-z0-9]/g, '');
    const myPeerId = `cozyflat-${safeRoom}-${this.role}`;
    const partnerRole = this.role === 'him' ? 'her' : 'him';
    const partnerPeerId = `cozyflat-${safeRoom}-${partnerRole}`;

    const attachConn = (conn) => {
      this._conn = conn;
      conn.on('open', () => {
        this.partnerOnline = true;
        this.partnerCount = 1;
        this._emitStatus();
        if (this.callbacks.onPartnerJoined) {
          this.callbacks.onPartnerJoined({ role: partnerRole });
        }
        // Share state on handshake!
        if (this._getState) {
          conn.send({ type: 'state_sync', fromClient: this.clientId, role: this.role, state: this._getState() });
        }
      });
      conn.on('data', (data) => {
        if (!data || data.fromClient === this.clientId) return;
        if (data.type === 'state_sync' && data.state && this.callbacks.onRemoteState) {
          this.callbacks.onRemoteState(data.state);
          return;
        }
        this._handleIncoming(data);
      });
      conn.on('close', () => {
        if (this._conn === conn) {
          this._conn = null;
          this.partnerOnline = false;
          this.partnerCount = 0;
          this._emitStatus();
          this._schedulePeerDial(partnerPeerId);
        }
      });
    };

    try {
      const peer = new window.Peer(myPeerId, { debug: 0 });
      this._peer = peer;

      peer.on('open', () => {
        this._emitStatus();
        this._schedulePeerDial(partnerPeerId, 400);
      });
      peer.on('connection', (conn) => {
        attachConn(conn);
      });
      peer.on('error', () => {
        if (!this.partnerOnline) {
          this._schedulePeerDial(partnerPeerId, 4500);
        }
      });

      this._attachConnFn = attachConn;
    } catch (_) {
      this.mode = 'local-tab';
      this._emitStatus();
    }
  }

  _schedulePeerDial(partnerPeerId, delay = 3800) {
    clearTimeout(this._peerRetryTimer);
    this._peerRetryTimer = setTimeout(() => {
      if (!this._peer || this._peer.destroyed || this.partnerOnline) return;
      try {
        const conn = this._peer.connect(partnerPeerId, { reliable: true });
        if (conn && this._attachConnFn) this._attachConnFn(conn);
      } catch (_) {}
      if (!this.partnerOnline) this._schedulePeerDial(partnerPeerId, 5000);
    }, delay);
  }

  _handleIncoming(msg) {
    if (!msg || msg.fromClient === this.clientId) return;
    if (msg.state && this.callbacks.onRemoteState) {
      this.callbacks.onRemoteState(msg.state);
    }
    if (this.callbacks.onRemoteEvent) {
      this.callbacks.onRemoteEvent(msg);
    }
  }

  _emitStatus() {
    if (this.callbacks.onStatusChange) {
      this.callbacks.onStatusChange({
        room: this.room,
        role: this.role,
        mode: this.mode,
        partnerOnline: this.partnerOnline,
        partnerCount: this.partnerCount,
        lanUrl: this.lanUrl
      });
    }
  }

  sendEvent(event, fullState = null) {
    const payload = {
      ...event,
      fromClient: this.clientId,
      role: this.role,
      state: fullState || undefined
    };

    // 1. Python SSE server POST
    if (this.mode === 'python-sse') {
      fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: this.room,
          clientId: this.clientId,
          event: payload,
          state: fullState
        })
      }).catch(() => {});
    }

    // 2. PeerJS WebRTC direct pipe
    if (this._conn && this._conn.open) {
      try {
        this._conn.send(payload);
      } catch (_) {}
    }

    // 3. Same-browser BroadcastChannel (only when not already relayed by server to avoid double events)
    if (this._bc && this.mode !== 'python-sse') {
      try {
        this._bc.postMessage(payload);
      } catch (_) {}
    }
  }
}
