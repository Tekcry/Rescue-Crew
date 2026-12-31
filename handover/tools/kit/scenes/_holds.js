// Planted hands and feet round the doorway, the skid step and the hook, shared by the helicopter scenes. Not a scene (no name).
// A game that says which hold each hand is on (own.hold, recorded as r.hold: anim-audit from card 2 on) is measured hold by hold: a hand counts as planted only while the game says it is on that hold,
// on the strap in the body's own axes from the hook, on the sill in the helicopter's. A game that does not say (main today) is measured as before: a pinned right hand on the sill, a pinned left hand on the hook.
const says = r => r.hold !== undefined, on = (r, j, what) => says(r) && r.hold.includes(j + ':' + what);
const FEET = ['fL', 'fR'].map(j => ({ who: 0, j, on: 'the skid step', frame: 'hl', when: r => r.pin.includes(j) }));
const HANDS = [...['aL', 'aR'].flatMap(j => [{ who: 0, j, on: 'the strap under the hook', frame: 'hookb', when: r => on(r, j, 'strap') }, { who: 0, j, on: 'the door sill', frame: 'hl', when: r => on(r, j, 'sill') }]),
  { who: 0, j: 'aR', on: 'the door sill', frame: 'hl', when: r => !says(r) && r.pin.includes('aR') && r.mode !== 'skid' }, { who: 0, j: 'aL', on: 'the hook', frame: 'hookhl', when: r => !says(r) && r.pin.includes('aL') }];
module.exports = { FEET, HANDS, DOOR: [...FEET, ...HANDS] };
