// Fire: the ladder truck worked from its seat, slewed, raised and run out. Ported from joints-moves.js 'boom-lift'; clipping is Clipping.fire (truck, basket, everybody in the street), as test/lift-clip.js uses it.
module.exports = {
  name: 'fire-boom', area: 'fire', title: 'Fire: the ladder truck worked from its seat',
  mission: 'fire', weather: 'squall', seed: 3, crew: ['truck'],
  steps: 420, every: 42,
  clip: 'fire',
  setup: () => { go(60); const s = S(); Kit.watch = [s.seat || s.crew[0]]; Kit.names = ['operator']; Kit.act = i => { P[0].axes[0] = i >= 30 && i < 150 ? .8 : i >= 270 && i < 360 ? -.8 : 0; P[0].axes[1] = i >= 120 && i < 240 ? -.8 : 0; hold(7, i >= 200 && i < 330); }; Kit.label = i => i < 30 ? 'sat at the controls' : 'working the ladder'; return { seat: !!s.seat }; },
  views: { front: { level: [0, .6, 3.4], fov: 44 }, side: { level: [3.4, .6, 0], fov: 44 }, back: { level: [0, 1.2, -3.4], fov: 44 }, other: { level: [9, 3.5, 9], fov: 30 } },
  viewNotes: { other: 'from the street, 13 m off, where a firefighter on foot would be' }
};
