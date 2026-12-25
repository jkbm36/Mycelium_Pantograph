(() => {
  'use strict';

  const WIDTH = 960;
  const HEIGHT = 600;
  const canvas = document.getElementById('game');
  const context = canvas.getContext('2d');
  const levelLabel = document.getElementById('level-label');
  const hudProgressLabel = document.getElementById('hud-progress-label');
  const hudProgress = document.getElementById('hud-progress');
  const hudProgressMeter = document.getElementById('hud-progress-meter');
  const hudProgressFill = document.getElementById('hud-progress-fill');
  const hudAccuracy = document.getElementById('hud-accuracy');
  const hudLives = document.getElementById('hud-lives');
  const hudLifePips = [...hudLives.querySelectorAll('.hud-life')];
  const objectiveText = document.getElementById('objective-text');
  const tip = document.getElementById('canvas-tip');
  const tipMessage = document.getElementById('canvas-tip-message');
  const resultBanner = document.getElementById('result-banner');
  const resultText = document.getElementById('result-text');
  const gameTitleLead = document.getElementById('game-title-lead');
  const gameTitleFocus = document.getElementById('game-title-focus');
  const resetButton = document.getElementById('reset-button');
  const nextButton = document.getElementById('next-button');
  const nextButtonText = document.getElementById('next-button-text');
  const scaleButtons = [...document.querySelectorAll('.scale-selector')];
  const inputHandleButton = document.getElementById('input-handle-button');
  const outputHandleButton = document.getElementById('output-handle-button');
  const menuScreen = document.getElementById('menu-screen');
  const gameScreen = document.getElementById('game-screen');
  const howTo = document.getElementById('how-to');
  const menuButton = document.getElementById('menu-button');
  const pauseButton = document.getElementById('pause-button');
  const pauseButtonLabel = document.getElementById('pause-button-label');
  const soundButton = document.getElementById('sound-button');
  const soundIcon = document.getElementById('sound-icon');
  const startButton = document.getElementById('start-game');
  const instructionsButton = document.getElementById('instructions-button');
  const restartGameButton = document.getElementById('restart-game');
  const instructionsDialog = document.getElementById('instructions-dialog');
  const closeInstructionsButton = document.getElementById('close-instructions');
  const instructionsDoneButton = document.getElementById('instructions-done');
  const runDialog = document.getElementById('run-dialog');
  const runDialogKicker = document.getElementById('run-dialog-kicker');
  const runDialogEmblem = document.getElementById('run-dialog-emblem');
  const runDialogTitle = document.getElementById('run-dialog-title');
  const runDialogMessage = document.getElementById('run-dialog-message');
  const runDialogPrimaryButton = document.getElementById('run-dialog-primary');
  const runDialogPrimaryLabel = document.getElementById('run-dialog-primary-label');
  const runDialogPrimaryIcon = document.getElementById('run-dialog-primary-icon');
  const runDialogMenuButton = document.getElementById('run-dialog-menu');
  const runDialogStatOneLabel = document.getElementById('run-dialog-stat-one-label');
  const runDialogStatOneValue = document.getElementById('run-dialog-stat-one-value');
  const runDialogStatTwoLabel = document.getElementById('run-dialog-stat-two-label');
  const runDialogStatTwoValue = document.getElementById('run-dialog-stat-two-value');
  const runDialogStatThreeLabel = document.getElementById('run-dialog-stat-three-label');
  const runDialogStatThreeValue = document.getElementById('run-dialog-stat-three-value');
  const pauseDialog = document.getElementById('pause-dialog');
  const resumeButton = document.getElementById('resume-button');
  const pauseRestartButton = document.getElementById('pause-restart-button');
  const pauseMenuButton = document.getElementById('pause-menu-button');

  const levels = [
    {
      anchor: { x: 240, y: 355 },
      pattern: 'tutorial',
      center: { x: 575, y: 265 },
      size: 70,
      tutorial: {
        start: { x: 425, y: 220 },
        pads: [
          { x: 485, y: 225 },
          { x: 535, y: 265 },
          { x: 563.1, y: 301.4 },
        ],
      },
      spores: [
        { x: 690, y: 190, offset: 0 },
        { x: 710, y: 420, offset: 2100 },
      ],
      hint: 'Alignment 1/3: Move the amber input and land the cyan output on pad 1.',
    },
    {
      anchor: { x: 240, y: 355 },
      pattern: 'mycelium',
      center: { x: 575, y: 265 },
      size: 84,
      defaultScale: 3,
      accuracyRequirement: 76,
      sporeCycleMs: 5200,
      sporeActiveMs: 1900,
      sporeWarningMs: 750,
      spores: [
        { x: 390, y: 190, offset: 900, moveX: 36, moveY: 12, speed: .0011 },
        { x: 790, y: 360, offset: 3200, moveX: 42, moveY: 28, speed: .00145 },
        { x: 660, y: 155, offset: 4700, moveX: 22, moveY: 38, speed: .0018 },
      ],
      hint: 'Trace the branching mycelium pattern at 76% accuracy and avoid moving active spores.',
    },
    {
      anchor: { x: 260, y: 330 },
      pattern: 'star',
      center: { x: 575, y: 260 },
      size: 78,
      spores: [
        { x: 420, y: 390, offset: 1500 },
        { x: 760, y: 180, offset: 3600 },
      ],
      hint: 'Follow the star points in order; the miniature blueprint shows the route.',
    },
    {
      anchor: { x: 270, y: 360 },
      pattern: 'leaf',
      center: { x: 555, y: 260 },
      size: 95,
      spores: [
        { x: 385, y: 205, offset: 500 },
        { x: 790, y: 410, offset: 2700 },
      ],
      hint: 'Trace the long leaf outline without lifting the glowing output.',
    },
    {
      anchor: { x: 250, y: 340 },
      pattern: 'fern',
      center: { x: 570, y: 270 },
      size: 90,
      spores: [
        { x: 350, y: 410, offset: 1200 },
        { x: 805, y: 210, offset: 3000 },
      ],
      hint: 'Follow the winding fern from its base all the way to the tip.',
    },
  ];

  const starPoints = Array.from({ length: 11 }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI / 5;
    const radius = index % 2 === 0 ? 1 : .44;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const spiralPoints = Array.from({ length: 58 }, (_, index) => {
    const progress = index / 57;
    const angle = -Math.PI / 2 + progress * Math.PI * 4;
    const radius = .07 + progress * .86;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const patterns = {
    mycelium: {
      name: 'BRANCHING MYCELIUM',
      points: [
        [0, .62], [-.05, .38], [-.24, .28], [-.38, .08], [-.22, .12],
        [-.08, .22], [-.16, -.02], [-.42, -.16], [-.18, -.14],
        [-.04, -.04], [.12, -.18], [.38, -.12], [.22, -.06],
        [.06, .02], [.18, .18], [.42, .1], [.26, .26],
        [.08, .34], [.02, .62],
      ],
    },
    mushroom: {
      name: 'MUSHROOM',
      points: [
        [-.18, .56], [-.17, .04], [-.45, .04], [-.43, -.08], [-.36, -.22],
        [-.22, -.33], [-.04, -.39], [.16, -.36], [.33, -.25], [.43, -.1],
        [.46, .04], [.14, .04], [.15, .56], [-.18, .56],
      ],
    },
    star: { name: 'STAR', points: starPoints },
    leaf: {
      name: 'LEAF',
      points: [
        [0, .58], [-.22, .39], [-.4, .14], [-.49, -.15], [-.43, -.43],
        [-.19, -.3], [0, -.58], [.24, -.35], [.46, -.28], [.4, .02],
        [.22, .34], [0, .58],
      ],
    },
    fern: {
      name: 'FERN',
      points: [
        [0, .56], [-.22, .39], [0, .39], [.25, .22], [0, .22],
        [-.3, .04], [0, .04], [.32, -.14], [0, -.14],
        [-.24, -.33], [0, -.33], [.08, -.56],
      ],
    },
    tutorial: {
      name: 'PRACTICE L',
      points: [[-.17, .52], [-.17, -.2], [.24, -.2], [.24, .24]],
    },
    spiral: { name: 'SPIRAL', points: spiralPoints },
  };
  const TRACE_TOLERANCE = 16;
  const ACCURACY_TOLERANCE = 13;
  const ACCURACY_SAMPLE_SPACING = 8;
  const MIN_TRACE_ACCURACY = 70;
  const MAX_LIVES = 3;
  const ALIGNMENT_RADIUS = 22;
  const TUTORIAL_ALIGNMENT_WEIGHT = 40;
  const SPORE_CYCLE_MS = 6500;
  const SPORE_ACTIVE_MS = 2300;
  const SPORE_WARNING_MS = 900;
  const POINTER_COLLISION_RADIUS = 12;
  const WALL_COLLISION_RADIUS = 3;
  const SPORE_RADIUS = 18;
  const SPORE_HIT_COOLDOWN_MS = 1400;
  const EMP_CYCLE_MS = 9000;
  const EMP_ACTIVE_MS = 1800;
  const EMP_WARNING_MS = 1000;

  let audioContext = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let musicTimer = null;
  let musicStep = 0;
  let soundMuted = false;
  let lastTraceSoundAt = -Infinity;

  function initAudio() {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioContext = new AudioContextClass();
      masterGain = audioContext.createGain();
      musicGain = audioContext.createGain();
      sfxGain = audioContext.createGain();
      masterGain.gain.value = soundMuted ? 0 : 0.42;
      musicGain.gain.value = 0.32;
      sfxGain.gain.value = 0.9;
      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(audioContext.destination);
    }
    if (audioContext.state === 'suspended') audioContext.resume();
  }

  function scheduleTone(frequency, duration, destination = sfxGain, volume = 0.12, type = 'sine', delay = 0) {
    initAudio();
    if (!audioContext || !destination || soundMuted) return;
    const start = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(start);
    oscillator.stop(start + duration + .03);
  }

  function scheduleNoise(duration = .18, volume = .12) {
    initAudio();
    if (!audioContext || soundMuted) return;
    const buffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * duration), audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index++) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
    }
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = 950;
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + duration);
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    source.start();
  }

  function playMusicStep() {
    if (!audioContext || soundMuted || isPaused || won || !gameIsVisible) return;
    const notes = [174.61, 220, 261.63, 329.63, 293.66, 246.94, 196, 246.94];
    const bass = [87.31, 98, 65.41, 73.42];
    scheduleTone(notes[musicStep % notes.length], 1.25, musicGain, .038, 'sine');
    if (musicStep % 2 === 0) {
      scheduleTone(bass[(musicStep / 2) % bass.length], 1.8, musicGain, .024, 'triangle');
    }
    musicStep++;
  }

  function startMusic() {
    initAudio();
    if (musicTimer || !audioContext) return;
    playMusicStep();
    musicTimer = window.setInterval(playMusicStep, 720);
  }

  function stopMusic() {
    if (!musicTimer) return;
    window.clearInterval(musicTimer);
    musicTimer = null;
  }

  function playTraceSound(timestamp, onWall) {
    if (timestamp - lastTraceSoundAt < 90) return;
    lastTraceSoundAt = timestamp;
    scheduleTone(onWall ? 520 : 260, .075, sfxGain, onWall ? .075 : .025, 'triangle');
  }

  function playSwitchSound() {
    scheduleTone(660, .055, sfxGain, .06, 'square');
    scheduleTone(880, .075, sfxGain, .035, 'triangle', .045);
  }

  function playCollisionSound() {
    scheduleNoise(.22, .16);
    scheduleTone(120, .32, sfxGain, .15, 'sawtooth');
  }

  function playVictorySound() {
    [392, 493.88, 587.33, 783.99].forEach((frequency, index) => {
      scheduleTone(frequency, .42, sfxGain, .09, 'triangle', index * .12);
    });
  }

  function playGameOverSound() {
    [220, 174.61, 130.81].forEach((frequency, index) => {
      scheduleTone(frequency, .48, sfxGain, .08, 'sawtooth', index * .16);
    });
  }


  const links = [
    { from: 'anchor', to: 'driver', kind: 'spine' },
    { from: 'driver', to: 'mid', kind: 'spine' },
    { from: 'mid', to: 'output', kind: 'spine' },
    { from: 'anchor', to: 'upperA', kind: 'branch' },
    { from: 'upperA', to: 'upperB', kind: 'branch' },
    { from: 'upperB', to: 'output', kind: 'branch' },
    { from: 'driver', to: 'lowerA', kind: 'branch' },
    { from: 'lowerA', to: 'lowerB', kind: 'branch' },
    { from: 'lowerB', to: 'mid', kind: 'branch' },
    { from: 'upperA', to: 'sporeA', kind: 'fine' },
    { from: 'sporeA', to: 'upperB', kind: 'fine' },
    { from: 'lowerB', to: 'sporeB', kind: 'fine' },
    { from: 'sporeB', to: 'output', kind: 'fine' },
  ];

  let levelIndex = 0;
  let level;
  let driver;
  let output;
  let tracePoints = [];
  let traceProgress = 0;
  let traceDistance = 0;
  let accurateDistance = 0;
  let lives = MAX_LIVES;
  let tutorialPhase = 'trace';
  let tutorialAlignmentIndex = 0;
  let networkNodes;
  let scaleFactor = 2;
  let activeJoint = 'driver';
  let selectedJoint = null;
  let isDragging = false;
  let won = false;
  let gameIsVisible = false;
  let isPaused = false;
  let pauseStartedAt = 0;
  let gameHiddenAt = 0;
  let dragPointerId = null;
  let lastTime = 0;
  let animationId = 0;
  let dpr = 1;
  let viewScale = 1;
  let viewOffsetX = 0;
  let viewOffsetY = 0;
  let lastSporeHitTime = -Infinity;
  let lastHitSporeIndex = -1;
  let sporeClockStart = 0;
  let empClockStart = 0;
  let empLockedControl = null;
  let empLastPhase = 'dormant';
  let mostRecentlyUsedControl = null;
  let wallContactUntil = 0;
  let lastFungalParticleAt = 0;
  let runDialogOutcome = null;
  const outputTrail = [];
  const particles = [];
  const fungalMotes = Array.from({ length: 34 }, (_, index) => ({
    x: 236 + (index * 197 + 41) % 690,
    y: 112 + (index * 131 + 23) % 370,
    phase: index * 1.71,
    size: index % 5 === 0 ? 2 : 1.2,
  }));

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    viewScale = Math.min(rect.width / WIDTH, rect.height / HEIGHT);
    viewOffsetX = (rect.width - WIDTH * viewScale) / 2;
    viewOffsetY = (rect.height - HEIGHT * viewScale) / 2;
  }

  function loadLevel(index, resetLives = false) {
    if (pauseDialog.open) pauseDialog.close();
    isPaused = false;
    pauseStartedAt = 0;
    gameHiddenAt = 0;
    pauseButton.setAttribute('aria-pressed', 'false');
    pauseButton.setAttribute('aria-label', 'Pause game');
    pauseButtonLabel.textContent = 'Pause';
    pauseButton.disabled = false;
    runDialogOutcome = null;
    if (index !== levelIndex || resetLives) lives = MAX_LIVES;
    levelIndex = index;
    level = levels[levelIndex];
    scaleFactor = level.defaultScale || 2;
    for (const button of scaleButtons) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === scaleFactor));
      button.disabled = level.tutorial && Number(button.dataset.scale) !== 2;
    }
    gameTitleLead.textContent = level.tutorial ? 'Controlled' : 'Trace the';
    gameTitleFocus.textContent = level.tutorial ? 'tutorial room.' : 'blueprint.';
    tutorialPhase = level.tutorial ? 'alignment' : 'trace';
    tutorialAlignmentIndex = 0;
    tracePoints = buildTracePoints(level);
    driver = driverForOutput(level.tutorial ? level.tutorial.start : tracePoints[0]);
    setActiveJoint('driver');
    inputHandleButton.disabled = false;
    outputHandleButton.disabled = false;
    selectedJoint = null;
    isDragging = false;
    won = false;
    traceProgress = level.tutorial ? 0 : 1;
    traceDistance = 0;
    accurateDistance = 0;
    lastSporeHitTime = -Infinity;
    lastHitSporeIndex = -1;
    sporeClockStart = performance.now();
    empClockStart = performance.now();
    empLockedControl = null;
    empLastPhase = 'dormant';
    mostRecentlyUsedControl = scaleButtons.find((button) => Number(button.dataset.scale) === scaleFactor) || null;
    wallContactUntil = 0;
    lastFungalParticleAt = 0;
    outputTrail.length = 0;
    particles.length = 0;
    updateLinkage();
    outputTrail.push({ ...output });
    levelLabel.textContent = `${String(levelIndex + 1).padStart(2, '0')} / ${String(levels.length).padStart(2, '0')}`;
    objectiveText.textContent = level.tutorial ? tutorialPrompt() : level.hint;
    tipMessage.textContent = level.tutorial ? 'Align the cyan output with each numbered pad' : 'Start at green · stay close to the wall';
    tip.classList.remove('is-hidden');
    resultBanner.classList.remove('is-visible');
    resultBanner.setAttribute('aria-hidden', 'true');
    nextButton.hidden = true;
    updateHud();
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function buildTracePoints(currentLevel) {
    const pattern = patterns[currentLevel.pattern];
    const rawPoints = pattern.points.map(([x, y]) => ({
      x: currentLevel.center.x + x * currentLevel.size,
      y: currentLevel.center.y + y * currentLevel.size,
    }));
    const densePoints = [rawPoints[0]];
    for (let index = 1; index < rawPoints.length; index++) {
      const start = rawPoints[index - 1];
      const end = rawPoints[index];
      const steps = Math.max(1, Math.ceil(distance(start, end) / 11));
      for (let step = 1; step <= steps; step++) {
        const progress = step / steps;
        densePoints.push({
          x: start.x + (end.x - start.x) * progress,
          y: start.y + (end.y - start.y) * progress,
        });
      }
    }
    return densePoints;
  }

  function driverForOutput(point) {
    return {
      x: level.anchor.x + (point.x - level.anchor.x) / scaleFactor,
      y: level.anchor.y + (point.y - level.anchor.y) / scaleFactor,
    };
  }

  function constrainDriver(point) {
    let dx = point.x - level.anchor.x;
    let dy = point.y - level.anchor.y;
    let length = Math.hypot(dx, dy);
    if (length < 42) {
      const direction = length > 0
        ? { x: dx / length, y: dy / length }
        : { x: 1, y: 0 };
      dx = direction.x * 42;
      dy = direction.y * 42;
      length = 42;
    }

    const maxLength = 420 / scaleFactor;
    if (length > maxLength) {
      dx *= maxLength / length;
      dy *= maxLength / length;
    }

    const wallInset = POINTER_COLLISION_RADIUS + 4;
    dx = clamp(dx, (wallInset - level.anchor.x) / scaleFactor, (WIDTH - wallInset - level.anchor.x) / scaleFactor);
    dy = clamp(dy, (wallInset - level.anchor.y) / scaleFactor, (HEIGHT - wallInset - level.anchor.y) / scaleFactor);
    return { x: level.anchor.x + dx, y: level.anchor.y + dy };
  }

  function updateLinkage() {
    driver = constrainDriver(driver);
    const dx = driver.x - level.anchor.x;
    const dy = driver.y - level.anchor.y;
    const length = Math.hypot(dx, dy);
    const unitX = dx / length;
    const unitY = dy / length;
    const sideX = -unitY;
    const sideY = unitX;
    output = {
      x: level.anchor.x + scaleFactor * dx,
      y: level.anchor.y + scaleFactor * dy,
    };

    const pointAt = (along, across) => ({
      x: level.anchor.x + scaleFactor * length * (along * unitX + across * sideX),
      y: level.anchor.y + scaleFactor * length * (along * unitY + across * sideY),
    });

    networkNodes = {
      anchor: level.anchor,
      driver,
      mid: pointAt(.75, 0),
      output,
      upperA: pointAt(.31, .16),
      upperB: pointAt(.66, .15),
      lowerA: pointAt(.29, -.16),
      lowerB: pointAt(.7, -.155),
      sporeA: pointAt(.43, .34),
      sporeB: pointAt(.825, -.295),
    };
  }

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left - viewOffsetX) / viewScale,
      y: (event.clientY - rect.top - viewOffsetY) / viewScale,
    };
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function beginJointDrag(event) {
    if (won) return;
    const point = toWorld(event);
    const driverDistance = distance(point, driver);
    const outputDistance = distance(point, output);
    const hitRadius = 29;
    if (Math.min(driverDistance, outputDistance) > hitRadius) return;

    selectedJoint = driverDistance <= outputDistance ? 'driver' : 'output';
    mostRecentlyUsedControl = selectedJoint === 'driver' ? inputHandleButton : outputHandleButton;
    if (empLastPhase === 'active' && empLockedControl === mostRecentlyUsedControl) return;
    setActiveJoint(selectedJoint);
    playSwitchSound();
    isDragging = true;
    canvas.classList.add('is-dragging');
    dragPointerId = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    tip.classList.add('is-hidden');
    event.preventDefault();
  }

  function moveJoint(event) {
    if (!isDragging || !selectedJoint) return;
    const samples = typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : [event];
    for (const sampleEvent of samples.length ? samples : [event]) {
      const point = toWorld(sampleEvent);
      const previousOutput = { ...output };
      driver = selectedJoint === 'output'
        ? {
            x: level.anchor.x + (point.x - level.anchor.x) / scaleFactor,
            y: level.anchor.y + (point.y - level.anchor.y) / scaleFactor,
          }
        : point;
      updateLinkage();
      recordOutputMove(previousOutput);
      if (won) break;
    }
    event.preventDefault();
  }

  function distanceToSegment(point, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared === 0) return distance(point, start);
    const progress = clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared, 0, 1);
    return distance(point, { x: start.x + progress * dx, y: start.y + progress * dy });
  }

  function distanceToBlueprint(point) {
    let nearestDistance = Infinity;
    for (let index = 1; index < tracePoints.length; index++) {
      nearestDistance = Math.min(
        nearestDistance,
        distanceToSegment(point, tracePoints[index - 1], tracePoints[index]),
      );
    }
    return nearestDistance;
  }

  function checkWallCollision(start, end, timestamp) {
    const movementLength = distance(start, end);
    const sampleCount = Math.max(1, Math.ceil(movementLength / (POINTER_COLLISION_RADIUS / 2)));
    const contactDistance = POINTER_COLLISION_RADIUS + WALL_COLLISION_RADIUS;
    for (let index = 0; index <= sampleCount; index++) {
      const progress = index / sampleCount;
      const sample = {
        x: start.x + (end.x - start.x) * progress,
        y: start.y + (end.y - start.y) * progress,
      };
      if (distanceToBlueprint(sample) <= contactDistance) {
        wallContactUntil = timestamp + 120;
        return true;
      }
    }
    return false;
  }

  function recordTraceAccuracy(start, end) {
    const segmentLength = distance(start, end);
    const sampleCount = Math.max(1, Math.ceil(segmentLength / ACCURACY_SAMPLE_SPACING));
    const sampleLength = segmentLength / sampleCount;
    for (let index = 0; index < sampleCount; index++) {
      const progress = (index + .5) / sampleCount;
      const sample = {
        x: start.x + (end.x - start.x) * progress,
        y: start.y + (end.y - start.y) * progress,
      };
      if (distanceToBlueprint(sample) <= ACCURACY_TOLERANCE) accurateDistance += sampleLength;
    }
    traceDistance += segmentLength;
  }

  function getTraceAccuracy() {
    return traceDistance > 0 ? Math.round((accurateDistance / traceDistance) * 100) : null;
  }

  function updateHud() {
    let progress = Math.floor((traceProgress / tracePoints.length) * 100);
    if (level.tutorial) {
      hudProgressLabel.textContent = tutorialPhase === 'alignment' ? 'ALIGN' : 'TRACE';
      progress = tutorialPhase === 'alignment'
        ? Math.floor((tutorialAlignmentIndex / level.tutorial.pads.length) * TUTORIAL_ALIGNMENT_WEIGHT)
        : TUTORIAL_ALIGNMENT_WEIGHT
          + Math.floor((traceProgress / tracePoints.length) * (100 - TUTORIAL_ALIGNMENT_WEIGHT));
    } else {
      hudProgressLabel.textContent = 'TRACE';
    }
    progress = Math.min(100, progress);
    const accuracy = getTraceAccuracy();
    hudProgress.textContent = `${progress}%`;
    hudProgressMeter.setAttribute('aria-valuenow', String(progress));
    hudProgressFill.style.width = `${progress}%`;
    hudAccuracy.textContent = accuracy === null ? '—' : `${accuracy}%`;
    hudLives.setAttribute('aria-label', `${lives} ${lives === 1 ? 'life' : 'lives'} remaining`);
    hudLifePips.forEach((pip, index) => pip.classList.toggle('is-lost', index >= lives));
  }

  function tutorialPrompt() {
    if (tutorialPhase === 'trace') {
      return 'Alignment complete! Trace the simple L from the green start and stay close to the wall.';
    }
    const prompts = [
      'Alignment 1/3: Move the amber input and land the cyan output on pad 1.',
      'Alignment 2/3: Move the input again and center the cyan output on pad 2.',
      'Alignment 3/3: Align the cyan output with the green trace-start pad.',
    ];
    return prompts[tutorialAlignmentIndex];
  }

  function checkTutorialAlignment() {
    if (!level.tutorial || tutorialPhase !== 'alignment') return;
    const pad = level.tutorial.pads[tutorialAlignmentIndex];
    if (distance(output, pad) > ALIGNMENT_RADIUS) return;

    tutorialAlignmentIndex++;
    createBurst(pad.x, pad.y);
    if (tutorialAlignmentIndex === level.tutorial.pads.length) {
      tutorialPhase = 'trace';
      traceProgress = 1;
      traceDistance = 0;
      accurateDistance = 0;
      outputTrail.length = 0;
      outputTrail.push({ ...output });
      tipMessage.textContent = 'Trace the practice L from the green start';
    } else {
      tipMessage.textContent = `Align the cyan output with pad ${tutorialAlignmentIndex + 1}`;
    }
    objectiveText.textContent = tutorialPrompt();
    updateHud();
  }

  function recordOutputMove(previousOutput) {
    if (distance(previousOutput, output) < .1) return;
    outputTrail.push({ ...output });
    if (outputTrail.length > 1600) outputTrail.shift();
    const now = performance.now();
    emitFungalParticle(previousOutput, output, now);
    const onWall = checkWallCollision(previousOutput, output, now);
    playTraceSound(now, onWall);
    checkSporeCollisions(now, previousOutput);
    if (won) return;
    if (level.tutorial && tutorialPhase === 'alignment') {
      checkTutorialAlignment();
      updateHud();
      return;
    }
    if (traceProgress > 0) recordTraceAccuracy(previousOutput, output);
    while (
      traceProgress < tracePoints.length
      && distanceToSegment(tracePoints[traceProgress], previousOutput, output) <= TRACE_TOLERANCE
    ) {
      traceProgress++;
    }
    updateHud();
    checkForWin();
  }

  function emitFungalParticle(start, end, timestamp) {
    if (timestamp - lastFungalParticleAt < 32) return;
    lastFungalParticleAt = timestamp;
    const midpoint = {
      x: (start.x + end.x) / 2,
      y: (start.y + end.y) / 2,
    };
    const angle = Math.atan2(end.y - start.y, end.x - start.x) + Math.PI / 2;
    const drift = (Math.random() - .5) * 34;
    particles.push({
      x: midpoint.x,
      y: midpoint.y,
      vx: Math.cos(angle) * drift,
      vy: Math.sin(angle) * drift - 12,
      life: .42 + Math.random() * .28,
      age: 0,
      size: 1.2 + Math.random() * 1.8,
      color: Math.random() > .5 ? '#a4f6d2' : '#a9eaff',
      kind: 'mote',
    });
    if (particles.length > 180) particles.shift();
  }

  function getSporePhase(spore, timestamp) {
    const elapsed = Math.max(0, timestamp - sporeClockStart);
    const cycleMs = level.sporeCycleMs || SPORE_CYCLE_MS;
    const activeMs = level.sporeActiveMs || SPORE_ACTIVE_MS;
    const warningMs = level.sporeWarningMs || SPORE_WARNING_MS;
    const cycleTime = ((elapsed + spore.offset) % cycleMs + cycleMs) % cycleMs;
    if (cycleTime >= cycleMs - activeMs) return 'active';
    if (cycleTime >= cycleMs - activeMs - warningMs) return 'warning';
    return 'dormant';
  }

  function getSporePosition(spore, timestamp) {
    if (!spore.moveX && !spore.moveY) return { x: spore.x, y: spore.y };
    const elapsed = Math.max(0, timestamp - sporeClockStart);
    return {
      x: spore.x + Math.sin(elapsed * spore.speed + spore.offset * .001) * spore.moveX,
      y: spore.y + Math.cos(elapsed * spore.speed * .82 + spore.offset * .0013) * spore.moveY,
    };
  }

  function damagePlayer(spore, sporeIndex, timestamp) {
    if (won || timestamp - lastSporeHitTime < SPORE_HIT_COOLDOWN_MS) return;
    if (sporeIndex === lastHitSporeIndex && timestamp - lastSporeHitTime < SPORE_HIT_COOLDOWN_MS) return;
    lives = Math.max(0, lives - 1);
    lastSporeHitTime = timestamp;
    lastHitSporeIndex = sporeIndex;
    playCollisionSound();
    createBurst(spore.x, spore.y);
    updateHud();
    tipMessage.textContent = lives > 0
      ? `Spore hit · ${lives} ${lives === 1 ? 'life' : 'lives'} remaining`
      : 'No lives left · restart the level';
    tip.classList.remove('is-hidden');

    if (lives === 0) {
      won = true;
      isDragging = false;
      selectedJoint = null;
      canvas.classList.remove('is-dragging');
      resultText.textContent = 'Spore impact · no lives left';
      resultBanner.classList.add('is-visible');
      resultBanner.setAttribute('aria-hidden', 'false');
      objectiveText.textContent = 'Dormant spores activated — restart and avoid the glowing red barriers.';
      nextButton.hidden = true;
      for (const button of scaleButtons) button.disabled = true;
      inputHandleButton.disabled = true;
      outputHandleButton.disabled = true;
      pauseButton.disabled = true;
      playGameOverSound();
      showRunDialog('game-over', getTraceAccuracy());
    } else {
      objectiveText.textContent = `Spore collision · ${lives} ${lives === 1 ? 'life' : 'lives'} remaining. Wait for the obstacle to become dormant.`;
    }
  }

  function checkSporeCollisions(timestamp, previousOutput = output) {
    if (!gameIsVisible || won || !level.spores) return;
    for (let index = 0; index < level.spores.length; index++) {
      const spore = level.spores[index];
      if (getSporePhase(spore, timestamp) !== 'active') continue;
      const position = getSporePosition(spore, timestamp);
      if (distanceToSegment(position, previousOutput, output) <= POINTER_COLLISION_RADIUS + SPORE_RADIUS) {
        damagePlayer(position, index, timestamp);
        if (won) return;
      }
    }
  }

  function getEmpPhase(timestamp) {
    const elapsed = Math.max(0, timestamp - empClockStart);
    const cycleTime = elapsed % EMP_CYCLE_MS;
    if (cycleTime >= EMP_CYCLE_MS - EMP_ACTIVE_MS) return 'active';
    if (cycleTime >= EMP_CYCLE_MS - EMP_ACTIVE_MS - EMP_WARNING_MS) return 'warning';
    return 'dormant';
  }

  function updateEmpPulse(timestamp) {
    const phase = getEmpPhase(timestamp);
    if (phase === 'active' && empLastPhase !== 'active') {
      empLockedControl = mostRecentlyUsedControl;
      tipMessage.textContent = empLockedControl
        ? 'EMP pulse · recently used switch temporarily locked'
        : 'EMP pulse · switch controls temporarily disrupted';
      tip.classList.remove('is-hidden');
    }

    if (phase !== 'active' && empLastPhase === 'active') {
      empLockedControl = null;
      tipMessage.textContent = level.tutorial
        ? 'Align the cyan output with each numbered pad'
        : 'EMP cleared · controls restored';
    }

    empLastPhase = phase;

    for (const button of scaleButtons) {
      const tutorialLocked = level.tutorial && Number(button.dataset.scale) !== 2;
      button.disabled = won || tutorialLocked || (phase === 'active' && button === empLockedControl);
      button.classList.toggle('is-emp-locked', phase === 'active' && button === empLockedControl);
    }
    inputHandleButton.disabled = won || (phase === 'active' && empLockedControl === inputHandleButton);
    outputHandleButton.disabled = won || (phase === 'active' && empLockedControl === outputHandleButton);
    inputHandleButton.classList.toggle('is-emp-locked', phase === 'active' && empLockedControl === inputHandleButton);
    outputHandleButton.classList.toggle('is-emp-locked', phase === 'active' && empLockedControl === outputHandleButton);
  }

  function endJointDrag(event) {
    if (!isDragging) return;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    isDragging = false;
    selectedJoint = null;
    dragPointerId = null;
    canvas.classList.remove('is-dragging');
  }

  function setActiveJoint(joint) {
    activeJoint = joint;
    inputHandleButton.setAttribute('aria-pressed', String(joint === 'driver'));
    outputHandleButton.setAttribute('aria-pressed', String(joint === 'output'));
  }

  function moveActiveJoint(offsetX, offsetY) {
    if (!gameIsVisible || won) return;
    const activeControl = activeJoint === 'driver' ? inputHandleButton : outputHandleButton;
    if (empLastPhase === 'active' && empLockedControl === activeControl) return;
    const previousOutput = { ...output };
    if (activeJoint === 'output') {
      driver = {
        x: level.anchor.x + (output.x + offsetX - level.anchor.x) / scaleFactor,
        y: level.anchor.y + (output.y + offsetY - level.anchor.y) / scaleFactor,
      };
    } else {
      driver = { x: driver.x + offsetX, y: driver.y + offsetY };
    }
    updateLinkage();
    recordOutputMove(previousOutput);
  }

  function handleArrowKey(event) {
    const step = event.shiftKey ? 20 : 9;
    const offsets = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const offset = offsets[event.key];
    if (!offset) return false;
    moveActiveJoint(offset[0], offset[1]);
    event.preventDefault();
    return true;
  }

  function handleCanvasKeydown(event) {
    if (!gameIsVisible || won) return;
    if (event.key === '1' || event.key === '2') {
      const joint = event.key === '1' ? 'driver' : 'output';
      const control = joint === 'driver' ? inputHandleButton : outputHandleButton;
      mostRecentlyUsedControl = control;
      if (empLastPhase === 'active' && empLockedControl === control) return;
      setActiveJoint(joint);
      playSwitchSound();
      event.preventDefault();
      return;
    }
    handleArrowKey(event);
  }

  function setScale(nextScale) {
    if (won || scaleFactor === nextScale) return;
    const button = scaleButtons.find((candidate) => Number(candidate.dataset.scale) === nextScale);
    if (button && button.disabled) return;
    if (empLastPhase === 'active' && empLockedControl === button) return;
    mostRecentlyUsedControl = button || null;
    if (level.tutorial && nextScale !== 2) {
      objectiveText.textContent = 'Level 1 is a 2× calibration: keep the drawing scale fixed while you learn alignment.';
      return;
    }
    const previousOutput = { ...output };
    scaleFactor = nextScale;
    playSwitchSound();
    for (const button of scaleButtons) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === scaleFactor));
    }
    outputTrail.length = 0;
    traceDistance = 0;
    accurateDistance = 0;
    driver = driverForOutput(previousOutput);
    updateLinkage();
    traceProgress = level.tutorial && tutorialPhase === 'alignment'
      ? 0
      : distance(output, tracePoints[0]) <= TRACE_TOLERANCE ? 1 : 0;
    updateHud();
    outputTrail.push({ ...output });
    objectiveText.textContent = level.tutorial && tutorialPhase === 'alignment'
      ? tutorialPrompt()
      : traceProgress
        ? `Scale ${scaleFactor}× selected · continue tracing from the green start.`
        : `Scale ${scaleFactor}× selected · return the output to the green start marker.`;
  }

  function handleSelectorKeydown(event) {
    if (!gameIsVisible || won) return;
    handleArrowKey(event);
  }

  function shiftGameClocks(duration) {
    sporeClockStart += duration;
    empClockStart += duration;
    if (Number.isFinite(lastSporeHitTime)) lastSporeHitTime += duration;
    if (wallContactUntil > 0) wallContactUntil += duration;
  }

  function setPauseButtonState(paused) {
    pauseButton.setAttribute('aria-pressed', String(paused));
    pauseButton.setAttribute('aria-label', paused ? 'Resume game' : 'Pause game');
    pauseButtonLabel.textContent = paused ? 'Resume' : 'Pause';
  }

  function pauseGame() {
    if (!gameIsVisible || won || isPaused) return;
    if (musicGain) musicGain.gain.setTargetAtTime(.0001, audioContext.currentTime, .08);
    isPaused = true;
    pauseStartedAt = performance.now();
    isDragging = false;
    selectedJoint = null;
    canvas.classList.remove('is-dragging');
    if (dragPointerId !== null && canvas.hasPointerCapture(dragPointerId)) {
      canvas.releasePointerCapture(dragPointerId);
    }
    dragPointerId = null;
    if (animationId) window.cancelAnimationFrame(animationId);
    animationId = 0;
    lastTime = 0;
    setPauseButtonState(true);
    pauseDialog.showModal();
    resumeButton.focus();
  }

  function resumeGame() {
    if (!isPaused) return;
    if (musicGain) musicGain.gain.setTargetAtTime(soundMuted ? .0001 : .32, audioContext.currentTime, .08);
    shiftGameClocks(performance.now() - pauseStartedAt);
    pauseStartedAt = 0;
    isPaused = false;
    pauseDialog.close();
    setPauseButtonState(false);
    lastTime = 0;
    if (gameIsVisible && !animationId) animationId = window.requestAnimationFrame(drawFrame);
  }

  function restartCurrentLevel() {
    loadLevel(levelIndex, lives === 0);
    if (!gameIsVisible) showGame();
    else if (!animationId) animationId = window.requestAnimationFrame(drawFrame);
  }

  function advanceLevel() {
    if (won && !nextButton.hidden && levelIndex < levels.length - 1) {
      loadLevel(levelIndex + 1);
    }
  }

  function handleGameShortcut(event) {
    if (!gameIsVisible || event.repeat || runDialog.open || instructionsDialog.open) return;
    const key = event.key.toLowerCase();
    if (pauseDialog.open) {
      if (key === 'p' || key === 'escape') {
        resumeGame();
        event.preventDefault();
      } else if (key === 'r') {
        restartCurrentLevel();
        event.preventDefault();
      }
      return;
    }
    if (key === 'p' || key === 'escape') {
      pauseGame();
      event.preventDefault();
    } else if (key === 'r') {
      restartCurrentLevel();
      event.preventDefault();
    } else if (key === 'n' && !nextButton.hidden) {
      advanceLevel();
      event.preventDefault();
    }
  }

  function showGame() {
    if (gameHiddenAt > 0) {
      shiftGameClocks(performance.now() - gameHiddenAt);
      gameHiddenAt = 0;
    }
    menuScreen.hidden = true;
    gameScreen.hidden = false;
    howTo.hidden = false;
    menuButton.hidden = false;
    pauseButton.hidden = false;
    gameIsVisible = true;
    lastTime = 0;
    resizeCanvas();
    if (!animationId) animationId = window.requestAnimationFrame(drawFrame);
  }

  function showRunDialog(outcome, accuracy = null) {
    runDialogOutcome = outcome;
    const isVictory = outcome === 'victory';
    runDialog.classList.toggle('is-victory', isVictory);
    runDialog.classList.toggle('is-game-over', !isVictory);
    if (isVictory) {
      runDialogKicker.textContent = 'THE GROVE IS IN BLOOM';
      runDialogEmblem.textContent = '✦';
      runDialogTitle.textContent = 'Grove complete!';
      runDialogMessage.textContent = `All ${levels.length} rooms restored · every blueprint is glowing with life.`;
      runDialogPrimaryLabel.textContent = 'Grow again';
      runDialogPrimaryIcon.textContent = '→';
      runDialogStatOneLabel.textContent = 'ROOMS';
      runDialogStatOneValue.textContent = `${levels.length} / ${levels.length}`;
      runDialogStatTwoLabel.textContent = 'ACCURACY';
      runDialogStatTwoValue.textContent = `${accuracy ?? '—'}${accuracy === null ? '' : '%'}`;
      runDialogStatThreeLabel.textContent = 'LIVES';
      runDialogStatThreeValue.textContent = String(lives);
    } else {
      runDialogKicker.textContent = 'THE GROVE WENT QUIET';
      runDialogEmblem.textContent = '×';
      runDialogTitle.textContent = 'Game over';
      runDialogMessage.textContent = `No lives remain in room ${String(levelIndex + 1).padStart(2, '0')}. The last trace has faded, but you can begin this level again.`;
      runDialogPrimaryLabel.textContent = 'Retry this level';
      runDialogPrimaryIcon.textContent = '↻';
      runDialogStatOneLabel.textContent = 'ROOM';
      runDialogStatOneValue.textContent = `${String(levelIndex + 1).padStart(2, '0')} / ${String(levels.length).padStart(2, '0')}`;
      runDialogStatTwoLabel.textContent = 'ACCURACY';
      runDialogStatTwoValue.textContent = accuracy === null ? '—' : `${accuracy}%`;
      runDialogStatThreeLabel.textContent = 'LIVES';
      runDialogStatThreeValue.textContent = '0';
    }
    if (!runDialog.open) runDialog.showModal();
    runDialogPrimaryButton.focus();
  }

  function showMenu() {
    stopMusic();
    if (runDialog.open) runDialog.close();
    if (pauseDialog.open) pauseDialog.close();
    if (isPaused) {
      shiftGameClocks(performance.now() - pauseStartedAt);
      isPaused = false;
      pauseStartedAt = 0;
    }
    setPauseButtonState(false);
    gameIsVisible = false;
    gameHiddenAt = performance.now();
    isDragging = false;
    selectedJoint = null;
    dragPointerId = null;
    canvas.classList.remove('is-dragging');
    if (animationId) window.cancelAnimationFrame(animationId);
    animationId = 0;
    lastTime = 0;
    menuScreen.hidden = false;
    gameScreen.hidden = true;
    howTo.hidden = true;
    menuButton.hidden = true;
    pauseButton.hidden = true;
  }

  canvas.addEventListener('pointerdown', beginJointDrag);
  canvas.addEventListener('pointermove', moveJoint);
  canvas.addEventListener('pointerup', endJointDrag);
  canvas.addEventListener('pointercancel', endJointDrag);
  canvas.addEventListener('keydown', handleCanvasKeydown);
  window.addEventListener('keydown', handleGameShortcut);
  inputHandleButton.addEventListener('focus', () => {
    mostRecentlyUsedControl = inputHandleButton;
    if (!(empLastPhase === 'active' && empLockedControl === inputHandleButton)) setActiveJoint('driver');
  });
  outputHandleButton.addEventListener('focus', () => {
    mostRecentlyUsedControl = outputHandleButton;
    if (!(empLastPhase === 'active' && empLockedControl === outputHandleButton)) setActiveJoint('output');
  });
  inputHandleButton.addEventListener('click', () => {
    mostRecentlyUsedControl = inputHandleButton;
    if (!(empLastPhase === 'active' && empLockedControl === inputHandleButton)) {
      setActiveJoint('driver');
      playSwitchSound();
    }
  });
  outputHandleButton.addEventListener('click', () => {
    mostRecentlyUsedControl = outputHandleButton;
    if (!(empLastPhase === 'active' && empLockedControl === outputHandleButton)) {
      setActiveJoint('output');
      playSwitchSound();
    }
  });
  inputHandleButton.addEventListener('keydown', handleSelectorKeydown);
  outputHandleButton.addEventListener('keydown', handleSelectorKeydown);
  for (const button of scaleButtons) {
    button.addEventListener('click', () => setScale(Number(button.dataset.scale)));
  }
  resetButton.addEventListener('click', restartCurrentLevel);
  nextButton.addEventListener('click', advanceLevel);
  pauseButton.addEventListener('click', () => isPaused ? resumeGame() : pauseGame());
  resumeButton.addEventListener('click', resumeGame);
  pauseRestartButton.addEventListener('click', restartCurrentLevel);
  pauseMenuButton.addEventListener('click', showMenu);
  pauseDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    resumeGame();
  });
  startButton.addEventListener('click', () => {
    initAudio();
    startMusic();
    if (lives === 0) loadLevel(levelIndex, true);
    else if (runDialogOutcome === 'victory') loadLevel(0, true);
    showGame();
  });
  instructionsButton.addEventListener('click', () => instructionsDialog.showModal());
  closeInstructionsButton.addEventListener('click', () => instructionsDialog.close());
  instructionsDoneButton.addEventListener('click', () => instructionsDialog.close());
  runDialog.addEventListener('cancel', (event) => event.preventDefault());
  runDialogPrimaryButton.addEventListener('click', () => {
    const restartLevel = runDialogOutcome === 'game-over';
    runDialog.close();
    loadLevel(restartLevel ? levelIndex : 0, true);
    showGame();
    canvas.focus();
  });
  runDialogMenuButton.addEventListener('click', showMenu);
  restartGameButton.addEventListener('click', () => {
    initAudio();
    startMusic();
    loadLevel(0, true);
    showGame();
  });
  menuButton.addEventListener('click', showMenu);
  soundButton.addEventListener('click', () => {
    initAudio();
    soundMuted = !soundMuted;
    soundButton.setAttribute('aria-pressed', String(soundMuted));
    soundButton.setAttribute('aria-label', soundMuted ? 'Enable sound' : 'Mute sound');
    soundIcon.textContent = soundMuted ? '×' : '♪';
    if (masterGain) masterGain.gain.setTargetAtTime(soundMuted ? 0 : .42, audioContext.currentTime, .04);
    if (!soundMuted) playSwitchSound();
  });
  let resizeFrame = 0;
  function scheduleResize() {
    if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      resizeCanvas();
    });
  }
  window.addEventListener('resize', scheduleResize);
  if (window.ResizeObserver) {
    const canvasResizeObserver = new ResizeObserver(scheduleResize);
    canvasResizeObserver.observe(canvas);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && gameIsVisible && !isPaused && !won) pauseGame();
  });

  function drawBackground() {
    const cavern = context.createLinearGradient(0, 0, 0, HEIGHT);
    cavern.addColorStop(0, '#101925');
    cavern.addColorStop(.52, '#172027');
    cavern.addColorStop(1, '#27332d');
    context.fillStyle = cavern;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    const distantGlow = context.createRadialGradient(492, 306, 30, 492, 306, 410);
    distantGlow.addColorStop(0, 'rgba(84, 121, 82, .17)');
    distantGlow.addColorStop(.58, 'rgba(48, 82, 71, .08)');
    distantGlow.addColorStop(1, 'rgba(15, 22, 30, 0)');
    context.fillStyle = distantGlow;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    context.fillStyle = '#0b111a';
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(WIDTH, 0);
    context.lineTo(WIDTH, 126);
    context.quadraticCurveTo(824, 82, 700, 112);
    context.quadraticCurveTo(527, 151, 386, 112);
    context.quadraticCurveTo(211, 69, 0, 145);
    context.closePath();
    context.fill();

    context.fillStyle = '#202b2a';
    context.beginPath();
    context.moveTo(0, 460);
    context.quadraticCurveTo(98, 420, 194, 464);
    context.quadraticCurveTo(333, 513, 461, 456);
    context.quadraticCurveTo(608, 397, 730, 455);
    context.quadraticCurveTo(847, 508, 960, 443);
    context.lineTo(960, 600);
    context.lineTo(0, 600);
    context.closePath();
    context.fill();

    context.fillStyle = '#26302a';
    context.beginPath();
    context.moveTo(0, 510);
    context.quadraticCurveTo(151, 458, 323, 521);
    context.quadraticCurveTo(510, 581, 704, 514);
    context.quadraticCurveTo(845, 470, 960, 514);
    context.lineTo(960, 600);
    context.lineTo(0, 600);
    context.closePath();
    context.fill();

    const soil = context.createLinearGradient(0, 559, 0, HEIGHT);
    soil.addColorStop(0, '#394638');
    soil.addColorStop(.12, '#29352f');
    soil.addColorStop(1, '#171f22');
    context.fillStyle = soil;
    context.fillRect(0, 559, WIDTH, HEIGHT - 559);
    context.fillStyle = 'rgba(163, 189, 122, .36)';
    context.fillRect(0, 559, WIDTH, 3);
    context.fillStyle = 'rgba(117, 153, 101, .19)';
    context.fillRect(0, 562, WIDTH, 2);

    for (let i = 0; i < 96; i++) {
      const x = (i * 127 + 31) % WIDTH;
      const y = 16 + ((i * 83 + 17) % 529);
      const size = i % 9 === 0 ? 2 : 1;
      const shade = i % 3 === 0 ? 'rgba(162, 181, 133, .12)' : 'rgba(190, 170, 128, .08)';
      context.fillStyle = shade;
      context.fillRect(x, y, size, size);
    }

    context.strokeStyle = 'rgba(119, 145, 111, .14)';
    context.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const y = 571 + i * 7;
      context.beginPath();
      context.moveTo(0, y);
      context.quadraticCurveTo(238, y - 5, 472, y + 2);
      context.quadraticCurveTo(708, y + 8, WIDTH, y - 3);
      context.stroke();
    }
  }

  function drawTutorialRoom() {
    if (!level.tutorial) return;
    const bay = { x: 218, y: 82, width: 720, height: 426 };
    context.save();
    context.fillStyle = 'rgba(7, 17, 26, .34)';
    context.strokeStyle = 'rgba(117, 207, 196, .16)';
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(bay.x, bay.y, bay.width, bay.height, 18);
    context.fill();
    context.stroke();
    context.beginPath();
    context.roundRect(bay.x, bay.y, bay.width, bay.height, 18);
    context.clip();
    context.strokeStyle = 'rgba(112, 190, 186, .075)';
    context.lineWidth = 1;
    for (let x = bay.x + 24; x < bay.x + bay.width; x += 32) {
      context.beginPath();
      context.moveTo(x, bay.y);
      context.lineTo(x, bay.y + bay.height);
      context.stroke();
    }
    for (let y = bay.y + 24; y < bay.y + bay.height; y += 32) {
      context.beginPath();
      context.moveTo(bay.x, y);
      context.lineTo(bay.x + bay.width, y);
      context.stroke();
    }
    context.restore();

    context.save();
    context.font = '800 9px "DM Sans", sans-serif';
    context.textAlign = 'right';
    context.fillStyle = 'rgba(170, 214, 203, .56)';
    context.fillText('CALIBRATION CHAMBER · 01', bay.x + bay.width - 18, bay.y + 19);
    context.restore();
  }

  function drawRoot(startX, startY, endX, endY, bendX, bendY, width, color) {
    context.save();
    context.lineCap = 'round';
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(startX, startY);
    context.quadraticCurveTo(bendX, bendY, endX, endY);
    context.stroke();
    context.restore();
  }

  function drawMushroom(x, groundY, scale, capColor, glowColor) {
    context.save();
    context.translate(x, groundY);
    context.scale(scale, scale);

    context.shadowColor = glowColor;
    context.shadowBlur = 24;
    context.fillStyle = glowColor;
    context.globalAlpha = .14;
    context.beginPath();
    context.ellipse(0, -13, 27, 24, 0, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.shadowBlur = 0;

    const stem = context.createLinearGradient(-5, -28, 8, 0);
    stem.addColorStop(0, '#e1d8b8');
    stem.addColorStop(.52, '#aeb89c');
    stem.addColorStop(1, '#687a69');
    context.fillStyle = stem;
    context.beginPath();
    context.moveTo(-6, -3);
    context.quadraticCurveTo(-3, -18, -5, -28);
    context.quadraticCurveTo(0, -33, 5, -27);
    context.quadraticCurveTo(6, -16, 10, -3);
    context.closePath();
    context.fill();

    context.fillStyle = 'rgba(235, 230, 197, .76)';
    context.beginPath();
    context.ellipse(0, -26, 6, 2.5, 0, 0, Math.PI * 2);
    context.fill();

    context.shadowColor = glowColor;
    context.shadowBlur = 17;
    context.fillStyle = capColor;
    context.beginPath();
    context.moveTo(-23, -26);
    context.quadraticCurveTo(-18, -46, 0, -43);
    context.quadraticCurveTo(17, -45, 23, -26);
    context.quadraticCurveTo(1, -18, -23, -26);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;

    context.strokeStyle = 'rgba(246, 232, 199, .48)';
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(-17, -25);
    context.quadraticCurveTo(0, -20, 17, -25);
    context.stroke();

    context.fillStyle = 'rgba(255, 247, 215, .88)';
    for (const [spotX, spotY, radius] of [[-11, -34, 2], [-2, -39, 2.2], [9, -34, 1.8], [5, -28, 1.3]]) {
      context.beginPath();
      context.arc(spotX, spotY, radius, 0, Math.PI * 2);
      context.fill();
    }

    context.restore();
  }

  function drawDecor(time) {
    const rootColor = 'rgba(105, 121, 91, .54)';
    drawRoot(14, 0, 95, 155, 48, 81, 13, rootColor);
    drawRoot(92, 0, 157, 111, 130, 59, 8, rootColor);
    drawRoot(0, 43, 107, 141, 42, 94, 6, 'rgba(136, 139, 94, .42)');
    drawRoot(266, 0, 300, 115, 265, 55, 10, 'rgba(86, 108, 88, .42)');
    drawRoot(948, 0, 840, 163, 901, 71, 15, rootColor);
    drawRoot(865, 0, 808, 110, 843, 51, 8, 'rgba(135, 120, 84, .48)');
    drawRoot(960, 53, 879, 182, 931, 118, 6, 'rgba(136, 139, 94, .4)');
    drawRoot(558, 0, 530, 76, 581, 38, 5, 'rgba(112, 121, 88, .3)');
    drawRoot(40, 559, 102, 522, 71, 548, 8, 'rgba(113, 134, 92, .64)');
    drawRoot(102, 559, 139, 536, 121, 552, 4, 'rgba(129, 143, 96, .52)');
    drawRoot(906, 559, 842, 520, 879, 544, 8, 'rgba(113, 134, 92, .64)');
    drawRoot(841, 559, 801, 537, 822, 551, 4, 'rgba(129, 143, 96, .52)');

    drawMushroom(184, 560, .82, '#cc7691', 'rgba(248, 111, 163, .8)');
    drawMushroom(270, 560, .48, '#d0a45f', 'rgba(246, 196, 102, .76)');
    drawMushroom(735, 560, .62, '#a27ad5', 'rgba(177, 127, 255, .76)');
    drawMushroom(915, 560, .94, '#76c3ab', 'rgba(101, 249, 201, .8)');

    context.save();
    context.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 13; i++) {
      const x = (i * 173 + 64) % WIDTH;
      const y = 171 + ((i * 109 + 37) % 342);
      const drift = Math.sin(time / 1600 + i * 1.7) * 4;
      const alpha = .22 + (Math.sin(time / 700 + i) + 1) * .12;
      context.fillStyle = `rgba(174, 218, 143, ${alpha})`;
      context.beginPath();
      context.arc(x + drift, y, i % 4 === 0 ? 2 : 1.25, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function tracePath(points) {
    if (points.length === 0) return;
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index++) {
      context.lineTo(points[index].x, points[index].y);
    }
  }

  function drawWallTarget(time) {
    if (level.tutorial && tutorialPhase === 'alignment') {
      drawAlignmentTargets(time);
      return;
    }
    const pulse = .76 + (Math.sin(time / 360) + 1) * .08;
    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.globalAlpha = pulse;
    context.shadowColor = 'rgba(242, 197, 112, .85)';
    context.shadowBlur = 20;
    context.strokeStyle = 'rgba(241, 196, 106, .25)';
    context.lineWidth = 11;
    tracePath(tracePoints);
    context.stroke();
    context.shadowBlur = 0;
    context.strokeStyle = 'rgba(245, 211, 139, .83)';
    context.lineWidth = 2.5;
    context.setLineDash([7, 7]);
    tracePath(tracePoints);
    context.stroke();
    context.setLineDash([]);

    if (traceProgress > 1) {
      const completed = tracePoints.slice(0, Math.min(traceProgress, tracePoints.length));
      context.shadowColor = 'rgba(104, 239, 190, .8)';
      context.shadowBlur = 14;
      context.strokeStyle = 'rgba(116, 239, 191, .88)';
      context.lineWidth = 4;
      tracePath(completed);
      context.stroke();
    }
    context.restore();

    const start = tracePoints[0];
    context.save();
    context.shadowColor = 'rgba(125, 255, 193, .9)';
    context.shadowBlur = 17;
    context.fillStyle = '#95f0b5';
    context.beginPath();
    context.arc(start.x, start.y, 6, 0, Math.PI * 2);
    context.fill();
    context.restore();

    const end = tracePoints[tracePoints.length - 1];
    if (distance(start, end) > 18) {
      context.save();
      context.shadowColor = 'rgba(244, 187, 120, .9)';
      context.shadowBlur = 14;
      context.fillStyle = '#f0c47e';
      context.beginPath();
      context.arc(end.x, end.y, 5, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }

    context.save();
    context.textAlign = 'center';
    context.font = '800 10px "DM Sans", sans-serif';
    context.fillStyle = 'rgba(244, 218, 153, .86)';
    context.fillText(`${patterns[level.pattern].name} · WALL TRACE`, level.center.x, level.center.y + level.size + 25);
    context.restore();
  }

  function drawAlignmentTargets(time) {
    const pads = level.tutorial.pads;
    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.setLineDash([5, 8]);
    context.strokeStyle = 'rgba(120, 209, 195, .28)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(pads[0].x, pads[0].y);
    for (let index = 1; index < pads.length; index++) {
      context.lineTo(pads[index].x, pads[index].y);
    }
    context.stroke();
    context.setLineDash([]);

    pads.forEach((pad, index) => {
      const active = index === tutorialAlignmentIndex;
      const complete = index < tutorialAlignmentIndex;
      const radius = active ? 16 + (Math.sin(time / 190) + 1) * 2 : 12;
      context.shadowColor = active
        ? 'rgba(60, 238, 224, .9)'
        : complete ? 'rgba(132, 240, 176, .7)' : 'rgba(232, 199, 128, .55)';
      context.shadowBlur = active ? 20 : 10;
      context.fillStyle = active
        ? 'rgba(52, 213, 203, .22)'
        : complete ? 'rgba(132, 240, 176, .2)' : 'rgba(232, 199, 128, .14)';
      context.strokeStyle = active ? '#7af3e9' : complete ? '#9ce8b2' : '#e5c984';
      context.lineWidth = active ? 2.5 : 1.5;
      context.beginPath();
      context.arc(pad.x, pad.y, radius, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.shadowBlur = 0;
      context.fillStyle = '#f2f4dc';
      context.font = '800 8px "DM Sans", sans-serif';
      context.textAlign = 'center';
      context.fillText(index === pads.length - 1 ? 'TRACE START' : `PAD ${index + 1}`, pad.x, pad.y - 23);
      context.fillStyle = active ? '#8df5e8' : complete ? '#a8e8b6' : '#e5d09c';
      context.beginPath();
      context.arc(pad.x, pad.y, 3, 0, Math.PI * 2);
      context.fill();
    });
    context.restore();
  }

  function drawBlueprintPanel() {
    const panel = { x: 20, y: 18, width: 178, height: 151 };
    if (level.tutorial && tutorialPhase === 'alignment') {
      context.save();
      context.fillStyle = 'rgba(12, 22, 27, .9)';
      context.beginPath();
      context.roundRect(panel.x, panel.y, panel.width, panel.height, 12);
      context.fill();
      context.strokeStyle = 'rgba(117, 207, 196, .34)';
      context.lineWidth = 1;
      context.stroke();
      context.fillStyle = '#a8cfbd';
      context.font = '800 9px "DM Sans", sans-serif';
      context.textAlign = 'left';
      context.fillText('PANTOGRAPH 101', panel.x + 13, panel.y + 18);
      context.fillStyle = '#b7c8bb';
      context.font = '600 8px "DM Sans", sans-serif';
      context.fillText('MOVE AMBER INPUT', panel.x + 13, panel.y + 39);
      context.fillText('LAND CYAN OUTPUT ON PADS', panel.x + 13, panel.y + 51);
      context.fillText('FIXED 2× DRAWING SCALE', panel.x + 13, panel.y + 63);

      context.strokeStyle = 'rgba(137, 186, 170, .42)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(panel.x + 36, panel.y + 78);
      context.lineTo(panel.x + 142, panel.y + 78);
      context.stroke();
      for (let index = 0; index < level.tutorial.pads.length; index++) {
        const x = panel.x + 36 + index * 53;
        const complete = index < tutorialAlignmentIndex;
        const active = index === tutorialAlignmentIndex;
        context.fillStyle = active ? '#70ece0' : complete ? '#91e5a9' : '#52665e';
        context.shadowColor = active ? 'rgba(72, 239, 221, .8)' : 'transparent';
        context.shadowBlur = active ? 9 : 0;
        context.beginPath();
        context.arc(x, panel.y + 78, active ? 7 : 5, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
        context.fillStyle = '#9eafa2';
        context.font = '700 7px "DM Sans", sans-serif';
        context.textAlign = 'center';
        context.fillText(String(index + 1), x, panel.y + 96);
      }
      context.fillStyle = '#91c9b2';
      context.font = '700 8px "DM Sans", sans-serif';
      context.textAlign = 'left';
      context.fillText('ALIGN EACH PAD IN ORDER', panel.x + 13, panel.y + 120);
      context.fillText('THEN TRACE THE PRACTICE L', panel.x + 13, panel.y + 135);
      context.restore();
      return;
    }
    const pattern = patterns[level.pattern];
    const previewCenter = { x: panel.x + panel.width / 2, y: panel.y + 91 };
    const previewScale = 39;
    const previewPoints = pattern.points.map(([x, y]) => ({
      x: previewCenter.x + x * previewScale,
      y: previewCenter.y + y * previewScale,
    }));

    context.save();
    context.fillStyle = 'rgba(12, 22, 27, .88)';
    context.beginPath();
    context.roundRect(panel.x, panel.y, panel.width, panel.height, 12);
    context.fill();
    context.strokeStyle = 'rgba(151, 192, 175, .38)';
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = '#a8cfbd';
    context.font = '800 9px "DM Sans", sans-serif';
    context.textAlign = 'left';
    context.fillText('MINI BLUEPRINT', panel.x + 13, panel.y + 18);

    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = 'rgba(101, 225, 210, .2)';
    context.lineWidth = 7;
    tracePath(previewPoints);
    context.stroke();
    context.strokeStyle = '#9be6d3';
    context.lineWidth = 2;
    context.setLineDash([3, 3]);
    tracePath(previewPoints);
    context.stroke();
    context.restore();

    context.fillStyle = '#95f0b5';
    context.beginPath();
    context.arc(previewPoints[0].x, previewPoints[0].y, 3.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#869c92';
    context.font = '600 8px "DM Sans", sans-serif';
    context.fillText('START AT GREEN · TRACE THE WALL', panel.x + 13, panel.y + 139);
    context.restore();
  }

  function drawEmpPulse(time) {
    const phase = getEmpPhase(time);
    if (phase === 'dormant') return;

    const elapsed = Math.max(0, time - empClockStart);
    const cycleTime = elapsed % EMP_CYCLE_MS;
    const progress = phase === 'warning'
      ? (cycleTime - (EMP_CYCLE_MS - EMP_ACTIVE_MS - EMP_WARNING_MS)) / EMP_WARNING_MS
      : (cycleTime - (EMP_CYCLE_MS - EMP_ACTIVE_MS)) / EMP_ACTIVE_MS;
    const clamped = clamp(progress, 0, 1);
    const warning = phase === 'warning';
    const radius = 80 + clamped * (warning ? 260 : 430);

    context.save();
    context.setLineDash(warning ? [14, 10] : [5, 7]);
    context.shadowColor = warning ? 'rgba(241, 190, 112, .8)' : 'rgba(74, 220, 255, .9)';
    context.shadowBlur = 18;
    for (let ring = 0; ring < 3; ring++) {
      const ringAlpha = Math.max(0, 1 - clamped - ring * .22);
      context.strokeStyle = warning
        ? `rgba(232, 184, 104, ${.58 * ringAlpha})`
        : `rgba(116, 229, 255, ${.7 * ringAlpha})`;
      context.lineWidth = (warning ? 3 : 5) - ring * .8;
      context.beginPath();
      context.arc(WIDTH / 2, HEIGHT / 2, radius + ring * 34, 0, Math.PI * 2);
      context.stroke();
    }
    context.setLineDash([]);
    context.restore();

    if (phase === 'active' && empLockedControl) {
      const label = empLockedControl.classList.contains('scale-selector')
        ? `${empLockedControl.textContent.trim()} LOCKED`
        : empLockedControl === inputHandleButton ? 'INPUT SWITCH LOCKED' : 'OUTPUT SWITCH LOCKED';
      context.save();
      context.font = '800 11px "DM Sans", sans-serif';
      context.textAlign = 'center';
      context.fillStyle = 'rgba(20, 31, 36, .92)';
      const width = context.measureText(label).width + 30;
      context.beginPath();
      context.roundRect(WIDTH / 2 - width / 2, 58, width, 28, 14);
      context.fill();
      context.strokeStyle = 'rgba(116, 229, 255, .48)';
      context.stroke();
      context.fillStyle = '#aeeeff';
      context.textBaseline = 'middle';
      context.fillText(label, WIDTH / 2, 72);
      context.restore();
    }
  }

  function drawFungalMotes(time) {
    context.save();
    context.globalCompositeOperation = 'lighter';
    for (const mote of fungalMotes) {
      const shimmer = .28 + (Math.sin(time / 540 + mote.phase) + 1) * .2;
      const drift = Math.sin(time / 2100 + mote.phase) * 5;
      const x = mote.x + drift;
      const y = mote.y + Math.cos(time / 2600 + mote.phase) * 4;
      context.globalAlpha = shimmer;
      context.shadowColor = '#b7f4a1';
      context.shadowBlur = 9;
      context.fillStyle = '#d5ffc0';
      context.beginPath();
      context.arc(x, y, mote.size, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
      context.globalAlpha = shimmer * .35;
      context.fillRect(x - .5, y - 5, 1, 3);
    }
    context.restore();
  }

  function drawDormantSpores(time) {
    if (!level.spores) return;
    for (let index = 0; index < level.spores.length; index++) {
      const spore = level.spores[index];
      const position = getSporePosition(spore, time);
      const phase = getSporePhase(spore, time);
      const pulse = 1 + (Math.sin(time / 260 + index * 1.9) + 1) * .06;
      const active = phase === 'active';
      const warning = phase === 'warning';
      const dormant = phase === 'dormant';

      context.save();
      context.translate(position.x, position.y);
      context.scale(pulse, pulse);
      const aura = context.createRadialGradient(0, 0, 2, 0, 0, active ? 39 : warning ? 31 : 25);
      aura.addColorStop(0, active
        ? 'rgba(255, 92, 142, .35)'
        : warning ? 'rgba(255, 201, 111, .24)' : 'rgba(177, 188, 213, .12)');
      aura.addColorStop(1, 'rgba(100, 120, 140, 0)');
      context.fillStyle = aura;
      context.beginPath();
      context.arc(0, 0, active ? 39 : warning ? 31 : 25, 0, Math.PI * 2);
      context.fill();

      context.shadowBlur = active ? 28 : warning ? 18 : 7;
      context.shadowColor = active
        ? 'rgba(255, 82, 126, .95)'
        : warning ? 'rgba(255, 190, 92, .82)' : 'rgba(136, 143, 168, .28)';

      context.fillStyle = active
        ? 'rgba(190, 53, 96, .58)'
        : warning ? 'rgba(172, 124, 58, .34)' : 'rgba(92, 99, 119, .24)';
      context.strokeStyle = active ? '#ff789c' : warning ? '#eac06d' : '#7d8798';
      context.lineWidth = active ? 3 : warning ? 2 : 1.5;
      context.beginPath();
      context.arc(0, 0, active ? 18 : warning ? 16 : 13, 0, Math.PI * 2);
      context.fill();
      context.stroke();

      context.shadowBlur = 0;
      context.fillStyle = active ? '#ffd0dc' : warning ? '#f5dba2' : '#adb4c2';
      const orbitPhase = time / (active ? 420 : 900) + index * 1.4;
      context.globalAlpha = active ? .95 : warning ? .75 : .38;
      for (let mote = 0; mote < 3; mote++) {
        const angle = orbitPhase + mote * Math.PI * 2 / 3;
        const orbit = active ? 24 : warning ? 21 : 18;
        context.beginPath();
        context.arc(Math.cos(angle) * orbit, Math.sin(angle) * orbit, active ? 2 : 1.5, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      for (let dot = 0; dot < 6; dot++) {
        const angle = dot * Math.PI / 3 + time / 1800;
        const radius = dormant ? 6 : active ? 9 : 7;
        context.beginPath();
        context.arc(Math.cos(angle) * radius, Math.sin(angle) * radius, dormant ? 1.8 : 2.2, 0, Math.PI * 2);
        context.fill();
      }

      context.fillStyle = active ? '#ffb1c4' : warning ? '#f3d092' : '#99a1b1';
      context.font = '800 7px "DM Sans", sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(active ? 'ACTIVE' : warning ? 'RISING' : 'DORMANT', 0, 29);
      context.restore();
    }
  }

  function drawTrail(time) {
    if (outputTrail.length < 2) return;
    const pulse = .8 + (Math.sin(time / 180) + 1) * .1;
    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    const strokeTrail = () => {
      context.beginPath();
      context.moveTo(outputTrail[0].x, outputTrail[0].y);
      for (let i = 1; i < outputTrail.length; i++) {
        context.lineTo(outputTrail[i].x, outputTrail[i].y);
      }
      context.stroke();
    };

    context.globalAlpha = pulse;
    context.shadowColor = 'rgba(27, 222, 255, .9)';
    context.shadowBlur = 24;
    context.strokeStyle = 'rgba(21, 212, 255, .52)';
    context.lineWidth = 13;
    strokeTrail();

    context.shadowBlur = 9;
    context.strokeStyle = '#22e4ff';
    context.lineWidth = 4;
    strokeTrail();

    context.globalAlpha = .9;
    context.shadowBlur = 0;
    context.strokeStyle = '#c9fbff';
    context.lineWidth = 1.2;
    strokeTrail();

    context.globalAlpha = .78;
    context.shadowColor = 'rgba(177, 251, 255, .9)';
    context.shadowBlur = 7;
    context.strokeStyle = '#d7fcff';
    context.lineWidth = 2;
    context.setLineDash([2, 15]);
    context.lineDashOffset = -time * .045;
    strokeTrail();
    context.setLineDash([]);

    const tipPoint = outputTrail[outputTrail.length - 1];
    context.globalAlpha = 1;
    context.shadowColor = 'rgba(30, 226, 255, .98)';
    context.shadowBlur = 19;
    context.fillStyle = '#9cf7ff';
    context.beginPath();
    context.arc(tipPoint.x, tipPoint.y, 3.8, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawLink(link, index) {
    const from = networkNodes[link.from];
    const to = networkNodes[link.to];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const normalX = -dy / length;
    const normalY = dx / length;
    const bend = link.kind === 'spine' ? 0 : ((index % 3) - 1) * 5;
    const midX = (from.x + to.x) / 2 + normalX * bend;
    const midY = (from.y + to.y) / 2 + normalY * bend;
    const width = link.kind === 'spine' ? 8 : link.kind === 'branch' ? 5 : 3;
    const color = link.kind === 'spine' ? '#81bd91' : link.kind === 'branch' ? '#649d83' : '#9aaf83';
    const glow = link.kind === 'spine' ? 'rgba(126, 223, 163, .55)' : 'rgba(93, 186, 142, .27)';

    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.shadowColor = glow;
    context.shadowBlur = link.kind === 'spine' ? 16 : 9;
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.quadraticCurveTo(midX, midY, to.x, to.y);
    context.stroke();
    context.shadowBlur = 0;
    context.strokeStyle = 'rgba(223, 246, 199, .36)';
    context.lineWidth = link.kind === 'spine' ? 1.7 : 1;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.quadraticCurveTo(midX, midY, to.x, to.y);
    context.stroke();
    context.restore();
  }

  function drawJoint(x, y, kind, isActive) {
    const styles = {
      fixed: { fill: '#e2c47d', ring: '#f5dd9a', glow: 'rgba(235, 198, 111, .7)', radius: 8 },
      driver: { fill: '#f4ad62', ring: '#ffe0a2', glow: 'rgba(255, 179, 91, .82)', radius: 11 },
      output: { fill: '#45eaff', ring: '#c9fbff', glow: 'rgba(30, 226, 255, .98)', radius: 12 },
      node: { fill: '#aac99a', ring: '#d3ebba', glow: 'rgba(151, 218, 154, .48)', radius: 5.5 },
    };
    const style = styles[kind];
    context.save();
    context.shadowColor = style.glow;
    context.shadowBlur = isActive ? 25 : kind === 'node' ? 9 : 18;
    context.fillStyle = style.fill;
    context.beginPath();
    context.arc(x, y, style.radius + (isActive ? 3 : 0), 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = style.ring;
    context.lineWidth = isActive ? 3 : 2;
    context.beginPath();
    context.arc(x, y, style.radius + (isActive ? 3 : 0), 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = '#f7f5d9';
    context.beginPath();
    context.arc(x - style.radius * .25, y - style.radius * .25, Math.max(2, style.radius * .22), 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawLabel(text, x, y, color) {
    context.save();
    context.font = '800 10px "DM Sans", sans-serif';
    context.textAlign = 'center';
    const width = context.measureText(text).width + 18;
    context.fillStyle = 'rgba(16, 25, 28, .82)';
    context.beginPath();
    context.roundRect(x - width / 2, y - 10, width, 20, 8);
    context.fill();
    context.strokeStyle = 'rgba(184, 211, 176, .18)';
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = color;
    context.textBaseline = 'middle';
    context.fillText(text, x, y + .5);
    context.restore();
  }

  function drawNetwork() {
    for (let i = 0; i < links.length; i++) drawLink(links[i], i);
    drawJoint(networkNodes.anchor.x, networkNodes.anchor.y, 'fixed', false);
    for (const key of ['mid', 'upperA', 'upperB', 'lowerA', 'lowerB', 'sporeA', 'sporeB']) {
      drawJoint(networkNodes[key].x, networkNodes[key].y, 'node', false);
    }
    drawJoint(driver.x, driver.y, 'driver', (selectedJoint || activeJoint) === 'driver');
    drawJoint(output.x, output.y, 'output', (selectedJoint || activeJoint) === 'output');
    drawLabel('ROOT PIVOT', level.anchor.x, level.anchor.y + 31, '#e9d39a');
    drawLabel('INPUT', driver.x, driver.y - 28, '#ffd09a');
    drawLabel(`OUTPUT · ${scaleFactor}×`, output.x, output.y - 31, '#a7f4ff');
  }

  function drawWallContact(timestamp) {
    if (timestamp >= wallContactUntil) return;
    const remaining = (wallContactUntil - timestamp) / 120;
    context.save();
    context.globalAlpha = remaining;
    context.strokeStyle = '#b7ffd8';
    context.shadowColor = 'rgba(126, 255, 195, .95)';
    context.shadowBlur = 16;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(output.x, output.y, POINTER_COLLISION_RADIUS + 4, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  function drawBadge() {
    context.save();
    context.font = '800 10px "DM Sans", sans-serif';
    const progress = Math.floor((traceProgress / tracePoints.length) * 100);
    const accuracy = getTraceAccuracy();
    const text = level.tutorial && tutorialPhase === 'alignment'
      ? `ALIGN ${tutorialAlignmentIndex + 1}/${level.tutorial.pads.length} · ${scaleFactor}×`
      : `TRACE ${progress}% · ACC ${accuracy === null ? '—' : `${accuracy}%`} · ${scaleFactor}×`;
    const width = context.measureText(text).width + 24;
    context.fillStyle = 'rgba(15, 24, 27, .7)';
    context.beginPath();
    context.roundRect(WIDTH - width - 18, 19, width, 27, 13);
    context.fill();
    context.fillStyle = '#a4c6a5';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, WIDTH - width / 2 - 18, 32.5);
    context.restore();
  }

  function createBurst(x, y) {
    const colors = ['#9df0c8', '#e7d28f', '#c2a8f4', '#f4a8cc'];
    for (let i = 0; i < 32; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 145;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: .65 + Math.random() * .55,
        age: 0,
        size: 2 + Math.random() * 3,
        color: colors[i % colors.length],
        kind: 'burst',
      });
    }
    if (particles.length > 180) particles.splice(0, particles.length - 180);
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= .985;
      particle.vy *= .985;
      if (particle.age >= particle.life) {
        particles.splice(i, 1);
        continue;
      }
      context.globalAlpha = 1 - particle.age / particle.life;
      context.fillStyle = particle.color;
      context.shadowColor = particle.color;
      context.shadowBlur = particle.kind === 'mote' ? 9 : 13;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
      if (particle.kind === 'mote') {
        context.globalAlpha *= .48;
        context.strokeStyle = particle.color;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(particle.x, particle.y);
        context.lineTo(particle.x - particle.vx * .08, particle.y - particle.vy * .08);
        context.stroke();
      } else {
        context.strokeStyle = particle.color;
        context.lineWidth = .8;
        context.beginPath();
        context.moveTo(particle.x - particle.size * 1.8, particle.y);
        context.lineTo(particle.x + particle.size * 1.8, particle.y);
        context.moveTo(particle.x, particle.y - particle.size * 1.8);
        context.lineTo(particle.x, particle.y + particle.size * 1.8);
        context.stroke();
      }
    }
    context.globalAlpha = 1;
    context.shadowBlur = 0;
  }

  function checkForWin() {
    if (won || traceProgress < tracePoints.length) return;
    const accuracy = getTraceAccuracy() || 0;
    const requiredAccuracy = level.accuracyRequirement || MIN_TRACE_ACCURACY;
    const passed = accuracy >= requiredAccuracy;
    const finalLevelComplete = passed && levelIndex === levels.length - 1;
    if (!passed) lives = Math.max(0, lives - 1);
    won = true;
    isDragging = false;
    selectedJoint = null;
    canvas.classList.remove('is-dragging');
    createBurst(tracePoints[tracePoints.length - 1].x, tracePoints[tracePoints.length - 1].y);
    updateHud();
    resultText.textContent = passed
      ? `${finalLevelComplete ? 'Grove complete' : 'Blueprint traced'} · ${accuracy}% accurate`
      : lives > 0
        ? `${accuracy}% · life lost (${lives} left) — retry`
        : `${accuracy}% · no lives left — restart`;
    resultBanner.classList.add('is-visible');
    resultBanner.setAttribute('aria-hidden', 'false');
    objectiveText.textContent = passed
      ? finalLevelComplete
        ? `${patterns[level.pattern].name} traced · ${accuracy}% accuracy · the grove is complete.`
        : `${patterns[level.pattern].name} traced · ${accuracy}% accuracy · press N or choose Next level.`
      : lives > 0
        ? `Trace accuracy ${accuracy}% · ${lives} ${lives === 1 ? 'life' : 'lives'} remaining. Restart and stay closer to the blueprint.`
        : 'No lives left. Restart this level for another try.';
    nextButtonText.textContent = 'Next level';
    for (const button of scaleButtons) button.disabled = true;
    inputHandleButton.disabled = true;
    outputHandleButton.disabled = true;
    nextButton.hidden = !passed || finalLevelComplete;
    pauseButton.disabled = true;
    if (passed) {
      playVictorySound();
      if (finalLevelComplete) showRunDialog('victory', accuracy);
    } else if (lives === 0) {
      playGameOverSound();
      showRunDialog('game-over', accuracy);
    } else {
      playCollisionSound();
    }
  }

  function drawFrame(timestamp) {
    if (isPaused) {
      animationId = 0;
      return;
    }
    if (!gameIsVisible) {
      animationId = 0;
      return;
    }
    const dt = lastTime ? Math.min((timestamp - lastTime) / 1000, .04) : 1 / 60;
    lastTime = timestamp;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    context.translate(viewOffsetX, viewOffsetY);
    context.scale(viewScale, viewScale);
    drawBackground();
    drawTutorialRoom();
    drawDecor(timestamp);
    drawFungalMotes(timestamp);
    updateEmpPulse(timestamp);
    drawEmpPulse(timestamp);
    drawWallTarget(timestamp);
    drawDormantSpores(timestamp);
    drawNetwork();
    drawWallContact(timestamp);
    drawTrail(timestamp);
    drawBlueprintPanel();
    drawBadge();
    drawParticles(dt);
    checkSporeCollisions(timestamp);
    animationId = window.requestAnimationFrame(drawFrame);
  }

  function start() {
    loadLevel(0);
  }

  start();
})();
