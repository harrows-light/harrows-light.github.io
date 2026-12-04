// The placeholder title scene: a dark lighthouse in the rain. Replaced by the real game later.
const c = document.getElementById('c'), g = c.getContext('2d'), W = 960, H = 540, SEA = 400;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const back = document.createElement('canvas'); back.width = W; back.height = H;
{ // everything that never moves
  const b = back.getContext('2d'), px = (x, y, w, h, f) => { b.fillStyle = f; b.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const sky = ['#0b1216', '#0e171b', '#121d21', '#172429', '#1c2b30', '#223338'];
  for (let y = 0; y < SEA; y += 2) for (let x = 0; x < W; x += 2) { // dithered bands of cloud
    const v = y / SEA * 4.4 + Math.sin(x * .009 + y * .031) * .5 + Math.sin(x * .021 - y * .017) * .3 + rnd() * .8; px(x, y, 2, 2, sky[Math.max(0, Math.min(5, v | 0))]);
  }
  for (let y = SEA; y < H; y += 2) for (let x = 0; x < W; x += 2) px(x, y, 2, 2, ['#1b2b30', '#152328', '#101b20', '#0b1418'][Math.min(3, ((y - SEA) / 40 + rnd() * .9) | 0)]);
  const top = (x) => { const d = (x - 640) / 250; return d < -1 || d > 1 ? SEA + 9 : SEA + 8 - 74 * Math.pow(1 - d * d, .7) + Math.sin(x * .13) * 3 + Math.sin(x * .31) * 2; };
  for (let x = 380; x < 900; x += 2) for (let y = Math.round(top(x) / 2) * 2; y < SEA + 8; y += 2) px(x, y, 2, 2, y - top(x) < 4 ? '#26363a' : rnd() < .16 ? '#18252a' : '#0d1519');
  const tx = 610, base = top(tx) + 6, tall = 150;
  for (let y = 0; y < tall; y += 2) { const w = 17 - y / tall * 6; for (let x = -w; x < w; x += 2) px(tx + x, base - y, 2, 2, x < -w + 5 ? '#34464a' : rnd() < .12 ? '#1a272c' : '#121c20'); }
  px(tx - 16, base - tall - 2, 32, 4, '#2c3c40'); px(tx - 9, base - tall - 22, 18, 20, '#0a1013');
  for (const x of [-9, -3, 3, 8]) px(tx + x, base - tall - 22, 1, 20, '#34464a');
  for (let i = 0; i < 6; i++) px(tx - 12 + i * 2, base - tall - 24 - i * 2, 24 - i * 4, 2, '#1d2b30');
  px(tx - 2, base - 60, 4, 8, '#070b0d'); px(tx - 2, base - 106, 4, 7, '#070b0d');
}
const rain = Array.from({ length: 260 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 7 + Math.random() * 6 }));
function draw(t) {
  g.drawImage(back, 0, 0);
  for (let i = 0; i < 70; i++) { // swell
    const y = SEA + 10 + (i * 37 % 128), x = (i * 211 + t * .006 * (1 + i % 3)) % (W + 80) - 80, w = 14 + (i * 13) % 40;
    g.fillStyle = `rgba(110,140,142,${.06 + .07 * Math.sin(t * .0011 + i)})`; g.fillRect(x | 0, y, w, 2);
  }
  g.fillStyle = 'rgba(160,185,185,.16)';
  for (const d of rain) { g.fillRect(d.x | 0, d.y | 0, 1, 9); d.y += d.v; d.x -= d.v * .12; if (d.y > H) { d.y = -10; d.x = Math.random() * (W + 60); } }
  if (!still) requestAnimationFrame(draw);
}
draw(0);
