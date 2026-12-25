// The score: original music, played live by the browser and built up in layers as the rescue unfolds.
// It is mixed under conversation: quiet, with the middle of the voice range scooped out.
// It follows the crew's own actions only. It never reacts to waves or grip, so it gives nothing away.
{
const BPM = 104, S16 = 60 / BPM / 4, hz = n => 440 * 2 ** ((n - 69) / 12), LEVEL = { low: .3, medium: .55, off: 0 };
// Eight bars in D minor: bass note, then chord
const BARS = [[38, [62, 65, 69]], [38, [62, 65, 69]], [34, [62, 65, 70]], [34, [62, 65, 70]], [31, [62, 67, 70]], [31, [62, 67, 70]], [33, [62, 64, 69]], [33, [61, 64, 69]]];
const LEAD = [[0, 62, 10], [10, 65, 6], [16, 64, 14], [32, 65, 6], [38, 67, 6], [44, 70, 4], [48, 69, 14], [64, 70, 6], [70, 69, 6], [76, 67, 4], [80, 65, 8], [88, 67, 8], [96, 69, 16], [112, 73, 14]]; // step, note, length
const RUN = [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 3, 0, 2, 1, 2];
class Score {
  constructor(x, out) {
    this.x = x; this.step = 0; this.next = 0; this.want = 0; this.level = 0; this.done = false;
    const g = (v, to) => { const n = x.createGain(); n.gain.value = v; n.connect(to); return n; }, f = (type, fr, q, gain, to) => { const n = x.createBiquadFilter(); n.type = type; n.frequency.value = fr; n.Q.value = q; n.gain.value = gain; n.connect(to); return n; };
    this.vol = g(.3, out); this.fade = g(1, this.vol); const c = x.createDynamicsCompressor(); c.threshold.value = -20; c.ratio.value = 5; c.attack.value = .01; c.release.value = .25; c.connect(this.fade);
    this.bus = f('peaking', 1700, .6, -6, f('highshelf', 5000, .7, -4, c)); // room for voices
    const len = x.sampleRate * 1.9 | 0, b = x.createBuffer(2, len, x.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < len; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * (1 - i / len) ** 2.6; } }
    const v = x.createConvolver(); v.buffer = b; v.connect(g(.55, this.bus)); this.room = v;
    const nb = this.noise = x.createBuffer(1, x.sampleRate, x.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  volume(k) { this.vol.gain.setTargetAtTime(LEVEL[k] ?? .3, this.x.currentTime, .15); }
  // One note: a few detuned oscillators through a filter that opens and closes
  tone(t, n, len, { type = 'sawtooth', vol = .1, cut = 900, open = 1, a = .01, r = .1, wide = 6, wet = .3, voices = 2, q = .8 }) {
    const x = this.x, f = x.createBiquadFilter(), g = x.createGain(), end = t + len + r; f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(cut * open, t); f.frequency.linearRampToValueAtTime(cut, t + Math.max(a, .06)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, Math.max(t + a, t + len)); g.gain.linearRampToValueAtTime(0, end);
    for (let i = 0; i < voices; i++) { const o = x.createOscillator(); o.type = type; o.frequency.value = hz(n); o.detune.value = (i - (voices - 1) / 2) * wide; o.connect(f); o.start(t); o.stop(end + .02); } f.connect(g); g.connect(this.bus); if (wet) { const w = x.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.room); }
  }
  hit(t, vol, low = 46, top = 120, len = .5) { const x = this.x, o = x.createOscillator(), g = x.createGain(); o.frequency.setValueAtTime(top, t); o.frequency.exponentialRampToValueAtTime(low, t + .09); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(this.bus); g.connect(this.room); o.start(t); o.stop(t + len); this.air(t, vol * .35, 'lowpass', 500, .09); }
  air(t, vol, type, fr, len) { const x = this.x, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = fr; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f); f.connect(g); g.connect(this.bus); s.start(t, Math.random() * .5, len + .02); }
  // 0 menu, 1 flying out, 2 swimmer on the cable, 3 carrying someone, 4 the last person
  play(s, t, lv) {
    const bar = Math.floor(s / 16) % 8, i = s % 16, [bass, ch] = BARS[bar], whole = S16 * 16;
    if (i === 0) {
      this.tone(t, bass, whole, { vol: .06 + lv * .012, cut: 200, a: .5, r: .8, wide: 9, voices: 2, wet: .15 }); // drone
      if (bar % 2 === 0 && lv < 3) ch.slice(0, 2).forEach(n => this.tone(t, n - 12, whole * 1.8, { vol: .04, cut: 560, a: 1.6, r: 1.6, wide: 14, wet: .7 }));
      if (bar % 4 === 0) this.tone(t + S16 * 6, 86, .05, { type: 'sine', vol: .035, cut: 4000, a: .004, r: 1.8, voices: 1, wet: 1 }); // a lone distant ping
      if (lv >= 3) ch.forEach(n => this.tone(t, n - 12, whole * .94, { vol: .075, cut: 950, open: .4, a: .28, r: .35, wide: 12, wet: .45 })); // horns under the tune
      if (lv >= 4) ch.forEach(n => this.tone(t, n, whole * .96, { vol: .04, cut: 1100, a: .45, r: .6, wide: 18, wet: 1 })); // choir
    }
    if (lv >= 1 && (lv >= 2 ? i % 2 === 0 : i % 4 === 0)) this.tone(t, bass + (i === 14 && lv >= 2 ? 12 : 0), S16 * .9, { vol: (i % 8 === 0 ? .12 : .08) * (.7 + lv * .13), cut: 340, open: 2.6, r: .05, wide: 5, wet: .05 }); // pulse
    if (lv >= 1 && i % 2 === 0) this.air(t, i % 4 === 0 ? .02 : .011, 'highpass', 7500, .035); if (lv >= 2 && i % 4 === 3) this.air(t, .012, 'highpass', 8500, .03); // clockwork
    if (lv >= 2) { const n = RUN[i], note = n === 3 ? ch[0] + 12 : ch[n]; this.tone(t, note, S16 * .5, { vol: (i % 4 === 0 ? .1 : .062) * (lv >= 3 ? 1.15 : .75), cut: 1200 + lv * 220, open: 1.8, a: .006, r: .06, wide: 9, wet: .25 }); } // strings
    if (lv === 1 && i === 0 && bar % 2 === 0) this.hit(t, .16); if (lv >= 2) { if (i === 0 || i === 6) this.hit(t, (i ? .16 : .24) * (lv - 1) ** .4); if (lv >= 3 && (i === 10 || i === 12)) this.hit(t, .15, 58, 140, .35); if (lv >= 3 && bar % 4 === 3 && i >= 12) this.hit(t, .09 + (i - 12) * .025, 66, 170, .25); } // drums
    if (lv >= 3) for (const [at, n, l] of LEAD) if (at === s % 128) { this.tone(t, n - 12, S16 * l, { vol: .15, cut: 1250, open: .45, a: .07, r: .25, wide: 10, wet: .5 }); if (lv >= 4) this.tone(t, n, S16 * l, { vol: .075, cut: 1700, a: .1, r: .3, wide: 14, wet: .7 }); } // the tune
  }
  run(until) { const x = this.x; if (this.next < x.currentTime) this.next = x.currentTime + .06; while (this.next < until) { if (this.step % 16 === 0) { if (this.level < 3 && this.want >= 3) this.step = 0; this.level = this.want; } if (!this.done) this.play(this.step, this.next, this.level); this.step++; this.next += S16; } }
  follow(mode, paused, s) {
    if (this.x.state !== 'running') return; const left = s.people.filter(d => d.state === 'water' || d.state === 'hull' || d.state === 'carried').length;
    if (mode === 'play') { if (this.done) { this.done = false; this.step = 0; } this.want = s.over ? 1 : left === 1 && (s.carry || s.swimmer.mode !== 'sill') ? 4 : s.carry ? 3 : s.swimmer.mode !== 'sill' ? 2 : left ? 1 : 3; } else if (mode === 'title') { this.done = false; this.want = 0; }
    this.fade.gain.setTargetAtTime(paused ? .35 : mode === 'title' ? .7 : 1, this.x.currentTime, .4); this.run(this.x.currentTime + .18);
  }
  finish(won) { if (this.x.state === 'closed') return; const t = Math.max(this.next, this.x.currentTime + .05); this.done = true; this.want = 0; this.hit(t, .24); const l = won ? [38, 50, 57, 62, 66, 69] : [26, 38, 41]; l.forEach((n, i) => this.tone(t, n, won ? 3.2 : 2.4, { vol: i ? .055 : .14, cut: won ? 800 : 260, a: .12, r: 2.4, wide: 12, voices: 3, wet: .8 })); }
}
globalThis.Score = Score; Score.S16 = S16;
}
