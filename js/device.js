// What this device draws, and how often: quality, a limit on frames a second, and the frame-rate readout. All of it is DRAWING: nothing here may be read by a sim, and nothing here rolls the dice,
// so two players on different settings stay in step (test/device-step.js plays an online pair on opposite settings).
//   low      1 picture dot to a screen dot at most, shadow map 1024 redrawn 20 times a second at most, half the spray and rain, people lose their ink lines at 27 m
//   medium   1.5 dots, shadow map 1024 redrawn 30 times a second at most, three quarters of the spray and rain, ink lines to 36 m
//   high     2 dots, shadow map 2048 redrawn as it always was, all of the spray and rain, ink lines to 45 m: the game as it was before there was a setting
// An iPhone starts on low and an iPad on medium (owner's own two, stress test of 2 Jan: the iPad holds 60 in the flood town on medium; the phone held it on low only, and slowed down as it warmed), both at 60 frames a second. 120 is offered there until the screen has shown that it never goes that fast; everything else starts on high with no limit. Whatever is chosen, main.js still draws fewer dots on a machine that cannot keep up, and all of them again once it can (sharp, below; test/sharp.js).
{
const LEVELS = { low: { ratio: 1, map: 1024, gap: 48, spray: .5, rain: .5, ink: .6 }, medium: { ratio: 1.5, map: 1024, gap: 31, spray: .75, rain: .75, ink: .8 }, high: { ratio: 2, map: 2048, gap: 0, spray: 1, rain: 1, ink: 1 } };
const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // an iPad calls itself a Mac
const phone = apple && /iP(hone|od)/.test(navigator.userAgent); const lights = []; let drop = 0, shadeT = -1e9, due = 0, seen = 0, fast = 0, lastRaw = 0, raw = 0, box = null, n = 0, from = 0, prev = 0, worst = 0;
const Device = globalThis.Device = {
  apple, LEVELS, level: 'high', limit: 0, meter: false,
  start: apple ? { quality: phone ? 'low' : 'medium', fps: 60, meter: false } : { quality: 'high', fps: 0, meter: false },
  get limits() { return apple ? seen > 120 && fast * 20 < seen && this.limit !== 120 ? [30, 60] : [30, 60, 120] : [0, 30, 60, 120]; }, // seen, fast: screen steps so far, and how many of them were shorter than a 60 a second screen can make
  get is() { return LEVELS[this.level]; }, get ratio() { return Math.min(devicePixelRatio || 1, this.is.ratio); }, get rain() { return this.is.rain; }, get ink() { return this.is.ink; },
  get late() { return this.limit ? Math.max(.0195, 1.17 / this.limit) : .0195; }, // a frame longer than this, in seconds, is one the machine could not keep up with (a limit of 30 is not a slow machine)
  set(level) { this.level = LEVELS[level] ? level : this.start.quality; for (const r of lights) { const l = r.deref(); if (l) this.fit(l); } },
  // a light whose shadow follows the setting. Its map is made again at the new size; nothing is built afresh on the card but that
  light(l) { lights.push(new WeakRef(l)); /* a fire or a station that has been left takes its own away with it */ this.fit(l); return l; },
  fit(l) { const s = l.shadow, m = this.is.map; if (s.mapSize.x === m) return; s.mapSize.set(m, m); if (s.map) { s.map.dispose(); s.map = null; } shadeT = -1e9; },
  // How sharp the picture is drawn: full, and less for a while on a machine whose graphics chip cannot keep up. step() once a picture gives the dots to a screen dot to draw at from now on, or 0 for no change. dt: seconds since the last picture; work: seconds the game's own part took (the processor); level: what it is drawn at now, full: what the setting asks for
  // Down, as it always was: about half a second of pictures slower than 50 a second takes a fifth off, to hold 60. Which of the two is slow?
  //   mine: the game's own work, by itself, would have the picture come as late as it does (a screen shows it at its next step, so 18 thousandths of work is a picture every 33). Then it is the processor, fewer dots give nothing back, and none are taken
  //   A browser also makes the game wait inside its own work for a chip that is far behind, and from here that looks just the same. So after ten seconds on end of it there is one try; it has to bring the pictures a fifth quicker to stay
  // Every step down is put to the test. If the pictures of the second after it come no quicker, a second and a third step are tried (a screen shows a picture of 32 thousandths and one of 21 equally late, and only the third in time). If none helps, something else was slow (a screen that only goes at 30, another program): all of them are taken back, and none is tried for half a minute, then a minute, up to four
  // Up again one step at a time after some good seconds, or when it has turned out to be the processor. If a step up turns out too much the next wait is twice as long, up to two minutes, so it never goes up and down all the time
  sharp: {
    reset() { Object.assign(this, { slow: 0, gap: 0, work: 0, t: 0, good: 0, own: 0, wait: 10, hold: 0, off: 30, up: -99, try: null, n: 0 }); return this; },
    step(dt, work, level, full) {
      this.t += dt; this.n++; const frame = Device.limit === 30 ? 1 / 30 : 1 / 60, ease = (a, b) => a ? a + (b - a) * .05 : b; this.slow = this.slow * .95 + (dt > Device.late) * .05; this.gap = ease(this.gap, dt); this.work = ease(this.work, work);
      if (this.try) { const q = this.try; if (this.t < q.t + .3) return 0; /* the first pictures at a new size are slow by themselves */ q.sum += dt; q.n++; if (this.t < q.t + 1.3) return 0; this.try = null; this.slow = .3; this.good = this.own = 0; if (q.sum / q.n < q.gap * q.need) { this.off = 30; return 0; } if (q.left && level > .7) { this.try = { ...q, left: q.left - 1, t: this.t, sum: 0, n: 0 }; return level * .82; } this.hold = this.t + this.off; this.off = Math.min(240, this.off * 2); return q.from; }
      const mine = this.slow > .5 && Math.ceil(this.work * 1.1 / frame) * frame > this.gap * .85; this.own = mine ? this.own + dt : 0;
      if (this.slow > .8 && level > .7 && this.n > 60 && this.t > this.hold && (!mine || this.own > 10)) { if (this.t - this.up < 10) this.wait = Math.min(120, this.wait * 2); this.try = { from: level, gap: this.gap, need: mine ? .8 : .94, left: 2, t: this.t, sum: 0, n: 0 }; this.slow = .3; return level * .82; }
      this.good = this.slow < .1 || mine ? this.good + dt : 0; if (level < full && this.good > this.wait) { this.good = 0; this.up = this.t; return Math.min(full, level / .82); } return 0; }
  }.reset(),
  // is it time to draw the shadows again? On high always
  shade(now = performance.now()) { if (!this.is.gap) return true; if (now - shadeT < this.is.gap && now >= shadeT) return false; shadeT = now; return true; },
  // should this bead of spray be left out?
  thin() { const k = this.is.spray; if (k >= 1) return false; drop += k; if (drop < 1) return true; drop -= 1; return false; },
  // is this screen refresh one to sit out? A screen that is itself about as slow as the limit is never held back: waiting for the exact moment there would drop a frame now and then
  skip(now) { const gap = now - lastRaw; lastRaw = now; if (gap > 0 && gap < 100) { seen++; if (gap < 11) fast++; } if (gap > 0 && gap < 100) raw = raw ? raw + (gap - raw) * .05 : gap; if (!this.limit) return false; const want = 1000 / this.limit; if (raw > want * .9) return false; if (now < due - raw * .5) return true; due = Math.max(due + want, now - want); return false; },
  show(on) { this.meter = on; if (on && !box) { box = document.createElement('div'); box.id = 'fps'; box.setAttribute('aria-hidden', 'true'); document.body.append(box); } if (box) { box.hidden = !on; box.textContent = ''; } n = worst = 0; from = prev = 0; },
  // once for every picture drawn. ms: what the game's own part of it took
  count(now, ms) { if (!this.meter) return; if (!prev) { from = prev = now; return; } worst = Math.max(worst, now - prev); prev = now; n++; const t = now - from; if (t < 500) return; this.read = { fps: n * 1000 / t, ms: t / n, worst, work: ms }; box.textContent = `${Math.round(this.read.fps)} fps ${this.read.ms.toFixed(1)} ms\nslowest ${Math.round(worst)} ms`; n = worst = 0; from = now; }
};
}
