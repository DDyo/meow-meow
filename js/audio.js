// Gentle cozy Web Audio synthesizer (warm music-box chimes, Sims-style whim fanfares,
// cat purr chime, cooking perfect ding, and toggleable vinyl lo-fi music-box loop!)

export class CozyAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.vinylPlaying = false;
    this._vinylTimer = null;
    this._vinylStep = 0;
  }

  _ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(flag) {
    this.muted = !!flag;
    if (this.muted && this.vinylPlaying) {
      this._stopVinylTimer();
    } else if (!this.muted && this.vinylPlaying) {
      this._startVinylTimer();
    }
  }

  toggleVinyl() {
    this.vinylPlaying = !this.vinylPlaying;
    if (this.vinylPlaying && !this.muted) {
      this._startVinylTimer();
    } else {
      this._stopVinylTimer();
    }
    return this.vinylPlaying;
  }

  _startVinylTimer() {
    this._stopVinylTimer();
    // Soft dreamy Cmaj7 -> Am7 -> Fmaj7 -> G6 music-box arpeggio loop
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63]
    ];
    const playTick = () => {
      if (!this.vinylPlaying || this.muted) return;
      const chord = chords[Math.floor(this._vinylStep / 4) % chords.length];
      const note = chord[this._vinylStep % 4];
      this._playNote(note * 2, 0, 1.35, 0.024, 'sine');
      if (this._vinylStep % 4 === 0) {
        this._playNote(chord[0], 0, 1.8, 0.022, 'triangle');
      }
      this._vinylStep++;
    };
    playTick();
    this._vinylTimer = setInterval(playTick, 760);
  }

  _stopVinylTimer() {
    if (this._vinylTimer) {
      clearInterval(this._vinylTimer);
      this._vinylTimer = null;
    }
  }

  _playNote(freq, delay, duration = 0.55, volume = 0.08, type = 'sine') {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    harmGain.gain.setValueAtTime(0.0001, now);
    harmGain.gain.exponentialRampToValueAtTime(volume * 0.22, now + 0.02);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.65);

    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harm.start(now);
    osc.stop(now + duration + 0.05);
    harm.stop(now + duration + 0.05);
  }

  playAction(actionId) {
    if (this.muted) return;
    switch (actionId) {
      case 'kiss':
        [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, i) =>
          this._playNote(f, i * 0.085, 0.95, 0.075)
        );
        break;
      case 'hug':
        [392.0, 493.88, 587.33, 783.99].forEach((f, i) =>
          this._playNote(f, i * 0.07, 0.85, 0.07)
        );
        break;
      case 'cuddle':
      case 'movie':
        [349.23, 440.0, 523.25, 659.25].forEach((f, i) =>
          this._playNote(f, i * 0.11, 1.05, 0.068)
        );
        break;
      case 'sleep':
        [587.33, 523.25, 440.0, 392.0].forEach((f, i) =>
          this._playNote(f, i * 0.16, 1.15, 0.055)
        );
        break;
      case 'eat':
      case 'cook':
      case 'boba':
        [440.0, 554.37, 659.25].forEach((f, i) =>
          this._playNote(f, i * 0.09, 0.65, 0.065)
        );
        break;
      case 'dance':
      case 'stargaze':
        [523.25, 659.25, 783.99, 659.25, 880.0, 1046.5].forEach((f, i) =>
          this._playNote(f, i * 0.12, 0.95, 0.068)
        );
        break;
      case 'pillow':
      case 'joke':
        // Playful bouncy comedic arpeggio
        [523.25, 659.25, 587.33, 783.99].forEach((f, i) =>
          this._playNote(f, i * 0.065, 0.42, 0.07, 'triangle')
        );
        break;
      case 'hair':
      case 'forehead':
        [659.25, 880.0].forEach((f, i) =>
          this._playNote(f, i * 0.09, 0.7, 0.065)
        );
        break;
      case 'kitty':
        // Cute rising double meow-bell!
        this._playNote(783.99, 0, 0.25, 0.065);
        this._playNote(987.77, 0.11, 0.42, 0.065);
        break;
      case 'whim':
      case 'perfect':
        // Sims-inspired sparkling wish fulfilled fanfare!
        [587.33, 739.99, 880.0, 1174.66].forEach((f, i) =>
          this._playNote(f, i * 0.075, 0.95, 0.08)
        );
        break;
      case 'gift':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this._playNote(f, i * 0.07, 0.85, 0.075)
        );
        break;
      case 'milestone':
        [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98].forEach((f, i) =>
          this._playNote(f, i * 0.09, 1.3, 0.08)
        );
        break;
      case 'countdown':
        this._playNote(523.25, 0, 0.18, 0.08, 'triangle');
        break;
      case 'go':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this._playNote(f, i * 0.04, 0.42, 0.09, 'triangle')
        );
        break;
      case 'claw_drop':
        this._playNote(392.0, 0, 0.16, 0.06, 'triangle');
        this._playNote(329.63, 0.08, 0.2, 0.05, 'triangle');
        break;
      case 'claw_win':
      case 'pancake_perfect':
        [659.25, 880.0, 1046.5, 1318.51].forEach((f, i) =>
          this._playNote(f, i * 0.055, 0.55, 0.08)
        );
        break;
      case 'pancake_catch':
        this._playNote(587.33, 0, 0.18, 0.075, 'triangle');
        this._playNote(783.99, 0.05, 0.24, 0.065);
        break;
      case 'miss':
      case 'pancake_bonk':
        this._playNote(246.94, 0, 0.18, 0.07, 'sawtooth');
        this._playNote(196.0, 0.09, 0.24, 0.06, 'sawtooth');
        break;
      case 'shutter':
        this._playNote(1200, 0, 0.05, 0.09, 'square');
        this._playNote(880, 0.04, 0.28, 0.07, 'sine');
        break;
      case 'victory':
        // Jubilant Mario Party podium fanfare!
        [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51].forEach((f, i) =>
          this._playNote(f, i * 0.095, 0.72, 0.085, i % 2 === 0 ? 'triangle' : 'sine')
        );
        break;
      default:
        this._playNote(587.33, 0, 0.35, 0.05);
        break;
    }
  }

  playLaneNote(laneIdx, perfect = true) {
    if (this.muted) return;
    const notes = [523.25, 659.25, 783.99];
    const base = notes[laneIdx % notes.length];
    this._playNote(base, 0, 0.32, perfect ? 0.09 : 0.065, 'triangle');
    if (perfect) this._playNote(base * 1.5, 0.04, 0.38, 0.055, 'sine');
  }

  playRhythmPulse(step) {
    if (this.muted) return;
    const bass = [196.0, 220.0, 174.61, 196.0];
    const f = bass[Math.floor(step / 4) % bass.length];
    this._playNote(f, 0, 0.22, 0.045, 'triangle');
    if (step % 2 === 1) {
      this._playNote(f * 2, 0, 0.14, 0.028, 'sine');
    }
  }
}
