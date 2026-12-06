// The lantern burning after the lamp is smashed: the oil in the lamp room goes up, flames stand out of the broken glazing, and smoke rolls off downwind.
// Painted, not modeled: a few flame and smoke cards that always face you, made once from small pixel drawings.
import * as T from 'three';
const card = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); draw(g, w, h); const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; return t; };
const hash = (i) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
// a tongue of flame: white-yellow at the root, orange, then dull red at the ragged tip
const FLAME = card(12, 24, (g, w, h) => { for (let y = 0; y < h; y++) { const u = 1 - y / h, half = (w / 2) * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** .7 * (y > h * .8 ? 1 : 1); for (let x = 0; x < w; x++) { const d = Math.abs(x + .5 - w / 2) / Math.max(.6, half); if (d > 1) continue; const k = (1 - d) * (.4 + .6 * (1 - u)); g.fillStyle = k > .62 ? '#fff2c0' : k > .40 ? '#ffc35a' : k > .22 ? '#f07a22' : '#a3301a'; if (u > .82 && (x + y) % 2) continue; g.fillRect(x, y, 1, 1); } } });
const SMOKE = card(16, 16, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x + .5 - 8, y + .5 - 8) / 8 + (hash(x * 31 + y) - .5) * .3; if (d < 1) { g.fillStyle = `rgba(${18 + (y < 6 ? 10 : 0)},${16 + (y < 6 ? 8 : 0)},${16},${(1 - d) * .9})`; g.fillRect(x, y, 1, 1); } } });
const GLOW = card(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,170,70,.9)'); r.addColorStop(.4, 'rgba(230,100,30,.35)'); r.addColorStop(1, 'rgba(120,40,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
let group = null; const flames = [], smoke = [];
function build(scene) { group = new T.Group(); scene.add(group);
  const add = (tex, blend, op) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: blend, fog: false, opacity: op })); group.add(s); return s; };
  const glow = add(GLOW, T.AdditiveBlending, .9); glow.scale.set(60, 60, 1); glow.userData.glow = 1;
  for (let i = 0; i < 22; i++) { const s = add(FLAME, T.AdditiveBlending, 1); s.userData = { a: hash(i) * 6.28, r: 3.5 + hash(i + 9) * 3.5, h: 10 + hash(i + 3) * 14, ph: hash(i + 5) * 9 }; flames.push(s); }
  for (let i = 0; i < 26; i++) { const s = add(SMOKE, T.NormalBlending, .8); s.userData = { off: i / 26, x: (hash(i + 2) - .5) * 6 }; smoke.push(s); } }
// on: how far it has taken, 0 to 1. at: the lantern's middle, in the world. wind: which way the smoke goes
export function tick(scene, t, on, at, scale = 1, wind = new T.Vector3(1, 0, .3)) {
  if (!on) { if (group) group.visible = false; return; } if (!group) build(scene); group.visible = true; group.position.copy(at); group.scale.setScalar(scale);
  for (const s of group.children) if (s.userData.glow) { const k = 70 + 16 * Math.sin(t * 7) + 9 * Math.sin(t * 13.1); s.scale.set(k * on, k * on, 1); s.position.set(0, 4, 0); }
  for (const s of flames) { const u = s.userData, f = .6 + .4 * Math.sin(t * (5 + u.ph) + u.ph) * Math.sin(t * 3.3 + u.a), hgt = u.h * on * (.7 + .5 * f); s.position.set(Math.cos(u.a + t * .3) * u.r, hgt / 2 - 3 + (u.ph > 5 ? 6 : 0), Math.sin(u.a + t * .3) * u.r);          /* out of the broken glazing all round, and up over the roof */ s.scale.set(hgt * .45, hgt, 1); }
  for (const s of smoke) { const u = s.userData, q = (t * .07 + u.off) % 1, big = 6 + q * 46; s.position.set(u.x + wind.x * q * 150, 10 + q * 110, wind.z * q * 150); s.scale.set(big, big, 1); s.material.opacity = on * .75 * Math.min(1, Math.max(0, q - .06) * 5) * (1 - q); }
}
