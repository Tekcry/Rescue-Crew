// Storm winch - cartoon models, sea, sky and particles. Models face -Z like the helicopter.
(function () {
const T = THREE, { HULL, HOIST } = Rescue, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const raw = hex => new T.Color().setHex(hex, T.LinearSRGBColorSpace); // shader colours are written straight to the screen
const PAL = { fog: 0x79a6aa, zenith: 0x1d3150, deep: 0x0a3247, mid: 0x13627a, crest: 0x55bdb8, foam: 0xf0fffa, ink: 0x10202e };
const NIGHT = { fog: 0x050a12, zenith: 0x010307, deep: 0x01060b, mid: 0x04131e, crest: 0x0b2530, foam: 0x31464f, ink: 0x000102 }; // out at sea there is no light but what you bring
// Every lamp the crew carries, for the things that are not lit by the renderer: 0 searchlight, 1 to 3 head torches, 4 hoist light. Position and reach, then direction and the cosine of its edge
const beams = { bp: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4()) }, bd: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4(0, -1, 0, .98)) } };
const BEAM = `uniform vec4 bp[5];uniform vec4 bd[5];float beam(vec3 q,int a){float s=0.;for(int i=0;i<5;i++){if(i<a||bp[i].w<=0.)continue;vec3 l=q-bp[i].xyz;float e=length(l);s+=smoothstep(bd[i].w-.02,bd[i].w+.025,dot(l/max(e,.01),bd[i].xyz))*exp(-e/bp[i].w);}return s;}`;
function shone(p, from = 0) { let s = 0; for (let i = from; i < 5; i++) { const a = beams.bp.value[i], d = beams.bd.value[i]; if (a.w <= 0) continue; const x = p.x - a.x, y = p.y - a.y, z = p.z - a.z, l = Math.hypot(x, y, z) || .01, c = (x * d.x + y * d.y + z * d.z) / l; if (c > d.w) s += Math.exp(-l / a.w) * Math.min(1, (c - d.w) / .02); } return s; }
const FOG = 0.0062, live = [], dark = { value: 0 }; // every colour that changes with the time of day
const tint = k => { const c = raw(PAL[k]); live.push([k, c]); return c; };
const MUD = { deep: 0x4a3c28, mid: 0x7d6645, crest: 0xa89068, foam: 0xe6dcc6 }, MUDN = { deep: 0x070604, mid: 0x15110b, crest: 0x2a2318, foam: 0x4a453a }, lit0 = { value: V(.02, .12, .18) }, lit1 = { value: V(.16, .44, .47) }; let mud = false, last = [false, 0];
// Flood water is brown, by day, by night and under the searchlight
function muddy(on) { mud = !!on; mud ? wetU.seaFo.value.set(.64, .56, .43, .22) : wetU.seaFo.value.set(.9, .96, .95, 1); mud ? (lit0.value.set(.12, .09, .05), lit1.value.set(.46, .38, .25)) : (lit0.value.set(.02, .12, .18), lit1.value.set(.16, .44, .47)); time(...last); }
const murk = { value: 0 }, air = { value: FOG }; // how black the weather is, and how far you can see through it
function time(night, bad = 0) { last = [night, bad]; dark.value = +night; murk.value = bad; const P = night ? mud ? { ...NIGHT, ...MUDN } : NIGHT : mud ? { ...PAL, ...MUD } : PAL, f = (k, c) => c.setHex(P[k], T.LinearSRGBColorSpace).multiplyScalar(1 - bad * (night ? .12 : .34)); for (const [k, c] of live) f(k, c); return f('fog', new T.Color()).getHex(T.LinearSRGBColorSpace); }

const steps = new T.DataTexture(new Uint8Array([95, 165, 225, 255]), 4, 1, T.RedFormat); steps.minFilter = steps.magFilter = T.NearestFilter; steps.needsUpdate = true;
const mats = {};
const toon = (c, o) => { const k = c + JSON.stringify(o || ''); return mats[k] || (mats[k] = new T.MeshToonMaterial({ color: c, gradientMap: steps, ...o })); };
const lineMat = new T.ShaderMaterial({
  side: T.BackSide, uniforms: { c: { value: tint('ink') }, f: { value: tint('fog') }, q: { value: FOG } },
  vertexShader: `varying float d;void main(){vec4 q=vec4(position,1.);vec3 nn=normal;
#ifdef USE_INSTANCING
q=instanceMatrix*q;nn=mat3(instanceMatrix)*nn;
#endif
vec4 p=modelViewMatrix*q;vec3 n=normalize(normalMatrix*nn);d=-p.z;p.xyz+=n*clamp(d*.0026,.012,.09);gl_Position=projectionMatrix*p;}`,
  fragmentShader: `uniform vec3 c,f;uniform float q;varying float d;void main(){float k=d*q;gl_FragColor=vec4(mix(f,c,exp(-k*k)),1.);}`
});
function mesh(g, c, o = {}) {
  const m = new T.Mesh(g, c.isMaterial ? c : toon(c)); m.castShadow = o.cast ?? true; m.receiveShadow = true;
  if (o.line !== false) m.add(new T.Mesh(g, lineMat));
  if (o.at) m.position.set(...o.at); if (o.rot) m.rotation.set(...o.rot); if (o.size) m.scale.set(...o.size); return m;
}
// Box with rounded corners
function rbox(w, h, d, r = .08, n = 3) {
  if (n === 3) n = LITE ? 1 : 2; /* two steps round a corner read as round at this size; scenery gets one */ const g = new T.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), p = g.attributes.position, nn = g.attributes.normal, a = V(), b = V(), H = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i); const s = [w / 2, h / 2, d / 2], v = a.toArray().map((x, k) => { const u = x / s[k]; return Math.sign(u) * (Math.abs(u) > .34 ? H[k] + (Math.abs(u) - 1 / 3) * 1.5 * r : Math.abs(u) * 3 * H[k]); });
    a.set(...v); b.set(...v.map((x, k) => Math.max(-H[k], Math.min(H[k], x)))); a.sub(b); if (a.lengthSq() < 1e-9) a.fromBufferAttribute(nn, i); a.normalize(); nn.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, r); p.setXYZ(i, b.x, b.y, b.z);
  } return g;
}
// Scenery that only stands in the background is built with fewer faces: lite(() => ...) makes everything inside it that way
let LITE = 0; const lite = (f, k = 1) => { const was = LITE; LITE = Math.max(was, k); try { return f(); } finally { LITE = was; } }; // 1: scenery, 2: people who only ever stand in the background
const ball = (r, a = 16, b = 10) => new T.SphereGeometry(r, LITE ? Math.min(a, LITE > 1 ? 10 : 12) : a, LITE ? Math.min(b, LITE > 1 ? 7 : 8) : b), rod = (r, l, r2 = r, n = 12) => new T.CylinderGeometry(r2, r, l, LITE ? Math.min(n, LITE > 1 ? 6 : 9) : n), pill = (r, l) => new T.CapsuleGeometry(r, l, LITE > 1 ? 1 : LITE ? 2 : 3, LITE > 1 ? 6 : LITE ? 8 : 10);
const rboxN = (w, h, d, r, n) => rbox(w, h, d, r, n);

// ---------- People ----------
const LOOK = {
  swimmer:  { suit: 0xffcf1f, leg: 0xffcf1f, skin: 0xf0b48a, glove: 0x20242c, boot: 0xff5a1f },
  swimmer2: { suit: 0xff7a3c, leg: 0xff7a3c, skin: 0x8d5a3a, glove: 0x20242c, boot: 0xffcf1f },
  swimmer3: { suit: 0x35c3b0, leg: 0x35c3b0, skin: 0xf6c6a2, glove: 0x20242c, boot: 0xff5a1f },
  swimmer4: { suit: 0xe86a9a, leg: 0xe86a9a, skin: 0xb8774a, glove: 0x20242c, boot: 0xffcf1f },
  swimmer5: { suit: 0x9be564, leg: 0x9be564, skin: 0xe0a47c, glove: 0x20242c, boot: 0x20242c },
  pilot:    { suit: 0x33507d, leg: 0x33507d, skin: 0xc98a5e, glove: 0x20242c, boot: 0x20242c },
  crew:     { suit: 0x33507d, leg: 0x33507d, skin: 0xf0b48a, glove: 0x20242c, boot: 0x20242c },
  skipper:  { suit: 0xd8332a, leg: 0x2b3a55, skin: 0xf2b08c, glove: 0xf2b08c, boot: 0x222831, vest: 1 },
  deckhand: { suit: 0x1aa79c, leg: 0x3d4f7a, skin: 0x8d5a3a, glove: 0x8d5a3a, boot: 0x222831, vest: 1 },
  cook:     { suit: 0xfafafa, leg: 0x50586a, skin: 0xf6c6a2, glove: 0xf6c6a2, boot: 0x222831, vest: 1 },
  engineer: { suit: 0x7d56d6, leg: 0x7d56d6, skin: 0xb97a50, glove: 0xb97a50, boot: 0x222831, vest: 1 },
  bosun:    { suit: 0x2f9e52, leg: 0x2b3a55, skin: 0x7a4a2e, glove: 0x7a4a2e, boot: 0x222831, vest: 1 },
  cadet:    { suit: 0x3f7fe0, leg: 0x3f7fe0, skin: 0xf6c6a2, glove: 0xf6c6a2, boot: 0x222831, vest: 1 },
  stoker:   { suit: 0x9a6a3c, leg: 0x4a3b34, skin: 0xe0a37c, glove: 0x3b2a20, boot: 0x222831, vest: 1 },
  mate:     { suit: 0xe25fa0, leg: 0x3a4660, skin: 0xb97a50, glove: 0xb97a50, boot: 0x222831, vest: 1 },
  medic:    { suit: 0xbfe8ea, leg: 0xbfe8ea, skin: 0xf0b48a, glove: 0xf4f6f4, boot: 0x222831, vest: 1 },
  purser:   { suit: 0x23304f, leg: 0x23304f, skin: 0xe0a37c, glove: 0xe0a37c, boot: 0x222831, vest: 1 },
  oiler:    { suit: 0x5b6470, leg: 0x3b424c, skin: 0x8d5a3a, glove: 0x20242c, boot: 0x222831, vest: 1 },
  painter:  { suit: 0xf2e6c8, leg: 0xb8d8e8, skin: 0xf0b48a, glove: 0xf0b48a, boot: 0x222831, vest: 1 },
  welder:   { suit: 0xc97b2a, leg: 0x5a4632, skin: 0x7a4a2e, glove: 0xd9c08a, boot: 0x222831, vest: 1 },
  sparky:   { suit: 0xf0a020, leg: 0x2f4a6b, skin: 0xf0b48a, glove: 0xd9c08a, boot: 0x222831, vest: 1 },
  driller:  { suit: 0xb8352c, leg: 0xb8352c, skin: 0xc98a5e, glove: 0xd9c08a, boot: 0x222831, vest: 1 },
  roughneck:{ suit: 0x2c6fb0, leg: 0x2c6fb0, skin: 0x7a4a2e, glove: 0xd9c08a, boot: 0x222831, vest: 1 },
  derrick:  { suit: 0x3f8f7a, leg: 0x33413e, skin: 0xf6c6a2, glove: 0x20242c, boot: 0x222831, vest: 1 },
  tester:   { suit: 0xd0d6dc, leg: 0x55657a, skin: 0x8d5a3a, glove: 0x20242c, boot: 0x222831, vest: 1 },
  diver:    { suit: 0x20242c, leg: 0x20242c, skin: 0xe0a37c, glove: 0xff5a1f, boot: 0xffcf1f, vest: 1 },
  dog:      { suit: 0xb9733a, leg: 0xb9733a, skin: 0xb9733a, glove: 0xfff0dc, boot: 0xfff0dc, vest: 1 }
};
const eyeW = toon(0xffffff), black = new T.MeshBasicMaterial({ color: 0x14161c }), M4 = new T.Matrix4(), a = V(), b = V(), c = V(), YU = V(0, 1, 0);
const FL = V(), FN = V();
// The boot (owner's pick, 31 Dec: "Boot 1", the rounded work boot). One welded skin lofted from the sole's own outline: round toe, narrower waist, round heel, the sole flush with the upper, a low heel step. Shape only: it sits rigid on the shin as the old box did.
// Foot frame: origin at the ankle, x to the wearer's right, y out of the top of the foot, z to the heel. s: +1 a right boot, -1 a left one. Shape and figures: handover/tools/body/boot-shapes.js (s1).
const bootGeo = {};
function bootParts(S, s, fire) { const key = S + '|' + s + '|' + (fire ? 1 : 0); if (bootGeo[key]) return bootGeo[key];
  const SOLE = .082, TOE = .22, LEN = .3, HALF = .0825, NST = 26, M = 10, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const curve = pts => u => { let i = 0; while (i < pts.length - 2 && u > pts[i + 1][0]) i++; const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], t = cl((u - x0) / (x1 - x0), 0, 1), n = pts.length - 1, sl = k => k <= 0 ? (pts[1][1] - pts[0][1]) / (pts[1][0] - pts[0][0]) : k >= n ? (pts[n][1] - pts[n - 1][1]) / (pts[n][0] - pts[n - 1][0]) : (pts[k + 1][1] - pts[k - 1][1]) / (pts[k + 1][0] - pts[k - 1][0]), m0 = sl(i) * (x1 - x0), m1 = sl(i + 1) * (x1 - x0), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * m1; };
  const sp = { plan: [[0, .076], [.28, HALF], [.5, .075], [.7, .081], [1, .081]], toeLen: .27, toeN: 2.25, heelLen: .267, heelN: 2.1, lean: .012, sole: .03, bv: .007, step: .014, breast: .7, spring: .013, springLen: .17, top: [[0, .052], [.17, .06], [.36, .068], [.52, .09], [.64, .114], [.74, .118], [1, .118]], capLen: .17, capN: 2.2, e1: .55, e2: .8, shaft: .084, ring: .006, cuffAt: .06 };
  let up0 = 0, up1 = 0; const us = []; for (let i = 0; i <= NST; i++) us.push((1 - Math.cos(Math.PI * i / NST)) / 2); us.push(sp.breast - .006, sp.breast + .006); us.sort((a, b) => a - b); const wf = curve(sp.plan), tf = curve(sp.top);
  const rings = noArch => us.map(u => { const z = -TOE + LEN * u, spr = u < sp.springLen ? sp.spring * (1 - u / sp.springLen) ** 2 : 0, cx = -s * sp.lean * Math.max(0, 1 - u / .6) ** 2, tr = u < sp.toeLen ? Math.max(0, 1 - (1 - u / sp.toeLen) ** sp.toeN) ** (1 / sp.toeN) : 1, hv = (u - (1 - sp.heelLen)) / sp.heelLen, hr = hv > 0 ? Math.max(0, 1 - hv ** sp.heelN) ** (1 / sp.heelN) : 1;
    const ws = Math.min(wf(u), HALF - Math.abs(cx)) * tr * hr, wb = Math.max(0, ws - sp.bv), arch = noArch || u > sp.breast ? 0 : sp.step * sm(.32, .5, u), yb = -SOLE + spr + arch, ys = -SOLE + sp.sole + spr, cr = u < sp.capLen ? Math.max(0, 1 - (1 - u / sp.capLen) ** sp.capN) ** (1 / sp.capN) : 1, hb = hv > 0 ? Math.max(0, 1 - hv * hv) ** .15 : 1, h = Math.max(.002, tf(u) * cr * hb), e1 = sp.e1 + (.22 - sp.e1) * sm(.45, .68, u);
    const ring = [], add = (x, y) => ring.push(V(x + cx, y, z)); for (let q = 0; q <= 4; q++) add(-wb + wb * q / 2, yb); add(ws, Math.min(yb + sp.bv, ys - .003)); add(ws, ys); up0 = ring.length - 1;
    for (let q = 1; q < M; q++) { const an = Math.PI * q / M, c = Math.cos(an); add(ws * Math.sign(c) * Math.abs(c) ** e1, ys + h * Math.sin(an) ** sp.e2); } add(-ws, ys); up1 = ring.length - 1; add(-ws, Math.min(yb + sp.bv, ys - .003)); return ring; });
  const smooth = (P, top) => { const ns = P.length, nr = P[0].length, N = P.map(r => r.map(() => V())), e1 = V(), e2 = V(), fn = V(); for (let i = 0; i < ns - 1; i++) for (let j = 0; j < nr; j++) { const k = (j + 1) % nr, q = [[i, j], [i + 1, j], [i + 1, k], [i, k]]; for (const [x, y, z] of [[0, 1, 2], [0, 2, 3]]) { e1.subVectors(P[q[y][0]][q[y][1]], P[q[x][0]][q[x][1]]); e2.subVectors(P[q[z][0]][q[z][1]], P[q[x][0]][q[x][1]]); fn.crossVectors(e1, e2); for (const [a2, b2] of q) N[a2][b2].add(fn); } }
    const flip = N[ns >> 1][top].y < 0 ? -1 : 1; for (const r of N) for (const n of r) { if (n.lengthSq() < 1e-18) n.set(0, 1, 0); n.normalize().multiplyScalar(flip); } N.flip = flip; return N; };
  const P = rings(false), ns = P.length, nr = P[0].length, N = smooth(P, up0 + (M >> 1)), LN = smooth(rings(true), up0 + (M >> 1)); /* the outline's normals are those of the boot without its heel step, level round the rim of the sole: no ink shards in the step, none dipping into the deck */
  LN.forEach((r, i) => { const lv = n => { n.y = 0; if (n.lengthSq() < 1e-6) n.set(0, 0, i < ns / 2 ? -1 : 1); return n.normalize(); }, a2 = lv(r[nr - 1]), b2 = lv(r[5]); for (let j = 0; j < 5; j++) { r[j].copy(a2).lerp(b2, j / 4); r[j].y = .18; r[j].normalize(); } if (i === 0 || i === ns - 1) for (const n of r) n.set(0, 0, i ? 1 : -1); });
  const A = () => ({ p: [], n: [] }), U = A(), SO = A(), IK = A(), ST = A(), put = (o, p, n, out = 0) => { o.p.push((p.x + n.x * out) * S, (p.y + n.y * out) * S, (p.z + n.z * out) * S); o.n.push(n.x, n.y, n.z); };
  for (let i = 0; i < ns - 1; i++) for (let j = 0; j < nr; j++) { const k = (j + 1) % nr, upper = j >= up0 && j < up1, q = N.flip > 0 ? [[i, j], [i + 1, j], [i + 1, k], [i, k]] : [[i, j], [i, k], [i + 1, k], [i + 1, j]], strip = fire && us[i] >= .2 && us[i + 1] <= .36 && j >= up0 + 2 && j < up1 - 2; /* a firefighter's reflective strip, over the instep */
    for (const t of [[0, 1, 2], [0, 2, 3]]) for (const x of t) { const [a2, b2] = q[x]; put(upper ? U : SO, P[a2][b2], N[a2][b2]); put(IK, P[a2][b2], LN[a2][b2]); if (strip) put(ST, P[a2][b2], N[a2][b2], .004); } }
  const geo = o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.computeBoundingSphere(); return g; };
  const lathe = (prof, n = 14) => { const o = A(), Nn = prof.map((p, i) => { const a2 = prof[Math.max(0, i - 1)], b2 = prof[Math.min(prof.length - 1, i + 1)], t = V(b2[0] - a2[0], b2[1] - a2[1], 0).normalize(); return [t.y, -t.x]; }), pt = (i, k) => { const t = k / n * 2 * Math.PI, c = Math.cos(t), s2 = Math.sin(t), p = prof[i]; o.p.push(p[0] * c * S, p[1] * S, p[0] * s2 * S); o.n.push(Nn[i][0] * c, Nn[i][1], Nn[i][0] * s2); };
    for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < n; k++) { pt(i, k); pt(i + 1, k); pt(i + 1, k + 1); pt(i, k); pt(i + 1, k + 1); pt(i, k + 1); } return geo(o); }; /* the shaft and its cuff: round, about the shin */
  const r = sp.shaft, r2 = r + sp.ring, y0 = sp.cuffAt, y1 = .11, e = .012;
  return bootGeo[key] = { up: geo(U), sole: geo(SO), ink: geo(IK), strip: fire ? geo(ST) : null, shaft: lathe([[r * .5, -.02], [r, -.02], [r, y0]]), cuff: lathe([[r, y0], [r2, y0 + sp.ring], [r2, y1 - e], [Math.max(r2 - e, .079), y1], [.07, y1]]) }; }
function boot1(p, S, s, col, fire) { const B = bootParts(S, s, fire), k = new T.Color(col).multiplyScalar(fire ? 1.6 : 1.45).getHex(); p.add(mesh(B.up, col, { line: false }), mesh(B.sole, fire ? 0x15181d : 0x4a5260, { line: false }), new T.Mesh(B.ink, lineMat), mesh(B.shaft, col), mesh(B.cuff, k)); if (B.strip) p.add(mesh(B.strip, 0xe8ff7a, { line: false })); }
class Figure {
  constructor(d) {
    this.d = d; const S = d.S, L = LOOK[d.look], fins = d.own && !L.fire && !L.space, fat = L.space === 2 ? 1.27 : 1, dry = d.dry, g = this.g = new T.Group(), dog = d.dog; this.bones = []; this.tilt = !dog && d.D.back ? (l => [d.D.sh[1] / l, d.D.back / l])(Math.hypot(d.D.sh[1], d.D.back)) : null; /* the trunk leans forward of the hips-to-shoulders line, so the shoulder joints sit behind the middle of the chest */
    const torso = this.torso = new T.Group(), head = this.head = new T.Group(); g.add(torso, head); torso.matrixAutoUpdate = head.matrixAutoUpdate = false;
    const add = (p, geo, col, o) => { const m = mesh(geo, col, o); p.add(m); return m; };
    const bone = (x, y, r, col, l, leg) => { const m = mesh(pill(r * fat * S, l), col); g.add(m); this.bones.push([m, d.p[x], d.p[y], leg]); return m; };
    const shade = (col, k) => new T.Color(col).multiplyScalar(k).getHex(), band = (m, r, h, col, y) => m.add(mesh(rod(r * fat * S, h * S, r * fat * S, 12), col, { at: [0, y * S, 0], line: false })); /* a ring round a limb: limbs spin freely about their length, so only round things can ride on them */
    const [ua, fa] = d.D.arm, [th, sh] = d.D.leg, RU = .07, RF = .058, RT = .09, RS = .074; /* limb radii: upper arm, forearm, thigh, shin */
    // A dog's legs are drawn from its flanks, not from the spine where the skeleton has them: each leg is the skeleton's own, made shorter and moved out and down to the flank. [root joint, how much shorter, out to the side, along the spine, down from it]
    const DL = dog ? { L: [[d.p.sL, .22 / .34, -.04, .01, .12], [d.p.hL, .22 / .36, -.05, .04, .13]], R: [[d.p.sR, .22 / .34, .04, .01, .12], [d.p.hR, .22 / .36, .05, .04, .13]] } : null;
    for (const s of ['L', 'R']) {
      if (dog) { const [F, B] = DL[s]; bone('s' + s, 'e' + s, .062, L.suit, ua * S * F[1], F); bone('e' + s, 'a' + s, .05, L.suit, fa * S * F[1], F); bone('h' + s, 'k' + s, .068, L.suit, th * S * B[1], B); bone('k' + s, 'f' + s, .052, L.suit, sh * S * B[1], B); }
      else { const up = bone('s' + s, 'e' + s, RU, L.suit, ua * S), fore = bone('e' + s, 'a' + s, RF, L.suit, fa * S), thigh = bone('h' + s, 'k' + s, RT, L.leg, th * S), shin = bone('k' + s, 'f' + s, RS, L.leg, sh * S);
        if (L.fire) { band(fore, RF + .006, .045, 0xe8ff7a, fa / 2 - .1); band(shin, RS + .007, .05, 0xe8ff7a, sh / 2 - .13); band(up, RU + .006, .045, 0xe8ff7a, 0); } /* reflective bands on a turnout coat and trousers */
        else if (L.space === 2) { band(up, RU + .006, .06, L.band, 0); band(fore, RF + .005, .03, 0xb9c4cc, .02); band(thigh, RT + .006, .06, L.band, -.04); band(shin, RS + .005, .03, 0xb9c4cc, .02); } /* a pressure suit: the colour of whoever is in it, and the rings of its joints */
        else if (d.own && !L.space) { band(up, RU + .007, .05, 0xdfe6ea, -.02); band(thigh, RT + .008, .035, d.look === 'pilot' || d.look === 'crew' ? 0x20242c : 0xe0312b, -th / 2 + .12); if (fins) band(shin, RS + .011, .1, 0x20242c, -sh / 2 + .03); } /* arm bands, the harness leg loops, and a swimmer's knee pads */
        else band(shin, RS + .008, .045, shade(L.leg, .72), sh / 2 - .07); /* trouser hems */
      }
    }
    this.ends = ['aL', 'aR', 'fL', 'fR'].map((k, i) => { const foot = i > 1, m = new T.Group(); m.matrixAutoUpdate = false; g.add(m);
      if (dog) add(m, ball(.07 * S), L.glove); else if (!foot) { add(m, ball(.092 * S), L.glove, { size: [1, 1.08, .9] }); add(m, ball(.042 * S), L.glove, { at: [(i ? -1 : 1) * .068 * S, .03 * S, -.055 * S], line: false }); add(m, rod((RF + .015) * S, .06 * S, (RF + .015) * S, 12), L.fire ? L.suit : L.space === 2 ? L.band : d.own && !L.space ? 0x20242c : shade(L.suit, L.suit === 0xfafafa ? .82 : 1.22), { at: [0, .105 * S, 0], line: false }); }
      else if (fins) { const fin = new T.Group(), boot = new T.Group(); add(fin, rbox(.15 * S, .1 * S, .2 * S, .045 * S), 0x20242c, { at: [0, 0, -.03 * S] }); add(fin, rbox(.23 * S, .035 * S, .34 * S, .016 * S), L.boot, { at: [0, -.03 * S, -.26 * S] });
        boot1(boot, S, i === 2 ? -1 : 1, 0x20242c, false);
        for (const q of [fin, boot]) { if (globalThis.Scenery) Scenery.bake(q); q.userData.keep = true; m.add(q); } fin.visible = false; (this.fins || (this.fins = [])).push([fin, boot]); } /* fins are worn in the water only: out of it the boots are on (see update) */
      else boot1(m, S, i === 2 ? -1 : 1, L.boot, !!L.fire);
      if (!dog && globalThis.Scenery) Scenery.bake(m);
      return [m, d.p[k], d.p[(foot ? 'k' : 'e') + k[1]], foot, dog ? DL[k[1]][foot ? 1 : 0] : null]; });
    const B = (w, h, dd, r, col, x, y, z, o) => add(torso, rbox(w * S, h * S, dd * S, r * S), col, { at: [x * S, y * S, z * S], ...o });
    if (dog) {
      add(torso, pill(.17 * S, .42 * S), L.suit, { at: [0, .28 * S, 0] }); if (!dry) { add(torso, rbox(.38 * S, .3 * S, .4 * S, .12 * S), 0xff6a1f, { at: [0, .36 * S, 0] }); B(.4, .06, .42, .02, 0xffffff, 0, .36, 0, { line: false }); } else B(.3, .05, .34, .02, 0xd8332a, 0, .5, -.02, { line: false });
      this.tail = add(torso, pill(.035 * S, .26 * S), L.suit, { at: [0, -.12 * S, .18 * S] });
    } else {
      B(.42, .36, .27, .12, L.suit, 0, .37, 0); B(.35, .3, .25, .11, L.leg, 0, .07, 0); B(.36, .06, .27, .025, 0x20242c, 0, .2, 0, { line: false }); add(torso, rod(.075 * S, .16 * S), L.skin, { at: [0, .57 * S, 0], line: false });
      if (L.fire) { // turnout coat, reflective bands, and the air set on the back
        B(.46, .1, .32, .04, L.suit, 0, .13, 0); for (const y of [.13, .33]) { B(.465, .055, .325, .02, 0xe8ff7a, 0, y, 0, { line: false }); } B(.05, .34, .3, .02, 0x20242c, .13, .4, 0, { line: false }); B(.05, .34, .3, .02, 0x20242c, -.13, .4, 0, { line: false }); add(torso, pill(.1 * S, .34 * S), 0xffd21f, { at: [0, .34 * S, .24 * S] }); B(.26, .06, .08, .02, 0x20242c, 0, .25, .16, { line: false });
      } else if (L.space === 2) { // the hard top of the suit, the box on the chest that runs it, and the pack that keeps them alive
        B(.5, .4, .34, .13, L.suit, 0, .36, 0); B(.42, .12, .3, .05, 0xb9c4cc, 0, .1, 0, { line: false }); B(.42, .5, .2, .06, L.suit, 0, .36, .24); B(.3, .1, .03, .012, L.band, 0, .5, .345, { line: false }); B(.36, .06, .03, .012, 0x9aa6af, 0, .2, .345, { line: false }); B(.2, .13, .08, .02, 0x3a4652, 0, .3, -.18, { line: false }); for (const x of [-.055, 0, .055]) B(.03, .03, .02, .006, x ? 0xdfe6ea : 0xff6a3a, x, .32, -.225, { line: false }); add(torso, new T.TorusGeometry(.17 * S, .03 * S, 6, 18), 0xb9c4cc, { at: [0, .6 * S, 0], rot: [Math.PI / 2, 0, 0], line: false });
      } else if (dry) { B(.44, .05, .285, .02, L.leg, 0, .24, 0, { line: false }); /* a shirt: collar, buttons and a pocket */
        for (const s of [-1, 1]) B(.11, .05, .07, .018, shade(L.suit, L.suit === 0xfafafa ? .85 : 1.25), s * .075, .545, -.105, { line: false, rot: [0, 0, s * -.45] }); for (const y of [.31, .39, .47]) add(torso, ball(.017 * S, 8, 6), shade(L.suit, .6), { at: [0, y * S, -.137 * S], line: false }); B(.1, .09, .016, .006, shade(L.suit, .86), .115, .43, -.134, { line: false }); }
      else if (L.vest) { B(.47, .38, .36, .11, 0xff6a1f, 0, .37, -.01); B(.035, .3, .02, .008, 0x20242c, 0, .37, -.195, { line: false }); B(.48, .055, .37, .02, 0xffffff, 0, .29, -.01, { line: false }); add(torso, new T.TorusGeometry(.15 * S, .055 * S, 8, 18), 0xff6a1f, { at: [0, .58 * S, -.01], rot: [Math.PI / 2, 0, 0] });
        for (const s of [-1, 1]) B(.1, .065, .02, .006, 0xdfe6ea, s * .125, .475, -.186, { line: false }); B(.48, .035, .37, .014, 0x20242c, 0, .395, -.01, { line: false }); B(.075, .06, .03, .01, 0x59636e, .1, .395, -.195, { line: false }); /* reflective patches, a chest strap and its buckle */
        add(torso, pill(.014 * S, .05 * S), 0xffd21f, { at: [-.15 * S, .33 * S, -.2 * S], rot: [0, 0, .3], line: false }); B(.42, .05, .1, .02, 0xdfe6ea, 0, .5, .16, { line: false }); } /* a whistle on its cord, and a reflective strip across the back */
      else { for (const s of [-1, 1]) B(.055, .42, .3, .02, d.own ? 0xe0312b : 0xff6a1f, s * .12, .36, 0, { line: false }); B(.44, .06, .3, .025, d.own ? 0xe0312b : 0xff6a1f, 0, .27, 0, { line: false }); add(torso, new T.TorusGeometry(.035 * S, .012 * S, 6, 12), 0xdfe6ea, { at: [0, .42 * S, -.16 * S], line: false });
        B(.085, .11, .055, .018, 0x20242c, -.125, .46, -.155, { line: false }); add(torso, pill(.008 * S, .09 * S), 0x20242c, { at: [-.15 * S, .56 * S, -.15 * S], line: false }); add(torso, ball(.016 * S, 8, 6), new T.MeshBasicMaterial({ color: 0xff4a3a }), { at: [-.105 * S, .5 * S, -.185 * S], line: false }); /* radio */
        B(.11, .1, .05, .015, d.own ? 0xe0312b : 0xff6a1f, .12, .14, -.14, { line: false }); B(.3, .16, .05, .02, 0x20242c, 0, .1, .15, { line: false }); } /* a pouch at the hip and a pack on the back of the belt */
    }
    if (!dog) B(.075, .055, .02, .008, 0xc9ced6, 0, .2, -.137, { line: false }); /* belt buckle */
    if (d.own && d.own.strops !== undefined) { // what a swimmer carries is on them to see: two spare strops coiled at the left hip, the flare pistol in its holster at the right
      this.spare = [-.075, .045].map(z => add(torso, new T.TorusGeometry(.062 * S, .014 * S, 6, 14), 0xffd21f, { at: [-.235 * S, .085 * S, z * S], rot: [0, 1.57, 0], size: [1, 1.55, 1], line: false }));
      B(.045, .13, .11, .015, 0x20242c, .232, .1, 0, { line: false }); this.pistol = add(torso, rbox(.034 * S, .05 * S, .15 * S, .01 * S), 0xff6a1f, { at: [.24 * S, .185 * S, -.015 * S], line: false });
      B(.034, .13, .026, .008, 0x20242c, -.1, .43, -.165, { line: false }); B(.03, .055, .03, .008, 0xf2c230, -.1, .52, -.165, { line: false }); /* a rescue knife, handle down on the chest strap: it cuts line and netting, and its butt breaks glass */
      if (d.axe) { B(.03, .32, .034, .012, 0x8a5a2b, .255, -.02, .1, { line: false }); B(.034, .09, .11, .008, 0xd6332a, .255, .12, .13, { line: false }); B(.03, .09, .02, .004, 0xc9ced3, .255, .12, .19, { line: false }); } /* the aircraft's crash axe, in a loop behind the right hip, head up: for roofs */
      this.inHand = mesh(rbox(.034 * S, .05 * S, .15 * S, .01 * S), 0xff6a1f, { line: false }); this.inHand.visible = false; g.add(this.inHand); for (const m of [...this.spare, this.pistol]) m.userData.keep = true; }
    this.face(head, L, S, add);
    // the parts that never move against each other become one mesh each, so that the detail costs nothing to draw
    for (const m of [...this.eyes, this.mouth, ...(this.brows || []), this.tail, ...(this.ears || [])]) if (m) m.userData.keep = true; if (globalThis.Scenery) { Scenery.bake(torso); Scenery.bake(head); }
    g.traverse(m => { m.frustumCulled = false; });
  }
  face(h, L, S, add) {
    const d = this.d, k = L.head || d.look, R = d.dog ? .19 : .235, A = (geo, col, x, y, z, o = {}) => add(h, geo, col, { ...o, at: [x * S, y * S, z * S] });
    A(ball(R * S), L.skin, 0, 0, 0, { size: d.dog ? [1, .95, 1] : [1, 1.04, .96] }); if (d.hurt) { A(rod(.243 * S, .075 * S, .243 * S, 14), 0xf4f2ea, 0, .075, 0, { size: [1, 1, .97], line: false }); A(ball(.04 * S), 0xc2332b, .15, .08, .17, { size: [1, 1, .5], line: false }); } /* a dressing round the head, and it has bled through */
    if (d.dog) {
      A(rbox(.17 * S, .13 * S, .2 * S, .06 * S), 0xfff0dc, 0, -.06, -.2); A(ball(.045 * S), 0x20242c, 0, -.01, -.31, { line: false });
      this.ears = [-1, 1].map(s => A(rbox(.05 * S, .22 * S, .13 * S, .024 * S), 0x7d4520, s * .19, .02, .02, { rot: [0, 0, s * .25] })); A(rbox(.07 * S, .1 * S, .02 * S, .009 * S), 0xff7d8a, 0, -.15, -.27, { line: false });
    }
    const helmet = k === 'swimmer' || k === 'pilot' || k === 'crew';
    this.eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .085 * S, .03 * S, -(d.dog ? .165 : .195) * S); h.add(e); e.add(mesh(ball(.056 * S, 12, 10), eyeW, { line: false })); const p = mesh(ball(.03 * S, 10, 8), black, { line: false, at: [0, 0, -.036 * S] }); e.add(p); e.pupil = p; p.add(mesh(ball(.0095 * S, 6, 5), eyeW, { line: false, cast: false, at: [.011 * S, .012 * S, -.024 * S] })); return e; });
    if (!d.dog) {
      A(ball(.036 * S), L.skin, 0, -.03, -.235, { line: false }); if (!L.fire && !helmet && (L.space !== 2 || d.nohat)) for (const s of [-1, 1]) A(ball(.058 * S, 10, 8), L.skin, s * .228, -.012, .015, { size: [.55, 1, .8] });
      this.brows = [-1, 1].map(s => A(pill(.014 * S, .055 * S), k === 'skipper' ? 0xf4f4f0 : 0x3b2a20, s * .088, .125, -.2, { line: false, rot: [0, 0, 1.57 + s * .25] }));
      this.mouth = A(ball(.05 * S, 12, 8), black, 0, -.115, -.195, { line: false, size: [1, .7, .5] });
    }
    if (L.fire) { // brimmed helmet, face mask and its hose
      A(new T.SphereGeometry(.28 * S, 20, 12, 0, Math.PI * 2, 0, 1.6), toon(L.hat, { side: T.DoubleSide }), 0, .07, .03); A(rod(.34 * S, .03 * S, .37 * S, 22), L.hat, 0, .09, .05, { size: [1, 1, 1.12] }); A(rbox(.06 * S, .07 * S, .5 * S, .02 * S), L.hat, 0, .34, .04, { line: false }); A(rbox(.15 * S, .15 * S, .04 * S, .015 * S), 0xfff3cf, 0, .2, -.27, { line: false, rot: [-.25, 0, 0] });
      const m = A(rbox(.36 * S, .24 * S, .1 * S, .05 * S), new T.MeshToonMaterial({ color: 0x9fe6ff, transparent: true, opacity: .3, gradientMap: steps }), 0, .0, -.215, { line: false }); m.castShadow = false; A(rbox(.16 * S, .13 * S, .13 * S, .05 * S), 0x20242c, 0, -.14, -.22, { line: false });
    } else if (L.space === 2 && d.nohat) { // the soft cap worn under it, with the headset
      A(new T.SphereGeometry(.255 * S, 16, 10, 0, Math.PI * 2, 0, 1.8), toon(0xf4f6f4, { side: T.DoubleSide }), 0, .02, .035, { rot: [.5, 0, 0] }); A(rbox(.05 * S, .3 * S, .06 * S, .02 * S), 0x3a4652, 0, .2, .06, { line: false, rot: [.5, 0, 0] }); for (const s of [-1, 1]) A(rod(.075 * S, .05 * S, .075 * S, 10), 0x3a4652, s * .245, -.02, .02, { line: false, rot: [0, 0, 1.57] }); A(rod(.009 * S, .16 * S, .009 * S, 5), 0x3a4652, .17, -.11, -.16, { line: false, rot: [1.2, 0, .5] });
    } else if (L.space === 2) { // a big round helmet, open at the front behind a gold visor, with a lamp each side
      A(new T.SphereGeometry(.32 * S, 20, 14, 0, Math.PI * 2, 0, 2.3), toon(L.suit, { side: T.DoubleSide }), 0, .02, .04, { rot: [1.3, 0, 0] }); const m = A(new T.SphereGeometry(.3 * S, 18, 10, Math.PI * .5 - 1.15, 2.3, .85, 1.35), new T.MeshToonMaterial({ color: 0xffd98a, transparent: true, opacity: .3, gradientMap: steps, side: T.DoubleSide, depthWrite: false }), 0, .02, .0, { line: false, rot: [0, Math.PI, 0] }); m.castShadow = false;
      for (const s of [-1, 1]) { A(rbox(.08 * S, .09 * S, .13 * S, .02 * S), 0x3a4652, s * .31, .12, -.02, { line: false }); A(rod(.03 * S, .02 * S, .03 * S, 10), new T.MeshBasicMaterial({ color: 0xfff6d8 }), s * .31, .12, -.092, { line: false, rot: [1.57, 0, 0] }); }
    } else if (helmet) {
      const col = k === 'swimmer' ? 0xf4f6f4 : 0xf4f6f4, dome = new T.SphereGeometry(.275 * S, 20, 12, 0, Math.PI * 2, 0, 1.75); A(dome, toon(col, { side: T.DoubleSide }), 0, .035, .03, { rot: [.42, 0, 0] });
      A(rbox(.09 * S, .05 * S, .5 * S, .02 * S), k === 'swimmer' ? 0xe0312b : 0xff6a1f, 0, .29, .06, { line: false, rot: [.2, 0, 0] });
      if (k === 'swimmer') { const m = A(rbox(.34 * S, .13 * S, .07 * S, .03 * S), new T.MeshToonMaterial({ color: 0x8fe3ff, transparent: true, opacity: .35, gradientMap: steps }), 0, .035, -.235, { line: false }); m.castShadow = false; A(new T.TorusGeometry(.1 * S, .016 * S, 6, 14), 0x20242c, .085, .035, -.25, { line: false, size: [1, .75, 1] }); A(new T.TorusGeometry(.1 * S, .016 * S, 6, 14), 0x20242c, -.085, .035, -.25, { line: false, size: [1, .75, 1] }); }
      else { for (const s of [-1, 1]) A(rbox(.07 * S, .15 * S, .14 * S, .03 * S), 0x20242c, s * .27, -.02, .02, { line: false }); A(pill(.012 * S, .16 * S), 0x20242c, .13, -.13, -.22, { rot: [0, 0, 1.2], line: false }); }
    } else if (k === 'skipper') {
      A(rbox(.34 * S, .2 * S, .16 * S, .07 * S), 0xf4f4f0, 0, -.17, -.12); A(rod(.24 * S, .12 * S, .29 * S, 18), 0xf4f6f4, 0, .24, .02); A(rod(.245 * S, .06 * S, .245 * S, 18), 0x22305a, 0, .165, .02, { line: false }); A(rbox(.3 * S, .03 * S, .16 * S, .013 * S), 0x1b2238, 0, .15, -.24, { rot: [.25, 0, 0] });
      this.mouth.position.set(0, -.12 * S, -.215 * S);
    } else if (k === 'deckhand') { A(new T.SphereGeometry(.255 * S, 18, 10, 0, 6.3, 0, 1.5), 0x2b3a55, 0, .06, .02, { rot: [.2, 0, 0] }); A(new T.TorusGeometry(.235 * S, .035 * S, 8, 20), 0x3d4f7a, 0, .09, .02, { rot: [1.75, 0, 0] }); }
    else if (k === 'bosun') { for (let i = 0; i < 5; i++) A(ball(.1 * S), 0x2a1c14, Math.sin(i * 1.257) * .15, .19, .04 + Math.cos(i * 1.257) * .13, { line: false }); A(ball(.2 * S), 0x2a1c14, 0, .13, .06); A(new T.TorusGeometry(.225 * S, .03 * S, 8, 20), 0xffd21f, 0, .1, .01, { rot: [1.75, 0, 0], line: false }); }
    else if (k === 'cadet') { A(rod(.25 * S, .09 * S, .22 * S, 18), 0xffffff, 0, .19, .02); A(ball(.1 * S), 0xe0872f, 0, .02, .24); for (const s of [-1, 1]) A(ball(.085 * S), 0xe0872f, s * .2, .02, .08, { line: false }); }
    else if (k === 'stoker') { A(rbox(.36 * S, .16 * S, .18 * S, .07 * S), 0x6b3f22, 0, -.17, -.1); A(new T.SphereGeometry(.25 * S, 18, 10, 0, 6.3, 0, 1.4), 0x6d7680, 0, .07, .02); A(rbox(.26 * S, .03 * S, .16 * S, .013 * S), 0x59636e, 0, .13, -.22, { rot: [.2, 0, 0] }); }
    else if (k === 'mate') { A(ball(.245 * S), 0x3a2418, 0, .07, .05, { size: [1.04, .92, 1] }); A(ball(.12 * S), 0x3a2418, 0, .3, .1); }
    else if (k === 'medic') { A(ball(.245 * S), 0xd9d3c4, 0, .07, .05, { size: [1.03, .9, 1] }); for (const s of [-1, 1]) A(new T.TorusGeometry(.065 * S, .012 * S, 6, 16), 0x20242c, s * .085, .03, -.235, { line: false }); }
    else if (k === 'cook') { A(rod(.2 * S, .14 * S, .22 * S, 18), 0xffffff, 0, .25, .03); A(ball(.25 * S), 0xffffff, 0, .36, .03, { size: [1, .5, 1] }); for (const s of [-1, 1]) A(ball(.07 * S), 0x3b2a20, s * .22, -.02, .06, { line: false }); }
    else if (k === 'short') A(new T.SphereGeometry(.25 * S, 18, 10, 0, 6.3, 0, 1.35), L.hair, 0, .05, .03, { rot: [.25, 0, 0] });
    else if (k === 'long') { A(ball(.25 * S), L.hair, 0, .06, .06, { size: [1.04, .95, 1] }); A(rbox(.4 * S, .34 * S, .14 * S, .06 * S), L.hair, 0, -.14, .17); }
    else if (k === 'cap') { A(new T.SphereGeometry(.255 * S, 18, 10, 0, 6.3, 0, 1.3), L.hat, 0, .07, .02, { rot: [.15, 0, 0] }); A(rbox(.3 * S, .03 * S, .2 * S, .013 * S), L.hat, 0, .13, -.27, { rot: [.15, 0, 0] }); }
    else if (k === 'police') { A(rod(.27 * S, .1 * S, .25 * S, 18), 0x1b2238, 0, .22, .02); A(rod(.252 * S, .05 * S, .252 * S, 18), 0xf4f6f4, 0, .16, .02, { line: false }); A(rbox(.3 * S, .03 * S, .16 * S, .013 * S), 0x10131c, 0, .14, -.24, { rot: [.25, 0, 0] }); A(rbox(.07 * S, .06 * S, .02 * S, .008 * S), 0xffd21f, 0, .23, -.25, { line: false }); }
    else if (k === 'engineer') { A(new T.SphereGeometry(.27 * S, 18, 10, 0, 6.3, 0, 1.45), 0xffd21f, 0, .07, .02); A(rod(.3 * S, .035 * S, .3 * S, 20), 0xffd21f, 0, .1, -.03); A(rbox(.2 * S, .06 * S, .06 * S, .025 * S), 0x3b2a20, 0, -.075, -.23, { line: false }); }
  }
  // Beyond about 45 m the outline is thinner than a pixel: leave it out, and bring it back when they come near
  far(v) { if (v === this.isFar) return; this.isFar = v; if (!this.ink) { this.ink = []; this.g.traverse(m => { if (m.isMesh && m.material === lineMat) this.ink.push(m); }); } for (const m of this.ink) m.visible = !v; }
  // A fin on a deck. A planted boot's point rides its own radius over the deck and the sole is drawn 5 cm under the point, on the planks. The blade (43 cm from the ankle, 23 cm wide, its underside level with the sole) is turned up about the ankle until its tip clears the planks, and laid level across them as the boot comes down; a boot pressed in at a footfall is drawn with its sole on them. Drawing only
  finFlat(p, c, a) { const g = this.d.g, S = this.d.S, l = g.local(p, FL), h = l.y - g.floor(l.x, l.y + .5, l.z) - (p.r || .09 * S); /* how far the sole is over the planks */ if (!(h > -.5 && h < .6)) return 0; const n = g.world(l.x, l.y + 1, l.z, FN).sub(p).normalize(), k = Math.max(0, Math.min(1, 1 - h / (.15 * S))); if (k > 0) a.multiplyScalar(1 - k).addScaledVector(n, k).normalize(); /* no edge of it rolled down into the deck */
    const dn = c.dot(n), need = Math.max(-1, Math.min(0, -h / (.43 * S))); if (dn < need) { c.addScaledVector(n, -dn); if (c.lengthSq() < 1e-4) c.copy(this.d.f.fwd).addScaledVector(n, -this.d.f.fwd.dot(n)); c.normalize().multiplyScalar(Math.sqrt(1 - need * need)).addScaledVector(n, need); } return Math.max(0, -h); }
  update(t, look, dt) {
    const d = this.d, f = d.f, S = d.S; this.g.visible = (d.state !== 'lost' || !!d.corpse) && !d.inside; /* the dead who lie out here are still to be seen */ if (!this.g.visible) return;
    if (this.fins) { const dry = !(d.wet > .25), put = dry && (d.mode === 'sill' || d.mode === 'in' || d.mode === 'fly' || d.mode === 'gun' || d.mode === 'dead' || !!d.g && !d.g.keel); this.finT = !dry ? 0 : put ? (this.finT ?? 9) + (dt || 1 / 60) : this.finT ?? 9; const on = d.fins === undefined ? true : !!d.fins; /* worn everywhere, as live (owner: "Leave flippers on for now"); d.fins on a doll is the hook for whoever later runs the moment they go on and off (true worn, false boots). The automatic rule that is switched off was:  on at the first splash; off again once sat in the helicopter or stood on a dry deck for a moment. On the wire and on an upturned hull they stay on */
      if (on !== this.finOn) { this.finOn = on; for (const [fin, boot] of this.fins) { fin.visible = on; boot.visible = !on; } } }
    const flank = (v, l) => { const R = l[0], k = l[1], x = l[2] * S, y = l[3] * S, z = l[4] * S; v.set(R.x + (v.x - R.x) * k + f.right.x * x + f.up.x * y + f.fwd.x * z, R.y + (v.y - R.y) * k + f.right.y * x + f.up.y * y + f.fwd.y * z, R.z + (v.z - R.z) * k + f.right.z * x + f.up.z * y + f.fwd.z * z); }; /* a dog's leg joint as drawn: see DL */
    for (const [m, p, q, l] of this.bones) { a.set(p.x, p.y, p.z); b.set(q.x, q.y, q.z); if (l) { flank(a, l); flank(b, l); } m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(YU, b.sub(a).normalize()); }
    if (this.tilt) { const [k, n] = this.tilt; a.copy(f.up).multiplyScalar(k).addScaledVector(f.fwd, n); c.copy(f.fwd).multiplyScalar(-k).addScaledVector(f.up, n); M4.makeBasis(f.right, a, c); } else M4.makeBasis(f.right, f.up, c.copy(f.fwd).negate()); this.torso.matrix.copy(M4).setPosition(f.hip);
    if (this.spare) { const n = d.own.strops; this.spare.forEach((m, i) => { m.visible = i < n; }); this.inHand.visible = !this.pistol.visible; if (this.inHand.visible) { this.inHand.position.set(d.p.hR.x, d.p.hR.y + .08, d.p.hR.z); this.inHand.rotation.set(Math.PI / 2, 0, 0); } }
    for (const [m, p0, q, foot, l] of this.ends) { let p = p0; if (l) { p = this.paw || (this.paw = V()); p.set(p0.x, p0.y, p0.z); flank(p, l); a.set(p0.x - q.x, p0.y - q.y, p0.z - q.z).normalize().negate(); } else a.set(p.x - q.x, p.y - q.y, p.z - q.z).normalize().negate(); c.copy(f.fwd); if (foot && d.riding) c.copy(f.up).addScaledVector(f.fwd, -.12); /* sat in the basket: heels down, toes and fins up, inside its end */ else if (foot && d.own && !d.fire && d.effort > .4 && d.wet > .3) c.copy(a).negate(); else if (foot && d.haul && d.haul.xe !== undefined) { if (p.toe) { c.copy(p.toe); if (p.sole && p.sole.lengthSq() > .5) a.copy(p.sole); } else c.copy(f.up).negate(); } /* crawling up a hull: toes and fins lie along what the boot is on, not down into the steel */ else if (foot && d.own && d.g && d.g.keel && d.g.norm) { d.g.norm(p, b); c.addScaledVector(f.right, .4 * Math.sign((p.x - f.hip.x) * f.right.x + (p.y - f.hip.y) * f.right.y + (p.z - f.hip.z) * f.right.z)); /* toes a little out, so two blades side by side never lie over each other */ c.addScaledVector(b, -c.dot(b)); a.copy(b); if (d.g.finOver) { c.normalize(); d.g.finOver(p, c, a); } } /* stood on an upturned hull: fins flat on the steel */ else c.addScaledVector(a, -c.dot(a)); if (c.lengthSq() < .01) c.copy(f.up); c.normalize(); const lift = foot && this.finOn && d.g && !d.g.keel && d.g.world && d.g.floor && !d.riding ? this.finFlat(p, c, a) : 0; /* on a deck a blade lies on it, it does not go down through it as the heel comes up */ b.crossVectors(c, a); if (b.lengthSq() < .01) b.copy(f.right); b.normalize(); a.crossVectors(b, c); m.matrix.makeBasis(b, a, c.clone().negate()).setPosition(p.x + FN.x * lift, p.y + FN.y * lift, p.z + FN.z * lift); }
    if (d.flatFeet && !d.dog) for (const [m, p, , foot] of this.ends) if (foot) { const U = d.sole ? d.sole.up : f.up; c.copy(d.sole ? d.sole.fwd : f.fwd).negate(); b.crossVectors(U, c).normalize(); m.matrix.makeBasis(b, U, c).setPosition(p.x, p.y, p.z); } /* sat with the boots on a floor: the soles lie flat on it, whatever angle the shin comes down at */
    // the rescue strop goes round the chest link by link, under both arms
    if (d.strop > 0 || this.loop) { if (!this.loop) { const n = 18, w = (d.dog ? .22 : .275) * S, z = (d.dog ? .25 : .225) * S, y = (d.dog ? .34 : .37) * S; this.loop = Array.from({ length: n }, (_, i) => { const at = k => [Math.sin(k / n * 6.2832) * w, y - Math.cos(k / n * 6.2832) * -.03 * S, -Math.cos(k / n * 6.2832) * z], p = at(i), q = at(i + 1), m = mesh(rbox(.05 * S, .085 * S, Math.hypot(q[0] - p[0], q[2] - p[2]) + .02, .018 * S), 0xffd21f, { line: false }); m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.rotation.y = Math.atan2(q[0] - p[0], q[2] - p[2]); m.frustumCulled = false; this.torso.add(m); return m; }); } const k = Math.ceil((d.strop || 0) * this.loop.length); this.loop.forEach((m, i) => { m.visible = i < k; }); }
    // head: neck physics gives the tilt, eyes and gaze turn towards what matters
    const h = d.p.hd, n = d.p.nk; a.set(h.x - n.x, h.y - n.y, h.z - n.z).normalize(); const fw = c.copy(f.fwd); const back = !d.dog && d.wet > .3 && f.up.y < .6 && f.fwd.y > .4; /* on their back: face to the sky */ if (d.dog || !back && d.wet > .3 && f.up.y < .5) { fw.copy(f.up); a.copy(f.fwd).negate(); }
    if (look) { b.set(look.x - h.x, look.y - h.y, look.z - h.z).normalize(); const k = b.dot(fw); if (k > -.3) { this.gz = this.gz || fw.clone(); this.gz.lerp(b, Math.min(1, dt * 5)); fw.lerp(this.gz, back ? .25 : .6); } }
    fw.normalize(); b.crossVectors(fw, a).normalize(); a.crossVectors(b, fw); this.head.matrix.makeBasis(b, a, c.copy(fw).negate()).setPosition(h.x, h.y, h.z);
    const blink = (t * .9 + d.seed * 3) % 3.1 < .12 || d.warm < .1 || d.dry && d.life <= .55 || d.z && d.out, scared = !(d.z && d.out) && ['water', 'hull', 'carried', 'deck', 'held', 'hung', 'in'].includes(d.state), happy = d.state === 'aboard' || d.state === 'safe' && d.care !== 'lie' || d.state === 'leaving';
    for (const e of this.eyes) { e.scale.set(1, blink ? .12 : scared ? 1.18 : 1, 1); e.pupil.scale.setScalar(scared ? .75 : 1.05); }
    if (this.mouth) { if (happy) this.mouth.scale.set(1.35, .5, .5); else if (scared) this.mouth.scale.set(.85, .75 + .5 * Math.abs(Math.sin(t * 5 + d.seed)), .5); else this.mouth.scale.set(.9, .22, .5); }
    if (this.brows) this.brows.forEach((m, i) => m.rotation.z = 1.57 + (i ? 1 : -1) * (scared ? -.35 : .15));
    if (this.tail) this.tail.rotation.set(1.1, 0, Math.sin(t * (happy ? 22 : 9)) * .7); if (this.ears) this.ears.forEach((m, i) => m.rotation.z = (i ? 1 : -1) * (.25 + .15 * Math.sin(t * 6 + i)));
  }
}

// ---------- Helicopter ----------
function textPlane(txt, w, h, col) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512 * h / w | 0; const x = cv.getContext('2d'), tx = new T.CanvasTexture(cv), ink = () => { x.clearRect(0, 0, 512, cv.height); x.fillStyle = col; x.font = `400 ${cv.height * .92}px "Lilita One",Impact,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, cv.height * .54, 500); tx.needsUpdate = true; }; ink(); document.fonts?.load('400 40px "Lilita One"').then(ink, () => {}); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.onBeforeRender = () => m.material.color.setScalar(dark.value ? .16 : 1); return m; } // paint, not a lamp
function helicopter() {
  // The machine everyone looks at: more parts than anything else in the game, each made from as few faces as will carry its shape. Trim too small to show a rounded corner gets square ones, and the instruments are painted, not built.
  const rbox = (w, h, d, r = .08, n) => rboxN(w, h, d, r, n || (r < .035 ? 1 : 2)), sb = (w, h, d) => new T.BoxGeometry(w, h, d);
  const tube = (to, a, b, r, col, o = {}) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), m = mesh(rod(r, l, o.r2 ?? r, o.n || 6), col, { line: false, ...o, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] }); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); to.add(m); return m; };
  // a length of rotor blade lying along -z: an aerofoil, leading edge to -x (the way it turns), chord c0 at z0 and c1 at z1, the far end set back by sw; cap 1 closes the near end, 2 the far one
  const foil = (z0, z1, c0, c1, th, sw = 0, cap = 0) => { const P = [[-.4, 0], [-.27, .5], [.02, .5], [.6, .07], [.6, -.07], [.02, -.38], [-.27, -.45]], n = P.length, q = [], ix = [];
    for (const [z, c, s] of [[z0, c0, 0], [z1, c1, sw]]) for (const [x, y] of P) q.push(x * c + s, y * th, z);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(i, j, n + i, j, n + j, n + i); }
    for (let k = 1; k < n - 1; k++) { if (cap & 1) ix.push(0, k + 1, k); if (cap & 2) ix.push(n, n + k, n + k + 1); }
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(q, 3)); ge.setIndex(ix); ge.computeVertexNormals(); return ge; };
  // what a turning rotor leaves in the eye: a faint disc, a smear trailing each blade and the colour of its tips, painted once
  const blur = (tip, hub) => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), c = 128; x.fillStyle = 'rgba(235,245,245,.06)'; x.beginPath(); x.arc(c, c, 126, 0, 7); x.fill();
    for (let i = 0; i < 4; i++) for (let k = 0; k < 28; k++) { const a = -Math.PI / 2 + i * Math.PI / 2 + k * .034, al = (1 - k / 28) * (1 - k / 28); x.beginPath(); x.moveTo(c + Math.cos(a) * hub * 126, c + Math.sin(a) * hub * 126); x.arc(c, c, 126, a, a + .036); x.closePath(); x.fillStyle = `rgba(52,58,70,${(.26 * al).toFixed(3)})`; x.fill(); x.beginPath(); x.arc(c, c, 119, a, a + .036); x.lineWidth = 12; x.strokeStyle = `rgba(${tip},${(.34 * al).toFixed(3)})`; x.stroke(); }
    x.beginPath(); x.arc(c, c, 119, 0, 7); x.lineWidth = 12; x.strokeStyle = `rgba(${tip},.035)`; x.stroke(); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; return tx; };
  // instruments are painted on, and lit from behind: a whole panel costs two triangles
  const paintOn = (w, h, f) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); f(x, (c, a, b, ww, hh) => { x.fillStyle = c; x.fillRect(a, b, ww, hh); }, (c, a, b, r, lw = 2, s = 0, e = 7) => { x.beginPath(); x.arc(a, b, r, s, e); x.lineWidth = lw; x.strokeStyle = c; x.stroke(); }); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; return tx; };
  const dashT = paintOn(512, 104, (x, box, ring) => { box('#232a33', 0, 0, 512, 104);
    for (const a of [8, 404]) { box('#0b0f14', a, 8, 100, 88); box('#3d8fd6', a + 4, 12, 92, 40); box('#8a5a2c', a + 4, 52, 92, 40); box('#ffffff', a + 4, 51, 92, 2); box('#ffd21f', a + 34, 50, 32, 4); for (let i = 0; i < 5; i++) { box('#ffffff', a + 7, 20 + i * 16, 9, 1); box('#ffffff', a + 84, 20 + i * 16, 9, 1); } box('#0b0f14', a + 38, 80, 24, 10); box('#7dffb0', a + 42, 83, 16, 4); }
    for (const [a, c] of [[116, '#7dffb0'], [296, '#66e0ff']]) { box('#0b0f14', a, 8, 100, 88); box('#0f1a21', a + 4, 12, 92, 80); ring(c, a + 50, 62, 36, 2, Math.PI, 2 * Math.PI); ring(c, a + 50, 62, 20, 1); x.strokeStyle = '#ff5ad1'; x.lineWidth = 2; x.beginPath(); x.moveTo(a + 50, 62); x.lineTo(a + 38, 40); x.lineTo(a + 60, 22); x.stroke(); box('#ffffff', a + 48, 59, 5, 7); for (let i = 0; i < 4; i++) box(c, a + 8, 16 + i * 7, 20 - i * 4, 3); box('#ffb347', a + 74, 16, 16, 4); }
    box('#0b0f14', 224, 8, 64, 88); for (let i = 0; i < 12; i++) box(['#ffb347', '#3ddc7a', '#3ddc7a', '#e0312b', '#39414e', '#ffb347'][i % 6], 229 + (i % 4) * 14, 13 + (i / 4 | 0) * 9, 11, 6); for (const a of [241, 271]) { ring('#3ddc7a', a, 66, 11, 3, 2.4, 5.6); ring('#ffb347', a, 66, 11, 3, 5.6, 6.6); x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, 66); x.lineTo(a + (a < 256 ? 6 : -3), 57); x.stroke(); } for (let i = 0; i < 5; i++) box('#66e0ff', 229 + i * 11, 84, 7, 6); });
  const radioT = paintOn(128, 200, (x, box, ring) => { box('#1b2028', 0, 0, 128, 200); for (let r = 0; r < 3; r++) { const y = 8 + r * 34; box('#0b0f14', 8, y, 112, 28); box('#161b22', 12, y + 4, 62, 20); for (let i = 0; i < 5; i++) box(r === 1 ? '#7dffb0' : '#ffb347', 16 + i * 11, y + 9, i === 2 ? 3 : 8, 10); ring('#8d979e', 92, y + 14, 7, 3); ring('#8d979e', 110, y + 14, 5, 2); } for (let i = 0; i < 12; i++) box('#4a5460', 20 + (i % 4) * 24, 114 + (i / 4 | 0) * 18, 16, 12); for (let i = 0; i < 4; i++) { box('#0b0f14', 12 + i * 28, 174, 20, 18); box(i === 1 ? '#e0312b' : '#cfd6da', 19 + i * 28, 177, 6, 9); } });
  const roofT = paintOn(128, 200, (x, box, ring) => { box('#1b2028', 0, 0, 128, 200); for (let r = 0; r < 6; r++) for (let i = 0; i < 7; i++) { box('#0b0f14', 9 + i * 16, 12 + r * 22, 10, 14); box(r === 0 && i > 4 ? '#e0312b' : (r * 7 + i) % 5 === 0 ? '#3ddc7a' : '#cfd6da', 12 + i * 16, 13 + r * 22 + ((r + i) % 3 === 0 ? 7 : 0), 4, 6); } for (const a of [38, 82]) { box('#0b0f14', a - 8, 150, 20, 42); box('#ffd21f', a - 4, 154, 12, 16); box('#1b2028', a - 4, 159, 12, 3); box('#1b2028', a - 4, 165, 12, 3); } });
  const panelM = (tex, w, h, x, y, z, rot, to) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); m.rotation.set(...rot); to.add(m); return m; };
  const g = new T.Group(), O = 0xff5a1f, W = 0xf6f4ee, D = 0x252b36, add = (geo, col, x, y, z, o = {}) => { const m = mesh(geo, col, { ...o, at: [x, y, z] }); g.add(m); return m; };
  // The hull is one skin stretched over a row of frames from the nose to the root of the tail. Windows, doors and paint are squares of that same skin, so glass always meets its frame, and the doorway is a hole in it with the cabin behind.
  // A frame: where it stands, half its width, its underside, its top, the height it is widest at, how square it is. Then the heights of the door sill, the bottom of the windows, the rail over that, the top of the windows and the top of the door.
  const CAB = [1.2, -1.05, 1.22, -.1, 5, -.68, -.19, -.12, .78, .92], ST = [[-3.3, .1, -.62, -.48, -.55, 2], [-3.16, .42, -.76, -.36, -.54, 2], [-2.92, .74, -.9, .3, -.3, 2.2, -.5, -.44, -.37, 0, .045], [-2.58, .98, -.98, .66, -.2, 2.6, -.56, -.44, -.36, .285, .34], [-2.18, 1.12, -1.03, .93, -.15, 3.2, -.62, -.36, -.28, .545, .6], [-1.8, 1.18, -1.05, 1.12, -.1, 4, -.68, -.24, -.17, .72, .82], [-1.72, 1.185, -1.05, 1.14, -.1, 4.2, -.68, -.22, -.15, .74, .85],
    [-1.24, ...CAB], [-1.12, ...CAB], [-.05, ...CAB], [.05, ...CAB], [1.02, ...CAB], [1.14, ...CAB], [2.1, ...CAB], [2.95, 1.16, -1.0, 1.2, -.07, 4.4, -.66, -.19, -.12, .76, .9], [3.3, .95, -.66, 1.12, .22, 3], [3.6, .64, -.1, 1.03, .46, 2.3], [3.85, .46, .1, 1, .55, 2]], NS = ST.length, NR = 26, TIN = .04, FL = -.83, CF = -.672;
  const sec = S => ({ a: S[1], y0: S[2], y1: S[3], cy: S[4], n: S[5] }), secAt = z => { let i = 0; while (i < NS - 2 && z > ST[i + 1][0]) i++; const A = ST[i], B = ST[i + 1], f = Math.min(1, Math.max(0, (z - A[0]) / (B[0] - A[0]))), o = j => A[j] + (B[j] - A[j]) * f; return { a: o(1), y0: o(2), y1: o(3), cy: o(4), n: o(5) }; };
  const wide = (q, y, t = 0) => { const b = y > q.cy ? q.y1 - t - q.cy : q.cy - q.y0 - t, u = Math.min(1, Math.abs(y - q.cy) / b); return (q.a - t) * Math.pow(1 - Math.pow(u, q.n), 1 / q.n); }; /* half the width at a height */
  const high = (q, x, up, t = 0) => { const b = up ? q.y1 - t - q.cy : q.cy - q.y0 - t, u = Math.min(1, Math.abs(x) / (q.a - t)); return q.cy + (up ? b : -b) * Math.pow(1 - Math.pow(u, q.n), 1 / q.n); }; /* the roof or the belly at a distance from the middle */
  const sideX = (z, y) => wide(secAt(z), y), roofY = (z, x) => high(secAt(z), x, 1), bellyY = (z, x) => high(secAt(z), x, 0);
  // The 26 points round a frame, from the keel up the winch side, over the top and down the far side: keel, two round the bilge and one at its turn, the five heights, three over the shoulder, the edge of the centre post, the crown
  const ring = (S, t) => { const q = sec(S), a = q.a - t, bu = q.y1 - t - q.cy, bd = q.cy - q.y0 - t, e = 2 / q.n, lv = S.length > 6 ? S.slice(6) : [-.42, -.14, -.06, .4, .5].map(f => q.cy + f * (f > 0 ? q.y1 - q.cy : q.cy - q.y0)), o = [[0, q.y0 + t]];
    for (const d of [22, 45, 62]) { const r = d * Math.PI / 180; o.push([a * Math.pow(Math.sin(r), e), q.cy - bd * Math.pow(Math.cos(r), e)]); } for (const y of lv) o.push([wide(q, y, t), y]);
    for (const d of [52, 36, 18]) { const r = d * Math.PI / 180; o.push([a * Math.pow(Math.sin(r), e), q.cy + bu * Math.pow(Math.cos(r), e)]); } const px = Math.min(.03, a * .12); o.push([px, high(q, px, 1, t)], [0, q.y1 - t]); for (let k = 12; k > 0; k--) o.push([-o[k][0], o[k][1]]); return o; };
  // What each square of the skin is. b counts the gaps between frames from the nose, r the rows up from the keel, near is the winch side. G glass, '' the open doorway, the rest are paints
  const kind = (b, k) => { const r = k < 13 ? k : 25 - k, near = k < 13, low = r < 2 ? 'B' : r < 4 ? 'W' : 'O';
    if (b === 0 || b > 14) return 'O'; if (b === 1) return r >= 8 && r <= 11 ? 'G' : 'O'; /* the nose is a solid cone up to the foot of the windscreen */ if (b < 4) return r === 6 || (r >= 8 && r <= 11) || (b === 3 && (r === 2 || r === 3)) ? 'G' : r < 2 ? 'B' : 'O'; /* windscreen, a side window under the pillar that carries the roof, and one small window by the pedals */ if (b === 4 || b === 6) return r === 6 ? 'G' : low; /* a solid roof over the pilots */
    if (b >= 8 && b <= 10) { if (r >= 4 && r <= 7) return near ? '' : r === 6 && b !== 9 ? 'G' : 'O'; return near && (r === 3 || r === 8) ? 'Y' : low; } if ((b === 7 || b === 11) && near && r >= 3 && r <= 8) return 'Y'; return low; };
  const hp = [], hx = (i, k) => i * NR + k % NR, faces = {}, put = (c, a, b, e) => (faces[c] || (faces[c] = [])).push(a, b, e); for (const S of ST) for (const [x, y] of ring(S, 0)) hp.push(x, y, S[0]); const tipA = hp.length / 3; hp.push(0, -.55, -3.37, 0, .55, 3.9);
  for (let b = 0; b < NS - 1; b++) for (let k = 0; k < NR; k++) { const c = kind(b, k); if (!c) continue; put(c, hx(b, k), hx(b, k + 1), hx(b + 1, k + 1)); put(c, hx(b, k), hx(b + 1, k + 1), hx(b + 1, k)); }
  for (let k = 0; k < NR; k++) { put('D', tipA, hx(0, k + 1), hx(0, k)); put('O', tipA + 1, hx(NS - 1, k), hx(NS - 1, k + 1)); } /* closed at the nose and where the boom leaves it */
  const hpa = new T.Float32BufferAttribute(hp, 3), hall = new T.BufferGeometry(); hall.setAttribute('position', hpa); hall.setIndex(Object.values(faces).flat()); hall.computeVertexNormals(); /* shaded as one surface, whatever each square is painted */
  const part = c => { const ge = new T.BufferGeometry(); ge.setAttribute('position', hpa); ge.setAttribute('normal', hall.attributes.normal); ge.setIndex(faces[c]); return ge; }; for (const [c, col] of [['O', O], ['W', W], ['D', D], ['B', 0x39414e], ['Y', 0xffd21f]]) if (faces[c] && faces[c].length) add(part(c), col, 0, 0, 0); /* a paint nothing wears must not be drawn: a geometry without an index draws every point it shares */
  const glassM = new T.MeshToonMaterial({ color: 0xa9ecff, transparent: true, opacity: .26, gradientMap: steps, depthWrite: false, side: T.DoubleSide }), glass = new T.Mesh(part('G'), glassM); glass.renderOrder = 4; g.add(glass);
  // The lining: the same skin again a little way in and facing inwards, from the bulkhead in the nose to the back wall of the cabin. Nobody sees into the bay behind it, so that has none. Under the floors there is none
  const I0 = 1, I1 = 11, lp = [], lf = [], lx = (i, k) => (i - I0) * NR + k % NR; for (let i = I0; i <= I1; i++) for (const [x, y] of ring(ST[i], TIN)) lp.push(x, y, ST[i][0]);
  for (let b = I0; b < I1; b++) for (let k = 0; k < NR; k++) { const c = kind(b, k), r = k < 13 ? k : 25 - k; if (!c || c === 'G' || r < (b < 2 ? 0 : b < 8 ? 2 : 4)) continue; lf.push(lx(b, k), lx(b + 1, k + 1), lx(b, k + 1), lx(b, k), lx(b + 1, k), lx(b + 1, k + 1)); }
  { const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); ge.setIndex(lf); ge.computeVertexNormals(); add(ge, 0xbfc7cc, 0, 0, 0, { line: false }); }
  // Flat work: the edges of the doorway, both floors and the step between them, the bulkhead the instruments stand against and the one at the back of the cabin
  const hv = (i, k) => V(hp[hx(i, k) * 3], hp[hx(i, k) * 3 + 1], hp[hx(i, k) * 3 + 2]), lv = (i, k) => V(lp[lx(i, k) * 3], lp[lx(i, k) * 3 + 1], lp[lx(i, k) * 3 + 2]), flats = {};
  const tri = (c, a, b, e, n) => { const w = V().subVectors(b, a).cross(V().subVectors(e, a)), o = flats[c] || (flats[c] = []); for (const v of w.dot(n) < 0 ? [a, e, b] : [a, b, e]) o.push(v.x, v.y, v.z); }, quad = (c, a, b, e, f, n) => { tri(c, a, b, e, n); tri(c, a, e, f, n); };
  for (let i = 8; i < 11; i++) { quad('Y', hv(i, 4), hv(i + 1, 4), lv(i + 1, 4), lv(i, 4), V(0, 1, 0)); quad('Y', hv(i, 8), hv(i + 1, 8), lv(i + 1, 8), lv(i, 8), V(0, -1, 0)); } for (let k = 4; k < 8; k++) { quad('Y', hv(8, k), hv(8, k + 1), lv(8, k + 1), lv(8, k), V(0, 0, 1)); quad('Y', hv(11, k), hv(11, k + 1), lv(11, k + 1), lv(11, k), V(0, 0, -1)); }
  for (let i = 2; i < 11; i++) { const y = i < 8 ? FL : CF, a = wide(sec(ST[i]), y, TIN), b = wide(sec(ST[i + 1]), y, TIN), z0 = ST[i][0], z1 = ST[i + 1][0]; quad(i < 8 ? 'D' : 'F', V(-a, y, z0), V(a, y, z0), V(b, y, z1), V(-b, y, z1), V(0, 1, 0)); }
  { const q = sec(ST[8]), a = wide(q, FL, TIN), b = wide(q, CF, TIN), z = ST[8][0]; quad('F', V(-a, FL, z), V(a, FL, z), V(b, CF, z), V(-b, CF, z), V(0, 0, -1)); }
  for (const [i, c, n] of [[1, 'P', 1], [11, 'L', -1]]) { const m = V(0, ST[i][4], ST[i][0]); for (let k = 0; k < NR; k++) tri(c, m, lv(i, k), lv(i, (k + 1) % NR), V(0, 0, n)); }
  for (const [c, col] of [['Y', 0xffd21f], ['D', D], ['F', 0x59636e], ['P', 0x39414e], ['L', 0xbfc7cc]]) { const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(flats[c], 3)); ge.computeVertexNormals(); add(ge, col, 0, 0, 0, { line: false }); }
  for (const sx of [-1, 1]) { const tp = textPlane('RESCUE', 1.25, .28, '#fff'); tp.position.set(sx * .336, .57, 4.6); tp.rotation.y = sx * (Math.PI / 2 - .067); g.add(tp); }
  const chin = [];
  add(rbox(1.35, .62, 2.6, .25), O, 0, 1.5, .15); add(rbox(1.0, .34, .12, .05), D, 0, 1.52, -1.13, { line: false }); for (const sx of [-1, 1]) add(rod(.17, .7, .2), 0x6d7680, sx * .55, 1.62, 1.35, { rot: [1.2, 0, 0] });
  // tail
  add(rod(.466, 4.4, .17, 16), O, 0, .55, 4.5, { rot: [Math.PI / 2, 0, 0] }); /* the boom starts inside the back of the hull, behind the baggage bay */ add(rod(.215, .5, .2, 16), W, 0, .55, 6.15, { rot: [Math.PI / 2, 0, 0], line: false });
  add(rbox(.13, 1.75, .8, .06), O, 0, 1.25, 6.75, { rot: [.42, 0, 0] }); add(rbox(.14, .4, .7, .06), W, 0, 1.95, 7.05, { rot: [.42, 0, 0], line: false }); add(rbox(2.3, .09, .55, .04), W, 0, .6, 5.5);
  const tail = new T.Group(); tail.position.set(.2, 1.35, 6.85); g.add(tail); { const tb = (z0, z1, c0, c1, col, cap) => { const ge = foil(z0, z1, c0, c1, .035, 0, cap); ge.rotateZ(Math.PI / 2); ge.rotateX(Math.PI / 2); return mesh(ge, col, { line: false }); }; /* a blade of the tail rotor stands along y, its chord along z */
    for (let i = 0; i < 4; i++) { const h = new T.Group(); h.rotation.x = i * Math.PI / 2; h.add(tb(-.1, -.2, .07, .15, D, 1), tb(-.2, -.6, .15, .15, D, 0), tb(-.6, -.68, .15, .15, 0xf6f4ee, 0), tb(-.68, -.83, .15, .11, 0xe0312b, 2), mesh(sb(.05, .12, .04), 0xcfd6da, { at: [-.05, .1, 0], line: false })); tail.add(h); }
    tail.add(mesh(rod(.05, .16, .05, 8), D, { rot: [0, 0, 1.57], line: false }), mesh(ball(.06, 8, 6), 0x6d7680, { at: [.09, 0, 0], line: false }), mesh(sb(.02, .26, .04), 0xcfd6da, { at: [.06, 0, 0], line: false }), mesh(sb(.02, .04, .26), 0xcfd6da, { at: [.06, 0, 0], line: false })); if (globalThis.Scenery) Scenery.bake(tail); }
  const tdisc = new T.Mesh(new T.CircleGeometry(.87, 24), new T.MeshBasicMaterial({ map: blur('224,49,43', .12), transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); tdisc.rotation.y = Math.PI / 2; tdisc.position.x = .012; tail.add(tdisc);
  // skids
  for (const sx of [-1, 1]) { add(pill(.085, 4), D, sx * 1.2, -1.75, 0, { rot: [Math.PI / 2, 0, 0] }); add(ball(.1), D, sx * 1.2, -1.68, -2.08); for (const z of [-1.1, 1.1]) add(rod(.06, .95), D, sx * 1.02, -1.35, z, { rot: [0, 0, sx * .42] }); }
  // rotor
  // the mast, its three jacks and the lower swashplate stand still; the head, its pitch links, dampers and blades turn
  add(rod(.15, .62, .12, 10), D, 0, 1.98, 0); add(rod(.27, .05, .27, 14), 0x6d7680, 0, 2.1, 0, { line: false }); for (const [x, z] of [[.2, .12], [-.2, .12], [0, -.23]]) add(rod(.022, .32, .022, 5), 0xcfd6da, x, 1.93, z, { line: false });
  const rotor = new T.Group(); rotor.position.y = 2.35; g.add(rotor); const blades = [], head = new T.Group(); rotor.add(head);
  head.add(mesh(rod(.25, .045, .25, 14), 0x9aa3ab, { at: [0, -.2, 0], line: false }), mesh(rod(.2, .3, .16, 12), D, { at: [0, -.02, 0] }), mesh(ball(.21, 12, 6), 0x6d7680, { at: [0, .16, 0], size: [1, .42, 1] }));
  for (let i = 0; i < 4; i++) { const y = new T.Group(), yb = new T.Group(), p = new T.Group(); y.rotation.y = yb.rotation.y = i * Math.PI / 2; head.add(y); rotor.add(yb); yb.add(p); blades.push(p);
    y.add(mesh(rbox(.22, .08, .5, .03), 0x6d7680, { at: [0, .02, -.3], line: false }), mesh(sb(.17, .03, .05), D, { at: [.085, -.02, -.37], line: false })); tube(y, [.15, -.19, -.14], [.15, -.02, -.36], .014, 0xcfd6da, { n: 5 }); tube(y, [-.1, .06, -.08], [-.13, .04, -.5], .028, 0x9aa3ab); /* the arm of the hub, pitch horn and link, and the damper that steadies the blade */
    p.add(mesh(rbox(.2, .11, .44, .03), D, { at: [0, 0, -.56] }), mesh(foil(-.74, -1.02, .2, .36, .06, 0, 1), 0x39414e), mesh(foil(-1.02, -4.6, .36, .36, .06), 0x39414e), mesh(foil(-4.6, -4.78, .36, .36, .06), 0xf6f4ee), mesh(foil(-4.78, -5.12, .36, .36, .06), 0xffd21f), mesh(foil(-5.12, -5.56, .36, .2, .05, .13, 2), 0xffd21f), mesh(sb(.07, .012, .5), 0x59636e, { at: [.24, 0, -3.7], line: false })); /* grip, then the blade: root, span, a white band and a yellow tip swept back, and a trim tab */
    for (const z of [-.46, -.66]) p.add(mesh(rod(.028, .14, .028, 6), 0xcfd6da, { at: [0, 0, z], line: false })); if (globalThis.Scenery) Scenery.bake(p); }
  if (globalThis.Scenery) Scenery.bake(head);
  const disc = new T.Mesh(new T.CircleGeometry(5.6, 40), new T.MeshBasicMaterial({ map: blur('255,210,31', .1), transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = .06; { const q = disc.geometry.attributes.position; for (let i = 1; i < q.count; i++) q.setZ(i, .2); } rotor.add(disc); /* a shallow cone, as the blades ride up under load */
  // hoist
  add(rbox(1.45, .16, .22, .05), W, 1.3, 1.27, 0); add(rbox(.24, .3, .26, .04), W, 1, 1.13, 0, { line: false }); /* the arm is rooted in the cowling and stands on the corner of the roof */ for (const x of [-.55, -.32, -.09, .14]) add(new T.TorusGeometry(.11, .024, 6, 14), 0xffd21f, x, .62, .93, { size: [1, 1.5, 1], line: false }); add(rbox(.95, .05, .09, .015), 0x39414e, -.2, .82, .972, { line: false }); /* spare strops on a rail on the back wall of the cabin, clear of both doors */ const drum = add(rod(.17, .34), 0xffd21f, 1.95, 1.2, 0, { rot: [Math.PI / 2, 0, 0] }); add(rod(.05, .6), D, 1.3, 1.02, 0, { rot: [0, 0, -.9] });
  // lights
  const nav = [[1.25, -.2, -1.2, 0x38ff7a], [-1.25, -.2, -1.2, 0xff3040], [0, 2.2, 7.3, 0xffffff]].map(([x, y, z, col]) => { const m = new T.Mesh(ball(.09, 8, 6), new T.MeshBasicMaterial({ color: col })); m.position.set(x, y, z); g.add(m); return m; });
  const lamp = add(rod(.2, .24, .13), W, .5, bellyY(-2, .5) - .1, -2.0); const cabin = new T.PointLight(0xffd9a0, 5, 4, 1.6); cabin.position.set(.1, .7, 0); g.add(cabin);
  // fittings: what a working rescue helicopter is hung with
  const N = 0x22305a, Y = 0xffd21f, lits = {}, lit = c2 => lits[c2] || (lits[c2] = new T.MeshBasicMaterial({ color: c2 })), fit = new T.Group(), F = (geo, col, x, y, z, o = {}) => { const m = mesh(geo, col, { ...o, at: [x, y, z] }); fit.add(m); return m; }; g.add(fit);
  for (const sx of [-1, 1]) {
    F(rbox(.07, .5, .5, .03), O, sx * 1.15, .68, 5.5); /* pinstripe, and end plates on the tailplane */
    for (const z of [-1.62, 1.72]) F(pill(.15, .75), 0xd9d3c4, sx * 1.2, -1.6, z, { rot: [Math.PI / 2, 0, 0] }); /* packed emergency floats on the skids */
    F(rbox(.5, .24, .5, .1), 0x39414e, sx * .62, 1.52, -.95); for (const z of [.1, .45, .8]) F(rbox(.02, .22, .2, .01), D, sx * .685, 1.52, z, { line: false }); /* engine intakes and cooling slats */
    F(rod(.012, .5), D, sx * .3, -.55, -3.2, { rot: [Math.PI / 2, 0, 0], line: false }); /* pitot tubes */
    const n = textPlane('07', .55, .5, '#fff'); n.position.set(sx * .075, 1.3, 6.78); n.rotation.y = sx * Math.PI / 2; g.add(n);
  }
  F(rod(.03, 1.3), Y, 1.235, .15, -1.18, { line: false }); F(rbox(.26, .03, 2.2, .012), 0x59636e, 1.29, -1.652, .05, { line: false }); /* grab rail and step */
  F(rbox(.34, .3, .46, .08), W, 1.12, 1.36, 0); F(rbox(.36, .05, .1, .02), 0xe0312b, 1.12, 1.36, .2, { line: false }); /* winch motor */
  F(ball(.09, 8, 6), lit(0xff3040), 0, 1.88, 1.2, { line: false }); F(rbox(.03, .3, .16, .012), D, 0, 1.95, .7, { rot: [-.35, 0, 0] }); F(rbox(.03, .22, .14, .012), D, 0, -1.14, .9, { rot: [.35, 0, 0] }); F(rod(.012, .9), D, 0, 1.2, 4.4, { rot: [-.5, 0, 0], line: false }); /* beacon and aerials */
  F(rbox(.03, .5, .12, .012), D, 0, 1.38, -1.36, { rot: [.7, 0, 0] }); F(ball(.19), D, -.5, bellyY(-1.9, .5) - .1, -1.9); F(rod(.08, .05), lit(0x6fd3ff), -.5, bellyY(-1.9, .5) - .16, -2.07, { rot: [Math.PI / 2, 0, 0], line: false }); /* wire cutter, and a camera turret beside the searchlight */
  F(rod(.03, .7), D, 0, .2, 6.5, { rot: [.9, 0, 0], line: false }); F(rod(.245, .25, .23, 16), N, 0, .55, 5.85, { rot: [Math.PI / 2, 0, 0], line: false }); /* tail skid and a band on the boom */
  // seams, lights, wipers, braces and the lining of the cabin
  const S2 = 0xd9480f, AL = 0xcfd6da, GY = 0x8d979e, Fs = (w, h, d, col, x, y, z, o = {}) => F(sb(w, h, d), col, x, y, z, { line: false, ...o });
  F(rbox(.52, .24, .9, .1), O, 0, 1.84, .05); Fs(.84, .012, .03, S2, 0, 1.813, -.55); Fs(.84, .012, .03, S2, 0, 1.813, .72); Fs(.46, .012, .36, 0x39414e, 0, 1.813, 1.0); /* fairing round the mast, cowling seams, oil cooler grille */
  for (const sx of [-1, 1]) {
    F(rod(.15, .02, .15, 10), 0x1b2028, sx * .55, 1.749, 1.682, { rot: [1.2, 0, 0], line: false }); Fs(.012, .3, .03, S2, sx * .678, 1.5, -.55); Fs(.012, .3, .03, S2, sx * .678, 1.5, .72); /* dark down the exhausts, seams down the cowling */
    tube(fit, [sx * 1.2, -1.75, -2.0], [sx * 1.2, -1.52, -2.42], .08, D, { line: true, n: 8 }); Fs(.2, .03, .5, GY, sx * 1.2, -1.835, 1.3); Fs(.2, .03, .5, GY, sx * 1.2, -1.835, -1.2); for (const z of [-1.1, 1.1]) F(rod(.1, .12, .08, 8), D, sx * 1.165, -1.7, z, { line: false }); /* skid toes, wear shoes and strut cuffs */
    { const w = [[.22, -2.95], [.3, -2.7], [.38, -2.45]].map(([x, z]) => [sx * x, roofY(z, x) + .022, z]); tube(fit, w[0], w[1], .012, D); tube(fit, w[1], w[2], .012, D); F(ball(.03, 6, 4), D, w[0][0], w[0][1], w[0][2], { line: false }); } F(ball(.075, 8, 6), lit(0xfff6d8), sx * .32, bellyY(-2.8, .32) - .004, -2.8, { size: [1, .3, 1], line: false }); /* wipers lying on the glass, landing lights let into the nose */
    F(rod(.008, .26, .008, 4), D, sx * 1.13, .6, 5.9, { rot: [1.57, 0, 0], line: false }); /* static wicks */
  }
  // Each side has one sliding door as wide as its doorway, glazed in two panes, hung from a rail above and running in a track below. The far one is shut and is part of the hull. The near one is run right back, where it stands off the hull as the hull narrows
  { const x = 1.25, z = 2.2, L = 2.24; F(sb(.035, .52, L), O, x, -.42, z); F(sb(.035, .12, L), O, x, .86, z); for (const e of [-L / 2 + .03, 0, L / 2 - .03]) Fs(.035, .96, e ? .06 : .1, O, x, .32, z + e); for (const e of [-.545, .545]) { const pane = new T.Mesh(new T.PlaneGeometry(1.0, .96), glassM); pane.rotation.y = Math.PI / 2; pane.position.set(x, .32, z + e); pane.renderOrder = 4; fit.add(pane); } Fs(.03, .05, .2, AL, x + .03, -.3, z - L / 2 + .16); }
  for (const sx of [-1, 1]) { Fs(.2, .05, 4.16, D, sx * 1.22, .965, .92); Fs(.14, .04, 4.16, D, sx * 1.25, -.72, .92); }
  Fs(.03, .05, .2, AL, -(sideX(-.95, -.3) + .012), -.3, -.95); for (const z of [-1.12, 1.02]) for (const y of [-.48, -.08, .32, .72]) Fs(.012, .41, .025, S2, -(sideX(z, y) + .003), y, z); Fs(.02, .14, 2.1, N, -(sideX(0, -.6) + .006), -.6, -.05); F(rbox(.26, .03, 1.4, .012), 0x59636e, -1.29, -1.652, -.05, { line: false }); /* the far door: its handle, the seams down its two edges, the kick strip, and the step on the skid */
  F(rod(.07, .02, .07, 10), GY, -(sideX(1.75, -.3) + .004), -.3, 1.75, { rot: [0, 0, 1.57], line: false }); F(rod(.045, .022, .045, 8), 0xe0312b, -(sideX(1.75, -.3) + .006), -.3, 1.75, { rot: [0, 0, 1.57], line: false }); /* fuel filler */
  for (const z of [-.75, -.05, .65]) Fs(1.9, .006, .05, GY, .05, CF + .005, z); /* tread strips on the cabin floor */
  tube(fit, [.62, 1.06, -1.0], [.62, 1.06, .9], .022, Y); for (const z of [-.95, .85]) tube(fit, [.62, 1.06, z], [.62, roofY(z, .62) - .03, z], .018, Y); Fs(.3, .24, .07, 0x2e9e5b, .5, .64, .985); Fs(.16, .05, .012, W, .5, .64, .947); Fs(.05, .16, .012, W, .5, .64, .947); /* overhead grab rail; first aid kit on the aft bulkhead */
  tube(fit, [1.1, .95, .26], [1.85, 1.2, .08], .028, D); tube(fit, [1.1, .95, -.26], [1.85, 1.2, -.08], .028, D); Fs(.09, .165, .225, D, 1.78, 1.27, 0); Fs(.09, .165, .225, Y, 1.66, 1.27, 0); F(rod(.06, .03, .06, 8), lit(0xfff6d8), 1.5, 1.175, 0, { line: false }); F(rod(.05, .1, .05, 8), GY, 1.95, 1.02, 0, { rot: [1.57, 0, 0], line: false }); /* hoist braces, hazard bands, its floodlight and the cable guide */
  tube(fit, [0, .915, 3.84], [0, .735, 6.55], .065, S2); F(ball(.17, 10, 6), 0x6d7680, .09, 1.35, 6.85, { size: [.55, 1, 1] }); for (const sx of [-1, 1]) Fs(.012, .9, .03, S2, sx * .068, 1.25, 6.62, { rot: [.42, 0, 0] }); F(ball(.08, 8, 5), W, 0, 1.82, -.78, { size: [1, .5, 1], line: false }); /* driveshaft cover along the boom, tail rotor gearbox, fin seams, GPS dome */
  { const tp = textPlane('RESCUE', 1.9, .42, '#fff'); tp.position.set(0, -1.056, .2); tp.rotation.set(Math.PI / 2, 0, Math.PI / 2); g.add(tp); } /* and on the belly, for whoever is looking up */
  if (globalThis.Scenery) Scenery.bake(fit); /* one mesh for all of it */
  // the pilots' seats and cabin bench are made for people, not for the scale of the machine
  const k = 1.5, big = new T.Group(); g.scale.setScalar(k); big.add(g); const seat = (x, y, z, r, w = 1) => { const s = new T.Group(); s.position.set(x, y, z); s.rotation.y = r; s.scale.x = w; s.add(mesh(rbox(.75, .16, .7, .06, 1), D, { at: [0, -.14, 0] }), mesh(rbox(.75, .95, .16, .06, 1), D, { at: [0, .4, .36] }), mesh(rbox(.36, .2, .13, .05, 1), D, { at: [0, .99, .35], line: false }), mesh(sb(.56, .02, .5), 0x39414e, { at: [0, -.055, -.02], line: false }), mesh(sb(.56, .66, .02), 0x39414e, { at: [0, .42, .275], line: false }), mesh(sb(.6, .22, .5), 0x39414e, { at: [0, -.33, .05], line: false }), mesh(sb(.09, .09, .02), 0xcfd6da, { at: [0, .14, .262], line: false })); for (const sx of [-1, 1]) s.add(mesh(sb(.07, .74, .012), 0xff8a3d, { at: [sx * .17, .46, .262], line: false })); if (globalThis.Scenery) Scenery.bake(s); big.add(s); }; /* cushions, headrest, frame and a harness on each */ for (const x of [-.55, .5]) seat(x, -.78, -3.0, 0); for (const x of [-1.36, -.65, .06, .77]) seat(x, -.54, 1.06, 0, .92); for (const x of [-1.33, -.57]) seat(x, -.54, -1.25, Math.PI); /* four across the back wall, two behind the pilots facing them, and the near side by the door left clear */
  const pack = new T.Group(); pack.position.set(.78, -.66, -.95); pack.rotation.z = 1.57; pack.add(mesh(rod(.2, .74, .2, 12), 0xff6a1f, { rot: [0, 0, 1.57] })); for (const x of [-.2, .2]) pack.add(mesh(rod(.21, .09, .21, 12), 0xf4f2ea, { at: [x, 0, 0], rot: [0, 0, 1.57], line: false })); pack.add(mesh(rbox(.2, .1, .02, .008), 0xf4f2ea, { at: [0, .05, -.2], line: false })); g.add(pack); /* the life raft, packed, by the door until it is pushed out */
  const live = [rotor, disc, tail, drum, lamp, cabin, pack, ...nav]; if (globalThis.Scenery) Scenery.weld(g, [...live, ...chin]); /* the airframe is one piece: only what turns, lights or hides stays apart */ const shell = []; /* nothing has to be hidden for the view from the seats: it is the same machine from inside */
  // What the crew have in front of them, built for people in their own scale. It is always there: seen through the glass from outside, and close to from the seats
  const pit = new T.Group(), G2 = 0x5a6470, K = 0x1b2028, PP = (geo, col, x, y, z, o = {}) => { const m = mesh(geo, col, { line: false, ...o, at: [x, y, z] }); pit.add(m); return m; }, bar = (a, b, r = .03, col = G2) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), m = PP(rod(r, l, r, 6), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)); return m; };
  PP(rbox(1.3, .3, .1, .03), 0x39414e, 0, -.72, -4.22, { rot: [-.22, 0, 0] }); PP(rbox(1.38, .03, .22, .012), K, 0, -.555, -4.16); PP(rbox(.5, .5, .3, .04), 0x39414e, 0, -1.02, -4.3); /* a low panel on a pedestal in the middle, under a shallow glare shield: either side of it the windows by the feet */
  { const cy = (roofY(-1.97, 0) - TIN) * 1.5 - .04; panelM(dashT, 1.24, .25, 0, -.715, -4.163, [-.22, 0, 0], pit); panelM(radioT, .28, .44, 0, -.713, -3.93, [-Math.PI / 2, 0, 0], pit); panelM(roofT, .24, .4, 0, cy, -2.95, [Math.PI / 2, 0, 0], pit); PP(rbox(.26, .035, .42, .012), K, 0, cy + .02, -2.95); } /* flight and map displays, the radios on the console, the switches overhead */
  PP(sb(.1, .075, .07), K, 0, -.5, -4.14); PP(sb(.075, .05, .006), lit(0x7dffb0), 0, -.5, -4.102); PP(rod(.05, .28, .05, 8), 0xe0312b, .22, -1.08, -2.42); PP(rod(.02, .05, .03, 6), K, .22, -.92, -2.42); /* standby compass on the glare shield, fire extinguisher behind the console */
  for (const sx of [-1, 1]) { PP(sb(.03, .035, .16), 0xcfd6da, sx * (wide(secAt(-1.5), -.33, TIN) * 1.5 - .02), -.5, -2.25); for (const z of [-3.2, -2.9, -2.6]) PP(sb(.5, .006, .05), 0x59636e, sx * .7, FL * 1.5 + .006, z); } /* door handles, tread on the floor */
  PP(rbox(.36, .5, 1.0, .04), D, 0, -.98, -3.7); PP(rbox(.3, .02, .46, .008), K, 0, -.725, -3.93); /* the console between the seats */
  for (const sx of [-1, 1]) {
    const x = sx < 0 ? -.55 : .5; for (const px of [-.17, .17]) { bar([x + px, -1.24, -3.83], [x + px, -1.02, -4.0], .012); PP(rbox(.11, .12, .025, .008), G2, x + px, -.98, -4.01, { rot: [.5, 0, 0] }); } /* pedals */
    bar([x, -1.24, -3.62], [x, -.64, -3.68], .014); PP(rod(.022, .12, .027, 8), K, x, -.59, -3.685); bar([x - .36, -1.24, -2.95], [x - .36, -.94, -3.3], .016); PP(rod(.024, .13, .024, 8), K, x - .36, -.9, -3.345, { rot: [.9, 0, 0] }); /* cyclic and collective */
  }
  // the cannon's own control: a short stick on the console, worked with the hand nearest it
  PP(rbox(.2, .05, .2, .015), 0xffd21f, 0, -.7, -3.5); const joy = new T.Group(); joy.position.set(0, -.675, -3.5); joy.add(mesh(rod(.012, .13, .012, 6), 0xcfd6da, { at: [0, .065, 0], line: false }), mesh(rod(.024, .1, .029, 8), K, { at: [0, .17, 0], line: false }), mesh(ball(.013, 6, 4), 0xe0312b, { at: [0, .226, 0], line: false }));
  const glove = mesh(ball(.052, 10, 7), 0x23262c, { at: [0, .175, .012], size: [1.05, .9, 1.2], line: false }), arm = mesh(rod(.05, 1, .04, 8), O, { line: false }), cuff = mesh(rod(.046, .07, .046, 8), 0x23262c, { line: false }); joy.add(glove); arm.visible = cuff.visible = glove.visible = false; pit.add(joy, arm, cuff);
  // the overweight caution: an amber lamp on the glare shield in front of each pilot, dark until the cabin is over its load. One mesh for the pair
  const warn = (() => { const a = sb(.1, .05, .05).translate(-.4, -.516, -4.09), b = sb(.1, .05, .05).translate(.4, -.516, -4.09), q = new T.BufferGeometry(), cat = k => new T.BufferAttribute(Float32Array.from([...a.attributes[k].array, ...b.attributes[k].array]), 3), n = a.attributes.position.count; q.setAttribute('position', cat('position')); q.setAttribute('normal', cat('normal')); q.setIndex([...a.index.array, ...Array.from(b.index.array, i => i + n)]); return new T.Mesh(q, new T.MeshBasicMaterial({ color: 0x3a2a10 })); })(); pit.add(warn);
  if (globalThis.Scenery) Scenery.weld(pit, [joy, arm, cuff, warn]); big.add(pit);
  const cage = new T.Group(); cage.position.set(-.9, .858, .94); cage.scale.setScalar(.9); cage.rotation.y = Math.PI; /* stowed high and strapped tight, both floats in its upper half: the tallest hat on the seat under it (top 0.92 m over the cabin datum, roof 1.63) passes below */ cage.add(mesh(rbox(.5, .5, .1, .02), 0x8d979e, { line: false })); for (const y of [-.02, .17]) cage.add(mesh(rod(.07, .46, .07, 8), 0xe23b2e, { at: [0, y, .09], rot: [0, 0, 1.57], line: false })); for (const x of [-.24, 0, .24]) cage.add(mesh(rod(.014, .5, .014, 5), 0xcfd6da, { at: [x, 0, -.06], line: false })); g.add(cage); { const coil = new T.Group(); coil.position.set(.93, .66, .97); coil.rotation.x = -Math.PI / 2; for (let i = 0; i < 4; i++) coil.add(mesh(new T.TorusGeometry(.2 - (i % 2) * .02, .04, 6, 16), 0x5d6e3c, { at: [0, i * .07, 0], rot: [1.57, 0, 0], line: false })); g.add(coil); } /* the slide rope, coiled on the back wall above the seats. And the rescue basket, folded flat against the back wall of the cabin until the pilot hangs it on the hook */
  return { g: big, rotor, blades, disc, tdisc, tail, drum, nav, lamp, chin, cabin, pack, cage, shell, pit: { g: pit, joy, glove, arm, cuff, warn } };
}

// ---------- Wreck and debris ----------
function wreck() {
  const g = new T.Group(), hull = new T.Group(); hull.rotation.z = HULL.roll; hull.scale.setScalar(HULL.big); g.add(hull);
  const N = 88, M = 54, pos = [], col = [], idx = [], red = new T.Color(0xd2392f), blue = new T.Color(0x1f6fb2), white = new T.Color(0xf4f2ea), weed = new T.Color(0x55633a), worn = new T.Color(0xb86253), deep = new T.Color(0xa52a22), cc = new T.Color(), side = [];
  for (let i = 0; i <= N; i++) { const u = i / N, z = -6.984 + 13.968 * u, f = Math.sqrt(1 - Math.pow(Math.abs(z) / 7.2, 3)); /* the drawn shell is the very shape people stand and climb on (HULL in sim.js): an ellipse 2.1 by 1.3 about y -.25 that narrows the same way toward both ends, so nobody sinks into the steel or floats off it */
    for (let j = 0; j <= M; j++) { const v = j / M * 2 - 1, x = 2.1 * f * Math.sin(v * 2.7), y = -.25 - 1.3 * f * Math.cos(v * 2.7); pos.push(x, y, z); if (y < -.15) { const n = Math.sin(z * 1.7 + v * 5) * Math.sin(z * .6 - v * 9 + 1.3); cc.copy(y < -1.1 ? deep : red); if (n > .42) cc.copy(worn); if (y > -.45) cc.lerp(weed, Math.min(1, (y + .45) / .2) * .8); } else cc.copy(y < .02 ? white : blue); /* bottom paint: worn patches, darker along the keel, slime at the waterline */ col.push(cc.r, cc.g, cc.b); if (j === Math.round(M * .76) || j === Math.round(M * .24)) side.push([x, y, z]); if (i < N && j < M) { const p = i * (M + 1) + j; idx.push(p, p + M + 1, p + 1, p + 1, p + M + 1, p + M + 2); } } }
  { const o = pos.length / 3, st = N * (M + 1); for (let j = 0; j <= M; j++) { pos.push(...pos.slice((st + j) * 3, (st + j) * 3 + 3)); col.push(red.r * .8, red.g * .8, red.b * .8); if (j > 0 && j < M) idx.push(o, o + j + 1, o + j); } const o2 = pos.length / 3; for (let j = 0; j <= M; j++) { pos.push(...pos.slice(j * 3, j * 3 + 3)); col.push(red.r * .8, red.g * .8, red.b * .8); if (j > 0 && j < M) idx.push(o2, o2 + j, o2 + j + 1); } } // both ends closed
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); hg.setIndex(idx); hg.computeVertexNormals();
  const hm = new T.Mesh(hg, new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: T.DoubleSide })); hm.castShadow = hm.receiveShadow = true; hull.add(hm); const ol = new T.Mesh(hg, lineMat.clone()); ol.material.side = T.BackSide; hull.add(ol);
  const add = (geo, c2, x, y, z, o = {}) => hull.add(mesh(geo, c2, { ...o, at: [x, y, z] }));
  add(rbox(.16, .34, 8.2, .06), 0x8f231c, 0, -1.5, .5); add(rbox(1.6, .1, 8, .04), 0xb98a55, 0, .85, .3); add(rbox(2.5, 1.7, 3, .15), 0xf4f2ea, 0, 1.4, 2.6);
  // propeller, shaft and rudder stick out of the water
  add(rod(.09, 1.4), 0x59636e, 0, -.75, 6.9, { rot: [Math.PI / 2, 0, 0] }); add(rbox(.12, 1.25, .75, .05), 0x8f231c, 0, -.7, 8.25);
  const prop = new T.Group(); prop.position.set(0, -.75, 7.55); hull.add(prop); prop.add(mesh(ball(.17), 0xe2a93b)); for (let i = 0; i < 4; i++) { const p = new T.Group(); p.rotation.z = i * Math.PI / 2; p.add(mesh(rbox(.3, .72, .07, .03), 0xe2a93b, { at: [0, .45, 0], rot: [0, .5, 0] })); prop.add(p); }
  for (const s of [-1, 1]) { const n = textPlane('MARY LOU', 2.4, .42, '#fff'); n.position.set(s * 1.92, .3, 1.5); n.rotation.y = s * Math.PI / 2; hull.add(n); const r = textPlane('PD 147', 1.7, .5, '#fff'); r.position.set(s * 1.62, .5, -3.4); r.rotation.y = s * (Math.PI / 2 + .2); hull.add(r); }
  // what lives under a working boat: bilge keels, anodes, a guard round the propeller, a skeg, and barnacles
  const under = new T.Group(); hull.add(under); const U = (geo, c2, x, y, z, o = {}) => under.add(mesh(geo, c2, { ...o, at: [x, y, z] }));
  for (const s of [-1, 1]) { U(rbox(.07, .36, 6, .03), 0x8f231c, s * 1.52, -1.2, .3, { rot: [0, 0, s * .85] }); for (const z of s > 0 ? [-2.5, .5, 3.5, 5.6] : []) U(rbox(.1, .08, .42, .03), 0xc9ced6, s * .32, -.27 - 1.285 * Math.sqrt(1 - Math.pow(Math.abs(z) / 7.2, 3)), z, { line: false }); U(rbox(.06, .5, .1, .02), 0xf4f2ea, s * .1, -.9, 6.6, { line: false }); }
  U(new T.TorusGeometry(.9, .07, 8, 22), 0x59636e, 0, -.75, 7.55); U(rbox(.14, .12, 2.3, .04), 0x8f231c, 0, -1.4, 7.5); for (const y of [-.25, -1.15]) U(rbox(.2, .12, .16, .04), 0x59636e, 0, y, 7.86, { line: false });
  side.forEach(([x, y, z], i) => { const r = Math.sin(i * 12.9898) * 43758.5453, k = r - Math.floor(r); if (k > .15 || z < -6 || z > 6.6) return; U(new T.DodecahedronGeometry(.004 + k * .012, 0), 0xd8d2c0, x * 1.01, y - .005, z, { line: false, rot: [k * 9, k * 5, 0], size: [1, .6, 1] }); /* barnacles are a crust, not boulders: nothing on the hull stands proud of the steel by more than a couple of centimetres where people climb and sit */ });
  if (globalThis.Scenery) Scenery.bake(under);
  return { g, prop };
}
function junk(kind) {
  const g = new T.Group();
  if (kind === 'crate') { g.add(mesh(rbox(.95, .8, .95, .05), 0xc99350)); for (const y of [-.24, .24]) g.add(mesh(rbox(1.0, .13, 1.0, .03), 0x9a6a33, { at: [0, y, 0], line: false })); }
  else if (kind === 'barrel') { g.add(mesh(rod(.38, 1.0, .38, 18), 0x2a86c8, { rot: [Math.PI / 2, 0, 0] })); for (const z of [-.28, .28]) g.add(mesh(new T.TorusGeometry(.385, .035, 6, 20), 0x1d5f92, { at: [0, 0, z], line: false })); }
  else { g.add(mesh(new T.TorusGeometry(.46, .15, 10, 24), 0xff6a1f, { rot: [Math.PI / 2, 0, 0] })); for (let i = 0; i < 4; i++) { const m = mesh(new T.TorusGeometry(.46, .158, 10, 6, .45), 0xffffff, { line: false }); m.rotation.set(Math.PI / 2, 0, i * Math.PI / 2); g.add(m); } }
  return g;
}

// ---------- Sea ----------
const NOISE = `float hs(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);} /* a hash that stays random hundreds of metres from the middle of the map, where the usual one starts to repeat */ 
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+3.)*.3+ns(p*4.3+7.)*.15;}`;
const FLOW = `uniform vec3 fld;vec2 flw(vec2 q,float t){float k=.28,u=q.x/9.;k=max(k,1./(1.+u*u*u*u));u=(q.x-48.)/6.;k=max(k,.8/(1.+u*u*u*u));u=(q.x+52.)/6.;k=max(k,.7/(1.+u*u*u*u));return fld.y*k*clamp(.45+abs(q.y-122.8)/14.,.45,1.)*vec2(.16*sin(q.y*.045+t*.17),1.);}`; // flood water: where it runs and how fast. The same sums as flow() in the town's physics: fastest down the streets, slow through the yards, backed up at the bridge
function ocean(sea) {
  const n = 220, R = 520, pos = new Float32Array((n + 1) ** 2 * 3), idx = []; const c1 = k => { const u = k / n * 2 - 1; return Math.sign(u) * (Math.abs(u) * 34 + Math.pow(Math.abs(u), 5) * (R - 34)); };
  for (let i = 0, p = 0; i <= n; i++) for (let j = 0; j <= n; j++) { pos[p++] = c1(j); pos[p++] = 0; pos[p++] = c1(i); if (i < n && j < n) { const q = i * (n + 1) + j; idx.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx);
  const u = { sh: { value: new T.Vector4() }, t: { value: 0 }, o: { value: new T.Vector2() }, wa: { value: [] }, wb: { value: [] }, wg: { value: [] }, amp: { value: 1 }, cs: { value: 1 }, cD: { value: tint('deep') }, cM: { value: tint('mid') }, cC: { value: tint('crest') }, cF: { value: tint('foam') }, adv: { value: new T.Vector2() }, fog: { value: tint('fog') }, sun: { value: V(-.5, .75, .42).normalize() }, heli: { value: V() }, wash: { value: 0 }, boat: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, bs: { value: [0, 1, 2, 3].map(() => new T.Vector3(1, 1, 0)) }, sp: { value: V() }, sd: { value: V(0, -1, 0) }, fl: { value: V() }, fk: { value: 1 }, mk: { value: new T.Vector3() }, rp: { value: Array.from({ length: 12 }, () => new T.Vector4()) }, sl: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, rw: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, -99, 0)) }, mk0: { value: null }, mk1: { value: null }, mb: { value: new T.Vector3() }, mkOn: { value: 0 }, hh: { value: null }, hOn: { value: 0 }, cur: { value: new T.Vector2() }, bk: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, bq: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, flash: { value: 0 }, nt: dark, ...beams, air, wet: { value: 0 }, blow: { value: new T.Vector3(1, 0, 0) }, lv: { value: 0 }, lit0, lit1, fld: { value: new T.Vector3() } };
  const mat = new T.ShaderMaterial({ uniforms: u, vertexShader: `uniform float t,cs,lv,mkOn;uniform vec4 rw[4];uniform vec2 o,cur;${FLOW}uniform vec3 mb;uniform sampler2D mk1;uniform vec4 wa[7];uniform vec4 wb[7];uniform vec4 wg[7];uniform vec4 bk[4];uniform vec4 bq[4];varying vec3 w;varying vec3 nm;varying float d;varying float cr;varying vec2 vel;varying float lee1;varying float vyv;
float lee(vec2 q,vec2 dr,float lam){float m=1.;for(int j=0;j<4;j++){if(bq[j].z<=0.)continue;vec2 r=q-bk[j].xy;float r2=dot(r,r);if(r2>=bq[j].w)continue;float fd=bq[j].z*min(1.,(bq[j].w-r2)/(bq[j].w*.35)),s=dot(r,dr),e=r.y*dr.x-r.x*dr.y,cu=abs(dot(bk[j].zw,dr)),su=abs(bk[j].w*dr.x-bk[j].z*dr.y),D=bq[j].x*cu+bq[j].y*su,W=bq[j].x*su+bq[j].y*cu,blk=fd*min(1.,2.4*W/lam),back=s-D,ew=lam*.2+1.+max(0.,back)*.3,g=clamp((W-abs(e))/ew*.5+.5,0.,1.),edge=g*g*(3.-2.*g)*blk;if(edge<=0.)continue;if(back>0.){float qq=back/clamp(.5*W*W/lam,W*.8,W*2.5);m*=1.-.8*edge/(1.+qq*qq);}else if(-s-D>0.){float qq=(-s-D)/(lam*.3);m*=1.+.3*edge/(1.+qq*qq);}else m*=1.+edge*(.3-1.1*(s+D)/(2.*D));}return m;} /* the same sums as Sea.lee in the physics: what a hull leaves of each wave */
void main(){vec3 p=position;p.xz+=o;vec2 q=p.xz;float fade=1.-smoothstep(160.,420.,length(position.xz));vec2 s=vec2(0);cr=0.;vel=fld.x>.5?flw(q,t):cur;lee1=0.;vyv=0.;for(int i=0;i<7;i++){float m=lee(q,wb[i].xy,6.2832/wa[i].y),gg=wb[i].w,a=wa[i].x*m*(gg>0.?inversesqrt(1.+gg*gg*.5)*(1.+gg*sin(dot(wg[i].xy,q)-wg[i].z*t+wg[i].w)):1.);if(i==0)lee1=1.-m;float th=wa[i].y*dot(wb[i].xy,q)-wa[i].z*t+wa[i].w;float c=cos(th),sn=sin(th);p.y+=a*sn*fade;p.xz+=wb[i].xy*wb[i].z*a*c*fade;s+=wb[i].xy*a*wa[i].y*c*fade;cr+=wa[i].y*a*sn*fade*cs;vel+=wb[i].xy*wb[i].z*a*wa[i].z*sn*fade;vyv-=a*wa[i].z*c*fade;}
/* the round waves something huge sends out as it goes in: the same sums as ripple() in the physics */
for(int i=0;i<4;i++){float g=t-rw[i].z;if(rw[i].w<=0.||g<0.||g>28.)continue;vec2 b=p.xz-rw[i].xy;float dd=length(b)+.001,R=5.+g*9.5,e=dd-R;if(abs(e)>20.)continue;float u=e/20.,v=1.-u*u,A=rw[i].w*min(1.,g*1.6)*sqrt(16./(11.+R))*(1.-g/28.),c=cos(e*.33),sn=sin(e*.33),h=A*v*v*c;p.y+=h;s+=A*(v*-.2*u*c-v*v*.33*sn)*b/dd;cr+=h*.25;vel+=h*1.9*b/dd;}
/* against anything standing in it the water climbs as it runs in and falls away as it runs out */
if(mkOn>0.){vec2 uv=vec2((p.x-mb.x)*mb.z+.5,.5-(p.z-mb.y)*mb.z);if(abs(uv.x-.5)<.485&&abs(uv.y-.5)<.485){float M=textureLod(mk1,uv,0.).r,e=.006;vec2 g=vec2(textureLod(mk1,uv+vec2(e,0.),0.).r-textureLod(mk1,uv-vec2(e,0.),0.).r,textureLod(mk1,uv-vec2(0.,e),0.).r-textureLod(mk1,uv+vec2(0.,e),0.).r);float gl=length(g);if(gl>.003)p.y+=clamp(dot(vel,g/gl),-1.4,3.2)*.26*smoothstep(.2,.9,M);}}
p.y+=lv;nm=normalize(vec3(-s.x,1.,-s.y));w=p;vec4 m=viewMatrix*vec4(p,1.);d=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform vec4 sh;uniform float t,amp,wash,fk,flash,nt,air,wet,lv;uniform vec3 lit0,lit1,blow,cD,cM,cC,cF,fog,sun,heli,sp,sd,fl,mk;uniform sampler2D mk0,mk1,hh;uniform vec3 mb;uniform vec2 adv;uniform float mkOn,hOn;varying vec2 vel;varying float lee1;uniform vec4 boat[4];uniform vec3 bs[4];uniform vec4 rp[12];uniform vec4 sl[6];uniform vec4 rw[4];varying vec3 w;varying vec3 nm;varying float d;varying float cr;${NOISE}${BEAM}${FLOW}
/* what flood water carries: x streaks drawn out along the current, y slow swirls and boils, z flecks of scum */
vec3 fp(vec2 a,float nf){float wv=ns(a*.13+3.);vec2 b=a+vec2(wv-.5,0.)*3.2;return vec3(ns(vec2(b.x*1.05,b.y*.13))*.6+ns(vec2(b.x*2.9+7.,b.y*.36))*.4,ns(a*.075+11.)*.58+wv*.42,ns(vec2(b.x*3.4+2.,b.y*.3))*.6+mix(.5,ns(b*vec2(6.3,.8)+5.),nf)*.4);} /* the finest of it is left out far off, where it would only glitter */
vec2 chop(vec2 p,vec2 dr,float k,float ph){float th=k*dot(dr,p)-sqrt(9.81*k)*t+ph;return dr*cos(th);} /* one small wave, as a slope */
void main(){vec2 q=w.xz;float near=exp(-d*.018),mid=exp(-d*.0055);vec2 wd=normalize(blow.xy+vec2(1e-4,0.)),wp=vec2(-wd.y,wd.x);
float gp,ruff,n0,lc=0.,fn=.5,ff=.5,spd=0.,s0=0.,leeK=0.,cov=0.,M=0.,Fm=0.,ml=0.,pushF=0.,shr=0.,calm=1.;vec2 mn=vec2(0.),uv=vec2(0.),fv=vec2(0.),fv0=vec2(0.);vec3 dn=vec3(0.),pt=vec3(.5);
/* the map of what stands in the water: how near, which way, and what lies just under the surface */
if(mkOn>0.){uv=vec2((w.x-mb.x)*mb.z+.5,.5-(w.z-mb.y)*mb.z);cov=smoothstep(.485,.41,max(abs(uv.x-.5),abs(uv.y-.5)));if(cov>0.){M=texture2D(mk1,uv).r;if(M>.012){Fm=texture2D(mk0,uv).g;float e=.006;mn=vec2(texture2D(mk1,uv+vec2(e,0.)).r-texture2D(mk1,uv-vec2(e,0.)).r,texture2D(mk1,uv-vec2(0.,e)).r-texture2D(mk1,uv+vec2(0.,e)).r);ml=length(mn);}}}
if(fld.x>.5){
/* a flood is a river in a street. It bends round whatever stands in it and lies slack behind it, and everything on its surface is carried along at the speed of the water there */
fv0=flw(q,t);fv=fv0;float U=max(fld.y,.1);s0=length(fv0)/U;if(ml>.003){vec2 gn=mn/ml;pushF=dot(fv0,gn);fv-=gn*max(pushF,0.)*smoothstep(.3,.85,M)*cov;leeK=cov*smoothstep(.2,.65,M)*smoothstep(.05,.6,-pushF/(length(fv0)+.05));fv*=1.-.75*leeK;}spd=length(fv)/U;
/* carried, not slid: the pattern is moved along for a few seconds and then let go, two of them turn about, each starting somewhere new, so it never shears into lines and never comes round again */
float P=4.,ph=t/P,p0=fract(ph),p1=fract(ph+.5),w1=abs(2.*p0-1.);float nf=exp(-d*.045);vec3 A=fp(q-fv*(p0-.5)*P+hs(vec2(floor(ph),1.))*41.,nf),B2=fp(q-fv*(p1-.5)*P+hs(vec2(floor(ph+.5),5.))*41.+17.,nf);pt=.5+(mix(A,B2,w1)-.5)*inversesqrt(w1*w1+(1.-w1)*(1.-w1));
n0=pt.y;gp=pt.x;lc=pt.z;ruff=spd*(.3+.7*fld.z)*(1.-.8*leeK);shr=smoothstep(.3,.5,s0)*smoothstep(.95,.6,s0);calm=(.3+.7*mix(spd,s0,.6))*(1.-.7*leeK);
float hh2=((pt.x-.5)*mix(.03,.15,mix(spd,s0,.7))+(pt.y-.5)*.08)*(1.-.6*leeK);vec2 dqx=dFdx(q),dqy=dFdy(q);float sx=dFdx(hh2),sy=dFdy(hh2),det=dqx.x*dqy.y-dqx.y*dqy.x;if(abs(det)>1e-9&&d<120.){vec2 gr=clamp(vec2(sx*dqy.y-sy*dqx.y,sy*dqx.x-sx*dqy.x)/det,-.5,.5);dn=vec3(-gr.x,0.,-gr.y)*2.;}
}else{
/* the wind does not blow evenly: gusts cross the water as darker, rougher patches */
gp=ns(q*.021-wd*t*.6)*.62+ns(q*.06-wd*t*.9+9.)*.38;ruff=smoothstep(.4,.74,gp)*(.3+.7*blow.z)*(1.-.7*clamp(lee1,0.,1.));
n0=fb(q*.7+t*.35);vec2 e=vec2(.15,0);if(d<150.)dn=vec3(n0-fb((q+e.xy)*.7+t*.35),0.,n0-fb((q+e.yx)*.7+t*.35))*1.5;}
/* small waves the physics leaves out: short chop running with the wind, bent by the slow noise so no two stretches of water match */
vec2 qq=q+(vec2(n0,gp)-.5)*2.4;vec2 g=chop(qq,vec2(wd.x*.88+wd.y*.48,wd.y*.88-wd.x*.48),1.7,0.)*.1+chop(qq,vec2(wd.x*.94-wd.y*.34,wd.y*.94+wd.x*.34),2.9,2.)*.085+chop(qq,vec2(wd.x*.45+wd.y*.89,wd.y*.45-wd.x*.89),4.6,4.)*.06+chop(qq,vec2(wd.x*.62-wd.y*.78,wd.y*.62+wd.x*.78),7.1,1.)*.045;
vec3 n=normalize(nm+dn*near+vec3(-g.x,0.,-g.y)*(.55+1.1*ruff+.35*wet)*calm*near*1.5);
vec3 v=normalize(cameraPosition-w);float lit=dot(n,sun)*.5+.5,h=(w.y-lv)/amp*.5+.5;float k=fld.x>.5?.5+(pt.y-.5)*.62+(pt.x-.5)*(.16+.3*spd)+(lit-.5)*.5+(clamp(h,.15,.85)-.5)*.14+(s0-.5)*.16-leeK*.07:h*.75+lit*.45+(n0-.5)*.2-ruff*.07+(gp-.5)*.1;
/* dark in the troughs, blue-green up the faces, pale where a crest is thin enough for light to come through; one soft step left in for the drawn look */
vec3 c=mix(cD,cM,smoothstep(.36,.84,k)*.72+smoothstep(.53,.57,k)*.28);c=mix(c,cC,smoothstep(.84,1.16,k)*.62+smoothstep(1.0,1.03,k)*.12);
float fr=1.-max(dot(n,v),0.);fr=fr*fr*fr;c=mix(c,fog*(1.-.35*nt),fr*(.38+fld.x*.2*max(1.-s0,leeK))*mid); /* the sky lies on the water at a low angle */
/* whitecaps: where a crest breaks it is solid, round it the foam is torn into lace, and gusts tear more of it */
float fo=0.,brk=0.;if(fld.x>.5){
/* scum and litter drawn out into lines, gathered where fast water runs beside slow; white water only where it is violent, and below the bridge */
float sc=pt.z*.62+pt.x*.38;fo=smoothstep(.72-.06*shr-.04*fld.z,.86,sc)*(.24+.3*shr+.22*fld.z)*(1.-.85*leeK)*smoothstep(.1,.4,spd)*(.35+.65*exp(-d*.012));
float vio=smoothstep(1.7,2.5,length(fv));brk=vio*smoothstep(.2,.5,cr+(pt.z-.5)*.5);fo=max(fo,brk*smoothstep(.45,.6,pt.z+brk*.25)*.8);
fo=max(fo,smoothstep(125.,129.,q.y)*smoothstep(152.,134.,q.y)*(.12+.88*fld.z)*smoothstep(.36,.62,pt.y)*smoothstep(.52,.72,pt.z+.12*pt.x)*.6);
}else{fn=fb(q*.9-t*.2);ff=ns(q*3.3+vec2(t*.4,-t*.25));lc=fn*.55+ff*.3+ns(q*8.7-vec2(t*.3,t*.5))*.15*near+.075*(1.-near);float fm=fb((q-adv*t)*.9),lm=lc+(fm-fn)*.55; /* a breaking crest carries its own white water along with it, so no two crests break alike at the same place */ brk=smoothstep(.2,.5,cr+(fm-.5)*.44+ruff*.07);fo=brk*mix(smoothstep(.43,.57,lm+brk*.28),1.,smoothstep(.7,1.,brk));
float tr=smoothstep(.06,.26,cr+(fn-.5)*.5)*(1.-brk);fo=max(fo,tr*smoothstep(.57,.66,lc)*.5); /* thin foam left on the back of the wave that broke */
if(blow.z>.02&&d<330.){float ws=fb(vec2(dot(q,wd)*.09-t*.5,dot(q,wp)*1.25+n0));fo=max(fo,blow.z*smoothstep(.56,.72,ws)*(.3+.4*ruff)*exp(-d*.009));} /* foam blown into streaks along the wind */}
if(wet>0.&&d<46.){float rr=0.;for(int j=0;j<2;j++){float fj=float(j);vec2 rq=q*(1.25+fj*.95)+fj*17.3,ri=floor(rq);float rh=hs(ri+fj*3.1),tt=t/(.8+rh*1.3)+rh*9.,cy=floor(tt),ra=fract(tt);vec2 rf=fract(rq)-.5-.36*(vec2(hs(ri+cy*1.37),hs(ri+cy*2.11+5.))-.5);float rl=length(rf);rr+=step(.4,hs(ri+cy*.731+2.))*smoothstep(.045,0.,abs(rl-ra*.3))*(1.-ra)*(1.-ra);}c+=wet*rr*smoothstep(46.,8.,d)*.22*(1.-.9*nt);} /* every drop leaves a ring, never twice in the same place */
float gl=max(dot(reflect(-sun,n),v),0.);c+=(smoothstep(.25,.95,pow(gl,70.))*mix(.3,.04,nt)+pow(gl,9.)*mix(.07,.01,nt))*near;
/* the map of what stands in the water: white water where the sea meets it, most where it runs at it, over whatever lies just under the surface, and small waves thrown back off it */
if(cov>0.){if(M>.012){if(fld.x>.5){
/* against a wall the river piles up in one thin bright line on the side it runs at, sheds flecks down both sides, and leaves nothing behind it; over something sunk just under the surface it boils up paler */
float F=Fm,fs0=length(fv0),up=clamp(pushF/1.3,0.,1.6),nrm=pushF/(fs0+.05);
fo=max(fo,cov*smoothstep(.93,.985,M)*smoothstep(.2,.8,up)*(.35+.45*fld.z)*smoothstep(.36,.6,pt.z+.25*up)*(1.-.5*F));
fo=max(fo,cov*smoothstep(.5,.8,M)*(1.-abs(nrm))*smoothstep(.56,.7,pt.z)*.42*min(1.,fs0/1.2));
c=mix(c,cC,cov*F*.22*smoothstep(.35,.65,pt.y*.5+pt.z*.5));fo=max(fo,cov*F*smoothstep(.55,.72,pt.z+.25*up)*.38*min(1.,fs0/1.5));
c+=cov*sin(M*24.+t*3.6+n0*5.)*smoothstep(.1,.6,up)*smoothstep(.3,.6,M)*(1.-smoothstep(.6,.85,M))*.03*(1.-.8*nt);
}else{float F=Fm;float push=ml>.003?dot(vel,mn/ml):0.,act=clamp(.4+push*.5,.12,1.5),nr=smoothstep(.42,.97,M);
fo=max(fo,cov*smoothstep(.5,.72,nr*(.4+.55*act)+(lc-.5)*.95+.24*(ns(q*1.1+vec2(t*.7,-t*.45))-.5))*(1.-.5*F));fo=max(fo,cov*F*.75*smoothstep(.3,.55,lc+.15));
c+=cov*sin(M*24.+t*3.6+n0*5.)*smoothstep(.35,.7,ns(q*.3-t*.12))*smoothstep(.06,.2,M)*(1.-smoothstep(.45,.8,M))*.035*(1.-.8*nt);}}
if(hOn>0.){float lf=cov*texture2D(hh,uv).b;fo=max(fo,fld.x>.5?lf*smoothstep(.5,.76,lc*.7+gp*.3+lf*.14)*.7:lf*smoothstep(.5,.74,lc+lf*.22));}} /* and the white it was churned into stays a while, left behind whatever moves; in a flood it is carried off downstream */
float bn=(ff-.5)*.5+(fn-.5)*.3;for(int i=0;i<4;i++){if(bs[i].z<=0.||cov>.5)continue;vec4 B=boat[i];vec2 b=q-B.xy;b=vec2(b.x*B.z-b.y*B.w,b.x*B.w+b.y*B.z);float bd=length(b/bs[i].xy),sw=1.02+.1*clamp(cr*2.,0.,1.);fo=max(fo,smoothstep(sw+.05,sw-.03,bd+bn*min(1.,3.1/bs[i].x))*(bs[i].x>4.?smoothstep(.72,.86,bd+bn*.3)*.85:1.)*bs[i].z*(1.-.6*fld.x)*smoothstep(.3,.5,lc+.18*sin(t*2.+bd*9.)+.25*clamp(cr*2.,0.,1.)));} /* water breaks white against a hull, more as each wave reaches it */
/* whatever floats makes its own rings and a collar of foam where the water slaps it */
for(int i=0;i<12;i++){if(rp[i].w<=0.)continue;float r=length(q-rp[i].xy),R=rp[i].z,fi=float(i);if(r>R*5.)continue;c+=sin(r*5.5-t*5.+fi*1.9)*smoothstep(R*5.,R*1.2,r)*smoothstep(R*.5,R*1.1,r)*.05*rp[i].w*(1.-.8*nt);fo=max(fo,rp[i].w*smoothstep(R*1.7,R*.9,r)*smoothstep(.36,.56,lc+.22*sin(t*3.+r*8.+fi*2.))*(.8-.4*fld.x));}
/* and whatever falls in throws a ring outwards and leaves a patch of foam */
for(int i=0;i<6;i++){float ag=t-sl[i].z;if(sl[i].w<=0.||ag<0.||ag>3.2)continue;float r=length(q-sl[i].xy),kf=1.-ag/3.2,rad=.35+ag*(1.6+sl[i].w*.5);c+=(smoothstep(.3,0.,abs(r-rad))+.5*smoothstep(.2,0.,abs(r-rad*.55)))*kf*kf*.16*(1.-.8*nt);fo=max(fo,smoothstep(.5+rad*.5,.1,r)*kf*smoothstep(.3,.5,lc)*min(1.,sl[i].w));}
for(int i=0;i<4;i++){float g=t-rw[i].z;if(rw[i].w<=0.||g<0.||g>28.)continue;float r=length(q-rw[i].xy),R=5.+g*9.5,kf=1.-g/28.,big=min(1.4,rw[i].w);float rag=fb(q*.42+g*.15);fo=max(fo,smoothstep(6.,0.,abs(r-R+1.5+(rag-.5)*7.))*kf*min(big,1.)*.62*smoothstep(.44,.6,rag*.8+lc*.25+.05*big*kf));float pr=3.+min(R,9.+7.*rw[i].w)*(.8+.3*lc);float sw=.5+.5*sin(r*.9-g*2.2+lc*5.);fo=max(fo,smoothstep(pr,pr*.35,r)*smoothstep(1.,.2,g/16.)*min(1.,rw[i].w)*smoothstep(.36+g*.014,.52+g*.014,lc*.75+sw*.25+.1*smoothstep(1.5,0.,g)));} /* a white front running out, and the churned water where it went in */
float r=length(q-heli.xz),wk=wash*smoothstep(22.,7.,r);if(wk>0.){float rp2=sin(r*2.1-t*15.+n0*4.);c=mix(c,cC,wk*.3);fo=max(fo,smoothstep(.45,.6,wk*smoothstep(.35,1.05,rp2+.55*fb(q*2.6)))*step(2.2,r)*.75);}
float mr=length(q-mk.xy);fo=max(fo,mk.z*(smoothstep(.13,.07,abs(mr-1.25))));
if(fld.x>.5)c=mix(c,cD*.55,smoothstep(.24,.17,pt.z*.7+pt.x*.3)*.5*smoothstep(.1,.4,spd)*near); /* and darker flecks: leaves, twigs and whatever else it has picked up */
fo=clamp(fo,0.,1.);float lf2=mix(lit,.62,fld.x*.7);c=mix(c,mix(cC*1.1+.08,cF,.4+.6*lf2)*(.74+.26*lf2),fo*(.78+.22*smoothstep(.5,1.,fo)));
vec3 l=normalize(w-sp);float sc=dot(l,normalize(sd));float pool=smoothstep(.95,.972,sc)*.5+smoothstep(.968,.99,sc)*.4;pool*=exp(-length(w-sp)*.011);vec3 sun1=mix(lit0,lit1,smoothstep(.55,1.05,k));sun1=mix(sun1,vec3(.95,.97,.9),fo);c=mix(c,mix(min(c*1.1+vec3(.1,.09,.045),vec3(.97)),sun1+vec3(.09,.085,.05),nt),pool);if(nt>.5)c=mix(c,sun1+vec3(.05,.06,.07),min(.85,beam(w,1)*1.1));
float fd=length(w-fl);float frl=exp(-fd*.17)*fk;c+=vec3(1.,.16,.1)*frl*.6*(.6+.6*lit);
float sr=exp(-length(w-sh.xyz)*.028)*sh.w;c+=vec3(1.,.2,.12)*sr*(.35+.7*lit);
c+=flash*vec3(.25,.3,.36);float fk2=d*air*(1.-.26*fld.x);c=mix(fog+flash*.25,c,exp(-fk2*fk2));gl_FragColor=vec4(c,1.);}` });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; mat.extensions = { derivatives: true }; /* the flood's small ripples are worked out from one pixel to the next */
  const setSea = s => { const ws = [...s.waves]; while (ws.length < 7) ws.push({ a: 0, k: 1, w: 1, ph: 0, dx: 1, dz: 0 }); u.wa.value = ws.map(w => new T.Vector4(w.a, w.k, w.w, w.ph)); u.wb.value = ws.map(w => new T.Vector4(w.dx, w.dz, s.Q, w.g || 0)); u.wg.value = ws.map(w => new T.Vector4(w.gx || 0, w.gz || 0, w.go || 0, w.gp || 0)); u.amp.value = s.amp * .75; u.adv.value.set(s.waves[0].dx, s.waves[0].dz).multiplyScalar(s.waves[0].w / s.waves[0].k); u.cs.value = Math.min(1, .62 / s.waves.reduce((n, w) => n + w.a * w.k, 0)); /* keep foam to the crests in a big swell */ }; setSea(sea);
  // what stands in the way of the waves, for the same lee the physics works out
  const setLee = l => { for (let i = 0; i < 4; i++) { const B = l[i]; if (B) { u.bk.value[i].set(B.x, B.z, B.ux, B.uz); u.bq.value[i].set(B.a, B.b, B.k, B.far); } else u.bq.value[i].z = 0; } };
  return { m, u, setSea, setLee };
}
// Two maps of the sea round what a view looks at, 256 m across, kept for each view of its own.
// The first is the sea itself seen from above: how high the water stands at each place now, how high it has stood lately (that is what is still wet), and where it was churned white a moment ago.
// The second is whatever stands in that water: looking down, anything cut off 0.6 m above the water at that very place shows its inside if it is a hull, a leg or a wall, and that is solid;
// a rock, a low deck or someone afloat coming up through the surface shows its top. That map is then spread outwards, fading with distance (about 1 at the thing itself, a half four metres off, nothing by nine),
// so the sea knows how near it is to something, however thin, and which way that lies. Each view's maps are redrawn every other frame, and two views take turns.
const wetU = { seaH: { value: null }, seaB: { value: new T.Vector3() }, seaLv: { value: 0 }, seaOn: { value: 0 }, seaT: { value: 0 }, seaDt: { value: 0 }, seaFo: { value: new T.Vector4(.9, .96, .95, 1) } };
// Everything painted with the ordinary paint reads the first map: white where the water stands against it now, dark and wet where it has been, with threads of it still running off
const wetPatch = sh => { Object.assign(sh.uniforms, wetU);
  sh.vertexShader = 'varying vec3 vSeaW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 seaWp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nseaWp=instanceMatrix*seaWp;\n#endif\nvSeaW=(modelMatrix*seaWp).xyz;');
  sh.fragmentShader = `varying vec3 vSeaW;uniform sampler2D seaH;uniform vec3 seaB;uniform float seaLv,seaOn,seaT,seaDt;uniform vec4 seaFo;float seaHs(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}float seaNs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(seaHs(i),seaHs(i+vec2(1,0)),f.x),mix(seaHs(i+vec2(0,1)),seaHs(i+vec2(1,1)),f.x),f.y);}
` + sh.fragmentShader.replace('#include <fog_fragment>', `if(seaOn>0.){vec2 su=vec2((vSeaW.x-seaB.x)*seaB.z+.5,.5-(vSeaW.z-seaB.y)*seaB.z);if(abs(su.x-.5)<.49&&abs(su.y-.5)<.49){vec4 sh=texture2D(seaH,su);float ef=smoothstep(.49,.42,max(abs(su.x-.5),abs(su.y-.5))),up=vSeaW.y-seaLv-sh.r-sh.a*seaDt,was=seaLv+sh.g-vSeaW.y;
if(was>-.35&&up>-1.5){float wk=ef*smoothstep(-.35,.1,was),hz=vSeaW.x*.8+vSeaW.z*.6;gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(.56,.6,.66),wk);
float cl=seaHs(vec2(floor(hz*5.),3.)),run=fract(vSeaW.y*.22+seaT*(.5+cl*.6)+cl*9.);gl_FragColor.rgb+=seaOn*wk*step(.7,cl)*smoothstep(.3,0.,run)*smoothstep(0.,.5,up)*.1;
float ln=seaNs(vec2(hz*2.2+seaT*.4,vSeaW.y*2.6-seaT*.3)),fl=ef*smoothstep(.03+.27*seaFo.a,.03,up+(ln-.5)*.3*seaFo.a)*smoothstep(-.9,-.3,up);gl_FragColor.rgb=mix(gl_FragColor.rgb,seaFo.rgb*(.75+.25*ln)*seaOn,fl*.85*(.4+.6*seaFo.a));}}}
#include <fog_fragment>`); };
T.MeshToonMaterial.prototype.onBeforeCompile = wetPatch;
function seaMask(sea, R) {
  const N = 512, S = 256, H = 256, lv = { value: 0 }, mh = { value: null }, rel = { value: 0 }, col = new T.Color(), panes = new Map(), ok = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float');
  const cam = new T.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, .05, 130), camH = cam.clone(); cam.rotation.x = camH.rotation.x = -Math.PI / 2; cam.layers.set(1);
  const mat = new T.ShaderMaterial({ uniforms: { lv, mh, rel }, side: T.DoubleSide, vertexShader: `varying float wy;void main(){\n#include <begin_vertex>\nvec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nwp=modelMatrix*wp;wy=wp.y;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `uniform float lv,rel;uniform sampler2D mh;varying float wy;void main(){float y=wy-lv-rel*texture2D(mh,gl_FragCoord.xy/${N}.).r;if(y>.6)discard;float s=gl_FrontFacing?0.:1.;gl_FragColor=vec4(s,max(s,step(-.15,y)),0.,1.);}` });
  // the sea's own surface, drawn for its height, with what it remembers
  const hu = { ...sea.u, hp: { value: null }, hs: { value: new T.Vector4() }, hd: { value: new T.Vector2() } }, hm = new T.Mesh(sea.m.geometry, new T.ShaderMaterial({ uniforms: hu, vertexShader: sea.m.material.vertexShader,
    fragmentShader: `uniform sampler2D hp,mk1;uniform vec4 hs;uniform vec2 hd;uniform vec3 mb,fld;uniform float lv;varying vec3 w;varying vec2 vel;varying float vyv;void main(){vec2 uv=gl_FragCoord.xy/${H}.;float h=w.y-lv;vec2 pu=uv+hs.xy,vd=vel;vec4 pr=vec4(h,h,0.,1.);
vec2 mu=vec2((w.x-mb.x)*mb.z+.5,.5-(w.z-mb.y)*mb.z);float src=0.;if(hs.w>0.&&abs(mu.x-.5)<.485&&abs(mu.y-.5)<.485){float M=texture2D(mk1,mu).r,e=.006;vec2 g=vec2(texture2D(mk1,mu+vec2(e,0.)).r-texture2D(mk1,mu-vec2(e,0.)).r,texture2D(mk1,mu-vec2(0.,e)).r-texture2D(mk1,mu+vec2(0.,e)).r);float gl=length(g),push=gl>.003?dot(vel,g/gl):0.;if(fld.x>.5){if(gl>.003){vec2 gn=g/gl;src=smoothstep(.88,.98,M)*clamp((length(vel-gn*push)-.5)*.4,0.,.6)*smoothstep(-.3,.2,push);vd-=gn*max(push,0.)*smoothstep(.45,.95,M);} /* white is made where the water runs fast past a corner or along a wall, and trails away from there */}else src=smoothstep(.8,.99,M)*clamp(.2+push*.45,0.,.85);}
if(fld.x>.5)pu+=vec2(-vd.x,vd.y)*hd.y*${(1 / .16 / S).toFixed(6)}; /* where this water was a moment ago */ if(hs.w>0.&&pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.)pr=texture2D(hp,pu);
gl_FragColor=vec4(h,max(h,pr.g-hd.x),max(src,pr.b-hd.y),vyv);}` })), hsc = new T.Scene(); hm.frustumCulled = false; hsc.add(hm);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), dir = { value: new T.Vector2() }, src = { value: null }; quad.frustumCulled = false; qs.add(quad);
  const blurM = quad.material = new T.ShaderMaterial({ uniforms: { m: src, d: dir }, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `uniform sampler2D m;uniform vec2 d;varying vec2 v;void main(){float s=0.;for(int i=-8;i<=8;i++){float f=float(i);vec4 c=texture2D(m,v+d*f);s=max(s,min(1.,max(c.r,c.g)*3.)*exp(-f*f*.04));}gl_FragColor=vec4(s,0.,0.,1.);}` });
  const see = new T.MeshBasicMaterial({ depthTest: false, depthWrite: false, fog: false });
  const make = () => ({ rt: new T.WebGLRenderTarget(N, N), b1: new T.WebGLRenderTarget(N / 2, N / 2, { depthBuffer: false }), b2: new T.WebGLRenderTarget(N / 2, N / 2, { depthBuffer: false }), h: ok ? [0, 1].map(() => new T.WebGLRenderTarget(H, H, { type: T.HalfFloatType })) : null, i: 0, cx: 0, cz: 0, t: 0, ok: false, flip: panes.size % 2 === 1, cur: null });
  // key: whose view, x z: the middle of the maps, level: where the water lies, now: the time, bright: 1 by day, less at night, spare: true when every other frame will do
  const render = (R, scene, key, x, z, level, now, bright, spare) => { let st = panes.get(key); if (!st) panes.set(key, st = make()); const u = sea.u;
    if (!(spare && st.ok && (st.flip = !st.flip))) { const was = R.getRenderTarget(), nu = R.shadowMap.needsUpdate, al = R.getClearAlpha(), nx = Math.round(x), nz = Math.round(z), dt = st.ok ? Math.min(.25, Math.max(0, now - st.t)) : 0, far = Math.abs(nx - st.cx) > 120 || Math.abs(nz - st.cz) > 120;
      R.getClearColor(col); R.shadowMap.needsUpdate = false; /* or the shadows would be drawn of these few things only */ R.setClearColor(0x000000, 1);
      u.mk1.value = st.b2.texture; u.mb.value.set(st.cx, st.cz, 1 / S); u.mkOn.value = st.ok ? 1 : 0; // the sea as it was drawn last time, to climb what stood in it then
      if (ok) { const a = st.h[st.i ^= 1]; hu.hp.value = st.h[st.i ^ 1].texture; hu.hs.value.set((nx - st.cx) / S, -(nz - st.cz) / S, 0, st.ok && !far ? 1 : 0); hu.hd.value.set(.3 * dt, .16 * dt); camH.position.set(nx, level + 60, nz); camH.updateMatrixWorld(); R.setRenderTarget(a); R.clear(); R.render(hsc, camH); st.cur = a; mh.value = a.texture; rel.value = 0; }
      cam.position.set(nx, level + 60, nz); cam.updateMatrixWorld(); lv.value = level; scene.overrideMaterial = mat; R.setRenderTarget(st.rt); R.clear(); R.render(scene, cam); scene.overrideMaterial = null;
      quad.material = blurM; src.value = st.rt.texture; dir.value.set(1 / (N / 2), 0); R.setRenderTarget(st.b1); R.render(qs, qc); src.value = st.b1.texture; dir.value.set(0, 1 / (N / 2)); R.setRenderTarget(st.b2); R.render(qs, qc);
      R.setRenderTarget(was); R.setClearColor(col, al); R.shadowMap.needsUpdate = nu; st.cx = nx; st.cz = nz; st.t = now; st.ok = true; }
    u.mk0.value = st.rt.texture; u.mk1.value = st.b2.texture; u.mb.value.set(st.cx, st.cz, 1 / S); u.mkOn.value = 1; u.hh.value = st.cur ? st.cur.texture : null; u.hOn.value = st.cur ? 1 : 0;
    wetU.seaH.value = st.cur ? st.cur.texture : null; wetU.seaB.value.copy(u.mb.value); wetU.seaLv.value = level; wetU.seaOn.value = st.cur ? bright : 0; wetU.seaT.value = now; wetU.seaDt.value = Math.min(.1, Math.max(0, now - st.t)); return st; };
  const show = (R, st, what) => { see.map = what === 2 ? st.cur.texture : st.b2.texture; quad.material = see; R.render(qs, qc); }; // for looking at a map itself
  // marks everything solid in a model as standing in the water
  const wet = g => { g.traverse(o => { const m = o.material; if (o.isMesh && m && !o.userData.dry && !(Array.isArray(m) ? m[0] : m).transparent) o.layers.enable(1); }); return g; };
  // stand-ins for the small things afloat, seen by the second map only: people, rafts, loose boxes and wreckage
  const small = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial(), 64); small.layers.set(1); small.frustumCulled = false; small.count = 0;
  return { render, show, wet, small, off: () => { wetU.seaOn.value = 0; } };
}
// Ash drifting down and embers carried up, wrapped round whichever camera is drawing
function ash(n = 1100) {
  const p = new Float32Array(n * 3), e = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random() * 22, Math.random() * 14, Math.random() * 22], i * 3); e[i] = Math.random(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1)); const u = { t: { value: 0 }, k: { value: 600 }, amt: { value: 0 }, hot: { value: 0 }, lit: { value: 0 }, v: { value: V(.6, -.55, .4) } };
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute float e;uniform float t,k,amt,hot;uniform vec3 v;varying float a;varying float h;varying float s;void main(){float r=fract(e*57.3);h=step(r,hot);vec3 b=vec3(22.,14.,22.),q=v*(.6+.8*fract(e*13.7));q.y=mix(q.y,1.5+r*8.,h);vec3 w=vec3(sin(t*(.7+e)+e*40.),sin(t*.9+e*70.)*.4,cos(t*(.6+e)+e*90.))*.45;vec3 p=mod(position+q*t-cameraPosition,b)-b*.5+cameraPosition+w;vec4 m=viewMatrix*vec4(p,1.);s=sin(t*(3.+4.*e)+e*50.);a=step(fract(e*91.1),amt)*smoothstep(1.2,2.6,-m.z)*smoothstep(10.5,7.,-m.z);gl_PointSize=a>0.?clamp((h>.5?.022:.016+.026*fract(e*29.))*k/-m.z,1.,9.):0.;gl_Position=projectionMatrix*m;}`, fragmentShader: `varying float a;varying float h;varying float s;uniform float lit;void main(){vec2 q=gl_PointCoord-.5;float w=s*2.;q=mat2(cos(w),-sin(w),sin(w),cos(w))*q;q.y/=.3+.4*abs(s);if(length(q)>.5||a<.01)discard;gl_FragColor=mix(vec4(vec3(.4,.39,.38)+vec3(.45,.17,.04)*lit,a*.8),vec4(1.,.5+.2*s,.12,a*(.75+.25*s)),h);}` })); m.frustumCulled = false; m.renderOrder = 6; return { m, u };
}
// The sky is one triangle that covers the screen: each pixel works out which way it looks and paints what is there. A deck of high overcast, ragged low cloud driven under it by the wind and lit from the side the sun or moon is on, rain hanging under the thickest of it, haze into the horizon; by night the moon, its halo and the stars in the gaps
function skyDome() {
  const u = { t: { value: 0 }, flash: { value: 0 }, fog: { value: tint('fog') }, top: { value: tint('zenith') }, nt: dark, murk, sunD: { value: V(-.5, .756, .42).normalize() }, bolt: { value: V(.3, .5, -.8).normalize() }, city: { value: 0 } }; time(...last); /* a sky made after the hour was set still gets that hour's colours */
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new T.Mesh(g, new T.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: u, vertexShader: `varying vec3 p;void main(){vec2 n=position.xy;p=vec3((n.x+projectionMatrix[2][0])/projectionMatrix[0][0],(n.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.)*mat3(viewMatrix);gl_Position=vec4(n,1.,1.);}`,
    fragmentShader: `uniform float t,flash,nt,murk,city;uniform vec3 fog,top,sunD,bolt;varying vec3 p;${NOISE}
float f5(vec2 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(q);q=q*2.03+vec2(17.3,9.1);a*=.5;}return s*1.032;}
void main(){vec3 d=normalize(p);float h=max(d.y,0.),sd=max(dot(d,sunD),0.);vec2 q=d.xz/(h+.13),w=t*vec2(.011,.019)*(1.+murk*1.6),L=normalize(sunD.xz);
float hi=fb(q*.33+w*.35+2.7); /* the high deck: broad and slow */
vec2 qs=q*.62+w+(hi-.5)*1.1;float lo=f5(qs)+(ns(qs*8.7+w*2.)-.5)*.07,th=mix(.5,.33,murk)-(hi-.5)*.34,dn=smoothstep(th,th+.085,lo),dl=smoothstep(th-.02,th+.2,fb(qs+L*.2)*1.04),tk=smoothstep(th+.03,th+.34,lo); /* low cloud in masses, thickest under the thick of the deck and torn at its edges; how much of it stands between here and the light; how deep it is here */
float lit=(1.-.62*tk)*(.5+.5*exp(-dl*2.4))+.3*clamp(dn-dl,0.,1.),far=exp(-h*7.5); /* seen from below, cloud is bright where it is thin and where it faces the light, and dark under its bulk */
vec3 sky,cl,cb;
if(nt<.5){vec3 pale=fog*1.12+.05;sky=mix(pale,mix(top*1.5,fog,.34),smoothstep(.0,.75,h))*(.7+.62*hi*hi*1.6)*(1.-.2*murk);sky+=mix(vec3(1.,.93,.78),vec3(.8,.86,.9),murk)*(pow(sd,4.)*.1+pow(sd,24.)*.16)*(1.-.6*murk)*(1.5-1.2*hi)*(1.-.7*dn); /* the sun is a bright patch in the overcast, never a disc */
sky=mix(sky,(pale*.6+.03)*(.72+.56*hi),murk*.8); /* in a storm the deck closes over: no blue left, only lighter and darker grey */ cl=mix(pale*1.08,vec3(.86,.9,.91),.45)*(1.-.42*murk);cb=mix(top*1.15,vec3(.15,.19,.26),.55)*(1.-.5*murk);cl+=vec3(.3,.27,.19)*pow(sd,6.)*(1.-.85*murk);}
else{sky=mix(fog*1.25,top,smoothstep(.0,.6,h))*(.8+.5*hi);cl=vec3(.052,.068,.092)*(1.-.4*murk)+vec3(.12,.145,.18)*pow(sd,4.)*(1.-.6*murk);cb=vec3(.004,.007,.012);
float gap=(1.-dn)*(1.-murk*.8)*smoothstep(.72,.4,hi);
vec2 sq=d.xz/(h+.35)*30.,si=floor(sq);float sh=hs(si),r=length(fract(sq)-.2-.6*vec2(hs(si+3.1),hs(si+7.7)));sky+=vec3(.8,.86,1.)*smoothstep(.84,1.,sh)*(1.-smoothstep(.0,.035+.07*hs(si+1.3),r))*smoothstep(.03,.25,h)*(.6+.4*sin(t*2.7+sh*90.))*gap; /* stars of several sizes, each in its own place in its cell, only where the cloud is open */
float ma=acos(min(dot(d,sunD),1.));sky+=vec3(.16,.2,.27)*(exp(-ma*5.)*.5+exp(-ma*22.)*.8)*(1.-murk*.7);sky=mix(sky,vec3(.74,.78,.8)*(.86+.2*ns(d.xy*60.+d.z*31.))*(1.-smoothstep(.02,.048,ma)*.25),(1.-smoothstep(.046,.05,ma))*(1.-murk*.85)*(1.-dn*.93)); /* the moon stands where its light comes from, with a little of its face showing */
cl+=vec3(.2,.24,.3)*exp(-ma*9.)*(1.-murk*.6);}
vec3 c=mix(sky,mix(cb,cl,lit),dn*mix(.93,.99,murk));
c+=vec3(1.,.95,.84)*(1.-nt)*pow(sd,10.)*dn*(1.-dn)*1.1*(1.-.5*murk); /* a bright rim where thin cloud crosses the sun */
float az=atan(d.z,d.x),veil=smoothstep(.5,.85,ns(vec2(az*5.+h*2.2,3.7)+w*.3))*smoothstep(.34,.04,h)*smoothstep(.0,.03,h)*murk;c=mix(c,mix(fog*.62,fog*.3,nt),veil*.55); /* rain falling out of the far cloud, slanted by the wind */
c+=vec3(1.,.55,.24)*city*dn*exp(-h*2.2)*.05*(.9+.2*hi); /* a town under the cloud lights it from below */
c+=flash*vec3(.5,.56,.66)*(.12+.9*exp(-distance(d,bolt)*2.4))*(.35+dn+.4*hi); /* lightning lights the cloud it is in more than the rest */
c=mix(c,fog,far)+vec3(1.,.5,.2)*city*exp(-h*5.)*.1;gl_FragColor=vec4(c,1.);}` })); m.frustumCulled = false; m.renderOrder = -10; return { m, u };
}
function rain(n = 5600) {
  const p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 44, y = Math.random() * 30, z = Math.random() * 44; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1)); const u = { t: { value: 0 }, v: { value: V(6, -26, 4) }, nt: dark, ...beams, k: { value: 1 }, l: { value: .034 } };
  const m = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute float e;uniform float t,k,l,nt;uniform vec3 v;varying float a;${BEAM}void main(){vec3 s=vec3(44.,30.,44.);vec3 p=mod(position+v*t-cameraPosition,s)-s*.5+cameraPosition+v*e*l;vec4 m=viewMatrix*vec4(p,1.);a=k*smoothstep(1.,5.,-m.z)*smoothstep(24.,12.,-m.z);vec2 g=normalize(v.xz+.001);a*=.62+.38*sin(dot(p.xz,g)*.24-t*length(v.xz)*.24+sin(p.x*.13)*1.5);if(nt>.5)a*=.16+2.6*beam(p,0);gl_Position=projectionMatrix*m;}`, fragmentShader: `varying float a;uniform float nt;void main(){gl_FragColor=vec4(vec3(.86,.96,.97)*(1.-.45*nt),a*(.42-.17*nt));}` })); m.frustumCulled = false; return { m, u, level(w) { g.setDrawRange(0, 2 * Math.round(n * [.16, .5, 1][w])); u.k.value = [.7, 1, 1.15][w]; u.l.value = [.028, .036, .046][w]; } };
}
// Water thrown through the air, for a hose, a cannon or what pours off a deck: each piece is a stretched bead, but it is drawn as water, not as a ball.
// A fresh piece is glassy: you see through its middle and its edges catch the light, with the surface ragged, so pieces that overlap read as one stream.
// brk (0 to 1) is how far it has broken up: an old piece is a soft cloud of spray, thick in the middle and gone at the edge, torn by the air.
function water(n, tint = 0xd4f3fb, slim = false) {
  const g = new T.SphereGeometry(1, slim ? 8 : 10, slim ? 5 : 7), brk = new T.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('brk', brk);
  const u = { ...T.UniformsUtils.clone(T.UniformsLib.fog), tint: { value: new T.Color(tint) }, t: { value: 0 }, nt: dark };
  const m = new T.InstancedMesh(g, new T.ShaderMaterial({ uniforms: u, fog: true, transparent: true, depthWrite: false,
    vertexShader: `attribute float brk;varying vec3 vN;varying vec3 vW;varying float vB;varying vec3 vC;varying vec3 vL;
#include <fog_pars_vertex>
void main(){mat3 im=mat3(instanceMatrix);vec3 sc=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));vN=normalize(mat3(modelMatrix)*(im*(normal/sc)));vL=position;vB=brk;vC=vec3(1.);
#ifdef USE_INSTANCING_COLOR
vC=instanceColor;
#endif
vec4 W=modelMatrix*instanceMatrix*vec4(position,1.);vW=W.xyz;vec4 mvPosition=viewMatrix*W;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform vec3 tint;uniform float t,nt;varying vec3 vN;varying vec3 vW;varying float vB;varying vec3 vC;varying vec3 vL;
#include <fog_pars_fragment>
float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(cameraPosition-vW);float f=1.-abs(dot(normalize(vN),v)),n=n2(vec2(vW.x+vW.z,vW.y)*5.+vec2(0.,t*4.))*.6+n2(vec2(vW.x-vW.z,vW.y)*11.-vec2(t*3.,0.))*.4;
float glass=mix(.34,.95,smoothstep(.25,.95,f+(n-.5)*.5)),hl=smoothstep(.62,.8,n+vN.y*.35)*.5,cloud=(1.-f)*(1.-f)*.55*smoothstep(.1,.5,n+.25*(1.-f));
float a=mix(glass,cloud,vB);if(a<.02)discard;vec3 c=tint*vC*mix(.74+.3*f+hl,.9+.2*n,vB);c*=mix(1.,.62,nt);gl_FragColor=vec4(min(c,vec3(1.)),a);
#include <fog_fragment>
}` }), n);
  m.frustumCulled = false; m.renderOrder = 5; m.count = 0; return { m, brk, u };
}
// Round cartoon puffs: spray, splashes, smoke, sparks
// The rope the crew slide down. It is thick and heavy: kicked out of the door it falls ahead of whoever follows it, hangs taut above their hands under their weight and loose below them,
// lies where it lands on a deck or the water, swings with the helicopter and leans in the wind, and is hauled back in once they are down.
// Only for the eye: each screen works out its own, and nothing in the rescue reads it.
class SlideRopes {
  constructor(scene, n = 5) {
    this.N = 16; this.ropes = Array.from({ length: n }, () => ({ on: false, len: 0, full: 0, age: 0, rest: 0, floor: -99, P: Array.from({ length: 16 }, () => ({ x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0 })) }));
    this.m = new T.InstancedMesh(rod(.03, 1, .03, 6), toon(0x7a8448), n * 15); this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m); this.a = V(); this.b = V(); this.c = V(); this.q = new T.Quaternion(); this.M = new T.Matrix4(); this.s = V(1, 1, 1); this.W = {}; this.up = V(0, 1, 0);
  }
  update(sim, dt) {
    const N = this.N, h = sim.heli, A = this.a, Hd = this.b, w = sim.wind; let used = 0; dt = Math.min(dt, .05);
    this.ropes.forEach((o, n) => {
      const d = sim.swimmers[n], r = d && d.own.rope, sliding = !!r && !!d.seat && d.mode === 'out', P = o.P; if (!d) { o.on = false; return; } const sill = sim.C.sills[d.bay]; h.point(this.c.set(2.75, sill.y + 1.2, sill.z), A);
      if (sliding && (!o.on || o.rest > 0)) { o.on = true; o.full = r.n + 2.4; o.len = .5; o.age = 0; o.rest = 0; for (const q of P) { q.x = q.px = A.x; q.y = q.py = A.y; q.z = q.pz = A.z; } }
      if (!o.on) return; o.age += dt;
      if (sliding) { o.len = Math.min(o.full, o.len + (7 + 9.8 * o.age) * dt); h.point(this.c.copy(d.seat), Hd); o.floor = Hd.y - 1.02; const L = d.p.aL, Rr = d.p.aR; Hd.set((L.x + Rr.x) / 2, (L.y + Rr.y) / 2, (L.z + Rr.z) / 2); }
      else { o.rest += dt; if (o.rest > 1.3) o.len -= 7 * dt; if (o.len < .5) { o.on = false; return; } } // left hanging a moment, then hauled back to its coil by the door
      const steps = dt > .012 ? 2 : 1, H = dt / steps, sp = o.len / (N - 1), hx = Hd.x - A.x, hy = Hd.y - A.y, hz = Hd.z - A.z, hl = Math.hypot(hx, hy, hz) || 1, taut = sliding ? Math.min(N - 1, Math.floor(hl / sp)) : 0;
      for (let st = 0; st < steps; st++) {
        for (let i = 1; i < N; i++) { const q = P[i], vx = (q.x - q.px) * .997, vy = (q.y - q.py) * .997, vz = (q.z - q.pz) * .997; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += vx + (w.x * H - vx) * .04 * H * 60 * .1; q.y += vy - 9.81 * H * H; q.z += vz + (w.z * H - vz) * .04 * H * 60 * .1; }
        P[0].x = A.x; P[0].y = A.y; P[0].z = A.z; for (let i = 1; i <= taut; i++) { const q = P[i], f = i * sp / hl; q.x = A.x + hx * f; q.y = A.y + hy * f; q.z = A.z + hz * f; } /* their weight draws it straight from the door to their hands */
        for (let it = 0; it < 8; it++) for (let i = Math.max(1, taut + 1); i < N; i++) { const a = P[i - 1], b = P[i], X = b.x - a.x, Y = b.y - a.y, Z = b.z - a.z, l = Math.hypot(X, Y, Z) || .001; if (l <= sp) continue; const c = (l - sp) / l, fa = i - 1 <= taut ? 0 : .5, fb = 1 - fa; a.x += X * c * fa; a.y += Y * c * fa; a.z += Z * c * fa; b.x -= X * c * fb; b.y -= Y * c * fb; b.z -= Z * c * fb; }
        for (let i = taut + 1; i < N; i++) { const q = P[i], f = Math.max(o.floor, sim.sea.at(q.x, q.z, sim.t, this.W).h) + .03; if (q.y < f) { q.y = f; q.py = Math.min(q.py, f); q.px += (q.x - q.px) * .35; q.pz += (q.z - q.pz) * .35; } } // what has landed lies there, and drags
      }
      for (let i = 1; i < N; i++) { const a = P[i - 1], b = P[i]; this.c.set(b.x - a.x, b.y - a.y, b.z - a.z); const l = this.c.length(); if (l < .01) continue; this.q.setFromUnitVectors(this.up, this.c.divideScalar(l)); this.s.set(1, l * 1.02, 1); this.c.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); this.m.setMatrixAt(used++, this.M.compose(this.c, this.q, this.s)); }
    });
    this.m.count = used; if (used) this.m.instanceMatrix.needsUpdate = true;
  }
}
class Puffs {
  constructor(n = 700, cap = 260) {
    this.n = n; this.i = 0; this.l = Array.from({ length: n }, () => ({ a: 0 })); this.e = new Float32Array(n); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n); this.vv = new Float32Array(n * 3);
    const g = this.geo = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('c', new T.BufferAttribute(this.c, 4)); g.setAttribute('s', new T.BufferAttribute(this.s, 1)); g.setAttribute('e', new T.BufferAttribute(this.e, 1)); g.setAttribute('vv', new T.BufferAttribute(this.vv, 3)); this.u = { k: { value: 600 }, nt: dark, ...beams };
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `attribute vec4 c;attribute float s,e;attribute vec3 vv;uniform float k,nt;varying vec4 v;varying float w;varying vec3 st;${BEAM}void main(){v=c;w=e;if(nt>.5)v.rgb*=max(.13+1.5*beam(position,0),smoothstep(.2,.42,c.r-c.b));/* spray is only as bright as the lamp on it, embers and flares make their own light */vec4 m=modelViewMatrix*vec4(position,1.);float ps=s*k/max(.5,-m.z);st=vec3(0.,1.,1.);if(e<0.){/* a drop of water: drawn out along its flight, as the eye sees anything that fast */vec3 vw=(modelViewMatrix*vec4(vv,0.)).xyz;float sl=length(vw.xy),l=sl*.045*k/max(.5,-m.z);ps=max(ps,1.6);float tot=ps+min(l,ps*8.);st=vec3(sl>1e-4?vw.xy/sl:vec2(0.,1.),ps/tot);ps=tot;}gl_PointSize=min(ps,${cap.toFixed(1)});gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec4 v;varying float w;varying vec3 st;uniform float nt;float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=gl_PointCoord-.5;if(w<0.){q.y=-q.y;float al=dot(q,st.xy),ac=q.x*st.y-q.y*st.x,hw=.5*st.z,dd=length(vec2(max(abs(al)-(.5-hw),0.),ac));if(dd>hw)discard;float co=1.-dd/hw;gl_FragColor=vec4(v.rgb*(.78+.22*co)*mix(1.,.5,nt),v.a*smoothstep(0.,.5,co)*(.5+.5*co)*mix(1.,.55,smoothstep(.5,.12,st.z)));return;}float r=length(q);if(r>.5)discard;if(w>0.){vec2 g=q*5.+w*37.;float m=n(g)*.6+n(g*2.3)*.4,a=smoothstep(.5,.06,r+(m-.5)*.34);gl_FragColor=vec4(v.rgb*(.72+.56*m)*mix(1.,.5,nt),v.a*a);return;}float sh=step(.12,q.y+q.x*.4)*step(.3,r+.12);float hot=step(.35,v.r-v.b);gl_FragColor=vec4(v.rgb*(1.-sh*.13)*mix(1.,mix(.42,.9,hot),nt),v.a);}` })); this.m.frustumCulled = false; this.m.renderOrder = 6;
  }
  add(x, y, z, vx, vy, vz, size, life, col, o = {}) { const q = this.l[this.i = (this.i + 1) % this.n]; Object.assign(q, { x, y, z, vx, vy, vz, size, life, a: life, r: (col >> 16 & 255) / 255, g: (col >> 8 & 255) / 255, b: (col & 255) / 255, soft: o.grow > 1.4, drop: false, seed: .1 + Math.random(), grav: 9, drag: .6, grow: 0, op: .92 }, o); }
  splash(x, y, z, s, col = 0xf0fffa) { const n = Math.min(14, 2 + s * 4 | 0); for (let i = 0; i < n; i++) { const an = Math.random() * 6.28, v = (.6 + Math.random()) * (1 + s * .9); this.add(x, y, z, Math.cos(an) * v, 1.5 + Math.random() * (2 + s * 1.8), Math.sin(an) * v, .06 + Math.random() * .12 * (1 + s * .3), .5 + Math.random() * .5, col, { drop: true, drag: .3 }); } }
  step(dt, wind) {
    for (let i = 0; i < this.n; i++) { const q = this.l[i]; if (q.a <= 0) { this.s[i] = 0; continue; } q.a -= dt; q.vy -= q.grav * dt; const d = 1 - Math.exp(-q.drag * dt); q.vx += (wind.x * .6 - q.vx) * d; q.vy -= q.vy * d; q.vz += (wind.z * .6 - q.vz) * d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const k = Math.max(0, q.a / q.life);
      this.p[i * 3] = q.x; this.p[i * 3 + 1] = q.y; this.p[i * 3 + 2] = q.z; this.c[i * 4] = q.r; this.c[i * 4 + 1] = q.g; this.c[i * 4 + 2] = q.b; this.c[i * 4 + 3] = q.op * Math.min(1, k * 2.2); this.s[i] = q.size * (1 + q.grow * (1 - k)); this.e[i] = q.drop ? -1 : q.soft ? q.seed : 0; this.vv[i * 3] = q.vx; this.vv[i * 3 + 1] = q.vy; this.vv[i * 3 + 2] = q.vz; }
    for (const k in this.geo.attributes) this.geo.attributes[k].needsUpdate = true;
  }
}
function glow(col, size) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.045, '#fff'); g.addColorStop(.1, col); g.addColorStop(.2, col + '70'); g.addColorStop(.36, col + '2e'); g.addColorStop(.6, col + '10'); g.addColorStop(1, col + '00'); /* a small hot point with a soft bloom, no hard edge */ x.fillStyle = g; x.fillRect(0, 0, 128, 128); const m = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.scale.setScalar(size); m.renderOrder = 7; return m; }
// A shaft of light in haze: brightest down its middle, fading out along its length and to nothing at its edges
function shaft(r0, r1, len, col = 0xfff3cf, k = .2) {
  const m = new T.Mesh(new T.CylinderGeometry(r0, r1, len, 24, 8, true).translate(0, -len / 2, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { o: { value: k }, c: { value: new T.Color(col) }, len: { value: len } },
    vertexShader: 'varying vec3 n,v;varying float l;uniform float len;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;l=-position.y/len;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float o;uniform vec3 c;varying vec3 n,v;varying float l;void main(){float f=abs(dot(normalize(n),normalize(v)));f=f*f*(3.-2.*f);float a=o*f*f*exp(-l*2.6)*(1.-smoothstep(.7,1.,l))*smoothstep(.0,.03,l)*smoothstep(2.,9.,length(v));gl_FragColor=vec4(c,a);}' })); m.renderOrder = 5; m.frustumCulled = false; return m;
}
globalThis.Art = { SlideRopes, seaMask, wetPatch, water, shaft, lite, BEAM, beams, shone, ash, air, dark, Figure, helicopter, wreck, junk, ocean, skyDome, rain, Puffs, glow, mesh, rod, rbox, toon, textPlane, lineMat, steps, time, muddy, LOOK, PAL, FOG, V };
})();
