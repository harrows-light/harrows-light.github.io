// The camera for the scenes that play by themselves: it is my own head, so it moves the way a frightened person's does.
// A shot is a path of keys. Between keys the eye travels on a curve (never a straight slide), eased in and out, with the head leading and the body after;
// over that, the small unsteadiness of someone breathing hard, a footfall's jolt when running, and the snap of a head turned in fright.
// Everything is shown in held frames, twelve a second, like the rest of the ending.
import * as T from 'three';
export const STOP = 1000 / 12;
const ease = { io: (u) => u * u * (3 - 2 * u), in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u), lin: (u) => u, snap: (u) => 1 - Math.pow(1 - u, 4), fall: (u) => u * u * u };
const cr = (a, b, c, d, u) => { const u2 = u * u, u3 = u2 * u; return a.clone().multiplyScalar(-.5 * u3 + u2 - .5 * u).add(b.clone().multiplyScalar(1.5 * u3 - 2.5 * u2 + 1)).add(c.clone().multiplyScalar(-1.5 * u3 + 2 * u2 + .5 * u)).add(d.clone().multiplyScalar(.5 * u3 - .5 * u2)); };          // a curve through the keys
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, noise = (t) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1; };
/* keys: [{ at: seconds, pos: Vector3, look: Vector3, fov, ease, roll }], in order. opts: { shake: how unsteady (0 calm, 1 terrified), run: footfalls a second (0 none), bob: how high the head bobs, onFrame(tSeconds, u), fast }
   Returns when the last key is reached. pos and look may be functions of time (to follow something that moves). */
export function shot(cam, keys, opts = {}) { const { shake = .3, run = 0, bob = .22, onFrame, fast = false } = opts, end = keys.at(-1).at, V = (v, t) => typeof v === 'function' ? v(t) : v, up = new T.Vector3(0, 1, 0), m = new T.Matrix4(), q = new T.Quaternion(), seed = Math.random() * 100;
  return new Promise((done) => { const t0 = performance.now(); let frame = 0;
    const step = () => { const t = fast ? end : Math.min(end, (performance.now() - t0) / 1000); let i = 0; while (i < keys.length - 2 && t > keys[i + 1].at) i++; const a = keys[i], b = keys[i + 1] ?? a, span = Math.max(1e-6, b.at - a.at), u = (ease[b.ease ?? 'io'])(Math.min(1, Math.max(0, (t - a.at) / span)));
      const P = (k) => V(keys[Math.max(0, Math.min(keys.length - 1, k))].pos, t), L = (k) => V(keys[Math.max(0, Math.min(keys.length - 1, k))].look, t);
      const pos = cr(P(i - 1), P(i), P(i + 1), P(i + 2), u), look = cr(L(i - 1), L(i), L(i + 1), L(i + 2), Math.min(1, u * 1.25));          // the eyes get there before the body does
      if (run) { const ph = t * run * Math.PI; pos.y += Math.abs(Math.sin(ph)) * bob - bob * .5; pos.addScaledVector(new T.Vector3().crossVectors(look.clone().sub(pos).normalize(), up), Math.sin(ph) * bob * .35); }          // a runner's head: up and down twice a stride, and side to side once
      cam.position.copy(pos); m.lookAt(pos, look, up); q.setFromRotationMatrix(m); cam.quaternion.copy(q);
      const s = shake * .012, ft = t * 3.1 + seed; cam.rotateX(noise(ft) * s + noise(ft * 3.7) * s * .4); cam.rotateY(noise(ft + 40) * s + noise(ft * 3.3 + 9) * s * .4); cam.rotateZ((a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * u + noise(ft * .7 + 80) * s * .8);
      const fov = (a.fov ?? cam.fov) + ((b.fov ?? a.fov ?? cam.fov) - (a.fov ?? cam.fov)) * u; if (fov !== cam.fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); onFrame?.(t, t / end, frame++);
      if (t >= end) done(); else setTimeout(step, STOP); }; step(); }); }
/* holding still, but alive: breathing, and the tremor of fear, round where the camera already is. Returns a function that stops it. */
export function hold(cam, { shake = .3, breath = 1 } = {}) { const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), t0 = performance.now(), seed = Math.random() * 100; let on = true;
  const step = () => { if (!on) return; const t = (performance.now() - t0) / 1000, s = shake * .008, ft = t * 2.3 + seed; cam.position.copy(p0); cam.position.y += Math.sin(t * 2.4) * .035 * breath; cam.quaternion.copy(q0); cam.rotateX(Math.sin(t * 2.4) * .004 * breath + noise(ft) * s); cam.rotateY(noise(ft + 30) * s); cam.updateMatrixWorld(); setTimeout(step, STOP); }; step();
  return () => { on = false; cam.position.copy(p0); cam.quaternion.copy(q0); cam.updateMatrixWorld(); }; }
