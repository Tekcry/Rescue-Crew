// Rescue Crew - direct links: the game opened straight at a rescue, a place and a moment, for looking at one thing without playing up to it.
// index.html?m=trawler&d=storm&t=day&seed=3&as=swimmer&at=doorway      every link there is: jump.html      how to add a place: handover/tools/JUMP.md
// Loaded by js/main.js only when the address has a question mark in it. Without one this file is never fetched and nothing here runs.
// A place is reached by putting the real rescue into that state (bodies, helicopter, wire) and stepping the real simulation until it has settled: nothing is drawn that the rescue is not doing.
{
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), REST = { x: 0, y: 0, yaw: 0, up: 0 }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- What a place is given to work with ----------
// Helicopter rescues (js/storm). s: the rescue. d: the body of whoever opened the link. sw: the first rescuer who is not flying (the AI's, when the link is for a pilot).
class Sea {
  constructor(s, d) { this.s = s; this.d = d; this.sw = s.swimmers.find(o => s.seatOf(o) !== 'fly') || d; this.pin = null; this.yaw = null; this.V = V; }
  get b() { return this.s.boats[0]; }
  get mode() { return this.d.mode; }
  level(x, z) { return this.s.sea.at(x, z, this.s.t, {}).h; }
  // The helicopter put somewhere, with everything it carries: the wire, the hook and everyone aboard go with it. It is held there for as long as the place is being set up
  heli(to) { const s = this.s, h = s.heli, o = V().copy(to).sub(h.pos), was = h.pos.clone(), move = q => { q.x += o.x; q.y += o.y; q.z += o.z; }; for (const q of [...s.cable, ...s.lineP]) move(q); for (const p of s.dolls) if (p.f.c.distanceTo(was) < 9) for (const q of p.all) move(q); if (s.hoistNow) s.hoistNow.add(o); h.pos.copy(to); this.pin = h.pos.clone(); this.hold(); }
  hold() { const s = this.s, h = s.heli; if (!this.pin) return; h.pos.copy(this.pin); h.v.set(0, 0, 0); h.w.set(0, 0, 0); s.holdAt.copy(this.pin); s.alt = this.pin.y; }
  // with the winch over a point, so many metres above it (above the water there, unless from says how high the point is)
  over(p, high, from = this.level(p.x, p.z)) { const h = this.s.heli, o = Rescue.HOIST.clone().setY(0).applyQuaternion(h.q); this.heli(V(p.x - o.x, from + high, p.z - o.z)); }
  // n steps of the real rescue. me: what the link's own player does (an object, or a function of the step), top: the pilot and the winch
  run(n, me = {}, top = {}) { const s = this.s; for (let i = 0; i < n; i++) { this.hold(); const m = typeof me === 'function' ? me(i) : me; s.remember(); s.step({ pilot: REST, winch: 0, ...top, crew: s.swimmers.map(o => ({ swim: { x: 0, y: 0 }, ...(o === this.d ? m : {}) })) }); s.events.length = 0; } }
  until(f, max, me, top) { let n = 0; while (!f() && n++ < max) this.run(1, me, top); return f(); }
  // a rescuer put down somewhere, off the hook and on their own feet or in the water, looking along fwd
  free(at, fwd, d = this.d) { const s = this.s; s.as(d, () => { if (s.lead === d) s.letHook(); d.mode = 'free'; d.seat = d.done = null; d.own.step = null; d.own.to = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; d.place(at, fwd); for (const q of d.all) q.vx = q.vy = q.vz = 0; }); d.own.grip = 1; this.look(fwd); }
  look(fwd) { this.yaw = Math.atan2(-fwd.x, -fwd.z); } // the player's camera turned to look that way
  // a point in the water off the upturned hull: side 1 is the low side, z how far along as a share of half her length, off how far out from the steel
  hull(side = 1, z = .1, off = .35) { const b = this.b, H = Rescue.HULL, u = Math.abs(z), p = V(side * (H.beam * Math.sqrt(1 - u * u * u) + off), 0, z * H.half).applyQuaternion(b.q).add(b.pos); p.y = this.level(p.x, p.z); return p; }
  // the highest place on her upturned bottom that is flat enough to stand on, z metres along
  keelTop(z = .5) { const K = this.b.keel; let b = null; for (let x = -2; x <= 2; x += .1) { const y = K.skin(x, z); if (y > -50 && K.nn.y > .93 && (!b || y > b.y)) b = V(x, y, z); } return K.world(b.x, b.y + this.d.tall + .06, b.z, V()); }
  // standing on a deck, a roof or a floor of the rig (anything in s.decks), at x, z in its own measure
  stand(v, x, z, fwd = V(0, 0, 1)) { this.free(v.world(x, v.floor(x, 40, z) + this.d.tall + .05, z, V()), fwd.clone().applyQuaternion(v.q)); }
  top(v, x = 0, z = 0) { return v.world(x, v.floor(x, 40, z), z, V()); } // a point on its top
  on(v) { return this.d.mode === 'free' && this.d.g === v && this.d.wet < .15; }
  asks(t) { return this.s.asks(this.d).l.some(a => a.label === t); }
}
// On foot: the fire (js/fire) and the two in space (js/space, js/dead). s: the rescue. d: the body of whoever opened the link
class Foot {
  constructor(s, d) { this.s = s; this.d = d; this.yaw = null; this.V = V; }
  get mode() { return this.d.own.mode; }
  run(n, me = {}) { const s = this.s; for (let i = 0; i < n; i++) { s.remember(); s.step({ crew: s.crew.map(o => o === this.d ? (typeof me === 'function' ? me(i) : me) : {}) }); s.events.length = 0; } }
  asks(t) { return this.s.asks(this.d).l.some(a => a.label === t); }
}

// ---------- The places ----------
// One row each. as: the seat the link's player takes. go(k): gets the rescue there. ok(k): true when it is there (test/jump.js asks). say: one line for the list in jump.html.
// Rows every helicopter rescue has. where(k): the work there, as [a point on it, how high that point is]
const heli = where => ({
  doorway: { as: 'swimmer', say: 'Seated in the doorway, in a hover over the work',
    go: k => { const [p, y] = where(k); k.over(p, 12, y); k.run(20); },
    ok: k => k.mode === 'sill' && flat(k.s.hoistNow, where(k)[0]) < 3 },
  'pilot-hover': { as: 'pilot', say: 'Flying, in a hover over the work',
    go: k => { const [p, y] = where(k); k.over(p, 12, y); k.run(20); k.pin = null; },
    ok: k => k.s.seatOf(k.d) === 'fly' && flat(k.s.hoistNow, where(k)[0]) < 8 && k.s.heli.pos.y > where(k)[1] + 6 },
  // Down on the pad at the base (the lighthouse rock, the supply ship, the hill): let down the last metres on its own power, held over the middle of the pad, until the rescue itself says it is parked
  parked: { as: 'pilot', say: 'Parked on the pad at the base, rotor turning: the pilot can step out',
    go: k => { const s = k.s, b = s.base, h = s.heli, lim = (v, a, z) => Math.max(a, Math.min(z, v)), at = () => b.world(0, b.level(0, b.pad), b.pad, V()); if (!b) throw new Error('this rescue has no base to park at'); const p = at(); k.heli(V(p.x, p.y + 6.5, p.z)); k.run(10); k.pin = null; let n = 0;
      while (!s.parked && n++ < 1800) { const q = at(), gap = h.pos.y - q.y - 2.6, vy = h.v.y - (b.v ? b.v.y : 0); h.pos.x = q.x; h.pos.z = q.z; h.v.x = h.v.z = 0; h.w.set(0, 0, 0); s.holdAt.x = q.x; s.holdAt.z = q.z; /* held over the middle of the pad all the way down: left to the wind off the trawler's rock it drifted 18 m and put its blades into the lighthouse */ k.run(1, {}, { pilot: { x: 0, y: 0, yaw: 0, up: gap < .12 ? 0 : lim((-.6 - gap * .25 - vy) * .4, -.6, .3) } }); } k.run(40); },
    ok: k => !!k.s.parked && k.s.parked.v === k.s.base && k.s.seatOf(k.d) === 'fly' && k.asks('Step out') }
});
const wet = k => { const p = k.s.people.filter(p => p.state === 'water' && !p.dog).sort((a, b) => flat(a.f.c, k.b.pos) - flat(b.f.c, k.b.pos))[0] || k.s.people[0]; return [p.f.c.clone(), k.level(p.f.c.x, p.f.c.z)]; };
const trawler = {
  doorway: { ...heli(k => [k.hull(1, .1, 2.5), k.level(0, 0)]).doorway, say: 'Seated in the doorway, over the upturned trawler' },
  hook: { as: 'swimmer', say: 'On the hook, just above the water',
    go: k => { k.over(k.hull(1, .1, 6), 7); k.run(20); k.run(1, { grab: true }); k.until(() => k.mode === 'skid', 240); k.until(() => k.mode === 'off' && k.d.p.fL.y - k.level(k.d.f.c.x, k.d.f.c.z) < 1.6, 900, {}, { winch: 1 }); k.run(20); },
    ok: k => k.mode === 'off' && k.s.lead === k.d && k.d.wet < .2 && k.d.f.c.y - k.level(k.d.f.c.x, k.d.f.c.z) < 4 },
  'hull-low': { as: 'swimmer', say: 'In the water at the low side of the upturned hull: the climb prompt',
    go: k => { k.over(k.hull(1, .1, 9), 14); k.run(10); k.free(k.hull(1, .1), V(-1, 0, 0).applyQuaternion(k.b.q)); k.run(40); k.until(() => k.asks('Climb up'), 240); },
    ok: k => k.mode === 'free' && k.d.wet > .3 && k.asks('Climb up') },
  'on-hull': { as: 'swimmer', say: 'Standing on the upturned hull (put there, not climbed: the climb is one press from hull-low)',
    go: k => { k.over(k.hull(1, .1, 9), 14); k.run(10); k.free(k.hull(1, .1), V(-1, 0, 0).applyQuaternion(k.b.q)); k.run(2); k.free(k.keelTop(), V(0, 0, 1).applyQuaternion(k.b.q)); k.run(60); },
    ok: k => k.mode === 'free' && !!k.d.g && !!k.d.g.keel && k.d.wet < .15 },
  'pilot-hover': { ...heli(wet)['pilot-hover'], say: 'Flying, in a hover over somebody in the water' },
  parked: { ...heli(wet).parked, say: 'Parked on the lighthouse rock, rotor turning: the pilot can step out (storm and monster: in a squall the trawler has no base, and the link says so)' }
};
const aboard = k => { const T = k.s.tanker, p = k.s.people.filter(p => p.state === 'deck' && (p.ves || p.g) === T).sort((a, b) => a.f.c.y - b.f.c.y)[0] || k.s.people[0], /* the lowest of them: on the main deck, not up on the bridge */ l = T.local(p.f.c, V()); return [T, l.x, l.z]; }, onShip = k => { const [T, x, z] = aboard(k), p = k.top(T, x, z); return [p, p.y]; };
const tanker = {
  ...heli(onShip),
  deck: { as: 'swimmer', say: 'On foot on the tanker\'s deck, beside one of her crew',
    go: k => { const [T, x, z] = aboard(k); k.over(k.top(T, x, z + 8), 14, k.top(T, x, z + 8).y); k.run(10); k.stand(T, x, z + 2.5, V(0, 0, -1)); k.run(50); },
    ok: k => k.on(k.s.tanker) }
};
const pad = k => { const H = k.s.rig.by.H, p = k.top(H, 0, 0); return [p, p.y]; };
const rig = {
  ...heli(pad),
  deck: { as: 'swimmer', say: 'On foot on the rig\'s helicopter deck',
    go: k => { const H = k.s.rig.by.H; k.over(k.top(H, -2, 0), 12, k.top(H, 0, 0).y); k.run(10); k.stand(H, 3, 2, V(1, 0, 0)); k.run(50); },
    ok: k => k.on(k.s.rig.by.H) }
};
const roof = (k, id = 'garage') => k.s.town.by[id], onRoof = k => { const p = k.top(roof(k), 0, 0); return [p, p.y]; };
const flood = {
  ...heli(onRoof),
  // seen from the side: from straight behind (where the camera starts) a helicopter parked on the hill fills the picture with one dark colour, a fault of the game's own camera there (reported 1 Jan, not put right here)
  parked: { ...heli(onRoof).parked, go: k => { heli(onRoof).parked.go(k); k.yaw = .8; } },
  'roof-edge': { as: 'swimmer', say: 'On foot at the edge of the garage roof: the jump and dive prompt',
    go: k => { const r = roof(k); k.over(k.top(r, 0, 9), 14, r.pos.y); k.run(10); k.stand(r, r.hw - .5, 0, V(1, 0, 0)); k.run(40); },
    ok: k => k.on(roof(k)) && k.asks('Jump, hold to dive') },
  'roof-low': { as: 'swimmer', say: 'In the flood under the garage eaves: the climb prompt',
    go: k => { const r = roof(k), at = r.world(r.hw + .7, -r.free - .2, 0, V()); k.over(k.top(r, 0, 9), 14, r.pos.y); k.run(10); k.free(at, r.world(0, 0, 0, V()).sub(at).setY(0).normalize()); k.s.L = 1.3; k.run(50); },
    ok: k => k.mode === 'free' && k.d.wet > .3 && k.asks('Climb up') }
};
// The fire. The truck's seat is at the boom lift's controls from the first moment
const fire = {
  lift: { as: 'truck', say: 'At the boom lift\'s controls, on the truck', go: k => {}, ok: k => k.mode === 'seat' && !!k.s.lift }
};
// The space station. Rooms are numbered from the ship's port inwards; Space.OUT is outside.
// Nobody is past the port until the way in has been made, so it is made as the crew makes it and as the rescue's own moor() leaves it: helmets on, the ship's hatch unbolted, the air let through, the port open
const wayIn = k => { const s = k.s, S = s.ship, h = s.st.hatch; for (const c of s.crew) c.nohat = false; S.dogs = S.bleed = 1; h.tube = 1; h.k = h.to = 1; s.st.sort(); };
const space = {
  rail: { as: 'astronaut', say: 'Inside, at the first rail past the ship\'s port, helmet on and the port open behind',
    go: k => { wayIn(k); const st = k.s.st, h = st.hatch, r = st.rails.filter(r => r.m === 0 && r.kind === 'rail').sort((a, b) => a.c.distanceTo(h.lev[1]) - b.c.distanceTo(h.lev[1]))[0]; k.rail = r; k.s.put(k.d, r.c.clone().addScaledVector(r.n, .45), V(1, 0, 0)); k.run(20); },
    ok: k => k.d.z.room === 0 && !k.d.nohat && k.s.st.hatch.k === 1 && k.d.z.c.distanceTo(k.rail.c) < 1.2 },
  hull: { as: 'astronaut', say: 'Outside on the hull, helmet on, holding a rail, one lanyard hooked on',
    go: k => { wayIn(k); k.s.put(k.d, V(7, .1, 2.95), V(1, 0, 0)); k.run(30, { L: true, R: true }); const q = k.s.railFor(k.d); if (q) k.s.hookUp(k.d, q); k.run(10); },
    ok: k => k.d.z.room === Space.OUT && !k.d.nohat && k.s.hooked(k.d) === 1 && k.d.z.c.distanceTo(V(7, .1, 2.95)) < 1.5 }
};
const SEATS = ['pilot', 'swimmer'], STARTS = { trawler: SEATS, tanker: SEATS, rig: SEATS, flood: SEATS, fire: ['truck', 'firefighter'], space: ['astronaut'], dead: ['astronaut'] }, TITLES = { trawler: 'Trawler', tanker: 'Tanker', rig: 'Oil rig', flood: 'Flood', fire: 'Fire', space: 'Space station', dead: 'Dead Air' };
const POINTS = { trawler, tanker, rig, flood, fire, space, dead: {} };

// ---------- Reading the address ----------
const LEVELS = ['squall', 'storm', 'monster'], NAMES = { easy: 'squall', medium: 'storm', hard: 'monster', 1: 'squall', 2: 'storm', 3: 'monster' };
function read(q) { const p = new URLSearchParams(q), g = (...n) => { for (const k of n) if (p.get(k) !== null) return p.get(k).trim().toLowerCase(); return null; }, m = g('m', 'mission'), at = g('at', 'scene'); if (!m && !at) return null;
  const d = g('d', 'weather', 'difficulty'), seed = g('seed'), t = g('t', 'time'); return { m: m || 'trawler', d: NAMES[d] || d, t, seed: seed !== null && seed !== '' && isFinite(+seed) ? +seed >>> 0 : 3, as: g('as', 'role'), at: at || null }; }

const Jump = globalThis.Jump = { POINTS, TITLES, LEVELS, Sea, Foot, read, LIFT: 1200, on: null, /* what the rescue on screen was opened with, while it is that rescue */
  // Every link there is, for jump.html and test/jump.js: each rescue from its beginning in each seat, then each place. o: level, time and seed for all of them
  links(o = {}) { const l = [], q = (m, as, at) => 'index.html?m=' + m + '&d=' + (o.d || 'storm') + (o.t ? '&t=' + o.t : '') + '&seed=' + (o.seed ?? 3) + '&as=' + as + (at ? '&at=' + at : ''); for (const m in POINTS) { for (const as of STARTS[m]) l.push({ m, as, at: null, say: 'From the beginning, as ' + as, href: q(m, as) }); for (const at in POINTS[m]) { const r = POINTS[m][at]; l.push({ m, as: r.as, at, say: r.say, href: q(m, r.as, at) }); } } return l; },
  kit(s, d) { return s.staged ? new Foot(s, d) : new Sea(s, d); },
  // Called once by js/main.js, when the page is up. G: rescue(m), pick(level), clockTo(time), start(), all main.js's own
  boot(G) {
    const gone = () => document.getElementById('jumpTag')?.remove(), j = read(location.search); if (!j) return gone(); if (Net.on || Net.up || Net.guest) return gone(); /* never in an online game: both machines must begin the same */
    if (!RESCUES[j.m]) return this.fail('no rescue called "' + j.m + '"'); globalThis.Scenarios?.ask(j); /* a scenario sheet's own weather and time of day, where the link gives none */ const row = j.at ? (POINTS[j.m] || {})[j.at] : { as: null, go: () => {}, ok: () => true }; if (!row) return this.fail('no place called "' + j.at + '" in ' + j.m + '. Places: ' + (Object.keys(POINTS[j.m] || {}).join(', ') || 'none'));
    const keep = ['rescue-crew.opt', 'rescue-crew.roles'].map(k => [k, localStorage.getItem(k)]); /* a link is not a choice on the menu: what was chosen there comes back the next time */
    try {
      G.rescue(j.m); if (j.d && LEVELS.includes(j.d)) G.pick(j.d); if (j.t === 'day' || j.t === 'night') G.clockTo(j.t);
      const roles = RESCUES[j.m].roles, role = roles[j.as] ? j.as : roles[row.as] ? row.as : Object.keys(roles).find(r => roles[r].max > 1) || Object.keys(roles)[0], dev = Input.pads[0]?.id || (document.body.classList.contains('touch') ? roles[role].touch : null) || 'keysL';
      Crew.members.clear(); Crew.join(dev, role); const seedWas = Dice.seed; Dice.seed = function (n) { Dice.seed = seedWas; return seedWas.call(Dice, j.seed); }; /* the rescue's own dice, from the link: the first throw start() asks for */ try { G.start(); } finally { Dice.seed = seedWas; }
      const s = __game.sim, me = Crew.members.get(dev), d = s.staged ? s.crew[Math.max(0, __game.stage.ids().indexOf(dev))] : s.swimmers[me.body] || s.swimmer, k = this.kit(s, d); row.go(k); const there = !!row.ok(k), mode0 = k.mode || d.state || '';
      if (k.yaw !== null && !s.staged) for (const v of __game.view) v.a = v.A = k.yaw;
      this.on = { ...j, as: role, sim: s, k, row, there, mode0, t0: s.t, name: j.m + (j.at ? ' ' + j.at : '') }; this.tag(); this.guard(); this.lift(G, s);
    } catch (e) { console.error(e); this.fail('could not get there: ' + e.message); }
    for (const [k, v] of keep) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  },
  // Did it get there? For test/jump.js, and for anyone at the console. ok: the place's own check passed the moment it was reached. still: it passes now (an AI pilot may since have flown on). was: the body's mode then
  check() { const o = this.on; if (!o) return { ok: false, why: this.why || 'no jump' }; const k = o.k, d = k.d, c = d.f ? d.f.c : d.z.c; let still = false; try { still = !!o.row.ok(k); } catch (e) { } return { ok: o.there, still, was: o.mode0, name: o.name, as: o.as, mode: k.mode || d.state || '', at: [c.x, c.y, c.z].map(v => +v.toFixed(1)), level: o.sim.weather, seed: o.seed, t: +o.sim.t.toFixed(2), live: __game.sim === o.sim }; },
  // A small label for as long as the rescue on screen is the one the link made. Restart, Play again and the menu make a rescue of their own, and it goes
  tag() { let e = document.getElementById('jumpTag'); if (e && !e.dataset.kept) { e.remove(); e = null; } /* the one js/main.js put up while this file was on its way */ if (!e) { e = document.createElement('div'); e.id = 'jumpTag'; e.dataset.kept = 1; e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'position:fixed;left:calc(8px + env(safe-area-inset-left));top:46%;z-index:60;pointer-events:none;font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.06em;color:#10202e;background:#8fe3ff;border-radius:9px;padding:3px 9px;opacity:.85;white-space:nowrap'; document.body.append(e); setInterval(() => { e.hidden = !this.live(); }, 400); } e.textContent = this.why ? 'JUMP failed: ' + this.why : 'JUMP ' + this.on.name; e.hidden = !this.live(); },
  // The rescue's own curtain waits for a whole picture, and counts again from every frame longer than a twentieth of a second: on a machine whose frames all are, it never lifted, and the rescue stood still behind it with its buttons showing.
  // A link's rescue is set out whole at once (it was a step a frame), and its curtain is lifted by the clock if it has not gone by itself: LIFT ms after the place is reached
  lift(G, s) { try { G.settleNow && G.settleNow(); } catch (e) { console.error(e); } if (!G.unveil) return; const t0 = performance.now(), v = document.getElementById('veil'), t = setInterval(() => { if (__game.sim !== s || !v || !v.classList.contains('on')) return clearInterval(t); if (performance.now() - t0 > this.LIFT) { clearInterval(t); G.unveil(); this.lifted = true; } }, 100); },
  live() { return this.why ? document.body.dataset.mode === 'title' : !!this.on && __game.sim === this.on.sim; },
  fail(why) { this.why = why; console.error('jump: ' + why); this.tag(); },
  // A rescue begun part of the way through is not a run: its result is shown, and no best is kept from it or measured against it
  guard() { if (this.guarded) return; this.guarded = true; const fin = Result.finish; Result.finish = function (head, s, store, key, name) { const j = Jump.on; return j && j.sim === s ? fin.call(this, head, s, { get: () => ({}), set() {} }, 'jump ' + key, name + ' (jump: not kept)') : fin.call(this, head, s, store, key, name); }; }
};
}
