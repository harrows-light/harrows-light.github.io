// The hint candle's flame, drawn pixel by pixel at the game's own pixel size: a blue root, a dark hollow at the wick, a bright body, a red tip that wavers, light thrown around it, and smoke when it goes out.
const W = 60, H = 52, CX = 30, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], HOT = [[92, 38, 18], [146, 70, 26], [196, 112, 40], [226, 158, 66], [244, 202, 112], [252, 232, 168], [255, 248, 220]];
const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; c.id = 'flame'; const img = g.createImageData(W, H);
let on = false, n = 3, lit = 0, out = -9, last = 0;
const wob = (t, s) => Math.sin(t * 2.1 + s) * .5 + Math.sin(t * 5.3 + s * 2.7) * .3 + Math.sin(t * 11.7 + s * 5.1) * .2;
export const flame = { el: c, level(v) { n = v; }, light() { on = true; lit = performance.now() / 1000; }, snuff() { if (on) out = performance.now() / 1000; on = false; } };
function frame(now) {
  requestAnimationFrame(frame); const t = now / 1000; if (now - last < 70) return; last = now; if (!on && t - out > 2.6) { if (c.style.display !== 'none') c.style.display = 'none'; return; } c.style.display = '';
  const d = img.data; d.fill(0); const wy = Math.round(28 + 16.6 - n * 3.1 - 1.4), put = (x, y, [r, q, b], a = 255) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = r; d[i + 1] = q; d[i + 2] = b; d[i + 3] = a; };
  if (on) { const age = Math.min(1, (t - lit) / .45), flare = .25 + age * .75, tall = (10.4 + wob(t, 1) * 1.1) * flare, wide = 2.55 + wob(t, 4) * .16, lean = wob(t * .8, 9) * 1.5, power = (.86 + wob(t, 2) * .12) * Math.min(1, age * 1.5);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x + .5 - CX + .6, Y = wy - y - .5, r = Math.hypot(X, (Y - tall * .42) * .95), dith = (B[(y & 3) * 4 + (x & 3)] + .5) / 16; let a = Math.pow(Math.max(0, 1 - r / 23), 2.1) * .46 * power; a = Math.floor(a * 14 + dith) / 14; if (a > 0) put(x, y, [232, 148, 62], a * 255);
      const u = (Y + .9) / (tall + .9); if (u <= 0 || u >= 1) continue; const w = wide * 1.92 * Math.pow(u + .02, .52) * Math.pow(1 - u, .86), q = Math.abs(X - lean * u * u - Math.sin(t * 9 - u * 5) * .32 * u) / Math.max(w, .34); if (q >= 1) continue;
      let v = 6.7 * (1 - Math.pow(q, 2.2) * .62) * (1 - Math.pow(Math.max(0, u - .42) / .58, 1.7) * .66); if (u < .3) v -= (1 - q) * (.3 - u) * 11; v = Math.max(0, Math.min(6, Math.floor(v - .35 + dith * .7)));
      if (u < .17) { put(x, y, q > .45 ? [58, 92, 138] : [104, 84, 84], 200); continue; } put(x, y, HOT[v], v === 0 ? 190 : 255); }
    put(CX - 1, wy, [30, 18, 14]); put(CX - 1, wy - 1, [226, 110, 50]);
    for (let y = 1; y < 6 && n > .3; y++) for (let x = -2; x < 3; x++) if (B[(y & 3) * 4 + ((x + 8) & 3)] / 16 < .72 - y * .13) put(CX - 1 + x, wy + 1 + y, [250, 206, 130], 120 - y * 14);          // the wax glows just under it
  } else { const a = t - out; if (a < .5) put(CX - 1, wy, [214, 84, 40]); for (let i = 0; i < 34; i++) { const u = i / 34, born = a * 13 - i * .62; if (born < 0 || a * .42 + u * .5 > 1.02) continue; const x = CX - .5 + Math.sin(i * .42 - t * 3.2) * (.3 + u * 2.8), al = (1 - u) * (1 - a / 2.6) * 190; put(x, wy - i * .95, [142, 150, 150], al); if (u > .35) put(x + 1, wy - i * .95, [120, 128, 130], al * .5); } }
  g.putImageData(img, 0, 0);
}
requestAnimationFrame(frame);
