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

  canvas.addEventListener('pointerdown', startAim);
  canvas.addEventListener('pointermove', moveAim);
  canvas.addEventListener('pointerup', releaseAim);
  canvas.addEventListener('pointercancel', releaseAim);
  resetButton.addEventListener('click', () => loadLevel(levelIndex));
  nextButton.addEventListener('click', () => loadLevel((levelIndex + 1) % levels.length));
  window.addEventListener('resize', resizeCanvas);

  function drawBackground() {
    const sky = context.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#e8f2e3');
    sky.addColorStop(1, '#f3f5e8');
    context.fillStyle = sky;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    context.fillStyle = 'rgba(255,255,255,.42)';
    context.beginPath();
    context.ellipse(743, 102, 160, 46, -.06, 0, Math.PI * 2);
    context.ellipse(830, 124, 96, 38, .08, 0, Math.PI * 2);
    context.ellipse(690, 126, 67, 29, -.12, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = '#d7e8d0';
    context.beginPath();
    context.moveTo(0, 490);
    context.quadraticCurveTo(170, 390, 345, 486);
    context.quadraticCurveTo(510, 555, 690, 461);
    context.quadraticCurveTo(815, 406, 960, 474);
    context.lineTo(960, 600);
    context.lineTo(0, 600);
    context.closePath();
    context.fill();

    context.fillStyle = '#c9dfc4';
    context.beginPath();
    context.moveTo(0, 535);
    context.quadraticCurveTo(150, 475, 325, 534);
    context.quadraticCurveTo(525, 586, 729, 512);
    context.quadraticCurveTo(845, 469, 960, 523);
    context.lineTo(960, 600);
    context.lineTo(0, 600);
    context.closePath();
    context.fill();

    context.fillStyle = '#9fc89c';
    context.fillRect(0, 564, WIDTH, 36);
    context.fillStyle = '#7cad7e';
    context.fillRect(0, 564, WIDTH, 5);
    context.fillStyle = 'rgba(255,255,255,.35)';
    for (let x = 14; x < WIDTH; x += 38) {
      context.fillRect(x, 579 + (x % 3) * 3, 3, 2);
      context.fillRect(x + 13, 589 - (x % 4) * 2, 2, 2);
    }
  }

  function drawCloud(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = 'rgba(255,255,255,.44)';
    context.beginPath();
    context.arc(0, 5, 18, 0, Math.PI * 2);
    context.arc(22, -2, 25, 0, Math.PI * 2);
    context.arc(49, 6, 18, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawDecor() {
    drawCloud(165, 126, .72);
    drawCloud(630, 181, .53);
    context.fillStyle = 'rgba(255,255,255,.8)';
    for (const [x, y, r] of [[420, 116, 2], [574, 83, 2], [874, 201, 2], [259, 218, 1.5], [746, 253, 1.5]]) {
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
    for (let i = 0; i < 9; i++) {
      const x = 32 + i * 27;
      const y = 551 + (i % 3) * 5;
      context.strokeStyle = i % 2 ? '#80ae7b' : '#93bd88';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, y + 13);
      context.quadraticCurveTo(x + 2, y + 3, x - 5, y);
      context.moveTo(x + 1, y + 9);
      context.quadraticCurveTo(x + 9, y + 2, x + 7, y - 3);
      context.stroke();
    }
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
    context.strokeStyle = 'rgba(75,117,78,.75)';
    context.lineWidth = 3;
    context.setLineDash([6, 6]);
    context.beginPath();
    context.moveTo(ball.x, ball.y);
    context.lineTo(pointer.x, pointer.y);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = 'rgba(255,255,255,.88)';
    context.beginPath();
    context.arc(pointer.x, pointer.y, 6, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(75,117,78,.6)';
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
      const alpha = (1 - i / 27) * .72;
      context.fillStyle = `rgba(72,113,78,${alpha})`;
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
    if (!ball.active || won) return;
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
    drawDecor();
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
    resizeCanvas();
    loadLevel(0);
    if (animationId) window.cancelAnimationFrame(animationId);
    animationId = window.requestAnimationFrame(drawFrame);
  }

  start();
})();
