// The creature, as one detailed model that every picture of it is drawn from (Dallin, Dec 6): the body of a ray made into a man,
// tall and slim, with unnaturally long limbs and fingers, with ray's skin (slate above, pale below, pale spots), a fold of skin from forearm to flank, long webbed hands with black hooked claws,
// and the head from his picture: a round hairless dome too big for the neck, large black eyes sunk in rings of folded skin, two short fins where ears would be,
// heavy dark lips, and row on row of fine teeth curving inward.
// Sculpted as a signed distance field (bones and muscles blended into one skin), meshed finely near the surface. Meters; it stands 3 m (10 ft) at full height.
// makeCreature({ pose, mouth, look }) gives a Group. look: 'skin' (lit by the scene's lights), 'shadow' (black, with a wet rim of light, for backlit scenes), or a material.
import * as T from 'three';
import { common } from './shaders.js?v=fc8ab2b74b';

const HEAD_JAW = [0, -.045, -.1], FINGERS = ['a', 'b', 'c', 'd'];
// ---- the skeleton: each joint hangs off its parent; turning a joint turns everything below it ----
const BONES = [
  ['pelvis', null, [0, 1.64, 0]], ['waist', 'pelvis', [0, .27, 0]], ['chest', 'waist', [0, .28, 0]], ['neck', 'chest', [0, .4, 0]], ['head', 'neck', [0, .2, .05]],
  ['shL', 'chest', [.38, .32, -.04]], ['elL', 'shL', [0, -.74, 0]], ['wrL', 'elL', [0, -.82, 0]], ['haL', 'wrL', [0, -.13, 0]],
  ['shR', 'chest', [-.38, .32, -.04]], ['elR', 'shR', [0, -.74, 0]], ['wrR', 'elR', [0, -.82, 0]], ['haR', 'wrR', [0, -.13, 0]],
  ['hipL', 'pelvis', [.15, -.06, 0]], ['knL', 'hipL', [0, -.76, 0]], ['anL', 'knL', [0, -.74, 0]], ['toL', 'anL', [0, -.07, .24]],
  ['hipR', 'pelvis', [-.15, -.06, 0]], ['knR', 'hipR', [0, -.76, 0]], ['anR', 'knR', [0, -.74, 0]], ['toR', 'anR', [0, -.07, .24]],
  // for the rig: the hinge of the jaw, the ribs (they swell as it breathes), and the three rows of knuckles
  ['jaw', 'head', HEAD_JAW], ['ribs', 'chest', [0, .08, .03]],
  // each hand: four fingers (a nearest the thumb ... d the least) of three joints, and a thumb of two
  ...['L', 'R'].flatMap((s) => { const sg = s === 'L' ? 1 : -1; return [...FINGERS.flatMap((f, i) => [['f1' + f + s, 'wr' + s, [sg * (i - 1.5) * .032, -.13, 0]], ['f2' + f + s, 'f1' + f + s, [0, -.17, 0]], ['f3' + f + s, 'f2' + f + s, [0, -.14, 0]]]), ['t1' + s, 'wr' + s, [sg * .05, -.04, .02]], ['t2' + s, 't1' + s, [0, -.12, 0]]]; })];
export const FAN = (i, sg) => (i - 1.5) * .17 * sg / Math.PI * 180;          // how far each finger lies from straight down the hand, in degrees
// poses: degrees about x (forward is +), y, z (out from the body is + on the left, - on the right), per joint; curl: how far the fingers hook
export const POSES = {
  stand: { r: { pelvis: [8, 0, 0], chest: [14, 0, 0], neck: [2, 0, 0], head: [-18, 0, 0], shL: [-18, 0, 9], shR: [-18, 0, -9], elL: [-28, 0, 0], elR: [-28, 0, 0], wrL: [0, 0, -6], wrR: [0, 0, 6], hipL: [-22, 0, 3], hipR: [-22, 0, -3], knL: [32, 0, 0], knR: [32, 0, 0], anL: [-12, 0, 0], anR: [-12, 0, 0] }, curl: .55, mouth: .3 },
  // up on the gallery rail, the head bowed to glare down at you, both arms flung up and out, jaws wide: the rage
  rage: { r: { pelvis: [4, 0, 0], chest: [10, 0, 0], neck: [14, 0, 0], head: [12, 0, 0], shL: [-12, 0, 132], shR: [-12, 0, -132], elL: [-12, 0, 28], elR: [-12, 0, -28], wrL: [-10, 0, 10], wrR: [-10, 0, -10], hipL: [-12, 0, 8], hipR: [-12, 0, -8], knL: [20, 0, 0], knR: [20, 0, 0], anL: [-8, 0, 0], anR: [-8, 0, 0] }, curl: .2, mouth: 1 },
  // walking: two strides, swapped like stop-motion
  walk1: { r: { pelvis: [6, 0, 0], chest: [10, 0, 0], neck: [4, 0, 0], head: [-12, 0, 0], shL: [-28, 0, 8], shR: [22, 0, -8], elL: [-25, 0, 0], elR: [-15, 0, 0], hipL: [-38, 0, 3], hipR: [16, 0, -3], knL: [18, 0, 0], knR: [42, 0, 0], anL: [-6, 0, 0], anR: [12, 0, 0] }, curl: .5, mouth: .25 },
  walk2: { r: { pelvis: [6, 0, 0], chest: [10, 0, 0], neck: [4, 0, 0], head: [-12, 0, 0], shL: [22, 0, 8], shR: [-28, 0, -8], elL: [-15, 0, 0], elR: [-25, 0, 0], hipL: [16, 0, 3], hipR: [-38, 0, -3], knL: [42, 0, 0], knR: [18, 0, 0], anL: [12, 0, 0], anR: [-6, 0, 0] }, curl: .5, mouth: .25 },
  // at the rail, its long hands on it, the head bowed to look down
  /* a limping, lurching walk, never the same on both sides (Dallin): the right leg is stiff and drags its toe, the body drops hard onto it and rolls, the left leg snatches through fast, the head jerks, one arm swings long and the other hangs bent */
  g1: { r: { pelvis: [8, 6, -6], chest: [12, -10, 4], neck: [4, 0, 0], head: [-16, 8, 6], shL: [30, 0, 10], shR: [-12, 0, -14], elL: [-10, 0, 0], elR: [-40, 0, 0], hipL: [-34, 0, 3], hipR: [20, 0, -3], knL: [14, 0, 0], knR: [12, 0, 0], anL: [-4, 0, 0], anR: [24, 0, 0] }, curl: .5, mouth: .25 },
  g2: { r: { pelvis: [6, 4, -10], chest: [10, -6, 8], neck: [4, 0, 0], head: [-10, 4, 10], shL: [16, 0, 12], shR: [-4, 0, -16], elL: [-14, 0, 0], elR: [-45, 0, 0], hipL: [-14, 0, 3], hipR: [6, 0, -3], knL: [10, 0, 0], knR: [18, 0, 0], anL: [0, 0, 0], anR: [18, 0, 0] }, curl: .55, mouth: .3 },
  g3: { r: { pelvis: [8, -4, -4], chest: [14, 8, 2], neck: [6, 0, 0], head: [-20, -6, 0], shL: [-24, 0, 8], shR: [14, 0, -10], elL: [-30, 0, 0], elR: [-30, 0, 0], hipL: [18, 0, 3], hipR: [-30, 0, -5], knL: [22, 0, 0], knR: [20, 0, 0], anL: [14, 0, 0], anR: [-2, 0, 0] }, curl: .5, mouth: .2 },
  g4: { r: { pelvis: [10, -6, 8], chest: [16, 10, -8], neck: [8, 0, 0], head: [-8, -10, -12], shL: [-30, 0, 12], shR: [20, 0, -20], elL: [-20, 0, 0], elR: [-35, 0, 0], hipL: [30, 0, 3], hipR: [-16, 0, -3], knL: [48, 0, 0], knR: [6, 0, 0], anL: [16, 0, 0], anR: [0, 0, 0] }, curl: .6, mouth: .35 },
  g5: { r: { pelvis: [7, 0, 4], chest: [12, 4, -4], neck: [4, 0, 0], head: [-14, 0, -4], shL: [-4, 0, 10], shR: [6, 0, -14], elL: [-25, 0, 0], elR: [-40, 0, 0], hipL: [-10, 0, 3], hipR: [8, 0, -3], knL: [60, 0, 0], knR: [10, 0, 0], anL: [10, 0, 0], anR: [4, 0, 0] }, curl: .5, mouth: .25 },
  g6: { r: { pelvis: [8, 8, -2], chest: [10, -12, 2], neck: [4, 0, 0], head: [-18, 10, 4], shL: [32, 0, 8], shR: [-16, 0, -12], elL: [-8, 0, 0], elR: [-42, 0, 0], hipL: [-40, 0, 3], hipR: [22, 0, -3], knL: [20, 0, 0], knR: [14, 0, 0], anL: [-6, 0, 0], anR: [22, 0, 0] }, curl: .5, mouth: .3 },
  rail: { r: { pelvis: [4, 0, 0], chest: [14, 0, 0], neck: [12, 0, 0], head: [16, 0, 0], shL: [-38, 0, 14], shR: [-38, 0, -14], elL: [-55, 0, 0], elR: [-55, 0, 0], wrL: [20, 0, 0], wrR: [20, 0, 0], hipL: [-8, 0, 4], hipR: [-8, 0, -4], knL: [12, 0, 0], knR: [12, 0, 0] }, curl: .6, mouth: .3 },
  // its arms held straight out to the sides, the head thrust out and down at you, screaming
  spread: { r: { pelvis: [2, 0, 0], chest: [6, 0, 0], neck: [18, 0, 0], head: [10, 0, 0], shL: [-6, 0, 92], shR: [-6, 0, -92], elL: [-8, 0, 6], elR: [-8, 0, -6], wrL: [0, 0, 10], wrR: [0, 0, -10], hipL: [-6, 0, 10], hipR: [-6, 0, -10], knL: [14, 0, 0], knR: [14, 0, 0], anL: [-6, 0, -8], anR: [-6, 0, 8] }, curl: .05, mouth: 1 },
  // running at you: low, the head thrust out, one arm reaching
  run: { r: { pelvis: [24, 0, 0], chest: [14, 0, 0], neck: [10, 0, 0], head: [-42, 0, 0], shL: [-75, 0, 14], shR: [30, 0, -12], elL: [-30, 0, 0], elR: [-55, 0, 0], wrL: [-10, 0, 0], wrR: [0, 0, 0], hipL: [-12, 0, 4], hipR: [-75, 0, -4], knL: [70, 0, 0], knR: [55, 0, 0], anL: [20, 0, 0], anR: [-20, 0, 0] }, curl: .7, mouth: .75 },
  /* the hunter (Dallin: natural, and like a predator). Coiled on its haunches, hands on the ground, the head up and fixed on you: the moment before it comes */
  crouch: { ground: true, air: 0, r: { pelvis: [42, 0, 0], chest: [24, 0, 0], neck: [-6, 0, 0], head: [-56, 0, 0], shL: [-62, 0, 24], shR: [-70, 0, -20], elL: [-28, 0, 0], elR: [-20, 0, 0], wrL: [30, 0, 0], wrR: [30, 0, 0], hipL: [-105, 0, 14], hipR: [-95, 0, -14], knL: [118, 0, 0], knR: [108, 0, 0], anL: [-28, 0, 0], anR: [-28, 0, 0] }, curl: .5, mouth: .4 },
  /* the bound, on all fours, as a big cat or a bear comes (Muybridge): gathered, the hind feet coming in under it and the back arched; flung out long, off the ground, arms reaching; and down onto its hands, the hind legs trailing */
  lope1: { ground: true, air: 0, r: { pelvis: [52, 0, 0], chest: [30, 0, 0], neck: [-10, 0, 0], head: [-56, 0, 0], shL: [-80, 0, 20], shR: [-94, 0, -18], elL: [-55, 0, 0], elR: [-48, 0, 0], wrL: [35, 0, 0], wrR: [35, 0, 0], hipL: [-104, 0, 8], hipR: [-90, 0, -8], knL: [72, 0, 0], knR: [60, 0, 0], anL: [-12, 0, 0], anR: [-8, 0, 0] }, curl: .35, mouth: .6 },
  lope2: { ground: true, air: 1.1, r: { pelvis: [62, 0, 0], chest: [8, 0, 0], neck: [-8, 0, 0], head: [-52, 0, 0], shL: [-92, 0, 10], shR: [-78, 0, -10], elL: [-30, 0, 0], elR: [-42, 0, 0], wrL: [-10, 0, 0], wrR: [-10, 0, 0], hipL: [20, 0, 6], hipR: [5, 0, -6], knL: [30, 0, 0], knR: [45, 0, 0], anL: [40, 0, 0], anR: [35, 0, 0] }, curl: .3, mouth: .95 },
  lope3: { ground: true, air: 0, r: { pelvis: [70, 0, 0], chest: [14, 0, 0], neck: [-12, 0, 0], head: [-55, 0, 0], shL: [-105, 0, 18], shR: [-120, 0, -16], elL: [-50, 0, 0], elR: [-42, 0, 0], wrL: [40, 0, 0], wrR: [40, 0, 0], hipL: [-10, 0, 6], hipR: [-30, 0, -6], knL: [70, 0, 0], knR: [80, 0, 0], anL: [20, 0, 0], anR: [20, 0, 0] }, curl: .3, mouth: .7 },
  /* the spring, at the last: off the ground, arms wide and forward, every claw open, the jaws as wide as they go */
  pounce: { ground: true, air: 1.2, r: { pelvis: [40, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [-38, 0, 0], shL: [-120, 0, 50], shR: [-120, 0, -50], elL: [-35, 0, 0], elR: [-35, 0, 0], wrL: [-30, 0, 0], wrR: [-30, 0, 0], hipL: [30, 0, 10], hipR: [18, 0, -10], knL: [40, 0, 0], knR: [55, 0, 0], anL: [40, 0, 0], anR: [40, 0, 0] }, curl: .1, mouth: 1 },
};
/* stalking: its own lame walk, sunk half way into the crouch, the head low and out in front */
for (let i = 1; i <= 6; i++) POSES['s' + i] = { ground: true, air: 0, r: Object.fromEntries(Object.keys(POSES.crouch.r).map((k) => [k, (POSES['g' + i].r[k] ?? [0, 0, 0]).map((v, j) => v + (POSES.crouch.r[k][j] - v) * .45)])), curl: .5, mouth: .35 };
function skeleton(pose) {
  const J = {}, R = pose.r, d2r = Math.PI / 180;
  for (const [n, p, off] of BONES) {
    const e = R[n] ?? [0, 0, 0], q = new T.Quaternion().setFromEuler(new T.Euler(e[0] * d2r, e[1] * d2r, e[2] * d2r, 'XYZ'));
    if (!p) J[n] = { p: new T.Vector3(...off), q };
    else { const P = J[p]; J[n] = { p: new T.Vector3(...off).applyQuaternion(P.q).add(P.p), q: P.q.clone().multiply(q) }; }
  }
  return J;
}

// ---- distance functions (iq) ----
const dot = (ax, ay, az, bx, by, bz) => ax * bx + ay * by + az * bz;
function rcone(px, py, pz, a, b, r1, r2) {          // a cone with round ends, from a (radius r1) to b (radius r2)
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const ax = px - a[0], ay = py - a[1], az = pz - a[2], y = ax * bx + ay * by + az * bz, z = y - l2;
  const qx = ax * l2 - bx * y, qy = ay * l2 - by * y, qz = az * l2 - bz * y, x2 = qx * qx + qy * qy + qz * qz, y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
function ellip(px, py, pz, c, r, m) {          // an ellipsoid, turned by m (the rows of its rotation, or null)
  let x = px - c[0], y = py - c[1], z = pz - c[2];
  if (m) { const X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z, Z = m[6] * x + m[7] * y + m[8] * z; x = X; y = Y; z = Z; }
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k0 * (k0 - 1) / k1;
}
function tri(px, py, pz, a, b, c) {          // unsigned distance to a triangle
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2], pax = px - a[0], pay = py - a[1], paz = pz - a[2];
  const cbx = c[0] - b[0], cby = c[1] - b[1], cbz = c[2] - b[2], pbx = px - b[0], pby = py - b[1], pbz = pz - b[2];
  const acx = a[0] - c[0], acy = a[1] - c[1], acz = a[2] - c[2], pcx = px - c[0], pcy = py - c[1], pcz = pz - c[2];
  const nx = bay * acz - baz * acy, ny = baz * acx - bax * acz, nz = bax * acy - bay * acx;
  const side = (ex, ey, ez, qx, qy, qz) => Math.sign(dot(ey * nz - ez * ny, ez * nx - ex * nz, ex * ny - ey * nx, qx, qy, qz));
  if (side(bax, bay, baz, pax, pay, paz) + side(cbx, cby, cbz, pbx, pby, pbz) + side(acx, acy, acz, pcx, pcy, pcz) < 2) {
    const seg = (ex, ey, ez, qx, qy, qz) => { const t = Math.min(1, Math.max(0, dot(ex, ey, ez, qx, qy, qz) / dot(ex, ey, ez, ex, ey, ez))); const dx = ex * t - qx, dy = ey * t - qy, dz = ez * t - qz; return dx * dx + dy * dy + dz * dz; };
    return Math.sqrt(Math.min(seg(bax, bay, baz, pax, pay, paz), seg(cbx, cby, cbz, pbx, pby, pbz), seg(acx, acy, acz, pcx, pcy, pcz)));
  }
  const d = dot(nx, ny, nz, pax, pay, paz); return Math.sqrt(d * d / dot(nx, ny, nz, nx, ny, nz));
}
function torus(px, py, pz, c, ax, R, r) {          // a ring around c, its axis ax (unit)
  const x = px - c[0], y = py - c[1], z = pz - c[2], h = x * ax[0] + y * ax[1] + z * ax[2], qx = x - ax[0] * h, qy = y - ax[1] * h, qz = z - ax[2] * h;
  return Math.hypot(Math.hypot(qx, qy, qz) - R, h) - r;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);

const HEAD = 'deep';          // 'dome' brings back the first head: round, big-eyed, with fins for ears
// ---- the sculpture: a list of parts, each with a bound so far parts can be skipped ----
function sculpt(pose, mouth) {
  const J = skeleton(pose), P = (n) => J[n].p.toArray(), parts = [], extra = { teeth: [], claws: [], eyes: [] };
  const rows = (q) => { const m = new T.Matrix4().makeRotationFromQuaternion(q).transpose().elements; return [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]]; };
  let big = null;          // while the head is made, everything is scaled up about its middle
  const grow = (f, c, R, k) => { if (!big) return [f, c, R, k]; const { o, s } = big; return [(x, y, z) => s * f(o[0] + (x - o[0]) / s, o[1] + (y - o[1]) / s, o[2] + (z - o[2]) / s), c.map((v, i) => o[i] + (v - o[i]) * s), R * s, k * s]; };
  let own = 'pelvis', reg = 'trunk', thick = .05;          // for the rig: the bone each part hangs on (or a rule giving several), the region of the body, and how thick it is there
  const by = (b, r = reg) => { own = b; reg = r; };
  const add = (tag, f0, c0, R0, k0 = .05) => { const [f, c, R, k] = grow(f0, c0, R0, k0); parts.push({ tag, f, c, R, k, sub: false, own, reg, thick }); };
  const sub = (tag, f0, c0, R0, k0 = .02) => { const [f, c, R, k] = grow(f0, c0, R0, k0); parts.push({ tag, f, c, R, k, sub: true }); };
  const bigPin = (t) => { if (!big) return t; const { o, s } = big; return { ...t, at: t.at.map((v, i) => o[i] + (v - o[i]) * s), l: t.l * s, r: t.r * s }; };
  const mid = (a, b, t = .5) => a.map((v, i) => v + (b[i] - v) * t), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const cone = (tag, a, b, r1, r2, k) => { thick = Math.max(r1, r2); add(tag, (x, y, z) => rcone(x, y, z, a, b, r1, r2), mid(a, b), len(a, b) / 2 + Math.max(r1, r2), k); };
  const egg = (tag, c, r, q, k) => { const m = q ? rows(q) : null; thick = Math.min(...r) * 1.1; add(tag, (x, y, z) => ellip(x, y, z, c, r, m), c, Math.max(...r), k); };
  const fin = (tag, a, b, c, th, k = .03) => { const m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i]) / 3); thick = .03; add(tag, (x, y, z) => tri(x, y, z, a, b, c) - th, m, Math.max(len(m, a), len(m, b), len(m, c)) + th, k); };
  const at = (n, v) => new T.Vector3(...v).applyQuaternion(J[n].q).add(J[n].p).toArray();          // a point in a joint's own frame
  // the trunk: a heavy pelvis, belly, a deep ribcage, and the great hump of shoulders the head sinks into
  const span = (list) => (x, y, z) => { let best = 0, bt = 0, bd = 1e9; for (let i = 0; i + 1 < list.length; i++) { const a = list[i][1], b = list[i + 1][1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))), e = Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t); if (e < bd) { bd = e; best = i; bt = t; } } const s = bt * bt * (3 - 2 * bt); return [[list[best][0], 1 - s], [list[best + 1][0], s]]; };          // along a run of joints, each stretch passing from one bone to the next
  by(span([['pelvis', at('pelvis', [0, .06, 0])], ['waist', P('waist')], ['chest', at('chest', [0, -.04, 0])]]), 'trunk');
  egg('skin', at('pelvis', [0, .02, 0]), [.23, .19, .17], J.pelvis.q, .1);
  cone('skin', P('pelvis'), P('chest'), .19, .25, .12);
  by(() => [['chest', .55], ['ribs', .45]]); egg('skin', at('chest', [0, .08, .03]), [.31, .3, .22], J.chest.q, .12);
  by(() => [['waist', .6], ['chest', .25], ['ribs', .15]]);
  egg('skin', at('chest', [0, -.08, .1]), [.19, .17, .12], J.chest.q, .1);          // the pale belly, swelling forward
  by('chest'); cone('skin', P('shL'), P('shR'), .12, .12, .1);
  for (const s of ['L', 'R']) { by('chest'); cone('skin', at('neck', [0, .02, -.06]), P('sh' + s), .15, .1, .1); by(() => [['sh' + s, .55], ['chest', .45]]); egg('skin', at('sh' + s, [0, -.03, 0]), [.13, .13, .12], J['sh' + s].q, .06); by('chest'); egg('skin', at('chest', [s === 'L' ? .17 : -.17, -.04, -.12]), [.12, .24, .08], J.chest.q, .1); }          // trapezius, deltoids, and the lats along the back
  by(span([['chest', at('neck', [0, -.1, -.02])], ['neck', at('neck', [0, .04, 0])], ['head', at('head', [0, -.06, -.04])]]), 'neck'); cone('skin', at('neck', [0, -.06, -.02]), at('head', [0, -.12, -.06]), .15, .12, .1);          // the neck: thick, and short
  // arms: long, heavy, with a fold of skin from each forearm to the flank, like a ray's wing
  for (const s of ['L', 'R']) {
    const sh = P('sh' + s), el = P('el' + s), wr = P('wr' + s), ha = P('ha' + s), sg = s === 'L' ? 1 : -1;
    by('sh' + s, 'arm' + s); cone('skin', sh, el, .095, .068, .05); egg('skin', mid(sh, el, .45), [.072, .2, .075], J['sh' + s].q, .05);
    by('el' + s); cone('skin', el, wr, .075, .042, .04); egg('skin', mid(el, wr, .3), [.065, .2, .062], J['el' + s].q, .04);
    { const A = mid(el, wr, .1), B = mid(el, wr, .62), C = at('pelvis', [sg * .24, .22, -.02]), D = at('chest', [sg * .3, .1, -.04]), near = (x, y, z, a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t); };
      by((x, y, z) => { const a = 1 / (near(x, y, z, A, B) + .02) ** 2, c = 1 / (Math.hypot(x - C[0], y - C[1], z - C[2]) + .02) ** 2, d = 1 / (Math.hypot(x - D[0], y - D[1], z - D[2]) + .02) ** 2; return [['el' + s, a], ['waist', c], ['chest', d]]; }); }          // the wing of skin is stretched between the forearm and the flank, and follows both
    fin('fin', mid(el, wr, .1), mid(el, wr, .62), at('pelvis', [sg * .24, .22, -.02]), .016, .05);          // the wing of skin, spread when the arm is up
    fin('fin', mid(el, wr, .1), at('pelvis', [sg * .24, .22, -.02]), at('chest', [sg * .3, .1, -.04]), .016, .05);
    // the hand: a long palm, four long fingers in three joints, webbed to the second knuckle, and a thumb
    by('wr' + s); cone('skin', wr, ha, .04, .044, .03); egg('skin', at('wr' + s, [0, -.07, 0]), [.05, .08, .025], J['wr' + s].q, .03);
    const hq = J['wr' + s].q, cu = pose.curl, tips = [];
    for (let i = 0; i < 4; i++) {
      const spread = (i - 1.5) * .17 * sg, base = at('wr' + s, [sg * (i - 1.5) * .032, -.13, 0]);
      let dir = new T.Vector3(Math.sin(spread), -Math.cos(spread), 0).applyQuaternion(hq), p = base, joints = [base];
      const axis = new T.Vector3(1, 0, 0).applyQuaternion(hq);
      let kn = 0; for (const [l, r1, r2] of [[.17, .019, .016], [.14, .016, .013], [.1, .013, .009]]) { by('f' + ++kn + FINGERS[i] + s, 'hand' + s); dir = dir.clone().applyAxisAngle(axis, -cu * .55); const q = [p[0] + dir.x * l, p[1] + dir.y * l, p[2] + dir.z * l]; cone('skin', p, q, r1, r2, .012); p = q; joints.push(q); }
      tips.push(joints); extra.claws.push({ at: p, dir: dir.clone().applyAxisAngle(axis, -.6).toArray(), l: .08, r: .011, own: 'f3' + FINGERS[i] + s });
    }
    for (let i = 0; i < 3; i++) { by(span([0, 1].flatMap((k) => [['f1' + FINGERS[i + k] + s, mid(tips[i + k][0], tips[i + k][1], .35)], ['f2' + FINGERS[i + k] + s, mid(tips[i + k][1], tips[i + k][2], .5)]])));          // each web follows the two fingers it joins
      fin('web', tips[i][0], tips[i][2], tips[i + 1][2], .007, .015); fin('web', tips[i][0], tips[i + 1][0], tips[i + 1][2], .007, .015); }
    { const b = at('wr' + s, [sg * .05, -.04, .02]), d = new T.Vector3(sg * .5, -.6, .6).normalize().applyQuaternion(hq), m1 = [b[0] + d.x * .12, b[1] + d.y * .12, b[2] + d.z * .12], m2 = [m1[0] + d.x * .1, m1[1] + d.y * .1 - .02, m1[2] + d.z * .1]; by('t1' + s, 'hand' + s); cone('skin', b, m1, .024, .019, .015); by('t2' + s, 'hand' + s); cone('skin', m1, m2, .019, .013, .01); extra.claws.push({ at: m2, dir: d.toArray(), l: .05, r: .011, own: 't2' + s }); }
  }
  // legs: thick thighs, a heavy calf, and long webbed feet with three clawed toes
  for (const s of ['L', 'R']) {
    const hip = P('hip' + s), kn = P('kn' + s), an = P('an' + s), to = P('to' + s);
    by('hip' + s, 'leg' + s); cone('skin', hip, kn, .15, .085, .07); egg('skin', mid(hip, kn, .38), [.115, .28, .12], J['hip' + s].q, .08);
    by('kn' + s); cone('skin', kn, an, .085, .048, .05); egg('skin', at('kn' + s, [0, -.24, -.05]), [.075, .22, .08], J['kn' + s].q, .05);
    by('an' + s, 'foot' + s); cone('skin', an, to, .06, .045, .04); egg('skin', mid(an, to, .5), [.07, .035, .13], J['an' + s].q, .04); by('to' + s);
    const fq = J['an' + s].q, toes = [];
    for (let i = 0; i < 3; i++) { const a = (i - 1) * .3, d = new T.Vector3(Math.sin(a), -.15, Math.cos(a)).normalize().applyQuaternion(fq), b = at('an' + s, [(i - 1) * .035, -.07, .22]), e = [b[0] + d.x * .12, b[1] + d.y * .12, b[2] + d.z * .12]; cone('skin', b, e, .024, .015, .015); toes.push([b, e]); extra.claws.push({ at: e, dir: [d.x, d.y - .5, d.z], l: .05, r: .012, own: 'to' + s }); }
    for (let i = 0; i < 2; i++) fin('web', toes[i][0], toes[i][1], toes[i + 1][1], .007, .015);
  }
  // the head, in its own frame: x across, y up, z out through the face
  const hq = J.head.q, H = (v) => at('head', v), hm = rows(hq), m = mouth; big = { o: P('head'), s: 1.06 }; const n0 = { e: extra.eyes.length, t: extra.teeth.length };
  if (HEAD === 'dome') {
  { const o = P('head'), yc = (-.11 + -.15 - .085 * m) / 2, st = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };          // everything under the line of the mouth swings on the jaw; at the lips the split is sharp, back along the cheeks it is soft
    by((x, y, z) => { const hx = (x - o[0]) / 1.06, hy = (y - o[1]) / 1.06, hz = (z - o[2]) / 1.06, wide = .012 + .07 * st(.1, .2, Math.abs(hx)) + .05 * st(.12, 0, hz), j = st(wide, -wide, hy - yc) * st(-.05, .07, hz) * st(-.36, -.24, hy - .5 * Math.max(0, .1 - hz)); return [['head', 1 - j], ['jaw', j]]; }, 'head'); }
  egg('skin', H([0, .07, -.03]), [.235, .27, .25], hq, .1);          // the dome, too big for the neck
  egg('skin', H([0, -.08, .08]), [.19, .14, .17], hq, .08);          // the lower face, pushed forward
  for (const sg of [1, -1]) {
    egg('skin', H([sg * .13, -.04, .12]), [.1, .09, .09], hq, .06);          // the cheeks, under the eyes
    const ec = H([sg * .105, .0, .225]), ax = new T.Vector3(sg * .38, .05, 1).normalize().applyQuaternion(hq).toArray();
    sub('socket', (x, y, z) => ellip(x, y, z, H([sg * .105, .0, .235]), [.064, .058, .085], hm), ec, .09, .02);          // the eyes are sunk deep
    add('skin', (x, y, z) => torus(x, y, z, H([sg * .108, .0, .214]), ax, .066, .013), ec, .09, .02);          // in rings of folded skin
    add('skin', (x, y, z) => torus(x, y, z, H([sg * .11, -.012, .2]), ax, .088, .012), ec, .1, .02);
    extra.eyes.push({ at: H([sg * .104, .004, .148]), r: .046 });
    egg('skin', H([sg * .108, -.068, .2]), [.075, .03, .04], hq, .02);          // a heavy fold under each eye
    fin('fin', H([sg * .2, .1, -.02]), H([sg * .21, -.01, .03]), H([sg * .37, .1, -.1]), .011, .035);          // the fins where ears would be
  }
  // the mouth: wide, a little open even at rest; heavy dark lips; and the teeth (separate, below)
  const lipU = -.11, lipD = -.15 - .085 * m, arc = (t, y, z0 = 0) => H([.155 * Math.sin(t), y, .2 - .085 * (1 - Math.cos(t)) + z0]);
  sub('mouth', (x, y, z) => ellip(x, y, z, H([0, (lipU + lipD) / 2, .17]), [.15, .02 + .055 * m, .13], hm), H([0, -.13, .17]), .16, .015);
  const lip = (y, r, tag) => { for (let i = 0; i < 6; i++) { const t0 = -1.15 + i * .46, t1 = t0 + .46, w = 1 - Math.abs((t0 + t1) / 2) / 1.6; cone(tag, arc(t0, y), arc(t1, y), r * w + .012, r * (1 - Math.abs(t1) / 1.6) + .012, .02); } };
  lip(lipU + .005, .026, 'lip'); lip(lipD - .004, .03, 'lip');
  for (const [y, dirY, rowZ, n, l] of [[lipU - .006, -1, 0, 30, .045], [lipD + .006, 1, 0, 26, .04], [lipU - .01, -1, -.035, 24, .032], [lipD + .01, 1, -.035, 20, .028]]) {
    for (let i = 0; i < n; i++) { const t = -1.05 + 2.1 * (i + .5) / n, p = arc(t, y, rowZ), d = new T.Vector3(-Math.sin(t) * .25, dirY * (m > .3 || dirY < 0 ? 1 : .4), -.55).normalize().applyQuaternion(hq); extra.teeth.push({ own: dirY > 0 ? 'jaw' : 'head', at: p, dir: d.toArray(), l: l * (.7 + .3 * Math.cos(t * 1.3)) * (.85 + .3 * ((i * 7919) % 13) / 13), r: .0045 }); }
  }
  } else {
  // a head from the deep: long, low and wide, like a goosefish's, running back into the neck with no chin. The mouth splits it far back, lipless, the lower jaw a broad shovel that juts past the upper;
  // needle teeth of all lengths, like a wolffish's; the eyes small, sunk, far apart, flat and black; slits for a nose; gill slits down the neck; and no fin on it anywhere
  const DROOP = .2, o = P('head'), yU = -.028, yL = -.052 - .06 * m, yc = (yU + yL) / 2, st = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const jawed = (x, y, z) => { const hx = (x - o[0]) / 1.06, hy = (y - o[1]) / 1.06, hz = (z - o[2]) / 1.06, wide = .01 + .05 * st(.1, -.06, hz), j = st(wide, -wide, hy - yc - (hz - .14) * DROOP) * st(-.12, .0, hz); return [['head', 1 - j], ['jaw', j]]; };          // everything under the line of the mouth swings on the jaw, sharply at the teeth and softly back at the hinge
  by(jawed, 'head');
  egg('skin', H([0, .03, .09]), [.225, .088, .28], hq, .08);          // the flat of the skull
  egg('skin', H([0, .005, -.08]), [.19, .09, .17], hq, .1);          // and the back of it, into the neck
  egg('skin', H([0, .008, .27]), [.17, .052, .115], hq, .06);          // the blunt snout
  for (const sg of [1, -1]) {
    cone('skin', H([sg * .1, .078, .28]), H([sg * .2, .1, .03]), .02, .03, .04);          // a ridge of bone over each eye, running back
    egg('skin', H([sg * .185, -.03, -.03]), [.06, .08, .09], hq, .06);          // the hinge of the jaw, and the muscle on it
    const ec = H([sg * .185, .058, .2]);
    sub('socket', (x, y, z) => ellip(x, y, z, H([sg * .196, .058, .212]), [.024, .016, .034], hm), ec, .05, .008);
    extra.eyes.push({ at: H([sg * .178, .055, .195]), r: .019 });
  }
  egg('skin', H([0, -.1, .125]), [.228, .046, .28], hq, .05);          // the lower jaw
  egg('skin', H([0, -.12, -.0]), [.15, .07, .16], hq, .08);          // and the bag of the throat under it
  { const mm = rows(hq.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.atan(DROOP)))); sub('mouth', (x, y, z) => ellip(x, y, z, H([0, yc, .14]), [.215, (yU - yL) / 2 + .012, .28], mm), H([0, yc, .14]), .3, .012); }          // the gape falls away toward its corners: it never smiles
  by(span([['head', H([0, -.1, -.08])], ['neck', at('neck', [0, -.02, .04])]]), 'neck'); cone('skin', H([0, -.11, -.04]), at('neck', [0, -.1, .07]), .12, .13, .1);          // no chin: the jaw runs straight back into the neck
  cone('skin', H([0, -.01, -.12]), at('neck', [0, -.02, -.05]), .135, .15, .1);
  for (const sg of [1, -1]) for (let i = 0; i < 4; i++) sub('gill', (x, y, z) => ellip(x, y, z, at('neck', [sg * .158, .05 - i * .012, .05 - i * .052]), [.035, .075 - i * .006, .014], rows(J.neck.q)), at('neck', [sg * .158, .05, .05 - i * .052]), .09, .012);
  // the teeth: two rows in each jaw, round the whole gape, no two alike
  const arc = (t, y, W, zf) => { const z = zf - .34 * (1 - Math.cos(t)); return H([W * Math.sin(t), y + (z - .14) * DROOP, z]); }, rnd = (i) => { const q = Math.sin(i * 91.7 + 3.1) * 43758.5; return q - Math.floor(q); };
  for (const [y, dirY, W, zf, n, l, row] of [[yU - .004, -1, .2, .355, 40, .05, 0], [yL + .006, 1, .21, .376, 36, .055, 1], [yU - .002, -1, .17, .315, 22, .03, 2], [yL + .004, 1, .178, .335, 20, .032, 3]]) {
    for (let i = 0; i < n; i++) { const t = -1.42 + 2.84 * (i + .5 + .5 * (rnd(i + row * 50) - .5)) / n, p = arc(t, y, W, zf), k = rnd(i * 3 + row * 17), long = k > .8 ? 1.9 : .55 + k, d = new T.Vector3(-Math.sin(t) * .28 + (rnd(i + 9) - .5) * .3, dirY, -.3 * Math.cos(t) + (rnd(i + 5) - .5) * .25).normalize().applyQuaternion(hq);
      extra.teeth.push({ own: dirY > 0 ? 'jaw' : 'head', at: p, dir: d.toArray(), l: l * long * (1 - .35 * Math.abs(t) / 1.42), r: .0042 + .002 * k }); }
  }
  }
  extra.eyes = extra.eyes.map((e) => { const t = bigPin({ at: e.at, l: 0, r: e.r }); return { at: t.at, r: t.r }; }); extra.teeth = extra.teeth.map(bigPin); big = null;
  return { parts, extra, J };
}
function field(parts) {          // the whole distance, and which part is nearest the surface
  let tag = 'skin';
  const f = (x, y, z) => {
    let d = 1e9, best = 1e9; tag = 'skin';
    for (const p of parts) {
      const lb = Math.hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.R;
      if (!p.sub) { if (lb > d + p.k) continue; const e = p.f(x, y, z); if (e < best) { best = e; tag = p.tag; } d = smin(d, e, p.k); }
      else { if (lb > p.k) continue; const e = p.f(x, y, z); if (-e > d - .012) tag = p.tag; d = smax(d, -e, p.k); }
    }
    return d;
  };
  return { f, tag: () => tag };
}

// ---- meshing: naive surface nets, evaluated only near the surface ----
function mesh(F, lo, hi, cell = .013, sub = 4) {
  const C = cell * sub, n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / C)), keep = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const d = F.f(lo[0] + (i + .5) * C, lo[1] + (j + .5) * C, lo[2] + (k + .5) * C); if (Math.abs(d) < C * .9 + cell) keep.push([i, j, k]); }
  const N = n.map((v) => v * sub + 1), key = (i, j, k) => i + N[0] * (j + N[1] * k), val = new Map(), get = (i, j, k) => { const K = key(i, j, k); let v = val.get(K); if (v === undefined) { v = F.f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell); val.set(K, v); } return v; };
  const vid = new Map(), pos = [], tags = [], idx = [], cells = [];
  for (const [ci, cj, ck] of keep) for (let c = 0; c < sub; c++) for (let b = 0; b < sub; b++) for (let a = 0; a < sub; a++) {
    const i = ci * sub + a, j = cj * sub + b, k = ck * sub + c, g = []; let neg = 0;
    for (let q = 0; q < 8; q++) { const v = get(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2 & 1)); g.push(v); if (v < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (const [q0, q1] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) {
      if ((g[q0] < 0) === (g[q1] < 0)) continue; const t = g[q0] / (g[q0] - g[q1]);
      sx += (q0 & 1) + ((q1 & 1) - (q0 & 1)) * t; sy += (q0 >> 1 & 1) + ((q1 >> 1 & 1) - (q0 >> 1 & 1)) * t; sz += (q0 >> 2 & 1) + ((q1 >> 2 & 1) - (q0 >> 2 & 1)) * t; cnt++;
    }
    const x = lo[0] + (i + sx / cnt) * cell, y = lo[1] + (j + sy / cnt) * cell, z = lo[2] + (k + sz / cnt) * cell;
    vid.set(key(i, j, k), pos.length / 3); pos.push(x, y, z); F.f(x, y, z); tags.push(F.tag()); cells.push([i, j, k, g[0]]);
  }
  for (const [i, j, k, g0] of cells) {          // a quad across each edge out of this cell's low corner that the surface crosses
    for (const [ax, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
      const e = [i, j, k]; e[ax]++; const g1 = get(...e); if ((g0 < 0) === (g1 < 0)) continue;
      const c = (du, dv) => { const p = [i, j, k]; p[u] -= du; p[v] -= dv; return vid.get(key(...p)); }, A = c(0, 0), B = c(1, 0), D = c(1, 1), E = c(0, 1);
      if (A === undefined || B === undefined || D === undefined || E === undefined) continue;
      if (g0 < 0) idx.push(A, B, D, A, D, E); else idx.push(A, D, B, A, E, D);
    }
  }
  return { pos, tags, idx };
}

// ---- color: a ray's skin. Slate on the back and the tops of things, pale on the belly and the undersides, pale spots along the flanks, old harpoon scars ----
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z, s = (t) => t * t * (3 - 2 * t), a = s(u), b = s(v), c = s(w); let r = 0; for (let q = 0; q < 8; q++) { const dx = q & 1, dy = q >> 1 & 1, dz = q >> 2 & 1; r += hash(X + dx, Y + dy, Z + dz) * (dx ? a : 1 - a) * (dy ? b : 1 - b) * (dz ? c : 1 - c); } return r; }
function paint(geo, tags, J) {
  const p = geo.attributes.position, nrm = geo.attributes.normal, col = new Float32Array(p.count * 3), fwd = new T.Vector3(0, 0, 1).applyQuaternion(J.chest.q), hInv = J.head.q.clone().invert(), v = new T.Vector3();
  const scars = [[.3, 2.05, .12], [-.22, 1.62, .2], [.05, 2.2, -.25]].map((s) => new T.Vector3(...s));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = nrm.getX(i), ny = nrm.getY(i), nz = nrm.getZ(i), t = tags[i];
    let c;
    if (t === 'lip') c = [.1, .105, .115];
    else if (t === 'mouth') c = [.07, .03, .035];
    else if (t === 'socket') c = HEAD === 'dome' ? [.13, .14, .16] : [.02, .022, .026];
    else if (t === 'gill') c = [.09, .035, .04];
    else {
      const front = nx * fwd.x + nz * fwd.z, belly = Math.min(1, Math.max(0, (front - .45) * 2.2 * (y < J.chest.p.y + .25 && y > J.pelvis.p.y - .25 ? 1 : .35) + (-ny - .35) * 1.6)), spot = vnoise(x * 26, y * 26, z * 26) > .84 && belly < .3 ? .32 : 0, mott = .85 + .3 * vnoise(x * 7, y * 7, z * 7);
      const dark = [.105, .15, .145], pale = [.36, .4, .37]; c = dark.map((d, k) => (d + (pale[k] - d) * Math.max(belly * belly, spot)) * mott);
      if (t === 'fin' || t === 'web') c = c.map((q) => q * .85 + .02);
      v.set(x, y, z).sub(J.head.p).applyQuaternion(hInv);          // the two slits where a nose would be
      if (HEAD === 'dome' ? Math.abs(Math.abs(v.x) - .032) < .007 && v.y > -.075 && v.y < -.04 && v.z > .15 : Math.abs(Math.abs(v.x) - .034) < .006 && v.y > .0 && v.y < .06 && v.z > .335) c = [.03, .03, .035];
      for (const s of scars) { const d = Math.hypot(x - s.x, y - s.y, z - s.z); if (d < .06) c = d < .025 ? [.32, .18, .18] : c.map((q, k) => q * .7 + [.4, .26, .25][k] * .3); }
    }
    col.set(c, i * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
}

// ---- the materials ----
export const skinMat = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .05 });          // wet: a tight, bright highlight
export const shadowMat = (rim = new T.Color(1, .6, .25), k = 1) => new T.ShaderMaterial({          // black, with a thin wet edge of light where it turns away from you. Teeth and claws are instanced: each must go to its own place, or all of them pile up as one cone at its feet
  uniforms: { uRim: { value: rim }, uK: { value: k } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p; n=mat3(instanceMatrix)*n;\n#endif\nvec4 w=modelViewMatrix*p; vN=normalize(normalMatrix*n); vV=normalize(-w.xyz); gl_Position=projectionMatrix*w; }',
  fragmentShader: 'uniform vec3 uRim; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f=1.-max(dot(normalize(vN),normalize(vV)),0.); float r=smoothstep(.5,.86,f)*uK; gl_FragColor=vec4(vec3(.012,.014,.018)+uRim*r*(.5+.5*step(.82,f)),1.); }' });

const made = new Map(); let floorY = null;
/* a pose part way between two others, every joint turned that far: 'g1>g2:.5'. For in-between frames, so it moves smoothly (Dallin) */
const lerp = (a, b, t) => typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => lerp(v, b[i] ?? v, t)) : a && b && typeof a === 'object' ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, k in a && k in b ? lerp(a[k], b[k], t) : a[k] ?? b[k]])) : t < .5 ? a : b;
const poseOf = (name) => { const m = /^(\w+)>(\w+):([\d.]+)$/.exec(name); return m ? lerp(POSES[m[1]] ?? POSES.stand, POSES[m[2]] ?? POSES.stand, +m[3]) : POSES[name] ?? POSES.stand; };
export function makeCreature({ pose = 'stand', mouth, look = 'skin' } = {}) {
  const P = poseOf(pose), m = mouth ?? P.mouth, coarse = look === 'shadow', id = pose + m + (coarse ? '~' : '');          /* a shadow is only ever seen as a few dozen pixels: a coarser mesh, made ten times faster */
  let built = made.get(id);
  if (!built) {
    const { parts, extra, J } = sculpt(P, m), F = field(parts);
    const all = [...parts.filter((p) => !p.sub).map((p) => p.c), ...extra.claws.map((c) => c.at)], lo = [0, 1, 2].map((i) => Math.min(...all.map((c) => c[i])) - .45), hi = [0, 1, 2].map((i) => Math.max(...all.map((c) => c[i])) + .45);
    const r = coarse ? mesh(F, lo, hi, .03, 3) : mesh(F, lo, hi), geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(r.pos, 3)); geo.setIndex(r.idx); geo.computeVertexNormals(); paint(geo, r.tags, J);
    const pin = (list, g) => { const o = new T.Object3D(); return list.map((t) => { const d = new T.Vector3(...t.dir).normalize(); o.position.set(...t.at).addScaledVector(d, t.l * .45); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); o.scale.set(t.r / .5, t.l, t.r / .5); o.updateMatrix(); return o.matrix.clone(); }); };
    built = { geo, teeth: pin(extra.teeth), claws: pin(extra.claws), eyes: extra.eyes, J, low: lo[1] + .45 };
    made.set(id, built);
  }
  const g = new T.Group(), shadow = look === 'shadow', skin = shadow ? shadowMat() : look === 'skin' ? skinMat() : look;
  g.add(new T.Mesh(built.geo, skin));
  const spike = new T.ConeGeometry(.5, 1, 5);
  for (const [list, color] of [[built.teeth, [.62, .6, .5]], [built.claws, [.04, .04, .035]]]) { const im = new T.InstancedMesh(spike, shadow ? skin : new T.MeshStandardMaterial({ color: new T.Color(...color), roughness: .4 }), list.length); list.forEach((mx, i) => im.setMatrixAt(i, mx)); g.add(im); }
  for (const e of built.eyes) { const s = new T.Mesh(new T.SphereGeometry(e.r, 20, 14), shadow ? new T.MeshBasicMaterial({ color: 0x000000 }) : new T.MeshStandardMaterial({ color: 0x020203, roughness: .05, metalness: .2 })); s.position.set(...e.at); g.add(s); }
  { const hp = built.J.head.p, at = []; for (const e of built.eyes) { const d = new T.Vector3(...e.at).sub(hp).normalize(); at.push(...new T.Vector3(...e.at).addScaledVector(d, e.r + .03).toArray()); }          // the eyes catching the light: a point each, always a pixel or two across
    const gl = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)), new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })); gl.visible = false; g.add(gl); g.userData.glint = gl; }
  g.userData.joints = built.J; g.userData.material = skin;
  if (P.ground) { floorY ??= Math.min(...sculpt(POSES.stand, POSES.stand.mouth).parts.filter((p) => !p.sub).map((p) => p.c[1])); const up = floorY - built.low + (P.air ?? 0); for (const c of g.children) c.position.y += up; g.userData.up = up; }          /* a pose marked ground is set down on whatever of it is lowest, its hands or its feet, where the standing one's feet are; air lifts it off that, for the bound */
  return g;
}

// ---- the rig: the same sculpture, made once with its arms held out, and hung on its skeleton so it can move ----
// The pose it is sculpted in: arms out from the flanks, legs a little apart, fingers nearly straight, jaws half open. Every joint's turning is then counted from hanging straight down, as in POSES.
export const BIND = { r: { shL: [0, 0, 40], shR: [0, 0, -40], hipL: [0, 0, 7], hipR: [0, 0, -7], ...Object.fromEntries(['L', 'R'].flatMap((s) => { const sg = s === 'L' ? 1 : -1; return [...FINGERS.flatMap((f, i) => [['f1' + f + s, [-5, 0, FAN(i, sg)]], ['f2' + f + s, [-5, 0, 0]], ['f3' + f + s, [-5, 0, 0]]]), ['t1' + s, [-45.5, 0, sg * 30.7]]]; })) }, curl: .16, mouth: .5 };
const KIN = ['trunk neck', 'neck head', 'trunk armL', 'trunk armR', 'armL handL', 'armR handR', 'trunk legL', 'trunk legR', 'legL footL', 'legR footR'], kin = (a, b) => a === b || KIN.includes(a + ' ' + b) || KIN.includes(b + ' ' + a);
/* everything the rig is made of, as plain lists: points, normals, colors, what each point is (0 skin, -1 the wet dark inside of the mouth, the sockets and the gills, 1 tooth, 2 claw, 3 eye), how far each stands out as a ridge (Blender fills this in), up to four bones for each point and how much each pulls, triangles, and the bones (name, parent, place from the parent, turning when it was sculpted).
   art/beast.py takes this, has Blender better it, and writes beast.bin; without that file, the game uses this as it is. */
export function rigData(cell = .013) {
  const { parts, extra, J } = sculpt(BIND, BIND.mouth), F = field(parts), names = BONES.map((b) => b[0]), ix = Object.fromEntries(names.map((n, i) => [n, i])), nb = names.length;
  const all = [...parts.filter((p) => !p.sub).map((p) => p.c), ...extra.claws.map((c) => c.at)], lo = [0, 1, 2].map((i) => Math.min(...all.map((c) => c[i])) - .45), hi = [0, 1, 2].map((i) => Math.max(...all.map((c) => c[i])) + .45);
  const r = mesh(F, lo, hi, cell, cell > .02 ? 3 : 4), n = r.pos.length / 3, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(r.pos, 3)); geo.setIndex(r.idx); geo.computeVertexNormals(); paint(geo, r.tags, J);
  // how hard each bone pulls each point: by how near the point is to the flesh sculpted on that bone, and only flesh of its own part of the body or the next
  const solid = parts.filter((p) => !p.sub), W = new Float32Array(n * nb), near = [];
  for (let v = 0; v < n; v++) {
    const x = r.pos[v * 3], y = r.pos[v * 3 + 1], z = r.pos[v * 3 + 2]; near.length = 0; let best = null, be = 1e9;
    for (const p of solid) { const reach = Math.min(.09, Math.max(.012, p.thick * .9)); if (Math.hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.R > reach) continue; const e = Math.max(0, p.f(x, y, z)); if (e < be) { be = e; best = p; } if (e < reach) near.push([p, (1 - e / reach) ** 2]); }
    if (!near.length) near.push([best ?? solid[0], 1]);
    for (const [p, w] of near) { if (best && !kin(best.reg, p.reg)) continue; if (typeof p.own === 'string') W[v * nb + ix[p.own]] += w; else { const l = p.own(x, y, z); let t = 0; for (const [, k] of l) t += k; for (const [b, k] of l) W[v * nb + ix[b]] += w * k / t; } }
  }
  // then each point is evened out with its neighbors, so no seam shows where two rules meet
  { const nbr = Array.from({ length: n }, () => new Set()); for (let i = 0; i < r.idx.length; i += 3) { const a = r.idx[i], b = r.idx[i + 1], c = r.idx[i + 2]; nbr[a].add(b).add(c); nbr[b].add(a).add(c); nbr[c].add(a).add(b); }
    const tmp = new Float32Array(n * nb); for (let it = 0; it < 3; it++) { for (let v = 0; v < n; v++) { const k = nbr[v].size; for (let b = 0; b < nb; b++) { let s = 0; for (const u of nbr[v]) s += W[u * nb + b]; tmp[v * nb + b] = k ? .5 * W[v * nb + b] + .5 * s / k : W[v * nb + b]; } } W.set(tmp); } }
  const pos = Array.from(r.pos), nrm = Array.from(geo.attributes.normal.array), col = Array.from(geo.attributes.color.array), kind = r.tags.map((t) => t === 'mouth' || t === 'socket' || t === 'gill' ? -1 : 0), si = [], sw = [], idx = Array.from(r.idx);
  for (let v = 0; v < n; v++) { const top = []; for (let b = 0; b < nb; b++) if (W[v * nb + b] > 1e-4) top.push([b, W[v * nb + b]]); top.sort((a, b) => b[1] - a[1]); top.length = Math.min(top.length, 4); const t = top.reduce((a, b) => a + b[1], 0) || 1; for (let k = 0; k < 4; k++) { si.push(top[k]?.[0] ?? 0); sw.push(top[k] ? top[k][1] / t : 0); } }
  // teeth and claws are spikes, each fixed to one bone; the eyes are black balls in the head
  const spike = new T.ConeGeometry(.5, 1, 5), o = new T.Object3D(), put = (g, m, c, k, bone) => { const base = pos.length / 3, P = g.attributes.position, N = g.attributes.normal, v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nrm.push(v.x, v.y, v.z); col.push(...c); kind.push(k); si.push(ix[bone], 0, 0, 0); sw.push(1, 0, 0, 0); } for (const i of g.index.array) idx.push(base + i); };
  const pin = (list, c, k) => { for (const t of list) { const d = new T.Vector3(...t.dir).normalize(); o.position.set(...t.at).addScaledVector(d, t.l * .45); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); o.scale.set(t.r / .5, t.l, t.r / .5); o.updateMatrix(); put(spike, o.matrix, c, k, t.own); } };
  pin(extra.teeth, [.4, .38, .29], 1); pin(extra.claws, [.04, .04, .035], 2);
  for (const e of extra.eyes) put(new T.SphereGeometry(e.r, 14, 10), new T.Matrix4().makeTranslation(...e.at), [.006, .006, .009], 3, 'head');
  const hp = J.head.p, glint = extra.eyes.map((e) => { const d = new T.Vector3(...e.at).sub(hp).normalize(); return new T.Vector3(...e.at).addScaledVector(d, e.r + .03).sub(hp).toArray(); });          // where each eye catches the light, from the head's joint
  return { bones: BONES.map(([name, parent, at]) => ({ name, parent, at, turn: BIND.r[name] ?? [0, 0, 0] })), glint, pos, nrm, col, kind, ridge: new Array(pos.length / 3).fill(0), si, sw, idx };
}
/* beast.bin, as art/rig.py writes it: the length of a line of JSON, the JSON (the bones, and for each of two meshes, fine and coarse, where each list starts and how it is packed), then the lists, packed small:
   places as 16-bit steps across the box they lie in, normals, colors and weights as bytes */
export async function rigFile(url = 'beast.bin') {
  try { const r = await fetch(url); if (!r.ok) return null; const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    const open = (L) => { const d = {}; for (const [k, [type, off, len, a, b]] of Object.entries(L)) { const raw = new ({ f: Float32Array, i: Uint32Array, h: Uint16Array, b: Uint8Array, B: Uint8Array, c: Int8Array, k: Int8Array })[type](buf.slice(off, off + len * { f: 4, i: 4, h: 2 }[type] || off + len));
      d[k] = type === 'h' ? Float32Array.from(raw, (v, i) => a[i % 3] + v / 65535 * b[i % 3]) : type === 'b' ? Float32Array.from(raw, (v) => v / 255) : type === 'c' ? Float32Array.from(raw, (v) => v / 127) : type === 'k' ? Float32Array.from(raw) : raw; } return d; };
    return rigged = { bones: head.bones, glint: head.glint, ...open(head.meshes[0]), low: open(head.meshes[1]) }; } catch (e) { return null; }
}
let rigged = null;
// the creature's own skin for the game's light: a few flat tones, wet highlights with hard edges, and lights of its own (a fire under it, a lantern burning behind it) that leave the far side black
export const beastMat = (U = {}) => new T.ShaderMaterial({
  uniforms: { ...studio(), ...U, uLitP: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 0, 1)) }, uLitC: { value: [0, 1, 2].map(() => new T.Vector3()) }, uShade: { value: 0 }, uRim: { value: new T.Vector3() }, uWetK: { value: 1 } },
  vertexShader: /* glsl */`attribute vec3 aCol; attribute float aKind, aRidge; varying vec3 vW, vN, vC; varying float vKind, vRidge;
#include <skinning_pars_vertex>
void main(){ vec3 transformed=position; vec3 objectNormal=normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
  vec4 w=modelMatrix*vec4(transformed,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal); vC=aCol; vKind=aKind; vRidge=aRidge; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: common + /* glsl */`
varying vec3 vW, vN, vC; varying float vKind, vRidge; uniform vec4 uLitP[3]; uniform vec3 uLitC[3]; uniform float uShade, uWetK; uniform vec3 uRim;
float band(float v, float n){ return floor(clamp(v,0.,1.)*n+.5)/n; }
const vec3 LUM=vec3(.3,.59,.11);
void main(){ vec3 n=normalize(vN), V=normalize(cameraPosition-vW); if(dot(n,V)<-.2) n=-n; vec3 alb=vC; float gloss=(vKind>2.5?0.:vKind>1.5?1.5:vKind>.5?.7:vKind<-.5?.12:1.)*uWetK, ridge=.3+1.4*vRidge;
  float fr=1.-max(dot(n,V),0.); vec3 r=reflect(-V,n);
  // dark wet flesh: the day and the lamps light it only so far, and coldly; it never shows a broad bright side
  vec3 c=light(alb,n,vW,0.); c=mix(c,vec3(dot(c,LUM))*vec3(.9,1.,1.04),.55); c/=1.+2.2*dot(c,LUM);
  c+=skyBase(vec3(r.x,abs(r.y),r.z))*band(pow(fr,3.),3.)*.32*gloss;          // it gives back the sky where it turns away
  c+=uKey*step(.992,dot(n,normalize(uKeyDir+V)))*.5*gloss*ridge;
  for(int i=0;i<3;i++){ vec3 d=uLampP[i].xyz-vW; float l=length(d); d/=l; c+=uLampC[i]/(1.+pow(l/uLampP[i].w,2.))*step(.9965,dot(n,normalize(d+V)))*.45*gloss*ridge; }          // a lamp shows in it as small wet points, on the ridges most
  // its own lights (a fire under it, a lantern burning behind): they catch its edges and its wet ridges and leave the rest black
  for(int i=0;i<3;i++){ vec3 d=uLitP[i].xyz-vW; float l=length(d); d/=l; float at=1./(1.+pow(l/uLitP[i].w,2.)), nl=dot(n,d), back=max(-dot(d,V),0.), edge=step(.62,fr)*smoothstep(-.3,.2,nl)*(.3+.7*back), wet=step(.985,dot(n,normalize(d+V)))*gloss*ridge;
    c+=uLitC[i]*at*(alb*band(max(nl,0.),3.)*.38+(alb*.7+.05)*edge*1.9+wet*.5+alb*step(.8,vRidge)*max(nl,0.)*.8); }
  c=mix(c,vec3(.012,.014,.018),uShade)+uRim*smoothstep(.5,.86,fr)*(.5+.5*step(.82,fr));
  gl_FragColor=vec4(fogged(min(c,vec3(1.1)),vW),1.); }` });
// a plain gray day, for looking at it outside the game
const studio = () => ({ uTime: { value: 0 }, uCloudT: { value: 0 }, uRain: { value: 0 }, uPour: { value: 0 }, uTide: { value: 0 }, uFog: { value: 0 }, uZoom: { value: 1 }, uKindle: { value: 1 }, uDry: { value: new T.Vector4() }, uSwell: { value: new T.Vector4() }, uRun: { value: new T.Vector2() }, uSweep: { value: new T.Vector4() }, uLampP: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 0, 1)) }, uLampC: { value: [0, 1, 2].map(() => new T.Vector3()) },
  uKeyDir: { value: new T.Vector3(-.4, .7, .6).normalize() }, uKey: { value: new T.Vector3(.5, .5, .48) }, uAmb: { value: new T.Vector3(.5, .55, .58) }, uZen: { value: new T.Vector3(.2, .25, .28) }, uHor: { value: new T.Vector3(.35, .4, .42) }, uGlow: { value: new T.Vector3() }, uGlowDir: { value: new T.Vector3(0, 1, 0) } });
/* makeRig({ U }) gives { mesh (a SkinnedMesh), low (the same, coarse, on the same bones; show one or the other), bones (by name), glint (the two points of its eyes, on the head), material }. U: the game's shared light (E.U). Call rigFile() first to use Blender's version. */
let rigGeo = null;
export function makeRig({ U } = {}) {
  const d = rigged ??= rigData(); d.low ??= rigData(.032);
  rigGeo ??= [d, d.low].map((m) => { const g = new T.BufferGeometry(), A = (k, a, n, C = T.Float32BufferAttribute) => g.setAttribute(k, new C(a, n)); A('position', m.pos, 3); A('normal', m.nrm, 3); A('aCol', m.col, 3); A('aKind', m.kind, 1); A('aRidge', m.ridge, 1); A('skinIndex', m.si, 4, T.Uint16BufferAttribute); A('skinWeight', m.sw, 4); g.setIndex(new T.Uint32BufferAttribute(m.idx, 1)); return g; });
  const bones = {}, list = [], D = Math.PI / 180; for (const b of d.bones) { const o = new T.Bone(); o.name = b.name; o.position.set(...b.at); o.rotation.set(b.turn[0] * D, b.turn[1] * D, b.turn[2] * D, 'XYZ'); bones[b.name] = o; list.push(o); if (b.parent) bones[b.parent].add(o); }
  const material = beastMat(U), mesh = new T.SkinnedMesh(rigGeo[0], material), skel = new T.Skeleton(list); mesh.frustumCulled = false; mesh.add(bones.pelvis); mesh.updateMatrixWorld(true); mesh.bind(skel);
  const low = new T.SkinnedMesh(rigGeo[1], material); low.frustumCulled = false; low.bind(skel, mesh.bindMatrix); low.visible = false;          // the same body in a tenth of the triangles, for when it is small
  const glint = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(d.glint.flat(), 3)), new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })); glint.visible = false; glint.frustumCulled = false; bones.head.add(glint);
  return { mesh, low, bones, glint, material, data: d };
}
