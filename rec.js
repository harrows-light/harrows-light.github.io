// The frame recorder, for looking at motion: local only, never published.
// ?rec=NAME&run=inLantern  plays G.inLantern() as a scene and saves every frame it shows, 24 to a sheet, to ../shots/NAME-01.png, -02...
// every=83 (ms between frames; 83 is the game's twelve a second), secs=40 (stop after), from=3 (skip the first seconds), lines=900 (ms each spoken line stays up; 0 leaves them to you), big=1 (one frame per sheet... a sheet of 6: closer look), text=1 (draw the spoken line on the frame)
// Without run=, it records whatever the address shows (view=, flags=, and so on). The console says REC DONE at the end.
import E from './main.js?v=63b2318adc';
const q = new URLSearchParams(location.search), name = q.get('rec') || 'rec', every = +(q.get('every') ?? 83), secs = +(q.get('secs') ?? 40), from = +(q.get('from') ?? 0), big = q.has('big'), COLS = big ? 3 : 6, ROWS = big ? 2 : 4, W = 320, H = 180;
const sheet = Object.assign(document.createElement('canvas'), { width: COLS * W, height: ROWS * H }), g = sheet.getContext('2d'); let n = 0, sheets = 0, last = 0, t0 = 0, done = false; g.imageSmoothingEnabled = false;
const save = async () => { if (!(n % (COLS * ROWS)) && n === 0) return; sheets++; await fetch('/save?name=' + name + '-' + String(sheets).padStart(2, '0'), { method: 'POST', body: sheet.toDataURL('image/png') }); g.clearRect(0, 0, sheet.width, sheet.height); };
const c = document.getElementById('c'), say = document.getElementById('say'), fade = document.getElementById('fade');
E.after = () => { if (done) return; const now = performance.now(); if (!t0) t0 = now; if (now - t0 < from * 1000 || now - last < every) return; last = now; const i = n % (COLS * ROWS), x = (i % COLS) * W, y = Math.floor(i / COLS) * H;
  g.drawImage(c, x, y, W, H); const r = c.getBoundingClientRect();
  for (const o of document.querySelectorAll('canvas')) { if (o === c || o.id === 'watch' || getComputedStyle(o).display === 'none' || !o.isConnected) continue; const b = o.getBoundingClientRect(); if (!b.width || Math.abs(b.width - r.width) > 4) continue; g.drawImage(o, x, y, W, H); }          // whatever is painted over the picture: the creature, the aim, the bow
  const dark = +getComputedStyle(fade).opacity; if (dark > 0) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(x, y, W, H); }
  if (q.has('text') && say.style.display === 'block') { g.fillStyle = '#000a'; g.fillRect(x, y + H - 12, W, 12); g.fillStyle = '#cfc'; g.font = '8px monospace'; g.fillText(say.textContent.slice(0, 64), x + 2, y + H - 3); }
  g.fillStyle = '#fff'; g.font = '8px monospace'; g.fillText(((now - t0) / 1000).toFixed(2), x + 2, y + 9);
  n++; if (!(n % (COLS * ROWS))) save(); };
const stop = async () => { if (done) return; done = true; if (n % (COLS * ROWS)) await save(); console.log('REC DONE ' + sheets + ' sheets, ' + n + ' frames'); };
const hold = +(q.get('lines') ?? 900); if (hold) { let seen = 0; setInterval(() => { if (say.style.display === 'block') { if (!seen) seen = performance.now(); else if (performance.now() - seen > hold) { seen = 0; window.G.next(); } } else seen = 0; }, 100); }
setTimeout(stop, (secs + from) * 1000);
if (q.has('run')) setTimeout(() => window.G.scene(async () => { await window.G[q.get('run')](); setTimeout(stop, 1500); }), 2500);
