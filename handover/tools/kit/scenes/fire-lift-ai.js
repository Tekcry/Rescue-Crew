// Fire: the player is a firefighter in the street; the AI at the ladder truck, left to itself, runs the basket up to somebody waving at a front window on the third floor. Folded in from the old one-off handover/tools/lift-pics.js (its set-up: the fire put out, everybody else safe, one person kept waving at the window).
module.exports = {
  name: 'fire-lift-ai', area: 'fire', title: 'Fire: the AI works the ladder truck to somebody waving at a window',
  mission: 'fire', weather: 'squall', seed: 3, crew: ['firefighter'],
  steps: 480, every: 40,
  clip: 'fire',
  setup: () => { go(20); const s = S(), T = s.tower, F = Fire.F; T.b.fill(0); T.h.fill(0); T.e.fill(0); for (const z of T.zones) { z.T = z.S = z.U = z.M = 0; z.sealed = false; z.o = 1; } s.mains = true; s.rules = () => { };
    const q = T.ports.find(q => q.kind === 'window' && q.wall.at === Fire.Z1 && q.k === 3 && Math.abs(q.x) < 6), z = q.za || q.zb, m = s.people.find(m => !m.dog && !m.shut && !m.trap && !m.heavy) || s.people.find(m => !m.dog); m.shut = m.trap = null; m.asleep = m.faint = false; for (const o of s.people) if (o !== m) { o.state = 'safe'; o.place(V3(40, 1, 40), V3(0, 0, 1)); } q.open = 1;
    const keep = i => { m.state = 'in'; m.plight = 'wave'; m.zone = z; if (i % 6 === 0) { m.place(V3(q.x, q.k * F + m.tall, q.z - .6), V3(0, 0, 1)); if (m.frame) m.frame(); } }; for (let i = 0; i < 360; i++) { keep(i); go(1); } /* six seconds for the AI to get going; the next eight are watched */
    const op = s.seat || s.crew.find(d => d.role === 'truck') || s.crew[0]; Kit.watch = [op]; Kit.names = ['operator (AI)']; /* the person at the window is put back at the sill every sixth step by this set-up, as the old tool did: their joints jump because of that, so they are not watched */
    Kit.act = i => { keep(i); St().night = false; /* day light for the pictures, as the old tool set it: the mission itself is at night */ }; Kit.label = () => 'basket ' + (s.lift.pos.x - q.x).toFixed(1) + ' m along, ' + (s.lift.pos.y - q.k * F).toFixed(1) + ' m up from the window sill floor'; return { op: op.role, human: !!op.human, mode: op.own && op.own.mode, lift: [s.lift.pos.x - q.x, s.lift.pos.y - q.k * F] }; },
  views: { front: { level: [0, .6, 3.4], fov: 44 }, side: { level: [3.4, .6, 0], fov: 44 }, back: { level: [0, 1.2, -3.4], fov: 44 }, other: () => { const s = S(), l = s.lift.pos; return [[l.x + 9, l.y + 3, l.z + 12], [l.x, l.y + .5, l.z - 2], 44]; } },
  viewNotes: { front: 'of the operator at the truck', other: 'the basket and the window from the street side (the watched operator is not in this view)' }
};
