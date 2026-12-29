// Keep me in the air. Every bounce makes it faster. The best score stays in the
// visitor's own browser, so it's there on their next visit.
const BEST = 'bounce-best';
const recall = () => { try { return Number(localStorage.getItem(BEST)) || 0; } catch { return 0; } };
const remember = (n) => { try { localStorage.setItem(BEST, n); } catch { /* private window */ } };

function windowMarkup() {
  const dialog = document.createElement('dialog');
  dialog.className = 'game';
  dialog.setAttribute('aria-label', 'Keep it up, a small game');
  dialog.innerHTML = `
    <header><button type="button" class="back">← Back</button><span class="score" aria-live="polite">0</span><span class="best"></span></header>
    <div class="field"><canvas aria-hidden="true"></canvas>
      <div class="menu"><img src="/assets/avatar.webp" width="72" height="72" alt="">
        <button type="button" class="start">Play</button></div></div>`;
  return dialog;
}

export function play() {
  const dialog = windowMarkup();
  document.body.append(dialog);
  const $ = (s) => dialog.querySelector(s);
  const canvas = $('canvas');
  const draw = canvas.getContext('2d');
  const menu = $('.menu');
  const face = $('.menu img');
  const keys = new Set();
  const paddle = { x: 0, w: 96, h: 10 };
  const ball = { x: 0, y: 0, vx: 0, vy: 0, r: 28, turn: 0 };
  let w = 0, h = 0, score = 0, best = recall(), running = false, last = 0, frameId = 0;

  const showBest = () => { $('.best').textContent = best ? `best ${best}` : ''; };
  const floor = () => h - 36;
  const clampPaddle = () => { paddle.x = Math.max(paddle.w / 2, Math.min(w - paddle.w / 2, paddle.x)); };

  // Down to just over half its width by the 45th bounce.
  const sizePaddle = () => { paddle.w = Math.max(80, Math.min(110, w * 0.26)) * Math.max(0.55, 1 - score * 0.01); };

  function resize() {
    const box = $('.field').getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    const ratio = w ? box.width / w : 0;
    w = box.width; h = box.height;
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    draw.setTransform(scale, 0, 0, scale, 0, 0);
    sizePaddle();
    paddle.x = ratio ? paddle.x * ratio : w / 2;
    clampPaddle();
    ball.x = Math.max(ball.r, Math.min(w - ball.r, ball.x));
    ball.y = Math.min(ball.y, floor() - ball.r);
    paint();
  }

  function start() {
    score = 0;
    $('.score').textContent = '0';
    sizePaddle();
    menu.hidden = true;
    Object.assign(ball, { x: w / 2, y: h * 0.25, vx: (Math.random() < 0.5 ? -1 : 1) * 130, vy: 240, turn: 0 });
    running = true;
    last = performance.now();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(frame);
  }

  function end() {
    running = false;
    if (score > best) { best = score; remember(best); }
    showBest();
    $('.start').textContent = 'Play again';
    menu.hidden = false;
    $('.start').focus({ preventScroll: true });
  }

  function step(dt) {
    const push = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
    if (push) { paddle.x += push * Math.max(520, Math.abs(ball.vx) * 1.4) * dt; clampPaddle(); }
    const before = ball.y;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.turn += ball.vx * dt * 0.012;
    if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
    if (ball.x > w - ball.r) { ball.x = w - ball.r; ball.vx = -Math.abs(ball.vx); }
    if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); }
    const line = floor() - ball.r;
    if (ball.vy > 0 && before <= line && ball.y >= line && Math.abs(ball.x - paddle.x) < paddle.w / 2 + ball.r * 0.6) {
      score += 1;
      $('.score').textContent = score;
      sizePaddle();
      const speed = 280 + score * 26;
      const lean = Math.max(-1, Math.min(1, (ball.x - paddle.x) / (paddle.w / 2))) * 0.95;
      const angle = lean * 0.8 + (Math.random() - 0.5) * 0.12;
      ball.y = line;
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.cos(angle) * speed;
    }
    if (ball.y > h + ball.r) end();
  }

  function paint() {
    draw.clearRect(0, 0, w, h);
    draw.fillStyle = '#d18f52';
    draw.beginPath();
    draw.roundRect(paddle.x - paddle.w / 2, floor(), paddle.w, paddle.h, 5);
    draw.fill();
    if (!running) return;
    draw.save();
    draw.translate(ball.x, ball.y);
    draw.rotate(ball.turn);
    draw.beginPath();
    draw.arc(0, 0, ball.r, 0, Math.PI * 2);
    draw.clip();
    if (face.complete) draw.drawImage(face, -ball.r, -ball.r, ball.r * 2, ball.r * 2);
    draw.restore();
  }

  function frame(now) {
    // Small fixed slices, so a slow frame can't carry the ball through the paddle.
    let left = Math.min((now - last) / 1000, 0.05);
    last = now;
    while (left > 0 && running) { const dt = Math.min(left, 1 / 120); step(dt); left -= dt; }
    paint();
    if (running) frameId = requestAnimationFrame(frame);
  }

  return new Promise((done) => {
    const follow = (e) => { paddle.x = e.clientX - canvas.getBoundingClientRect().left; clampPaddle(); if (!running) paint(); };
    const down = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(k)) { if (running) e.preventDefault(); keys.add(k); } };
    const up = (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const blur = () => keys.clear();
    const visible = () => { last = performance.now(); };
    const goBack = () => dialog.close();
    const watcher = new ResizeObserver(resize);

    $('.field').addEventListener('pointermove', follow);
    $('.field').addEventListener('pointerdown', follow);
    dialog.addEventListener('keydown', down);
    dialog.addEventListener('keyup', up);
    addEventListener('blur', blur);
    addEventListener('popstate', goBack);
    document.addEventListener('visibilitychange', visible);
    $('.start').addEventListener('click', start);
    $('.back').addEventListener('click', goBack);
    dialog.addEventListener('click', (e) => { if (e.target === dialog && !running) goBack(); });

    dialog.addEventListener('close', () => {
      running = false;
      cancelAnimationFrame(frameId);
      watcher.disconnect();
      removeEventListener('blur', blur);
      removeEventListener('popstate', goBack);
      document.removeEventListener('visibilitychange', visible);
      dialog.remove();
      if (history.state?.game) history.back();
      done();
    }, { once: true });

    // So the back button or swipe on a phone closes the game, not the site.
    history.pushState({ game: true }, '');
    showBest();
    dialog.showModal();
    resize();
    watcher.observe($('.field'));
    $('.start').focus({ preventScroll: true });
  });
}
