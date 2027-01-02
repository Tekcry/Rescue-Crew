// On the hook beside anyone who is not trapped, the hand takes that person, whoever else on the map is in more trouble; and nobody is ever taken from out of reach.
const fs = require('fs'), R = __dirname + '/../'; require(R + 'js/math.js'); require(R + 'js/water.js'); globalThis.THREE = require(R + 'vendor/three.min.js'); console.warn = () => {};
for (const f of ['sim', 'limp', 'ships', 'rails', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai', 'rig-ai']) if (fs.existsSync(R + 'js/storm/' + f + '.js')) (0, eval)(fs.readFileSync(R + 'js/storm/' + f + '.js', 'utf8'));
const idle = { pilot: { x: 0, y: 0, yaw: 0, up: 0 }, winch: 0, swim: { x: 0, y: 0 } }, near = (l, c) => l.filter(q => Rescue.OUT[q.state] && !q.snag).sort((a, b) => a.f.c.distanceTo(c) - b.f.c.distanceTo(c))[0]; let bad = 0;
const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
for (const [m, w] of [['tanker', 'storm'], ['trawler', 'storm'], ['flood', 'squall'], ['flood', 'storm'], ['rig', 'storm']]) {
  let n = 0, wrong = 0, far = 0, unsaid = 0;
  for (const seed of [5, 8]) { Dice.seed(seed); const s = new Rescue.Sim(w, { hold: true, mission: m }), d = s.swimmer; for (let i = 0; i < 40; i++) s.step(idle); d.mode = 'off'; const c = d.f.c, home = c.clone();
    for (const p of s.people) { if (!Rescue.OUT[p.state] || p.snag) continue; n++; c.set(p.f.c.x + 1, p.f.c.y, p.f.c.z); if (s.as(d, () => s.reachable()) !== near(s.people, c)) wrong++; if (!s.asks(d).l.some(a => a.label === 'Grab')) unsaid++; }
    c.set(0, 300, 0); if (s.as(d, () => s.reachable())) far++; c.copy(home); }
  say(!wrong && !unsaid && !far, `${m} ${w}: beside each of ${n} people, ${wrong} wrong choices, ${unsaid} without a Grab button, ${far} taken from 300 m away`);
}
process.exit(bad ? 1 : 0);
