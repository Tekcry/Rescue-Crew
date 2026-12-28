// Orders for an AI partner. Tap the button and they see to whatever you are looking at. Hold it for a wheel of six.
// Works out what the order is and who gets it, and draws the wheel. js/fire/led.js, js/storm/led.js and js/space/ai.js carry orders out.
(function () {
const HOLD = .22, KINDS = { follow: 1, wait: 1, fire: 1, person: 1, out: 1, door: 1, hose: 1, pipe: 1, mains: 1, search: 1, ride: 1, ladder: 1, spray: 1, over: 1, there: 1, hold: 1, base: 1, jet: 1, winch: 1, line: 1, back: 1, get: 1, gather: 1, down: 1, stay: 1, flare: 1, raft: 1, toraft: 1, reel: 1, shut: 1, open: 1, look: 1, circle: 1, port: 1, shaft: 1 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), plain = p => ({ x: p.x, y: p.y, z: p.z }), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), now = () => performance.now() / 1000;
const box = document.createElement('div'); box.id = 'orders'; box.setAttribute('aria-hidden', 'true'); document.getElementById('play').append(box); const el = c => { const e = document.createElement('div'); e.className = c; e.style.display = 'none'; box.append(e); return e; };
const seats = {}, seat = id => seats[id] || (seats[id] = { on: false, t: 0, pick: -1, gone: 0 });
// ---------- What is in the middle of the picture ----------
// l: [{ p, r (size), far, bias, label, o, sees }]. The nearest to the middle that can be seen, or nothing
function middle(c, l) {
  const o = c.position, d = c.getWorldDirection(V()), v = V(); const a = []; for (const e of l) { v.set(e.p.x - o.x, e.p.y - o.y, e.p.z - o.z); const n = v.length(); if (n < .05 || n > e.far) continue; const off = Math.acos(clamp(v.dot(d) / n, -1, 1)) - Math.min(.22, e.r / n); if (off < .07) a.push([off + (e.bias || 0) + n * .0004, e]); }
  a.sort((p, q) => p[0] - q[0]); for (const [, e] of a.slice(0, 12)) if (!e.sees || e.sees(o)) return e; return null;
}
const windows = T => T.ports.filter(q => q.kind === 'window' && q.wall.along === 'x' && q.wall.at === Fire.Z1), roomOf = q => q.za || q.zb, best = (l, f) => { let b = null, n = 1e9; for (const e of l) { const m = f(e); if (m < n) { n = m; b = e; } } return b; };
function fireLook(g, me, to, c) {
  const { F, PIPE, HYDRANT } = Fire, s = g.s, T = s.tower, d = s.crew[me], a = s.crew[to], l = [], aloft = a.own.mode === 'seat', up = d.own.mode === 'seat', inn = s.inHouse(d), clear = p => o => T.sees(o, p);
  s.people.forEach((m, i) => { if (m.state === 'in' && !m.by) l.push({ p: m.f.c, r: .8, far: 18, bias: -.05, label: 'Carry them out', o: { kind: 'person', who: i, then: 'out' }, sees: clear(m.f.c) }); }); s.crew.forEach((m, i) => { if (i !== to && i !== me && m.own.mode === 'down') l.push({ p: m.f.c, r: .8, far: 18, bias: -.05, label: 'Carry them out', o: { kind: 'person', crew: i, then: 'out' }, sees: clear(m.f.c) }); });
  if (!up) T.ports.forEach((q, i) => { if (q.kind !== 'door' || q.burnt) return; const x = q.wall.along === 'x', side = Math.sign(x ? c.position.z - q.wall.at : c.position.x - q.wall.at) || 1, p = V(q.x + (x ? 0 : side * .4), q.k * F + 1.1, q.z + (x ? side * .4 : 0)), shut = T.shut(q); l.push({ p, r: .8, far: 15, label: !shut ? 'Shut that door' : q.locked && q.tried ? 'Break it open' : 'Open that door', o: { kind: 'door', port: i, want: shut ? 'open' : 'shut' }, sees: clear(p) }); });
  for (const z of T.zones) if (z.burning) for (const n of T.cellsOf(z)) if (T.b[n] > .12) { const [x, y, w] = T.centre(n), p = V(x, y + .5, w); if (p.distanceTo(c.position) < 26) l.push({ p, r: .9, far: 26, bias: -.01, label: 'Fight that fire', o: { kind: 'fire', zone: z.id }, sees: clear(p) }); }
  if (!inn) for (const q of windows(T)) { const z = roomOf(q), i = T.ports.indexOf(q), p = V(q.x, q.k * F + 1.5, q.z + .4), lit = z && z.burning; l.push({ p, r: 1.1, far: 60, bias: .01, label: up ? 'Search that room' : aloft && lit ? 'Spray that fire' : 'Ladder to that window', o: up ? { kind: 'search', zones: [z.id], one: z.id } : { kind: aloft && lit ? 'spray' : 'ladder', port: i } }); }
  s.hoses.forEach((h, i) => { if (h.ready && !h.by && h.grab) l.push({ p: V(h.grab.x, h.grab.y + .3, h.grab.z), r: .6, far: 14, label: 'Take that hose', o: { kind: 'hose', hose: i }, sees: clear({ x: h.grab.x, y: h.grab.y + .4, z: h.grab.z }) }); });
  if (inn) { const k = T.storey(d.f.hip.y - .5), q = PIPE(k), p = V(q.x, k * F + 1.1, q.z); l.push({ p, r: .5, far: 12, label: 'Connect a hose here', o: { kind: 'pipe', k }, sees: o => T.sees(o, V(q.x - .5, k * F + 1.1, q.z - .5)) }); } else if (!s.mains) l.push({ p: V(HYDRANT.x, .8, HYDRANT.z), r: .8, far: 40, label: 'Connect the hydrant', o: { kind: 'mains' } });
  if (up && !aloft) l.push({ p: s.lift.pos, r: 1.4, far: 40, bias: .03, label: 'Ride the ladder', o: { kind: 'ride' } });
  const e = middle(c, l); if (e) return e; const o = c.position, v = c.getWorldDirection(V()), floor = inn ? T.storey(d.f.hip.y - .5) * F : 0; // a patch of floor: go and stand there
  if (!up && v.y < -.12) { const n = (floor + .15 - o.y) / v.y, p = V(o.x + v.x * n, floor + .15, o.z + v.z * n); if (n > 2.6 && n < 16 && T.sees(o, p) && (inn || !T.inside(p.x, 1, p.z))) return { label: 'Go there', p, o: { kind: 'wait', at: plain(p.setY(floor)) } }; }
  return { label: up ? 'Come to me' : 'Follow me', o: { kind: 'follow' } };
}
function fireWheel(g, me, to, c) {
  const { F } = Fire, s = g.s, T = s.tower, d = s.crew[me], a = s.crew[to], up = d.own.mode === 'seat', aloft = a.own.mode === 'seat', inn = s.inHouse(d), p = d.f.hip, at = a.f.hip, W = windows(T), seen = W.length && best(W, q => { const v = V(q.x, q.k * F + 1.5, q.z).project(c); return v.z > 1 ? 99 : Math.hypot(v.x, v.y); }), k = inn ? T.storey(p.y - .5) : up && seen ? seen.k : 0;
  const z = best(T.zones.filter(z => z.burning), z => Math.abs(z.k - k) * 14 + Math.hypot(z.x - p.x, z.z - (inn ? p.z : z.z))), hot = aloft && best(W.filter(q => roomOf(q)?.burning), q => Math.abs(q.k - k) * 9 + Math.abs(q.x - p.x)), near = inn ? best(W.filter(q => q.k === k), q => Math.hypot(q.x - p.x, q.z - p.z) - (roomOf(q) === T.zoneAt(p.x, p.y, p.z) ? 50 : 0)) : seen;
  return [{ label: up ? 'Come to me' : 'Follow me', o: { kind: 'follow' } }, { label: 'Fight fire', none: 'No fire', o: hot ? { kind: 'spray', port: T.ports.indexOf(hot) } : z && { kind: 'fire', zone: z.id } }, { label: 'Search floor ' + (k + 1), o: { kind: 'search', zones: T.zones.filter(z => z.k === k && z.n > 2).map(z => z.id) } }, { label: 'Wait', o: { kind: 'wait', at: { x: at.x, y: s.inHouse(a) ? T.storey(at.y - .5) * F : 0, z: at.z } } }, { label: 'Take a hose', o: { kind: 'hose' } }, up ? { label: 'Ride ladder', o: { kind: 'ride' } } : { label: 'Ladder here', o: near && { kind: 'ladder', port: T.ports.indexOf(near) } }];
}
// The space station: hatches, and people to fetch
const folkIn = (s, d) => s.people.filter(m => (m.state === 'in' || m.state === 'drift') && !m.gone), hatchName = (h, want) => (want ? 'Open ' : 'Shut ') + (h.id === 'outer' ? 'outer door' : h.id === 'inner' ? 'airlock' : 'that hatch');
function spaceLook(g, me, to, c) {
  if (!g.s.ship.held && (g.s.crew[to].own.spot >= 0 || g.s.crew[to].z.afloat)) return shipWheel(g, me, to).find(q => q && q.o); const s = g.s, d = s.crew[me], l = folkIn(s, d).filter(m => m.z.room === d.z.room).map(m => ({ p: m.z.c, r: .9, far: 45, bias: -.05, label: 'Get them', o: { kind: 'get', who: s.people.indexOf(m) } })); for (const h of s.st.hatches) for (const e of [0, 1]) { if (h.sides[e] !== d.z.room) continue; const want = h.k > .5 ? 0 : 1, o = { kind: want ? 'open' : 'shut', hatch: h.id }; l.push({ p: h.lev[e], r: .5, far: 14, label: hatchName(h, want), o }, { p: V(h.c.x, h.c.y, h.c.z), r: .8, far: 14, label: hatchName(h, want), o }); }
  for (const q of mends(s, d)) if (q.room === d.z.room) l.push({ p: q.p, r: 1.1, far: 45, label: q.label, o: q.o });
  return middle(c, l) || { label: 'Follow me', o: { kind: 'follow' } };
}
// What the crew have found that wants mending, each as an order
const MEND = { cable: 'Mend the cable', wing: 'Free the wing', life: 'Life support', pod: 'Cut the pod loose', fire: 'Put the fire out' };
function mends(s, d) { const l = []; for (const f of s.faults || []) { if (!f.found || f.done) continue; const j = f.job; if (f.hole) l.push({ label: f.hole.r > .16 ? 'Plate the hole' : 'Patch the hole', p: f.p(), room: d.z.room < 0 ? -1 : f.hole.m, o: { kind: 'patch', hole: s.st.holes.indexOf(f.hole) } }); else if (j && MEND[f.kind]) { const q = j.next(d); l.push({ label: MEND[f.kind], p: f.p(), room: q ? q.room : f.room ?? -1, o: { kind: 'job', job: s.jobs.indexOf(j) } }); } } return l.filter(q => q.o.hole !== -1); }
// On the way in: what to do with the ship, its cameras and its shaft
function shipWheel(g, me, to) { const s = g.s, S = s.ship, fly = s.crew[me].own.spot === Space.PILOT; return [S.mode === 'soft' || S.portGap() < 12 ? { label: 'Work the shaft', o: { kind: 'shaft' } } : { label: 'Look for damage', o: { kind: 'look' } }, { label: 'Fly round it', none: 'You have the ship', o: !fly && { kind: 'circle' } }, { label: 'Take us in', none: 'You have the ship', o: !fly && { kind: 'port' } }, { label: 'Hold here', none: 'You have the ship', o: !fly && { kind: 'hold' } }, { label: 'Look for damage', o: { kind: 'look' } }, { label: 'Wait', o: { kind: 'wait' } }]; }
function spaceWheel(g, me, to) {
  if (!g.s.ship.held && (g.s.crew[to].own.spot >= 0 || g.s.crew[to].z.afloat)) return shipWheel(g, me, to);
  const s = g.s, d = s.crew[me], S = s.st, h = best(S.hatches.filter(h => h.sides.includes(d.z.room)), h => d.z.c.distanceTo(h.c)) || S.hatches[1], m = best(folkIn(s, d), m => m.z.c.distanceTo(d.z.c) + (m.z.room === d.z.room ? 0 : 12)); return [{ label: 'Follow me', o: { kind: 'follow' } }, { label: 'Shut hatch', none: 'It is shut', o: h.k > .02 && { kind: 'shut', hatch: h.id } }, { label: 'Get them', none: 'Nobody left', o: m && { kind: 'get', who: s.people.indexOf(m) } }, { label: 'Wait', o: { kind: 'wait' } }, { label: 'Open hatch', none: 'It is open', o: h.k < .98 && { kind: 'open', hatch: h.id } }, { label: 'Reel me in', none: 'Not on a line', o: d.line && { kind: 'reel' } }, (q => ({ label: q ? q.label : 'Mend it', none: 'Nothing found', o: q && q.o }))(best(mends(s, d), q => d.z.c.distanceTo(q.p) - (q.o.kind === 'patch' ? 8 : 0)))];
}
// People out there who could be pointed at: at night, only those close by or with a light on
const spotted = (g, c, far, f) => g.s.people.map((d, i) => ({ d, i })).filter(({ d }) => Rescue.OUT[d.state] && (!g.night || d.sos || d.f.c.distanceTo(c.position) < 25)).map(({ d, i }) => ({ p: d.f.c, r: 1.6, far, bias: -.04, ...f(d, i), sees: o => !g.s.rig || g.s.rig.sees(o, d.f.c) }));
// aft: an AI rescuer who can be sent as well, by somebody who is neither flying nor swimming
function pilotLook(g, me, c, aft) {
  const s = g.s, d = s.swimmers[me], R = s.rig, l = spotted(g, c, 150, (m, i) => aft === undefined ? { label: 'Over to them', o: { kind: 'there', who: i } } : { label: 'Get that one', o: { kind: 'there', who: i }, aft: { kind: 'get', who: i } }); if (s.base) l.push({ p: s.base.pos, r: 9, far: 500, label: 'Drop them off', o: { kind: 'base' } });
  if (R) for (const a of R.fire) if (!a.m.gone && a.m.f[a.c] > .2) l.push({ p: a.w, r: 1.5, far: 90, label: 'Put that fire out', o: { kind: 'jet', at: plain(a.w) }, sees: o => R.sees(o, a.w) }); if (!R) for (const v of s.decks) if (!v.gone && !v.raft && v.kind !== 'field' && v !== s.base && v.pos && v.pos.distanceTo(d.f.c) > (v.half || 10) + 12) l.push({ p: v.pos, r: (v.half || 10) * .6, far: 260, bias: .05, label: 'Over to that ship', o: { kind: 'there', at: plain(v.pos) } });
  const e = middle(c, l); if (e) return e; const o = c.position, v = c.getWorldDirection(V()); let p = null; if (R) { p = s.sightFrom(o, v); if (p.y < 2.5) p = null; } if (!p && v.y < -.03) { const n = -o.y / v.y; if (n < 130) p = V(o.x + v.x * n, 0, o.z + v.z * n); }
  if (p && flat(p, d.f.c) > 18) return { label: 'Over there', p, o: { kind: 'there', at: plain(p) } }; return s.seated(d) ? { label: 'Hold here', o: { kind: 'hold' } } : { label: 'Over me', o: { kind: 'over' } };
}
function pilotWheel(g, me, c, aft) {
  const s = g.s, d = s.swimmers[me], R = s.rig, hot = R && best(R.fire.filter(a => !a.m.gone && a.m.f[a.c] > .2), a => a.w.distanceTo(d.f.c)), fire = { label: 'Clear the fire', none: 'No fire', o: hot && { kind: 'jet', at: plain(hot.w) } }, raft = { label: 'Drop raft', none: 'No raft', o: !s.noRaft && { kind: 'raft' } };
  if (aft !== undefined) { const w = swimWheel(g, aft).map(e => ({ ...e, aft: e.o, o: null })), e = pilotLook(g, me, c); /* from a seat, with the pilot and the rescuer both AI: the most useful of each */ return [{ ...(e.o.kind === 'hold' ? { none: 'Nothing there' } : { o: e.o }), label: 'Go there' }, { label: 'Drop them off', o: { kind: 'base' } }, w[1], w[2], { label: 'Hold here', o: { kind: 'hold' } }, w[0], R ? fire : raft]; }
  return [{ label: 'Winch up', o: { kind: 'winch', way: -1 } }, { label: 'Over me', o: { kind: 'over' } }, { label: 'Drop them off', o: { kind: 'base' } }, { label: 'Winch down', o: { kind: 'winch', way: 1 } }, { label: 'Hold here', o: { kind: 'hold' } }, R ? fire : { label: 'Guide line', o: { kind: 'line' } }, ...(R ? [] : [raft])];
}
function swimLook(g, to, c) { const s = g.s, d = s.swimmers[to], e = middle(c, spotted(g, c, 150, (m, i) => ({ label: 'Get that one', o: { kind: 'get', who: i } }))); return e || (s.seated(d) ? { label: 'Go down', o: { kind: 'down' } } : { label: 'Come back', o: { kind: 'back' } }); }
function swimWheel(g, to) { const s = g.s, d = s.swimmers[to], n = best(s.people.filter(m => Rescue.OUT[m.state] && m.f.c.distanceTo(d.f.c) < 70), m => m.f.c.distanceTo(d.f.c)); return [{ label: 'Come back', o: { kind: 'back' } }, { label: 'Get nearest', none: 'Nobody close', o: n && { kind: 'get', who: s.people.indexOf(n) } }, { label: 'Bring everyone', o: { kind: 'gather' } }, { label: 'Go down', o: { kind: 'down' } }, { label: 'Stay there', o: { kind: 'stay' } }, { label: 'Flare', o: { kind: 'flare' } }, ...(s.rig ? [] : [{ label: 'Into the raft', none: 'No raft', o: s.rafts.some(r => !(r.puff < 1)) && { kind: 'toraft' } }])]; }

const Orders = globalThis.Orders = {
  game: null, // main.js: { s, stage, night, live, eye(id) -> { c: camera, r: rectangle }, hand(to) -> the AI }
  // Which AI this player gives orders to, if there is one
  partner(id) {
    const m = Crew.members.get(id), g = this.game, s = g.s; if (!m) return null; if (s.staged) { const l = g.stage.ids(), me = l.indexOf(id), to = s.crew.findIndex((d, i) => !l[i]); return me < 0 || to < 0 || !s.crew[me] ? null : { fire: !s.space, space: !!s.space, me, to }; }
    if (m.role === 'boat') return null; const l = Crew.bodies(), me = l.indexOf(id), d = s.swimmers[me]; if (!d) return null; const to = s.swimmers.findIndex((d, k) => !l[k] && d.mode !== 'dead'), fly = s.flyer; /* what they can order depends on where they sit, not on where they started */ if (fly && l[fly.n]) return to < 0 ? null : { to, me };
    return { to: 'pilot', me, aft: to >= 0 && ['gun', 'fly'].includes(s.seatOf(d)) ? to : undefined };
  },
  // With nobody but people about there is no one to order, but there is the radio: the same button and the same wheel, with things to say to each other
  talker(id) { const m = Crew.members.get(id), g = this.game, s = g.s; if (!m || m.role === 'boat' || Crew.members.size < 2) return null; const l = s.staged ? g.stage.ids() : Crew.bodies(), me = l.indexOf(id); return me < 0 ? null : { talk: s.space ? 'space' : s.staged ? 'fire' : s.swimmers[me] && s.seatOf(s.swimmers[me]) === 'fly' ? 'pilot' : 'swimmer', me }; },
  word(id) { return this.partner(id) ? 'Orders' : this.talker(id) ? 'Radio' : ''; },
  open: id => !!(seats[id] && seats[id].open),
  // At the controls and at the camera the shoulder buttons are taken, so theirs is on the D-pad
  key(id) { const m = Crew.members.get(id), s = this.game.s, d = m && !s.staged && s.swimmers[m.body]; if (m && s.space && s.crew[m.body] && s.crew[m.body].own.spot >= 0) return 'order2'; return d && ['gun', 'fly'].includes(s.seatOf(d)) ? 'order2' : 'order'; },
  look(id, w, c) { const g = this.game; return w.talk ? { label: 'Copy', talk: true } : w.space ? spaceLook(g, w.me, w.to, c) : w.fire ? fireLook(g, w.me, w.to, c) : w.to === 'pilot' ? pilotLook(g, w.me, c, w.aft) : swimLook(g, w.to, c); },
  wheel(id, w, c) { const g = this.game; return w.talk ? Radio.TALK[w.talk].map(label => ({ label, talk: true, o: {} })) : w.space ? spaceWheel(g, w.me, w.to) : w.fire ? fireWheel(g, w.me, w.to, c) : w.to === 'pilot' ? pilotWheel(g, w.me, c, w.aft) : swimWheel(g, w.to); },
  // Once a frame, before the controls are read
  update() {
    const g = this.game, t = now(), live = g && g.live; let any = false; for (const [id] of Crew.members) {
      if (!Net.mine(id)) continue; const q = seat(id), w = live && (this.partner(id) || this.talker(id)); if (!w) { q.on = q.open = false; q.held = true; q.mute = false; delete Input.quiet[id]; continue; } any = true; const on = Input.order(id, this.key(id) === 'order'); if (!on) q.held = false; if (q.held) continue;
      if (q.mute && !q.open) { const [x, y] = Input.point(id); if (Math.hypot(x, y) < .2) { q.mute = false; delete Input.quiet[id]; } } // the stick that picked an order turns nothing until it is back in the middle
      if (on && !q.on) { q.on = true; q.t = t; q.open = false; q.pick = -1; q.gone = 0; const e = g.eye(id); q.smart = e && this.look(id, w, e.c); }
      if (on && !q.open && t - q.t > HOLD) { const e = g.eye(id); if (e) { q.open = true; q.l = this.wheel(id, w, e.c); Input.quiet[id] = q.mute = true; q.from = Input.point(id).join(); } }
      if (on && q.open) { const v = Input.point(id), [x, y] = v, n = q.from === v.join() ? 0 : Math.hypot(x, y); if (n) q.from = ''; if (n > .45) { const N = q.l.length, i = (Math.round(Math.atan2(x, y) / (Math.PI * 2 / N)) + N) % N; q.pick = q.l[i] ? i : -1; q.gone = t; } else if (t - q.gone > .35) q.pick = -1; }
      if (!on && q.on) { q.on = false; const e = q.open ? q.l[q.pick] : q.smart; q.open = false; if (e) this.give(id, w, e); }
    }
    document.body.classList.toggle('lead', any);
  },
  give(id, w, e) { const q = seat(id); if (e.talk) { this.say(id, e.label); this.talk({ who: w.me, text: e.label }); Net.talk?.({ who: w.me, text: e.label }); return; } if (e.o || e.aft) { Radio.say(e.label, w.me); Net.talk?.({ who: w.me, text: e.label, quiet: true }); } if (!e.o && !e.aft) { this.say(id, e.none || 'Not from here', true); return; } this.say(id, e.label); q.mark = e.p ? { p: V(e.p.x, e.p.y, e.p.z), t: now() } : null; for (const [to, o] of [[w.to, e.o], [w.aft, e.aft]]) { if (!o) continue; const m = { ...o, by: w.me }; if (Net.guest) Net.order(to, m); else this.obey(to, m); } },
  // On the computer that runs the AI
  obey(to, o) { if (!o || !KINDS[o.kind]) return; const a = this.game.hand(to); if (a && a.led) a.tell(o); },
  // Somebody on the radio: everyone hears it, and everyone but them sees it
  talk(m) { Radio.say(m.text, m.who || 0); if (m.quiet) return; const g = this.game, l = g.s.staged ? g.stage.ids() : Crew.bodies(); for (const [id] of Crew.members) if (Net.mine(id) && l.indexOf(id) !== m.who) { const from = Crew.members.get(l[m.who]); this.say(id, (from ? 'P' + (from.n + 1) + ': ' : '') + m.text, true); } },
  say(id, text, back) { const q = seat(id); q.chip = { text, t: now(), back: !!back }; },
  // What an AI has to report goes to whoever it works for
  notes() {
    const g = this.game; if (Net.guest) return; const hear = (a, to) => { if (!a || !a.led || !a.note || a.note === a.heard) return; a.heard = a.note; if (!a.note.text) return; this.reply(to, a.note.text); if (Net.host) Net.all({ t: 'say', to, text: a.note.text }); }; if (g.s.staged) g.s.crew.forEach((d, i) => hear(g.hand(i), i)); else { hear(g.hand('pilot'), 'pilot'); g.s.swimmers.forEach((d, k) => hear(g.hand(k), k)); }
  },
  reply(to, text) { Radio.say(text, to === 'pilot' ? 3 : +to || 0); for (const [id] of Crew.members) if (Net.mine(id) && this.partner(id)?.to === to) this.say(id, text, true); },
  draw() {
    const g = this.game, t = now(); if (g.live && !Net.guest) Radio.wait(g.s, to => g.hand(to)); this.notes(); Radio.tick(); for (const id in seats) {
      const q = seats[id], e = g.live && Crew.members.has(id) && Net.mine(id) ? g.eye(id) : null, r = e && e.r, z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1; const show = (k, on, make) => { let n = q[k]; if (!on) { if (n && n.on) { n.style.display = 'none'; n.on = false; } return null; } if (!n) n = q[k] = make(); if (!n.on) { n.style.display = ''; n.on = true; } return n; };
      const wh = show('wh', r && q.open, () => { const n = el('wheel'); n.m = document.createElement('u'); n.append(n.m); n.l = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const b = document.createElement('b'); n.append(b); return b; }); return n; }); if (wh) { const R = Math.min(118 * z, r.w * .27, r.h * .33); wh.style.transform = `translate(${r.x + r.w / 2}px,${r.y + r.h / 2}px)`; wh.m.style.width = wh.m.style.height = R * 2.9 + 'px'; wh.l.forEach((b, i) => { const o = q.l[i], a = i * Math.PI * 2 / q.l.length; b.style.display = o ? '' : 'none'; if (!o) return; if (b.textContent !== o.label) b.textContent = o.label; const c = (i === q.pick ? 'on' : '') + (o.o || o.aft ? '' : ' no'); if (b.className !== c) b.className = c; b.style.transform = `translate(${Math.sin(a) * R * (q.l.length > 6 ? 1.3 : 1.12)}px,${-Math.cos(a) * R * .92}px) translate(-50%,-50%)`; }); }
      const ch = show('ch', r && !q.open && q.chip && t - q.chip.t < 2.6, () => el('chip')); if (ch) { if (ch.textContent !== q.chip.text) ch.textContent = q.chip.text; const c = 'chip' + (q.chip.back ? ' back' : ''); if (ch.className !== c) ch.className = c; ch.style.opacity = clamp((2.6 - (t - q.chip.t)) * 3, 0, 1); ch.style.transform = `translate(${r.x + r.w / 2}px,${r.y + r.h * .7}px) translate(-50%,-50%)`; }
      let m = null; if (r && q.mark && t - q.mark.t < 1.1) { m = q.mark.p.clone().project(e.c); if (m.z > 1 || Math.abs(m.x) > 1 || Math.abs(m.y) > 1) m = null; } const mk = show('mk', m, () => el('mark')); if (mk) { const k = t - q.mark.t; mk.style.opacity = clamp((1.1 - k) * 2, 0, 1); mk.style.transform = `translate(${r.x + r.w * (m.x * .5 + .5)}px,${r.y + r.h * (.5 - m.y * .5)}px) translate(-50%,-50%) scale(${1.6 - Math.min(.6, k * 3)})`; }
    }
  },
  clear() { Radio.clear(); for (const id in seats) { const q = seats[id]; q.on = q.open = false; q.held = true; q.mute = false; q.chip = q.mark = null; delete Input.quiet[id]; } if (this.game) this.draw(); }
};
// On a touch screen the finger slides from the button towards the order
for (const e of document.querySelectorAll('[data-b$=" order 1"]')) { const t = Input.touch[e.dataset.b.split(' ')[0]]; let a = null; e.addEventListener('pointerdown', p => { a = [p.clientX, p.clientY]; t.ox = t.oy = 0; }); e.addEventListener('pointermove', p => { if (!a) return; t.ox = clamp((p.clientX - a[0]) / 55, -1, 1); t.oy = clamp((a[1] - p.clientY) / 55, -1, 1); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { a = null; }); }
})();
