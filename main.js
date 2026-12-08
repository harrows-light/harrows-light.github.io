import * as T from 'three';
import * as S from './shaders.js?v=c92d9d1900';
const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search);
addEventListener('error', (e) => { $('err').textContent += e.message + '\n'; });
addEventListener('unhandledrejection', (e) => { $('err').textContent += (e.reason?.stack || e.reason) + '\n'; });
const W = await (await fetch('world.json?v=c92d9d1900')).json();

// ---------- the palette: everything on screen is one of these. The last row, amber, is only for fire and lamplight. ----------
const PALETTE = `05080a 0a1013 10181c 172126 1f2b30 29373c 35454a 43555a 54676b 687b7e 7f9293 98a9a8 b3c1be ced8d4
  07110f 0c1c1b 132a29 1c3a38 284c48 38605a 4e776d 6b9185  11150f 1c211a 2b3127 3f453a 585e50  222a2b 374041 505b5b 6e7978 8b9694
  210a09 3a100e 541a16 6e2a23  110e0d 1f1a18 312925 463b34 5f5247 7b6d5f  231815 382720 50392e 6a5041
  211810 37281a 544028 775b38 a88250 d6b376 f0dfb4`.trim().split(/\s+/).map((h) => new T.Vector3(...[0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255)));

const U = { uTime: { value: 0 }, uCloudT: { value: 0 }, uRain: { value: .6 }, uOut: { value: .6 }, uPour: { value: 0 }, uBoat: { value: new T.Matrix4() }, uTide: { value: 5 }, uFog: { value: .0006 }, uSwell: { value: new T.Vector4() }, uRun: { value: new T.Vector2() }, uWay: { value: new T.Vector2(1, 0) }, uSweep: { value: new T.Vector4() }, uKindle: { value: 1 }, uZoom: { value: 1 }, uDry: { value: new T.Vector4() }, uLampP: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 0, 1)) }, uLampC: { value: [0, 1, 2].map(() => new T.Vector3()) } };
for (const k of ['uKeyDir', 'uKey', 'uAmb', 'uZen', 'uHor', 'uGlow', 'uGlowDir']) U[k] = { value: new T.Vector3() };
const mat = (kind, tint = [.4, .4, .4], o = {}) => new T.ShaderMaterial({ vertexShader: S.solidVS, fragmentShader: S.solidFS(kind), defines: { [kind]: 1 },
  uniforms: { ...U, tint: { value: new T.Vector3(...tint) }, tint2: { value: new T.Vector3(...(o.tint2 ?? tint)) }, dado: { value: o.dado ?? 0 }, boards: { value: o.boards ? 1 : 0 } }, side: o.double ? T.DoubleSide : T.FrontSide });

// ---------- helpers. Feet. East is +x, up is +y, north is -z. ----------
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g); };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 5, y * 2.1) * .28 + noise(x * 4.3, y * 4.3 + 9) * .17;
const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
function inland(x, y) { // feet inside the coastline, negative out at sea
  let d = 1e9, inside = false; const C = W.coast;
  for (let i = 0, j = C.length - 1; i < C.length; j = i++) { d = Math.min(d, segDist(x, y, C[j], C[i])); if ((C[i][1] > y) !== (C[j][1] > y) && x < (C[j][0] - C[i][0]) * (y - C[i][1]) / (C[j][1] - C[i][1]) + C[i][0]) inside = !inside; }
  return inside ? d : -d;
}
const spots = [...Object.values(W.places), [...W.tower, W.base]], P = W.places;
const LOOM = 1.9, TALL = 3.2, [TX, TY] = P.trawler;        // the tower is drawn 3.2 times life size, and the ground near it rises somewhat to match
const stretch = (x, y, k) => k === 1 ? 1 : mix(1 + (k - 1) * .25, k, 1 - ss(260, 1000, Math.hypot(x - W.tower[0], y - W.tower[1])));
function natural(x, y, d) {
  const shore = d < 0 ? Math.max(-34, 4 + d * .17) : d < 40 ? 4 + d * .2 : 12 + (d - 40) * .085;
  let a = 0, b = 0; for (const s of spots) { const w = 1 / ((x - s[0]) ** 2 + (y - s[1]) ** 2 + 900); a += w * s[2]; b += w; }
  const t = ss(50, 320, d), flat = ss(120, 330, Math.min(Math.hypot(x - W.tower[0], y - W.tower[1]), Math.hypot(x - P.oil[0], y - P.oil[1])));
  const crag = ss(TY + 20, TY + 130, y) * (1 - ss(120, 300, d)); let h = mix(shore, a / b, t);
  h += (fbm(x * .012, y * .012) - .5) * mix(2, 12, t) * flat + (fbm(x * .05, y * .05) - .5) * mix(1.6, 3, t) * flat + (fbm(x * .06 + 3, y * .06) - .42) * 9 * crag * ss(-70, -10, d);
  return mix(1.2 - clamp(x - TX, -40, 40) * .06, h, ss(24, 60, Math.hypot(x - TX - 2, (y - TY + 10) * 1.1)));        // the ledge the trawler sits on
}

// ---------- paths. J: where they meet at each place. Each one climbs evenly and winds through its own kind of wood. ----------
const J = { beach: [738, 108], trawler: [652, 176], cairn: [150, -250], yard: [-325, 60], tower: [-452, 74], oil: [-330, 198], landing: [240, -915], point: [765, -790], head: [-105, 878], overlook: [-668, -195], cove: [-715, -372] };
const PAD = { beach: 9, cairn: 21, yard: 17, landing: 12, overlook: 9, head: 10, point: 10 }, FLAT = { beach: 34, cairn: 95, yard: 175, landing: 85, overlook: 75, head: 120, point: 60 },        // level ground around each crossroads, in feet
  STUBS = [[[802, 84], [738, 108]], [[-105, 878], [-66, 960]], [[-232, -50], [-285, 10]], [[216, -226], [150, -250]], [[-452, 74], [-482, 97]]], CART = [-284, -38], BARE = new Set(['strand', 'shore', 'yard', 'cliff']);
const TOP = Object.fromEntries(Object.keys(J).map((k) => [k, k === 'tower' || k === 'oil' ? W.base : natural(...J[k], inland(...J[k]))]));
const pathPosts = [];
const TRAILS = [
  ['beach', 'cairn', 'black', 'The Black Wood', [[694, 101], [648, 66], [575, -5], [500, -50], [430, -130], [330, -140], [235, -216]]],
  ['beach', 'trawler', 'strand', 'The Strand', [[716, 136], [688, 160]]],
  ['cairn', 'landing', 'birch', 'The Birches', [[100, -300], [70, -390], [140, -500], [230, -590], [215, -710], [180, -810], [212, -872]]],
  ['cairn', 'yard', 'dead', 'The Dead Stand', [[84, -228], [10, -180], [-60, -215], [-140, -175], [-190, -90], [-242, -42], [-285, 10]]],
  ['yard', 'tower', 'yard', 'Tower Yard', [[-390, 66]]], ['yard', 'oil', 'yard', 'Tower Yard', [[-324, 125]]],
  ['yard', 'head', 'crooked', 'The Crooked Wood', [[-362, 100], [-400, 160], [-404, 235], [-380, 330], [-290, 430], [-310, 560], [-205, 680], [-190, 800]]],
  ['yard', 'overlook', 'blown', 'The Blowdown', [[-372, 0], [-420, -70], [-520, -70], [-585, -150]]],
  ['overlook', 'cove', 'cliff', 'The Cove Path', [[-672, -262], [-692, -325]]], ['landing', 'point', 'shore', 'The South Shore', [[330, -922], [450, -880], [560, -850], [680, -800]]],
].map(([a, b, kind, name, via]) => {
  const c = new T.CatmullRomCurve3([J[a], ...via, J[b]].map(([x, y]) => new T.Vector3(x, 0, y)), false, 'centripetal'), L = c.getLength(), n = Math.ceil(L / 12), pt = (u) => { const p = c.getPointAt(clamp(u)); return [p.x, p.z]; }, pts = Array.from({ length: n + 1 }, (_, i) => pt(i / n));
  const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]); return { a, b, kind, name, L, pt, pts, n, ends: [a, b].map((k) => TOP[k]), flat: [a, b].map((k) => Math.min(.4, (FLAT[k] ?? 10) / L)), box: [Math.min(...X) - 75, Math.max(...X) + 75, Math.min(...Y) - 75, Math.max(...Y) + 75] }; });
const ROAD = new Set(['cairn-landing', 'cairn-yard', 'yard-tower', 'yard-oil']);        // the supply road, worn into ruts by the station's cart. The rest are footpaths.
function along(t, x, y) { let d = 1e9, u = 0, side = 1; for (let i = 0; i < t.n; i++) { const a = t.pts[i], b = t.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], f = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)), e = Math.hypot(x - a[0] - dx * f, y - a[1] - dy * f); if (e < d) { d = e; u = (i + f) / t.n; side = dx * (y - a[1]) - dy * (x - a[0]) < 0 ? -1 : 1; } } return [d, u, d * side]; }
const DROP = (() => { const t = TRAILS.find((t) => t.kind === 'cliff'), u = .44, p = t.pt(u), q = t.pt(u + .05), L = Math.hypot(q[0] - p[0], q[1] - p[1]); return { u, p, n: [(q[0] - p[0]) / L, (q[1] - p[1]) / L] }; })();      // the edge where the cove path stops
function height(x, y, k = 1) { // k stretches everything above the beach, to make the tower loom
  const d = inland(x, y); let h = natural(x, y, d), sum = 0, w = 0, near = 1e9;
  if (d > -8) for (const t of TRAILS) { if (x < t.box[0] || x > t.box[1] || y < t.box[2] || y > t.box[3]) continue; const [e, u] = along(t, x, y), v = 1 / (e * e + 4); sum += v * mix(...t.ends, t.kind === 'cliff' ? ss(DROP.u - .02, DROP.u + .04, u) : ss(t.flat[0], 1 - t.flat[1], u) * .4 + clamp((u - t.flat[0]) / (1 - t.flat[0] - t.flat[1])) * .6); w += v; near = Math.min(near, e); }
  for (const k in FLAT) { const e = Math.hypot(x - J[k][0], y - J[k][1]), R = FLAT[k]; if (e < R * 1.8) h = mix(TOP[k], h, Math.max(ss(R * .8, R * 1.8, e), 1 - ss(0, 30, d))); }
  { const dx = x - DROP.p[0], dy = y - DROP.p[1], e = Math.hypot(dx, dy); if (e < 170) h = mix(mix(TOP.overlook, TOP.cove, ss(-2, 7, dx * DROP.n[0] + dy * DROP.n[1] + (noise(x * .07, y * .07) - .5) * 5)), h, Math.max(ss(85, 170, e), 1 - ss(0, 26, d))); if (e < 45) near = 1e9; }
  if (near < 70) h = mix(sum / w, h, Math.max(ss(11, 70, near), 1 - ss(-6, 8, d)));
  { const e = Math.hypot(x + 818, y + 6); if (e < 64) h = mix(Math.min(h, -14), h, ss(34, 64, e)); }          // deep water in front of the sea cave
  return h > 18 ? 18 + (h - 18) * stretch(x, y, k) : h;
}
const at = (x, y, h) => new T.Vector3(x, h, -y);

// ---------- scene ----------
const PROPS = {};
const scene = new T.Scene(), inside = new T.Scene(), cam = new T.PerspectiveCamera(45, 16 / 9, .5, 9000);
// wood and stone are drawn in feet. Wood grain always runs the long way.
function grain(g, m) { const k = m.defines ?? {}, q = g.parameters, wood = k.WOOD, stone = k.TOWER || k.RUIN || k.CLIFF; if (!q || !(wood || stone)) return; const u = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
  if (g.type === 'BoxGeometry') { const d = [q.width, q.height, q.depth], long = d.indexOf(Math.max(...d)); for (let i = 0; i < u.count; i++) { const N = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), P = [p.getX(i), p.getY(i), p.getZ(i)], f = N.indexOf(Math.max(...N)); let a = [0, 1, 2].filter((x) => x !== f); if (stone) a = f === 1 ? [0, 2] : [f === 0 ? 2 : 0, 1]; else if (a[1] === long) a.reverse(); u.setXY(i, P[a[0]] + (stone ? 40 : 0), P[a[1]] + (stone ? d[a[1]] / 2 + 9.3 : 20)); } }
  else if (wood && g.type === 'CylinderGeometry') { const r = Math.max(q.radiusTop, q.radiusBottom), flat = q.height < r; for (let i = 0; i < u.count; i++) { if (flat || Math.abs(n.getY(i)) > .9) u.setXY(i, p.getX(i), p.getZ(i) + 20); else u.setXY(i, u.getY(i) * q.height, u.getX(i) * r * 6.28 + 20); } }
  else if (wood && g.type === 'TorusGeometry') for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * q.radius * 6.28, u.getY(i) * q.tube * 6.28 + 20); }
const add = (geo, m, parent = scene) => { grain(geo, m); const o = new T.Mesh(geo, m); parent.add(o); return o; };
const box = (w, h, d, m, x, y, z, parent) => { const o = add(new T.BoxGeometry(w, h, d), m, parent); o.position.set(x, y, z); return o; };
// a spar that has snapped: gray outside, pale and raw within, torn into long splinters along the grain
function snapped(p, len, r0, r1, seed = 1, m = M.wood) {
  const N = 26, V = 14, pos = [], uv = [], idx = [], h = (i) => { const v = Math.sin((i + seed * 17) * 91.7) * 4375.5; return v - Math.floor(v); }, tear = Array.from({ length: N }, (_, i) => -1.1 + 1.5 * Math.max(0, Math.sin(i / N * 6.283 + seed)) + (i % 2 ? .9 * h(i) : -.15 * h(i)));
  for (let v = 0; v <= V; v++) for (let i = 0; i <= N; i++) { const a = i / N * 6.28319, t = v / V, r = (r0 + (r1 - r0) * t) * (1 + .05 * Math.sin(a * 3 + v * .4)), x = t * len + (v === V ? tear[i % N] : v === V - 1 ? Math.min(0, tear[i % N] + .3) : 0); pos.push(x, Math.cos(a) * r, Math.sin(a) * r); uv.push(x, a * r0); }
  for (let v = 0; v < V; v++) for (let i = 0; i < N; i++) { const a = v * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, m, p);
  const raw = mat('WOOD', [.56, .44, .29], { double: true }), end = add(new T.CircleGeometry(r0, 18), mat('WOOD', [.30, .25, .19], { double: true }), p); end.rotation.y = -Math.PI / 2; end.position.x = .01;
  const core = add(new T.CylinderGeometry(r1 * .86, r1 * .95, 1.6, 14), raw, p); core.rotation.z = -Math.PI / 2; core.position.x = len - 1.9;
  for (let i = 0; i < 30; i++) { const a = h(i + 40) * 6.283, q = Math.sqrt(h(i + 80)) * r1 * .86, l = .7 + 1.5 * h(i + 120) * (.45 + .55 * Math.max(0, Math.cos(a - seed))), w = .05 + .09 * h(i + 160), c = new T.ConeGeometry(w, l, 4, 1), u = c.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getY(k) * l, u.getX(k) * .4 + i); const o = add(c, raw, p); o.position.set(len - 1.15 + l / 2, Math.cos(a) * q, Math.sin(a) * q); o.rotation.set(0, 0, -Math.PI / 2 + (h(i + 240) - .5) * .22); o.scale.z = .45; }
}
// a second spar laid across the first and lashed there, over and under, the way a rigger would
function lashed(p, at, r, len, r2, lean = 0) {
  const g = new T.Group(), y = r + r2 * .92, s = new T.Group(); g.position.x = at; p.add(g); s.position.y = y; s.rotation.y = lean; g.add(s);
  const c = new T.CylinderGeometry(r2 * .78, r2, len, 14, 1), o = add(c, M.wood, s), u = c.attributes.uv; o.rotation.x = Math.PI / 2; for (let k = 0; k < u.count; k++) u.setXY(k, u.getY(k) * len, u.getX(k) * r2 * 6.28); for (const z of [-len / 2 + .35, len / 2 - .35]) { const b = add(new T.CylinderGeometry(r2 * .98, r2 * .98, .22, 14), M.iron, s); b.rotation.x = Math.PI / 2; b.position.z = z; }
  const hemp = mat('ROPE', [.44, .375, .265]), turn = (pts, w, shut = true, n = 40) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v)), shut), n, w, 6), hemp, g);
  for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { const e = (k - 1) * .115; turn([[e * .4, y + r2 + .05, -e * d * .6], [d * (r2 + .1) + e, y * .55, r * .86 + .05], [d * r2 * .7 + e, -r * .25, r + .05], [e, -r - .05, 0], [-d * r2 * .7 + e, -r * .25, -r - .05], [-d * (r2 + .1) + e, y * .55, -r * .86 - .05]], .055); }
  for (let k = 0; k < 2; k++) { const v = y - r2 + .02 - k * .1, X = r2 + .14, Z = r + .02; turn([[X, v, Z], [X, v, -Z], [-X, v, -Z], [-X, v, Z]], .05); }
  turn([[r2 + .1, .1, r + .04], [r2 + .25, -.5, r + .12], [r2 + .12, -1.1, r + .05], [r2 + .3, -1.7, r + .1]], .05, false, 14);
}
function rod(a, b, r, m, parent, r2 = r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), o = add(new T.CylinderGeometry(r2, r, A.distanceTo(B), 7), m, parent); o.position.copy(A).lerp(B, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize());
  if (r < .1) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1], 2)); parent.add(new T.Line(g, m)); }   // ropes never break up, however far off
  return o; }
// hand-painted pictures: ordinary 480 x 270 PNG files in art/, shown exactly as drawn
const picture = async (name) => { const t = await new T.TextureLoader().loadAsync(`art/${name}.png`); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; return t; };
const ART = {}; for (const n of ['captain', 'captain_gone', 'greaves', 'greaves_nokey', 'greaves_gone', 'eyes', 'hand']) ART[n] = await picture(n);
const M = { ground: mat('GROUND'), rock: mat('ROCK'), jag: mat('JAG'), hull: mat('HULL', undefined, { double: true }), wood: mat('WOOD', [.40, .345, .29]), deck: mat('WOOD', [.43, .39, .34], { boards: true }), white: mat('PAINT', [.62, .65, .62]),
  dark: mat('PAINT', [.20, .27, .26]), iron: mat('IRON'), tower: mat('TOWER'), net: mat('NET', undefined, { double: true }), glass: mat('GLASS'), tree: mat('TREE', undefined, { double: true }), captain: mat('CAPTAIN'), slate: mat('PAINT', [.20, .23, .24]), brass: mat('BRASS'), cloth: mat('FLAT', [.36, .37, .34], { double: true }), paper: mat('PAPER', [.64, .60, .48], { double: true }), bone: mat('FLAT', [.60, .62, .56]), black: mat('FLAT', [.05, .06, .06]), cave: mat('CAVE', undefined, { double: true }), pool: mat('POOL') };

M.captain.uniforms.uArt = { value: ART.captain };
const painted = add(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: S.artVS, fragmentShader: S.artFS, uniforms: { ...U, uArt: { value: null }, uFall: { value: 0 }, uPane: { value: 0 } }, depthTest: false, depthWrite: false, transparent: true, blending: T.NoBlending })); painted.frustumCulled = false; painted.renderOrder = 1.5; painted.visible = false;
const over = new T.Scene(); over.add(painted);

{ const sky = add(new T.IcosahedronGeometry(100, 3), new T.ShaderMaterial({ vertexShader: S.skyVS, fragmentShader: S.skyFS, uniforms: U, side: T.BackSide, depthWrite: false, depthFunc: T.LessEqualDepth })); sky.frustumCulled = false; sky.renderOrder = -1; const s2 = sky.clone(); inside.add(s2); PROPS.insideSky = s2; }

function nearTrail(x, y) { let d = 1e9, id = 0, v = 0, w = 99; TRAILS.forEach((t, k) => { if (x < t.box[0] || x > t.box[1] || y < t.box[2] || y > t.box[3]) return; const [e, u, c] = along(t, x, y); if (e < d) { d = e; id = k; v = u; w = c; } }); for (const [a, b] of STUBS) d = Math.min(d, segDist(x, y, a, b)); for (const k in PAD) d = Math.min(d, Math.max(0, Math.hypot(x - J[k][0], y - J[k][1]) - PAD[k])); return [d, id, v, w]; }
const trailDist = (x, y) => nearTrail(x, y)[0], CLEAR = [[W.tower, 165], [[-285, 10], 105], [[-325, 160], 95], [P.head, 130], [P.cairn, 62], [[215, -905], 100], [P.overlook, 85], [P.cove, 80], [P.point, 110]];
const open = (x, y) => Math.min(...CLEAR.map(([p, r]) => Math.hypot(x - p[0], y - p[1]) - r));                                      // feet outside the nearest clearing
// land: a fine patch around the beach and trawler, and a coarse one for the rest of the island
const FINE = [440, -60, 920, 480];
function patch(x0, y0, x1, y1, step, k, skip) {
  const nx = Math.round((x1 - x0) / step), ny = Math.round((y1 - y0) / step), pos = new Float32Array((nx + 1) * (ny + 1) * 3), info = new Float32Array((nx + 1) * (ny + 1) * 3), run = new Float32Array((nx + 1) * (ny + 1) * 3), idx = []; let i = 0;
  for (let j = 0; j <= ny; j++) for (let n = 0; n <= nx; n++, i++) {
    const x = x0 + n * step, y = y0 + j * step, d = inland(x, y), [trail, id, u, across] = d > -20 ? nearTrail(x, y) : [99, 0, 0, 99], tr = TRAILS[id]; run.set([u * tr.L * (tr.ends[0] > tr.ends[1] ? 1 : -1), across, ROAD.has(tr.a + '-' + tr.b) ? 1 : 0], i * 3); pos.set([x, height(x, y, k) - (skip && x > FINE[0] && x < FINE[2] && y > FINE[1] && y < FINE[3] ? 1.5 : 0), -y], i * 3);
    info.set([ss(45, 170, d), Math.min(trail, 60), ss(55, 85, d) * ss(-8, 14, open(x, y)) * (1 - .6 * ss(80, 160, trail))], i * 3);
    if (n < nx && j < ny) { const a = i, b = i + 1, c = i + nx + 1, e = c + 1; if (!(skip && x > FINE[0] + step && x + step < FINE[2] - step && y > FINE[1] + step && y + step < FINE[3] - step)) idx.push(a, b, c, b, e, c); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aInfo', new T.BufferAttribute(info, 3)); g.setAttribute('aRun', new T.BufferAttribute(run, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(info.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lands = {}; function land(k) {
  if (!lands[k]) { const g = lands[k] = new T.Group(); add(patch(...FINE, 3, k, false), M.ground, g); add(patch(-1180, -1100, 1060, 1220, 6, k, true), M.ground, g); scene.add(g); }
  for (const i in lands) lands[i].visible = i == k;
}

const SEA = { uLand: { value: null }, uLandBox: { value: new T.Vector4() } }, depths = {}, COASTS = { east: [420, -800, 600, 1000], south: [-60, 440, 1320, 900], point: [560, 440, 700, 700], west: [-1200, 0, 700, 700], north: [-460, -1350, 900, 900] };   // scene x, z, width, depth
function coast(k) { // worked out the first time each coast is seen
  if (!depths[k]) { const n = 320, b = COASTS[k], data = new Uint16Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) data[j * n + i] = T.DataUtils.toHalfFloat(height(b[0] + (i + .5) / n * b[2], -(b[1] + (j + .5) / n * b[3]))); const t = depths[k] = new T.DataTexture(data, n, n, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; }
  SEA.uLand.value = depths[k]; SEA.uLandBox.value.set(...COASTS[k]);
}
// sea, with a height map of the land so waves know how deep the water is
{
  const c = 300, pos = [], idx = [], warp = (u) => Math.sinh(u * 4.2) / Math.sinh(4.2) * 7000;
  for (let j = 0; j <= c; j++) for (let i = 0; i <= c; i++) { pos.push(740 + warp(i / c * 2 - 1), 0, -250 + warp(j / c * 2 - 1)); if (i < c && j < c) { const a = j * (c + 1) + i; idx.push(a, a + c + 1, a + 1, a + 1, a + c + 1, a + c + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const sea = add(g, new T.ShaderMaterial({ vertexShader: S.seaVS, fragmentShader: S.seaFS, uniforms: { ...U, ...SEA }, transparent: true })); sea.frustumCulled = false; sea.renderOrder = 1; PROPS.sea = sea;
}

// boulders and loose stones
function boulder(v, fine = 5) { const g = new T.IcosahedronGeometry(1, fine), p = g.attributes.position, a = new T.Vector3(); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); let r = .72 + .5 * fbm(a.x * 1.3 + v * 9 + a.z, a.y * 1.4 + a.z * 1.1 + 4); for (let k = 0; k < 7; k++) { const n = new T.Vector3(hash(v, k) - .5, hash(k, v + 3) - .5, hash(v + 7, k + 1) - .5).normalize(), d = a.dot(n); if (d * r > .72) r = .72 / d; } p.setXYZ(i, a.x * r, a.y * r, a.z * r); } return smooth(g); }
function shard(v) { // a blade of ledge: a solid cut by a few flat planes
  const g = new T.IcosahedronGeometry(1, 7), p = g.attributes.position, a = new T.Vector3(), cut = []; for (let k = 0; k < 17; k++) { const t = k * 2.4 + hash(v, k), e = k < 9 ? (hash(k, v) - .4) * .6 : .35 + hash(k, v + 2) * .8; cut.push([new T.Vector3(Math.cos(t) * Math.cos(e), Math.sin(e), Math.sin(t) * Math.cos(e)), .42 + .4 * hash(v + 5, k)]); } cut.push([new T.Vector3(0, -1, 0), .8]);
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); let r = 1.7; for (const [n, d] of cut) { const c = a.dot(n); if (c > .01) r = Math.min(r, d / c); } p.setXYZ(i, a.x * r, a.y * r, a.z * r); } g.computeVertexNormals(); return g; }
function smooth(g) { const p = g.attributes.position, m = new Map(), key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) || new T.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); m.set(k, v); } for (let i = 0; i < p.count; i++) { const v = m.get(key(i)).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; }
// a brass barn lantern, the same wherever it is seen
function lantern(l, glass) { const part = (geo, m, x, y, r) => { const o = add(geo, m, l); o.position.set(x, y, 0); if (r) o.rotation.z = r; }, cyl = (a, b, h) => new T.CylinderGeometry(a, b, h, 12); part(cyl(.40, .47, .32), M.brass, 0, -.52); part(cyl(.2, .2, .14), M.brass, 0, -.3); const globe = new T.SphereGeometry(.27, 12, 9); globe.scale(1, 1.15, 1); part(globe, glass, 0, .02); part(cyl(.12, .27, .2), M.brass, 0, .38); part(cyl(.1, .1, .16), M.brass, 0, .54); for (const s of [-1, 1]) { part(cyl(.055, .055, .86), M.brass, s * .42, -.02); part(cyl(.055, .055, .36), M.brass, s * .27, .48, s * .9); } part(new T.TorusGeometry(.40, .025, 4, 16, Math.PI), M.brass, 0, .3); part(cyl(.03, .03, .56), M.brass, 0, .06, Math.PI / 2); }
const tmp = new T.Object3D(), PROP = { sea: PROPS.sea }, WOODS = [], ROCKS = [];
function scatter(geo, m, list) { const o = new T.InstancedMesh(geo, m, list.length); list.forEach((e, i) => { tmp.position.copy(e.p); tmp.rotation.set(...e.r); tmp.scale.set(...e.s); tmp.updateMatrix(); o.setMatrixAt(i, tmp.matrix); }); o.frustumCulled = false; scene.add(o); return o; }
// low: the same thing in far fewer triangles, drawn in its place once the whole block is more than `far` feet off, where each one is a dot or two
const LODS = []; function forest(geo, m, list, low, far = 150) { const cells = new Map(); for (const e of list) { const k = Math.floor(e.p.x / 260) + ',' + Math.floor(e.p.z / 260); cells.has(k) ? cells.get(k).push(e) : cells.set(k, [e]); } for (const l of cells.values()) { const o = scatter(geo, m, l); o.computeBoundingSphere(); o.frustumCulled = true; if (low) LODS.push({ o, geo, low, c: o.boundingSphere.center, r: o.boundingSphere.radius + far }); } }   // in blocks, so woods behind the camera cost nothing
const onLand = (x, y, sink = 0) => at(x, y, height(x, y) - sink), spin = () => [rr(-.4, .4), rr(0, 6.3), rr(-.4, .4)];
{
  const sets = [[], [], []], put = (x, y, s, sink = .35) => sets[Math.floor(rnd() * 3)].push({ p: onLand(x, y, s * sink), r: spin(), s: [s * rr(.8, 1.5), s * rr(.6, 1), s * rr(.8, 1.4)] });
  const clearOf = (x, y) => trailDist(x, y) > 13 && Math.hypot(x - P.beach[0], y - P.beach[1]) > 20 && Math.hypot(x - TX, (y - TY) * 1.5) > 42 && Math.hypot(x - 764, y - 88) > 24;
  for (let i = 0; i < 420; i++) { const x = rr(520, 900), y = rr(-60, 480), d = inland(x, y); if (d > -60 && d < 90 && clearOf(x, y)) put(x, y, rr(.6, 2.6) + (rnd() < .16 ? rr(2, 5) : 0)); }
  for (let i = 0; i < 520; i++) { const x = rr(-420, 620), y = rr(-500, 800); if (inland(x, y) > 60 && noise(x * .012 + 4, y * .012) > .48 && trailDist(x, y) > 20) { const k = stretch(x, y, LOOM), s = Math.min(rr(2, 5) + (rnd() < .2 ? rr(3, 9) : 0), (trailDist(x, y) - 14) / 2.2 / Math.sqrt(k)); sets[i % 3].push({ p: at(x, y, height(x, y, LOOM) - s * .2), r: spin(), s: [s * 1.4 * Math.sqrt(k), s * Math.sqrt(k), s * 1.2 * Math.sqrt(k)] }); } }
  // the ledge she is wrecked on: upturned beds of rock, all leaning the same way, as broken ledge does
  const jags = [[], [], []], jag = (x, y, w, h, up = 0) => jags[Math.floor(rnd() * 3)].push({ p: at(TX + x, TY + y, height(TX + x, TY + y) + h * .25 + up), r: [rr(-.18, .18), rr(-.35, .35), rr(.30, .55)], s: [w * rr(.45, .7), h, w * rr(.9, 1.4)] });
  for (let i = 0; i < 260; i++) { const x = rr(-52, 74), y = rr(-40, 40), hull = Math.abs(y + 4) < 10 && x > -34 && x < 34; if (hull) { jag(x, y, rr(3, 5), rr(2.2, 3.6)); } else if (y < 0) { if (y > -33 + noise(x * .1, 3) * 14) jag(x, y, rr(3.5, 7), rr(2.5, 6) * (y < -22 ? .7 : 1)); } else jag(x, y, rr(4, 8), rr(5, 11)); }
  for (const [x, y, w, h] of [[2.5, -14, 2.6, 6.2], [-6, -15, 2, 4.4], [12, -16, 2.4, 4.8], [-31, -11, 3.4, 8], [-38, -3, 4, 9], [34, -13, 3.6, 8.5], [41, -6, 4.2, 10], [48, 4, 4, 8], [57, -8, 3.4, 7], [66, 2, 3, 6], [-16, 13, 5, 12], [4, 15, 5, 11], [24, 14, 5, 13], [38, 12, 5, 12], [-34, 12, 5, 11]]) jag(x, y, w, h);
  for (const [x, y, h] of [[0, 0, 19], [14, 9, 13], [-13, 8, 15], [8, -12, 12], [-9, -12, 12], [26, 0, 9], [-27, 14, 7], [-24, 25, 10], [-28, -2, 5], [-22, 8, 6]]) jags[0].push({ p: at(915 + x, -825 + y, 2), r: [.1, x, .35], s: [9 + h * .35, h * 2.2, 10] });                          // the sea rocks
  jags.forEach((l, i) => forest(shard(i + 1), M.jag, l));
  sets.forEach((l, i) => forest(boulder(i + 1), M.rock, l)); for (const l of sets) for (const e of l) if (e.s[1] > 1.6) ROCKS.push({ x: e.p.x, y: -e.p.z, s: e.s[1] });
  const cob = []; for (let i = 0; i < 1500; i++) { const a = i % 2, x = a ? rr(690, 790) : rr(590, 700), y = a ? rr(40, 165) : rr(130, 215), s = rr(.12, .42); if (trailDist(x, y) > 7) cob.push({ p: onLand(x, y, s * .2), r: spin(), s: [s * 1.3, s * .7, s] }); } forest(smooth(new T.IcosahedronGeometry(1, 1)), M.rock, cob);
}

// ---------- the woods ----------
// full: spruce up close. far: the same, simpler. snag: dead and silver. birch: bare for winter. crooked: stunted and combed flat by the wind.
function tree(kind, v) {
  const o = { full: [36, 19, 6, 2 + v, -1], far: [36, 10, 5, 3, -1], snag: [34, 9, 2, 1.5, -3], birch: [34, 15, 2, 1 + v, -2], crooked: [15, 9, 6, 8 + v * 2, -1] }[kind], [H, whorls, arms, bend, bark] = o, bare = kind === 'snag' || kind === 'birch';
  const pos = [], nor = [], uv = [], tri = (a, b, c, n, t) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) nor.push(...n); uv.push(...t); }, B6 = [bark, 0, bark, 0, bark, 0];
  const quad = (a, b, c, d, n, wood) => { tri(a, b, c, n, wood ? B6 : [0, 0, 1, 0, 1, 1]); tri(a, c, d, n, wood ? B6 : [0, 0, 1, 1, 0, 1]); }, lean = (y) => -Math.pow(Math.max(0, y) / H, 1.6) * bend, girth = kind === 'birch' ? .42 : kind === 'crooked' ? .5 : .75;
  for (let i = 0; i < 7; i++) for (let k = 0; k < 6; k++) { const A = i / 7 * 6.2832, B = (i + 1) / 7 * 6.2832, y0 = k / 6 * H - (k ? 0 : 4), y1 = (k + 1) / 6 * H, r0 = girth * (1 - k / 6.3), r1 = girth * (1 - (k + 1) / 6.3), p = (t, y, r) => [Math.cos(t) * r + lean(y), y, Math.sin(t) * r]; quad(p(A, y0, r0), p(A, y1, r1), p(B, y1, r1), p(B, y0, r0), [Math.cos(A), 0, Math.sin(A)], true); }
  const limb = (a, b, w) => { quad([a[0], a[1] + w, a[2]], b, b, [a[0], a[1] - w, a[2]], [0, .4, .9], true); quad([a[0] + w, a[1], a[2] + w], b, b, [a[0] - w, a[1], a[2] - w], [.5, .8, 0], true); };
  // a dead limb: it sags, turns up again toward the tip, and is snapped off short or ends in a few bare twigs. It has its own dice, so nothing else on the island moves.
  let ds = 9173 + v * 977; const dr = (a, b) => a + (b - a) * (ds = ds * 16807 % 2147483647) / 2147483647, W6 = [-3.5, 0, -3.5, 0, -3.5, 0];
  const stick = (P, r0, r1) => { const n = P.length - 1, ring = (k) => { const q = P[k], e = P[Math.min(n, k + 1)], d = P[Math.max(0, k - 1)], h = Math.hypot(e[0] - d[0], e[2] - d[2]) || 1, sx = -(e[2] - d[2]) / h, sz = (e[0] - d[0]) / h, r = r0 + (r1 - r0) * k / n; return [[0, 1], [.87, -.5], [-.87, -.5]].map(([u, w]) => [[q[0] + sx * u * r, q[1] + w * r, q[2] + sz * u * r], [sx * u, w, sz * u]]); };
    for (let k = 0; k < n; k++) { const A = ring(k), B = ring(k + 1); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, m = A[i][1].map((c, q) => c + A[j][1][q]); tri(A[i][0], B[i][0], B[j][0], m, W6); tri(A[i][0], B[j][0], A[j][0], m, W6); } } };
  const bough = (y, a, L) => { const sag = dr(.10, .34), hook = L > 2.4 ? dr(.10, .42) : 0, sw = dr(-.35, .35), at2 = (u) => { const b = a + sw * u; return [lean(y) + Math.cos(b) * L * u, y + L * (-sag * u * (1.6 - .6 * u) + hook * u * u * u), Math.sin(b) * L * u]; }, n = L > 2.4 ? 4 : 2; stick(Array.from({ length: n + 1 }, (_, i) => at2(i / n)), .12, L > 2.4 ? .035 : .07);
    if (L > 2.4) for (const u of [.42, .62, .8]) { const q = at2(u), b = a + (dr(0, 1) < .5 ? -1 : 1) * dr(.5, 1), l = L * (1 - u) * dr(.45, 1); stick([q, [q[0] + Math.cos(b) * l, q[1] + l * dr(-.45, .15), q[2] + Math.sin(b) * l]], .05, .025); } };
  if (kind === 'birch') B6[0] = B6[2] = B6[4] = -2.4;          // only the trunk of a birch is white. Its twigs are a dark, reddish brown.
  for (let w = 0; w < whorls; w++) { const y = bare ? 8 + w / whorls * (H - 9) : H * .11 + w / whorls * H * .89; for (let i = 0; i < arms; i++) {
    const a = rr(0, 6.2832), c = Math.cos(a), s = Math.sin(a), x = lean(y), L = (kind === 'birch' ? 8 * (1.1 - y / H) + 2 : kind === 'crooked' ? 5.5 * (1.1 - y / H * .5) : (1 - y / H) * 8.2 + 1) * rr(.6, 1.15) * (1 - (kind === 'crooked' ? .6 : .28) * c), up = kind === 'birch' ? .85 : kind === 'snag' ? .05 : kind === 'crooked' ? .02 : -.32, tip = [x + c * L, y + L * up, s * L];
    if (kind === 'snag') { for (let j = 0; j < 3; j++) bough(y + (j ? dr(-1.6, 1.6) : 0), a + j * 2.1 + (j ? dr(-.6, .6) : 0), L * (dr(0, 1) < .45 ? dr(.12, .35) : dr(.55, .95))); continue; }
    if (bare) { limb([x, y, 0], tip, .13); if (kind === 'birch') for (const f of [.45, .7]) { const m = [x + c * L * f, y + L * up * f, s * L * f], b = a + (f > .6 ? .8 : -.8); limb(m, [m[0] + Math.cos(b) * L * .45, m[1] + L * .35, m[2] + Math.sin(b) * L * .45], .06); } continue; }
    const wide = L * (kind === 'far' ? .5 : .34) + .5, n = new T.Vector3(c * .75, .65, s * .75).normalize().toArray(), hi = kind === 'far' ? 1.6 : .9, lo = kind === 'far' ? 3.6 : 2.2;
    quad([x - s * wide, y, c * wide], [tip[0] - s * wide, tip[1], tip[2] + c * wide], [tip[0] + s * wide, tip[1], tip[2] - c * wide], [x + s * wide, y, -c * wide], n); quad([x, y + hi, 0], [tip[0], tip[1] + hi, tip[2]], [tip[0], tip[1] - lo * .75, tip[2]], [x, y - lo, 0], n); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
}
const barked = (g, type) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, type, 0); return g; };
{
  const split = TRAILS.find((t) => t.kind === 'black').pt(.5);
  const sets = {}, put = (kind, x, y, s, r = [rr(-.06, .06), rr(-.5, .5), rr(-.02, .08)], up = -.5) => (sets[kind] ??= []).push({ p: at(x, y, height(x, y, LOOM) + up), r, s: Array.isArray(s) ? s : [s * rr(.85, 1.2), s, s * rr(.85, 1.2)] }), any = (...l) => l[Math.floor(rnd() * l.length)];
  for (let gx = -900; gx < 640; gx += 11) for (let gy = -860; gy < 900; gy += 11) {
    const x = gx + rr(0, 10), y = gy + rr(0, 10), d = inland(x, y); if (d < 58 || open(x, y) < 0 || Math.hypot(x - CART[0], y - CART[1]) < 40) continue;
    const fromBeach = Math.hypot(x - P.beach[0], y - P.beach[1]), view = segDist(x, y, P.beach, W.tower); if (view < 26 + fromBeach * .05 && fromBeach < 400) continue;                // the tower still shows above the trees from the beach
    if (y > TY && segDist(x, y, [TX, TY], [TX - 240, TY + 450]) < 48 + Math.hypot(x - TX, y - TY) * .3) continue;                                                  // open sky behind the trawler's mast
    const [t, id] = nearTrail(x, y), kind = TRAILS[id].kind, big = Math.sqrt(stretch(x, y, LOOM)), s = rr(.75, 1.25) * (.7 + .3 * ss(58, 150, d)); if (t < 14) continue;
    if (kind === 'black' && Math.hypot(x - split[0], y - split[1]) < 34) continue;                                                                                // the Split Rock stands clear
    if (t > 95) { if (rnd() < .42 && fbm(x * .008 + 2, y * .008) > .34) put('far0', x, y, s * big); continue; }
    if (BARE.has(kind)) { if (t > 42 && rnd() < .5) put('far0', x, y, s * big); continue; }
    if (t > 48) { if (rnd() < .8) put(kind === 'crooked' ? any('crooked0', 'crooked1') : 'far0', x, y, s * (kind === 'crooked' ? 1 : big)); continue; }
    if (t < 18) { if (rnd() < (kind === 'birch' || kind === 'dead' ? .25 : .5)) put(kind === 'crooked' ? 'crooked0' : any('full0', 'full1'), x, y, rr(.16, .34)); continue; }           // saplings crowd the edges
    if (kind === 'black') { if (rnd() < .95) put(any('full0', 'full1'), x, y, s * 1.25); }
    else if (kind === 'birch') { if (rnd() < .62) put(any('birch0', 'birch1'), x, y, s); else if (t > 26) put(any('full0', 'full1'), x, y, s * .8); }
    else if (kind === 'dead') { if (rnd() < .66) put(any('snag0', 'snag1'), x, y, s * 1.1, [rr(-.14, .14), rr(0, 6.3), rr(-.14, .14)]); else if (t > 30) put('full0', x, y, s * .6); }
    else if (kind === 'crooked') { put(any('crooked0', 'crooked1'), x, y, rr(.9, 1.5)); if (t > 22) put(any('crooked0', 'crooked1'), x + rr(3, 7), y + rr(-4, 4), rr(.6, 1.1)); }
    else if (rnd() < .28) put('log', x, y, [rr(.6, 1.1), rr(22, 40), rr(.6, 1.1)], [rr(-.2, .2), rr(-.5, .5), 1.5 + rr(-.2, .2)], rr(.6, 2.5)); else put(rnd() < .2 ? 'snag0' : any('full0', 'full1'), x, y, s * 1.05);
  }
  { const t = TRAILS.find((q) => q.kind === 'blown'), [x, y] = t.pt(.5), [x2, y2] = t.pt(.51), a = Math.atan2(y2 - y, x2 - x), L = (z) => [x + z * Math.sin(a), y - z * Math.cos(a)]; for (const k in sets) sets[k] = sets[k].filter((e) => Math.hypot(e.p.x - L(-30)[0], -e.p.z - L(-30)[1]) > 25 && segDist(e.p.x, -e.p.z, L(-20), L(48)) > 9); }          // the Root Wall took its neighbors down with it
  for (const e of sets.log ?? []) { const d = new T.Vector3(0, 1, 0).applyEuler(new T.Euler(...e.r)), b = Math.atan2(d.z, d.x), L = e.s[1], G = (u) => height(e.p.x + Math.cos(b) * u, -(e.p.z + Math.sin(b) * u), LOOM), y0 = G(-L / 2) + .45, y1 = G(L / 2) + .3; let up = 0; for (let u = -.4; u < .41; u += .1) up = Math.max(up, G(u * L) + .2 - (y0 + (y1 - y0) * (u + .5))); d.set(Math.cos(b) * L, y1 - y0, Math.sin(b) * L).normalize(); const q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)); e.r = [q.x, q.y, q.z]; e.p.y = (y0 + y1) / 2 + up; }          // each fallen trunk lies on the ground it crosses
  const geo = { log: barked(new T.CylinderGeometry(.7, 1, 1, 9), -1) }; for (const k in sets) forest(geo[k] ?? tree(k.slice(0, -1), +k.at(-1)), M.tree, sets[k]); for (const k in sets) for (const e of sets[k]) WOODS.push({ x: e.p.x, y: -e.p.z, kind: k.replace(/\d/, ''), s: k === 'log' ? 1 : e.s[1] });

  // a landmark halfway along each path, and stones and posts marking its edges
  const stones = [], posts = new T.Group(), tops = mat('PAINT', [.66, .68, .64]); scene.add(posts);
  // a limb that thins toward its tip, and a small dice of its own so the rest of the island stays as it was
  const taper = (pts, r, thin, type, g, m = M.tree, seg = 18, rad = 8) => { const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), q = new T.TubeGeometry(c, seg, r, rad), p = q.attributes.position, o = new T.Vector3(); for (let i = 0; i <= seg; i++) { const u = i / seg, k = 1 - (1 - thin) * u; c.getPointAt(u, o); for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; p.setXYZ(n, o.x + (p.getX(n) - o.x) * k, o.y + (p.getY(n) - o.y) * k, o.z + (p.getZ(n) - o.z) * k); } } q.computeVertexNormals(); return add(type ? barked(q, type) : q, m, g); };
  let qn = 5; const qz = (a, b) => { qn = (qn * 16807) % 2147483647; return a + (b - a) * qn / 2147483647; };
  TRAILS.forEach((t) => {
    const [x, y] = t.pt(.5), [x2, y2] = t.pt(.51), a = Math.atan2(y2 - y, x2 - x), g = new T.Group(); g.position.copy(at(x, y, height(x, y, LOOM))); g.rotation.y = a; scene.add(g);                // local x runs along the path
    const rock = (px, py, pz, s, m = M.rock, v = 1) => { const o = add(m === M.jag ? shard(v) : boulder(v), m, g); o.position.set(px, py, pz); o.scale.set(...s); return o; }, trunk = (pts, r, type, m = M.tree) => add(barked(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 24, r, 9), type), m, g);
    if (t.kind === 'black') { const stone = mat('GRANITE'), wob = (a, b) => (fbm(a * .16 + 7, b * .16 + 3) - .5) * 3.4 + (fbm(a * .6, b * .6 + 9) - .5) * .7; for (const s of [-1, 1]) {          // the Split Rock: one great block the ice left, frost-split down the middle. The two faces match, and the path goes between them.
      let q = new T.BoxGeometry(1, 1, 1, 26, 22, 18); q = q.toNonIndexed(); const p = q.attributes.position, A = new T.Vector3(); for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i); let X = A.x * 2, Y = A.y + .5, Z = A.z + .5; const top = 17 - Z * 5 + (s > 0 ? -1.5 : 0), long = 15 - Z * 3.5; const round = 1 - .16 * Math.pow(Math.abs(X), 6) - .20 * Math.pow(Z, 5); let x = X * long * (1 - .20 * Y * Y) * (Z > .02 ? round : round), y = Y * top * (1 - .20 * Math.pow(Math.abs(X), 4) - .16 * Z * Z) - 2.5, z = Z * 13 * (1 - .22 * Y * Y); const face = Z < .01, w = wob(x, y); x += (fbm(y * .22 + s * 5, z * .22 + X * 2) - .5) * 3.4; y += (fbm(x * .2 + 11, z * .2 + s * 3) - .5) * 2.6 * Y; z += face ? 0 : (fbm(x * .2 + s, y * .2) - .5) * 3 * Z; for (const [nx, ny, nz, d] of [[.62, .62, .48, 15.5], [-.55, .72, .42, 15], [.3, .5, .81, 14.6], [-.78, .25, .57, 14.2]]) { const e = x * nx + y * ny + z * nz - d; if (e > 0) { x -= nx * e; y -= ny * e; z -= nz * e; } } p.setXYZ(i, x, y, (7.9 + Math.max(0, z)) * s + w * Math.max(0, 1 - z / 8) * .55); }
      if (s < 0) { const a = p.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t2 = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t2; } } q.computeVertexNormals(); add(q, stone, g); }
      for (const [x, z, k] of [[10, 9.6, 1.2], [13, -9.8, 1.7], [-13.5, 9.9, 1.5], [-11, -9.4, .9], [17, 11, 2.2]]) { const o = add(shard(Math.round(k * 10)), stone, g); o.position.set(x, k * .3, z); o.scale.set(k * 1.3, k, k); o.rotation.y = x; } }
    if (t.kind === 'birch') { for (let i = 0; i < 18; i++) rnd(); const P3 = [[0, -2, -10], [.4, 7, -10.2], [.8, 13.2, -6.4], [1, 15.6, 0], [.8, 13.6, 6], [.3, 9.4, 10], [-.1, 5, 11.8], [-.3, 2.6, 12.2]], c = new T.CatmullRomCurve3(P3.map((p) => new T.Vector3(...p))), o = new T.Vector3(); taper(P3, .62, .12, -2, g, M.tree, 40, 10);          // the Bowed Birch, bent right over the path, with its twigs hanging like hair
      for (let i = 0; i < 44; i++) { const u = .30 + .68 * i / 43; c.getPointAt(u, o); const a = qz(0, 6.28), L = qz(2.4, 5.2) * (1.15 - u * .5), X = o.x + Math.cos(a) * L * .55, Z = o.z + Math.sin(a) * L * .55, Y = Math.max(.6, o.y - L * .62); taper([[o.x, o.y, o.z], [(o.x + X) / 2, o.y - L * .05, (o.z + Z) / 2], [X, Y, Z]], .10 * (1.2 - u * .6), .3, -2.4, g, M.tree, 5, 4); for (let k = 0; k < 4; k++) { const f = .35 + .2 * k, x1 = o.x + (X - o.x) * f, z1 = o.z + (Z - o.z) * f, y1 = o.y + (Y - o.y) * f * f, d = qz(1.2, 3); taper([[x1, y1, z1], [x1 + qz(-.6, .6), y1 - d * .45, z1 + qz(-.6, .6)], [x1 + qz(-.8, .8), Math.max(.4, y1 - d), z1 + qz(-.8, .8)]], .035, .4, -2.4, g, M.tree, 3, 3); } } }
    if (t.kind === 'dead') { for (const s of [-1, 1]) trunk([[0, -2, 12], [s * .6, 7, 12], [s * 2.4, 15, 12 + s], [s * 5.5, 23, 12 + s * 2]], 1.7, -3);
      for (const s of [-1, 1]) { const top = [s * 5.5, 23, 12 + s * 2], d = [s * 3.1, 8, s], L = Math.hypot(...d); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 1.62 * Math.sqrt((i + .5) / 17), h = (s > 0 ? 4.6 : 3) * (.25 + .75 * Math.pow(.5 + .5 * Math.cos(a + s * .9), 1.5)) * qz(.6, 1.15), P = (f, k) => [top[0] + d[0] / L * f + Math.cos(a) * r * k, top[1] + d[1] / L * f, top[2] + d[2] / L * f + Math.sin(a) * r * k]; taper([P(-1.6, .92), P(h * .5, 1), P(h, 1.06 + qz(-.1, .2))], .56, .04, -3, g, M.tree, 5, 5); } }          // torn ends, all splinters
      const o = add(barked(new T.CylinderGeometry(1.75, 3.4, 12, 14, 4), -3), M.tree, g); o.position.set(0, 4.5, 12); { const q = new T.PlaneGeometry(1, 1, 22, 30), p = q.attributes.position, A0 = Math.atan2(-.73, -.69); for (let k = 0; k < p.count; k++) { const u = p.getX(k) * 2, v = p.getY(k) + .5, y = -1.2 + v * 11.6, a = A0 - u * .86, r = 3.4 - (y + 1.5) * .1375 + .05; p.setXYZ(k, Math.cos(a) * r, y, 12 + Math.sin(a) * r); } q.computeVertexNormals(); add(q, mat('CHAR', undefined, { double: true }), g); } }    // the Forked Tree, split by lightning and burned hollow
    if (t.kind === 'crooked') { rock(0, 2.5, 13, [7, 6, 5.5], M.rock, 2); const o = add(tree('crooked', 1), M.tree, g); o.position.set(0, 6, 13); o.scale.setScalar(1.5); for (let i = 0; i < 7; i++) { const b = i * .9; trunk([[0, 8, 13], [Math.cos(b) * 4.5, 6.2, 13 + Math.sin(b) * 4], [Math.cos(b) * 7, 0, 13 + Math.sin(b) * 6]], .28, -1); } }                      // the Rock Tree, its roots gripping a boulder
    if (t.kind === 'blown') { for (let i = 0; i < 36; i++) rnd(); const earth = mat('EARTH'), Zr = -19;          // the Root Wall: a giant blown flat across the path, its top come to rest on the bank, and the ground it stood in still standing on edge
      taper([[0, 6.0, Zr + 1], [.2, 7.2, -6], [.5, 8.5, 10], [.8, 9.9, 28], [1.2, 11.5, 46]], 1.75, .42, -1, g, M.tree, 30, 12); for (const [u, k] of [[-9, 2], [-2, 1.4], [5, 2.4], [9, 3], [12, 4], [15, 5], [18, 5], [21, 6], [24, 6], [27, 5], [30, 6], [33, 5], [36, 5], [39, 4], [42, 4], [44, 3]]) for (let n = 0; n < (u > 8 ? 3 : 1); n++) { const a = qz(-.5, 3.6), yy = 7.6 + (u + 2) * .085, d = k * qz(.8, 1.5); taper([[.4, yy, u], [.4 + Math.cos(a) * d * .55, yy + Math.sin(a) * d * .5, u + d * .25], [.4 + Math.cos(a) * d, yy + Math.sin(a) * d * .85, u + d * .6]], .17, .25, -3, g, M.tree, 5, 5); }
      { const q = new T.SphereGeometry(1, 44, 30), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), A = Math.atan2(Y, X), rim = 1 + .16 * Math.sin(A * 3 + 1) + .10 * Math.sin(A * 7) + .22 * (noise(Math.cos(A) * 3 + 9, Math.sin(A) * 3) - .5), l = (fbm(X * 3 + 20, Y * 3 + Z) - .5); p.setXYZ(i, X * 8.6 * rim, Y * 8 * rim, Z * 2.1 + l * 1.5 * Math.sign(Z || 1)); } q.computeVertexNormals(); const o = add(q, earth, g); o.position.set(0, 5.6, Zr); o.rotation.x = .12; }
      for (let i = 0; i < 30; i++) { const b = i / 30 * 6.283 + qz(-.12, .12), R0 = qz(1, 3.4), R1 = qz(7.5, 12.5), w = qz(-.35, .35), dz = qz(-3.6, -1.2), P0 = (r, a, z) => [Math.cos(a) * r, 5.8 + Math.sin(a) * r, Zr + z]; taper([P0(R0, b, -1.6), P0(R1 * .45, b + w * .4, -2.5), P0(R1 * .75, b + w, dz), P0(R1, b + w * 1.7 + qz(-.2, .2), dz + qz(-1.6, 1.2))], qz(.22, .62), .10, -1, g, M.tree, 14, 7); for (let k = 0; k < 3; k++) { const r = R1 * qz(.5, .95), a = b + w * r / R1, p = P0(r, a, dz); taper([p, [p[0] + qz(-.6, .6), p[1] - qz(.5, 1.2), p[2] + qz(-.4, .2)], [p[0] + qz(-.9, .9), p[1] - qz(1.4, 3), p[2] + qz(-.5, .3)]], .06, .3, -1, g, M.tree, 4, 4); } }
      for (let i = 0; i < 12; i++) { const a = qz(0, 6.28), r = qz(2.5, 7), k = qz(.35, .95); rock(Math.cos(a) * r, 5.6 + Math.sin(a) * r, Zr - 1.9, [k * 1.2, k, k * .8], M.rock, i % 3); } for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, k = qz(.4, .95); rock(Math.cos(a) * 8.6, 1 + (Math.sin(a) < 0 ? 1.3 : 0), Zr - 6.2 + Math.sin(a) * 6, [k * 1.5, k * .75, k], earth, i % 3); }
      { const q = new T.CircleGeometry(1, 40), o = add(q, mat('PUDDLE'), g); o.rotation.x = -Math.PI / 2; o.scale.set(7, 3.9, 1); o.position.set(0, 1.75, Zr - 6.4); } }
    const skip = (k) => PAD[k] ?? 4; for (let f = skip(t.a) + 6, i = 0; f < t.L - skip(t.b) - 6; f += 3, i++) { const u = f / t.L, p = t.pt(u), n = t.pt(u + .002), b = Math.atan2(n[1] - p[1], n[0] - p[0]), side = i % 2 ? 1 : -1, w = 8.6 + rr(-.5, .6), px = p[0] - Math.sin(b) * side * w, py = p[1] + Math.cos(b) * side * w, s = rr(.6, 1.25); if (rnd() < .85) stones.push({ p: at(px, py, height(px, py, LOOM) + s * .1), r: spin(), s: [s * 1.3, s * .85, s] });
      if (i % 18 === 3 && t.kind !== 'cliff') { const h = height(px, py, LOOM), l = [rr(-.5, .5), rr(-.5, .5)]; rod([px, h - 1, -py], [px + l[0], h + 5, -py + l[1]], .42, M.wood, posts, .38); pathPosts.push([px, py]); rod([px + l[0] * .78, h + 3.7, -py + l[1] * .78], [px + l[0], h + 5.05, -py + l[1]], .47, tops, posts, .44); } }
  });
  forest(boulder(2), M.rock, stones, boulder(2, 1));

  // what grows and falls beside the paths: dead bracken, clumps of grass, sticks, mossy stones, and rotten stumps
  { const strip = (f) => { const pos = [], t = (...l) => pos.push(...l.flat()); f(t); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); const n = q.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * .4, 1, n.getZ(i) * .4); q.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return q; };
    const fern = strip((t) => { for (let i = 0; i < 8; i++) { const a = i * .785 + rr(-.3, .3), L = rr(1.5, 2.4), c = Math.cos(a), s = Math.sin(a), at2 = (u) => [c * L * u, Math.sin(u * 2.5) * L * .42, s * L * u]; for (let k = 1; k < 9; k++) { const u = k / 9, p = at2(u), q = at2(u + .09), w = L * .30 * Math.sin(Math.min(1, u * 1.5 + .2) * 2.6) * (1.06 - u); for (const d of [-1, 1]) t(p, q, [p[0] - s * w * d + c * w * .45, p[1] - w * .25, p[2] + c * w * d + s * w * .45]); } } });
    const tuft = strip((t) => { for (let i = 0; i < 22; i++) { const a = rr(0, 6.28), r = rr(0, .45), h = rr(.6, 1.5), b = rr(.2, .9), x = Math.cos(a), z = Math.sin(a), p = [x * r, -.1, z * r], m = [x * (r + b * .4), h * .75, z * (r + b * .4)], e = [x * (r + b), h * (1 - b * .35), z * (r + b)], w = .05; t([p[0] - z * w, p[1], p[2] + x * w], [p[0] + z * w, p[1], p[2] - x * w], m); t([m[0] - z * w, m[1], m[2] + x * w], [m[0] + z * w, m[1], m[2] - x * w], e); } });
    const stick = new T.CylinderGeometry(.05, .10, 1, 5), stump = barked(new T.CylinderGeometry(.75, 1.15, 1, 9, 2), -1), L = { fern: [], tuft: [], stick: [], stone: [], stump: [] }, MIX = { black: [.40, .50, .78, .97], birch: [.30, .68, .86, .97], dead: [.12, .50, .86, .95], crooked: [.06, .66, .80, .99], blown: [.36, .52, .84, .95] }, NAMES = ['fern', 'tuft', 'stick', 'stone', 'stump'];
    for (const t of TRAILS) for (let d = 0; d < t.L; d += .34) { const u = d / t.L, p = t.pt(u), n = t.pt(Math.min(1, u + .003)), b = Math.atan2(n[1] - p[1], n[0] - p[0]), side = rnd() < .5 ? 1 : -1, w = 10 + Math.pow(rnd(), 1.6) * 34, x = p[0] - Math.sin(b) * side * w + rr(-1, 1), y = p[1] + Math.cos(b) * side * w, r = rnd(), m = MIX[t.kind] ?? [0, .82, .88, 1]; if (trailDist(x, y) < 9.6 || inland(x, y) < 62 || Math.hypot(x - CART[0], y - CART[1]) < 10 || Math.hypot(x - W.tower[0], y - W.tower[1]) < 24 || noise(x * .09 + 8, y * .09) < .30) continue;
      let k = NAMES[m.findIndex((v) => r < v)] ?? 'stump'; if (open(x, y) < 0 && (k === 'stump' || k === 'fern')) k = 'tuft'; const s = rr(.7, 1.35), up = (v) => at(x, y, height(x, y, LOOM) + v); L[k].push(k === 'stick' ? { p: up(.07), r: [rr(-.06, .06), rr(0, 6.3), 1.57 + rr(-.08, .08)], s: [s, rr(1.5, 6), s] } : k === 'stone' ? { p: up(0), r: spin(), s: [s * .75, s * .45, s * .62] } : k === 'stump' ? { p: up(.4), r: [rr(-.15, .15), rr(0, 6), rr(-.15, .15)], s: [s, rr(1.2, 3), s] } : { p: up(-.03), r: [rr(-.1, .1), rr(0, 6.3), rr(-.1, .1)], s: [s, s * rr(.8, 1.2), s] }); }
    forest(fern, mat('FLAT', [.31, .275, .185], { double: true }), L.fern); forest(tuft, mat('FLAT', [.36, .37, .27], { double: true }), L.tuft); forest(stick, mat('FLAT', [.36, .325, .28]), L.stick); forest(boulder(3), M.rock, L.stone, boulder(3, 1)); forest(stump, M.tree, L.stump); }

  // a signpost at every crossroads, one arm for each path. The lettering weathered away long ago.
  const arm = mat('PAINT', [.60, .60, .55]);
  for (const [k, dx, dy] of [['beach', -22, 8], ['cairn', 9, 13], ['yard', 22, -60], ['landing', 14, -13], ['overlook', -9, -11]]) {
    const x = J[k][0] + dx, y = J[k][1] + dy, h = height(x, y, LOOM); rod([x, h - 1, -y], [x, h + 10.5, -y], .42, M.wood, posts, .34); let n = 0;
    for (const t of TRAILS) if (t.a === k || t.b === k) { const p = t.pt(t.a === k ? 55 / t.L : 1 - 55 / t.L), g = new T.Group(); g.position.set(x, h + 9.6 - n++ * 1.5, -y); g.rotation.y = Math.atan2(p[1] - y, p[0] - x); posts.add(g); box(5, 1.05, .22, arm, 2.3, 0, 0, g); const tip = box(.75, .75, .22, arm, 4.8, 0, 0, g); tip.rotation.z = Math.PI / 4; }
  }
  // the way down to the cove: a flight of steps hinged at the cliff's edge and winched up, like a drawbridge. The winch has no handle.
  { const [x, y] = [DROP.p[0] - DROP.n[0] * 7, DROP.p[1] - DROP.n[1] * 7], g = new T.Group(); g.position.copy(at(x, y, height(x, y, LOOM))); g.rotation.y = Math.atan2(DROP.n[1], DROP.n[0]); posts.add(g); PROP.winch = g;          // local x points out over the drop
    const f = PROP.steps = new T.Group(); f.position.set(2, .6, 0); f.rotation.z = 1.2; g.add(f); for (const z of [-3.4, 3.4]) box(31, 1.1, .5, M.wood, 15.5, 0, z, f); for (let i = 0; i < 17; i++) box(1.3, .25, 6.6, M.deck, 1.2 + i * 1.8, .3, 0, f); for (const z of [-3.4, 3.4]) { rod([1, 3.4, z], [30, 3.4, z], .16, M.wood, f); for (let i = 0; i < 6; i++) rod([1.5 + i * 5.6, 0, z], [1.5 + i * 5.6, 3.4, z], .16, M.wood, f); }
    const tip = [2 + Math.cos(1.2) * 24, .6 + Math.sin(1.2) * 24]; for (const z of [-5, 5]) { rod([-5, -1, z], [-5, 15, z], .6, M.wood, g, .5); rod([-13, 0, z], [-5, 11, z], .35, M.wood, g); (PROP.chains ??= []).push(rod([-5, 14.6, z], [tip[0], tip[1], z * .68], .12, M.iron, g)); rod([-5, 14.6, z], [-8, 3, z * .3], .12, M.iron, g); } rod([-5, 14.6, -6], [-5, 14.6, 6], .5, M.wood, g);
    // the winch: two cast A-frames on a sill, a drum wound with wire, a toothed wheel driven by a small one, and a pawl to hold it
    const tooth = (r, n, z, y) => { const s = new T.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / n / 4 * 6.2832, q = i % 4 < 2 ? r + .13 : r - .06; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); if (r > 1) for (let k = 0; k < 5; k++) { const h = new T.Path(), a = k * 1.2566; h.absarc(0, 0, r * .78, a + .16, a + 1.1, false); h.absarc(0, 0, r * .34, a + .9, a + .36, true); h.closePath(); s.holes.push(h); } const o = add(new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: false, curveSegments: 8 }), M.iron, g); o.position.set(-8, y, z); return o; };
    for (const z of [-2.6, 2.6]) { for (const q of [-1, 1]) { rod([-8 + q * 1.5, .3, z], [-8 + q * .25, 3.1, z], .24, M.iron, g, .2); box(.8, .18, .9, M.iron, -8 + q * 1.5, .32, z, g); for (const b of [-.25, .25]) rod([-8 + q * 1.5 + b, .3, z], [-8 + q * 1.5 + b, .56, z], .08, M.iron, g); } box(2.1, .24, .3, M.iron, -8, 1.5, z, g); const c = add(new T.CylinderGeometry(.48, .48, .5, 14), M.iron, g); c.rotation.x = Math.PI / 2; c.position.set(-8, 3.05, z); box(5, .5, 1, M.wood, -8, 0, z, g); }
    const rnd2 = add(new T.CylinderGeometry(.78, .78, 4.6, 20), M.iron, g); rnd2.rotation.x = Math.PI / 2; rnd2.position.set(-8, 3, 0); for (const z of [-2.15, 2.15]) { const c = add(new T.CylinderGeometry(1.25, 1.25, .14, 24), M.iron, g); c.rotation.x = Math.PI / 2; c.position.set(-8, 3, z); } const wire = mat('FLAT', [.30, .285, .255]); for (let i = 0; i < 20; i++) { const o = add(new T.TorusGeometry(.86, .1, 6, 22), wire, g); o.position.set(-8, 3, -1.95 + i * .205); o.rotation.y = .02; }
    tooth(1.5, 30, 2.95, 3); tooth(.42, 10, 2.95, 1.05); rod([-8, 1.05, -2.7], [-8, 1.05, 3.4], .12, M.iron, g); rod([-9.7, 4.1, 3.1], [-8.9, 4.2, 3.1], .13, M.iron, g, .05); rod([-9.7, 1.5, 3.1], [-9.7, 4.2, 3.1], .1, M.iron, g); rod([-8, 3, 3.1], [-8, 3, 4.1], .2, M.iron, g); box(.42, .42, .8, M.brass, -8, 3, 4.4, g); }
  // the station's handcart, one wheel off, beside the supply road
  { const g = PROP.cart = new T.Group(), [x, y] = CART; g.position.copy(at(x, y, height(x, y, LOOM))); g.rotation.y = .55; g.scale.setScalar(1.45); posts.add(g);          // local x is forward, along the shafts
    const wheel = (p) => { const w = new T.Group(); p.add(w); const t = add(new T.TorusGeometry(2.2, .2, 6, 22), M.wood, w); t.scale.z = 1.3; add(new T.TorusGeometry(2.4, .07, 4, 22), M.iron, w); const hub = add(new T.CylinderGeometry(.42, .42, .9, 10), M.wood, w); hub.rotation.x = Math.PI / 2; for (let i = 0; i < 10; i++) { const a = i * .6283; rod([0, 0, 0], [Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0], .12, M.wood, w); } return w; };
    const c = PROP.cartBody = new T.Group(); c.position.set(0, 2, 0); c.rotation.set(.40, 0, -.13); g.add(c); box(7.4, .3, 4.4, M.deck, 0, .35, 0, c); for (const z of [-2.1, 2.1]) { box(7.4, .55, .18, M.wood, 0, .95, z, c); box(7.4, .4, .18, M.wood, 0, 1.75, z, c); for (const d of [-3.4, -1.1, 1.1, 3.4]) box(.28, 2, .3, M.wood, d, 1.1, z, c); rod([3, .1, z * .8], [10.5, -.3, z * .62], .17, M.wood, c, .13); } box(.2, 1.7, 4.3, M.wood, -3.6, 1.1, 0, c); rod([10, -.3, -1.4], [10, -.3, 1.4], .13, M.wood, c); rod([0, 0, -3.3], [0, 0, 3.3], .2, M.iron, c);
    wheel(c).position.set(0, 0, -2.85); const off = PROP.cartWheel = wheel(g); off.position.set(3.4, .55, 6.4); off.rotation.set(1.45, 0, .4); }
}

// wreckage on the beach
{
  const planks = [], crates = [], put = (l, x, y, up, s, r) => l.push({ p: onLand(x, y, -up), r, s });
  for (let i = 0; i < 70; i++) { const a = i < 42, x = a ? rr(690, 785) : rr(590, 720), y = a ? rr(55, 160) : rr(130, 215); if (Math.hypot(x - 770, y - 88) > 22 && Math.hypot(x - 739, y - 138) > 13 && Math.hypot(x - 772, y - 112) > 10 && trailDist(x, y) > 11) put(planks, x, y, rr(0, .35), [rr(3, 12), rr(.12, .22), rr(.5, .95)], [rr(-.15, .15), rr(0, 6.3), rr(-.22, .22)]); }
  for (const [x, y] of [[700, 72], [744, 54], [612, 188], [618, 180]]) put(crates, x, y, .7, [2.6, 1.9, 2], [rr(-.3, .3), rr(0, 6), rr(-.35, .35)]);
  scatter(new T.BoxGeometry(1, 1, 1), M.wood, planks); scatter(new T.BoxGeometry(1, 1, 1), mat('WOOD', [.36, .33, .29], { boards: true }), crates);
  for (const [x, y, r] of [[694, 124, 1.4], [748, 142, .2], [640, 176, 1.5]]) { const g = new T.Group(); g.position.copy(onLand(x, y, -1)); g.rotation.set(1.5, r, rr(-.4, .4)); scene.add(g); add(new T.LatheGeometry([[0, -1.5], [.95, -1.5], [1.15, -.7], [1.22, 0], [1.15, .7], [.95, 1.5], [0, 1.45]].map((p) => new T.Vector2(...p)), 14), M.wood, g); for (const h of [-1.1, -.45, .45, 1.1]) { const t = add(new T.TorusGeometry(1.17, .05, 4, 16), M.iron, g); t.rotation.x = Math.PI / 2; t.position.y = h; } }
  // the broken mast with the lantern caught in its net
  const g = new T.Group(); g.position.copy(onLand(767, 85, 0)); g.rotation.y = .55; scene.add(g); const mast = new T.Group(); mast.position.set(-11, .2, 0); mast.rotation.z = Math.atan2(5, 18); g.add(mast);
  snapped(mast, 18.7, .5, .37, 1); lashed(mast, 12.6, .42, 9.4, .21, .12);
  for (let i = 0; i < 15; i++) rnd();
  const net = new T.PlaneGeometry(9, 7, 26, 20), p = net.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i), ridge = 3.35 + x * .275; p.setXYZ(i, x, Math.max(.15 + noise(x, z) * .5, ridge + .35 - Math.abs(z) * 1.25 - noise(x * .9, z * .9) * .9), z * .8); } net.computeVertexNormals(); add(net, M.net, g);
  const l = new T.Group(); l.position.set(5, 3.25, 1.7); l.rotation.z = .2; l.scale.setScalar(.92); g.add(l); lantern(l, mat('FLAT', [.25, .31, .29])); PROP.net = g; PROP.netLantern = l;
}

// ---------- the trawler: 60 ft, laid out as in maps/trawler.svg. Bow is -x (west, to shore), +z faces the beach. ----------
{
  const b = PROP.boat = new T.Group(); b.position.copy(at(TX, TY - 4, 3.9)); b.rotation.set(15 * Math.PI / 180, 0, -2.5 * Math.PI / 180); scene.add(b); b.updateMatrixWorld(); U.uBoat.value.copy(b.matrixWorld).invert();
  const half = (u) => u < .4 ? 8.6 * Math.pow(1 - Math.pow(1 - u / .4, 2.1), .85) : 8.6 - 2.6 * Math.pow((u - .4) / .6, 2.4), deckY = (u) => 9.3 + 2.6 * Math.pow(clamp(1 - u / .4), 1.7) + .7 * Math.pow(clamp((u - .7) / .3), 2);
  const bow = (f) => 12 * Math.pow(1 - clamp(f), 2.1), stern = (f) => 60 - 4.5 * Math.pow(1 - clamp(f), 2), X = (u, f) => mix(bow(f), stern(f), u) - 30;
  const nu = 64, nv = 18, pos = [], uv = [], idx = [], rail = [[], []];
  for (const s of [1, -1]) { const o = pos.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, D = deckY(u), a = Math.min(1, v / .84) * Math.PI / 2, y = v <= .84 ? D * (1 - Math.pow(Math.cos(a), .95)) : D + (v - .84) / .16 * 2.3, z = half(u) * (v <= .84 ? Math.pow(Math.sin(a), .72) : 1 + (v - .84) * .35), x = X(u, y / D);
    pos.push(x, y, z * s); uv.push(x + 30, y); if (j === nv) rail[s > 0 ? 0 : 1].push([x, y, z * s]); if (i < nu && j < nv) { const k = o + i * (nv + 1) + j; s > 0 ? idx.push(k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2) : idx.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1); } } }
  { const o = pos.length / 3, e = [rail[0].at(-1)]; for (let j = 0; j <= nv; j++) for (const s of [0, 1]) { const k = (s * (nu + 1) * (nv + 1) + nu * (nv + 1) + j) * 3; pos.push(pos[k] + .01, pos[k + 1], pos[k + 2]); uv.push(60, pos[k + 1]); } for (let j = 0; j < nv; j++) { const k = o + j * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals(); add(hg, M.hull, b);
  const dp = [], di = []; for (let i = 0; i <= nu; i++) { const u = i / nu; for (const s of [-1, 1]) dp.push(X(u, 1), deckY(u), half(u) * s * .99); if (i < nu) { const k = i * 2; di.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3)); dg.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: dp.length / 3 }, (_, i) => [dp[i * 3] + 40, dp[i * 3 + 2] + 20]).flat(), 2)); if (dg.setIndex(di), dg.computeVertexNormals(), dg.attributes.normal.getY(40) < 0) di.reverse(); dg.setIndex(di); dg.computeVertexNormals(); add(dg, M.deck, b);
  for (const r of rail) for (let i = 0; i < nu; i += 2) if (!(r === rail[0] && i > 26 && i < 34)) rod(r[i], r[i + 2], .2, M.wood, b);
  const D = 9.3, F = (ft) => ft - 30;                                        // feet from the bow
  const wx = F(48); box(14, 8, 9.2, M.white, wx, D + 4, -.15, b); for (const [x0, x1, y0, y1] of [[41, 42.1, 0, 8], [47.9, 55, 0, 8], [42.1, 47.9, 0, 3.4], [42.1, 47.9, 7, 8]]) box(x1 - x0, y1 - y0, .3, M.white, F((x0 + x1) / 2), D + (y0 + y1) / 2, 4.6, b); box(15.4, .4, 11, M.slate, wx, D + 8.2, 0, b); box(14.2, .5, 9.7, M.dark, wx, D + .3, 0, b);
  for (const z of [-3, 0, 3]) { box(.12, 2.7, 2.5, M.dark, F(41) - .03, D + 5.4, z, b); box(.14, 2.3, 2.1, M.glass, F(41) - .06, D + 5.4, z, b); }
  add(new T.PlaneGeometry(5.8, 3.6), M.captain, b).position.set(F(45), D + 5.2, 4.66); for (const [w, h, x, y] of [[6.3, .28, 0, 1.9], [6.6, .34, 0, -1.94], [.28, 3.9, -3, 0], [.28, 3.9, 3, 0]]) box(w, h, .34, M.dark, F(45) + x, D + 5.2 + y, 4.8, b);
  box(2.9, 6.3, .14, M.dark, F(51.5), D + 3.4, 4.78, b); box(.9, .9, .1, M.glass, F(51.5), D + 5.4, 4.88, b); box(2.2, .25, .2, M.iron, F(51.5), D + 2.9, 4.9, b);
  rod([F(52), D + 8, -2], [F(52.4), D + 13.5, -2], .75, M.iron, b); rod([F(43), D + 8.2, 2], [F(43), D + 14, 2], .08, M.iron, b);
  const mt = D + 24, mx = F(17); rod([mx, D, 0], [mx + .6, mt, .3], .48, M.wood, b, .28); rod([mx + .3, D + 5, .2], [F(36), D + 12.5, 5.5], .28, M.wood, b, .2);   // mast and boom
  /* a parted fall hangs from the boom's end with its block still on it, and swings in the wind (REHAUL-AUDIT 41): slow, never quite the same way twice, a held drawing at a time. The wire stays are taut and don't move */
  { const sw = new T.Group(); sw.position.set(F(36), D + 12.5, 5.5); b.add(sw); rod([0, 0, 0], [0, -7.2, 0], .05, M.wood, sw); const blk = rod([0, -7.2, 0], [0, -8.1, 0], .26, M.wood, sw, .2); rod([0, -8.1, 0], [.1, -9.6, .05], .04, M.wood, sw);
    blk.onBeforeRender = () => { const tq = Math.floor(performance.now() / 1000 * 12) / 12, g = .5 + .5 * Math.sin(tq * .41); sw.rotation.x = (.07 + .12 * g) * Math.sin(tq * 1.9) + .05 * Math.sin(tq * 3.1 + 1); sw.rotation.z = .1 * g + .06 * Math.sin(tq * 1.3 + 2); }; }
  for (const [p, r] of [[[F(1.5), 13.6, 0], .06], [[F(19), D + 2, 8.2], .06], [[F(15), D + 2, 8], .06], [[F(19), D + 2, -8.2], .06], [[F(15), D + 2, -8], .06], [[F(42), D + 8.4, 0], .06]]) rod([mx + .6, mt - 1, .3], p, r, M.iron, b);
  rod([mx + .5, mt - 5, .3], [F(36), D + 12.5, 5.5], .06, M.iron, b); rod([F(36), D + 12.5, 5.5], [F(37), D + 1, 9.6], .06, M.iron, b);
  box(4.6, .5, 5, M.iron, F(33.5), D + .3, 0, b); for (const z of [-1.5, 1.5]) { const d = add(new T.CylinderGeometry(.95, .95, 1.9, 12), M.iron, b); d.rotation.x = Math.PI / 2; d.position.set(F(33.5), D + 1.6, z); } for (const z of [-2.7, 0, 2.7]) box(1.6, 2.6, .25, M.iron, F(33.5), D + 1.6, z, b); // winch
  box(5, 1.5, 5, M.deck, F(26), D + .75, 0, b); box(5.5, .25, 5.5, M.dark, F(26), D + 1.6, 0, b); box(3.2, 3, 3.4, M.white, F(10.5), D + 2.2, 0, b);
  // her name: on the wheelhouse over the windows. It's painted on both bows too (HULL in shaders.js)
  for (const [w, h, x, y, r] of [[6.6, 1.16, F(41) - .22, D + 7.42, -1]]) { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) - .5) * 4.9, (u.getY(i) - .5) * 1.14); const o = add(g, M.board ??= mat('BOARD'), b); o.position.set(x, y, 0); o.rotation.y = r * Math.PI / 2; box(.1, h + .14, w + .14, M.dark, x - r * .07, y, 0, b); }
  // the working deck: ribs inside the bulwark, a plank along them, pound boards, fish boxes, warp coiled by the winch, and what the sea left
  { const cream = mat('PAINT', [.44, .45, .41]), tar = mat('HIDE', [.16, .14, .12]), hemp = mat('ROPE', [.40, .35, .26]), pine = mat('WOOD', [.40, .35, .26]), at2 = (u, s, k = 0) => [X(u, 1), deckY(u), half(u) * s - s * k];
    for (let i = 5; i < 31; i++) for (const s of [-1, 1]) { const u = i / 32, q = at2(u, s, .12); if (!(s > 0 && u > .41 && u < .53)) box(.34, 2.2, .42, cream, q[0], q[1] + 1.1, q[2], b); } for (const s of [-1, 1]) for (let i = 8; i < 60; i += 2) { const A = at2(i / 64, s, .3), B = at2((i + 2) / 64, s, .3); if (!(s > 0 && i > 25 && i < 34)) rod([A[0], A[1] + .12, A[2]], [B[0], B[1] + .12, B[2]], .16, M.dark, b); }
    const coil = (x, z, r, n) => { for (let i = 0; i < n; i++) { const o = add(new T.TorusGeometry(r - (i % 3) * .1, .11, 6, 22), hemp, b); o.rotation.x = Math.PI / 2 + .04 * (i % 2); o.position.set(x + .05 * (i % 2), D + .12 + i * .17, z); } }; coil(F(31.2), 5, 1, 5); coil(F(30.4), -4.6, .85, 4);
    const fishbox = (x, y, z, ry, rz = 0) => { const g = new T.Group(); g.position.set(x, D + y, z); g.rotation.set(0, ry, rz); b.add(g); for (const s of [-1, 1]) { box(2.6, .42, .1, pine, 0, .3, s * .75, g); box(2.6, .42, .1, pine, 0, .78, s * .75, g); box(.1, .9, 1.5, pine, s * 1.27, .52, 0, g); box(.14, .16, .8, M.iron, s * 1.36, .8, 0, g); } box(2.6, .08, 1.5, pine, 0, .06, 0, g); }; fishbox(F(37.6), 0, -5.2, .06); fishbox(F(37.7), 1.05, -5.1, -.05); fishbox(F(29), .1, -6.4, .3, .1);
    for (const x of [21.4, 31.4]) for (const z of [-5.6, 5.4]) { box(.3, 1.5, .3, M.dark, F(x), D + .75, z, b); } for (let k = 0; k < 2; k++) box(10, .55, .14, pine, F(26.4), D + .34 + k * .6, -5.6, b);          // pound boards, to keep the catch from sliding
    for (const x of [24, 28]) box(.22, .12, 5.6, M.iron, F(x), D + 1.78, 0, b); for (const z of [-2.86, 2.86]) for (const x of [24.4, 26, 27.6]) box(.4, .5, .18, M.wood, F(x), D + 1.4, z, b);
    for (const [x, z, w, r] of [[32.6, 6.5, 1.5, .4], [24.5, 4.2, 2, 1.1], [29.2, 3.6, 1, 2], [22.4, -3.8, 1.6, .2]]) { const o = add(new T.SphereGeometry(.5, 9, 5), tar, b); o.scale.set(w, .22, .7); o.rotation.y = r; o.position.set(F(x), D + .08, z); for (let k = 0; k < 4; k++) rod([F(x), D + .12, z], [F(x) + Math.cos(r + k) * w * 1.1, D + .06, z + Math.sin(r * 2 + k) * w], .07, tar, b, .03); }          // weed
    rod([F(36), D + .1, 5.2], [F(30.2), D + .12, 6.3], .09, M.wood, b); box(1.1, .14, .3, M.dark, F(30), D + .16, 6.35, b); }
  // the gallows on each side: the iron frames a side trawler tows her net from, each with its block, and an otter board lashed inside it
  for (const s of [-1, 1]) { const x0 = F(12.2), x1 = F(16.4), z = s * 7.3, y = D + .7, up = D + 7.4; rod([x0, y, z], [x0 + .9, up, z], .2, M.iron, b); rod([x1, y, z], [x1 - .9, up, z], .2, M.iron, b); rod([x0 + .9, up, z], [x1 - .9, up, z], .24, M.iron, b); rod([F(14.3), up, z], [F(14.3), D + .6, z - s * 2.4], .13, M.iron, b); const w = add(new T.CylinderGeometry(.55, .55, .3, 12), M.iron, b); w.rotation.x = Math.PI / 2; w.position.set(F(14.3), up - 1, z + s * .3); rod([F(14.3), up, z], [F(14.3), up - 1, z + s * .3], .08, M.iron, b);
    const o = new T.Group(); o.position.set(F(14.3), D + 2.5, z - s * .5); o.rotation.x = s * .12; b.add(o); for (let i = 0; i < 4; i++) box(5, .8, .22, M.wood, 0, -1.25 + i * .84, 0, o); box(5.2, .3, .34, M.iron, 0, -1.75, 0, o); for (const x of [-1.7, 1.7]) box(.3, 3.4, .32, M.iron, x, 0, 0, o); }
  const net = new T.PlaneGeometry(9, 9, 24, 24), p = net.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 9 + .5, v = p.getY(i) / 9 + .5; p.setXYZ(i, F(12) + u * 9, D + 3.2 - v * 7.5 + noise(u * 6, v * 3) * .8, 8.7 + Math.sin(v * 2.6) * .7 + noise(u * 7, v * 2) * .8); } net.computeVertexNormals(); add(net, M.net, b);
}

// ---------- the lighthouse and the oil house ----------
const tower = new T.Group(), oil = new T.Group(); scene.add(tower, oil);
{
  const H = W.floors.at(-1), R0 = W.radius, R1 = 11, R = (h) => R1 + (R0 - R1) * Math.pow(1 - clamp(h / H), 1.35), pts = []; for (let i = 0; i <= 24; i++) pts.push(new T.Vector2(R(i / 24 * H), i / 24 * H)); pts.unshift(new T.Vector2(R0 + .5, -12));
  const g = new T.LatheGeometry(pts, 48), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 80.6, p.getY(i)); add(g, M.tower, tower);
  const DIR = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
  const opening = (d, h, w, t, m) => { const o = new T.Group(), r = R(h + t / 2) - .25; o.position.set(d[0] * r, h + t / 2, d[1] * r); o.rotation.y = Math.atan2(d[0], d[1]); tower.add(o); box(w + 1.2, t + 1.2, .9, M.tower, 0, 0, 0, o); box(w, t, 1.1, m, 0, 0, .05, o); box(w + 2, .5, 1.6, M.slate, 0, -t / 2 - .5, .1, o); return o; };
  W.windows.forEach((w, i) => { if (w !== 'all') for (const d of w.split(' ')) { const first = i === 0, o = opening(i === 0 && d === 'E' ? [.86, .51] : DIR[d], W.floors[i] + 3.2, i === 4 ? 2 : 2.4, i === 4 ? 2 : 4, first ? M.glass : M.slate); if (first) PROP.groundWindow = o; else box(.14, 3.6, 1.2, M.glass, 0, 0, .06, o); } });
  const door = opening(DIR.E, .4, 4, 7.4, M.glass), leaf = box(2, 6.8, .25, M.wood, 1.1, -.2, .7, door); leaf.rotation.set(.1, .5, -.14); opening(DIR.N, W.floors[3] + 3.2, 2.2, 3.6, M.glass);
  const ring = (r0, r1, y, h, m = M.slate) => { const o = add(new T.CylinderGeometry(r1, r0, h, 40), m, tower); o.position.y = y; return o; };
  ring(R1 + .3, R1 + 1.6, H - 1.2, 1.4, M.tower); ring(14.8, 14.8, H - .2, .7, mat('PLATES', undefined, { dado: 1 })); add(new T.RingGeometry(R1, 14.8, 40).rotateX(Math.PI / 2), mat('PLATES', undefined, { double: true }), tower).position.y = H - .56;          // the gallery deck, a thin iron floor on its brackets, the way they were cast for these towers (Dallin: the top looked wrong from below, a smooth mushroom)
  for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * 6.2832, c = Math.cos(a), s = Math.sin(a), at = (r, y) => [c * r, y, s * r]; rod(at(R1 - .2, H - .7), at(14.4, H - .7), .32, M.iron, tower); rod(at(R1 - .2, H - 5.2), at(13.9, H - .8), .26, M.iron, tower); rod(at(R1 - .2, H - 3), at(11.6, H - 1.6), .14, M.iron, tower); }          // two dozen cast-iron brackets, each a beam and a strut down to the wall
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, b = (i + 1) / 28 * 6.2832, s = (t, y, r = 14.3) => [Math.cos(t) * r, y, Math.sin(t) * r]; if (Math.abs(a - Math.PI) < .42) { if (i % 2) rod(s(a, H), s(a, H + 2.2, 16), .13, M.iron, tower); continue; } rod(s(a, H), s(a, H + 3.6), .15, M.iron, tower); for (const y of [1.8, 3.6]) rod(s(a, H + y), s(b, H + y), .11, M.iron, tower); }   // torn open on the west side
  ring(7.6, 7.6, H + 1.4, 2.6, M.dark); ring(7, 7, H + 6.6, 8, M.glass); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, c = Math.cos(a) * 7.1, s = Math.sin(a) * 7.1; rod([c, H + 2.6, s], [c, H + 10.6, s], .17, M.iron, tower); } for (const y of [5.3, 8]) { const t = add(new T.TorusGeometry(7.1, .12, 4, 24), M.iron, tower); t.rotation.x = Math.PI / 2; t.position.y = H + y; }
  ring(8.3, 8.1, H + 10.9, .8); add(new T.LatheGeometry([[8.2, 0], [7.1, 2], [4.9, 3.9], [2, 5.1], [1, 5.4], [1, 6.6], [0, 7.2]].map((v) => new T.Vector2(...v)), 24), M.slate, tower).position.y = H + 11.2; rod([0, H + 18, 0], [0, H + 23, 0], .12, M.iron, tower);
  // the Oil House itself is built in outdoors.js
}
function loom(k) { land(k); for (const [g, p] of [[tower, W.tower], [oil, P.oil]]) { g.position.copy(at(p[0], p[1], height(p[0], p[1], k))); g.scale.setScalar(TALL); } }

// ---------- rain ----------
{
  const n = 24000, e = [], s = []; for (let i = 0; i < n; i++) { const v = [rnd(), rnd(), rnd(), rnd()]; e.push(0, 0, 0, 1, 0, 0); s.push(...v, ...v); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(e, 3)); g.setAttribute('aSeed', new T.Float32BufferAttribute(s, 4));
  const o = new T.LineSegments(g, new T.ShaderMaterial({ vertexShader: S.rainVS, fragmentShader: S.rainFS, uniforms: { ...U, uWind: { value: new T.Vector3(-8, -42, 3) } }, transparent: true, depthWrite: false })); o.frustumCulled = false; o.renderOrder = 2; scene.add(o); PROP.wind = o.material.uniforms.uWind.value;
}

// ---------- scenes: one fixed picture for each place, so it always looks the same, with an arrow on every way out of it ----------
// from: where the camera stands (x, y, feet above the ground). to: what it looks at. back: the path that runs behind the camera.
// Scenes indoors (room) give both as x, y up, z south inside the room. Scenes on the trawler's deck (boat) are measured from her middle.
const V2 = (name, from, to, fov, sea, o = {}) => ({ name, from, to, fov, sea, ...o });
const VIEWS = {
  beach: V2('Wreck Beach', [792, 88, 13], [694, 128, 17, true], 58, 'east', { tall: 4.5, place: 'beach' }),
  trawler: V2('The Trawler', [TX - 14, TY - 96, 6], [TX, TY, 13.5, true], 48, 'east', { place: 'trawler', back: 'beach' }),
  cairn: V2('The Cairn', [216, -224, 15], [118, -262, 2], 60, 'east', { place: 'cairn', back: 'beach', clear: [[[150, -250, 3.4], 18, 12], [[159, -237, 8], 15, 16]] }),
  yard: V2('Tower Yard', [-246, -45, 25], [-368, 60, 46, true], 60, 'east', { place: 'yard', back: 'cairn', clear: [[[...J.yard, 4.5], 17, 14]] }),
  tower: V2('The Lighthouse', [-447, 72, 7], [-492, 103, 10], 62, 'east', { place: 'tower', back: 'yard', tall: 1 }),
  oil: V2('Oil House', [-283, 160, 7], [-326, 216, 16], 56, 'north', { place: 'oil', back: 'yard' }),
  landing: V2('The Landing', [206, -852, 16], [280, -950, 0], 58, 'south', { place: 'landing', back: 'cairn' }),
  point: V2('South Point', [704, -788, 12], [880, -818, 0], 54, 'point', { place: 'point', back: 'landing' }),
  head: V2('North Head', [-66, 984, 18], [-92, 850, 4], 62, 'north', { place: 'head' }),
  overlook: V2('Cove Overlook', [-616, -158, 16], [-706, -246, -4], 62, 'west', { place: 'overlook', back: 'yard' }),
  cove: V2('Cove Shore', [-698, -330, 12], [-790, -410, -2], 56, 'west', { place: 'cove', back: 'overlook' }),
};
// every path is walked in stages, about 200 ft apart, each with its own view in both directions. The middle one faces the landmark.
const stage = (t, i, fwd) => i < 1 ? t.a : i > t.stages ? t.b : `${t.a}-${t.b}-${i}${fwd ? '' : '-back'}`;
TRAILS.forEach((t) => { t.stages = t.L < 200 ? 0 : 2 * Math.round(t.L / 560) + 1; for (const fwd of [true, false]) for (let i = 1; i <= t.stages; i++) {
  const s = fwd ? 1 : -1, mid = i === (t.stages + 1) / 2 && !BARE.has(t.kind), u = mid ? .5 - s * 52 / t.L : i / (t.stages + 1), p = (ft) => t.pt(u + s * ft / t.L), to = fwd ? t.b : t.a;
  VIEWS[stage(t, i, fwd)] = V2(`${t.name}, stage ${fwd ? i : t.stages + 1 - i} of ${t.stages}, toward ${W.names[to]}`, [...p(0), 6.6], [...p(mid ? 56 : 44), mid ? 6.5 : 4.5], 56, null, { trail: t, i, fwd, mid }); } });
Object.assign(W.names, { tower: 'The Lighthouse' }); const WATER = { beach: 'east', trawler: 'east', landing: 'south', point: 'point', head: 'north', overlook: 'west', cove: 'west' };
const been = new Set(['beach']), walked = new Set(), label = (p) => 'TO ' + (been.has(p) ? W.names[p].toUpperCase() : '???');
// what the game fills in. gate: why a way is blocked, or nothing. step: the player is about to take an arrow; return false to stop them.
const E = { here: 'beach', moving: false, gate: () => null, step: () => true, arrived() {}, tick() {}, poke() {}, hover() {}, rooms: {}, off: new T.Vector3(), tall: null };
const local = (o, p) => { o.updateWorldMatrix(true, false); return o.localToWorld(new T.Vector3(...p)); };
function place(V, p) { if (V.room) return local(E.rooms[V.room].g, p); if (V.boat) return local(PROP.boat, p); if (V.tower) return local(tower, p); if (V.prop) return local(PROP[V.prop], p); const [x, y, h, exact] = p; return at(x, y, exact ? h : height(x, y, LOOM) + h); }

// the arrows lie flat on the paths and bend with them: gray at rest, lighter under the pointer, and white when clicked
const SQUASH = .6, LOW = 153;                              // how much the ground is foreshortened, and where the inventory bar begins
function arrowArt(line) { // line: points along the path on the 320 x 180 screen, from tail to tip
  const m = line.map(([x, y]) => [x, y / SQUASH]), tip = m.at(-1), back = m.findLast((p) => Math.hypot(p[0] - tip[0], p[1] - tip[1]) > 6) ?? m[0], L = Math.hypot(tip[0] - back[0], tip[1] - back[1]) || 1, d = [(tip[0] - back[0]) / L, (tip[1] - back[1]) / L];
  const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]), x0 = Math.floor(Math.min(...xs)) - 8, y0 = Math.floor(Math.min(...ys)) - 6, w = Math.ceil(Math.max(...xs)) + 8 - x0, h = Math.ceil(Math.max(...ys)) + 6 - y0, on = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0 + .5, Y = (y + y0 + .5) / SQUASH, f = (tip[0] - X) * d[0] + (tip[1] - Y) * d[1], c = Math.abs((X - tip[0]) * d[1] - (Y - tip[1]) * d[0]); if ((f >= 0 && f <= 7.5 && c <= f * .8 + .5) || (f > 6 && m.some((p, k) => k && segDist(X, Y, m[k - 1], p) < 1.7))) on.add(y * w + x); }
  const img = ['#5a6667', '#b3c1be', '#ffffff'].map((col) => { const e = document.createElement('canvas'), g = e.getContext('2d'); e.width = w; e.height = h; g.fillStyle = '#10181c'; for (const k of on) g.fillRect(k % w - 1, Math.floor(k / w), 3, 1), g.fillRect(k % w, Math.floor(k / w) - 1, 1, 3); g.fillStyle = col; for (const k of on) g.fillRect(k % w, Math.floor(k / w), 1, 1); return `url(${e.toDataURL()})`; });
  return { x0, y0, w, h, img };
}
function lay(pts, from, len = 17) { // take a stretch of the path, long enough on screen to read as an arrow
  const out = []; let l = 0; for (let i = from; i < pts.length; i++) { const p = pts[i]; if (!p.ahead || p.x < 5 || p.x > 315 || p.y > LOW) break; const q = [p.x, p.y], o = out.at(-1); if (o) l += Math.hypot(q[0] - o[0], (q[1] - o[1]) / SQUASH); out.push(q); if (l >= len) break; } return l > 9 ? out : null; }
function screen(p) { const v = p.clone().project(cam), z = p.clone().applyMatrix4(cam.matrixWorldInverse).z; return { x: v.x * .5 + .5, y: .5 - v.y * .5, ahead: z < -.2 }; }
const DOWN = [[160, 137], [160, 148]];
// a label is as big as the thing is near: full size for a shelf right in front of you, smaller with every foot, and never too small to read. Always whole dots, so the letters stay sharp.
const reach = (h) => { const V = VIEWS[E.here], zoom = Math.tan(cam.fov * Math.PI / 360) / Math.tan(Math.PI / 6); return (h.scr ? place(V, V.from).distanceTo(place(V, V.to)) : place(V, h.at).distanceTo(cam.position)) * zoom; }, depth = (ft) => Math.min(1, Math.pow(5.5 / Math.max(ft, 5.5), .42));
const dots = (s) => { const d = devicePixelRatio, k = E.pixel * d, full = Math.max(1, Math.round(k * .75)); return Math.min(full, Math.max(Math.ceil(1.9 * d), Math.round(k * .34), Math.round(full * s))) / d + 'px'; };
function arrows() {
  const V = VIEWS[E.here], list = [], box = $('arrows'); box.textContent = ''; const px = (p) => { const a = screen(p); return { x: a.x * 320, y: a.y * 180, ahead: a.ahead }; };
  const walkway = (t, fwd, f0, f1) => { const l = []; for (let f = f0; f <= f1; f += 1.5) { const u = fwd ? f / t.L : 1 - f / t.L; if (u < 0 || u > 1) break; const p = t.pt(u); l.push(px(at(...p, height(...p, LOOM) + .2))); } return l; };
  const toward = (pts) => { const l = pts.filter((p) => p.ahead && p.y > 122 && p.y < LOW && p.x > 20 && p.x < 300); return l.length > 1 && l.at(-1).y - l[0].y > 8 ? lay(l, Math.max(0, l.findIndex((p) => p.y > l.at(-1).y - 14))) ?? DOWN : DOWN; };       // the path at the player's feet, leading back behind them
  for (const x of V.exits ?? []) if (!x.when || x.when()) list.push({ line: x.at ? x.at.map((p) => { const q = px(place(V, p)); return [clamp(q.x, 12, 308), clamp(q.y, 20, LOW - 5)]; }).map((p, i, l) => { const L = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]), k = i ? Math.min(1, 19 / L) : 0; return i ? [mix(l[0][0], p[0], k), mix(l[0][1], p[1], k)] : p; }) : x.line ?? DOWN, text: typeof x.text === 'function' ? x.text() : x.text, to: x.to, min: x.min ?? 0, stop: x.stop, shut: x.stop?.() });
  if (V.trail) { const t = V.trail, s = V.fwd ? 1 : -1, u0 = V.mid ? .5 - s * 52 / t.L : V.i / (t.stages + 1), f = (V.fwd ? u0 : 1 - u0) * t.L, pts = walkway(t, V.fwd, f + 6, f + 150), k = pts.findIndex((p) => p.ahead && p.y < 112), min = 10 / (t.stages + 1);
    list.push({ line: lay(pts, Math.max(0, k), 22) ?? [[160, 112], [160, 99]], text: label(V.fwd ? t.b : t.a), to: stage(t, V.i + s, V.fwd), toward: V.fwd ? t.b : t.a, t, min }, { line: toward(pts.slice().reverse()), text: 'BACK ' + label(V.fwd ? t.a : t.b), to: stage(t, V.i - s, !V.fwd), toward: V.fwd ? t.a : t.b, t, min }); }
  if (V.place) for (const t of TRAILS) { const to = t.a === V.place ? t.b : t.b === V.place ? t.a : null; if (!to) continue; const fwd = to === t.b, why = E.gate(to);
    const e = { text: label(to) + (why ? ` (${why})` : ''), shut: !!why, to: t.stages ? stage(t, fwd ? 1 : t.stages, fwd) : to, toward: to, t, min: (t.kind === 'yard' ? 2 : 10) / (t.stages + 1) }; list.push(e); const pts = walkway(t, fwd, 0, Math.min(t.L, 230)); if (to === V.back) { e.line = toward(pts); continue; }
    const keep = (V.clear ?? []).map(([p, w, t]) => ({ ...px(at(p[0], p[1], height(p[0], p[1], LOOM) + p[2])), w, t })), c = keep[0], on = (l, k) => l.some((p) => Math.abs(p[0] - k.x) < k.w && Math.abs(p[1] - k.y) < k.t), over = (l) => keep.some((k) => on(l, k));          // arrows keep off what stands in the middle of the crossing
    let k = Math.ceil(((PAD[V.place] ?? 6) + 5) / 1.5); e.line = lay(pts, k); for (let n = 0; e.line && n < 110 && ((n < 12 && over(e.line)) || list.some((o) => o !== e && o.line && o.line.some((p) => e.line.some((v) => Math.hypot(p[0] - v[0], (p[1] - v[1]) * 1.5) < 13)))); n++) { const l = lay(pts, ++k); if (!l) break; e.line = l; }       // farther along its own path if two would touch
    if (e.line && c && on(e.line, c)) { const up = Math.max(...e.line.map((p) => p[1])) - (c.y - c.t + 3); e.line = e.line.map((p) => [p[0] + c.x - e.line[0][0], p[1] - up]); }          // a road that runs on straight behind it: the arrow stands just above
    if (!e.line) { const a = pts[Math.min(k, pts.length - 1)], left = a.ahead ? a.x < 160 : a.x > 160; e.line = left ? [[24, 112], [10, 112]] : [[296, 112], [310, 112]]; } }
  E.screen = screen; E.place = place; E.ways = list; E.pass = (to) => list.find((e) => e.to === to)?.press();          // a door or stairway that's clicked does just what its arrow does
  const box4 = (l) => [Math.min(...l.map((p) => p[0])) - 9, Math.min(...l.map((p) => p[1])) - 7, Math.max(...l.map((p) => p[0])) + 9, Math.max(...l.map((p) => p[1])) + 7], meet = (a, b) => { const p = box4(a), r = box4(b); return p[0] < r[2] && r[0] < p[2] && p[1] < r[3] && r[1] < p[3]; };
  if (V.exits && !V.place) for (const a of list) for (const b of list) if (a !== b && b.line.at(-1)[1] > b.line[0][1] && meet(a.line, b.line)) { a.line = [[143, 148], [143, 136]]; b.line = [[177, 136], [177, 148]]; }       // two that would meet stand side by side
   for (const e of list) { const b = document.createElement('button'), s = document.createElement('span'), n = document.createElement('i'), a = arrowArt(e.line), W = Math.max(a.w, 30), H = Math.max(a.h, 20), P = (v) => `calc(${v} * var(--p))`; b.className = 'arrow' + (e.shut ? ' shut' : ''); { const lift = a.y0 + a.h - 150; if (lift > 0 && a.x0 + a.w > 64 && a.x0 < 256) { b.classList.add('low'); b.style.setProperty('--lift', `calc(${-lift - 2} * var(--p))`); } }          /* only what the open tray would cover steps up, just clear of it */ Object.assign(b.style, { left: P(a.x0 - (W - a.w) / 2), top: P(a.y0 - (H - a.h) / 2), width: P(W), height: P(H) }); Object.assign(n.style, { left: P((W - a.w) / 2), top: P((H - a.h) / 2), width: P(a.w), height: P(a.h) });
    ['--rest', '--over', '--white'].forEach((v, i) => b.style.setProperty(v, a.img[i])); const mid = (a.x0 + a.w / 2) / 320; b.style.setProperty('--shift', mid < .2 ? '-20%' : mid > .8 ? '-80%' : '-50%'); s.textContent = e.text; s.style.setProperty('--u', dots(clamp((a.y0 + a.h / 2 - 62) / 78, 0, 1))); b.append(n, s);
    e.press = () => b.click(); b.onclick = () => { if (E.moving || E.busy?.()) return; b.classList.add('gone'); setTimeout(() => b.classList.remove('gone'), 350); if (e.shut) { e.stop?.(true); return E.step(e); } if (E.step(e) === false) return; E.moving = true; setTimeout(() => go(e.to, e), E.fast ? 1 : 200); }; box.append(b); }
}
function aim(from, to, fov) { cam.position.copy(from); cam.fov = fov; cam.setViewOffset(320, 180, 0, 11, 320, 180); cam.lookAt(to); cam.updateMatrixWorld(); }
const seaOf = (V) => V.sea ?? (V.trail ? WATER[(V.i > V.trail.stages / 2) ? V.trail.b : V.trail.a] : null) ?? 'east';
function look(v) { E.here = v; const V = VIEWS[v]; if (V.place) been.add(V.place); for (const k in E.rooms) E.rooms[k].g.visible = k === V.room; PROPS.insideSky.visible = !!E.rooms[V.room]?.sky; const up = E.rooms[V.room]?.aloft ? E.rooms[V.room] : null; if (!V.room || up) { const c = seaOf(V); coast(c); U.uWay.value.set(...({ west: [-1, 0], north: [0, -1], south: [0, 1], point: [.707, .707] }[c] ?? [1, 0])); } tower.scale.setScalar(up ? 1 : V.tall ?? TALL); tower.visible = !up; U.uDry.value.set(0, 0, 0, 0); if (PROP.fallen) PROP.fallen.visible = v === 'gallery' && !E.gone?.('keeper'); M.captain.uniforms.uArt.value = ART[E.gone?.('skipper') ? 'captain_gone' : 'captain']; if (PROP.stern) PROP.stern.visible = v === 'stern'; if (up) { if (up.g.parent !== scene) scene.add(up.g); tower.updateMatrixWorld(); up.g.position.copy(tower.localToWorld(new T.Vector3(0, W.floors.at(-1), 0))); up.g.updateMatrixWorld(true); U.uDry.value.set(up.g.position.x, up.g.position.z, 9.2, up.g.position.y - 1); } painted.visible = !!V.art; if (V.art) { painted.material.uniforms.uArt.value = ART[typeof V.art === 'function' ? V.art() : V.art]; painted.material.uniforms.uFall.value = V.falls ? 1 : 0; painted.material.uniforms.uPane.value = v === 'captain' ? 1 : 0; } aim(place(V, V.from), place(V, V.to), V.fov); }
function go(v, e) { E.moving = true; E.walk?.(E.here, v);
  /* a step, before the dark (REHAUL-AUDIT 54): two held drawings, the weight going forward and down onto the leading foot, then on and up. The body is never seen, but it is there */
  const fw = cam.getWorldDirection(new T.Vector3()), p0 = cam.position.clone(), V1 = VIEWS[v], way = V1?.from ? place(V1, V1.from).sub(p0) : fw.clone(), far = Math.hypot(way.x, way.z), ahead = (way.x * fw.x + way.z * fw.z) / (far || 1);          /* a view with no standpoint of its own is taken as ahead */
  /* the step is for walking only (Dallin): taken when I follow an arrow to another place that lies ahead of me. Leaning in to look at a thing (the trunk, the hearth), drawing back from it, or turning round to go, is no step at all */
  /* inside the tower there is no step (Dallin), except: up the stairs, out onto and around the gallery, down the hatch, through the hole in the cellar wall. The passages under the island are not the tower, and keep theirs */
  const TOWER = /^(first|kitchen|keeper|study|watch|lamp|cellar|stair\d)$/, inTower = TOWER.test(VIEWS[E.here]?.room ?? '') || TOWER.test(V1?.room ?? ''), may = !inTower || /^UP (THE STAIRS|TO )|GALLERY|^DOWN THE HATCH$|^THROUGH THE WALL$/.test(e?.text ?? '');
  const STEP = may && !E.fast && e?.text && !/^BACK/.test(e.text) && !String(v).includes('~') && far > 3 && ahead > .82 ?          /* and only when I am facing the way I go: the place lies within about thirty-five degrees of straight ahead. Any other way is the plain cut (Dallin) */ [[.3, -.12], [.6, -.04]] : [];
  STEP.forEach(([d, y], i) => setTimeout(() => { if (E.moving) { cam.position.copy(p0).addScaledVector(fw, d); cam.position.y += y; cam.updateMatrixWorld(); } }, i * 70));
  setTimeout(() => { $('fade').style.opacity = 1; }, STEP.length * 70); setTimeout(() => { look(v); fit(); if (e?.t && been.has(e.t.a) && been.has(e.t.b)) walked.add(e.t); E.moving = false; E.arrived(v, e); arrows(); $('fade').style.opacity = 0; }, E.fast ? 1 : 180 + STEP.length * 70); }
// something to examine at a point on the screen (0 to 1 each way). The smallest thing there wins.
function under(x, y) { const V = VIEWS[E.here]; let best = null, area = 9; for (const h of V.hot ?? []) { if (h.if && !h.if()) continue; if (h.scr) { const [a, b, w, t] = h.scr; if (Math.abs(x * 320 - a) < w && Math.abs(y * 180 - b) < t && w * t / 8100 < area) { best = h; area = w * t / 8100; } continue; } const p = place(V, h.at), s = screen(p), k = 1 / (p.distanceTo(cam.position) * 2 * Math.tan(cam.fov * Math.PI / 360)), w = Math.max(.055, h.size[0] * k + .022), t = Math.max(.055, h.size[1] * k + .022); if (s.ahead && Math.abs(x - s.x) * 16 / 9 < w && Math.abs(y - s.y) < t && w * t < area) { best = h; area = w * t; } } return best; }

// the sketched map: only places the player has been, the paths they have walked, and a stub and question mark for each path they have not
function drawMap() {
  const near = (x, y) => [...been].some((k) => J[k] && Math.hypot(x - J[k][0], y - J[k][1]) < 430), C = W.coast, sv = (p) => `${p[0].toFixed(0)},${(-p[1]).toFixed(0)}`, wob = (i) => (hash(i, 4) - .5) * 14; let o = '', k = 0;
  for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 45), pt = (f) => [mix(a[0], b[0], f), mix(a[1], b[1], f)]; for (let j = 0; j < n; j++) { const p = pt(j / n), r = pt((j + 1) / n); if (near(...p)) o += `<path d="M${sv([p[0] + wob(k), p[1] + wob(k + 9)])}L${sv([r[0] + wob(k + 1), r[1] + wob(k + 10)])}" stroke-width="7"/>`; k++; } }
  for (const t of TRAILS) { const A = been.has(t.a), B = been.has(t.b); if (A && B && walked.has(t)) o += `<path d="M${t.pts.map(sv).join('L')}" stroke-width="9" stroke-dasharray="22 14"/>`; else for (const [on, f] of [[A, (x) => x], [B, (x) => 1 - x]]) if (on) { const l = Math.min(.45, 110 / t.L), e = t.pt(f(l * 1.35)); o += `<path d="M${[0, .33, .66, 1].map((u) => sv(t.pt(f(u * l)))).join('L')}" stroke-width="9" stroke-dasharray="22 14"/><text x="${e[0]}" y="${-e[1] + 16}" font-size="100">?</text>`; } }
  const V = VIEWS[E.here]; let me = V.place ?? V.near; if (V.room) me = V.near ?? 'tower'; if (V.trail || V.pos) o += `<circle cx="${V.from[0]}" cy="${-V.from[1]}" r="22" fill="#61201a" stroke="none"/>`; for (const p of been) if (J[p] && W.names[p]) { const [x, y] = J[p], east = x > 500, w = p === 'tower' || p === 'overlook' || p === 'cove', left = east || w; o += `<circle cx="${x}" cy="${-y}" r="${p === me ? 22 : 13}" fill="${p === me ? '#61201a' : '#221a18'}" stroke="none"/><text x="${x + (left ? -34 : 34)}" y="${-y + (p === 'beach' || p === 'yard' || p === 'landing' ? 70 : -24)}" font-size="${w ? 70 : 84}" text-anchor="${left ? 'end' : 'start'}">${W.names[p]}</text>`; }
  return `<svg viewBox="-1330 -1260 2470 2400" fill="none" stroke="#362a26" stroke-linecap="round"><style>text{fill:#221a18;stroke:none;font-family:"Bradley Hand","Segoe Print",cursive;font-weight:700}</style>${o}<text x="-1280" y="1090" font-size="70">Red dot: you are here</text></svg>`;
}

// ---------- light for the time of day, from the real sun, moon, and tide ----------
const dirOf = (alt, az) => new T.Vector3(Math.sin(az * Math.PI / 180) * Math.cos(alt * Math.PI / 180), Math.sin(alt * Math.PI / 180), -Math.cos(az * Math.PI / 180) * Math.cos(alt * Math.PI / 180));
const LAST = (W.sky.length - 1) * 10, row = (min) => { min = Math.max(0, min) % LAST; const i = Math.min(W.sky.length - 2, Math.floor(min / 10)), f = min / 10 - i, a = W.sky[i], b = W.sky[i + 1]; return a.map((v, k) => (k === 1 || k === 3) ? v + ((b[k] - v + 540) % 360 - 180) * f : mix(v, b[k], f)); };
const v3 = (...a) => new T.Vector3(...a), clockText = (m) => `${(Math.floor(m / 60) % 24 + 11) % 12 + 1}:${String(Math.floor(m % 60)).padStart(2, '0')} ${m % 1440 < 720 ? 'am' : 'pm'}`, tideAt = (m) => row(m)[5], rising = (m) => tideAt(m + 5) > tideAt(Math.max(0, m - 5));
// sky: {rain, fog: extra thickness, dark: how much the storm hides the day, beam: the light is sweeping past}
function setTime(min, sky) {
  const [sa, sz, ma, mz, lit, tide] = row(min), rain = U.uRain.value = U.uOut.value = sky.rain, day = ss(-8, 10, sa) * (1 - (sky.dark ?? 0)), dusk = ss(-9, -1, sa) * (1 - ss(3, 15, sa)), moon = ss(-2, 22, ma) * lit * (1 - ss(-9, -3, sa)), pour = ss(.6, 1, rain), dull = (1 - .16 * rain) * (1 - .16 * pour), beam = sky.beam ?? 0; U.uPour.value = pour;
  U.uTide.value = tide; U.uZen.value.copy(v3(.027, .042, .050).lerp(v3(.28, .355, .38), day)).addScaledVector(v3(.034, .052, .060), moon).multiplyScalar(dull);
  U.uHor.value.copy(v3(.046, .070, .078).lerp(v3(.52, .60, .61), day)).addScaledVector(v3(.062, .088, .096), moon).addScaledVector(v3(.10, .09, .05), beam).multiplyScalar(dull);
  U.uAmb.value.copy(v3(.095, .135, .155).lerp(v3(.70, .75, .76), day)).addScaledVector(v3(.05, .075, .085), moon).addScaledVector(v3(.42, .38, .26), beam).multiplyScalar(dull);
  const bySun = sa > -7.5; U.uKeyDir.value.copy(dirOf(bySun ? Math.max(sa, 6) + 14 : Math.max(ma, 6) + 14, bySun ? sz : mz)); U.uGlowDir.value.copy(dirOf(bySun ? Math.max(sa, 1) : Math.max(ma, 1), bySun ? sz : mz));
  U.uKey.value.copy(v3(.34, .35, .34).multiplyScalar(day)).addScaledVector(v3(.12, .12, .105), dusk).addScaledVector(v3(.10, .14, .155), moon);
  U.uGlow.value.copy(v3(.17, .17, .155).multiplyScalar(day)).addScaledVector(v3(.15, .145, .12), dusk).addScaledVector(v3(.10, .135, .14), moon).multiplyScalar(1 - .35 * rain); U.uFog.value = mix(.00024, .00046, rain) * Math.pow(28, pour) * (sky.fog ?? 1);
  return { day, sa, sz, tide, moon };
}

// ---------- draw small, then fit the palette, then enlarge by whole pixels ----------
const gl = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); gl.setPixelRatio(1); gl.autoClear = false; gl.outputColorSpace = T.LinearSRGBColorSpace; gl.debug.onShaderError = (g, p, v, f) => { $('err').textContent += (g.getShaderInfoLog(v) || '') + (g.getShaderInfoLog(f) || '') + g.getProgramInfoLog(p) + '\n'; };
const rt = new T.WebGLRenderTarget(320, 180, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(320, 180, T.UnsignedIntType) });
const post = new T.ShaderMaterial({ vertexShader: S.postVS, fragmentShader: S.postFS(PALETTE.length), depthTest: false, uniforms: { uFog: U.uFog, tCol: { value: rt.texture }, tDep: { value: rt.depthTexture }, uSize: { value: new T.Vector2(320, 180) }, uInv: { value: cam.projectionMatrixInverse }, uProj: { value: cam.projectionMatrix }, uPal: { value: PALETTE }, uOn: { value: true }, uPunch: { value: .6 } } }); E.post = post;
const flat = new T.Scene(), flatCam = new T.Camera(); { const m = new T.Mesh(new T.PlaneGeometry(2, 2), post); m.frustumCulled = false; flat.add(m); }
function fit() { const d = devicePixelRatio, s = Math.min(innerWidth * d / 320, innerHeight * d / 180), k = s >= 1 ? Math.floor(s) : s; gl.setSize(320, 180, false); const W1 = 320 * k / d, H1 = 180 * k / d; for (const e of [$('c'), $('ui')]) { e.style.width = W1 + 'px'; e.style.height = H1 + 'px'; } $('ui').style.setProperty('--p', W1 / 320 + 'px'); $('ui').style.setProperty('--d', Math.max(1, Math.round(k * .5)) / d + 'px'); $('ui').style.setProperty('--u', Math.max(1, Math.round(k * .75)) / d + 'px'); E.pixel = W1 / 320; E.fitted?.(); }
// for testing: hot=1 outlines everything that can be clicked
if (q.has('hot')) E.outline = () => { const V = VIEWS[E.here], d = document.getElementById('dev'), b = document.getElementById('ui').getBoundingClientRect(); d.style.cssText = `display:block;background:none;position:fixed;right:auto;left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;pointer-events:none`; d.replaceChildren(...(V.hot ?? []).filter((h) => !h.if || h.if()).map((h) => { let x, y, w, t; if (h.scr) [x, y, w, t] = [h.scr[0] / 320, h.scr[1] / 180, h.scr[2] / 320, h.scr[3] / 180]; else { const p = place(V, h.at), s = screen(p), k = 1 / (p.distanceTo(cam.position) * 2 * Math.tan(cam.fov * Math.PI / 360)); [x, y, w, t] = [s.x, s.y, Math.max(.055, h.size[0] * k + .022) * 9 / 16, Math.max(.055, h.size[1] * k + .022)]; if (!s.ahead) w = 0; } const e = document.createElement('div'); e.style.cssText = `position:absolute;left:${(x - w) * 100}%;top:${(y - t) * 100}%;width:${w * 200}%;height:${t * 200}%;outline:1px solid #fd4;color:#fd4;font:13px monospace;text-shadow:1px 1px #000,-1px -1px #000`; e.textContent = h.name; return e; })); };
addEventListener('resize', fit); loom(LOOM);
let last = 0, frames = 0, since = performance.now(); const PERF = q.has('perf') ? { n: 0, ms: 0 } : null; if (PERF) gl.info.autoReset = false;          // ?perf=1 reports what a frame costs, once every 60 frames
function frame(now) {
  requestAnimationFrame(frame); if (now - last < 1000 / 30 - 3) return; const dt = Math.min(.1, (now - last) / 1000); last = now;                      // 30 frames a second is plenty for pixel art
  const t = q.has('still') ? +(q.get('t') ?? 12.3) : now / 1000; U.uTime.value = Math.floor(t * 24) / 24; U.uCloudT.value = Math.floor(t * 6) / 6; E.clock = t; if (PERF) { PERF.t0 = performance.now(); gl.info.reset(); } E.tick(dt, t);
  for (const l of LODS) l.o.geometry = cam.position.distanceTo(l.c) > l.r ? l.low : l.geo;
  gl.setRenderTarget(rt); gl.clear(); gl.render(VIEWS[E.here].room && !E.rooms[VIEWS[E.here].room]?.aloft ? inside : scene, cam); if (painted.visible) gl.render(over, cam); gl.setRenderTarget(null); gl.render(flat, flatCam); E.after?.(); if (PERF) { PERF.calls = gl.info.render.calls; PERF.tris = gl.info.render.triangles; PERF.ms += performance.now() - PERF.t0; }
  E.outline?.();
  if (PERF && ++PERF.n % 60 === 0) { console.log(`PERF ${E.here}: ${(PERF.ms / 60).toFixed(2)} ms a frame, ${PERF.calls} draw calls, ${PERF.tris} triangles, ${gl.info.memory.geometries} geometries`); PERF.ms = 0; }
  if (++frames, now - since > 1000) { E.fps = Math.round(frames * 1000 / (now - since)); frames = 0; since = now; }
}
Object.assign(E, { ground: (p) => height(p.x, -p.z, LOOM), gl, posts: pathPosts, reach, depth, dots, reseed: (v) => { seed = v; }, lantern, WOODS, ROCKS, seaOf, T, U, M, S, W, P, J, TX, TY, LOOM, TALL, TRAILS, VIEWS, V2, PROP, ART, CART, DROP, PALETTE, scene, inside, cam, tower, oil, painted, mat, add, box, rod, at, height, onLand, boulder, shard, tree, barked, noise, fbm, hash, rnd, rr, mix, ss, clamp, been, walked, look, go, arrows, under, screen, place, label, drawMap, setTime, row, tideAt, rising, clockText, fit, stage, q, $, DOWN, start() { fit(); requestAnimationFrame(frame); } });
export default E;
