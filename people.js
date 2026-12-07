// The people: the supply boat's crew, the keeper where he fell, and the skipper at his wheel. Their bodies, clothes and every pose are made by art/people.py (people.bin, people.json).
//   await loadPeople({ U });                                    U: the scene's own uniforms (E.U), so sky, lantern, window and fire light them as they light everything else
//   const m = person('crewA', { clip: 'wave' });                crewA crewB crewC crewD; clips: wave shout lantern heave haul flinch. Also phase (seconds), speed, mirror, scale, loop
//   scene.add(m.root); m.tick(seconds);                         feet at the root, facing +z, in feet. Held frames, twelve a second
//   m.play('flinch', { loop: false });                          starts that clip at the last tick. A clip with a hold (heave, flinch) plays through, then loops its hold
//   m.point('lamp')                                             where in the world his lantern's flame is (lantern), or 'grip' between his two hands (haul), 'coil' (heave), 'head' (all)
//   m.at('release')                                             seconds into the clip that a marked moment falls: heave release; haul grip, aboard; flinch sees, points
//   lit(0, m.point('lamp'), 16, [1.3, .9, .5]);                 three more lights that fall on people only: the crew's own lanterns
//   still('keeper'), still('captain'), prop('lantern')          the dead as they lie; a lantern to hang by its bail
import * as T from 'three';
import { common } from './shaders.js?v=7ef96266bc';

export const STOP = 12;
let D = null, BIN = null, MAT = null; const GEO = {}, POSES = {};
const VS = /* glsl */`attribute vec4 aCol; attribute vec3 aRest; varying vec3 vW, vN, vL; varying vec4 vC;
void main(){ vC=aCol; vL=aRest; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
// what each thing is made of: 0 wool and rope, 1 oilskin, 2 skin, 3 the lantern's flame, 4 wet rubber and leather, 5 tin and brass, 6 a dead man's skin
const FS = common + /* glsl */`uniform vec4 uLitP[3]; uniform vec3 uLitC[3]; varying vec3 vW, vN, vL; varying vec4 vC;
void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; float kind=floor(vC.a*255.+.5), wet=.12; vec3 alb=vC.rgb;
  if(kind==3.){ gl_FragColor=vec4(alb*(.9+.1*sin(uTime*23.+vW.x)),0.); return; }          // flame keeps its color: zero alpha tells the last pass so
  if(kind==1.){ float g=fbm3(vL*2.2), ck=abs(fbm3(vL*vec3(4.,11.,4.)+3.)-.5); alb*=.70+.60*g; alb=mix(alb,alb*1.5+.05,smoothstep(.02,0.,ck)*smoothstep(.45,.6,g)*.6); wet=.6; }          // oiled cotton: shiny, cracked along its folds
  else if(kind==0.){ alb*=.80+.40*fbm3(vL*9.); }
  else if(kind==2.||kind==6.){ alb*=.90+.20*fbm3(vL*6.); wet=.3;
    if(vL.y>4.96&&vL.z>.10){ vec2 f=vec2(vL.x/.262,(vL.y-5.40)/.385); float eye=length(vec2((abs(f.x)-.37)/.12,(f.y-.07)/.036)), k=smoothstep(.10,.16,vL.z);          // a face: eyes under the brow, the shadow under the nose, the line of the mouth
      vec3 sk=alb; alb=mix(alb,sk*.78,k*smoothstep(2.2,1.0,eye)); if(eye<1.) alb=kind==6.?(length(vec2((abs(f.x)-.37)/.05,(f.y-.07)/.05))<1.?vec3(.03):vec3(.60,.62,.58)):sk*.28;
      alb=mix(alb,sk*.45,k*smoothstep(1.,.5,length(vec2(f.x/.16,(f.y+.29)/.05)))); if(abs(f.y+.48+.04*f.x*f.x)<.045&&abs(f.x)<.30) alb=vec3(.05,.03,.03)+sk*.08; alb*=1.-.4*smoothstep(.0,.42,f.y)*float(kind==2.); } }
  else if(kind==4.){ wet=.7; }
  else { alb*=.70+.60*fbm3(vL*8.); wet=.4; }
  vec3 c=light(alb,n,vW,wet*(.35+.65*uRain));
  vec3 V=normalize(cameraPosition-vW); float shine=kind==1.||kind==4.?.5:kind==2.?.12:0.;          // wet oilskin and rubber give back a hard glint of any lamp
  for(int i=0;i<6;i++){ vec4 P=i<3?uLitP[i]:uLampP[i-3]; vec3 C=i<3?uLitC[i]:uLampC[i-3], d=P.xyz-vW; float l=length(d), fall=1./(1.+pow(l/P.w,2.)), f=(dot(n,d/l)*.6+.4)*fall; if(i<3) c+=alb*C*floor(max(f,0.)*9.+.5)/9.;
    c+=shine*C*fall*step(.5,floor(pow(max(dot(reflect(-d/l,n),V),0.),10.)*3.+.5))*(.22+.25*fbm3(vL*5.)); }
  gl_FragColor=vec4(fogged(c,vW),1.); }`;
const LIT = { uLitP: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 0, 1)) }, uLitC: { value: [0, 1, 2].map(() => new T.Vector3()) } };
// a dark, wet night with nothing lit, for when the scene's own uniforms are not given
export const night = () => { const v = (...a) => ({ value: new T.Vector3(...a) }); return { uTime: { value: 0 }, uCloudT: { value: 0 }, uRain: { value: .7 }, uTide: { value: 5 }, uFog: { value: .0009 }, uPour: { value: 0 }, uZoom: { value: 1 }, uKindle: { value: 1 }, uDry: { value: new T.Vector4() }, uSwell: { value: new T.Vector4() }, uRun: { value: new T.Vector2() }, uSweep: { value: new T.Vector4() },
  uLampP: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 0, 1)) }, uLampC: { value: [0, 1, 2].map(() => new T.Vector3()) }, uKeyDir: v(.3, .8, .5), uKey: v(.02, .028, .031), uAmb: v(.095, .135, .155), uZen: v(.027, .042, .050), uHor: v(.046, .070, .078), uGlow: v(0, 0, 0), uGlowDir: v(0, 1, 0) }; };

export async function loadPeople({ U, base = './' } = {}) {
  if (D) return D; const [j, b] = await Promise.all([fetch(base + 'people.json').then((r) => r.json()), fetch(base + 'people.bin').then((r) => r.arrayBuffer())]); D = j; BIN = b;
  MAT = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...(U || night()), ...LIT } }); return D;
}
export function lit(i, pos, reach = 16, color = [1.3, .9, .5]) { if (!pos) LIT.uLitC.value[i].set(0, 0, 0); else { LIT.uLitP.value[i].set(pos.x, pos.y, pos.z, reach); LIT.uLitC.value[i].set(...color); } }

// a figure as the file holds it: where each point is at rest, which way it faces, its color and stuff, and the one or two bones that carry it
function shape(name, d) {
  if (GEO[name]) return GEO[name]; const n = d.n, q = new Uint16Array(BIN, d.pos, n * 3), rest = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) rest[i] = d.lo[i % 3] + q[i] / 2048;
  const nb = new Int8Array(BIN, d.nor, n * 4), nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nor[i * 3 + k] = nb[i * 4 + k] / 127;
  let rest0 = rest; if (d.rest != null) { const r = new Uint16Array(BIN, d.rest, n * 3); rest0 = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) rest0[i] = d.rlo[i % 3] + r[i] / 2048; }          // the dead are kept as they lie, and as they stood: the second is what their faces are painted by
  return GEO[name] = { n, rest, nor, col: new T.BufferAttribute(new Uint8Array(BIN, d.col, n * 4), 4, true), aRest: new T.BufferAttribute(rest0, 3), idx: new T.BufferAttribute(new Uint16Array(BIN, d.idx, d.tris * 3), 1), skin: d.skin == null ? null : new Uint8Array(BIN, d.skin, n * 4) };
}
function mesh(g, own) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(own ? g.rest.slice() : g.rest, 3)); b.setAttribute('normal', new T.BufferAttribute(own ? g.nor.slice() : g.nor, 3)); b.setAttribute('aCol', g.col); b.setAttribute('aRest', g.aRest); b.setIndex(g.idx); const m = new T.Mesh(b, MAT); m.frustumCulled = false; return m; }
// one held frame of a figure: every point carried by its bones. Kept, since the same frame comes round again.
function pose(fig, clip, f) {
  const key = fig + ' ' + clip + ' ' + f; if (POSES[key]) return POSES[key]; const g = GEO[fig], c = D.clips[clip], B = D.bones.length, M = new Int16Array(BIN, c.at + f * B * 24, B * 12), n = g.n, P = new Float32Array(n * 3), N = new Float32Array(n * 3), R = g.rest, Q = g.nor, S = g.skin;
  for (let i = 0; i < n; i++) { const x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2], a = Q[i * 3], b = Q[i * 3 + 1], e = Q[i * 3 + 2]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 2; k++) { const w = (k ? 255 - S[i * 4 + 2] : S[i * 4 + 2]) / 255; if (!w) continue; const o = S[i * 4 + k] * 12, s = w / 8192;
      px += (M[o] * x + M[o + 1] * y + M[o + 2] * z) * s + M[o + 9] * w / 512; py += (M[o + 3] * x + M[o + 4] * y + M[o + 5] * z) * s + M[o + 10] * w / 512; pz += (M[o + 6] * x + M[o + 7] * y + M[o + 8] * z) * s + M[o + 11] * w / 512;
      nx += (M[o] * a + M[o + 1] * b + M[o + 2] * e) * s; ny += (M[o + 3] * a + M[o + 4] * b + M[o + 5] * e) * s; nz += (M[o + 6] * a + M[o + 7] * b + M[o + 8] * e) * s; }
    P[i * 3] = px; P[i * 3 + 1] = py; P[i * 3 + 2] = pz; N[i * 3] = nx; N[i * 3 + 1] = ny; N[i * 3 + 2] = nz; }
  return POSES[key] = { P, N };
}

export function person(name, o = {}) {
  const fig = D.figures[name], root = new T.Group(), body = mesh(shape(name, fig), true), k = (o.scale ?? 1) * fig.scale; root.scale.set(o.mirror ? -k : k, k, k); root.add(body); const carried = {};
  const S = { clip: null, t0: 0, now: 0, loop: true, frame: -1, speed: o.speed ?? 1, phase: o.phase ?? 0 };
  const show = (f) => { if (f === S.frame) return; S.frame = f; const put = (m, fg) => { const p = pose(fg, S.clip, f), a = m.geometry.attributes; a.position.array.set(p.P); a.normal.array.set(p.N); a.position.needsUpdate = a.normal.needsUpdate = true; }; put(body, name); for (const [n, m] of Object.entries(carried)) if (m.visible) put(m, n); };
  const api = { root, body, name,
    get clip() { return S.clip; }, get frame() { return S.frame; }, get length() { return D.clips[S.clip].n / STOP; },
    get ended() { return !S.loop && (S.now - S.t0) * S.speed + S.phase >= D.clips[S.clip].n / STOP; },
    play(clip, p = {}) { const c = D.clips[clip]; if (!c) throw new Error('no clip ' + clip); S.clip = clip; S.t0 = p.at ?? S.now; S.loop = p.loop ?? true; S.frame = -1; if (p.phase != null) S.phase = p.phase; if (p.speed != null) S.speed = p.speed;
      for (const m of Object.values(carried)) m.visible = false; for (const n of c.props) { if (!carried[n]) { carried[n] = mesh(shape(n, D.figures[n]), true); root.add(carried[n]); } carried[n].visible = true; } return api.tick(S.now); },
    tick(seconds) { S.now = seconds; const c = D.clips[S.clip], n = c.n; let f = Math.max(0, Math.floor(((seconds - S.t0) * S.speed + S.phase) * STOP + 1e-6)); if (!S.loop) f = Math.min(f, n - 1); else if (c.hold) { if (f >= n) f = c.hold[0] + (f - c.hold[0]) % (c.hold[1] - c.hold[0]); } else f %= n; show(f); return api; },
    point(what, to = new T.Vector3()) { const p = D.clips[S.clip].points[what]; if (!p) return null; root.updateWorldMatrix(true, false); return to.set(...p[Math.max(0, S.frame)]).applyMatrix4(root.matrixWorld); },
    at(mark) { return D.clips[S.clip].marks[mark] / STOP / S.speed; } };
  return api.play(o.clip ?? 'wave', { loop: o.loop });
}
// the keeper lies with his belt over the root, his head toward -x and his feet toward +x, on the ground at y = 0. The skipper's root is the floor under the hub of his wheel: the wheel stands in the plane z = 0 and he hangs behind it, at -z, facing +z.
export function still(name) { const m = mesh(shape(name, D.statics[name])); m.name = name; return m; }
export function prop(name = 'lantern') { const m = mesh(shape(name, D.figures[name])); m.name = name; return m; }
export const people = () => D;
