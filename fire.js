// The lantern burning after the lamp is smashed: the oil in the lamp room goes up, flames stand out of the broken glazing, and smoke rolls off downwind.
// Painted, not modeled: a few flame and smoke cards that always face you, made once from small pixel drawings.
import * as T from 'three';
const card = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); draw(g, w, h); const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; return t; };
const hash = (i) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
// a tongue of flame: white-yellow at the root, orange, then dull red at the ragged tip
const FLAME = card(12, 24, (g, w, h) => { for (let y = 0; y < h; y++) { const u = 1 - y / h, half = (w / 2) * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** .7 * (y > h * .8 ? 1 : 1); for (let x = 0; x < w; x++) { const d = Math.abs(x + .5 - w / 2) / Math.max(.6, half); if (d > 1) continue; const k = (1 - d) * (.4 + .6 * (1 - u)); g.fillStyle = k > .62 ? '#fff2c0' : k > .40 ? '#ffc35a' : k > .22 ? '#f07a22' : '#a3301a'; if (u > .82 && (x + y) % 2) continue; g.fillRect(x, y, 1, 1); } } });
const SMOKE = card(16, 16, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x + .5 - 8, y + .5 - 8) / 8 + (hash(x * 31 + y) - .5) * .3; if (d < 1) { g.fillStyle = `rgba(${18 + (y < 6 ? 10 : 0)},${16 + (y < 6 ? 8 : 0)},${16},${(1 - d) * .9})`; g.fillRect(x, y, 1, 1); } } });
const GLOW = card(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,170,70,.9)'); r.addColorStop(.4, 'rgba(230,100,30,.35)'); r.addColorStop(1, 'rgba(120,40,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
/* the flames: a live heat field, the way pixel fire is done. The bottom rows burn hot and flicker; heat rises a row at a time, losing a little and drifting with the wind,
   and maps onto a short ramp: soot red at the ragged tips, red, orange, yellow, and a pale yellow in the roots. Hard edges, no added light. */
const FW = 44, FH = 64, heat = new Float32Array(FW * FH), RAMP = ['#7a2410', '#b5401a', '#de6a1e', '#f29429', '#f9b93d', '#fdd863', '#fff0a6'], fc = Object.assign(document.createElement('canvas'), { width: FW, height: FH }), fg = fc.getContext('2d'), FIRE = new T.CanvasTexture(fc);
FIRE.magFilter = FIRE.minFilter = T.NearestFilter; FIRE.generateMipmaps = false; FIRE.colorSpace = T.SRGBColorSpace; let stepT = 0;
const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i, j) => hash(i * 57 + j * 131); return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v; };
function burn(on, t) { const sway = Math.sin(t * .9) * .6 + Math.sin(t * 2.3) * .3;
  for (let x = 0; x < FW; x++) { const u = (x - FW / 2 + .5) / (FW / 2), bell = Math.max(0, 1 - u * u * 1.15); heat[(FH - 1) * FW + x] = heat[(FH - 2) * FW + x] = on * (.55 + 1.05 * bell) * (.75 + .25 * vn(x * .35, t * 4)) * (Math.random() < .92 ? 1 : .6); }
  for (let y = 0; y < FH - 2; y++) for (let x = 0; x < FW; x++) { const r = Math.random(), sx = Math.min(FW - 1, Math.max(0, x + (r < .25 ? -1 : r > .75 ? 1 : 0) + (Math.random() < Math.abs(sway) * .3 ? Math.sign(sway) : 0))), cool = .006 + .05 * Math.pow(vn(x * .28, (y + t * 26) * .16), 2.2) + Math.random() * .012; heat[y * FW + x] = Math.max(0, heat[(y + 1) * FW + sx] - cool); }          /* cooling that rises with the flames carves them into tongues */
  fg.clearRect(0, 0, FW, FH); for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const h = heat[y * FW + x]; if (h < .2) continue; fg.fillStyle = RAMP[Math.min(6, Math.floor((h - .2) / .75 * 7))]; fg.fillRect(x, y, 1, 1); }
  FIRE.needsUpdate = true; }
let group = null; const flames = [], smoke = [];
function build(scene) { group = new T.Group(); scene.add(group);
  const add = (tex, blend, op) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: blend, fog: false, opacity: op, alphaTest: blend === T.NormalBlending && tex === FLAME ? .5 : 0 })); group.add(s); return s; };
  const glow = add(GLOW, T.AdditiveBlending, .45); glow.scale.set(60, 60, 1); glow.userData.glow = 1;
  { const s = new T.Sprite(new T.SpriteMaterial({ map: FIRE, transparent: true, alphaTest: .5, depthWrite: false, fog: false })); s.center.set(.5, 0); group.add(s); flames.push(s); }
  for (let i = 0; i < 26; i++) { const s = add(SMOKE, T.NormalBlending, .8); s.userData = { off: i / 26, x: (hash(i + 2) - .5) * 6 }; smoke.push(s); } }
// on: how far it has taken, 0 to 1. at: the lantern's middle, in the world. wind: which way the smoke goes
export function tick(scene, t, on, at, scale = 1, wind = new T.Vector3(1, 0, .3)) {
  if (!on) { if (group) group.visible = false; return; } if (!group) build(scene); group.visible = true; group.position.copy(at); group.scale.setScalar(scale);
  for (const s of group.children) if (s.userData.glow) { const k = 70 + 16 * Math.sin(t * 7) + 9 * Math.sin(t * 13.1); s.scale.set(k * on, k * on, 1); s.position.set(0, 4, 0); }
  if (t > stepT) { stepT = t + 1 / 18; burn(on, t); } for (const s of flames) { s.position.set(0, -1, 0); s.scale.set(30, 48, 1); }          // the fire stands in the broken lantern and climbs over its roof
  for (const s of smoke) { const u = s.userData, q = (t * .07 + u.off) % 1, big = 6 + q * 46; s.position.set(u.x + wind.x * q * 150, 10 + q * 110, wind.z * q * 150); s.scale.set(big, big, 1); s.material.opacity = on * .75 * Math.min(1, Math.max(0, q - .06) * 5) * (1 - q); }
}
