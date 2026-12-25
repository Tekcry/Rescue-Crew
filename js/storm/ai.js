// AI crew for Storm winch. Each half only does its own job, so it has to work with whoever holds the other one.
{
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LMIN = Rescue.LMIN, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
class Mate {
  constructor() { this.n = 0; this.wait = 0; }
  // Flies to whoever is next, hangs still while the swimmer works, and climbs over big waves
  pilot(s) {
    const h = s.heli, sw = s.swimmer, o = { x: 0, y: 0, yaw: 0, up: 0 }, g = s.target(), c = Math.cos(s.yaw), n = Math.sin(s.yaw), base = s.wx.base ? 24 : 17;
    const want = s.warn ? h.pos.y + 6 : base; o.up = Math.abs(want - h.pos.y) < 1.5 ? 0 : clamp((want - h.pos.y) * .4, -1, 1);
    const busy = s.carry || (sw.mode !== 'sill' && (s.grip < .2 || !g || s.L < LMIN + 1.5 && s.grip < .9));
    if (g && !busy) {
      const p = g.d.f.c, dx = p.x - h.pos.x - 1.9 * c, dz = p.z - h.pos.z + 1.9 * n, far = Math.hypot(dx, dz), ax = clamp(dx * .22, -8, 8) - h.v.x * 1.15, az = clamp(dz * .22, -8, 8) - h.v.z * 1.15;
      if (far > 2.5 || !s.hold) { o.x = clamp((ax * c - az * n) * .5, -1, 1); o.y = clamp(-(ax * n + az * c) * .5, -1, 1); }
    } else { if (!s.hold) { o.x = clamp(-(h.v.x * c - h.v.z * n) * .5, -1, 1); o.y = clamp((h.v.x * n + h.v.z * c) * .5, -1, 1); } }
    return o;
  }
  // Waits on the sill for a decent hover, goes down, and comes back up before the grip runs out
  swimmer(s) {
    const sw = s.swimmer, h = s.heli, g = s.target(), o = { x: 0, y: 0, winch: 0, grab: false }, speed = Math.hypot(h.v.x, h.v.z), act = (++this.n % 24) === 0;
    const need = d => ((d + 3) / 4.2 + 1.5) * 2 / s.wx.tire + .06; // grip it takes to bring someone up from here
    if (sw.mode === 'sill') {
      if (!g) return o;
      const near = flat(g.d.f.c, h.point(new THREE.Vector3(1.95, 0, 0), new THREE.Vector3())) < 6;
      if (near && s.grip > .98 && speed < 3.5 && s.above < 34) { this.wait += 1; if (this.wait > 25) { o.grab = true; this.wait = 0; } } else this.wait = 0; return o;
    }
    if (sw.mode !== 'off') return o;
    const up = () => { o.winch = -1; if (s.canClimb && act) o.grab = true; return o; };
    if (s.carry) return up();
    if (!g) return up();
    const off = flat(g.d.f.c, h.pos), wh = s.sea.at(sw.f.c.x, sw.f.c.z, s.t, {}).h;
    if (s.grip < need(s.L) && !(g.dist < 3 && s.grip > need(s.L) * .8)) this.tired = true; if (s.grip > .9) this.tired = false;
    if (this.tired) return up();
    if (off > 16 && g.dist > 9) return up();
    if (sw.wet < .35 || s.L < h.pos.y - wh + 1.5) o.winch = s.L > h.pos.y - wh + 7 ? 0 : 1;
    if (sw.wet > .1 || g.dist < 4) { const k = Math.max(1, Math.hypot(g.right, g.ahead)); o.x = g.right / k; o.y = g.ahead / k; }
    if (g.dist < g.reach - .1 && act) o.grab = true; return o;
  }
}
globalThis.Mate = Mate;
}
