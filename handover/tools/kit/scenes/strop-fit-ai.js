// The AI rescuer fits the strop: a person flies, the AI goes out on the hook by itself once the winch is paid out, and does all of it on its own. Somebody in the water near the hook, the film opens as it takes hold of them.
module.exports = {
  name: 'strop-fit-ai', area: 'heli', title: 'The AI rescuer fits the strop, in the water', mission: 'trawler', weather: 'squall', seed: 3, crew: ['pilot'], steps: 420, every: 15, clip: {},
  setup: () => { const s = S(), d = s.swimmer, h = s.heli; s.panics = () => false; pin = h.pos.clone(); pin.y = 14; go(60); const o = Rescue.HOIST.clone().applyQuaternion(h.q), x = pin.x + o.x, z = pin.z + o.z, q = s.people.find(p => !p.dog), lv = () => s.sea.at(x, z, s.t, {}).h; q.state = 'water'; q.ves = q.g = q.snag = q.boat = null; q.hang = undefined; q.warm = 1; q.place(V3(x + 2.5, lv() - .4, z), V3(-1, 0, 0)); q.home = V3(x + 2.5, 0, z);
    hold(4); let n = 0; while (!(s.carry || s.tow) && n++ < 2400) { if (s.L > 13.5) hold(4, false); go(1); } hold(4, false); Kit.watch = [d, q]; Kit.names = ['AI rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names;
    const mid = q.f.c.clone(), lat = []; let on = -1; Kit.act = i => { if ((s.latched || s.hung) && on < 0) on = i; }; Kit.done = i => on >= 0 && i > on + 75; Kit.label = () => 'strop ' + Math.round((q.strop || 0) * 100) + '%, casualty ' + q.state + ', AI ' + d.mode + (s.latched || s.hung ? ', on the hook' : '') + ', wire ' + s.L.toFixed(1) + ' m';
    Kit.views = { side: () => [[mid.x, lv() + 1.1, mid.z + 5], [mid.x, lv() + .2, mid.z], 38] }; return { n, carry: !!s.carry, tow: !!s.tow, mode: d.mode, L: s.L }; },
  viewNotes: { side: 'from abeam, standing still at the height of the water' }
};
