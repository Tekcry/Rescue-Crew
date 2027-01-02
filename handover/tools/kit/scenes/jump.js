// The jump, the short jump into a wall and the two ways over a wall, on the flood town's roofs (ships.js onFoot, jumping, vaulting; technique card feedback/design/climb-and-vault.md).
// Pressed as a player presses it: the stick and the climb button, through the game's own controls. from: where they start, in the roof's own metres; n: which way they go; run: seconds of run-up before the button; hold: seconds the button is held
const make = (name, title, o) => ({
  name, area: 'flood', title, mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'], steps: o.steps, every: 6, clip: { hook: false }, arg: [o],
  setup: new Function(`const O = ${JSON.stringify(o)}; const s = S(), d = s.swimmer, r = s.town.roofs.find(q => q.id === O.id); if (!r) throw new Error('no roof ' + O.id); for (const w of s.town.weak) w.fate.at = 1e9; go(30);
    const f = V3(O.n[0], 0, O.n[1]).applyQuaternion(r.q), p = r.world(O.from[0], O.from[1], O.from[2], V3(0, 0, 0)), t = V3(-f.z, 0, f.x); pin = V3(r.pos.x + 60, r.pos.y + 45, r.pos.z + 60); putFree(d, p, f); d.fallV = d.fallT = 0; d.airT = 0; d.own.grip = 1; go(40); d.finsOff = true; d.landT = 9; go(60); /* they have stood on a roof for a while, so the fins hang behind the hip as a player sees it */ const a = d.f.hip.clone();
    Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; const st = on => { const c = Math.cos(s.camYaw), n = Math.sin(s.camYaw); P[0].axes[0] = on ? f.x * c - f.z * n : 0; P[0].axes[1] = on ? f.x * n + f.z * c : 0; }; const at = Math.round(O.run * 60) + 2; let was = '';
    Kit.act = i => { st(i < at + (O.steer || .4) * 60); if (i === at) hold(0); if (i === at + Math.max(2, Math.round(O.hold * 60))) hold(0, false); };
    Kit.label = () => { const J = d.own.jump, X = d.own.vault; return (X ? X.lead ? 'run-up to the wall' : 'over the wall ' + X.t.toFixed(2) : J ? 'jump: ' + J.ph : d.own.dive ? 'dive' : d.haul ? 'hanging on' : d.down > 0 ? 'down' : d.g ? 'on foot' : d.wet > .2 ? 'in the water' : 'in the air'); };
    const W = (x, y, z) => [d.f.hip.x * .5 + a.x * .5 + t.x * x + f.x * z, d.f.hip.y * .6 + a.y * .4 + y, d.f.hip.z * .5 + a.z * .5 + t.z * x + f.z * z], look = () => [d.f.hip.x, d.f.hip.y + .1, d.f.hip.z], S0 = O.side || 1;
    Kit.views = { side: () => [W((O.wide || 5.2) * S0, O.up || .5, O.ahead || .6), look(), 30], front: () => [W(-1.6, .9, 6), look(), 30], back: () => [W(.8, 2, -4.5), look(), 34], other: () => [W(-4 * S0, 2.4, 2), look(), 32] }; return { roof: O.id, from: a.toArray() };`)
});
module.exports = make('jump', 'A running jump on a flat roof', { id: 'school', from: [-3.6, 1, -.5], n: [1, 0], run: .7, hold: .05, steps: 130 });
module.exports.make = make;
