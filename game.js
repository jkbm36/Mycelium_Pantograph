(() => {
  'use strict';

  const WIDTH = 960;
  const HEIGHT = 600;
  const canvas = document.getElementById('game');
  const context = canvas.getContext('2d');
  const levelLabel = document.getElementById('level-label');
  const objectiveText = document.getElementById('objective-text');
  const tip = document.getElementById('canvas-tip');
  const resultBanner = document.getElementById('result-banner');
  const resultText = document.getElementById('result-text');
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
  const startButton = document.getElementById('start-game');
  const instructionsButton = document.getElementById('instructions-button');
  const restartGameButton = document.getElementById('restart-game');
  const instructionsDialog = document.getElementById('instructions-dialog');
  const closeInstructionsButton = document.getElementById('close-instructions');
  const instructionsDoneButton = document.getElementById('instructions-done');

  const levels = [
    {
      anchor: { x: 240, y: 355 },
      driver: { x: 325, y: 325 },
      target: { x: 525, y: 255 },
      hint: 'Choose a drawing scale, then guide the output joint to the bloom.',
    },
    {
      anchor: { x: 260, y: 330 },
      driver: { x: 340, y: 375 },
      target: { x: 620, y: 400 },
      hint: 'The output magnifies each small input movement. Adjust its drawing scale.',
    },
    {
      anchor: { x: 270, y: 360 },
      driver: { x: 340, y: 310 },
      target: { x: 540, y: 190 },
      hint: 'Switch drawing scales and steer the output into the upper bloom.',
    },
    {
      anchor: { x: 250, y: 340 },
      driver: { x: 320, y: 350 },
      target: { x: 650, y: 250 },
      hint: 'Use a larger drawing scale to reach the distant bloom with a small movement.',
    },
  ];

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
  let networkNodes;
  let scaleFactor = 2;
  let activeJoint = 'driver';
  let selectedJoint = null;
  let isDragging = false;
  let won = false;
  let gameIsVisible = false;
  let lastTime = 0;
  let animationId = 0;
  let dpr = 1;
  let viewScale = 1;
  let viewOffsetX = 0;
  let viewOffsetY = 0;
  const outputTrail = [];
  const particles = [];

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    viewScale = Math.min(rect.width / WIDTH, rect.height / HEIGHT);
    viewOffsetX = (rect.width - WIDTH * viewScale) / 2;
    viewOffsetY = (rect.height - HEIGHT * viewScale) / 2;
  }

  function loadLevel(index) {
    levelIndex = index;
    level = levels[levelIndex];
    scaleFactor = 2;
    for (const button of scaleButtons) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === scaleFactor));
      button.disabled = false;
    }
    driver = { ...level.driver };
    setActiveJoint('driver');
    inputHandleButton.disabled = false;
    outputHandleButton.disabled = false;
    selectedJoint = null;
    isDragging = false;
    won = false;
    outputTrail.length = 0;
    particles.length = 0;
    updateLinkage();
    levelLabel.textContent = `LEVEL ${String(levelIndex + 1).padStart(2, '0')}`;
    objectiveText.textContent = level.hint;
    tip.classList.remove('is-hidden');
    resultBanner.classList.remove('is-visible');
    resultBanner.setAttribute('aria-hidden', 'true');
    nextButton.hidden = true;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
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

    dx = clamp(dx, (50 - level.anchor.x) / scaleFactor, (WIDTH - 50 - level.anchor.x) / scaleFactor);
    dy = clamp(dy, (50 - level.anchor.y) / scaleFactor, (HEIGHT - 50 - level.anchor.y) / scaleFactor);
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
    setActiveJoint(selectedJoint);
    isDragging = true;
    canvas.classList.add('is-dragging');
    canvas.setPointerCapture(event.pointerId);
    tip.classList.add('is-hidden');
    moveJoint(event);
    event.preventDefault();
  }

  function moveJoint(event) {
    if (!isDragging || !selectedJoint) return;
    const point = toWorld(event);
    driver = selectedJoint === 'output'
      ? {
          x: level.anchor.x + (point.x - level.anchor.x) / scaleFactor,
          y: level.anchor.y + (point.y - level.anchor.y) / scaleFactor,
        }
      : point;
    updateLinkage();
    outputTrail.push({ ...output });
    if (outputTrail.length > 800) outputTrail.shift();
    checkForWin();
    event.preventDefault();
  }

  function endJointDrag(event) {
    if (!isDragging) return;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    isDragging = false;
    selectedJoint = null;
    canvas.classList.remove('is-dragging');
  }

  function setActiveJoint(joint) {
    activeJoint = joint;
    inputHandleButton.setAttribute('aria-pressed', String(joint === 'driver'));
    outputHandleButton.setAttribute('aria-pressed', String(joint === 'output'));
  }

  function moveActiveJoint(offsetX, offsetY) {
    if (!gameIsVisible || won) return;
    if (activeJoint === 'output') {
      driver = {
        x: level.anchor.x + (output.x + offsetX - level.anchor.x) / scaleFactor,
        y: level.anchor.y + (output.y + offsetY - level.anchor.y) / scaleFactor,
      };
    } else {
      driver = { x: driver.x + offsetX, y: driver.y + offsetY };
    }
    updateLinkage();
    outputTrail.push({ ...output });
    if (outputTrail.length > 800) outputTrail.shift();
    checkForWin();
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
      setActiveJoint(event.key === '1' ? 'driver' : 'output');
      event.preventDefault();
      return;
    }
    handleArrowKey(event);
  }

  function setScale(nextScale) {
    if (won || scaleFactor === nextScale) return;
    scaleFactor = nextScale;
    for (const button of scaleButtons) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === scaleFactor));
    }
    outputTrail.length = 0;
    updateLinkage();
    objectiveText.textContent = `Drawing scale ${scaleFactor}× · each input move is enlarged at the output.`;
    checkForWin();
  }

  function handleSelectorKeydown(event) {
    if (!gameIsVisible || won) return;
    handleArrowKey(event);
  }

  function showGame() {
    menuScreen.hidden = true;
    gameScreen.hidden = false;
    howTo.hidden = false;
    menuButton.hidden = false;
    gameIsVisible = true;
    lastTime = 0;
    resizeCanvas();
    if (!animationId) animationId = window.requestAnimationFrame(drawFrame);
  }

  function showMenu() {
    gameIsVisible = false;
    isDragging = false;
    selectedJoint = null;
    canvas.classList.remove('is-dragging');
    if (animationId) window.cancelAnimationFrame(animationId);
    animationId = 0;
    lastTime = 0;
    menuScreen.hidden = false;
    gameScreen.hidden = true;
    howTo.hidden = true;
    menuButton.hidden = true;
  }

  canvas.addEventListener('pointerdown', beginJointDrag);
  canvas.addEventListener('pointermove', moveJoint);
  canvas.addEventListener('pointerup', endJointDrag);
  canvas.addEventListener('pointercancel', endJointDrag);
  canvas.addEventListener('keydown', handleCanvasKeydown);
  inputHandleButton.addEventListener('focus', () => setActiveJoint('driver'));
  outputHandleButton.addEventListener('focus', () => setActiveJoint('output'));
  inputHandleButton.addEventListener('click', () => setActiveJoint('driver'));
  outputHandleButton.addEventListener('click', () => setActiveJoint('output'));
  inputHandleButton.addEventListener('keydown', handleSelectorKeydown);
  outputHandleButton.addEventListener('keydown', handleSelectorKeydown);
  for (const button of scaleButtons) {
    button.addEventListener('click', () => setScale(Number(button.dataset.scale)));
  }
  resetButton.addEventListener('click', () => loadLevel(levelIndex));
  nextButton.addEventListener('click', () => loadLevel((levelIndex + 1) % levels.length));
  startButton.addEventListener('click', showGame);
  instructionsButton.addEventListener('click', () => instructionsDialog.showModal());
  closeInstructionsButton.addEventListener('click', () => instructionsDialog.close());
  instructionsDoneButton.addEventListener('click', () => instructionsDialog.close());
  restartGameButton.addEventListener('click', () => {
    loadLevel(0);
    showGame();
  });
  menuButton.addEventListener('click', showMenu);
  window.addEventListener('resize', resizeCanvas);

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

  function drawTarget(time) {
    const pulse = 1 + Math.sin(time / 310) * .055;
    context.save();
    context.translate(level.target.x, level.target.y);
    context.scale(pulse, pulse);
    context.shadowColor = 'rgba(239, 195, 106, .9)';
    context.shadowBlur = 25;
    context.fillStyle = 'rgba(239, 195, 106, .1)';
    context.beginPath();
    context.arc(0, 0, 43, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = 'rgba(241, 202, 119, .48)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 0, 30, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = '#f1d78d';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, 19, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = 'rgba(246, 220, 147, .18)';
    context.beginPath();
    context.arc(0, 0, 13, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.save();
    context.textAlign = 'center';
    context.font = '800 10px "DM Sans", sans-serif';
    context.fillStyle = 'rgba(244, 218, 153, .86)';
    context.fillText('BLOOM', level.target.x, level.target.y + 53);
    context.restore();
  }

  function drawTrail() {
    if (outputTrail.length < 2) return;
    context.save();
    context.lineWidth = 2;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = 'rgba(121, 231, 197, .31)';
    context.beginPath();
    context.moveTo(outputTrail[0].x, outputTrail[0].y);
    for (let i = 1; i < outputTrail.length; i++) {
      context.lineTo(outputTrail[i].x, outputTrail[i].y);
    }
    context.stroke();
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
      output: { fill: '#79e0c3', ring: '#c4ffe7', glow: 'rgba(91, 255, 209, .92)', radius: 12 },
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
    drawLabel(`OUTPUT · ${scaleFactor}×`, output.x, output.y - 31, '#a7f4df');
  }

  function drawBadge() {
    context.save();
    context.font = '800 10px "DM Sans", sans-serif';
    const text = `TRACE SCALE  ·  ${scaleFactor}×`;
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
      });
    }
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
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function checkForWin() {
    if (won || distance(output, level.target) > 29) return;
    won = true;
    isDragging = false;
    selectedJoint = null;
    canvas.classList.remove('is-dragging');
    createBurst(level.target.x, level.target.y);
    resultText.textContent = levelIndex === levels.length - 1 ? 'The grove is connected!' : 'Network connected!';
    resultBanner.classList.add('is-visible');
    resultBanner.setAttribute('aria-hidden', 'false');
    objectiveText.textContent = `Bloom reached · ${scaleFactor}× drawing · Level ${String(levelIndex + 1).padStart(2, '0')}`;
    nextButtonText.textContent = levelIndex === levels.length - 1 ? 'Grow again' : 'Next level';
    for (const button of scaleButtons) button.disabled = true;
    inputHandleButton.disabled = true;
    outputHandleButton.disabled = true;
    nextButton.hidden = false;
  }

  function drawFrame(timestamp) {
    const dt = lastTime ? Math.min((timestamp - lastTime) / 1000, .04) : 1 / 60;
    lastTime = timestamp;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    context.translate(viewOffsetX, viewOffsetY);
    context.scale(viewScale, viewScale);
    drawBackground();
    drawDecor(timestamp);
    drawTarget(timestamp);
    drawTrail();
    drawNetwork();
    drawBadge();
    drawParticles(dt);
    animationId = window.requestAnimationFrame(drawFrame);
  }

  function start() {
    loadLevel(0);
  }

  start();
})();
