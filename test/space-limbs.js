// Arms and legs: bones that keep their length, joints that stay within what a joint does, hands that are on what they hold,
// and how far any of it is inside a wall, a rail or somebody else.  node test/space-limbs.js [seed ...]
const fs = require('fs'), path = require('path'); console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js');
for (const f of ['storm/sim', 'storm/limp', 'space/shipart', 'space/station', 'space/move', 'space/climb', 'space/lanyard', 'space/limbs', 'space/ship', 'space/sim', 'space/rescue', 'space/tool', 'space/faults', 'space/perils', 'space/leave', 'space/ai', 'space/hazard']) (0, eval)(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'));
Space.FULL = false; const { SpaceSim, PARTS } = Space, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), n = V(); let bad = 0; const say = (ok, t, m = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t, m); };
// What is allowed. IN: the share of samples more than 2 cm inside something, and more than 5 cm (the aim is none; these are where it stands, so that it gets no worse)
const BONE = .012, FOLD = .45, HELD = .2, IN = { wall: [.012, .004], rail: [.009, .005], folk: [.003, .002], head: [.012, .008] };
const SEG = [['up', 's', 'e', 'arm', 0], ['fore', 'e', 'a', 'arm', 1], ['thigh', 'h', 'k', 'leg', 0], ['shin', 'k', 'f', 'leg', 1]], seeds = process.argv.slice(2).map(Number).filter(x => x > 0), st = {}, far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const add = (k, e, why) => { const q = st[k] || (st[k] = { n: 0, b2: 0, b5: 0, m: 0, at: '' }); q.n++; if (e > .02) q.b2++; if (e > .05) q.b5++; if (e > q.m) { q.m = e; q.at = why(); } };
let stretch = 0, fold = 9, foldAt = '', held = 0, holds = 0, off = 0, N = 0;
for (const seed of seeds.length ? seeds : [1, 4]) {
  Dice.seed(seed); const s = new SpaceSim('squall', { moored: true, crew: [1, 2] }); s.crew.forEach((d, i) => d.buddy = new SpaceMate(i)); const t0 = Date.now();
  for (let i = 0; i < 240 * 60 && !s.over && Date.now() - t0 < 40000; i++) {
    s.step({ crew: s.crew.map(d => d.buddy.think(s)) }); s.events.length = 0; if (i % 6) continue;
    for (const d of s.dolls) {
      if (d.gone || d.state === 'lost' || d.z.base) continue; N++; const z = d.z, T = Space.thick(d), p = d.p, A = d.nigh || { rails: [], racks: [], folk: [] }, why = q => () => `${d.name}, seed ${seed}, ${s.t.toFixed(1)} s, at ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)}${s.limp(d) ? ', limp' : ''}${z.by ? ', led' : ''}`;
      const wall = (q, r) => { const e = r - (z.inn ? s.st.room(q.x, q.y, q.z, 0, s.st.open, n) : s.st.off(q, n)); return e > .8 ? 0 : e; };
      for (const S of ['L', 'R']) {
        for (const [k, a, b, limb, i2] of SEG) { // ---- inside anything
          const r = T[k], P = p[a + S], Q = p[b + S]; let m = 0, mr = 0, mp = 0;
          for (let u = .15; u <= 1.001; u += .17) {
            const q = V(P.x + (Q.x - P.x) * u, P.y + (Q.y - P.y) * u, P.z + (Q.z - P.z) * u); m = Math.max(m, wall(q, r));
            for (const l of A.rails) { const t = Math.max(0, Math.min(l.l, (q.x - l.a.x) * l.d.x + (q.y - l.a.y) * l.d.y + (q.z - l.a.z) * l.d.z)), dd = Math.hypot(q.x - l.a.x - l.d.x * t, q.y - l.a.y - l.d.y * t, q.z - l.a.z - l.d.z * t), h = z.at[S]; if (k === 'fore' && h && h.distanceTo(q) < .3) continue; /* the rail it has hold of */ mr = Math.max(mr, r + .024 - dd); }
            for (const m2 of A.folk) { if (m2 === z.by || m2.z.by === d || z.g.L && z.g.L.d === m2 || z.g.R && z.g.R.d === m2) continue; /* whoever they have hold of */ for (const [a2, r2] of PARTS) { const c = m2.z.c, sp = m2.spine; mp = Math.max(mp, r + r2 * m2.S - Math.hypot(q.x - c.x - sp.x * a2 * m2.S, q.y - c.y - sp.y * a2 * m2.S, q.z - c.z - sp.z * a2 * m2.S)); } }
          }
          add('wall', m, why(P)); add('rail', mr, why(P)); add('folk', mp, why(P));
          stretch = Math.max(stretch, Math.abs(far(P, Q) - d.D[limb][i2] * d.S)); // ---- bones
        }
        for (const [limb, a, b] of [['arm', 's', 'a'], ['leg', 'h', 'f']]) { const len = (d.D[limb][0] + d.D[limb][1]) * d.S, f = far(p[a + S], p[b + S]) / len; if (f < fold) { fold = f; foldAt = why(p[a + S])() + ', ' + limb; } } // ---- joints
        const h = z.at[S], l = z.rl && z.rl[S]; const from = (q, l) => { const t = Math.max(0, Math.min(l.l, (q.x - l.a.x) * l.d.x + (q.y - l.a.y) * l.d.y + (q.z - l.a.z) * l.d.z)); return Math.hypot(q.x - l.a.x - l.d.x * t, q.y - l.a.y - l.d.y * t, q.z - l.a.z - l.d.z * t); }; if (h && l && z.sw !== S && z.hand && z.hand[S].k === 'rail' && !z.task && from(p['s' + S], l) < (d.D.arm[0] + d.D.arm[1]) * d.S) { holds++; const g = from(p['a' + S], l); if (g > HELD && process.env.WHY) console.log(d.name, seed, s.t.toFixed(1), 'wrist', g.toFixed(2), 'shoulder to rail', from(p['s' + S], l).toFixed(2), 'to hold', far(p['s' + S], h).toFixed(2), 'fist', z.fist && z.fist[S], 'lead', z.lead, 'room', z.room, 'tk', (z.off['a' + S].k || 0).toFixed(2), 'own', !!d.own, 'limp', s.limp(d)); /* the wrist, from the rail: a hand slides along it when the body gets ahead */ if (g > HELD) off++; held = Math.max(held, g); } // ---- a closed hand
      }
      add('head', wall(p.hd, .2 * d.S), why(p.hd));
    }
  }
}
say(N > 3000, 'bodies looked at', `${N}`);
say(stretch < BONE, 'no bone is longer or shorter than it is', `${(stretch * 100).toFixed(1)} cm at most`);
say(fold > FOLD, 'no elbow or knee folds further than a joint does', `hand or foot never nearer than ${(fold * 100).toFixed(0)}% of the limb's length (${foldAt})`);
say(holds > 500 && off / holds < .02, 'a hand that has closed on a rail within its reach is on it', `${holds} looks, ${(off / holds * 100).toFixed(2)}% with the wrist more than ${HELD * 100} cm from it, ${(held * 100).toFixed(0)} cm at most`);
for (const k in IN) { const q = st[k], [a, b] = IN[k]; say(q.b2 / q.n <= a && q.b5 / q.n <= b, `${k === 'head' ? 'a head in a wall' : k === 'folk' ? 'a limb in somebody else' : 'a limb in a ' + k}`.padEnd(24), `over 2 cm ${(q.b2 / q.n * 100).toFixed(2)}% (${(a * 100).toFixed(1)}%), over 5 cm ${(q.b5 / q.n * 100).toFixed(2)}% (${(b * 100).toFixed(1)}%), worst ${(q.m * 100).toFixed(0)} cm: ${q.at}`); }
process.exit(bad ? 1 : 0);
