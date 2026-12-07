// The creature alive: the rigged model (creature.js) moved like an animal. It is shown as stop motion, twelve held frames a second, but underneath it moves all the time:
// its feet are planted on the ground and stay where they land, its hips ride over them, its right leg is stiff (canon: an old harpoon wound), its spine turns against its hips,
// its arms and head arrive late and swing on, it breathes, and its head stays fixed on whatever it is watching while the body moves under it, as a hunting animal's does.
//   const b = makeBeast({ U: E.U, ground: (x, z) => y }); scene.add(b.root); b.place(x, z, yaw); b.play('idle'); b.lookAt(vec); await b.moveTo(x, z, { gait: 'charge' }); b.tick(seconds)
// Places are in the units of whatever root is added to (the island: feet, y up). Inside, the body is in meters; it stands 3 m.
// Clips: idle stalk charge climb turn rise roar smash reach rail wheel drop (CLIPS and GAITS, below). See them at ?stage=CLIP (stage.js).
import * as T from 'three';
import { makeRig, rigFile } from './creature.js?v=7ef96266bc';
export const STOP = 12, beastReady = () => rigFile();          // await beastReady() first, to use Blender's version of the skin (beast.bin)

const D = Math.PI / 180, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = (a) => a - TAU * Math.round(a / TAU), fr = (v) => v - Math.floor(v);
const bump = (p, c, w) => { const d = fr(p - c + .5) - .5; return Math.abs(d) < w ? .5 + .5 * Math.cos(Math.PI * d / w) : 0; }, wave = (p, c = 0) => Math.cos(TAU * (p - c));          // for things that come round once a stride
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const THIGH = .76, SHIN = .74, UPPER = .74, FORE = .82, REACH = (THIGH + SHIN) * .995, TOE = new T.Vector3(0, -.07, .24), HEEL = new T.Vector3(0, -.11, -.07), HIP = { L: new T.Vector3(.15, -.06, 0), R: new T.Vector3(-.15, -.06, 0) }, STIFF = 1.455;          // the stiff leg is never much shorter than this, hip to ankle
const BALL = .21, SIDES = ['L', 'R'], SG = { L: 1, R: -1 };

// ---- poses: degrees about x (forward is +), y (to its left is +), z, for each joint, as in creature.js; and h: how high the hips ride, px pz: how far they sit off the middle of its stance,
// mouth (0 shut, 1 wide, 1.5 the roar), curlL curlR (fingers), look (how fixed the head is on what it watches), crane (the neck thrust forward), breath, shake, stiff (how stiff the bad leg is held),
// footL footR (1: the foot is on the ground and the leg follows it; 0: the leg hangs free, by hip kn an), handL handR (1: the hand goes where it is sent), rx ry rz ryaw: the whole body moved from where the clip began ----
const REST = { pelvis: [14, 0, 0], waist: [14, 0, 0], chest: [18, 0, 0], neck: [14, 0, 0], head: [-26, 0, 0], shL: [-42, 0, 9], elL: [-12, 0, 0], wrL: [0, 0, -6], shR: [-40, 0, -12], elR: [-30, 0, 0], wrR: [0, 0, 6],
  hipL: [-22, 0, 3], knL: [32, 0, 0], anL: [-12, 0, 0], hipR: [-10, 0, -6], knR: [8, 0, 0], anR: [0, 0, 0],
  h: 1.45, px: .03, pz: .02, mouth: .28, curlL: .5, curlR: .62, look: 1, crane: 10, breath: 1, shake: 0, stiff: 1, footL: 1, footR: 1, handL: 0, handR: 0, rx: 0, ry: 0, rz: 0, ryaw: 0, nod: 0, sway: 1, eyeAim: 0 };
const KEYS = Object.keys(REST), pose = (o = {}, base = REST) => { const p = {}; for (const k of KEYS) p[k] = Array.isArray(REST[k]) ? [...(o[k] ?? base[k])] : o[k] ?? base[k]; return p; };
const blend = (a, b, t, out = {}) => { for (const k of KEYS) { if (Array.isArray(a[k])) { const o = out[k] ??= [0, 0, 0]; for (let i = 0; i < 3; i++) o[i] = mix(a[k][i], b[k][i], t); } else out[k] = mix(a[k], b[k], t); } return out; };
// what trails: the further a joint is from the hips, the later it does what it's told
const LAG = { neck: .03, head: .06, shL: .04, shR: .05, elL: .09, elR: .1, wrL: .15, wrR: .16, curlL: .2, curlR: .2 };

// ---- clips: poses at moments. Between them every joint follows a curve that stops at a pose, or runs on through it if the pose is marked to pass ----
function clip(dur, keys, o = {}) { let last = REST; const ks = keys.map(([t, p, pass]) => ({ t, p: last = pose(p, last), pass: !!pass })); return { dur, keys: ks, ...o }; }
function sample(c, k, i, t) {          // channel k (part i of it, if it has three) at time t
  const K = c.keys, v = (n) => i < 0 ? K[n].p[k] : K[n].p[k][i]; if (t <= K[0].t) return v(0); const N = K.length - 1; if (t >= K[N].t) return v(N);
  let n = 0; while (K[n + 1].t < t) n++; const a = K[n], b = K[n + 1], d = b.t - a.t, u = (t - a.t) / d, va = v(n), vb = v(n + 1);
  const ma = a.pass && n > 0 ? (vb - v(n - 1)) / (b.t - K[n - 1].t) * d : 0, mb = b.pass && n < N ? (v(n + 2) - va) / (K[n + 2].t - a.t) * d : 0, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * va + (u3 - 2 * u2 + u) * ma + (-2 * u3 + 3 * u2) * vb + (u3 - u2) * mb;
}
function at(c, t, out) { for (const k of KEYS) { const tt = Math.max(0, t - (c.tight ? 0 : LAG[k] ?? 0)); if (Array.isArray(REST[k])) { const o = out[k] ??= [0, 0, 0]; for (let i = 0; i < 3; i++) o[i] = sample(c, k, i, tt); } else out[k] = sample(c, k, -1, tt); } return out; }

const CROUCH = { pelvis: [38, 0, 0], waist: [26, 0, 0], chest: [24, 0, 0], neck: [20, 0, 0], head: [8, 0, 0], shL: [-62, 0, 12], elL: [-38, 0, 0], shR: [-56, 0, -14], elR: [-50, 0, 0], h: 1.0, pz: -.1, px: .06, look: 0, crane: 0, curlL: .7, curlR: .7, mouth: .2, stiff: .25, breath: .7, sway: 0 };
export const CLIPS = {
  // standing, breathing, watching
  idle: clip(4, [[0, {}], [4, {}]], { loop: true, settle: true }),
  // bent over something on the ground, feeding or searching; then it knows you're there. The head comes up first, alone. Then the hips lift, the back unrolls a joint at a time, the arms drag off the thing, and it stands over you
  rise: clip(4.2, [[0, CROUCH], [.25, CROUCH], [.75, { head: [-12, 0, 6], neck: [8, 0, 0], look: 1, mouth: .32 }], [1.5, { chest: [26, 0, 0], h: .98 }], [2.0, { pelvis: [26, 0, 0], waist: [28, 0, 0], chest: [30, 0, 0], h: 1.3, pz: -.04, shL: [-48, 0, 12], elL: [-22, 0, 0], shR: [-40, 0, -14], crane: 16, stiff: .7 }, 1],
    [2.6, { pelvis: [10, 0, 0], waist: [12, 0, 0], chest: [20, 0, 0], h: 1.6, pz: 0, shL: [-22, 0, 12], elL: [-16, 0, 0], shR: [-18, 0, -14], elR: [-40, 0, 0], curlL: .35, stiff: 1, mouth: .4 }, 1], [3.1, { pelvis: [4, 0, 0], waist: [3, 0, 0], chest: [4, 0, 0], h: 1.69, shL: [-8, 0, 16], shR: [-6, 0, -17], elL: [-22, 0, 0], crane: 4, breath: 1.6, mouth: .46 }], [4.2, { ...REST, breath: 1.4 }]],
    { stance: { L: [.2, .16, 12], R: [-.42, -.5, -34] }, steps: [[2.3, 'R', -.22, -.1, -20, .5, .05]], next: 'idle' }),
  // the roar: it gathers itself down and in, then throws everything open, the arms back and wide, the head driven forward on the neck, the jaws as wide as they go, and holds it shaking until its breath is gone
  roar: clip(4.2, [[0, {}], [.55, { pelvis: [16, 0, 0], waist: [8, 0, 0], chest: [2, 0, 0], neck: [-4, 0, 0], head: [-4, 0, 0], h: 1.4, pz: -.14, shL: [-30, 0, 6], shR: [-26, 0, -8], elL: [-84, 0, 0], elR: [-90, 0, 0], curlL: .95, curlR: .95, mouth: .02, look: .7, crane: -8, breath: 0, }],
    [.68, { h: 1.38, pz: -.16, mouth: .08 }], [.9, { pelvis: [22, 0, 0], waist: [14, 0, -2], chest: [10, 4, -3], h: 1.46, pz: .2, shL: [42, 0, 52], shR: [34, 0, -40], elL: [-46, 0, 0], elR: [-60, 0, 0], wrL: [-30, 0, 0], wrR: [-26, 0, 0], curlL: .0, curlR: .08, mouth: 1.6, look: 1, crane: 34, shake: 1, head: [-26, 0, 7] }],
    [1.1, { h: 1.42, pz: .26, shL: [36, 0, 60], shR: [28, 0, -48], crane: 40 }], [2.6, { pelvis: [26, 0, 0], waist: [18, 0, -2], chest: [16, 4, -3], h: 1.36, pz: .3, shL: [26, 0, 50], shR: [22, 0, -42], crane: 44, mouth: 1.5, shake: .8 }], [3.0, { mouth: .7, shake: 0, shL: [-14, 0, 22], shR: [-12, 0, -24], elL: [-34, 0, 0], curlL: .4, curlR: .5, crane: 22, breath: 2.2, pz: .14 }, 1], [4.2, { ...REST, breath: 2 }]], { steps: [[.74, 'L', .2, .46, 8, .2, .1]], next: 'idle' }),
  // it rears, both arms over its head, and brings its whole weight down on the thing in front of it (aimAt: about a meter and a half ahead, knee high)
  smash: clip(2.7, [[0, {}], [.22, { h: 1.44, chest: [22, 0, 0], shL: [-40, 0, 12], shR: [-36, 0, -14], mouth: .2, eyeAim: 1 }, 1], [.66, { pelvis: [-2, 0, 0], waist: [-10, 0, 0], chest: [-14, 0, 0], h: 1.71, pz: -.1, shL: [-14, 0, 164], shR: [-12, 0, -158], elL: [-58, 0, 0], elR: [-66, 0, 0], wrL: [-25, 0, 0], wrR: [-25, 0, 0], curlL: .1, curlR: .15, mouth: 1.15, crane: 0, look: .7, breath: 0, eyeAim: 1 }],
    [.8, { h: 1.73, pz: -.13, shL: [-8, 0, 168], shR: [-6, 0, -162], mouth: 1.25 }], [.93, { pelvis: [30, 0, 0], waist: [22, 0, 0], chest: [20, 0, 0], h: 1.2, pz: .3, shL: [-80, 0, 12], shR: [-76, 0, -14], elL: [-12, 0, 0], elR: [-18, 0, 0], wrL: [20, 0, 0], wrR: [20, 0, 0], curlL: .7, curlR: .75, mouth: .9, handL: 1, handR: 1, look: .8, stiff: .5, crane: 14 }],
    [1.04, { h: 1.27, pelvis: [26, 0, 0], chest: [14, 0, 0], mouth: 1.25 }, 1], [1.2, { h: 1.2, chest: [20, 0, 0], mouth: .8 }], [1.5, { h: 1.22, chest: [18, 0, 0], handL: 1, handR: 1, mouth: .45, eyeAim: 1 }], [1.7, { eyeAim: 0, handL: .9, handR: 1, h: 1.26 }], [2.7, { ...REST, breath: 1.8 }]], { steps: [[.78, 'L', .2, .6, 6, .15, .12]], next: 'idle', tight: false }),
  // one long hand comes for you: the shoulder first, then the elbow opens, then the wrist, and last the fingers spread, while the body leans in behind it
  reach: clip(3.4, [[0, {}], [.5, { chest: [14, 6, 0], shL: [-6, 0, 14], elL: [-50, 0, 0], curlL: .7, h: 1.54 }, 1], [1.5, { pelvis: [14, -6, 0], waist: [14, -8, 0], chest: [18, -14, -4], h: 1.46, pz: .12, px: .08, shL: [-78, 0, 16], elL: [-18, 0, 0], wrL: [-22, 0, 0], curlL: .04, handL: 1, shR: [10, 0, -16], elR: [-56, 0, 0], crane: 18, mouth: .36 }],
    [2.4, { pelvis: [18, -8, 0], chest: [20, -16, -5], h: 1.42, pz: .18, curlL: .12, mouth: .5 }], [2.9, { curlL: .62, wrL: [10, 0, 0] }], [3.4, {}]], { hold: true, point: true }),
  // at the gallery rail, its long hands on it, bowed over to look down at you
  rail: clip(5, [[0, { pelvis: [6, 0, 0], waist: [14, 0, 0], chest: [20, 0, 0], neck: [18, 0, 0], h: 1.58, pz: -.1, shL: [-40, 0, 16], shR: [-40, 0, -16], elL: [-50, 0, 0], elR: [-50, 0, 0], wrL: [24, 0, 0], wrR: [24, 0, 0], curlL: .85, curlR: .85, handL: 1, handR: 1, crane: 22 }], [5, {}]], { loop: true, settle: false, rail: true }),
  // struck or burned, it flinches away, throws an arm across its face, and wheels round (the turn itself is made by wheel(), below)
  wheel: clip(1.5, [[0, {}], [.14, { pelvis: [2, 0, 0], waist: [-6, 8, 0], chest: [-10, 12, 0], neck: [0, 0, 0], head: [-20, 30, 0], h: 1.6, pz: -.12, shL: [-70, 0, 40], elL: [-95, 0, 0], shR: [10, 0, -40], elR: [-30, 0, 0], curlL: .2, curlR: .2, mouth: 1.2, look: 0, crane: 0 }],
    [.4, { pelvis: [18, 0, 0], waist: [14, 14, 0], chest: [14, 16, 0], h: 1.34, shL: [-40, 0, 30], elL: [-80, 0, 0], shR: [20, 0, -50], mouth: .8 }, 1], [1.0, { pelvis: [30, 0, 0], waist: [14, 0, 0], chest: [14, 0, 0], h: 1.28, shL: [10, 0, 16], elL: [-50, 0, 0], shR: [-30, 0, -16], elR: [-60, 0, 0], mouth: .6, crane: 20 }, 1], [1.5, {}]], {}),
  // off an edge into the sea: it folds, tips, and goes in head first with its arms swept back along its flanks, like a ray
  drop: clip(2.0, [[0, {}], [.4, { pelvis: [34, 0, 0], waist: [24, 0, 0], chest: [20, 0, 0], h: 1.08, pz: .1, shL: [30, 0, 20], shR: [30, 0, -22], elL: [-40, 0, 0], curlL: .3, curlR: .3, look: .3, stiff: .3 }], [.62, { pelvis: [62, 0, 0], waist: [10, 0, 0], chest: [4, 0, 0], h: 1.3, pz: .5, rz: .5, footL: 1, footR: 0, hipR: [30, 0, -8], knR: [14, 0, 0], shL: [-120, 0, 30], shR: [-110, 0, -32], elL: [-20, 0, 0], elR: [-24, 0, 0], look: 0, crane: 0, head: [-30, 0, 0], mouth: .6 }, 1],
    [.85, { pelvis: [104, 0, 0], waist: [0, 0, 0], chest: [-4, 0, 0], rz: 1.5, ry: -.5, footL: 0, hipL: [24, 0, 4], knL: [20, 0, 0], anL: [40, 0, 0], anR: [40, 0, 0], hipR: [34, 0, -6], shL: [-150, 0, 24], shR: [-146, 0, -26], head: [-10, 0, 0] }, 1],
    [1.15, { pelvis: [138, 0, 0], rz: 2.3, ry: -2.2, shL: [-60, 0, 30], shR: [-56, 0, -30], hipL: [10, 0, 4], hipR: [14, 0, -6] }, 1], [1.5, { pelvis: [158, 0, 0], rz: 2.8, ry: -5.4, shL: [20, 0, 16], shR: [22, 0, -18], elL: [-6, 0, 0], elR: [-8, 0, 0] }, 1], [2.0, { pelvis: [168, 0, 0], rz: 3.1, ry: -11 }]], { hold: true, tight: true }),
};

// ---- gaits: where the hips, back and arms are at each moment of a stride, and when each foot is down. Phase 0 is the left (good) foot landing. ----
export const GAITS = {
  /* the stalk: slow and deliberate. The stiff right leg swings out and round with its toe near the ground; the body comes down on it hard and lists over it; the left leg snatches through; the left arm swings long and the right hangs bent */
  stalk: { T: 2.1, speed: .95, turn: 50, L: [0, .66], R: [.56, .06], lift: { L: .17, R: .035 }, out: { L: 0, R: .11 }, wide: { L: .12, R: .19 }, toe: { L: 8, R: -18 }, roll: { L: 44, R: 16 }, strike: { L: -16, R: -4 }, start: .64, accel: 1.1,
    surge: (p) => .34 * wave(p, .36) - .12 * bump(p, .62, .1),
    pose: (p, o) => { const y = -10 * wave(p, .02), list = 6 * bump(p, .82, .24) - 3 * bump(p, .3, .25);
      o.h = 1.44 + .03 * bump(p, .3, .26) + .035 * bump(p, .84, .2) - .05 * bump(p, .62, .1) - .02 * bump(p, .06, .1); o.px = .07 * bump(p, .32, .3) - .12 * bump(p, .83, .26); o.pz = 0;
      o.pelvis = [17 + 6 * bump(p, .63, .12), y, 1 - 4 * bump(p, .3, .25) - 2 * bump(p, .84, .2)]; o.waist = [14 + 3 * bump(p, .63, .12), -y * .9, 1 + list]; o.chest = [17 + 4 * bump(p, .65, .12), -y * 1.0, list];
      /* the shoulders ride high and roll, each dropping as its arm reaches; the arms hang straight down under them, long and heavy */
      o.shL = [-40 + 13 * wave(p, .08), 0, 9 + 4 * wave(p, .5)]; o.elL = [-12 - 10 * bump(p, .58, .3), 0, 0]; o.wrL = [6 * wave(p, .22), 0, -6]; o.shR = [-40 + 5 * wave(p, .6), 0, -13 - 3 * bump(p, .62, .12)]; o.elR = [-38 + 5 * wave(p, .66), 0, 0]; o.wrR = [0, 0, 6];
      o.curlL = .5; o.curlR = .66; o.mouth = .3 + .1 * bump(p, .66, .12); o.nod = 5 * bump(p, .64, .07); o.crane = 22; o.look = 1; o.breath = 1; o.sway = 0; } },
  /* the charge: low, long and uneven. A great bound off the good leg, a short hard prop on the bad one, the back nearly level, the head held out ahead of it and still, the arms raking */
  charge: { T: 8 / 12, speed: 6.4, turn: 110, L: [0, .34], R: [.6, .82], lift: { L: .42, R: .16 }, out: { L: 0, R: .08 }, wide: { L: .08, R: .14 }, toe: { L: 4, R: -14 }, roll: { L: 58, R: 30 }, strike: { L: 6, R: 0 }, start: .3, accel: 9,
    surge: (p) => .1 * wave(p, .3),
    pose: (p, o) => { const y = -13 * wave(p, .0);
      o.h = 1.33 - .07 * bump(p, .17, .17) - .05 * bump(p, .71, .11) + .04 * bump(p, .47, .15) + .02 * bump(p, .92, .1); o.px = .03 * bump(p, .17, .2) - .06 * bump(p, .7, .14); o.pz = 0;
      o.pelvis = [31 + 5 * wave(p, .42), y, -4 * bump(p, .7, .14)]; o.waist = [11 - 7 * wave(p, .47), -y * .7, 4 * bump(p, .7, .14)]; o.chest = [11 - 4 * wave(p, .5), -y * .9, 4 * bump(p, .7, .14)];
      o.shL = [-22 + 40 * wave(p, .06), 0, 14]; o.elL = [-56 + 26 * wave(p, .58), 0, 0]; o.wrL = [-10 + 14 * wave(p, .16), 0, -6]; o.shR = [-20 + 30 * wave(p, .56), 0, -17]; o.elR = [-74 + 14 * wave(p, .08), 0, 0]; o.wrR = [-10, 0, 6];
      o.curlL = .6 + .25 * wave(p, .1); o.curlR = .78; o.mouth = .85 + .15 * wave(p, .2); o.nod = 3 * bump(p, .7, .08) + 2 * bump(p, .08, .08); o.crane = 30; o.look = 1; o.breath = 0; o.sway = 0; o.stiff = 1; } },
  /* up stairs: the good leg takes the step, the bad one is dragged up after it, and it pulls itself forward with its weight far over its knees */
  climb: { T: 1.7, speed: .56, turn: 60, L: [0, .7], R: [.55, .08], lift: { L: .2, R: .09 }, out: { L: 0, R: .12 }, wide: { L: .12, R: .18 }, toe: { L: 6, R: -20 }, roll: { L: 40, R: 14 }, strike: { L: 8, R: 4 }, start: .68, accel: 1.2,
    surge: (p) => .4 * wave(p, .34) - .2 * bump(p, .62, .12),
    pose: (p, o) => { const y = -7 * wave(p, .02);
      o.h = 1.42 + .03 * bump(p, .32, .26) + .04 * bump(p, .84, .2) - .05 * bump(p, .62, .1); o.px = .06 * bump(p, .32, .3) - .1 * bump(p, .83, .26); o.pz = .08;
      o.pelvis = [22 + 6 * bump(p, .63, .12), y, -4 * bump(p, .3, .25)]; o.waist = [14, -y * .8, 5 * bump(p, .82, .24)]; o.chest = [16 + 4 * bump(p, .65, .12), -y * .9, 5 * bump(p, .82, .24)];
      o.shL = [-30 + 26 * wave(p, .06), 0, 12]; o.elL = [-30 - 16 * bump(p, .56, .3), 0, 0]; o.shR = [-22 + 8 * wave(p, .58), 0, -15]; o.elR = [-54, 0, 0];
      o.curlL = .45; o.curlR = .66; o.mouth = .34; o.nod = 5 * bump(p, .64, .07); o.crane = 20; o.look = 1; o.breath = 1.3; o.sway = 0; } },
};
const HOME = { L: [.21, .2, 12], R: [-.27, -.2, -24] };          // where its feet like to be when it stands: the bad leg a little behind and turned out

const V = () => new T.Vector3(), Q = () => new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
const eul = new T.Euler(), qe = (q, e) => q.setFromEuler(eul.set(e[0] * D, e[1] * D, e[2] * D, 'XYZ')), m4 = new T.Matrix4(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), q1 = Q(), q2 = Q();
// a limb of two bones: from its root to a place, bending toward `pole`. Gives the upper bone's facing (in the same frame as the places) and the bend
function limb(root, to, pole, l1, l2, q, elbow) {
  const d = t1.subVectors(to, root), L = clamp(d.length(), Math.abs(l1 - l2) + .03, (l1 + l2) * .999); d.normalize();
  const a = Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)), bend = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - L * L) / (2 * l1 * l2), -1, 1));
  const u = t2.copy(pole).addScaledVector(d, -pole.dot(d)); if (u.lengthSq() < 1e-6) u.set(0, 0, 1); u.normalize();
  const up = t3.copy(d).multiplyScalar(-Math.cos(a)).addScaledVector(u, -Math.sin(a)), z = t4.copy(u).addScaledVector(up, -u.dot(up)).normalize(); if (elbow) z.negate();
  const x = t5.crossVectors(up, z); q.setFromRotationMatrix(m4.makeBasis(x, up, z)); return elbow ? -bend : bend;
}

export function makeBeast({ U, scale = 3.281, ground = () => 0 } = {}) {
  const rig = makeRig({ U }), B = rig.bones, root = new T.Group(); root.add(rig.mesh); root.scale.setScalar(scale);
  const off = Object.fromEntries(rig.data.bones.map((b) => [b.name, new T.Vector3(...b.at)])), gy = (x, z) => ground(x * scale, z * scale) / scale;
  // where it is (meters), which way it faces, and its feet
  const S = { x: 0, z: 0, y: 0, yaw: 0, v: 0, t: 0, frame: -1, clip: CLIPS.idle, ct: 0, gait: null, ph: 0, from: null, fade: 0, fadeT: 0, anchor: { x: 0, z: 0, yaw: 0, y: 0 }, next: null, loop: true, stepped: 0, rate: 1,
    face: null, lead: 0, turnV: 0, turnWait: 0, look: null, lookYaw: 0, lookPit: 0, lookVY: 0, lookVP: 0, goalYaw: 0, goalPit: 0, lookHeld: 0, way: [], arrive: null, snap: null, speedK: 1, goSpeed: 0,
    shift: 0, shiftTo: 1, shiftAt: 3, lean: 0, pant: 0, arm: { L: { s: 0, v: 0, z: 0, vz: 0 }, R: { s: 0, v: 0, z: 0, vz: 0 } }, cv: V(), cp: null, ca: V(), sag: 0, sagV: 0, vy: 0, aim: null, grip: { L: null, R: null }, eyes: 'auto', ended: null };
  const feet = {}; for (const s of SIDES) feet[s] = { p: V(), yaw: 0, pitch: 0, down: true, from: V(), fromYaw: 0, to: V(), toYaw: 0, t: 0, dur: 1, lift: .1, out: 0, land: 0 };
  const P = pose(), P2 = pose(), out = { q: Object.fromEntries(Object.keys(B).map((k) => [k, Q()])), pel: V(), root: V(), yaw: 0, ribs: 1, glint: false };
  const fwd = (yaw, o = V()) => o.set(Math.sin(yaw), 0, Math.cos(yaw)), homeOf = (s, o, yaw = S.yaw, h = HOME) => { const c = Math.cos(yaw), n = Math.sin(yaw); o.set(S.x + h[s][0] * c + (h[s][1] + BALL) * n, 0, S.z - h[s][0] * n + (h[s][1] + BALL) * c); o.y = gy(o.x, o.z); return o; };
  function plant(h = HOME) { for (const s of SIDES) { const f = feet[s]; homeOf(s, f.p, S.yaw, h); f.yaw = S.yaw + h[s][2] * D; f.pitch = 0; f.down = true; } S.y = (feet.L.p.y + feet.R.p.y) / 2; }
  function step(s, to, yaw, dur, lift, outw = 0) { const f = feet[s]; f.from.copy(f.p); f.fromYaw = f.yaw; f.to.copy(to); f.toYaw = f.yaw + wrap(yaw - f.yaw); f.t = 0; f.dur = dur; f.lift = lift; f.out = outw; f.down = false; }

  // ---- one small step of time (a sixtieth of a second) ----
  const pw = V(), qp = Q(), qc = Q(), qr = Q(), hipW = V(), ank = V(), qf = Q(), qh = Q(), tgt = V(), pole = V(), tmp = V(), tmp2 = V(), headW = V(), chestW = V(), qT = Q(), qn = Q(), shW = V(), qs = Q(), toeW = V();
  function sim(dt) {
    S.t += dt; const g = S.gait;
    // -- the pose asked for --
    if (g) { g.pose(S.ph, P); for (const k of ['rx', 'ry', 'rz', 'ryaw']) P[k] = 0; P.footL = P.footR = 1; P.handL = P.handR = 0; P.shake = 0; P.stiff = 1; }
    else { const c = S.clip; S.ct += dt * S.rate; if (S.ct >= c.dur) { if (c.loop && S.loop !== false) S.ct -= c.dur, S.stepped = 0; else { S.ct = c.dur; if (!S.ended) { S.ended = true; const r = S.done; S.done = null; if (c.next && !c.hold && S.next !== false) play(S.next || c.next, { fade: .5 }); r?.(); } } }
      at(S.clip, S.ct, P);
      for (const st of c.steps ?? []) if (st[0] <= S.ct && st[0] > S.stepped) { const a = S.anchor, cs = Math.cos(a.yaw), sn = Math.sin(a.yaw); tmp.set(a.x + st[2] * cs + (st[3] + BALL) * sn, 0, a.z - st[2] * sn + (st[3] + BALL) * cs); tmp.y = gy(tmp.x, tmp.z); step(st[1], tmp, a.yaw + st[4] * D, st[5], st[6]); } S.stepped = S.ct; }
    if (S.fade > 0) { S.fadeT += dt; const k = ss(0, 1, S.fadeT / S.fade); if (k >= 1) S.fade = 0; else blend(S.from, P, k, P); }
    // -- travel --
    let moving = false;
    if (g) { const w = S.way[0]; let want = g.speed * S.speedK, dist = 1e9;
      if (w) { const dx = w[0] - S.x, dz = w[1] - S.z; dist = Math.hypot(dx, dz) + (S.way.length - 1) * 5; const a = Math.atan2(dx, dz), e = wrap(a - S.yaw), r = g.turn * D * dt * clamp(S.v / g.speed + .3); S.yaw += clamp(e, -r, r); if (Math.hypot(dx, dz) < Math.max(.25, S.v * .12) && S.way.length > 1) S.way.shift(); }
      const stop = S.arrive !== 'run' && dist < g.speed * g.T * .55; if (stop) want *= clamp(dist / (g.speed * g.T * .55), 0, 1);
      S.goSpeed += clamp(want - S.goSpeed, -g.accel * 2.5 * dt, g.accel * dt); const k = S.goSpeed / g.speed; S.v = S.goSpeed * (1 + g.surge(S.ph) * clamp(k));
      const f = fwd(S.yaw, tmp); S.x += f.x * S.v * dt; S.z += f.z * S.v * dt; S.ph = fr(S.ph + dt / g.T * Math.max(k, .45)); moving = true;
      // each foot lifts and lands at its own moments of the stride, and lands where the hips will be over it half way through its time on the ground
      for (const s of SIDES) { const f = feet[s], [on, offp] = g[s], dn = fr(S.ph - on) < fr(offp - on), sw = fr(on - offp) * g.T / Math.max(k, .45);
        if (f.down && !dn && !(stop && dist < .12)) step(s, f.p, S.yaw + g.toe[s] * D, sw, g.lift[s] * (.55 + .45 * clamp(k)), g.out[s]);
        if (!f.down) { const left = Math.max(0, f.dur - f.t), lead = S.v * fr(offp - on) * g.T * .5 + BALL, c = Math.cos(S.yaw), n = Math.sin(S.yaw), lx = SG[s] * g.wide[s]; f.to.set(S.x + n * (S.v * left + lead) + lx * c, 0, S.z + c * (S.v * left + lead) - lx * n); if (S.snap) S.snap(f.to, s); f.to.y = gy(f.to.x, f.to.z); f.toYaw = f.yaw + wrap(S.yaw + g.toe[s] * D - f.yaw); }
        else { const u = fr(S.ph - on) / fr(offp - on); f.pitch = dn ? mix(g.strike[s], 0, ss(0, .12, u)) + g.roll[s] * ss(.62, 1, u) * clamp(k * 1.5) : f.pitch; } }
      if (stop && dist < .12 && feet.L.down && feet.R.down) { S.gait = null; S.way.length = 0; S.v = S.goSpeed = 0; snap(P); playNow(S.then || 'idle', .6); S.pant = Math.max(S.pant, g === GAITS.charge ? 1 : 0); const r = S.done; S.done = null; r?.(); } }
    else { const a = S.anchor, cs = Math.cos(a.yaw), sn = Math.sin(a.yaw); if (P.rx || P.rz || S.clip.moves) { S.x = a.x + P.rx * cs + P.rz * sn; S.z = a.z - P.rx * sn + P.rz * cs; }
      // turning where it stands: the head has already gone (it is watching), the shoulders follow, and last the hips come round and the feet step after them
      if (S.face != null) { const e = wrap(S.face - S.yaw); S.turnWait -= dt; const want = S.turnWait > 0 ? 0 : clamp(e * 3.2, -1, 1) * S.turnMax * D; S.turnV += clamp(want - S.turnV, -9 * dt, 9 * dt) ; S.yaw += S.turnV * dt; S.lead += (clamp(e / D * .55, -36, 36) - S.lead) * Math.min(1, dt * 5); if (Math.abs(e) < .5 * D && Math.abs(S.turnV) < .05) { S.face = null; S.turnV = 0; const r = S.turned; S.turned = null; r?.(); } }
      else S.lead += -S.lead * Math.min(1, dt * 4);
      // a foot left too far from where it should be steps back under the body, one at a time, the weight going to the other first
      if (feet.L.down && feet.R.down && P.footL > .5 && P.footR > .5 && (S.clip.settle || S.face != null)) { let worst = null, we = .2; const lookahead = S.yaw + S.turnV * .3; for (const s of S.turnV > 0 ? ['L', 'R'] : ['R', 'L']) { const f = feet[s]; homeOf(s, tmp, lookahead); const e = Math.hypot(tmp.x - f.p.x, tmp.z - f.p.z) + Math.abs(wrap(lookahead + HOME[s][2] * D - f.yaw)) * .45; if (e > we) { we = e; worst = s; } }
        if (worst) { homeOf(worst, tmp, S.yaw + S.turnV * .35); step(worst, tmp, S.yaw + S.turnV * .35 + HOME[worst][2] * D, worst === 'L' ? .3 : .4, worst === 'L' ? .1 : .04, worst === 'R' ? .05 : 0); } } }
    // -- the feet in the air --
    for (const s of SIDES) { const f = feet[s]; if (f.down) continue; f.t += dt; const u = clamp(f.t / f.dur), e = u * u * (3 - 2 * u), e2 = mix(e, u, .35), arc = Math.sin(Math.PI * Math.pow(u, .8));
      f.p.lerpVectors(f.from, f.to, e2); const hi = Math.max(f.from.y, f.to.y), lo = mix(f.from.y, f.to.y, ss(0, .75, u)); f.p.y = lo + f.lift * arc + (hi - Math.min(f.from.y, f.to.y)) * .35 * arc; f.yaw = mix(f.fromYaw, f.toYaw, e);
      if (f.out) { const c = Math.cos(S.yaw), n = Math.sin(S.yaw); f.p.x += SG[s] * c * f.out * arc; f.p.z -= SG[s] * n * f.out * arc; }
      const g2 = S.gait; f.pitch = (g2 ? g2.roll[s] : 30) * (1 - ss(0, .55, u)) * (f.lift > .08 ? 1 : .5) + (g2 ? g2.strike[s] : -6) * ss(.6, 1, u);
      if (u >= 1) { f.down = true; f.p.copy(f.to); f.yaw = f.toYaw; f.land = S.t; S.sagV -= (g2 === GAITS.charge ? .55 : s === 'R' ? .22 : .1); } }
    // -- layers --
    const sup = feet.L.down && feet.R.down ? (feet.L.p.y + feet.R.p.y) / 2 : feet.L.down ? feet.L.p.y : feet.R.down ? feet.R.p.y : S.y; S.y += (sup - S.y) * Math.min(1, dt * (g ? 3 : 6));
    // weight: standing, it rests on the good leg, and now and then eases over; stepping, the weight goes to the foot that stays down
    { if (S.t > S.shiftAt) { S.shiftTo = S.shiftTo > 0 ? -.55 : 1; S.shiftAt = S.t + (S.shiftTo > 0 ? 5 + 5 * hash(S.t) : 2.2 + 2 * hash(S.t)); } S.shift += (S.shiftTo - S.shift) * Math.min(1, dt * 1.3);
      const want = !feet.L.down ? -1 : !feet.R.down ? 1 : 0; S.lean += (want - S.lean) * Math.min(1, dt * 9); const w = g ? 0 : clamp(S.shift * P.sway + S.lean * 1.1, -1.2, 1.2);
      P.px += .07 * w; P.pelvis[2] += 3.5 * w; P.waist[2] -= 3 * w; P.chest[2] -= 2.5 * w; P.h -= .012 * Math.abs(w); }
    // breath: in quicker than out; after a run it heaves
    S.pant = Math.max(0, S.pant - dt / 9); { const amp = P.breath * (1 + 1.5 * S.pant), per = mix(3.6, 1.1, clamp(S.pant)) / (P.breath > 1.5 ? 1.6 : 1), u = fr(S.t / per), b = (u < .4 ? ss(0, .4, u) : 1 - ss(.4, 1, u)) - .5;
      P.chest[0] -= 2.4 * b * amp; P.waist[0] += .8 * b * amp; P.shL[2] += 1.6 * b * amp; P.shR[2] -= 1.6 * b * amp; P.neck[0] += 1.2 * b * amp; P.h += .006 * b * amp; out.ribs = 1 + .05 * (b + .3) * Math.min(amp, 2.5); if (S.pant > .2) P.mouth = Math.max(P.mouth, .55 + .2 * b); }
    // the jolt of a foot coming down goes up through it
    S.sagV += (-S.sag * 160 - S.sagV * 14) * dt; S.sag += S.sagV * dt; P.h += clamp(S.sag, -.09, .04); P.chest[0] -= S.sag * 60; P.nod -= S.sag * 50;
    if (P.shake > 0) { const n = Math.floor(S.t * STOP), k = P.shake; P.head[2] += (hash(n) - .5) * 7 * k; P.nod += (hash(n + 7.3) - .5) * 5 * k; P.shL[0] += (hash(n + 3.1) - .5) * 6 * k; P.shR[0] += (hash(n + 5.7) - .5) * 6 * k; P.mouth += (hash(n + 1.9) - .5) * .12 * k; P.chest[0] += (hash(n + 9.1) - .5) * 2 * k; }
    P.waist[1] += S.lead * .45; P.chest[1] += S.lead * .55;
    // -- the hips over the feet --
    out.yaw = S.yaw + P.ryaw * D; qr.setFromAxisAngle(Y, out.yaw); qe(q1, P.pelvis); qp.copy(qr).multiply(q1);
    pw.set(P.px, P.h, P.pz).applyQuaternion(qr); pw.x += S.x; pw.z += S.z; pw.y += S.y + P.ry;
    const ankle = (s, o) => { const f = feet[s]; q1.setFromAxisAngle(Y, f.yaw); qf.copy(q1).multiply(q2.setFromAxisAngle(X, f.pitch * D)); toeW.copy(f.p); toeW.y += .045; o.copy(TOE).applyQuaternion(qf).negate().add(toeW); tmp2.copy(HEEL).applyQuaternion(qf).add(o); const gh = (f.down ? f.p.y : gy(tmp2.x, tmp2.z)); if (tmp2.y < gh + .005) o.y += gh + .005 - tmp2.y; return o; };
    for (let pass = 0; pass < 2; pass++) for (const s of SIDES) { if (!feet[s].down || P['foot' + s] < .5) continue; ankle(s, ank); hipW.copy(HIP[s]).applyQuaternion(qp).add(pw); const dh = Math.hypot(ank.x - hipW.x, ank.z - hipW.z), d = hipW.distanceTo(ank);
      if (d > REACH && dh < REACH) pw.y -= hipW.y - (ank.y + Math.sqrt(REACH * REACH - dh * dh));          // a leg can only reach so far: the hips come down
      else if (s === 'R' && pass === 0 && P.stiff > 0 && d < STIFF) { const lack = (STIFF - d) * P.stiff, tip = clamp(lack / .16, 0, 9 * D); qp.multiply(q1.setFromAxisAngle(Z, -tip)); pw.y += clamp(lack - tip * .15, 0, .07) * P.stiff; } }          // the bad knee hardly bends: the hip on that side hitches up over it instead
    out.pel.copy(pw); const qpi = q2.copy(qr).invert(); out.q.pelvis.copy(qpi).multiply(qp);
    // -- back, neck and head --
    qe(out.q.waist, P.waist); qe(out.q.chest, P.chest); qc.copy(qp).multiply(out.q.waist); tmp.copy(off.waist).applyQuaternion(qp).add(pw); chestW.copy(off.chest).applyQuaternion(qc).add(tmp); qc.multiply(out.q.chest);
    tmp.copy(off.neck).applyQuaternion(qc).add(chestW); qe(qn, [P.neck[0] + P.crane, P.neck[1], P.neck[2]]); qe(q1, [P.head[0] - P.crane * .9 + P.nod, P.head[1], P.head[2]]);
    headW.copy(off.head).applyQuaternion(q2.copy(qc).multiply(qn)).add(tmp);
    const lookAt = P.eyeAim > .5 && S.aim ? S.aim : S.look ?? (S.face != null ? tmp2.set(headW.x + Math.sin(S.face) * 30, headW.y - 2, headW.z + Math.cos(S.face) * 30) : null);
    if (lookAt && P.look > 0) {          // the head goes to what it watches in quick moves with stillness between, and holds there whatever the body does
      const dx = lookAt.x - headW.x, dy = lookAt.y - headW.y, dz = lookAt.z - headW.z, ty = Math.atan2(dx, dz), tp = Math.atan2(dy, Math.hypot(dx, dz)); S.lookHeld -= dt;
      if (Math.abs(wrap(ty - S.goalYaw)) > 5 * D || Math.abs(tp - S.goalPit) > 4 * D || S.lookHeld < 0) { S.goalYaw = ty; S.goalPit = tp; S.lookHeld = .8 + 1.5 * hash(S.t); }
      const w = 13, z = .72; S.lookVY += (wrap(S.goalYaw - S.lookYaw) * w * w - 2 * z * w * S.lookVY) * dt; S.lookYaw += S.lookVY * dt; S.lookVP += ((S.goalPit - S.lookPit) * w * w - 2 * z * w * S.lookVP) * dt; S.lookPit += S.lookVP * dt;
      tmp2.set(Math.sin(S.lookYaw) * Math.cos(S.lookPit), Math.sin(S.lookPit), Math.cos(S.lookYaw) * Math.cos(S.lookPit)).applyQuaternion(q2.copy(qc).invert());
      const ly = clamp(Math.atan2(tmp2.x, tmp2.z), -82 * D, 82 * D), lp = clamp(Math.asin(clamp(-tmp2.y, -1, 1)), -62 * D, 58 * D); tmp2.set(Math.sin(ly) * Math.cos(lp), -Math.sin(lp), Math.cos(ly) * Math.cos(lp));
      const up = t1.copy(Y).applyQuaternion(q2.copy(qc).invert()).lerp(Y, .35).normalize(), xx = t2.crossVectors(up, tmp2).normalize(), yy = t3.crossVectors(tmp2, xx); qT.setFromRotationMatrix(m4.makeBasis(xx, yy, tmp2));
      const nA = Q().slerp(qT, .38).multiply(q2.setFromAxisAngle(X, P.crane * D)), hA = nA.clone().invert().multiply(qT).multiply(q2.setFromAxisAngle(X, P.nod * D)); qn.slerp(nA, P.look); q1.slerp(hA, P.look); }
    else { S.lookYaw = S.yaw; S.lookPit = 0; S.goalYaw = S.yaw; S.lookVY = S.lookVP = 0; }
    out.q.neck.copy(qn); out.q.head.copy(q1); qe(out.q.jaw, [(P.mouth - .5) * 27, 0, 0]);
    // -- arms: they hang from a body that starts and stops, so they swing late and swing on --
    { const cp = chestW; if (S.cp) { tmp.subVectors(cp, S.cp).multiplyScalar(1 / dt); tmp2.subVectors(tmp, S.cv).multiplyScalar(1 / dt); S.cv.copy(tmp); S.ca.lerp(tmp2, Math.min(1, dt * 10)); } else S.cp = V(); S.cp.copy(cp);
      const f = fwd(out.yaw, tmp), af = clamp(S.ca.dot(f), -30, 30), al = clamp(S.ca.x * f.z - S.ca.z * f.x, -30, 30);
      for (const s of SIDES) { const a = S.arm[s], free = 1 - P['hand' + s]; a.v += (-49 * a.s - 5 * a.v + 1.9 * af * 49 / 9) * dt; a.s += a.v * dt; a.vz += (-49 * a.z - 6 * a.vz - SG[s] * 1.2 * al * 49 / 9) * dt; a.z += a.vz * dt;
        const sx = clamp(a.s, -30, 30) * free, sz = clamp(a.z, -14, 14) * free; qe(out.q['sh' + s], [P['sh' + s][0] + sx, P['sh' + s][1], P['sh' + s][2] + sz]); qe(out.q['el' + s], [Math.min(-4, P['el' + s][0] - clamp(a.v * .09, -18, 18) * free), 0, 0]); qe(out.q['wr' + s], [P['wr' + s][0] + clamp(a.v * .12, -22, 22) * free, P['wr' + s][1], P['wr' + s][2]]);
        const c = P['curl' + s]; for (const k of [1, 2, 3]) qe(out.q['f' + k + s], [-c * 31.5 * (k === 1 ? .8 : 1.1), 0, 0]);
        // a hand sent somewhere: the arm reaches for it from the shoulder
        const to = S.grip[s] ?? S.aim, hw = P['hand' + s]; if (hw > 0 && to) { shW.copy(off['sh' + s]).applyQuaternion(qc).add(chestW); tgt.copy(to); if (!S.grip[s]) { tgt.x += SG[s] * .13 * Math.cos(out.yaw); tgt.z -= SG[s] * .13 * Math.sin(out.yaw); } tmp2.subVectors(tgt, shW); const far = tmp2.length(); if (far > UPPER + FORE + .1) tgt.copy(shW).addScaledVector(tmp2, (UPPER + FORE + .1) / far); tgt.addScaledVector(tmp2.normalize(), -.14);
          pole.set(SG[s] * .7, .25, -.75).applyQuaternion(qc); const bend = limb(shW, tgt, pole, UPPER, FORE, qs, true); q2.copy(qc).invert().multiply(qs); out.q['sh' + s].slerp(q2, hw); out.q['el' + s].slerp(q1.setFromAxisAngle(X, bend), hw);
          /* and the hand lies along its errand: fingers to the thing (or straight ahead, onto a rail or a thing under it), palm down */ const yv = S.clip.point && !S.grip[s] ? t1.subVectors(to, shW).normalize() : fwd(out.yaw, t1).setY(-.25).normalize(); yv.negate(); const zv = t2.set(0, -1, 0).addScaledVector(yv, yv.y).normalize(), xv = t3.crossVectors(yv, zv);
          q2.setFromRotationMatrix(m4.makeBasis(xv, yv, zv)); q1.copy(qc).multiply(out.q['sh' + s]).multiply(out.q['el' + s]).invert().multiply(q2); out.q['wr' + s].slerp(q1, hw); } } }
    // -- legs --
    for (const s of SIDES) { const k = P['foot' + s], f = feet[s]; qe(out.q['hip' + s], P['hip' + s]); qe(out.q['kn' + s], P['kn' + s]); qe(out.q['an' + s], P['an' + s]); out.q['to' + s].identity(); if (k <= 0) continue;
      ankle(s, ank); hipW.copy(HIP[s]).applyQuaternion(qp).add(pw);
      if (s === 'R' && !f.down && P.stiff > 0) { const c = Math.cos(out.yaw), n = Math.sin(out.yaw); for (let i = 0; i < 4 && hipW.distanceTo(ank) < STIFF - .05; i++) { ank.x -= c * .05; ank.z += n * .05; } }          // swung stiff, the bad leg goes out and round
      const fy = mix(f.yaw, out.yaw, .5); pole.set(Math.sin(fy) + SG[s] * .16 * Math.cos(fy), .4, Math.cos(fy) - SG[s] * .16 * Math.sin(fy)); const bend = limb(hipW, ank, pole, THIGH, SHIN, qh, false);
      q1.copy(qp).invert().multiply(qh); out.q['hip' + s].slerp(q1, k); out.q['kn' + s].slerp(q1.setFromAxisAngle(X, bend), k); q2.setFromAxisAngle(Y, f.yaw); qf.copy(q2).multiply(q1.setFromAxisAngle(X, f.pitch * D));
      q1.copy(qh).multiply(q2.setFromAxisAngle(X, bend)).invert().multiply(qf); out.q['an' + s].slerp(q1, k); out.q['to' + s].setFromAxisAngle(X, -clamp(f.pitch, 0, 55) * .9 * D * (f.down ? 1 : .3)); }
    out.root.set(0, 0, 0); out.headW = headW;
  }
  const snap = (p) => { S.from = pose(p); }, pelLocal = V();
  function commit() {          // one held frame: the bones are set, and stay until the next
    for (const k in out.q) B[k].quaternion.copy(out.q[k]); root.rotation.y = out.yaw; root.position.set(S.x * scale, 0, S.z * scale); root.position.y = 0;
    pelLocal.copy(out.pel); pelLocal.x -= S.x; pelLocal.z -= S.z; pelLocal.applyAxisAngle(Y, -out.yaw); B.pelvis.position.copy(pelLocal); B.ribs.scale.setScalar(out.ribs);
    if (rig.glint) { let on = S.eyes === true; if (S.eyes === 'auto') { const u = rig.material.uniforms; on = u.uShade.value > .5 || u.uLampC.value[0].x + u.uLitC.value[0].x + u.uLitC.value[1].x + u.uLitC.value[2].x > .05; } rig.glint.visible = !!on; }
  }
  function playNow(name, fade = .35, o = {}) { const c = CLIPS[name]; if (!c) throw new Error('no clip ' + name); snap(P); S.clip = c; S.ct = o.at ?? 0; S.stepped = -1; S.fade = fade; S.fadeT = 0; S.gait = null; S.ended = false; S.loop = o.loop; S.next = o.next; S.rate = o.rate ?? 1; S.anchor = { x: S.x, z: S.z, yaw: S.yaw, y: S.y };
    if (c.stance && o.snap) { const h = c.stance; plant({ L: h.L, R: h.R }); } if (c.rail && !S.grip.L) { /* the rail is in front of it, a little over a meter up */ const a = S.yaw, c2 = Math.cos(a), n = Math.sin(a); for (const s of SIDES) S.grip[s] = V().set(S.x + SG[s] * .44 * c2 + .52 * n, S.y + 1.09, S.z - SG[s] * .44 * n + .52 * c2); } if (!c.rail && !o.keepGrip) S.grip.L = S.grip.R = null; }
  const play = (name, o = {}) => new Promise((res) => { S.done?.(); if (GAITS[name]) { startGait(name, o); S.done = res; return; } playNow(name, o.fade ?? .35, o); S.done = CLIPS[name].loop && o.loop !== false ? null : res; if (!S.done) res(); });
  function startGait(name, o = {}) { const g = GAITS[name]; snap(P); S.fade = o.fade ?? .45; S.fadeT = 0; if (S.gait !== g) { if (!S.gait) { S.ph = g.start; S.goSpeed = 0; } S.gait = g; } S.speedK = o.speed ?? 1; S.then = o.then; S.arrive = o.arrive; S.snap = o.snap ?? null; S.face = null; S.grip.L = S.grip.R = null; }
  const m = (v) => v / scale;
  const api = {
    root, rig, bones: B, state: S, feet, CLIPS, GAITS,
    place(x, z, yaw = S.yaw) { S.x = m(x); S.z = m(z); S.yaw = yaw; S.v = S.goSpeed = 0; S.gait = null; S.way.length = 0; S.face = null; S.lookYaw = S.goalYaw = yaw; S.cp = null; plant(); S.frame = -1; return api; },
    play,
    /* walk or run to a place (or through several): gait 'stalk', 'charge' or 'climb'; speed: a part of the gait's own; arrive: 'run' to go through the place without slowing; then: the clip to fall into */
    moveTo(x, z, o = {}) { const pts = Array.isArray(x) ? x : [[x, z]]; if (Array.isArray(x)) o = z ?? {}; S.way = pts.map(([a, b]) => [m(a), m(b)]); return play(o.gait ?? 'stalk', o); },
    /* turn where it stands to face a heading (radians; 0 is +z) or a place: head, then shoulders, then hips */
    face(a, o = {}) { if (a?.isVector3) a = Math.atan2(m(a.x) - S.x, m(a.z) - S.z); S.face = S.yaw + wrap(a - S.yaw); if (o.long) S.face = S.yaw + (wrap(a - S.yaw) || Math.PI) ; S.turnMax = o.rate ?? 120; S.turnWait = o.wait ?? .45; return new Promise((r) => { S.turned?.(); S.turned = r; }); },
    lookAt(v) { S.look = v ? (S.look ?? V()).set(m(v.x), m(v.y), m(v.z)) : null; return api; },
    /* where a hand goes in reach and smash (one place), or each hand at the rail */
    aimAt(v) { S.aim = v ? V().set(m(v.x), m(v.y), m(v.z)) : null; return api; }, grip(l, r) { S.grip.L = l ? V().set(m(l.x), m(l.y), m(l.z)) : null; S.grip.R = r ? V().set(m(r.x), m(r.y), m(r.z)) : null; return api; },
    /* burned or struck: it flinches, wheels round, and runs for a place */
    async wheel(x, z, o = {}) { play('wheel', { next: false }); const a = Math.atan2(m(x) - S.x, m(z) - S.z); const was = S.look; S.look = null; api.face(a, { rate: 330, wait: .16 }); await new Promise((r) => setTimeout(r, o.wait ?? 1050)); S.look = null; return api.moveTo(x, z, { gait: 'charge', fade: .3, ...o }); },
    /* its own lights (three of them): a place, how far it reaches, a color. And how black it stands (1: a shape against the light, with rim, a color, along its edges) */
    light(i, pos, reach = 20, color = [1, .6, .3]) { const u = rig.material.uniforms; if (!pos) { u.uLitC.value[i].set(0, 0, 0); return api; } u.uLitP.value[i].set(pos.x, pos.y, pos.z, reach); u.uLitC.value[i].set(...color); return api; },
    shade(k = 1, rim = [0, 0, 0]) { const u = rig.material.uniforms; u.uShade.value = k; u.uRim.value.set(...rim); return api; }, eyes(on) { S.eyes = on; return api; },
    head: (o = V()) => o.copy(out.headW ?? V()).multiplyScalar(scale),
    /* call every frame with the time in seconds; the picture only changes twelve times a second */
    tick(now) { if (S.last == null) { S.last = now; plantIfNew(); } S.acc = (S.acc ?? 0) + Math.min(.25, now - S.last); S.last = now; while (S.acc >= 1 / 60) { sim(1 / 60); S.acc -= 1 / 60; } const fnum = Math.floor(now * STOP); if (fnum !== S.frame) { if (S.frame < 0) sim(1 / 60); S.frame = fnum; commit(); } },
  };
  let planted = false; const plantIfNew = () => { if (!planted) { plant(); planted = true; } }; const place0 = api.place; api.place = (...a) => { planted = true; return place0(...a); };
  return api;
}
