// What is still sounding after one rescue is left for another: no loop of the last one, nothing of the fire truck's on the space station, and no music but the score that was asked for. node test/sound.js
// The page's own sound code runs here on a stand-in for the browser's audio, which only keeps count: what was started, what was stopped, and where each fader was last sent.
const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
const param = v => ({ value: v, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
function audio() {
  const node = o => ({ connect: n => n, disconnect() {}, ...o }), x = { currentTime: 1, state: 'running', sampleRate: 32000, all: [], destination: {},
    createGain: () => node({ gain: param(1) }), createBiquadFilter: () => node({ frequency: param(350), Q: param(1), gain: param(0) }), createDynamicsCompressor: () => node({ threshold: param(0), ratio: param(1), attack: param(0), release: param(0) }),
    createBufferSource() { const s = node({ playbackRate: param(1), on: false, start(t, at) { this.on = true; this.at = at; }, stop() { this.on = false; } }); x.all.push(s); return s; },
    decodeAudioData(raw, ok) { const b = { sampleRate: 32000, getChannelData: () => new Float32Array(8) }; if (ok) ok(b); return Promise.resolve(b); } };
  return x;
}
const wait = async () => { for (let i = 0; i < 30; i++) await new Promise(f => setImmediate(f)); };
(async () => {
// ---------- The loops: wind, fire, the truck's engine, the station's fans ----------
(0, eval)(rd('js/sounds.js')); const names = ['wind', 'gale', 'rain', 'pelt', 'sea', 'roar', 'crackle', 'embers', 'jet', 'run', 'drip', 'motor', 'truck']; globalThis.SOUND_DATA = { audio: 'AAAA', mark: 0, shots: {}, loops: Object.fromEntries(names.map((k, i) => [k, [10 + i * 10, 4]])) };
// What each kind of rescue leaves running (the list it hands to hush) and what it sets every frame, read from the code itself
const part = (f, from) => { const t = rd(f), i = t.indexOf(from); if (i < 0) throw Error('not found: ' + from); const frame = t.slice(i, t.indexOf('\n  }', i)); return { keep: /S\.hush\('([^']*)'\)/.exec(frame)[1].split(' '), sets: [...new Set([...frame.matchAll(/S\.set\('(\w+)'/g)].map(m => m[1]))] }; };
const M = { sea: part('js/main.js', '  update() {'), fire: part('js/fire/stage.js', 'hear(S, live) {'), space: part('js/space/stage.js', 'hear(S, live) {') };
for (const k in M) say(M[k].keep.slice().sort().join() === M[k].sets.slice().sort().join(), `${k}: every loop it leaves running it also sets each frame (${M[k].sets.join(' ')})`);
const S0 = new Sounds(audio(), {}); await S0.ready; const rec = (S, k) => names.find(n => Math.abs(SOUND_DATA.loops[n][0] + S.off - S.loops[k].s.loopStart) < 1e-6), frame = (S, m, g) => { S.hush(m.keep.join(' ')); for (const k of m.sets) S.set(k, g); }, heard = S => Object.keys(S.loops).filter(k => S.loops[k].v.gain.value > 0 && S.loops[k].s.on);
for (const a in M) for (const b in M) { if (a === b) continue; const S = new Sounds(audio(), {}); await S.ready; frame(S, M[a], .2); frame(S, M[b], .1); const h = heard(S), left = h.filter(k => !M[b].sets.includes(k) || S.loops[k].v.gain.value !== .1); say(!left.length && h.length === M[b].sets.length, `${a} then ${b}: only its own loops sound (${h.join(' ')})` + (left.length ? ', but still: ' + left : '')); }
{ const S = new Sounds(audio(), {}); await S.ready; frame(S, M.fire, .2); frame(S, M.space, .1); const r = heard(S).map(k => rec(S, k)), fire = ['truck', 'roar', 'crackle', 'embers', 'drip'].filter(k => r.includes(k)); say(!fire.length, 'fire then space: no recording of the fire or the truck is used on the station (' + r.join(' ') + ')' + (fire.length ? ', but: ' + fire : '')); }
for (const a in M) { const S = new Sounds(audio(), {}); await S.ready; frame(S, M[a], .2); S.hush(); say(!heard(S).length, `${a}, at the result page: every loop is off`); }
{ const l = fs.readdirSync(path.join(__dirname, '..', 'js', 'dead')).map(f => rd('js/dead/' + f)).join('\n'), q = /quiet\(m\) \{ return \(this\.lit\[m\] \|\| 0\) \*/.test(l), sp = rd('js/space/stage.js'); say(!/hear\(S, live\)|S\.set\(|S\.hush\(|'truck'/.test(l) && q && /S1\.quiet && m !== BOAT \? S1\.quiet\(m\) : p/.test(sp), 'Dead Air: it has no loops of its own, so it sounds as the space station does (hum wind jet), and a room with no power has no hum at all'); } // the big station is dead: no power, no fans
{ const t = rd('js/main.js'), i = t.indexOf('if (sim.staged) { this.heli.vol.gain.setTargetAtTime(0'), own = t.slice(i, t.indexOf('return; }', i)); say(i > 0 && /heli\.caution\(0\)/.test(own) && /arc\.hum\(0\)/.test(own), 'fire and space switch off the helicopter, its warning chime and the live wire'); }
// ---------- The music ----------
globalThis.document = { currentScript: null, createElement: () => ({}), head: { append() {} } }; const sh = { bed: 'AAAA', motor: 'AAAA', hit: 'AAAA', win: 'AAAA', lose: 'AAAA' }, mix = v => ({ bed: [1, 1, 1, 1, 1], motor: [v, 1, 1, 1, 1] });
globalThis.SCORES = { drive: { lead: .1, length: 8, bar: 2, mix: mix(.5), audio: sh }, clock: { lead: .1, length: 8, bar: 2, mix: mix(0), audio: sh }, original: { lead: .1, length: 8, bar: 2, mix: mix(.3), audio: { ...sh } } }; (0, eval)(rd('js/music.js'));
const x = audio(), sc = new Score(x, {}, 'drive'), fire = { staged: true, over: null, outside: 3 }, station = { name: 'clock', level: 0 }, run = async (mode, s, own) => { sc.follow(mode, false, s, own); await wait(); x.currentTime += 4; sc.follow(mode, false, s, own); await wait(); }, on = k => sc.sets[k] ? x.all.filter(s => s.on && s.loop && Object.values(sc.sets[k].gains).includes(s.to)).length : 0;
{ const c = x.createBufferSource; x.createBufferSource = () => { const s = c(); s.connect = n => (s.to = n); return s; }; } const all = () => ['drive', 'clock', 'original'].map(k => k + ' ' + on(k)).join(', ');
await run('title', fire); say(on('drive') === 2 && !on('clock'), 'main menu: the score that was picked, and only that (' + all() + ')');
await run('play', fire); say(on('drive') === 2 && !on('clock'), 'into the fire: the same sources go on, none is added (' + all() + ')');
sc.finish(true); await wait(); say(!x.all.some(s => s.on && s.loop), 'result page: no layer of the music is left running');
await run('title', fire); say(on('drive') === 2, 'main menu again: it starts once (' + all() + ')');
await run('title', fire, station); say(!on('drive') && on('clock') === 2 && sc.sets.drive.group.gain.value === 0, 'the space station picked: the menu\'s own layers are stopped and faded out, the station\'s are running (' + all() + ')');
await run('play', fire, station); say(!on('drive') && on('clock') === 2, 'on the station: still only its own (' + all() + ')');
sc.finish(false); await wait(); await run('title', fire); say(on('drive') === 2 && !on('clock'), 'and back at the menu with the fire picked: only the picked score (' + all() + ')');
sc.use('original'); await wait(); await run('title', fire); say(on('original') === 2 && !on('drive') && !on('clock'), 'another score picked in Settings: the old one stops (' + all() + ')');
process.exit(bad ? 1 : 0);
})();
