// The crow that bursts out of the Forked Tree, straight at you, and over your left shoulder.
import * as T from 'three';
// painted, not modeled: eight frames of one wingbeat (art/crow.py), on a card that always faces you. A crow is about three feet across the wings.
const tex = new T.TextureLoader().load(new URL('art/crow.png', import.meta.url).href); tex.magFilter = tex.minFilter = T.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = T.SRGBColorSpace; tex.repeat.set(1 / 8, 1);
const bird = new T.Sprite(new T.SpriteMaterial({ map: tex, alphaTest: .5, depthWrite: false, fog: false })); bird.visible = false; bird.scale.set(2.5, 1.56, 1);
// where it is, from the eye: seconds, right, up, ahead, in feet
const WAY = [[0, 0, -1.2, 21], [.12, -.1, -.5, 14], [.25, -.2, .5, 5], [.36, -.5, .7, 1.5], [.46, -2.2, 1.4, -.3], [.58, -6, 2.6, -2.5]] /* out of the fork and straight at my face (REHAUL-AUDIT 34): a black shape filling a third of the view, then it sheers off over my left shoulder */, V = WAY.map(([, ...p]) => new T.Vector3(...p)), path = new T.CatmullRomCurve3(V, false, 'centripetal');
const spot = (t) => { let i = 0; while (i < WAY.length - 2 && t > WAY[i + 1][0]) i++; return path.getPoint(Math.min(1, (i + Math.min(1, (t - WAY[i][0]) / (WAY[i + 1][0] - WAY[i][0]))) / (WAY.length - 1))); };
let t = -1; const eye = new T.Vector3(), ahead = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(0, 1, 0), world = (p) => eye.clone().addScaledVector(right, p.x).addScaledVector(up, p.y).addScaledVector(ahead, p.z);
export function release(scene, cam) { if (!bird.parent) scene.add(bird); cam.updateMatrixWorld(); eye.copy(cam.position); cam.getWorldDirection(ahead); ahead.y = 0; ahead.normalize(); right.crossVectors(ahead, up).normalize(); t = 0; }
export function frame(dt, at) { if (t < 0) return; t = at ?? t + dt; const tq = Math.floor(t * 12) / 12; /* held frames, twelve a second, like everything else */ bird.visible = t < WAY[WAY.length - 1][0]; if (!bird.visible) { t = -1; return; }
  const p = world(spot(tq)); bird.position.copy(p); bird.material.rotation = tq > .3 ? .45 : 0; /* it banks as it sheers off over my shoulder */
  const beats = tq * 6.5; tex.offset.x = Math.floor((beats % 1) * 8) / 8; }
export const gone = () => t = -1, stop = () => { t = -1; bird.visible = false; };
