// Fire: standing and walking on flat ground (the street). Ported from joints-moves.js 'walk-flat'; clipping is Clipping.fire (truck, basket, everybody in the street), as fire-boom has it.
// The feet are named planted while the body stands still (the fire's bodies have no step state the kit can read): the slide figure is of the standing stretches only.
module.exports = {
  name: 'fire-walk', area: 'fire', title: 'Fire: standing, walking from the street into the building, a step to the side',
  mission: 'fire', weather: 'squall', seed: 3, crew: ['firefighter'],
  steps: 420, every: 35,
  clip: 'fire',
  setup: () => { go(60); const s = S(), d = s.crew.find((c, i) => St().who && St().who[i]) || s.crew[s.crew.length - 1]; Kit.watch = [d]; Kit.names = ['Firefighter'];
    Kit.act = i => { P[0].axes[1] = i >= 90 && i < 300 ? -1 : 0; P[0].axes[0] = i >= 300 && i < 360 ? 1 : 0; }; Kit.label = i => i < 90 ? 'standing' : i < 300 ? 'walking' : i < 360 ? 'walking to the side' : 'stopped';
    return { crew: s.crew.length, role: d && d.role, mode: d && d.mode }; },
  planted: [{ who: 0, j: 'fL', on: 'the street', frame: 'w', from: 0, to: 88 }, { who: 0, j: 'fR', on: 'the street', frame: 'w', from: 0, to: 88 }],
  views: { front: { level: [0, .1, 3.6], fov: 40 }, side: { level: [3.6, .1, 0], fov: 40 }, back: { level: [0, .1, -3.6], fov: 40 }, other: { level: [5, 1.6, 5], fov: 34 } },
  viewNotes: { other: 'from 7 m off on the street, where a second firefighter on foot would be (nobody else is driven in this scene)' }
};
