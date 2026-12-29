// Hovering spreads a halftone version of the photo from the pointer.
// Hovering for five seconds, or tapping six times, does something else.
const photo = document.getElementById('photo');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const HOLD = 5000;
const TAPS = 6;
let timers = [];
let taps = 0;
let lastTap = 0;
let busy = false;

const from = (e) => {
  const box = photo.getBoundingClientRect();
  photo.style.setProperty('--x', `${e.clientX - box.left}px`);
  photo.style.setProperty('--y', `${e.clientY - box.top}px`);
};
const stopWaiting = () => {
  timers.forEach(clearTimeout);
  timers = [];
  photo.classList.remove('shaking');
};

// Cut the photo into tiles and throw them outwards.
function explode() {
  const image = photo.querySelector('img');
  const box = photo.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.className = 'burst';
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  document.body.append(canvas);
  const draw = canvas.getContext('2d');
  draw.scale(scale, scale);
  const n = 12;
  const size = box.width / n;
  const cut = image.naturalWidth / n;
  const tiles = Array.from({ length: n * n }, (_, i) => {
    const col = i % n;
    const row = Math.floor(i / n);
    const angle = Math.atan2(row - n / 2 + 0.5, col - n / 2 + 0.5) + (Math.random() - 0.5) * 0.7;
    const speed = 160 + Math.random() * 620;
    return { col, row, x: box.left + col * size, y: box.top + row * size, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 160, turn: (Math.random() - 0.5) * 14 };
  });
  photo.classList.add('gone');
  const start = performance.now();
  return new Promise((done) => {
    const frame = (now) => {
      const t = Math.min((now - start) / 800, 1);
      const s = t * 0.8;
      draw.clearRect(0, 0, innerWidth, innerHeight);
      draw.globalAlpha = 1 - t ** 3;
      for (const p of tiles) {
        draw.save();
        draw.translate(p.x + p.vx * s + size / 2, p.y + p.vy * s + 700 * s * s + size / 2);
        draw.rotate(p.turn * s);
        draw.drawImage(image, p.col * cut, p.row * cut, cut, cut, -size / 2, -size / 2, size + 0.5, size + 0.5);
        draw.restore();
      }
      if (t < 1) requestAnimationFrame(frame);
      else { canvas.remove(); done(); }
    };
    requestAnimationFrame(frame);
  });
}

async function surprise() {
  if (busy) return;
  busy = true;
  taps = 0;
  stopWaiting();
  try {
    const game = import('/game.js');
    if (!calm.matches) await explode();
    await (await game).play();
  } catch (error) {
    console.error(error);
  } finally {
    photo.classList.remove('gone', 'on');
    busy = false;
  }
}

photo.addEventListener('pointerenter', (e) => {
  if (e.pointerType !== 'mouse' || busy) return;
  from(e);
  photo.classList.add('on');
  timers = [setTimeout(() => photo.classList.add('shaking'), HOLD - 1500), setTimeout(surprise, HOLD)];
});
photo.addEventListener('pointerleave', (e) => {
  if (e.pointerType !== 'mouse') return;
  from(e);
  stopWaiting();
  photo.classList.remove('on');
});
photo.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse' || busy) return;
  from(e);
  photo.classList.toggle('on');
  taps = e.timeStamp - lastTap < 1500 ? taps + 1 : 1;
  lastTap = e.timeStamp;
  if (taps >= TAPS) surprise();
});
