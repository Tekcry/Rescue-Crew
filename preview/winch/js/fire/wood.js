// Doors that come apart where they are hit. Each one is a sheet of small pieces of timber: a blow cuts the ones under the blade and cracks those beside it,
// what is cut off from the hinges drops, and once the wood round the lock has gone the lock holds nothing. Water, smoke, heat and fire use whatever holes there are.
(function () {
const { Tower, F } = Fire, { clamp } = Rescue, NU = 8, NV = 14, ALL = NU * NV, KNOB = 1.02;
const TINT = p => p.stair ? 0xb8483c : [0x3f7d6a, 0x4a6b9a, 0x9a4f3a, 0x7a5a8a][(p.id * 7) % 4];
Object.assign(Tower.prototype, {
  // Where a point is on the leaf: across from the hinge, and up from the floor
  on(p, x, y, z) { return [p.wall.along === 'x' ? x - (p.c - p.w / 2) : p.c + p.w / 2 - z, y - p.k * F]; },
  off(p, u, v) { return p.wall.along === 'x' ? { x: p.c - p.w / 2 + u, y: p.k * F + v, z: p.wall.at } : { x: p.wall.at, y: p.k * F + v, z: p.c + p.w / 2 - u }; },
  // The same on a leaf that stands open
  spot(p, u, v) { if (p.front || p.ajar < .05) return this.off(p, u, v); const L = this.leaf(p), g = L.a + L.s * p.ajar * 1.75; return { x: L.x + Math.cos(g) * u, y: p.k * F + v, z: L.z - Math.sin(g) * u }; },
  holed(p, u, v) { const w = p.wood; if (!w) return false; const i = Math.floor(u / p.w * NU), j = Math.floor(v / p.y1 * NV); return i >= 0 && j >= 0 && i < NU && j < NV && w.g[j * NU + i] >= 1; },
  through(p, x, y, z) { if (!p.wood) return false; const [u, v] = this.on(p, x, y, z); return this.holed(p, u, v); },
  gapIn(p) { return p.wood ? p.wood.n / ALL : 0; }, // how much of the door is missing
  low(p) { if (!p.wood) return 0; let n = 0; for (let i = 0; i < NU; i++) if (p.wood.g[i] >= 1) n++; return n / NU; },
  tight(p) { return this.shut(p) && this.gapIn(p) < .06; }, // shut, and near enough in one piece to hold a fire back
  // One blow with the axe at (u, v). Gives back 'door' when the whole thing gives way.
  hack(p, u, v, power = 1) {
    const w = p.wood || (p.wood = { g: new Float32Array(ALL), cuts: [], n: 0, ver: 0 }), R = this.rnd, a = (R() - .5) * 1.1, ca = Math.cos(a), sa = Math.sin(a), soft = power / (.35 + .65 * clamp(p.hp, 0, 1)), du = p.w / NU, dv = p.y1 / NV, was = w.n, fresh = [];
    w.cuts.push({ u, v, a, l: .2 + R() * .06 }); if (w.cuts.length > 12) w.cuts.shift(); w.ver++;
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const c = j * NU + i; if (w.g[c] >= 1) continue; const x = (i + .5) * du - u, y = (j + .5) * dv - v, along = Math.max(0, Math.abs(x * sa + y * ca) - .16), across = Math.abs(x * ca - y * sa), d = Math.sqrt(along * along + across * across * 1.3); if (d > .34) continue; w.g[c] += soft * Math.max(0, 1 - d / .34) * .92; if (w.g[c] >= 1) { w.g[c] = 1; w.n++; fresh.push(c); } }
    p.hp = Math.max(.05, p.hp - .04); const at = this.spot(p, u, v); this.emit('chop', at.x, at.y, at.z, 1, { port: p, chips: fresh.length, tint: TINT(p), size: [du, dv] }); this.hangs(p); return this.part(p, was);
  },
  // The wood nearest to where a blow was aimed, so an axe in a doorway bites the edge of the hole instead of passing through it
  bite(p, u, v, far = .55) {
    if (!this.holed(p, u, v)) return [u, v]; const w = p.wood, du = p.w / NU, dv = p.y1 / NV; let b = null, bn = far; for (let c = 0; c < ALL; c++) { if (w.g[c] >= 1) continue; const x = (c % NU + .5) * du, y = ((c / NU | 0) + .5) * dv, n = Math.hypot(x - u, y - v); if (n < bn) { bn = n; b = [x, y]; } } return b;
  },
  // Anything no longer joined to the hinge side falls away
  hangs(p) {
    const w = p.wood, seen = new Uint8Array(ALL), l = []; for (let j = 0; j < NV; j++) if (w.g[j * NU] < 1) { seen[j * NU] = 1; l.push(j * NU); } while (l.length) { const c = l.pop(), i = c % NU, j = c / NU | 0; for (const [n, ok] of [[c - 1, i > 0], [c + 1, i < NU - 1], [c - NU, j > 0], [c + NU, j < NV - 1]]) if (ok && !seen[n] && w.g[n] < 1) { seen[n] = 1; l.push(n); } }
    for (let c = 0; c < ALL; c++) { if (seen[c] || w.g[c] >= 1) continue; const q = [c]; seen[c] = 1; let i0 = NU, i1 = 0, j0 = NV, j1 = 0; for (let k = 0; k < q.length; k++) { const n = q[k], i = n % NU, j = n / NU | 0; w.g[n] = 1; w.n++; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); for (const [m, ok] of [[n - 1, i > 0], [n + 1, i < NU - 1], [n - NU, j > 0], [n + NU, j < NV - 1]]) if (ok && !seen[m] && w.g[m] < 1) { seen[m] = 1; q.push(m); } } const a = this.spot(p, (i0 + i1 + 1) / 2 * p.w / NU, (j0 + j1 + 1) / 2 * p.y1 / NV); this.emit('board', a.x, a.y, a.z, q.length / ALL, { port: p, tint: TINT(p), size: [(i1 - i0 + 1) * p.w / NU, (j1 - j0 + 1) * p.y1 / NV] }); }
  },
  part(p, was) {
    const w = p.wood, k = this.gapIn(p); if (p.locked) { const i0 = NU - 1, j0 = Math.floor(KNOB / p.y1 * NV); for (const [i, j] of [[0, 0], [-1, 0], [0, 1], [0, -1]]) if (w.g[(j0 + j) * NU + i0 + i] >= 1) { p.locked = false; p.tried = false; this.emit('unlock', ...Object.values(this.spot(p, p.w - .14, KNOB)), 1); break; } }
    if (!w.knob) { const i = Math.min(NU - 1, Math.floor((p.w - .11) / p.w * NU)), j = Math.floor(1.035 / p.y1 * NV), gone = (a, b) => a < 0 || a >= NU || w.g[b * NU + a] >= 1; if (gone(i, j) || gone(i - 1, j) + gone(i, j - 1) + gone(i, j + 1) > 1) { w.knob = true; p.locked = p.tried = false; /* the latch and the lock went with it: nothing holds the door now but its hinges */ const a = this.spot(p, p.w - .11, 1.035); this.emit('knob', a.x, a.y, a.z, 1, { port: p }); } } // the handle goes with the wood it was screwed to
    if (w.n !== was) { this.wm = null; if (was / ALL < .06 && k >= .06) this.breath(p); }
    if (k < .25) return true; p.hp = 0; p.locked = false; p.burnt = true; p.open = 1; const a = this.spot(p, p.w / 2, 1); this.remap(p.k); this.emit('burst', a.x, a.y, a.z, 1, { port: p, tint: TINT(p), left: 1 - k }); return 'door';
  }
});
Object.assign(Fire, { NU, NV, TINT });
})();
