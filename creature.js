// The creature: Dallin's own sculpture (ref/monster/monster.blend, its tail taken off), every picture of it drawn from this one model.
// art/monster.py lays the skeleton inside it and hangs the skin on the bones, and writes monster.bin; here it is posed. Meters; it stands 2.05 m, a head taller than a man.
// makeCreature({ pose, mouth, look }) gives a Group. look: 'skin' (lit by the scene's lights), 'shadow' (black, with a wet rim of light, for backlit scenes), or a material.
// Every joint turns: pelvis, waist, chest, neck, head, jaw; each arm's collarbone and shoulder blade (cl), shoulder (sh), elbow (el), wrist (wr) and every finger: four fingers a-d (a next the thumb) of three joints each (f1aL, f2aL, f3aL ...) and a thumb of two (t1L, t2L). A pose's curl hooks them all; a pose can also turn any one (r: { f1bL: [40, 0, 0] });
// each leg's hip, knee (kn), ankle (an) and toes (to). L is its own left.
import * as T from 'three';

const FILE = await fetch(new URL('./monster.bin', import.meta.url)).then((r) => { if (!r.ok) throw new Error('monster.bin: ' + r.status); return r.arrayBuffer(); });
const HLEN = new DataView(FILE).getUint32(0, true), HEAD = JSON.parse(new TextDecoder().decode(new Uint8Array(FILE, 4, HLEN))), list = (name, Type) => { const [at, len] = HEAD.lists[name]; return new Type(FILE.slice(4 + HLEN + at, 4 + HLEN + at + len)); };
const POS = list('pos', Float32Array), COL = new T.BufferAttribute(list('col', Uint16Array), 3, true), BONE = list('bone', Uint8Array), PULL = list('pull', Uint8Array), IDX = new T.BufferAttribute(list('idx', Uint32Array), 1);
// ---- the skeleton: each joint hangs off its parent; turning a joint turns everything below it. A limb's bone lies down its own length, so its turning is counted from hanging straight down ----
const BONES = HEAD.bones.map((b) => [b.name, b.parent, b.off]), SLOT = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const MOUTH = 0,          /* shut, unless a pose opens it (Dallin) */ CURL = .5;          // how far its jaws are open and its fingers hooked, as it was sculpted
/* the stance it was sculpted in: every joint's turning, in degrees */
const DIGIT = /^(f[123][a-d]|t[12])[LR]$/, HOOK = Object.fromEntries(HEAD.bones.filter((b) => DIGIT.test(b.name)).map((b) => [b.name, new T.Quaternion(...b.bind)]));          // each finger joint as it was sculpted: a little hooked
const BIND = { r: Object.fromEntries(HEAD.bones.filter((b) => b.name !== 'jaw' && b.name.slice(0, 2) !== 'cl' && !DIGIT.test(b.name)).map((b) => {          /* not the jaw or the fingers (those go by mouth and curl), nor the shoulder girdle (that follows the arm) */ const e = new T.Euler().setFromQuaternion(new T.Quaternion(...b.bind), 'XYZ'); return [b.name, [e.x, e.y, e.z].map((v) => v * 180 / Math.PI)]; })), curl: CURL, mouth: MOUTH };
// poses: degrees about x (forward is +), y, z (out from the body is + on the left, - on the right), per joint; curl: how far the fingers hook
export const POSES = {
  stand: { r: { pelvis: [6, 0, 0], chest: [12, 0, 0], neck: [-6, 0, 0], head: [-8, 0, 0], shL: [-10, 0, 10], shR: [-6, 0, -10], elL: [-20, 0, 0], elR: [-16, 0, 0], wrL: [0, 0, -6], wrR: [0, 0, 6], hipL: [-22, 0, 3], hipR: [-22, 0, -3], knL: [32, 0, 0], knR: [32, 0, 0], anL: [-12, 0, 0], anR: [-12, 0, 0] }, curl: .55, mouth: 0 },
  // up on the gallery rail, the head bowed to glare down at you, both arms flung up and out, jaws wide: the rage
  rage: { r: { pelvis: [4, 0, 0], chest: [10, 0, 0], neck: [14, 0, 0], head: [12, 0, 0], shL: [-12, 0, 132], shR: [-12, 0, -132], elL: [-12, 0, 28], elR: [-12, 0, -28], wrL: [-10, 0, 10], wrR: [-10, 0, -10], hipL: [-12, 0, 8], hipR: [-12, 0, -8], knL: [20, 0, 0], knR: [20, 0, 0], anL: [-8, 0, 0], anR: [-8, 0, 0] }, curl: .2, mouth: 1 },
  // at the rail, its long hands on it, the head bowed to look down
  rail: { r: { pelvis: [4, 0, 0], chest: [14, 0, 0], neck: [12, 0, 0], head: [16, 0, 0], shL: [-38, 0, 14], shR: [-38, 0, -14], elL: [-55, 0, 0], elR: [-55, 0, 0], wrL: [20, 0, 0], wrR: [20, 0, 0], hipL: [-8, 0, 4], hipR: [-8, 0, -4], knL: [12, 0, 0], knR: [12, 0, 0] }, curl: .6, mouth: .3 },
  // its arms held straight out to the sides, the head thrust out and down at you, screaming
  spread: { r: { pelvis: [2, 0, 0], chest: [6, 0, 0], neck: [18, 0, 0], head: [10, 0, 0], shL: [-22, 0, 64], shR: [-22, 0, -64], elL: [-52, 0, 6], elR: [-52, 0, -6], wrL: [-14, 0, 10], wrR: [-14, 0, -10], hipL: [-6, 0, 10], hipR: [-6, 0, -10], knL: [14, 0, 0], knR: [14, 0, 0], anL: [-6, 0, -8], anR: [-6, 0, 8] }, curl: .05, mouth: 1 },
  // running at you: low, the head thrust out, one arm reaching
  run: { r: { pelvis: [24, 0, 0], chest: [14, 0, 0], neck: [10, 0, 0], head: [-42, 0, 0], shL: [-75, 0, 14], shR: [30, 0, -12], elL: [-30, 0, 0], elR: [-55, 0, 0], wrL: [-10, 0, 0], wrR: [0, 0, 0], hipL: [-12, 0, 4], hipR: [-75, 0, -4], knL: [70, 0, 0], knR: [55, 0, 0], anL: [20, 0, 0], anR: [-20, 0, 0] }, curl: .7, mouth: .75 },
  /* the hunter (Dallin: natural, and like a predator). Coiled on its haunches, hands on the ground, the head up and fixed on you: the moment before it comes */
  crouch: { ground: true, air: 0, r: { pelvis: [48, 0, 0], chest: [26, 0, 0], neck: [-10, 0, 0], head: [-58, 0, 0], shL: [-80, 0, 18], shR: [-88, 0, -16], elL: [-14, 0, 0], elR: [-8, 0, 0], wrL: [42, 0, 0], wrR: [42, 0, 0], hipL: [-112, 0, 14], hipR: [-104, 0, -14], knL: [124, 0, 0], knR: [116, 0, 0], anL: [-60, 0, 0], anR: [-60, 0, 0] }, curl: .35, mouth: .6 },
  /* the bound, on all fours, as a big cat or a bear comes (Muybridge): gathered, the hind feet coming in under it and the back arched; flung out long, off the ground, arms reaching; and down onto its hands, the hind legs trailing */
  lope1: { ground: true, air: 0, r: { pelvis: [52, 0, 0], chest: [30, 0, 0], neck: [-10, 0, 0], head: [-56, 0, 0], shL: [-80, 0, 20], shR: [-94, 0, -18], elL: [-55, 0, 0], elR: [-48, 0, 0], wrL: [35, 0, 0], wrR: [35, 0, 0], hipL: [-104, 0, 8], hipR: [-90, 0, -8], knL: [72, 0, 0], knR: [60, 0, 0], anL: [-22, 0, 0], anR: [-24, 0, 0] }, curl: .35, mouth: .6 },
  lope2: { ground: true, air: 1.1, r: { pelvis: [62, 0, 0], chest: [8, 0, 0], neck: [-8, 0, 0], head: [-52, 0, 0], shL: [-92, 0, 10], shR: [-78, 0, -10], elL: [-30, 0, 0], elR: [-42, 0, 0], wrL: [-10, 0, 0], wrR: [-10, 0, 0], hipL: [20, 0, 6], hipR: [5, 0, -6], knL: [30, 0, 0], knR: [45, 0, 0], anL: [40, 0, 0], anR: [35, 0, 0] }, curl: .3, mouth: .95 },
  lope3: { ground: true, air: 0, r: { pelvis: [70, 0, 0], chest: [14, 0, 0], neck: [-12, 0, 0], head: [-55, 0, 0], shL: [-105, 0, 18], shR: [-120, 0, -16], elL: [-50, 0, 0], elR: [-42, 0, 0], wrL: [40, 0, 0], wrR: [40, 0, 0], hipL: [-10, 0, 6], hipR: [-30, 0, -6], knL: [70, 0, 0], knR: [80, 0, 0], anL: [20, 0, 0], anR: [20, 0, 0] }, curl: .3, mouth: .7 },
  /* the spring, at the last: off the ground, arms wide and forward, every claw open, the jaws as wide as they go */
  pounce: { ground: true, air: 1.2, r: { pelvis: [40, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [-38, 0, 0], shL: [-120, 0, 50], shR: [-120, 0, -50], elL: [-35, 0, 0], elR: [-35, 0, 0], wrL: [-30, 0, 0], wrR: [-30, 0, 0], hipL: [30, 0, 10], hipR: [18, 0, -10], knL: [40, 0, 0], knR: [55, 0, 0], anL: [40, 0, 0], anR: [40, 0, 0] }, curl: .1, mouth: 1 },
};
POSES.stand = { r: { ...BIND.r }, curl: CURL, mouth: MOUTH };
/* the same pose on the other side: left for right */
/* turning about (Dallin: it turned like a thing on a turntable). A living thing turns from the head: the head comes round first, then the neck, the chest, the waist, and only then the feet, stepped round under it one at a time, the body unwinding as they catch up. `turn0`..`turn3`: looking back over its shoulder, further each one, feet still. `turnA`..`turnD`: the same twist easing off, and `…u` the same with a foot picked up to step. Written turning to its right; mirror() gives the other way. */
{ const tw = (k, lift) => { const P = structuredClone(POSES.stand), r = P.r, y = (j, d) => { r[j] = [(r[j] ?? [0, 0, 0])[0], -d * k, (r[j] ?? [0, 0, 0])[2]]; }; y('waist', 14); y('chest', 22); y('neck', 34); y('head', 42); r.head[2] = 6 * k; r.shL = [-10 + 14 * k, 0, 10]; r.shR = [-6 - 18 * k, 0, -10 - 8 * k]; r.elR = [-16 - 24 * k, 0, 0];          /* the far arm swings across with the chest, the near one draws back */
    if (lift) { const s = lift; r['hip' + s] = [-44, 0, s === 'R' ? -12 : 8]; r['kn' + s] = [66, 0, 0]; r['an' + s] = [-4, 0, 0]; r.pelvis = [6, 0, s === 'R' ? 3 : -3]; } return P; };
  [.3, .62, .88, 1].forEach((k, i) => { POSES['turn' + i] = tw(k); }); [[1, 'R'], [.78, 'L'], [.5, 'R'], [.2, 'L']].forEach(([k, s], i) => { const n = 'turn' + 'ABCD'[i]; POSES[n + 'u'] = tw(k, s); POSES[n] = tw(k * .86); }); }
export const mirror = (P) => ({ ...P, r: Object.fromEntries(Object.entries(P.r).map(([k, v]) => [/[LR]$/.test(k) ? k.slice(0, -1) + (k.endsWith('L') ? 'R' : 'L') : k, [v[0], -v[1], -v[2]]])) });
POSES.run2 = mirror(POSES.run);
/* How it goes on two legs: as a hunting animal does, not a man (Dallin). The spine carried forward and low, the head out in front and held dead level on what it hunts while the body turns under it,
   the knees never straight, each foot lifted high and folded, reached out and set down toes first (a stalking cat, a heron, a monitor lizard walking), the arms not swinging but held ready, hooked, in front.
   Each moment gives, for each leg, where its thigh points (degrees from straight down, forward is -), how far the knee is bent, how the foot lies (0 flat, + toes down) and the toes;
   the second half of a stride is the first with the sides changed. w1-w8: the prowl. r1-r6: the run, flat out, trunk level, off the ground between strides. Marked ground: the lowest foot is always on the floor. */
{ const flip = (m) => ({ ...m, L: m.R, R: m.L, turn: -m.turn, arm: -m.arm }), leg = (s, [th, kn, ft, to], lean) => ({ ['hip' + s]: [th - lean, 0, s === 'L' ? 2.5 : -2.5],          /* the feet fall close under it, nearly in one line: a walk, not a waddle (Dallin) */ ['kn' + s]: [kn, 0, 0], ['an' + s]: [ft - th - kn, 0, 0], ['to' + s]: [to, 0, 0] });
  const gait = (name, keys, { lean, chest, neck, head, sh, el, wr, curl, mouth, sway }) => [...keys, ...keys.map(flip)].forEach((m, i) => { POSES[name + (i + 1)] = { ground: true, air: m.air ?? 0, curl, mouth, r: { ...leg('L', m.L, lean), ...leg('R', m.R, lean),
    pelvis: [lean, m.turn * .55, -m.turn * sway], waist: [0, 0, m.turn * sway], chest: [chest, -m.turn * .8, 0], neck: [neck, m.turn * .3, 0], head: [head, m.turn * .3, 0],          /* the hips turn with the stride, the chest against them, the head not at all */
    shL: [sh + m.arm, 0, 16], shR: [sh - m.arm, 0, -16], elL: [el - m.arm * .6, 0, 0], elR: [el + m.arm * .6, 0, 0], wrL: [wr, 0, 0], wrR: [wr, 0, 0] } }; });
  /* the toes (Dallin: it walked like a duck, on stiff paddles). A foot rolls: while the heel lifts behind, the toes stay flat on the floor and bend back at the ball (toes = minus the foot's own angle), right up to the push; in the air they hang and curl; reaching, they lift, and come down flat a moment before the heel */
  gait('w', [{ L: [-34, 40, 12, -12], R: [18, 30, 35, -35], turn: 9, arm: 9 }, { L: [-24, 52, 0, 0], R: [28, 50, 58, -58], turn: 5, arm: 5 }, { L: [-5, 44, 0, 0], R: [-18, 80, 26, 28], turn: 0, arm: 0 }, { L: [8, 36, 8, -8], R: [-40, 60, 15, -20], turn: -5, arm: -6 }],          /* the swinging foot clears the floor and no more: no high step */
    { lean: 26, chest: 12, neck: -12, head: -26, sh: -38, el: -62, wr: 18, curl: .3, mouth: .5, sway: .12 });
  gait('r', [{ L: [-30, 45, 10, -10], R: [35, 110, 70, 32], turn: 8, arm: 18, air: 0 }, { L: [25, 25, 50, -50], R: [-55, 115, 20, 14], turn: 0, arm: 0, air: .03 }, { L: [40, 70, 80, 36], R: [-62, 70, 0, -20], turn: -7, arm: -16, air: .16 }],
    { lean: 38, chest: 14, neck: -18, head: -32, sh: -55, el: -80, wr: 10, curl: .25, mouth: .9, sway: .1 }); }
/* the game's own names for these: g1-g6, the prowl in six moments (it used to be a lame walk; Dallin: a predator's, natural); s1-s6, stalking: the same, sunk part way into the crouch, slower and lower */
for (let i = 0; i < 6; i++) { const t = i / 6 * 8, a = Math.floor(t), g = blend(POSES['w' + (a + 1)], POSES['w' + ((a + 1) % 8 + 1)], t - a); POSES['g' + (i + 1)] = g; POSES['s' + (i + 1)] = { ...blend(g, POSES.crouch, .4), ground: true, air: 0, curl: .3, mouth: .4 }; }
/* gathered to spring: sunk right down on its haunches, the arms drawn back, the head low */
POSES.coil = { ground: true, air: 0, r: { pelvis: [56, 0, 0], chest: [22, 0, 0], neck: [-12, 0, 0], head: [-64, 0, 0], shL: [-46, 0, 22], shR: [-52, 0, -20], elL: [-70, 0, 0], elR: [-64, 0, 0], wrL: [20, 0, 0], wrR: [20, 0, 0], hipL: [-124, 0, 14], hipR: [-116, 0, -14], knL: [138, 0, 0], knR: [130, 0, 0], anL: [-70, 0, 0], anR: [-70, 0, 0] }, curl: .2, mouth: .3 };
/* The shoulder, as a real one moves (scapulohumeral rhythm, Inman 1944): the arm turns on the ball in the shoulder, and past the first 30 degrees of lifting it the collarbone and
   shoulder blade go with it, one degree for every two of the arm's, the point of the shoulder rising and drawing in toward the neck; reaching forward draws it forward, reaching back draws it back.
   A pose says only where the arm goes (sh); the girdle (cl) follows from that, unless the pose turns it itself. */
const WAS = {};
function girdle(R) {
  const d2r = Math.PI / 180, out = { ...R }, Q = (e) => new T.Quaternion().setFromEuler(new T.Euler(e[0] * d2r, e[1] * d2r, e[2] * d2r, 'XYZ'));
  for (const [s, sg] of [['L', 1], ['R', -1]]) {
    if (R['cl' + s] || !SLOT['cl' + s]) continue;
    const arm = Q(R['sh' + s] ?? [0, 0, 0]), d = new T.Vector3(0, -1, 0).applyQuaternion(arm), lift = Math.acos(Math.max(-1, Math.min(1, -d.y))) / d2r;          // how far the arm is from hanging, whichever way
    const was = (WAS[s] ??= (() => { const b = new T.Vector3(0, -1, 0).applyQuaternion(Q(BIND.r['sh' + s])); return b.z > 0 ? b.z * 18 : b.z * 12; })());          // where the sculpture's own arm already had it drawn to: counted from there
    const up = Math.min(48, Math.max(0, lift - 30) / 3 * 1.5), fore = (d.z > 0 ? d.z * 18 : d.z * 12) - was, cl = Q([0, -sg * fore, sg * up]), e = new T.Euler().setFromQuaternion(cl.clone().invert().multiply(arm), 'XYZ');
    out['cl' + s] = [0, -sg * fore, sg * up]; out['sh' + s] = [e.x / d2r, e.y / d2r, e.z / d2r];          // the arm still ends up where the pose put it
  }
  return out;
}
function skeleton(pose, mouth = pose.mouth ?? MOUTH) {
  const J = {}, R = girdle(pose.r), d2r = Math.PI / 180, curl = ((pose.curl ?? CURL) - CURL) * 55, jaw = (mouth - MOUTH) * 40;          // the fingers hook, and the jaw drops, as far as the pose says
  for (const [n, p, off] of BONES) {
    const e = R[n] ?? (n === 'jaw' ? [jaw, 0, 0] : HOOK[n] ? [n[0] === 't' ? curl * .6 : curl, 0, 0] : [0, 0, 0]), q = new T.Quaternion().setFromEuler(new T.Euler(e[0] * d2r, e[1] * d2r, e[2] * d2r, 'XYZ'));
    if (HOOK[n]) q.premultiply(HOOK[n]);          /* a finger joint's turning is counted from how it was sculpted: x hooks it toward the palm, z spreads it */
    if (!p) J[n] = { p: new T.Vector3(...off), q };
    else { const P = J[p]; J[n] = { p: new T.Vector3(...off).applyQuaternion(P.q).add(P.p), q: P.q.clone().multiply(q) }; }
  }
  return J;
}
const REST = skeleton(BIND), UNDO = BONES.map(([n]) => new T.Matrix4().compose(REST[n].p, REST[n].q, new T.Vector3(1, 1, 1)).invert());
/* the skin, carried to where the bones of a pose are: each point by the (up to four) bones that hold it */
function skin(J) {
  const M = new Float32Array(BONES.length * 12), m = new T.Matrix4(), one = new T.Vector3(1, 1, 1), n = POS.length / 3, out = new Float32Array(POS.length); let low = Infinity;
  BONES.forEach(([nm], i) => { const e = m.compose(J[nm].p, J[nm].q, one).multiply(UNDO[i]).elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) M[i * 12 + r * 4 + c] = e[c * 4 + r]; });
  for (let i = 0; i < n; i++) {
    const x = POS[i * 3], y = POS[i * 3 + 1], z = POS[i * 3 + 2]; let X = 0, Y = 0, Z = 0;
    for (let k = 0; k < 4; k++) { const w = PULL[i * 4 + k] / 255; if (!w) continue; const b = BONE[i * 4 + k] * 12; X += w * (M[b] * x + M[b + 1] * y + M[b + 2] * z + M[b + 3]); Y += w * (M[b + 4] * x + M[b + 5] * y + M[b + 6] * z + M[b + 7]); Z += w * (M[b + 8] * x + M[b + 9] * y + M[b + 10] * z + M[b + 11]); }
    out[i * 3] = X; out[i * 3 + 1] = Y; out[i * 3 + 2] = Z; if (Y < low) low = Y;
  }
  return { pos: out, low };
}
export const skinMat = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .05 });          // wet: a tight, bright highlight
export const shadowMat = (rim = new T.Color(1, .6, .25), k = 1) => new T.ShaderMaterial({          // black, with a thin wet edge of light where it turns away from you. Teeth and claws are instanced: each must go to its own place, or all of them pile up as one cone at its feet
  uniforms: { uRim: { value: rim }, uK: { value: k } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p; n=mat3(instanceMatrix)*n;\n#endif\nvec4 w=modelViewMatrix*p; vN=normalize(normalMatrix*n); vV=normalize(-w.xyz); gl_Position=projectionMatrix*w; }',
  fragmentShader: 'uniform vec3 uRim; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f=1.-max(dot(normalize(vN),normalize(vV)),0.); float r=smoothstep(.5,.86,f)*uK, broad=smoothstep(.08,.92,f)*uK; gl_FragColor=vec4(vec3(.012,.014,.018)+uRim*(broad*.2+r*(.3+.5*step(.82,f))),1.); }' });

const made = new Map(); let floorY = null;
/* a pose part way between two others, every joint turned that far: 'g1>g2:.5'. For in-between frames, so it moves smoothly (Dallin) */
export function blend(a, b, t) { return typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => blend(v, b[i] ?? v, t)) : a && b && typeof a === 'object' ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, k in a && k in b ? blend(a[k], b[k], t) : a[k] ?? b[k]])) : t < .5 ? a : b; }
export const poseOf = (name) => { const m = /^(\w+)>(\w+):([\d.]+)$/.exec(name); return m ? blend(POSES[m[1]] ?? POSES.stand, POSES[m[2]] ?? POSES.stand, +m[3]) : POSES[name] ?? POSES.stand; };
export function makeCreature({ pose = 'stand', mouth, look = 'skin' } = {}) {
  const named = typeof pose === 'string', P = named ? poseOf(pose) : pose, m = mouth ?? P.mouth ?? MOUTH, id = pose + '|' + m;          /* pose: a name, or a pose itself ({ r: { joint: [x, y, z] }, curl, mouth }), which is made fresh each time and not kept */
  let built = named ? made.get(id) : null;
  if (!built) {
    const J = skeleton(P, m), { pos, low } = skin(J), geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', COL); geo.setIndex(IDX); geo.computeVertexNormals();
    const turn = new T.Matrix4().compose(J.head.p, J.head.q, new T.Vector3(1, 1, 1)).multiply(UNDO[SLOT.head]);
    built = { geo, J, low, eyes: HEAD.eyes.map((e) => new T.Vector3(...e).applyMatrix4(turn)) }; if (named) made.set(id, built);
  }
  const g = new T.Group(), shadow = look === 'shadow', mat = shadow ? shadowMat() : look === 'skin' ? skinMat() : look;
  g.add(new T.Mesh(built.geo, mat));
  { const at = []; for (const e of built.eyes) at.push(...e.clone().addScaledVector(e.clone().sub(built.J.head.p).normalize(), .03).toArray());          // the eyes catching the light: a point each, always a pixel or two across
    const gl = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)), new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })); gl.visible = false; g.add(gl); g.userData.glint = gl; }
  g.userData.joints = built.J; g.userData.material = mat;
  if (P.ground) { floorY ??= skin(REST).low; const up = floorY - built.low + (P.air ?? 0); for (const c of g.children) c.position.y += up; g.userData.up = up; }          /* a pose marked ground is set down on whatever of it is lowest, its hands or its feet, where the standing one's feet are; air lifts it off that, for the bound */
  return g;
}
