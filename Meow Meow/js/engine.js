// Autonomous Couple Life Simulation (24h Schedule), Sims-Inspired Needs/Whims/Moodlets,
// Clickable Room Objects, Living Flat Kitty, Gift Unlocks & Cooking Timing Mini-Game!

import { IsoCamera, clamp, drawHeart, getDaylightTheme } from './iso.js?v=mobile5';
import { CozyRoom } from './room.js?v=mobile5';
import { drawChibiCharacter, drawThoughtBubble, drawIntimacyFloat } from './characters.js?v=mobile5';

export const ACTIONS = [
  // TAB 1: AFFECTION
  {
    id: 'forehead',
    tab: 'affection',
    label: 'Forehead Kiss',
    emoji: '🌸',
    gain: 6,
    coins: 8,
    needs: { fun: 6 },
    duration: 4.5,
    cooldown: 3.0,
    spot: 'center',
    pose: 'forehead',
    whispers: [
      'A gentle forehead kiss that makes everything feel calm.',
      'Soft lips on her forehead — she smiles with closed eyes.',
      'Little quiet promise: "I’m right here with you."'
    ],
    herBubble: 'so sweet~ 🌸',
    himBubble: 'my favorite ♥'
  },
  {
    id: 'hug',
    tab: 'affection',
    label: 'Warm Hug',
    emoji: '🤗',
    gain: 9,
    coins: 10,
    needs: { fun: 8, energy: 4 },
    duration: 5.5,
    cooldown: 3.5,
    spot: 'center',
    pose: 'hug',
    whispers: [
      'Wrapped up tightly in each other’s arms in the warm flat.',
      'A long, swaying hug that melts the whole day away.',
      'Squeezing close until both of you let out a cozy sigh.'
    ],
    herBubble: 'don’t let go~',
    himBubble: 'warmest hug ♥'
  },
  {
    id: 'hair',
    tab: 'affection',
    label: 'Play w/ Hair',
    emoji: '💆',
    gain: 10,
    coins: 12,
    needs: { fun: 10, energy: 6 },
    duration: 6.2,
    cooldown: 4.0,
    spot: 'center',
    pose: 'hair',
    whispers: [
      'Gently stroking her soft hair while she leans happily into your hand.',
      'Playing softly with her hair until she almost purrs with comfort.',
      'Tender head pats that make her blush and smile.'
    ],
    herBubble: 'sooo relaxing~ 💆',
    himBubble: 'softest hair ♥'
  },
  {
    id: 'cuddle',
    tab: 'affection',
    label: 'Sofa Cuddle',
    emoji: '🛋️',
    gain: 13,
    coins: 14,
    needs: { energy: 12, fun: 10 },
    duration: 8.5,
    cooldown: 5.0,
    spot: 'sofa',
    pose: 'cuddle',
    whispers: [
      'She rests her head on your shoulder while you wrap your arm around her.',
      'Curled up together on the loveseat under the warm amber floor lamp.',
      'Zero plans, warm mugs nearby, just holding each other close.'
    ],
    herBubble: 'so comfy here 💕',
    himBubble: 'stay right here'
  },
  {
    id: 'kiss',
    tab: 'affection',
    label: 'Sweet Kiss',
    emoji: '💋',
    gain: 15,
    coins: 16,
    needs: { fun: 12 },
    duration: 5.2,
    cooldown: 4.5,
    spot: 'center',
    pose: 'kiss',
    whispers: [
      'Leaning in close for a soft, blushing kiss that makes hearts flutter!',
      'Time pauses for a heartbeat as you kiss under the fairy lights.',
      'Her cheeks turn rosy pink as she pulls you in for one more.'
    ],
    herBubble: 'mwah!! 💗',
    himBubble: 'love you so much ♥'
  },
  {
    id: 'dance',
    tab: 'affection',
    label: 'Slow Dance',
    emoji: '✨',
    gain: 18,
    coins: 20,
    needs: { fun: 24, energy: -4 },
    duration: 9.0,
    cooldown: 6.5,
    spot: 'center',
    pose: 'dance',
    whispers: [
      'Vinyl spinning softly as you sway together in the golden apartment glow.',
      'No fancy ballroom needed — just the two of you dancing in socks.',
      'Spinning slowly beneath the fairy lights, smiling ear to ear.'
    ],
    herBubble: 'my favorite song ✨',
    himBubble: 'may I have this dance?'
  },

  // TAB 2: FUN & DATES (The Sims / Cozy Love Game Activities!)
  {
    id: 'cook',
    tab: 'dates',
    label: 'Cook Together',
    emoji: '🍳',
    gain: 12,
    coins: 18,
    needs: { hunger: 32, fun: 14 },
    duration: 7.5,
    cooldown: 5.5,
    spot: 'kitchen',
    pose: 'cook',
    hasMiniGame: true,
    whispers: [
      'Cooking side-by-side at the kitchenette — stealing taste-tests together!',
      'Sizzling pan, warm aromas, and bumping elbows happily at the counter.'
    ],
    herBubble: 'taste this!! 🍳',
    himBubble: 'chef couple ✨'
  },
  {
    id: 'eat',
    tab: 'dates',
    label: 'Eat Meal',
    emoji: '🍜',
    gain: 10,
    coins: 12,
    needs: { hunger: 36, energy: 6 },
    duration: 8.0,
    cooldown: 4.5,
    spot: 'dining',
    pose: 'eat',
    whispers: [
      'Sharing a steaming home-cooked meal under the warm pendant light.',
      'Stealing a bite from each other’s bowls and laughing together.',
      'Everything tastes twice as good across the table from you.'
    ],
    herBubble: 'so yummy!! 🍜',
    himBubble: 'try a bite~'
  },
  {
    id: 'boba',
    tab: 'dates',
    label: 'Boba Date',
    emoji: '🧋',
    gain: 9,
    coins: 12,
    needs: { hunger: 18, fun: 16 },
    duration: 6.5,
    cooldown: 4.0,
    spot: 'sofa',
    pose: 'boba',
    whispers: [
      'Sipping sweet brown-sugar milk tea side-by-side on the loveseat!',
      'Trading sips to see whose boba order is better (hers always wins).'
    ],
    herBubble: 'extra pearls! 🧋',
    himBubble: 'sweet like you~'
  },
  {
    id: 'movie',
    tab: 'dates',
    label: 'Movie Night',
    emoji: '🎬',
    gain: 14,
    coins: 16,
    needs: { fun: 32, energy: 8, hunger: 8 },
    duration: 9.0,
    cooldown: 5.5,
    spot: 'sofa',
    pose: 'movie',
    whispers: [
      'Popcorn on the table, lights cozy-dim, snuggled close for Movie Night!',
      'Half-watching the rom-com, mostly sneaking glances at each other 🎬'
    ],
    herBubble: 'pass the popcorn 🍿',
    himBubble: 'best movie date ♥'
  },
  {
    id: 'pillow',
    tab: 'dates',
    label: 'Pillow Fight',
    emoji: '🛏️',
    gain: 12,
    coins: 16,
    needs: { fun: 34, energy: -6 },
    duration: 6.0,
    cooldown: 5.0,
    spot: 'bedside',
    pose: 'pillow',
    whispers: [
      'Feathers flying everywhere as a playful pillow fight erupts by the bed!',
      'Giggling nonstop while dodging fluffy pillows in socks!'
    ],
    herBubble: 'hey!! gotcha 😂',
    himBubble: 'truce!! haha 🛏️'
  },
  {
    id: 'stargaze',
    tab: 'dates',
    label: 'Window View',
    emoji: '🌃',
    gain: 11,
    coins: 14,
    needs: { fun: 18, energy: 6 },
    duration: 7.0,
    cooldown: 4.5,
    spot: 'window',
    pose: 'stargaze',
    whispers: [
      'Standing hand-in-hand by the window watching the harbour lights shimmer.',
      'Reminds you both of that magical beach night under the city lights ✨'
    ],
    herBubble: 'just like that night ✨',
    himBubble: 'best view with you'
  },
  {
    id: 'sleep',
    tab: 'dates',
    label: 'Sleep Together',
    emoji: '🌙',
    gain: 11,
    coins: 12,
    needs: { energy: 45 },
    duration: 9.5,
    cooldown: 5.0,
    spot: 'bed',
    pose: 'sleep',
    whispers: [
      'Tucked side by side under the soft blush duvet, breathing in sync.',
      'Drifting off peacefully with her warm hand resting in yours.',
      'Sweet dreams together while the city lights twinkle outside.'
    ],
    herBubble: 'goodnight love 🌙',
    himBubble: 'sweet dreams~'
  },

  // Extra quick social action reachable from clicking a character!
  {
    id: 'joke',
    tab: 'social',
    label: 'Tell Silly Joke',
    emoji: '😂',
    gain: 7,
    coins: 10,
    needs: { fun: 22 },
    duration: 4.5,
    cooldown: 3.0,
    spot: 'center',
    pose: 'joke',
    whispers: [
      'A delightfully cheesy pun that makes her burst out laughing!',
      'Making her giggle is basically your favorite superpower 😂'
    ],
    herBubble: 'hahaha stopp 😂',
    himBubble: 'hehe got you!'
  }
];

export const ACTION_MAP = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

// Cozy Flat Gifts & Decor Upgrades bought with earned Love Coins (💕)!
export const GIFTS = [
  {
    id: 'bouquet',
    label: 'Rose Bouquet',
    emoji: '💐',
    cost: 25,
    gain: 15,
    desc: 'Fresh blooms in a vase on your coffee table',
    whisper: 'You surprised her with a fresh rose bouquet for the flat! 💐'
  },
  {
    id: 'cake',
    label: 'Berry Shortcake',
    emoji: '🍰',
    cost: 30,
    gain: 15,
    desc: 'Sweet strawberry cake to share on the table',
    whisper: 'Surprise strawberry shortcake on the coffee table — sweet tooth heaven! 🍰'
  },
  {
    id: 'kittyAdopted',
    label: 'Adopt Flat Kitty',
    emoji: '🐱',
    cost: 45,
    gain: 20,
    desc: 'Meow Meow hops out & roams your flat freely!',
    whisper: 'Meow Meow hopped out of the basket to live & cuddle with you both! 🐱💕'
  },
  {
    id: 'projector',
    label: 'Star Projector',
    emoji: '🌌',
    cost: 55,
    gain: 18,
    desc: 'Projects dreamy drifting starlight across the flat',
    whisper: 'Dreamy golden & rose starlight now twinkles across your cozy flat! 🌌'
  },
  {
    id: 'canopy',
    label: 'Fairy Canopy',
    emoji: '🎀',
    cost: 65,
    gain: 22,
    desc: 'Sheer blush bed canopy & rose-gold upgrades',
    whisper: 'Your flat just got the dreamiest blush fairy canopy upgrade! 🎀✨'
  }
];

const SPOTS = {
  centerHim: { x: 3.64, y: 3.56 },
  centerHer: { x: 4.36, y: 2.84 },
  centerCloseHim: { x: 3.72, y: 3.48 },
  centerCloseHer: { x: 4.28, y: 2.92 },

  sofaHim: { x: 1.46, y: 5.02 },
  sofaHer: { x: 1.46, y: 5.72 },
  cuddleHim: { x: 1.46, y: 5.14 },
  cuddleHer: { x: 1.46, y: 5.54 },

  diningHim: { x: 5.14, y: 2.74 },
  diningHer: { x: 6.26, y: 2.04 },

  bedHim: { x: 0.78, y: 1.02 },
  bedHer: { x: 0.78, y: 1.78 },

  bedsideHim: { x: 2.95, y: 2.35 },
  bedsideHer: { x: 3.52, y: 1.78 },

  kitchenHim: { x: 5.78, y: 1.56 },
  kitchenHer: { x: 6.45, y: 1.56 },

  windowHim: { x: 2.08, y: 3.78 },
  windowHer: { x: 2.48, y: 3.38 },

  rugChillA: { x: 3.75, y: 5.25 },
  rugChillB: { x: 4.35, y: 5.55 }
};

const KITTY_SPOTS = [
  { x: 4.4, y: 4.6 },
  { x: 3.2, y: 3.9 },
  { x: 5.2, y: 4.9 },
  { x: 2.6, y: 3.0 },
  { x: 5.9, y: 5.8 },
  { x: 3.9, y: 2.2 }
];

const STORAGE_KEY = 'our_cozy_flat_v2';

export class CozyFlatEngine {
  constructor(canvas, audio, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.callbacks = callbacks;

    this.cam = new IsoCamera();
    this.room = new CozyRoom();

    this.timeSec = 0;
    this.gameHour = 19.2; // Starts at dreamy Golden Dinner Evening!
    this.timeSpeed = 0.036; // ~28s per in-game hour

    // Core Intimacy + Sims-style Needs + Love Coins + Streak Moodlets
    this.intimacy = 64;
    this.decayRate = 0.16;
    this.needs = { hunger: 72, energy: 78, fun: 70 };
    this.loveCoins = 35; // Starter love coins so you can browse & enjoy gifts early!
    this.combo = 0;
    this.lastActionId = null;
    this.comboTimer = 0;
    this.milestoneTriggered = false;

    // Unlocked Gifts & Flat Decor
    this.decor = {
      bouquet: false,
      cake: false,
      kittyAdopted: false,
      projector: false,
      canopy: false
    };

    // Living Flat Kitty AI state
    this.kitty = {
      x: 4.4,
      y: 4.6,
      targetX: 4.4,
      targetY: 4.6,
      facing: 1,
      moving: false,
      waitTimer: 4,
      bounce: 0
    };

    // Active Sims-style Couple Whim (Wish)
    this.activeWhim = null;
    this.whimsCompleted = 0;

    // Interactive Cooking Timing Mini-Game state + Full-Screen Party Mini-Game High Scores
    this.miniGame = null;
    this.partyOpen = false;
    this.highScores = { claw: 0, pancake: 0, rhythm: 0, photo: 0 };

    this.profile = {
      herName: 'My Love',
      himName: 'Me',
      loveNote:
        'Even on ordinary quiet nights, every little moment with you — eating together, scrolling side-by-side, falling asleep next to you — is my favorite part of life. Welcome to our cozy little flat. ♥',
      secretNote:
        'You filled our flat to 100% intimacy! Thank you for being my safest home, my sweetest smile, and my favorite person in the whole world. Always yours. ♥'
    };
    this.stats = {
      hugs: 0,
      kisses: 0,
      cuddles: 0,
      meals: 0,
      sleeps: 0,
      dances: 0,
      whims: 0,
      totalActions: 0
    };

    this.him = {
      id: 'him',
      x: SPOTS.sofaHim.x,
      y: SPOTS.sofaHim.y,
      z: 0,
      targetX: SPOTS.sofaHim.x,
      targetY: SPOTS.sofaHim.y,
      facing: 1,
      pose: 'phone',
      bubble: '',
      bubbleTimer: 0,
      blush: 0.35
    };
    this.her = {
      id: 'her',
      x: SPOTS.sofaHer.x,
      y: SPOTS.sofaHer.y,
      z: 0,
      targetX: SPOTS.sofaHer.x,
      targetY: SPOTS.sofaHer.y,
      facing: -1,
      pose: 'phone',
      bubble: '',
      bubbleTimer: 0,
      blush: 0.38
    };

    this.currentActivity = {
      type: 'auto',
      id: 'phone',
      phase: 'active',
      timer: 9.5,
      duration: 9.5,
      actionDef: null,
      awarded: false,
      inBed: false
    };
    this.currentScheduleSlot = null;
    this.cooldowns = {};
    this.lastWhisper = 'Relaxing together in our cozy flat…';
    this.needsBubbleCooldown = 6;

    this.particles = [];
    this.floats = [];
    this.hoveredObject = null;
    this.hoveredChar = null;

    this._loadState();
    this._initForCurrentTime();
    this._rollNextWhim();
    this._bindCanvasEvents();
    this.resize();
  }

  _bindCanvasEvents() {
    const getPos = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const hitTestAll = (p, extraPad = 0) => {
      const charR = this.cam.s(36) + extraPad;
      const hPos = this.cam.toScreen(this.him.x, this.him.y, 0.72);
      const pPos = this.cam.toScreen(this.her.x, this.her.y, 0.72);
      if (Math.hypot(p.x - pPos.x, p.y - pPos.y) < charR) {
        return { kind: 'char', id: 'her', label: this.profile.herName };
      }
      if (Math.hypot(p.x - hPos.x, p.y - hPos.y) < charR) {
        return { kind: 'char', id: 'him', label: this.profile.himName };
      }
      const order = ['kitty', 'claw', 'tv', 'tripod', 'polaroids', 'vinyl', 'table', 'sofa', 'bed', 'kitchen', 'window'];
      for (const id of order) {
        const b = this.room.hitboxes[id];
        if (b && p.x >= b.x - extraPad && p.x <= b.x + b.w + extraPad && p.y >= b.y - extraPad && p.y <= b.y + b.h + extraPad) {
          return { kind: 'object', id, label: b.label };
        }
      }
      return null;
    };

    const handleTap = (clientX, clientY, isTouch = false) => {
      const p = getPos(clientX, clientY);
      const hit = hitTestAll(p, isTouch ? 12 : 0);
      if (!hit) {
        if (this.callbacks.onDismissContextMenu) this.callbacks.onDismissContextMenu();
        return;
      }

      if (hit.kind === 'object' && hit.id === 'polaroids') {
        this.audio.playAction('forehead');
        if (this.callbacks.onOpenPolaroids) this.callbacks.onOpenPolaroids();
        return;
      }

      if (hit.kind === 'object' && hit.id === 'kitty') {
        this.petKitty();
        return;
      }

      const items = this.getContextActionsFor(hit.id);
      if (items.length > 0 && this.callbacks.onOpenContextMenu) {
        this.audio.playAction('pop');
        this.callbacks.onOpenContextMenu({
          title: hit.label,
          x: clientX,
          y: clientY,
          items
        });
      }
    };

    // Desktop hover & click
    this.canvas.addEventListener('mousemove', (e) => {
      const p = getPos(e.clientX, e.clientY);
      const hit = hitTestAll(p, 0);
      this.hoveredObject = hit && hit.kind === 'object' ? hit.id : null;
      this.hoveredChar = hit && hit.kind === 'char' ? hit.id : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
    });

    let suppressNextClick = false;
    this.canvas.addEventListener('click', (e) => {
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      handleTap(e.clientX, e.clientY, false);
    });

    // Touch: smooth 1-finger pan + 2-finger pinch-zoom + crisp tap detection!
    let touchState = {
      mode: 'none', // 'tap_or_pan' | 'pinch'
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      moved: 0,
      startDist: 0,
      startZoom: 1
    };

    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        touchState = {
          mode: 'tap_or_pan',
          startX: t.clientX,
          startY: t.clientY,
          lastX: t.clientX,
          lastY: t.clientY,
          moved: 0,
          startDist: 0,
          startZoom: this.cam.userZoom
        };
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        const a = e.touches[0], b = e.touches[1];
        touchState.mode = 'pinch';
        touchState.moved = 999;
        touchState.startDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY) || 1;
        touchState.startZoom = this.cam.userZoom;
      }
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      if (touchState.mode === 'pinch' && e.touches.length >= 2) {
        e.preventDefault();
        const a = e.touches[0], b = e.touches[1];
        const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        this.cam.setZoom(touchState.startZoom * (dist / touchState.startDist));
        if (this.callbacks.onCameraChanged) this.callbacks.onCameraChanged(this.cam.isMoved());
      } else if (touchState.mode === 'tap_or_pan' && e.touches.length === 1) {
        const t = e.touches[0];
        const dx = t.clientX - touchState.lastX;
        const dy = t.clientY - touchState.lastY;
        touchState.moved += Math.hypot(dx, dy);
        touchState.lastX = t.clientX;
        touchState.lastY = t.clientY;
        if (touchState.moved > 10) {
          e.preventDefault();
          this.cam.panBy(dx, dy);
          if (this.callbacks.onCameraChanged) this.callbacks.onCameraChanged(this.cam.isMoved());
        }
      }
    }, { passive: false });

    this.canvas.addEventListener('touchend', (e) => {
      if (touchState.mode === 'tap_or_pan' && touchState.moved <= 12 && e.changedTouches[0]) {
        const t = e.changedTouches[0];
        suppressNextClick = true;
        handleTap(t.clientX, t.clientY, true);
      }
      if (e.touches.length === 0) {
        touchState.mode = 'none';
      }
    }, { passive: true });
  }

  resetCameraView() {
    this.cam.resetView();
    if (this.callbacks.onCameraChanged) this.callbacks.onCameraChanged(false);
  }

  getContextActionsFor(targetId) {
    switch (targetId) {
      case 'bed':
        return [
          { type: 'action', id: 'sleep', label: 'Sleep Together', emoji: '🌙', badge: '+11 ♥' },
          { type: 'action', id: 'pillow', label: 'Pillow Fight!', emoji: '🛏️', badge: '+12 ♥' },
          { type: 'action', id: 'forehead', label: 'Bedside Kiss', emoji: '🌸', badge: '+6 ♥' }
        ];
      case 'sofa':
        return [
          { type: 'action', id: 'cuddle', label: 'Sofa Cuddle', emoji: '🛋️', badge: '+13 ♥' },
          { type: 'action', id: 'movie', label: 'Movie Night', emoji: '🎬', badge: '+14 ♥' },
          { type: 'action', id: 'boba', label: 'Share Boba Tea', emoji: '🧋', badge: '+9 ♥' }
        ];
      case 'table':
        return [
          { type: 'action', id: 'eat', label: 'Eat Together', emoji: '🍜', badge: '+10 ♥' },
          { type: 'action', id: 'cook', label: 'Cook Mini-Game', emoji: '🍳', badge: '+12~18 ♥' },
          { type: 'action', id: 'boba', label: 'Boba Break', emoji: '🧋', badge: '+9 ♥' }
        ];
      case 'kitchen':
        return [
          { type: 'minigame', id: 'pancake', label: 'Pancake Stacker!', emoji: '🥞', badge: 'Party Game' },
          { type: 'action', id: 'cook', label: 'Quick Cook Together', emoji: '🍳', badge: '+12 ♥' },
          { type: 'action', id: 'eat', label: 'Serve Meal', emoji: '🍜', badge: '+10 ♥' }
        ];
      case 'claw':
        return [
          { type: 'minigame', id: 'claw', label: 'Play Plushie Claw!', emoji: '🧸', badge: 'Party Game' }
        ];
      case 'tv':
        return [
          { type: 'minigame', id: 'rhythm', label: 'Heartbeat Rhythm Dance!', emoji: '🎵', badge: 'Party Game' },
          { type: 'action', id: 'movie', label: 'Movie Night on Sofa', emoji: '🎬', badge: '+14 ♥' }
        ];
      case 'tripod':
        return [
          { type: 'minigame', id: 'photo', label: 'Couple Photo Rush!', emoji: '📸', badge: 'Party Game' },
          { type: 'action', id: 'kiss', label: 'Quick Kiss Pose', emoji: '💋', badge: '+15 ♥' }
        ];
      case 'vinyl':
        return [
          {
            type: 'vinyl',
            label: this.audio.vinylPlaying ? 'Pause Vinyl Music' : 'Play Lo-Fi Vinyl',
            emoji: '🎵',
            badge: this.audio.vinylPlaying ? 'ON' : 'PLAY'
          },
          { type: 'minigame', id: 'rhythm', label: 'Rhythm Dance Game!', emoji: '🎶', badge: 'Party Game' },
          { type: 'action', id: 'dance', label: 'Slow Dance', emoji: '✨', badge: '+18 ♥' }
        ];
      case 'window':
        return [
          { type: 'action', id: 'stargaze', label: 'Watch View Together', emoji: '🌃', badge: '+11 ♥' },
          { type: 'action', id: 'hug', label: 'Hug by Window', emoji: '🤗', badge: '+9 ♥' }
        ];
      case 'her':
      case 'him':
        return [
          { type: 'action', id: 'kiss', label: 'Sweet Kiss', emoji: '💋', badge: '+15 ♥' },
          { type: 'action', id: 'hug', label: 'Warm Hug', emoji: '🤗', badge: '+9 ♥' },
          { type: 'action', id: 'hair', label: 'Play With Hair', emoji: '💆', badge: '+10 ♥' },
          { type: 'action', id: 'joke', label: 'Tell Silly Joke', emoji: '😂', badge: '+7 ♥' }
        ];
      default:
        return [];
    }
  }

  toggleVinylMusic() {
    const playing = this.audio.toggleVinyl();
    if (playing) {
      this.needs.fun = clamp(this.needs.fun + 10, 0, 100);
      this.spawnSparkles(3.53, 0.52, 1.2, 7);
      this.lastWhisper = 'Vinyl spinning softly — cozy music-box vibes fill the flat 🎵';
    } else {
      this.lastWhisper = 'Paused the vinyl record player for peaceful quiet 🎵';
    }
    if (this.callbacks.onStatusText) this.callbacks.onStatusText(this.lastWhisper);
    return playing;
  }

  exportSharedState() {
    return {
      intimacy: this.intimacy,
      needs: { ...this.needs },
      loveCoins: this.loveCoins,
      decor: { ...this.decor },
      highScores: { ...this.highScores },
      profile: { ...this.profile },
      stats: { ...this.stats },
      gameHour: this.gameHour
    };
  }

  applyRemoteState(remote) {
    if (!remote || typeof remote !== 'object') return;
    if (typeof remote.intimacy === 'number') this.intimacy = clamp(remote.intimacy, 0, 100);
    if (remote.needs) this.needs = { ...this.needs, ...remote.needs };
    if (typeof remote.loveCoins === 'number') this.loveCoins = Math.max(0, remote.loveCoins);
    if (remote.decor) {
      for (const k of Object.keys(this.decor)) {
        this.decor[k] = Boolean(this.decor[k] || remote.decor[k]);
      }
    }
    if (remote.highScores) {
      for (const k of Object.keys(this.highScores)) {
        this.highScores[k] = Math.max(this.highScores[k] || 0, remote.highScores[k] || 0);
      }
    }
    if (remote.profile) this.profile = { ...this.profile, ...remote.profile };
    if (remote.stats) {
      for (const k of Object.keys(this.stats)) {
        this.stats[k] = Math.max(this.stats[k] || 0, remote.stats[k] || 0);
      }
    }
    if (typeof remote.gameHour === 'number') {
      const diff = Math.abs(this.gameHour - remote.gameHour);
      if (diff > 0.35 && diff < 23.65) {
        this.gameHour = remote.gameHour;
        this.currentScheduleSlot = this.getScheduleSlot().id;
      }
    }
    this.saveState();
    if (this.callbacks.onStateSynced) this.callbacks.onStateSynced();
  }

  sendLoveWhisper(text, speakerRole = 'him', isRemote = false) {
    const clean = (text || '').trim().slice(0, 64);
    if (!clean) return false;
    const ch = speakerRole === 'her' ? this.her : this.him;
    const senderName = speakerRole === 'her' ? this.profile.herName : this.profile.himName;
    this._setBubble(ch, clean, 5.2);
    this.spawnHearts(ch.x, ch.y, 1.35, 6);
    this.audio.playAction('forehead');
    this.lastWhisper = `💬 ${senderName}: "${clean}"`;
    if (this.callbacks.onStatusText) this.callbacks.onStatusText(this.lastWhisper);
    if (!isRemote && this.callbacks.onLocalBroadcast) {
      this.callbacks.onLocalBroadcast({ type: 'whisper', text: clean, speakerRole }, null);
    }
    return true;
  }

  petKitty(isRemote = false, senderName = '') {
    this.kitty.bounce = 1;
    this.audio.playAction('kitty');
    const kx = this.decor.kittyAdopted ? this.kitty.x : 6.42;
    const ky = this.decor.kittyAdopted ? this.kitty.y : 7.02;
    this.spawnHearts(kx, ky, 0.65, 6);
    if (!isRemote) {
      this.intimacy = clamp(this.intimacy + 5, 0, 100);
      this.needs.fun = clamp(this.needs.fun + 12, 0, 100);
      this.loveCoins += 6;
    }
    this.floats.push({
      x: kx,
      y: ky,
      z: 0.75,
      delta: 5,
      label: isRemote ? `${senderName || 'Partner'} pet Meow Meow! 🐱` : 'Purrr~ +5 ♥ +6 💕',
      age: 0,
      duration: 2.1
    });
    this._setBubble(this.her, 'awww meow meow!! 🐱', 2.8);
    this.lastWhisper = isRemote
      ? `💌 ${senderName || 'Your partner'} petted little Meow Meow! 🐱`
      : 'Petted little Meow Meow — instant cozy purrs & smiles! 🐱';
    if (this.callbacks.onStatusText) this.callbacks.onStatusText(this.lastWhisper);
    if (!isRemote) {
      this._checkWhimFulfilled('pet_kitty');
      this.saveState();
      if (this.callbacks.onLocalBroadcast) {
        this.callbacks.onLocalBroadcast({ type: 'pet_kitty' }, this.exportSharedState());
      }
    }
  }

  buyGift(giftId, isRemote = false, senderName = '') {
    const gift = GIFTS.find((g) => g.id === giftId);
    if (!gift) return { ok: false, reason: 'Unknown gift' };
    if (!isRemote) {
      if (this.decor[gift.id]) return { ok: false, reason: 'Already in your flat!' };
      if (this.loveCoins < gift.cost) return { ok: false, reason: `Need ${gift.cost} 💕 Love Coins` };
      this.loveCoins -= gift.cost;
      this.intimacy = clamp(this.intimacy + gift.gain, 0, 100);
      if (gift.id === 'cake') this.needs.hunger = clamp(this.needs.hunger + 25, 0, 100);
      this.needs.fun = clamp(this.needs.fun + 20, 0, 100);
    }

    this.decor[gift.id] = true;
    this.audio.playAction('gift');
    const midX = (this.him.x + this.her.x) * 0.5;
    const midY = (this.him.y + this.her.y) * 0.5;
    this.spawnHearts(midX, midY, 1.35, 16);
    this.spawnSparkles(3.5, 4.2, 1.1, 16);
    this.floats.push({
      x: midX,
      y: midY,
      z: 1.2,
      delta: gift.gain,
      gold: true,
      label: isRemote
        ? `🎁 ${senderName || 'Partner'} gifted ${gift.label}! ${gift.emoji}`
        : `${gift.emoji} Gift Unlocked! +${gift.gain} ♥`,
      age: 0,
      duration: 2.8
    });
    this._setBubble(this.her, `OMG I love it!! ${gift.emoji}`, 3.8);
    this._setBubble(this.him, 'anything for you ♥', 3.4);
    this.lastWhisper = isRemote
      ? `🎁 ${senderName || 'Your partner'} surprised the flat with ${gift.label}! ${gift.emoji}`
      : gift.whisper;

    if (this.callbacks.onIntimacyChanged) {
      this.callbacks.onIntimacyChanged(this.intimacy, gift.gain, { emoji: gift.emoji, label: gift.label });
    }
    this._checkFullHeartMilestone(midX, midY);
    this.saveState();
    if (!isRemote && this.callbacks.onLocalBroadcast) {
      this.callbacks.onLocalBroadcast({ type: 'gift', giftId }, this.exportSharedState());
    }
    return { ok: true, gift };
  }

  // Sims-style time-aware Couple Whims!
  _rollNextWhim() {
    const slot = this.getScheduleSlot();
    let pool;
    if (slot.isSleepHours) {
      pool = [
        { targetId: 'kiss', emoji: '💋', text: 'Wants a sleepy midnight kiss in bed 🌙', bonusIntimacy: 8, bonusCoins: 20 },
        { targetId: 'hug', emoji: '🤗', text: 'Wants you to hold her tight under the duvet 🌙', bonusIntimacy: 8, bonusCoins: 20 },
        { targetId: 'forehead', emoji: '🌸', text: 'Wants a soft forehead kiss goodnight 🌸', bonusIntimacy: 7, bonusCoins: 18 }
      ];
    } else {
      pool = [
        { targetId: 'hug', emoji: '🤗', text: 'Craving a long warm hug right now!', bonusIntimacy: 8, bonusCoins: 20 },
        { targetId: 'kiss', emoji: '💋', text: 'Secretly hoping for a sweet kiss 💋', bonusIntimacy: 8, bonusCoins: 22 },
        { targetId: 'hair', emoji: '💆', text: 'Wants you to gently play with her hair 💆', bonusIntimacy: 8, bonusCoins: 22 },
        { targetId: 'movie', emoji: '🎬', text: 'In the mood for a cozy Movie Night 🎬', bonusIntimacy: 9, bonusCoins: 25 },
        { targetId: 'pillow', emoji: '🛏️', text: 'Playfully wants a Pillow Fight! 🛏️', bonusIntimacy: 9, bonusCoins: 24 },
        { targetId: 'stargaze', emoji: '🌃', text: 'Wants to admire the window view together 🌃', bonusIntimacy: 8, bonusCoins: 22 },
        { targetId: 'boba', emoji: '🧋', text: 'Craving sweet boba milk tea together! 🧋', bonusIntimacy: 8, bonusCoins: 20 },
        { targetId: 'dance', emoji: '✨', text: 'Wants to slow dance in the flat ✨', bonusIntimacy: 10, bonusCoins: 28 },
        { targetId: 'pet_kitty', emoji: '🐱', text: 'Wants to pet little Meow Meow! 🐱', bonusIntimacy: 7, bonusCoins: 18 },
        { targetId: 'mg_claw', emoji: '🧸', text: 'Play Plushie Claw Rescue together! 🧸', bonusIntimacy: 10, bonusCoins: 25 },
        { targetId: 'mg_pancake', emoji: '🥞', text: 'Flip & stack pancakes together! 🥞', bonusIntimacy: 10, bonusCoins: 25 },
        { targetId: 'mg_rhythm', emoji: '🎵', text: 'Play Heartbeat Rhythm Dance! 🎵', bonusIntimacy: 10, bonusCoins: 25 },
        { targetId: 'mg_photo', emoji: '📸', text: 'Take 5 cute shots in Photo Rush! 📸', bonusIntimacy: 10, bonusCoins: 25 }
      ];
      if (this.needs.hunger < 65 || slot.mealName) {
        pool.push({ targetId: 'cook', emoji: '🍳', text: `Hungry! Cook ${slot.mealName || 'a cozy meal'} together 🍳`, bonusIntimacy: 10, bonusCoins: 26 });
        pool.push({ targetId: 'eat', emoji: '🍜', text: `Share ${slot.mealName || 'a warm meal'} at the table 🍜`, bonusIntimacy: 8, bonusCoins: 22 });
      }
    }

    const candidates = this.activeWhim
      ? pool.filter((w) => w.targetId !== this.activeWhim.targetId)
      : pool;
    this.activeWhim = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
  }

  _checkWhimFulfilled(actionId) {
    if (!this.activeWhim || this.activeWhim.targetId !== actionId) return;
    const w = this.activeWhim;
    this.stats.whims++;
    this.intimacy = clamp(this.intimacy + w.bonusIntimacy, 0, 100);
    this.loveCoins += w.bonusCoins;
    this.audio.playAction('whim');

    const midX = (this.him.x + this.her.x) * 0.5;
    const midY = (this.him.y + this.her.y) * 0.5;
    this.spawnSparkles(midX, midY, 1.45, 18);
    this.floats.push({
      x: midX,
      y: midY,
      z: 1.45,
      delta: w.bonusIntimacy,
      gold: true,
      label: `★ Wish Fulfilled! +${w.bonusIntimacy} ♥ +${w.bonusCoins} 💕`,
      age: 0,
      duration: 2.8
    });

    if (this.callbacks.onWhimFulfilled) {
      this.callbacks.onWhimFulfilled(w);
    }
    this._checkFullHeartMilestone(midX, midY);
    this._rollNextWhim();
  }

  getMoodlet() {
    if (this.combo >= 4) return { label: 'Head Over Heels', emoji: '💖', color: '#ff5286', bonus: 4 };
    if (this.combo === 3) return { label: 'Butterflies', emoji: '🦋', color: '#f472b6', bonus: 3 };
    if (this.combo === 2) return { label: 'Flirty', emoji: '✨', color: '#fb7185', bonus: 2 };
    if (this.needs.hunger < 30) return { label: 'Snacky', emoji: '🍜', color: '#f59e0b', bonus: 0 };
    if (this.needs.energy < 30) return { label: 'Sleepy', emoji: '🌙', color: '#818cf8', bonus: 0 };
    if (this.needs.fun < 35) return { label: 'Bored', emoji: '🎮', color: '#a78bfa', bonus: 0 };
    return { label: 'Cozy', emoji: '☁️', color: '#f48fa4', bonus: 0 };
  }

  // Interactive Cooking Timing Mini-Game!
  startCookingMiniGame() {
    this.miniGame = {
      active: true,
      pos: 0.1,
      dir: 1,
      speed: 1.35,
      sweetStart: 0.39,
      sweetEnd: 0.61,
      resolved: false,
      resultText: ''
    };
    if (this.callbacks.onMiniGameStart) this.callbacks.onMiniGameStart(this.miniGame);
  }

  resolveCookingMiniGame() {
    if (!this.miniGame || !this.miniGame.active || this.miniGame.resolved) return null;
    this.miniGame.resolved = true;
    const p = this.miniGame.pos;
    const perfect = p >= this.miniGame.sweetStart && p <= this.miniGame.sweetEnd;
    const good = p >= this.miniGame.sweetStart - 0.14 && p <= this.miniGame.sweetEnd + 0.14;

    let bonusIntimacy = 0;
    let bonusCoins = 8;
    let grade = 'Cozy Homemade 💕';
    if (perfect) {
      bonusIntimacy = 6;
      bonusCoins = 22;
      grade = 'PERFECT CHEF!! 🌟 (+6 ♥ +22 💕)';
      this.audio.playAction('perfect');
    } else if (good) {
      bonusIntimacy = 3;
      bonusCoins = 14;
      grade = 'Super Tasty! ✨ (+3 ♥ +14 💕)';
      this.audio.playAction('whim');
    } else {
      grade = 'Cute Attempt! 😂 (+8 💕)';
      this.audio.playAction('joke');
    }

    this.miniGame.resultText = grade;
    this.intimacy = clamp(this.intimacy + bonusIntimacy, 0, 100);
    this.loveCoins += bonusCoins;
    this.needs.hunger = clamp(this.needs.hunger + (perfect ? 20 : 10), 0, 100);

    const midX = (this.him.x + this.her.x) * 0.5;
    const midY = (this.him.y + this.her.y) * 0.5;
    this.spawnSparkles(midX, midY, 1.35, perfect ? 20 : 10);
    this.floats.push({
      x: midX,
      y: midY,
      z: 1.4,
      delta: bonusIntimacy,
      gold: perfect,
      label: grade,
      age: 0,
      duration: 2.5
    });
    this._setBubble(this.her, perfect ? '5-star chef!! 🌟' : 'still yummy hehe 💕', 3.4);

    setTimeout(() => {
      this.miniGame = null;
      if (this.callbacks.onMiniGameEnd) this.callbacks.onMiniGameEnd();
    }, 1150);

    this._checkFullHeartMilestone(midX, midY);
    this.saveState();
    return { perfect, good, grade };
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cam.resize(w, h);
  }

  applyMiniGameResult(res) {
    const prevBest = this.highScores[res.gameId] || 0;
    const isNewBest = res.score > prevBest;
    if (isNewBest) this.highScores[res.gameId] = res.score;

    this.intimacy = clamp(this.intimacy + res.intimacyGain, 0, 100);
    this.loveCoins += res.coinGain;
    this.needs.fun = clamp(this.needs.fun + (res.funGain || 35), 0, 100);
    if (res.gameId === 'pancake') {
      this.needs.hunger = clamp(this.needs.hunger + 30, 0, 100);
    }

    const midX = (this.him.x + this.her.x) * 0.5;
    const midY = (this.him.y + this.her.y) * 0.5;
    this.spawnHearts(midX, midY, 1.35, 16);
    this.spawnSparkles(midX, midY, 1.4, 16);
    this.floats.push({
      x: midX,
      y: midY,
      z: 1.3,
      delta: res.intimacyGain,
      gold: true,
      label: `${res.medal} +${res.intimacyGain} ♥ • +${res.coinGain} 💕`,
      age: 0,
      duration: 2.8
    });
    this._setBubble(this.her, `that was SO fun!! ${res.emoji}`, 3.8);
    this._setBubble(this.him, 'best teammate ♥', 3.4);
    this.lastWhisper = `${res.medal} ${res.title}: ${res.score} pts! Earned +${res.intimacyGain} ♥ & +${res.coinGain} 💕`;

    if (this.callbacks.onIntimacyChanged) {
      this.callbacks.onIntimacyChanged(this.intimacy, res.intimacyGain, { emoji: res.emoji, label: res.title });
    }
    this._checkWhimFulfilled(`mg_${res.gameId}`);
    this._checkFullHeartMilestone(midX, midY);
    this.saveState();
    if (this.callbacks.onLocalBroadcast) {
      this.callbacks.onLocalBroadcast(
        { type: 'minigame_result', result: res },
        this.exportSharedState()
      );
    }
    return { isNewBest, best: this.highScores[res.gameId] };
  }

  receiveRemoteMiniGameResult(res, senderName) {
    if (!res) return;
    const midX = (this.him.x + this.her.x) * 0.5;
    const midY = (this.him.y + this.her.y) * 0.5;
    this.audio.playAction('victory');
    this.spawnHearts(midX, midY, 1.35, 14);
    this.spawnSparkles(midX, midY, 1.4, 14);
    this.floats.push({
      x: midX,
      y: midY,
      z: 1.3,
      delta: res.intimacyGain,
      gold: true,
      label: `${res.medal} ${senderName}: ${res.score} pts in ${res.title}!`,
      age: 0,
      duration: 3.1
    });
    this.lastWhisper = `🏆 ${senderName} scored ${res.score} pts in ${res.title}! Shared +${res.intimacyGain} ♥ & +${res.coinGain} 💕`;
    if (this.callbacks.onStatusText) this.callbacks.onStatusText(this.lastWhisper);
  }

  _loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('our_cozy_flat_v1');
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.intimacy === 'number') {
        const elapsedMin = saved.savedAt ? Math.min(60, (Date.now() - saved.savedAt) / 60000) : 0;
        const offlineDrop = elapsedMin > 2 ? Math.min(18, elapsedMin * 0.45) : 0;
        this.intimacy = clamp(saved.intimacy - offlineDrop, 28, 100);
      }
      if (saved.needs) this.needs = { ...this.needs, ...saved.needs };
      if (typeof saved.loveCoins === 'number') this.loveCoins = saved.loveCoins;
      if (saved.decor) this.decor = { ...this.decor, ...saved.decor };
      if (saved.highScores) this.highScores = { ...this.highScores, ...saved.highScores };
      if (saved.profile) this.profile = { ...this.profile, ...saved.profile };
      if (saved.stats) this.stats = { ...this.stats, ...saved.stats };
      if (typeof saved.gameHour === 'number') this.gameHour = saved.gameHour;
    } catch (_) {
      // Ignore corrupt storage
    }
  }

  saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          intimacy: this.intimacy,
          needs: this.needs,
          loveCoins: this.loveCoins,
          decor: this.decor,
          highScores: this.highScores,
          profile: this.profile,
          stats: this.stats,
          gameHour: this.gameHour,
          savedAt: Date.now()
        })
      );
    } catch (_) {
      // Ignore quota errors
    }
  }

  updateProfile(patch, isRemote = false) {
    this.profile = { ...this.profile, ...patch };
    this.saveState();
    if (!isRemote && this.callbacks.onLocalBroadcast) {
      this.callbacks.onLocalBroadcast({ type: 'profile_sync' }, this.exportSharedState());
    }
  }

  // Natural 24-hour daily rhythm for the couple
  getScheduleSlot(hour = this.gameHour) {
    const h = ((hour % 24) + 24) % 24;
    if (h >= 23.5 || h < 7.0) {
      return {
        id: 'deep_sleep',
        label: 'Sleeping Hours',
        isSleepHours: true,
        allowed: ['sleep'],
        weights: [{ id: 'sleep', weight: 100 }]
      };
    }
    if (h >= 7.0 && h < 9.5) {
      return {
        id: 'breakfast',
        label: 'Breakfast Time',
        mealName: 'breakfast',
        isSleepHours: false,
        allowed: ['eat', 'auto_hug', 'phone', 'chill_room'],
        weights: [
          { id: 'eat', weight: 58 },
          { id: 'auto_hug', weight: 18 },
          { id: 'phone', weight: 14 },
          { id: 'chill_room', weight: 10 }
        ]
      };
    }
    if (h >= 9.5 && h < 12.0) {
      return {
        id: 'morning_chill',
        label: 'Cozy Morning',
        isSleepHours: false,
        allowed: ['phone', 'chill_room', 'auto_hug', 'auto_kiss'],
        weights: [
          { id: 'phone', weight: 38 },
          { id: 'chill_room', weight: 30 },
          { id: 'auto_hug', weight: 18 },
          { id: 'auto_kiss', weight: 14 }
        ]
      };
    }
    if (h >= 12.0 && h < 13.75) {
      return {
        id: 'lunch',
        label: 'Lunch Time',
        mealName: 'lunch',
        isSleepHours: false,
        allowed: ['eat', 'phone', 'auto_hug'],
        weights: [
          { id: 'eat', weight: 62 },
          { id: 'phone', weight: 22 },
          { id: 'auto_hug', weight: 16 }
        ]
      };
    }
    if (h >= 13.75 && h < 17.75) {
      return {
        id: 'afternoon',
        label: 'Sunny Afternoon',
        isSleepHours: false,
        allowed: ['phone', 'auto_cuddle', 'chill_room', 'auto_hug', 'auto_kiss'],
        weights: [
          { id: 'phone', weight: 32 },
          { id: 'auto_cuddle', weight: 22 },
          { id: 'chill_room', weight: 22 },
          { id: 'auto_hug', weight: 13 },
          { id: 'auto_kiss', weight: 11 }
        ]
      };
    }
    if (h >= 17.75 && h < 20.25) {
      return {
        id: 'dinner',
        label: 'Dinner Time',
        mealName: 'dinner',
        isSleepHours: false,
        allowed: ['eat', 'chill_room', 'auto_hug', 'auto_kiss'],
        weights: [
          { id: 'eat', weight: 58 },
          { id: 'chill_room', weight: 18 },
          { id: 'auto_hug', weight: 13 },
          { id: 'auto_kiss', weight: 11 }
        ]
      };
    }
    return {
      id: 'evening_winddown',
      label: 'Cozy Night',
      isSleepHours: false,
      allowed: ['auto_cuddle', 'phone', 'auto_hug', 'auto_kiss', 'chill_room'],
      weights: [
        { id: 'auto_cuddle', weight: 34 },
        { id: 'phone', weight: 28 },
        { id: 'auto_kiss', weight: 16 },
        { id: 'auto_hug', weight: 14 },
        { id: 'chill_room', weight: 8 }
      ]
    };
  }

  isSleepingHours() {
    return this.getScheduleSlot().isSleepHours;
  }

  _initForCurrentTime() {
    const slot = this.getScheduleSlot();
    this.currentScheduleSlot = slot.id;

    if (slot.isSleepHours) {
      this._placeAt(SPOTS.bedHim, SPOTS.bedHer, 'sleep');
      this.currentActivity = {
        type: 'auto', id: 'sleep', phase: 'active', timer: 14, duration: 14, actionDef: null, awarded: false, inBed: true
      };
      this.lastWhisper = 'Late night: fast asleep together under the blush duvet 🌙';
    } else if (slot.mealName) {
      this._placeAt(SPOTS.diningHim, SPOTS.diningHer, 'eat');
      this.currentActivity = {
        type: 'auto', id: 'eat', phase: 'active', timer: 10.5, duration: 10.5, actionDef: null, awarded: false, inBed: false
      };
      this.lastWhisper = `Off-keyboard: enjoying ${slot.mealName} together at the table 🍜`;
    } else {
      this._placeAt(SPOTS.sofaHim, SPOTS.sofaHer, 'phone');
      this.currentActivity = {
        type: 'auto', id: 'phone', phase: 'active', timer: 10, duration: 10, actionDef: null, awarded: false, inBed: false
      };
      this.lastWhisper = 'Off-keyboard: lounging on the sofa scrolling phones together 📱';
    }
  }

  _placeAt(spotHim, spotHer, pose) {
    this.him.x = this.him.targetX = spotHim.x;
    this.him.y = this.him.targetY = spotHim.y;
    this.him.pose = pose;
    this.her.x = this.her.targetX = spotHer.x;
    this.her.y = this.her.targetY = spotHer.y;
    this.her.pose = pose;
  }

  setTimePreset(hour, isRemote = false) {
    this.gameHour = ((hour % 24) + 24) % 24;
    this.audio.playAction('pop');
    const slot = this.getScheduleSlot();
    this.currentScheduleSlot = slot.id;
    this._pickNextAutoRoutine(true);
    this._rollNextWhim();
    this.saveState();
    if (!isRemote && this.callbacks.onLocalBroadcast) {
      this.callbacks.onLocalBroadcast({ type: 'time_preset', hour: this.gameHour }, this.exportSharedState());
    }
  }

  getIntimacyTier() {
    if (this.intimacy >= 85) return { name: 'Soulmates', emoji: '💖', color: '#ff5d8f', mood: 'loving' };
    if (this.intimacy >= 60) return { name: 'Warm & Cozy', emoji: '💕', color: '#f47b96', mood: 'happy' };
    if (this.intimacy >= 35) return { name: 'Missing You', emoji: '🌸', color: '#e69f7b', mood: 'wistful' };
    return { name: 'Craving Kisses', emoji: '🥺', color: '#b48ca8', mood: 'pouty' };
  }

  triggerAction(actionId, opts = {}) {
    const { isRemote = false, senderName = '' } = opts;
    const def = ACTION_MAP[actionId];
    if (!def) return false;
    if (!isRemote && (this.cooldowns[actionId] || 0) > 0) return false;

    if (!isRemote) this.cooldowns[actionId] = def.cooldown;

    const asleepInBed =
      this.isSleepingHours() &&
      this.him.pose === 'sleep' &&
      this.her.pose === 'sleep' &&
      (actionId === 'hug' || actionId === 'kiss' || actionId === 'forehead');

    this.currentActivity = {
      type: 'player',
      id: actionId,
      phase: asleepInBed ? 'active' : 'moving',
      timer: def.duration,
      duration: def.duration,
      actionDef: def,
      awarded: false,
      inBed: asleepInBed,
      isRemote,
      senderName
    };

    if (asleepInBed) {
      this.currentActivity.awarded = true;
      this.audio.playAction(actionId);
      const sleepyMap = {
        hug: 'Holding her closely under the warm duvet in the quiet night 🌙',
        kiss: 'A tender sleepy midnight kiss while tucked together in bed 💋🌙',
        forehead: 'A gentle forehead kiss while she sleeps peacefully beside you 🌸🌙'
      };
      this.lastWhisper = isRemote
        ? `💌 ${senderName || 'Your partner'} sent you a sleepy ${def.label} in bed! ${def.emoji}`
        : sleepyMap[actionId];
      this._awardPlayerAction(def, isRemote, senderName);
      if (this.callbacks.onActionTriggered) {
        this.callbacks.onActionTriggered(def, this.lastWhisper);
      }
      if (!isRemote && this.callbacks.onLocalBroadcast) {
        this.callbacks.onLocalBroadcast({ type: 'action', actionId }, this.exportSharedState());
      }
      return true;
    }

    this._assignSpotTargets(def.spot, actionId);
    this.audio.playAction(actionId);

    const whisper = isRemote
      ? `💌 ${senderName || 'Your partner'} started ${def.label} with you! ${def.emoji}`
      : def.whispers[Math.floor(Math.random() * def.whispers.length)];
    this.lastWhisper = whisper;
    if (this.callbacks.onActionTriggered) {
      this.callbacks.onActionTriggered(def, whisper);
    }
    if (!isRemote && this.callbacks.onLocalBroadcast) {
      this.callbacks.onLocalBroadcast({ type: 'action', actionId }, this.exportSharedState());
    }
    return true;
  }

  _assignSpotTargets(spot, actionId) {
    if (spot === 'center') {
      const close = actionId === 'kiss' || actionId === 'hug' || actionId === 'forehead' || actionId === 'hair';
      const a = close ? SPOTS.centerCloseHim : SPOTS.centerHim;
      const b = close ? SPOTS.centerCloseHer : SPOTS.centerHer;
      this.him.targetX = a.x; this.him.targetY = a.y;
      this.her.targetX = b.x; this.her.targetY = b.y;
    } else if (spot === 'sofa') {
      const cuddle = actionId === 'cuddle' || actionId === 'movie';
      const a = cuddle ? SPOTS.cuddleHim : SPOTS.sofaHim;
      const b = cuddle ? SPOTS.cuddleHer : SPOTS.sofaHer;
      this.him.targetX = a.x; this.him.targetY = a.y;
      this.her.targetX = b.x; this.her.targetY = b.y;
    } else if (spot === 'dining') {
      this.him.targetX = SPOTS.diningHim.x; this.him.targetY = SPOTS.diningHim.y;
      this.her.targetX = SPOTS.diningHer.x; this.her.targetY = SPOTS.diningHer.y;
    } else if (spot === 'bed') {
      this.him.targetX = SPOTS.bedHim.x; this.him.targetY = SPOTS.bedHim.y;
      this.her.targetX = SPOTS.bedHer.x; this.her.targetY = SPOTS.bedHer.y;
    } else if (spot === 'bedside') {
      this.him.targetX = SPOTS.bedsideHim.x; this.him.targetY = SPOTS.bedsideHim.y;
      this.her.targetX = SPOTS.bedsideHer.x; this.her.targetY = SPOTS.bedsideHer.y;
    } else if (spot === 'kitchen') {
      this.him.targetX = SPOTS.kitchenHim.x; this.him.targetY = SPOTS.kitchenHim.y;
      this.her.targetX = SPOTS.kitchenHer.x; this.her.targetY = SPOTS.kitchenHer.y;
    } else if (spot === 'window') {
      this.him.targetX = SPOTS.windowHim.x; this.him.targetY = SPOTS.windowHim.y;
      this.her.targetX = SPOTS.windowHer.x; this.her.targetY = SPOTS.windowHer.y;
    }
  }

  _awardPlayerAction(def, isRemote = false, senderName = '') {
    // Variety combo streak (Sims-style Flirty / Butterflies Moodlet!)
    if (this.lastActionId && this.lastActionId !== def.id && this.comboTimer > 0) {
      this.combo = Math.min(4, this.combo + 1);
    } else if (this.lastActionId !== def.id) {
      this.combo = 1;
    }
    this.lastActionId = def.id;
    this.comboTimer = 24;

    const moodlet = this.getMoodlet();
    const totalGain = def.gain + moodlet.bonus;
    const coinsEarned = (def.coins || 10) + moodlet.bonus * 2;

    if (!isRemote) {
      this.intimacy = clamp(this.intimacy + totalGain, 0, 100);
      this.loveCoins += coinsEarned;
      if (def.needs) {
        if (def.needs.hunger) this.needs.hunger = clamp(this.needs.hunger + def.needs.hunger, 0, 100);
        if (def.needs.energy) this.needs.energy = clamp(this.needs.energy + def.needs.energy, 0, 100);
        if (def.needs.fun) this.needs.fun = clamp(this.needs.fun + def.needs.fun, 0, 100);
      }
      this.stats.totalActions++;
      if (def.id === 'hug') this.stats.hugs++;
      if (def.id === 'kiss' || def.id === 'forehead') this.stats.kisses++;
      if (def.id === 'cuddle' || def.id === 'movie') this.stats.cuddles++;
      if (def.id === 'eat' || def.id === 'cook' || def.id === 'boba') this.stats.meals++;
      if (def.id === 'sleep') this.stats.sleeps++;
      if (def.id === 'dance') this.stats.dances++;
    }
    const isMaxed = this.intimacy >= 99.6;

    const midX = (this.him.x + this.her.x) * 0.5;
    const midY = (this.him.y + this.her.y) * 0.5;

    this.floats.push({
      x: midX,
      y: midY,
      z: 1.15,
      delta: totalGain,
      gold: isRemote,
      label: isRemote
        ? `💌 ${senderName || 'Partner'}: ${def.label} ${def.emoji}`
        : isMaxed
          ? `+${totalGain} ♥ FULL • +${coinsEarned} 💕`
          : `+${totalGain} ♥ • +${coinsEarned} 💕`,
      age: 0,
      duration: 2.45
    });

    const burstCount = Math.max(7, Math.round(totalGain * 1.05));
    this.spawnHearts(midX, midY, 1.35, burstCount);
    if (def.id === 'dance' || def.id === 'kiss' || def.id === 'stargaze') {
      this.spawnSparkles(midX, midY, 1.2, 14);
    }
    if (def.id === 'pillow') {
      this.spawnFeathers(midX, midY, 1.25, 16);
    }

    this._setBubble(this.her, def.herBubble, 3.6);
    this._setBubble(this.him, def.himBubble, 3.4);

    if (this.callbacks.onIntimacyChanged) {
      this.callbacks.onIntimacyChanged(this.intimacy, totalGain, def);
    }

    if (!isRemote && def.hasMiniGame) {
      this.startCookingMiniGame();
    }

    if (!isRemote) {
      this._checkWhimFulfilled(def.id);
      this._checkFullHeartMilestone(midX, midY);
      this.saveState();
      if (this.callbacks.onLocalBroadcast) {
        this.callbacks.onLocalBroadcast({ type: 'state_sync' }, this.exportSharedState());
      }
    }
  }

  _checkFullHeartMilestone(midX, midY) {
    if (this.intimacy >= 99.6 && !this.milestoneTriggered) {
      this.intimacy = 100;
      this.milestoneTriggered = true;
      this.audio.playAction('milestone');
      this.spawnHearts(midX, midY, 1.5, 26);
      this.spawnSparkles(4, 4, 1.6, 28);
      if (this.callbacks.onFullHeartMilestone) {
        this.callbacks.onFullHeartMilestone();
      }
    }
    if (this.intimacy < 88) {
      this.milestoneTriggered = false;
    }
  }

  _pickNextAutoRoutine(forceFresh = false) {
    const slot = this.getScheduleSlot();

    if (slot.isSleepHours) {
      const alreadyInBed =
        Math.hypot(this.him.x - SPOTS.bedHim.x, this.him.y - SPOTS.bedHim.y) < 0.15 &&
        Math.hypot(this.her.x - SPOTS.bedHer.x, this.her.y - SPOTS.bedHer.y) < 0.15;

      this.currentActivity = {
        type: 'auto',
        id: 'sleep',
        phase: alreadyInBed ? 'active' : 'moving',
        timer: 14,
        duration: 14,
        actionDef: null,
        awarded: false,
        inBed: true
      };
      this._assignSpotTargets('bed', 'sleep');
      this.lastWhisper = alreadyInBed
        ? 'Quiet late night: fast asleep together under the blush duvet 🌙'
        : 'Getting late — heading to bed together for the night 🌙';
      if (this.callbacks.onStatusText) this.callbacks.onStatusText(this.lastWhisper);
      return;
    }

    const pool = slot.weights;
    let filtered = pool.filter((p) => p.id !== this.currentActivity.id);
    if (filtered.length === 0 || (forceFresh && slot.mealName)) {
      filtered = pool;
    }

    let pick;
    if (forceFresh && slot.mealName) {
      pick = 'eat';
    } else {
      const totalW = filtered.reduce((acc, p) => acc + p.weight, 0);
      let r = Math.random() * totalW;
      pick = filtered[0].id;
      for (const item of filtered) {
        r -= item.weight;
        if (r <= 0) {
          pick = item.id;
          break;
        }
      }
    }

    if (pick === 'phone') {
      this.currentActivity = { type: 'auto', id: 'phone', phase: 'moving', timer: 11, duration: 11, actionDef: null, awarded: false, inBed: false };
      this._assignSpotTargets('sofa', 'phone');
      this.lastWhisper = `${slot.label}: lounging on the sofa scrolling phones together 📱`;
    } else if (pick === 'auto_cuddle') {
      this.currentActivity = { type: 'auto', id: 'auto_cuddle', phase: 'moving', timer: 10.5, duration: 10.5, actionDef: null, awarded: false, inBed: false };
      this._assignSpotTargets('sofa', 'cuddle');
      this.lastWhisper = `${slot.label}: curled up together on the loveseat 🛋️`;
    } else if (pick === 'eat') {
      const mealLabel = slot.mealName || 'a cozy meal';
      this.currentActivity = { type: 'auto', id: 'eat', phase: 'moving', timer: 11, duration: 11, actionDef: null, awarded: false, inBed: false };
      this._assignSpotTargets('dining', 'eat');
      this.lastWhisper = `${slot.label}: enjoying ${mealLabel} together at the table 🍜`;
    } else if (pick === 'auto_hug') {
      this.currentActivity = { type: 'auto', id: 'auto_hug', phase: 'moving', timer: 5.5, duration: 5.5, actionDef: null, awarded: false, inBed: false };
      this._assignSpotTargets('center', 'hug');
      this.lastWhisper = `${slot.label}: sharing a spontaneous warm hug 🤗`;
    } else if (pick === 'auto_kiss') {
      this.currentActivity = { type: 'auto', id: 'auto_kiss', phase: 'moving', timer: 4.8, duration: 4.8, actionDef: null, awarded: false, inBed: false };
      this._assignSpotTargets('center', 'kiss');
      this.lastWhisper = `${slot.label}: stealing a quick sweet kiss 💋`;
    } else {
      this.currentActivity = { type: 'auto', id: 'chill_room', phase: 'moving', timer: 8.5, duration: 8.5, actionDef: null, awarded: false, inBed: false };
      const variants = [
        [SPOTS.windowHim, SPOTS.windowHer, 'looking out at the view by the window ✨'],
        [SPOTS.kitchenHim, SPOTS.kitchenHer, 'brewing warm tea together in the kitchenette ☕'],
        [SPOTS.rugChillA, SPOTS.rugChillB, 'hanging out on the warm rug listening to vinyl 🎶']
      ];
      const v = variants[Math.floor(Math.random() * variants.length)];
      this.him.targetX = v[0].x; this.him.targetY = v[0].y;
      this.her.targetX = v[1].x; this.her.targetY = v[1].y;
      this.lastWhisper = `${slot.label}: ${v[2]}`;
    }

    if (this.callbacks.onStatusText) this.callbacks.onStatusText(this.lastWhisper);
  }

  _setBubble(char, text, duration = 3.2) {
    char.bubble = text;
    char.bubbleTimer = duration;
  }

  spawnHearts(gx, gy, gz, count = 8) {
    const colors = ['#ff6b93', '#ff8fab', '#f9a8c4', '#ffd166', '#ff5d8f'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'heart',
        x: gx + (Math.random() - 0.5) * 0.75,
        y: gy + (Math.random() - 0.5) * 0.75,
        z: gz + Math.random() * 0.25,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        vz: 0.48 + Math.random() * 0.45,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: (Math.random() - 0.5) * 0.5,
        age: 0,
        life: 1.5 + Math.random() * 1.1
      });
    }
  }

  spawnSparkles(gx, gy, gz, count = 10) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'sparkle',
        x: gx + (Math.random() - 0.5) * 1.6,
        y: gy + (Math.random() - 0.5) * 1.6,
        z: gz + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        vz: 0.25 + Math.random() * 0.4,
        size: 3 + Math.random() * 4,
        color: i % 2 === 0 ? '#ffe599' : '#ffb8d1',
        age: 0,
        life: 1.2 + Math.random() * 0.9
      });
    }
  }

  spawnFeathers(gx, gy, gz, count = 12) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'feather',
        x: gx + (Math.random() - 0.5) * 1.1,
        y: gy + (Math.random() - 0.5) * 1.1,
        z: gz + Math.random() * 0.5,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        vz: 0.35 + Math.random() * 0.45,
        size: 5 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#ffffff' : '#ffe6ef',
        rot: Math.random() * Math.PI,
        age: 0,
        life: 1.6 + Math.random() * 0.9
      });
    }
  }

  spawnZzz(gx, gy, gz) {
    this.particles.push({
      kind: 'zzz',
      x: gx + (Math.random() - 0.5) * 0.2,
      y: gy + (Math.random() - 0.5) * 0.2,
      z: gz,
      vx: 0.08,
      vy: -0.05,
      vz: 0.35,
      size: 10 + Math.random() * 4,
      color: '#e6d6ff',
      age: 0,
      life: 2.2
    });
  }

  step(dt) {
    const safeDt = Math.min(dt, 0.08);
    this.timeSec += safeDt;

    // 1. Advance in-game clock & check 24h schedule transitions
    this.gameHour = (this.gameHour + safeDt * this.timeSpeed) % 24;
    const slot = this.getScheduleSlot();
    if (slot.id !== this.currentScheduleSlot) {
      this.currentScheduleSlot = slot.id;
      if (this.currentActivity.type === 'auto') {
        const stillValid = slot.allowed.includes(this.currentActivity.id);
        if (!stillValid || slot.mealName || slot.isSleepHours) {
          this._pickNextAutoRoutine(true);
        }
      }
      if (slot.isSleepHours && this.activeWhim && !['kiss', 'hug', 'forehead'].includes(this.activeWhim.targetId)) {
        this._rollNextWhim();
      }
    }

    // 2. Cooldowns & combo timer
    for (const key of Object.keys(this.cooldowns)) {
      if (this.cooldowns[key] > 0) this.cooldowns[key] = Math.max(0, this.cooldowns[key] - safeDt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= safeDt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // 3. Intimacy decay & Sims-style Needs updates (paused while enjoying a full-screen party mini-game!)
    const isPlayerActive = this.currentActivity.type === 'player' || this.partyOpen;
    if (!isPlayerActive) {
      this.intimacy = clamp(this.intimacy - this.decayRate * safeDt, 0, 100);
    }

    const sleeping = this.him.pose === 'sleep' && this.her.pose === 'sleep';
    const eating = this.him.pose === 'eat';
    this.needs.hunger = clamp(this.needs.hunger + (eating ? 3.5 : -0.14) * safeDt, 10, 100);
    this.needs.energy = clamp(this.needs.energy + (sleeping ? 4.8 : -0.11) * safeDt, 10, 100);
    this.needs.fun = clamp(this.needs.fun + (this.audio.vinylPlaying ? 0.25 : -0.15) * safeDt, 10, 100);

    // 4. Interactive Cooking Mini-Game cursor motion
    if (this.miniGame && this.miniGame.active && !this.miniGame.resolved) {
      this.miniGame.pos += this.miniGame.dir * this.miniGame.speed * safeDt;
      if (this.miniGame.pos >= 0.96) { this.miniGame.pos = 0.96; this.miniGame.dir = -1; }
      if (this.miniGame.pos <= 0.04) { this.miniGame.pos = 0.04; this.miniGame.dir = 1; }
    }

    // 5. Living Kitty AI (when adopted!)
    if (this.kitty.bounce > 0) {
      this.kitty.bounce = Math.max(0, this.kitty.bounce - safeDt * 2.2);
    }
    if (this.decor.kittyAdopted) {
      this._stepKitty(safeDt);
    }

    // 6. Move characters smoothly
    const himArrived = this._moveCharacter(this.him, safeDt);
    const herArrived = this._moveCharacter(this.her, safeDt);

    // 7. Update current activity phase
    const act = this.currentActivity;
    if (act.phase === 'moving') {
      if (himArrived && herArrived) {
        act.phase = 'active';
        if (act.type === 'player' && !act.awarded && act.actionDef) {
          act.awarded = true;
          this._awardPlayerAction(act.actionDef, Boolean(act.isRemote), act.senderName || '');
        } else if (act.type === 'auto') {
          this._onAutoActivityStart(act.id);
        }
      }
    } else {
      act.timer -= safeDt;
      this._applyActivePoseAndAmbient(act, safeDt);
      if (act.timer <= 0) {
        this._pickNextAutoRoutine();
      }
    }

    // 8. Longing / dreamy speech bubbles
    this.needsBubbleCooldown -= safeDt;
    if (this.needsBubbleCooldown <= 0 && !isPlayerActive) {
      this.needsBubbleCooldown = 9 + Math.random() * 6;
      if (sleeping) {
        if (this.intimacy < 40) this._setBubble(this.her, 'hold me closer… 🌙', 3.4);
        else if (Math.random() < 0.45) this._setBubble(Math.random() < 0.5 ? this.her : this.him, 'dreaming of you… 🌙', 3.2);
      } else if (this.intimacy < 38) {
        const lines = ['miss your hugs… 🥺', 'kiss me? 💕', 'come cuddle~', 'need attention!!'];
        this._setBubble(this.her, lines[Math.floor(Math.random() * lines.length)], 3.8);
      } else if (this.needs.hunger < 35) {
        this._setBubble(this.her, 'tummy rumbled… cook? 🍳', 3.5);
      } else if (this.needs.fun < 38) {
        this._setBubble(this.her, 'movie night or pillow fight? 🎬', 3.5);
      } else if (this.intimacy >= 85 && Math.random() < 0.45) {
        this._setBubble(Math.random() < 0.5 ? this.her : this.him, 'so happy with you ♥', 3.2);
      }
    }

    // 9. Update bubbles, particles & floats
    [this.him, this.her].forEach((c) => {
      if (c.bubbleTimer > 0) {
        c.bubbleTimer -= safeDt;
        if (c.bubbleTimer <= 0) c.bubble = '';
      }
    });

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += safeDt;
      pt.x += pt.vx * safeDt;
      pt.y += pt.vy * safeDt;
      if (pt.kind === 'feather') {
        pt.vz -= 0.48 * safeDt; // gentle floating feather gravity!
        pt.x += Math.sin(pt.age * 5 + i) * 0.16 * safeDt;
      }
      pt.z = Math.max(0.05, pt.z + pt.vz * safeDt);
      if (pt.age >= pt.life) this.particles.splice(i, 1);
    }

    for (let i = this.floats.length - 1; i >= 0; i--) {
      const fl = this.floats[i];
      fl.age += safeDt;
      if (fl.age >= fl.duration) this.floats.splice(i, 1);
    }
  }

  _stepKitty(dt) {
    const k = this.kitty;
    // At deep sleep hours, kitty naps peacefully near the rug without zooming around!
    if (this.isSleepingHours()) {
      k.moving = false;
      return;
    }
    const dx = k.targetX - k.x;
    const dy = k.targetY - k.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.05) {
      const step = Math.min(dist, 1.15 * dt);
      k.x += (dx / dist) * step;
      k.y += (dy / dist) * step;
      k.moving = true;
      k.facing = (dx - dy) >= 0 ? 1 : -1;
    } else {
      k.moving = false;
      k.waitTimer -= dt;
      if (k.waitTimer <= 0) {
        k.waitTimer = 5 + Math.random() * 6;
        const pick = KITTY_SPOTS[Math.floor(Math.random() * KITTY_SPOTS.length)];
        k.targetX = pick.x;
        k.targetY = pick.y;
      }
    }
  }

  _moveCharacter(ch, dt) {
    const dx = ch.targetX - ch.x;
    const dy = ch.targetY - ch.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.04) {
      ch.x = ch.targetX;
      ch.y = ch.targetY;
      return true;
    }
    const speed = 2.8;
    const step = Math.min(dist, speed * dt);
    ch.x += (dx / dist) * step;
    ch.y += (dy / dist) * step;
    ch.pose = 'walk';
    const screenDx = dx - dy;
    if (Math.abs(screenDx) > 0.01) ch.facing = screenDx >= 0 ? 1 : -1;
    return false;
  }

  _onAutoActivityStart(id) {
    const midX = (this.him.x + this.her.x) * 0.5;
    const midY = (this.him.y + this.her.y) * 0.5;
    const slot = this.getScheduleSlot();
    if (id === 'phone') {
      this._setBubble(this.her, 'look at this meme 😂', 3.4);
      this._setBubble(this.him, 'haha send me that!', 3.4);
    } else if (id === 'auto_cuddle') {
      this.spawnHearts(midX, midY, 1.15, 3);
      this._setBubble(this.her, 'so cozy here 💕', 3.2);
    } else if (id === 'eat') {
      if (slot.id === 'breakfast') {
        this._setBubble(this.her, 'good morning~ ☀️', 3.4);
        this._setBubble(this.him, 'coffee’s warm ☕', 3.4);
      } else if (slot.id === 'lunch') {
        this._setBubble(this.her, 'lunchtime!! 🍜', 3.2);
      } else {
        this._setBubble(this.her, 'dinner smells so good~ 🍜', 3.2);
      }
    } else if (id === 'sleep') {
      this._setBubble(this.her, 'goodnight love… 🌙', 3.2);
      this._setBubble(this.him, 'sweet dreams~', 3.0);
    } else if (id === 'auto_hug') {
      this.spawnHearts(midX, midY, 1.3, 4);
      this._setBubble(this.her, 'random hug~ 🤗', 2.8);
    } else if (id === 'auto_kiss') {
      this.spawnHearts(midX, midY, 1.3, 5);
      this._setBubble(this.him, 'boop! 💋', 2.6);
    }
  }

  _applyActivePoseAndAmbient(act, dt) {
    const id = act.id;
    const midX = (this.him.x + this.her.x) * 0.5;
    const midY = (this.him.y + this.her.y) * 0.5;

    if (act.inBed && id !== 'sleep') {
      this.him.pose = 'sleep';
      this.her.pose = 'sleep';
      if (Math.random() < dt * 1.8) this.spawnHearts(0.85, 1.4, 1.08, 1);
      if (Math.random() < dt * 0.55) this.spawnZzz(0.82, 1.4, 1.05);
      return;
    }

    if (id === 'phone') {
      this.him.pose = 'phone'; this.her.pose = 'phone';
      this.him.facing = 1; this.her.facing = 1;
    } else if (id === 'cuddle' || id === 'auto_cuddle') {
      this.him.pose = 'cuddle'; this.her.pose = 'cuddle';
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 1.4) this.spawnHearts(midX, midY, 1.1, 1);
    } else if (id === 'movie') {
      this.him.pose = 'movie'; this.her.pose = 'movie';
      this.him.facing = 1; this.her.facing = 1;
      if (Math.random() < dt * 1.1) this.spawnHearts(midX, midY, 1.15, 1);
    } else if (id === 'boba') {
      this.him.pose = 'boba'; this.her.pose = 'boba';
      this.him.facing = 1; this.her.facing = 1;
      if (Math.random() < dt * 1.0) this.spawnSparkles(midX, midY, 1.1, 1);
    } else if (id === 'eat') {
      this.him.pose = 'eat'; this.her.pose = 'eat';
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 0.85) this.spawnSparkles(6.08, 2.98, 1.1, 1);
    } else if (id === 'cook') {
      this.him.pose = 'cook'; this.her.pose = 'cook';
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 1.6) this.spawnSparkles(6.5, 0.8, 1.35, 1);
    } else if (id === 'pillow') {
      this.him.pose = 'pillow'; this.her.pose = 'pillow';
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 3.8) this.spawnFeathers(midX, midY, 1.25, 1);
    } else if (id === 'stargaze') {
      this.him.pose = 'stargaze'; this.her.pose = 'stargaze';
      this.him.facing = -1; this.her.facing = -1;
      if (Math.random() < dt * 1.4) this.spawnSparkles(midX, midY, 1.35, 1);
    } else if (id === 'hair') {
      this.him.pose = 'hair'; this.her.pose = 'hair';
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 1.6) this.spawnHearts(midX, midY, 1.35, 1);
    } else if (id === 'joke') {
      this.him.pose = 'joke'; this.her.pose = 'joke';
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 1.6) this.spawnSparkles(midX, midY, 1.3, 1);
    } else if (id === 'sleep') {
      this.him.pose = 'sleep'; this.her.pose = 'sleep';
      if (Math.random() < dt * 0.95) this.spawnZzz(0.82, 1.4, 1.05);
      if (act.type === 'player' && Math.random() < dt * 0.7) this.spawnHearts(0.85, 1.4, 1.0, 1);
    } else if (id === 'hug' || id === 'auto_hug') {
      this.him.pose = 'hug'; this.her.pose = 'hug';
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 1.5) this.spawnHearts(midX, midY, 1.35, 1);
    } else if (id === 'kiss' || id === 'auto_kiss') {
      this.him.pose = 'kiss'; this.her.pose = 'kiss';
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 2.1) this.spawnHearts(midX, midY, 1.4, 1);
    } else if (id === 'forehead') {
      this.him.pose = 'forehead'; this.her.pose = 'forehead';
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 1.4) this.spawnHearts(midX, midY, 1.38, 1);
    } else if (id === 'dance') {
      this.him.pose = 'dance'; this.her.pose = 'dance';
      const sway = Math.sin(this.timeSec * 1.9) * 0.24;
      const swayY = Math.cos(this.timeSec * 1.9) * 0.14;
      this.him.x = SPOTS.centerCloseHim.x + sway;
      this.him.y = SPOTS.centerCloseHim.y + swayY;
      this.her.x = SPOTS.centerCloseHer.x + sway;
      this.her.y = SPOTS.centerCloseHer.y + swayY;
      this.him.facing = 1; this.her.facing = -1;
      if (Math.random() < dt * 2.2) this.spawnSparkles(midX, midY, 1.3, 1);
      if (Math.random() < dt * 1.2) this.spawnHearts(midX, midY, 1.45, 1);
    } else {
      this.him.pose = 'idle'; this.her.pose = 'idle';
      this.him.facing = 1; this.her.facing = -1;
    }
  }

  render() {
    const ctx = this.ctx;
    const cam = this.cam;
    const theme = getDaylightTheme(this.gameHour);
    const tier = this.getIntimacyTier();
    const moodlet = this.getMoodlet();

    const bgGrad = ctx.createLinearGradient(0, 0, 0, cam.height);
    if (theme.nightness > 0.45) {
      bgGrad.addColorStop(0, '#181526');
      bgGrad.addColorStop(0.55, '#251d32');
      bgGrad.addColorStop(1, '#1d1624');
    } else if (theme.sunset > 0.25) {
      bgGrad.addColorStop(0, '#3a2c47');
      bgGrad.addColorStop(0.55, '#593b4f');
      bgGrad.addColorStop(1, '#362333');
    } else {
      bgGrad.addColorStop(0, '#f4e6d8');
      bgGrad.addColorStop(0.55, '#f9efe5');
      bgGrad.addColorStop(1, '#eedacc');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cam.width, cam.height);

    if (theme.nightness > 0.25) {
      ctx.save();
      for (let i = 0; i < 24; i++) {
        const bx = ((i * 197.3) % 1) * cam.width;
        const by = ((i * 113.7) % 1) * cam.height;
        const tw = 0.2 + 0.35 * Math.sin(this.timeSec * 1.4 + i * 2.1);
        ctx.fillStyle = `rgba(255, 224, 185, ${tw * theme.nightness})`;
        ctx.beginPath();
        ctx.arc(bx, by, (1.1 + (i % 3) * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    this.room.drawBase(ctx, cam, theme, this.timeSec, this.intimacy, this.decor);

    const bothSleeping = this.him.pose === 'sleep' && this.her.pose === 'sleep';
    const showMeal = this.currentActivity.id === 'eat';
    const isMovieNight = this.currentActivity.id === 'movie' && this.currentActivity.phase === 'active';
    const isCooking = this.currentActivity.id === 'cook';
    const isPillowFight = this.currentActivity.id === 'pillow' && this.currentActivity.phase === 'active';

    const renderables = this.room.getRenderables(ctx, cam, theme, this.timeSec, {
      bothSleeping,
      showMeal,
      isMovieNight,
      isCooking,
      isPillowFight,
      vinylPlaying: this.audio.vinylPlaying,
      decor: this.decor,
      kitty: this.kitty,
      kittyBounce: this.kitty.bounce
    });

    const isClose =
      ['hug', 'kiss', 'forehead', 'dance', 'hair'].includes(this.him.pose);

    const himLean =
      this.him.pose === 'kiss' ? 5.5 :
      this.him.pose === 'hug' ? 4.5 :
      this.him.pose === 'forehead' ? 4.8 :
      this.him.pose === 'cuddle' || this.him.pose === 'movie' ? 2.5 : 0;

    const herLean =
      this.her.pose === 'kiss' ? -5.5 :
      this.her.pose === 'hug' ? -4.5 :
      this.her.pose === 'forehead' ? -3.5 :
      this.her.pose === 'cuddle' || this.her.pose === 'movie' ? -5.5 : 0;

    const charZ = (ch) =>
      ch.pose === 'sleep' ? 0.68 :
      ch.pose === 'cuddle' || ch.pose === 'movie' || ch.pose === 'phone' || ch.pose === 'boba' ? 0.34 :
      ch.pose === 'eat' ? 0.25 : 0;

    const charDepth = (ch) => {
      if (ch.pose === 'sleep') return 2.35 + (ch.id === 'her' ? 0.08 : 0);
      if (['cuddle', 'movie', 'phone', 'boba'].includes(ch.pose)) return 7.1 + (ch.id === 'her' ? 0.08 : 0);
      if (ch.pose === 'eat') return ch.id === 'him' ? 8.3 : 8.42;
      return ch.x + ch.y + (ch.id === 'her' ? 0.04 : 0);
    };

    const blushBase = clamp(0.28 + (this.intimacy / 100) * 0.4, 0.28, 0.72);
    const showPlumbobHim = this.hoveredChar === 'him' || this.combo >= 2;
    const showPlumbobHer = this.hoveredChar === 'her' || this.combo >= 2;

    renderables.push({
      depth: charDepth(this.him),
      draw: () =>
        drawChibiCharacter(ctx, cam, { ...this.him, z: charZ(this.him) }, this.timeSec, {
          isPartner: false,
          pose: this.him.pose,
          facing: this.him.facing,
          blush: blushBase,
          mood: tier.mood,
          lean: himLean,
          plumbob: showPlumbobHim ? { color: moodlet.color } : null
        })
    });

    renderables.push({
      depth: charDepth(this.her),
      draw: () =>
        drawChibiCharacter(ctx, cam, { ...this.her, z: charZ(this.her) }, this.timeSec, {
          isPartner: true,
          pose: this.her.pose,
          facing: this.her.facing,
          blush: blushBase + 0.08,
          mood: tier.mood,
          lean: herLean,
          plumbob: showPlumbobHer ? { color: moodlet.color } : null
        })
    });

    if (isClose || this.him.pose === 'cuddle' || this.him.pose === 'movie') {
      const mx = (this.him.x + this.her.x) * 0.5;
      const my = (this.him.y + this.her.y) * 0.5;
      renderables.push({
        depth: Math.min(charDepth(this.him), charDepth(this.her)) - 0.12,
        draw: () => {
          const p = cam.toScreen(mx, my, 0.65);
          const r = cam.s(54);
          const g = ctx.createRadialGradient(p.x, p.y, cam.s(4), p.x, p.y, r);
          g.addColorStop(0, 'rgba(255, 146, 178, 0.34)');
          g.addColorStop(1, 'rgba(255, 146, 178, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    renderables.sort((a, b) => a.depth - b.depth);
    for (const item of renderables) item.draw();

    this.room.drawLightingOverlay(ctx, cam, theme, this.timeSec, this.intimacy, {
      isMovieNight,
      hoveredId: this.hoveredObject
    });

    this._drawParticles(ctx, cam);

    const bothSpeaking = Boolean(this.him.bubble && this.her.bubble);
    const himScreen = cam.toScreen(this.him.x, this.him.y, charZ(this.him));
    const herScreen = cam.toScreen(this.her.x, this.her.y, charZ(this.her));
    const himIsLeft = himScreen.x <= herScreen.x;
    [this.him, this.her].forEach((ch) => {
      if (ch.bubble) {
        const a = Math.min(1, ch.bubbleTimer / 0.45);
        const isLeft = ch.id === 'him' ? himIsLeft : !himIsLeft;
        const ox = bothSpeaking ? (isLeft ? -28 : 28) : 0;
        const oy = bothSpeaking ? (ch.id === 'him' ? -18 : 6) : 0;
        drawThoughtBubble(ctx, cam, ch.x, ch.y, charZ(ch), ch.bubble, a, ox, oy);
      }
    });

    for (const fl of this.floats) {
      drawIntimacyFloat(ctx, cam, fl);
    }
  }

  _drawParticles(ctx, cam) {
    for (const pt of this.particles) {
      const p = cam.toScreen(pt.x, pt.y, pt.z);
      const t = pt.age / pt.life;
      const alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.35) / 0.65);

      if (pt.kind === 'heart') {
        const pop = t < 0.2 ? 0.6 + (t / 0.2) * 0.5 : 1.05 - t * 0.15;
        drawHeart(ctx, p.x, p.y, cam.s(pt.size * pop), pt.color, alpha, pt.rot);
      } else if (pt.kind === 'sparkle') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.fillStyle = pt.color;
        const r = cam.s(pt.size * (0.6 + 0.4 * Math.sin(pt.age * 10)));
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.fill();
        ctx.restore();
      } else if (pt.kind === 'feather') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.translate(p.x, p.y);
        ctx.rotate(pt.rot + pt.age * 2.5);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, cam.s(pt.size), cam.s(pt.size * 0.42), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (pt.kind === 'zzz') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.font = `700 ${Math.round(cam.s(pt.size))}px "Quicksand", sans-serif`;
        ctx.fillStyle = pt.color;
        ctx.textAlign = 'center';
        ctx.fillText('z', p.x, p.y);
        ctx.restore();
      }
    }
  }

  formatClock() {
    const h24 = Math.floor(this.gameHour) % 24;
    const mins = Math.floor((this.gameHour - Math.floor(this.gameHour)) * 60);
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
  }
}
