// What has gone wrong, and what puts it right. Every run draws its own set of faults and its own places for them, and each kind is a small machine with places to work at.
// No drawing in here, and nothing but the rescue's own dice, so that every computer in an online rescue has the same trouble.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { near, LX, HUB, LOCK, LAB, HAB, OUT, HULL, WING, SpaceSim, Cut } = Space, a1 = V(), a2 = V();
const ROOM = ['Hub', 'Airlock', 'Lab', 'Habitat'], LINES = ['Lab', 'Habitat', 'Truss'], TRUSS = 2; // the three power lines, each with a switch in the Hub

// ---------- The draw ----------
// How many things are wrong, for a crew of two. One person has one fewer, three or four have more
const COUNT = { squall: [3, 3], storm: [4, 5], monster: [6, 7] };
const mix = (l, r) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }, wall = (m, x, t, w = 1.05) => ({ m, p: V(x, -.05, t * 1.42), n: V(0, 0, -t), w });
// FULL: whether the faults beyond the hole and somebody adrift are in play yet
const FULL = true;
// n: how many people play. want: a set of kinds to have whatever the dice say, for tests
function draw(level, n, r, want) {
  const full = Space.FULL || !!want; if (!full) want = ['hole', 'adrift'];
  const [lo, hi] = COUNT[level], main = want ? want.find(k => MAINS.includes(k)) || null : pick(MAIN, r), num = Math.max(2, lo + (r() * (hi - lo + 1) | 0) + (n === 1 ? -1 : n > 2 ? n - 2 : 0)), rest = mix(POOL.filter(k => k !== main), r), kinds = want ? want.slice() : [main, ...rest.slice(0, num - 1)], P = { main, kinds, has: k => kinds.includes(k), fix: [], use: [] }, sites = q => mix(q, r), free = (m, x, s, w = 1.7) => !P.use.some(u => u.m === m && u.s === s && Math.abs(u.x - x) < w), take = l => { const q = l.find(([m, x, s]) => free(m, x, s)) || l[0]; P.use.push({ m: q[0], x: q[1], s: q[2] }); return q; };
  const solo = n === 1; // what one person has to do alone lies nearer to the airlock
  P.use.push({ m: LAB, x: 7, s: -1 }, { m: HAB, x: 19.7, s: -1 }, { m: HUB, x: 3.3, s: 1 }, { m: HUB, x: LX, s: 1 }); // where the maps hang, and the way to the airlock
  if (full) P.fix.push({ ...wall(HUB, -1.7, -1, 1.7), kind: 'panel' }); P.use.push({ m: HUB, x: -1.7, s: -1 }); if (P.has('hole')) P.hole = take(sites(!full ? [[LAB, 7.6, 1], [LAB, 9, 1]] : [[LAB, 7.6, 1], [LAB, 9, 1], [LAB, 10.4, 1], [LAB, 13.55, 1], [LAB, 9, -1], [LAB, 10.4, -1], [LAB, 13.55, -1]].filter(q => !solo || q[1] < 10 && q[2] > 0)));
  if (P.has('life')) { const at = { [HUB]: [[HUB, 3, -1], [HUB, -3.5, -1]], [LAB]: [[LAB, 15.7, 1], [LAB, 15.7, -1], [LAB, 12, 1], [LAB, 12, -1], [LAB, 6.5, 1]], [HAB]: [[HAB, 21.4, 1], [HAB, 24.4, 1], [HAB, 22.6, -1]] }, rooms = mix([HUB, LAB, HAB], r), names = mix(['pump', 'scrubber', 'fan'], r); P.life = rooms.map((m, i) => { const [, x, s] = take(sites(at[m])), f = { ...wall(m, x, s), kind: 'unit', name: names[i], i }; if (!i) f[s > 0 ? 'hi' : 'lo'] = .44; /* the jar stands beside the first of them (js/space/fixart.js): no rail runs into it, or ends where a hand on it would be in it */ P.fix.push(f); return f; }); }
  if (P.has('pod')) { const [m, x] = sites([[LAB, 14.4, -1], [HAB, 20.4, -1], ...solo ? [] : [[HAB, 25.6, -1]]]).find(q => free(...q)) || [HAB, 25.6]; P.pod = { m, x }; P.use.push({ m, x, s: -1 }); P.fix.push({ ...wall(m, x, -1, .8), kind: 'valve' }); } // out at the back
  P.sites = sites([[LAB, 13.4, -1], [HAB, 22.8, 1], [HAB, 24.6, -1], [LAB, 11.9, 1], [LAB, 11.9, -1], [HAB, 26.6, 1], [LAB, 6.6, 1]]); if (P.has('small')) P.small = P.sites.find(([m, x, s]) => free(m, x, s) && !(P.has('hole') && m === LAB)); if (P.small) P.use.push({ m: P.small[0], x: P.small[1], s: P.small[2] });
  P.later = () => P.sites.filter(([m, x, s]) => free(m, x, s)); // where the second shower may come through
  if (P.has('cable')) { const l = [...[6.3, 12, 15.4].flatMap(x => [1, -1].map(s => [0, x, s])), ...[19.4, 22.1, 24.4, 26.9].flatMap(x => [1, -1].map(s => [1, x, s])), [TRUSS, 5.4, 1], [TRUSS, 5.4, -1], [TRUSS, 7.6, 1], [TRUSS, 7.6, -1]], h = P.hole; P.cable = sites(l.filter(q => !(P.pod && q[2] < 0 && q[0] !== TRUSS && Math.abs(q[1] - P.pod.x) < 3)).filter(q => !solo || (q[0] === TRUSS ? q[1] < 6 : q[1] < 16))).find(q => !(h && q[0] === 0 && q[2] === h[2] && Math.abs(q[1] - h[1]) < 2.4)); }
  if (P.has('wing')) P.wing = r() < .5 ? -1 : 1;
  if (P.has('fire')) { const l = sites([[HAB, 21.5], [HAB, 24.6], ...P.has('hole') ? [] : [[LAB, 9.5], [LAB, 14.5]]]), [m, x] = l.find(q => !(P.cable && P.cable[0] === (q[0] === LAB ? 0 : 1))) || l[0]; P.fire = { m, x }; }
  // handrails by every place there is work outside
  P.grabs = []; if (P.cable) { const { c, n, e, w } = lay(P.cable); for (const k of [-1, 1]) P.grabs.push({ a: V().copy(c).addScaledVector(w, k * .46).addScaledVector(n, .1).addScaledVector(e, -.95), b: V().copy(c).addScaledVector(w, k * .46).addScaledVector(n, .1).addScaledVector(e, .95), n }); } if (P.wing) for (const z of [1, -1]) P.grabs.push({ a: V(LX + P.wing * .55, 10.62, z * .52), b: V(LX + P.wing * 2.3, 10.62, z * .52), n: V(0, 0, z) }); if (P.pod) for (const s of [-1, 1]) P.grabs.push({ a: V(P.pod.x + s * 1.5, -.85, -HULL - .12), b: V(P.pod.x + s * 1.5, .85, -HULL - .12), n: V(0, 0, -1) }); P.crack = !!P.hole; P.full = full; P.want = !!want; return P;
}
// The one great trouble of the run, and the lesser ones there may be beside it. How likely each is
const MAIN = [['hole', 5], ['life', 2]], MAINS = MAIN.map(m => m[0]), POOL = ['cable', 'wing', 'life', 'small', 'adrift', 'pod', 'fire'], pick = (l, r) => { let t = 0; for (const q of l) t += q[1]; t *= r(); for (const q of l) if ((t -= q[1]) < 0) return q[0]; return l[0][0]; };

// Where a line runs and is torn: its middle, straight out from there, along it and across it
const lay = ([line, u, s]) => { const T = line === TRUSS, n = T ? V(0, 0, s) : V(0, Math.SQRT1_2, Math.SQRT1_2 * s), c = T ? V(LX, u, s * .5) : V(u, n.y * (HULL + .02), n.z * (HULL + .02)), e = T ? V(0, 1, 0) : V(1, 0, 0); return { c, n, e, w: V().crossVectors(n, e) }; };

// ---------- Somewhere to work ----------
// A fault is a few spots, each with what the button says there and how long it is held. Labels, marks, the AI and the list all read these
class Job {
  constructor(sim, kind, place) { this.s = sim; this.kind = kind; this.place = place; this.l = []; this.done = false; }
  spot(id, label, room, p, n, take, o) { const q = { id, f: this, label, room, p, n, take, ...o }; this.l.push(q); return q; }
  open() { return !this.done; } // can this be done now, by this person?
  name(q) { return q.label; }
  // q.needs: a tool that has to be on their hip
  offers(d, add) { for (const q of this.l) if (q.room === d.z.room) { if (this.open(q, d) && q.needs && !this.s.has(d, q.needs)) add('need', q, this.name(q, d), q.p, q.n, 0, { dead: true, lack: this.s.lacks(d, q.needs) }); else if (this.open(q, d)) add('job', q, this.name(q, d), q.p, q.n, q.take, q.k ? { done: q.k } : undefined); else { const w = this.dead(q, d); if (w) add('job', q, w, q.p, q.n, 0, { dead: true }); } } }
  dead() { return null; }
  // One step of Use held at a spot. true: that is that
  hold(d, j) { if (!this.open(j.ref, d)) return true; if (j.t < j.take) return false; this.did(j.ref, d); return true; }
  // Where the next thing to do is, for somebody asking
  next() { return null; }
  step() {} sum() {}
}

// ---------- Power: the switches in the Hub ----------
class Panel extends Job {
  constructor(sim, fix) { super(sim, 'panel', ''); this.done = false; LINES.forEach((w, i) => this.spot('sw' + i, w, HUB, V(fix.p.x + (i - 1) * .52, .03, fix.p.z), fix.n, .7, { i })); }
  name(q) { return LINES[q.i] + (this.s.st.sw[q.i] ? ' off' : ' on'); }
  did(q) { const S = this.s.st; S.sw[q.i] = !S.sw[q.i]; this.s.emit('breaker', q.p, 1, { m: HUB, solid: 1, on: S.sw[q.i] }); }
}

// ---------- A power cable torn in two ----------
// Each end hangs from the hull on its own slack. The ends meet at a bracket half way, which holds one of them for somebody on their own. Either end is live for as long as its line is switched on
const SLACK = 1.75, JOIN = 4.5;
class Cable extends Job {
  constructor(sim, [line, u, s]) {
    super(sim, 'cable', LINES[line]); this.line = line; const { c, n, e, w } = lay([line, u, s]); Object.assign(this, { c, n, e, w }); this.mid = V().copy(c).addScaledVector(n, .2);
    this.ends = [-1, 1].map(k => { const root = V().copy(c).addScaledVector(e, k * 1.15), p = V().copy(root).addScaledVector(n, .8); return { k, root, p, v: V(), at: 'loose', by: null, seed: sim.rnd() * 9 }; }); this.ends.forEach((q, i) => { q.spot = this.spot('end' + i, 'Take end', OUT, q.p, n, .6, { q, still: true }); }); this.bracket = this.spot('mid', 'Join', OUT, this.mid, n, JOIN, { both: true, near: .56 }); this.tool = 'cable tool'; this.spark = 2; sim.st.torn[line] = true; this.joined = false;
  }
  get live() { return this.s.st.sw[this.line] && this.s.st.bat > 0; }
  mine(d) { return this.ends.find(q => q.by === d); }
  other(q) { return this.ends[q === this.ends[0] ? 1 : 0]; }
  ready(q) { const o = this.other(q); return o.at === 'clip' || o.at === 'hand' && near(o.p, this.mid) < 1.1; }
  open(q, d) { if (this.done || this.joined) return false; const m = this.mine(d); return q.q ? !m && !d.own.cable && q.q.at === 'loose' : !!m; }
  // The tool for it has to be in hand, theirs or that of somebody helping them
  lack(d) { const s = this.s, k = this.tool; return s.has(d, k) || s.crew.some(c => c !== d && c.own.mode === 'on' && c.z.room === OUT && s.has(c, k) && near(c.z.c, this.c) < 3.5) ? null : s.lacks(d, k); }
  offers(d, add) {
    if (d.z.room !== OUT || this.done || this.joined) return; const m = this.mine(d), lack = this.lack(d); if (m) { const r = this.ready(m), o = { name: r ? 'Cable' : 'First end' }; if (r && lack) add('need', this.bracket, 'Join', this.mid, this.n, 0, { ...o, dead: true, lack }); else add('job', this.bracket, r ? 'Join' : 'Clip', this.mid, this.n, JOIN, { ...o, done: this.bracket.k || undefined }); return; }
    if (d.own.cable) return; const c = d.z.c, q = this.ends.filter(q => q.at === 'loose').sort((a, b) => near(a.p, c) - near(b.p, c))[0]; if (!q) return; if (d.human) { const L = d.z.look, x = near(q.p, c) || 1; if (((q.p.x - c.x) * L.x + (q.p.y - c.y) * L.y + (q.p.z - c.z) * L.z) / x < .7) return; } /* for a player a loose end has to be in the picture: it is small, and Use on one just off the edge took people by surprise */ const more = this.other(q).at !== 'loose', w = more ? 'Pick up' : 'Repair', o = { name: more ? 'Other end' : 'Cable' }; if (lack) add('need', q.spot, w, q.p, this.n, 0, { ...o, dead: true, lack }); else add('job', q.spot, w, q.p, this.n, q.spot.take, o);
  }
  name(q, d) { return q.q ? 'Repair' : this.ready(this.mine(d)) ? 'Join' : 'Clip'; }
  hold(d, j) {
    if (!this.open(j.ref, d)) return true; const q = j.ref.q, m = this.mine(d); if (q) { if (j.t < j.take) return false; q.at = 'hand'; q.by = d; d.own.cable = this; this.s.emit('take', q.p, .7, { m: OUT }); if (this.live) this.zap(d); return true; }
    if (this.ready(m) && this.lack(d)) return true; if (!this.ready(m)) { j.label = 'Clip'; j.take = .8; if (j.t < .8) return false; m.at = 'clip'; m.by = null; d.own.cable = null; this.s.emit('clip', this.mid, 1, { m: OUT, solid: 1 }); return true; }
    const o = this.other(m); this.work = (this.work || 0) + DT * (o.by ? 1.6 : 1); this.bracket.k = this.work / JOIN; j.t = 0; if (this.work < JOIN) return false; this.joined = true; this.s.st.torn[this.line] = false; for (const q of this.ends) { if (q.by) q.by.own.cable = null; q.by = null; q.at = 'join'; } this.s.emit('couple', this.mid, 1, { m: OUT, solid: 1 }); return true;
  }
  drop(d) { const q = this.mine(d); if (q) { q.at = 'loose'; q.by = null; } d.own.cable = null; }
  zap(d) { const s = this.s; s.emit('zap', d.own.cable ? this.mine(d).p : this.mid, 1, { m: OUT, solid: 1 }); this.drop(d); s.stun(d, 4 + s.rnd() * 1.5, a1.copy(this.n).multiplyScalar(.55).addScaledVector(this.w, (s.rnd() - .5) * .6).clone()); s.st.bat = Math.max(0, s.st.bat - .04); }
  step() {
    const s = this.s, t = s.t; for (const q of this.ends) { // they hang about where they are let go, and stir a little by themselves
      if (q.at === 'hand') { const z = q.by.z; if (q.by.own.mode !== 'on' || z.room !== OUT || near(q.root, z.c) > SLACK + .5) { this.drop(q.by); continue; } if (this.live) { this.zap(q.by); continue; } q.v.set(0, 0, 0); q.p.copy(z.c).addScaledVector(z.flat, .42).addScaledVector(z.side, .2 * q.k); a1.copy(q.p).sub(q.root).clampLength(0, SLACK); q.p.copy(q.root).add(a1); continue; }
      a1.copy(q.at === 'loose' ? q.root : this.mid); if (q.at === 'loose') a1.addScaledVector(this.n, .8 + .1 * Math.sin(t * .6 + q.seed)).addScaledVector(this.e, -q.k * .32 + .1 * Math.sin(t * .43 + q.seed * 2)).addScaledVector(this.w, .2 * Math.sin(t * .37 + q.seed * 3)); else a1.addScaledVector(this.e, q.k * (this.joined ? .02 : .1)); q.v.addScaledVector(a1.sub(q.p), 3 * DT).multiplyScalar(1 - 2.4 * DT); q.p.addScaledVector(q.v, DT); }
    { const [a, b] = this.ends; this.bracket.needs = a.at === 'clip' || b.at === 'clip' || a.at === 'hand' && b.at === 'hand' ? this.tool : null; } // an end can be hung up by hand, but not joined
    if (!this.joined && this.live && (this.spark -= DT) < 0) { this.spark = .5 + s.rnd() * 2.6; const q = this.ends[s.rnd() * 2 | 0]; q.v.x += (s.rnd() - .5) * 1.2; q.v.y += (s.rnd() - .5) * 1.2; q.v.z += (s.rnd() - .5) * 1.2; s.st.flick = .3; s.emit('arc', q.p, .4 + s.rnd() * .6, { m: OUT, solid: 1 }); } if (this.joined && s.st.sw[this.line]) this.done = true;
  }
  next(d) { const S = this.s, sw = S.panel.l[this.line]; if (this.joined || this.live) return this.done ? null : sw; const m = this.mine(d); if (m) return this.bracket; const l = this.ends.filter(q => q.at === 'loose').sort((a, b) => near(a.p, d.z.c) - near(b.p, d.z.c))[0]; return l ? l.spot : null; }
  where() { return this.c; } sum(add) { for (const q of this.ends) { add(q.p.x); add(q.p.y); add(q.p.z); } add(this.work || 0); }
}

// ---------- A solar wing that has jammed half way out ----------
// A strap from the wreck is wound round its foot. Cut that, and it can be cranked out by hand from either side of the truss: held, it goes steadily; wound round with the stick, faster; and too fast throws it back
const OUTWIND = 15;
class Wing extends Job {
  constructor(sim, side) {
    super(sim, 'wing', 'Solar wing'); this.side = side; this.out = .3; this.rate = 0; sim.st.wing = false; const c = this.c = V(LX + side * 1.45, 11.1, .13), n = V(0, 0, 1); this.cut = { open: true, seam: new Cut(c, n, V(0, 1, 0), .3), out: c, n, m: OUT, r: 0, job: this }; this.snag = this.spot('snag', 'Cut', OUT, c, n, 0, { tool: this.cut, needs: 'welder' }); this.cranks = [1, -1].map((s, i) => this.spot('crank' + i, 'Crank', OUT, V(LX + side * .62, 9.7, s * .5), V(0, 0, s), OUTWIND, { i, both: true, k: 0 }));
    sim.st.reach(side, this.out);
  }
  open(q) { return !this.done && (q === this.snag ? this.cut.open : !this.cut.open && !(this.slip > this.s.t)); }
  dead(q) { return this.done || q === this.snag ? null : this.cut.open ? 'Jammed' : null; }
  hold(d, j) {
    if (!this.open(j.ref, d)) return true; const i = d.i || {}, r = Math.hypot(i.x || 0, i.y || 0); let w = 0; if (r > .55) { const a = Math.atan2(i.y, i.x); if (j.a !== undefined) w = Math.abs(Math.atan2(Math.sin(a - j.a), Math.cos(a - j.a))) / DT; j.a = a; } else j.a = undefined; j.sp = (j.sp || 0) + (w - (j.sp || 0)) * DT * 3;
    if (j.sp > 11) { j.sp = 0; this.out = Math.max(.3, this.out - .08); this.slip = this.s.t + 1.2; this.s.emit('snap', j.p, .7, { m: OUT, solid: 1 }); return true; } this.gain = (this.gain || 0) + (1 + Math.min(1.1, j.sp * .16)) * DT * .7 / OUTWIND; if (Math.floor(j.t * 1.7) !== Math.floor((j.t - DT) * 1.7)) this.s.emit('crank', j.p, .6, { m: OUT, solid: 1 }); return false;
  }
  step() { const S = this.s.st, B = this.cut.seam; if (this.cut.open) { B.cool(); if (B.done > .95) { this.cut.open = false; this.s.emit('snap', this.c, 1, { m: OUT, solid: 1 }); } } if (this.gain) { this.out = Math.min(1, this.out + this.gain); this.gain = 0; S.reach(this.side, this.out); } for (const q of this.cranks) q.k = (this.out - .3) / .7; if (!this.done && this.out >= 1) { this.done = true; S.wing = true; this.s.emit('couple', this.c, 1, { m: OUT, solid: 1 }); } }
  next(d) { if (this.done) return null; if (this.cut.open) return this.snag; return this.cranks.slice().sort((a, b) => near(a.p, d.z.c) - near(b.p, d.z.c)).find(q => !this.s.crew.some(m => m !== d && m.own.job && m.own.job.ref === q)) || this.cranks[0]; }
  where() { return this.c; } sum(add) { add(this.out); for (const v of this.cut.seam.heat) add(v); }
}

// ---------- Life support ----------
// Three machines in three rooms, one feeding the next through a pipe that glows as far as the air gets. One that has nothing to work on says which machine it is waiting for
class Life extends Job {
  constructor(sim, l) { super(sim, 'life', 'Life support'); sim.st.life = false; this.u = l.map((f, i) => ({ ...f, i, run: false, rest: 0, spin: 0, spot: this.spot(f.name, 'Start ' + f.name, f.m, V(f.p.x, .03, f.p.z), f.n, 2.2, { i }) })); }
  fed(i) { return i === 0 || this.u[i - 1].run; }
  open(q) { const u = this.u[q.i]; return !this.done && !u.run && u.rest <= 0; }
  dead(q) { const u = this.u[q.i], w = u.i && this.u[u.i - 1]; return !this.s.st.feed(u.m) ? 'No power' : w && !w.run ? 'Needs the ' + w.name + ' first' : null; }
  did(q) { const u = this.u[q.i], s = this.s; if (!s.st.feed(u.m)) { u.rest = 1; s.emit('dull', q.p, 1, { m: u.m, solid: 1 }); return; } if (!this.fed(u.i)) { u.rest = 9; s.emit('choke', q.p, 1, { m: u.m, solid: 1 }); return; } u.run = true; s.emit('start', q.p, 1, { m: u.m, solid: 1 }); }
  step() { let ok = true; for (const u of this.u) { if (u.rest > 0) u.rest -= DT; if (!this.done && u.run && (!this.s.st.feed(u.m) || !this.fed(u.i))) u.run = false; u.spin += ((u.run ? 1 : u.rest > 8 ? .4 : 0) - u.spin) * DT * .8; if (!u.run) ok = false; } if (ok && !this.done) { this.done = true; this.s.st.life = true; this.s.emit('couple', this.u[2].p, .6, { m: this.u[2].m, solid: 1 }); } }
  next() { const u = this.u.find(u => !u.run), S = this.s.st, i = u && (u.m === LAB ? 0 : 1); return !u ? null : S.feed(u.m) ? u.spot : S.dead || S.torn[i] || this.s.jobs.some(j => j.kind === 'fire' && !j.done && j.line === i && j.big > 0) ? null : this.s.panel.l[i]; } // with no power for it, that comes first
  close(d) { return this.u.some(u => u.m === d.z.room && near(u.p, d.z.c) < 4); } where() { const u = this.u.find(u => !u.run) || this.u[2]; return u.p; } sum(add) { for (const u of this.u) { add(+u.run); add(u.rest); } }
}

Object.assign(SpaceSim.prototype, {
  // Sets up everything that was drawn, and puts each on the list of what there is to be found
  trouble(P) {
    const S = this.st, put = (j, r, o) => { this.jobs.push(j); if (r) j.fault = this.fault(j.kind, j.place, () => j.where(), r, { job: j, over: () => j.done, ...o }); return j; }; this.jobs = []; if (!P.fix.length) return; this.panel = put(new Panel(this, P.fix[0])); if (P.cable) put(new Cable(this, P.cable), .7); if (P.wing) put(new Wing(this, P.wing), 1.8); if (P.life) { const j = put(new Life(this, P.life), .5, { inside: true }); j.fault.close = d => j.close(d); } if (P.pod) put(new Space.Pod(this, P.pod), 2); if (P.fire) { const j = put(new Space.Fire(this, P.fire), .6, { heat: true, room: P.fire.m }); void j; }
  }
});
Object.assign(Space, { FULL, draw, Job, Panel, Cable, Wing, Life, LINES, MAIN, POOL, ROOMS: ROOM, TRUSS }); void a2; void clamp; void LOCK; void WING;
})();
