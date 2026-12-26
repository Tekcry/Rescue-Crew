// Water as you see it in the building: a skin over every floor that is only as big as the puddle, runs the way the water runs, and catches the firelight.
(function () {
const T = THREE, { F, FLOORS, X0, Z0, NX, NZ, PER, FLIGHT } = Fire, { U } = FireArt, N = PER * FLOORS;
const tex = f => { const t = new T.DataTexture(new Float32Array(N * 4), NX, NZ * FLOORS, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return f ? f(t) : t; };
const GET = `uniform sampler2D pool;
vec4 cellAt(ivec2 c,int k){return texelFetch(pool,ivec2(c.x,c.y+k*${NZ}),0);}
// Depth and flow at a point, blended between patches of the same room only, so it never shows through a wall
vec3 water(vec2 g,int k){ivec2 me=ivec2(clamp(floor(g),vec2(0.),vec2(${NX - 1}.,${NZ - 1}.)));float z=cellAt(me,k).a;vec2 q=g-.5,b=floor(q),f=q-b;vec3 s=vec3(0.);float w=0.;for(int j=0;j<2;j++)for(int i=0;i<2;i++){ivec2 c=ivec2(b)+ivec2(i,j);if(c.x<0||c.y<0||c.x>=${NX}||c.y>=${NZ})continue;vec4 v=cellAt(c,k);if(abs(v.a-z)>.2)continue;float m=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y);s+=v.rgb*m;w+=m;}return w>0.?s/w:vec3(0.);}`;
class Pools {
  constructor() {
    const p = [], g = [], ix = [], quad = (a, b, c, d, k) => { const n = p.length / 3; for (const v of [a, b, c, d]) { p.push(v[0], v[1], v[2]); g.push(v[3] ?? v[0] - X0, v[4] ?? v[2] - Z0, k); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }, up = .012;
    for (let k = 0; k < FLOORS; k++) for (let j = 0; j < NZ * 2; j++) for (let i = 0; i < NX * 2; i++) { const x = X0 + i / 2, z = Z0 + j / 2; if (x < -8 && z < -1.5) continue; quad([x, k * F, z + .5], [x + .5, k * F, z + .5], [x + .5, k * F, z], [x, k * F, z], k); }
    const n = 11, d = (FLIGHT.z0 - FLIGHT.z1) / n, r = FLIGHT.rise / n; for (let k = 0; k < FLOORS - 1; k++) { const y = k * F; for (let i = 0; i < n; i++) { // over each step and down the front of it
      const a = FLIGHT.z0 - i * d, h = y + (i + 1) * r + up; quad([-12, h, a], [-10.05, h, a], [-10.05, h, a - d], [-12, h, a - d], k); quad([-12, h - r, a + up], [-10.05, h - r, a + up], [-10.05, h, a + up], [-12, h, a + up], k); const b = FLIGHT.z1 + i * d, e = y + FLIGHT.rise + (i + 1) * r + up; quad([-9.95, e, b + d], [-8, e, b + d], [-8, e, b], [-9.95, e, b], k); quad([-8, e - r, b - up], [-9.95, e - r, b - up], [-9.95, e, b - up], [-8, e, b - up], k); }
      quad([-12, y + FLIGHT.rise + up, FLIGHT.z1], [-8, y + FLIGHT.rise + up, FLIGHT.z1], [-8, y + FLIGHT.rise + up, Z0], [-12, y + FLIGHT.rise + up, Z0], k); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('g', new T.Float32BufferAttribute(g, 3)); geo.setIndex(ix); this.tex = tex(); this.u = { pool: { value: this.tex }, burns: U.burns, tm: U.tm, nt: U.nt, ce: U.ce, cd: U.cd, cc: U.cc, lamp: { value: new T.Vector3() }, lampOn: { value: 0 } };
    const m = this.mat = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: `attribute vec3 g;varying vec3 vG;varying vec3 vP;${GET}
void main(){vG=g;vec3 q=position;int k=int(g.z+.5);if(!(q.x<-7.99&&q.z<-1.49)){vec3 w=water(g.xy,k);q.y+=.006+w.x*1.02;}vP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
      fragmentShader: `uniform sampler2D burns;uniform float tm,nt,lampOn;uniform vec3 ce,cd,lamp;uniform vec2 cc;varying vec3 vG;varying vec3 vP;${GET}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float wave(vec2 p){return n2(p*3.1)*.6+n2(p*7.3+4.)*.3+n2(p*15.+9.)*.1;}
void main(){
 if(cc.x>.01&&dot(vP-ce,cd)<cc.x&&vP.y>cc.y)discard;int k=int(vG.z+.5);vec3 w=water(vG.xy,k);float d=w.x,sp=length(w.yz);if(d<.00025)discard;
 float edge=n2(vP.xz*2.3+vP.y)*.55+n2(vP.xz*6.7)*.3+n2(vP.xz*19.)*.15,a=smoothstep(.75,1.15,d/.0011*(.45+edge*1.1));if(a<.01)discard; // a puddle ends where the floor rises, never in a straight line
 vec2 fl=sp>.01?w.yz/sp:vec2(0.);float s1=fract(tm*.5),s2=fract(tm*.5+.5);vec2 q=vP.xz+vP.y*.6,o=fl*min(sp,3.);float amp=.12+min(sp,2.5)*.5;vec2 e=vec2(.03,0.);
 #define W(p) mix(wave((p)-o*s1+tm*.07),wave((p)-o*s2+7.-tm*.05),abs(s1-.5)*2.)
 float c0=W(q);vec3 nrm=normalize(vec3((c0-W(q+e.xy))*amp/.03*.35,1.,(c0-W(q+e.yx))*amp/.03*.35)),v=normalize(cameraPosition-vP);float fr=.04+.96*pow(1.-max(dot(v,nrm),0.),4.);
 vec3 r=reflect(-v,nrm);vec2 at=(vG.xy+r.xz/max(r.y,.35)*1.6);at=clamp(at,vec2(.5),vec2(${NX}.-.5,${NZ}.-.5));vec4 fire=texture2D(burns,vec2(at.x/${NX}.,(float(k)*${NZ}.+at.y)/${NZ * FLOORS}.)),here=texture2D(burns,vec2(vG.x/${NX}.,(float(k)*${NZ}.+vG.y)/${NZ * FLOORS}.));
 vec3 c=mix(vec3(.035,.045,.055),vec3(.09,.13,.15),smoothstep(.0,.25,d))*mix(1.,.6,nt);float flick=.85+.15*sin(tm*11.+vP.x*2.)*sin(tm*7.+vP.z*3.);c+=vec3(1.,.42,.1)*fire.a*flick*(fr*2.2+.1);c+=vec3(1.,.6,.24)*pow(fire.a,2.)*smoothstep(.6,.95,c0)*.8;
 vec3 l=lamp-vP;float ld=length(l);l/=ld;float hs=pow(max(dot(nrm,normalize(l+v)),0.),90.)*lampOn/(1.+ld*ld*.05);c+=vec3(1.,.95,.82)*(hs*1.5+lampOn*fr*.10/(1.+ld*.25));
 float foam=smoothstep(.7,2.4,sp)*smoothstep(.45,.75,W(q*1.7+3.))*smoothstep(.004,.02,d);c=mix(c,vec3(.75,.8,.82)*(.25+fire.a*.6+lampOn*.5/(1.+ld*.3)),foam*.75);
 gl_FragColor=vec4(c,a*clamp(.34+fr*.6+smoothstep(.0,.12,d)*.45+foam*.4,0.,.94));
 #include <colorspace_fragment>
}` });
    this.m = new T.Mesh(geo, m); this.m.frustumCulled = false; this.m.renderOrder = 1;
  }
  load(s) { this.f = s.pool.f; const a = this.tex.image.data; for (let c = 0; c < N; c++) a[c * 4 + 3] = s.tower.zones[s.tower.zi[c]].n; this.go = 0; }
  update(dt) { const f = this.f, a = this.tex.image.data; this.m.visible = !!f.live; if (!f.live || (this.go -= dt) > 0) return; this.go = 1 / 40; for (let c = 0, i = 0; c < N; c++, i += 4) { const h = f.h[c], k = h > .0004 ? 1 / h : 0; a[i] = h; a[i + 1] = Math.max(-6, Math.min(6, f.qx[c] * k)); a[i + 2] = Math.max(-6, Math.min(6, f.qz[c] * k)); } this.tex.needsUpdate = true; }
}
// Holes and axe cuts, for the skin of a door
const NU = Fire.NU, NV = Fire.NV, WOOD = { u: 'uniform sampler2D dmg;uniform vec4 cuts[12];uniform float lens[12],nCut,dw;float raw=0.;float gone(vec2 p){vec2 g=vec2(p.x/dw,p.y/dh);if(g.x<0.||g.y<0.||g.x>1.||g.y>1.)return 0.;return texture2D(dmg,g).r;}',
  f: `if(nCut>.5||gone(vec2(dw*.5,1.))>.0){vec2 p=vL.xy;float g=gone(p),ns=nn(p*vec2(16.,4.))*.6+nn(p*vec2(38.,9.))*.4,e=g*1.12+(ns-.5)*.55*smoothstep(.15,.6,g);raw=smoothstep(.72,.8,e);bool cut=e>.94;for(int i=0;i<12;i++){if(float(i)>=nCut)break;vec4 c=cuts[i];vec2 q=p-c.xy;float s=dot(q,c.zw),t=abs(q.x*c.w-q.y*c.z),k=1.-smoothstep(.55,1.,abs(s)/lens[i]);float wd=.012*k+.004*(ns-.5);if(k>0.){if(t<wd){if(g>.62)cut=true;raw=1.;diffuseColor.rgb*=.12;}raw=max(raw,smoothstep(.25,.4,k)*smoothstep(.034,.026,t+ns*.02));}}if(cut)discard;vec3 wood=mix(vec3(.44,.3,.17),vec3(.3,.19,.1),nn(p*vec2(60.,5.)));if(!gl_FrontFacing)diffuseColor.rgb=wood*.55;else diffuseColor.rgb=mix(diffuseColor.rgb,wood,raw*.85*(1.-smoothstep(.35,.7,k)));}` };
// The outline is a slightly larger dark shell round the leaf, which would show through every hole: once a door is damaged only its outer edge is drawn
const rimmed = (line, u) => { const m = line.clone(); m.uniforms = { ...line.uniforms, dmg: u.dmg, dw: u.dw, dh: u.dh }; m.vertexShader = 'varying vec2 l;' + m.vertexShader.replace('void main(){', 'void main(){l=position.xy;'); m.fragmentShader = 'uniform sampler2D dmg;uniform float dw,dh;varying vec2 l;' + m.fragmentShader.replace('void main(){', 'void main(){if(min(min(l.x,dw-l.x),min(l.y,dh-l.y))>.05||texture2D(dmg,vec2(l.x/dw,l.y/dh)).r>.6)discard;'); return m; };
// The heat camera draws everything with one material, so a damaged door hands it its holes just for its own turn
const holed = (o, u) => { o.onBeforeRender = (R, s, c, g, m) => { if (m.uniforms && m.uniforms.hole) { m.uniforms.dmg.value = u.dmg.value; m.uniforms.hole.value.set(u.dw.value, u.dh.value); m.uniformsNeedUpdate = true; } }; o.onAfterRender = (R, s, c, g, m) => { if (m.uniforms && m.uniforms.hole) { m.uniforms.hole.value.set(0, 0); m.uniformsNeedUpdate = true; } }; };
const blank = () => { const t = new T.DataTexture(new Uint8Array(NU * NV * 4), NU, NV, T.RGBAFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
Object.assign(FireArt, { Pools }); FireArt.wood.WOOD = WOOD; FireArt.wood.blank = blank;
FireArt.wood.mark = (l, h) => { const w = l.p.wood; if (!w || l.ver === w.ver) return; l.ver = w.ver; const u = l.m.u; if (!u.own) { u.own = true; u.dmg.value = blank(); l.m.side = T.DoubleSide; l.m.needsUpdate = true; l.v.traverse(o => { if (!o.isMesh) return; if (o.material.side === T.BackSide && o.material.uniforms) o.material = rimmed(o.material, u); holed(o, u); }); } const a = u.dmg.value.image.data; for (let i = 0; i < w.g.length; i++) a[i * 4] = Math.min(1, w.g[i] >= 1 ? 1 : w.g[i] * .8) * 255; u.dmg.value.needsUpdate = true; u.nCut.value = w.cuts.length; w.cuts.forEach((c, i) => { u.cuts.value[i].set(c.u, c.v, Math.sin(c.a), Math.cos(c.a)); u.lens.value[i] = c.l / 1.4; }); void h; };
})();
