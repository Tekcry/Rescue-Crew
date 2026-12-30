// Is every body in a pose a person can be in? The joint-limit tool (handover/tools/joints.js) run on a short scripted set of moves, every body in the simulation read at every step:
// elbows and knees bent backwards or folded past range, shoulders, hips, neck, wrists, ankles and spine past human range, limbs longer or shorter than their bones,
// hands and feet where the body cannot reach, joints that jump in one step. The limits and their source are at the top of handover/tools/joints.js; the moves are in handover/tools/joints-moves.js.
// It LISTS what is wrong in the game today and does not fail for it. It fails (exit 1) only if the tool itself breaks: a move that does not run, no body read,
// a pose bent wrongly on purpose that is not reported, or a plain standing pose that is.
// node test/joints.js [move ...]      N=3 moves at a time. SHORT=1 prints the ten worst of each move, not all.
const path = require('path'), root = path.join(__dirname, '..'), Joints = require(path.join(root, 'handover/tools/joints.js')), N = +process.env.N || 3; let broke = 0;
const say = (ok, t) => { if (!ok) broke++; console.log((ok ? 'ok   ' : 'BROKE ') + t); };
let M; try { M = require(path.join(root, 'handover/tools/joints-moves.js')); require('playwright'); } catch (e) { say(false, 'no browser to run the moves in: ' + e.message.split('\n')[0]); process.exit(1); }
// ---------- 1. the tool on poses bent wrongly on purpose ----------
// Each: [what it is, how the pose is bent, what the line must say]. On the standing model here, and below on a real body in the running game.
const { add, sub, mul, unit } = Joints.v;
const WRONG = [
  ['knee bent backwards', (p, z, F) => { p.fL = add(p.kL, mul(unit(add(unit(sub(p.kL, p.hL)), mul(F.fwd, .6))), z.shin)); }, /left knee bent backwards/],
  ['elbow bent backwards', (p, z, F) => { p.aL = add(p.eL, mul(unit(add(unit(sub(p.eL, p.sL)), mul(F.fwd, -.6))), z.forearm)); }, /left elbow bent backwards/],
  ['arm stretched', (p, z, F) => { p.aR = add(p.aR, mul(unit(sub(p.aR, p.eR)), .12)); }, /right forearm longer than its bone/],
  ['neck turned right round', (p, z, F, sk) => { sk.face = mul(F.fwd, -1); }, /neck head turned round/],
  ['hand out of reach', (p, z, F, sk) => { sk.targets.push({ j: 'aL', at: add(p.sL, add(mul(F.fwd, .9), mul(F.up, .5))), what: 'where it is pinned' }); }, /left hand where it is pinned is out of reach/],
  ['knee folded past range', (p, z, F) => { p.fR = add(p.kR, mul(unit(add(mul(F.up, 1), mul(F.fwd, -.25))), z.shin)); }, /right knee folded/],
  ['thigh out to the side past range', (p, z, F) => { const t = unit(add(mul(F.up, -.4), mul(F.right, 1))); p.kR = add(p.hR, mul(t, z.thigh)); p.fR = add(p.kR, mul(t, z.shin)); }, /right hip thigh out to the side/]
];
console.log('== The tool itself: poses bent wrongly on purpose, on the standing model');
{ const f = Joints.check(Joints.standing()); say(!f.length, 'a plain standing pose reports nothing' + (f.length ? ': ' + f.map(x => Joints.line(x)).join('; ') : '')); console.log('joints: ' + f.length + ' over');
  for (const [what, bend, must] of WRONG) { const sk = Joints.standing(); bend(sk.pts, sk.sizes, Joints.frame(sk.pts), sk); const l = Joints.check(sk).map(x => Joints.line(x)), hit = l.find(x => must.test(x)); say(!!hit, what + ': ' + (hit || 'NOT REPORTED (' + l.join('; ') + ')')); } }

(async () => {
  const b = await M.launch();
  // ---------- 2. the same on a real body in the running game: a firefighter stood in the street ----------
  console.log('\n== The tool itself: the same on a real body in the running game (a firefighter stood in the street, the fire)');
  try { const o = await M.open(b, 'walk-flat'), r = await o.p.evaluate(src => { const WRONG = eval(src), d = JT.me, { add, sub, mul, unit } = Joints.v, out = []; go(30); const keep = d.all.map(q => [q.x, q.y, q.z]), back = () => { d.all.forEach((q, i) => { [q.x, q.y, q.z] = keep[i]; }); d.pm = null; };
      const lines = (opt, more) => { const sk = Joints.read(d, opt); if (more) more(sk); return Joints.check(sk).map(x => Joints.line(x)); }; out.push({ what: 'standing', lines: lines({ who: 'Firefighter' }) });
      for (const [what, , must] of WRONG) { const sk = Joints.read(d), p = sk.pts, z = sk.sizes, F = Joints.frame(p), put = (j, v) => { const q = d.p[j]; q.x = v[0]; q.y = v[1]; q.z = v[2]; }; let opt = { who: 'Firefighter' };
        if (what === 'knee bent backwards') put('fL', add(p.kL, mul(unit(add(unit(sub(p.kL, p.hL)), mul(F.fwd, .6))), z.shin))); if (what === 'elbow bent backwards') put('aL', add(p.eL, mul(unit(add(unit(sub(p.eL, p.sL)), mul(F.fwd, -.6))), z.forearm))); if (what === 'arm stretched') put('aR', add(p.aR, mul(unit(sub(p.aR, p.eR)), .12)));
        if (what === 'neck turned right round') opt.face = mul(F.fwd, -1); if (what === 'hand out of reach') { const t = add(p.sL, add(mul(F.fwd, .9), mul(F.up, .5))); d.pm = [[d.p.aL, d.p.aL.x, d.p.aL.y, d.p.aL.z, t[0], t[1], t[2]]]; } /* as js/storm/seats.js pins a hand: the particle, and where in the world it is held */
        if (what === 'knee folded past range') put('fR', add(p.kR, mul(unit(add(F.up, mul(F.fwd, -.25))), z.shin))); if (what === 'thigh out to the side past range') { const t = unit(add(mul(F.up, -.4), F.right)); put('kR', add(p.hR, mul(t, z.thigh))); put('fR', add(add(p.hR, mul(t, z.thigh)), mul(t, z.shin))); }
        out.push({ what, must: must.source, lines: lines(opt) }); back(); } return out; }, '[' + WRONG.map(w => `[${JSON.stringify(w[0])}, null, ${w[2]}]`).join(',') + ']');
    for (const x of r) { if (x.what === 'standing') { say(!x.lines.length, 'stood still, as the game stands them: reports nothing' + (x.lines.length ? ': ' + x.lines.join('; ') : '')); console.log('joints: ' + x.lines.length + ' over'); continue; } const hit = x.lines.find(l => new RegExp(x.must).test(l)); say(!!hit, x.what + ': ' + (hit || 'NOT REPORTED (' + x.lines.join('; ') + ')')); }
    await o.c.close(); } catch (e) { say(false, 'the poses on a real body did not run: ' + String(e.message).split('\n')[0]); }
  // ---------- 3. the moves: what is in the game today ----------
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(M.MOVES), res = {}; let next = 0;
  await Promise.all(Array.from({ length: Math.min(N, names.length) }, async () => { while (next < names.length) { const n = names[next++]; try { res[n] = await M.run(b, n); } catch (e) { res[n] = { error: String(e.message).split('\n')[0] }; } } }));
  const sum = [];
  for (const n of names) { const r = res[n]; console.log('\n== ' + n + ': ' + (M.MOVES[n] ? M.MOVES[n].title : ''));
    if (r.error) { say(false, n + ' did not run: ' + r.error); continue; }
    say(r.steps > 0 && r.bodies.length > 0 && !r.errs.length, n + ': ' + r.steps + ' steps, ' + r.bodies.length + ' bodies read at every step (' + r.bodies.join(', ') + ')' + (r.hidden && r.hidden.length ? '; not drawn at some or all steps, and not read then: ' + r.hidden.join(', ') : '') + (r.info ? ', ' + JSON.stringify(r.info) : '') + (r.errs.length ? '; errors on the page: ' + r.errs.slice(0, 3).join(' | ') : ''));
    if (r.info && r.info.began === false) say(false, n + ': the move never began');
    const l = r.lines, show = process.env.SHORT ? l.slice(0, 10).concat(l.length > 11 ? ['... ' + (l.length - 11) + ' more'] : []).concat(l.length > 10 ? [l[l.length - 1]] : []) : l; console.log(show.join('\n')); sum.push([n, r.list.length, r.list[0]]); }
  console.log('\n== In short: faults listed per move (these are in the game today; they do not fail this run)'); for (const [n, k, w] of sum) console.log(String(k).padStart(4) + ' over  ' + n + (w ? '   worst: ' + w.who + ' ' + w.joint + ' ' + w.what + ' ' + w.figure + ' ' + w.unit + ' (limit ' + w.limit + ' ' + w.unit + ')' : ''));
  console.log('\n' + (broke ? 'THE TOOL BROKE: ' + broke + ' check' + (broke > 1 ? 's' : '') + ' of the tool itself failed' : 'the tool ran to the end: every pose bent on purpose was reported, standing reported nothing, every move ran')); await b.close(); process.exit(broke ? 1 : 0);
})().catch(e => { console.log('BROKE ' + e.message); process.exit(1); });
