// Web Audio Multi-Track Song Synthesizer & Beat-Locked Rhythm Chart Engine!
// 4 distinct romantic music styles with real melodies, chords, bass, drums, and
// difficulty-scaled charts (Sweet / Groovy / Fever) featuring Tap, Hold Ribbon & Double-Chord notes!

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
  C6: 1046.50, D6: 1174.66, E6: 1318.51
};

export const RHYTHM_DIFFICULTIES = [
  {
    id: 'easy',
    label: 'Sweet',
    emoji: '🌸',
    desc: 'Gentle melody beats • Single taps',
    travelTime: 1.55,
    scoreMult: 1.0
  },
  {
    id: 'normal',
    label: 'Groovy',
    emoji: '💕',
    desc: 'Bouncy rhythms • Hold ribbons & chords',
    travelTime: 1.28,
    scoreMult: 1.25
  },
  {
    id: 'hard',
    label: 'Fever',
    emoji: '🔥',
    desc: 'Fast arcade runs • Frequent holds & chords!',
    travelTime: 1.02,
    scoreMult: 1.55
  }
];

export const RHYTHM_SONGS = [
  {
    id: 'lofi',
    title: 'Midnight Cocoa',
    genre: 'Cozy Lo-Fi Chill',
    emoji: '☕',
    bpm: 96,
    totalBeats: 48, // 30s
    theme: { bgTop: '#2f1f36', bgBot: '#191224', accent: '#ffb38a', feverTop: '#4c2648', spot: 'rgba(255, 198, 138, 0.22)' },
    leadWave: 'sine',
    padWave: 'triangle',
    drumStyle: 'lofi',
    // Chords per 4-beat bar (repeating 4-bar jazz progression x 3 sections)
    chords: [
      ['C4', 'E4', 'G4', 'B4'], ['A3', 'C4', 'E4', 'G4'], ['D4', 'F4', 'A4', 'C5'], ['G3', 'B3', 'D4', 'F4']
    ],
    bass: ['C3', 'A3', 'D3', 'G3'],
    // Hand-crafted catchy 16-beat lo-fi melody phrase [beatOffset, note, durBeats, laneHint]
    phraseA: [
      [0, 'E5', 1.0, 1], [1.5, 'G5', 0.5, 2], [2, 'E5', 1.0, 1], [3, 'D5', 1.0, 0],
      [4, 'C5', 1.5, 0], [5.5, 'E5', 0.5, 1], [6, 'G5', 1.0, 2], [7, 'E5', 1.0, 1],
      [8, 'F5', 1.0, 2], [9, 'E5', 0.5, 1], [9.5, 'D5', 0.5, 0], [10, 'C5', 1.5, 0], [11.5, 'D5', 0.5, 1],
      [12, 'E5', 1.0, 1], [13, 'D5', 1.0, 0], [14, 'B4', 1.5, 1]
    ],
    phraseB: [
      [0, 'G5', 0.75, 2], [0.75, 'A5', 0.75, 2], [1.5, 'G5', 0.5, 1], [2, 'E5', 1.0, 1], [3, 'C5', 1.0, 0],
      [4, 'E5', 0.5, 1], [4.5, 'G5', 0.5, 2], [5, 'A5', 1.0, 2], [6, 'G5', 1.0, 1], [7, 'E5', 1.0, 0],
      [8, 'F5', 0.5, 1], [8.5, 'G5', 0.5, 2], [9, 'A5', 1.0, 2], [10, 'F5', 1.0, 1], [11, 'D5', 1.0, 0],
      [12, 'G5', 1.0, 2], [13, 'E5', 0.5, 1], [13.5, 'D5', 0.5, 0], [14, 'C5', 1.8, 1]
    ]
  },
  {
    id: 'jpop',
    title: 'Sakura Heartbeat',
    genre: 'Cute J-Pop Idol',
    emoji: '🌸',
    bpm: 126,
    totalBeats: 64, // ~30.5s
    theme: { bgTop: '#3e1e3c', bgBot: '#1c1126', accent: '#ff7aa8', feverTop: '#5e2252', spot: 'rgba(255, 138, 192, 0.25)' },
    leadWave: 'triangle',
    padWave: 'sine',
    drumStyle: 'jpop',
    // Classic sparkling Japanese "Royal Road" (IV - V - iii - vi) progression!
    chords: [
      ['F4', 'A4', 'C5', 'E5'], ['G4', 'B4', 'D5', 'F5'], ['E4', 'G4', 'B4', 'D5'], ['A3', 'C4', 'E4', 'G4']
    ],
    bass: ['F3', 'G3', 'E3', 'A3'],
    phraseA: [
      [0, 'A5', 0.5, 2], [0.5, 'G5', 0.5, 1], [1, 'F5', 0.5, 0], [1.5, 'G5', 0.5, 1], [2, 'A5', 1.0, 2], [3, 'C6', 1.0, 2],
      [4, 'B5', 0.5, 2], [4.5, 'A5', 0.5, 1], [5, 'G5', 1.0, 1], [6, 'D5', 1.0, 0], [7, 'G5', 1.0, 1],
      [8, 'G5', 0.5, 1], [8.5, 'A5', 0.5, 2], [9, 'B5', 1.0, 2], [10, 'E5', 1.0, 0], [11, 'G5', 1.0, 1],
      [12, 'A5', 0.5, 2], [12.5, 'G5', 0.5, 1], [13, 'E5', 1.0, 0], [14, 'C5', 1.5, 1]
    ],
    phraseB: [
      [0, 'C6', 0.5, 2], [0.5, 'A5', 0.5, 1], [1, 'F5', 0.5, 0], [1.5, 'A5', 0.5, 1], [2, 'C6', 0.5, 2], [2.5, 'D6', 0.5, 2], [3, 'C6', 1.0, 1],
      [4, 'B5', 0.5, 2], [4.5, 'G5', 0.5, 1], [5, 'D5', 0.5, 0], [5.5, 'G5', 0.5, 1], [6, 'B5', 1.0, 2], [7, 'A5', 1.0, 1],
      [8, 'G5', 0.5, 1], [8.5, 'E5', 0.5, 0], [9, 'G5', 0.5, 1], [9.5, 'B5', 0.5, 2], [10, 'E6', 1.0, 2], [11, 'D6', 1.0, 1],
      [12, 'C6', 0.5, 2], [12.5, 'B5', 0.5, 1], [13, 'A5', 0.5, 0], [13.5, 'G5', 0.5, 1], [14, 'A5', 1.8, 1]
    ]
  },
  {
    id: 'piano',
    title: 'Starlight Waltz',
    genre: 'Romantic Piano',
    emoji: '🎹',
    bpm: 112,
    totalBeats: 56, // 30s
    theme: { bgTop: '#1d2442', bgBot: '#111529', accent: '#ffd479', feverTop: '#32305c', spot: 'rgba(255, 224, 148, 0.24)' },
    leadWave: 'sine',
    padWave: 'sine',
    drumStyle: 'waltz',
    chords: [
      ['C4', 'E4', 'G4', 'C5'], ['G3', 'B3', 'D4', 'G4'], ['A3', 'C4', 'E4', 'A4'], ['F3', 'A3', 'C4', 'F4']
    ],
    bass: ['C3', 'G3', 'A3', 'F3'],
    phraseA: [
      [0, 'G5', 1.0, 1], [1, 'E5', 0.5, 0], [1.5, 'G5', 0.5, 1], [2, 'C6', 1.5, 2], [3.5, 'B5', 0.5, 2],
      [4, 'B5', 1.0, 2], [5, 'G5', 1.0, 1], [6, 'D5', 1.5, 0], [7.5, 'G5', 0.5, 1],
      [8, 'A5', 1.0, 2], [9, 'E5', 0.5, 0], [9.5, 'A5', 0.5, 2], [10, 'C6', 1.0, 2], [11, 'B5', 1.0, 1],
      [12, 'A5', 1.0, 1], [13, 'F5', 1.0, 0], [14, 'G5', 1.8, 1]
    ],
    phraseB: [
      [0, 'E6', 1.0, 2], [1, 'D6', 0.5, 1], [1.5, 'C6', 0.5, 0], [2, 'G5', 1.0, 1], [3, 'C6', 1.0, 2],
      [4, 'D6', 0.5, 2], [4.5, 'B5', 0.5, 1], [5, 'G5', 1.0, 0], [6, 'B5', 1.0, 1], [7, 'D6', 1.0, 2],
      [8, 'C6', 0.5, 2], [8.5, 'A5', 0.5, 1], [9, 'E5', 1.0, 0], [10, 'A5', 0.5, 1], [10.5, 'C6', 0.5, 2], [11, 'E6', 1.0, 2],
      [12, 'D6', 1.0, 1], [13, 'C6', 0.5, 0], [13.5, 'B5', 0.5, 1], [14, 'C6', 1.8, 1]
    ]
  },
  {
    id: 'citypop',
    title: 'Harbour Lights',
    genre: 'Retro City-Pop',
    emoji: '🌃',
    bpm: 118,
    totalBeats: 60, // ~30.5s
    theme: { bgTop: '#2b1d4a', bgBot: '#141128', accent: '#b794f4', feverTop: '#4a2368', spot: 'rgba(183, 148, 244, 0.26)' },
    leadWave: 'sawtooth',
    padWave: 'triangle',
    drumStyle: 'citypop',
    // Funky Tokyo City-Pop chords (Fm7 - Bb7 - EbMaj7 - Cm7)!
    chords: [
      ['F4', 'Ab4', 'C5', 'Eb5'], ['Bb3', 'D4', 'F4', 'Ab4'], ['Eb4', 'G4', 'Bb4', 'D5'], ['C4', 'Eb4', 'G4', 'Bb4']
    ],
    bass: ['F3', 'Bb3', 'Eb3', 'C3'],
    phraseA: [
      [0, 'C5', 0.5, 0], [0.5, 'Eb5', 0.5, 1], [1, 'F5', 0.5, 2], [1.5, 'Ab5', 1.0, 2], [2.5, 'G5', 0.5, 1], [3, 'F5', 1.0, 0],
      [4, 'F5', 0.5, 1], [4.5, 'G5', 0.5, 2], [5, 'Ab5', 1.0, 2], [6, 'F5', 0.5, 1], [6.5, 'D5', 0.5, 0], [7, 'F5', 1.0, 1],
      [8, 'G5', 0.5, 1], [8.5, 'Bb5', 0.5, 2], [9, 'G5', 1.0, 1], [10, 'Eb5', 1.0, 0], [11, 'G5', 1.0, 1],
      [12, 'F5', 0.5, 1], [12.5, 'Eb5', 0.5, 0], [13, 'C5', 1.0, 0], [14, 'Eb5', 1.5, 1]
    ],
    phraseB: [
      [0, 'Ab5', 0.5, 2], [0.5, 'G5', 0.5, 1], [1, 'F5', 0.5, 0], [1.5, 'Eb5', 0.5, 1], [2, 'F5', 0.5, 2], [2.5, 'Ab5', 0.5, 2], [3, 'C6', 1.0, 2],
      [4, 'Bb5', 0.5, 2], [4.5, 'Ab5', 0.5, 1], [5, 'F5', 0.5, 0], [5.5, 'Ab5', 0.5, 1], [6, 'Bb5', 1.0, 2], [7, 'G5', 1.0, 1],
      [8, 'G5', 0.5, 1], [8.5, 'Eb5', 0.5, 0], [9, 'G5', 0.5, 1], [9.5, 'Bb5', 0.5, 2], [10, 'D6', 1.0, 2], [11, 'Bb5', 1.0, 1],
      [12, 'C6', 0.5, 2], [12.5, 'Bb5', 0.5, 1], [13, 'Ab5', 0.5, 0], [13.5, 'G5', 0.5, 1], [14, 'Eb5', 1.8, 1]
    ]
  }
];

export const RHYTHM_SONG_MAP = Object.fromEntries(RHYTHM_SONGS.map((s) => [s.id, s]));
export const RHYTHM_DIFF_MAP = Object.fromEntries(RHYTHM_DIFFICULTIES.map((d) => [d.id, d]));

// Build the complete melody timeline + beat-locked player note chart for any (song, difficulty)!
export function buildRhythmTrack(songId, diffId) {
  const song = RHYTHM_SONG_MAP[songId] || RHYTHM_SONGS[0];
  const diff = RHYTHM_DIFF_MAP[diffId] || RHYTHM_DIFFICULTIES[1];
  const secPerBeat = 60 / song.bpm;
  const leadInBeats = 4; // 4-beat musical count-in so first note glides smoothly down!

  const melodyEvents = []; // Every musical melody note to play
  const chartNotes = [];   // Player-interactive Tap / Hold / Double-Chord notes locked to exact beats!

  const numPhrases = Math.ceil(song.totalBeats / 16);
  let noteUid = 1;

  for (let p = 0; p < numPhrases; p++) {
    const baseBeat = leadInBeats + p * 16;
    const isChorus = p >= 1 && (p % 2 === 1 || p === numPhrases - 1);
    const phrase = isChorus ? song.phraseB : song.phraseA;

    for (let idx = 0; idx < phrase.length; idx++) {
      const [offset, pitch, durBeats, laneHint] = phrase[idx];
      const beat = baseBeat + offset;
      if (beat - leadInBeats >= song.totalBeats - 1) continue;

      const time = beat * secPerBeat;
      const durSec = durBeats * secPerBeat;
      melodyEvents.push({ beat, time, pitch, durSec, isChorus });

      // Decide chart notes for this melody note based on chosen Difficulty!
      const isWholeBeat = Math.abs(offset - Math.round(offset)) < 0.01;
      const isDownbeat = Math.abs(offset % 4) < 0.01;
      const isHalfBeat = Math.abs((offset * 2) - Math.round(offset * 2)) < 0.01;

      if (diff.id === 'easy') {
        // SWEET (Easy): Only whole-beat melody anchors + clean single taps!
        if (!isWholeBeat) continue;
        // Skip occasional busy 3rd beat in verse to keep it super breezy
        if (!isChorus && Math.round(offset) % 4 === 3 && idx % 2 === 1) continue;
        chartNotes.push({
          id: noteUid++,
          beat,
          time,
          lane: laneHint,
          kind: 'tap',
          holdDur: 0,
          endTime: time,
          pitch,
          chordGroup: null
        });
      } else if (diff.id === 'normal') {
        // GROOVY (Normal): Whole beats + catchy chorus half-beats + Hold Ribbons + Chorus Downbeat Chords!
        if (!isHalfBeat) continue;
        if (!isChorus && !isWholeBeat && idx % 2 === 1) continue;

        if (durBeats >= 1.45) {
          // Long melody note becomes a glowing HOLD RIBBON!
          const holdBeats = Math.min(durBeats - 0.25, 1.5);
          const holdDur = holdBeats * secPerBeat;
          chartNotes.push({
            id: noteUid++,
            beat,
            time,
            lane: laneHint,
            kind: 'hold',
            holdDur,
            endTime: time + holdDur,
            pitch,
            chordGroup: null
          });
        } else if (isChorus && isDownbeat) {
          // Chorus downbeat becomes a DOUBLE-TAP HARMONY CHORD!
          const otherLane = laneHint === 2 ? 0 : 2;
          const gid = `cg_${beat}`;
          chartNotes.push({
            id: noteUid++, beat, time, lane: laneHint, kind: 'chord', holdDur: 0, endTime: time, pitch, chordGroup: gid
          });
          chartNotes.push({
            id: noteUid++, beat, time, lane: otherLane, kind: 'chord', holdDur: 0, endTime: time, pitch, chordGroup: gid
          });
        } else {
          chartNotes.push({
            id: noteUid++, beat, time, lane: laneHint, kind: 'tap', holdDur: 0, endTime: time, pitch, chordGroup: null
          });
        }
      } else {
        // FEVER (Hard): Every melody note & syncopation + frequent Hold Ribbons + Double-Chords + extra beat fills!
        if (durBeats >= 1.35) {
          const holdBeats = Math.min(durBeats - 0.2, 1.5);
          const holdDur = holdBeats * secPerBeat;
          chartNotes.push({
            id: noteUid++,
            beat,
            time,
            lane: laneHint,
            kind: 'hold',
            holdDur,
            endTime: time + holdDur,
            pitch,
            chordGroup: null
          });
        } else if (isDownbeat || (isChorus && Math.abs(offset % 2) < 0.01 && idx % 3 === 0)) {
          const otherLane = (laneHint + 2) % 3;
          const gid = `cg_${beat}_${idx}`;
          chartNotes.push({
            id: noteUid++, beat, time, lane: laneHint, kind: 'chord', holdDur: 0, endTime: time, pitch, chordGroup: gid
          });
          chartNotes.push({
            id: noteUid++, beat, time, lane: otherLane, kind: 'chord', holdDur: 0, endTime: time, pitch, chordGroup: gid
          });
        } else {
          // Add playful crossover diversity on fast runs
          const variedLane = (isChorus && !isWholeBeat) ? (laneHint + 1) % 3 : laneHint;
          chartNotes.push({
            id: noteUid++, beat, time, lane: variedLane, kind: 'tap', holdDur: 0, endTime: time, pitch, chordGroup: null
          });
        }
      }
    }
  }

  // Sort chart by time cleanly
  chartNotes.sort((a, b) => a.time - b.time || a.lane - b.lane);

  return {
    song,
    diff,
    secPerBeat,
    leadInBeats,
    totalDuration: (leadInBeats + song.totalBeats + 2) * secPerBeat,
    melodyEvents,
    chartNotes
  };
}

// Live Web Audio Look-Ahead Music Scheduler synced directly to AudioContext.currentTime!
export class RhythmMusicPlayer {
  constructor(cozyAudio) {
    this.cozyAudio = cozyAudio;
    this.playing = false;
    this.startCtxTime = 0;
    this.track = null;
    this._nextBeat = 0;
    this._nextMelodyIdx = 0;
    this._timer = null;
    this._noiseBuf = null;
  }

  _getCtx() {
    if (this.cozyAudio.muted) return null;
    return this.cozyAudio._ensure();
  }

  _getNoiseBuffer(ctx) {
    if (this._noiseBuf) return this._noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  // Quick 2.2-second music preview for the Song Picker!
  previewSong(songId) {
    this.stop();
    const track = buildRhythmTrack(songId, 'easy');
    const ctx = this._getCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.04;
    const spb = track.secPerBeat;
    // Play first 4 beats of chords + drums + melody snippet!
    const song = track.song;
    this._scheduleChord(ctx, song, 0, t0, spb * 4);
    this._scheduleBass(ctx, song, 0, t0, spb * 3.8);
    for (let b = 0; b < 4; b++) {
      this._scheduleDrums(ctx, song.drumStyle, b, t0 + b * spb, spb);
    }
    for (const ev of song.phraseA) {
      if (ev[0] < 4) {
        this._scheduleLead(ctx, song, ev[1], t0 + ev[0] * spb, ev[2] * spb, false);
      }
    }
  }

  start(track) {
    this.stop();
    this.track = track;
    this.playing = true;
    const ctx = this._getCtx();
    this.startCtxTime = ctx ? ctx.currentTime + 0.08 : performance.now() / 1000;
    this._usePerfClock = !ctx;
    this._nextBeat = 0;
    this._nextMelodyIdx = 0;

    const lookAhead = () => {
      if (!this.playing) return;
      this._scheduleWindow();
    };
    lookAhead();
    this._timer = setInterval(lookAhead, 35);
  }

  getSongTime() {
    if (!this.playing) return 0;
    const ctx = this.cozyAudio.ctx;
    if (ctx && !this._usePerfClock) {
      return ctx.currentTime - this.startCtxTime;
    }
    return performance.now() / 1000 - this.startCtxTime;
  }

  stop() {
    this.playing = false;
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }

  _scheduleWindow() {
    const ctx = this._getCtx();
    if (!ctx || !this.track) return;

    const song = this.track.song;
    const spb = this.track.secPerBeat;
    const leadIn = this.track.leadInBeats;
    const horizon = ctx.currentTime + 0.16;

    // 1. Schedule beats (count-in clicks, chords, bass, drums!)
    while (this._nextBeat < leadIn + song.totalBeats) {
      const when = this.startCtxTime + this._nextBeat * spb;
      if (when > horizon) break;

      if (this._nextBeat < leadIn) {
        // Soft woodblock count-in click!
        this._scheduleClick(ctx, when, this._nextBeat === 0);
      } else {
        const songBeat = this._nextBeat - leadIn;
        const barIdx = Math.floor(songBeat / 4);
        const beatInBar = songBeat % 4;
        if (beatInBar === 0) {
          this._scheduleChord(ctx, song, barIdx, when, spb * 3.9);
          this._scheduleBass(ctx, song, barIdx, when, spb * 1.8);
        } else if (beatInBar === 2) {
          this._scheduleBass(ctx, song, barIdx, when, spb * 1.7);
        }
        this._scheduleDrums(ctx, song.drumStyle, songBeat, when, spb);
      }
      this._nextBeat++;
    }

    // 2. Schedule melody notes exactly on the chart's melody beats!
    const mel = this.track.melodyEvents;
    while (this._nextMelodyIdx < mel.length) {
      const ev = mel[this._nextMelodyIdx];
      const when = this.startCtxTime + ev.time;
      if (when > horizon) break;
      this._scheduleLead(ctx, song, ev.pitch, when, ev.durSec, ev.isChorus);
      this._nextMelodyIdx++;
    }
  }

  _scheduleClick(ctx, when, accent) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 880 : 660, when);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.07, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(when); osc.stop(when + 0.11);
  }

  _scheduleLead(ctx, song, pitch, when, dur, isChorus) {
    const freq = NOTE_FREQ[pitch] || 523.25;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = song.leadWave;
    osc.frequency.setValueAtTime(freq, when);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, when);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(song.leadWave === 'sawtooth' ? 1900 : 3200, when);

    const vol = (song.leadWave === 'sawtooth' ? 0.045 : 0.085) * (isChorus ? 1.15 : 1.0);
    const len = Math.max(0.18, dur);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(vol, when + 0.018);
    gain.gain.exponentialRampToValueAtTime(vol * 0.45, when + len * 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + len + 0.12);

    const otGain = ctx.createGain();
    otGain.gain.setValueAtTime(0.18, when);

    osc.connect(filter);
    overtone.connect(otGain); otGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(when); overtone.start(when);
    osc.stop(when + len + 0.16); overtone.stop(when + len + 0.16);
  }

  _scheduleChord(ctx, song, barIdx, when, dur) {
    const notes = song.chords[barIdx % song.chords.length];
    notes.forEach((n, idx) => {
      const freq = NOTE_FREQ[n];
      if (!freq) return;
      const t = when + (song.id === 'piano' ? idx * 0.055 : 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = song.padWave;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.026, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.05);
    });
  }

  _scheduleBass(ctx, song, barIdx, when, dur) {
    const freq = NOTE_FREQ[song.bass[barIdx % song.bass.length]] || 130.81;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.075, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(when); osc.stop(when + dur + 0.05);
  }

  _scheduleDrums(ctx, style, beat, when, spb) {
    const b = beat % 4;
    // Kick
    if (style === 'jpop' || style === 'citypop' || b === 0 || (style === 'lofi' && b === 2)) {
      this._kick(ctx, when, style === 'waltz' ? 0.045 : 0.11);
    }
    // Snare / soft clap on 2 & 4
    if ((style !== 'waltz' && (b === 1 || b === 3)) || (style === 'waltz' && b === 2)) {
      this._snare(ctx, when, style === 'lofi' ? 0.045 : 0.065);
    }
    // Hi-hat on 8th beats!
    this._hat(ctx, when, 0.022);
    if (style !== 'waltz') {
      this._hat(ctx, when + spb * 0.5, 0.016);
    }
  }

  _kick(ctx, when, vol) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.11);
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(when); osc.stop(when + 0.16);
  }

  _snare(ctx, when, vol) {
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.setValueAtTime(1200, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.11);
    src.connect(flt); flt.connect(g); g.connect(ctx.destination);
    src.start(when); src.stop(when + 0.12);
  }

  _hat(ctx, when, vol) {
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.setValueAtTime(6200, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
    src.connect(flt); flt.connect(g); g.connect(ctx.destination);
    src.start(when); src.stop(when + 0.05);
  }
}
