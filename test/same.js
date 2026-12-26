// Online play has every computer run the rescue itself from the same button presses. This proves they stay in step:
// one copy is played by the AI, a second replays only its inputs, drawn at a different rate and on a "browser" whose own maths is slightly off.
// node test/same.js [mission|fire] [squall|storm|monster] [seconds]   Set NOCRASH=1 to leave out the crash and compare a whole rescue.
const fs = require('fs'), path = require('path'), { Worker, isMainThread, workerData, parentPort } = require('worker_threads'), js = path.join(__dirname, '../js');
if (isMainThread) {
  const [, , m = 'trawler', w = 'storm', sec = 90] = process.argv; const a = new Worker(__filename, { workerData: { m, w, sec: +sec, seed: 4242 } });
  a.on('message', A => { const b = new Worker(__filename, { workerData: { m, w, sec: +sec, seed: 4242, replay: A.log } }); b.on('message', B => { const bad = A.sums.findIndex((v, i) => v !== B.sums[i]), ok = bad < 0 && A.sums.length === B.sums.length && A.sums.length > 5; console.log(ok ? 'ok  ' : 'FAIL', m.padEnd(9), w.padEnd(8), ok ? `identical for ${A.sums.length} s, ${A.saved} saved, ${(A.log.length / A.sums.length / 1000).toFixed(1)} KB of inputs a second` : `differs from second ${bad} of ${A.sums.length}: ${B.why || ''}`); process.exitCode = ok ? 0 : 1; }); });
} else {
  const { m, w, sec, seed, replay } = workerData; if (replay) for (const k of ['sin', 'cos', 'tan', 'atan', 'atan2', 'asin', 'acos', 'exp', 'log', 'log2', 'pow', 'hypot', 'cbrt', 'sinh', 'tanh', 'log10']) { const f = Math[k]; Math[k] = (...a) => f(...a) * (1 + 3e-13); } if (replay) Math.random = () => .123;
  require('../js/math.js'); require('../js/water.js'); console.warn = () => {}; globalThis.THREE = require('../vendor/three.min.js'); for (const f of ['storm/sim', 'storm/limp', 'storm/ships', 'storm/wash', 'storm/rig', 'storm/town', 'storm/pour', 'storm/ai', 'storm/rig-ai', 'fire/tower', 'fire/wood', 'fire/ruin', 'fire/wet', 'fire/reel', 'fire/sim', 'fire/ai']) (0, eval)(fs.readFileSync(path.join(js, f + '.js'), 'utf8'));
  Dice.seed(seed); const fire = m === 'fire', s = fire ? new Fire.FireSim(w, { crew: ['truck', 'firefighter', 'firefighter'] }) : new Rescue.Sim(w, { mission: m, hold: true, swimmers: 2 }), people = () => fire ? [...s.crew, ...s.people] : s.dolls;
  const F = new Float64Array(1), U = new Uint32Array(F.buffer), sum = () => { let h = 0; const add = v => { F[0] = v; h = Math.imul(h ^ U[0], 16777619) ^ Math.imul(U[1], 2246822519); }; for (const d of people()) { for (const q of d.all) { add(q.x); add(q.y); add(q.z); } } if (s.heli) for (const v of [s.heli.pos.x, s.heli.pos.y, s.heli.pos.z, s.heli.q.x, s.heli.q.w, s.L]) add(v); add(Dice.state); return h; };
  const ai = [0, 1, 2, 3].map(i => fire ? new Buddy(i) : new Mate()), frames = replay ? JSON.parse(replay) : [], sums = []; if (fire) s.crew.forEach((d, i) => d.buddy = ai[i]);
  const n = replay ? frames.length : sec * 60; for (let i = 0; i < n && !s.over; i++) {
    let I; if (replay) I = frames[i]; else { if (fire) I = { crew: s.crew.map((d, k) => ai[k].think(s)) }; else { const p = ai[3].pilot(s); I = { pilot: { x: p.x, y: p.y, yaw: p.yaw, up: p.up }, winch: p.winch, line: p.line, jet: p.jet, crew: s.swimmers.map((d, k) => { const o = s.as(d, () => ai[k].swimmer(s)); return { ...o, swim: { x: o.x, y: o.y } }; }) }; } I = JSON.parse(JSON.stringify(I)); frames.push(I); } if (I.jet && I.jet.at) I = { ...I, jet: { on: I.jet.on, at: new THREE.Vector3(I.jet.at.x, I.jet.at.y, I.jet.at.z) } }; if (fire) I = { crew: I.crew.map(c => c.aim ? { ...c, aim: new THREE.Vector3(c.aim.x, c.aim.y, c.aim.z) } : c) };
    if (replay && i % 3 === 0) { s.remember(); s.step(I); const undo = s.blend(.4); for (const d of fire ? s.crew : s.swimmers) s.asks(d); undo(); } else if (replay) { s.remember(); s.step(I); } else s.step(I);
    if (!process.env.NOCRASH && !fire && !s.wrecked && i > 60 * 20 && s.swimmers.some(d => !s.seated(d))) { s.wrecked = true; s.hull = 0; } // and a crash on the way, with a new helicopter to follow
    s.events.length = 0; if (i % 60 === 59) sums.push(sum());
  }
  parentPort.postMessage({ sums, log: replay ? '' : JSON.stringify(frames), saved: s.saved });
}
