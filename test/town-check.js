// The flood town as the game builds it, checked for what a rework can break: node test/town-check.js [seed...] [--quiet] [--root worktree]
// Test-side only. Every shape is read from the sim's own structures after it has built the town (sim.decks: each with pos, yaw, hw, half, bare, type and its solid boxes and their flags;
// sim.town.lamps; sim.people), never from a building's name, so it goes on working when the buildings come from another table or look different.
//   1. GAPS   every pair of standable roofs nearer than 8 m: the gap, the drop, and whether the game's own leap crosses it (the leap is read from js/storm/ships.js, see LEAP below).
//   2. WIRES  every pole, wire, arm and lamp against every building, roof box and tree: closest clearance, FAIL under 0.3 m.
//   3. SPOTS  everybody's starting place: something real under them, not inside anything, and open to the winch (no wire, arm, lamp, leaves or spire within 2 m of them overhead).
//   4. GROUND is the drawn valley ground the ground people stand on? (one shared source, Rescue.valleyNet, or two copies)
// One summary line per seed and one at the end; exit code 1 when anything FAILs.
const fs = require('fs'), path = require('path'), args = process.argv.slice(2), ri = args.indexOf('--root'), root = ri >= 0 ? path.resolve(args[ri + 1]) : path.join(__dirname, '..'), quiet = args.includes('--quiet'), seeds = args.filter((a, i) => /^\d+$/.test(a) && (ri < 0 || i !== ri + 1)).map(Number);
const warn = console.warn; console.warn = () => {}; require(path.join(root, 'js/math.js')); require(path.join(root, 'js/water.js')); globalThis.THREE = require(path.join(root, 'vendor/three.min.js')); console.warn = warn;
for (const f of ['sim', 'limp', 'ships', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai', 'rig-ai']) { const p = path.join(root, 'js/storm', f + '.js'); if (fs.existsSync(p)) (0, eval)(fs.readFileSync(p, 'utf8')); }
const NEAR = 8, CLEAR = .3, OVER = 2, fx = (v, n = 2) => v.toFixed(n);

// LEAP: the game has no named constant for a jump off a roof edge. It is three literals in js/storm/ships.js where a leap starts ("d.leap = true"): speed out from the edge, speed up, and the share of the
// runner's own speed that is kept. They are read from the source here, so a change to the jump changes this check with it. Gravity is G in js/storm/sim.js.
const LEAP = (() => { if (Rescue.LEAP) return { ...Rescue.LEAP, g: 9.81, run: Rescue.WALK ? Rescue.WALK.bare || Rescue.WALK.free : 3, line: 'LEAP', read: true }; const src = fs.readFileSync(path.join(root, 'js/storm/ships.js'), 'utf8'), at = src.indexOf('d.leap = true'), seg = at < 0 ? '' : src.slice(at, at + 400), m = seg.match(/v\.x \* ([\d.]+) \+ o\.x \* ([\d.]+)[\s\S]*?\+ ([\d.]+); \}/), g = (fs.readFileSync(path.join(root, 'js/storm/sim.js'), 'utf8').match(/const G = ([\d.]+)/) || [])[1];
  const line = at < 0 ? 0 : src.slice(0, at).split('\n').length, run = Rescue.WALK ? Rescue.WALK.bare || Rescue.WALK.free : 3; return m ? { keep: +m[1], out: +m[2], up: +m[3], g: +(g || 9.81), run, line, read: true } : { keep: .3, out: 4.6, up: 4.4, g: +(g || 9.81), run, line, read: false }; })();
// how far a leap carries, landing `drop` metres lower (negative: higher). null when it cannot get that high
const reach = (drop, running) => { const d = LEAP.up * LEAP.up + 2 * LEAP.g * drop; if (d < 0) return null; return (LEAP.out + (running ? LEAP.keep * LEAP.run : 0)) * (LEAP.up + Math.sqrt(d)) / LEAP.g; };

// A box of a deck, in the world: its four corners on the ground plan, and its bottom and top
const shape = (d, b, what) => { const c = Math.cos(d.yaw || 0), s = Math.sin(d.yaw || 0), P = (x, z) => { const w = d.world(x, 0, z, new THREE.Vector3()); return [w.x, w.z]; }; return { d, what, y0: d.pos.y + b.y0, y1: d.pos.y + b.y1, pts: [P(b.x0, b.z0), P(b.x1, b.z0), P(b.x1, b.z1), P(b.x0, b.z1)], flags: b }; };
const segD = (p, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], l = vx * vx + vz * vz, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / l)) : 0; return Math.hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vz * t); };
const inside = (p, q) => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); if (c > 0) s++; else if (c < 0) s--; } return Math.abs(s) === q.length; };
const flat = (A, B) => { if (A.some(p => inside(p, B)) || B.some(p => inside(p, A))) return 0; let m = 1e9; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m = Math.min(m, segD(A[i], B[j], B[(j + 1) % 4]), segD(B[j], A[i], A[(i + 1) % 4])); return m; }; // 0 when the plans overlap (corner inside the other; a plain cross of two long thin boxes is caught by the edge distances reaching 0 only at a crossing, so test that too)
const cross = (A, B) => { const ccw = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = A[i], b = A[(i + 1) % 4], c = B[j], e = B[(j + 1) % 4]; if (ccw(a, b, c) * ccw(a, b, e) < 0 && ccw(c, e, a) * ccw(c, e, b) < 0) return true; } return false; };
const gap = (a, b) => { const h = cross(a.pts, b.pts) ? 0 : flat(a.pts, b.pts), v = Math.max(0, a.y0 - b.y1, b.y0 - a.y1); return { h, v, d: Math.hypot(h, v) }; };
const name = d => d.id || d.name || d.type || d.kind, label = s => name(s.d) + (s.what ? ' ' + s.what : '');
const flagOf = b => Object.keys(b).find(k => !/^[xyz][01]$/.test(k) && k !== 'air' && k !== 'slab') || 'box';

function check(seed) {
  Dice.seed(seed); const s = new Rescue.Sim('squall', { hold: true, mission: 'flood' }), T = s.town, out = [], fails = [], say = t => { if (!quiet) out.push(t); }, fail = t => { fails.push(t); out.push('FAIL ' + t); };
  const decks = s.decks.filter(d => d.kind === 'roof' && !d.gone && d.solid), isLine = d => d.solid.some(b => b.wire || b.arm), standable = decks.filter(d => !d.bare);
  const shapes = d => d.solid.map(b => shape(d, b, flagOf(b)));
  // 1. gaps between standable roofs
  const foot = d => shape(d, { x0: -d.hw, x1: d.hw, y0: 0, y1: 0, z0: -d.half, z1: d.half }, 'roof'); let pairs = 0, leapable = 0;
  say(`LEAP (js/storm/ships.js line ${LEAP.line}${LEAP.read ? '' : ', NOT READ, defaults used'}): out ${LEAP.out} m/s, up ${LEAP.up} m/s, keeps ${LEAP.keep} of the runner's ${LEAP.run} m/s, G ${LEAP.g}: level reach ${fx(reach(0, false))} m standing, ${fx(reach(0, true))} m running`);
  for (let i = 0; i < standable.length; i++) for (let j = i + 1; j < standable.length; j++) { const a = standable[i], b = standable[j], g = flat(foot(a).pts, foot(b).pts); if (g >= NEAR) continue; pairs++; const hi = a.pos.y >= b.pos.y ? a : b, lo = hi === a ? b : a, drop = hi.pos.y - lo.pos.y, dn = reach(drop, true), up = reach(-drop, true), okD = dn !== null && dn >= g, okU = up !== null && up >= g; if (okD || okU) leapable++;
    say(`gap  ${name(hi)} -> ${name(lo)}: ${fx(g)} m across, ${fx(drop)} m down. Leap down reaches ${dn === null ? '-' : fx(dn)} m: ${okD ? 'CROSSES' : 'short'}; back up ${up === null ? 'cannot climb that' : fx(up) + ' m: ' + (okU ? 'CROSSES' : 'short')}${g === 0 ? ' (TOUCHING OR OVERLAPPING)' : ''}`); }
  // 2. poles, wires, arms and lamps against everything else
  const lines = decks.filter(isLine).flatMap(shapes), others = decks.filter(d => !isLine(d)).flatMap(shapes); let lampNote = '';
  const lamps = (T && T.lamps || []).map((l, i) => ({ d: { id: 'lamp' + i }, what: 'post (ASSUMED 6 m, 0.15 m)', y0: -9, y1: 6, pts: [[l[0] - .15, l[1] - .15], [l[0] + .15, l[1] - .15], [l[0] + .15, l[1] + .15], [l[0] - .15, l[1] + .15]], flags: { lamp: 1 } }));
  if (lamps.length) lampNote = `${lamps.length} street lamps have NO SHAPE in the sim (sim.town.lamps is positions only; arm and lantern are drawn in townart.js): checked as a bare post, arm and lantern NOT checked`;
  let tight = 0, worst = null; for (const a of [...lines, ...lamps]) { let best = null; for (const b of others) { const g = gap(a, b); if (!best || g.d < best.g.d) best = { g, b }; } if (!best) continue; if (!worst || best.g.d < worst.g.d) worst = { ...best, a };
    if (best.g.d < CLEAR) { tight++; fail(`wire ${label(a)} is ${fx(best.g.d)} m from ${label(best.b)}${best.g.d === 0 ? ' (THROUGH IT)' : ''}`); } else if (best.g.d < 2) say(`wire ${label(a)}: nearest ${label(best.b)} at ${fx(best.g.d)} m`); }
  // 3. where everybody starts
  const overhead = [...decks.flatMap(shapes).filter(q => q.flags.wire || q.flags.arm || q.flags.air), ...lamps]; let spots = 0, badSpots = 0;
  for (const d of s.people) { if (d.state === 'lost' || d.state === 'safe' || d.state === 'aboard') continue; spots++; const c = d.f.c, feet = Math.min(d.p.fL.y, d.p.fR.y, d.f.hip.y), head = d.p.hd.y, pt = [c.x, c.z], why = [];
    // something real under them: a floor of some deck within 0.6 m under the feet or hips, or (sat on something in the street) a box top or a stuck vehicle within 1.5 m
    let under = 1e9, on = ''; for (const k of s.decks) { if (k.gone || !k.floor || !k.local) continue; const l = k.local(c, new THREE.Vector3()), f = k.floor(l.x, l.y + .3, l.z); if (f > -50) { const y = k.world(l.x, f, l.z, new THREE.Vector3()).y, e = feet - y; if (Math.abs(e) < Math.abs(under)) { under = e; on = name(k); } } }
    if (Math.abs(under) > .6 && d.car) on = 'their own car (sim: d.car)'; else if (Math.abs(under) > .6) { let near = 1e9, what = ''; for (const q of decks.flatMap(shapes)) { const h = inside(pt, q.pts) ? 0 : Math.min(...q.pts.map((p, i) => segD(pt, p, q.pts[(i + 1) % 4]))), v = Math.max(0, q.y0 - head, feet - q.y1), e = Math.hypot(h, v); if (e < near) { near = e; what = label(q); } } for (const k of (T && T.stuck) || []) { const e = Math.hypot(k[1] - c.x, k[2] - c.z); if (e < near) { near = e; what = 'stuck ' + k[0]; } }
      if (near > 1.5) why.push(`nothing to stand or sit on (nearest ${what || 'nothing'} ${fx(near)} m)`); else on = what + ' (sat or holding, ' + fx(near) + ' m)'; }
    for (const q of decks.flatMap(shapes)) { if (q.flags.air || q.flags.wire) continue; if (inside(pt, q.pts) && c.y > q.y0 + .15 && c.y < q.y1 - .15) { const l = q.d.local(c, new THREE.Vector3()), f = q.d.floor ? q.d.floor(l.x, l.y + .3, l.z) : -99; if (q.flags.body && f > -50 && l.y >= f - .2) continue; /* on a pitched roof the middle of the body is above the eaves: that is on it, not in it */ why.push(`INSIDE ${label(q)}`); break; } }
    for (const q of overhead) { if (q.y1 < head) continue; const h = inside(pt, q.pts) ? 0 : Math.min(...q.pts.map((p, i) => segD(pt, p, q.pts[(i + 1) % 4]))); if (h < OVER) { why.push(`${label(q)} ${fx(h)} m off, overhead (top ${fx(q.y1 - head)} m over the head): the winch cannot come straight down`); break; } }
    if (why.length) { badSpots++; fail(`spot ${d.name} (${d.state}) at ${fx(c.x, 1)}, ${fx(c.y, 1)}, ${fx(c.z, 1)}: ${why.join('; ')}`); } else say(`spot ${d.name} (${d.state}) on ${on}, feet ${fx(under > 1e8 ? 0 : under)} m over it: ok`); }
  // 4. the ground
  const art = fs.existsSync(path.join(root, 'js/storm/townart.js')) ? fs.readFileSync(path.join(root, 'js/storm/townart.js'), 'utf8') : '', N = Rescue.valleyNet, own = /const rawH = \(x, z\) =>/.test(art); let ground;
  if (N && N.height && !own) { let w = 0; const F = s.decks.find(k => k.kind === 'field') || null; if (F) for (let x = -60; x <= 60; x += 7) for (let z = -60; z <= 60; z += 7) { const h = N.height(F.pos.x + x, F.pos.z + z); if (h > -5) w = Math.max(w, Math.abs(F.level(x, z) - h)); } ground = `ground SHARED: the drawing reads Rescue.valleyNet.height, the same function people stand on (worst gap ${fx(w)} m${F ? '' : ', by construction'})`; say(ground); }
  else { ground = `ground NOT SHARED: ${N ? 'Rescue.valleyNet exists but townart.js still has its own height' : 'no Rescue.valleyNet; townart.js and town.js each have their own height'}. Drawn against stood-on ground cannot be compared test-side (measured with handover/tools/body/hill-gap.js on v0.5.55: 8.28 m at the railway)`; fail(ground); }
  if (lampNote) say('note ' + lampNote);
  const sum = `seed ${seed}: ${decks.length} shapes' decks (${standable.length} standable), roof pairs under ${NEAR} m ${pairs} (a leap crosses ${leapable}), wires/poles/lamps ${lines.length + lamps.length} checked, under ${CLEAR} m ${tight}${worst ? ' (closest ' + fx(worst.g.d) + ' m: ' + label(worst.a) + ' to ' + label(worst.b) + ')' : ''}, spots ${spots} (bad ${badSpots}), ${ground.split(':')[0]}; FAIL ${fails.length}`;
  return { out, fails, sum };
}
let total = 0; const sums = []; for (const seed of seeds.length ? seeds : [1, 2, 3]) { const r = check(seed); console.log(`--- seed ${seed}`); for (const l of r.out) console.log(l); console.log(r.sum); sums.push(r.sum); total += r.fails.length; }
console.log(`town-check: ${total ? 'FAIL ' + total : 'ok'} over ${sums.length} seed${sums.length > 1 ? 's' : ''}`); process.exit(total ? 1 : 0);
