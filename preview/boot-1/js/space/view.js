// The ship seen from behind, the lamps it carries, and how tense the music is. Part of the stage (stage.js) and drawing only: the rescue knows nothing of any of it, but for the pilot's hands being turned to fit the picture.
(function () {
const T = THREE, { V, glow } = Art, { SHIP, SPOTS, PILOT, OUT, BOAT } = Space, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, ease = v => v * v * (3 - 2 * v), YU = V(0, 1, 0), DOWN = V(0, 0, -1);
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), b1 = V(), b2 = V(), qa = new T.Quaternion(), P = SpaceStage.prototype;

// ---------- The ship from behind ----------
Object.assign(P, {
  // Whoever sits and has no camera open sees the same picture as everybody else who does: the ship from behind and a little above. A button opens their own, and so does getting up
  rides(d) { const o = d.own, k = SPOTS[o.spot]; return o.mode === 'on' && !!k && !o.scope && (k.role !== 'tunnel' || !!o.glide || this.s.ship.held); },
  sets(l) { const s = this.s, r = l.filter(i => this.rides(s.crew[i])).sort((a, b) => (s.crew[b].own.spot === PILOT) - (s.crew[a].own.spot === PILOT)); return r.length > 1 ? [r, ...l.filter(i => !r.includes(i)).map(i => [i])] : l.map(i => [i]); },
  // Where it is seen from. It follows the nose softly, and never rolls. In front of the port it holds the station in view instead, so that the ship can be turned round to it tail first without losing sight of it
  chase(dt) {
    const S = this.s.ship, st = this.s.st, first = !this.C, C = this.C || (this.C = { yaw: 0, tip: .3, far: 22, home: 0, homing: false, v: V(), p: V(), l: V(), q: new T.Quaternion() }), e = k => first ? 1 : 1 - Math.exp(-k * dt); if (first) this.C = C;
    a1.set(0, 0, -1).applyQuaternion(S.Q); const nose = Math.atan2(-a1.x, -a1.z), pitch = Math.asin(clamp(a1.y, -1, 1)); a2.copy(S.P).sub(st.port.p); const far = a2.length(), cone = a2.dot(st.port.n) / (far || 1); C.homing = S.held || (C.homing ? far < 46 && cone > .35 : far < 36 && cone > .6); C.home += ((C.homing ? 1 : 0) - C.home) * e(1.2);
    const led = !C.homing && C.wish != null && S.mode === 'free', want = C.homing ? Math.atan2(a2.x, a2.z) : led ? C.wish : nose, turn = wrap(want - C.yaw); C.lead = (C.lead || 0) + ((led ? 1 : 0) - (C.lead || 0)) * e(1.5); { const m = (1.5 + 3 * C.lead) * dt + (first ? 9 : 0); C.yaw = wrap(C.yaw + clamp(turn * e(1.9 + 8 * C.lead), -m, m)); } C.look = (C.look || 0) + ((led ? C.tilt || 0 : 0) - (C.look || 0)) * e(8);
    const near = soft(34, 7, S.held ? 0 : S.gap), D = 27 - 3 * near, base = .25 + .15 * near + C.look - (C.homing ? 0 : clamp(pitch, -.6, .6) * .6);
    // The first way of standing that has a clear view of the ship: as it is, higher, higher still, or from below
    const from = a3.copy(S.P); from.y += 1.5; let tip = base, d = 0; for (const t of [base, base + .35, base + .75, 1.35, -.35]) { const k = this.room3(from, C.yaw, t, D); if (k > d + 1.5) { d = k; tip = t; } if (d > D * .85) break; }
    C.tip += (tip - C.tip) * e(1.5); C.far += (Math.min(d, D) - C.far) * e(d < C.far ? 7 : 1); { const k = this.room3(from, C.yaw, C.tip, D); if (k < C.far) C.far = Math.max(k, 6); } C.v.lerp(S.v, e(1.6)); // and it hangs back a little as the ship gathers way
    const c = Math.cos(C.tip), f = a4.set(-Math.sin(C.yaw), 0, -Math.cos(C.yaw)); C.p.copy(from).addScaledVector(f, -C.far * c); C.p.y += Math.sin(C.tip) * C.far; C.p.addScaledVector(b1.copy(C.v).sub(S.v).clampLength(0, 2.5), .55); C.l.copy(from).addScaledVector(f, 5 - 2 * near); C.l.y += .3 - near;
    M4.lookAt(C.p, C.l, YU); C.q.setFromRotationMatrix(M4); return C;
  },
  // How far back from a point the view can stand before the station is in the way
  room3(p, yaw, tip, D) { const c = Math.cos(tip), x = Math.sin(yaw) * c, y = Math.sin(tip), z = Math.cos(yaw) * c, st = this.s.st; let u = 3; for (let i = 0; i < 24 && u < D; i++) { const n = st.clear(p.x + x * u, p.y + y * u, p.z + z * u) - .9; if (n < .05) return Math.max(3, u - .3); u += n; } return D; },
  // The right stick looks round, and the ship brings its nose to where they look and holds it there: let go and it stops. In front of the port, and in the ring's picture, the stick turns the ship itself,
  // and left alone it brings its tail to the port and keeps it so (with the helper on)
  steer(o, a, centre) {
    const S = this.s.ship, C = this.C; a1.set(0, 0, -1).applyQuaternion(S.Q); const nose = Math.atan2(-a1.x, -a1.z), k = v => v * Math.abs(v) * .6 + v * .4, dock = o.scope || C && C.homing; if (a.wish === undefined) a.wish = nose; if (centre) a.tip = 0;
    if (dock || !C) { if (C) C.wish = null; a.tip = 0; if (Math.abs(o.u) > .08) { a.idle = 0; a.wish = nose; return; } a.idle = (a.idle || 0) + Rescue.DT; const n = this.s.st.port.n; if (S.assist && a.idle > .7 && Math.hypot(n.x, n.z) > .5) a.wish = Math.atan2(-n.x, -n.z); }
    else { a.wish = nose + clamp(wrap(a.wish - k(o.u) * 1.4 * this.turn * Rescue.DT - nose), -2.2, 2.2); a.tip = clamp((a.tip || 0) - k(o.v) * 1.1 * this.turn * Rescue.DT, -.7, .9); o.v = 0; C.wish = a.wish; C.tilt = a.tip; }
    const e = wrap(a.wish - nose), F = SHIP.fly, w = Math.min(F.rate, Math.abs(e) * 1.1, Math.sqrt(1.1 * F.turn * Math.abs(e))); o.u = Math.abs(e) < .004 ? 0 : -Math.sign(e) * w / F.rate;
  },
  // Right goes right in the picture, whichever way round the ship is in it
  asChased(o) { const C = this.C; if (!C) return; a1.set(0, 0, -1).applyQuaternion(this.s.ship.Q); const n = wrap(C.yaw - Math.atan2(-a1.x, -a1.z)), c = Math.cos(n), s = Math.sin(n), x = o.x, z = o.lift; o.x = x * c - z * s; o.lift = z * c + x * s; if (c < 0) o.v = -o.v; },
  // One player's picture in the chase view, or on its way between there and the ring at the end of the shaft: out over the ship, in one movement
  fly(cam, dt, dock) {
    const C = this.C; cam.mix = clamp((cam.mix || 0) + (dock ? dt : -dt) / 1.1, 0, 1); const u = ease(cam.mix), c = cam.c; if (u > 0) { this.boat.eye('dock', c); if (u >= 1) return true; b1.copy(c.position); qa.copy(c.quaternion); c.position.lerpVectors(C.p, b1, u); c.position.y += Math.sqrt(Math.sin(u * Math.PI)) * 6 * (1 - u * .2); c.quaternion.slerpQuaternions(C.q, qa, soft(.15, .95, u)); } else { c.position.copy(C.p); c.quaternion.copy(C.q); } c.up.set(0, 1, 0);
    cam.shake *= Math.exp(-dt * 4); if (!this.calm) { c.position.x += Math.sin(this.now * 47) * cam.shake * .14; c.position.y += Math.sin(this.now * 53) * cam.shake * .14; } cam.deg = 58; c.updateMatrixWorld(); return false;
  }
});
const M4 = new T.Matrix4();

// ---------- Lamps ----------
// Three lights that move are all there ever are, whatever is lit: each picture gets the three that matter most in it. The beams themselves are cones that anyone can see from the side
const REACH = 80, CONE = .2, VS = 'varying vec3 n,v;varying float u;void main(){u=-position.z;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', FS = 'uniform float k;varying vec3 n,v;varying float u;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(.8,.9,1.)*k*f*f*f*pow(1.-u,1.6)*smoothstep(0.,.02,u),1.);}';
const shaft = () => { const g = new T.CylinderGeometry(1, .02, 1, 20, 1, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, -.5); const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 6; m.layers.set(1); m.visible = false; return m; };
Object.assign(P, {
  lamps() {
    if (this.L) return this.L; const S = this.scene, mk = (id, o) => { const q = { id, p: V(), n: V(0, 0, -1), on: 0, k: 0, beams: Array.from({ length: o.two ? 2 : 1 }, shaft), dot: glow('#eaf4ff', o.size || 1.6), ...o }; q.dot.visible = false; S.add(q.dot, ...q.beams); return q; };
    this.L = [mk('nose', { cone: .34, reach: 60, power: 95, two: true, size: .1 }), ...SHIP.cams.map((_, i) => mk(i, { cone: CONE, reach: REACH, power: 130 })), mk('ring', { cone: .62, reach: 26, power: 20, size: .9 })]; this.extra = [0, 1].map(() => { const l = new T.SpotLight(0xf2f7ff, 0, REACH, CONE, .55, .9); S.add(l, l.target); return l; }); return this.L;
  },
  // Where each points and how bright it is. By day they are lost in the sun
  lampsOn(dt) {
    const S = this.s.ship, L = this.lamps(), st = this.s.st, night = 1 - this.day, e = 1 - Math.exp(-dt * 7); for (const q of L) {
      const cam = typeof q.id === 'number', mine = cam && this.cams.find(m => m.d && m.scope && m.eye === q.id && this.panes.some(p => !p.gone && this.cams[p.lead] === m)); let on = 0; if (this.title) on = 0; else if (cam) { on = S.cams[q.id].on ? 1 : 0; if (mine) { q.p.copy(mine.c.position); q.n.copy(DOWN).applyQuaternion(mine.c.quaternion); } else if (on) this.s.eyeOf(q.id, q.p, q.n); } else if (q.id === 'nose') { on = S.held ? 0 : 1; S.at(a1.set(0, -2.05, -7.8), q.p); q.n.set(0, -.07, -1).normalize().applyQuaternion(S.Q); } else { on = S.held ? 0 : soft(34, 24, S.far); S.ring(q.p); S.faces(q.n); }
      q.k += (on * (.06 + .94 * night) - q.k) * e; if (q.k < .01) q.k = 0; let far = q.reach; if (q.k) { let u = .5; for (let i = 0; i < 18 && u < q.reach; i++) { const n = st.clear(q.p.x + q.n.x * u, q.p.y + q.n.y * u, q.p.z + q.n.z * u); if (n < .15) break; u += Math.max(.2, n); } far = Math.min(q.reach, u + 1); } q.far = far;
      q.beams.forEach((m, i) => { m.visible = q.k > 0 && q.id !== 'ring'; if (!m.visible) return; m.position.copy(q.p); if (q.beams.length > 1) m.position.copy(S.at(a1.copy(SHIP.lamps.search[i].p).setZ(-7.9), a2)); m.quaternion.setFromUnitVectors(DOWN, q.n); const w = Math.tan(q.cone * (q.beams.length > 1 ? .5 : .8)) * far; m.scale.set(w, w, far); m.material.uniforms.k.value = q.k * night * (cam ? .5 : .34); }); q.dot.visible = q.k > .1 && cam; q.dot.position.copy(q.p).addScaledVector(q.n, .1);
    }
  },
  // The three for one picture: the helmet's own first when it is needed, then the lamp of the camera being looked through, then whichever are on
  light3(cam, c, own) {
    const L = this.lamps(), ring = cam && (cam.dock || cam.eye === 'dock'), eye = cam && cam.scope ? ring ? 'ring' : cam.eye : null, l = L.filter(q => q.k > 0).sort((a, b) => (b.id === eye) - (a.id === eye) || (ring ? 0 : (a.id === 'ring') - (b.id === 'ring')) || (eye === null && !own ? 0 : a.p.distanceToSquared(c.position) - b.p.distanceToSquared(c.position))), free = own ? this.extra : [this.head, ...this.extra];
    free.forEach((s, i) => { const q = l[i]; if (!q) { s.intensity = 0; return; } s.color.setHex(0xf2f7ff); s.angle = q.cone; s.penumbra = .6; s.decay = .9; s.distance = q.reach * 1.25; s.intensity = q.power * q.k * Math.pow(clamp(q.far / 40, .15, 1.3), .9); /* the lamp is turned down for what is near, or it would only be white */ s.position.copy(q.p); s.target.position.copy(q.p).add(q.n); s.target.updateMatrixWorld(); }); if (own) { const h = this.head; h.color.setHex(0xfff3dc); h.angle = .55; h.penumbra = .8; h.decay = .9; h.distance = 26; }
    if (cam && cam.chase) { const S = this.s.ship, l = this.room; l.color.setHex(0xa8c4ff); l.distance = 30; l.position.copy(cam.c.position).lerp(S.P, .45); l.position.y += 5; l.intensity = 26 * (1 - this.day); } else { this.room.color.setHex(0xfff1d6); this.room.distance = 11; } // enough of the night sky's own light to see the ship by
    for (const q of L) if (q.id === eye) { for (const m of q.beams) m.visible = false; q.dot.visible = false; } else if (q.k && typeof q.id === 'number') { q.beams[0].visible = true; q.dot.visible = q.k > .1; } // nobody sees the beam they are looking along
  }
});

// ---------- What the station shows of itself in the dark ----------
// A row of small round windows down each side, as bright as the rooms behind them, and slow red lamps at its ends
Object.assign(P, {
  windows(st) {
    const g = new T.Group(), M = Space.MODS, H = Space.HULL + .02, pos = [], room = [], N = 10, taken = p => st.holes.some(h => h.out.distanceTo(p) < 1.5) || [...(st.outer || [])].some(r => st.on(r, p, a2).distanceTo(p) < .42), rim = [], R1 = .19;
    M.forEach((m, i) => { if (m.ax !== 'x') return; for (let x = m.a + 1.3; x < m.b - .9; x += 2.35) for (const s of [-1, 1]) for (const y of [.36, -.36]) { if ((Math.round(x * 3) + (y > 0 ? 1 : 0)) % 2) continue; const n = V(0, Math.sin(y), Math.cos(y) * s), p = V(x, n.y * H, n.z * H); if (taken(p) || Math.abs(x - Space.LX) < 2 && s > 0) continue; const u = V(1, 0, 0), w = V().crossVectors(n, u); for (const [l, r, d] of [[rim, R1 * 1.32, 0], [pos, R1, .008]]) for (let k = 0; k < N; k++) { const q = t => { const e = t / N * Math.PI * 2; return V().copy(p).addScaledVector(n, d).addScaledVector(u, Math.cos(e) * r).addScaledVector(w, Math.sin(e) * r); }; const o = V().copy(p).addScaledVector(n, d), a = q(k), b = q(k + 1); l.push(o, a, b); if (l === pos) room.push(i); } } });
    const geo = l => new T.BufferGeometry().setFromPoints(l), G = geo(pos), c = new Float32Array(pos.length * 3); G.setAttribute('color', new T.BufferAttribute(c, 3)); g.add(new T.Mesh(geo(rim), new T.MeshBasicMaterial({ color: 0x1c2630, side: T.DoubleSide })), new T.Mesh(G, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
    const red = [V(Space.LX, 15.3, 0), V(28.9, 0, 0), V(Space.LX + 11.3, 10.6, 0), V(Space.LX - 11.3, 10.6, 0), V(Space.LX, 2.35, 7.3)].map((p, i) => { const s = glow('#ff2a1c', i === 4 ? .9 : 1.5); s.position.copy(p); s.userData.keep = true; g.add(s); return s; }); return { g, G, room, red };
  },
  shine2(t) { const W = this.ports; if (!W) return; const c = W.G.attributes.color, k = Space.MODS.map((_, i) => this.glow(i)); W.room.forEach((m, i) => { const [l, bad] = k[m], n = i / 10 | 0, out = Math.abs(Math.sin(n * 12.9 + m) * 43758.5) % 1 < bad * .9, r = l < .2 ? .34 : l * (out ? .1 : 1), a = l < .2 ? .05 : r * .72, b = l < .2 ? .03 : r * .36; for (let j = 0; j < 3; j++) c.setXYZ(i * 3 + j, r, a, b); }); c.needsUpdate = true; W.red.forEach((s, i) => { s.material.opacity = (i === 4 ? 1 : .15 + .85 * Math.max(0, Math.sin(t * 1.9 + i * 1.7))) * (.35 + .65 * (1 - this.day)); }); }
});

// ---------- Music ----------
// Always the clock here, and only its first, quiet part: the ticking, the heart and a piano far off. More of it comes in while a player here floats with nothing in reach, or something dangerous is near, and goes again a few seconds after
P.tense = function (dt) {
  const s = this.s, S = s.ship, st = s.st; let k = 0; if (!this.title && !s.over) {
    const F = this.free || (this.free = []), up = v => { if (v > k) k = v; }; s.crew.forEach((d, i) => { if (!(this.who && this.who[i]) || d.own.mode === 'dead') return; const z = d.z, o = d.own, out = z.room === OUT, foot = o.spot < 0 && !o.step, loose = foot && !z.held && !z.task && !z.by && !(z.at.L || z.at.R); F[i] = loose ? (F[i] || 0) + dt : 0; if (o.mode === 'down') up(3); if (F[i] > (out ? .5 : 2)) up(out && z.gap > 1.6 ? 3 : 2);
      if (foot && z.room >= 0 && st.leaking(z.room)) up(2); if (foot && o.air < .3 && (out || st.press(z.room) < .5)) up(3); for (const j of s.jobs) { if (j.live && !j.joined && j.c && j.c.distanceTo(z.c) < 6) up(2); if (j.kind === 'fire' && !j.done && j.m === z.room && j.big > .1) up(3); if (j.kind === 'pod' && !j.done && !j.go && j.heat > .45 && j.where().distanceTo(z.c) < 14) up(j.heat > .75 ? 3 : 2); } });
    if (this.rain) up(3); else if (s.wave && s.wave.t - s.t < 9 && s.wave.t > s.t && s.wave.from) up(2); if (!S.held && this.who && this.who.some(Boolean)) { const c = S.closeUp(); if (S.far < 30 && S.mode === 'free' && c.v > c.safe * 1.15 || S.gap < 14 && S.v.length() > S.pace * 1.35 + .15) up(2); }
  }
  if (s.alive && !s.over) k = 1; /* the bass and the chord come in under it: the only time they do so gladly */ if (k >= (this.edge || 0)) { this.edge = k; this.edgeT = this.now + 5; } else if (this.now > this.edgeT) { this.edge = Math.max(k, this.edge - 1); this.edgeT = this.now + 2.5; } this.mood = { name: 'clock', level: this.edge };
};
void b2; void BOAT;
})();
