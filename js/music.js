// The score: a recorded-orchestra piece cut into layers that all run in time, faded in and out as the rescue unfolds.
// It is written and rendered by tools/score.py into js/score-data.js.
// Mixed under conversation, and it follows the crew's own actions only. It never reacts to waves or grip.
{
const LEVEL = { low: .62, medium: 1.1, off: 0 };
const MIX = { bed: [1, .55, .4, .4, .5], engine: [0, .9, 1, 1, 1], strings: [0, .32, .9, 1, 1], drums: [0, 0, .85, 1, 1], tune: [0, 0, 0, 1, 1], high: [0, 0, 0, 0, 1] }; // how loud each layer is at levels 0 to 4
class Score {
  constructor(x, out) {
    this.x = x; this.level = -1; this.t0 = 0; this.playing = false; this.buf = null; const g = (v, to) => { const n = x.createGain(); n.gain.value = v; n.connect(to); return n; };
    this.vol = g(LEVEL.low, out); const eq = x.createBiquadFilter(); eq.type = 'peaking'; eq.frequency.value = 1900; eq.Q.value = .6; eq.gain.value = -5; eq.connect(this.vol); // room for voices
    this.shots = g(1, eq); this.fade = g(1, eq); this.gains = {}; for (const k in MIX) this.gains[k] = g(0, this.fade);
  }
  volume(k) { this.vol.gain.setTargetAtTime(LEVEL[k] ?? LEVEL.low, this.x.currentTime, .15); }
  async load() {
    const D = globalThis.SCORE_DATA; if (!D || this.loading) return; this.loading = true; this.D = D;
    const one = async s => this.x.decodeAudioData(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), b = {}; await Promise.all(Object.keys(D.audio).map(async k => { b[k] = await one(D.audio[k]); delete D.audio[k]; })); this.buf = b;
  }
  begin() { const t = this.t0 = this.x.currentTime + .06, D = this.D; this.src = Object.keys(MIX).map(k => { const s = this.x.createBufferSource(); s.buffer = this.buf[k]; s.loop = true; s.loopStart = D.lead; s.loopEnd = D.lead + D.length; s.connect(this.gains[k]); s.start(t, D.lead); return s; }); this.playing = true; this.level = -1; this.fade.gain.cancelScheduledValues(t); this.fade.gain.setValueAtTime(1, t); }
  // Layers come in on a bar line, with a drum hit when things step up
  to(level) {
    if (level === this.level) return; const n = this.x.currentTime, bar = this.D.bar, first = this.level < 0, t = first ? n : this.t0 + Math.ceil((n + .04 - this.t0) / bar) * bar; if (!first && t - n > .2) return; // wait until the bar is close
    const up = level > this.level; for (const k in MIX) this.gains[k].gain.setTargetAtTime(MIX[k][level], t, up ? .03 : .7); if (up && !first && level > 1) this.shot('hit', t); this.level = level;
  }
  shot(k, t) { const s = this.x.createBufferSource(); s.buffer = this.buf[k]; s.connect(this.shots); s.start(t, this.D.lead + .15); } // one-shots carry .15 s of run-up
  follow(mode, paused, s) {
    if (this.x.state !== 'running') return; if (!this.buf) return void this.load(); if (mode === 'end') return; if (!this.playing) this.begin();
    const left = s.people.filter(d => d.state === 'water' || d.state === 'hull' || d.state === 'carried').length, out = s.swimmer.mode !== 'sill';
    this.to(mode === 'title' ? 0 : s.over ? 1 : left === 1 && (s.carry || out) ? 4 : s.carry ? 3 : out ? 2 : 1); this.fade.gain.setTargetAtTime(paused ? .35 : 1, this.x.currentTime, .3);
  }
  finish(won) { if (!this.playing) return; const t = this.x.currentTime; this.playing = false; this.fade.gain.setTargetAtTime(0, t, .12); for (const s of this.src) s.stop(t + 1); this.shot(won ? 'win' : 'lose', t + .05); }
}
globalThis.Score = Score; Score.MIX = MIX;
}
