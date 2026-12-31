// The score: a recorded-orchestra piece cut into layers that all run in time, faded in and out as the rescue unfolds.
// There are three. "drive" and "clock" are one set of layers mixed two ways (tools/score_clock.py renders js/score-clock.js);
// "original" is tools/score.py's js/score-data.js. Only the chosen one is downloaded; another is fetched when it is picked.
// Mixed under conversation, and it follows the crew's own actions only. It never reacts to waves or grip.
{
const LEVEL = { low: .62, medium: 1.1, off: 0 };
const NAMES = { drive: 'Driving', clock: 'Clock', original: 'Original' }, FILE = { drive: 'score-clock.js', clock: 'score-clock.js', original: 'score-data.js' };
const ORIGINAL = { bed: [1, .55, .4, .4, .5], engine: [0, .9, 1, 1, 1], strings: [0, .32, .9, 1, 1], drums: [0, 0, .85, 1, 1], tune: [0, 0, 0, 1, 1], high: [0, 0, 0, 0, 1] }; // how loud each layer is at levels 0 to 4
const V = document.currentScript?.src.split('?')[1], asked = {}; // files are fetched with the same ?v= as this one, so tools/version.sh keeps them fresh
// One score's data: lead, length, bar, mix (its own layers and levels) and audio. Its file is fetched the first time it is wanted
function fetchScore(name) {
  const S = globalThis.SCORES ??= {}, f = FILE[name]; if (S[name]) return Promise.resolve(S[name]);
  asked[f] ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/' + f + (V ? '?' + V : ''); s.onload = ok; s.onerror = () => { delete asked[f]; s.remove(); no(new Error('no ' + f)); }; document.head.append(s); });
  return asked[f].then(() => { if (globalThis.SCORE_DATA && !S.original) S.original = { ...globalThis.SCORE_DATA, mix: ORIGINAL }; return S[name]; });
}
class Score {
  constructor(x, out, name) {
    this.x = x; this.level = -1; this.t0 = 0; this.playing = false; this.cur = null; this.sets = {}; this.bufs = new Map(); this.name = this.pick = FILE[name] ? name : 'drive'; this.g = (v, to) => { const n = x.createGain(); n.gain.value = v; n.connect(to); return n; };
    this.vol = this.g(LEVEL.low, out); const eq = x.createBiquadFilter(); eq.type = 'peaking'; eq.frequency.value = 1900; eq.Q.value = .6; eq.gain.value = -5; eq.connect(this.vol); // room for voices
    this.shots = this.g(1, eq); this.fade = this.g(1, eq);
  }
  volume(k) { this.vol.gain.setTargetAtTime(LEVEL[k] ?? LEVEL.low, this.x.currentTime, .15); }
  // A score ready to play: its decoded layers and a fader for each. Scores that share audio decode it once
  async set(name) {
    const D = await fetchScore(name); if (!D) throw new Error('no score ' + name); let p = this.bufs.get(D.audio);
    if (!p) this.bufs.set(D.audio, p = Promise.all(Object.keys(D.audio).map(async k => { const b = await this.x.decodeAudioData((s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; })(atob(D.audio[k])) /* a plain loop: Uint8Array.from with a function for every byte took thirty times as long, a third of a second of the first Play */); delete D.audio[k]; return [k, b]; })).then(Object.fromEntries));
    const buf = await p; if (!this.sets[name]) { const group = this.g(0, this.fade), gains = {}; for (const k in D.mix) gains[k] = this.g(0, group); this.sets[name] = { D, buf, group, gains, src: null, dying: null }; } return this.sets[name];
  }
  // Change score. Mid-rescue the new one fades in while the old one fades out, on the level the music is already at
  use(name) {
    if (!FILE[name]) return; this.pick = name; this.play(name);
  }
  play(name) {
    this.name = name; if (this.asking === name) return; this.asking = name;
    this.set(name).then(set => { if (this.name !== name || this.cur === set) return; const was = this.cur; this.cur = set; if (this.playing) { this.run(set, true); this.drop(was); } }).catch(() => 0).then(() => { if (this.asking === name) this.asking = null; });
  }
  run(set, cross) {
    const n = this.x.currentTime, t = this.t0 = n + .06, D = set.D, gg = set.group.gain, lv = Math.max(0, this.level); for (const s of set.dying || []) s.stop(t); set.dying = null;
    set.src = Object.keys(D.mix).map(k => { const s = this.x.createBufferSource(), a = set.gains[k].gain; s.buffer = set.buf[k]; s.loop = true; s.loopStart = D.lead; s.loopEnd = D.lead + D.length; s.connect(set.gains[k]); s.start(t, D.lead); a.cancelScheduledValues(n); a.setValueAtTime(cross ? D.mix[k][lv] : 0, n); return s; });
    gg.cancelScheduledValues(n); if (cross) { gg.setTargetAtTime(0, n, .01); gg.setTargetAtTime(1, t, .45); } else gg.setValueAtTime(1, n);
  }
  drop(set) { if (!set?.src) return; const n = this.x.currentTime; set.group.gain.cancelScheduledValues(n); set.group.gain.setTargetAtTime(0, n, .45); for (const s of set.src) s.stop(n + 3); set.dying = set.src; set.src = null; }
  begin() { const t = this.x.currentTime; this.playing = true; this.level = -1; this.fade.gain.cancelScheduledValues(t); this.fade.gain.setValueAtTime(1, t); this.run(this.cur, false); }
  // Layers come in on a bar line, with a drum hit when things step up
  to(level) {
    if (level === this.level) return; const n = this.x.currentTime, { D, gains } = this.cur, bar = D.bar, first = this.level < 0, t = first ? n : this.t0 + Math.ceil((n + .04 - this.t0) / bar) * bar; if (!first && t - n > .2) return; // wait until the bar is close
    const up = level > this.level; for (const k in D.mix) gains[k].gain.setTargetAtTime(D.mix[k][level], t, up ? .03 : .7); if (up && !first && level > 1) this.shot('hit', t); this.level = level;
  }
  shot(k, t) { const s = this.x.createBufferSource(); s.buffer = this.cur.buf[k]; s.connect(this.shots); s.start(t, this.cur.D.lead + .15); } // one-shots carry .15 s of run-up
  // own: a rescue that has a score of its own, whatever has been picked for the others, and says itself how much of it is to be heard
  follow(mode, paused, s, own) {
    if (this.x.state !== 'running') return; { const w = own ? own.name : this.pick; if (w !== this.name) this.play(w); } if (!this.cur) return void this.use(this.name); if (mode === 'end') return; if (!this.playing) this.begin();
    const left = s.outside, out = !!s.staged || !s.seated(s.swimmer);
    const held = s.carry || s.hung || s.tow; this.to(mode === 'title' ? 0 : own ? own.level : s.over ? 1 : left === 1 && (held || out) ? 4 : held ? 3 : out ? 2 : 1); this.fade.gain.setTargetAtTime(paused ? .35 : 1, this.x.currentTime, .3);
  }
  finish(won) { if (!this.playing) return; const t = this.x.currentTime; this.playing = false; this.fade.gain.setTargetAtTime(0, t, .12); for (const k in this.sets) { const e = this.sets[k]; for (const s of [...e.src || [], ...e.dying || []]) s.stop(t + 1); e.src = e.dying = null; } this.shot(won ? 'win' : 'lose', t + .05); }
}
globalThis.Score = Score; Score.MIX = ORIGINAL; Score.NAMES = NAMES; Score.fetch = fetchScore;
}
