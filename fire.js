// The lantern burning after the lamp goes over: the oil in the lamp room is afire, so every pane of the lantern is full of flame,
// tongues of fire stand out of the broken glazing and lick up over the dome, and a great column of oily smoke rolls off downwind, lit orange from under by the fire and going grey-brown as it climbs, with sparks streaming up in it (Dallin's reference: a house fire at night).
// Painted, not modeled: a live heat field (the way pixel fire is done) and hand-shaded billows of smoke, on cards that face you.
import * as T from 'three';
const hash = (i) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i, j) => hash(i * 57 + j * 131); return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v; };
const tex = (c) => { const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; return t; };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// the ramp of a fire: soot red at the ragged tips, red, orange, yellow, and pale yellow in the hottest roots
const RAMP = ['#5e1a0c', '#922d12', '#c4481a', '#e8731f', '#f6a12f', '#fccf55', '#fff0a6'];
// the room seen through the glazing: each pane a sheet of firelight, flaring and dimming on its own, between the dark iron astragals
const ROOM = (() => { const W = 192, H = 48, c = canvas(W, H), g = c.getContext('2d'), t = tex(c); return { t, step(on, time) { g.clearRect(0, 0, W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const yy = y % 24; if (x % 16 === 0 || yy === 0 || y === H - 1) continue; const pane = Math.floor(x / 16) * 3 + (y < 24 ? 0 : 1), v = y / H, yp = yy / 24, k = on * (.25 + .3 * vn(pane * 1.7, time * 2.2)) + (vn(x * .45, y * .35 + time * 7) + .5 * vn(x * .9 + 9, y * .7 + time * 11) - .75) * 1.1 + yp * .75 - .35;          /* close to, every pane is full of flame: tongues rising (the canvas runs top to bottom) and smoke-dark at the tops */ if (k < .3) { g.fillStyle = k < .1 ? '#1e0b06' : '#3a1309'; g.fillRect(x, y, 1, 1); continue; } g.fillStyle = RAMP[Math.max(0, Math.min(6, Math.floor((k - .3) / .8 * 7)))]; g.fillRect(x, y, 1, 1); } t.needsUpdate = true; } }; })();
// the fire over the lantern, the way a house fire looks at night: big rounded licks of flame rolling up out of the roof and the broken panes, hottest at the root.
// Painted each frame from rising noise (no streaks): heat is a shape that narrows as it climbs, broken up by noise that slides upward, cut into the ramp's bands
export function blaze(W, H, seed) { const c = canvas(W, H), g = c.getContext('2d'), t = tex(c), fb = (x, y) => vn(x, y) * .6 + vn(x * 2.1 + 7, y * 2.1) * .28 + vn(x * 4.3, y * 4.3 + 3) * .12;
  return { t, step(on, time, lean = 0) { g.clearRect(0, 0, W, H); for (let y = 0; y < H; y++) { const v = 1 - (y + .5) / H; for (let x = 0; x < W; x++) { const u = ((x + .5) / W - .5) * 2 - lean * v * v, wd = 1 - .62 * v, sh = 1 - Math.abs(u) / wd; if (sh <= 0) continue;
    const n = fb(u * 2.2 + seed, v * 3.2 - time * 2.6 + seed), tall = .35 + .65 * Math.pow(vn(u * 3.4 + seed * 3, time * .9 + seed), 1.5), h = on * (sh * 1.05 + (n - .5) * 1.25) - v * .78 / tall + .08;          /* many tongues side by side, each its own height, rising and falling on its own: never one candle flame (Dallin) */ if (h < .12) continue; g.fillStyle = RAMP[Math.min(6, Math.floor((h - .12) / .7 * 7))]; g.fillRect(x, y, 1, 1); } } t.needsUpdate = true; } }; }
const CROWNS = [blaze(48, 36, 1.7), blaze(36, 30, 9.1), blaze(36, 30, 13.4)], LICK = blaze(18, 26, 5.3);
// a billow of oily smoke, shaded by hand: lumpy round masses; low down, lit amber from under by the fire; higher, grey-brown in the dark
function billow(n, seed) { const S = 32, c = canvas(S, S), g = c.getContext('2d'); const lumps = Array.from({ length: 6 }, (_, i) => [S / 2 + (hash(seed + i) - .5) * 14, S / 2 + (hash(seed + i + 9) - .5) * 10, 6 + hash(seed + i + 4) * 6]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let best = 9, ly = 0; for (const [cx, cy, r] of lumps) { const d = Math.hypot(x + .5 - cx, y + .5 - cy) / r; if (d < best) { best = d; ly = (y + .5 - cy) / r; } } const rag = (vn(x * .35 + seed, y * .35) - .5) * .35; if (best + rag > 1) continue;
    const under = ly > .35 ? 2 : ly > -.2 ? 1 : 0, top = ly < -.55 && best < .8;
    g.fillStyle = n === 0 ? ['#4a2a18', '#7a4020', '#b0602a'][under] : ['#2a2420', '#352d27', '#433930'][under]; if (top) g.fillStyle = n === 0 ? '#5e3a22' : '#3e3631'; g.fillRect(x, y, 1, 1); }
  return tex(c); }
const SMOKE = [billow(0, 3), billow(0, 17), billow(1, 31), billow(1, 47)];
let group = null, room = null, sparks = null; const tongues = [], puffs = [];
function build(scene) { group = new T.Group(); scene.add(group);
  // the fire in the room, on a drum over the glazing, its own bars matching the twelve astragals
  room = new T.Mesh(new T.CylinderGeometry(7.75, 7.75, 9.2, 48, 1, true), new T.MeshBasicMaterial({ map: ROOM.t, transparent: true, alphaTest: .5, side: T.DoubleSide, fog: false })); room.position.set(0, 5.4, 0); group.add(room); room.userData.drum = 1;
  
  // the crown of fire rolling up out of the roof, and licks pouring out of the tops of the broken panes all round and curling up the outside
  CROWNS.forEach((c, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: c.t, transparent: true, alphaTest: .5, depthWrite: false, fog: false })); s.center.set(.5, 0); s.userData = { crown: 1, i }; group.add(s); tongues.push(s); });
  for (let i = 0; i < 7; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: LICK.t, transparent: true, alphaTest: .5, depthWrite: false, fog: false })); s.center.set(.5, 0); s.userData = { a: i / 7 * Math.PI * 2 + hash(i) * .6, k: .75 + hash(i + 3) * .5, ph: hash(i + 7) * 6 }; group.add(s); tongues.push(s); }
  // sparks: single hot pixels streaming up in the draught and blown off downwind
  { const n = 60, p = new Float32Array(n * 3); sparks = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(p, 3)), new T.PointsMaterial({ color: 0xffc35a, size: 1, sizeAttenuation: false, fog: false })); sparks.userData.s = Array.from({ length: n }, (_, i) => [hash(i * 3.1), hash(i * 7.7), hash(i * 1.3)]); group.add(sparks); }
  for (let i = 0; i < 46; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: SMOKE[i % 4], transparent: true, alphaTest: .5, depthWrite: false, fog: false })); s.userData = { off: i / 46, x: (hash(i + 2) - .5) * 5, z: (hash(i + 5) - .5) * 5, spin: (hash(i + 11) - .5) * .6 }; s.renderOrder = -1; group.add(s); puffs.push(s); } }
let stepT = 0;
// on: how far it has taken, 0 to 1. at: the lantern's floor, in the world. wind: which way the smoke goes
export function tick(scene, t, on, at, scale = 1, wind = new T.Vector3(1, 0, .3)) {
  if (!on) { if (group) group.visible = false; return; } if (!group) build(scene); group.visible = true; room.visible = on > .35; group.position.copy(at);          /* a fire only on the floor doesn't fill the panes yet */ group.scale.setScalar(scale);
  if (t > stepT) { stepT = t + 1 / 14; ROOM.step(Math.min(1, on * 1.4), t); CROWNS.forEach((c, i) => c.step(on, t * (1 + i * .13), .2 + Math.sin(t * .7 + i) * .15)); LICK.step(on, t * 1.3, .15); }
  
  for (const s of tongues) { const u = s.userData; if (u.crown) { const k = Math.max(0, Math.min(1, (on - .45) / .55)); const off = [[0, 0], [-4.5, 2], [4.5, -2]][u.i]; s.position.set(off[0] + wind.x * .6, 8.2 + (u.i ? -.8 : 0), off[1] + wind.z * .6); s.scale.set((u.i ? 13 : 20) * k, (u.i ? 11 : 15) * k, 1); continue; }          /* the fire starts on the floor inside: only once it has the room does it come out through the roof */ const f = .85 + .2 * Math.sin(t * 5 + u.ph) * Math.sin(t * 3.1 + u.ph * 2); s.position.set(Math.sin(u.a) * 8, 6.8, Math.cos(u.a) * 8); const k = Math.max(0, Math.min(1, (on - .3) / .5)); s.scale.set(6.5 * u.k * k, 11 * u.k * f * k, 1); }
  { const a = sparks.geometry.attributes.position; sparks.userData.s.forEach(([h0, h1, h2], i) => { const q = (t * (.25 + h2 * .3) + h0) % 1; a.setXYZ(i, (h1 - .5) * 10 + wind.x * q * 60 + Math.sin(t * 3 + i) * 1.5, 12 + q * 55, (h2 - .5) * 10 + wind.z * q * 60); }); a.needsUpdate = true; sparks.visible = on > .3; }
  // the smoke: rolling up off the dome, swelling, then laid over by the gale; the lowest of it lit by the fire
  for (const s of puffs) { const u = s.userData, q = (t * .085 + u.off) % 1, rise = Math.pow(q, .75), big = (7 + q * 44) * (.8 + .4 * vn(u.off * 9, t * .3)); s.position.set(u.x * (1 + q * 3) + wind.x * q * q * 130, 12 + rise * 70, u.z * (1 + q * 3) + wind.z * q * q * 130); s.scale.set(big * on, big * on * .85, 1); s.material.map = SMOKE[(q < .3 ? 0 : 2) + (puffs.indexOf(s) % 2)]; s.material.rotation = u.spin * q; s.visible = q > .02 && q < .97; }
}
