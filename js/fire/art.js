// The fire rescue's models: the building and its street, flames, smoke, the ladder truck, hoses and tools.
(function () {
const T = THREE, { mesh, rod, rbox, toon, steps, textPlane, glow, lineMat, LOOK, V } = Art, { F, FLOORS, X0, X1, Z0, Z1, NX, NZ, PER, TOP, SILL, HEAD, EDGE, FLIGHT, WT, TRUCK, AMB, HYDRANT, INLET, RACK, OUTLETS, PIPE } = Fire;
const M4 = new T.Matrix4(), Q1 = new T.Quaternion(), P1 = V(), P2 = V(), S1 = V(), YU = V(0, 1, 0), C1 = new T.Color(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const suit = (coat, hat) => ({ suit: coat, leg: coat, skin: 0xf0b48a, glove: 0x20242c, boot: 0x20242c, fire: 1, hat });
Object.assign(LOOK, {
  fire1: suit(0xd9a441, 0xffd21f), fire2: { ...suit(0xc98a35, 0xe0312b), skin: 0x8d5a3a }, fire3: { ...suit(0xb99a66, 0xf4f6f4), skin: 0xf6c6a2 }, fire4: { ...suit(0x8a7a5c, 0x3f7fe0), skin: 0xb97a50 },
  nan: { suit: 0xb58ad6, leg: 0x6b5a8a, skin: 0xf6c6a2, glove: 0xf6c6a2, boot: 0xe25fa0, head: 'medic' }, student: { suit: 0x2f9e52, leg: 0x33507d, skin: 0x7a4a2e, glove: 0x7a4a2e, boot: 0xf4f6f4, head: 'bosun' }, teacher: { suit: 0xe25fa0, leg: 0x3a4660, skin: 0xb97a50, glove: 0xb97a50, boot: 0x222831, head: 'mate' },
  plumber: { suit: 0x3f7fe0, leg: 0x3f7fe0, skin: 0x8d5a3a, glove: 0x8d5a3a, boot: 0x7d4520, head: 'deckhand' }, nurse: { suit: 0x7fd6cf, leg: 0x7fd6cf, skin: 0xe0a37c, glove: 0xe0a37c, boot: 0xffffff, head: 'mate' }, neighbour: { suit: 0xf2e6c8, leg: 0x5b6470, skin: 0xf0b48a, glove: 0xf0b48a, boot: 0x7d4520, head: 'purser' },
  gardener: { suit: 0x9a6a3c, leg: 0x2f6a3a, skin: 0xe0a37c, glove: 0xe0a37c, boot: 0x2f6a3a, head: 'stoker' }, baker: { suit: 0xfafafa, leg: 0x50586a, skin: 0xf0b48a, glove: 0xf0b48a, boot: 0x222831, head: 'cook' }
});

// ---------- Surfaces ----------
// Everything built in goes into plain meshes with a colour and a kind for each face. One shader draws the brick, boards and paper,
// and reads the fire's own map so walls glow, blacken and shine wet where it really is burning.
const KIND = { plain: 0, brick: 1, wood: 2, stone: 3, carpet: 4, ceiling: 5, fabric: 6, lit: 7, road: 8, leaf: 9 };
class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
  quad(a, b, c, d, n, col, kind = 0, inn = 0) { const s = this.p.length / 3; for (const v of [a, b, c, d]) { this.p.push(...v); this.n.push(...n); C1.setHex(col); this.c.push(C1.r, C1.g, C1.b); this.k.push(kind, inn); } this.i.push(s, s + 1, s + 2, s, s + 2, s + 3); }
  // f(normal axis 0-2, sign) gives [colour, kind, indoors], or null for no face
  box(x0, x1, y0, y1, z0, z1, f) {
    const g = typeof f === 'function' ? f : () => f, put = (ax, s, ...v) => { const r = g(ax, s); if (r) this.quad(...v, ax === 0 ? [s, 0, 0] : ax === 1 ? [0, s, 0] : [0, 0, s], ...r); };
    put(0, 1, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); put(0, -1, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); put(1, 1, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); put(1, -1, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); put(2, 1, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); put(2, -1, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('kd', new T.Float32BufferAttribute(this.k, 2)); g.setIndex(this.i); return g; }
}
const stateTex = () => { const t = new T.DataTexture(new Uint8Array(NX * NZ * FLOORS * 4), NX, NZ * FLOORS, T.RGBAFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
const U = { cells: { value: stateTex() }, rooms: { value: stateTex() }, tm: { value: 0 }, nt: { value: 0 } };
const wall = new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
wall.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kd;varying vec2 vK;varying vec3 vW;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kd;vW=(modelMatrix*vec4(position,1.)).xyz;vO=normalize(mat3(modelMatrix)*normal);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D cells,rooms;uniform float tm,nt;varying vec2 vK;varying vec3 vW;varying vec3 vO;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec4 look(sampler2D t,vec3 p){float k=clamp(floor((p.y+.25)/${F.toFixed(1)}),0.,${FLOORS - 1}.);vec2 g=vec2(clamp(p.x-(${X0.toFixed(1)}),.5,${NX}.-.5),clamp(p.z-(${Z0.toFixed(1)}),.5,${NZ}.-.5));return texture2D(t,vec2(g.x/${NX}.,(k*${NZ}.+g.y)/${NX && NZ * FLOORS}.));}
vec3 ember=vec3(0.);`)
    .replace('#include <color_fragment>', `#include <color_fragment>
{ float kd=floor(vK.x+.5);vec3 o=normalize(vO);bool side=abs(o.y)<.5;float u=abs(o.x)>.5?vW.z:vW.x;float y=vW.y;vec3 c=diffuseColor.rgb;
 if(kd==1.){vec2 b=vec2(u/.62,y/.27);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float m=step(.06,f.x)*step(.12,f.y);float r=h21(floor(b));c*=mix(.82,1.,m)*(r>.86?.88:r<.1?1.1:1.);}
 else if(kd==2.){vec2 b=vec2(vW.x*.55+floor(vW.z/.32)*.37,vW.z/.32);c*=mix(.8,1.,step(.07,fract(b.y))*step(.02,fract(b.x)))*(.93+.14*h21(floor(b)));}
 else if(kd==3.){vec2 b=vW.xz/1.6;c*=mix(.9,1.,step(.025,fract(b.x))*step(.025,fract(b.y)));}
 else if(kd==4.){float e=abs(vW.z);c*=e>1.08&&e<1.2?1.35:1.;}
 else if(kd==0.&&side&&vK.y>.5){float f=mod(y+.001,${F.toFixed(1)});c*=f<.16?.72:f<.95?.86:f<1.?.7:1.;}
 else if(kd==8.){c*=.96+.08*step(.5,n21(vW.xz*.7));}
 else if(kd==9.){c*=.84+.32*step(.5,n21(vW.xz*2.3+vW.y));}
 if(kd==7.){float on=step(.52,h21(floor(vec2(u/1.3,y/1.5))+floor(vW.zx/9.)));ember+=c*nt*on*.95;c*=mix(1.,.35,nt);}
 bool home=vW.x>${(X0 - .4).toFixed(1)}&&vW.x<${(X1 + .4).toFixed(1)}&&vW.z>${(Z0 - .4).toFixed(1)}&&vW.z<${(Z1 + .4).toFixed(1)}&&y<${(TOP + .1).toFixed(1)}&&kd!=8.;
 if(home){ if(vK.y>.5){vec3 q=vW+o*vec3(.45,.0,.45);if(o.y<-.5)q.y-=.4;if(o.y>.5)q.y+=.1;vec4 s=look(cells,q),r=look(rooms,q);float hi=clamp(mod(y+.001,${F.toFixed(1)})/${F.toFixed(1)},0.,1.),ns=n21(vec2(u,y)*1.7+vW.xz*1.3);
   float ch=side||o.y<-.5?smoothstep(.15,.95,r.r*(.45+hi*.75)+(ns-.5)*.3)*.9:smoothstep(.08,.55,s.b+(ns-.5)*.12)*.93;c=mix(c,vec3(.045,.042,.05),ch);c*=mix(1.,.55,smoothstep(.25,.6,s.g+(ns-.5)*.25)*(o.y>.5?1.:.3));c*=mix(.8,1.,1.-nt*.45)*(1.-.35*r.g);
   float fl=.86+.14*sin(tm*9.+vW.x*1.7)*sin(tm*13.+vW.z);ember+=mix(vec3(1.,.34,.07),vec3(1.,.62,.22),s.a)*(s.a*s.a*.75+s.r*(o.y>.5?.55:.35))*fl*(.35+c*1.3);if(o.y>.5)ember+=vec3(1.,.28,.04)*smoothstep(.62,.8,n21(vW.xz*5.+tm*.2))*s.b*smoothstep(.02,.3,s.r+s.a*.5)*1.1;}
  else if(side&&abs(o.z)>.5){float k=floor((y-1.1)/${F.toFixed(1)}),f=y-k*${F.toFixed(1)};if(k>=0.){float d=9.;for(int i=0;i<4;i++)d=min(d,abs(vW.x-(-5.5+5.*float(i))));d=min(d,abs(vW.x+10.));vec4 r=look(rooms,vec3(vW.x,k*${F.toFixed(1)}+1.,vW.z-o.z*1.));float w=.75+(f-2.2)*.12+(n21(vec2(u*3.,y*2.))-.5)*.5;float m=smoothstep(w,w-.35,d)*smoothstep(4.2,2.5,f)*step(2.25,f);c=mix(c,vec3(.05,.045,.05),clamp(r.r*1.4-.25,0.,1.)*m*.92);}}}
 diffuseColor.rgb=c;}`)
    .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace(/#if \( NUM_POINT_LIGHTS > 0 \)[\s\S]*?(?=#if \( NUM_SPOT_LIGHTS > 0 \))/, '')) // walls glow from the fire map instead, so light never leaks through them
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ember;');
};
// Fuses a finished model into one mesh for each material, so a ladder truck costs a handful of draws and not hundreds
function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), keep = []; g.traverse(m => { if (m.isSprite) keep.push(m); if (!m.isMesh || m.isInstancedMesh) return; if (m.material.map) { keep.push(m); return; } const k = m.material; if (!by.has(k)) by.set(k, { l: [], cast: false }); const e = by.get(k); e.cast = e.cast || m.castShadow && k !== lineMat; e.l.push(m); });
  const out = []; for (const [k, e] of by) { const p = [], n = [], ix = [], v = V(), N = new T.Matrix3(); for (const m of e.l) { const mt = inv.clone().multiply(m.matrixWorld), geo = m.geometry, P = geo.attributes.position, Q = geo.attributes.normal, s = p.length / 3, flip = mt.determinant() < 0; N.getNormalMatrix(mt); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mt); p.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); n.push(v.x, v.y, v.z); } const I = geo.index; for (let i = 0; i < (I ? I.count : P.count); i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2; flip ? ix.push(s + a, s + c, s + b) : ix.push(s + a, s + b, s + c); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setIndex(ix); const m = new T.Mesh(q, k); m.castShadow = e.cast; m.receiveShadow = k !== lineMat; out.push(m); }
  for (const m of keep) { m.updateMatrixWorld(true); const mt = inv.clone().multiply(m.matrixWorld); mt.decompose(m.position, m.quaternion, m.scale); } g.clear(); g.add(...out, ...keep); return g;
}
const put = (s, m = wall) => { const o = new T.Mesh(s.geo(), m); o.castShadow = o.receiveShadow = true; return o; };

// ---------- The building ----------
const PAPER = [0xe8d3a8, 0xa9cfc4, 0xe3b4a2, 0xb9c4e0, 0xd9d08f, 0xc9b1d6], BRICK = [0x9a5446, 0xb0624c, 0xb0624c, 0xb0624c, 0xa85a48], TRIM = 0xf1e7d0, SOFA = [0x3f8f8a, 0xc0563f, 0x5a6fb0, 0xc79a3a];
const paper = z => z.n === 0 ? 0xc4cbc8 : z.n === 1 ? 0xbfb8a8 : z.n === 2 ? 0xdccfae : PAPER[(z.k * 3 + z.n * 5) % 6];
function floorShape(t, k) {
  const s = new Shape(), y = k * F, at = (x, z) => t.zoneAt(clamp(x, X0 + .2, X1 - .2), y + 1, clamp(z, Z0 + .2, Z1 - .2));
  for (const z of t.zones.slice(k * 11, k * 11 + 11)) { // floors and ceilings
    const [col, kind] = z.n === 0 || z.n === 1 ? [0x9aa3a3, 3] : z.n === 2 ? [k ? 0x7a3f46 : 0x8a8f94, k ? 4 : 3] : k === 0 && z.n === 8 ? [0x8a8f94, 3] : [z.n % 2 ? 0xb98452 : 0xa8743f, 2], hole = z.n === 0, z0 = hole && k ? FLIGHT.z0 : z.z0; s.quad([z.x0, y, z.z1], [z.x1, y, z.z1], [z.x1, y, z0], [z.x0, y, z0], [0, 1, 0], col, kind, 1);
    const c0 = hole && k < FLOORS - 1 ? FLIGHT.z0 : z.z0, c = y + F - .18; s.quad([z.x0, c, c0], [z.x1, c, c0], [z.x1, c, z.z1], [z.x0, c, z.z1], [0, -1, 0], 0xe9e4d6, 5, 1); if (hole && k < FLOORS - 1) s.quad([z.x1, c, c0], [z.x0, c, c0], [z.x0, y + F, c0], [z.x1, y + F, c0], [0, 0, -1], 0xc4cbc8, 5, 1);
  }
  for (const b of t.byFloor[k]) {
    if (b.port) continue;
    if (b.wall) { const w = b.wall, m = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]; s.box(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, (ax, sg) => { if (ax === 1) return [TRIM, 0, 1]; const x = m[0] + (ax === 0 ? sg * .4 : 0), z = m[1] + (ax === 2 ? sg * .4 : 0); if (!t.inside(x, y + 1, z)) return [BRICK[k], 1, 0]; if ((ax === 0) === (w.along === 'x')) return [TRIM, 0, 1]; return [paper(at(x, z)), 0, 1]; }); }
    else if (b.furn) furn(s, b); else if (b.rail) { const n = b.x1 - b.x0 > .5; s.box(b.x0, b.x1, b.y1 - .07, b.y1, b.z0, b.z1, [0x3d4a55, 0, 1]); if (n) for (let x = b.x0 + .1; x < b.x1; x += .32) s.box(x - .02, x + .02, b.y1 - 1.05, b.y1 - .05, b.z0 + .03, b.z1 - .03, [0x3d4a55, 0, 1]); }
    else if (k * F + F > b.y0 && b.core) s.box(b.x0, b.x1, Math.max(b.y0, y), Math.min(b.y1, y + F), b.z0, b.z1, [0xb4bcb9, 0, 1]);
  }
  if (k < FLOORS - 1) { const n = 9, d = (FLIGHT.z0 - FLIGHT.z1) / n, r = FLIGHT.rise / n, c = [0x8f9898, 3, 1], e = [0xe2b93b, 0, 1]; // two flights and the landing between them
    for (let i = 0; i < n; i++) { const a = FLIGHT.z0 - i * d, h = y + (i + 1) * r; s.box(-12, -10.05, h - .3, h, a - d, a, c); s.box(-12, -10.05, h - .05, h + .005, a - .06, a + .005, e); const b = FLIGHT.z1 + i * d, g = y + FLIGHT.rise + (i + 1) * r; s.box(-9.95, -8, g - .3, g, b, b + d, c); s.box(-9.95, -8, g - .05, g + .005, b - .005, b + .06, e); } s.box(-12, -8, y + FLIGHT.rise - .2, y + FLIGHT.rise, Z0, FLIGHT.z1, c); }
  // frames round every opening, and what fills the wall outside
  for (const w of t.walls) if (w.k === k) for (const p of w.ports) { if (p.kind === 'breach' || p.kind === 'shaft') continue; const g = .07, d = WT + .045, a0 = p.c - p.w / 2, a1 = p.c + p.w / 2, y0 = y + p.y0, y1 = y + p.y1, col = p.kind === 'window' ? TRIM : p.stair ? 0x5d6b75 : 0x7d5a3a, B = (a, b, c, e, dd = d) => w.along === 'x' ? s.box(a, b, c, e, w.at - dd, w.at + dd, [col, 0, 1]) : s.box(w.at - dd, w.at + dd, c, e, a, b, [col, 0, 1]);
    B(a0 - g, a0 + .02, y0, y1); B(a1 - .02, a1 + g, y0, y1); B(a0 - g, a1 + g, y1 - .02, y1 + g); if (p.kind === 'window') { B(a0 - .14, a1 + .14, y0 - .1, y0 + .02, WT + .13); if (!p.open) { B(p.c - .03, p.c + .03, y0, y1, .035); B(a0, a1, y0 + .72, y0 + .77, .035); } } }
  if (k) for (const [a, b, c, d] of [[X0 - .2, X1 + .2, Z1, Z1 + .2], [X0 - .2, X1 + .2, Z0 - .2, Z0], [X1, X1 + .2, Z0, Z1], [X0 - .2, X0, Z0, Z1]]) s.box(a, b, y - .16, y + .04, c, d, [TRIM, 0, 0]); return s;
}
function furn(s, b) {
  const { x0, x1, y0: y, y1: h, z0, z1, hue } = b, w = 0x8a5a34, c = SOFA[hue], left = x0 - b.zone.x0 < 1, W = (...a) => s.box(...a.slice(0, 6), [a[6], a[7] || 0, 1]), n = z1 > 0 && b.zone.z > 0;
  if (b.kind === 'bed') { W(x0, x1, y + .1, y + .34, z0, z1, w); W(x0 + .04, x1 - .04, y + .34, y + .56, z0 + .04, z1 - .04, 0xf4efe2); W(x0 + .02, x1 - .02, y + .4, y + .62, n ? z0 : z0 + .7, n ? z1 - .7 : z1, c); W(x0 + .2, x1 - .2, y + .56, y + .7, n ? z1 - .55 : z0 + .12, n ? z1 - .12 : z0 + .55, 0xffffff); W(x0, x1, y, y + .95, n ? z1 - .06 : z0, n ? z1 : z0 + .06, w); }
  else if (b.kind === 'sofa') { W(x0, x1, y + .08, y + .42, z0, z1, c); const a = left ? [x0, x0 + .28] : [x1 - .28, x1]; W(...a, y + .42, y + .95, z0, z1, c); W(x0, x1, y + .42, y + .66, z0, z0 + .2, c); W(x0, x1, y + .42, y + .66, z1 - .2, z1, c); W(left ? x0 + .3 : x0 + .02, left ? x1 - .02 : x1 - .3, y + .42, y + .54, z0 + .24, (z0 + z1) / 2 - .03, 0xf1e7d0); W(left ? x0 + .3 : x0 + .02, left ? x1 - .02 : x1 - .3, y + .42, y + .54, (z0 + z1) / 2 + .03, z1 - .24, 0xf1e7d0); }
  else if (b.kind === 'wardrobe') { W(x0, x1, y, h, z0, z1, 0x9a6a3c); const f = left ? [x1, x1 + .02] : [x0 - .02, x0]; W(...f, y + .1, h - .08, z0 + .05, (z0 + z1) / 2 - .02, 0xb98452); W(...f, y + .1, h - .08, (z0 + z1) / 2 + .02, z1 - .05, 0xb98452); }
  else if (b.kind === 'shelf') { W(left ? x0 : x1 - .05, left ? x0 + .05 : x1, y, h, z0, z1, w); for (let i = 0; i < 5; i++) { const q = y + .02 + i * (h - y - .05) / 4; W(x0, x1, q, q + .05, z0, z1, w); if (i < 4) for (let a = z0 + .06, j = i; a < z1 - .16; a += .13 + (j * 7 % 5) * .03, j++) if (j % 6 !== 3) W(x0 + .08, x1 - .08, q + .05, q + .24 + (j * 3 % 4) * .035, a, a + .1, SOFA[j % 4]); } W(x0, x1, y, h, z0 - .001, z0 + .05, w); W(x0, x1, y, h, z1 - .05, z1, w); }
  else { W(x0, x1, h - .07, h, z0, z1, 0xc99350); for (const x of [x0 + .06, x1 - .12]) for (const z of [z0 + .06, z1 - .12]) W(x, x + .06, y, h - .07, z, z + .06, w); W((x0 + x1) / 2 - .06, (x0 + x1) / 2 + .06, h, h + .14, (z0 + z1) / 2 - .06, (z0 + z1) / 2 + .06, c); }
}
class House {
  constructor() {
    this.g = new T.Group(); this.floors = []; this.seen = []; this.leaves = []; const s = new Shape(), y = TOP, r = (...a) => s.box(...a); // the roof
    r(X0, X1, y - .02, y + .06, Z0, Z1, [0x6d737a, 3, 0]); for (const [a, b, c, d] of [[X0 - .25, X1 + .25, Z1 - .1, Z1 + .25], [X0 - .25, X1 + .25, Z0 - .25, Z0 + .1], [X0 - .25, X0 + .1, Z0, Z1], [X1 - .1, X1 + .25, Z0, Z1]]) { r(a, b, y, y + .75, c, d, [0x9a5446, 1, 0]); r(a - .08, b + .08, y + .75, y + .9, c - .08, d + .08, [TRIM, 0, 0]); } r(-11.5, -8.3, y, y + 2.4, -6, -2, [0x8a4c40, 1, 0]); r(-11.7, -8.1, y + 2.4, y + 2.6, -6.2, -1.8, [TRIM, 0, 0]); r(3, 5, y, y + 1.1, -3, -1.4, [0xaab4ba, 0, 0]); r(6.4, 8, y, y + .9, -4, -2.4, [0xaab4ba, 0, 0]);
    r(-2, 1, 2.72, 2.9, 6.6, 8.1, [0xb23a32, 0, 0]); r(-2, 1, 2.5, 2.75, 7.95, 8.1, [TRIM, 0, 0]); this.g.add(put(s)); const tank = mesh(rod(1.2, 1.9, 1.2, 18), 0xa8743f, { at: [8.5, y + 2.9, 2.5] }); this.g.add(tank, mesh(rod(1.35, .8, .1, 18), 0x5d6b75, { at: [8.5, y + 4.2, 2.5] })); for (const [x, z] of [[7.8, 1.8], [9.2, 1.8], [7.8, 3.2], [9.2, 3.2]]) this.g.add(mesh(rod(.07, 2), 0x3d4a55, { at: [x, y + 1, z], line: false }));
    const sign = textPlane('MAPLE COURT', 2.7, .42, '#fff3cf'); sign.position.set(-.5, 2.63, 8.12); sign.scale.setScalar(.92); this.g.add(sign);
    this.glass = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: .42, depthWrite: false }), 60); this.glass.renderOrder = 3; this.glass.frustumCulled = false; this.glass.setColorAt(0, new T.Color(1, 1, 1)); this.g.add(this.glass);
    // standpipe outlets, one a floor
    const red = toon(0xd8332a); for (let k = 0; k < FLOORS; k++) { const q = PIPE(k), m = mesh(rod(.07, F, .07, 10), red, { at: [q.x + .15, k * F + F / 2, q.z + .2], line: false }), v = mesh(rod(.09, .22, .09, 10), red, { at: [q.x + .06, q.y, q.z + .12], rot: [0, 0, 1.57] }), w = mesh(new T.TorusGeometry(.12, .025, 6, 14), 0xffd21f, { at: [q.x + .15, q.y + .22, q.z + .1], line: false }); this.g.add(m, v, w); }
  }
  // Only the doors a camera could see: the floors around it, or the lowest ones from the street
  near(k) { for (const l of this.leaves) l.g.visible = !l.p.burnt && Math.abs(l.p.k - k) < 2; }
  load(t) { this.t = t; for (const l of this.leaves) this.g.remove(l.g); this.seen = []; this.leaves = t.ports.filter(p => p.kind === 'door' && !p.front).map(p => { const g = new T.Group(), h = p.y1 - p.y0 - .03, c = p.stair ? 0xb8483c : [0x3f7d6a, 0x4a6b9a, 0x9a4f3a, 0x7a5a8a][(p.id * 7) % 4], m = new T.MeshToonMaterial({ color: c, gradientMap: steps, emissive: 0 }), leaf = mesh(rbox(p.w - .06, h, .07, .02), m, { at: [p.w / 2, h / 2, 0] }), pan = [.3, .7].map(u => mesh(rbox(p.w * .62, h * .3, .085, .02), m, { at: [p.w / 2, h * u, 0], line: false })), knob = [-1, 1].map(z => mesh(new T.SphereGeometry(.045, 10, 8), 0xffd98a, { at: [p.w - .14, 1.02, z * .08], line: false })); const v = new T.Group(); v.add(leaf, ...pan, ...knob); bake(v); g.add(v); const a = p.wall.along === 'x'; g.position.set(a ? p.c - p.w / 2 + .03 : p.wall.at, p.k * F + .015, a ? p.wall.at : p.c + p.w / 2 - .03); g.rotation.y = a ? 0 : Math.PI / 2; this.g.add(g); return { p, g, v, m, c: new T.Color(c), s: a ? (p.wall.at < 0 ? 1 : -1) * (p.wall.a1 < 0 ? -1 : 1) : 1 }; }); this.panes = t.ports.filter(p => p.kind === 'window'); }
  update(night, time) {
    const t = this.t; for (let k = 0; k < FLOORS; k++) if (this.seen[k] !== t.byFloor[k]) { this.seen[k] = t.byFloor[k]; const m = this.floors[k]; if (m) { this.g.remove(m); m.geometry.dispose(); } this.g.add(this.floors[k] = put(floorShape(t, k))); }
    for (const l of this.leaves) { const p = l.p; l.v.rotation.y = l.s * p.ajar * 1.75; const heat = clamp((Math.max(p.za?.T || 0, p.zb?.T || 0) - 170) / 500, 0, 1), sh = t.shut(p); l.m.color.copy(l.c).lerp(C1.setHex(0x1b1614), clamp((1 - p.hp) * 1.1, 0, .9)); l.m.emissive.setRGB(.9, .22, .03).multiplyScalar(sh ? heat * heat * (.28 + .06 * Math.sin(time * 6 + p.id)) : 0); } // a hot door shows before you open it
    this.panes.forEach((p, i) => { const a = p.wall.along === 'x', z = p.za || p.zb, off = p.open; P1.set(a ? p.c : p.wall.at, p.k * F + (p.y0 + p.y1) / 2, a ? p.wall.at : p.c); S1.set(a ? p.w : .02, p.y1 - p.y0, a ? .02 : p.w); if (off) S1.setScalar(0); M4.compose(P1, Q1.identity(), S1); this.glass.setMatrixAt(i, M4); const h = clamp((z.T - 60) / 420, 0, 1), s = z.S * .85; C1.setRGB(night ? .1 : .5, night ? .16 : .72, night ? .24 : .8).lerp(P2.set(.14, .13, .14) && C2.setRGB(.13, .12, .13), s).lerp(C3.setRGB(1, .42, .08), h * (.7 + .3 * Math.sin(time * 8 + i * 2))); this.glass.setColorAt(i, C1); }); this.glass.count = this.panes.length; this.glass.instanceMatrix.needsUpdate = true; this.glass.instanceColor.needsUpdate = true;
  }
}
const C2 = new T.Color(), C3 = new T.Color();
// The fire's map for the shader: burning, wet and burnt out in each cell, heat, soot and smoke in each room
class Map1 {
  load(t) { this.t = t; this.soot = new Float32Array(t.zones.length); t.zones.forEach((z, i) => this.soot[i] = clamp(z.T / 620, 0, 1)); }
  update(dt) { const t = this.t, a = U.cells.value.image.data, b = U.rooms.value.image.data; t.zones.forEach((z, i) => { this.soot[i] = Math.min(1, Math.max(this.soot[i], this.soot[i] + dt * clamp((z.T - 120) / 500, 0, 1) * .05 + dt * z.S * .004)); }); for (let c = 0; c < t.b.length; c++) { const i = c * 4, z = t.zones[t.zi[c]]; a[i] = t.b[c] * 255; a[i + 1] = t.wet[c] * 255; a[i + 2] = t.f0[c] ? clamp((1 - t.f[c] / t.f0[c]) * 2.2 + t.b[c] * .5, 0, 1) * 255 : 0; a[i + 3] = clamp(z.T / 800, 0, 1) * 255; b[i] = this.soot[t.zi[c]] * 255; b[i + 1] = z.S * 255; } U.cells.value.needsUpdate = U.rooms.value.needsUpdate = true; }
}

// ---------- Flames ----------
class Flames {
  constructor(n = 620) {
    const g = new T.PlaneGeometry(1, 1, 1, 1).translate(0, .5, 0); this.a = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('fa', this.a); this.n = n;
    this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: U.tm }, vertexShader: `attribute vec2 fa;uniform float t;varying vec2 v;varying float ph,hot;void main(){v=uv;ph=fa.x;hot=fa.y;vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vec3 r=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));float w=sin(t*5.+ph*9.+position.y*3.)*.16*position.y;gl_Position=projectionMatrix*viewMatrix*vec4(o.xyz+r*(position.x+w)*s.x+vec3(0.,position.y*s.y*(.85+.15*sin(t*11.+ph*20.)),0.),1.);}`,
      fragmentShader: `uniform float t;varying vec2 v;varying float ph,hot;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=v;float x=(p.x-.5)*2.;float a=n(vec2(p.x*3.2+ph*17.,p.y*2.6-t*2.3-ph*5.))*.65+n(vec2(p.x*7.+ph*9.,p.y*5.-t*4.2))*.35;float w=(1.-p.y)*.92*sqrt(p.y+.06)*1.55;float d=w*(.42+a*.95)-abs(x)-p.y*.12;if(d<0.)discard;vec3 c=d<.1?vec3(.86,.17,.05):d<.27?vec3(1.,.42,.06):d<.5?vec3(1.,.72,.16):vec3(1.,.94,.6);gl_FragColor=vec4(c*mix(.82,1.,hot),1.);}` }), n); this.m.frustumCulled = false; this.m.renderOrder = 2;
  }
  load(t) { this.t = t; this.list = []; for (let c = 0; c < t.b.length; c++) { const r = (c * 9301 + 49297) % 233280 / 233280, q = (c * 4253 + 1187) % 9973 / 9973; this.list.push([r, q]); } this.high = new Float32Array(t.b.length); }
  update(dt) {
    const t = this.t; let i = 0; const add = (x, y, z, w, h, ph, hot) => { if (i >= this.n) return; M4.makeScale(w, h, 1).setPosition(x, y, z); this.m.setMatrixAt(i, M4); this.a.setXY(i, ph, hot); i++; };
    for (let c = 0; c < t.b.length; c++) { const v = this.high[c] += (t.b[c] - this.high[c]) * Math.min(1, dt * 4); if (v < .05) continue; const [x, y, z] = t.centre(c), [r, q] = this.list[c], zo = t.zones[t.zi[c]], air = clamp((zo.o - .2) / .4, .3, 1), furn = t.items.find(b => b.zone === zo && x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3), up = furn ? (furn.y1 - y) * .7 : 0, h = (.4 + v * 1.5 + (zo.T > 480 ? .7 : 0)) * (.75 + r * .5) * air; add(x + (r - .5) * .6, y + up, z + (q - .5) * .6, .55 + v * .75, h, r, .5 + air * .5); if (v > .45) add(x + (q - .5) * .8, y, z + (r - .5) * .7, .4 + v * .4, h * .6, q, 1); }
    for (const p of t.ports) if (p.kind === 'window' && p.open) { const z = p.za || p.zb; if (z.T < 330 || !z.burning) continue; const k = clamp((z.T - 330) / 300, 0, 1), a = p.wall.along === 'x', s = p.wall.at > 0 ? 1 : -1; for (let j = 0; j < 3; j++) add(a ? p.c + (j - 1) * .45 : p.wall.at + s * .2, p.k * F + 1.45 + (j % 2) * .2, a ? p.wall.at + s * (.15 + j * .06) : p.c + (j - 1) * .45, .75, (1 + k * 1.7) * (j === 1 ? 1.15 : .8), p.id * .37 + j * .3, 1); }
    for (const p of t.ports) if (p.kind === 'door' && t.shut(p) && !p.burnt) continue; this.m.count = i; this.m.instanceMatrix.needsUpdate = this.a.needsUpdate = true;
  }
}
// ---------- Smoke: sheets that come down from the ceiling in each room ----------
class Smoke {
  constructor() {
    const L = 4, g = new T.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2); this.L = L; this.a = new T.InstancedBufferAttribute(new Float32Array(55 * L * 2), 2); g.setAttribute('sa', this.a);
    this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { t: U.tm, nt: U.nt }, vertexShader: `attribute vec2 sa;varying vec3 w;varying vec2 a;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;a=sa;gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: `uniform float t,nt;varying vec3 w;varying vec2 a;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float k=n(w.xz*.7+vec2(t*.25,w.y*3.))*.6+n(w.xz*1.7-t*.4+w.y)*.4;float s=a.x*(.55+.6*step(.45,k));vec3 c=mix(vec3(.27,.26,.27),vec3(.1,.095,.1),smoothstep(.4,.62,k))*mix(1.,.55,nt);c+=vec3(.9,.3,.05)*a.y*step(.6,k)*.55;gl_FragColor=vec4(c,min(.93,s));}` }), 55 * L); this.m.frustumCulled = false; this.m.renderOrder = 4;
  }
  update(t) { let i = 0; for (const z of t.zones) { if (z.S < .04) continue; const y = z.k * F, lo = Math.max(.55, t.layer(z)); for (let j = 0; j < this.L; j++) { const h = lo + (2.95 - lo) * j / (this.L - 1); if (h > 2.99) continue; M4.makeScale(z.x1 - z.x0 - .1, 1, z.z1 - z.z0 - .1).setPosition(z.x, y + h, z.z); this.m.setMatrixAt(i, M4); this.a.setXY(i, clamp(z.S * (j ? .75 : .5), 0, .9), clamp((z.T - 300) / 400, 0, 1)); i++; } } this.m.count = i; this.m.instanceMatrix.needsUpdate = this.a.needsUpdate = true; }
}

// ---------- The street ----------
function street() {
  const g = new T.Group(), s = new Shape(), B = (...a) => s.box(...a);
  s.quad([-90, -.02, 60], [90, -.02, 60], [90, -.02, -70], [-90, -.02, -70], [0, 1, 0], 0x59636b, 8, 0); B(-90, 90, -.05, .0, 6.4, 9.4, [0xb7b3a8, 3, 0]); B(-90, 90, -.05, .0, 20.5, 24, [0xb7b3a8, 3, 0]); B(-14, 14, -.04, .005, -12, -6.4, [0x5f8f4a, 9, 0]); for (let x = -60; x < 60; x += 6) s.quad([x, .004, 17.3], [x + 3, .004, 17.3], [x + 3, .004, 17.05], [x, .004, 17.05], [0, 1, 0], 0xf1e7d0, 0, 0);
  const block = (x0, x1, h, z0, z1, col, t = 0) => { B(x0, x1, 0, h, z0, z1, (ax) => [ax === 1 ? 0x6d737a : col, ax === 1 ? 3 : 1, 0]); B(x0 - .2, x1 + .2, h, h + .5, z0 - .2, z1 + .2, [TRIM, 0, 0]); for (let y = 1.1; y < h - 1.5; y += 3.1) for (let x = x0 + 1.3; x < x1 - 1.6; x += 2.6) for (const [z, n] of [[z1 + .02, 1], [z0 - .02, -1]]) { const a = [x, y, z], b = [x + 1.3, y, z], c = [x + 1.3, y + 1.5, z], d = [x, y + 1.5, z]; n > 0 ? s.quad(a, b, c, d, [0, 0, 1], 0xffd98a, 7, 0) : s.quad(b, a, d, c, [0, 0, -1], 0xffd98a, 7, 0); } };
  block(-32, -19.5, 13, -8, 6, 0x7c7f8c); block(-48, -33, 19, -9, 6, 0xa9785a); block(17.5, 31, 17, -8, 6, 0x8c8a74); block(32, 49, 11, -8, 6, 0x9c5f58); block(-44, -24, 15, 25, 38, 0x8a6f62); block(-23, -5, 10, 25, 38, 0x75838c); block(-4, 14, 18, 25, 38, 0xa0705c); block(15, 34, 12.5, 25, 38, 0x878a70); block(-30, -10, 24, -34, -20, 0x66707c); block(-6, 18, 30, -40, -26, 0x74687a); block(22, 40, 21, -32, -18, 0x6b7a78); g.add(put(s));
  const tree = (x, z, k = 1) => { const t = new T.Group(); t.add(mesh(rod(.16, 2.2, .12), 0x6b4a2e, { at: [0, 1.1, 0] })); for (const [a, b, c, r] of [[0, 3, 0, 1.15], [.7, 2.5, .3, .8], [-.7, 2.6, -.2, .85], [.1, 3.8, .1, .75]]) t.add(mesh(new T.IcosahedronGeometry(r, 1), 0x4f8f4a, { at: [a, b, c] })); t.position.set(x, 0, z); t.scale.setScalar(k); g.add(t); }; tree(-15.6, 7.6); tree(16, 7.8, .9); tree(-22, 21.5, 1.1); tree(7, 22, 1); tree(24, 21.8, 1.15); tree(-9, -10, .8); tree(8, -10, .9);
  const lamps = [[-14.6, 9], [12.4, 9], [-8, 21], [18, 21]].map(([x, z]) => { const s = z > 15 ? -1 : 1; g.add(mesh(rod(.07, 5, .05), 0x2f3b45, { at: [x, 2.5, z] }), mesh(rbox(.16, .1, 1.1, .03), 0x2f3b45, { at: [x, 5, z + s * .5], line: false })); const l = glow('#ffdf9a', 1.8); l.position.set(x, 4.86, z + s * 1); g.add(l); return l; });
  const car = (x, z, c, r = 0) => { const k = new T.Group(); k.add(mesh(rbox(4, .75, 1.75, .2), c, { at: [0, .65, 0] }), mesh(rbox(2.1, .65, 1.55, .2), 0x9fc6d6, { at: [-.15, 1.25, 0] })); for (const a of [-1.25, 1.25]) for (const b of [-.8, .8]) k.add(mesh(rod(.34, .25, .34, 16), 0x20242c, { at: [a, .34, b], rot: [1.57, 0, 0] })); k.position.set(x, 0, z); k.rotation.y = r; g.add(k); }; car(-25, 11, 0x4a8fc7); car(22, 11.2, 0xe0b23b); car(-14, 19.3, 0x5a9a6a, 3.14); car(26, 19.3, 0xb0533f, 3.14);
  // hydrant, spare bottles, ambulance
  const h = new T.Group(); h.add(mesh(rod(.2, .7, .17, 14), 0xffd21f, { at: [0, .35, 0] }), mesh(new T.SphereGeometry(.2, 14, 10), 0xffd21f, { at: [0, .72, 0] }), mesh(rod(.09, .52, .09, 10), 0xe0a81c, { at: [0, .5, 0], rot: [1.57, 0, 0] })); h.position.copy(HYDRANT); g.add(h);
  const r = new T.Group(); r.add(mesh(rbox(1.2, .1, .5, .03), 0x5d6b75, { at: [0, .1, 0] }), mesh(rbox(1.2, .06, .06, .02), 0x5d6b75, { at: [0, .62, -.2], line: false })); for (const x of [-.42, -.14, .14, .42]) r.add(mesh(new T.CapsuleGeometry(.11, .5, 5, 12), x < .3 ? 0x3f7fe0 : 0xd8332a, { at: [x, .5, 0] })); r.position.copy(RACK); g.add(r);
  const a = new T.Group(), ax = (AMB.x0 + AMB.x1) / 2, az = (AMB.z0 + AMB.z1) / 2; a.add(mesh(rbox(3.7, 2.05, 2.1, .14), 0xf6f4ee, { at: [.75, 1.45, 0] }), mesh(rbox(1.6, 1.45, 2, .2), 0xf6f4ee, { at: [-1.9, 1.1, 0] }), mesh(rbox(.5, .6, 1.7, .1), 0x9fc6d6, { at: [-2.35, 1.5, 0], line: false }), mesh(rbox(5.3, .22, 2.14, .04), 0xe0312b, { at: [0, 1.05, 0], line: false })); for (const x of [-1.7, 1.6]) for (const z of [-.9, .9]) a.add(mesh(rod(.42, .3, .42, 18), 0x20242c, { at: [x, .42, z], rot: [1.57, 0, 0] })); for (const z of [-1.07, 1.07]) { a.add(mesh(rbox(.7, .2, .03, .01), 0xe0312b, { at: [1, 1.8, z], line: false }), mesh(rbox(.2, .7, .03, .01), 0xe0312b, { at: [1, 1.8, z], line: false })); } a.position.set(ax, 0, az); g.add(a);
  const built = g.children[0], rest = new T.Group(); for (const m of g.children.slice(1)) if (!m.isSprite) rest.add(m); bake(rest); g.add(rest); void built;
  return { g, lamps, amb: [ax, 2.65, az] };
}

// ---------- The ladder truck ----------
class Truck {
  constructor() {
    const g = this.g = new T.Group(), R = 0xd8332a, W = 0xf6f4ee, S = 0x5d6b75, A = (geo, col, x, y, z, o = {}, to = g) => { const m = mesh(geo, col, { ...o, at: [x, y, z] }); to.add(m); return m; };
    A(rbox(7.6, 1.5, 2.45, .14), R, 1.7, 1.45, 13.5); A(rbox(2.4, 2.15, 2.45, .28), R, -3.35, 1.55, 13.5); A(rbox(.5, .95, 2.15, .12), 0x9fc6d6, -4.42, 1.95, 13.5); A(rbox(1.3, .8, 2.5, .1), 0x9fc6d6, -3.3, 1.98, 13.5, { line: false }); A(rbox(10.1, .22, 2.5, .05), W, .45, 1.12, 13.5, { line: false }); A(rbox(10, .35, 2.3, .06), 0x2f3b45, .5, .55, 13.5); A(rbox(.3, .4, 2.5, .08), W, -4.62, .6, 13.5);
    for (const x of [-3, 1.9, 3.4]) for (const z of [-1.05, 1.05]) { A(rod(.55, .4, .55, 20), 0x20242c, x, .55, 13.5 + z, { rot: [1.57, 0, 0] }); A(rod(.26, .42, .26, 14), W, x, .55, 13.5 + z, { rot: [1.57, 0, 0], line: false }); }
    for (let i = 0; i < 3; i++) A(rbox(1.15, .75, .04, .02), 0xb9c4c9, -.9 + i * 1.3, 1.62, 12.26, { line: false }); for (const q of OUTLETS) { A(rod(.12, .16, .12, 12), 0xffd21f, q.x, q.y, 12.24, { rot: [1.57, 0, 0], line: false }); } A(rod(.17, .2, .17, 14), 0xffd21f, 5.55, .8, 13.2, { rot: [0, 0, 1.57], line: false });
    // tank lights on the pump panel: four lit is full
    this.leds = [0, 1, 2, 3].map(i => { const m = new T.MeshBasicMaterial({ color: 0x222831 }), l = [12.24, 14.77].map(z => mesh(new T.SphereGeometry(.09, 10, 8), m, { at: [4.35, .95 + i * .24, z], line: false })); this.lit = [...(this.lit || []), ...l]; return m; });
    this.beacons = [-1, 1].map(s => { A(rbox(.4, .22, .5, .06), s > 0 ? 0xff3b30 : 0x3f7fe0, -3.3, 2.75, 13.5 + s * .7, { line: false }); const l = glow(s > 0 ? '#ff4a3a' : '#4a8cff', 3); l.position.set(-3.3, 2.9, 13.5 + s * .7); g.add(l); return l; });
    const t = this.turn = new T.Group(); t.position.set(TRUCK.x, 2.2, TRUCK.z); g.add(t); A(rod(1.15, .5, 1.15, 26), S, 0, .25, 0, {}, t); A(rbox(.5, .9, 1, .08), S, .45, .8, 0, {}, t); A(rbox(.62, .12, .55, .04), 0x20242c, -.95, 1.12, -.1, {}, t); A(rbox(.62, .55, .12, .04), 0x20242c, -.95, 1.4, .2, {}, t); A(rbox(.7, .5, .3, .08), S, -.95, .95, -.85, {}, t); A(rod(.02, .35), 0xffd21f, -1.1, 1.35, -.85, { line: false }, t); A(rod(.02, .35), 0xffd21f, -.8, 1.35, -.85, { line: false }, t);
    const L = this.ladder = new T.Group(); L.position.y = TRUCK.y - 2.2; t.add(L); this.parts = [0, 1, 2, 3].map(i => { const p = new T.Group(), w = .92 - i * .13, h = .52 - i * .08, n = 6.4, c = i % 2 ? 0xdfe6ea : 0xf6f4ee, a = (geo, x, y, z) => { const m = mesh(geo, c, { at: [x, y, z], line: false }); p.add(m); }; for (const s of [-1, 1]) { a(rbox(.09, .1, n, .02), s * w / 2, -h / 2, -n / 2); a(rbox(.07, .07, n, .02), s * w / 2, h / 2, -n / 2); for (let j = 0; j < 8; j++) { const m = mesh(rod(.022, .95, .022, 5), c, { at: [s * w / 2, 0, -.4 - j * .8], rot: [j % 2 ? .98 : -.98, 0, 0], line: false }); p.add(m); } } for (let j = 0; j < 16; j++) p.add(mesh(rod(.028, w, .028, 6), 0x9aa6ad, { at: [0, -h / 2 + .03, -.2 - j * .4], rot: [0, 0, 1.57], line: false })); p.position.y = i * .02; L.add(p); return p; });
    const P = this.cage = new T.Group(); g.add(P); A(rbox(2.1, .14, 1.5, .04), S, 0, -.07, 0, {}, P); for (const [x, z, w, d] of [[0, -.75, 2.1, .05], [0, .75, 2.1, .05], [-1.05, 0, .05, 1.5], [1.05, 0, .05, 1.5]]) for (const y of [.5, 1]) A(rbox(w, .05, d, .02), 0xffd21f, x, y, z, { line: false }, P); for (const x of [-1.05, 0, 1.05]) for (const z of [-.75, .75]) A(rod(.03, 1, .03, 8), 0xffd21f, x, .5, z, { line: false }, P);
    const C = this.gun = new T.Group(); C.position.set(0, .55, -1.05); P.add(C); C.add(mesh(rod(.1, .55, .07, 12), R, { at: [0, 0, -.2], rot: [1.57, 0, 0] })); P.remove(C); A(rod(.05, .55, .05, 8), S, 0, .28, -.95, { line: false }, P); bake(P); P.add(C); for (const p of this.parts) bake(p); t.remove(L); bake(t); t.add(L); g.remove(t, P); bake(g); g.add(t, P, ...this.lit);
  }
  update(s, t, night) {
    const L = s.lift; this.turn.rotation.y = -L.yaw; this.ladder.rotation.x = Math.atan2(L.pos.y - L.base.y, Math.cos(L.pitch) * L.len); const far = Math.hypot(L.pos.x - L.base.x, L.pos.y - L.base.y, L.pos.z - L.base.z) - .75; this.parts.forEach((p, i) => p.position.z = -Math.max(0, far - 6.4) * i / 3); if (far < 6.4) this.parts.forEach(p => p.scale.z = Math.max(.4, far / 6.4)); else this.parts.forEach(p => p.scale.z = 1);
    this.cage.position.copy(L.pos); this.cage.quaternion.copy(L.q); this.gun.rotation.set(L.aim.pitch, L.aim.yaw + L.yaw, 0, 'YXZ'); this.leds.forEach((m, i) => { const on = s.tank > i * .25 + .02, low = s.tank < .27; m.color.setHex(on ? low ? Math.sin(t * 9) > 0 ? 0xff4a3a : 0x5a1f1a : 0x5fe0a8 : 0x222831); }); this.beacons.forEach((b, i) => { b.material.opacity = Math.max(0, Math.sin(t * 7 + i * 3.14)) * (night ? .95 : .6); });
  }
}

// ---------- Hoses, water and tools ----------
class Lines { // hoses drawn as short rods end to end
  constructor(n = 460) { this.n = n; this.m = new T.InstancedMesh(new T.CapsuleGeometry(1, 1, 3, 8), toon(0xffffff), n); this.m.frustumCulled = false; this.m.castShadow = true; this.m.setColorAt(0, new T.Color(1, 1, 1)); }
  update(s) { let i = 0; for (const h of s.hoses) { const r = h.kind === 'supply' ? .075 : .05, c = C1.setHex(h.kind === 'supply' ? 0xffb13d : h.kind === 'pipe' ? 0xf1e0b8 : 0x4a8fc7), l = [...h.n, h.tip]; for (let j = 1; j < l.length && i < this.n; j++) { const a = l[j - 1], b = l[j]; P1.set(b.x - a.x, b.y - a.y, b.z - a.z); const n = P1.length(); if (n < .01) continue; Q1.setFromUnitVectors(YU, P1.divideScalar(n)); M4.compose(P2.set((a.x + b.x) / 2, (a.y + b.y) / 2 + r * .4, (a.z + b.z) / 2), Q1, S1.set(r, n * .5, r)); this.m.setMatrixAt(i, M4); this.m.setColorAt(i, c); i++; } } this.m.count = i; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}
class Drops {
  constructor(n = 430) { this.n = n; this.m = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshBasicMaterial({ color: 0xffffff }), n); this.m.frustumCulled = false; this.m.setColorAt(0, new T.Color(1, 1, 1)); }
  update(s, night, k) { let i = 0; for (const d of s.drops) { if (i >= this.n) break; const v = Math.hypot(d.vx, d.vy, d.vz) || 1, jet = d.kind === 'straight'; Q1.setFromUnitVectors(YU, P1.set(d.vx / v, d.vy / v, d.vz / v)); const r = jet ? .055 + d.L * .03 : d.kind === 'fog' ? .035 + d.t * .14 : .08 + d.t * .9; S1.set(r, jet ? Math.max(r, v * .021) : r, r); const u = (k - 1) / 60; M4.compose(P2.set(d.x + d.vx * u, d.y + d.vy * u, d.z + d.vz * u), Q1, S1); this.m.setMatrixAt(i, M4); this.m.setColorAt(i, d.kind === 'powder' ? C1.setRGB(.95, .93, .86) : C1.setRGB(jet ? .62 : .78, jet ? .9 : .95, 1)); if (night) this.m.setColorAt(i, C1.multiplyScalar(.75)); i++; } this.m.count = i; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}
// What each firefighter carries, moved with their hands
class Kit {
  constructor(d) {
    this.d = d; const g = this.g = new T.Group(), one = f => { const o = new T.Group(); f((geo, c, x, y, z, o2 = {}) => o.add(mesh(geo, c, { at: [x, y, z], ...o2 }))); bake(o); g.add(o); return o; }; // each points along -Z with the grip at the middle
    this.axe = one(A => { A(rod(.026, .95, .03, 8), 0xc99350, 0, 0, -.1, { rot: [1.57, 0, 0] }); A(rbox(.05, .26, .16, .015), 0xd8332a, 0, -.06, -.52); A(rbox(.03, .3, .05, .008), 0xdfe6ea, 0, -.09, -.5, { line: false }); A(rbox(.045, .1, .1, .01), 0x20242c, 0, .12, -.52, { line: false }); });
    this.ext = one(A => { A(new T.CapsuleGeometry(.1, .38, 5, 14), 0xd8332a, 0, -.26, .02); A(rbox(.05, .07, .2, .015), 0x20242c, 0, .04, -.02); A(rod(.03, .3, .045, 8), 0x20242c, 0, .02, -.24, { rot: [1.4, 0, 0] }); A(rod(.102, .12, .102, 14), 0xf4f6f4, 0, -.24, .02, { line: false }); });
    this.gun = one(A => { A(rod(.045, .34, .06, 12), 0x20242c, 0, 0, -.1, { rot: [1.57, 0, 0] }); A(rod(.075, .1, .06, 14), 0xffd21f, 0, 0, -.28, { rot: [1.57, 0, 0] }); A(rbox(.05, .17, .06, .02), 0x20242c, 0, -.11, .02); A(rbox(.03, .13, .03, .01), 0xd8332a, 0, .08, -.02, { line: false }); });
    this.lamp = glow('#fff3cf', .5); g.add(this.lamp);
  }
  update() {
    const d = this.d, o = d.own, on = o.mode !== 'dead', a = d.p.aR, b = d.p.aL, at = (m, dir, up = YU) => { m.position.set(a.x, a.y, a.z); P1.copy(dir).normalize(); P2.crossVectors(P1, up); if (P2.lengthSq() < .01) P2.set(1, 0, 0); P2.normalize(); S1.crossVectors(P2, P1); M4.makeBasis(P2, S1, P1.clone().negate()); m.quaternion.setFromRotationMatrix(M4); };
    const free = o.mode === 'on' && !o.load, h = o.hose; this.axe.visible = free && !h && o.tool === 'axe'; this.ext.visible = free && !h && o.tool === 'ext'; this.gun.visible = free && !!h && h.kind !== 'supply'; if (this.axe.visible) at(this.axe, o.head || S1.set(a.x - b.x, a.y - b.y + .1, a.z - b.z).clone().addScaledVector(d.f.fwd, .1), o.head ? P2.copy(d.f.fwd).multiplyScalar(-1).addScaledVector(YU, .4).clone() : YU); if (this.ext.visible) at(this.ext, o.puff ? o.aim : d.f.fwd); if (this.gun.visible) { at(this.gun, h.on ? o.aim : d.f.fwd); this.gun.position.copy(o.nozzle); }
    this.lamp.visible = on; this.lamp.position.set(d.p.hd.x, d.p.hd.y + .06, d.p.hd.z).addScaledVector(d.f.fwd, .33); if (d.own.mode === 'down') this.lamp.visible = Math.sin(performance.now() * .012) > 0; // a downed firefighter's lamp blinks
  }
}
globalThis.FireArt = { House, Map1, Flames, Smoke, Truck, Lines, Drops, Kit, street, U, wall };
})();
