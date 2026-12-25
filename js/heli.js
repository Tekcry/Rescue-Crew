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
    this.src = []; this.p = null; this.ready = data ? this.load(data) : Promise.resolve();
  }
  async load(D) {
    const b = {}; await Promise.all(Object.keys(D.audio).map(async k => { b[k] = await this.x.decodeAudioData(Uint8Array.from(atob(D.audio[k]), c => c.charCodeAt(0)).buffer); })); const t = this.x.currentTime + .05;
    for (const k in b) { const s = this.x.createBufferSource(); s.buffer = b[k]; s.loop = true; s.loopStart = D.lead; s.loopEnd = D.lead + D.len[k]; s.connect(this.g[k]); if (k === 'chop') s.connect(this.slapIn); s.start(t, D.lead); this.src.push(s); }
  }
  // rotor 0-1, load 0-1.5 (1 is a steady hover), bank and drop 0-1, speed 0-1, far 0-1
  set(rotor, load, bank, drop, speed, far, live, at = this.x.currentTime) {
    const s = (p, v, T = .12) => p.setTargetAtTime(v, at, T), r = Math.max(0, rotor), w = Math.min(1, bank + drop);
    for (const q of this.src) s(q.playbackRate, (.3 + .7 * r) * (.965 + .035 * load), .25);
    s(this.vol.gain, .47 * live * Math.min(1, r * 1.4) * (1 - far * .28), .15); s(this.g.thump.gain, .95 + .6 * load + .5 * speed + .4 * w); s(this.g.chop.gain, .5 + .35 * load + .25 * w); s(this.g.air.gain, (.28 + .3 * load + .35 * speed) * (1 - far * .5)); s(this.tone.frequency, 3200 + 3800 * speed + 1500 * load - 2400 * far); s(this.slap.gain, w * w * 1.1 + speed * .16);
    for (const n of this.whine) { s(n.o.frequency, (900 + 620 * r + 170 * load) * n.k, .5); s(n.g.gain, .006 * n.v * r * (1 - far * .7)); }
  }
  fly(sim, live) {
    const h = sim.heli, up = 1 - 2 * (h.q.x * h.q.x + h.q.z * h.q.z), c = (v, a, b) => Math.min(b, Math.max(a, v)), sp = c(h.v.length() / 24, 0, 1), f = sim.swimmer.f.c, gap = sim.swimmer.mode === 'sill' ? 0 : f.distanceTo(h.pos);
    this.set(sim.rotor, c(sim.thrust / 9.81, 0, 1.6), c((1 - up) * 4.5, 0, 1), c(-h.v.y / 6 - sp * .4, 0, 1), sp, c((gap - 15) / 60, 0, 1), live);
  }
};

// The lifeboat's twin diesels: a slow knocking beat under a rough drone, with the wash along the hull. Kept low, under the voices.
globalThis.Diesel = class {
  constructor(x, out, nb) {
    this.x = x; const G = v => { const g = x.createGain(); g.gain.value = v; return g; }, F = (type, f, q = .7) => { const n = x.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }; this.vol = G(0); this.vol.connect(out);
    const drive = x.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 2.6); drive.curve = c; this.low = F('lowpass', 260, .8); const am = G(.6); drive.connect(this.low).connect(am).connect(this.vol);
    this.osc = [1, 1.013, .5].map((k, i) => { const o = x.createOscillator(), g = G(i === 2 ? .5 : .32); o.type = i === 2 ? 'square' : 'sawtooth'; o.connect(g).connect(drive); o.start(); return { o, k }; }); this.knock = x.createOscillator(); this.knock.type = 'triangle'; const kg = G(.42); this.knock.connect(kg).connect(am.gain); this.knock.start();
    const noise = f => { const s = x.createBufferSource(); s.buffer = nb; s.loop = true; const g = G(0); s.connect(f).connect(g).connect(this.vol); s.start(); return g.gain; }; this.puff = noise(F('bandpass', 190, .9)); this.wash = noise(F('bandpass', 720, .5));
  }
  run(sim, live) { const at = this.x.currentTime, s = (p, v, T = .15) => p.setTargetAtTime(v, at, T), on = sim.boatmode && sim.engine > .05 ? sim.engine : 0, gas = Math.min(1, sim.gas || 0), sp = Math.min(1, Math.abs(sim.speed || 0) / 13), f = 34 + 38 * gas + 16 * sp; for (const { o, k } of this.osc) s(o.frequency, f * k, .35); s(this.knock.frequency, f / 4, .35); s(this.low.frequency, 210 + 330 * gas); s(this.puff, .5 + .7 * gas); s(this.wash, .06 + .75 * sp); s(this.vol.gain, on * live * (.26 + .2 * gas)); }
};
