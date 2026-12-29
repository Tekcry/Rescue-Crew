// Flame on people. Hot air is dealt with in sim.js; this is contact with the fire itself. A turnout coat does not catch light, but flame gets through it:
// about a second in it is only a fright, three leave you hurt, five put you down. The cloth blackens and smokes, and what is burnt off it does not come back.
// Nobody else is wearing one: whoever is over a shoulder burns at once.
// No drawing in here.
(function () {
const { DT, clamp } = Rescue, { FireSim, F } = Fire;
const CLOTH = 1.2, FATAL = 5, SKIN = .28, KIT = .09; // seconds before it is through a sound coat, seconds until they are down, and how much life a second goes from somebody without one, and with
Object.assign(FireSim.prototype, {
  // How much flame there is where a body is, 0 to 1. A low fire only licks at the feet, but the feet are in it
  inFlame(d) {
    const T = this.tower, h = d.f.hip, y = Math.min(h.y, d.p.fL.y, d.p.fR.y) + .15; if (!T.inside(h.x, y, h.z)) return 0; const c = T.cell(h.x, y, h.z), b = c < 0 ? 0 : T.b[c]; if (b < .15 || T.holes[c] || y - T.storey(y) * F > .5 + 1.6 * b) return 0; return clamp(.45 + b, 0, 1);
  },
  sears() {
    for (const d of this.dolls) {
      const o = d.own; if (d.state === 'safe' || d.state === 'lost' || d.by || d.shut || d.car || o && (o.mode === 'dead' || o.mode === 'seat')) continue; let k = this.inFlame(d); if (o && o.fogT) k *= .5; /* a curtain of fog holds it off */
      if (!o) { d.lit = k; if (k) d.life = Math.max(0, d.life - DT * k * (d.heavy ? KIT : SKIN)); continue; }
      const was = o.sear || 0; o.lit = k; if (!k) { if (was) o.sear = Math.max(0, was - DT * .22); continue; } o.sear = Math.min(FATAL, was + DT * k); o.char = Math.min(1, (o.char || 0) + DT * k / FATAL); if ((o.hiss = (o.hiss || 0) - DT) <= 0) { o.hiss = .45; this.emit('sear', d.f.c, clamp(o.sear / 3, .2, 1)); }
      const b = o.load; if (b) { if (b.own) { b.own.down -= DT * 3 * k; } else b.life = Math.max(0, b.life - DT * k * (b.heavy ? KIT : SKIN)); b.lit = k; }
      if (o.mode === 'down') { o.down -= DT * 4 * k; continue; } const thin = CLOTH * (1 - .55 * o.char); if (o.sear < thin || o.mode !== 'on') continue; if (was < thin) this.emit('thud', d.f.c, .7);
      o.wound = Math.min(1, (o.wound || 0) + DT * k / (FATAL - CLOTH)); if (o.wound >= 1) { this.collapse(d); o.down = 40; }
    }
  },
  // Flame within a step of where a body lies
  byFlame(d) { const T = this.tower, h = d.f.hip, y = Math.max(h.y, .3); for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { const u = h.x + x, w = h.z + z; if (T.inside(u, y, w)) { const c = T.cell(u, y, w); if (c >= 0 && T.b[c] > .15 && !T.holes[c]) return true; } } return false; },
  // Water on it takes the heat out of the cloth
  douse(o, L) { if (o.sear) o.sear = Math.max(0, o.sear - L * .8); }
});
Object.assign(Fire, { CLOTH, FATAL });
})();
