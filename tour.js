// The tour, in the test panel: ?test=1&tour=1. Play runs the whole story by itself at the real pace, holding every new place, machine and page five seconds, then every place the story never stood in, then every way of being caught.
// Pause stops everything: picture, timers, sound. With it stopped, one frame on moves the game a twelfth of a second (one drawing); one frame back looks through the last 240 drawings it kept.
import { ctx } from './sound.js?v=cef9ee6028';
const G = window.G, { E } = G, C = window.CLOCK, $ = (id) => document.getElementById(id), W = 320, H = 180, STOP = 1000 / 12, KEEP = 240;
const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
if (!C) { console.warn('tour: the clock did not load (needs tour in the address)'); }

// the drawings kept, one per twelfth of a second, as the player saw them: the picture, everything painted over it, the dark, the line being said
const ring = [], spare = []; let lastIdx = -1, back = 0, scene = '';
const shot = () => { const c = spare.pop() ?? Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), cv = $('c'), r = cv.getBoundingClientRect(); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H); g.drawImage(cv, 0, 0, W, H);
  for (const o of document.querySelectorAll('canvas')) { if (o === cv || o === c || o.id === 'watch' || o.id === 'tourview' || !o.isConnected || getComputedStyle(o).display === 'none') continue; const b = o.getBoundingClientRect(); if (!b.width || Math.abs(b.width - r.width) > 4) continue; g.drawImage(o, 0, 0, W, H); }
  const dark = +getComputedStyle($('fade')).opacity; if (dark > 0) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(0, 0, W, H); }
  const say = $('say'); if (say.style.display === 'block') { g.font = '7px monospace'; const t = say.textContent.slice(0, 70); g.fillStyle = '#000b'; g.fillRect(0, H - 11, W, 11); g.fillStyle = '#e8e2c8'; g.fillText(t, 3, H - 3); }
  return c; };
const was = E.after; E.after = (...a) => { was?.(...a); const i = Math.floor(C.now() / STOP); if (i === lastIdx) return; lastIdx = i; ring.push({ c: shot(), t: C.now(), scene }); if (ring.length > KEEP) spare.push(ring.shift().c); };

// looking back: the kept drawing over the game, until Play
const view = el('canvas', { id: 'tourview', width: W, height: H }); view.style.cssText = 'position:fixed;display:none;z-index:90;image-rendering:pixelated;pointer-events:none'; document.body.append(view);
const showBack = () => { if (!back) { view.style.display = 'none'; return; } const f = ring[ring.length - 1 - back], r = $('c').getBoundingClientRect(); Object.assign(view.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', display: 'block' }); view.getContext('2d').drawImage(f.c, 0, 0); };

// the sound stops with the picture
if (C) { C.onpause = () => ctx()?.suspend(); C.onplay = () => ctx()?.resume(); }

let started = false; const q = new URLSearchParams(location.search);
const start = () => { if (started) return; started = true; G.safe = true; import('./auto.js?v=cef9ee6028'); };
let over = false; const again = () => { location.search = '?test=1&tour=1&panel=test&play=1'; };          // the tour from the beginning, any time: a fresh page, so nothing of the last run is left in it
const play = () => { back = 0; showBack(); if (over) return again(); if (!started) start(); else C.play(); };
const pause = () => C.pause();
const fwd = async () => { if (!C.paused) C.pause(); if (back) { back--; showBack(); return; } await C.step(STOP); };
const bwd = () => { if (!C.paused) C.pause(); back = Math.min(back + 1, ring.length - 1); showBack(); };
G.tourScene = (k) => { scene = k; if (k === 'the end of the tour') over = true; console.log('TOUR scene', k); };

// how long each new scene is held: 0.25 to 5 seconds, kept for the next tour too
G.tourHold = Math.min(5000, Math.max(250, +(new URLSearchParams(location.search).get('hold') ?? localStorage.tourHold ?? 5000)));          /* hold=250 in the address sets it too */ const holdOut = el('span', { textContent: (G.tourHold / 1000).toFixed(2) + ' s' });
const slider = el('input', { type: 'range', min: .25, max: 5, step: .25, value: G.tourHold / 1000, style: 'width:150px;vertical-align:middle', oninput() { G.tourHold = Math.round(+slider.value * 1000); localStorage.tourHold = G.tourHold; holdOut.textContent = (+slider.value).toFixed(2) + ' s'; } });
const B = (t, title, fn) => el('button', { textContent: t, title, onclick: fn });
const tell = el('p', { style: 'margin:4px 0;font-size:12px;color:#98a9a8' });
const box = el('div', {}, el('h3', { textContent: 'Tour the story' }), B('▶ Play', 'Play (starts the tour the first time)', play), ' ', B('❚❚ Pause', 'Pause everything', pause), ' ', B('◀ Frame', 'One frame back', bwd), ' ', B('Frame ▶', 'One frame on', fwd), ' ', B('⟲ From the start', 'Start the tour again from the beach', again), el('div', { style: 'margin-top:6px' }, 'Each scene ', slider, ' ', holdOut), tell);
const panel = $('test'); panel.insertBefore(box, panel.children[3] ?? null);
const label = () => { const at = back ? ring[ring.length - 1 - back] : null; tell.textContent = over && !back ? 'The tour is over. Play or From the start runs it again.' : !started ? 'Press Play to start from the beach.' : `${C.paused ? 'Paused' : 'Playing'} · ${back ? `${back} frame${back > 1 ? 's' : ''} back (of ${ring.length - 1})` : 'live'} · ${(at ?? {}).scene ?? scene}`; C.real.st(label, 150); }; label();          // on the real clock, so it still tells while paused
if (q.has('play')) play();
