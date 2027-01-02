// Every sound but the score and the helicopter, all cut from real recordings (js/sound-data.js, made by tools/sounds.py).
// A cue is a handful of recordings laid over each other: [which, how loud, how fast it plays, after how long, nothing above this many hertz].
(function () {
const R = Math.random, SAME = { hum: 'motor' } /* a loop that is another's recording under a name of its own: the station's fans are the winch motor, slowed and dulled. Never the truck's engine: that is heard as the fire truck */, CUES = {
  // hands, ropes and gear
  cloth: [['cloth', .4]], grab: [['cloth', .55], ['body', .22, 1.2]], aboard: [['cloth', .5], ['ring', .16, .8, .12, 3000]], slip: [['strap', .6, 1.3], ['cloth', .5, .8, .1]], strop: [['strap', .55]], clip: [['clip', .55]], strap: [['strap', .4]], hold: [['cloth', .3, 1.3]], climb: [['cloth', .35], ['ring', .1, 1.3, .1, 3500]], back: [['cloth', .4], ['step', .4, 1, .2]],
  pass: [['ring', .16, 2.4], ['ring', .14, 2.9, .17], ['ring', .16, 2.4, .34]],
sob: [['suck', .3, 1.7], ['suck', .22, 2, .22], ['suck', .25, 1.5, .5]], bang: [['steel', .3, .7], ['steel', .26, .7, .24], ['steel', .3, .7, .48], ['body', .16, 1.2, .9]],
  saw: [['strap', .3, 1.9], ['cloth', .2, 1.6, .06]], pry: [['creak', .5, 1.2], ['steel', .22, 1.4, .08]], forced: [['latch', .6, .8], ['steel', .45, .9, .05], ['sheet', .3, 1, .1]], chop: [['plank', .6, .8], ['timber', .3, 1.2, .03]], through: [['timber', .6, .9], ['split', .5, 1], ['rubble', .25, 1.3, .1]], surface: [['splash', .5, 1.1], ['air', .35, 1.2, .1], ['cough', .35, 1, .5]], tapHull: [['steel', .2, 1.5], ['steel', .18, 1.5, .28], ['steel', .2, 1.5, .56]], tapRoof: [['plank', .26, .9], ['plank', .22, .9, .3], ['plank', .26, .9, .6]], cutfree: [['split', .4, 1.7], ['strap', .5, 1.5]],
  line: [['strap', .4, 1.4], ['puff', .2, .7]], part: [['split', .55, 1.5], ['strap', .5, 1.6]], dry: [['puff', .25, .6], ['clip', .15, 1.4]], shot: [['boom', .3, 2.2, 0, 3500], ['puff', .4, .8], ['air', .2, 1.4, .04]], pop: [['boom', .22, 1.5, 0, 1800]], hiss: [['air', .22, 1.1]],
  mark: [['ring', .13, 1.9, 0, 3800], ['ring', .07, 2.9, .09, 5000]], spot: [['clip', .13, 1.5, 0, 5000], ['ring', .06, 2.4, .05, 4500]], // somebody points something out; the camera has found someone
  // water
  plunge: [['splash', .75, .8], ['wave', .35, 1.5], ['deep', .5, .8]], splash: [['splash', .4]], ring: [['splash', .22, 1.1, .5], ['cloth', .3]], wave: [['wave', .8, .8], ['splash', .35, .5], ['deep', .35, .55]], strike: [['wave', 1, .9], ['splash', .7, .5], ['deep', .9, .6], ['steel', .3, .5, .03, 900]], burst: [['wave', 1, .55], ['splash', .6, .4, .2], ['boom', .4, .6, 0, 300]],
  // steel
  bang: [['steel', .5, .5, 0, 2500], ['sheet', .22, .55, .03, 3500], ['deep', .5, .6]], lash: [['ring', .4, 1.6], ['clip', .4, 1.5], ['strap', .4, 1.4]], lurch: [['groan', .55, .3, 0, 1200], ['steel', .4, .36, .25, 900], ['boom', .3, .45, 0, 220]], strain: [['groan', .6, .24, 0, 1000]], plate: [['sheet', .5, .7], ['steel', .3, .7, .1, 2500]],
  hull: [['sheet', .4, .8, 0, 3000], ['body', .5, .8]], crash: [['boom', .7, .9], ['sheet', .7, .7], ['steel', .6, .5, .05], ['splash', .8, .6, .15], ['rubble', .5, .6, .1]], fall: [['boom', .6, .5, 0, 400], ['groan', .6, .35, 0, 1600], ['steel', .5, .38, .2, 1500], ['sheet', .4, .45, .45], ['rubble', .5, .45, .3], ['steel', .4, .45, .9, 1500]],
  blast: [['boom', 1, .8], ['boom', .7, .5, .04, 500], ['rubble', .45, .7, .3], ['sheet', .25, .7, .55, 5000]],
  // a rig coming down: rivets letting go, tons of steel landing on steel, burning steel going under, and the sea closing over something huge
  rivet: [['steel', .4, 1.7], ['ring', .22, .8, .02, 3500]], smashdown: [['boom', .75, .55, 0, 500], ['steel', .7, .4, .02, 2200], ['sheet', .5, .5, .06], ['deep', .6, .5], ['rubble', .4, .5, .25], ['groan', .4, .4, .3, 1400]], quench: [['air', .3, .7], ['puff', .25, .6]], deepwave: [['boom', .5, .35, .1, 260], ['wave', .8, .4, .3], ['wave', .5, .55, 1.1]],
  // people
  knock: [['body', .6, .9], ['deep', .5], ['cloth', .4, 1, .05]], thud: [['body', .5, .8], ['deep', .5, .8]], drop: [['body', .8, .7], ['deep', .9, .6], ['timber', .3, .7, .05], ['cloth', .4]], limp: [['body', .4, .85], ['cloth', .5, .8]], sigh: [['out', .3, .8, 0, 900]], cough: [['cough', .5]], choke: [['cough', .6], ['suck', .4, 1.3, .55], ['cough', .4, 1.1, 1]], gulp: [['suck', .5, .42, 0, 480], ['splash', .2, .45, .12, 420], ['suck', .35, .55, .3, 380]], bark: [['bark', .5]],
  // the building
  tap: [['plank', .4, 1.1]], tapWeak: [['plank', .45, .8], ['creak', .3, .8, .05]], tapLast: [['plank', .5, .65], ['creak', .45, .6, .04], ['split', .15, .8, .1]], glass: [['glass', .7], ['glass', .3, 1.2, .18]], chop: [['plank', .7, .85], ['split', .55], ['deep', .3, 1.2]], swish: [['puff', .16, .5, 0, 1800], ['cloth', .2, 1.2]], give: [['split', .8, .8], ['timber', .6, .8, .08], ['plank', .5, .6]],
  open: [['open', .4]], close: [['close', .45], ['slam', .2, .9, .05, 2500]], locked: [['latch', .45], ['plank', .25, 1.1, .05]], unlock: [['latch', .5, .8], ['split', .4]], creak: [['creak', .55]], moan: [['groan', .4, .42, 0, 1600], ['creak', .4, .5, .3], ['split', .3, .6, .7]], plaster: [['grit', .3]], bits: [['rubble', .4, .9]],
  cave: [['timber', .8, .7], ['rubble', .8, .7, .08], ['boom', .5, .5, 0, 350], ['split', .6, .7], ['rubble', .5, .55, .4], ['grit', .3, .9, .9]], topple: [['rubble', .8, .65], ['timber', .5, .7, .1], ['deep', .7, .5, .15], ['grit', .4, .8, .7]],
  flash: [['boom', .7, .45, 0, 500], ['suck', .3, 1.2], ['air', .4, .45, .1, 1600]], gasp: [['suck', .6, .8]], backdraft: [['boom', 1, .6], ['boom', 1, .42, .03, 400], ['glass', .5, .8, .08], ['rubble', .8, .6, .2], ['timber', .6, .7, .35], ['grit', .4, .8, 1.1]],
  // the crew's kit
  couple: [['clip', .5, .8], ['latch', .5, .9, .16], ['air', .12, 1.3, .3]], bottle: [['tool', .4], ['air', .3, 1.3, .1]], take: [['strap', .35, 1.2], ['tool', .2]], twist: [['tool', .35, 1.1]], lift: [['cloth', .55, .85], ['strap', .3, .9, .15]], down: [['body', .35], ['cloth', .4]], steam: [['air', .16, .9]]
};
class Sounds {
  constructor(x, out, D = globalThis.SOUND_DATA) {
    this.x = x; this.D = D; this.loops = {}; this.last = {}; this.n = 0; const v = this.bus = x.createBiquadFilter(); v.type = 'peaking'; v.frequency.value = 1700; v.Q.value = .6; v.gain.value = -4; // leaves room to talk
    const c = x.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; c.attack.value = .004; c.release.value = .18; v.connect(c).connect(out); this.ready = new Promise(ok => { const go = () => { if (this.D = globalThis.SOUND_DATA) ok(this.load()); else setTimeout(go, 200); }; go(); }); // the file arrives on its own time
  }
  async load() {
    const raw = (s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; })(atob(this.D.audio)) /* a plain loop: Uint8Array.from with a function for every byte took thirty times as long, a third of a second of the first Play */; let y = this.x; try { y = new (window.OfflineAudioContext || webkitOfflineAudioContext)(1, 1, 32000); } catch {} // half the memory of the full rate
    const b = await new Promise((ok, no) => { const p = y.decodeAudioData(raw, ok, no); p && p.catch && p.catch(no); }), d = b.getChannelData(0); let i = 0, m = 0; for (let k = 0; k < b.sampleRate * .28; k++) if (Math.abs(d[k]) > m) { m = Math.abs(d[k]); i = k; } this.off = i / b.sampleRate - this.D.mark; this.b = b; this.D = { ...this.D, audio: null }; for (const k in this.loops) this.spin(k);
  }
  // One recording. g loudness, r speed, wait seconds, lp muffles it
  one(k, g, r = 1, wait = 0, lp = 0) {
    const l = this.D.shots[k], x = this.x; if (!this.b || !l || g < .008 || this.n > 30) return; let i = Math.floor(R() * l.length); if (l.length > 1 && i === this.last[k]) i = (i + 1) % l.length; this.last[k] = i; const [at, len] = l[i], s = x.createBufferSource(), v = x.createGain(), t = x.currentTime + wait; let o = s; s.buffer = this.b; s.playbackRate.value = r * (.95 + R() * .1); v.gain.value = Math.min(1.6, g * (.88 + R() * .24));
    if (lp) { const f = x.createBiquadFilter(); f.frequency.value = lp; o = o.connect(f); } o.connect(v).connect(this.bus); s.start(t, at + this.off, len); this.n++; s.onended = () => { this.n--; v.disconnect(); };
  }
  cue(name, g = 1, far = 0) { // far 0-1: distance takes the edge off as well as the loudness
    const c = CUES[name]; if (!c || !this.b || !(g >= .02)) return; const t = this.x.currentTime, was = this.last[name] || -1; if (t - was < .035) return; this.last[name] = t; const cut = far > .15 ? 9000 * Math.pow(1 - Math.min(far, .95), 2) + 260 : 0; for (const [k, v, r, w, lp] of c) this.one(k, v * g, r, w, cut ? Math.min(cut, lp || 2e4) : lp);
  }
  thunder(k) { this.one('thunder', .35 + .75 * k, .72 + .3 * k, 0, k > .75 ? 0 : 300 + 1800 * k); if (k > .75) this.one('boom', .5 * k, .8); }
  // A recording that never ends: turn it up, down, faster or duller
  loop(k) { if (!this.loops[k]) { const x = this.x, v = x.createGain(), f = x.createBiquadFilter(); v.gain.value = 0; f.frequency.value = 16000; f.connect(v).connect(this.bus); this.loops[k] = { v, f, g: 0, r: 1 }; if (this.b) this.spin(k); } return this.loops[k]; }
  spin(k) { const L = this.loops[k], [at, len] = this.D.loops[SAME[k] || k], s = L.s = this.x.createBufferSource(); s.buffer = this.b; s.loop = true; s.loopStart = at + this.off; s.loopEnd = at + len + this.off; s.playbackRate.value = L.r; s.connect(L.f); s.start(0, at + this.off + R() * len * .9); }
  set(k, g, r = 1, lp = 16000, T = .1) { const L = this.loop(k), t = this.x.currentTime; if (Math.abs(L.g - g) > .0005) { L.g = g; L.v.gain.setTargetAtTime(g, t, T); } if (Math.abs(L.r - r) > .003) { L.r = r; if (L.s) L.s.playbackRate.setTargetAtTime(r, t, T); } if (L.lp !== lp) { L.lp = lp; L.f.frequency.setTargetAtTime(lp, t, T); } }
  hush(keep = '') { for (const k in this.loops) if (!keep.includes(k)) this.set(k, 0); }
  // Boots: a sound each time a foot comes down
  steps(l, dry, wade) { for (const d of l) { if (!d.step || !d.g) continue; const w = d.f.hip, v = d.tread || (d.tread = { x: w.x, z: w.z, on: [true, true], t: 0 }), t = this.x.currentTime; d.step.forEach((k, i) => { if (k.on && !v.on[i] && t - v.t > .16) { const go = Math.min(1, Math.hypot(w.x - v.x, w.z - v.z) / 1.1); v.x = w.x; v.z = w.z; v.t = t; const h = wade(d); if (h > .3) this.one('splash', .22 * go, .8 + R() * .3); else { if (h > .004) this.one('wet', .32 * go, 1); this.one(dry(d), .34 * go, .9); this.one('body', .1 * go, 1.3); if (dry(d) === 'step' && d.g.half) this.one('ring', .05 * go, .7, 0, 2200); } } v.on[i] = k.on; }); } }
}
Object.assign(globalThis, { Sounds, CUES });
})();
