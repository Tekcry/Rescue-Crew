// The helicopter you hear: three layers of real recordings locked to the same blade beat, driven by how it is flown.
// thump is the deep pressure of each blade, chop is the blade itself, air is the turbine and downwash.
globalThis.Rotor = class {
  constructor(x, out, data = globalThis.HELI_DATA) {
    this.x = x; const G = v => { const g = x.createGain(); g.gain.value = v; return g; }, F = (type, f, q = .7, gain = 0) => { const n = x.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; return n; };
    const bus = G(1), voice = F('peaking', 1900, .6, -9), mid = G(.8), comp = x.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = .012; comp.release.value = .16;
    // the sides carry a slightly late copy, which puts the machine all around you while the deep beat stays in the middle
    const merge = x.createChannelMerger(2), late = [.009, .017].map((d, i) => { const n = x.createDelay(.05); n.delayTime.value = d; const h = F('highpass', 140), g = G(.5); bus.connect(h).connect(n).connect(g).connect(merge, 0, i); return n; }); void late; bus.connect(mid); mid.connect(merge, 0, 0); mid.connect(merge, 0, 1);
    const deep = F('lowshelf', 95, .7, 4), body = F('peaking', 210, .8, 2.5); this.vol = G(0); merge.connect(voice).connect(deep).connect(body).connect(comp).connect(this.vol).connect(out);
    this.g = { thump: G(0), chop: G(0), air: G(0) }; this.tone = F('lowpass', 5000); this.g.thump.connect(bus); this.g.chop.connect(bus); this.g.air.connect(this.tone).connect(bus);
    // blade slap: the chop driven hard, heard when banking, braking or dropping into its own wash
    const drive = x.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) { const v = i / 128 - 1; c[i] = Math.sign(v) * Math.max(0, Math.tanh(Math.abs(v) * 5) - .55) * 1.6; } drive.curve = c; this.slapIn = G(1.5); this.slap = G(0); this.slapIn.connect(drive).connect(F('bandpass', 620, .8)).connect(this.slap).connect(bus);
    // turbine: a thin whine that climbs with power
    this.whine = [1, 2.02].map((k, i) => { const o = x.createOscillator(), g = G(0); o.type = 'sine'; o.connect(g).connect(bus); o.start(); return { o, g, k, v: i ? .5 : 1 }; });
    // the overweight caution from the panel: two soft notes, falling, like the chime in an airliner cabin. Quiet enough to talk over
    this.bell = G(0); this.bell.connect(out); this.bellAt = 0; this.bellOn = 0;
    this.src = []; this.p = null; this.ready = data ? this.load(data) : Promise.resolve();
  }
  async load(D) {
    const b = {}; await Promise.all(Object.keys(D.audio).map(async k => { b[k] = await this.x.decodeAudioData((s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; })(atob(D.audio[k])) /* a plain loop: Uint8Array.from with a function for every byte took thirty times as long, a third of a second of the first Play */); })); const t = this.x.currentTime + .05;
    for (const k in b) { const s = this.x.createBufferSource(); s.buffer = b[k]; s.loop = true; s.loopStart = D.lead; s.loopEnd = D.lead + D.len[k]; s.connect(this.g[k]); if (k === 'chop') s.connect(this.slapIn); s.start(t, D.lead); this.src.push(s); }
  }
  // rotor 0-1, load 0-1.5 (1 is a steady hover), bank and drop 0-1, speed 0-1, far 0-1
  set(rotor, load, bank, drop, speed, far, live, at = this.x.currentTime) {
    const s = (p, v, T = .12) => p.setTargetAtTime(v, at, T), r = Math.max(0, rotor), w = Math.min(1, bank + drop);
    for (const q of this.src) s(q.playbackRate, (.3 + .7 * r) * (.965 + .035 * load), .25);
    s(this.vol.gain, .47 * live * Math.min(1, r * 1.4) * (1 - far * .28), .15); s(this.g.thump.gain, .95 + .6 * load + .5 * speed + .4 * w); s(this.g.chop.gain, .5 + .35 * load + .25 * w); s(this.g.air.gain, (.28 + .3 * load + .35 * speed) * (1 - far * .5)); s(this.tone.frequency, 3200 + 3800 * speed + 1500 * load - 2400 * far); s(this.slap.gain, w * w * 1.1 + speed * .16);
    for (const n of this.whine) { s(n.o.frequency, (900 + 620 * r + 170 * load) * n.k, .5); s(n.g.gain, .006 * n.v * r * (1 - far * .7)); }
  }
  // level 0 nothing, 1 one over the rated load (a chime every two and a half seconds), 2 two over (twice as often). It stops the moment the load is back within limits
  caution(level, at = this.x.currentTime) {
    const x = this.x; if (!level) { if (this.bellOn) { this.bellOn = 0; this.bell.gain.cancelScheduledValues(at); this.bell.gain.setTargetAtTime(0, at, .015); } this.bellAt = 0; return 0; }
    if (!this.bellOn) { this.bellOn = 1; this.bell.gain.cancelScheduledValues(at); this.bell.gain.setTargetAtTime(1, at, .01); } if (at < this.bellAt) return 0; this.bellAt = at + (level > 1 ? 1.25 : 2.5);
    [[784, 0], [587, .2]].forEach(([f, w]) => { const t = at + w; for (const [k, v] of [[1, .05], [2, .008]]) { const o = x.createOscillator(), g = x.createGain(); o.type = 'sine'; o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(v * .01, t + .55); o.connect(g).connect(this.bell); o.start(t); o.stop(t + .6); o.onended = () => g.disconnect(); } }); return 1;
  }
  fly(sim, live) {
    const h = sim.heli, up = 1 - 2 * (h.q.x * h.q.x + h.q.z * h.q.z), c = (v, a, b) => Math.min(b, Math.max(a, v)), sp = c(h.v.length() / 24, 0, 1), f = sim.swimmer.f.c, gap = sim.seated(sim.swimmer) ? 0 : f.distanceTo(h.pos);
    this.set(sim.rotor, c(sim.thrust / 9.81, 0, 1.6), c((1 - up) * 4.5, 0, 1), c(-h.v.y / 6 - sp * .4, 0, 1), sp, c((gap - 15) / 60, 0, 1), live);
  }
};
// The rescue boat's outboard: a small four-stroke, burbling at idle and rising to a steady drone. Made from two detuned saws through a low filter, with the exhaust chopped up at the firing rate and a hiss of water behind it
globalThis.Outboard = class {
  constructor(x, out) {
    this.x = x; const G = v => { const g = x.createGain(); g.gain.value = v; return g; }, F = (t, f, q = .7) => { const n = x.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n; }; this.vol = G(0); this.vol.connect(out);
    this.low = F('lowpass', 300, .9); const beat = G(.62), body = F('peaking', 150, .9); body.gain.value = 5; this.low.connect(body).connect(beat).connect(this.vol); this.osc = [[1, .5], [1.507, .3], [.5, .45]].map(([k, v]) => { const o = x.createOscillator(), g = G(v * .5); o.type = 'sawtooth'; o.connect(g).connect(this.low); o.start(); return { o, k }; }); this.lfo = x.createOscillator(); this.lfo.type = 'triangle'; const depth = this.depth = G(.35); this.lfo.connect(depth).connect(beat.gain); this.lfo.start();
    const n = x.sampleRate, b = x.createBuffer(1, n * 2, n), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * .7 + (Math.random() * 2 - 1) * .3; d[i] = v * Math.min(1, i / 2000, (d.length - i) / 2000); } const s = x.createBufferSource(); s.buffer = b; s.loop = true; this.wash = G(0); s.connect(F('bandpass', 900, .5)).connect(this.wash).connect(this.vol); s.start(); this.rev = 0;
  }
  // The engine only runs with someone at the wheel. Quiet enough to talk over
  run(sim, live, at = this.x.currentTime) {
    const r = sim.rib, on = live && r && r.helm ? 1 : 0, s = (p, v, T = .1) => p.setTargetAtTime(v, at, T); if (!r) { s(this.vol.gain, 0); return; } const thr = Math.abs(r.thr), sp = Math.min(1, Math.abs(r.speed) / 11); this.rev += ((on ? .16 + .5 * thr + .34 * sp * (r.thr > 0 ? 1 : .3) : 0) - this.rev) * .12; let far = 200; for (const d of sim.swimmers) if (d.own.crewed) far = Math.min(far, d.f.c.distanceTo(r.pos)); far = Math.min(far, sim.heli.pos.distanceTo(r.pos) * 1.2); const near = Math.max(0, 1 - far / 90), f = 34 + 92 * this.rev;
    for (const o of this.osc) s(o.o.frequency, f * o.k, .08); s(this.lfo.frequency, f / 4, .08); s(this.depth.gain, .36 - .24 * this.rev, .1); s(this.low.frequency, 190 + 620 * this.rev, .1); s(this.wash.gain, sp * .5, .15); s(this.vol.gain, on * near * near * (.045 + .075 * this.rev), .15);
  }
};
// A live wire: the soft, slightly ragged buzz of a transformer, only heard close by, and now and then a longer bzzt as it arcs. All of it is low and rounded off: nothing sharp, nothing that beeps.
// The buzz is breathy noise let through a hundred times a second, as mains current does it, over a quiet hum: no bare tones
globalThis.Arc = class {
  constructor(x, out) {
    this.x = x; this.next = this.jolt = 0; const r = x.sampleRate, n = r * 3, b = this.b = x.createBuffer(1, n, r), d = b.getChannelData(0); let lo = 0, wob = 0, to = 0;
    for (let i = 0; i < n; i++) { const t = i / r; if (i % 900 === 0) to = Math.random(); wob += (to - wob) * .0012; lo += (Math.random() * 2 - 1 - lo) * .16; const h = Math.abs(Math.sin(Math.PI * 50 * t)), gate = h * h * h; d[i] = (lo * gate * 1.5 + .16 * Math.sin(Math.PI * 200 * t) + .07 * Math.sin(Math.PI * 400 * t)) * (.55 + .45 * wob); }
    const m = r * .05 | 0; for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[n - m + i] * (1 - k); } this.end = 3 - .05; // the end runs into the start without a click
    const f = this.f = x.createBiquadFilter(), g = this.g = x.createGain(), s = x.createBufferSource(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = .3; f.connect(out); g.gain.value = 0; s.buffer = b; s.loop = true; s.loopEnd = this.end; s.connect(g).connect(f); s.start();
  }
  hum(near) { this.g.gain.setTargetAtTime(near * near * .1, this.x.currentTime, .25); }
  // it arcs every second or so, but is only heard doing it every six to eleven; hit marks a jolt someone felt, which always sounds
  crackle(v, far, hit) {
    const x = this.x, t = x.currentTime; if (v < .05 || (hit ? t < this.jolt : t < this.next)) return; if (hit) this.jolt = t + 1.2; this.next = t + 6 + Math.random() * 5;
    const s = x.createBufferSource(), g = x.createGain(), len = hit ? .35 : .45 + Math.random() * .4, top = v * (hit ? .28 : .21) * (1 - .5 * Math.min(1, far)); s.buffer = this.b; s.playbackRate.value = .97 + Math.random() * .06;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top, t + .05); g.gain.linearRampToValueAtTime(top * .45, t + len * .45); g.gain.linearRampToValueAtTime(top * .8, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len + .18); s.connect(g).connect(this.f); s.start(t, Math.random() * 2); s.stop(t + len + .25);
  }
};
