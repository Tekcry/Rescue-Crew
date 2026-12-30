// Joint limits: is every body in the simulation in a pose a person can be in?
// Reads the 14 joints of a body (js/storm/sim.js Doll: d.p, the same body in the sea, the fire and space) straight from the simulation at any step and lists what is past human range.
// Works in the page (globalThis.Joints, add it with addScriptTag) and in node (require). How to call it: handover/tools/JOINTS.md.
//
// ---------- THE LIMITS ----------
// Degrees, from the neutral standing position. Source: American Academy of Orthopaedic Surgeons, "Joint Motion: Method of Measuring and Recording" (1965), the table of average ranges
// that Norkin & White, "Measurement of Joint Motion: A Guide to Goniometry", reprints. Where the AMA "Guides to the Evaluation of Permanent Impairment" gives a wider figure it is named.
// The task's own figures (not from a book) are marked TASK.
(function (root) {
'use strict';
const LIMITS = {
  elbowBack: 5,      // TASK: an elbow bent the wrong way by more than about 5 (AAOS: extension 0, up to 10 of hyperextension is seen in loose joints)
  elbowFold: 150,    // AAOS elbow flexion 150
  kneeBack: 5,       // TASK: as the elbow (AAOS: knee extension 0, up to 10 of hyperextension)
  kneeFold: 135,     // AAOS knee flexion 135
  shoulderBack: 60,  // AAOS shoulder extension 60: the upper arm behind the body, arm below the shoulder
  shoulderBackHigh: 45, // AAOS horizontal extension 45: the upper arm behind the body, arm at or above the shoulder
  shoulderAcross: 45,   // AAOS horizontal flexion 135 from straight out to the side, which is 45 past straight ahead: the upper arm across the chest
  shoulderTwistOut: 90, // AAOS external rotation 90
  shoulderTwistIn: 90,  // AAOS internal rotation 70 with the arm held out; with the arm down the forearm lies across the belly at 90, so 90 is used
  hipFold: 120,      // AAOS hip flexion 120
  waist: 25,         // the model's torso is one stiff piece with no waist, so a share of the spine's forward bend (AAOS thoracolumbar flexion 80) is allowed on top of the hip: thigh to torso 145
  hipBack: 30,       // AAOS hip extension 30
  hipOut: 45,        // AAOS hip abduction 45
  hipIn: 30,         // AAOS hip adduction 30
  hipTwist: 45,      // AAOS hip rotation 45 in, 45 out
  neckForward: 45,   // AAOS cervical flexion 45
  neckBack: 45,      // AAOS cervical extension 45 (AMA 60)
  neckSide: 45,      // AAOS cervical lateral bend 45
  neckTurn: 80,      // AMA cervical rotation 80 (AAOS 60): the wider figure is used
  wristBend: 80,     // AAOS wrist flexion 80, extension 70: which way round the palm is cannot be told, so the wider is used
  wristSide: 30,     // AAOS ulnar deviation 30 (radial 20): as above, the wider
  ankleDown: 50,     // AAOS ankle plantar flexion 50: toes pointed
  ankleUp: 20,       // AAOS ankle dorsiflexion 20: toes pulled up
  spineTwist: 45,    // AAOS thoracolumbar rotation 45: the line of the shoulders against the line of the hips
  spineSide: 35,     // AAOS thoracolumbar lateral bend 35
  backFrom: 150,     // an elbow or knee is called bent backwards when it folds within 30 degrees of straight the wrong way (150 round from the right way); between the twist limit and that it is the shoulder or hip that is called twisted
  twistFrom: 30,     // a twist of the shoulder or the hip is read from which way the elbow or knee folds, and only once that fold is this many degrees: less, and the way it folds is not to be told by eye either
  bone: 1,           // TASK: cm a segment may be longer or shorter than the standing model's
  reach: 1,          // TASK: cm a hand or foot (or what it is told to hold) may be past the full length of the arm or leg
  jump: 8            // TASK: cm a joint may move in one step, seen from the body's own middle and axes
};
const J = ['hd', 'nk', 'sL', 'sR', 'hL', 'hR', 'eL', 'eR', 'aL', 'aR', 'kL', 'kR', 'fL', 'fR'];
const JN = { hd: 'head', nk: 'neck', sL: 'left shoulder', sR: 'right shoulder', hL: 'left hip', hR: 'right hip', eL: 'left elbow', eR: 'right elbow', aL: 'left hand', aR: 'right hand', kL: 'left knee', kR: 'right knee', fL: 'left foot', fR: 'right foot' };
// The standing model, as js/storm/sim.js has it: used when a body brings no sizes of its own (a pose made by hand)
const HUMAN = { sh: [.21, .48, 0], hp: [.12, 0, 0], nk: [0, .56, 0], hd: [0, .86, .03], arm: [.27, .27], leg: [.36, .36] };

// ---------- vectors as [x, y, z] ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const deg = r => r * 180 / Math.PI, clamp1 = v => Math.max(-1, Math.min(1, v)), ang = (a, b) => deg(Math.acos(clamp1(dot(a, b) / ((len(a) * len(b)) || 1)))), asin = v => deg(Math.asin(clamp1(v)));
const off = (a, n) => { const u = sub(a, mul(n, dot(a, n))); return len(u) > 1e-6 ? unit(u) : null; }; // a with what lies along n taken out
const A = q => [q.x, q.y, q.z], r1 = v => Math.round(v * 10) / 10;
// a direction carried from "hanging straight down" to where the limb points, by the shortest turn: what was the front of the limb stays its front
function carry(front, down, t) { const w = cross(down, t), c = dot(down, t); if (c < -.999) return mul(front, -1); const ww = cross(w, front), www = cross(w, ww); return unit(add(add(front, ww), mul(www, 1 / (1 + c)))); }

// ---------- reading a body out of the simulation ----------
// d: a Doll. opt.who: a name for the lines. opt.face: the way the head faces, if the caller knows. opt.fig: the Figure that draws it (optional): the sea and the fire hold no direction for the head, a hand or a foot in the simulation,
// so those three are read from what was drawn, and every line that rests on them says "as drawn".
function read(d, opt) {
  opt = opt || {}; if (!d || !d.p || !d.p.hd || d.dog) return null; const D = d.D || HUMAN, S = d.S || 1, pts = {}; for (const j of J) pts[j] = A(d.p[j]);
  const sk = { who: opt.who || d.name || d.role || 'somebody', pts, sizes: sizes(D, S), hand: {}, foot: {}, face: null, targets: [], note: d.mode || d.state || '' };
  if (d.links) { const L = (a, b) => { const l = d.links.find(l => l.a === d.p[a] && l.b === d.p[b] || l.a === d.p[b] && l.b === d.p[a]); return l && l.l > 0 ? l.l : 0; }, Z = sk.sizes; /* the body's own sticks say how long its bones are */
    for (const [k, a, b] of [['upperArm', 'sL', 'eL'], ['forearm', 'eL', 'aL'], ['thigh', 'hL', 'kL'], ['shin', 'kL', 'fL'], ['neck', 'hd', 'nk'], ['shoulders', 'sL', 'sR'], ['hips', 'hL', 'hR'], ['side', 'sL', 'hL']]) { const l = L(a, b); if (l) Z[k] = l; } }
  const z = d.z; // space (js/space/limbs.js): each hand has the way it points (l) and the way its palm faces (n); a hand closed on a hold has that hold
  if (z && z.hand) for (const s of ['L', 'R']) { const H = z.hand[s]; if (H && H.l && H.k !== 'rest') sk.hand[s] = { l: A(H.l), n: H.n ? A(H.n) : null, kind: H.k }; }
  if (z && z.at && z.off) for (const s of ['L', 'R']) { const h = z.at[s], o = z.off['a' + s]; if (h && o && o.fix) sk.targets.push({ j: 'a' + s, at: A(h), what: 'the hold it has' }); }
  // the sea: a hand or foot pinned to the helicopter (js/storm/seats.js doorPins): the particle and where it is held, in the world
  if (d.pm) for (const m of d.pm) { const j = J.find(k => d.p[k] === m[0]); if (j && /^[af]/.test(j)) sk.targets.push({ j, at: [m[4], m[5], m[6]], what: 'where it is pinned' }); }
  for (const s of ['L', 'R']) { const q = d.p['f' + s]; if (q.toe && q.toe.x !== undefined) sk.foot[s] = { toe: A(q.toe), drawn: false }; } // crawling up a hull the sim itself says where the toes point
  const f = opt.fig; if (f && f.ends && f.g && f.g.visible !== false) {
    f.ends.forEach((e, i) => { const m = e[0] && e[0].matrix && e[0].matrix.elements; if (!m || i < 2) return; const s = i === 2 ? 'L' : 'R'; if (!sk.foot[s]) sk.foot[s] = { toe: unit([-m[8], -m[9], -m[10]]), drawn: true }; });
    const m = f.head && f.head.matrix && f.head.matrix.elements; if (m) { sk.face = unit([-m[8], -m[9], -m[10]]); sk.faceDrawn = true; } }
  if (opt.face) { sk.face = unit(opt.face.x !== undefined ? A(opt.face) : opt.face); sk.faceDrawn = false; } // the way the head faces, when whoever calls knows it
  return sk;
}
function sizes(D, S) { return { upperArm: D.arm[0] * S, forearm: D.arm[1] * S, thigh: D.leg[0] * S, shin: D.leg[1] * S, neck: Math.hypot(D.hd[0] - D.nk[0], D.hd[1] - D.nk[1], D.hd[2] - D.nk[2]) * S, shoulders: 2 * D.sh[0] * S, hips: 2 * D.hp[0] * S, side: Math.hypot(D.sh[0] - D.hp[0], D.sh[1] - D.hp[1]) * S, neckRest: deg(Math.atan2(D.hd[2] - D.nk[2], D.hd[1] - D.nk[1])) }; }
// A plain standing pose with no simulation behind it: the standing model laid out as Doll.place() lays it out. For trying the tool, and for bending wrongly on purpose
function standing(S, who) { S = S || 1.2; const D = HUMAN, p = {}, set = (j, x, y, z) => { p[j] = [x * S, y * S, -z * S]; }; set('hd', ...D.hd); set('nk', ...D.nk);
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) { set('s' + k, s * D.sh[0], D.sh[1], 0); set('h' + k, s * D.hp[0], 0, 0); set('e' + k, s * (D.sh[0] + .05), D.sh[1] - .265, -.03); set('a' + k, s * (D.sh[0] + .06), D.sh[1] - .53, .02); set('k' + k, s * .13, -.36, .02); set('f' + k, s * .13, -.72, 0); }
  const sk = { who: who || 'standing model', pts: p, sizes: sizes(D, S), hand: {}, foot: {}, face: null, targets: [], note: 'standing' }; fit(sk); return sk; }
// Doll.place() puts the elbow, hand, knee and foot near where the sticks then pull them: here they are put at the bones' own lengths, so a standing pose has nothing to report
function fit(sk) { const p = sk.pts, z = sk.sizes; for (const s of ['L', 'R']) { p['e' + s] = add(p['s' + s], mul(unit(sub(p['e' + s], p['s' + s])), z.upperArm)); p['a' + s] = add(p['e' + s], mul(unit(sub(p['a' + s], p['e' + s])), z.forearm)); p['k' + s] = add(p['h' + s], mul(unit(sub(p['k' + s], p['h' + s])), z.thigh)); p['f' + s] = add(p['k' + s], mul(unit(sub(p['f' + s], p['k' + s])), z.shin)); } }

// the body's own axes, from its shoulders and hips (as Doll.frame())
function frame(p) { const hip = mid(p.hL, p.hR), sh = mid(p.sL, p.sR), up = unit(sub(sh, hip)), right = off(sub(p.sR, p.sL), up) || [1, 0, 0], fwd = cross(up, right), hr = off(sub(p.hR, p.hL), up) || right;
  return { hip, c: mid(hip, sh), up, right, fwd, hipRight: hr, hipFwd: cross(up, hr) }; }

// ---------- the checks ----------
// sk: what read() or standing() gave. prev: the same body one step before (for the jump), or nothing. Gives a list of { who, joint, what, figure, limit, unit, at, drawn }
function check(sk, prev, lim) {
  const L = Object.assign({}, LIMITS, lim || {}), p = sk.pts, F = frame(p), Z = sk.sizes, out = [], down = mul(F.up, -1);
  const say = (joint, what, figure, limit, unit, at, drawn) => { if (figure > limit) out.push({ who: sk.who, joint, what, figure: r1(figure), limit, unit, at: at.slice(), drawn: !!drawn, note: sk.note }); };
  for (const [s, side, sg] of [['L', 'left', -1], ['R', 'right', 1]]) {
    const S0 = p['s' + s], E = p['e' + s], H = p['a' + s], H0 = p['h' + s], K = p['k' + s], T = p['f' + s];
    // --- a limb longer or shorter than its bones
    for (const [name, a, b, rest] of [[side + ' upper arm', S0, E, Z.upperArm], [side + ' forearm', E, H, Z.forearm], [side + ' thigh', H0, K, Z.thigh], [side + ' shin', K, T, Z.shin], [side + ' side of the torso', S0, H0, Z.side]]) {
      const e = (len(sub(b, a)) - rest) * 100; say(name, (e > 0 ? 'longer' : 'shorter') + ' than its bone (' + r1(rest * 100) + ' cm) by', Math.abs(e), L.bone, 'cm', mid(a, b)); }
    // --- a hand or a foot where the body cannot reach
    { const arm = Z.upperArm + Z.forearm, leg = Z.thigh + Z.shin; say(side + ' hand', 'further from its shoulder than the arm is long (' + r1(arm * 100) + ' cm) by', (len(sub(H, S0)) - arm) * 100, L.reach, 'cm', H); say(side + ' foot', 'further from its hip than the leg is long (' + r1(leg * 100) + ' cm) by', (len(sub(T, H0)) - leg) * 100, L.reach, 'cm', T);
      for (const t of sk.targets) { if (t.j === 'a' + s) say(side + ' hand', t.what + ' is out of reach of the shoulder (arm ' + r1(arm * 100) + ' cm) by', (len(sub(t.at, S0)) - arm) * 100, L.reach, 'cm', t.at); if (t.j === 'f' + s) say(side + ' foot', t.what + ' is out of reach of the hip (leg ' + r1(leg * 100) + ' cm) by', (len(sub(t.at, H0)) - leg) * 100, L.reach, 'cm', t.at); } }
    // --- elbow, and the twist of the shoulder that shows in which way the elbow folds
    { const ua = unit(sub(E, S0)), fa = unit(sub(H, E)), bend = ang(ua, fa), perp = off(fa, ua), lift = ang(ua, down); say(side + ' elbow', 'folded', bend, L.elbowFold, 'deg', E);
      if (perp && lift < 120) { /* above that an arm can turn either way round and the front of it cannot be told */ const front = carry(F.fwd, down, ua), az = ang(perp, front), back = bend * Math.max(0, -dot(perp, front)) /* how much of the fold is the wrong way: a fold straight backwards counts in full, one out to the side not at all */, inward = dot(perp, F.right) * sg < 0;
        if (az > L.backFrom) say(side + ' elbow', 'bent backwards', back, L.elbowBack, 'deg', E); else if (bend >= L.twistFrom) say(side + ' shoulder', 'twisted ' + (inward ? 'inwards' : 'outwards') + ' (the forearm folds ' + Math.round(az) + ' deg round from the front of the arm), past range by', az - (inward ? L.shoulderTwistIn : L.shoulderTwistOut), 0, 'deg', S0); }
      // --- shoulder: the upper arm behind the body and across the chest
      const f = dot(ua, F.fwd), u = dot(ua, F.up), r = dot(ua, F.right) * sg; if (u < 0) say(side + ' shoulder', 'upper arm behind the body (arm below the shoulder)', asin(-f), L.shoulderBack, 'deg', S0); else say(side + ' shoulder', 'upper arm behind the body (arm at or above the shoulder)', asin(-f), L.shoulderBackHigh, 'deg', S0);
      say(side + ' shoulder', 'upper arm across the chest', asin(-r), L.shoulderAcross, 'deg', S0); }
    // --- knee, and the twist of the hip that shows in which way the knee folds
    { const th = unit(sub(K, H0)), shn = unit(sub(T, K)), bend = ang(th, shn), perp = off(shn, th), lift = ang(th, down); say(side + ' knee', 'folded', bend, L.kneeFold, 'deg', K);
      if (perp && lift < 150) { const front = carry(F.hipFwd, down, th), az = ang(perp, mul(front, -1)), back = bend * Math.max(0, dot(perp, front));
        if (az > L.backFrom) say(side + ' knee', 'bent backwards', back, L.kneeBack, 'deg', K); else if (bend >= L.twistFrom) say(side + ' hip', 'twisted (the shin folds ' + Math.round(az) + ' deg round from the back of the thigh), past range by', az - L.hipTwist, 0, 'deg', H0); }
      // --- hip: the thigh against the pelvis
      const f = dot(th, F.hipFwd), u = dot(th, F.up), r = dot(th, F.hipRight) * sg, phi = deg(Math.atan2(f, -u)); say(side + ' hip', 'thigh folded up to the chest', phi, L.hipFold + L.waist, 'deg', H0); say(side + ' hip', 'thigh behind the body', -phi, L.hipBack, 'deg', H0);
      say(side + ' hip', 'thigh out to the side', asin(r), L.hipOut, 'deg', H0); say(side + ' hip', 'thigh across the other leg', asin(-r), L.hipIn, 'deg', H0);
      // --- ankle: the toes against the shin, where the simulation (or the picture) says which way they point
      const ft = sk.foot[s]; if (ft && ft.toe) { const a = 90 - ang(ft.toe, shn), w = ft.drawn ? ' (as drawn)' : ''; say(side + ' ankle', 'toes pointed down the line of the shin' + w, a, L.ankleDown, 'deg', T, ft.drawn); say(side + ' ankle', 'toes pulled up towards the shin' + w, -a, L.ankleUp, 'deg', T, ft.drawn); } }
    // --- wrist: the hand against the forearm, where the simulation holds the hand's own direction (space)
    { const h = sk.hand[s]; if (h && h.l) { const fa = unit(sub(H, E)), l = unit(h.l), w = ang(fa, l), d = off(l, fa); let inPalm = 1; if (d && h.n) inPalm = Math.abs(dot(d, unit(h.n))); const b = w * inPalm, sd = w * Math.sqrt(Math.max(0, 1 - inPalm * inPalm));
        say(side + ' wrist', 'bent to the palm or the back of the hand', b, L.wristBend, 'deg', H); say(side + ' wrist', 'bent to the side', sd, L.wristSide, 'deg', H); } }
  }
  // --- the two torso sizes that are not a side, and the neck's own length
  for (const [name, a, b, rest] of [['shoulders', p.sL, p.sR, Z.shoulders], ['hips', p.hL, p.hR, Z.hips], ['neck', p.nk, p.hd, Z.neck]]) { const e = (len(sub(b, a)) - rest) * 100; say(name, (e > 0 ? 'wider or longer' : 'narrower or shorter') + ' than the standing model (' + r1(rest * 100) + ' cm) by', Math.abs(e), L.bone, 'cm', mid(a, b)); }
  // --- neck: the head against the torso
  { const n = unit(sub(p.hd, p.nk)), tilt = deg(Math.atan2(dot(n, F.fwd), dot(n, F.up))) - Z.neckRest; say('neck', 'head bent forward', tilt, L.neckForward, 'deg', p.nk); say('neck', 'head bent back', -tilt, L.neckBack, 'deg', p.nk); say('neck', 'head bent to the side', Math.abs(asin(dot(n, F.right))), L.neckSide, 'deg', p.nk);
    if (sk.face) { const a = off(sk.face, n), b = off(F.fwd, n); if (a && b) say('neck', 'head turned round' + (sk.faceDrawn ? ' (as drawn)' : ''), ang(a, b), L.neckTurn, 'deg', p.hd, sk.faceDrawn); } }
  // --- spine: the line of the shoulders against the line of the hips
  { say('spine', 'shoulders twisted round from the hips', ang(F.right, F.hipRight), L.spineTwist, 'deg', F.c); say('spine', 'bent to the side', Math.abs(90 - ang(F.up, sub(p.hR, p.hL))), L.spineSide, 'deg', F.c); }
  // --- a joint that jumps in one step, seen from the body's own middle and axes (so being carried, by a helicopter or a deck, is not a jump)
  const own = sk.own = J.map(j => { const e = sub(p[j], F.c); return [dot(e, F.right), dot(e, F.up), dot(e, F.fwd)]; });
  if (prev && prev.own) J.forEach((j, i) => say(JN[j], 'jumped in one step by', len(sub(own[i], prev.own[i])) * 100, L.jump, 'cm', p[j]));
  return out;
}
const line = (f, step) => 'JOINT ' + f.who + ' ' + f.joint + ' ' + f.what + ' ' + f.figure + ' ' + f.unit + ' (limit ' + f.limit + ' ' + f.unit + ')' + (step === undefined ? '' : ' step ' + step);

// ---------- watching bodies over many steps ----------
// const W = Joints.watch();  each step: W.step(listOfDolls, stepNumber, d => figureOf(d))  at the end: W.lines() (strings) or W.list() (objects, the worst of each fault first)
function watch(lim) {
  const prev = new Map(), worst = new Map(), W = { steps: 0, bodies: new Set(),
    step(people, n, figOf, nameOf) { W.steps++; W.now = []; for (const d of people) { const sk = read(d, { fig: figOf ? figOf(d) : null, who: nameOf ? nameOf(d) : undefined }); if (!sk) continue; W.bodies.add(sk.who); const was = prev.get(d); W.add(check(sk, was && was.n === n - 1 ? was.sk : null, lim), n); prev.set(d, { sk, n }); } },
    key: f => f.who + '|' + f.joint + '|' + f.what.replace(/\(the (forearm|shin) folds \d+ deg/, '(the $1 folds'), get: k => worst.get(k), now: [], /* now: what was over at the last step */
    add(fs, n) { for (const f of fs) { W.now.push(f); const key = W.key(f), o = worst.get(key); if (!o) worst.set(key, Object.assign({ step: n, steps: 1, first: n, last: n }, f)); else { o.steps++; o.last = n; if (f.figure > o.figure) Object.assign(o, f, { step: n }); } } },
    // how bad: how far over, as a share of the limit (a twist is given as degrees past its range already)
    list() { const sev = f => f.limit ? (f.figure - f.limit) / f.limit : f.figure / 90; /* a twist is the least sure of the figures (see JOINTS.md), so it ranks below the rest */ return [...worst.entries()].map(([k, f]) => Object.assign(f, { key: k, severity: +sev(f).toFixed(2) })).sort((a, b) => b.severity - a.severity); },
    lines() { const l = W.list(); return l.map(f => line(f, f.step) + (f.steps > 1 ? ', over on ' + f.steps + ' steps (' + f.first + ' to ' + f.last + ')' : '') + (f.note ? ' [' + f.note + ']' : '')).concat('joints: ' + l.length + ' over'); } };
  return W;
}
const Joints = { LIMITS, J, JN, HUMAN, read, check, watch, standing, fit, frame, line, v: { sub, add, mul, dot, len, unit, cross, mid, ang } };
if (typeof module !== 'undefined' && module.exports) module.exports = Joints; else root.Joints = Joints;
})(typeof globalThis !== 'undefined' ? globalThis : this);
