// The creature, as one detailed model that every picture of it is drawn from (Dallin, Dec 6): the body of a ray made into a man,
// tall and slim, with unnaturally long limbs and fingers, with ray's skin (slate above, pale below, pale spots), a fold of skin from forearm to flank, long webbed hands with black hooked claws,
// and the head from his picture: a round hairless dome too big for the neck, large black eyes sunk in rings of folded skin, two short fins where ears would be,
// heavy dark lips, and row on row of fine teeth curving inward.
// Sculpted as a signed distance field (bones and muscles blended into one skin), meshed finely near the surface. Meters; it stands 3 m (10 ft) at full height.
// makeCreature({ pose, mouth, look }) gives a Group. look: 'skin' (lit by the scene's lights), 'shadow' (black, with a wet rim of light, for backlit scenes), or a material.
import * as T from 'three';

// ---- the skeleton: each joint hangs off its parent; turning a joint turns everything below it ----
const BONES = [
  ['pelvis', null, [0, 1.64, 0]], ['chest', 'pelvis', [0, .55, 0]], ['neck', 'chest', [0, .4, 0]], ['head', 'neck', [0, .2, .05]],
  ['shL', 'chest', [.38, .32, -.04]], ['elL', 'shL', [0, -.74, 0]], ['wrL', 'elL', [0, -.82, 0]], ['haL', 'wrL', [0, -.13, 0]],
  ['shR', 'chest', [-.38, .32, -.04]], ['elR', 'shR', [0, -.74, 0]], ['wrR', 'elR', [0, -.82, 0]], ['haR', 'wrR', [0, -.13, 0]],
  ['hipL', 'pelvis', [.15, -.06, 0]], ['knL', 'hipL', [0, -.76, 0]], ['anL', 'knL', [0, -.74, 0]], ['toL', 'anL', [0, -.07, .24]],
  ['hipR', 'pelvis', [-.15, -.06, 0]], ['knR', 'hipR', [0, -.76, 0]], ['anR', 'knR', [0, -.74, 0]], ['toR', 'anR', [0, -.07, .24]]];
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
};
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

// ---- the sculpture: a list of parts, each with a bound so far parts can be skipped ----
function sculpt(pose, mouth) {
  const J = skeleton(pose), P = (n) => J[n].p.toArray(), parts = [], extra = { teeth: [], claws: [], eyes: [] };
  const rows = (q) => { const m = new T.Matrix4().makeRotationFromQuaternion(q).transpose().elements; return [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]]; };
  let big = null;          // while the head is made, everything is scaled up about its middle
  const grow = (f, c, R, k) => { if (!big) return [f, c, R, k]; const { o, s } = big; return [(x, y, z) => s * f(o[0] + (x - o[0]) / s, o[1] + (y - o[1]) / s, o[2] + (z - o[2]) / s), c.map((v, i) => o[i] + (v - o[i]) * s), R * s, k * s]; };
  const add = (tag, f0, c0, R0, k0 = .05) => { const [f, c, R, k] = grow(f0, c0, R0, k0); parts.push({ tag, f, c, R, k, sub: false }); };
  const sub = (tag, f0, c0, R0, k0 = .02) => { const [f, c, R, k] = grow(f0, c0, R0, k0); parts.push({ tag, f, c, R, k, sub: true }); };
  const bigPin = (t) => { if (!big) return t; const { o, s } = big; return { ...t, at: t.at.map((v, i) => o[i] + (v - o[i]) * s), l: t.l * s, r: t.r * s }; };
  const mid = (a, b, t = .5) => a.map((v, i) => v + (b[i] - v) * t), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const cone = (tag, a, b, r1, r2, k) => add(tag, (x, y, z) => rcone(x, y, z, a, b, r1, r2), mid(a, b), len(a, b) / 2 + Math.max(r1, r2), k);
  const egg = (tag, c, r, q, k) => { const m = q ? rows(q) : null; add(tag, (x, y, z) => ellip(x, y, z, c, r, m), c, Math.max(...r), k); };
  const fin = (tag, a, b, c, th, k = .03) => { const m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i]) / 3); add(tag, (x, y, z) => tri(x, y, z, a, b, c) - th, m, Math.max(len(m, a), len(m, b), len(m, c)) + th, k); };
  const at = (n, v) => new T.Vector3(...v).applyQuaternion(J[n].q).add(J[n].p).toArray();          // a point in a joint's own frame
  // the trunk: a heavy pelvis, belly, a deep ribcage, and the great hump of shoulders the head sinks into
  egg('skin', at('pelvis', [0, .02, 0]), [.23, .19, .17], J.pelvis.q, .1);
  cone('skin', P('pelvis'), P('chest'), .19, .25, .12);
  egg('skin', at('chest', [0, .08, .03]), [.31, .3, .22], J.chest.q, .12);
  egg('skin', at('chest', [0, -.08, .1]), [.19, .17, .12], J.chest.q, .1);          // the pale belly, swelling forward
  cone('skin', P('shL'), P('shR'), .12, .12, .1);
  for (const s of ['L', 'R']) { cone('skin', at('neck', [0, .02, -.06]), P('sh' + s), .15, .1, .1); egg('skin', at('sh' + s, [0, -.03, 0]), [.13, .13, .12], J['sh' + s].q, .06); egg('skin', at('chest', [s === 'L' ? .17 : -.17, -.04, -.12]), [.12, .24, .08], J.chest.q, .1); }          // trapezius, deltoids, and the lats along the back
  cone('skin', at('neck', [0, -.06, -.02]), at('head', [0, -.12, -.06]), .15, .12, .1);          // the neck: thick, and short
  // arms: long, heavy, with a fold of skin from each forearm to the flank, like a ray's wing
  for (const s of ['L', 'R']) {
    const sh = P('sh' + s), el = P('el' + s), wr = P('wr' + s), ha = P('ha' + s), sg = s === 'L' ? 1 : -1;
    cone('skin', sh, el, .095, .068, .05); egg('skin', mid(sh, el, .45), [.072, .2, .075], J['sh' + s].q, .05);
    cone('skin', el, wr, .075, .042, .04); egg('skin', mid(el, wr, .3), [.065, .2, .062], J['el' + s].q, .04);
    fin('fin', mid(el, wr, .1), mid(el, wr, .62), at('pelvis', [sg * .24, .22, -.02]), .016, .05);          // the wing of skin, spread when the arm is up
    fin('fin', mid(el, wr, .1), at('pelvis', [sg * .24, .22, -.02]), at('chest', [sg * .3, .1, -.04]), .016, .05);
    // the hand: a long palm, four long fingers in three joints, webbed to the second knuckle, and a thumb
    cone('skin', wr, ha, .04, .044, .03); egg('skin', at('wr' + s, [0, -.07, 0]), [.05, .08, .025], J['wr' + s].q, .03);
    const hq = J['wr' + s].q, cu = pose.curl, tips = [];
    for (let i = 0; i < 4; i++) {
      const spread = (i - 1.5) * .17 * sg, base = at('wr' + s, [sg * (i - 1.5) * .032, -.13, 0]);
      let dir = new T.Vector3(Math.sin(spread), -Math.cos(spread), 0).applyQuaternion(hq), p = base, joints = [base];
      const axis = new T.Vector3(1, 0, 0).applyQuaternion(hq);
      for (const [l, r1, r2] of [[.17, .019, .016], [.14, .016, .013], [.1, .013, .009]]) { dir = dir.clone().applyAxisAngle(axis, -cu * .55); const q = [p[0] + dir.x * l, p[1] + dir.y * l, p[2] + dir.z * l]; cone('skin', p, q, r1, r2, .012); p = q; joints.push(q); }
      tips.push(joints); extra.claws.push({ at: p, dir: dir.clone().applyAxisAngle(axis, -.6).toArray(), l: .08, r: .011 });
    }
    for (let i = 0; i < 3; i++) { fin('web', tips[i][0], tips[i][2], tips[i + 1][2], .007, .015); fin('web', tips[i][0], tips[i + 1][0], tips[i + 1][2], .007, .015); }
    { const b = at('wr' + s, [sg * .05, -.04, .02]), d = new T.Vector3(sg * .5, -.6, .6).normalize().applyQuaternion(hq), m1 = [b[0] + d.x * .12, b[1] + d.y * .12, b[2] + d.z * .12], m2 = [m1[0] + d.x * .1, m1[1] + d.y * .1 - .02, m1[2] + d.z * .1]; cone('skin', b, m1, .024, .019, .015); cone('skin', m1, m2, .019, .013, .01); extra.claws.push({ at: m2, dir: d.toArray(), l: .05, r: .011 }); }
  }
  // legs: thick thighs, a heavy calf, and long webbed feet with three clawed toes
  for (const s of ['L', 'R']) {
    const hip = P('hip' + s), kn = P('kn' + s), an = P('an' + s), to = P('to' + s);
    cone('skin', hip, kn, .15, .085, .07); egg('skin', mid(hip, kn, .38), [.115, .28, .12], J['hip' + s].q, .08);
    cone('skin', kn, an, .085, .048, .05); egg('skin', at('kn' + s, [0, -.24, -.05]), [.075, .22, .08], J['kn' + s].q, .05);
    cone('skin', an, to, .06, .045, .04); egg('skin', mid(an, to, .5), [.07, .035, .13], J['an' + s].q, .04);
    const fq = J['an' + s].q, toes = [];
    for (let i = 0; i < 3; i++) { const a = (i - 1) * .3, d = new T.Vector3(Math.sin(a), -.15, Math.cos(a)).normalize().applyQuaternion(fq), b = at('an' + s, [(i - 1) * .035, -.07, .22]), e = [b[0] + d.x * .12, b[1] + d.y * .12, b[2] + d.z * .12]; cone('skin', b, e, .024, .015, .015); toes.push([b, e]); extra.claws.push({ at: e, dir: [d.x, d.y - .5, d.z], l: .05, r: .012 }); }
    for (let i = 0; i < 2; i++) fin('web', toes[i][0], toes[i][1], toes[i + 1][1], .007, .015);
  }
  // the head, in its own frame: x across, y up, z out through the face
  const hq = J.head.q, H = (v) => at('head', v), hm = rows(hq), m = mouth; big = { o: P('head'), s: 1.06 }; const n0 = { e: extra.eyes.length, t: extra.teeth.length };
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
    for (let i = 0; i < n; i++) { const t = -1.05 + 2.1 * (i + .5) / n, p = arc(t, y, rowZ), d = new T.Vector3(-Math.sin(t) * .25, dirY * (m > .3 || dirY < 0 ? 1 : .4), -.55).normalize().applyQuaternion(hq); extra.teeth.push({ at: p, dir: d.toArray(), l: l * (.7 + .3 * Math.cos(t * 1.3)) * (.85 + .3 * ((i * 7919) % 13) / 13), r: .0045 }); }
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
    else if (t === 'socket') c = [.13, .14, .16];
    else {
      const front = nx * fwd.x + nz * fwd.z, belly = Math.min(1, Math.max(0, (front - .45) * 2.2 * (y < J.chest.p.y + .25 && y > J.pelvis.p.y - .25 ? 1 : .35) + (-ny - .35) * 1.6)), spot = vnoise(x * 26, y * 26, z * 26) > .84 && belly < .3 ? .32 : 0, mott = .85 + .3 * vnoise(x * 7, y * 7, z * 7);
      const dark = [.2, .28, .3], pale = [.55, .6, .58]; c = dark.map((d, k) => (d + (pale[k] - d) * Math.max(belly * belly, spot)) * mott);
      if (t === 'fin' || t === 'web') c = c.map((q) => q * .85 + .02);
      v.set(x, y, z).sub(J.head.p).applyQuaternion(hInv);          // the two slits where a nose would be
      if (Math.abs(Math.abs(v.x) - .032) < .007 && v.y > -.075 && v.y < -.04 && v.z > .15) c = [.05, .05, .06];
      for (const s of scars) { const d = Math.hypot(x - s.x, y - s.y, z - s.z); if (d < .06) c = d < .025 ? [.32, .18, .18] : c.map((q, k) => q * .7 + [.4, .26, .25][k] * .3); }
    }
    col.set(c, i * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
}

// ---- the materials ----
export const skinMat = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .05 });          // wet: a tight, bright highlight
export const shadowMat = (rim = new T.Color(1, .6, .25), k = 1) => new T.ShaderMaterial({          // black, with a thin wet edge of light where it turns away from you
  uniforms: { uRim: { value: rim }, uK: { value: k } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-w.xyz); gl_Position=projectionMatrix*w; }',
  fragmentShader: 'uniform vec3 uRim; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f=1.-max(dot(normalize(vN),normalize(vV)),0.); float r=smoothstep(.5,.86,f)*uK; gl_FragColor=vec4(vec3(.012,.014,.018)+uRim*r*(.5+.5*step(.82,f)),1.); }' });

const made = new Map();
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
    built = { geo, teeth: pin(extra.teeth), claws: pin(extra.claws), eyes: extra.eyes, J };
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
  return g;
}
