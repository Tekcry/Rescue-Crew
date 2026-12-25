// AI crew. Each half only does its own job, so it has to work with whoever holds the other one.
{
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LMIN = Rescue.LMIN, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
class Mate {
  constructor() { this.n = 0; this.wait = 0; this.late = 0; }
  // Flies to whoever is next, hangs still while the swimmer works, climbs over big waves, and ferries people to the ship when the cabin is full
  pilot(s) {
    const h = s.heli, sw = s.swimmer, o = { x: 0, y: 0, yaw: 0, up: 0 }, g = s.target(), c = Math.cos(s.yaw), n = Math.sin(s.yaw), base = s.wx.base ? 24 : 17, loose = s.loose;
    // Fly so that a point beside the door sits over (x, z), matching the speed of whatever is down there
    const go = (x, z, vx = 0, vz = 0, off = 1.95, stiff = .22) => {
      const dx = x - h.pos.x - off * c, dz = z - h.pos.z + off * n, ax = clamp(dx * stiff, -9, 9) - (h.v.x - vx) * 1.15, az = clamp(dz * stiff, -9, 9) - (h.v.z - vz) * 1.15; o.x = clamp((ax * c - az * n) * .5, -1, 1); o.y = clamp(-(ax * n + az * c) * .5, -1, 1); return Math.hypot(dx, dz);
    };
    const height = w => { o.up = Math.abs(w - h.pos.y) < 1.2 ? 0 : clamp((w - h.pos.y) * .24 - h.v.y * .1, -1, 1); };
    let want = base; const ship = s.tanker; if (ship && !ship.gone && flat(h.pos, ship.pos) < ship.half + 14) want = Math.max(want, ship.top + 6.5);
    if (s.warn) want = Math.max(want, h.pos.y + 6);
    // Time to drop people off?
    const aboard = s.aboard, coming = s.people.some(d => d.state === 'boarding' || d.state === 'leaving'), out = s.outside, hanging = s.carry || s.hung || (sw.mode !== 'sill' && !loose);
    if (s.base) {
      const need = aboard > 0 && !coming && (aboard >= s.cap || !out && !loose); this.late = need && hanging && !s.hung ? this.late + 1 : 0;
      if (need && (!hanging || s.hung || this.late > 900)) this.ferry = true; if (!aboard && !coming) this.ferry = false;
      if (this.ferry) {
        const b = s.base, p = b.world(0, 0, b.pad, V(0, 0, 0)), far = go(p.x, p.z, 0, 0, 0, .3), gap = h.pos.y - p.y; if (far < 4 || (gap < 9 && far < 7)) { const v = b.velAt(p, V(0, 0, 0)).y; o.up = clamp((3.5 - gap) * .22 + v / 8 - (h.v.y - v) * .05, -.5, 1); } else height(Math.max(base, b.top + 5)); return o;
      }
      if (h.pos.y - s.base.pos.y < 9 && flat(h.pos, s.base.pos) < 24) { o.up = 1; return o; } // straight up off the pad first
    }
    height(want);
    if (loose && !s.hung) { // keep the hook, not just the door, beside whoever is on foot: the wind carries the rope sideways
      const k = s.hook, d = this.drift || (this.drift = V(0, 0, 0)), low = Math.abs(k.y - sw.f.c.y) < 5, r = sw.f.right; d.x += ((low ? k.x - s.hoistNow.x : 0) - d.x) * .02; d.z += ((low ? k.z - s.hoistNow.z : 0) - d.z) * .02; const l = Math.hypot(d.x, d.z), m = l > 5 ? 5 / l : 1, x = sw.f.c.x - d.x * m, z = sw.f.c.z - d.z * m;
      const was = { ...o }, far = go(x, z, 0, 0, 1.95, .3); if (far < 1.2 && s.hold) { o.x = was.x; o.y = was.y; } return o;
    }
    const busy = s.carry || s.hung || (sw.mode !== 'sill' && (s.grip < .2 || !g || s.L < LMIN + 1.5 && s.grip < .9));
    if (g && !busy) { const v = g.d.state === 'deck' && g.d.ves, l = v && v.local(g.d.f.hip, V(0, 0, 0)), p = v ? v.world(l.x * .6, l.y, l.z, V(0, 0, 0)) : g.d.f.c, was = { ...o }, far = go(p.x, p.z); if (far <= (v ? .9 : 2.5) && s.hold) { o.x = was.x; o.y = was.y; } }
    else if (!s.hold) { o.x = clamp(-(h.v.x * c - h.v.z * n) * .5, -1, 1); o.y = clamp((h.v.x * n + h.v.z * c) * .5, -1, 1); }
    return o;
  }
  // Waits on the sill for a decent hover and goes down. In the water it stays on the rope. On a deck it unhooks, runs, and sends people up one at a time.
  swimmer(s) {
    const sw = s.swimmer, h = s.heli, g = s.target(), o = { x: 0, y: 0, winch: 0, grab: false, clip: false }, speed = Math.hypot(h.v.x, h.v.z), act = (++this.n % 24) === 0;
    const need = d => ((d + 3) / 4.2 + 1.5) * 2 / s.wx.tire + .06; // grip it takes to bring someone up from here
    const inside = p => { const v = sw.g; if (!v || v.raft) return p; const l = v.local(p, V(0, 0, 0)); l.x = clamp(l.x, 1.6 - v.hw, v.hw - 1.6); l.z = clamp(l.z, v.taper - v.half, v.house.z0 - 1); return v.world(l.x, l.y, l.z, V(0, 0, 0)); }; // never runs off the edge
    const toward = (p, k = 1) => { p = inside(p); const x = p.x - sw.f.c.x, z = p.z - sw.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw); k = Math.min(k, l * .7); o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return l; };
    const sound = v => v && !v.raft && v !== s.base && v.tilt < .3 && v.k < .74; // still worth running about on
    if (sw.mode === 'sill') {
      if (!g || !s.room) return o;
      const near = flat(g.d.f.c, h.point(V(1.95, 0, 0), V(0, 0, 0))) < (g.d.state === 'deck' ? 3 : 6);
      if (near && s.grip > .98 && speed < 3.5 && s.above < 38) { this.wait += 1; if (this.wait > 25) { o.grab = true; this.wait = 0; } } else this.wait = 0; return o;
    }
    if (s.loose) return this.afoot(s, o, toward, sound, act);
    if (sw.mode !== 'off') return o;
    const up = () => { o.winch = -1; if (s.canClimb && act) o.grab = true; return o; };
    if (s.carry) return up();
    if (!g || !s.room) return up();
    const roof = g.d.state === 'deck' && g.d.ves?.local(g.d.f.hip, V(0, 0, 0)).y > 4;
    if (sw.g && sound(sw.g) && !roof && s.people.filter(d => d.state === 'deck').length > 1) { if (act) o.clip = true; return o; }
    const off = flat(g.d.f.c, h.pos), wh = s.sea.at(sw.f.c.x, sw.f.c.z, s.t, {}).h, floor = g.d.state === 'deck' || g.d.state === 'raft' ? g.d.f.hip.y - .6 : wh;
    if (s.grip < need(s.L) && !(g.dist < 3 && s.grip > need(s.L) * .8)) this.tired = true; if (s.grip > .9) this.tired = false;
    if (this.tired) return up();
    if (off > 16 && g.dist > 9) return up();
    if (!sw.g && g.d.state === 'deck' && floor > sw.f.hip.y + .3) { o.winch = -1; return o; } // came down beside the ship: back up and over the rail
    if (sw.g ? s.L < h.pos.y - floor + 1 : sw.wet < .35 || s.L < h.pos.y - wh + 1.5) o.winch = s.L > h.pos.y - Math.min(floor, wh) + 7 ? 0 : 1; if (sw.g && !sw.g.raft && s.L > h.pos.y - sw.f.hip.y + 5) o.winch = 0;
    if (sw.wet > .1 || sw.g || g.dist < 4) { const k = Math.max(1, Math.hypot(g.right, g.ahead)); o.x = g.right / k; o.y = g.ahead / k; }
    if (g.dist < g.reach - .1 && act) o.grab = true; return o;
  }
  afoot(s, o, toward, sound, act) {
    const sw = s.swimmer, hook = s.hook, hp = s.hoistNow, away = flat(hp, sw.f.c) > 14, gap = s.hookGap();
    // the winch: lift whoever is hooked on, otherwise keep the hook at hand height beside the swimmer
    if (s.hung) o.winch = -1; else if (away) o.winch = s.L > 6 ? -1 : 0; else { const slack = s.L - Math.hypot(hp.x - sw.f.c.x, hp.y - sw.f.c.y, hp.z - sw.f.c.z); o.winch = slack > 2.5 ? -1 : slack < .6 ? 1 : 0; }
    const list = s.people.filter(d => d.state === 'deck' && d.g && d.ves === sw.g && d.f.hip.y - sw.f.hip.y < 3).sort((a, b) => a.f.c.distanceTo(sw.f.c) - b.f.c.distanceTo(sw.f.c)), next = list[0];
    if (sw.g === s.base && s.base || !sound(sw.g) || (!s.tow && !next)) { // nothing left to do here: back on the rope
      if (s.tow && !away && gap < 2.4 && !s.hung && act) o.grab = true; else if (s.tow) toward(hook); else { if (sw.wet > .2 || gap > 1.6) toward(away ? sw.f.c : hook); if (act && gap < 2.5 && !s.hung) o.clip = true; } return o;
    }
    if (s.tow) { if (!away && !s.hung) { toward(hook); if (gap < 2.4 && act) o.grab = true; } }
    else if (s.hung && s.L > 4 && next && toward(next.f.c) < 1.7 && act) o.grab = true;
    else if (next && !(s.hung && s.L > 4)) { if (toward(next.f.c) < 1.8 && act) o.grab = true; }
    return o;
  }
}
globalThis.Mate = Mate;
}
