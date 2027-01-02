// Flat flood water: takes hold of somebody from the front, tows them by the collar, turns about with them, and waits.
const calm = require('./swim-calm.js').setup.toString(), find = calm.slice(calm.indexOf('let at = null'), calm.indexOf('const [x, z] = at;'));
module.exports = {
  name: 'tow-calm', area: 'water', title: 'Towing by the collar in calm flood water: take hold, tow, about turn, wait',
  mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 600, every: 50,
  clip: { hook: false },
  setup: new Function(`const s = S(), d = s.swimmer, free = (x, z) => s.town.decks.every(r => Math.hypot(r.pos.x - x, r.pos.z - z) > Math.hypot(r.hw || 5, r.half || 5) + 3) && s.people.every(p => Math.hypot(p.f.c.x - x, p.f.c.z - z) > 12); ${find}
    const [x, z] = at, lv = (a, b) => s.sea.at(a, b, s.t, {}).h; pin = V3(x + 40, 60, z + 40); putFree(d, V3(x, lv(x, z) - .4, z), V3(0, 0, -1)); const q = s.people.find(p => !p.dog && !p.hurt); s.panics = () => false; q.state = 'water'; q.ves = q.g = q.snag = q.boat = null; q.hang = undefined; q.warm = 1; q.low = 0; q.place(V3(x, lv(x, z) - .5, z - 1.3), V3(0, 0, 1)); q.home = V3(x, 0, z - 1.3); go(40);
    Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.act = i => { if (i === 10) hold(7); if (i === 110) stick(0, -1); if (i === 320) stick(0, 1); if (i === 510) stick(0, 0); }; Kit.label = i => (s.as(d, () => s.tow) ? 'holding' : 'free') + (i < 110 ? '' : i < 320 ? ', towing' : i < 510 ? ', about turn' : ', waiting'); return { at }; `.replace(/`$/, '') + '}'.slice(1)),
  views: { front: { level: [0, .9, 4.8] }, side: { level: [4.8, 1.3, 0] }, back: { level: [0, .9, -4.8] }, other: { level: [0, 6, .1], fov: 36 } }, viewNotes: { other: 'from above' }
};
