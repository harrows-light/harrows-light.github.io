// The crow that bursts out of the Forked Tree, and flies out of sight to the left and up.
import * as T from 'three';
// painted, not modeled: eight frames of one wingbeat (art/crow.py), on a card that always faces you. A crow is about three feet across the wings.
const tex = new T.TextureLoader().load(new URL('art/crow.png', import.meta.url).href); tex.magFilter = tex.minFilter = T.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = T.SRGBColorSpace; tex.repeat.set(1 / 8, 1);
const bird = new T.Sprite(new T.SpriteMaterial({ map: tex, alphaTest: .5, depthWrite: false, fog: false })); bird.visible = false; bird.scale.set(2.5, 1.56, 1);
// where it is, from the eye: seconds, right, up, ahead, in feet
const WAY = [[0, 0, -1.2, 21], [.2, -.8, -.2, 20], [.5, -3.2, 1.6, 18.5], [.9, -7.5, 4, 17.5], [1.4, -13, 7, 17.5], [2.0, -20, 10.5, 18], [2.8, -29, 15, 19]], V = WAY.map(([, ...p]) => new T.Vector3(...p)), path = new T.CatmullRomCurve3(V, false, 'centripetal');
const spot = (t) => { let i = 0; while (i < WAY.length - 2 && t > WAY[i + 1][0]) i++; return path.getPoint(Math.min(1, (i + Math.min(1, (t - WAY[i][0]) / (WAY[i + 1][0] - WAY[i][0]))) / (WAY.length - 1))); };
let t = -1; const eye = new T.Vector3(), ahead = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(0, 1, 0), world = (p) => eye.clone().addScaledVector(right, p.x).addScaledVector(up, p.y).addScaledVector(ahead, p.z);
export function release(scene, cam) { if (!bird.parent) scene.add(bird); cam.updateMatrixWorld(); eye.copy(cam.position); cam.getWorldDirection(ahead); ahead.y = 0; ahead.normalize(); right.crossVectors(ahead, up).normalize(); t = 0; }
export function frame(dt, at) { if (t < 0) return; t = at ?? t + dt; bird.visible = t < WAY[WAY.length - 1][0]; if (!bird.visible) { t = -1; return; }
  const p = world(spot(t)); bird.position.copy(p); bird.material.rotation = t > .4 && t < 1.5 ? .5 * Math.sin((t - .4) / 1.1 * Math.PI) : 0;          // it banks as it turns away over my shoulder
  const beats = t * (t < 1.2 ? 6.5 : 4.6) + (t >= 1.2 ? 1.2 * (6.5 - 4.6) : 0); tex.offset.x = Math.floor((beats % 1) * 8) / 8; }
export const gone = () => t = -1, stop = () => { t = -1; bird.visible = false; };
