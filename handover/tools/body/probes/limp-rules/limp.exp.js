// What a body does when nobody is holding it up. The joints only bend the way joints bend, they drag a little, and the rest is weight:
// knees go, the hips stop folding at about a right angle, the body rolls off its own legs and lies flat, with the head lolling.
(function () {
const EN = (typeof process !== 'undefined' && process.env) || {}, num = (k, v) => EN[k] !== undefined ? +EN[k] : v, HELD = num('HELD', 0), LE = num('LE', .35), LC = num('LC', .82), NCAP = num('NCAP', 9), NSOFT = num('NSOFT', .85), VCAP = num('VCAP', 0), LH = num('LH', .01), HSOFT = num('HSOFT', .85), HDN = num('HDN', 0), NKZ = num('NKZ', 0), NDN = num('NDN', 0), HH = 1 / 600;
const { clamp } = Rescue, V = () => new THREE.Vector3(), up = V(), rt = V(), fw = V(), u = V(), t = V(), s = V(), g = V(), to = V(), ax = V(), fc = V(), fp = V(), low = V();
const SOFT = .85, put = (q, x, y, z) => { q.x += x; q.y += y; q.z += z; q.px += x * SOFT; q.py += y * SOFT; q.pz += z * SOFT; }; // put right without being thrown
// Turns the far bone about a joint and the near bone the other way, by equal and opposite turning forces, so nothing is pushed out of nowhere
function bend(j, p, c, ang) {
  const cx = c.x - j.x, cy = c.y - j.y, cz = c.z - j.z, ux = p.x - j.x, uy = p.y - j.y, uz = p.z - j.z; fc.set(ax.y * cz - ax.z * cy, ax.z * cx - ax.x * cz, ax.x * cy - ax.y * cx); fp.set(ax.y * uz - ax.z * uy, ax.z * ux - ax.x * uz, ax.x * uy - ax.y * ux);
  const a = fc.lengthSq(), b = fp.lengthSq(); if (a < 1e-5 || b < 1e-5) return; fc.divideScalar(a); fp.divideScalar(-b); const w = c.w / a + p.w / b + j.w * (1 / a + 1 / b + 2 / Math.sqrt(a * b)) * .5; if (!w) return; const J = ang / w;
  put(c, fc.x * c.w * J, fc.y * c.w * J, fc.z * c.w * J); put(p, fp.x * p.w * J, fp.y * p.w * J, fp.z * p.w * J); put(j, -(fc.x + fp.x) * j.w * J, -(fc.y + fp.y) * j.w * J, -(fc.z + fp.z) * j.w * J);
}
function turn(j, p, c, from, k) { ax.crossVectors(from, to); const n = ax.length(); if (n < 1e-4) return; ax.divideScalar(n); bend(j, p, c, Math.min(.05, Math.atan2(n, from.dot(to)) * k)); }
const line = (o, a, b) => o.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
// fold: how far the hips may bend. Over a shoulder they bend right round; on the floor a body lies out. hang: held up by somebody, so there is next to no tone left in the legs and they swing.
function joints(d, fold = 1.15, hang) {
  const p = d.p, n0 = d.gone0 = (d.gone0 || 0) + 1, go = n0 < 300 && fold < 2, tone = hang ? .0002 : go ? .12 : .02, w1 = (d.seed * 1.7) % 1, w2 = (d.seed * 2.9) % 1; // the legs give way first, one before the other
  up.set(p.sL.x + p.sR.x - p.hL.x - p.hR.x, p.sL.y + p.sR.y - p.hL.y - p.hR.y, p.sL.z + p.sR.z - p.hL.z - p.hR.z).normalize(); rt.set(p.sR.x - p.sL.x, p.sR.y - p.sL.y, p.sR.z - p.sL.z); rt.addScaledVector(up, -rt.dot(up)).normalize(); fw.crossVectors(up, rt); if (d.dog) return;
  for (const [q, k] of [[-1, 'L'], [1, 'R']]) {
    const S = p['s' + k], Hp = p['h' + k], K = p['k' + k], Ft = p['f' + k], E = p['e' + k];
    line(t, Hp, K); { const x = q * t.dot(rt), a = Math.atan2(t.dot(fw), -t.dot(up)), b = Math.asin(clamp(x, -1, 1)), a1 = clamp(a, -.22, fold), b1 = clamp(b, -.12, .55), out = a1 !== a || b1 !== b, a2 = out ? a1 : go ? .75 : .06 + .4 * (q > 0 ? w1 : w2), b2 = out ? b1 : .1, c = Math.cos(b2); to.copy(fw).multiplyScalar(Math.sin(a2) * c).addScaledVector(up, -Math.cos(a2) * c).addScaledVector(rt, q * Math.sin(b2)); turn(Hp, S, K, t, out ? .3 : tone); }
    line(t, Hp, K); line(s, K, Ft); g.crossVectors(rt, t).normalize(); { const f = Math.atan2(-s.dot(g), s.dot(t)), f1 = f < -1.9 ? 2.3 : clamp(f, .03, 2.3), side = s.dot(low.crossVectors(t, g)), out = f1 !== f || Math.abs(side) > .12, f2 = out ? f1 : go ? 1.3 + .5 * (q > 0 ? w1 : w2) : .12 + .75 * (q > 0 ? w1 : w2); to.copy(t).multiplyScalar(Math.cos(f2)).addScaledVector(g, -Math.sin(f2)); turn(K, Hp, Ft, s, out ? .3 : tone); }
    let held = false; line(t, S, E); { const y = q * t.dot(rt), z = t.dot(fw), y1 = clamp(y, -.3, 1), z1 = clamp(z, -.55, 1); if (y1 !== y || z1 !== z) { held = !!HELD; to.copy(t).addScaledVector(rt, q * (y1 - y)).addScaledVector(fw, z1 - z).normalize(); turn(S, Hp, E, t, .3); } }
    { const A = p['a' + k], cx = (p.hL.x + p.hR.x + p.sL.x + p.sR.x) / 4, cy = (p.hL.y + p.hR.y + p.sL.y + p.sR.y) / 4, cz = (p.hL.z + p.hR.z + p.sL.z + p.sR.z) / 4; const x = A.x - cx, y = A.y - cy, z = A.z - cz, h = clamp(x * up.x + y * up.y + z * up.z, -.25 * d.S, .25 * d.S), dx = x - up.x * h, dy = y - up.y * h, dz = z - up.z * h, n = Math.sqrt(dx * dx + dy * dy + dz * dz), r = .19 * d.S; if (!held && n < r && n > .01) { const m = Math.min(LH, r - n) / n, ey = HDN && dy < 0 ? 0 : dy; A.x += dx * m; A.y += ey * m; A.z += dz * m; A.px += dx * m * HSOFT; A.py += ey * m * HSOFT; A.pz += dz * m * HSOFT; } } // hands rest against the body, not in it
  }
  if (NKZ) { const n = p.nk, z0 = d.D.nk[2] * d.S, z = (n.x - (p.sL.x + p.sR.x) / 2) * fw.x + (n.y - (p.sL.y + p.sR.y) / 2) * fw.y + (n.z - (p.sL.z + p.sR.z) / 2) * fw.z; if (z0 > .001 && z < z0) { const e = (z0 - z) * NKZ, wc = e * n.m / (n.m + 2 * p.sL.m); put(n, fw.x * (e - wc), fw.y * (e - wc), fw.z * (e - wc)); for (const q of [p.sL, p.sR]) put(q, -fw.x * wc, -fw.y * wc, -fw.z * wc); } }
  line(t, p.nk, p.hd); const c = t.dot(up); if (c < LC) { to.copy(t).addScaledVector(up, -c).normalize().multiplyScalar(Math.sqrt(1 - LC * LC)).addScaledVector(up, LC).normalize(); u.copy(t); const l = Math.hypot(p.hd.x - p.nk.x, p.hd.y - p.nk.y, p.hd.z - p.nk.z), e = LE * l; let mx = (to.x - u.x) * e, my = (to.y - u.y) * e, mz = (to.z - u.z) * e; const mm = Math.hypot(mx, my, mz); if (mm > NCAP) { mx *= NCAP / mm; my *= NCAP / mm; mz *= NCAP / mm; } if (NDN && my < 0) my = 0; const h = p.hd; h.x += mx; h.y += my; h.z += mz; h.px += mx * NSOFT; h.py += my * NSOFT; h.pz += mz * NSOFT; }
  if (VCAP) { let ax_ = 0, ay_ = 0, az_ = 0; for (const k of ['sL', 'sR', 'hL', 'hR']) { const q = p[k]; ax_ += q.x - q.px; ay_ += q.y - q.py; az_ += q.z - q.pz; } ax_ /= 4; ay_ /= 4; az_ /= 4; const lim = VCAP * HH; for (const k of ['hd', 'eL', 'eR', 'aL', 'aR', 'kL', 'kR', 'fL', 'fR']) { const q = p[k], rx = q.x - q.px - ax_, ry = q.y - q.py - ay_, rz = q.z - q.pz - az_, n = Math.hypot(rx, ry, rz); if (n > lim) { const f = 1 - lim / n; q.px += rx * f; q.py += ry * f; q.pz += rz * f; } } }
}
// A loose neck: the head is not braced to the shoulders any more
const loose = d => d.links.filter((l, i) => i < 11 || i > 12);
Object.assign(Rescue, { joints, loose });
})();
