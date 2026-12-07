// The tour's clock: with ?tour in the address, index.html loads this before the game, so every timer, frame and clock reading in the game runs on a time that can be stopped and stepped.
// window.CLOCK: pause(), play(), step(ms) (moves a stopped game on by ms and draws it), paused, now(). Hooks: onpause, onplay.
(() => {
  const real = { now: performance.now.bind(performance), dnow: Date.now, st: setTimeout.bind(window), ct: clearTimeout.bind(window), ci: clearInterval.bind(window), raf: requestAnimationFrame.bind(window) };
  let paused = false, lost = 0, frozen = 0, nid = 1e7, stepping = false;
  const now = () => (paused ? frozen : real.now() - lost), timers = new Map(), frames = new Map();
  performance.now = now; Date.now = () => real.dnow() - (real.now() - now());
  window.setTimeout = (fn, ms = 0, ...a) => { const id = nid++; timers.set(id, { due: now() + Math.max(0, +ms || 0), fn, a }); return id; };
  window.setInterval = (fn, ms = 0, ...a) => { const id = nid++, every = Math.max(4, +ms || 0); timers.set(id, { due: now() + every, fn, a, every }); return id; };
  window.clearTimeout = window.clearInterval = (id) => { if (timers.has(id)) timers.delete(id); else { real.ct(id); real.ci(id); } };
  window.requestAnimationFrame = (fn) => { const id = nid++; frames.set(id, fn); return id; };
  window.cancelAnimationFrame = (id) => { frames.delete(id); };
  const fire = () => { const t = now(); let n = 0; for (const [id, x] of [...timers].sort((a, b) => a[1].due - b[1].due)) { if (x.due > t) break; if (!timers.has(id)) continue; if (x.every) x.due = Math.max(x.due + x.every, t); else timers.delete(id); n++; try { typeof x.fn === 'function' ? x.fn(...x.a) : eval(x.fn); } catch (e) { console.error(e); } } return n; };
  const draw = () => { const l = [...frames.values()]; frames.clear(); const t = now(); for (const fn of l) try { fn(t); } catch (e) { console.error(e); } };
  const tick = () => { if (!paused && !stepping) fire(); real.st(tick, 4); }; tick();
  const loop = () => { if (!paused && !stepping) draw(); real.raf(loop); }; real.raf(loop);
  const anims = () => document.getAnimations?.() ?? [];
  window.CLOCK = {
    real, get paused() { return paused; }, now,
    pause() { if (paused) return; frozen = now(); paused = true; for (const a of anims()) a.pause(); CLOCK.onpause?.(); },
    play() { if (!paused) return; lost = real.now() - frozen; paused = false; for (const a of anims()) if (a.playState === 'paused') a.play(); CLOCK.onplay?.(); },
    async step(ms = 1000 / 12) {          // a stopped game, moved on by ms: the timers due in it fire in order, with their promises let run between, then one frame is drawn
      if (!paused || stepping) return; stepping = true; const end = frozen + ms;
      for (let k = 0; k < 400; k++) { const next = Math.min(end, ...[...timers.values()].map((x) => x.due)); frozen = Math.max(frozen, next); let n = fire(); for (let i = 0; i < 3; i++) await new Promise((r) => real.st(r, 0)); n += fire(); if (frozen >= end && !n) break; }
      for (const a of anims()) { if (a.playState === 'running') a.pause(); if (a.playState === 'paused') a.currentTime = (a.currentTime ?? 0) + ms; }
      draw(); stepping = false; },
  };
})();
