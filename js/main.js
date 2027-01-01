// App entry point: wires CozyFlatEngine, Sims-style Needs/Whims/Context Menu,
// Cooking Timing Mini-Game, Tabbed Affection/Dates/Gifts Dock, Vinyl Audio & Romantic Modals!

import { CozyAudio } from './audio.js?v=mobile6';
import { CozyFlatEngine, ACTIONS, GIFTS } from './engine.js?v=mobile6';
import { PartyMiniGameManager, MINIGAMES, RHYTHM_SONGS, RHYTHM_DIFFICULTIES } from './minigames.js?v=mobile6';
import { CoupleSyncClient } from './sync.js?v=mobile6';
import { getDaylightTheme } from './iso.js?v=mobile6';

const canvas = document.getElementById('gameCanvas');
const audio = new CozyAudio();

// HUD refs
const intimacyFill = document.getElementById('intimacyFill');
const intimacyTrack = document.getElementById('intimacyTrack');
const intimacyValue = document.getElementById('intimacyValue');
const intimacyDelta = document.getElementById('intimacyDelta');
const tierPill = document.getElementById('tierPill');
const moodletPill = document.getElementById('moodletPill');
const decayIndicator = document.getElementById('decayIndicator');
const heartIcon = document.getElementById('heartIcon');
const coupleTitleText = document.getElementById('coupleTitleText');
const loveFlash = document.getElementById('loveFlash');

const needHunger = document.getElementById('needHunger');
const needEnergy = document.getElementById('needEnergy');
const needFun = document.getElementById('needFun');
const loveCoinsValue = document.getElementById('loveCoinsValue');

const whimCard = document.getElementById('whimCard');
const whimText = document.getElementById('whimText');
const whimReward = document.getElementById('whimReward');
const btnDoWhim = document.getElementById('btnDoWhim');

const clockIcon = document.getElementById('clockIcon');
const clockTime = document.getElementById('clockTime');
const clockPeriod = document.getElementById('clockPeriod');
const whisperToast = document.getElementById('whisperToast');
const actionDock = document.getElementById('actionDock');
const btnVinyl = document.getElementById('btnVinyl');
const vinylLabel = document.getElementById('vinylLabel');

// Sims Context Menu & Cooking Mini-Game refs
const contextMenu = document.getElementById('contextMenu');
const ctxTitle = document.getElementById('ctxTitle');
const ctxItems = document.getElementById('ctxItems');

const miniGamePanel = document.getElementById('miniGamePanel');
const mgMarker = document.getElementById('mgMarker');
const mgResult = document.getElementById('mgResult');
const btnMiniGameTap = document.getElementById('btnMiniGameTap');

// Full-Screen Mario Party Arcade Overlay refs
const partyOverlay = document.getElementById('partyOverlay');
const partyCanvas = document.getElementById('partyCanvas');
const partyEmoji = document.getElementById('partyEmoji');
const partyTitle = document.getElementById('partyTitle');
const partyScore = document.getElementById('partyScore');
const partyExtra = document.getElementById('partyExtra');
const partyTimer = document.getElementById('partyTimer');
const partyControls = document.getElementById('partyControls');
const partyResults = document.getElementById('partyResults');
const rhythmSetup = document.getElementById('rhythmSetup');
const rhythmSongGrid = document.getElementById('rhythmSongGrid');
const rhythmDiffGrid = document.getElementById('rhythmDiffGrid');
const podiumRhythmStats = document.getElementById('podiumRhythmStats');

let lastPartyGameId = null;
let selectedSongId = 'jpop';
let selectedDiffId = 'normal';

// Modals
const welcomeOverlay = document.getElementById('welcomeOverlay');
const welcomeHeading = document.getElementById('welcomeHeading');
const welcomeNotePreview = document.getElementById('welcomeNotePreview');
const polaroidModal = document.getElementById('polaroidModal');
const milestoneModal = document.getElementById('milestoneModal');
const customizeModal = document.getElementById('customizeModal');
const togetherModal = document.getElementById('togetherModal');

// Play Together & Live Whisper UI refs
const btnTogether = document.getElementById('btnTogether');
const togetherLabel = document.getElementById('togetherLabel');
const btnChatToggle = document.getElementById('btnChatToggle');
const liveChatBar = document.getElementById('liveChatBar');
const liveChatInput = document.getElementById('liveChatInput');
const syncStatusBanner = document.getElementById('syncStatusBanner');
const syncStatusText = document.getElementById('syncStatusText');
const inputRoomCode = document.getElementById('inputRoomCode');
const shareUrlOutput = document.getElementById('shareUrlOutput');
const lanShareRow = document.getElementById('lanShareRow');

let currentTab = 'affection';
let deltaTimeout = null;
let flashTimeout = null;

function showWhisper(text, bump = false) {
  whisperToast.textContent = text;
  if (bump) {
    whisperToast.classList.add('bump');
    setTimeout(() => whisperToast.classList.remove('bump'), 700);
  }
}

function pulseIntimacyFeedback(gain) {
  intimacyDelta.textContent = `+${gain} ↑`;
  intimacyDelta.classList.add('show');
  heartIcon.classList.add('pop');
  loveFlash.classList.add('active');

  clearTimeout(deltaTimeout);
  deltaTimeout = setTimeout(() => {
    intimacyDelta.classList.remove('show');
    heartIcon.classList.remove('pop');
  }, 1600);

  clearTimeout(flashTimeout);
  flashTimeout = setTimeout(() => {
    loveFlash.classList.remove('active');
  }, 550);
}

function closeContextMenu() {
  contextMenu.classList.add('hidden');
}

function openContextMenu({ title, x, y, items }) {
  ctxTitle.textContent = title;
  ctxItems.innerHTML = '';

  for (const item of items) {
    const btn = document.createElement('button');
    btn.className = 'ctx-item-btn';
    btn.innerHTML = `
      <span class="ctx-item-left"><span>${item.emoji}</span><span>${item.label}</span></span>
      <span class="ctx-badge">${item.badge}</span>
    `;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeContextMenu();
      if (item.type === 'vinyl') {
        syncVinylButton(engine.toggleVinylMusic());
      } else if (item.type === 'minigame') {
        launchPartyMiniGame(item.id);
      } else if (item.type === 'action') {
        engine.triggerAction(item.id);
      }
    });
    ctxItems.appendChild(btn);
  }

  contextMenu.classList.remove('hidden');
  // Position smoothly inside viewport bounds
  const rect = contextMenu.getBoundingClientRect();
  const px = Math.min(Math.max(12, x + 10), window.innerWidth - rect.width - 12);
  const py = Math.min(Math.max(70, y - 16), window.innerHeight - rect.height - 155);
  contextMenu.style.left = `${px}px`;
  contextMenu.style.top = `${py}px`;
}

function syncVinylButton(isPlaying) {
  btnVinyl.classList.toggle('active', isPlaying);
  vinylLabel.textContent = isPlaying ? 'Playing' : 'Vinyl';
}

const engine = new CozyFlatEngine(canvas, audio, {
  onActionTriggered: (def, whisper) => {
    closeContextMenu();
    showWhisper(`${def.emoji} ${whisper}`, true);
  },
  onIntimacyChanged: (_val, gain, def) => {
    pulseIntimacyFeedback(gain);
    showWhisper(`${def.emoji} Intimacy rose +${gain}! ${engine.lastWhisper}`, true);
  },
  onStatusText: (text) => {
    showWhisper(text, false);
  },
  onOpenPolaroids: () => {
    closeContextMenu();
    openPolaroids();
  },
  onOpenContextMenu: (cfg) => openContextMenu(cfg),
  onDismissContextMenu: () => closeContextMenu(),
  onWhimFulfilled: (w) => {
    whimCard.classList.add('celebrate');
    setTimeout(() => whimCard.classList.remove('celebrate'), 900);
    showWhisper(`★ Wish Fulfilled! +${w.bonusIntimacy} Intimacy ♥ & +${w.bonusCoins} Love Coins 💕`, true);
    if (currentTab === 'gifts') renderDock();
  },
  onMiniGameStart: () => {
    mgResult.textContent = '';
    btnMiniGameTap.disabled = false;
    miniGamePanel.classList.remove('hidden');
  },
  onMiniGameEnd: () => {
    miniGamePanel.classList.add('hidden');
  },
  onFullHeartMilestone: () => {
    document.getElementById('secretLoveNote').textContent = engine.profile.secretNote;
    milestoneModal.classList.remove('hidden');
  },
  onStateSynced: () => {
    syncProfileUI();
    renderDock();
    updateHUD();
  },
  onLocalBroadcast: (event, fullState) => {
    if (syncClient) syncClient.sendEvent(event, fullState);
  },
  onCameraChanged: (moved) => {
    const resetBtn = document.getElementById('btnResetCamera');
    if (resetBtn) resetBtn.classList.toggle('hidden', !moved);
  }
});

// Initialize Hybrid Live 2-Player Couple Sync Client!
const syncClient = new CoupleSyncClient({
  onStatusChange: (st) => {
    btnTogether.classList.toggle('online', st.partnerOnline);
    togetherLabel.textContent = st.partnerOnline ? 'Live ♥' : 'Together';
    syncStatusBanner.classList.toggle('online', st.partnerOnline);
    const modeLabel =
      st.mode === 'python-sse' ? 'Live Server Sync' :
      st.mode === 'p2p-webrtc' ? 'P2P Web Sync' : 'Local Sync';
    syncStatusText.textContent = st.partnerOnline
      ? `Connected together in room ${st.room}! (${modeLabel}) ♥`
      : `Room ${st.room} ready (${modeLabel}) — share the link below with your partner!`;
    inputRoomCode.value = st.room;
    document.querySelectorAll('.role-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.role === st.role);
    });
    shareUrlOutput.value = syncClient.getShareUrl(engine.profile);
    const shareLabel = document.getElementById('shareLinkLabel');
    if (shareLabel) {
      shareLabel.textContent = st.role === 'her'
        ? 'Magic Invite Link for Him (carries your room + personal love notes!)'
        : 'Magic Invite Link for Her (carries your room + personal love notes!)';
    }
    lanShareRow.classList.toggle('hidden', !st.lanUrl);
  },
  onPartnerJoined: (info) => {
    const pName = info.role === 'her' ? engine.profile.herName : engine.profile.himName;
    audio.playAction('whim');
    showWhisper(`💚 ${pName} just joined Our Cozy Flat live with you! ♥`, true);
  },
  onRemoteState: (remoteState) => {
    engine.applyRemoteState(remoteState);
  },
  onRemoteEvent: (msg) => {
    const senderName = msg.role === 'her' ? engine.profile.herName : engine.profile.himName;
    if (msg.type === 'action' && msg.actionId) {
      engine.triggerAction(msg.actionId, { isRemote: true, senderName });
    } else if (msg.type === 'whisper' && msg.text) {
      engine.sendLoveWhisper(msg.text, msg.speakerRole || msg.role || 'him', true);
    } else if (msg.type === 'pet_kitty') {
      engine.petKitty(true, senderName);
    } else if (msg.type === 'gift' && msg.giftId) {
      engine.buyGift(msg.giftId, true, senderName);
      if (currentTab === 'gifts') renderDock();
    } else if (msg.type === 'time_preset' && typeof msg.hour === 'number') {
      engine.setTimePreset(msg.hour, true);
    } else if (msg.type === 'minigame_result' && msg.result) {
      engine.receiveRemoteMiniGameResult(msg.result, senderName);
      if (currentTab === 'minigames') renderDock();
    }
  }
});

// If opened via a Magic Invite Link carrying custom nicknames & love note, apply them immediately!
if (syncClient.incomingProfile) {
  engine.updateProfile(syncClient.incomingProfile, true);
}

// Wire Full-Screen Mario Party Mini-Games Manager!
const partyManager = new PartyMiniGameManager(partyCanvas, audio, {
  onStart: (def, rhythmTrack = null) => {
    partyEmoji.textContent = rhythmTrack ? rhythmTrack.song.emoji : def.emoji;
    partyTitle.textContent = rhythmTrack
      ? `${rhythmTrack.song.title} • ${rhythmTrack.diff.label}`
      : def.title;
    partyScore.textContent = '0';
    partyTimer.textContent = rhythmTrack
      ? String(Math.ceil(rhythmTrack.totalDuration))
      : def.id === 'photo' ? '20' : def.id === 'pancake' ? '26' : '35';
    partyExtra.textContent = 'Get Ready!';
    partyResults.classList.add('hidden');
    rhythmSetup.classList.add('hidden');
    buildPartyControls(def);
  },
  onHUDTick: ({ score, timeLeft, extra }) => {
    partyScore.textContent = String(score);
    partyTimer.textContent = String(timeLeft);
    partyExtra.textContent = extra;
    // Dynamically switch Claw button text to "💪 HOLD TIGHT! TAP FAST!" during shaky lift/carry!
    if (partyManager.gameId === 'claw') {
      const dropBtn = partyControls.querySelector('.drop-main');
      const st = partyManager.state;
      if (dropBtn && st) {
        const shakyHold = (st.clawPhase === 'lift' || st.clawPhase === 'deliver') && st.grabbed && st.gripQuality !== 'perfect';
        dropBtn.textContent = shakyHold ? '💪 TAP FAST TO HOLD!' : '🧸 DROP CLAW!';
      }
    }
  },
  onFinish: (result) => {
    const { isNewBest } = engine.applyMiniGameResult(result);
    document.getElementById('podiumMedal').textContent = result.medal;
    document.getElementById('podiumGameName').textContent = result.rhythmMeta
      ? result.rhythmMeta.songLabel.toUpperCase()
      : result.title.toUpperCase();
    document.getElementById('podiumRank').textContent = result.rank;
    document.getElementById('podiumScore').textContent = `${result.score} pts`;
    document.getElementById('podiumNewBest').classList.toggle('hidden', !isNewBest);
    document.getElementById('podiumRewIntimacy').textContent = `+${result.intimacyGain} Intimacy ♥`;
    document.getElementById('podiumRewCoins').textContent = `+${result.coinGain} Love Coins 💕`;
    if (result.rhythmMeta) {
      const j = result.rhythmMeta.judges;
      podiumRhythmStats.innerHTML = `
        <div><strong>${result.rhythmMeta.accuracy}% Accuracy</strong> • Max Combo <strong>x${result.maxCombo}</strong>${result.rhythmMeta.fullCombo ? ' 🌟 FULL COMBO!' : ''}</div>
        <div class="rhythm-judge-row">
          <span style="color:#d97706">PERFECT ${j.perfect}</span>
          <span style="color:#d95276">GREAT ${j.great}</span>
          <span style="color:#3b82f6">GOOD ${j.good}</span>
          <span style="color:#8c7f99">MISS ${j.miss}</span>
        </div>
      `;
      podiumRhythmStats.classList.remove('hidden');
    } else {
      podiumRhythmStats.classList.add('hidden');
    }
    partyResults.classList.remove('hidden');
    if (currentTab === 'minigames' || currentTab === 'gifts') renderDock();
  }
});

function buildPartyControls(def) {
  partyControls.innerHTML = '';
  const bindPress = (el, onDown, onUp = null) => {
    const down = (e) => {
      e.preventDefault();
      el.classList.add('pressed');
      onDown();
    };
    const up = (e) => {
      if (e) e.preventDefault();
      el.classList.remove('pressed');
      if (onUp) onUp();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  };

  if (def.id === 'claw') {
    const leftBtn = document.createElement('button');
    leftBtn.className = 'party-pad-btn arrow-btn';
    leftBtn.textContent = '◀';
    leftBtn.setAttribute('aria-label', 'Move claw left');
    bindPress(leftBtn, () => partyManager.setMoveDir(-1), () => partyManager.setMoveDir(0));

    const dropBtn = document.createElement('button');
    dropBtn.className = 'party-pad-btn drop-main';
    dropBtn.textContent = '🧸 DROP CLAW!';
    bindPress(dropBtn, () => partyManager.triggerPrimaryAction());

    const rightBtn = document.createElement('button');
    rightBtn.className = 'party-pad-btn arrow-btn';
    rightBtn.textContent = '▶';
    rightBtn.setAttribute('aria-label', 'Move claw right');
    bindPress(rightBtn, () => partyManager.setMoveDir(1), () => partyManager.setMoveDir(0));

    partyControls.append(leftBtn, dropBtn, rightBtn);
  } else if (def.id === 'rhythm') {
    const labels = ['♥', '★', '♪'];
    const keys = ['A', 'S', 'D'];
    labels.forEach((lbl, idx) => {
      const btn = document.createElement('button');
      btn.className = `party-pad-btn lane-${idx}`;
      btn.innerHTML = `${lbl}<span style="display:block;font-size:0.68rem;opacity:0.86;margin-top:2px;">${keys[idx]}</span>`;
      bindPress(
        btn,
        () => partyManager.triggerPrimaryAction(idx),
        () => partyManager.releaseLaneAction(idx)
      );
      partyControls.appendChild(btn);
    });
  } else if (def.id === 'photo') {
    const btn = document.createElement('button');
    btn.className = 'party-pad-btn drop-main';
    btn.textContent = '📸 STRIKE POSE!';
    bindPress(btn, () => partyManager.triggerPrimaryAction());
    partyControls.appendChild(btn);
  } else if (def.id === 'pancake') {
    // Dedicated ergonomic thumb slide pad so thumb never covers falling pancakes!
    const pad = document.createElement('div');
    pad.className = 'touch-slider-pad';
    pad.innerHTML = '<span>◀</span><span>🥞 Slide finger here to catch pancakes!</span><span>▶</span>';
    const handleSlide = (clientX) => {
      const rect = pad.getBoundingClientRect();
      const norm = (clientX - rect.left) / Math.max(1, rect.width);
      partyManager.setTouchNormX(norm);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pad.setPointerCapture?.(e.pointerId);
      handleSlide(e.clientX);
    });
    pad.addEventListener('pointermove', (e) => {
      if (e.buttons > 0 || e.pointerType === 'touch') {
        e.preventDefault();
        handleSlide(e.clientX);
      }
    });
    partyControls.appendChild(pad);
  }
}

function renderRhythmSetup() {
  rhythmSongGrid.innerHTML = '';
  for (const s of RHYTHM_SONGS) {
    const card = document.createElement('div');
    card.className = `song-card ${selectedSongId === s.id ? 'selected' : ''}`;
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.innerHTML = `
      <div class="song-card-top">
        <span class="song-title">${s.emoji} ${s.title}</span>
        <button type="button" class="preview-btn" title="Preview track">🔊</button>
      </div>
      <span class="song-genre">${s.genre}</span>
      <span class="song-bpm">${s.bpm} BPM</span>
    `;
    card.addEventListener('click', (e) => {
      if (e.target.closest('.preview-btn')) return;
      selectedSongId = s.id;
      partyManager.previewRhythmSong(s.id);
      renderRhythmSetup();
    });
    card.querySelector('.preview-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      selectedSongId = s.id;
      partyManager.previewRhythmSong(s.id);
      renderRhythmSetup();
    });
    rhythmSongGrid.appendChild(card);
  }

  rhythmDiffGrid.innerHTML = '';
  for (const d of RHYTHM_DIFFICULTIES) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `diff-card ${selectedDiffId === d.id ? 'selected' : ''}`;
    card.innerHTML = `
      <span class="diff-emoji">${d.emoji}</span>
      <span class="diff-name">${d.label}</span>
      <span class="diff-desc">${d.desc}</span>
    `;
    card.addEventListener('click', () => {
      selectedDiffId = d.id;
      audio.playAction('pop');
      renderRhythmSetup();
    });
    rhythmDiffGrid.appendChild(card);
  }
}

function launchPartyMiniGame(gameId, skipRhythmPicker = false) {
  closeContextMenu();
  lastPartyGameId = gameId;
  engine.partyOpen = true;
  partyOverlay.classList.remove('hidden');

  if (gameId === 'rhythm' && !skipRhythmPicker) {
    // Pause background vinyl music so the chosen Rhythm Song sounds crystal clear!
    if (audio.vinylPlaying) syncVinylButton(engine.toggleVinylMusic());
    partyManager.stop();
    partyResults.classList.add('hidden');
    partyControls.innerHTML = '';
    partyEmoji.textContent = '🎵';
    partyTitle.textContent = 'Heartbeat Rhythm Dance';
    renderRhythmSetup();
    rhythmSetup.classList.remove('hidden');
    return;
  }

  partyManager.start(gameId, { songId: selectedSongId, diffId: selectedDiffId });
}

function closePartyMiniGame() {
  partyManager.stop();
  partyResults.classList.add('hidden');
  rhythmSetup.classList.add('hidden');
  partyOverlay.classList.add('hidden');
  engine.partyOpen = false;
  renderDock();
}

document.getElementById('btnRhythmCancel').addEventListener('click', closePartyMiniGame);
document.getElementById('btnRhythmStart').addEventListener('click', () => {
  rhythmSetup.classList.add('hidden');
  partyManager.start('rhythm', { songId: selectedSongId, diffId: selectedDiffId });
});
document.getElementById('btnPartyExit').addEventListener('click', closePartyMiniGame);
document.getElementById('btnPartyBack').addEventListener('click', closePartyMiniGame);
document.getElementById('btnPartyReplay').addEventListener('click', () => {
  if (lastPartyGameId === 'rhythm') {
    launchPartyMiniGame('rhythm', false);
  } else if (lastPartyGameId) {
    launchPartyMiniGame(lastPartyGameId);
  }
});

// Tabbed Action, Mini-Games & Gifts Dock rendering
const actionButtons = new Map();

function renderDock() {
  actionDock.innerHTML = '';
  actionButtons.clear();

  if (currentTab === 'minigames') {
    const whimTarget = engine.activeWhim ? engine.activeWhim.targetId : null;
    for (const mg of MINIGAMES) {
      const best = engine.highScores[mg.id] || 0;
      const btn = document.createElement('button');
      btn.className = `action-btn ${whimTarget === `mg_${mg.id}` ? 'whim-highlight' : ''}`;
      btn.title = mg.rule;
      btn.innerHTML = `
        <span class="act-emoji">${mg.emoji}</span>
        <span class="act-label">${mg.shortLabel}</span>
        <span class="act-gain">${best > 0 ? `🏆 ${best}` : 'Play Full!'}</span>
      `;
      btn.addEventListener('click', () => launchPartyMiniGame(mg.id));
      actionDock.appendChild(btn);
    }
    return;
  }

  if (currentTab === 'gifts') {
    for (const gift of GIFTS) {
      const owned = Boolean(engine.decor[gift.id]);
      const canAfford = engine.loveCoins >= gift.cost;
      const btn = document.createElement('button');
      btn.className = `action-btn ${owned ? 'gift-owned' : ''}`;
      btn.title = gift.desc;
      btn.disabled = owned;
      btn.innerHTML = `
        <span class="act-emoji">${gift.emoji}</span>
        <span class="act-label">${gift.label}</span>
        <span class="act-gain">${owned ? '✓ In Flat' : `💕 ${gift.cost}`}</span>
      `;
      if (!owned) {
        btn.addEventListener('click', () => {
          const res = engine.buyGift(gift.id);
          if (!res.ok) {
            audio.playAction('pop');
            showWhisper(`${res.reason} — fulfill wishes or do fun dates to earn 💕!`, true);
          } else {
            renderDock();
          }
        });
        if (!canAfford) btn.style.opacity = '0.78';
      }
      actionDock.appendChild(btn);
    }
    return;
  }

  const list = ACTIONS.filter((a) => a.tab === currentTab);
  const whimTarget = engine.activeWhim ? engine.activeWhim.targetId : null;

  for (const act of list) {
    const btn = document.createElement('button');
    btn.className = `action-btn ${act.id === whimTarget ? 'whim-highlight' : ''}`;
    btn.dataset.action = act.id;
    btn.innerHTML = `
      <span class="act-emoji">${act.emoji}</span>
      <span class="act-label">${act.label}</span>
      <span class="act-gain">+${act.gain} ♥</span>
      <span class="cd-bar"></span>
    `;
    btn.addEventListener('click', () => {
      engine.triggerAction(act.id);
    });
    actionDock.appendChild(btn);
    actionButtons.set(act.id, { btn, def: act, bar: btn.querySelector('.cd-bar') });
  }
}

document.querySelectorAll('.dock-tab').forEach((tabBtn) => {
  tabBtn.addEventListener('click', () => {
    currentTab = tabBtn.dataset.tab;
    document.querySelectorAll('.dock-tab').forEach((b) => {
      const active = b.dataset.tab === currentTab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    audio.playAction('pop');
    renderDock();
  });
});

// Active Whim one-tap shortcut button!
btnDoWhim.addEventListener('click', () => {
  if (!engine.activeWhim) return;
  const target = engine.activeWhim.targetId;
  if (target === 'pet_kitty') {
    engine.petKitty();
  } else if (target.startsWith('mg_')) {
    launchPartyMiniGame(target.slice(3));
  } else {
    engine.triggerAction(target);
  }
});

// Cooking Mini-Game Tap + Instant Pointer + Spacebar handler
function tapMiniGame() {
  const res = engine.resolveCookingMiniGame();
  if (res) {
    btnMiniGameTap.disabled = true;
    mgResult.textContent = res.grade;
  }
}
btnMiniGameTap.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  tapMiniGame();
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && engine.miniGame && engine.miniGame.active && !engine.miniGame.resolved) {
    e.preventDefault();
    tapMiniGame();
  } else if (e.code === 'Escape') {
    closeContextMenu();
  }
});

// Profile & Memory Wall UI
function syncProfileUI() {
  const { herName, himName, loveNote, secretNote } = engine.profile;
  coupleTitleText.textContent = `${himName} & ${herName}`;
  welcomeHeading.textContent = `Welcome Home, ${herName}`;
  welcomeNotePreview.textContent = loveNote;
  document.getElementById('capHer').textContent = `${herName} ✨`;
  document.getElementById('capHim').textContent = `${himName} ♥`;
  document.getElementById('memoryLoveNote').textContent = loveNote;
  document.getElementById('secretLoveNote').textContent = secretNote;

  document.getElementById('inputHerName').value = herName;
  document.getElementById('inputHimName').value = himName;
  document.getElementById('inputLoveNote').value = loveNote;
  document.getElementById('inputSecretNote').value = secretNote;
}

function fmtCount(n, singular, plural) {
  return `<strong>${n}</strong> ${n === 1 ? singular : plural}`;
}

function openPolaroids() {
  syncProfileUI();
  document.getElementById('stHugsWrap').innerHTML = `🤗 ${fmtCount(engine.stats.hugs, 'hug', 'hugs')}`;
  document.getElementById('stKissesWrap').innerHTML = `💋 ${fmtCount(engine.stats.kisses, 'kiss', 'kisses')}`;
  document.getElementById('stCuddlesWrap').innerHTML = `🛋️ ${fmtCount(engine.stats.cuddles, 'cuddle', 'cuddles')}`;
  document.getElementById('stMealsWrap').innerHTML = `🍜 ${fmtCount(engine.stats.meals, 'meal', 'meals')}`;
  document.getElementById('stWhimsWrap').innerHTML = `★ ${fmtCount(engine.stats.whims || 0, 'wish', 'wishes')}`;
  polaroidModal.classList.remove('hidden');
}

// HUD Button Listeners
document.getElementById('btnEnterFlat').addEventListener('click', () => {
  welcomeOverlay.classList.add('hidden');
  audio.playAction(engine.isSleepingHours() ? 'sleep' : 'hug');
  if (!engine.isSleepingHours()) {
    setTimeout(() => engine.triggerAction('hug'), 260);
  } else {
    showWhisper(engine.lastWhisper, false);
  }
});

btnVinyl.addEventListener('click', () => {
  syncVinylButton(engine.toggleVinylMusic());
});

document.getElementById('btnPolaroids').addEventListener('click', () => {
  audio.playAction('forehead');
  openPolaroids();
});

document.getElementById('btnCustomize').addEventListener('click', () => {
  syncProfileUI();
  customizeModal.classList.remove('hidden');
});

document.getElementById('btnSound').addEventListener('click', () => {
  audio.setMuted(!audio.muted);
  document.getElementById('soundIcon').textContent = audio.muted ? '🔇' : '🔊';
  if (!audio.muted) audio.playAction('pop');
});

document.querySelectorAll('.time-presets .mini-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    closeContextMenu();
    engine.setTimePreset(parseFloat(btn.dataset.hour));
  });
});

// Mobile single-tap time-of-day cycler (Morning -> Afternoon -> Dinner -> 2AM Sleep)
const TIME_CYCLE = [8.25, 14.5, 18.75, 2.0];
const btnCycleTime = document.getElementById('btnCycleTime');
if (btnCycleTime) {
  btnCycleTime.addEventListener('click', () => {
    closeContextMenu();
    const cur = engine.gameHour;
    const nextIdx =
      cur < 11 ? 1 :
      cur < 17 ? 2 :
      cur < 22 ? 3 : 0;
    engine.setTimePreset(TIME_CYCLE[nextIdx]);
  });
}

const btnResetCamera = document.getElementById('btnResetCamera');
if (btnResetCamera) {
  btnResetCamera.addEventListener('click', () => {
    audio.playAction('pop');
    engine.resetCameraView();
  });
}

document.querySelectorAll('[data-close]').forEach((el) => {
  el.addEventListener('click', () => {
    document.getElementById(el.dataset.close).classList.add('hidden');
  });
});

// Play Together modal + Live Whisper Chat controls
function openTogetherModal() {
  shareUrlOutput.value = syncClient.getShareUrl(engine.profile);
  inputRoomCode.value = syncClient.room;
  document.querySelectorAll('.role-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.role === syncClient.role);
  });
  togetherModal.classList.remove('hidden');
}

btnTogether.addEventListener('click', () => {
  audio.playAction('pop');
  openTogetherModal();
});

btnChatToggle.addEventListener('click', () => {
  liveChatBar.classList.toggle('hidden');
  if (!liveChatBar.classList.contains('hidden')) {
    liveChatInput.focus();
  }
});

document.getElementById('liveChatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const txt = liveChatInput.value.trim();
  if (!txt) return;
  engine.sendLoveWhisper(txt, syncClient.role, false);
  liveChatInput.value = '';
  liveChatBar.classList.add('hidden');
});

document.querySelectorAll('.sticker-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    engine.sendLoveWhisper(chip.dataset.whisper, syncClient.role, false);
    liveChatBar.classList.add('hidden');
  });
});

let selectedRole = syncClient.role;
document.querySelectorAll('.role-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedRole = btn.dataset.role;
    document.querySelectorAll('.role-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.role === selectedRole);
    });
  });
});

document.getElementById('btnApplyRoom').addEventListener('click', () => {
  syncClient.setRoomAndRole(inputRoomCode.value, selectedRole, engine.profile, () => engine.exportSharedState());
  shareUrlOutput.value = syncClient.getShareUrl(engine.profile);
  audio.playAction('forehead');
  showWhisper(`Connected to Couple Room ${syncClient.room} 💑`, true);
});

async function copyTextWithFeedback(text, btn, origLabel) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    shareUrlOutput.select();
    document.execCommand('copy');
  }
  audio.playAction('whim');
  btn.textContent = 'Copied! ✓';
  setTimeout(() => { btn.textContent = origLabel; }, 1800);
}

document.getElementById('btnCopyInvite').addEventListener('click', (e) => {
  const url = syncClient.getShareUrl(engine.profile);
  shareUrlOutput.value = url;
  copyTextWithFeedback(url, e.currentTarget, 'Copy Link 💌');
});

document.getElementById('btnCopyLanInvite').addEventListener('click', (e) => {
  const url = syncClient.getLanShareUrl(engine.profile);
  if (url) copyTextWithFeedback(url, e.currentTarget, 'Copy Wi-Fi Link');
});

[polaroidModal, milestoneModal, customizeModal, togetherModal].forEach((overlay) => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.add('hidden');
  });
});

document.getElementById('btnReplayIntro').addEventListener('click', () => {
  customizeModal.classList.add('hidden');
  syncProfileUI();
  welcomeOverlay.classList.remove('hidden');
});

document.getElementById('customizeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  engine.updateProfile({
    herName: document.getElementById('inputHerName').value.trim() || 'meow meow phyllis',
    himName: document.getElementById('inputHimName').value.trim() || '>A< ddlee',
    loveNote: document.getElementById('inputLoveNote').value.trim() || engine.profile.loveNote,
    secretNote: document.getElementById('inputSecretNote').value.trim() || engine.profile.secretNote
  });
  syncProfileUI();
  customizeModal.classList.add('hidden');
  audio.playAction('forehead');
  showWhisper('Saved your personal touches to Our Cozy Flat 💌', true);
});

window.addEventListener('resize', () => {
  closeContextMenu();
  engine.resize();
  if (partyManager.active) partyManager.resize();
});

// Live HUD refresh
let hudAccum = 0;
let lastWhimTarget = null;
function updateHUD() {
  const val = Math.round(engine.intimacy);
  intimacyValue.textContent = String(val);
  intimacyFill.style.width = `${engine.intimacy.toFixed(1)}%`;
  intimacyTrack.setAttribute('aria-valuenow', String(val));

  const tier = engine.getIntimacyTier();
  tierPill.textContent = `${tier.name} ${tier.emoji}`;

  const moodlet = engine.getMoodlet();
  moodletPill.textContent = `${moodlet.label} ${moodlet.emoji}`;
  moodletPill.classList.toggle('hot', engine.combo >= 2);

  // Sims mini needs + Love Coins
  needHunger.style.width = `${engine.needs.hunger.toFixed(0)}%`;
  needEnergy.style.width = `${engine.needs.energy.toFixed(0)}%`;
  needFun.style.width = `${engine.needs.fun.toFixed(0)}%`;
  loveCoinsValue.textContent = String(engine.loveCoins);

  // Active Whim
  if (engine.activeWhim) {
    whimText.textContent = engine.activeWhim.text;
    whimReward.textContent = `+${engine.activeWhim.bonusIntimacy} ♥ +${engine.activeWhim.bonusCoins} 💕`;
    if (lastWhimTarget !== engine.activeWhim.targetId) {
      lastWhimTarget = engine.activeWhim.targetId;
      if (currentTab !== 'gifts') renderDock();
    }
  }

  const isPlayerActive = engine.currentActivity.type === 'player';
  if (isPlayerActive) {
    decayIndicator.textContent = 'Warm moment together ♥';
    decayIndicator.classList.add('rising');
  } else if (engine.intimacy < 38) {
    decayIndicator.textContent = 'Intimacy is dropping — give her love!';
    decayIndicator.classList.remove('rising');
  } else {
    decayIndicator.textContent = 'Intimacy gently fades over time';
    decayIndicator.classList.remove('rising');
  }

  const theme = getDaylightTheme(engine.gameHour);
  clockTime.textContent = engine.formatClock();
  clockPeriod.textContent = theme.periodName;
  clockIcon.textContent =
    theme.periodName === 'Breakfast Time' || theme.periodName === 'Cozy Morning' ? '☀️' :
    theme.periodName === 'Lunch Time' || theme.periodName === 'Sunny Afternoon' ? '🌤️' :
    theme.periodName === 'Dinner Time' ? '🌇' : '🌙';

  // Cooldown bars on visible action buttons
  for (const [id, { btn, def, bar }] of actionButtons.entries()) {
    const cd = engine.cooldowns[id] || 0;
    btn.disabled = cd > 0;
    bar.style.width = cd > 0 ? `${((cd / def.cooldown) * 100).toFixed(1)}%` : '0%';
  }
}

syncProfileUI();
renderDock();
showWhisper(engine.lastWhisper, false);
updateHUD();
// Start real-time 2-player sync connection!
syncClient.connect(engine.profile, () => engine.exportSharedState());

let lastTs = performance.now();
function loop(ts) {
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;

  engine.step(dt);
  engine.render();

  // Keep cooking mini-game marker silky smooth at 60fps
  if (engine.miniGame && engine.miniGame.active) {
    mgMarker.style.left = `${(engine.miniGame.pos * 100).toFixed(1)}%`;
  }

  hudAccum += dt;
  if (hudAccum >= 0.08) {
    hudAccum = 0;
    updateHUD();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
