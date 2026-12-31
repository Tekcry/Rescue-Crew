// The last leg is back the way he came, along the same clear strip by the rail. It was across the deck (stick right), which stopped 2.7 m from the mate, who walked up and stood against the rescuer for the rest of the scene.
// On a deck (the tanker): standing, walking, running, stopping, a turn. Ported from anim-audit-scenes.js 'deck-run'. Feet are planted while the game says that foot is down.
module.exports = {
  name: 'deck-walk', area: 'deck', title: 'On a deck: standing, walking, running, stopping, turning',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 384, every: 32,
  clip: { hook: false, deck: 2.5 },
  setup: () => { const s = S(), d = s.swimmer, T = s.tanker; onDeck(d, 12.6, -24); go(60); const a = aimStick(d, 0); onDeck(d, 12.6, -24, V3(0, 0, 1).applyQuaternion(T.q)); go(90); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 20) stick(0, -.45); if (i === 120) stick(0, -1); if (i === 215) stick(0, 0); if (i === 265) stick(0, 1); if (i === 330) stick(0, 0); }; Kit.label = i => (i < 20 ? 'standing' : i < 120 ? 'walking' : i < 215 ? 'running' : i < 265 ? 'stopping' : i < 330 ? 'turn back and run' : 'stopping') + ' ' + (d.pace || 0).toFixed(1) + ' m/s'; return { g: !!d.g, heading: a }; },
  planted: [{ who: 0, j: 'fL', on: 'the deck', frame: 'gl', when: 'step' }, { who: 0, j: 'fR', on: 'the deck', frame: 'gl', when: 'step' }],
  views: { front: { level: [0, .3, 4.6] }, side: { level: [5, .3, 0] }, back: { level: [0, .3, -4.6] }, other: { level: [7, 2.4, 7], fov: 26 } },
  viewNotes: { other: 'where another swimmer on the deck 10 m off would be (nobody else is in this scene)' }
};
