// The fire rescue's models: the building and its street, flames, smoke, the ladder truck, hoses and tools.
(function () {
const T = THREE, { mesh, rod, rbox, toon, steps, textPlane, glow, lineMat, LOOK, V } = Art, { F, FLOORS, X0, X1, Z0, Z1, NX, NZ, PER, TOP, SILL, HEAD, EDGE, FLIGHT, WT, SEG, TRUCK, AMB, HYDRANT, INLET, RACK, OUTLETS, PIPE } = Fire;
const M4 = new T.Matrix4(), Q1 = new T.Quaternion(), E1 = new T.Euler(), P1 = V(), P2 = V(), S1 = V(), YU = V(0, 1, 0), ZU = V(0, 0, 1), C1 = new T.Color(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
  // A length of timber from one point to another
  beam(a, b, w, h, col) { const d = P1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize().clone(), u = P2.crossVectors(d, Math.abs(d.y) > .9 ? ZU : YU).normalize().clone(), v = S1.crossVectors(u, d).clone(), at = (p, i, j) => [p[0] + u.x * w * i + v.x * h * j, p[1] + u.y * w * i + v.y * h * j, p[2] + u.z * w * i + v.z * h * j]; for (const [i0, j0, i1, j1, n] of [[-1, 1, 1, 1, v], [1, -1, -1, -1, v.clone().negate()], [1, 1, 1, -1, u], [-1, -1, -1, 1, u.clone().negate()]]) this.quad(at(a, i0, j0), at(a, i1, j1), at(b, i1, j1), at(b, i0, j0), [n.x, n.y, n.z], ...col); this.quad(at(b, -1, 1), at(b, 1, 1), at(b, 1, -1), at(b, -1, -1), [d.x, d.y, d.z], ...col); }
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
vec3 ember=vec3(0.);
// What is left of a floor here: 1 sound, 0 gone. Noise at three sizes eats into it, so no two holes have the same edge.
float left(vec3 p){return (look(cells,p).b-.42)/.58;}
float gnaw(vec2 p){return n21(p*1.25+3.7)*.5+n21(p*3.4+9.1)*.32+n21(p*10.7)*.18;}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
${CUT('vW')}
float rim=0.;{float kq=floor(vK.x+.5);if(vK.y>.5&&(kq==2.||kq==4.||kq==5.||kq==10.||kq==3.)&&abs(vO.y)>.0){float up=vO.y;vec3 q=vW;bool ceil5=kq==5.&&up<-.5,jo=kq==10.;if(ceil5||jo)q.y=vW.y+.6;else if(up<0.)q.y+=.3;else q.y+=.05;
 float w=look(cells,q).b,g=gnaw(vW.xz)-.5;float lim=ceil5?.70:jo?.46:.39,am=ceil5?.95:jo?.42:.62;if(jo)g=gnaw(vec2(vW.z*1.7,floor(vW.x*2.)*3.1))-.5;float d=w+g*am-lim;if(w<.985&&d<0.)discard;rim=w<.985?smoothstep(.13,.0,d):0.;}}
{ float kd=floor(vK.x+.5);vec3 o=normalize(vO);bool side=abs(o.y)<.5;float u=abs(o.x)>.5?vW.z:vW.x;float y=vW.y;vec3 c=diffuseColor.rgb;
 if(kd==1.){vec2 b=vec2(u/.62,y/.27);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float m=step(.06,f.x)*step(.12,f.y);float r=h21(floor(b));c*=mix(.82,1.,m)*(r>.86?.88:r<.1?1.1:1.);}
 else if(kd==2.){vec2 b=vec2(vW.x*.55+floor(vW.z/.32)*.37,vW.z/.32);c*=mix(.8,1.,step(.07,fract(b.y))*step(.02,fract(b.x)))*(.93+.14*h21(floor(b)));}
 else if(kd==3.){vec2 b=vW.xz/1.6;c*=mix(.9,1.,step(.025,fract(b.x))*step(.025,fract(b.y)));}
 else if(kd==4.){float e=abs(vW.z);c*=e>1.08&&e<1.2?1.35:1.;}
 else if(kd==0.&&side&&vK.y>.5){float f=mod(y+.001,${F.toFixed(1)});c*=f<.16?.72:f<.95?.86:f<1.?.7:1.;}
 else if(kd==8.){c*=.96+.08*step(.5,n21(vW.xz*.7));}
 else if(kd==11.){c*=.9+.2*n21(vec2(u,y)*vec2(2.,9.)+vW.zx);}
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
   c=mix(c,vec3(.03,.022,.02),rim*.95);ember+=vec3(1.,.33,.05)*smoothstep(.55,1.,rim)*(.35+.25*sin(tm*3.+vW.x*5.+vW.z*4.))*smoothstep(.02,.4,r.b+s.r)*(1.-smoothstep(.1,.4,s.g));
   if(o.y>.5){float w=1.-(s.b-.42)/.58;if(w>.3){vec3 vb=blocks(vW.xz*2.3+3.);float g=smoothstep(.09,.0,vb.x)*smoothstep(.35,.75,w),br=smoothstep(.55,.95,w);c=mix(c,vec3(.02,.015,.015),g*.95);c*=1.-.28*br*vb.y;ember+=vec3(1.,.36,.06)*g*br*(.55+.25*sin(tm*4.+vW.x*3.));}} // boards about to go: black gaps with the fire below showing through
   if(side&&kd==0.&&abs(o.y)<.1){float pl=smoothstep(.0,.05,ch-.62+(ns-.5)*.75+(ns2-.5)*.25)*step(.35,hi+ns*.4);if(pl>0.){float sl=fract(y/.075),st=step(.88,fract(u/.42));vec3 lath=mix(vec3(.018,.014,.013),vec3(.12,.075,.045)*(.6+.7*h21(vec2(floor(y/.075),floor(u*1.3)))),step(.3,sl));lath=mix(lath,vec3(.075,.05,.035),st*step(sl,.3));c=mix(c,lath,pl);ember+=vec3(1.,.3,.05)*pl*step(sl,.3)*smoothstep(.45,.9,r.b)*n21(vec2(u,y)*3.+tm*.2)*.5;}} // plaster falls away in sheets and leaves the laths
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
const wood = {}, NONE = new T.DataTexture(new Uint8Array(4), 1, 1, T.RGBAFormat); NONE.needsUpdate = true;
function doorSkin(c) {
  const u = { dmg: { value: NONE }, cuts: { value: Array.from({ length: 12 }, () => new T.Vector4()) }, lens: { value: new Float32Array(12) }, nCut: { value: 0 }, dw: { value: 1.5 }, ce: U.ce, cd: U.cd, cc: U.cc, ca: { value: 0 }, cb: { value: 0 }, hot: { value: 0 }, gap: { value: 0 }, dh: { value: 2.4 }, tm: U.tm }, m = new T.MeshToonMaterial({ color: c, gradientMap: steps }); m.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vN2;varying vec3 vCut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vN2=normal;vCut=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float ca,cb,hot,gap,dh,tm;${CUTV}varying vec3 vCut;varying vec3 vL;varying vec3 vN2;vec3 em2=vec3(0.);float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
vec3 blocks(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));float q=hh(i+g);vec2 o=g+.5+(vec2(q,hh(i+g+19.7))-.5)*.8-f;float d=dot(o,o);if(d<a){b=a;a=d;k=q;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),k,0.);}
${wood.WOOD.u}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
${CUT('vCut')}
{float k=vN2.z>.3?cb:vN2.z<-.3?ca:max(ca,cb);${wood.WOOD.f}float hi=vL.y/dh,n=nn(vL.xy*2.6)*.6+nn(vL.xy*7.)*.4;float v=k*1.75-(1.-hi)*.85+(n-.5)*.35*smoothstep(0.,.1,k);vec3 c=diffuseColor.rgb;c=mix(c,c*vec3(.62,.42,.26),smoothstep(-.05,.2,v)*step(.01,k));c=mix(c,vec3(.055,.043,.04),smoothstep(.22,.5,v));
float cr=0.,hc=0.;if(v>.4){vec3 vb=blocks(vL.xy*vec2(11.,7.5));cr=smoothstep(.1,.015,vb.x)*smoothstep(.5,.85,v);hc=smoothstep(.5,.75,nn(vL.xy*2.2+vec2(0.,tm*.12)));c*=1.-.55*cr;c+=vec3(.045)*vb.y*smoothstep(.5,.8,v);}diffuseColor.rgb=c;em2+=vec3(1.,.28,.04)*(cr*hot*hc*(.8+.3*sin(tm*4.+vL.y*5.))+smoothstep(.05,.0,vL.y)*gap*1.4);}`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em2;'); }; return m;
}
const put = (s, m = wall) => { const o = new T.Mesh(s.geo(), m); o.castShadow = o.receiveShadow = true; return o; };

// ---------- The building ----------
const PAPER = [0xe8d3a8, 0xa9cfc4, 0xe3b4a2, 0xb9c4e0, 0xd9d08f, 0xc9b1d6], BRICK = [0x9a5446, 0xb0624c, 0xb0624c, 0xb0624c, 0xa85a48], TRIM = 0xf1e7d0, SOFA = [0x3f8f8a, 0xc0563f, 0x5a6fb0, 0xc79a3a];
const paper = z => z.n === 0 ? 0xc4cbc8 : z.n === 1 || z.kind === 'laundry' ? 0xbfb8a8 : z.n === 2 || z.kind === 'lobby' ? 0xdccfae : z.kind === 'bath' ? 0xd3e4e8 : z.kind === 'kitchen' ? 0xeee6cf : PAPER[(z.unit * 5 + (z.kind === 'bed' ? z.n : 0)) % 6];
const RUG = [0x8a4a52, 0x4f6f8f, 0x6f8a5a, 0xb08a4f], CARPET = [0x6f7fa0, 0x8a6f8f, 0x6f8f7a, 0xa08a6f], PAINT = [[0x9fc7e8, 0x5f8f4f], [0xf2c58a, 0x8a4f3a], [0x2f4f7a, 0xd9d4c4], [0xe8d9b0, 0x4f6f6a], [0xd98a6a, 0x3a3a52], [0xbfd9c9, 0x7a5a3a]];
const floorOf = z => z.n < 2 ? [0x9aa3a3, 3] : z.n === 2 ? [z.k ? 0x7a3f46 : 0x8a8f94, z.k ? 4 : 3] : z.kind === 'lobby' ? [0x8a8f94, 3] : z.kind === 'bath' ? [0xc4d2d6, 3] : z.kind === 'kitchen' ? [0xc9bfa6, 3] : z.kind === 'laundry' ? [0xa9b0b0, 3] : z.kind === 'bed' ? [CARPET[z.hue || 0], 4] : [z.unit % 2 ? 0xb98452 : 0xa8743f, 2];
function floorShape(t, k) {
  const s = new Shape(), y = k * F, at = (x, z) => t.zoneAt(clamp(x, X0 + .2, X1 - .2), y + 1, clamp(z, Z0 + .2, Z1 - .2));
  for (const z of t.zones) { if (z.k !== k) continue; // floors and ceilings
    const [col, kind] = floorOf(z), hole = z.n === 0, z0 = hole && k ? FLIGHT.z0 : z.z0; s.quad([z.x0, y, z.z1], [z.x1, y, z.z1], [z.x1, y, z0], [z.x0, y, z0], [0, 1, 0], col, kind, 1);
    if (k && !hole) { s.quad([z.x0, y - .025, z0], [z.x1, y - .025, z0], [z.x1, y - .025, z.z1], [z.x0, y - .025, z.z1], [0, -1, 0], 0x5a4030, 2, 1); for (let x = z.x0 + .25; x < z.x1; x += .5) s.box(x - .035, x + .035, y - .17, y - .026, z0, z.z1, (ax, g) => ax === 2 || ax === 1 && g > 0 ? null : [0x6b4c34, 10, 1]); // boards, and the joists that carry them
      const l = t.cellsOf(z); for (const c of l) if (t.holes[c]) { const [cx, , cz] = t.centre(c), r = i => { const v = Math.sin(c * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); }; for (const [d, ok, X] of [[-1, cx > z.x0 + 1, 1], [1, cx < z.x1 - 1, 1], [-NX, cz > z0 + 1, 0], [NX, cz < z.z1 - 1, 0]]) { if (!ok || t.holes[c + d] || r(d) < .38) continue; const g = Math.sign(d), v = .25 + r(d + 9) * .5, o = (r(d + 3) - .5) * .7, dip = .15 + r(d + 5) * .75, e = X ? [cx + g * .62, y - .09, cz + o] : [cx + o, y - .09, cz + g * .62], f = X ? [cx + g * (.62 - v), y - .09 - dip, cz + o + (r(d + 7) - .5) * .3] : [cx + o + (r(d + 7) - .5) * .3, y - .09 - dip, cz + g * (.62 - v)]; s.beam(e, f, .035 + r(d + 1) * .02, .05 + r(d + 2) * .03, [0x2a1c14, 11, 1]); } } } // broken ends hang down into the hole
    const c0 = hole && k < FLOORS - 1 ? FLIGHT.z0 : z.z0, c = y + F - .18; s.quad([z.x0, c, c0], [z.x1, c, c0], [z.x1, c, z.z1], [z.x0, c, z.z1], [0, -1, 0], 0xe9e4d6, 5, 1); if (hole && k < FLOORS - 1) s.quad([z.x1, c, c0], [z.x0, c, c0], [z.x0, y + F, c0], [z.x1, y + F, c0], [0, 0, -1], 0xc4cbc8, 5, 1);
  }
  const list = t.byFloor[k].filter(b => !(b.wall && b.wall.ports.some(q => q.kind === 'breach'))); for (const w of t.walls) if (w.k === k && w.ports.some(q => q.kind === 'breach')) list.push(...t.pieces({ ...w, real: w, ports: w.ports.map(q => { if (q.kind !== 'breach') return q; const g = ring(w, q); return { ...q, c: (g.a0 + g.a1) / 2, w: g.a1 - g.a0, y1: g.y1 }; }) }));
  for (const b of list) {
    if (b.port) continue;
    if (b.wall) { const w = b.wall; const m = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]; s.box(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, (ax, sg) => { if (ax === 1) return [TRIM, 0, 1]; const x = m[0] + (ax === 0 ? sg * .4 : 0), z = m[1] + (ax === 2 ? sg * .4 : 0); if (!t.inside(x, y + 1, z)) return [BRICK[k], 1, 0]; if ((ax === 0) === (w.along === 'x')) return [TRIM, 0, 1]; return [paper(at(x, z)), 0, 1]; }); }
    else if (b.furn) furn(s, b); else if (b.rail) { const n = b.x1 - b.x0 > .5; s.box(b.x0, b.x1, b.y1 - .07, b.y1, b.z0, b.z1, [0x3d4a55, 0, 1]); if (n) for (let x = b.x0 + .1; x < b.x1; x += .32) s.box(x - .02, x + .02, b.y1 - 1.05, b.y1 - .05, b.z0 + .03, b.z1 - .03, [0x3d4a55, 0, 1]); }
    else if (k * F + F > b.y0 && b.core) s.box(b.x0, b.x1, Math.max(b.y0, y), Math.min(b.y1, y + F), b.z0, b.z1, [0xb4bcb9, 0, 1]);
  }
  if (k < FLOORS - 1) { const n = 11, d = (FLIGHT.z0 - FLIGHT.z1) / n, r = FLIGHT.rise / n, c = [0x8f9898, 3, 1], e = [0xe2b93b, 0, 1]; // two flights and the landing between them
    const gone = (z, col) => t.holes[k * PER + clamp(Math.floor(z - Z0), 0, 4) * NX + col], run = (a0, a1, b0, b1, z0, z1, c, col) => { const p = !gone((z0 + z1) / 2, col), q = !gone((z0 + z1) / 2, col + 1), m = a0 + 1; if (p && q) s.box(a0, a1, b0, b1, z0, z1, c); else if (p) s.box(a0, m - .06 - rnd1(k + col, z0) * .22, b0, b1, z0, z1, c); else if (q) s.box(m + .06 + rnd1(k + col + 3, z0) * .22, a1, b0, b1, z0, z1, c); };
    for (let i = 0; i < n; i++) { const a = FLIGHT.z0 - i * d, h = y + (i + 1) * r; run(-12, -10.05, h - .3, h, a - d, a, c, 0); run(-12, -10.05, h - .05, h + .005, a - .06, a + .005, e, 0); const b = FLIGHT.z1 + i * d, g = y + FLIGHT.rise + (i + 1) * r; run(-9.95, -8, g - .3, g, b, b + d, c, 2); run(-9.95, -8, g - .05, g + .005, b - .005, b + .06, e, 2); }
    for (let i = 0; i < 4; i++) for (const [z0, z1] of [[Z0, -5.5], [-5.5, FLIGHT.z1]]) if (!gone((z0 + z1) / 2, i)) s.box(X0 + i, X0 + i + 1, y + FLIGHT.rise - .2, y + FLIGHT.rise, z0, z1, c);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const q = k * PER + j * NX + i; if (!t.holes[q]) continue; const [x, h, z] = t.stepAt(q); for (let b = 0; b < 3; b++) { const v = rnd1(q, b), sd = i % 2 ? 1 : -1; s.beam([x + sd * .55, h - .15, z + (b - 1) * .3], [x + sd * (.3 - v * .45), h - .2 - v * .35, z + (b - 1) * .3 + (rnd1(q, b + 5) - .5) * .2], .011, .011, [0x4a2c1c, 0, 1]); } } // bent reinforcing bars where a piece has dropped out
  }
  for (const d of t.decor) if (d.zone.k === k && !d.gone) trim(s, d, y);
  // frames round every opening, and what fills the wall outside
  for (const w of t.walls) if (w.k === k) for (const p of w.ports) { if (p.full) continue; if (p.kind === 'breach') { gap(s, w, p, y, w.along === 'x' ? [paper(at(p.c, w.at - .4)), paper(at(p.c, w.at + .4))] : [paper(at(w.at - .4, p.c)), paper(at(w.at + .4, p.c))]); continue; } if (p.kind === 'shaft') continue; if (p.kind === 'door' && p.burnt) stub(s, w, p, y); const g = .07, d = WT + .045, a0 = p.c - p.w / 2, a1 = p.c + p.w / 2, y0 = y + p.y0, y1 = y + p.y1, col = p.kind === 'window' ? TRIM : p.stair ? 0x5d6b75 : 0x7d5a3a, B = (a, b, c, e, dd = d) => w.along === 'x' ? s.box(a, b, c, e, w.at - dd, w.at + dd, [col, 0, 1]) : s.box(w.at - dd, w.at + dd, c, e, a, b, [col, 0, 1]);
    B(a0 - g, a0 + .02, y0, y1); B(a1 - .02, a1 + g, y0, y1); B(a0 - g, a1 + g, y1 - .02, y1 + g); if (p.kind === 'window') { B(a0 - .14, a1 + .14, y0 - .1, y0 + .02, WT + .13); if (!p.open) { B(p.c - .03, p.c + .03, y0, y1, .035); B(a0, a1, y0 + .72, y0 + .77, .035); } } }
  if (k) for (const [a, b, c, d] of [[X0 - .2, X1 + .2, Z1, Z1 + .2], [X0 - .2, X1 + .2, Z0 - .2, Z0], [X1, X1 + .2, Z0, Z1], [X0 - .2, X0, Z0, Z1]]) s.box(a, b, y - .16, y + .04, c, d, [TRIM, 0, 0]); return s;
}
// A hole through a partition. Round the way through, the wall is cut back to a ragged line, different every time, with studs and laths left sticking out.
const rnd1 = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
function ring(w, p) { let lo = w.a0, hi = w.a1; for (const q of w.ports) { if (q === p) continue; if (q.c < p.c) lo = Math.max(lo, q.c + q.w / 2 + .1); else hi = Math.min(hi, q.c - q.w / 2 - .1); } const a = p.c - p.w / 2, b = p.c + p.w / 2; return { a0: Math.max(lo, a - .5), a1: Math.min(hi, b + .5), y1: 3.1 }; }
function gap(s, w, p, y, col) {
  const g = ring(w, p), W = p.w / 2, d = WT, X = w.along === 'x', N = 48, D = 0x1f1712, R = i => rnd1(p.id + 3.1, i), P = (a, h, z) => X ? [a, y + h, w.at + z] : [w.at + z, y + h, a], n3 = z => X ? [0, 0, z] : [z, 0, 0], l = [], r0 = R(77) * 6.28, r1 = R(78) * 6.28;
  for (let i = 0; i <= N; i++) { const u = i / N, th = Math.PI * u, cs = Math.cos(th), sn = Math.sin(th), room = cs > 0 ? g.a1 - p.c - .04 : p.c - g.a0 - .04, wob = .5 + .28 * Math.sin(u * 9 + r0) + .22 * Math.sin(u * 23 + r1), k = clamp(wob * .85 + (R(i) - .5) * .42 - (R(i + 200) > .8 ? .3 : 0), 0, .97), bx = W + (room - W) * k, by = 2.2 + (g.y1 - .06 - 2.2) * k, q = 1 / Math.pow(Math.pow(Math.abs(cs), 3) + Math.pow(sn, 3), 1 / 3); l.push([p.c + clamp(cs * q, -1, 1) * bx, Math.max(0, clamp(sn * q, 0, 1) * by)]); }
  const O = ([a, h]) => { const dx = a - p.c, k = Math.max(Math.abs(dx) / (dx > 0 ? g.a1 - p.c : p.c - g.a0), h / g.y1, .001); return [p.c + dx / k, h / k]; }, face = (z, c) => { for (let i = 0; i < N; i++) { const a = l[i], b = l[i + 1], A = O(a), B = O(b), v = [P(...a, z), P(...A, z), P(...B, z), P(...b, z)]; const flip = (z > 0) === X; s.quad(...(flip ? v : v.reverse()), n3(Math.sign(z)), c, 0, 1); const e = Math.abs(A[0] - B[0]) > .01 && Math.abs(A[1] - B[1]) > .01 ? [A[0] > p.c ? g.a1 : g.a0, g.y1] : null; if (e) { const t = [P(...A, z), P(...e, z), P(...B, z), P(...A, z)]; s.quad(...(flip ? t : t.reverse()), n3(Math.sign(z)), c, 0, 1); } } };
  face(d, col[1]); face(-d, col[0]); for (let i = 0; i < N; i++) { const a = l[i], b = l[i + 1], nx = p.c - (a[0] + b[0]) / 2, ny = 1.1 - (a[1] + b[1]) / 2, m = Math.hypot(nx, ny) || 1, v = [P(...a, -d), P(...a, d), P(...b, d), P(...b, -d)]; s.quad(...(X ? v.reverse() : v), X ? [nx / m, ny / m, 0] : [0, ny / m, nx / m], D, 11, 1); }
  for (let i = 0; i < 9; i++) { const e = l[2 + (R(i + 30) * (N - 4) | 0)], sd = Math.sign(e[0] - p.c) || 1, v = .1 + R(i + 40) * .42, z = (R(i + 50) - .5) * .1; if (e[1] < .15) continue; s.beam(P(e[0] + sd * .1, e[1], z), P(e[0] - sd * v, e[1] - R(i + 60) * .1, z + (R(i + 70) - .5) * .06), .012, .022, [i % 3 ? 0x4a3323 : D, 11, 1]); } // laths
  const st = p.c + (R(90) - .5) * .5, top = l[N >> 1][1]; s.beam(P(st, top + .2, 0), P(st + (R(91) - .5) * .2, Math.max(1.95, top - .25 - R(92) * .5), (R(93) - .5) * .12), .04, .05, [D, 11, 1]); s.beam(P(p.c + W * .7 * (R(94) > .5 ? 1 : -1), 0, 0), P(p.c + W * .74 * (R(94) > .5 ? 1 : -1), .12 + R(95) * .3, 0), .04, .05, [D, 11, 1]); // and what is left of the studs
}
// A door that burned through or was blown out: splinters on the hinges, a scorched strip along the top
function stub(s, w, p, y) {
  const X = w.along === 'x', R = i => rnd1(p.id + 7.7, i), a0 = p.c - p.w / 2, P = (a, h, z) => X ? [a, y + h, w.at + z] : [w.at + z, y + h, a]; for (let i = 0; i < 5; i++) { const x = a0 + .05 + i * .055, h = (.5 + R(i) * 1.7) * (1 - i * .13); s.beam(P(x, .02, 0), P(x + (R(i + 9) - .5) * .05, h, (R(i + 5) - .5) * .05), .026, .02, [0x211711, 11, 1]); } for (let i = 0; i < 6; i++) { const x = a0 + p.w * (.1 + i * .16); if (R(i + 20) > .45) s.beam(P(x, p.y1, 0), P(x + (R(i + 21) - .5) * .1, p.y1 - .08 - R(i + 22) * .3, 0), .05, .02, [0x211711, 11, 1]); }
}
function furn(s, b) {
  const { x0, x1, y0: y, y1: top, z0, z1, hue, face = 0, kind } = b, X = face % 2 === 0, w = X ? x1 - x0 : z1 - z0, d = X ? z1 - z0 : x1 - x0, H = top - y, c = SOFA[hue], wd = 0x8a5a34, dk = 0x5a3a20, wh = 0xf2f4f5, ch = 0xcfd6da;
  // u runs along the wall the piece stands against and v comes out from it, both from nought
  const P = (u0, u1, a, e, v0, v1, col, k = 0) => { const q = face === 0 ? [x0 + u0, x0 + u1, z0 + v0, z0 + v1] : face === 2 ? [x1 - u1, x1 - u0, z1 - v1, z1 - v0] : face === 3 ? [x0 + v0, x0 + v1, z1 - u1, z1 - u0] : [x1 - v1, x1 - v0, z0 + u0, z0 + u1]; s.box(q[0], q[1], y + a, y + e, q[2], q[3], [col, k, 1]); };
  const legs = (h, i = .05, t = .06) => { for (const u of [i, w - i - t]) for (const v of [i, d - i - t]) P(u, u + t, 0, h, v, v + t, wd, 2); };
  if (kind === 'bed') { P(0, w, .1, .34, 0, d, wd, 2); P(.04, w - .04, .34, .56, .04, d - .04, 0xf4efe2, 6); P(.02, w - .02, .4, .62, .7, d, c, 6); if (w > 1.3) { P(.14, w / 2 - .05, .56, .7, .12, .55, 0xffffff, 6); P(w / 2 + .05, w - .14, .56, .7, .12, .55, 0xffffff, 6); } else P(.16, w - .16, .56, .7, .12, .55, 0xffffff, 6); P(0, w, 0, .95, 0, .06, wd, 2); }
  else if (kind === 'sofa' || kind === 'armchair') { P(0, w, .08, .42, 0, d, c, 6); P(0, w, .42, H, 0, .26, c, 6); P(0, .2, .42, .62, .26, d, c, 6); P(w - .2, w, .42, .62, .26, d, c, 6); const n = w > 1.5 ? 2 : 1; for (let i = 0; i < n; i++) P(.23 + (w - .46) * i / n, .23 + (w - .46) * (i + 1) / n - .03, .42, .52, .29, d - .03, c, 6); }
  else if (kind === 'wardrobe') { P(0, w, 0, H, 0, d, 0x9a6a3c, 2); P(w / 2 - .01, w / 2 + .01, .1, H - .08, d, d + .015, dk); P(w / 2 - .09, w / 2 - .06, H * .5 - .1, H * .5 + .1, d, d + .03, 0xd8c9a0); P(w / 2 + .06, w / 2 + .09, H * .5 - .1, H * .5 + .1, d, d + .03, 0xd8c9a0); }
  else if (kind === 'shelf') { P(0, .05, 0, H, 0, d, wd, 2); P(w - .05, w, 0, H, 0, d, wd, 2); P(.05, w - .05, 0, H, 0, .03, 0x6f4a2c, 2); for (let i = 0; i < 5; i++) { const q = .02 + i * (H - .1) / 4.4; P(.05, w - .05, q, q + .04, .03, d, wd, 2); if (i < 4) { let u = .08; for (let j = 0; u < w - .3 && j < 6; j++) { const r1 = rnd1(x0 * 7.3 + z0 * 3.1 + i, j), bw = .1 + r1 * .22, bh = .2 + rnd1(x0 + i * 5.7, j + 9) * .14; if (r1 > .14) P(u, u + bw, q + .04, q + .04 + bh, .06, d - .05, [0xb5483a, 0x3f6f9a, 0xd9b44a, 0x4f8a5f, 0x7a5a8a, 0xe6dcc4][(r1 * 97 | 0) % 6]); u += bw + .02; } } } }
  else if (kind === 'table') { P(0, w, H - .07, H, 0, d, 0xc99350, 2); legs(H - .07); }
  else if (kind === 'desk') { P(0, w, H - .06, H, 0, d, 0xb98452, 2); P(0, .05, 0, H - .06, 0, d, wd, 2); P(w - .05, w, 0, H - .06, 0, d, wd, 2); P(w - .46, w - .05, .18, H - .06, .04, d - .02, 0xa8743f, 2); P(w - .3, w - .2, H * .55, H * .55 + .03, d - .02, d, 0xd8c9a0); }
  else if (kind === 'cabinet' || kind === 'stand') { P(0, w, .05, H - .03, 0, d, 0xa8743f, 2); P(0, w, H - .03, H, 0, d + .015, 0x7a5230, 2); const n = kind === 'stand' ? 1 : 2; for (let i = 1; i <= n; i++) { const q = .05 + (H - .08) * i / (n + 1); P(.03, w - .03, q - .008, q + .008, d, d + .012, dk); } for (const u of n > 1 && w > .8 ? [w * .28, w * .72] : [w / 2]) P(u - .03, u + .03, H * .72, H * .72 + .03, d, d + .03, 0xd8c9a0); }
  else if (kind === 'tv') { P(0, w, 0, .5, 0, d, 0x4a3b30, 2); P(.1, w - .1, .56, H, d / 2 - .03, d / 2 + .03, 0x15181c); P(.13, w - .13, .59, H - .03, d / 2 + .03, d / 2 + .036, 0x26323c); P(w / 2 - .12, w / 2 + .12, .5, .56, d / 2 - .06, d / 2 + .06, 0x15181c); }
  else if (kind === 'counter') { P(0, w, 0, .1, 0, d - .1, 0x3a3a3a); P(0, w, .1, H - .04, 0, d - .04, 0xe9e2d0); P(0, w, H - .04, H, 0, d, 0x6b6f73, 3); for (let u = .6; u < w - .2; u += .6) P(u - .008, u + .008, .14, H - .08, d - .04, d - .03, 0x9a9484); const hob = w > 1.5 ? w - .62 : -1; if (hob > 0) { P(hob, hob + .5, H, H + .012, .1, d - .1, 0x1b1d20); P(hob, hob + .5, .2, H - .12, d - .04, d - .022, 0x23262a); P(hob + .05, hob + .45, H - .1, H - .07, d - .02, d + .02, ch); } P(.2, .72, H, H + .01, .12, d - .14, 0xc9d2d6, 3); P(.44, .48, H, H + .2, .05, .09, ch); P(.44, .48, H + .17, H + .2, .09, .22, ch); }
  else if (kind === 'fridge') { P(0, w, 0, H, 0, d, 0xe6ebee); P(0, w, H * .62, H * .62 + .012, d, d + .01, 0x9aa3a8); P(w - .1, w - .07, H * .66, H * .9, d, d + .03, 0x8a9399); P(w - .1, w - .07, H * .3, H * .58, d, d + .03, 0x8a9399); }
  else if (kind === 'tub') { P(0, w, 0, H - .1, 0, d, wh); P(0, w, H - .1, H, 0, .08, wh); P(0, w, H - .1, H, d - .08, d, wh); P(0, .08, H - .1, H, .08, d - .08, wh); P(w - .08, w, H - .1, H, .08, d - .08, wh); P(.08, w - .08, H - .1, H - .07, .08, d - .08, 0xbfdbe6, 3); P(.1, .16, H, H + .16, d / 2 - .03, d / 2 + .03, ch); if (w < 1.2) { P(0, .04, H, 2, 0, .04, ch); P(0, w, 1.96, 2, 0, .04, ch); } }
  else if (kind === 'toilet') { P(0, w, .4, H, 0, .2, wh); P(.04, w - .04, 0, .42, .2, d, wh); P(.02, w - .02, .42, .45, .2, d, 0xe4e6e8); }
  else if (kind === 'basin') { P(w / 2 - .1, w / 2 + .1, 0, H - .14, .08, .3, wh); P(0, w, H - .14, H, 0, d, wh); P(.06, w - .06, H, H + .005, .08, d - .06, 0xbfdbe6, 3); P(w / 2 - .02, w / 2 + .02, H, H + .14, .03, .07, ch); }
  else if (kind === 'lift') { const lt = 0xb4bcc2, a = (w - .95) / 2, e = (w + .95) / 2; P(0, w, 0, H, 0, d - .05, 0x70787d); P(0, a, 0, H, d - .05, d, 0x8f989e); P(e, w, 0, H, d - .05, d, 0x8f989e); P(a, e, 2.1, H, d - .05, d, 0x8f989e); P(a, w / 2 - .006, .01, 2.1, d - .03, d, lt); P(w / 2 + .006, e, .01, 2.1, d - .03, d, lt); P(w / 2 - .14, w / 2 + .14, 2.2, 2.32, d, d + .02, 0x15181a); P(e + .12, e + .24, 1, 1.26, d, d + .02, 0x2a2f33); P(e + .16, e + .2, 1.15, 1.19, d + .02, d + .03, 0xd6332a); } /* the lift: steel doors, a dead floor indicator, a call button */
  else if (kind === 'washer') { P(0, w, 0, H, 0, d, 0xe6ebee); P(w / 2 - .18, w / 2 + .18, .22, .58, d, d + .02, 0x2a3a48); P(0, w, H - .12, H - .02, d, d + .01, 0xb9c2c8); }
  else if (kind === 'chair') { P(0, w, .44, .48, 0, d, 0xb98452, 2); legs(.44, .02, .04); P(0, w, .48, H, 0, .04, 0xb98452, 2); }
  else if (kind === 'lamp') { P(.06, w - .06, 0, .03, .06, d - .06, 0x3a3a3a); P(w / 2 - .02, w / 2 + .02, .03, H - .3, d / 2 - .02, d / 2 + .02, 0x3a3a3a); P(0, w, H - .3, H, 0, d, 0xf3e2b8, 6); }
  else if (kind === 'plant') { P(.08, w - .08, 0, .34, .08, d - .08, 0xb5654a); P(.1, w - .1, .34, .62, .1, d - .1, 0x2f7040, 9); P(0, w, .55, H, 0, d, 0x3f8a4a, 9); P(.12, w - .08, H - .1, H + .12, .1, d - .14, 0x4a9a55, 9); }
  else P(0, w, 0, H, 0, d, wd, 2);
}
// What hangs on the walls and from the ceilings, and what lies on the floor
function trim(s, d, y) {
  const z = d.zone, sh = d.on ? [0xfff0c4, 7] : [0x6a665c, 0], B = (x0, x1, y0, y1, z0, z1, col, k = 0) => s.box(x0, x1, y0, y1, z0, z1, [col, k, 1]), X = d.face % 2 === 0, flat = (cx, cy, cz, w, h, t, col, k) => X ? B(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, cz - t, cz + t, col, k) : B(cx - t, cx + t, cy - h / 2, cy + h / 2, cz - w / 2, cz + w / 2, col, k);
  if (d.kind === 'rug') B(Math.max(d.x0, z.x0 + .2), Math.min(d.x1, z.x1 - .2), y + .004, y + .016, Math.max(d.z0, z.z0 + .2), Math.min(d.z1, z.z1 - .2), RUG[d.hue], 4);
  else if (d.kind === 'art') { const [a, b] = PAINT[d.hue]; flat(d.x, d.y, d.z, d.w, d.h, .02, 0x4a3524, 2); flat(d.x, d.y + d.h * .2, d.z, d.w - .09, d.h * .6 - .09, .026, a); flat(d.x, d.y - d.h * .28, d.z, d.w - .09, d.h * .44 - .09, .026, b); }
  else if (d.kind === 'mirror') { const f = d.face, x = f === 3 ? z.x0 + .115 : f === 1 ? z.x1 - .115 : d.x, q = f === 0 ? z.z0 + .115 : f === 2 ? z.z1 - .115 : d.z; flat(x, d.y, q, .5, .64, .015, 0xd8c9a0); flat(x, d.y, q, .44, .58, .02, 0xbcd9e2, 3); }
  else if (d.kind === 'cupboard') { const f = d.face, e = f === 0 ? [d.x0, d.x1, d.z0 - .03, d.z0 + .3] : f === 2 ? [d.x0, d.x1, d.z1 - .3, d.z1 + .03] : f === 3 ? [d.x0 - .03, d.x0 + .3, d.z0, d.z1] : [d.x1 - .3, d.x1 + .03, d.z0, d.z1]; B(e[0], e[1], d.y, d.y + .62, e[2], e[3], 0xe9e2d0); B(e[0], e[1], d.y - .02, d.y, e[2], e[3], 0x9a9484); }
  else if (d.kind === 'curtain') { const p = d.port, w = p.wall, A = w.along === 'x', sg = (A ? z.z - w.at : z.x - w.at) > 0 ? 1 : -1, o = w.at + sg * .17, col = SOFA[d.hue]; for (const e of [-1, 1]) { const c = p.c + e * (p.w / 2 + .08); if (A) B(c - .2, c + .2, y + SILL - .15, y + HEAD + .1, o - .03, o + .03, col, 6); else B(o - .03, o + .03, y + SILL - .15, y + HEAD + .1, c - .2, c + .2, col, 6); } if (A) B(p.c - p.w / 2 - .32, p.c + p.w / 2 + .32, y + HEAD + .1, y + HEAD + .14, o - .02, o + .02, 0x4a3524); else B(o - .02, o + .02, y + HEAD + .1, y + HEAD + .14, p.c - p.w / 2 - .32, p.c + p.w / 2 + .32, 0x4a3524); }
  else if (d.kind === 'ceil') { const c = y + F - .18; B(d.x - .08, d.x + .08, c - .03, c, d.z - .08, d.z + .08, 0x8a8a8a); B(d.x - .22, d.x + .22, c - .12, c - .03, d.z - .22, d.z + .22, ...sh); }
  else if (d.kind === 'sconce') { const a = d.face === 0 ? [d.z - .02, d.z + .09] : [d.z - .09, d.z + .02]; B(d.x - .09, d.x + .09, d.y - .13, d.y + .11, a[0], a[1], ...sh); B(d.x - .05, d.x + .05, d.y - .19, d.y - .13, a[0], a[1], 0x8a6a3a); }
  else if (d.kind === 'tablelamp') { B(d.x - .045, d.x + .045, d.y, d.y + .2, d.z - .045, d.z + .045, 0x6a5a4a); B(d.x - .12, d.x + .12, d.y + .2, d.y + .38, d.z - .12, d.z + .12, ...sh); }
}
class House {
  constructor() {
    this.g = new T.Group(); this.floors = []; this.seen = []; this.leaves = []; const s = new Shape(), y = TOP, r = (...a) => s.box(...a); // the roof
    r(X0, X1, y - .02, y + .06, Z0, Z1, [0x6d737a, 3, 0]); for (const [a, b, c, d] of [[X0 - .25, X1 + .25, Z1 - .1, Z1 + .25], [X0 - .25, X1 + .25, Z0 - .25, Z0 + .1], [X0 - .25, X0 + .1, Z0, Z1], [X1 - .1, X1 + .25, Z0, Z1]]) { r(a, b, y, y + .75, c, d, [0x9a5446, 1, 0]); r(a - .08, b + .08, y + .75, y + .9, c - .08, d + .08, [TRIM, 0, 0]); } r(-11.5, -8.3, y, y + 2.4, -6, -2, [0x8a4c40, 1, 0]); r(-11.7, -8.1, y + 2.4, y + 2.6, -6.2, -1.8, [TRIM, 0, 0]); r(3, 5, y, y + 1.1, -3, -1.4, [0xaab4ba, 0, 0]); r(6.4, 8, y, y + .9, -4, -2.4, [0xaab4ba, 0, 0]);
    r(-2.3, 1.3, 3.12, 3.3, 6.6, 8.1, [0xb23a32, 0, 0]); r(-2.3, 1.3, 2.9, 3.15, 7.95, 8.1, [TRIM, 0, 0]); this.g.add(put(s)); const tank = mesh(rod(1.2, 1.9, 1.2, 18), 0xa8743f, { at: [8.5, y + 2.9, 2.5] }); this.g.add(tank, mesh(rod(1.35, .8, .1, 18), 0x5d6b75, { at: [8.5, y + 4.2, 2.5] })); for (const [x, z] of [[7.8, 1.8], [9.2, 1.8], [7.8, 3.2], [9.2, 3.2]]) this.g.add(mesh(rod(.07, 2), 0x3d4a55, { at: [x, y + 1, z], line: false }));
    const sign = textPlane('MAPLE COURT', 2.7, .42, '#fff3cf'); sign.position.set(-.5, 3.03, 8.12); sign.scale.setScalar(.92); this.g.add(sign);
    this.glass = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: .42, depthWrite: false }), 96); this.glass.renderOrder = 3; this.glass.frustumCulled = false; this.glass.setColorAt(0, new T.Color(1, 1, 1)); this.g.add(this.glass);
    // standpipe outlets, one a floor
    const see = c => cutaway(new T.MeshToonMaterial({ color: c, gradientMap: steps })), red = see(0xd8332a), gold = see(0xffd21f); for (let k = 0; k < FLOORS; k++) { const q = PIPE(k), m = mesh(rod(.07, F, .07, 10), red, { at: [q.x + .15, k * F + F / 2, q.z + .2], line: false }), v = mesh(rod(.09, .22, .09, 10), red, { at: [q.x + .06, q.y, q.z + .12], rot: [0, 0, 1.57], line: false }), w = mesh(new T.TorusGeometry(.12, .025, 6, 14), gold, { at: [q.x + .15, q.y + .22, q.z + .1], line: false }); this.g.add(m, v, w); }
  }
  // Lamplight: a soft pool on the floor, the wall or the ceiling by every light that still works. It dims in smoke, flickers in heat and dies with the fitting.
  lamps(t) {
    if (this.pools) { this.g.remove(this.pools); this.pools.dispose(); } const l = this.lit = []; for (const d of t.decor) { if (!d.light) continue; const y0 = d.zone.k * F;
      if (d.kind === 'ceil') { l.push({ d, p: [d.x, y0 + .035, d.z], r: 5.6, up: 1, a: .5 }); l.push({ d, p: [d.x, y0 + F - .185, d.z], r: 2.2, up: 1, a: .9 }); }
      else if (d.kind === 'sconce') { l.push({ d, p: [d.x, d.y + .1, d.z + (d.face === 0 ? -.012 : .012)], r: 1.9, up: 0, a: .95 }); l.push({ d, p: [d.x, y0 + .035, d.z * .6], r: 2.8, up: 1, a: .32 }); }
      else { const h = d.kind === 'floorlamp' ? d.y - .1 : d.y + .3; l.push({ d, p: [d.x, y0 + .035, d.z], r: 3.2, up: 1, a: .42 }); l.push({ d, p: [d.x, h, d.z], r: .8, up: 1, a: 1 }); } }
    if (!House.pool) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.62)'); g.addColorStop(.6, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); House.pool = new T.CanvasTexture(cv); }
    const m = this.pools = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: House.pool, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }), Math.max(1, l.length)); m.frustumCulled = false; m.renderOrder = 2; this.g.add(m);
    l.forEach((e, i) => { Q1.setFromEuler(E1.set(e.up ? -Math.PI / 2 : 0, 0, 0)); M4.compose(P1.set(...e.p), Q1, S1.setScalar(e.r)); m.setMatrixAt(i, M4); m.setColorAt(i, C1.setRGB(0, 0, 0)); }); m.instanceMatrix.needsUpdate = true;
  }
  glowing(night, time) { const m = this.pools; if (!m) return; this.lit.forEach((e, i) => { const d = e.d, z = d.zone, on = d.on && !d.gone ? 1 : 0, hot = clamp((z.T - 90) / 100, 0, 1), fl = hot > 0 ? (Math.sin(time * 31 + d.id * 5) > 1 - hot * 1.6 ? .25 : 1) : 1, k = on * fl * (1 - z.S * .8) * e.a * (night ? 1 : .35); m.setColorAt(i, C1.setRGB(k, k * .8, k * .5)); }); m.instanceColor.needsUpdate = true; }
  // Only the doors a camera could see: the floors around it, or the lowest ones from the street
  near(k) { for (const l of this.leaves) l.g.visible = !l.p.burnt && Math.abs(l.p.k - k) < 2; }
  load(t) { this.t = t; for (const l of this.leaves) this.g.remove(l.g); this.seen = []; this.leaves = t.ports.filter(p => p.kind === 'door' && !p.front).map(p => { const g = new T.Group(), h = p.y1 - p.y0 - .03, c = p.stair ? 0xb8483c : [0x3f7d6a, 0x4a6b9a, 0x9a4f3a, 0x7a5a8a][(p.id * 7) % 4], m = doorSkin(c), leaf = mesh(rbox(p.w - .06, h, .07, .02), m, { at: [p.w / 2, h / 2, 0] }), pan = [.3, .7].map(u => mesh(rbox(p.w * .62, h * .3, .085, .02), m, { at: [p.w / 2, h * u, 0], line: false })), knob = [-1, 1].map(z => mesh(new T.SphereGeometry(.045, 10, 8), 0xffd98a, { at: [p.w - .14, 1.02, z * .08], line: false })); m.u.dh.value = h; m.u.dw.value = p.w - .06; const v = new T.Group(); v.add(leaf, ...pan); bake(v); const grip = new T.Group(); grip.add(...knob); v.add(grip); g.add(v); const a = p.wall.along === 'x'; g.position.set(a ? p.c - p.w / 2 + .03 : p.wall.at, p.k * F + .015, a ? p.wall.at : p.c + p.w / 2 - .03); g.rotation.y = a ? 0 : Math.PI / 2; this.g.add(g); return { p, g, v, m, grip, c: new T.Color(c), }; }); this.panes = t.ports.filter(p => p.kind === 'window'); for (const p of this.panes) { const z = p.za || p.zb; p.lamp = t.decor.find(d => d.kind === 'ceil' && d.zone === z) || null; } this.lamps(t); }
  update(night, time) {
    const t = this.t; for (let k = 0; k < FLOORS; k++) if (this.seen[k] !== t.byFloor[k]) { this.seen[k] = t.byFloor[k]; const m = this.floors[k]; if (m) { this.g.remove(m); m.geometry.dispose(); } this.g.add(this.floors[k] = put(floorShape(t, k))); }
    for (const l of this.leaves) { const p = l.p; l.v.rotation.y = t.leaf(p).s * p.ajar * 1.75 + (p.rattle ? Math.sin(time * 62) * p.rattle * .045 : 0); wood.mark(l); l.grip.visible = !(p.wood && p.wood.knob); const q = p.char || [0, 0], sh = t.shut(p), u = l.m.u, h0 = p.za?.T || 0, h1 = p.zb?.T || 0, cut = p.wood ? 0 : clamp((1 - p.hp) * .5, 0, .5); u.ca.value = Math.max(q[0], cut); u.cb.value = Math.max(q[1], cut); u.hot.value = clamp((Math.max(h0, h1) - 260) / 350, 0, 1); u.gap.value = sh ? clamp(((h0 > h1 ? p.za : p.zb)?.burning || 0) / 5, 0, 1) * (.75 + .25 * Math.sin(time * 9 + p.id) * Math.sin(time * 5.3)) : 0; } // a hot door shows before you open it
    this.panes.forEach((p, i) => { const a = p.wall.along === 'x', z = p.za || p.zb, off = p.open; P1.set(a ? p.c : p.wall.at, p.k * F + (p.y0 + p.y1) / 2, a ? p.wall.at : p.c); S1.set(a ? p.w : .02, p.y1 - p.y0, a ? .02 : p.w); if (off) S1.setScalar(0); M4.compose(P1, Q1.identity(), S1); this.glass.setMatrixAt(i, M4); const h = clamp((z.T - 60) / 420, 0, 1), s = z.S * .85; C1.setRGB(night ? .1 : .5, night ? .16 : .72, night ? .24 : .8); if (night && p.lamp && p.lamp.on) C1.setRGB(.95, .74, .4); C1.lerp(P2.set(.14, .13, .14) && C2.setRGB(.13, .12, .13), s).lerp(C3.setRGB(1, .42, .08), h * (.7 + .3 * Math.sin(time * 8 + i * 2))); this.glass.setColorAt(i, C1); }); this.glass.count = this.panes.length; this.glass.instanceMatrix.needsUpdate = true; this.glass.instanceColor.needsUpdate = true; this.glowing(night, time);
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
    for (let c = 0; c < t.b.length; c++) { const i = c * 4, n = t.zi[c], z = t.zones[n]; this.shine[c] += (this.lit[c] - this.shine[c]) * k; a[i] = t.b[c] * 255; a[i + 1] = t.wet[c] * 255; a[i + 2] = (t.holes[c] ? 0 : t.timber(c) || t.flight(c) ? .42 + .58 * t.slab[c] : 1) * 255; a[i + 3] = clamp(z.T / 800, 0, 1) * 255; b[i] = this.soot[n] * 255; b[i + 1] = z.S * 255; b[i + 2] = clamp(z.T / 800, 0, 1) * 255; b[i + 3] = Math.min(1, this.shine[c]) * 255; d[i] = t.char[c] * 255; d[i + 1] = this.near[c] * 255; d[i + 2] = Math.min(1, this.wide[c]) * 255; d[i + 3] = Math.min(1, this.shine[c]) * 255; }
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
  const g = new T.Group(), s = new Shape(), B = (...a) => s.box(...a), S = Scenery, I = S.item, props = [0, 1, 2, 3, 4].map(() => new T.Group()), near = x => props[x < -64 ? 0 : x < -22 ? 1 : x > 64 ? 4 : x > 22 ? 3 : 2], /* five stretches of street, so what is out of sight is not drawn, and the far ends throw no shadows nobody could see */ lamps = [], flash = [], glows = {};
  const hsh = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }, PAVE = [0xb7b3a8, 3, 0], ROAD = [-60, -52, 52, 60];
  const shine = (c, size, x, y, z, own) => { const b = glows[c] || (glows[c] = glow(c, 1)), m = new T.Sprite(own ? b.material.clone() : b.material); m.scale.setScalar(size); m.position.set(x, y, z); g.add(m); lamps.push(m); return m; };
  const add = (m, x, y, z, yaw = 0, k = 1) => { near(x).add(S.set(m, x, y, z, yaw, k)); return m; }, world = (m, l) => { m.updateMatrixWorld(true); return V(l[0], l[1], l[2]).applyMatrix4(m.matrixWorld); };
  // a flat patch on a wall: ax 0 is a wall facing along x, 2 along z; sg is the way it faces
  const face = (ax, sg, at, u0, u1, y0, y1, col, kind = 0, out = .02) => { const w = at + sg * out, P = (u, y) => ax === 2 ? [u, y, w] : [w, y, u], fl = ax === 2 ? sg > 0 : sg < 0, a = fl ? u0 : u1, b = fl ? u1 : u0; s.quad(P(a, y0), P(b, y0), P(b, y1), P(a, y1), ax === 2 ? [0, 0, sg] : [sg, 0, 0], col, kind, 0); };
  // ---- ground: road, pavements, kerbs, crossings
  s.quad([-320, -.02, 140], [320, -.02, 140], [320, -.02, -150], [-320, -.02, -150], [0, 1, 0], 0x59636b, 8, 0);
  for (const [x0, x1] of [[-320, -62], [-50, 50], [62, 320]]) { if (x0 < X0 && x1 > X1) { B(x0, x1, -.05, .0, -150, Z0, PAVE); B(x0, x1, -.05, .0, Z1, 9.4, PAVE); B(x0, X0, -.05, .0, Z0, Z1, PAVE); B(X1, x1, -.05, .0, Z0, Z1, PAVE); } else B(x0, x1, -.05, .0, -150, 9.4, PAVE); /* no pavement under the building: it lay in the same plane as the ground floor and the two flickered */ B(x0, x1, -.05, .0, 20.5, 140, PAVE); B(x0, x1, -.04, .012, 9.15, 9.4, [0xd9d5c9, 3, 0]); B(x0, x1, -.04, .012, 20.5, 20.75, [0xd9d5c9, 3, 0]); B(x0, x1, -.04, .02, -18.5, -9.5, [0x5f8f4a, 9, 0]); }
  B(-14, 14, -.04, .02, -12, Z0 - .12, [0x5f8f4a, 9, 0]);
  const line = (x0, x1, z0, z1, c = 0xf1e7d0) => s.quad([x0, .004, z1], [x1, .004, z1], [x1, .004, z0], [x0, .004, z0], [0, 1, 0], c, 0, 0);
  for (let x = -306; x < 300; x += 6) if (!ROAD.some((r, i) => i % 2 === 0 && x + 3 > r - 4 && x < ROAD[i + 1] + 4)) line(x, x + 3, 15.02, 15.24);
  for (const sx of [-1, 1]) { const a = sx * 52, b = sx * 60, x0 = Math.min(a, b), x1 = Math.max(a, b), mid = (x0 + x1) / 2;
    for (let z = -144; z < 134; z += 6) if (z + 3 < 5 || z > 25) line(mid - .11, mid + .11, z, z + 3);
    for (let z = 9.9; z < 20.2; z += 1.05) { line(sx > 0 ? 47.4 : -49.8, sx > 0 ? 49.8 : -47.4, z, z + .55); line(sx > 0 ? 62.2 : -64.6, sx > 0 ? 64.6 : -62.2, z, z + .55); }
    for (let x = x0 + .4; x < x1 - .5; x += 1.05) { line(x, x + .55, 6.7, 9.0); line(x, x + .55, 20.9, 23.3); }
    line(sx > 0 ? 46.2 : -46.6, sx > 0 ? 46.6 : -46.2, sx > 0 ? 9.6 : 15.3, sx > 0 ? 14.8 : 20.3); }
  for (const [x, z] of [[-27, 13], [19, 17.5], [38, 12.4], [-8, 18.2], [-56, 14], [56, 16], [74, 13], [-92, 17]]) line(x - .45, x + .45, z - .45, z + .45, 0x474f57);
  // ---- buildings: brick, lit and dark windows, shops and awnings on the street, clutter on the roofs
  const WARM = [0xffd98a, 0xffe9bd, 0xffc98a], SHOP = [0xfff0c8, 0xc9f2e4, 0xffd6dc, 0xdbe6ff, 0xffe2a8], AWN = [0xb0533f, 0x2f6a4a, 0x3f5f9a, 0xc98a2a, 0x7a3f6a, 0x2a7f86], DARKW = 0x27313f;
  Fire.BLOCKS.forEach(([x0, x1, h, z0, z1, col, shop], n) => {
    const far = n >= 26, mid = n >= 14 && !far, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    B(x0, x1, 0, h, z0, z1, ax => [ax === 1 ? 0x6d737a : col, ax === 1 ? 3 : 1, 0]); B(x0 - .2, x1 + .2, h, h + .5, z0 - .2, z1 + .2, [TRIM, 0, 0]);
    for (const [ax, at, sg, lo, hi] of [[2, z1, 1, x0, x1], [2, z0, -1, x0, x1], [0, x1, 1, z0, z1], [0, x0, -1, z0, z1]]) {
      const front = ax === 2 && sg === shop, step = far ? 3.4 : 2.6, tall = far ? 3.6 : 3.1;
      for (let y = front ? 4.5 : 1.25; y < h - 1.6; y += tall) for (let u = lo + 1.25; u < hi - 1.75; u += step) {
        const r = hsh(u * 1.31 + n * 17.3, y * 2.17 + ax * 5.1 + sg), on = r < (far ? .3 : .44), c = on ? r < .06 ? 0xcfe0ff : WARM[Math.floor(r * 50) % 3] : DARKW; face(ax, sg, at, u, u + 1.3, y, y + 1.5, c, on ? 7 : 0);
        if (on && r > .3 && !far) face(ax, sg, at, u, u + 1.3, y + .95, y + 1.5, [0xc9685a, 0x6a8f9a, 0xd9c08a][Math.floor(r * 90) % 3], 0, .03); // a blind half down
        if (far) continue; const r2 = hsh(u * 3.3 + n * 1.7 + ax, y * 1.9 + sg * 2.3), bx = (a0, a1, y0, y1, o0, o1, c) => { const p = Math.min(at + sg * o0, at + sg * o1), q = Math.max(at + sg * o0, at + sg * o1); if (ax === 2) B(a0, a1, y0, y1, p, q, c); else B(p, q, y0, y1, a0, a1, c); };
        if (on && r2 < .16) { const o = .25 + r2 * 3; face(ax, sg, at, u + o, u + o + .44, y, y + .4, 0x232a36, 0, .035); face(ax, sg, at, u + o + .11, u + o + .33, y + .4, y + .66, 0x232a36, 0, .035); } // somebody at the window, watching
        if (!mid && r2 > .8 && y > 4) { bx(u - .25, u + 1.55, y - .24, y - .12, 0, .95, [0x6d737a, 3, 0]); bx(u - .25, u + 1.55, y - .12, y + .72, .9, .95, [0x2f3b45, 0, 0]); for (const e of [u - .25, u + 1.5]) bx(e, e + .05, y - .12, y + .72, 0, .9, [0x2f3b45, 0, 0]); if (r2 > .9) bx(u + .1, u + .7, y + .72, y + .98, .72, .98, [0x4f8f4a, 9, 0]); else if (r2 > .86) bx(u - .1, u + 1.4, y + .18, y + .7, .96, .98, [[0xf1e7d0, 0xc9685a, 0x6a8f9a][Math.floor(r2 * 300) % 3], 6, 0]); } // a balcony, with plants or washing over the rail
        else if (r2 > .68 && r2 < .76) bx(u + .25, u + 1.05, y - .52, y - .1, 0, .34, [0xc8ccd2, 0, 0]); // an air conditioner under the sill
        if (front) { const a = Math.min(at, at + sg * .16), b = Math.max(at, at + sg * .16); B(u - .12, u + 1.42, y - .15, y - .02, a, b, [TRIM, 3, 0]); } }
      if (!front) continue;
      face(2, sg, at, lo, hi, 3.05, 3.75, AWN[n % AWN.length], 0, .05); face(2, sg, at, lo, hi, 0, .45, 0x4a4f57, 3, .04); const door = Math.floor(hsh(n, 3) * 3);
      for (let u = lo + .7, i = 0; u + 3.5 < hi - .4; u += 4.3, i++) { const r = hsh(u + n * 7.7, 9.1), open = r > .3;
        if (i % 3 === door) { face(2, sg, at, u + 1.1, u + 2.4, 0, 2.35, 0x3b2a20, 2, .05); face(2, sg, at, u + 1.2, u + 2.3, 2.4, 2.85, open ? 0xffe9bd : DARKW, open ? 7 : 0, .05); continue; }
        face(2, sg, at, u, u + 3.5, .6, 2.8, open ? SHOP[Math.floor(r * 37) % SHOP.length] : DARKW, open ? 7 : 0, .05);
        for (const m of [u + 1.17, u + 2.33]) face(2, sg, at, m - .04, m + .04, .6, 2.8, 0x2f3b45, 0, .07);
        if (r > .45 && !mid || r > .7) { const c = AWN[Math.floor(r * 61) % AWN.length], zo = at + sg * 1.25, p = [[u - .15, 2.45, zo], [u + 3.65, 2.45, zo], [u + 3.65, 2.98, at + sg * .04], [u - .15, 2.98, at + sg * .04]], q = sg > 0 ? p : [p[1], p[0], p[3], p[2]];
          s.quad(...q, [0, .92, sg * .39], c, 6, 0); s.quad(q[1], q[0], q[3], q[2], [0, -.92, -sg * .39], 0x3a3f48, 0, 0); face(2, sg, zo, u - .15, u + 3.65, 2.2, 2.45, c, 6, 0); }
        if (open && r > .62) face(2, sg, at, u + .5, u + 3, 3.15, 3.65, [0xffd21f, 0xff7a5c, 0x7fe0ff, 0xb9ff8a][Math.floor(r * 83) % 4], 7, .07); }
    }
    if (far) return; const r = k => hsh(n * 3.7 + k, 5.3); // roofs
    if (!mid) { for (const [px, pz] of [[x0 + .45, z1], [x1 - .57, z0 - .12]]) B(px, px + .12, 0, h, pz, pz + .12, [0x3a3f48, 0, 0]); for (let i = 0; i < 2; i++) { const x = x0 + 1 + r(30 + i) * (x1 - x0 - 2), z = z0 + 1 + r(40 + i) * (z1 - z0 - 2); B(x, x + .06, h, h + 2.6, z, z + .06, [0x2f3b45, 0, 0]); for (const y of [2.5, 2.1, 1.7]) B(x - .5 + (2.5 - y) * .4, x + .56 - (2.5 - y) * .4, h + y, h + y + .04, z, z + .06, [0x2f3b45, 0, 0]); } } // drainpipes, and aerials on the roofs
    B(cx - 1.5 + r(1) * 3 - 1.5, cx + 1.5 + r(1) * 3 - 1.5, h, h + 2.7, cz - 1.6, cz + 1.6, [0x8c8a84, 3, 0]);
    for (let i = 0; i < 3; i++) { const x = x0 + 1.5 + r(10 + i) * (x1 - x0 - 3.4), z = z0 + 1.5 + r(20 + i) * (z1 - z0 - 3.4); B(x, x + 1.3, h, h + .85, z, z + 1.3, [0x9aa3ab, 0, 0]); }
    if (r(3) > .45) { const x = x0 + 2 + r(4) * (x1 - x0 - 5), z = z0 + 2 + r(5) * (z1 - z0 - 5); for (const [a, b] of [[0, 0], [1.7, 0], [0, 1.7], [1.7, 1.7]]) B(x + a, x + a + .15, h, h + 1.5, z + b, z + b + .15, [0x4a4038, 2, 0]); B(x - .15, x + 2, h + 1.5, h + 3.6, z - .15, z + 2, [0x7a5a3c, 2, 0]); B(x - .3, x + 2.15, h + 3.6, h + 3.8, z - .3, z + 2.15, [0x4a4038, 2, 0]); }
    if (r(6) > .5) B(x1 - 2.2, x1 - 1.3, h, h + 2.2, z0 + 1, z0 + 1.9, [0x7a4a3c, 1, 0]);
  });
  for (const [x0, x1, z0, z1] of Fire.FENCES) B(x0, x1, 0, 2.1, z0, z1, [0x7a5a3c, 2, 0]);
  // the house itself: a canopy and a number over the door, drainpipes, and what stands on its roof
  B(-2.2, 1.2, 2.74, 2.88, Z1, Z1 + 1.45, [0x2f3b45, 0, 0]); B(-2.2, 1.2, 2.5, 2.74, Z1 + 1.38, Z1 + 1.45, [0xb0533f, 6, 0]); for (const x of [-2.1, 1.02]) B(x, x + .08, 2.3, 2.74, Z1, Z1 + .08, [0x2f3b45, 0, 0]); face(2, 1, Z1, .82, 1.22, 1.55, 1.85, 0xf4f6f4, 7, .03); face(2, 1, Z1, .9, 1.14, 1.62, 1.78, 0x23304f, 0, .04); face(2, 1, Z1, -1.72, -1.5, 1.2, 1.6, 0x8f979e, 0, .03);
  for (const [px, pz] of [[X0 + .35, Z1], [X1 - .47, Z1], [X0 + .35, Z0 - .12], [X1 - .47, Z0 - .12]]) B(px, px + .12, 0, TOP, pz, pz + .12, [0x3a3f48, 0, 0]);
  // the stairwell and the west end keep the same rhythm of windows as the flats: these ones only look like windows
  for (let k = 0; k < FLOORS; k++) for (const [ax, sg, at, c] of [[2, -1, Z0, -9], [0, -1, X0, -5], [0, -1, X0, 0], [0, -1, X0, 5]]) { const y0 = k * F + SILL, y1 = k * F + HEAD, lit = ax === 2 || c === 0; face(ax, sg, at, c - .8, c + .8, y0, y1, lit ? 0xffe9bd : DARKW, lit ? 7 : 0, .03); for (const [u0, u1, v0, v1] of [[c - .88, c + .88, y0 - .1, y0], [c - .88, c + .88, y1, y1 + .08], [c - .88, c - .8, y0, y1], [c + .8, c + .88, y0, y1], [c - .03, c + .03, y0, y1], [c - .8, c + .8, (y0 + y1) / 2 - .03, (y0 + y1) / 2 + .03]]) face(ax, sg, at, u0, u1, v0, v1, 0xe9e2d0, 0, .05); }
  B(-11.7, -8.4, TOP + .1, TOP + 2.5, -6, -2, [0x8c8a84, 3, 0]); B(-11.9, -8.2, TOP + 2.5, TOP + 2.66, -6.2, -1.8, [TRIM, 0, 0]); face(2, 1, -2, -10.6, -9.6, TOP + .1, TOP + 2.1, 0x3b2a20, 2, .03); for (const [a, b] of [[0, 0], [1.5, 0], [0, 1.5], [1.5, 1.5]]) B(-11.3 + a, -11.15 + a, TOP + 2.66, TOP + 3.6, -5.6 + b, -5.45 + b, [0x4a4038, 2, 0]); B(-11.45, -9.5, TOP + 3.6, TOP + 5.3, -5.75, -3.8, [0x7a5a3c, 2, 0]); B(-11.55, -9.4, TOP + 5.3, TOP + 5.42, -5.85, -3.7, [0x4a4038, 2, 0]);
  g.add(put(s));
  // ---- the street's own things
  for (const [x, z, k] of [[-15.6, 7.6, 1], [16, 7.8, .9], [-22, 21.9, 1.1], [7, 22.2, 1], [24, 22, 1.15], [-9, -10, .8], [8, -10, .9], [-28, 7.5, 1], [-39, 7.6, .95], [27, 7.5, 1.05], [38.5, 7.6, .9], [-36, 22.1, 1], [37, 22, .95], [-46.5, 22.2, 1.1], [46, 7.4, 1]]) add(S.tree('round', k), x, 0, z);
  for (let x = -138; x < 140; x += 12.5) if (Math.abs(x) > 64) { add(S.tree(hsh(x, 1) > .7 ? 'tall' : 'round', .85 + hsh(x, 2) * .3), x, 0, 7.5); add(S.tree('round', .85 + hsh(x, 3) * .3), x + 5, 0, 22.1); }
  for (const z of [-60, -44, -28, 44, 60, 78]) for (const sx of [-1, 1]) add(S.tree('round', .9), sx * 51, 0, z + (sx > 0 ? 3 : 0));
  for (let x = -130; x <= 130; x += 26) for (const fs of [0, 1]) { const px = x + fs * 13 || -5.2, z = fs ? 21.2 : 8.7; /* not the one that would stand in the doorway */ if (Math.abs(Math.abs(px) - 56) < 6) continue; const m = add(I.lamp(), px, 0, z, fs ? Math.PI : 0), p = world(m, m.userData.light); shine('#ffdf9a', Math.abs(px) < 45 ? 1.8 : 1.5, p.x, p.y, p.z); }
  Fire.PARKED.forEach(([x, z, yaw, kind, col]) => add(S.car(kind, col), x, 0, z, yaw));
  // the police line: barriers, patrol cars with their lights going, officers, and people watching from behind it
  for (const sx of [-1, 1]) { const X = sx * Fire.CORDON;
    for (let z = 7.6; z < 24; z += 2.45) add(I.barrier(), X, 0, z, Math.PI / 2); for (const z of [10.8, 15.2, 19.4]) add(I.cone(), X - sx * 1.6, 0, z);
    for (const [z, yaw] of [[12.3, .55], [18, -.6]]) { const c = add(S.car('police', 0xf4f6f4), X + sx * 4.2, 0, z, (sx > 0 ? Math.PI : 0) + yaw * sx); for (const [x, y, zz, k] of c.userData.beacons) { const p = world(c, [x, y + .1, zz]), m = shine(k, 2.6, p.x, p.y, p.z, true); m.userData.w = 7.5; m.userData.ph = (k === '#4a8cff' ? 0 : 3.14) + z; flash.push(m); } }
    add(S.person('police', 'stop', { yaw: sx * Math.PI / 2 }), X + sx * 1.1, 0, 11.5); add(S.person('police2', 'hips', { yaw: -sx * Math.PI / 2, gaze: .8 }), X + sx * 1.2, 0, 17.6); add(S.person(sx > 0 ? 'police' : 'police2', 'point', { yaw: sx * 2.2 }), X + sx * 2.4, 0, 22.3);
    near(X).add(sx > 0 ? S.crowd(13, X + 2.2, 7, X + 2.2, 23.6, 0, 6, 3, 3.2) : S.crowd(13, X - 2.2, 23.6, X - 2.2, 7, 0, 6, 8, 3.2));
    near(X).add(S.crowd(5, sx * 46, sx > 0 ? 21.2 : 23.4, sx * 49.5, sx > 0 ? 23.4 : 21.2, 0, 6, 5 + sx, .8)); }
  add(S.person('para', 'carry', { yaw: -1.57 }), -44.2, 0, 14.2); add(S.person('para2', 'stand', { yaw: -1.3, gaze: .7 }), -46.9, 0, 15.1); add(I.stretcher(), -45.5, 0, 14.3);
  // traffic held up either side, lights on, and a few cars out on the side streets
  const cols = [0x4a8fc7, 0xe0b23b, 0x5a9a6a, 0xb0533f, 0xf4f6f4, 0x8a8f96, 0x23304f, 0xd8563a], kinds = ['sedan', 'hatch', 'suv', 'van', 'sedan', 'pickup', 'taxi', 'hatch'];
  const lights = (c, back) => { for (const l of c.userData.lamps) { const p = world(c, l); shine('#fff3cf', 1.5, p.x, p.y, p.z); } void back; };
  [[-65.5, 17.8, 0], [-72, 17.7, 0], [-79, 17.9, 0], [-86, 17.8, 0], [-94.5, 17.7, 0], [66, 12.2, Math.PI], [72.5, 12.3, Math.PI], [80, 12.1, Math.PI], [87, 12.2, Math.PI], [95.5, 12.3, Math.PI],
    [-54, -22, -Math.PI / 2], [-58, 46, Math.PI / 2], [58, -34, Math.PI / 2], [54, 52, -Math.PI / 2], [-54, 33, -Math.PI / 2], [58, 30, Math.PI / 2]].forEach(([x, z, yaw], i) => lights(add(S.car(kinds[i % 8], cols[(i * 3 + 1) % 8], { on: true }), x, 0, z, yaw)));
  [[-70, 10.6, 0], [-77, 10.5, 0], [-99, 10.6, 0], [-112, 10.5, 0], [71, 19.4, Math.PI], [84, 19.3, Math.PI], [100, 19.4, Math.PI], [112, 19.4, Math.PI], [-74, 19.4, Math.PI], [-104, 19.3, Math.PI], [76, 10.5, 0], [104, 10.6, 0]].forEach(([x, z, yaw], i) => add(S.car(kinds[(i + 3) % 8], cols[(i * 5 + 2) % 8]), x, 0, z, yaw));
  for (const [x, z, yaw, go] of [[-50.8, 20.9, -Math.PI / 2, 0], [50.8, 9, Math.PI / 2, 0], [-61.2, 9, 0, 1], [61.2, 20.9, Math.PI, 1]]) { const m = add(I.signal(go), x, 0, z, yaw), l = m.userData.light, p = world(m, l); shine(go ? '#35d07a' : '#ff4a3a', 1.1, p.x, p.y, p.z); }
  for (const [x, z] of [[-18.5, 7.2], [20.5, 7.1], [-31, 22.6], [29, 22.7], [44, 22.6], [-44, 7.1], [70, 7.2], [-72, 22.6], [96, 22.6], [-96, 7.2]]) add(I.bin(), x, 0, z);
  add(I.bench(), -26, 0, 23, Math.PI); add(I.bench(), 31.5, 0, 23, Math.PI); add(I.bench(), 34, 0, 7.1); add(I.bench(), -41.5, 0, 7.1); add(I.shelter(), -12, 0, 22.6, Math.PI); add(I.post(), 24.3, 0, 7.1); add(I.post(), -37.5, 0, 23);
  add(I.sign(0x3f7fe0), 15.4, 0, 9); add(I.sign(0xd8332a), -19.4, 0, 20.9, Math.PI); add(I.sign(0x3f7fe0), 36.2, 0, 20.9, Math.PI); add(I.sign(0xd8332a), 47.5, 0, 9.1, Math.PI / 2); add(I.sign(0xd8332a), -47.5, 0, 20.8, -Math.PI / 2);
  for (const [x, z] of [[-9, 16.4], [-9.6, 10.6], [9.2, 16.2], [9.8, 10.8], [-20.5, 13.2]]) add(I.cone(), x, 0, z);
  for (const [x, z] of [[-33, 7.3], [33.5, 22.6], [-41, 22.6]]) add(I.planter(), x, 0, z);
  // what a street that is lived in has standing about: tables outside the cafes, bicycles, a stall, paper boxes, bollards, scooters
  [[-17, 23.3, 0xb0533f], [-14.2, 23.4, 0xb0533f], [19.5, 23.3, 0x2f6a4a], [22.4, 23.4, 0x2f6a4a], [25.2, 23.3, 0x2f6a4a], [-27.5, 7.2, 0x3f5f9a], [-24.8, 7.1, 0x3f5f9a], [40, 23.3, 0xc98a2a], [-70, 23.3, 0xb0533f], [74, 7.2, 0x2f6a4a]].forEach(([x, z, c], i) => add(I.cafe(c), x, 0, z, i * 1.3));
  add(I.rack(4), 12.5, 0, 22.4, Math.PI / 2); add(I.rack(3), -31.5, 0, 8.6, Math.PI / 2); add(I.rack(4), 44.5, 0, 8.5, Math.PI / 2); add(I.rack(3), -66, 0, 8.6, Math.PI / 2); add(I.stall(), 3.5, 0, 23.2, Math.PI); add(I.stall(), -58, 0, 23.3, Math.PI);
  add(I.newsbox(), 10.3, 0, 21.1, Math.PI); add(I.newsbox(0xd8332a), 11, 0, 21.1, Math.PI); add(I.newsbox(0xe0b23b), -34.5, 0, 9, 0); add(I.scooter(), -19, 0, 21.2, .3); add(I.scooter(0x3f7fe0), 30.5, 0, 8.9, 2.9); add(I.scooter(0xe0b23b), -43.5, 0, 21.3, -.4);
  for (const x of [-47.6, -46.2, 46.2, 47.6]) for (const z of [9.1, 20.8]) add(I.bollard(), x, 0, z);
  // people who came out to look: in doorways, at the stall, on the far pavement inside the line
  [['stand', -21.5, 23.6, .2], ['point', -8.6, 23.2, -.3], ['hips', 16.5, 23.5, .1], ['stand', 28, 23.7, -.2], ['stand', 2.2, 22.3, 2.6], ['point', 34.5, 7.2, 2.4], ['hips', -30, 7, -2.5], ['stand', -38.5, 8.2, -2.2]].forEach(([p, x, z, yaw], i) => add(S.person(S.CIVS[(i * 3 + 1) % S.CIVS.length], p, { yaw: yaw + Math.PI, gaze: .7, scared: i % 2 === 0, seed: 40 + i }), x, 0, z));
  // hydrant, spare bottles, ambulance
  const h = new T.Group(); h.add(mesh(rod(.2, .7, .17, 14), 0xffd21f, { at: [0, .35, 0] }), mesh(new T.SphereGeometry(.2, 14, 10), 0xffd21f, { at: [0, .72, 0] }), mesh(rod(.09, .52, .09, 10), 0xe0a81c, { at: [0, .5, 0], rot: [1.57, 0, 0] })); h.position.copy(HYDRANT); props[2].add(h);
  const r = new T.Group(); r.add(mesh(rbox(1.2, .1, .5, .03), 0x5d6b75, { at: [0, .1, 0] }), mesh(rbox(1.2, .06, .06, .02), 0x5d6b75, { at: [0, .62, -.2], line: false })); for (const x of [-.42, -.14, .14, .42]) r.add(mesh(new T.CapsuleGeometry(.11, .5, 5, 12), x < .3 ? 0x3f7fe0 : 0xd8332a, { at: [x, .5, 0] })); r.position.copy(RACK); props[2].add(r);
  const a = new T.Group(), ax = (AMB.x0 + AMB.x1) / 2, az = (AMB.z0 + AMB.z1) / 2; a.add(mesh(rbox(3.7, 2.05, 2.1, .14), 0xf6f4ee, { at: [.75, 1.45, 0] }), mesh(rbox(1.6, 1.45, 2, .2), 0xf6f4ee, { at: [-1.9, 1.1, 0] }), mesh(rbox(.5, .6, 1.7, .1), 0x9fc6d6, { at: [-2.35, 1.5, 0], line: false }), mesh(rbox(5.3, .22, 2.14, .04), 0xe0312b, { at: [0, 1.05, 0], line: false }), mesh(rbox(5.3, .1, 2.15, .03), 0xffd21f, { at: [0, .82, 0], line: false }), mesh(rbox(.12, .2, 1.9, .04), 0x20242c, { at: [-2.7, .5, 0], line: false }), mesh(rbox(.9, .14, 1.2, .04), 0x20242c, { at: [-1.3, 2.52, 0], line: false }));
  for (const x of [-1.7, 1.6]) for (const z of [-.9, .9]) a.add(mesh(rod(.42, .3, .42, 18), 0x20242c, { at: [x, .42, z], rot: [1.57, 0, 0] }), mesh(rod(.2, .32, .2, 12), 0xc8ccd2, { at: [x, .42, z], rot: [1.57, 0, 0], line: false })); for (const z of [-1.07, 1.07]) { a.add(mesh(rbox(.7, .2, .03, .01), 0xe0312b, { at: [1, 1.8, z], line: false }), mesh(rbox(.2, .7, .03, .01), 0xe0312b, { at: [1, 1.8, z], line: false }), mesh(rbox(.9, .6, .03, .01), 0x9fc6d6, { at: [-1.75, 1.5, z * .945], line: false })); }
  for (const z of [-.7, .7]) a.add(mesh(rbox(.06, .16, .34, .03), S.lit(0xfffbe6), { at: [-2.72, .95, z], line: false }), mesh(rbox(.06, .2, .3, .03), S.lit(0xff3b30), { at: [2.61, 1.0, z], line: false })); a.position.set(ax, 0, az); props[2].add(a);
  props.forEach((p, i) => { g.add(S.bake(p)); if (i % 4 === 0) p.traverse(m => { m.castShadow = false; }); });
  return { g, lamps, flash, amb: [ax, 2.65, az] };
}

// ---------- The ladder truck ----------
class Truck {
  constructor() {
    const g = this.g = new T.Group(), R = 0xd8332a, W = 0xf6f4ee, S = 0x5d6b75, A = (geo, col, x, y, z, o = {}, to = g) => { const m = mesh(geo, col, { ...o, at: [x, y, z] }); to.add(m); return m; };
    A(rbox(7.6, 1.5, 2.45, .14), R, 1.7, 1.45, 13.5); A(rbox(2.4, 2.15, 2.45, .28), R, -3.35, 1.55, 13.5); A(rbox(.5, .95, 2.15, .12), 0x9fc6d6, -4.42, 1.95, 13.5); A(rbox(1.3, .8, 2.5, .1), 0x9fc6d6, -3.3, 1.98, 13.5, { line: false }); A(rbox(10.1, .22, 2.5, .05), W, .45, 1.12, 13.5, { line: false }); A(rbox(10, .35, 2.3, .06), 0x2f3b45, .5, .55, 13.5); A(rbox(.3, .4, 2.5, .08), W, -4.62, .6, 13.5);
    for (const x of [-3, 1.9, 3.4]) for (const z of [-1.05, 1.05]) { A(rod(.55, .4, .55, 20), 0x20242c, x, .55, 13.5 + z, { rot: [1.57, 0, 0] }); A(rod(.26, .42, .26, 14), W, x, .55, 13.5 + z, { rot: [1.57, 0, 0], line: false }); }
    // roller shutters with their ribs and pull bars, and the pump panel with its gauges
    const Z = 13.5, CH = 0xc8ccd2, DK = 0x20242c, LIT = Scenery.lit, shutter = (x, z) => { A(rbox(1.15, .75, .04, .02), 0xb9c4c9, x, 1.62, z, { line: false }); for (let j = 0; j < 6; j++) A(rbox(1.13, .014, .05, .005), 0x8f989e, x, 1.33 + j * .115, z, { line: false }); A(rbox(.5, .035, .07, .012), DK, x, 1.3, z, { line: false }); };
    for (let i = 0; i < 3; i++) shutter(-.9 + i * 1.3, 12.26); for (let i = 0; i < 5; i++) shutter(-.9 + i * 1.3, 14.74);
    A(rbox(3, 1.05, .05, .02), 0x2f3b45, 3.5, 1.32, 12.255, { line: false }); for (let i = 0; i < 4; i++) { A(rod(.1, .03, .1, 14), 0xf4f6f4, 2.25 + i * .42, 1.62, 12.23, { rot: [1.57, 0, 0], line: false }); A(rbox(.012, .07, .012, .004), 0xd8332a, 2.25 + i * .42, 1.64, 12.21, { rot: [0, 0, i * .7 - 1], line: false }); } for (let i = 0; i < 5; i++) A(rod(.035, .05, .035, 8), i % 2 ? 0xd8332a : DK, 2.2 + i * .25, 1.32, 12.22, { rot: [1.57, 0, 0], line: false });
    // cab: grille, lamps, wipers, mirrors, doors and steps, light bar and horns
    A(rbox(.08, .5, 1.5, .02), DK, -4.57, 1.08, Z, { line: false }); for (let i = 0; i < 4; i++) A(rbox(.03, .035, 1.42, .01), CH, -4.615, .92 + i * .11, Z, { line: false }); A(rbox(.34, .14, 2.56, .05), CH, -4.64, .52, Z);
    this.heads = []; for (const s of [-1, 1]) { A(rbox(.07, .2, .34, .04), LIT(0xfffbe6), -4.585, 1.06, Z + s * .98, { line: false }); A(rbox(.07, .1, .22, .03), LIT(0xffb020), -4.585, .84, Z + s * 1.04, { line: false }); const l = glow('#fff3cf', 2); l.position.set(-4.7, 1.06, Z + s * .98); this.heads.push(l);
      A(rod(.012, .5, .012, 5), DK, -4.68, 1.72, Z + s * .45, { rot: [.9 * s, 0, .2], line: false }); A(rbox(.05, .05, .32, .02), DK, -4.25, 2.1, Z + s * 1.36, { line: false }); A(rbox(.07, .42, .22, .03), DK, -4.27, 1.98, Z + s * 1.5); A(rbox(.02, .36, .17, .01), 0x9fc6d6, -4.31, 1.98, Z + s * 1.5, { line: false });
      for (const x of [-4.02, -2.6]) A(rbox(.025, 1.75, .03, .008), 0x9a1f1a, x, 1.42, Z + s * 1.228, { line: false }); A(rbox(.2, .05, .05, .015), CH, -2.85, 1.5, Z + s * 1.245, { line: false }); A(rbox(1.05, .07, .3, .02), 0x8f979e, -3.3, .56, Z + s * 1.3); A(rbox(.035, .7, .035, .01), CH, -2.42, 1.75, Z + s * 1.25, { line: false });
      const tp = textPlane('LADDER 7', 1.15, .2, '#ffd98a'); tp.position.set(-3.3, 1.34, Z + s * 1.24); tp.rotation.y = s > 0 ? 0 : Math.PI; g.add(tp); A(rod(.09, .26, .05, 10), CH, -4.2, 2.7, Z + s * .3, { rot: [0, 0, 1.57], line: false }); }
    A(rbox(.34, .1, 2, .04), DK, -3.3, 2.66, Z, { line: false }); A(rbox(.3, .15, .7, .05), 0xf4f6f4, -3.3, 2.75, Z, { line: false }); A(rbox(1.2, .04, 1.4, .015), 0x9a1f1a, -3.5, 2.64, Z, { line: false });
    // deck plate, hose bed, grab rails, rear chevrons and lamps, arches, flaps, air tanks, and the stabiliser legs put down
    A(rbox(7.45, .05, 2.25, .02), 0x8f979e, 1.7, 2.215, Z, { line: false }); A(rbox(2.3, .26, 1.7, .04), 0x5d6b75, 4.2, 2.36, Z); for (let i = 0; i < 7; i++) A(rbox(2.1, .1, .2, .04), i % 2 ? 0xe8c23a : 0xd0a62a, 4.2, 2.5, Z - .66 + i * .22, { line: false });
    for (const s of [-1, 1]) { A(rod(.028, 4.3, .028, 6), CH, -.3, 2.52, Z + s * 1.16, { rot: [0, 0, 1.57], line: false }); for (const x of [-2.4, -1, .4, 1.8]) A(rod(.022, .3, .022, 6), CH, x, 2.37, Z + s * 1.16, { line: false });
      for (const x of [-3, 1.9, 3.4]) { A(rbox(1.36, .13, .07, .03), DK, x, 1.16, Z + s * 1.235, { line: false }); for (const e of [-1, 1]) A(rbox(.13, .34, .07, .03), DK, x + e * .66, .98, Z + s * 1.235, { line: false }); } A(rbox(.04, .42, .5, .015), DK, 4.12, .42, Z + s * .98, { line: false });
      A(rod(.2, .9, .2, 12), CH, -.55, .62, Z + s * .95, { rot: [0, 0, 1.57], line: false }); A(rbox(.07, .2, .3, .03), LIT(0xff3b30), 5.53, .98, Z + s * 1.02, { line: false }); A(rbox(.07, .12, .3, .03), LIT(0xffb020), 5.53, 1.16, Z + s * 1.02, { line: false });
      for (const x of [1.25, 4.9]) { A(rbox(.24, .2, .62, .04), 0xffd21f, x, .62, Z + s * 1.5); A(rbox(.2, .5, .2, .04), 0x8f979e, x, .32, Z + s * 1.7); A(rbox(.55, .06, .55, .02), DK, x, .035, Z + s * 1.7); } }
    for (let i = 0; i < 7; i++) A(rbox(.035, 1.05, .2, .01), i % 2 ? 0xffd21f : 0xe0312b, 5.515, 1.72, Z - 1.02 + i * .34, { rot: [i < 3.5 ? .55 : -.55, 0, 0], line: false }); A(rbox(.5, .07, 2.3, .02), 0x8f979e, 5.78, .56, Z); A(rbox(10.1, .07, 2.51, .02), 0xffd21f, .45, .94, Z, { line: false }); for (const q of OUTLETS) { A(rod(.12, .16, .12, 12), 0xffd21f, q.x, q.y, 12.24, { rot: [1.57, 0, 0], line: false }); } A(rod(.17, .2, .17, 14), 0xffd21f, 5.55, .8, 13.2, { rot: [0, 0, 1.57], line: false });
    // tank lights on the pump panel: four lit is full
    this.leds = [0, 1, 2, 3].map(i => { const m = new T.MeshBasicMaterial({ color: 0x222831 }), l = [12.24, 14.77].map(z => mesh(new T.SphereGeometry(.09, 10, 8), m, { at: [4.35, .95 + i * .24, z], line: false })); this.lit = [...(this.lit || []), ...l]; return m; });
    this.beacons = [-1, 1].map(s => { A(rbox(.4, .22, .5, .06), s > 0 ? 0xff3b30 : 0x3f7fe0, -3.3, 2.75, 13.5 + s * .7, { line: false }); const l = glow(s > 0 ? '#ff4a3a' : '#4a8cff', 3); l.position.set(-3.3, 2.9, 13.5 + s * .7); g.add(l); return l; });
    const t = this.turn = new T.Group(); t.position.set(TRUCK.x, 2.2, TRUCK.z); g.add(t); A(rod(1.15, .5, 1.15, 26), S, 0, .25, 0, {}, t); A(rbox(.5, .9, 1, .08), S, .45, .8, 0, {}, t); A(rbox(.62, .12, .55, .04), 0x20242c, -.95, 1.12, -.1, {}, t); A(rbox(.62, .55, .12, .04), 0x20242c, -.95, 1.4, .2, {}, t); A(rbox(.7, .5, .3, .08), S, -.95, .95, -.85, {}, t); A(rod(.02, .35), 0xffd21f, -1.1, 1.35, -.85, { line: false }, t); A(rod(.02, .35), 0xffd21f, -.8, 1.35, -.85, { line: false }, t);
    const L = this.ladder = new T.Group(); L.position.y = TRUCK.y - 2.2; t.add(L); this.parts = [0, 1, 2, 3].map(i => { const p = new T.Group(), w = .92 - i * .13, h = .52 - i * .08, n = 6.4, c = i % 2 ? 0xdfe6ea : 0xf6f4ee, a = (geo, x, y, z) => { const m = mesh(geo, c, { at: [x, y, z], line: false }); p.add(m); }; for (const s of [-1, 1]) { a(rbox(.09, .1, n, .02), s * w / 2, -h / 2, -n / 2); a(rbox(.07, .07, n, .02), s * w / 2, h / 2, -n / 2); for (let j = 0; j < 8; j++) { const m = mesh(rod(.022, .95, .022, 5), c, { at: [s * w / 2, 0, -.4 - j * .8], rot: [j % 2 ? .98 : -.98, 0, 0], line: false }); p.add(m); } } for (let j = 0; j < 16; j++) p.add(mesh(rod(.028, w, .028, 6), 0x9aa6ad, { at: [0, -h / 2 + .03, -.2 - j * .4], rot: [0, 0, 1.57], line: false })); p.position.y = i * .02; L.add(p); return p; });
    const P = this.cage = new T.Group(); g.add(P); A(rbox(2.1, .14, 1.5, .04), S, 0, -.07, 0, {}, P); for (const [x, z, w, d] of [[0, -.75, 2.1, .05], [0, .75, 2.1, .05], [-1.05, 0, .05, 1.5], [1.05, 0, .05, 1.5]]) for (const y of [.5, 1]) A(rbox(w, .05, d, .02), 0xffd21f, x, y, z, { line: false }, P); for (const x of [-1.05, 0, 1.05]) for (const z of [-.75, .75]) A(rod(.03, 1, .03, 8), 0xffd21f, x, .5, z, { line: false }, P);
    const C = this.gun = new T.Group(); C.position.set(0, .55, -1.05); P.add(C); C.add(mesh(rod(.1, .55, .07, 12), R, { at: [0, 0, -.2], rot: [1.57, 0, 0] }), mesh(rod(.022, .46, .022, 8), 0x20242c, { at: [0, .03, .34], rot: [0, 0, 1.57], line: false }), mesh(rod(.03, .3, .03, 8), S, { at: [0, .015, .2], rot: [1.57, 0, 0], line: false })); P.remove(C); A(rod(.05, .55, .05, 8), S, 0, .28, -.95, { line: false }, P); bake(P); for (const [x, z] of [[.9, .6], [-.9, .6]]) A(rbox(.16, .12, .1, .03), Scenery.lit(0xfffbe6), x, .1, -z - .2, { line: false }, P); A(rbox(.3, .34, .2, .05), 0x2f3b45, .78, .86, .62, {}, P); A(rbox(1.9, .03, 1.3, .01), 0x8f979e, 0, .012, 0, { line: false }, P); P.add(C); for (const p of this.parts) bake(p); t.remove(L); bake(t); t.add(L); g.remove(t, P); Scenery.bake(g); g.add(t, P, ...this.lit, ...this.heads);
  }
  update(s, t, night) {
    const L = s.lift; this.turn.rotation.y = -L.yaw; this.ladder.rotation.x = Math.atan2(L.pos.y - L.base.y, Math.cos(L.pitch) * L.len); const far = Math.hypot(L.pos.x - L.base.x, L.pos.y - L.base.y, L.pos.z - L.base.z) - .75; this.parts.forEach((p, i) => p.position.z = -Math.max(0, far - 6.4) * i / 3); if (far < 6.4) this.parts.forEach(p => p.scale.z = Math.max(.4, far / 6.4)); else this.parts.forEach(p => p.scale.z = 1);
    this.cage.position.copy(L.pos); this.cage.quaternion.copy(L.q); this.gun.rotation.set(L.aim.pitch, L.aim.yaw + L.yaw, 0, 'YXZ'); this.leds.forEach((m, i) => { const on = s.tank > i * .25 + .02, low = s.tank < .27; m.color.setHex(on ? low ? Math.sin(t * 9) > 0 ? 0xff4a3a : 0x5a1f1a : 0x5fe0a8 : 0x222831); }); this.beacons.forEach((b, i) => { b.material.opacity = Math.max(0, Math.sin(t * 7 + i * 3.14)) * (night ? .95 : .6); }); for (const l of this.heads) l.visible = night;
  }
}

// ---------- Hoses, water and tools ----------
class Lines { // hoses drawn as short rods end to end, along a smooth curve through the chain
  constructor(n = 1100) {
    const geo = new T.CapsuleGeometry(1, 1, 3, 7), mat = toon(0xffffff), make = k => { const m = new T.InstancedMesh(geo, mat, k); m.frustumCulled = false; m.castShadow = true; m.setColorAt(0, new T.Color(1, 1, 1)); m.count = 0; return m; };
    this.n = n; this.m = make(n); this.ends = [0, 1, 2, 3].map(() => make(5)); this.g = new T.Group(); this.g.add(this.m, ...this.ends); this.P = []; // ends: the last of each hose, from the holder's side forward to the nozzle. Drawn apart, so the one holding it need not see it twice
  }
  update(s) {
    let M = this.m, i = 0, px = 0, py = 0, pz = 0; const main = this.m, P = this.P;
    const to = (x, y, z, r, c) => { P1.set(x - px, y - py, z - pz); const n = P1.length(); if (n >= .004 && i < (M === main ? this.n : 5)) { Q1.setFromUnitVectors(YU, P1.divideScalar(n)); M4.compose(P2.set((x + px) / 2, (y + py) / 2, (z + pz) / 2), Q1, S1.set(r, n * .5, r)); M.setMatrixAt(i, M4); M.setColorAt(i, c); i++; } px = x; py = y; pz = z; },
      mix = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u), bez = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };
    for (const e of this.ends) e.count = 0;
    for (const h of s.hoses) {
      const big = h.reel === 'supply', r = big ? .075 : h.on ? .05 : .042, c = C1.setHex(big ? 0xffb13d : [0xf1e0b8, 0x5fb0e8, 0x9fdc7a][h.id] || 0xf1e0b8), n = h.n, N = n.length; if (N) {
        // along the floor: a curve through the joints, which never dips under the lower of the two it runs between
        P.length = 0; for (let j = 0; j < N; j++) P.push(n[j]); if (!h.loose && !h.held) P.push(h.tip); const L = P.length; px = P[0].x; py = P[0].y; pz = P[0].z;
        for (let j = 0; j < L - 1; j++) { const a = P[Math.max(0, j - 1)], b = P[j], d = P[j + 1], e = P[Math.min(L - 1, j + 2)], m = j >= N - 1 ? 4 : 2, lo = Math.min(b.y, d.y); for (let u = 1; u <= m; u++) { const k = u / m; to(mix(a.x, b.x, d.x, e.x, k), Math.max(lo, mix(a.y, b.y, d.y, e.y, k)), mix(a.z, b.z, d.z, e.z, k), r, c); } }
        if (h.held && h.by) { // up from the floor behind to the holder's side, then forward under the arm to the back of the nozzle
          const d = h.by, f = d.f.fwd, A = h.arm, t = h.tip, e = n[N - 1], q = n[N - 2] || e, w = h.on ? d.own.aim : f; let ox = e.x - q.x, oz = e.z - q.z; const ol = Math.hypot(ox, oz); if (ol > .02) { ox /= ol; oz /= ol; } else { ox = oz = 0; } const far = Math.min(.45, Math.hypot(A.x - e.x, A.y - e.y, A.z - e.z) * .4);
          for (let u = 1; u <= 6; u++) { const k = u / 6; to(bez(e.x, e.x + ox * far, A.x - f.x * .22, A.x, k), Math.max(e.y, bez(e.y, e.y + .02, A.y - .2, A.y, k)), bez(e.z, e.z + oz * far, A.z - f.z * .22, A.z, k), r, c); }
          const m0 = M, i0 = i; M = this.ends[h.id] || main; if (M !== main) i = 0; for (let u = 1; u <= 4; u++) { const k = u / 4; to(bez(A.x, A.x + f.x * .16, t.x - w.x * .2, t.x, k), bez(A.y, A.y + .04, t.y - w.y * .2, t.y, k), bez(A.z, A.z + f.z * .16, t.z - w.z * .2, t.z, k), r, c); } if (M !== main) { M.count = i; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; i = i0; } M = m0;
        }
      }
      if (h.src && h.seat) { const q = h.src === 'inlet' ? INLET : h.src.startsWith('pipe') ? PIPE(+h.src.slice(4)) : OUTLETS[+h.src.slice(3)], k = h.src.startsWith('pipe') ? 1 : 0; px = q.x + .06 * k; py = q.y ?? .8; pz = q.z + .1 * k; to(h.p.x, h.p.y, h.p.z, .05, C1.setHex(0x20242c)); } // coupling to the spool
    } main.count = i; main.instanceMatrix.needsUpdate = true; main.instanceColor.needsUpdate = true;
  }
}
// The spools. What is still wound on gets thinner as the hose runs out, and they turn as it goes.
// The nozzle: barrel along -Z, pistol grip below, bale handle on top
const gunParts = () => [mesh(rod(.04, .26, .05, 14), 0x20242c, { at: [0, 0, -.06], rot: [1.57, 0, 0] }), mesh(rod(.066, .08, .054, 16), 0xffd21f, { at: [0, 0, -.22], rot: [1.57, 0, 0] }), mesh(rod(.05, .05, .05, 14), 0xdfe6ea, { at: [0, 0, .09], rot: [1.57, 0, 0], line: false }), mesh(rbox(.036, .13, .05, .014), 0x20242c, { at: [0, -.095, .03], rot: [.22, 0, 0] }), mesh(rbox(.02, .1, .02, .008), 0xd8332a, { at: [0, .075, -.03], line: false })];
const spool = i => { const g = new T.Group(), big = i === 3, R = big ? .36 : .29, w = big ? .3 : .2, t = new T.Group(), col = big ? 0xe08a1e : 0xd8332a, hue = big ? 0xffb13d : [0xf1e0b8, 0x5fb0e8, 0x9fdc7a][i];
      for (const s of [-1, 1]) { t.add(mesh(rod(R, .025, R, 22), col, { at: [s * w / 2, 0, 0], rot: [0, 0, 1.57] })); for (let j = 0; j < 4; j++) t.add(mesh(rbox(.02, R * .5, .05, .008), 0xf4f6f4, { at: [s * (w / 2 + .02), Math.cos(j * 1.571) * R * .55, Math.sin(j * 1.571) * R * .55], rot: [j * 1.571, 0, 0], line: false })); } t.add(mesh(rod(.05, w + .1, .05, 10), 0x20242c, { rot: [0, 0, 1.57], line: false })); bake(t);
      const c = new T.Group(), n = big ? 5 : 6, tube = (w - .026) / n / 2, dim = new T.Color(hue).multiplyScalar(.8).getHex(), coil = Array.from({ length: n }, (_, j) => mesh(new T.TorusGeometry(1 - tube * 3, tube * 3, 8, 36).rotateY(Math.PI / 2).scale(1 / 3, 1, 1), j % 2 ? dim : hue, { at: [(j - (n - 1) / 2) * tube * 2, 0, 0], line: false })); c.add(mesh(rod(1 - tube * 3, w - .03, 1 - tube * 3, 24), 0x5a4a30, { rot: [0, 0, 1.57], line: false }), ...coil); bake(c); t.add(c);
      const f = new T.Group(); for (const s of [-1, 1]) { f.add(mesh(rbox(.022, Fire.GRIP + .07, .11, .01), 0x9aa6ae, { at: [s * (w / 2 + .05), Fire.GRIP / 2, 0], line: false }), mesh(rod(.016, .15, .016, 10), 0x20242c, { at: [s * (w / 2 + .1), Fire.GRIP, 0], rot: [1.57, 0, 0], line: false })); for (const e of [-1, 1]) f.add(mesh(rbox(.06, .02, .02, .006), 0x9aa6ae, { at: [s * (w / 2 + .078), Fire.GRIP, e * .066], line: false })); } bake(f); g.add(t, f); return { g, t, c, f, R, w, big, wound(left) { const r = .07 + (R - .1) * Math.sqrt(Math.max(.02, left)); c.scale.set(1, r, r); } }; };
class Spools {
  constructor() {
    this.g = new T.Group(); this.l = [0, 1, 2, 3].map(i => { const m = spool(i), big = m.big; this.g.add(m.g); const z = new T.Group(); if (big) z.add(mesh(rod(.1, .16, .1, 14), 0xdfe6ea, { rot: [1.57, 0, 0] })); else z.add(...gunParts()); bake(z); this.g.add(z); return { ...m, z }; });
  }
  update(s) { s.hoses.forEach((h, i) => { const o = this.l[h.reel === 'supply' ? 3 : i]; if (!o) return; o.g.position.copy(h.p); o.g.rotation.y = h.yaw; o.f.visible = !h.hung; { const d = h.by, on = !!h.src && !(d && d.own.mode === 'on' && d.own.hose === h); o.z.visible = on; if (on) { o.z.position.copy(h.tip); const e = h.n[h.n.length - (h.loose ? 2 : 1)]; if (h.fixed) P1.set(1, 0, 0); else if (e) P1.set(h.tip.x - e.x, (h.tip.y - e.y) * .4, h.tip.z - e.z); if (P1.lengthSq() < 1e-6) P1.set(0, 0, -1); o.z.quaternion.setFromUnitVectors(P2.set(0, 0, -1), P1.normalize()); o.z.position.y += .04; } } o.t.rotation.x = h.spin; o.wound(1 - Math.min(1, h.len / h.max)); }); }
  of(h) { return this.l[h.reel === 'supply' ? 3 : h.id]; }
}
// Fallen boards, joists and ceiling: a block knocked out of true, with broken corners
const shard = () => { const g = new T.BoxGeometry(1, 1, 1, 3, 1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = rnd1(Math.round(x * 6), Math.round(z * 6) + 31), b = rnd1(Math.round(z * 6) + 9, Math.round(x * 6)), e = Math.max(Math.abs(x), Math.abs(z)) > .4; p.setXYZ(i, x * (e ? .74 + a * .5 : 1), y * (.7 + b * .6), z * (e ? .74 + b * .5 : 1)); } g.computeVertexNormals(); return g; };
class Bits {
  constructor(n = 180) { this.n = n; this.m = new T.InstancedMesh(shard(), toon(0xffffff), n); this.m.frustumCulled = false; this.m.castShadow = true; this.m.setColorAt(0, new T.Color(1, 1, 1)); this.e = new T.Euler(); }
  update(s, t) { const l = s.rubble.l; let i = 0; for (const c of l) { if (i >= this.n) break; Q1.setFromEuler(this.e.set(...c.a)); M4.compose(P1.set(c.x, c.y, c.z), Q1, S1.set(...c.s)); this.m.setMatrixAt(i, M4); const thin = c.s[1] < .045, k = clamp(c.hot * (.75 + .25 * Math.sin(t * 6 + c.c * 20)), 0, 1); C1.setHex(thin ? 0x8f887a : c.c < .5 ? 0x2a211c : 0x3b2c22).lerp(C2.setHex(0xff6a1a), k * .7); this.m.setColorAt(i, C1); i++; } this.m.count = i; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; }
}
class Drops {
  constructor(n = 700) { this.n = n; this.w = Art.water(n, 0xffffff); this.m = this.w.m; this.m.setColorAt(0, new T.Color(1, 1, 1)); }
  update(s, night, k) { let i = 0; for (const d of s.drops) { if (i >= this.n) break; const v = Math.hypot(d.vx, d.vy, d.vz) || 1, jet = d.kind === 'straight'; Q1.setFromUnitVectors(YU, P1.set(d.vx / v, d.vy / v, d.vz / v)); const wet = d.kind === 'drip' || d.kind === 'splash', r = jet ? .055 + d.L * .03 : wet ? Math.min(.024, .005 + Math.cbrt(d.L) * .01) : d.kind === 'fog' ? .035 + d.t * .14 : .08 + d.t * .9; S1.set(r, jet ? Math.max(r, v * .024) : wet ? Math.max(r, v * .02) : r, r); this.w.brk.array[i] = jet ? clamp(d.t * 1.6 - .1, 0, 1) : wet ? 0 : d.kind === 'powder' ? 1 : .75 + Math.min(.25, d.t); const u = (k - 1) / 60; M4.compose(P2.set(d.x + d.vx * u, d.y + d.vy * u, d.z + d.vz * u), Q1, S1); this.m.setMatrixAt(i, M4); this.m.setColorAt(i, d.kind === 'powder' ? C1.setRGB(.95, .93, .86) : C1.setRGB(jet ? .62 : .78, jet ? .9 : .95, 1)); if (wet) this.m.setColorAt(i, C1.multiplyScalar(.6)); else if (night) this.m.setColorAt(i, C1.multiplyScalar(.75)); i++; } this.m.count = i; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = this.w.brk.needsUpdate = true; this.w.u.t.value = (s.t || 0) % 500; }
}
// What each firefighter carries, moved with their hands
// What a firefighter sees of themselves: gloves, sleeves and whatever they are holding. Built small and close to the eye so walls never cut through it.
// Your own arms and what they hold, seen from behind your eyes. Life-size, from the shoulders down: sleeves that taper to a cuff,
// gloves with fingers that close round things, and elbows that bend where elbows bend.
const lathe = l => { const g = new T.LatheGeometry(l.map(([r, z]) => new T.Vector2(r, z)), 18); g.rotateX(Math.PI / 2); return g; }; // profile along +Z
const ARM = .29, FORE = .27;
const AXE = { // side: carried in one hand. B: the left hand, at the butt. l: the way the axe points. up: the way its back faces, so the blade is opposite. far: how far up the right hand is
  side: { B: V(.36, -.42, .1), l: V(-.04, .2, -.97), up: V(0, 1, .2), far: .66 },
  rest: { B: V(-.19, -.29, -.5), l: V(.87, .16, -.38), up: V(-.2, .9, .4), far: .47 }, up: { B: V(.0, .05, -.44), l: V(.3, .72, .62), up: V(0, -.5, 1), far: .42 }, hit: { B: V(.19, -.43, -.4), l: V(-.24, .53, -.72), up: V(.1, .7, .7), far: .15 },
  bite: { B: V(.18, -.46, -.41), l: V(-.24, .43, -.8), up: V(.1, .8, .6), far: .15 }, miss: { B: V(.09, -.5, -.36), l: V(-.4, -.42, -.75), up: V(.1, .9, -.4), far: .14 }, pull: { B: V(.14, -.36, -.27), l: V(.06, .62, -.72), up: V(.1, .7, .7), far: .3 } }; for (const k in AXE) { AXE[k].l.normalize(); AXE[k].up.normalize(); }
class Hands {
  constructor(d) {
    this.d = d; const g = this.g = new T.Group(), L = Art.LOOK[d.look], kit = new Kit(d); this.k = .5; g.scale.setScalar(this.k); this.tools = { axe: kit.axe, tic: kit.tic, gun: kit.gun }; for (const n in this.tools) g.add(this.tools[n]); this.screen = kit.screen; const band = 0xe8ff7a, dark = 0x20242c;
    this.arms = [1, -1].map(s => {
      const lo = new T.Group(), up = new T.Group(), hand = new T.Group(); // the forearm runs from the wrist (0) back to the elbow
      lo.add(mesh(lathe([[.0, .02], [.044, .02], [.047, .04], [.05, .09], [.056, .17], [.06, .24], [.052, FORE + .02], [.03, FORE + .045]]), L.suit), mesh(lathe([[.0495, .085], [.0525, .087], [.054, .118], [.0515, .12]]), band, { line: false }), mesh(lathe([[.0, .0], [.04, .0], [.046, .012], [.046, .034], [.04, .044]]), dark, { line: false }));
      up.add(mesh(lathe([[.03, -.04], [.056, -.015], [.062, .05], [.067, .16], [.075, ARM]]), L.suit)); const f = new T.Group(); f.add(mesh(rbox(.084, .036, .088, .016), L.glove, { at: [0, 0, -.052] }), mesh(lathe([[.034, -.02], [.038, .0], [.041, .03]]), L.glove));
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0215, n = [.9, 1, .97, .82][i]; f.add(mesh(new T.CapsuleGeometry(.0115, .026 * n, 3, 8), L.glove, { at: [x, -.004, -.108], rot: [1.25, 0, 0] }), mesh(new T.CapsuleGeometry(.011, .02 * n, 3, 8), L.glove, { at: [x, -.026, -.128 * (.97 + n * .03)], rot: [.1, 0, 0] }), mesh(new T.CapsuleGeometry(.0105, .014, 3, 8), L.glove, { at: [x, -.05, -.112], rot: [-1.0, 0, 0] })); } // four fingers, curled
      f.add(mesh(new T.CapsuleGeometry(.0135, .03, 3, 8), L.glove, { at: [-s * .047, -.012, -.052], rot: [1.15, 0, s * .45] }), mesh(new T.CapsuleGeometry(.0125, .02, 3, 8), L.glove, { at: [-s * .038, -.036, -.082], rot: [.75, 0, s * -.5] }), mesh(rbox(.066, .012, .04, .006), 0x3a404c, { at: [0, .02, -.06], line: false })); hand.add(f); g.add(lo, up, hand); return { s, lo, up, hand };
    }); this.hoseL = Array.from({ length: 7 }, () => { const m = mesh(rod(.036, 1, .036, 12), 0xd8b23a, { rot: [0, 0, 0], line: false }); m.geometry = m.geometry.clone().rotateX(Math.PI / 2); g.add(m); return m; });
    this.legs = new T.Group(); g.add(this.legs);
    const ink = []; g.traverse(m => { m.castShadow = false; m.frustumCulled = false; if (m.material && m.material.side === T.BackSide) ink.push(m); }); for (const m of ink) m.parent.remove(m); /* outlines are far too thick this close */ for (const a of this.arms) for (const m of [a.lo, a.up, a.hand]) { bake(m); m.traverse(q => { if (q.isMesh) { q.material = q.material.clone(); q.material.side = T.DoubleSide; } }); } // a sleeve that comes right up to the eye must not look hollow
     g.traverse(m => { m.castShadow = false; m.frustumCulled = false; }); g.visible = false; this.a = V(.16, -.26, -.46); this.b = V(-.12, -.42, -.38); this.sway = V(); this.step = 0; this.dip = 0;
  }
  // Where the two hands are, in the view: x right, y up, z towards you
  update(s, t, dt) {
    const d = this.d, o = d.own, h = o.hose, n = d.trap ? 'trap' : o.mon ? 'mon' : o.freeing ? 'free' : o.load ? 'load' : h ? h.wet ? 'gun' : h.src ? 'end' : 'reel' : o.tool, v = d.g ? Math.hypot(d.f.v.x, d.f.v.z) : 0, k = Math.min(1, dt * 14), A = P1, B = P2; let e = k; this.pace = v; this.step += v * dt * 3.1; if (n !== this.n) { this.n = n; this.dip = .3; } this.dip *= Math.exp(-dt * 7); for (const q in this.tools) this.tools[q].visible = q === n;
    if (n === 'axe') this.chop(s, dt);
    else if (n === 'tic') { const z = this.near = (this.near || 0) + ((o.look ? 1 : 0) - (this.near || 0)) * k; A.set(.15 - .05 * z, -.2 + .1 * z, -.4 + .1 * z); B.set(-.05 - .05 * z, -.2 + .1 * z, -.4 + .1 * z); }
    else if (n === 'gun') { A.set(.19, -.25, -.44); B.set(.12, -.2, -.62); if (h.on) { A.set(.17, -.24, -.41); B.set(.1, -.19, -.59); A.x += Math.sin(t * 41) * .0022; A.y += Math.sin(t * 37) * .0022; B.x += Math.sin(t * 41 + .5) * .003; B.y += Math.sin(t * 37 + .5) * .003; } }
    else if (n === 'mon') { A.set(.2, -.27, -.5); B.set(-.2, -.27, -.5); if (s.cannon) { A.x += Math.sin(t * 43) * .003; B.x += Math.sin(t * 43 + .6) * .003; A.y += Math.sin(t * 39) * .003; B.y += Math.sin(t * 39) * .003; } } /* a grip in each hand, and it shakes when the water is on */
    else if (n === 'trap') { A.set(.24 + Math.sin(t * 2.1) * .02, -.34, -.3); B.set(-.24, -.34 + Math.sin(t * 1.7) * .02, -.3); } /* pushing at what lies across them */
    else if (n === 'free') { const u = clamp(1 - o.busy / 1.5, 0, 1); A.set(.22, -.42 + u * .22, -.42); B.set(-.22, -.42 + u * .22, -.42); } /* both hands under the beam, and up */
    else { A.set(.2, -.3, -.4); B.set(-.2, -.3, -.4); }
    { const turn = Math.atan2(Math.sin(o.yaw - (this.yaw ?? o.yaw)), Math.cos(o.yaw - (this.yaw ?? o.yaw))), up = o.pitch - (this.look ?? o.pitch); this.yaw = o.yaw; this.look = o.pitch; this.lag = clamp((this.lag || 0) * Math.exp(-dt * 6) - turn * .55, -.5, .5); this.nod = clamp((this.nod || 0) * Math.exp(-dt * 6) - up * .4, -.25, .25); }
    this.a.lerp(A, e); this.b.lerp(B, e); const w = Math.min(1, v / 2.5) * .012; this.sway.set(Math.sin(this.step) * w, -Math.abs(Math.cos(this.step)) * w - this.dip, 0);
  }
  // The axe is held by the butt in the left hand, and points along `l`. The right hand is `far` up the handle: near the head to lift it,
  // sliding down to the left hand as the head comes over and drops.
  chop(s, dt) {
    this.two = clamp((this.two || 0) + (this.d.own.swing > 0 || s.t - (this.d.own.last ?? -9) < 1.1 ? dt * 6 : -dt * 3.2), 0, 1);
    const o = this.d.own, { SWING, BEAT } = Fire, idle = s.t - (o.last ?? -9) > 1.1, R = idle ? AXE.side : AXE.rest, copy = a => ({ B: a.B.clone(), l: a.l.clone(), up: a.up.clone(), far: a.far }), c = this.cut || (this.cut = { ...copy(R), from: null, left: 0 }), q = x => x * x * (3 - 2 * x), mix = (a, b, k, j = k) => { c.B.lerpVectors(a.B, b.B, k); c.l.lerpVectors(a.l, b.l, k).normalize(); c.up.lerpVectors(a.up, b.up, k); c.far = a.far + (b.far - a.far) * j; };
    if (o.swing > 0) {
      if (o.swing > c.left + .1 || !c.from) { c.from = copy(c); c.left = o.swing; } else { c.left -= dt; if (Math.abs(c.left - o.swing) > .035) c.left = o.swing; }
      const u = clamp(1 - c.left / SWING, 0, 1), landed = s.t - (o.hit ?? -9) < .6; this.u = u; this.landed = landed;
      if (u < BEAT.lift) mix(c.from, AXE.up, q(u / BEAT.lift)); else if (u < BEAT.hit) { const k = (u - BEAT.lift) / (BEAT.hit - BEAT.lift); mix(AXE.up, AXE.hit, k ** 1.9, Math.min(1, k * 1.25)); }
      else if (u < BEAT.stuck) { const k = (u - BEAT.hit) / (BEAT.stuck - BEAT.hit); if (landed) { mix(AXE.hit, AXE.bite, 1 - (1 - k) ** 3); c.l.y += Math.sin(k * 24) * .03 * (1 - k); } else mix(AXE.hit, AXE.miss, 1 - (1 - k) ** 2); }
      else { const k = (u - BEAT.stuck) / (1 - BEAT.stuck); if (landed && k < .45) mix(AXE.bite, AXE.pull, q(k / .45)); else mix(landed ? AXE.pull : AXE.miss, R, q(landed ? (k - .45) / .55 : k)); }
    } else { const k = 1 - Math.exp(-dt * (idle ? 6 : 9)); c.B.lerp(R.B, k); c.l.lerp(R.l, k).normalize(); c.up.lerp(R.up, k); c.far += (R.far - c.far) * k; c.from = null; c.left = 0; this.u = 0; }
  }
  // A full spool, carried by its side grips against the stomach. It is heavy: it lags as you turn, bobs with each step, and stays with the body rather than the eyes.
  haul(w) {
    const h = this.d.own.hose, i = h.reel === 'supply' ? 3 : h.id; if (!this.drum || this.drum.i !== i) { if (this.drum) this.g.remove(this.drum.g); const m = this.drum = spool(i); m.i = i; m.wound(1); const ink = []; m.g.traverse(o => { o.castShadow = false; o.frustumCulled = false; if (o.material && o.material.side === T.BackSide) ink.push(o); }); for (const o of ink) o.parent.remove(o); this.g.add(m.g); }
    const m = this.drum, a = clamp(-(this.look || 0) * .5, -.35, .6), p = V(0, -.475 - (m.big ? .07 : 0) - .3 * this.dip, -.5 - (m.big ? .05 : 0)); p.y += .3; p.applyAxisAngle(V(1, 0, 0), a); p.y -= .3; p.x += w.x * 1.6 + this.lag * .1; p.y += w.y * 1.7; m.g.visible = true; m.g.position.copy(p); m.g.rotation.set(a * .5 + this.nod, this.lag * .5, -this.lag * .22 - w.x * 2.2, 'YXZ'); m.g.updateMatrix();
    for (const j of [0, 1]) { const s = j ? -1 : 1, q = V(s * (m.w / 2 + .1), Fire.GRIP, 0).applyMatrix4(m.g.matrix), z = V(0, 0, -1).applyQuaternion(m.g.quaternion); this.arm(j, q.x, q.y, q.z, z, V(s * .75, .65, .15)); }
  }
  // The legs of whoever is over your shoulder, hanging down in front of it
  carry(b, u, w) {
    const L = this.legs; if (this.who !== b) { this.who = b; for (const m of [...L.children]) L.remove(m); const k = Art.LOOK[b.look] || {}, c = k.leg ?? k.suit ?? 0xa9713f, f = k.boot ?? 0x2a2a30, dog = b.dog; for (const s of [0, 1]) { const g = new T.Group(), r = dog ? .6 : 1; const seg = (a, e, r0, r1, col) => { const d = V(...e).sub(V(...a)), l = d.length(), m = mesh(new T.CylinderGeometry(r1 * r, r0 * r, l, 16), col, { line: false }); m.position.set(...a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(YU, d.normalize()); g.add(m); const e2 = mesh(new T.SphereGeometry(r1 * r, 14, 10), col, { line: false }); e2.position.set(...e); g.add(e2); }; const x = s * .115; seg([.27 + x, .02, .1], [.2 + x, -.09, -.36], .085, .062, c); seg([.2 + x, -.09, -.36], [.18 + x, -.44, -.42], .06, .045, c); seg([.18 + x, -.42, -.42], [.17 + x, -.47, -.55], .05, .045, f); L.add(g); } L.traverse(m => { m.castShadow = false; m.frustumCulled = false; }); }
    L.visible = true; L.position.set(w.x + .035, w.y - .35 * (1 - u), 0);
  }
  // Two bones from the shoulder to the hand. The elbow drops down and out.
  arm(i, x, y, z, grip, back, wide = 0) {
    const a = this.arms[i], s = a.s, sh = V(s * (.3 + wide * .12), -.36, .12 - wide * .28), to = V(x, y, z), d = to.clone().sub(sh); let l = d.length(); const most = ARM + FORE - .01; if (l > most) { sh.addScaledVector(d, (l - most) / l); d.copy(to).sub(sh); l = most; } d.divideScalar(l); const c = (ARM * ARM + l * l - FORE * FORE) / (2 * ARM * l), h = ARM * Math.sqrt(Math.max(0, 1 - c * c)), out = V(s * (.9 + wide), -.8 + wide * .35, .1 - wide * .5); out.addScaledVector(d, -out.dot(d)).normalize(); const el = sh.clone().addScaledVector(d, ARM * c).addScaledVector(out, h);
    a.lo.visible = a.up.visible = a.hand.visible = true; a.lo.position.copy(to); a.lo.quaternion.setFromUnitVectors(ZU, S1.copy(el).sub(to).normalize()); a.up.position.copy(el); a.up.quaternion.setFromUnitVectors(ZU, S1.copy(sh).sub(el).normalize());
    // the palm closes on whatever it holds: `grip` is the line of the thing held, `back` the way the back of the hand faces
    const X = grip.clone().normalize(), Y = back.clone().addScaledVector(X, -back.dot(X)).normalize(); const Z = V().crossVectors(X, Y); if (Z.dot(S1.copy(el).sub(to)) < 0) { X.negate(); Z.negate(); } /* the wrist is always on the elbow's side */ a.hand.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); a.hand.position.copy(to).addScaledVector(Y, .034).addScaledVector(Z, .1); a.lo.position.copy(a.hand.position); a.lo.quaternion.setFromUnitVectors(ZU, S1.copy(el).sub(a.lo.position).normalize());
  }
  // The hose from the back of the nozzle, under the right arm and away behind
  tail(p, l, e = V(.34, -.5, .1)) { const a = p.clone().addScaledVector(l, -.1), q = V(); this.hoseL.forEach((m, i) => { const at = u => V().copy(a).multiplyScalar((1 - u) * (1 - u)).addScaledVector(q.copy(a).addScaledVector(l, -.22), 2 * u * (1 - u)).addScaledVector(e, u * u), x = at(i / 7), y = at((i + 1.15) / 7), d = y.clone().sub(x); m.visible = true; m.position.copy(x).addScaledVector(d, .5); m.scale.set(1, 1, d.length()); m.quaternion.setFromUnitVectors(ZU, d.normalize()); }); }
  hide(i) { const a = this.arms[i]; a.lo.visible = a.up.visible = a.hand.visible = false; }
  pose(c) {
    const o = this.d.own, d = this.d, g = this.g; g.visible = o.mode === 'on'; if (!g.visible) return; for (const m of this.hoseL) m.visible = false; if (this.drum) this.drum.g.visible = false; this.legs.visible = false; g.position.copy(c.position); g.quaternion.copy(c.quaternion); const n = this.n, w = this.sway, A = this.a.clone().add(w), B = this.b.clone().add(w), X = V(1, 0, 0), inv = c.quaternion.clone().invert(), see = p => V(p.x, p.y, p.z).sub(c.position).applyQuaternion(inv);
    if (n === 'axe') { // it is heavy: it trails behind a turn and dips with each step
      const C = this.cut, m = this.tools.axe, idle = 1 - Math.min(1, (this.u || 0) * 8), tilt = Q1.setFromEuler(E1.set(this.nod * .5 + w.y * 1.6 * idle, this.lag * .4, (w.x * 2.4 - this.lag * .25) * idle)), l = C.l.clone().applyQuaternion(tilt), b = C.B.clone().addScaledVector(w, 1.4), one = 1 - this.two; b.x += this.lag * .07; b.z += Math.sin(this.step * .5) * Math.min(1, this.pace / 2.5) * .035 * one; b.y += clamp(-(this.look || 0), 0, 1) * .16 * one; const r = b.clone().addScaledVector(l, C.far), sd = V().crossVectors(l, C.up).normalize(), up = V().crossVectors(sd, l); m.position.copy(b).addScaledVector(l, .3); m.quaternion.setFromRotationMatrix(M4.makeBasis(sd, up, l.clone().negate())); const high = clamp((r.y + .15) * 4, 0, 1.4);
      const w1 = 1 - this.two * this.two * (3 - 2 * this.two), flat = Math.min(1, Math.abs(l.x) * 1.2) * idle; this.arm(0, r.x, r.y, r.z, l, V(.5 - flat * .4, .45 + flat * .6, .8 - flat * .5).lerp(V(1, .3, .1), w1), high);
      if (w1 > .97) return this.hide(1); const over = clamp((b.y + .3) / .3, 0, 1); /* overhead, the back of the lower hand faces away */ const p = b.clone().lerp(V(-.42, -.85, -.3), w1); this.arm(1, p.x, p.y, p.z, l, V(-.6 + flat * .3 + over * .5, .3 + flat * .6 + over * .3, .75 - flat * .3 - over * 1.6), high * .5); return;
    }
    if (n === 'gun') { const l = B.clone().sub(A).normalize(), m = this.tools.gun; m.quaternion.setFromUnitVectors(V(0, 0, -1), l); m.position.copy(B).addScaledVector(l, -.12); const G0 = m.position, L1 = V(-.04, -.03, -.13).applyQuaternion(m.quaternion).add(G0), R1 = V(.012, -.09, .035).applyQuaternion(m.quaternion).add(G0); { const h = o.hose, e = h && h.held ? see(h.arm) : undefined; if (e) { e.z = Math.max(e.z, -.25); e.y = Math.min(e.y, -.3); } this.tail(G0, l, e); } /* the hose runs back to where the real one passes your hip, so the two meet */ this.arm(0, R1.x, R1.y, R1.z, V(.1, 1, .15), V(1, .1, .5)); this.arm(1, L1.x, L1.y, L1.z, l, V(-1, .35, .25)); return; }
    if (n === 'tic') { const m = this.tools.tic; m.position.set((A.x + B.x) / 2 + .01, A.y + .1, A.z - .02); m.quaternion.identity(); m.rotation.set(-.12, .02, 0); const w = 1.3 + .5 * (this.near || 0); m.scale.setScalar(w); this.arm(0, m.position.x + .088 * w, A.y + .02, A.z + .01, V(.05, 1, 0), V(1, 0, .5)); this.arm(1, m.position.x - .088 * w, A.y + .01, A.z + .01, V(-.05, 1, 0), V(-1, 0, .5)); return; }
    if (n === 'mon' || n === 'free' || n === 'trap') { const g = n === 'mon' ? V(0, .25, -1) : V(0, 1, -.2); this.arm(0, A.x, A.y, A.z, g, V(1, .2, .5)); this.arm(1, B.x, B.y, B.z, g, V(-1, .2, .5)); return; } /* bare hands: on the cannon's grips, under a beam, or pushing at one */
    const at = (i, p, grip, back) => { const q = see(p); if (q.z > -.05) return this.hide(i); this.arm(i, q.x, q.y, q.z, grip, back); }, up = V(0, 1, 0).applyQuaternion(inv);
    if (n === 'reel') { if (o.hose) this.haul(w); return; }
    if (n === 'end') { const p = see(o.hose.tip), l = V(0, .1, -1); this.arm(0, p.x + .05, p.y, p.z, l, V(1, .4, .1)); this.arm(1, p.x - .06, p.y, p.z + .1, l, V(-1, .4, .1)); return; }
    const b = o.load.p, mid = (p, q, k) => V(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k); if (o.heave < .7) { at(0, mid(b.hR, b.sR, .35), up, V(.8, 0, .6)); at(1, mid(b.hL, b.sL, .7), up, V(-.8, 0, .6)); } else { const q = see(mid(mid(b.hL, b.hR, .5), mid(b.kL, b.kR, .5), .8)); const u = clamp((o.heave - .7) / .3, 0, 1), y = -.42 + .2 * u + w.y; this.carry(o.load, u, w); this.arm(0, .2 + w.x, y + .03, -.55, V(1, -.1, .1), V(.1, .8, .6)); this.hide(1); } // the right arm keeps them on the shoulder
  }
}
// What firefighters hold, as everyone else sees it
const AXEPARTS = A => { A(rod(.017, .9, .021, 10), 0xe9dcbc, 0, 0, -.08, { rot: [1.57, 0, 0], size: [1, 1, 1.35] }); A(rod(.0205, .3, .0245, 10), 0x23262c, 0, 0, .21, { rot: [1.57, 0, 0], size: [1, 1, 1.3], line: false }); A(rod(.025, .05, .028, 10), 0x23262c, 0, 0, .36, { rot: [1.57, 0, 0], line: false }); A(rbox(.056, .125, .1, .014), 0xc4231a, 0, 0, -.5); A(rbox(.042, .08, .13, .012), 0xc4231a, 0, -.09, -.5, { line: false }); A(rbox(.028, .07, .185, .009), 0xc4231a, 0, -.15, -.5, { line: false }); A(rbox(.014, .04, .215, .004), 0xdfe6ea, 0, -.198, -.5, { line: false }); A(rbox(.054, .075, .082, .01), 0x9aa4aa, 0, .09, -.5, { line: false }); };
class Kit {
  constructor(d) {
    this.d = d; const g = this.g = new T.Group(), one = f => { const o = new T.Group(); f((geo, c, x, y, z, o2 = {}) => o.add(mesh(geo, c, { at: [x, y, z], ...o2 }))); bake(o); g.add(o); return o; }; // each points along -Z
    this.axe = one(AXEPARTS); // flat-head axe: blade one way, striking face the other
    this.belt = one(AXEPARTS); // the same axe in its scabbard, when the hands are full
    this.tic = one(A => { A(rbox(.15, .125, .075, .018), 0x2a2f38, 0, 0, 0); A(rbox(.162, .137, .04, .02), 0xd8a51f, 0, 0, -.012, { line: false }); A(rod(.032, .05, .036, 16), 0x14171c, 0, .008, -.06, { rot: [1.57, 0, 0], line: false }); A(rbox(.024, .1, .04, .01), 0x14171c, .09, -.01, 0, { line: false }); A(rbox(.024, .1, .04, .01), 0x14171c, -.09, -.01, 0, { line: false }); A(rbox(.012, .012, .006, .003), 0x6fe37a, .05, -.05, .038, { line: false }); });
    this.screen = new T.Mesh(new T.PlaneGeometry(.122, .0915), new T.MeshBasicMaterial({ color: 0x1b1330, fog: false, toneMapped: false })); this.screen.position.set(0, .006, .0385); this.tic.add(this.screen);
    this.gun = new T.Group(); this.gun.add(...gunParts()); bake(this.gun); g.add(this.gun); this.lamp = glow('#fff3cf', .5); g.add(this.lamp);
  }
  update() {
    const d = this.d, o = d.own, on = o.mode !== 'dead', a = d.p.aR, b = d.p.aL, at = (m, p, dir, up = YU) => { m.position.set(p.x, p.y, p.z); P1.copy(dir).normalize(); P2.crossVectors(P1, up); if (P2.lengthSq() < .01) P2.set(1, 0, 0); P2.normalize(); S1.crossVectors(P2, P1); M4.makeBasis(P2, S1, P1.clone().negate()); m.quaternion.setFromRotationMatrix(M4); };
    const free = o.mode === 'on' && !o.load && !o.mon && !o.freeing && !d.trap, h = o.hose; this.axe.visible = free && !h && o.tool === 'axe'; const cam = free && !h && o.tool === 'tic'; this.tic.visible = on; this.gun.visible = free && !!h && h.wet;
    if (this.axe.visible) { const l = V(a.x - b.x, a.y - b.y, a.z - b.z), f = d.f.fwd, k = this.along || (this.along = V().copy(f)), w = (o.two || 0) ** 2 * (3 - 2 * (o.two || 0)), side = V(f.x, -.16, f.z).normalize(); if (l.lengthSq() > .004) k.lerp(l.normalize(), .55).normalize(); const l2 = side.clone().lerp(k, w).normalize(), butt = V(a.x, a.y, a.z).addScaledVector(side, -.66).lerp(P1.set(b.x, b.y, b.z), w); at(this.axe, butt.addScaledVector(l2, .3), l2, V().copy(f).multiplyScalar(-w).addScaledVector(YU, 1 - .65 * w)); }
    this.belt.visible = on && !this.axe.visible; if (this.belt.visible) { const f = d.f, up = V().copy(f.up || YU).addScaledVector(f.fwd, .42).addScaledVector(f.right, .06).normalize(); at(this.belt, V(f.hip.x, f.hip.y, f.hip.z).addScaledVector(f.right, -.25).addScaledVector(f.fwd, .04).addScaledVector(up, -.2), up, V().copy(f.fwd).multiplyScalar(-1)); }
    if (cam) { this.tic.scale.setScalar(1); at(this.tic, V(a.x, a.y, a.z).addScaledVector(d.f.right, -.09).addScaledVector(YU, .04), d.f.fwd); } else if (on) { const f = d.f, up = f.up || YU; this.tic.scale.setScalar(.8); at(this.tic, V(f.c.x, f.c.y, f.c.z).addScaledVector(f.fwd, .19).addScaledVector(f.right, .09).addScaledVector(up, -.03), V().copy(up).multiplyScalar(-1).addScaledVector(f.fwd, .25), f.fwd); } /* the heat camera hangs from its strap on the chest when it is not in the hand: nothing is carried out of sight */ if (this.gun.visible) at(this.gun, o.nozzle, h.on ? o.aim : d.f.fwd);
    this.lamp.visible = on; this.lamp.position.set(d.p.hd.x, d.p.hd.y + .06, d.p.hd.z).addScaledVector(d.f.fwd, .33); if (d.own.mode === 'down') this.lamp.visible = Math.sin(performance.now() * .012) > 0; // a downed firefighter's lamp blinks
  }
}
// ---------- Heat camera ----------
// The picture a fire crew's camera gives: cool things grey, people white, and colour only where it is truly hot, red to yellow. Smoke is no obstacle.
// Doors and walls are thin to it here, which a real one cannot do: fire and people behind them show as fainter shapes.
// kind: 0 the building, 1 people in plain view, 2 people behind something
const heatMat = kind => new T.ShaderMaterial({ uniforms: { cells: U.cells, rooms: U.rooms, tm: U.tm, dmg: { value: NONE }, hole: { value: new T.Vector2() } }, side: kind ? T.FrontSide : T.DoubleSide, depthWrite: kind < 2, depthFunc: kind === 2 ? T.GreaterDepth : T.LessEqualDepth, vertexShader: 'varying vec3 w,n;varying vec2 l;void main(){l=position.xy;vec4 p=vec4(position,1.);vec3 m=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;m=mat3(instanceMatrix)*m;\n#endif\nw=(modelMatrix*p).xyz;n=normalize(mat3(modelMatrix)*m);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: kind ? `varying vec3 w,n;void main(){float e=abs(dot(normalize(n),normalize(w-cameraPosition)));gl_FragColor=vec4(${kind === 1 ? 'vec3(.8+.2*e)' : 'mix(vec3(.5,.6,.72),vec3(.16,.22,.3),e)'},1.);}` : `uniform sampler2D cells,rooms,dmg;uniform vec2 hole;uniform float tm;varying vec3 w,n;varying vec2 l;${LOOKUP}
bool home(vec3 p){return p.x>${X0.toFixed(1)}&&p.x<${X1.toFixed(1)}&&p.z>${Z0.toFixed(1)}&&p.z<${Z1.toFixed(1)}&&p.y>-.2&&p.y<${TOP.toFixed(1)};}
vec3 hot(float h){return clamp(vec3(.25+h*1.5,h*1.5-.35,h*2.2-1.5),0.,1.);}
void main(){if(hole.x>0.&&texture2D(dmg,l/hole).r>.83)discard;vec3 o=normalize(n),d=w-cameraPosition;float far=length(d);d/=far;float e=abs(dot(o,d)),g=.1+.17*e+.05*abs(o.x)+.04*o.y,h=0.;
if(home(w-o*.2)||home(w+o*.2)){vec3 a=w+o*vec3(.5,.1,.5),b=w-o*vec3(.6,.0,.6);float hi=fract((w.y+.01)/${F.toFixed(1)});vec4 c=look(cells,a),r=look(rooms,a);g+=r.b*.12;h=r.b*(.12+.4*smoothstep(.45,1.,hi));if(abs(o.y)<.5&&home(b))h=max(h,look(rooms,b).b*(.34+.3*hi));if(o.y>.5)h=max(h,look(rooms,w-vec3(0.,1.,0.)).b*.4);h*=1.-.6*c.g;}
float k0=floor((cameraPosition.y+.25)/${F.toFixed(1)});for(int i=1;i<40;i++){float s=float(i)*.4;if(s>far+8.)break;vec3 p=cameraPosition+d*s;if(!home(p))continue;float y=mod(p.y,${F.toFixed(1)}),f=look(cells,p).r;if(f<.04)continue;float top=1.1+1.5*f+.3*sin(p.x*3.+tm*7.)*sin(p.z*3.7+tm*5.);f*=smoothstep(top,top*.25,y);float back=s-far;h=max(h,(.35+.65*f)*smoothstep(.04,.3,f)*(back<.25?1.:.62-back*.035)*(floor((p.y+.25)/${F.toFixed(1)})==k0?1.:.7));}
vec3 q=mix(vec3(g),hot(h),smoothstep(.12,.34,h));gl_FragColor=vec4(q*q,1.);}` });
class HeatCam {
  constructor() { this.all = heatMat(0); this.body = heatMat(1); this.ghost = heatMat(2); this.c = new T.PerspectiveCamera(50, 4 / 3, .15, 60); this.rt = []; this.n = 0; }
  // Drawn small and only when somebody is holding one
  shoot(R, scene, cam, i, hands, figs) {
    let t = this.rt[i]; if (!t) { t = this.rt[i] = new T.WebGLRenderTarget(320, 240); t.texture.colorSpace = T.SRGBColorSpace; t.wait = 0; } if (hands.screen.material.map !== t.texture) { hands.screen.material.map = t.texture; hands.screen.material.color.setHex(0xffffff); hands.screen.material.needsUpdate = true; } if (t.wait-- > 0) return; t.wait = 1;
    const c = this.c, bg = scene.background, fog = scene.fog, was = R.getRenderTarget(), vis = figs.map(f => f.g.visible), auto = R.autoClear, clear = R.getClearColor(C2).clone(); c.position.copy(cam.position); c.quaternion.copy(cam.quaternion); c.updateMatrixWorld(); scene.fog = null; hands.g.visible = false; R.setScissorTest(false); R.setRenderTarget(t); R.setClearColor(0x0c0d10); R.autoClear = true; figs.forEach(f => f.g.visible = false); scene.overrideMaterial = this.all; R.render(scene, c);
    const keep = scene.children.map(o => o.visible); scene.children.forEach(o => o.visible = false); figs.forEach((f, k) => f.g.visible = vis[k] && !f.off); R.autoClear = false; const near = f => f.g.visible && f.d.f.c.distanceTo(c.position) < 11 && Math.floor((f.d.f.c.y + .2) / F) === Math.floor((c.position.y + .2) / F), seen = figs.map(f => f.g.visible); figs.forEach(f => f.g.visible = near(f)); scene.overrideMaterial = this.ghost; R.render(scene, c); figs.forEach((f, k) => f.g.visible = seen[k]); scene.overrideMaterial = this.body; R.render(scene, c); scene.children.forEach((o, k) => o.visible = keep[k]); figs.forEach((f, k) => f.g.visible = vis[k]); scene.overrideMaterial = null; scene.fog = fog; scene.background = bg; R.autoClear = auto; R.setClearColor(clear); R.setRenderTarget(was); hands.g.visible = true;
  }
}
globalThis.FireArt = { HeatCam, House, Map1, Flames, Smoke, Truck, Lines, Spools, Bits, Drops, Kit, Hands, street, U, wall, wood };
})();
