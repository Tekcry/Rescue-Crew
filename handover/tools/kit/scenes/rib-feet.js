// Boots and fins on the deck of the rescue boat (the RIB) under way in the flood: one at the wheel driving, the watched one stood in the bow. The boat is put away in the game today (js/rescues.js: flood boat false): the scene switches it on before the game starts, in the page only.
module.exports = {
  name: 'rib-feet', area: 'deck', title: 'Feet on the deck of the rescue boat under way: stood in the bow',
  mission: 'flood', weather: 'storm', seed: 3, crew: ['boat', 'boat'],
  before: () => { RESCUES.flood.boat = true; },
  steps: 360, every: 30,
  clip: { hook: false, deck: 2.5 },
  setup: () => { const s = S(); let n = 0; while (!(s.rib && s.rib.helm) && n++ < 600) go(1); go(60); const r = s.rib, L = s.swimmers || [], d = L.find(o => o !== (r && r.helm) && o.g === r) || L.find(o => o !== (r && r.helm)) || L[0];
    Kit.soles = true; Kit.watch = [d]; Kit.names = ['Bow crew']; AA.tracks = Kit.watch; AA.names = Kit.names; const helm = r && r.helm ? r.helm.n : 0;
    Kit.act = i => { hold(7, i >= 30 && i < 300, helm); hold(6, i >= 300 && !!r && Math.hypot(r.v.x, r.v.z) > .8, helm); /* off the power the boat ran on at 7 m/s into a tree 3 s after the last watched step and threw the bow crew over the tube: the helm now brings it to a stop */ stick(i >= 150 && i < 240 ? .8 : 0, i >= 30 && i < 300 ? -1 : 0, helm); }; Kit.label = i => (d.g === r ? 'on the boat' : 'NOT ON THE BOAT') + ', boat ' + (r ? Math.hypot(r.v.x, r.v.z).toFixed(1) : '?') + ' m/s' + (i >= 150 && i < 240 ? ', turning' : '');
    return { rib: !!r, helm: !!(r && r.helm), onBoat: !!(r && d && d.g === r), swimmers: L.length, mode: d && d.mode }; },
  planted: [{ who: 0, j: 'fL', on: 'the deck of the boat', frame: 'gl', when: 'step' }, { who: 0, j: 'fR', on: 'the deck of the boat', frame: 'gl', when: 'step' }],
  views: { front: { feet: [.8, 1.6, 1.9], aim: [0, .05, 0], fov: 30, own: true, clear: false }, side: { feet: [1.9, 1.4, .1], aim: [0, .05, 0], fov: 30, own: true, clear: false }, back: { feet: [.9, 1.7, -1.5], aim: [0, .05, .1], fov: 30, own: true, clear: false }, other: { feet: [2.9, 1.9, -2.6], aim: [0, .7, 0], fov: 36, own: true } /* cleared: 4 m off the boat a house can stand between in the flooded street */ },
  viewNotes: { front: 'from over the bow, a little to one side of the bow lamp, looking down into the boat at the boots (a level view is hidden by the tubes); all four views are fixed to the boat, not to the way the body faces', side: 'from over the tube, looking down at the boots', back: 'from over the shoulder on the starboard quarter, looking down at the boots', other: 'the whole body from off the starboard quarter, 4 m away and above the tubes (from the wheel the console and the helm crew are in the way)' }
};
