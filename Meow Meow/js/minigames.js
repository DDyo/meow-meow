// Full-Screen Super Mario Party–Inspired Couple Mini-Games Arcade!
// 1. 🧸 Plushie Claw Rescue (Skill Claw Machine)
// 2. 🥞 Sizzling Pancake Stacker (Physics Wobble Catch & Stack)
// 3. 🎵 Heartbeat Rhythm Dance (3-Lane Synchronized Beat Showcase)
// 4. 📸 Couple Photo Rush! (5-Round Moving Viewfinder Pose Snap)

import { clamp, drawHeart, roundRectPath } from './iso.js?v=mobile5';
import { drawChibiCharacter } from './characters.js?v=mobile5';
import {
  RHYTHM_SONGS,
  RHYTHM_DIFFICULTIES,
  RHYTHM_SONG_MAP,
  RHYTHM_DIFF_MAP,
  buildRhythmTrack,
  RhythmMusicPlayer
} from './music.js?v=mobile5';

export { RHYTHM_SONGS, RHYTHM_DIFFICULTIES };

export const MINIGAMES = [
  {
    id: 'claw',
    title: 'Plushie Claw Rescue',
    shortLabel: 'Claw Machine',
    emoji: '🧸',
    furniture: 'claw',
    rule: 'Aim dead-center over the dolls! Off-center grabs lose grip & slip—tap fast while lifting to hold tight!',
    controlsHint: 'Aim: Mouse / ← →  •  Drop / Hold Tight: Click / Space',
    touchHint: 'Aim dead-center • Tap DROP! Tap fast if it slips!'
  },
  {
    id: 'pancake',
    title: 'Sizzling Pancake Stacker',
    shortLabel: 'Pancake Stack',
    emoji: '🥞',
    furniture: 'kitchen',
    rule: 'Catch falling pancakes & strawberries on her plate! Balance the wobbly stack & dodge burnt coals!',
    controlsHint: 'Move Plate: Mouse / ← →',
    touchHint: 'Slide thumb on bottom pad (or screen) to catch!'
  },
  {
    id: 'rhythm',
    title: 'Heartbeat Rhythm Dance',
    shortLabel: 'Rhythm Dance',
    emoji: '🎵',
    furniture: 'tv',
    rule: 'Hit the falling beats inside the glowing rings with A / S / D or tap the 3 dance pads!',
    controlsHint: 'Tap Pads or Press: A / S / D  (← ↓ →)',
    touchHint: 'Tap the 3 big glowing pads on the beat!'
  },
  {
    id: 'photo',
    title: 'Couple Photo Rush!',
    shortLabel: 'Photo Rush',
    emoji: '📸',
    furniture: 'tripod',
    rule: 'Move the couple inside the drifting Polaroid frame before the shutter snaps! Hit STRIKE POSE for bonus!',
    controlsHint: 'Move: Mouse / WASD  •  Pose: Click / Space',
    touchHint: 'Drag finger to move couple • Tap STRIKE POSE!'
  }
];

export const MINIGAME_MAP = Object.fromEntries(MINIGAMES.map((m) => [m.id, m]));

// Lightweight screen-space camera adapter so we can draw our exact chibi characters on any full-screen mini-game stage!
function makeStageCam(scale = 1.35) {
  return {
    scale,
    toScreen(x, y, _z = 0) {
      return { x, y };
    },
    s(v) {
      return v * scale;
    }
  };
}

export class PartyMiniGameManager {
  constructor(canvas, audio, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.callbacks = callbacks;

    this.active = false;
    this.gameId = null;
    this.phase = 'idle'; // 'countdown' | 'playing' | 'results'
    this.countdownTimer = 0;
    this.lastCountNum = 4;

    this.w = 900;
    this.h = 620;
    this.timeSec = 0;
    this.timeLeft = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.shake = 0;

    this.popups = [];
    this.particles = [];
    this.keys = {};
    this.pointer = { x: 450, y: 310, active: false, isTouch: false };
    this.touchMoveDir = 0; // -1 | 0 | 1 for Claw Machine mobile ◀ / ▶ buttons
    this.state = {};

    // Preload custom cozy game-art doll sprites (background-removed transparent PNGs!)
    this.dollSprites = {
      stitch: new Image(),
      cinnamoroll: new Image()
    };
    this.dollSprites.stitch.src = 'assets/doll-stitch.png';
    this.dollSprites.cinnamoroll.src = 'assets/doll-cinnamoroll.png';

    // Real beat-locked multi-track Web Audio song player for Heartbeat Rhythm Dance!
    this.musicPlayer = new RhythmMusicPlayer(audio);
    this.rhythmConfig = { songId: 'jpop', diffId: 'normal' };

    this._raf = null;
    this._lastTs = 0;
    this._bindInputs();
  }

  previewRhythmSong(songId) {
    this.musicPlayer.previewSong(songId);
  }

  setRhythmConfig(songId, diffId) {
    if (RHYTHM_SONG_MAP[songId]) this.rhythmConfig.songId = songId;
    if (RHYTHM_DIFF_MAP[diffId]) this.rhythmConfig.diffId = diffId;
  }

  setMoveDir(dir) {
    this.touchMoveDir = dir;
    if (dir !== 0) this.pointer.active = false;
  }

  setTouchNormX(normX) {
    this.pointer.x = clamp(normX, 0, 1) * this.w;
    this.pointer.active = true;
    this.pointer.isTouch = true;
  }

  _isCompact() {
    return this.w < 580;
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      const wasDown = Boolean(this.keys[e.code]);
      this.keys[e.code] = true;
      if (this.phase === 'playing') {
        if (this.gameId === 'claw' && !wasDown && (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown')) {
          e.preventDefault();
          this._clawDrop();
        } else if (this.gameId === 'rhythm' && !wasDown) {
          if (e.code === 'KeyA' || e.code === 'ArrowLeft') { e.preventDefault(); this._rhythmLaneDown(0); }
          if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'Space') { e.preventDefault(); this._rhythmLaneDown(1); }
          if (e.code === 'KeyD' || e.code === 'ArrowRight') { e.preventDefault(); this._rhythmLaneDown(2); }
        } else if (this.gameId === 'photo' && !wasDown && (e.code === 'Space' || e.code === 'Enter')) {
          e.preventDefault();
          this._photoStrikePose();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (this.active && this.phase === 'playing' && this.gameId === 'rhythm') {
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') this._rhythmLaneUp(0);
        if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'Space') this._rhythmLaneUp(1);
        if (e.code === 'KeyD' || e.code === 'ArrowRight') this._rhythmLaneUp(2);
      }
    });

    const updatePtr = (clientX, clientY, isTouch = false) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = clientX - rect.left;
      this.pointer.y = clientY - rect.top;
      this.pointer.active = true;
      this.pointer.isTouch = isTouch;
    };

    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.active) return;
      updatePtr(e.clientX, e.clientY, false);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.active || this.phase !== 'playing') return;
      updatePtr(e.clientX, e.clientY, false);
      this._handleCanvasTap(this.pointer.x, this.pointer.y);
    });

    // Mobile touch: distinguish smooth finger drag (aiming/moving!) from quick tap (dropping/posing),
    // and support multi-touch instant hits + hold release in Rhythm Dance!
    let tStart = { x: 0, y: 0, moved: 0 };
    const touchLaneMap = new Map();

    this.canvas.addEventListener('touchstart', (e) => {
      if (!this.active) return;
      e.preventDefault();
      if (this.gameId === 'rhythm' && this.phase === 'playing') {
        for (const touch of Array.from(e.changedTouches)) {
          updatePtr(touch.clientX, touch.clientY, true);
          const lane = this._closestRhythmLane(this.pointer.x);
          touchLaneMap.set(touch.identifier, lane);
          this._rhythmLaneDown(lane);
        }
        return;
      }
      if (e.touches[0]) {
        updatePtr(e.touches[0].clientX, e.touches[0].clientY, true);
        tStart = { x: this.pointer.x, y: this.pointer.y, moved: 0 };
      }
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      if (!this.active || !e.touches[0]) return;
      e.preventDefault();
      const prevX = this.pointer.x, prevY = this.pointer.y;
      updatePtr(e.touches[0].clientX, e.touches[0].clientY, true);
      tStart.moved += Math.hypot(this.pointer.x - prevX, this.pointer.y - prevY);
    }, { passive: false });

    this.canvas.addEventListener('touchend', (e) => {
      if (this.active && this.gameId === 'rhythm') {
        for (const touch of Array.from(e.changedTouches)) {
          const lane = touchLaneMap.get(touch.identifier);
          if (lane !== undefined) {
            this._rhythmLaneUp(lane);
            touchLaneMap.delete(touch.identifier);
          }
        }
        return;
      }
      if (!this.active || this.phase !== 'playing') return;
      if ((this.gameId === 'claw' || this.gameId === 'photo') && tStart.moved < 14) {
        this._handleCanvasTap(this.pointer.x, this.pointer.y);
      }
    }, { passive: true });

    this.canvas.addEventListener('mouseup', () => {
      if (this.active && this.gameId === 'rhythm' && this.state && this.state.laneHeld) {
        for (let i = 0; i < 3; i++) {
          if (this.state.laneHeld[i]) this._rhythmLaneUp(i);
        }
      }
    });
  }

  _closestRhythmLane(px) {
    const lanes = this._getRhythmLanes();
    let best = 0, bestDist = Infinity;
    lanes.forEach((lx, i) => {
      const d = Math.abs(px - lx);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    return best;
  }

  _handleCanvasTap(px, py) {
    if (this.gameId === 'claw') {
      this._clawDrop();
    } else if (this.gameId === 'rhythm') {
      this._rhythmLaneDown(this._closestRhythmLane(px));
    } else if (this.gameId === 'photo') {
      this._photoStrikePose();
    }
  }

  // Triggered by on-screen action buttons in the party HUD!
  triggerPrimaryAction(laneIdx = null) {
    if (!this.active || this.phase !== 'playing') return;
    if (this.gameId === 'claw') this._clawDrop();
    else if (this.gameId === 'rhythm' && laneIdx !== null) this._rhythmLaneDown(laneIdx);
    else if (this.gameId === 'photo') this._photoStrikePose();
  }

  releaseLaneAction(laneIdx) {
    if (!this.active || this.gameId !== 'rhythm') return;
    this._rhythmLaneUp(laneIdx);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.w = Math.max(320, Math.round(rect.width));
    this.h = Math.max(320, Math.round(rect.height));
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start(gameId, opts = {}) {
    const def = MINIGAME_MAP[gameId];
    if (!def) return;
    this.musicPlayer.stop();
    if (gameId === 'rhythm') {
      this.setRhythmConfig(opts.songId || this.rhythmConfig.songId, opts.diffId || this.rhythmConfig.diffId);
    }
    this.active = true;
    this.gameId = gameId;
    // Rhythm Dance has its own musical 4-beat count-in synced directly to the song's BPM!
    this.phase = gameId === 'rhythm' ? 'playing' : 'countdown';
    this.countdownTimer = gameId === 'rhythm' ? 0 : 2.6;
    this.lastCountNum = 4;
    this.timeSec = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.shake = 0;
    this.popups = [];
    this.particles = [];
    this.pointer.active = false;

    this.resize();
    this.pointer.x = this.w * 0.5;
    this.pointer.y = this.h * 0.55;

    if (gameId === 'claw') this._initClaw();
    else if (gameId === 'pancake') this._initPancake();
    else if (gameId === 'rhythm') this._initRhythm();
    else if (gameId === 'photo') this._initPhoto();

    if (this.callbacks.onStart) this.callbacks.onStart(def, gameId === 'rhythm' ? this.state.track : null);

    this._lastTs = performance.now();
    cancelAnimationFrame(this._raf);
    const tick = (ts) => {
      if (!this.active) return;
      const dt = Math.min((ts - this._lastTs) / 1000, 0.05);
      this._lastTs = ts;
      this._step(dt);
      this._render();
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  stop() {
    this.active = false;
    this.phase = 'idle';
    this.musicPlayer.stop();
    cancelAnimationFrame(this._raf);
    this.keys = {};
  }

  _finishGame() {
    if (this.phase === 'results') return;
    this.phase = 'results';
    this.musicPlayer.stop();
    this.audio.playAction('victory');

    // Compute Mario Party–style Medal Rank & Flat Rewards!
    const s = this.score;
    let rank, medal, intimacyGain, coinGain;
    let rhythmMeta = null;

    if (this.gameId === 'rhythm' && this.state.judges) {
      const j = this.state.judges;
      const total = Math.max(1, j.perfect + j.great + j.good + j.miss);
      const acc = Math.round(((j.perfect + j.great * 0.72 + j.good * 0.4) / total) * 100);
      const diffMult = this.state.track ? this.state.track.diff.scoreMult : 1;
      const song = this.state.track.song;
      const diff = this.state.track.diff;
      rhythmMeta = {
        songLabel: `${song.emoji} ${song.title} • ${diff.emoji} ${diff.label}`,
        accuracy: acc,
        judges: { ...j },
        fullCombo: j.miss === 0 && total > 5
      };

      if (acc >= 92) {
        rank = rhythmMeta.fullCombo ? 'FULL COMBO SS!!' : 'S-RANK RHYTHM STARS!!';
        medal = '👑';
        intimacyGain = Math.round(22 * diffMult);
        coinGain = Math.round(58 * diffMult);
      } else if (acc >= 76) {
        rank = 'GOLD DANCERS!';
        medal = '🥇';
        intimacyGain = Math.round(17 * diffMult);
        coinGain = Math.round(44 * diffMult);
      } else if (acc >= 52) {
        rank = 'SILVER GROOVE!';
        medal = '🥈';
        intimacyGain = 14;
        coinGain = 34;
      } else {
        rank = 'COZY JAM!';
        medal = '🥉';
        intimacyGain = 10;
        coinGain = 24;
      }
    } else if (s >= 1400) {
      rank = 'S-RANK SUPERSTARS!!';
      medal = '👑';
      intimacyGain = 24;
      coinGain = 65;
    } else if (s >= 900) {
      rank = 'GOLD COUPLE!';
      medal = '🥇';
      intimacyGain = 18;
      coinGain = 48;
    } else if (s >= 480) {
      rank = 'SILVER SWEETHEARTS!';
      medal = '🥈';
      intimacyGain = 14;
      coinGain = 34;
    } else {
      rank = 'COZY TEAMWORK!';
      medal = '🥉';
      intimacyGain = 10;
      coinGain = 22;
    }

    const result = {
      gameId: this.gameId,
      title: MINIGAME_MAP[this.gameId].title,
      emoji: MINIGAME_MAP[this.gameId].emoji,
      score: Math.round(s),
      maxCombo: this.maxCombo,
      rank,
      medal,
      intimacyGain: Math.min(30, intimacyGain),
      coinGain,
      funGain: 35,
      rhythmMeta
    };

    if (this.callbacks.onFinish) this.callbacks.onFinish(result);
  }

  _addPopup(x, y, text, color = '#ff6d91', big = false) {
    const safeX = clamp(x, Math.min(130, this.w * 0.34), Math.max(this.w - 130, this.w * 0.66));
    this.popups.push({ x: safeX, y, text, color, big, age: 0, life: 1.05 });
  }

  _spawnBurst(x, y, count = 12, colors = ['#ff7597', '#ffd166', '#ffb8d1', '#9be7ff']) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const sp = 90 + Math.random() * 190;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 70,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        kind: i % 3 === 0 ? 'heart' : 'star',
        age: 0,
        life: 0.7 + Math.random() * 0.45
      });
    }
  }

  _step(dt) {
    this.timeSec += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);

    // Update popups & particles
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.age += dt;
      p.y -= 48 * dt;
      if (p.age >= p.life) this.popups.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
      if (pt.age >= pt.life) this.particles.splice(i, 1);
    }

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const num = Math.ceil(this.countdownTimer);
      if (num < this.lastCountNum && num > 0) {
        this.lastCountNum = num;
        this.audio.playAction('countdown');
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'playing';
        this.audio.playAction('go');
        this._addPopup(this.w * 0.5, this.h * 0.45, 'GO!! ✨', '#ff5d8f', true);
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (this.gameId === 'claw') this._stepClaw(dt);
    else if (this.gameId === 'pancake') this._stepPancake(dt);
    else if (this.gameId === 'rhythm') this._stepRhythm(dt);
    else if (this.gameId === 'photo') this._stepPhoto(dt);

    if (this.callbacks.onHUDTick) {
      this.callbacks.onHUDTick({
        score: Math.round(this.score),
        timeLeft: Math.max(0, Math.ceil(this.timeLeft)),
        combo: this.combo,
        extra: this.gameId === 'photo'
          ? `Shot ${Math.min(5, (this.state.round || 0) + 1)}/5`
          : this.gameId === 'pancake'
            ? `Stack: ${this.state.stack ? this.state.stack.length : 0}`
            : this.gameId === 'claw'
              ? `Caught: ${this.state.caughtCount || 0}`
              : `${this.combo >= 5 ? 'FEVER 🔥' : `Combo x${this.combo}`}`
      });
    }
  }

  // =========================================================================
  // MINI-GAME 1: 🧸 PLUSHIE CLAW RESCUE (Precision Grip + Slip Physics + Custom Dolls!)
  // =========================================================================
  _initClaw() {
    this.timeLeft = 35;
    const box = this._getClawBox();
    this.state = {
      clawX: box.x + box.w * 0.56,
      prevClawX: box.x + box.w * 0.56,
      clawY: box.topY,
      clawSwing: 0,
      clawSwingVel: 0,
      clawPhase: 'aim', // 'aim' | 'drop' | 'lift' | 'deliver'
      grabbed: null,
      gripStrength: 1.0, // 0..1 — drains during lift/deliver; drops doll when <= 0!
      gripDrainRate: 0.25,
      gripQuality: 'perfect', // 'perfect' | 'shaky' | 'weak'
      grabOffsetX: 0,
      clawOpen: 1,
      caughtCount: 0,
      wonDolls: [],
      fallingDolls: [],
      cheerTimer: 0,
      items: []
    };
    this._spawnClawItems(8);
  }

  _getClawBox() {
    const compact = this._isCompact();
    const bw = compact ? this.w - 22 : Math.min(this.w - 48, 760);
    const bh = compact ? Math.min(this.h - 210, 470) : Math.min(this.h - 170, 440);
    const x = (this.w - bw) * 0.5;
    const y = compact ? Math.max(76, (this.h - bh) * 0.44) : Math.max(74, (this.h - bh) * 0.5 - 12);
    return { x, y, w: bw, h: bh, topY: y + 48, floorY: y + bh - 34, chuteW: bw * (compact ? 0.23 : 0.18) };
  }

  _spawnClawItems(count) {
    const box = this._getClawBox();
    const compact = this._isCompact();
    const dollR = compact ? 27 : 32;
    const span = Math.max(170, box.w - box.chuteW - 86);
    const perRow = Math.max(1, Math.ceil(count / 2));

    for (let i = 0; i < count; i++) {
      const row = i % 2;
      const slotIdx = Math.floor(i / 2);
      const isCinn = (i + this.state.caughtCount) % 2 === 1;
      // Rare shiny starlight variant (worth 420 pts, slightly faster!)
      const rare = Math.random() < 0.22;
      const rowSpeed = row === 0 ? (compact ? 64 : 78) : (compact ? 82 : 98);
      const xPos = box.x + box.chuteW + 42 + ((slotIdx + 0.5) / perRow) * span;
      this.state.items.push({
        kind: isCinn ? 'cinnamoroll' : 'stitch',
        label: isCinn ? (rare ? 'Shiny Cinnamoroll!' : 'Cinnamoroll') : (rare ? 'Shiny Blue Plush!' : 'Blue Plush'),
        pts: rare ? 420 : 250,
        rare,
        r: dollR,
        speed: rowSpeed + (rare ? 14 : 0),
        x: xPos,
        y: row === 0 ? box.floorY - 12 : box.floorY - (compact ? 82 : 92),
        homeY: row === 0 ? box.floorY - 12 : box.floorY - (compact ? 82 : 92),
        dir: row === 0 ? 1 : -1,
        bobPhase: i * 1.35,
        nudgeVx: 0
      });
    }
  }

  _clawDrop() {
    const st = this.state;
    if (st.clawPhase === 'aim') {
      st.clawPhase = 'drop';
      st.grabbed = null;
      st.gripStrength = 1;
      this.audio.playAction('claw_drop');
      return;
    }
    // Interactive skill rescue! Tapping rapidly while carrying a shaky doll squeezes the claw tighter!
    if ((st.clawPhase === 'lift' || st.clawPhase === 'deliver') && st.grabbed && st.gripQuality !== 'perfect') {
      const boost = st.gripQuality === 'shaky' ? 0.14 : 0.08;
      st.gripStrength = clamp(st.gripStrength + boost, 0, 1);
      st.clawOpen = 0.14;
      this.audio.playAction('pop');
      this._spawnBurst(st.clawX, st.clawY + 18, 3, ['#ffd166', '#ff8fab']);
    }
  }

  _releaseSlippedDoll() {
    const st = this.state;
    const d = st.grabbed;
    if (!d) return;
    st.grabbed = null;
    st.clawOpen = 1;
    this.combo = 0;
    this.shake = 7;
    this.audio.playAction('miss');
    this._addPopup(d.x, d.y - 26, 'SLIPPED!! 😱', '#ff5c7a', true);
    st.fallingDolls.push({
      item: d,
      vx: st.grabOffsetX * 3.5 + (Math.random() - 0.5) * 60,
      vy: 40,
      rot: st.grabOffsetX * 0.04,
      vrot: (Math.random() < 0.5 ? -1 : 1) * 5.5
    });
    // Return claw smoothly to aim
    if (st.clawPhase === 'deliver') {
      st.clawPhase = 'aim';
    }
  }

  _stepClaw(dt) {
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) { this._finishGame(); return; }

    const box = this._getClawBox();
    const st = this.state;
    if (st.cheerTimer > 0) st.cheerTimer -= dt;

    const minX = box.x + box.chuteW + 34;
    const maxX = box.x + box.w - 34;

    // Move drifting dolls across both showcase tiers + decay playful graze nudges
    for (const it of st.items) {
      if (it === st.grabbed) continue;
      it.x += (it.dir * it.speed + it.nudgeVx) * dt;
      it.nudgeVx *= Math.pow(0.05, dt);
      if (it.x > maxX) { it.x = maxX; it.dir = -1; }
      if (it.x < minX) { it.x = minX; it.dir = 1; }
    }

    // Animate slipped dolls tumbling back down into the pile with gravity & bounce!
    for (let i = st.fallingDolls.length - 1; i >= 0; i--) {
      const fd = st.fallingDolls[i];
      fd.item.x = clamp(fd.item.x + fd.vx * dt, minX, maxX);
      fd.item.y += fd.vy * dt;
      fd.vy += 880 * dt;
      fd.rot += fd.vrot * dt;
      if (fd.item.y >= fd.item.homeY) {
        fd.item.y = fd.item.homeY;
        st.fallingDolls.splice(i, 1);
      }
    }

    // Pendulum sway physics on the crane cable!
    const clawVelX = (st.clawX - st.prevClawX) / Math.max(dt, 0.001);
    st.prevClawX = st.clawX;
    const swayImpulse = clamp(-clawVelX * 0.0009, -0.45, 0.45);
    st.clawSwingVel += (swayImpulse - st.clawSwing * 18 - st.clawSwingVel * 4.5) * dt;
    st.clawSwing = clamp(st.clawSwing + st.clawSwingVel, -0.32, 0.32);

    if (st.clawPhase === 'aim') {
      st.clawOpen = clamp(st.clawOpen + dt * 5, 0, 1);
      const speed = this._isCompact() ? 275 : 350;
      if (this.keys.ArrowLeft || this.keys.KeyA || this.touchMoveDir < 0) {
        this.pointer.active = false;
        st.clawX -= speed * dt;
      } else if (this.keys.ArrowRight || this.keys.KeyD || this.touchMoveDir > 0) {
        this.pointer.active = false;
        st.clawX += speed * dt;
      } else if (this.pointer.active) {
        const target = clamp(this.pointer.x, minX, maxX);
        st.clawX += (target - st.clawX) * Math.min(1, dt * 9.5);
      }
      st.clawX = clamp(st.clawX, minX, maxX);
      st.clawY = box.topY;
    } else if (st.clawPhase === 'drop') {
      st.clawY += 460 * dt;
      const tipX = st.clawX + Math.sin(st.clawSwing) * 18;

      // Precision grab check against all dolls!
      let bestDoll = null;
      let bestErr = Infinity;
      for (const it of st.items) {
        if (st.fallingDolls.some((fd) => fd.item === it)) continue;
        const dy = Math.abs((st.clawY + 26) - it.y);
        const dx = Math.abs(tipX - it.x);
        if (dy < it.r * 0.82 && dx < it.r + 12 && dx < bestErr) {
          bestErr = dx;
          bestDoll = it;
        }
      }

      if (bestDoll) {
        const sweet = this._isCompact() ? 10.5 : 11.5;
        const shaky = this._isCompact() ? 23 : 25;
        const weak = this._isCompact() ? 31 : 33;

        if (bestErr <= weak) {
          st.grabbed = bestDoll;
          st.grabOffsetX = clamp(bestDoll.x - tipX, -22, 22);
          st.clawPhase = 'lift';
          st.clawOpen = 0.2;
          if (bestErr <= sweet) {
            // DEAD-CENTER BULLSEYE! Strong firm grip!
            st.gripQuality = 'perfect';
            st.gripStrength = 1.0;
            st.gripDrainRate = 0.14; // Holds safely all the way to the chute!
            this.audio.playAction('pancake_perfect');
            this._addPopup(bestDoll.x, bestDoll.y - 34, 'PERFECT GRIP! 🔒', '#f59e0b', true);
            this._spawnBurst(bestDoll.x, bestDoll.y, 10, ['#ffd166', '#ff8fab']);
          } else if (bestErr <= shaky) {
            // OFF-CENTER! Shaky grip — must tap fast to squeeze & hold on!
            st.gripQuality = 'shaky';
            st.gripStrength = 0.72;
            st.gripDrainRate = 0.44;
            this.audio.playAction('pop');
            this._addPopup(bestDoll.x, bestDoll.y - 34, 'SHAKY! TAP FAST! 💦', '#ff7597');
          } else {
            // BARELY CAUGHT THE EAR/EDGE! Very weak grip — slips quickly!
            st.gripQuality = 'weak';
            st.gripStrength = 0.46;
            st.gripDrainRate = 0.68;
            this.audio.playAction('pop');
            this._addPopup(bestDoll.x, bestDoll.y - 34, 'LOOSE GRIP!! 💦', '#e05a7a');
          }
        } else {
          // Grazed the outer edge — knocks the doll playfully sideways without catching!
          bestDoll.nudgeVx = (bestDoll.x >= tipX ? 1 : -1) * 185;
          st.clawPhase = 'lift';
          st.clawOpen = 0.16;
          this.audio.playAction('miss');
          this._addPopup(bestDoll.x, bestDoll.y - 28, 'Grazed edge! 😅', '#8c7e96');
        }
      }

      if (st.clawY >= box.floorY - 10 && st.clawPhase === 'drop') {
        st.clawPhase = 'lift';
        st.clawOpen = 0.14;
        this.audio.playAction('miss');
      }
    } else if (st.clawPhase === 'lift') {
      const liftSpeed = st.grabbed ? (st.gripQuality === 'perfect' ? 305 : 245) : 410;
      st.clawY -= liftSpeed * dt;

      if (st.grabbed) {
        // Claw cannot hold long! Grip drains continuously while lifting!
        st.gripStrength -= st.gripDrainRate * dt;
        const jitter = st.gripQuality === 'perfect' ? 0 : (1 - st.gripStrength) * 5 * Math.sin(this.timeSec * 36);
        st.grabbed.x = st.clawX + st.grabOffsetX * 0.65 + jitter;
        st.grabbed.y = st.clawY + 30 + (1 - st.gripStrength) * 8;
        st.clawOpen = 0.2 + (1 - st.gripStrength) * 0.45;
        if (st.gripStrength <= 0) {
          this._releaseSlippedDoll();
        }
      }

      if (st.clawY <= box.topY) {
        st.clawY = box.topY;
        st.clawPhase = st.grabbed ? 'deliver' : 'aim';
      }
    } else if (st.clawPhase === 'deliver') {
      const chuteCenter = box.x + box.chuteW * 0.52;
      const carrySpeed = st.gripQuality === 'perfect' ? 320 : 235;
      st.clawX += Math.sign(chuteCenter - st.clawX) * Math.min(Math.abs(chuteCenter - st.clawX), carrySpeed * dt);

      if (st.grabbed) {
        // Grip keeps draining during the tense carry back to the left prize chute!
        st.gripStrength -= st.gripDrainRate * 0.92 * dt;
        const jitter = st.gripQuality === 'perfect' ? 0 : (1 - st.gripStrength) * 6 * Math.sin(this.timeSec * 40);
        st.grabbed.x = st.clawX + st.grabOffsetX * 0.65 + jitter;
        st.grabbed.y = st.clawY + 30 + (1 - st.gripStrength) * 9;
        st.clawOpen = 0.2 + (1 - st.gripStrength) * 0.45;
        if (st.gripStrength <= 0) {
          this._releaseSlippedDoll();
          return;
        }
      }

      if (Math.abs(st.clawX - chuteCenter) < 6) {
        const prize = st.grabbed;
        st.grabbed = null;
        st.clawOpen = 1;
        st.clawPhase = 'aim';
        st.items = st.items.filter((i) => i !== prize);
        if (prize) {
          this.combo++;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          const precisionBonus = st.gripQuality === 'perfect' ? 100 : 0;
          const comboBonus = this.combo >= 2 ? this.combo * 40 : 0;
          const gained = prize.pts + precisionBonus + comboBonus;
          this.score += gained;
          st.caughtCount++;
          st.wonDolls.push(prize.kind);
          st.cheerTimer = 1.4;
          this.audio.playAction('claw_win');
          this._spawnBurst(chuteCenter, box.topY + 60, 18, ['#ff7597', '#ffd166', '#9be7ff', '#ffffff']);
          this._addPopup(
            chuteCenter + 48,
            box.topY + 46,
            `+${gained} ${prize.label}!${precisionBonus ? ' 🎯' : ''}`,
            prize.rare || precisionBonus ? '#f59e0b' : '#ff5d8f',
            true
          );
          if (st.items.length < 7) this._spawnClawItems(2);
        }
      }
    }
  }

  _drawClaw(ctx) {
    const box = this._getClawBox();
    const st = this.state;
    const compact = this._isCompact();

    const bg = ctx.createLinearGradient(0, 0, 0, this.h);
    bg.addColorStop(0, '#30213d');
    bg.addColorStop(1, '#1e1529');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.w, this.h);

    // Outer pastel pink arcade cabinet frame
    ctx.fillStyle = '#f8a5bc';
    roundRectPath(ctx, box.x - 12, box.y - 24, box.w + 24, box.h + 40, 24);
    ctx.fill();
    ctx.strokeStyle = '#ffdbe5';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner glowing sky-pastel glass bay
    const glass = ctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
    glass.addColorStop(0, '#fff9fc');
    glass.addColorStop(1, '#f0e7f8');
    ctx.fillStyle = glass;
    roundRectPath(ctx, box.x, box.y, box.w, box.h, 16);
    ctx.fill();

    // Two subtle pastel display shelves/conveyor strips
    [box.floorY - 4, box.floorY - (compact ? 74 : 84)].forEach((sy) => {
      ctx.fillStyle = 'rgba(220, 188, 212, 0.28)';
      ctx.fillRect(box.x + box.chuteW + 4, sy + 14, box.w - box.chuteW - 10, 8);
    });

    // Prize chute zone on left
    ctx.fillStyle = 'rgba(255, 165, 192, 0.26)';
    ctx.fillRect(box.x, box.y + box.h - 114, box.chuteW, 114);
    ctx.strokeStyle = '#f28aa6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(box.x + box.chuteW, box.y + box.h - 114);
    ctx.lineTo(box.x + box.chuteW, box.y + box.h);
    ctx.stroke();
    ctx.fillStyle = '#c85074';
    ctx.font = `700 ${compact ? 11 : 13}px "Quicksand", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('PRIZE', box.x + box.chuteW * 0.5, box.y + box.h - 62);
    ctx.fillText('CHUTE 🎁', box.x + box.chuteW * 0.5, box.y + box.h - 45);

    // Mini shelf of won Stitch & Cinnamoroll dolls inside bottom-left!
    const recentWon = st.wonDolls.slice(-4);
    recentWon.forEach((kind, i) => {
      const img = this.dollSprites[kind];
      if (img && img.complete && img.naturalWidth > 0) {
        const sz = compact ? 22 : 26;
        ctx.drawImage(img, box.x + 6 + i * (sz - 4), box.y + box.h - sz - 4, sz, sz);
      }
    });

    // Overhead crane rail track
    ctx.fillStyle = '#d3b8c6';
    ctx.fillRect(box.x + 12, box.y + 18, box.w - 24, 10);

    // Subtle short alignment tick (higher skill than a full cheat laser!)
    if (st.clawPhase === 'aim') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 93, 143, 0.28)';
      ctx.setLineDash([4, 7]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(st.clawX, st.clawY + 34);
      ctx.lineTo(st.clawX, st.clawY + 96);
      ctx.stroke();
      ctx.restore();
    }

    // Draw our two custom cozy-art plushie dolls (Stitch & Cinnamoroll!)
    for (const it of st.items) {
      const isGrabbed = it === st.grabbed;
      const falling = st.fallingDolls.find((fd) => fd.item === it);
      const bob = (isGrabbed || falling) ? 0 : Math.sin(this.timeSec * 3.8 + it.bobPhase) * 3;
      const size = it.r * 2.25;

      ctx.save();
      ctx.translate(it.x, it.y + bob);

      // Realistic dangle tilt when caught off-center, or tumble spin when slipped!
      if (falling) {
        ctx.rotate(falling.rot);
      } else if (isGrabbed) {
        const tilt = (st.grabOffsetX / 24) * 0.42 + (st.gripQuality !== 'perfect' ? Math.sin(this.timeSec * 28) * 0.14 : 0);
        ctx.rotate(tilt);
      }

      // Soft contact shadow when resting on shelf
      if (!isGrabbed && !falling) {
        ctx.fillStyle = 'rgba(84, 52, 72, 0.16)';
        ctx.beginPath();
        ctx.ellipse(0, it.r * 0.85, it.r * 0.78, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shimmering golden aura for Shiny Rare dolls!
      if (it.rare) {
        const pulse = 0.7 + 0.3 * Math.sin(this.timeSec * 5 + it.bobPhase);
        const aura = ctx.createRadialGradient(0, 0, it.r * 0.2, 0, 0, it.r * 1.28);
        aura.addColorStop(0, `rgba(255, 224, 120, ${0.55 * pulse})`);
        aura.addColorStop(1, 'rgba(255, 224, 120, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, it.r * 1.28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw transparent hand-illustrated doll sprite!
      const sprite = this.dollSprites[it.kind];
      if (sprite && sprite.complete && sprite.naturalWidth > 0) {
        ctx.drawImage(sprite, -size * 0.5, -size * 0.52, size, size);
      } else {
        ctx.fillStyle = it.kind === 'stitch' ? '#7bb3e0' : '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, it.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle golden star tag on shiny dolls or tiny center dot hint
      if (it.rare && !isGrabbed) {
        ctx.font = '700 11px "Quicksand", sans-serif';
        ctx.fillStyle = '#d97706';
        ctx.textAlign = 'center';
        ctx.fillText('✨ +420', 0, it.r + 12);
      }
      ctx.restore();
    }

    // Draw Claw Cable & Swinging Mechanical Pincers
    const tipX = st.clawX + Math.sin(st.clawSwing) * 18;
    ctx.strokeStyle = '#7e8999';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(st.clawX, box.y + 23);
    ctx.lineTo(tipX, st.clawY);
    ctx.stroke();

    // Crane trolley
    ctx.fillStyle = '#ff7597';
    roundRectPath(ctx, st.clawX - 18, box.y + 10, 36, 20, 8);
    ctx.fill();

    // Mechanical jaws (jitter slightly if grip is slipping!)
    const spread = 11 + st.clawOpen * 19;
    ctx.save();
    ctx.translate(tipX, st.clawY);
    ctx.rotate(st.clawSwing * 0.6);
    ctx.strokeStyle = st.grabbed && st.gripStrength < 0.35 ? '#e84c6f' : '#5e6b7c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-spread - 8, 14, -spread * 0.62, 33);
    ctx.moveTo(6, 0);
    ctx.quadraticCurveTo(spread + 8, 14, spread * 0.62, 33);
    ctx.stroke();
    ctx.fillStyle = st.grabbed && st.gripQuality === 'perfect' ? '#ffd166' : '#ff9ebb';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Live GRIP TENSION METER right above the claw while carrying a doll!
    if (st.grabbed && (st.clawPhase === 'lift' || st.clawPhase === 'deliver')) {
      const barW = 74, barH = 10;
      const bx = clamp(tipX - barW * 0.5, box.x + 8, box.x + box.w - barW - 8);
      const by = Math.max(box.y + 34, st.clawY - 24);
      ctx.fillStyle = 'rgba(34, 18, 32, 0.78)';
      roundRectPath(ctx, bx - 3, by - 3, barW + 6, barH + 6, 8);
      ctx.fill();
      const fillCol =
        st.gripQuality === 'perfect' ? '#38d39f' :
        st.gripStrength > 0.45 ? '#ffb74d' : '#ff4d6d';
      ctx.fillStyle = fillCol;
      roundRectPath(ctx, bx, by, Math.max(4, barW * clamp(st.gripStrength, 0, 1)), barH, 5);
      ctx.fill();

      if (st.gripQuality !== 'perfect') {
        ctx.font = '700 11px "Quicksand", sans-serif';
        ctx.fillStyle = '#ff4d6d';
        ctx.textAlign = 'center';
        ctx.fillText('💦 TAP FAST!', bx + barW * 0.5, by - 7);
      }
    }

    // Cheering chibi couple standing cleanly below-right outside the glass bay!
    const stageCam = makeStageCam(compact ? 0.88 : 1.05);
    const cheerPose = st.cheerTimer > 0 ? 'joke' : 'idle';
    const cheerY = Math.min(this.h - (compact ? 86 : 24), box.y + box.h + (compact ? 58 : 74));
    drawChibiCharacter(ctx, stageCam, { x: box.x + box.w - (compact ? 64 : 84), y: cheerY }, this.timeSec, {
      isPartner: false, pose: cheerPose, facing: -1, blush: 0.55
    });
    drawChibiCharacter(ctx, stageCam, { x: box.x + box.w - (compact ? 26 : 34), y: cheerY }, this.timeSec, {
      isPartner: true, pose: cheerPose, facing: -1, blush: 0.65
    });
  }

  // =========================================================================
  // MINI-GAME 2: 🥞 SIZZLING PANCAKE STACKER
  // =========================================================================
  _initPancake() {
    this.timeLeft = 26;
    this.state = {
      plateX: this.w * 0.58,
      prevPlateX: this.w * 0.58,
      velX: 0,
      wobble: 0,
      wobbleVel: 0,
      stack: [], // { kind, offset, col }
      falling: [],
      spawnTimer: 0.45,
      himFlipTimer: 0
    };
  }

  _stepPancake(dt) {
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) { this._finishGame(); return; }

    const st = this.state;
    const compact = this._isCompact();
    const minX = compact ? 92 : Math.max(150, this.w * 0.22);
    const maxX = this.w - (compact ? 46 : 76);
    const plateY = this.h - (compact ? 172 : 158);
    if (st.himFlipTimer > 0) st.himFlipTimer -= dt;

    // Smooth player movement for Her holding the plate
    st.prevPlateX = st.plateX;
    const moveSpd = 540;
    if (this.keys.ArrowLeft || this.keys.KeyA) {
      this.pointer.active = false;
      st.plateX -= moveSpd * dt;
    } else if (this.keys.ArrowRight || this.keys.KeyD) {
      this.pointer.active = false;
      st.plateX += moveSpd * dt;
    } else if (this.pointer.active) {
      const target = clamp(this.pointer.x, minX, maxX);
      st.plateX += (target - st.plateX) * Math.min(1, dt * 13);
    }
    st.plateX = clamp(st.plateX, minX, maxX);
    st.velX = (st.plateX - st.prevPlateX) / Math.max(dt, 0.001);

    // Physical spring-pendulum wobble for the pancake tower!
    const accelImpulse = clamp(-st.velX * 0.0014, -0.8, 0.8);
    st.wobbleVel += (accelImpulse - st.wobble * 16 - st.wobbleVel * 4.2) * dt;
    st.wobble = clamp(st.wobble + st.wobbleVel, -0.65, 0.65);

    // Spawn tossed pancakes, strawberries & occasional burnt coals from Him's frying pan!
    st.spawnTimer -= dt;
    if (st.spawnTimer <= 0) {
      st.spawnTimer = clamp(0.95 - (26 - this.timeLeft) * 0.015, 0.52, 0.95);
      st.himFlipTimer = 0.35;
      const roll = Math.random();
      const kind = roll < 0.64 ? 'pancake' : roll < 0.84 ? 'berry' : 'coal';
      const targetX = minX + (compact ? 12 : 30) + Math.random() * Math.max(80, maxX - minX - (compact ? 24 : 60));
      const startX = compact ? 42 : Math.max(70, this.w * 0.12);
      const startY = this.h - (compact ? 175 : 155);
      const flightT = 1.48;
      st.falling.push({
        kind,
        x: startX,
        y: startY,
        vx: (targetX - startX) / flightT,
        vy: -540 - Math.random() * 90,
        rot: 0,
        vrot: (Math.random() - 0.5) * 6
      });
    }

    // Current stack top catch position
    const stackH = Math.min(st.stack.length, 14) * 14;
    const catchX = st.plateX + st.wobble * stackH * 0.55;
    const catchY = plateY - 12 - stackH;

    for (let i = st.falling.length - 1; i >= 0; i--) {
      const f = st.falling[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 690 * dt;
      f.rot += f.vrot * dt;

      // Catch test on descending arc (slightly more generous on touch phones!)
      const catchRad = compact ? 62 : 52;
      if (f.vy > 0 && Math.abs(f.y - catchY) < 28 && Math.abs(f.x - catchX) < catchRad) {
        st.falling.splice(i, 1);
        if (f.kind === 'coal') {
          this.shake = 11;
          this.combo = 0;
          this.audio.playAction('pancake_bonk');
          if (st.stack.length > 0) st.stack.pop();
          this.score = Math.max(0, this.score - 80);
          this._addPopup(catchX, catchY - 18, 'Burnt Coal! -80 💨', '#635c66');
        } else {
          const dist = Math.abs(f.x - catchX);
          const perfect = dist < 20;
          this.combo++;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          const base = f.kind === 'berry' ? 220 : 120;
          const pts = base + (perfect ? 60 : 0) + Math.min(100, this.combo * 15);
          this.score += pts;
          st.stack.push({
            kind: f.kind,
            offset: clamp((f.x - catchX) * 0.35, -14, 14),
            col: f.kind === 'berry' ? '#ff5d7d' : '#eab168'
          });
          if (perfect) {
            st.wobble *= 0.45;
            this.audio.playAction('pancake_perfect');
            this._spawnBurst(catchX, catchY, 12, ['#ffd166', '#ff85a1', '#fff4cc']);
            this._addPopup(catchX, catchY - 24, `PERFECT! +${pts} ✨`, '#f59e0b', true);
          } else {
            this.audio.playAction('pancake_catch');
            this._spawnBurst(catchX, catchY, 6);
            this._addPopup(catchX, catchY - 20, `${f.kind === 'berry' ? '🍓' : '🥞'} +${pts}`, '#ff6d91');
          }
        }
        continue;
      }

      if (f.y > this.h + 40) {
        if (f.kind === 'pancake') this.combo = 0;
        st.falling.splice(i, 1);
      }
    }
  }

  _drawPancake(ctx) {
    const st = this.state;
    // Warm sunlit pastel kitchen backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, this.h);
    bg.addColorStop(0, '#fff5e6');
    bg.addColorStop(0.68, '#fde4cf');
    bg.addColorStop(1, '#e8c29e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.w, this.h);

    // Subtle pastel backsplash grid
    ctx.strokeStyle = 'rgba(186, 134, 98, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x < this.w; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.h - 110); ctx.stroke();
    }
    for (let y = 0; y < this.h - 110; y += 36) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.w, y); ctx.stroke();
    }

    // Wooden kitchen counter floor
    ctx.fillStyle = '#cf9c6d';
    ctx.fillRect(0, this.h - 102, this.w, 102);
    ctx.fillStyle = '#b48052';
    ctx.fillRect(0, this.h - 102, this.w, 8);

    // Chef Him on left tossing pancakes!
    const compact = this._isCompact();
    const cam = makeStageCam(compact ? 1.05 : 1.38);
    const himX = compact ? 42 : Math.max(76, this.w * 0.11);
    drawChibiCharacter(ctx, cam, { x: himX, y: this.h - (compact ? 108 : 92) }, this.timeSec, {
      isPartner: false,
      pose: st.himFlipTimer > 0 ? 'cook' : 'idle',
      facing: 1,
      blush: 0.45
    });

    // Catcher Her moving left & right holding porcelain plate cleanly overhead so her smiling face shines!
    const plateY = this.h - (compact ? 172 : 158);
    drawChibiCharacter(ctx, cam, { x: st.plateX, y: this.h - (compact ? 98 : 68) }, this.timeSec, {
      isPartner: true,
      pose: Math.abs(st.velX) > 45 ? 'walk' : 'idle',
      facing: st.velX < -20 ? -1 : 1,
      blush: 0.55
    });

    // Porcelain plate held high!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d4b8a8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(st.plateX, plateY, 44, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw wobbly towering pancake stack!
    const visibleStack = st.stack.slice(-15);
    visibleStack.forEach((layer, idx) => {
      const swayX = st.plateX + layer.offset + st.wobble * (idx + 1) * 8.5;
      const ly = plateY - 9 - idx * 13;
      if (layer.kind === 'berry') {
        ctx.fillStyle = '#ff4f76';
        ctx.beginPath();
        ctx.arc(swayX, ly - 2, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5eb066';
        ctx.beginPath();
        ctx.ellipse(swayX, ly - 12, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Fluffy golden pancake + warm butter sheen
        ctx.fillStyle = '#c9823c';
        ctx.beginPath();
        ctx.ellipse(swayX, ly + 3, 33, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2be72';
        ctx.beginPath();
        ctx.ellipse(swayX, ly, 33, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        if (idx === visibleStack.length - 1) {
          // Cute square pat of butter on very top pancake!
          ctx.fillStyle = '#fff1a6';
          ctx.fillRect(swayX - 8, ly - 6, 16, 8);
        }
      }
    });

    // Draw flying pancakes, strawberries & coals
    for (const f of st.falling) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      if (f.kind === 'pancake') {
        ctx.fillStyle = '#c9823c';
        ctx.beginPath(); ctx.ellipse(0, 3, 30, 9.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f4c174';
        ctx.beginPath(); ctx.ellipse(0, 0, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
      } else if (f.kind === 'berry') {
        ctx.font = '28px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🍓', 0, 0);
      } else {
        ctx.fillStyle = '#3c3742';
        ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💨', 0, 1);
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // MINI-GAME 3: 🎵 HEARTBEAT RHYTHM DANCE (Beat-Locked Songs + Holds + Chords!)
  // =========================================================================
  _initRhythm() {
    const track = buildRhythmTrack(this.rhythmConfig.songId, this.rhythmConfig.diffId);
    this.timeLeft = track.totalDuration;
    this.state = {
      track,
      notes: track.chartNotes.map((n) => ({
        ...n,
        status: 'pending', // 'pending' | 'holding' | 'hit' | 'missed'
        holdTickTimer: 0
      })),
      songTime: 0,
      laneFlash: [0, 0, 0],
      laneHeld: [false, false, false],
      judges: { perfect: 0, great: 0, good: 0, miss: 0 },
      lastJudge: null, // { text, color, age }
      dancePose: 'dance',
      poseTimer: 0,
      danceBounce: 0,
      beatPulse: 0,
      lastBeatInt: -1,
      eqBars: Array.from({ length: 14 }, () => 0.25)
    };
    // Start real Web Audio beat-locked song immediately!
    this.musicPlayer.start(track);
  }

  _getRhythmLanes() {
    const cx = this.w * 0.5;
    const gap = this._isCompact() ? Math.min(114, this.w * 0.295) : Math.min(132, this.w * 0.24);
    return [cx - gap, cx, cx + gap];
  }

  _getRhythmHitY() {
    return this.h - (this._isCompact() ? 176 : 156);
  }

  _getRhythmSpawnY() {
    return this._isCompact() ? 184 : 206;
  }

  _rhythmNoteY(noteTime, songTime) {
    const hitY = this._getRhythmHitY();
    const spawnY = this._getRhythmSpawnY();
    const travel = this.state.track.diff.travelTime;
    const dt = noteTime - songTime;
    return hitY - (dt / travel) * (hitY - spawnY);
  }

  _rhythmLaneDown(lane) {
    const st = this.state;
    if (!st || !st.track) return;
    st.laneHeld[lane] = true;
    st.laneFlash[lane] = 1;

    const lanes = this._getRhythmLanes();
    const hitY = this._getRhythmHitY();
    const songTime = st.songTime;
    const compact = this._isCompact();

    // Find closest pending note in this lane within real-ms timing window!
    let bestNote = null;
    let bestAbsDt = Infinity;
    for (const n of st.notes) {
      if (n.lane !== lane || n.status !== 'pending') continue;
      const absDt = Math.abs(n.time - songTime);
      if (absDt < bestAbsDt) {
        bestAbsDt = absDt;
        bestNote = n;
      }
    }

    const perfectWin = compact ? 0.068 : 0.056;
    const greatWin = compact ? 0.125 : 0.105;
    const goodWin = compact ? 0.178 : 0.152;

    if (bestNote && bestAbsDt <= goodWin) {
      let tier, basePts, col, label;
      if (bestAbsDt <= perfectWin) {
        tier = 'perfect'; basePts = 150; col = '#ffd166'; label = 'PERFECT!! ✨';
      } else if (bestAbsDt <= greatWin) {
        tier = 'great'; basePts = 100; col = '#ff85a1'; label = 'GREAT! 💕';
      } else {
        tier = 'good'; basePts = 60; col = '#90dbff'; label = 'GOOD!';
      }

      st.judges[tier]++;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);

      const feverMult = this.combo >= 8 ? 1.5 : this.combo >= 4 ? 1.2 : 1.0;
      const diffMult = st.track.diff.scoreMult;
      const pts = Math.round(basePts * feverMult * diffMult);
      this.score += pts;

      if (bestNote.kind === 'hold') {
        bestNote.status = 'holding';
        bestNote.holdTickTimer = 0.12;
      } else {
        bestNote.status = 'hit';
      }

      // Sync dancing chibi couple choreography!
      const poses = ['dance', 'hug', 'kiss', 'joke', 'forehead'];
      st.dancePose = this.combo >= 8 && this.combo % 4 === 0 ? 'kiss' : poses[this.combo % poses.length];
      st.poseTimer = 0.65;
      st.danceBounce = 1;
      st.lastJudge = { text: label, color: col, age: 0 };

      // Tactile musical sparkle chime in key!
      this.audio.playLaneNote(lane, tier === 'perfect');
      this._spawnBurst(lanes[lane], hitY, tier === 'perfect' ? 12 : 6, [col, '#ffffff', '#ffb8d1']);
      this._addPopup(lanes[lane], hitY - 36, bestNote.kind === 'hold' ? 'HOLD!! ✨' : label, col, tier === 'perfect');
    } else {
      // Soft feedback tap without harsh penalty during count-in
      if (songTime >= st.track.leadInBeats * st.track.secPerBeat - 0.2) {
        this.audio.playAction('pop');
      }
    }
  }

  _rhythmLaneUp(lane) {
    const st = this.state;
    if (!st || !st.laneHeld) return;
    st.laneHeld[lane] = false;
    // Check if player released a Hold Ribbon early vs right at the end!
    const lanes = this._getRhythmLanes();
    const hitY = this._getRhythmHitY();
    for (const n of st.notes) {
      if (n.lane === lane && n.status === 'holding') {
        const remaining = n.endTime - st.songTime;
        if (remaining <= 0.18) {
          n.status = 'hit';
          this.score += Math.round(120 * st.track.diff.scoreMult);
          this._spawnBurst(lanes[lane], hitY, 10, ['#ffd166', '#ff8fab']);
          this._addPopup(lanes[lane], hitY - 34, 'HOLD CLEAR! ✨', '#ffd166');
        } else {
          n.status = 'missed';
          this.combo = 0;
          st.lastJudge = { text: 'RELEASED EARLY', color: '#a89cb8', age: 0 };
        }
      }
    }
  }

  _stepRhythm(dt) {
    const st = this.state;
    const track = st.track;
    st.songTime = this.musicPlayer.getSongTime();
    this.timeLeft = Math.max(0, track.totalDuration - st.songTime);

    if (st.songTime >= track.totalDuration) {
      this._finishGame();
      return;
    }

    for (let i = 0; i < 3; i++) {
      if (st.laneFlash[i] > 0) st.laneFlash[i] = Math.max(0, st.laneFlash[i] - dt * 4.5);
    }
    if (st.danceBounce > 0) st.danceBounce = Math.max(0, st.danceBounce - dt * 4);
    if (st.beatPulse > 0) st.beatPulse = Math.max(0, st.beatPulse - dt * 4.2);
    if (st.lastJudge) st.lastJudge.age += dt;
    if (st.poseTimer > 0) {
      st.poseTimer -= dt;
      if (st.poseTimer <= 0) st.dancePose = 'dance';
    }

    // Pulse stage lights & equalizer bars strictly on the song's exact BPM beat!
    const beatFloat = st.songTime / track.secPerBeat;
    const beatInt = Math.floor(beatFloat);
    if (beatInt > st.lastBeatInt) {
      st.lastBeatInt = beatInt;
      st.beatPulse = 1;
      for (let i = 0; i < st.eqBars.length; i++) {
        st.eqBars[i] = 0.35 + Math.random() * 0.65;
      }
    }
    for (let i = 0; i < st.eqBars.length; i++) {
      st.eqBars[i] = Math.max(0.14, st.eqBars[i] - dt * 1.6);
    }

    const lanes = this._getRhythmLanes();
    const hitY = this._getRhythmHitY();
    const missWin = this._isCompact() ? 0.19 : 0.165;

    for (const n of st.notes) {
      if (n.status === 'pending' && st.songTime - n.time > missWin) {
        n.status = 'missed';
        st.judges.miss++;
        this.combo = 0;
        st.lastJudge = { text: 'MISS', color: '#9c92ad', age: 0 };
      } else if (n.status === 'holding') {
        st.laneFlash[n.lane] = 0.85;
        n.holdTickTimer -= dt;
        if (n.holdTickTimer <= 0) {
          n.holdTickTimer = 0.11;
          this.score += Math.round(35 * track.diff.scoreMult);
          this._spawnBurst(lanes[n.lane], hitY, 2, ['#ffd166', '#ff85a1']);
        }
        if (st.songTime >= n.endTime) {
          n.status = 'hit';
          this.score += Math.round(130 * track.diff.scoreMult);
          this._spawnBurst(lanes[n.lane], hitY, 10, ['#ffd166', '#ffffff']);
          this._addPopup(lanes[n.lane], hitY - 34, 'HOLD CLEAR! ✨', '#ffd166');
        }
      }
    }
  }

  _drawRhythm(ctx) {
    const st = this.state;
    const track = st.track;
    const song = track.song;
    const lanes = this._getRhythmLanes();
    const hitY = this._getRhythmHitY();
    const spawnY = this._getRhythmSpawnY();
    const compact = this._isCompact();
    const fever = this.combo >= 8;

    // Song-themed concert backdrop!
    const bg = ctx.createLinearGradient(0, 0, 0, this.h);
    bg.addColorStop(0, fever ? song.theme.feverTop : song.theme.bgTop);
    bg.addColorStop(1, song.theme.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.w, this.h);

    // Beat-reactive equalizer bars behind the concert stage!
    const eqW = Math.min(340, this.w * 0.72);
    const eqX0 = (this.w - eqW) * 0.5;
    const barW = eqW / st.eqBars.length - 4;
    st.eqBars.forEach((v, i) => {
      const bh = v * (compact ? 42 : 56);
      ctx.fillStyle = fever ? 'rgba(255, 162, 204, 0.28)' : 'rgba(255, 224, 198, 0.16)';
      roundRectPath(ctx, eqX0 + i * (barW + 4), spawnY - bh - 12, barW, bh, 4);
      ctx.fill();
    });

    // Sweeping spotlights synced to BPM!
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(this.timeSec * (fever ? 3.6 : 1.7) + i * 2.1) * 90;
      const g = ctx.createLinearGradient(this.w * 0.5 + sway, 0, this.w * 0.5 - sway, 240);
      g.addColorStop(0, fever ? 'rgba(255, 134, 180, 0.34)' : song.theme.spot);
      g.addColorStop(1, 'rgba(255, 134, 180, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(this.w * (0.25 + i * 0.25), 0);
      ctx.lineTo(this.w * (0.1 + i * 0.25) + sway, 250);
      ctx.lineTo(this.w * (0.4 + i * 0.25) + sway, 250);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Glowing beat-pulsing round stage platform with dancing chibi Him & Her!
    const stageY = compact ? 156 : 182;
    const pulseR = st.beatPulse * 14;
    ctx.strokeStyle = fever ? `rgba(255, 214, 128, ${st.beatPulse * 0.7})` : `rgba(255, 178, 208, ${st.beatPulse * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(this.w * 0.5, stageY + 6, (compact ? 94 : 118) + pulseR, 22 + pulseR * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = fever ? 'rgba(255, 135, 178, 0.34)' : 'rgba(255, 214, 198, 0.2)';
    ctx.beginPath();
    ctx.ellipse(this.w * 0.5, stageY + 6, compact ? 92 : 116, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    const cam = makeStageCam(compact ? 0.96 : 1.2);
    const bounceY = Math.sin(st.danceBounce * Math.PI) * 12 + st.beatPulse * 4;
    const danceSway = Math.sin((st.songTime / track.secPerBeat) * Math.PI) * 9;
    const pairGap = compact ? 21 : 26;
    drawChibiCharacter(ctx, cam, { x: this.w * 0.5 - pairGap + danceSway, y: stageY - bounceY }, this.timeSec, {
      isPartner: false, pose: st.dancePose, facing: 1, blush: fever ? 0.9 : 0.55
    });
    drawChibiCharacter(ctx, cam, { x: this.w * 0.5 + pairGap + danceSway, y: stageY - bounceY }, this.timeSec, {
      isPartner: true, pose: st.dancePose, facing: -1, blush: fever ? 0.95 : 0.65
    });

    // Song progress bar subtly across top of lanes
    const prog = clamp(st.songTime / track.totalDuration, 0, 1);
    const railLeft = lanes[0] - 38;
    const railRight = lanes[2] + 38;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRectPath(ctx, railLeft, spawnY - 12, railRight - railLeft, 5, 3);
    ctx.fill();
    ctx.fillStyle = song.theme.accent;
    roundRectPath(ctx, railLeft, spawnY - 12, (railRight - railLeft) * prog, 5, 3);
    ctx.fill();

    // Draw 3 glowing rhythm lanes & bottom target rings
    const laneCols = ['#ff7597', '#ffd166', '#b794f4'];
    const laneKeys = ['← / A', '↓ / S', '→ / D'];
    const laneIcons = ['♥', '★', '♪'];

    lanes.forEach((lx, i) => {
      const held = st.laneHeld[i];
      ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + st.laneFlash[i] * 0.14 + (held ? 0.08 : 0)})`;
      roundRectPath(ctx, lx - 38, spawnY, 76, hitY - spawnY + 34, 18);
      ctx.fill();

      const glow = Math.max(st.laneFlash[i], held ? 0.7 : 0);
      ctx.save();
      ctx.fillStyle = glow > 0.1 ? laneCols[i] : 'rgba(255, 255, 255, 0.12)';
      ctx.strokeStyle = laneCols[i];
      ctx.lineWidth = 4 + glow * 3;
      ctx.beginPath();
      ctx.arc(lx, hitY, 31 + glow * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = '700 21px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(laneIcons[i], lx, hitY - 1);

      ctx.font = '700 11px "Quicksand", sans-serif';
      ctx.fillStyle = 'rgba(255,245,248,0.8)';
      ctx.fillText(laneKeys[i], lx, hitY + 46);
      ctx.restore();
    });

    // Draw horizontal golden sync beams connecting simultaneous Double-Tap Harmony Chords!
    const visibleNotes = st.notes.filter((n) => {
      if (n.status === 'hit' || n.status === 'missed') return false;
      const y = this._rhythmNoteY(n.time, st.songTime);
      const endY = n.kind === 'hold' ? this._rhythmNoteY(n.endTime, st.songTime) : y;
      return y >= spawnY - 24 && endY <= hitY + 42;
    });

    const drawnChords = new Set();
    for (const n of visibleNotes) {
      if (n.chordGroup && !drawnChords.has(n.chordGroup)) {
        const pair = visibleNotes.filter((o) => o.chordGroup === n.chordGroup);
        if (pair.length === 2) {
          drawnChords.add(n.chordGroup);
          const y = this._rhythmNoteY(n.time, st.songTime);
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 224, 128, 0.9)';
          ctx.lineWidth = 6;
          ctx.shadowColor = '#ffd166';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(lanes[pair[0].lane], y);
          ctx.lineTo(lanes[pair[1].lane], y);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Draw Hold Ribbons & Note Heads!
    for (const n of visibleNotes) {
      const lx = lanes[n.lane];
      const col = laneCols[n.lane];
      const rawY = this._rhythmNoteY(n.time, st.songTime);
      const y = n.status === 'holding' ? hitY : rawY;

      // Hold sustain tail ribbon!
      if (n.kind === 'hold') {
        const endY = Math.max(spawnY, this._rhythmNoteY(n.endTime, st.songTime));
        if (y > endY) {
          ctx.save();
          const tailGrad = ctx.createLinearGradient(lx, endY, lx, y);
          tailGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
          tailGrad.addColorStop(1, col);
          ctx.globalAlpha = n.status === 'holding' ? 0.95 : 0.72;
          ctx.fillStyle = tailGrad;
          roundRectPath(ctx, lx - 14, endY, 28, y - endY, 12);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      }

      if (y < spawnY - 12 || y > hitY + 38) continue;

      ctx.save();
      ctx.shadowColor = n.chordGroup ? '#ffd166' : col;
      ctx.shadowBlur = n.chordGroup ? 18 : 13;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(lx, y, n.chordGroup ? 25 : 23, 0, Math.PI * 2);
      ctx.fill();
      if (n.chordGroup || n.kind === 'hold') {
        ctx.strokeStyle = n.chordGroup ? '#fff2a6' : '#ffffff';
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = n.kind === 'hold' ? '700 11px "Quicksand", sans-serif' : '700 19px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.kind === 'hold' ? 'HOLD' : laneIcons[n.lane], lx, y + 1);
      ctx.restore();
    }

    // Center Combo + Count-In Banner (classic Project SEKAI / Deemo feel!)
    const leadInSec = track.leadInBeats * track.secPerBeat;
    if (st.songTime < leadInSec) {
      const countBeat = Math.max(1, Math.ceil((leadInSec - st.songTime) / track.secPerBeat));
      ctx.save();
      ctx.font = '700 54px "Quicksand", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(String(countBeat), this.w * 0.5, (spawnY + hitY) * 0.46);
      ctx.fillStyle = song.theme.accent;
      ctx.fillText(String(countBeat), this.w * 0.5, (spawnY + hitY) * 0.46);
      ctx.font = '700 14px "Quicksand", sans-serif';
      ctx.fillStyle = '#fff5f8';
      ctx.fillText(`${song.emoji} ${song.title} • ${track.diff.emoji} ${track.diff.label}`, this.w * 0.5, (spawnY + hitY) * 0.46 + 44);
      ctx.restore();
    } else if (this.combo >= 3) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.textAlign = 'center';
      ctx.font = `700 ${fever ? 34 : 26}px "Quicksand", sans-serif`;
      ctx.fillStyle = fever ? '#ffd166' : '#ffffff';
      ctx.fillText(`${this.combo}`, this.w * 0.5, spawnY + 42);
      ctx.font = '700 11px "Quicksand", sans-serif';
      ctx.fillStyle = fever ? '#ff9ebb' : 'rgba(255,245,250,0.82)';
      ctx.fillText(fever ? 'FEVER COMBO 🔥' : 'COMBO', this.w * 0.5, spawnY + 60);
      ctx.restore();
    }
  }

  // =========================================================================
  // MINI-GAME 4: 📸 COUPLE PHOTO RUSH! (5-Round Mario Party Camera Snap)
  // =========================================================================
  _initPhoto() {
    this.timeLeft = 25;
    this.state = {
      round: 0,
      maxRounds: 5,
      roundTimer: 4.0,
      coupleX: this.w * 0.5,
      coupleY: this.h * 0.62,
      frameX: this.w * 0.5,
      frameY: this.h * 0.48,
      frameVx: 135,
      frameVy: 85,
      posePressed: false,
      poseTimer: 0,
      flashAlpha: 0,
      snapshots: [], // { pct, emoji, label }
      bombers: [
        { x: this.w * 0.25, y: this.h * 0.42, vx: 120, vy: 80, emoji: '🐱' },
        { x: this.w * 0.75, y: this.h * 0.64, vx: -115, vy: -95, emoji: '🎈' }
      ],
      themes: [
        { label: 'Warm Hug!', emoji: '🤗', pose: 'hug' },
        { label: 'Sweet Kiss!', emoji: '💋', pose: 'kiss' },
        { label: 'Star Dance!', emoji: '✨', pose: 'dance' },
        { label: 'Silly Giggle!', emoji: '😂', pose: 'joke' },
        { label: 'Forehead Kiss!', emoji: '🌸', pose: 'forehead' }
      ]
    };
  }

  _photoStrikePose() {
    const st = this.state;
    if (st.poseTimer > 0) return;
    st.posePressed = true;
    st.poseTimer = 1.15;
    this.audio.playAction('pop');
    this._spawnBurst(st.coupleX, st.coupleY - 30, 8);
  }

  _stepPhoto(dt) {
    const st = this.state;
    if (st.flashAlpha > 0) st.flashAlpha = Math.max(0, st.flashAlpha - dt * 2.6);
    if (st.poseTimer > 0) {
      st.poseTimer -= dt;
      if (st.poseTimer <= 0) st.posePressed = false;
    }

    const compact = this._isCompact();
    const padX = compact ? 52 : 76;
    const minY = compact ? 154 : 165;
    const maxY = this.h - (compact ? 116 : 95);

    // Move the couple smoothly (offset slightly above thumb on touch so finger never hides them!)
    const spd = 430;
    let dx = 0, dy = 0;
    if (this.keys.ArrowLeft || this.keys.KeyA) dx -= 1;
    if (this.keys.ArrowRight || this.keys.KeyD) dx += 1;
    if (this.keys.ArrowUp || this.keys.KeyW) dy -= 1;
    if (this.keys.ArrowDown || this.keys.KeyS) dy += 1;
    if (dx !== 0 || dy !== 0) {
      this.pointer.active = false;
      const len = Math.hypot(dx, dy);
      st.coupleX += (dx / len) * spd * dt;
      st.coupleY += (dy / len) * spd * dt;
    } else if (this.pointer.active) {
      const targetY = this.pointer.isTouch ? this.pointer.y - 42 : this.pointer.y;
      st.coupleX += (this.pointer.x - st.coupleX) * Math.min(1, dt * 10);
      st.coupleY += (targetY - st.coupleY) * Math.min(1, dt * 10);
    }
    st.coupleX = clamp(st.coupleX, padX, this.w - padX);
    st.coupleY = clamp(st.coupleY, minY + 35, maxY);

    // Move drifting Polaroid viewfinder frame (gets slightly livelier each round!)
    const speedScale = 1 + st.round * 0.2;
    st.frameX += st.frameVx * speedScale * dt;
    st.frameY += st.frameVy * speedScale * dt;
    const halfW = 105, halfH = 85;
    if (st.frameX < padX + halfW * 0.5) { st.frameX = padX + halfW * 0.5; st.frameVx = Math.abs(st.frameVx); }
    if (st.frameX > this.w - padX - halfW * 0.5) { st.frameX = this.w - padX - halfW * 0.5; st.frameVx = -Math.abs(st.frameVx); }
    if (st.frameY < minY + halfH * 0.5) { st.frameY = minY + halfH * 0.5; st.frameVy = Math.abs(st.frameVy); }
    if (st.frameY > maxY - halfH * 0.5) { st.frameY = maxY - halfH * 0.5; st.frameVy = -Math.abs(st.frameVy); }

    // Playful floating photobombers (gently bump you if touched!)
    for (const b of st.bombers) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < 50 || b.x > this.w - 50) b.vx *= -1;
      if (b.y < minY || b.y > maxY) b.vy *= -1;
      const dist = Math.hypot(b.x - st.coupleX, b.y - (st.coupleY - 26));
      if (dist < 42) {
        st.coupleX = clamp(st.coupleX + (st.coupleX - b.x) * 0.65, padX, this.w - padX);
        st.coupleY = clamp(st.coupleY + (st.coupleY - b.y) * 0.65, minY + 35, maxY);
      }
    }

    // Round shutter countdown!
    st.roundTimer -= dt;
    this.timeLeft = (st.maxRounds - st.round - 1) * 4 + Math.max(0, st.roundTimer);
    if (st.roundTimer <= 0) {
      this._snapPhotoRound();
    }
  }

  _snapPhotoRound() {
    const st = this.state;
    const theme = st.themes[st.round % st.themes.length];
    st.flashAlpha = 1;
    this.audio.playAction('shutter');

    // Score based on distance from center of Polaroid frame + Pose Bonus!
    const dist = Math.hypot(st.coupleX - st.frameX, (st.coupleY - 26) - st.frameY);
    const frameScore = clamp(Math.round(100 - dist * 0.72), 0, 100);
    const poseBonus = st.posePressed && frameScore >= 35 ? 120 : 0;
    const pts = frameScore * 3 + poseBonus;
    this.score += pts;

    if (frameScore >= 75) {
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this._spawnBurst(st.frameX, st.frameY, 18);
      this._addPopup(
        st.frameX,
        st.frameY - 40,
        `📸 ${frameScore}% FRAME PERFECT! +${pts}`,
        '#f59e0b',
        true
      );
    } else if (frameScore >= 40) {
      this._spawnBurst(st.frameX, st.frameY, 8);
      this._addPopup(st.frameX, st.frameY - 35, `📸 Nice Shot ${frameScore}%! +${pts}`, '#ff7597');
    } else {
      this.combo = 0;
      this.shake = 8;
      this._addPopup(st.frameX, st.frameY - 35, `😅 Missed the Frame! (${frameScore}%)`, '#8e849e');
    }

    st.snapshots.push({ pct: frameScore, emoji: theme.emoji, label: theme.label });
    st.round++;
    if (st.round >= st.maxRounds) {
      setTimeout(() => this._finishGame(), 650);
      this.phase = 'ending';
    } else {
      st.roundTimer = 4.0;
      st.posePressed = false;
      st.poseTimer = 0;
    }
  }

  _drawPhoto(ctx) {
    const st = this.state;
    const theme = st.themes[Math.min(st.round, st.themes.length - 1)];

    // Cozy warm photo studio backdrop with soft woven floor rug & glowing fairy-light garland
    const bg = ctx.createLinearGradient(0, 0, 0, this.h);
    bg.addColorStop(0, '#fae9dc');
    bg.addColorStop(0.65, '#f6dcd0');
    bg.addColorStop(1, '#ecc8bc');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.w, this.h);

    // Subtle soft studio spotlight + woven floor oval
    ctx.fillStyle = 'rgba(255, 250, 245, 0.45)';
    ctx.beginPath();
    ctx.ellipse(this.w * 0.5, this.h * 0.56, Math.min(340, this.w * 0.36), Math.min(180, this.h * 0.24), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 162, 160, 0.32)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draped glowing fairy light garland across studio wall
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const lx = (this.w / 12) * i;
      const ly = 72 + Math.sin((i / 12) * Math.PI) * 28;
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.strokeStyle = 'rgba(148, 108, 96, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    for (let i = 1; i < 12; i++) {
      const lx = (this.w / 12) * i;
      const ly = 72 + Math.sin((i / 12) * Math.PI) * 28;
      const glow = 0.65 + 0.35 * Math.sin(this.timeSec * 3 + i);
      ctx.fillStyle = `rgba(255, 214, 128, ${0.35 * glow})`;
      ctx.beginPath(); ctx.arc(lx, ly, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff5cf';
      ctx.beginPath(); ctx.arc(lx, ly, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Mini Polaroid strip showing snapped rounds at top center (auto-fits portrait phones!)
    const compact = this._isCompact();
    const slotW = compact ? Math.min(54, Math.floor((this.w - 36) / st.maxRounds) - 6) : 54;
    const slotGap = compact ? 6 : 10;
    const stepW = slotW + slotGap;
    const stripW = st.maxRounds * stepW - slotGap;
    const sx0 = (this.w - stripW) * 0.5;
    for (let i = 0; i < st.maxRounds; i++) {
      const px = sx0 + i * stepW;
      const py = compact ? 74 : 92;
      const ph = compact ? 54 : 62;
      ctx.fillStyle = '#fffdf9';
      roundRectPath(ctx, px, py, slotW, ph, 6);
      ctx.fill();
      ctx.strokeStyle = i === st.round ? '#ff5d8f' : 'rgba(170, 130, 135, 0.35)';
      ctx.lineWidth = i === st.round ? 2.5 : 1.2;
      ctx.stroke();

      const snap = st.snapshots[i];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const innerW = slotW - 8;
      const innerH = ph - 24;
      if (snap) {
        ctx.fillStyle = snap.pct >= 75 ? '#ffe3ec' : '#f3ece8';
        ctx.fillRect(px + 4, py + 4, innerW, innerH);
        ctx.font = compact ? '17px sans-serif' : '20px sans-serif';
        ctx.fillText(snap.emoji, px + slotW * 0.5, py + 4 + innerH * 0.52);
        ctx.font = '700 10px "Quicksand", sans-serif';
        ctx.fillStyle = snap.pct >= 75 ? '#d94b75' : '#7b6268';
        ctx.fillText(`${snap.pct}%`, px + slotW * 0.5, py + ph - 10);
      } else {
        ctx.fillStyle = '#f2e8e4';
        ctx.fillRect(px + 4, py + 4, innerW, innerH);
        ctx.font = '700 11px "Quicksand", sans-serif';
        ctx.fillStyle = '#b4949a';
        ctx.fillText(`#${i + 1}`, px + slotW * 0.5, py + 4 + innerH * 0.52);
      }
    }

    // Photobombers drifting around playfully
    for (const b of st.bombers) {
      ctx.save();
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.emoji, b.x, b.y);
      ctx.restore();
    }

    // Couple moving together!
    const cam = makeStageCam(1.22);
    const activePose = st.posePressed ? theme.pose : 'idle';
    drawChibiCharacter(ctx, cam, { x: st.coupleX - 24, y: st.coupleY }, this.timeSec, {
      isPartner: false, pose: activePose, facing: 1, blush: st.posePressed ? 0.85 : 0.45
    });
    drawChibiCharacter(ctx, cam, { x: st.coupleX + 24, y: st.coupleY }, this.timeSec, {
      isPartner: true, pose: activePose, facing: -1, blush: st.posePressed ? 0.9 : 0.55
    });

    // Moving Polaroid Camera Viewfinder Overlay!
    const fw = 212, fh = 168;
    const fx = st.frameX - fw * 0.5;
    const fy = st.frameY - fh * 0.5;
    const urgent = st.roundTimer < 1.2;

    // Subtle rose-gold dashed frame inside white camera brackets so viewfinder pops crisply!
    ctx.save();
    ctx.strokeStyle = urgent ? 'rgba(255, 79, 118, 0.55)' : 'rgba(232, 114, 148, 0.42)';
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 2;
    ctx.strokeRect(fx + 6, fy + 6, fw - 12, fh - 12);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = urgent ? '#ff4f76' : '#ffffff';
    ctx.lineWidth = 4.5;
    // Four crisp camera corner L-brackets
    const bLen = 28;
    const corners = [
      [fx, fy, 1, 1], [fx + fw, fy, -1, 1],
      [fx, fy + fh, 1, -1], [fx + fw, fy + fh, -1, -1]
    ];
    corners.forEach(([cx, cy, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + sx * bLen, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * bLen);
      ctx.stroke();
    });

    // Center focus crosshair
    ctx.strokeStyle = urgent ? 'rgba(255, 79, 118, 0.9)' : 'rgba(232, 114, 148, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(st.frameX, st.frameY, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Prompt pill on top of viewfinder
    const labelText = `${theme.emoji} ${theme.label} • SNAP in ${Math.max(1, Math.ceil(st.roundTimer))}s!`;
    ctx.font = '700 13px "Quicksand", sans-serif';
    const tw = ctx.measureText(labelText).width;
    ctx.fillStyle = urgent ? 'rgba(235, 62, 102, 0.94)' : 'rgba(42, 24, 34, 0.86)';
    roundRectPath(ctx, st.frameX - tw * 0.5 - 14, fy - 34, tw + 28, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, st.frameX, fy - 21);
    ctx.restore();

    // Camera Flash white wash
    if (st.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 252, 248, ${st.flashAlpha})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }
  }

  // =========================================================================
  // MAIN RENDER DISPATCHER (Stage + Countdown + Particles + Popups)
  // =========================================================================
  _render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    if (this.gameId === 'claw') this._drawClaw(ctx);
    else if (this.gameId === 'pancake') this._drawPancake(ctx);
    else if (this.gameId === 'rhythm') this._drawRhythm(ctx);
    else if (this.gameId === 'photo') this._drawPhoto(ctx);

    // Draw particles
    for (const pt of this.particles) {
      const a = Math.max(0, 1 - pt.age / pt.life);
      if (pt.kind === 'heart') {
        drawHeart(ctx, pt.x, pt.y, pt.size, pt.color, a);
      } else {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Draw juicy Mario Party score popups
    for (const p of this.popups) {
      const a = Math.max(0, 1 - Math.max(0, p.age - 0.45) / 0.6);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `700 ${p.big ? 24 : 17}px "Quicksand", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }

    // Big Mario Party–style 3 - 2 - 1 Countdown Overlay!
    if (this.phase === 'countdown') {
      const num = Math.max(1, Math.ceil(this.countdownTimer));
      const frac = this.countdownTimer - Math.floor(this.countdownTimer);
      const scale = 1 + frac * 0.45;
      const def = MINIGAME_MAP[this.gameId];

      ctx.fillStyle = 'rgba(22, 12, 26, 0.48)';
      ctx.fillRect(0, 0, this.w, this.h);

      ctx.save();
      ctx.translate(this.w * 0.5, this.h * 0.44);
      ctx.scale(scale, scale);
      ctx.font = '700 84px "Quicksand", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(String(num), 0, 0);
      ctx.fillStyle = '#ff5d8f';
      ctx.fillText(String(num), 0, 0);
      ctx.restore();

      // Clear 1-line rule banner below countdown (adapts hint for touch phones!)
      const isTouch = 'ontouchstart' in window || this._isCompact();
      ctx.save();
      ctx.font = '700 15px "Quicksand", sans-serif';
      const maxW = Math.min(this.w - 28, 540);
      ctx.fillStyle = 'rgba(255, 250, 245, 0.96)';
      roundRectPath(ctx, (this.w - maxW) * 0.5, this.h * 0.59, maxW, 64, 18);
      ctx.fill();
      ctx.fillStyle = '#4a3134';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${def.emoji} ${def.title}`, this.w * 0.5, this.h * 0.59 + 21);
      ctx.font = `600 ${this._isCompact() ? 12 : 13}px "Quicksand", sans-serif`;
      ctx.fillStyle = '#7f5e62';
      ctx.fillText(isTouch && def.touchHint ? def.touchHint : def.controlsHint, this.w * 0.5, this.h * 0.59 + 44);
      ctx.restore();
    }

    ctx.restore();
  }
}
