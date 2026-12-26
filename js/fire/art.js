// The fire rescue's models: the building and its street, flames, smoke, the ladder truck, hoses and tools.
(function () {
const T = THREE, { mesh, rod, rbox, toon, steps, textPlane, glow, lineMat, LOOK, V } = Art, { F, FLOORS, X0, X1, Z0, Z1, NX, NZ, PER, TOP, SILL, HEAD, EDGE, FLIGHT, WT, SEG, TRUCK, AMB, HYDRANT, INLET, RACK, OUTLETS, PIPE } = Fire;
const M4 = new T.Matrix4(), Q1 = new T.Quaternion(), P1 = V(), P2 = V(), S1 = V(), YU = V(0, 1, 0), ZU = V(0, 0, 1), C1 = new T.Color(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
const U = { cells: { value: stateTex() }, rooms: { value: stateTex() }, burns: { value: stateTex() }, tm: { value: 0 }, nt: { value: 0 }, ce: { value: V() }, cd: { value: V(0, 0, 1) }, cc: { value: new T.Vector2(0, 0) } };
// Cutaway. When a wall gets between the camera and the player, the building nearer than the player is left out, all but the floor, so the view never has to jump.
const CUTV = 'uniform vec3 ce,cd;uniform vec2 cc;', CUT = p => `if(cc.x>.01&&dot(${p}-ce,cd)<cc.x&&${p}.y>cc.y)discard;`;
const cutaway = (m, extra) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { ce: U.ce, cd: U.cd, cc: U.cc }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCut;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvCut=(modelMatrix*q).xyz;}'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCut;' + CUTV).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + CUT('vCut')); if (extra) extra(s); }; return m; };
const LOOKUP = `vec4 look(sampler2D t,vec3 p){float k=clamp(floor((p.y+.25)/${F.toFixed(1)}),0.,${FLOORS - 1}.);vec2 g=vec2(clamp(p.x-(${X0.toFixed(1)}),.5,${NX}.-.5),clamp(p.z-(${Z0.toFixed(1)}),.5,${NZ}.-.5));return texture2D(t,vec2(g.x/${NX}.,(k*${NZ}.+g.y)/${NZ * FLOORS}.));}`;
const wall = new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
wall.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kd;varying vec2 vK;varying vec3 vW;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kd;vW=(modelMatrix*vec4(position,1.)).xyz;vO=normalize(mat3(modelMatrix)*normal);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D cells,rooms,burns;uniform float tm,nt;${CUTV}varying vec2 vK;varying vec3 vW;varying vec3 vO;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 blocks(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));float q=h21(i+g);vec2 o=g+.5+(vec2(q,h21(i+g+19.7))-.5)*.8-f;float d=dot(o,o);if(d<a){b=a;a=d;k=q;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),k,0.);}
${LOOKUP}
vec3 ember=vec3(0.);`)
    .replace('#include <color_fragment>', `#include <color_fragment>
${CUT('vW')}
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
   vec4 bn=look(burns,q);float ns2=n21(vec2(u,y)*5.3+vW.zx*4.1);
   // Smoke stains from the ceiling down to where the layer hung. Char starts where it burned and spreads out as it climbs, which leaves a V on the wall.
   float line=1.-r.r*.9,soot=o.y<-.5?smoothstep(.05,.7,r.r):side?smoothstep(line-.1,line+.22,hi+(ns-.5)*.22)*min(1.,r.r*1.5):0.;
   float ch=o.y>.5?bn.r:o.y<-.5?max(bn.b*1.15,bn.g):mix(mix(bn.r,bn.g,smoothstep(.0,.45,hi)),bn.b*1.1,smoothstep(.45,1.,hi));ch+=(ns-.5)*.2*smoothstep(.02,.2,ch)+(ns2-.5)*.09*step(.05,ch);
   c=mix(c,c*vec3(.36,.31,.29),soot*.88);c=mix(c,c*vec3(.66,.43,.24),smoothstep(.04,.2,ch));c=mix(c,vec3(.06,.045,.04),smoothstep(.24,.5,ch));
   float crack=0.,hotc=0.;if(ch>.4){vec2 a=(side?vec2(u,y):vW.xz)*vec2(7.,5.);vec3 vb=blocks(a*1.45);crack=smoothstep(.1,.015,vb.x)*smoothstep(.45,.75,ch);hotc=smoothstep(.62,.86,n21(a*.42+vec2(0.,tm*.1)))*.8;c*=1.-.55*crack;c+=vec3(.05,.048,.05)*vb.y*smoothstep(.5,.8,ch)*smoothstep(.02,.2,vb.x);} // charred boards crack into blocks
   if(o.y>.5){float w=1.-s.b;if(w>.3){vec3 vb=blocks(vW.xz*2.3+3.);float g=smoothstep(.09,.0,vb.x)*smoothstep(.35,.75,w),br=smoothstep(.55,.95,w);c=mix(c,vec3(.02,.015,.015),g*.95);c*=1.-.28*br*vb.y;ember+=vec3(1.,.36,.06)*g*br*(.55+.25*sin(tm*4.+vW.x*3.));}} // boards about to go: black gaps with the fire below showing through
   if(o.y<-.5){float w=1.-look(cells,vec3(vW.x,vW.y+1.,vW.z)).b,n=n21(vW.xz*1.9+7.);float g=smoothstep(.02,.07,w*1.25-n-.12);vec2 l=vec2(vW.x,vW.z/.4);float jo=step(.24,fract(l.y));c=mix(c,mix(vec3(.13,.085,.055),vec3(.03,.025,.025),jo),g);ember+=vec3(1.,.3,.05)*g*jo*smoothstep(.5,.9,w)*n21(vW.xz*4.+tm*.3)*.5;} // the ceiling board drops off in patches and leaves the joists bare
   float ash=smoothstep(.86,1.,ch)*(o.y>.5?smoothstep(.5,.75,ns2)*.55:side?smoothstep(.62,.3,hi)*smoothstep(.42,.62,ns):0.);c=mix(c,vec3(.44,.42,.4),ash); // burnt clean where it was hottest
   c*=mix(1.,.55,smoothstep(.25,.6,s.g+(ns-.5)*.25)*(o.y>.5?1.:.3));c*=mix(.8,1.,1.-nt*.45);ember+=vec3(1.,.27,.03)*crack*crack*hotc*.55*smoothstep(.12,.7,s.r+bn.a*.7-.12)*(.8+.3*sin(tm*3.+vW.x*4.+vW.z*3.))*(1.-smoothstep(.1,.4,s.g));
   float fl=.86+.14*sin(tm*9.+vW.x*1.7)*sin(tm*13.+vW.z);ember+=mix(vec3(1.,.34,.07),vec3(1.,.62,.22),s.a)*(s.a*s.a*.16+bn.a*bn.a*(o.y>.5?.55:.45))*fl*(.12+c*1.2);if(o.y>.5)ember+=vec3(1.,.28,.04)*smoothstep(.64,.8,n21(vW.xz*5.+tm*.2))*ch*smoothstep(.02,.3,s.r)*1.1;}
  else if(side&&abs(o.z)>.5){float k=floor((y-1.1)/${F.toFixed(1)}),f=y-k*${F.toFixed(1)};if(k>=0.){float d=9.;for(int i=0;i<4;i++)d=min(d,abs(vW.x-(-5.5+5.*float(i))));d=min(d,abs(vW.x+10.));vec4 r=look(rooms,vec3(vW.x,k*${F.toFixed(1)}+1.,vW.z-o.z*1.));float w=.75+(f-2.5)*.12+(n21(vec2(u*3.,y*2.))-.5)*.5;float m=smoothstep(w,w-.35,d)*smoothstep(4.7,2.8,f)*step(2.55,f);c=mix(c,vec3(.05,.045,.05),clamp(r.r*1.4-.25,0.,1.)*m*.92);}}}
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
// A door burns from the top down on the side facing the fire. Scorch comes first, then black, then glowing cracks. Firelight shows through the gap underneath.
function doorSkin(c) {
  const u = { ce: U.ce, cd: U.cd, cc: U.cc, ca: { value: 0 }, cb: { value: 0 }, hot: { value: 0 }, gap: { value: 0 }, dh: { value: 2.4 }, tm: U.tm }, m = new T.MeshToonMaterial({ color: c, gradientMap: steps }); m.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vN2;varying vec3 vCut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vN2=normal;vCut=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float ca,cb,hot,gap,dh,tm;${CUTV}varying vec3 vCut;varying vec3 vL;varying vec3 vN2;vec3 em2=vec3(0.);float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
vec3 blocks(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));float q=hh(i+g);vec2 o=g+.5+(vec2(q,hh(i+g+19.7))-.5)*.8-f;float d=dot(o,o);if(d<a){b=a;a=d;k=q;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),k,0.);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
${CUT('vCut')}
{float k=vN2.z>.3?cb:vN2.z<-.3?ca:max(ca,cb);float hi=vL.y/dh,n=nn(vL.xy*2.6)*.6+nn(vL.xy*7.)*.4;float v=k*1.75-(1.-hi)*.85+(n-.5)*.35*smoothstep(0.,.1,k);vec3 c=diffuseColor.rgb;c=mix(c,c*vec3(.62,.42,.26),smoothstep(-.05,.2,v)*step(.01,k));c=mix(c,vec3(.055,.043,.04),smoothstep(.22,.5,v));
float cr=0.,hc=0.;if(v>.4){vec3 vb=blocks(vL.xy*vec2(11.,7.5));cr=smoothstep(.1,.015,vb.x)*smoothstep(.5,.85,v);hc=smoothstep(.5,.75,nn(vL.xy*2.2+vec2(0.,tm*.12)));c*=1.-.55*cr;c+=vec3(.045)*vb.y*smoothstep(.5,.8,v);}diffuseColor.rgb=c;em2+=vec3(1.,.28,.04)*(cr*hot*hc*(.8+.3*sin(tm*4.+vL.y*5.))+smoothstep(.05,.0,vL.y)*gap*1.4);}`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em2;'); }; return m;
}
const put = (s, m = wall) => { const o = new T.Mesh(s.geo(), m); o.castShadow = o.receiveShadow = true; return o; };

// ---------- The building ----------
const PAPER = [0xe8d3a8, 0xa9cfc4, 0xe3b4a2, 0xb9c4e0, 0xd9d08f, 0xc9b1d6], BRICK = [0x9a5446, 0xb0624c, 0xb0624c, 0xb0624c, 0xa85a48], TRIM = 0xf1e7d0, SOFA = [0x3f8f8a, 0xc0563f, 0x5a6fb0, 0xc79a3a];
const paper = z => z.n === 0 ? 0xc4cbc8 : z.n === 1 ? 0xbfb8a8 : z.n === 2 ? 0xdccfae : PAPER[(z.k * 3 + z.n * 5) % 6];
function floorShape(t, k) {
  const s = new Shape(), y = k * F, at = (x, z) => t.zoneAt(clamp(x, X0 + .2, X1 - .2), y + 1, clamp(z, Z0 + .2, Z1 - .2));
  for (const z of t.zones.slice(k * 11, k * 11 + 11)) { // floors and ceilings
    const [col, kind] = z.n === 0 || z.n === 1 ? [0x9aa3a3, 3] : z.n === 2 ? [k ? 0x7a3f46 : 0x8a8f94, k ? 4 : 3] : k === 0 && z.n === 8 ? [0x8a8f94, 3] : [z.n % 2 ? 0xb98452 : 0xa8743f, 2], hole = z.n === 0, z0 = hole && k ? FLIGHT.z0 : z.z0; const l = t.cellsOf(z), torn = k && l.some(c => t.holes[c]); if (!torn) s.quad([z.x0, y, z.z1], [z.x1, y, z.z1], [z.x1, y, z0], [z.x0, y, z0], [0, 1, 0], col, kind, 1); else for (const c of l) { const [cx, , cz] = t.centre(c), a = cx - .5, b = cx + .5, d = cz - .5, e = cz + .5; if (!t.holes[c]) { s.quad([a, y, e], [b, y, e], [b, y, d], [a, y, d], [0, 1, 0], col, kind, 1); continue; }
      const r = i => { const v = Math.sin(c * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); }, D = 0x241a15, h = y - .2; // broken edges, with splintered boards and joist ends sticking out over the hole
      if (!t.holes[c - 1]) { s.quad([a, h, e], [a, h, d], [a, y, d], [a, y, e], [1, 0, 0], D, 0, 0); for (let i = 0; i < 4; i++) s.box(a, a + .08 + r(i) * .3, y - .05, y - .005, d + i * .25 + .02, d + i * .25 + .22, [0x3a2a20, 0, 1]); s.box(a, a + .15 + r(9) * .35, y - .19, y - .05, cz - .05, cz + .05, [D, 0, 1]); } if (!t.holes[c + 1]) { s.quad([b, h, d], [b, h, e], [b, y, e], [b, y, d], [-1, 0, 0], D, 0, 0); for (let i = 0; i < 4; i++) s.box(b - .08 - r(i + 4) * .3, b, y - .05, y - .005, d + i * .25 + .02, d + i * .25 + .22, [0x3a2a20, 0, 1]); s.box(b - .15 - r(8) * .35, b, y - .19, y - .05, cz - .05, cz + .05, [D, 0, 1]); }
      if (!t.holes[c - NX]) s.quad([a, h, d], [b, h, d], [b, y, d], [a, y, d], [0, 0, 1], D, 0, 0); if (!t.holes[c + NX]) s.quad([b, h, e], [a, h, e], [a, y, e], [b, y, e], [0, 0, -1], D, 0, 0); }
    const c0 = hole && k < FLOORS - 1 ? FLIGHT.z0 : z.z0, c = y + F - .18; if (k < FLOORS - 1 && t.cellsOf(z).some(q => t.holes[q + PER])) { for (const q of t.cellsOf(z)) if (!t.holes[q + PER]) { const [cx, , cz] = t.centre(q); s.quad([cx - .5, c, cz - .5], [cx + .5, c, cz - .5], [cx + .5, c, cz + .5], [cx - .5, c, cz + .5], [0, -1, 0], 0xe9e4d6, 5, 1); } } else s.quad([z.x0, c, c0], [z.x1, c, c0], [z.x1, c, z.z1], [z.x0, c, z.z1], [0, -1, 0], 0xe9e4d6, 5, 1); if (hole && k < FLOORS - 1) s.quad([z.x1, c, c0], [z.x0, c, c0], [z.x0, y + F, c0], [z.x1, y + F, c0], [0, 0, -1], 0xc4cbc8, 5, 1);
  }
  for (const b of t.byFloor[k]) {
    if (b.port) continue;
    if (b.wall) { const w = b.wall, m = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]; s.box(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, (ax, sg) => { if (ax === 1) return [TRIM, 0, 1]; const x = m[0] + (ax === 0 ? sg * .4 : 0), z = m[1] + (ax === 2 ? sg * .4 : 0); if (!t.inside(x, y + 1, z)) return [BRICK[k], 1, 0]; if ((ax === 0) === (w.along === 'x')) return [TRIM, 0, 1]; return [paper(at(x, z)), 0, 1]; }); }
    else if (b.furn) furn(s, b); else if (b.rail) { const n = b.x1 - b.x0 > .5; s.box(b.x0, b.x1, b.y1 - .07, b.y1, b.z0, b.z1, [0x3d4a55, 0, 1]); if (n) for (let x = b.x0 + .1; x < b.x1; x += .32) s.box(x - .02, x + .02, b.y1 - 1.05, b.y1 - .05, b.z0 + .03, b.z1 - .03, [0x3d4a55, 0, 1]); }
    else if (k * F + F > b.y0 && b.core) s.box(b.x0, b.x1, Math.max(b.y0, y), Math.min(b.y1, y + F), b.z0, b.z1, [0xb4bcb9, 0, 1]);
  }
  if (k < FLOORS - 1) { const n = 11, d = (FLIGHT.z0 - FLIGHT.z1) / n, r = FLIGHT.rise / n, c = [0x8f9898, 3, 1], e = [0xe2b93b, 0, 1]; // two flights and the landing between them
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
    r(-2.3, 1.3, 3.12, 3.3, 6.6, 8.1, [0xb23a32, 0, 0]); r(-2.3, 1.3, 2.9, 3.15, 7.95, 8.1, [TRIM, 0, 0]); this.g.add(put(s)); const tank = mesh(rod(1.2, 1.9, 1.2, 18), 0xa8743f, { at: [8.5, y + 2.9, 2.5] }); this.g.add(tank, mesh(rod(1.35, .8, .1, 18), 0x5d6b75, { at: [8.5, y + 4.2, 2.5] })); for (const [x, z] of [[7.8, 1.8], [9.2, 1.8], [7.8, 3.2], [9.2, 3.2]]) this.g.add(mesh(rod(.07, 2), 0x3d4a55, { at: [x, y + 1, z], line: false }));
    const sign = textPlane('MAPLE COURT', 2.7, .42, '#fff3cf'); sign.position.set(-.5, 3.03, 8.12); sign.scale.setScalar(.92); this.g.add(sign);
    this.glass = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: .42, depthWrite: false }), 60); this.glass.renderOrder = 3; this.glass.frustumCulled = false; this.glass.setColorAt(0, new T.Color(1, 1, 1)); this.g.add(this.glass);
    // standpipe outlets, one a floor
    const see = c => cutaway(new T.MeshToonMaterial({ color: c, gradientMap: steps })), red = see(0xd8332a), gold = see(0xffd21f); for (let k = 0; k < FLOORS; k++) { const q = PIPE(k), m = mesh(rod(.07, F, .07, 10), red, { at: [q.x + .15, k * F + F / 2, q.z + .2], line: false }), v = mesh(rod(.09, .22, .09, 10), red, { at: [q.x + .06, q.y, q.z + .12], rot: [0, 0, 1.57], line: false }), w = mesh(new T.TorusGeometry(.12, .025, 6, 14), gold, { at: [q.x + .15, q.y + .22, q.z + .1], line: false }); this.g.add(m, v, w); }
  }
  // Only the doors a camera could see: the floors around it, or the lowest ones from the street
  near(k) { for (const l of this.leaves) l.g.visible = !l.p.burnt && Math.abs(l.p.k - k) < 2; }
  load(t) { this.t = t; for (const l of this.leaves) this.g.remove(l.g); this.seen = []; this.leaves = t.ports.filter(p => p.kind === 'door' && !p.front).map(p => { const g = new T.Group(), h = p.y1 - p.y0 - .03, c = p.stair ? 0xb8483c : [0x3f7d6a, 0x4a6b9a, 0x9a4f3a, 0x7a5a8a][(p.id * 7) % 4], m = doorSkin(c), leaf = mesh(rbox(p.w - .06, h, .07, .02), m, { at: [p.w / 2, h / 2, 0] }), pan = [.3, .7].map(u => mesh(rbox(p.w * .62, h * .3, .085, .02), m, { at: [p.w / 2, h * u, 0], line: false })), knob = [-1, 1].map(z => mesh(new T.SphereGeometry(.045, 10, 8), 0xffd98a, { at: [p.w - .14, 1.02, z * .08], line: false })); m.u.dh.value = h; const v = new T.Group(); v.add(leaf, ...pan, ...knob); bake(v); g.add(v); const a = p.wall.along === 'x'; g.position.set(a ? p.c - p.w / 2 + .03 : p.wall.at, p.k * F + .015, a ? p.wall.at : p.c + p.w / 2 - .03); g.rotation.y = a ? 0 : Math.PI / 2; this.g.add(g); return { p, g, v, m, c: new T.Color(c), s: a ? (p.wall.at < 0 ? 1 : -1) * (p.wall.a1 < 0 ? -1 : 1) : 1 }; }); this.panes = t.ports.filter(p => p.kind === 'window'); }
  update(night, time) {
    const t = this.t; for (let k = 0; k < FLOORS; k++) if (this.seen[k] !== t.byFloor[k]) { this.seen[k] = t.byFloor[k]; const m = this.floors[k]; if (m) { this.g.remove(m); m.geometry.dispose(); } this.g.add(this.floors[k] = put(floorShape(t, k))); }
    for (const l of this.leaves) { const p = l.p; l.v.rotation.y = l.s * p.ajar * 1.75; const q = p.char || [0, 0], sh = t.shut(p), u = l.m.u, h0 = p.za?.T || 0, h1 = p.zb?.T || 0, cut = clamp((1 - p.hp) * .5, 0, .5); u.ca.value = Math.max(q[0], cut); u.cb.value = Math.max(q[1], cut); u.hot.value = clamp((Math.max(h0, h1) - 260) / 350, 0, 1); u.gap.value = sh ? clamp(((h0 > h1 ? p.za : p.zb)?.burning || 0) / 5, 0, 1) * (.75 + .25 * Math.sin(time * 9 + p.id) * Math.sin(time * 5.3)) : 0; } // a hot door shows before you open it
    this.panes.forEach((p, i) => { const a = p.wall.along === 'x', z = p.za || p.zb, off = p.open; P1.set(a ? p.c : p.wall.at, p.k * F + (p.y0 + p.y1) / 2, a ? p.wall.at : p.c); S1.set(a ? p.w : .02, p.y1 - p.y0, a ? .02 : p.w); if (off) S1.setScalar(0); M4.compose(P1, Q1.identity(), S1); this.glass.setMatrixAt(i, M4); const h = clamp((z.T - 60) / 420, 0, 1), s = z.S * .85; C1.setRGB(night ? .1 : .5, night ? .16 : .72, night ? .24 : .8).lerp(P2.set(.14, .13, .14) && C2.setRGB(.13, .12, .13), s).lerp(C3.setRGB(1, .42, .08), h * (.7 + .3 * Math.sin(time * 8 + i * 2))); this.glass.setColorAt(i, C1); }); this.glass.count = this.panes.length; this.glass.instanceMatrix.needsUpdate = true; this.glass.instanceColor.needsUpdate = true;
  }
}
const C2 = new T.Color(), C3 = new T.Color();
// The fire's map for the shader: burning, wet and burnt out in each cell, heat, soot and smoke in each room
class Map1 {
  load(t) { this.t = t; this.soot = new Float32Array(t.zones.length); t.zones.forEach((z, i) => this.soot[i] = clamp(z.T / 620, 0, 1)); this.near = new Float32Array(t.b.length); this.wide = new Float32Array(t.b.length); this.lit = new Float32Array(t.b.length); this.shine = new Float32Array(t.b.length); this.wait = 0; }
  // Char and firelight carried to the patches around each burnt or burning one, but never through a wall
  spread() {
    const t = this.t, { near, wide, lit } = this, R = 3; near.set(t.char); wide.set(t.char); lit.fill(0);
    for (let c = 0; c < t.b.length; c++) { const v = t.char[c], f = t.b[c]; if (v < .03 && f < .05) continue; const r = c % PER, i = r % NX, j = r / NX | 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= NX || y >= NZ) continue; const q = c + b * NX + a; if (t.zi[q] !== t.zi[c]) continue; const d = Math.hypot(a, b); if (d < 1.7) near[q] = Math.max(near[q], v * (1 - d * .32)); if (d < 3.1) { wide[q] = Math.max(wide[q], v * (1.05 - d * .3)); lit[q] += f * .34 / (1 + d * d); } } }
  }
  update(dt) {
    const t = this.t, a = U.cells.value.image.data, b = U.rooms.value.image.data, d = U.burns.value.image.data, k = 1 - Math.exp(-dt * 7); if ((this.wait -= dt) <= 0) { this.wait = .15; this.spread(); }
    t.zones.forEach((z, i) => { this.soot[i] = Math.min(1, this.soot[i] + dt * (clamp((z.T - 120) / 500, 0, 1) * .03 + z.S * .008)); });
    for (let c = 0; c < t.b.length; c++) { const i = c * 4, n = t.zi[c], z = t.zones[n]; this.shine[c] += (this.lit[c] - this.shine[c]) * k; a[i] = t.b[c] * 255; a[i + 1] = t.wet[c] * 255; a[i + 2] = (t.timber(c) ? t.slab[c] : 1) * 255; a[i + 3] = clamp(z.T / 800, 0, 1) * 255; b[i] = this.soot[n] * 255; b[i + 1] = z.S * 255; b[i + 2] = clamp(z.T / 800, 0, 1) * 255; b[i + 3] = Math.min(1, this.shine[c]) * 255; d[i] = t.char[c] * 255; d[i + 1] = this.near[c] * 255; d[i + 2] = Math.min(1, this.wide[c]) * 255; d[i + 3] = Math.min(1, this.shine[c]) * 255; }
    U.cells.value.needsUpdate = U.rooms.value.needsUpdate = U.burns.value.needsUpdate = true;
  }
}

// ---------- Flames ----------
// Soft sheets of flame that overlap and run into each other, so a burning floor reads as one body of fire. The shape comes from rising, twisting noise:
// tongues tear off at the top, no two are alike, and nothing has an outline. Hot rooms also get fire rolling along under the ceiling.
class Flames {
  constructor(smoke, n = 1100) {
    const g = new T.PlaneGeometry(1, 1, 1, 4).translate(0, .5, 0); this.a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.a.setUsage(T.DynamicDrawUsage); g.setAttribute('fa', this.a); this.n = n; const u = smoke.u;
    this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { t: U.tm, ce: U.ce, cd: U.cd, cc: U.cc, noise: u.noise, deep: u.deep, inv: u.inv, eye: u.eye, rooms: U.rooms, box: smoke.pic.box, near: u.near },
      vertexShader: `attribute vec4 fa;uniform float t,near;uniform vec3 eye;uniform sampler2D rooms;${CUTV}varying vec2 v,sz;varying vec3 vP;varying float ph,hot,kind,see;
void main(){v=uv;ph=fa.x;hot=fa.y;kind=fa.z;vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);sz=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));float D=distance(o.xyz,eye);
if((cc.x>.01&&dot(o.xyz-ce,cd)<cc.x-.2)||(fa.w>.5&&D>11.)){gl_Position=vec4(9.);see=0.;vP=vec3(0.);return;}
if(kind>.5)vP=o.xyz+vec3(position.x*sz.x,0.,(position.y-.5)*sz.y);
else{vec3 r=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])),up=normalize(mix(vec3(0.,1.,0.),vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),.3));float y=position.y,w=(sin(t*2.3+ph*40.)+.5*sin(t*5.1+ph*70.))*.13*y*y;vP=o.xyz+r*(position.x*sz.x+w*sz.y*.6)+up*(y*sz.y*(.9+.1*sin(t*6.7+ph*50.)));}
float k=clamp(floor((o.y+.02)/${F.toFixed(1)}),0.,${FLOORS - 1}.);vec2 c=vec2(clamp(o.x-(${X0.toFixed(1)}),.5,${NX}.-.5),clamp(o.z-(${Z0.toFixed(1)}),.5,${NZ}.-.5));vec4 q=texture2D(rooms,vec2(c.x/${NX}.,(k*${NZ}.+c.y)/${NZ * FLOORS}.));float S=q.g,my=mix(eye.y,vP.y,.65)-k*${F.toFixed(1)},lay=max(1.05,${(F - .2).toFixed(1)}-${(F - 1).toFixed(1)}*S);
see=exp(-(S*(.12+.5*S)*smoothstep(lay-.35,lay+.5,my)+S*S*.045)*max(0.,D-near)*.62);if(abs(o.x)>12.05||abs(o.z)>6.55)see=1.;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader: `precision highp float;uniform sampler2D noise,deep;uniform mat4 inv;uniform vec3 eye;uniform vec4 box;uniform float t;varying vec2 v,sz;varying vec3 vP;varying float ph,hot,kind,see;
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(noise,(i+f+.5)/128.).r;}
void main(){float x=(v.x-.5)*2.,y=v.y,f;
if(kind>.5){vec2 p=vP.xz,q=vec2(n(p*.9+vec2(t*.5,3.)),n(p*.9+vec2(9.,-t*.45)))-.5;p+=q*1.5;float a=n(p*1.5+vec2(-t*.7,t*.35))*.55+n(p*3.4+vec2(t*1.1,-t*.9))*.3+n(p*7.5+vec2(-t*1.9,t*1.4))*.15;vec2 e=1.-abs(vec2(x,y*2.-1.));f=(a-.9+hot*.72)*1.7*smoothstep(0.,.55,e.x)*smoothstep(0.,.55,e.y);}
else{vec2 m=vec2(x*sz.x*.5,y*sz.y);float w=n(vec2(m.x*1.2+ph*91.,m.y*.9-t*1.25+ph*37.))-.5,w2=n(vec2(m.x*2.7+ph*17.,m.y*2.1-t*2.4))-.5;m.x+=(w*.75+w2*.3)*(.15+y);
float a=n(vec2(m.x*3.+ph*53.,m.y*1.5-t*2.7+ph*11.))*.52+n(vec2(m.x*6.4-ph*23.,m.y*3.1-t*4.3))*.31+n(vec2(m.x*13.+ph*7.,m.y*6.3-t*6.6))*.17,xx=x+(w*.9+w2*.3)*y,b=1.-xx*xx;f=a*1.5+b*.42-y*(1.02+.35*sin(ph*60.))-.62;float foot=y*sz.y-(.05+xx*xx*.34+a*.16)*min(1.,sz.y*.8);f*=smoothstep(0.,.5,b)*smoothstep(0.,.25,1.-abs(x))*smoothstep(0.,.12,1.-y);f=min(f,foot*3.2);}
float glow=kind>.5?0.:max(0.,1.-x*x)*(1.-x*x)*(1.-y)*(1.-y)*smoothstep(0.,.1,y)*.1*hot;if(f<=0.&&glow<.004)discard;
float k=smoothstep(0.,.62,f)*mix(.72,1.,hot),al=smoothstep(0.,.2,k);vec3 c=mix(vec3(.5,.055,.008),vec3(.96,.27,.03),smoothstep(.02,.32,k));c=mix(c,vec3(1.,.58,.12),smoothstep(.3,.62,k));c=mix(c,vec3(1.,.87,.5),smoothstep(.62,1.,k));
vec4 q=inv*vec4((gl_FragCoord.xy-box.xy)/box.zw*2.-1.,texture2D(deep,(gl_FragCoord.xy-box.xy)/box.zw).r*2.-1.,1.);float D=distance(vP,eye),gap=distance(q.xyz/q.w,eye)-D;
float s=see*smoothstep(-.12,.22,gap)*smoothstep(.5,1.5,D);gl_FragColor=vec4((c*al+vec3(1.,.36,.06)*glow)*s,al*.8*s);}` }), n); this.m.frustumCulled = false; this.m.renderOrder = 6;
  }
  load(t) { this.t = t; this.list = []; for (let c = 0; c < t.b.length; c++) { const f = k => { const v = Math.sin((c + 1) * k) * 43758.5453; return v - Math.floor(v); }; this.list.push([f(12.9898), f(78.233), f(39.425), f(93.989)]); } this.high = new Float32Array(t.b.length); this.roof = new Float32Array(t.b.length); }
  update(dt) {
    const t = this.t; let i = 0; const add = (x, y, z, w, h, ph, hot, kind = 0, far = 0) => { if (i >= this.n) return; M4.makeScale(w, h, 1).setPosition(x, y, z); this.m.setMatrixAt(i, M4); this.a.setXYZW(i, ph, hot, kind, far); i++; }, e = Math.min(1, dt * 4), slow = Math.min(1, dt * 1.5);
    for (let c = 0; c < t.b.length; c++) {
      const v = this.high[c] += (t.b[c] - this.high[c]) * e, zo = t.zones[t.zi[c]], up0 = c + PER, roll = zo.o > .22 && !(up0 < t.b.length && t.holes[up0]) ? clamp((zo.T - 400) / 260, 0, 1) * clamp(.35 + t.b[c] * .9, 0, 1) : 0, ro = this.roof[c] += (roll - this.roof[c]) * slow; if (v < .05 && ro < .1) continue;
      const [x, y, z] = t.centre(c), [r, q, r2, q2] = this.list[c], fy = Math.floor((y + .05) / F) * F; if (ro > .1) add(x, fy + F - .42 - r * .1, z, 1.9, 1.9, r, ro, 1); if (v < .05) continue;
      const air = clamp((zo.o - .2) / .4, .3, 1), furn = t.items.find(b => b.zone === zo && x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3), up = furn ? (furn.y1 - y) * .7 : 0, h = Math.min(3.1 - up, (.55 + v * (1.1 + r2 * 1.5) + (zo.T > 480 ? .75 : 0)) * (.7 + r * .7) * air * (t.ledge[c] ? 1.2 : 1)), hot = .5 + air * .5;
      add(x + (r - .5) * .8, y + up - .16, z + (q - .5) * .8, .85 + v * (.8 + q2 * .5), h, r, hot); if (v > .35) add(x + (q2 - .5) * 1.1, y - .14, z + (r2 - .5) * 1.1, .6 + v * (.5 + r * .5), h * (.4 + q * .35), q, hot, 0, 1);
    }
    for (const p of t.ports) if (p.kind === 'window' && p.open) { const z = p.za || p.zb; if (z.T < 330 || !z.burning) continue; const k = clamp((z.T - 330) / 300, 0, 1), a = p.wall.along === 'x', s = p.wall.at > 0 ? 1 : -1; for (let j = 0; j < 4; j++) { const o = (j - 1.5) * .34, d = s * (.12 + (j % 2) * .22), f = (p.id * .37 + j * .29) % 1; add(a ? p.c + o : p.wall.at + d, p.k * F + .95 + (j % 2) * .5, a ? p.wall.at + d : p.c + o, 1.15 + k * .4, (1.2 + k * 2) * (j % 2 ? 1.15 : .85), f, 1); } }
    this.m.count = i; this.m.instanceMatrix.needsUpdate = this.a.needsUpdate = true;
  }
}
// ---------- Smoke ----------
// Drawn as a real volume. For each pixel it walks from the eye to whatever is behind, adding up the smoke on the way: a layer under each ceiling with
// a rolling underside, thicker and lower as the room fills, lit orange by fire and white by the headlamp. A quick first pass gives the distances.
class Smoke {
  constructor() {
    const N = 128, px = new Uint8Array(N * N * 4), rnd = new Uint8Array(N * N).map(() => Math.random() * 256); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; px[i] = rnd[y * N + x]; px[i + 1] = rnd[(y + 17) % N * N + (x + 37) % N]; px[i + 3] = 255; } const tx = new T.DataTexture(px, N, N, T.RGBAFormat); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.minFilter = tx.magFilter = T.LinearFilter; tx.needsUpdate = true;
    this.flat = cutaway(new T.MeshBasicMaterial({ colorWrite: false })); this.sets = new Map();
    this.u = { rooms: U.rooms, noise: { value: tx }, deep: { value: null }, inv: { value: new T.Matrix4() }, eye: { value: V() }, box: { value: new T.Vector4() }, tm: U.tm, nt: U.nt, near: { value: 0 }, lp: { value: V() }, ld: { value: V() }, lk: { value: 0 } };
    const plane = new T.PlaneGeometry(2, 2), flat = 'void main(){gl_Position=vec4(position.xy,0.,1.);}'; this.pic = { t: { value: null }, box: { value: new T.Vector4() } }; this.sc = new T.Scene(); this.oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // worked out at half size, then laid over the picture
    this.m = new T.Mesh(plane, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: this.pic, vertexShader: flat, fragmentShader: 'uniform sampler2D t;uniform vec4 box;void main(){gl_FragColor=texture2D(t,(gl_FragCoord.xy-box.xy)/box.zw);}' })); this.m.frustumCulled = false; this.m.renderOrder = 5;
    const march = new T.Mesh(plane, new T.ShaderMaterial({ blending: T.NoBlending, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;precision highp sampler2D;
uniform sampler2D rooms,noise,deep;uniform mat4 inv;uniform vec3 eye,lp,ld;uniform vec4 box;uniform float tm,nt,near,lk;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 v=texture2D(noise,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/${N}.).rg;return mix(v.x,v.y,f.z);}
vec4 room(vec3 p,float k){vec2 g=vec2(clamp(p.x-(${X0.toFixed(1)}),.5,${NX}.-.5),clamp(p.z-(${Z0.toFixed(1)}),.5,${NZ}.-.5))-.5,f=fract(g);g=floor(g)+clamp((f-.5)*3.+.5,0.,1.)+.5;return texture2D(rooms,vec2(g.x/${NX}.,(k*${NZ}.+g.y)/${NZ * FLOORS}.));}
void main(){vec2 uv=(gl_FragCoord.xy-box.xy)/box.zw;float z=texture2D(deep,uv).r;vec4 q=inv*vec4(vec3(uv,z)*2.-1.,1.);vec3 to=q.xyz/q.w-eye;float L=length(to);vec3 d=to/L;
vec3 a=(vec3(${X0.toFixed(1)},0.,${Z0.toFixed(1)})-eye)/d,b=(vec3(${X1.toFixed(1)},${TOP.toFixed(1)},${Z1.toFixed(1)})-eye)/d,lo=min(a,b),hi=max(a,b);float t0=max(0.,max(lo.x,max(lo.y,lo.z))),t1=min(L,min(hi.x,min(hi.y,hi.z)));if(t1<=t0){gl_FragColor=vec4(0.);return;}t1=min(t1,t0+17.);
float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),A=0.;vec3 C=vec3(0.);float was=t0;
for(int i=0;i<18;i++){float u=(float(i)+j)/18.,t=t0+(t1-t0)*u*(.35+.65*u),dt=t-was;was=t;if(i==17)dt+=t1-t;vec3 p=eye+d*t;float k=clamp(floor((p.y+.02)/${F.toFixed(1)}),0.,${FLOORS - 1}.);vec4 r=room(p,k);float S=r.g;if(S<.015)continue;
 float y=p.y-k*${F.toFixed(1)},lay=max(1.05,${(F - .2).toFixed(1)}-${(F - 1).toFixed(1)}*S);vec3 w=p*vec3(.8,1.5,.8)+vec3(tm*.16,-tm*.1,tm*.09);float n=n3(w)*.6+n3(p*vec3(2.1,3.,2.1)+vec3(-tm*.3,-tm*.35,tm*.22))*.4;n=smoothstep(.24,.76,n);
 float m=smoothstep(lay-.35,lay+.5,y+(n-.5)*1.1),den=(S*(.12+.5*S)*m*(.25+1.6*n)+S*S*.045*(.4+1.2*n))*mix(.16,1.,smoothstep(near*.55,near+.5,t));float e=1.-exp(-den*dt);
 vec3 c=mix(vec3(.31,.29,.27),vec3(.085,.075,.07),clamp(S*.75+r.b*.6,0.,1.))*(.45+1.1*n)*mix(1.,.7,nt);float fl=.85+.15*sin(tm*8.+p.x)*sin(tm*11.+p.z);c+=vec3(1.,.34,.06)*r.a*r.a*fl*(1.15-.22*y)*(.18+.5*n)+vec3(.8,.2,.03)*max(0.,r.b-.7)*n*n*1.1;
 vec3 v=p-lp;float ln=length(v),cone=smoothstep(.8,.97,dot(v/ln,ld));c+=vec3(1.,.93,.78)*cone*lk*(.08+.3*n)/(1.+ln*ln*.12);C+=c*e*(1.-A);A+=e*(1.-A);if(A>.985)break;}
gl_FragColor=vec4(C,A);}` })); march.frustumCulled = false; this.sc.add(march);
  }
  // Distances first, then the smoke itself, for one picture. Anything see-through sits on layer 1 and is left out of the distances.
  shoot(R, scene, c, x, y, w, h, near, lamp, on) {
    this.m.visible = on; if (!on) return; const pr = R.getPixelRatio(), k = Math.min(.5 * pr, Math.sqrt(6e5 / (w * h))), q = n => Math.max(32, Math.round(n * k / 32) * 32), W = q(w), H = q(h); let t = this.sets.get(c);
    if (!t) { t = { d: new T.WebGLRenderTarget(W, H, { depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }), p: new T.WebGLRenderTarget(W, H, { depthBuffer: false }) }; this.sets.set(c, t); } if (t.d.width !== W || t.d.height !== H) { t.d.setSize(W, H); t.p.setSize(W, H); }
    const u = this.u, m = c.layers.mask; u.deep.value = t.d.depthTexture; u.inv.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse).invert(); u.eye.value.setFromMatrixPosition(c.matrixWorld); u.box.value.set(0, 0, W, H); u.near.value = near; u.lk.value = lamp.intensity ? 1 : 0; u.lp.value.copy(lamp.position); u.ld.value.copy(lamp.target.position).sub(lamp.position).normalize();
    c.layers.set(0); scene.overrideMaterial = this.flat; R.setRenderTarget(t.d); R.clear(); R.render(scene, c); scene.overrideMaterial = null; c.layers.mask = m; R.setRenderTarget(t.p); R.render(this.sc, this.oc); R.setRenderTarget(null); this.pic.t.value = t.p.texture; this.pic.box.value.set(x * pr, y * pr, w * pr, h * pr);
  }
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
class Lines { // hoses drawn as short rods end to end, along a smooth curve through the chain
  constructor(n = 900) { this.n = n; this.m = new T.InstancedMesh(new T.CapsuleGeometry(1, 1, 3, 7), toon(0xffffff), n); this.m.frustumCulled = false; this.m.castShadow = true; this.m.setColorAt(0, new T.Color(1, 1, 1)); }
  update(s) {
    let i = 0; const rod = (a, b, r, c) => { P1.set(b.x - a.x, b.y - a.y, b.z - a.z); const n = P1.length(); if (n < .01 || i >= this.n) return; Q1.setFromUnitVectors(YU, P1.divideScalar(n)); M4.compose(P2.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), Q1, S1.set(r, n * .5, r)); this.m.setMatrixAt(i, M4); this.m.setColorAt(i, c); i++; }, mix = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
    for (const h of s.hoses) {
      const big = h.reel === 'supply', r = big ? .075 : h.on ? .05 : .04, c = C1.setHex(big ? 0xffb13d : [0xf1e0b8, 0x5fb0e8, 0x9fdc7a][h.id] || 0xf1e0b8), n = h.n; if (n.length) { const l = [...n, { x: h.p.x, y: h.p.y - h.r * .8, z: h.p.z }]; for (let j = 0; j < l.length - 1; j++) { const a = l[Math.max(0, j - 1)], b = l[j], d = l[j + 1], e = l[Math.min(l.length - 1, j + 2)], m = j === l.length - 2 ? 3 : 2; let was = b; for (let u = 1; u <= m; u++) { const k = u / m, q = { x: mix(a.x, b.x, d.x, e.x, k), y: mix(a.y, b.y, d.y, e.y, k), z: mix(a.z, b.z, d.z, e.z, k) }; rod(was, q, r, c); was = q; } } }
      const d = h.by; if (d && h.wet && d.own.mode === 'on') { const a = h.p, e = d.own.nozzle, f = d.f; let was = a; for (let u = 1; u <= 7; u++) { const k = u / 7, w = Math.sin(k * 3.14), q = { x: a.x + (e.x - a.x) * k - f.fwd.x * w * .3, y: a.y + (e.y - a.y) * k - w * .16, z: a.z + (e.z - a.z) * k - f.fwd.z * w * .3 }; rod(was, q, r * .9, c); was = q; } } // from the spool round behind the back to the nozzle
    } this.m.count = i; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}
// The spools. What is still wound on gets thinner as the hose runs out, and they turn as it goes.
class Spools {
  constructor() {
    this.g = new T.Group(); this.l = [0, 1, 2, 3].map(i => { const g = new T.Group(), big = i === 3, R = big ? .36 : .29, w = big ? .3 : .2, t = new T.Group(), col = big ? 0xe08a1e : 0xd8332a, hue = big ? 0xffb13d : [0xf1e0b8, 0x5fb0e8, 0x9fdc7a][i];
      for (const s of [-1, 1]) { t.add(mesh(rod(R, .025, R, 22), col, { at: [s * w / 2, 0, 0], rot: [0, 0, 1.57] })); for (let j = 0; j < 4; j++) t.add(mesh(rbox(.02, R * .5, .05, .008), 0xf4f6f4, { at: [s * (w / 2 + .02), Math.cos(j * 1.571) * R * .55, Math.sin(j * 1.571) * R * .55], rot: [j * 1.571, 0, 0], line: false })); } t.add(mesh(rod(.05, w + .1, .05, 10), 0x20242c, { rot: [0, 0, 1.57], line: false })); bake(t);
      const c = new T.Group(), full = mesh(rod(1, w - .03, 1, 20), hue, { rot: [0, 0, 1.57], line: false }), grooves = [-.3, -.1, .1, .3].map(u => mesh(new T.TorusGeometry(1, .025, 5, 20), 0x6b5a3a, { at: [u * w, 0, 0], rot: [0, 1.57, 0], line: false })); c.add(full, ...grooves); t.add(c);
      const f = new T.Group(); f.add(mesh(rbox(w + .12, .035, .05, .012), 0x20242c, { at: [0, R + .1, 0] })); for (const s of [-1, 1]) f.add(mesh(rbox(.025, R + .12, .05, .01), 0x20242c, { at: [s * (w / 2 + .05), (R + .1) / 2, 0], line: false })); bake(f); g.add(t, f); this.g.add(g); return { g, t, c, R, w }; });
  }
  update(s) { s.hoses.forEach((h, i) => { const o = this.l[h.reel === 'supply' ? 3 : i]; if (!o) return; o.g.position.copy(h.p); o.g.rotation.y = h.yaw; o.t.rotation.x = h.spin; const left = 1 - Math.min(1, h.len / h.max), r = .07 + (o.R - .1) * Math.sqrt(Math.max(.02, left)); o.c.scale.set(1, r, r); }); }
}
// Fallen boards, joists and ceiling
class Bits {
  constructor(n = 180) { this.n = n; this.m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), toon(0xffffff), n); this.m.frustumCulled = false; this.m.castShadow = true; this.m.setColorAt(0, new T.Color(1, 1, 1)); this.e = new T.Euler(); }
  update(s, t) { const l = s.rubble.l; let i = 0; for (const c of l) { if (i >= this.n) break; Q1.setFromEuler(this.e.set(...c.a)); M4.compose(P1.set(c.x, c.y, c.z), Q1, S1.set(...c.s)); this.m.setMatrixAt(i, M4); const thin = c.s[1] < .045, k = clamp(c.hot * (.75 + .25 * Math.sin(t * 6 + c.c * 20)), 0, 1); C1.setHex(thin ? 0x8f887a : c.c < .5 ? 0x2a211c : 0x3b2c22).lerp(C2.setHex(0xff6a1a), k * .7); this.m.setColorAt(i, C1); i++; } this.m.count = i; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; }
}
class Drops {
  constructor(n = 430) { this.n = n; this.m = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshBasicMaterial({ color: 0xffffff }), n); this.m.frustumCulled = false; this.m.setColorAt(0, new T.Color(1, 1, 1)); }
  update(s, night, k) { let i = 0; for (const d of s.drops) { if (i >= this.n) break; const v = Math.hypot(d.vx, d.vy, d.vz) || 1, jet = d.kind === 'straight'; Q1.setFromUnitVectors(YU, P1.set(d.vx / v, d.vy / v, d.vz / v)); const r = jet ? .055 + d.L * .03 : d.kind === 'fog' ? .035 + d.t * .14 : .08 + d.t * .9; S1.set(r, jet ? Math.max(r, v * .021) : r, r); const u = (k - 1) / 60; M4.compose(P2.set(d.x + d.vx * u, d.y + d.vy * u, d.z + d.vz * u), Q1, S1); this.m.setMatrixAt(i, M4); this.m.setColorAt(i, d.kind === 'powder' ? C1.setRGB(.95, .93, .86) : C1.setRGB(jet ? .62 : .78, jet ? .9 : .95, 1)); if (night) this.m.setColorAt(i, C1.multiplyScalar(.75)); i++; } this.m.count = i; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}
// What each firefighter carries, moved with their hands
// What a firefighter sees of themselves: gloves, sleeves and whatever they are holding. Built small and close to the eye so walls never cut through it.
class Hands {
  constructor(d) {
    this.d = d; const g = this.g = new T.Group(), L = Art.LOOK[d.look], kit = new Kit(d), K = this.k = .5; g.scale.setScalar(K); this.tools = { axe: kit.axe, ext: kit.ext, gun: kit.gun }; for (const n in this.tools) g.add(this.tools[n]); kit.gun.add(mesh(rod(.043, .7, .043, 10), 0xf1e0b8, { at: [.03, -.17, .38], rot: [1.15, 0, 0] })); this.reel = [0xf1e0b8, 0x5fb0e8, 0x9fdc7a];
    this.arms = [1, -1].map(s => { const a = new T.Group(); a.add(mesh(new T.SphereGeometry(.068, 14, 10), L.glove), mesh(rbox(.11, .075, .12, .03), L.glove, { at: [0, 0, -.045] }), mesh(rbox(.045, .05, .1, .02), L.glove, { at: [-s * .06, .035, -.02], rot: [0, s * .5, 0] }), mesh(rod(.075, .09, .07, 14), L.glove, { at: [0, 0, .09], rot: [1.57, 0, 0] }), mesh(rod(.1, .62, .078, 14), L.suit, { at: [0, 0, .43], rot: [1.57, 0, 0] }), mesh(rod(.087, .05, .085, 14), 0xe8ff7a, { at: [0, 0, .2], rot: [1.57, 0, 0], line: false })); g.add(a); return a; });
    this.legs = [0, .17].map(x => { const a = new T.Group(); a.add(mesh(rod(.095, .62, .075, 14), 0xffffff, { at: [0, -.3, 0] }), mesh(rbox(.13, .12, .26, .05), 0x3a2c22, { at: [0, -.66, -.05] })); a.position.set(.5 + x, .3 - x * .3, -.5 + x * .3); a.rotation.set(-.3, 0, .16); g.add(a); return a; });
    for (const a of this.arms) a.scale.setScalar(.74); const ink = []; g.traverse(m => { m.castShadow = false; m.frustumCulled = false; if (m.material && m.material.side === T.BackSide) ink.push(m); }); for (const m of ink) m.parent.remove(m); /* outlines are far too thick this close */ g.visible = false; this.at = V(.3, -.36, -.6); this.r = V(.95, .25, -.15); this.step = 0;
  }
  update(s, t, dt) {
    const d = this.d, o = d.own, h = o.hose, wet = h && h.wet, load = o.load, n = load ? '' : wet ? 'gun' : o.tool, e = Math.min(1, dt * 14), v = d.g ? Math.hypot(d.f.v.x, d.f.v.z) : 0; this.step += v * dt * 3.1; for (const k in this.tools) this.tools[k].visible = k === n; if (n !== this.was) { this.was = n; this.at.y -= .35; } this.legs.forEach(a => a.visible = !!load); if (load && this.who !== load) { this.who = load; for (const a of this.legs) a.children[0].material = toon(Art.LOOK[load.look].leg); }
    const at = P1, r = P2; let fast = e; if (n === 'axe') { at.set(.3, -.36, -.74); r.set(.95, .3, -.12); if (o.swing > 0) { const u = 1 - o.swing / .52; fast = Math.min(1, dt * 30); if (u < .5) { at.set(.24, -.12, -.5); r.set(1.75, .15, -.1); } else { at.set(.08, -.2, -.82); r.set(-.25, .1, .05); } } }
    else if (n === 'ext') { at.set(.25, -.17, o.puff ? -.78 : -.72); r.set(o.puff ? .02 : -.12, .08, 0); } else if (n === 'gun') { at.set(.21, -.3, -.7); r.set(.12, .06, 0); this.on = h.on; if (h.on) { at.set(.13, -.24, -.66); r.set(.02 + Math.sin(t * 41) * .006, .03 + Math.sin(t * 37) * .006, 0); at.z += Math.sin(t * 55) * .004; } } else at.set(.2, -.3, -.5);
    this.at.lerp(at, fast); this.r.lerp(r, fast); const b = Math.min(1, v / 2.5) * .016; this.bx = Math.sin(this.step) * b; this.by = -Math.abs(Math.cos(this.step)) * b; this.n = n;
  }
  pose(c) {
    const o = this.d.own, g = this.g; g.visible = o.mode === 'on'; if (!g.visible) return; g.position.copy(c.position); g.quaternion.copy(c.quaternion); const x = this.at.x + this.bx, y = this.at.y + this.by, z = this.at.z, m = this.tools[this.n], arm = (a, hx, hy, hz, ex, ey, ez) => { a.visible = true; a.position.set(hx, hy, hz); S1.set(ex - hx, ey - hy, ez - hz).normalize(); a.quaternion.setFromUnitVectors(ZU, S1); }, on = (px, py, pz) => S1.set(px, py, pz).applyEuler(m.rotation).add(m.position), [R, L] = this.arms;
    if (!m) { arm(R, .3 + this.bx, -.3 + this.by, -.5, .62, -.75, .1); L.visible = false; return; } m.position.set(x, y, z); m.rotation.set(this.r.x, this.r.y, this.r.z); const grip = this.n === 'axe' ? [[0, 0, -.18], [0, 0, .22]] : this.n === 'ext' ? [[0, .05, .02], [-.09, -.32, .0]] : [[0, -.09, .03], [-.02, -.05, -.17]]; let q = on(...grip[0]); arm(R, q.x, q.y, q.z, .55, -.8, .05); q = on(...grip[1]); arm(L, q.x, q.y, q.z, -.5, -.85, .0); if (this.d.own.hose && this.n === 'axe') L.visible = false; // the left hand has the reel
  }
}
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
    const free = o.mode === 'on' && !o.load, h = o.hose; const bare = !h || h.kind === 'dry'; this.axe.visible = free && bare && o.tool === 'axe'; this.ext.visible = free && bare && o.tool === 'ext'; this.gun.visible = free && !!h && h.wet; if (this.axe.visible) at(this.axe, o.head || S1.copy(d.f.fwd).addScaledVector(YU, -.28).clone(), o.head ? P2.copy(d.f.fwd).multiplyScalar(-1).addScaledVector(YU, .4).clone() : YU); if (this.ext.visible) at(this.ext, o.puff ? o.aim : d.f.fwd); if (this.gun.visible) { at(this.gun, h.on ? o.aim : d.f.fwd); this.gun.position.copy(o.nozzle); }
    this.lamp.visible = on; this.lamp.position.set(d.p.hd.x, d.p.hd.y + .06, d.p.hd.z).addScaledVector(d.f.fwd, .33); if (d.own.mode === 'down') this.lamp.visible = Math.sin(performance.now() * .012) > 0; // a downed firefighter's lamp blinks
  }
}
globalThis.FireArt = { House, Map1, Flames, Smoke, Truck, Lines, Spools, Bits, Drops, Kit, Hands, street, U, wall };
})();
