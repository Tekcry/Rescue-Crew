// The score: an original encounter theme, played live by the browser and built up in layers as the rescue unfolds.
// Fast, driving and uneasy, but mixed under conversation with the middle of the voice range scooped out.
// It follows the crew's own actions only. It never reacts to waves or grip, so it gives nothing away.
{
const BPM = 146, S16 = 60 / BPM / 4, hz = n => 440 * 2 ** ((n - 69) / 12), LEVEL = { low: .34, medium: .62, off: 0 }, _ = null;
// Eight bars in E minor that keep leaning on the notes next door: bass, then chord
const BARS = [[40, [64, 67, 71]], [40, [64, 67, 72]], [41, [65, 69, 72]], [40, [64, 67, 70]], [36, [64, 67, 72]], [46, [65, 70, 74]], [47, [63, 69, 72]], [47, [63, 66, 71]]];
const BASS = [[0, _, 0, 0, 12, _, 0, 0, 0, _, 0, 12, _, 0, 1, 0], [0, _, 0, 0, 12, _, 0, 0, 1, _, 0, 10, _, 12, 6, 1]]; // semitones over the root
const RUN = [0, 1, 2, 1, 3, 1, 2, 1, 0, 1, 2, 4, 3, 2, 1, 4]; // chord notes. 3 is the octave, 4 the semitone below the root
const KICK = [[0, 3, 6, 10], [0, 3, 7, 10, 13]], SNARE = [4, 12], GHOST = [7, 9, 15];
const STAB = [[0, 3, 6], [10, 12], [0, 3, 6], [6, 10, 12, 14]];
const LEAD = [[0, 64, 5], [6, 67, 2], [8, 71, 7], [16, 72, 11], [28, 71, 3], [32, 69, 5], [38, 65, 2], [40, 69, 7], [48, 67, 5], [54, 66, 3], [58, 63, 5], [64, 72, 5], [70, 76, 2], [72, 74, 7], [80, 70, 11], [92, 69, 3], [96, 71, 5], [102, 75, 5], [108, 78, 3], [112, 75, 7], [120, 71, 7]]; // step, note, length
class Score {
  constructor(x, out) {
    this.x = x; this.step = 0; this.next = 0; this.want = 0; this.level = 0; this.done = false;
    const g = (v, to) => { const n = x.createGain(); n.gain.value = v; n.connect(to); return n; }, f = (type, fr, q, gain, to) => { const n = x.createBiquadFilter(); n.type = type; n.frequency.value = fr; n.Q.value = q; n.gain.value = gain; n.connect(to); return n; };
    this.vol = g(LEVEL.low, out); this.fade = g(1, this.vol); const c = x.createDynamicsCompressor(); c.threshold.value = -20; c.ratio.value = 6; c.attack.value = .006; c.release.value = .14; c.connect(this.fade);
    this.bus = f('peaking', 1800, .6, -6, f('highshelf', 6000, .7, -3, c)); // room for voices
    const len = x.sampleRate * 1.3 | 0, b = x.createBuffer(2, len, x.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < len; i++) { y += ((Math.random() * 2 - 1) - y) * .45; d[i] = y * (1 - i / len) ** 3; } }
    const v = x.createConvolver(); v.buffer = b; v.connect(g(.5, this.bus)); this.room = v;
    const nb = this.noise = x.createBuffer(1, x.sampleRate, x.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  volume(k) { this.vol.gain.setTargetAtTime(LEVEL[k] ?? LEVEL.low, this.x.currentTime, .15); }
  // One note: detuned oscillators through a filter that snaps open and closes. trem makes it shiver
  tone(t, n, len, { type = 'sawtooth', vol = .1, cut = 900, open = 1, a = .008, r = .08, wide = 8, wet = .25, voices = 2, q = 1, trem = 0, bend = 0 }) {
    const x = this.x, f = x.createBiquadFilter(), g = x.createGain(), end = t + len + r; f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(cut * open, t); f.frequency.exponentialRampToValueAtTime(cut, t + Math.max(a, Math.min(.16, len)));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a);
    if (trem) for (let i = 1; t + i * S16 / 2 < t + len; i++) g.gain.linearRampToValueAtTime(i % 2 ? vol * (1 - trem) : vol, t + a + i * S16 / 2);
    g.gain.setValueAtTime(vol, Math.max(t + a, t + len)); g.gain.linearRampToValueAtTime(0, end);
    for (let i = 0; i < voices; i++) { const o = x.createOscillator(); o.type = type; o.frequency.setValueAtTime(hz(n), t); if (bend) o.frequency.linearRampToValueAtTime(hz(n + bend), t + len); o.detune.value = (i - (voices - 1) / 2) * wide; o.connect(f); o.start(t); o.stop(end + .02); }
    f.connect(g); g.connect(this.bus); if (wet) { const w = x.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.room); }
  }
  hit(t, vol, low = 46, top = 150, len = .28, wet = .2) { const x = this.x, o = x.createOscillator(), g = x.createGain(), w = x.createGain(); o.frequency.setValueAtTime(top, t); o.frequency.exponentialRampToValueAtTime(low, t + .06); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); w.gain.value = wet; o.connect(g); g.connect(this.bus); g.connect(w); w.connect(this.room); o.start(t); o.stop(t + len); this.air(t, vol * .4, 'lowpass', 900, .03); }
  air(t, vol, type, fr, len, q = .7, wet = 0, rise = 0) { const x = this.x, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(fr, t); if (rise) { f.frequency.exponentialRampToValueAtTime(rise, t + len); g.gain.setValueAtTime(.0005, t); g.gain.exponentialRampToValueAtTime(vol, t + len * .97); g.gain.linearRampToValueAtTime(0, t + len); } else { g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); } s.connect(f); f.connect(g); g.connect(this.bus); if (wet) { const w = x.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.room); } s.start(t, Math.random() * .5); s.stop(t + len + .02); }
  snare(t, v) { this.air(t, v, 'bandpass', 1500, .13, .5, .35); this.hit(t, v * .7, 150, 260, .1, .2); }
  metal(t, v) { for (const n of [83.3, 90.1, 95.7]) this.tone(t, n, .02, { type: 'square', vol: v / 3, cut: 5200, r: .22, voices: 1, wet: .8 }); } // struck pipe
  crash(t, v) { this.air(t, v, 'highpass', 5000, 1.1, .5, .4); this.hit(t, v * 2.6, 36, 120, .7, .6); }
  // 0 menu, 1 flying out, 2 swimmer on the cable, 3 carrying someone, 4 the last person
  play(s, t, lv) {
    const bar = Math.floor(s / 16) % 8, i = s % 16, up = lv >= 4 ? 2 : 0, [b0, c0] = BARS[bar], bass = b0 + up, ch = c0.map(n => n + up), whole = S16 * 16, full = lv >= 2;
    if (i === 0) {
      this.tone(t, bass - 12, whole, { vol: lv ? .08 : .11, cut: 220, a: .05, r: .1, wide: 12, wet: .1 }); // floor
      // two high strings a semitone apart, shivering: the unease under everything
      if (lv < 3 || bar % 4 === 3) for (const n of [ch[2] + 12, ch[2] + 13]) this.tone(t, n, whole * .97, { vol: lv ? .026 : .02, cut: 2600, a: lv ? .1 : .6, r: .1, voices: 1, wet: .5, trem: .75 });
      if (lv >= 4) ch.forEach(n => this.tone(t, n, whole * .95, { vol: .05, cut: 1300, open: .6, a: .09, r: .2, wide: 22, wet: .9 })); // choir
      if (full && bar === 0) this.crash(t, .07);
      if (lv && bar === 7) this.air(t, full ? .06 : .035, 'bandpass', 400, whole, 1.2, .3, 5000); // riser into the next eight bars
    }
    // engine: a bass line that never sits still
    const bn = BASS[bar % 2][i]; if (lv === 0 ? i % 8 === 0 : lv === 1 ? bn !== _ && i % 2 === 0 : bn !== _) this.tone(t, bass + (lv ? bn : 0), S16 * .7, { vol: (i % 4 === 0 ? .2 : .14) * (lv ? .72 + lv * .07 : .5), cut: 420 + lv * 70, open: 3.2, r: .03, wide: 7, q: 3, wet: .04 });
    if (lv) this.air(t, (i % 4 === 0 ? .034 : i % 2 ? .012 : .022) * (full ? 1.1 : .9), 'highpass', 8000, i % 8 === 6 && full ? .09 : .025); else if (i % 4 === 0) this.air(t, .016, 'highpass', 7000, .03); // clock
    // drums
    if (lv === 1) { if (i === 0 || i === 3) this.hit(t, i ? .15 : .24); if (bar % 4 === 3 && i >= 12) this.hit(t, .08 + (i - 12) * .03, 80, 190, .14); if (i === 12 && bar % 2) this.metal(t, .05); }
    if (full) {
      if (KICK[bar % 2].includes(i)) this.hit(t, i ? .24 : .3); if (SNARE.includes(i)) this.snare(t, .11); else if (GHOST.includes(i)) this.snare(t, .028);
      if (i === 14 && bar % 2 || lv >= 3 && i === 2) this.metal(t, .06); if (lv >= 3 && (i === 2 || i === 11)) this.hit(t, .14, 74, 200, .2, .4); // toms
      if (bar === 7 && i >= 8) this.snare(t, .03 + (i - 8) * .01); // roll
    }
    // strings: sawing sixteenths
    if (full || lv === 1 && bar >= 4) { const n = RUN[i], note = n === 4 ? ch[0] - 1 : n === 3 ? ch[0] + 12 : ch[n]; this.tone(t, note, S16 * .45, { vol: (i % 4 === 0 ? .1 : .064) * (lv === 1 ? .45 : lv === 2 ? .95 : 1), cut: 1300 + lv * 220, open: 2, a: .004, r: .035, wide: 11, wet: .2 }); }
    // brass: short blows off the beat
    if (full && STAB[bar % 4].includes(i) && (lv >= 3 || bar % 2 === 0)) for (const n of [bass, bass + 12, ...ch.map(n => n - 12)]) this.tone(t, n, S16 * 1.1, { vol: lv >= 3 ? .06 : .04, cut: 700, open: 3.4, a: .012, r: .07, wide: 14, wet: .35 });
    if (lv >= 3) for (const [at, n, l] of LEAD) if (at === s % 128) { this.tone(t, n - 12 + up, S16 * l, { vol: .15, cut: 1500, open: 1.6, a: .025, r: .1, wide: 12, wet: .4 }); if (lv >= 4) this.tone(t, n + up, S16 * l, { vol: .085, cut: 2200, a: .03, r: .12, wide: 16, wet: .5 }); } // the tune
  }
  // Changes land on the next half bar, and stepping up always restarts the phrase with a blow
  run(until) { const x = this.x; if (this.next < x.currentTime) this.next = x.currentTime + .06; while (this.next < until) { if (this.step % 8 === 0 && this.want !== this.level) { if (this.want > this.level && this.want > 1) this.step = 0; this.level = this.want; } if (!this.done) this.play(this.step, this.next, this.level); this.step++; this.next += S16; } }
  follow(mode, paused, s) {
    if (this.x.state !== 'running') return; const left = s.people.filter(d => d.state === 'water' || d.state === 'hull' || d.state === 'carried').length;
    if (mode === 'play') { if (this.done) { this.done = false; this.step = 0; } this.want = s.over ? 1 : left === 1 && (s.carry || s.swimmer.mode !== 'sill') ? 4 : s.carry ? 3 : s.swimmer.mode !== 'sill' ? 2 : left ? 1 : 3; } else if (mode === 'title') { this.done = false; this.want = 0; }
    this.fade.gain.setTargetAtTime(paused ? .35 : mode === 'title' ? .7 : 1, this.x.currentTime, .4); this.run(this.x.currentTime + .18);
  }
  finish(won) { if (this.x.state === 'closed') return; const t = Math.max(this.next, this.x.currentTime + .05); this.done = true; this.want = 0; this.crash(t, .08); const l = won ? [40, 52, 59, 64, 68, 71] : [28, 40, 46, 47]; l.forEach((n, i) => this.tone(t, n, won ? 2.6 : 2.2, { vol: i ? .065 : .14, cut: won ? 1100 : 380, open: 2, a: .02, r: 2, wide: 14, wet: .7, bend: won ? 0 : -1 })); }
}
globalThis.Score = Score; Score.S16 = S16;
}
