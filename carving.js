// The map cut into the wall of the low gallery, drawn once here and used twice: as the stone itself (CARVING in shaders.js) and as the copy in the journal (docs.js).
// The island cut through from the side. White is what's cut away. The tower stands on the clifftop; under it the cellar; steps go down to this gallery,
// which has the water's line cut along it; at the end, a round chamber with a block in it; and from the chamber a passage out through the cliff to the sea.
export const MW = 560, MH = 272;
let made;
export const mapCanvas = () => {
  if (made) return made;
  const c = Object.assign(document.createElement('canvas'), { width: MW, height: MH }), g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, MW, MH); g.setTransform(.84, 0, 0, .84, MW * .08, MH * .1); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const poly = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const wave = (x0, x1, y, a, w) => { g.lineWidth = w; g.beginPath(); for (let x = x0; x <= x1; x += 2) g[x === x0 ? 'moveTo' : 'lineTo'](x, y + a * Math.sin((x - x0) / 7)); g.stroke(); };
  // the clifftop, and the cliff falling to the sea, broken where the passage comes out
  line(5, 14, 80, 446, 80, 458, 118, 466, 160); line(5, 470, 196, 478, 236, 486, 262);
  // the tower: tapering, the gallery rail, the lantern, and its light
  poly(70, 80, 108, 80, 100, 30, 78, 30); poly(72, 30, 106, 30, 106, 25, 72, 25); poly(80, 25, 98, 25, 98, 12, 80, 12); poly(78, 12, 100, 12, 89, 4);
  for (const [dx, dy] of [[-1, -.35], [-1, .1], [1, -.35], [1, .1]]) line(3, 89 + dx * 16, 18 + dy * 16, 89 + dx * 34, 18 + dy * 34);
  // the cellar under it
  g.fillRect(64, 92, 52, 30);
  // the steps, going down from the cellar to the gallery
  { const p = [116, 108]; for (let i = 0; i < 7; i++) { const [x, y] = p.slice(-2); p.push(x + 13, y, x + 13, y + 9); } line(7, ...p); poly(116, 122, 116, 106, 210, 171, 210, 184); }
  // the gallery: a long low passage, and the water's line cut along it
  g.fillRect(206, 168, 168, 32);
  // the chamber at the end, and the block standing in it
  g.beginPath(); g.ellipse(404, 172, 38, 32, 0, 0, Math.PI * 2); g.fill();
  // the passage on, out through the cliff
  poly(436, 166, 470, 160, 470, 196, 436, 188);
  // the sea outside
  for (const [y, x0] of [[178, 476], [196, 482], [214, 488], [232, 494]]) wave(x0, 548, y, 2.4, 4);
  // what's cut back into the white: the water in the gallery, and the block
  g.strokeStyle = g.fillStyle = '#000'; wave(214, 368, 186, 2.2, 4); g.fillRect(392, 180, 24, 20); g.fillRect(386, 198, 36, 4);
  return made = c;
};
