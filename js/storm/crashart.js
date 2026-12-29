// What a rig coming down looks like, apart from the steel itself: the crown and column of water where something huge goes in, spray, steam, dust, sparks, and wires that part and whip.
(function () {
const T = THREE, { V, dark, toon, rod } = Art, R = Math.random, r = () => R() - .5, M = new T.Matrix4(), Q1 = new T.Quaternion(), P1 = V(), P2 = V(), S1 = V(), YU = V(0, 1, 0);
// ---------- Water thrown up. Each is a sheet of water: what left first is highest, and all of it falls back as thrown water does. A wide crown at once, then a tall column out of the middle as the hole closes ----------
class Geysers {
  constructor(n = 24) {
    this.n = n; this.i = 0; const g = new T.CylinderGeometry(1, 1, 1, 40, 14, true).translate(0, .5, 0); this.a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new T.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4); this.a.setUsage(T.DynamicDrawUsage); this.b.setUsage(T.DynamicDrawUsage); g.setAttribute('ga', this.a); g.setAttribute('gb', this.b);
    this.u = { t: { value: 0 }, nt: dark, fg: { value: new T.Color() }, q: { value: 0 }, ...Art.beams }; this.end = 0;
    this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: this.u, vertexShader: `attribute vec4 ga,gb;uniform float t;varying vec2 v;varying float b0,sd,D,tall;varying vec3 wp,vn;
float h1(float p){return fract(sin(p*127.1)*43758.5453);}float n1(float a,float k){float i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(h1(mod(i,k)),h1(mod(i+1.,k)),f);}
void main(){float ag=t-gb.x,H=gb.y,u=sqrt(2.*9.81*H),dur=u/9.81*.75;v=uv;sd=ga.w;tall=gb.z;float an=uv.x*6.28318,rg=n1(uv.x*22.+sd*.0,22.)*.6+n1(uv.x*9.,9.)*.6;float kv=mix(.62,1.12,rg);float b=ag-(1.-uv.y)*dur;b0=b;vec3 p=vec3(0.,-3.,0.);if(ag>0.&&ag<dur+u/4.9+.3){float c=max(b,0.),up=u*kv*c-4.905*c*c,rad=gb.z+gb.w*c*(.75+.5*n1(uv.x*7.+3.,7.));p=vec3(cos(an)*rad,max(up,-2.),sin(an)*rad);}
wp=p+ga.xyz;vn=vec3(cos(an),0.,sin(an));vec4 m=viewMatrix*vec4(wp,1.);D=-m.z;gl_Position=ag<0.||ag>dur+u/4.9+.3?vec4(0.,0.,-9.,1.):projectionMatrix*m;}`,
      fragmentShader: `uniform float t,nt,q;uniform vec3 fg;varying vec2 v;varying float b0,sd,D,tall;varying vec3 wp,vn;${Art.BEAM}
float h2(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){if(b0<0.)discard;float an=v.x*6.28318;vec2 c=vec2(cos(an),sin(an))*tall*1.7;float s=n2(vec2(c.x*1.3+c.y*.8+sd,b0*1.6))*.5+n2(vec2(c.x*3.1-c.y*2.3+sd,b0*3.4+7.))*.32+n2(vec2((c.x+c.y)*7.,b0*7.))*.18;float torn=.14+b0*.17+smoothstep(.72,1.,v.y)*.25;if(s<torn)discard;
float k=smoothstep(torn,torn+.22,s);vec3 lo=vec3(.42,.68,.72),hi=vec3(.95,1.,.99),col=mix(lo,hi,step(.35,k)*.6+step(.12,k)*.4);col*=.88+.12*step(0.,dot(vn,vec3(-.5,0.,.42)));float bm=min(beam(wp,0),1.);col*=mix(vec3(1.),vec3(.055,.07,.085)+1.2*bm,nt);float z=D*q;gl_FragColor=vec4(mix(fg,col,exp(-z*z)),1.);
#include <colorspace_fragment>
}` }), n); this.m.frustumCulled = false; this.m.visible = false;
  }
  put(x, y, z, t, H, r0, w) { const i = this.i = (this.i + 1) % this.n; this.a.setXYZW(i, x, y, z, R() * 50); this.b.setXYZW(i, t, H, r0, w); this.a.needsUpdate = this.b.needsUpdate = true; this.end = Math.max(this.end, t + 12); }
  update(t, fog) { this.u.t.value = t; this.u.fg.value.copy(fog.color); this.u.q.value = fog.density; this.m.visible = t < this.end; if (t < this.end - 60) { this.b.array.fill(-99); this.end = 0; } }
}
// ---------- Spray: rags of water flung out, drawn out along the way they fly, that tear into streaks as they go and fall back. The graphics card works out where each one is, so they cost nothing to move ----------
class Spray {
  constructor(n = 700) {
    this.n = n; this.i = 0; this.end = 0; const g = new T.PlaneGeometry(1, 1), at = (k, s, v = 0) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * s).fill(v), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.o = at('so', 4); this.v = at('sv', 4, -99); this.k = at('sk', 3); this.u = { t: { value: 0 }, nt: dark, wd: { value: new T.Vector2() }, fg: { value: new T.Color() }, q: { value: 0 }, ...Art.beams };
    this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: this.u, vertexShader: `attribute vec4 so,sv;attribute vec3 sk;uniform float t;uniform vec2 wd;varying vec2 v;varying float a,sd,D,len;varying vec3 wp;void main(){float ag=t-sv.w;a=ag/sk.y;sd=so.w;v=uv;len=1.;D=1.;wp=so.xyz;if(ag<0.||a>1.){gl_Position=vec4(0.,0.,-9.,1.);return;}float dr=(1.-exp(-.45*ag))/.45;vec3 p=so.xyz+vec3(sv.x*dr+wd.x*ag*ag*.25,sv.y*ag-4.905*ag*ag,sv.z*dr+wd.y*ag*ag*.25),u=vec3(sv.x*exp(-.45*ag)+wd.x*ag*.5,sv.y-9.81*ag,sv.z*exp(-.45*ag)+wd.y*ag*.5);
vec4 m=viewMatrix*vec4(p,1.);vec3 w=(viewMatrix*vec4(u,0.)).xyz;float sp=length(w.xy);vec2 d=sp>.01?w.xy/sp:vec2(0.,1.),s=vec2(d.y,-d.x);float wide=sk.x*(.55+.9*a);len=(1.6+sp*.2)*(1.+.4*a);m.xy+=s*position.x*wide+d*position.y*wide*len;wp=p;D=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform float nt,q;uniform vec3 fg;varying vec2 v;varying float a,sd,D,len;varying vec3 wp;${Art.BEAM}
float h2(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 c=v-.5;float s=n2(vec2(v.x*5.+sd*9.,v.y*len*1.1+sd*31.))*.45+n2(vec2(v.x*11.+sd*5.,v.y*len*3.4+sd*17.))*.55,ed=1.-smoothstep(.12,.5,length(vec2(c.x,c.y*.95)+(s-.5)*.3)),k=ed*(.1+s*1.45)-.4-a*.42;if(k<0.)discard;vec3 col=mix(vec3(.55,.76,.78),vec3(.95,1.,.99),step(.1,k)*.65+step(.24,k)*.35);col*=mix(vec3(1.),vec3(.055,.07,.085)+1.2*min(beam(wp,0),1.),nt);float z=D*q;gl_FragColor=vec4(mix(fg,col,exp(-z*z)),1.);
#include <colorspace_fragment>
}` }), n); this.m.frustumCulled = false; this.m.visible = false;
  }
  add(x, y, z, vx, vy, vz, t, size, life) { const i = this.i = (this.i + 1) % this.n; this.o.setXYZW(i, x, y, z, R()); this.v.setXYZW(i, vx, vy, vz, t); this.k.setXYZ(i, size, life, 0); this.o.needsUpdate = this.v.needsUpdate = this.k.needsUpdate = true; this.end = Math.max(this.end, t + life); }
  update(t, fog, W) { this.u.t.value = t; this.u.wd.value.set(W.x * .12, W.z * .12); this.u.fg.value.copy(fog.color); this.u.q.value = fog.density; this.m.visible = t < this.end; if (t < this.end - 60) { this.v.array.fill(-99); this.v.needsUpdate = true; this.end = 0; } }
}
// ---------- The crane's wires: stays from the frame on its roof out to the boom, and the hoist down to the hook. They hang in a sag, and when they part the loose end whips ----------
const N = 9;
class Wires {
  constructor(F) {
    this.F = F; const cab = F.boom[0].mod.parts.find(p => p.wreck === 'cab'), B = F.boom, A = Rescue.BOOM, d = B.dir, up = V(0, -d.z, d.y), at = (k, q) => A.a.clone().addScaledVector(d, B.len * k).addScaledVector(up, 1.3).setX(16 + q); this.l = []; for (const q of [-1, 1]) for (const [k, i] of [[.5, 1], [.97, 2]]) this.l.push({ a: cab, ra: V(16 + q * .5, 70, -.6), b: B[i], rb: at(k, q * .8), stay: true }); for (const q of [-.3, .3]) this.l.push({ a: B[2], ra: V(16 + q, 84.6, -56.4), b: F.hook, rb: V(16 + q, 75.4, -56.4) });
    for (const w of this.l) { w.len = w.ra.distanceTo(w.rb) * 1.004; w.p = null; w.off = false; } this.m = new T.InstancedMesh(rod(.055, 1, .055, 5), toon(0x2b3036), this.l.length * (N - 1)); this.m.frustumCulled = false; this.m.castShadow = true;
  }
  update(dt, seat, down) {
    let n = 0; const e = Math.min(dt, .033); for (const w of this.l) {
      const gone = w.a.sunk || w.b.sunk && !w.off; seat(w.a, Q1, P1); const a = (w.A || (w.A = V())).copy(w.ra).applyQuaternion(Q1).add(P1); if (!w.b.sunk) { seat(w.b, Q1, P1); (w.B || (w.B = V())).copy(w.rb).applyQuaternion(Q1).add(P1); } const b = w.B; if (!w.p) w.p = Array.from({ length: N }, (_, i) => { const p = V().lerpVectors(a, b, i / (N - 1)); p.o = p.clone(); return p; });
      if (w.stay && down && !w.off) { w.off = true; for (const [i, p] of w.p.entries()) p.o.addScaledVector(P2.set(r() * 3, -4 - 5 * R(), 8 + 6 * R()), -e * i / N); } const P = w.p, seg = w.len / (N - 1); if (e > 0) for (const p of P) { P2.copy(p).sub(p.o).multiplyScalar(w.off ? .995 : .97); p.o.copy(p); p.add(P2); p.y -= 9.81 * e * e; }
      for (let k = 0; k < 6; k++) { P[0].copy(a); if (!w.off) P[N - 1].copy(b); for (let i = 1; i < N; i++) { const p = P[i], q = P[i - 1], l = p.distanceTo(q) || 1e-3; if (l < seg) continue; const c = (l - seg) / l * (i === 1 || !w.off && i === N - 1 ? 1 : .5); P2.copy(q).sub(p).multiplyScalar(c); if (i < N - 1 || w.off) p.add(P2); if (i > 1) q.sub(P2); } } if (!w.off) P[N - 1].copy(b);
      for (let i = 1; i < N; i++) { const p = P[i], q = P[i - 1]; if (gone || p.y < -20) { M.makeTranslation(0, -900, 0); } else { const l = P2.copy(p).sub(q).length() || 1e-3; Q1.setFromUnitVectors(YU, P2.divideScalar(l)); M.compose(P1.copy(p).add(q).multiplyScalar(.5), Q1, S1.set(1, l, 1)); } this.m.setMatrixAt(n++, M); }
    } this.m.instanceMatrix.needsUpdate = true;
  }
}
// ---------- Bursts. S: big soft puffs, P: small hard ones. n: how much there is room for ----------
const burst = {
  // Something goes into the sea. It throws out a crown at once, the hole shuts, and a column goes up from the middle; mist hangs about after
  sploosh(e, t, G, F, S, P, W, night) {
    const s = e.s, op = night ? .34 : .62; if (s > .3) { G.put(e.x, e.y - .3, e.z, t, 2 + 4 * s, 1.2 + 2.2 * s, 2.2 + 2.2 * s); if (s > .55) G.put(e.x, e.y - .3, e.z, t + .16, 3 + 5.4 * s, .8 + 1.3 * s, 1 + 1.2 * s); if (s > .8) G.put(e.x, e.y - .3, e.z, t + .45, 5 + 7.6 * s, .5 + .75 * s, .4 + .5 * s); }
    for (let i = 0, n = Math.min(170, 10 + 48 * s); i < n; i++) { const a = R() * 6.28, c = R(), v = (1 + 3 * s) * (.25 + c), u = (6 + 4.6 * s) * (1.2 - .75 * c) * (.55 + R() * .5); F.add(e.x + Math.cos(a) * s * 2, e.y, e.z + Math.sin(a) * s * 2, Math.cos(a) * v, u, Math.sin(a) * v, t + R() * .45, (.45 + .3 * s) * (.35 + R() * .9), u / 4.905 + .3); }
    for (let i = 0, n = Math.min(80, 10 + 28 * s); i < n; i++) { const a = R() * 6.28, v = 2 + R() * (3 + 3.2 * s); P.add(e.x + Math.cos(a) * s * 2, e.y + .3, e.z + Math.sin(a) * s * 2, Math.cos(a) * v, 4 + R() * (5 + 5 * s), Math.sin(a) * v, .08 + R() * .16 * (1 + s * .3), 1.4 + R() * 1.6, 0xf0fffa, { drop: true, drag: .15 }); }
    if (s > .9) for (let i = 0; i < 5 * s; i++) S.add(e.x + r() * 12 * s, e.y + 1.5 + R() * 3, e.z + r() * 12 * s, W.x * .3 + r() * 3, 1 + R() * 1.6, W.z * .3 + r() * 3, 3.5 + 1.4 * s, 3.5 + R() * 2.5, 0xdfeeee, { grav: .2, grow: 1.5, drag: .7, op: op * .16 });
  },
  // Steel on steel: sparks thrown out flat, a puff of rust and dust, and a few bright bits that go on falling
  crunch(e, S, P, W) {
    const s = e.s; for (let i = 0; i < 26 * s; i++) { const a = R() * 6.28, v = 3 + R() * 10; P.add(e.x + r(), e.y + r() * .6, e.z + r(), Math.cos(a) * v, R() * 6 - 1, Math.sin(a) * v, .06 + R() * .07, .5 + R() * .9, R() < .4 ? 0xfff0b0 : 0xffb347, { grav: 9, drag: .4, drop: R() < .5 }); }
    for (let i = 0; i < 9 * s + 1; i++) S.add(e.x + r() * 4 * s, e.y + r() * 1.5, e.z + r() * 4 * s, r() * 7 * s + W.x * .15, 1 + R() * 2.5, r() * 7 * s + W.z * .15, 1.1 + 1.3 * s, 1.6 + R() * 1.8, R() < .5 ? 0x7d6a58 : 0x5b554f, { grav: .5, grow: 2.2, drag: 1.4, op: .5 });
  },
  rivet(e, S, P) { const a = R() * 6.28; for (let i = 0; i < 3 + 7 * e.s; i++) { const b = a + r() * .9, v = 4 + R() * 8; P.add(e.x, e.y, e.z, Math.cos(b) * v, 1 + R() * 3, Math.sin(b) * v, .05 + R() * .05, .4 + R() * .6, 0xffd27a, { grav: 9, drop: true }); } for (let i = 0; i < 2 + 3 * e.s; i++) S.add(e.x + r() * 2, e.y - .3, e.z + r() * 2, r(), -1 - R(), r(), .8, 1.6 + R(), 0x7a6350, { grav: 2.4, grow: 1.8, drag: .8, op: .45 }); },
  steam(e, S, W, night) { for (let i = 0; i < 3; i++) S.add(e.x + r() * 2.5, e.y + .3, e.z + r() * 2.5, W.x * .3 + r() * 2, 4 + R() * 5, W.z * .3 + r() * 2, 1.4 + R(), 2 + R() * 2, 0xf2f6f6, { grav: -.6, grow: 2.6, drag: .9, op: night ? .3 : .5 }); },
  // The whole of a section letting go: dust shaken out of every joint
  collapse(e, S, W) { for (let i = 0; i < 26 * e.s; i++) S.add(e.x + r() * 26, e.y + r() * 6, e.z + r() * 22, r() * 4 + W.x * .15, -R() * 3, r() * 4 + W.z * .15, 2 + R() * 1.6, 2.6 + R() * 2.4, R() < .6 ? 0x6e6358 : 0x4b4844, { grav: .8, grow: 2.2, drag: .9, op: .42 }); }
};
Object.assign(Art, { Geysers, Spray, Wires, burst });
})();
