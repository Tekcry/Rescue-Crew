// Boots and fins against a moving deck: the tanker in a storm (the deck rolls and pitches). Stood still, a slow walk, stood again, a turn on the spot. For the body work: how far boots and fin blades are in the deck, and how far a planted foot slides.
module.exports = {
  name: 'deck-feet', area: 'deck', title: 'Feet on a rolling deck: the tanker in a storm, standing, a slow walk, standing',
  mission: 'tanker', weather: 'storm', seed: 3, crew: ['swimmer'],
  steps: 420, every: 35,
  clip: { hook: false, deck: 2.5 },
  setup: () => { const s = S(), d = s.swimmer, T = s.tanker; onDeck(d, 12.6, -24); go(60); aimStick(d, 0); onDeck(d, 12.6, -24, V3(0, 0, 1).applyQuaternion(T.q)); go(90); Kit.soles = true; Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    const tilt = () => (Math.acos(Math.min(1, V3(0, 1, 0).applyQuaternion(T.q).y)) * 57.3).toFixed(1);
    Kit.act = i => { if (i === 120) stick(0, -.45); if (i === 240) stick(0, 0); if (i === 330) stick(1, 0); if (i === 345) stick(0, 0); }; Kit.label = i => (i < 120 ? 'standing' : i < 240 ? 'walking' : i < 330 ? 'standing' : 'turning') + ' ' + (d.pace || 0).toFixed(1) + ' m/s, deck tilted ' + tilt() + ' deg'; return { g: !!d.g, tilt: tilt() }; },
  planted: [{ who: 0, j: 'fL', on: 'the deck', frame: 'gl', when: 'step' }, { who: 0, j: 'fR', on: 'the deck', frame: 'gl', when: 'step' }],
  views: { front: { feet: [0, .3, 2.3], aim: [0, .1, 0], fov: 32 }, side: { feet: [2.3, .3, 0], aim: [0, .1, 0], fov: 32 }, back: { feet: [0, .3, -2.3], aim: [0, .1, 0], fov: 32 }, other: { level: [3.2, 1.2, 3.2], aim: [0, -.3, 0], fov: 40 } },
  viewNotes: { front: 'low, at the boots, riding with the deck', side: 'low, at the boots, riding with the deck', back: 'low, at the boots, riding with the deck', other: 'the whole body from where somebody stood 4.5 m off on the same deck would see it' }
};
