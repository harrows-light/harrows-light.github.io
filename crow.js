// The crow that bursts out of the Forked Tree. It comes straight at you, sees you, and goes up and away over the woods.
import * as T from 'three';
const ink = (r, g, b) => new T.MeshBasicMaterial({ color: new T.Color(r, g, b), side: T.DoubleSide }), DARK = ink(.006, .007, .010), COAL = ink(.035, .042, .052), SHEEN = ink(.085, .105, .13), HORN = ink(.07, .07, .072), EYE = ink(.5, .5, .46);
const part = (g, geo, m, p = [0, 0, 0], s = [1, 1, 1]) => { const o = new T.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); g.add(o); return o; };
// one feather, lying flat and pointing along +x
const feather = (L, w) => { const s = new T.Shape(); s.moveTo(0, -w * .3); s.lineTo(L * .55, -w * .5); s.lineTo(L * .9, -w * .34); s.lineTo(L, 0); s.lineTo(L * .86, w * .42); s.lineTo(L * .4, w * .5); s.lineTo(0, w * .3); const g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; };
// a crow is about a foot and a half long, and three feet across the wings. It faces +z
const bird = new T.Group(), wings = []; bird.visible = false; bird.rotation.order = 'YXZ';
{ const ball = new T.IcosahedronGeometry(1, 2); part(bird, ball, DARK, [0, 0, 0], [.19, .18, .46]); part(bird, ball, COAL, [0, .05, .06], [.15, .15, .34]); part(bird, ball, DARK, [0, .08, .46], [.12, .12, .16]); part(bird, ball, SHEEN, [0, .145, .43], [.06, .05, .11]);
  for (const [y, h] of [[.085, .035], [.035, .022]]) { const b = part(bird, new T.ConeGeometry(1, 1, 6), HORN, [0, y, .70], [.04, .24, h]); b.rotation.x = Math.PI / 2 + (y < .05 ? .12 : -.02); } for (const s of [-1, 1]) part(bird, ball, EYE, [s * .105, .115, .52], [.016, .02, .02]);
  for (let i = -3; i <= 3; i++) { const t = part(bird, feather(.52, .12), i % 2 ? COAL : DARK, [i * .02, .01 - Math.abs(i) * .008, -.36]); t.rotation.y = Math.PI / 2 + i * .11; }
  for (const s of [-1, 1]) { const arm = new T.Group(), hand = new T.Group(); arm.position.set(s * .12, .08, .14); arm.scale.x = s; hand.position.x = .68; arm.add(hand); bird.add(arm); wings.push({ arm, hand, s });
    part(arm, ball, DARK, [.34, 0, .03], [.38, .035, .07]); for (let i = 0; i < 8; i++) { const q = part(arm, feather(.50 - i * .008, .15), i % 2 ? COAL : DARK, [.04 + i * .09, -.004 * (i % 2), .02]); q.rotation.y = Math.PI / 2 - .05 - i * .03; } for (let i = 0; i < 6; i++) { const q = part(arm, feather(.20, .12), i % 2 ? SHEEN : COAL, [.08 + i * .11, .03, .04]); q.rotation.y = Math.PI / 2; }
    part(hand, ball, DARK, [.12, 0, .03], [.16, .03, .05]); for (let i = 0; i < 8; i++) { const q = part(hand, feather([.50, .58, .66, .74, .80, .80, .72, .60][i], .10), i % 2 ? COAL : DARK, [.02 + i * .028, .003 * i, .02]); q.rotation.y = 1.42 - i * .20; } } }
// where it is, from the eye: seconds, right, up, ahead, in feet
const WAY = [[0, 0, -1.2, 21], [.16, .3, -.5, 15], [.34, .5, .5, 7], [.50, .2, .7, 2.3], [.68, -.7, 1.3, 2.0], [.98, -3.4, 3.4, 5.5], [1.6, -6.5, 7, 14], [2.6, -9, 11, 27], [4.0, -10, 17, 50], [6, -2, 27, 95]], V = WAY.map(([, ...p]) => new T.Vector3(...p)), path = new T.CatmullRomCurve3(V, false, 'centripetal');
const spot = (t) => { let i = 0; while (i < WAY.length - 2 && t > WAY[i + 1][0]) i++; return path.getPoint(Math.min(1, (i + Math.min(1, (t - WAY[i][0]) / (WAY[i + 1][0] - WAY[i][0]))) / (WAY.length - 1))); };
let t = -1; const eye = new T.Vector3(), ahead = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(0, 1, 0), world = (p) => eye.clone().addScaledVector(right, p.x).addScaledVector(up, p.y).addScaledVector(ahead, p.z);
export function release(scene, cam) { if (!bird.parent) scene.add(bird); cam.updateMatrixWorld(); eye.copy(cam.position); cam.getWorldDirection(ahead); ahead.y = 0; ahead.normalize(); right.crossVectors(ahead, up).normalize(); t = 0; }
export function frame(dt, at) { if (t < 0) return; t = at ?? t + dt; bird.visible = t < WAY[WAY.length - 1][0]; if (!bird.visible) { t = -1; return; }
  const p = world(spot(t)), n = world(spot(t + .05)); bird.position.copy(p); if (n.distanceToSquared(p) > 1e-6) bird.lookAt(n); if (t > .4 && t < 1.5) bird.rotateZ(-.9 * Math.sin((t - .4) / 1.1 * Math.PI));
  const w = t * 2 * Math.PI * (t < 1.2 ? 6.5 : 4.6), open = Math.min(1, .25 + t * 3); for (const { arm, hand, s } of wings) { const a = Math.sin(w) * .85 + .15, b = Math.sin(w - 1.1) * .6 - .1; arm.rotation.set(-.3 - .35 * Math.cos(w), s * (1 - open) * 1.1, s * a); hand.rotation.set(0, (1 - open) * 1.2, b); } }
export const gone = () => t = -1, stop = () => { t = -1; bird.visible = false; };
