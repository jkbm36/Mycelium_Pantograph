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
      start: { x: 112, y: 493 },
      goal: { x: 836, y: 500 },
      star: { x: 482, y: 391 },
      blocks: [
        { x: 346, y: 482, w: 26, h: 82, color: '#cf9260' },
        { x: 570, y: 437, w: 28, h: 127, color: '#cf9260' },
      ],
      hint: 'A gentle arc will carry you over the little walls.',
    },
    {
      start: { x: 105, y: 512 },
      goal: { x: 838, y: 495 },
      star: { x: 535, y: 260 },
      blocks: [
        { x: 300, y: 443, w: 27, h: 121, color: '#cc8f5e' },
        { x: 473, y: 352, w: 28, h: 212, color: '#cc8f5e' },
        { x: 682, y: 430, w: 28, h: 134, color: '#cc8f5e' },
        { x: 205, y: 425, w: 125, h: 20, angle: -0.22, color: '#e5b46d' },
      ],
      hint: 'The tilted board can give your orb a useful lift.',
    },
    {
      start: { x: 108, y: 507 },
      goal: { x: 845, y: 496 },
      star: { x: 725, y: 292 },
      blocks: [
        { x: 280, y: 388, w: 28, h: 176, color: '#c88d5b' },
        { x: 471, y: 275, w: 28, h: 180, color: '#c88d5b' },
        { x: 650, y: 372, w: 28, h: 192, color: '#c88d5b' },
        { x: 290, y: 377, w: 190, h: 20, angle: -0.37, color: '#e5b46d' },
        { x: 495, y: 265, w: 170, h: 20, angle: 0.36, color: '#e5b46d' },
      ],
      hint: 'Use the sloping boards to steer around the tall gate.',
    },
    {
      start: { x: 104, y: 500 },
      goal: { x: 846, y: 493 },
      star: { x: 492, y: 220 },
      blocks: [
        { x: 243, y: 416, w: 30, h: 148, color: '#c88d5b' },
        { x: 424, y: 332, w: 30, h: 232, color: '#c88d5b' },
        { x: 615, y: 391, w: 30, h: 173, color: '#c88d5b' },
        { x: 778, y: 439, w: 26, h: 125, color: '#c88d5b' },
        { x: 251, y: 404, w: 184, h: 19, angle: -0.42, color: '#e5b46d' },
        { x: 453, y: 322, w: 169, h: 19, angle: 0.37, color: '#e5b46d' },
        { x: 642, y: 380, w: 142, h: 19, angle: -0.21, color: '#e5b46d' },
      ],
      hint: 'A little more power helps clear the final step.',
    },
  ];

  let levelIndex = 0;
  let level;
  let ball;
  let pointer = null;
  let aiming = false;
  let dragging = false;
  let won = false;
  let collected = false;
  let shots = 0;
  let lastTime = 0;
  let animationId = 0;
  let gameIsVisible = false;
  let dpr = 1;
  let viewScale = 1;
  let viewOffsetX = 0;
  let viewOffsetY = 0;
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
    ball = { x: level.start.x, y: level.start.y, vx: 0, vy: 0, r: 15, active: false };
    pointer = null;
    aiming = false;
    dragging = false;
    won = false;
    collected = false;
    shots = 0;
    particles.length = 0;
    levelLabel.textContent = `LEVEL ${String(levelIndex + 1).padStart(2, '0')}`;
    objectiveText.textContent = 'Collect the star, then find the portal.';
    tip.classList.remove('is-hidden');
    resultBanner.classList.remove('is-visible');
    nextButton.hidden = true;
  }

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left - viewOffsetX) / viewScale;
    const y = (event.clientY - rect.top - viewOffsetY) / viewScale;
    return { x, y };
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function startAim(event) {
    if (won || ball.active) return;
    const pos = toWorld(event);
    const dx = pos.x - ball.x;
    const dy = pos.y - ball.y;
    if (Math.hypot(dx, dy) > 58) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = pos;
    aiming = true;
    dragging = true;
    tip.classList.add('is-hidden');
    event.preventDefault();
  }

  function moveAim(event) {
    if (!dragging) return;
    pointer = toWorld(event);
    const dx = ball.x - pointer.x;
    const dy = ball.y - pointer.y;
    const length = Math.hypot(dx, dy);
    const limit = 105;
    if (length > limit) {
      pointer.x = ball.x - (dx / length) * limit;
      pointer.y = ball.y - (dy / length) * limit;
    }
    event.preventDefault();
  }

  function releaseAim(event) {
    if (!dragging) return;
    dragging = false;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    const dx = ball.x - pointer.x;
    const dy = ball.y - pointer.y;
    const pull = Math.hypot(dx, dy);
    aiming = false;
    if (pull < 12) {
      pointer = null;
      return;
    }
    const power = 7.1;
    ball.vx = dx * power;
    ball.vy = dy * power;
    ball.active = true;
    shots += 1;
    pointer = null;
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
    if (animationId) window.cancelAnimationFrame(animationId);
    animationId = 0;
    lastTime = 0;
    menuScreen.hidden = false;
    gameScreen.hidden = true;
    howTo.hidden = true;
    menuButton.hidden = true;
  }

  canvas.addEventListener('pointerdown', startAim);
  canvas.addEventListener('pointermove', moveAim);
  canvas.addEventListener('pointerup', releaseAim);
  canvas.addEventListener('pointercancel', releaseAim);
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

  function drawGoal(time) {
    const { x, y } = level.goal;
    const pulse = 1 + Math.sin(time / 330) * .06;
    context.save();
    context.translate(x, y);
    context.scale(pulse, pulse);
    context.fillStyle = 'rgba(160,115,207,.12)';
    context.beginPath();
    context.arc(0, 0, 49, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#a77bc5';
    context.beginPath();
    context.arc(0, 0, 32, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#8059a4';
    context.beginPath();
    context.arc(0, 0, 23, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#362b54';
    context.beginPath();
    context.ellipse(0, 3, 17, 18, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(238,220,255,.92)';
    context.beginPath();
    context.ellipse(-5, -12, 7, 3, -.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    drawTinyStar(x + 32, y - 34, 7, '#fff0a8');
  }

  function drawStar(x, y, radius, color, rotation = -Math.PI / 2) {
    context.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? radius : radius * .44;
      const angle = rotation + i * Math.PI / 5;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fillStyle = color;
    context.fill();
  }

  function drawTinyStar(x, y, radius, color) {
    context.save();
    context.shadowColor = color;
    context.shadowBlur = 10;
    drawStar(x, y, radius, color);
    context.restore();
  }

  function drawCollectible(time) {
    if (collected) return;
    const bob = Math.sin(time / 240) * 5;
    const x = level.star.x;
    const y = level.star.y + bob;
    context.fillStyle = 'rgba(242,189,83,.19)';
    context.beginPath();
    context.arc(x, y, 26 + Math.sin(time / 200) * 2, 0, Math.PI * 2);
    context.fill();
    context.save();
    context.shadowColor = '#e9b24b';
    context.shadowBlur = 18;
    drawStar(x, y, 16, '#f3bd56');
    context.restore();
    drawStar(x, y, 7, '#ffefb6');
  }

  function drawBlock(block) {
    context.save();
    context.translate(block.x + block.w / 2, block.y + block.h / 2);
    context.rotate(block.angle || 0);
    const x = -block.w / 2;
    const y = -block.h / 2;
    context.fillStyle = 'rgba(79,64,44,.12)';
    roundedRect(x + 3, y + 5, block.w, block.h, 7);
    context.fill();
    context.fillStyle = block.color;
    roundedRect(x, y, block.w, block.h, 7);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,.28)';
    roundedRect(x + 4, y + 3, Math.max(4, block.w - 8), 4, 3);
    context.fill();
    context.restore();
  }

  function roundedRect(x, y, width, height, radius) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
  }

  function drawSlingshot() {
    const x = level.start.x;
    const y = level.start.y;
    context.fillStyle = 'rgba(74,77,51,.1)';
    context.beginPath();
    context.ellipse(x, 562, 42, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#8c6549';
    context.lineWidth = 10;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - 15, 559);
    context.lineTo(x - 7, y - 3);
    context.moveTo(x + 15, 559);
    context.lineTo(x + 7, y - 3);
    context.stroke();
    context.strokeStyle = '#d8a980';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x - 10, y + 7);
    context.lineTo(x + 10, y + 7);
    context.stroke();
  }

  function drawBall() {
    context.save();
    context.shadowColor = 'rgba(51,105,72,.25)';
    context.shadowBlur = 15;
    context.shadowOffsetY = 6;
    const gradient = context.createRadialGradient(ball.x - 6, ball.y - 7, 2, ball.x, ball.y, ball.r + 2);
    gradient.addColorStop(0, '#f8ffe6');
    gradient.addColorStop(.33, '#a7e58e');
    gradient.addColorStop(1, '#55a869');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    context.fill();
    context.shadowColor = 'transparent';
    context.fillStyle = 'rgba(255,255,255,.82)';
    context.beginPath();
    context.ellipse(ball.x - 5, ball.y - 7, 4, 2.4, -.4, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function getShotVelocity() {
    if (!pointer) return { x: 0, y: 0 };
    const dx = ball.x - pointer.x;
    const dy = ball.y - pointer.y;
    return { x: dx * 7.1, y: dy * 7.1 };
  }

  function drawAim() {
    if (!aiming || !pointer) return;
    const velocity = getShotVelocity();
    context.strokeStyle = 'rgba(190, 237, 177, .86)';
    context.lineWidth = 3;
    context.setLineDash([6, 6]);
    context.beginPath();
    context.moveTo(ball.x, ball.y);
    context.lineTo(pointer.x, pointer.y);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = 'rgba(228, 248, 211, .94)';
    context.beginPath();
    context.arc(pointer.x, pointer.y, 6, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(139, 199, 144, .88)';
    context.lineWidth = 2;
    context.stroke();

    let x = ball.x;
    let y = ball.y;
    let vx = velocity.x;
    let vy = velocity.y;
    for (let i = 1; i <= 23; i++) {
      const dt = .075;
      vx *= .995;
      vy += 590 * dt;
      x += vx * dt;
      y += vy * dt;
      if (y > 562 || x < 20 || x > 940) break;
      const alpha = (1 - i / 27) * .76;
      context.fillStyle = `rgba(199, 239, 169, ${alpha})`;
      context.beginPath();
      context.arc(x, y, Math.max(1.7, 4.2 - i * .1), 0, Math.PI * 2);
      context.fill();
    }
  }

  function createBurst(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 55 + Math.random() * 190;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 45,
        life: .65 + Math.random() * .55,
        age: 0,
        size: 2 + Math.random() * 4,
        color,
      });
    }
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      context.globalAlpha = 1 - p.age / p.life;
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function collideWithBlock(block) {
    const angle = -(block.angle || 0);
    const cx = block.x + block.w / 2;
    const cy = block.y + block.h / 2;
    const dx = ball.x - cx;
    const dy = ball.y - cy;
    const localX = dx * Math.cos(angle) - dy * Math.sin(angle);
    const localY = dx * Math.sin(angle) + dy * Math.cos(angle);
    const halfW = block.w / 2;
    const halfH = block.h / 2;
    const nearestX = clamp(localX, -halfW, halfW);
    const nearestY = clamp(localY, -halfH, halfH);
    const nx = localX - nearestX;
    const ny = localY - nearestY;
    const distanceSq = nx * nx + ny * ny;
    if (distanceSq >= ball.r * ball.r) return;

    let normalX;
    let normalY;
    let penetration;
    const distance = Math.sqrt(distanceSq);
    if (distance > .001) {
      normalX = nx / distance;
      normalY = ny / distance;
      penetration = ball.r - distance;
    } else {
      const overlapX = halfW + ball.r - Math.abs(localX);
      const overlapY = halfH + ball.r - Math.abs(localY);
      if (overlapX < overlapY) {
        normalX = localX < 0 ? -1 : 1;
        normalY = 0;
        penetration = overlapX;
      } else {
        normalX = 0;
        normalY = localY < 0 ? -1 : 1;
        penetration = overlapY;
      }
    }

    const worldNormalX = normalX * Math.cos(-angle) - normalY * Math.sin(-angle);
    const worldNormalY = normalX * Math.sin(-angle) + normalY * Math.cos(-angle);
    ball.x += worldNormalX * penetration;
    ball.y += worldNormalY * penetration;
    const normalVelocity = ball.vx * worldNormalX + ball.vy * worldNormalY;
    if (normalVelocity < 0) {
      ball.vx -= 1.72 * normalVelocity * worldNormalX;
      ball.vy -= 1.72 * normalVelocity * worldNormalY;
      ball.vx *= .985;
      ball.vy *= .985;
    }
  }

  function resolveWorldBounds() {
    if (ball.x - ball.r < 5) {
      ball.x = 5 + ball.r;
      ball.vx = Math.abs(ball.vx) * .7;
    }
    if (ball.x + ball.r > WIDTH - 5) {
      ball.x = WIDTH - 5 - ball.r;
      ball.vx = -Math.abs(ball.vx) * .7;
    }
    if (ball.y + ball.r > 564) {
      ball.y = 564 - ball.r;
      if (ball.vy > 0) {
        ball.vy = -ball.vy * .48;
        ball.vx *= .88;
        if (Math.abs(ball.vy) < 70) ball.vy = 0;
      }
    }
    if (ball.y - ball.r < 4) {
      ball.y = ball.r + 4;
      ball.vy = Math.abs(ball.vy) * .65;
    }
  }

  function updatePhysics(dt) {
    if (!gameIsVisible || !ball.active || won) return;
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const step = dt / steps;
    for (let i = 0; i < steps; i++) {
      ball.vy += 590 * step;
      ball.vx *= Math.pow(.999, step * 60);
      ball.vy *= Math.pow(.999, step * 60);
      ball.x += ball.vx * step;
      ball.y += ball.vy * step;
      resolveWorldBounds();
      for (const block of level.blocks) collideWithBlock(block);

      if (!collected && Math.hypot(ball.x - level.star.x, ball.y - level.star.y) < ball.r + 19) {
        collected = true;
        objectiveText.textContent = 'Star collected! Now find the portal.';
        createBurst(level.star.x, level.star.y, '#f2bb54', 20);
      }

      if (collected && Math.hypot(ball.x - level.goal.x, ball.y - level.goal.y) < 32 + ball.r * .5) {
        winLevel();
        break;
      }
    }

    if (ball.y > HEIGHT + 80 || ball.x < -80 || ball.x > WIDTH + 80) {
      loadLevel(levelIndex);
      resultText.textContent = 'Try a different angle!';
      resultBanner.classList.add('is-visible');
      window.setTimeout(() => resultBanner.classList.remove('is-visible'), 1200);
      return;
    }

    if (Math.hypot(ball.vx, ball.vy) < 8 && ball.y + ball.r >= 563) {
      ball.vx = 0;
      ball.vy = 0;
      ball.active = false;
      ball.sleeping = true;
      if (!won) {
        objectiveText.textContent = collected ? 'Star collected! Reset and try the portal.' : `Missed the star — ${level.hint}`;
      }
    }
  }

  function winLevel() {
    won = true;
    ball.active = false;
    createBurst(level.goal.x, level.goal.y, '#b8e9a1', 34);
    resultText.textContent = levelIndex === levels.length - 1 ? 'A perfect little journey!' : 'Lovely shot!';
    resultBanner.classList.add('is-visible');
    objectiveText.textContent = `Star collected · ${shots} ${shots === 1 ? 'shot' : 'shots'}`;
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
    drawGoal(timestamp);
    drawCollectible(timestamp);
    for (const block of level.blocks) drawBlock(block);
    drawSlingshot();
    drawAim();
    updatePhysics(dt);
    drawParticles(dt);
    drawBall();
    animationId = window.requestAnimationFrame(drawFrame);
  }

  function start() {
    loadLevel(0);
    if (animationId) window.cancelAnimationFrame(animationId);
    animationId = 0;
  }

  start();
})();
