// CONCEPTS for the look of the game, lighting first. Not even fetched unless the address asks (index.html): ?look=a to f starts with that one, ?look=now with today's look, and a small button steps through them all while playing (js/main.js and js/storm/art.js only call this file when it has made Look). Drawing only: nothing here is read by a sim.
//   a  grounded      soft shadows worked out from the shapes of people and the helicopter, in place of the shadow map
//   b  break in the cloud   one low hard light with long shadows, on the water too, over a box that follows the camera
//   c  searchlight   everything else darker; the helicopter's lamp lights, casts and leaves a gleam, by day as well
//   d  corners       the picture's own depth darkens corners, under eaves and where things meet
//   e  wet storm     sheen on everything wet, a light rim on people, low mist, storm colours, lightning that lights from its own side
//   f  full system   three levels on the game's own Quality setting: low a+e, medium adds c's shadow and b's shadows on the water, high adds d
(function () {
const T = THREE, V3 = (x, y, z) => new T.Vector3(x, y, z), ALL = ['', 'a', 'b', 'c', 'd', 'e', 'f'], NAME = { '': 'today', a: 'grounded', b: 'break in the cloud', c: 'searchlight', d: 'corners', e: 'wet storm', f: 'full system' };
let want = (/[?&]look=([a-f])(?:&|$)/.exec(location.search) || [])[1] || '', CAP, LOW, LAMP, AO, WET, RIM, STORM, SEASH, HEMI, DEF; // '' is today's look
const U = { lkA: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, lkB: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, lkN: { value: 0 }, lkSun: { value: V3(-.5, .76, .42).normalize() }, lkNt: { value: 0 }, lkWet: { value: 1 }, lkLv: { value: 0 }, lkT: { value: 0 }, lkFl: { value: 0 }, lkBolt: { value: V3(0, 1, 0) }, lkSky: { value: new T.Color() },
  lkM: { value: null }, lkMm: { value: new T.Matrix4() }, lkMo: { value: 0 }, lkS: { value: null }, lkSm: { value: new T.Matrix4() }, lkSo: { value: 0 }, lkLp: { value: V3() }, lkLd: { value: V3(0, -1, 0) }, lkLk: { value: 0 }, lkDk: { value: 1 }, lkOn: { value: 0 } }, DUSK = .66;
const PARS = `uniform vec4 lkA[16],lkB[16];uniform int lkN;uniform vec3 lkSun,lkSky,lkBolt,lkLp,lkLd;uniform float lkOn,lkNt,lkWet,lkLv,lkT,lkFl,lkMo,lkSo,lkLk,lkDk;uniform sampler2D lkM,lkS;uniform mat4 lkMm,lkSm;
float lkH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float lkNs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lkH(i),lkH(i+vec2(1,0)),f.x),mix(lkH(i+vec2(0,1)),lkH(i+vec2(1,1)),f.x),f.y);}
/* how much light gets past the people and the helicopter to this place: each is two pills. Near one it is dark all round; further off only on the side away from the light */
float lkCaps(vec3 p,vec3 n){float s=1.;for(int i=0;i<16;i++){if(i>=lkN)break;vec3 a=lkA[i].xyz,ab=lkB[i].xyz-a,pa=p-a;float r=lkA[i].w,c=dot(ab,ab),e=dot(ab,pa);vec3 d=ab*clamp(e/c,0.,1.)-pa;float l2=dot(d,d);if(l2>900.*r*r||l2<1.6*r*r)continue;float l=sqrt(l2);s*=1.-.8*max(dot(n,d)/l,0.)*min(1.,1.7*r*r/l2);
float b=dot(lkSun,ab),g=dot(lkSun,pa),k=clamp((e-b*g)/max(c-b*b,1e-3),0.,1.),t=max(b*k-g,0.);float q=length(pa+lkSun*t-ab*k);s*=1.-lkB[i].w*smoothstep(r*1.05+t*.09,r*.45,q)*smoothstep(0.,.25,t)*exp(-t*.035);}return s;}
float lkTap(sampler2D m,vec2 u,float z){return step(z,unpackRGBAToDepth(texture2D(m,u)));}
float lkShade(sampler2D m,mat4 M,vec3 p,float e,float bias){vec4 c=M*vec4(p,1.);vec3 q=c.xyz/c.w;if(c.w<=0.||q.x<.01||q.x>.99||q.y<.01||q.y>.99||q.z>1.)return 1.;q.z-=bias;float s=lkTap(m,q.xy+vec2(-e,-.4*e),q.z)+lkTap(m,q.xy+vec2(.4*e,-e),q.z)+lkTap(m,q.xy+vec2(e,.4*e),q.z)+lkTap(m,q.xy+vec2(-.4*e,e),q.z);vec2 f=smoothstep(.5,.42,abs(q.xy-.5));return mix(1.,s*.25,f.x*f.y);}
vec3 lkGrade(vec3 c){float l=dot(c,vec3(.3,.59,.11));c=mix(c*vec3(.8,.95,1.1),c,smoothstep(.12,.6,l+.5*max(c.r-c.b,0.)));c=mix(vec3(l),c,1.14);vec3 k=clamp(c,0.,1.);return mix(c,k*k*(3.-2.*k),.3*(1.-lkNt));}
/* mist lying low over the water, thickest far off */
vec3 lkMist(vec3 c,vec3 p,float d){float m=(1.-exp(-d*.011))*exp(-max(p.y-lkLv,0.)*.16)*(.5+.5*lkNs(p.xz*.03+lkT*vec2(.12,.05)));return mix(c,lkSky*1.12,m*.5*(1.-.5*lkNt));}
`;
const has = b => b ? 1 : 0, flags = () => { const on = (...l) => l.includes(want); CAP = on('a', 'f'); LOW = on('b'); LAMP = on('c', 'f'); AO = on('d', 'f'); WET = on('c', 'e', 'f'); RIM = on('e', 'f'); STORM = on('e', 'f'); SEASH = on('b', 'f'); HEMI = on('a', 'd', 'f'); DEF = `#define CAP ${has(CAP)}\n#define WETK ${has(WET)}\n#define RIMK ${has(RIM)}\n#define STORMK ${has(STORM)}\n#define HEMIK ${has(HEMI)}\n#define LAMPK ${has(LAMP)}\n#define SEASH ${has(SEASH)}\n`; }; flags();
// Every look has its own shaders for the ordinary paint (today's and b share the game's own). three keeps a paint's shaders under a key: the look is added to it, so going back to one seen before builds nothing. Every paint ever used is noted down here, to be asked again when the look changes
const inks = new Set(), ink = new WeakSet(), kind = () => want === 'b' ? '' : want, baseKey = T.Material.prototype.customProgramCacheKey;
Object.defineProperty(T.MeshToonMaterial.prototype, 'customProgramCacheKey', { configurable: true, get() { const m = this, f = m.lkKey || baseKey; return () => { if (!ink.has(m)) { ink.add(m); inks.add(new WeakRef(m)); } return f.call(m) + '|look ' + kind(); }; }, set(f) { Object.defineProperty(this, 'lkKey', { value: f, configurable: true }); } });
// what goes into everything painted with the ordinary paint, just before the haze. The colour there is already a screen colour
const PAINT = `if(lkOn>.5){vec3 lkP=vSeaW,lkV=normalize(cameraPosition-lkP),lkW=normalize((vec4(normal,0.)*viewMatrix).xyz);float lkD=length(cameraPosition-lkP),lkF=1.-max(dot(lkW,lkV),0.);vec3 lkC=gl_FragColor.rgb;
#if HEMIK
lkC*=mix(.66,1.,smoothstep(-.95,.15,lkW.y))*mix(.78,1.,smoothstep(0.,2.2,lkP.y-lkLv+.6*max(lkW.y,0.)));
#endif
#ifndef LK_BODY
#if CAP
lkC*=mix(vec3(.16,.2,.27),vec3(1.),lkCaps(lkP,lkW));
#endif
#endif
#if WETK
#ifndef LK_BODY
if(lkWet>0.){float up=smoothstep(.7,.95,lkW.y),pn=lkNs(lkP.xz*.9)*.6+lkNs(lkP.xz*2.7+5.)*.4,pool=up*smoothstep(.34,.62,pn),w=lkWet*(.35+.65*up);vec3 n2=normalize(lkW+.05*vec3(lkNs(lkP.xz*9.+lkT*2.)-.5,0.,lkNs(lkP.zx*9.-lkT*2.)-.5)*up);
lkC*=1.-.34*w*(.4+.6*pool)*(1.-.6*lkNt);float fr=pow(1.-max(dot(n2,lkV),0.),3.);lkC=mix(lkC,lkSky*1.15,w*(1.-.8*lkNt)*min(1.,fr*(.45+1.1*pool)+.16*pool));vec3 hs=normalize(lkSun+lkV);lkC+=lkSky*(1.-.6*lkNt)*w*pow(max(dot(n2,hs),0.),60.)*(.25+.75*pool)*.8;
if(lkLk>0.){vec3 l=lkLp-lkP;float ld=length(l);l/=ld;float in_=smoothstep(.95,.985,dot(-l,lkLd))*exp(-ld*.012)*lkLk;if(in_>.001)lkC+=vec3(1.,.94,.78)*in_*w*(pow(max(dot(n2,normalize(l+lkV)),0.),38.)*(.35+.65*pool)*.9);}}
#endif
#endif
#if RIMK
#ifdef LK_BODY
/* a person is never lost against dark water: a little light of their own at night, and an edge that catches the sky */
lkC=max(lkC,sqrt(diffuseColor.rgb)*(.16+.24*lkNt));float rm=smoothstep(.38,.85,lkF)*smoothstep(-.6,.5,lkW.y+.35*dot(lkW,lkSun));lkC+=mix(vec3(.62,.74,.78),vec3(.3,.46,.62),lkNt)*rm*mix(.6,.75,lkNt);
#endif
#endif
#if STORMK
lkC+=diffuseColor.rgb*vec3(.8,.9,1.1)*lkFl*max(dot(lkW,lkBolt),0.)*1.3;lkC=lkGrade(lkC);lkC=lkMist(lkC,lkP,lkD);
#endif
gl_FragColor.rgb=lkC;}
#include <fog_fragment>`;
const Look = globalThis.Look = { get want() { return want; }, level: 2,
  patch(sh) { Object.assign(sh.uniforms, U); if (!kind()) return; sh.fragmentShader = sh.fragmentShader.replace('void main() {', DEF + PARS + 'void main() {').replace('#include <fog_fragment>', PAINT); },
  // js/main.js hands over what it draws with, before the first picture
  init(g) { Object.assign(this, g); const { sea, sun, sky } = g; for (const k in U) sea.u[k] = U[k]; sky.m.material.uniforms.lkDk = U.lkDk;
    const c = sun.shadow.camera; this.was = { sea: sea.m.material.fragmentShader, sky: sky.m.material.fragmentShader, sunS: sea.u.sun.value.clone(), sunK: sky.u.sunD.value.clone(), box: c.right, near: c.near, far: c.far, bias: sun.shadow.bias, nb: sun.shadow.normalBias }; this.base = {}; this.enter(); this.button('Light', ALL, NAME, () => want, k => this.set(k)); },
  button,
  // another look, while playing: everything the last one changed is put back first
  set(k) { if (k === want || !this.was) return; const { sun, spot, sea, sky, was } = this, c = sun.shadow.camera; sun.castShadow = true; spot.castShadow = false; if (c.right !== was.box) { c.left = c.bottom = -was.box; c.right = c.top = was.box; c.near = was.near; c.far = was.far; c.updateProjectionMatrix(); sun.shadow.bias = was.bias; sun.shadow.normalBias = was.nb; }
    sea.u.sun.value.copy(was.sunS); sky.u.sunD.value.copy(was.sunK); sea.m.material.fragmentShader = was.sea; sky.m.material.fragmentShader = was.sky; U.lkN.value = U.lkMo.value = U.lkSo.value = U.lkLk.value = 0; U.lkDk.value = 1; U.lkM.value = U.lkS.value = null;
    if (spot.shadow.map) { spot.shadow.map.dispose(); spot.shadow.map = null; } if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); this.ao.dispose(); this.rt = this.ao = null; }
    want = k; flags(); if (!RIM && !CAP) for (const f of this.figs()) { f.lk = undefined; f.g.traverse(m => { const q = m.material && own.get(m.material); if (q) m.material = q; }); } for (const r of inks) { const m = r.deref(); if (m) m.needsUpdate = true; else inks.delete(r); }
    this.enter(); sky.m.material.needsUpdate = true; if (globalThis.WaterLook && WaterLook.sea) WaterLook.paint(); this.again(); },
  enter() { const { sea, sun, spot, sky } = this; if (!want) { sea.m.material.needsUpdate = true; return; }
    let f = sea.m.material.fragmentShader; const put = (a, b) => { if (!f.includes(a)) throw new Error('look: the sea shader has changed: ' + a.slice(0, 50)); f = f.replace(a, () => b); };
    put('void main(){vec2 q=w.xz;', DEF + '#include <packing>\n' + PARS + 'void main(){vec2 q=w.xz;');
    if (LAMP) put('pool*=exp(-length(w-sp)*.011);', 'pool*=exp(-length(w-sp)*.011);if(lkSo>0.)pool*=lkShade(lkS,lkSm,w,.0012,.0006);');
    put('float sr=exp(-length(w-sh.xyz)*.028)*sh.w;', `
#if CAP
c*=mix(vec3(.3,.36,.42),vec3(1.),lkCaps(w,normalize(nm)));
#endif
#if SEASH
if(lkMo>0.)c*=mix(vec3(.5,.57,.64),vec3(1.),lkShade(lkM,lkMm,w,.0006,.002));
#endif
#if LAMPK
if(lkLk>0.){vec3 r2=reflect(l,n);c+=vec3(1.,.93,.76)*pool*pow(max(dot(r2,v),0.),14.)*.9;}
#endif
float sr=exp(-length(w-sh.xyz)*.028)*sh.w;`);
    if (want === 'c') { put('vec3 l=normalize(w-sp);', 'c*=mix(vec3(.5,.56,.64),vec3(1.),(lkDk-.66)/.34);vec3 l=normalize(w-sp);'); const s = sky.m.material; s.fragmentShader = s.fragmentShader.replace('uniform float t,', 'uniform float lkDk,t,').replace('c=mix(c,fog,far)', 'c*=lkDk;c=mix(c,fog,far)'); }
    if (STORM) put('c+=flash*vec3(.25,.3,.36);', 'c+=flash*vec3(.25,.3,.36)*(.3+1.4*max(dot(n,lkBolt),0.));c=lkGrade(c);c=lkMist(c,w,d);');
    sea.m.material.fragmentShader = f; sea.m.material.needsUpdate = true;
    this.off = V3(-37, 56, 31); if (LOW) { this.off.set(-58, 30, 38); sea.u.sun.value.copy(this.off).normalize(); sky.u.sunD.value.copy(this.off).normalize(); } U.lkSun.value.copy(this.off).normalize();
    if (want === 'a') sun.castShadow = false;
    if (LAMP) { spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 2; spot.shadow.bias = -.0006; spot.shadow.normalBias = .05; }
  },
  // everybody's paint, so that a person can have a rim and keep out of their own shadow. One copy of each paint, so nothing more is drawn
  bodies() { const P = T.MeshToonMaterial.prototype; for (const f of this.figs()) { if (f.lk === undefined) f.lk = 0; if (f.lk++ % 40) continue; f.g.traverse(m => { const q = m.material; if (!m.isMesh || !q || !q.isMeshToonMaterial || q.defines && q.defines.LK_BODY || q.onBeforeCompile !== P.onBeforeCompile) return; let c = paints.get(q); if (!c) { c = q.clone(); c.defines = { ...q.defines, LK_BODY: 1 }; paints.set(q, c); own.set(c, q); } m.material = c; }); } },
  pills(c) { const s = this.sim(), h = s.heli, A = U.lkA.value, B = U.lkB.value; let n = 0; const put = (a, b, r, k) => { if (n < 16) { A[n].set(a.x, a.y, a.z, r); B[n++].set(b.x, b.y + .001, b.z, k); } }, dir = c.getWorldDirection(t1), near = t2.copy(c.position).addScaledVector(dir, 8), sunK = want === 'f' ? 0 : U.lkNt.value ? .25 : .62; /* in f the shadow map has the side away from the light: only the dark close round them is wanted */
    put(h.point(t3.set(0, .1, -2.6), t4), h.point(t3.set(0, .1, 2.2), t5), 1.25, sunK); put(h.point(t3.set(0, .7, 3.4), t4), h.point(t3.set(0, 1, 9), t5), .32, sunK);
    const l = s.dolls.filter(d => d.p && d.p.hd && d.state !== 'aboard').map(d => [d, d.f.c.distanceToSquared(near)]).sort((a, b) => a[1] - b[1]).slice(0, this.level ? 7 : 4); for (const [d] of l) { const p = d.p, S = d.S || 1; t4.set((p.hL.x + p.hR.x) / 2, (p.hL.y + p.hR.y) / 2, (p.hL.z + p.hR.z) / 2); put(t4, p.hd, .2 * S, sunK); if (p.fL) put(t4, t5.set((p.fL.x + p.fR.x) / 2, (p.fL.y + p.fR.y) / 2, (p.fL.z + p.fR.z) / 2), .13 * S, sunK); } U.lkN.value = n; },
  before(c) { U.lkOn.value = 1; const { R, sun, hemi, spot, cone, sea, sky } = this, nt = this.night() ? 1 : 0, b = this.base; this.level = ['low', 'medium', 'high'].indexOf(Device.level); const full = want === 'f', lev = this.level;
    b.sun = sun.intensity; b.hemi = hemi.intensity; b.spot = spot.intensity; b.sv = spot.visible; b.cv = cone.visible; b.co = cone.material.opacity; b.sunC = sun.color.getHex(); b.hemC = hemi.color.getHex(); this.sd.copy(sea.u.sd.value);
    U.lkNt.value = nt; U.lkLv.value = sea.u.lv.value; U.lkT.value = sea.u.t.value; U.lkFl.value = sea.u.flash.value; U.lkBolt.value.copy(sky.u.bolt.value); U.lkSky.value.copy(sea.u.fog.value); U.lkWet.value = sea.u.wet.value; if (RIM || CAP) this.bodies(); if (CAP) this.pills(c);
    if (R.shadowMap.needsUpdate && LOW) { /* the box of shadows goes where the camera looks, moved only by whole dots of the map, so edges do not crawl */ const H = 48, S = sun.shadow, cam = S.camera; if (cam.right !== H) { cam.left = cam.bottom = -H; cam.right = cam.top = H; cam.near = 1; cam.far = 260; cam.updateProjectionMatrix(); S.bias = -.0012; S.normalBias = .12; } const d = c.getWorldDirection(t1), far = Math.min(60, d.y < -.05 ? (c.position.y - U.lkLv.value) / -d.y : 60), at = t2.copy(c.position).addScaledVector(d, far * .8); at.y = Math.max(U.lkLv.value, Math.min(at.y, c.position.y)); const k = 2 * H / S.mapSize.x, z = t3.copy(this.off).normalize(), x = t4.set(0, 1, 0).cross(z).normalize(), y = t5.copy(z).cross(x), a = at.dot(x), e = at.dot(y); at.addScaledVector(x, Math.round(a / k) * k - a).addScaledVector(y, Math.round(e / k) * k - e); sun.target.position.copy(at); sun.position.copy(at).addScaledVector(z, 130); }
    if (LOW) { sun.color.setHex(nt ? 0xb8d0ff : 0xffdcA6); sun.intensity = nt ? .62 : 3.5; hemi.intensity *= nt ? .8 : .62; hemi.color.setHex(nt ? 0x6f8fc0 : 0xb9d6ee); }
    if (want === 'a') { hemi.intensity *= 1.04; }
    if (want === 'c') { if (!nt) this.dusk(DUSK); sun.intensity *= nt ? .7 : .4; hemi.intensity *= nt ? .85 : .5; if (!nt) { spot.visible = cone.visible = true; spot.intensity = 260; cone.material.opacity *= .8; sea.u.sd.value.negate(); } else { spot.intensity *= 1.5; cone.material.opacity *= 1.9; } }
    if (full) { if (nt) { spot.intensity *= 1.35; cone.material.opacity *= 1.5; } else { sun.intensity *= 1.12; hemi.intensity *= .84; } }
    if (LAMP) { const go = want === 'c' || lev > 0; spot.shadow.autoUpdate = go && spot.visible; U.lkSo.value = go && spot.visible && spot.shadow.map ? 1 : 0; U.lkS.value = spot.shadow.map ? spot.shadow.map.texture : null; U.lkSm.value = spot.shadow.matrix; U.lkLp.value.copy(spot.position); U.lkLd.value.copy(spot.target.position).sub(spot.position).normalize(); U.lkLk.value = spot.visible ? 1 : 0; if (want === 'f' && spot.castShadow !== lev > 0) spot.castShadow = lev > 0; }
    else if (WET) { U.lkLp.value.copy(spot.position); U.lkLd.value.copy(spot.target.position).sub(spot.position).normalize(); U.lkLk.value = spot.visible ? 1 : 0; }
    if (SEASH) { const m = sun.shadow.map; U.lkM.value = m ? m.texture : null; U.lkMm.value = sun.shadow.matrix; U.lkMo.value = m && (want === 'b' || lev > 0) ? 1 : 0; } },
  dusk(k) { this.scene.fog.color.multiplyScalar(Math.pow(k, 2.2)); this.sea.u.fog.value.multiplyScalar(k); this.sky.u.fog.value.multiplyScalar(k); U.lkDk.value = k < 1 ? k : 1; },
  after() { U.lkOn.value = 0; if (want === 'c' && !U.lkNt.value) this.dusk(1 / DUSK); const { sun, hemi, spot, cone, sea } = this, b = this.base; sun.intensity = b.sun; hemi.intensity = b.hemi; spot.intensity = b.spot; spot.visible = b.sv; cone.visible = b.cv; cone.material.opacity = b.co; sun.color.setHex(b.sunC); hemi.color.setHex(b.hemC); sea.u.sd.value.copy(this.sd); },
  sd: V3(),
  draw(c, x, y, w, h) { const { R, scene } = this; if (!want) { R.clear(); R.render(scene, c); return; } this.before(c); if (AO && (want === 'd' || this.level === 2)) this.corners(c, x, y, w, h); else { R.clear(); R.render(scene, c); } this.after(); },
  // the picture is drawn to one side with its depth, the dark of corners is worked out from that at half size, and the two are put on the screen together
  corners(c, x, y, w, h) { const { R, scene } = this, pr = R.getPixelRatio(), W = R.domElement.width, H = R.domElement.height; let t = this.rt; if (!t || t.width !== W || t.height !== H) { if (t) { t.dispose(); this.ao.dispose(); } t = this.rt = new T.WebGLRenderTarget(W, H, { samples: 4, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType), colorSpace: T.SRGBColorSpace, internalFormat: 'RGBA8' }); t.isXRRenderTarget = true; /* three then writes the colours the screen wants into it, with the very shaders it uses for the screen, so nothing is built twice: the game mixes lit paint with shaders that write screen colours straight */ this.ao = new T.WebGLRenderTarget(Math.ceil(W / 2), Math.ceil(H / 2), { depthBuffer: false }); }
    const q = post(), u = q.u, X = x * pr, Y = y * pr, PW = w * pr, PH = h * pr; t.viewport.set(X, Y, PW, PH); t.scissor.set(X, Y, PW, PH); t.scissorTest = true; R.setRenderTarget(t); R.clear(); const fc = scene.fog.color, fh = fc.clone(); fc.getRGB(tc, T.SRGBColorSpace); fc.setRGB(tc.r, tc.g, tc.b, T.LinearSRGBColorSpace); /* three hands a picture drawn to one side its haze in other numbers than it does the screen */ R.render(scene, c); fc.copy(fh); const nu = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false;
    u.z.value = t.depthTexture; u.m.value = t.texture; u.a.value = this.ao.texture; u.box.value.set(X / W, Y / H, PW / W, PH / H); u.px.value.set(1 / W, 1 / H); u.nf.value.set(c.near, c.far); u.pj.value.set(c.projectionMatrix.elements[0], c.projectionMatrix.elements[5], c.projectionMatrix.elements[8], c.projectionMatrix.elements[9]); u.amt.value = want === 'd' ? 1 : .8;
    this.ao.viewport.set(X / 2, Y / 2, PW / 2, PH / 2); R.setRenderTarget(this.ao); q.m.material = q.A; R.render(q.s, q.c); R.setRenderTarget(null); q.m.material = q.B; R.render(q.s, q.c); R.shadowMap.needsUpdate = nu; }
};
const paints = new WeakMap(), own = new WeakMap(), t1 = V3(), t2 = V3(), t3 = V3(), t4 = V3(), t5 = V3(), tc = { r: 0, g: 0, b: 0 }; let P = null;
// The buttons, one for the light and one for the water (js/look-water.js): a tap steps on to the next. They stand beside pause, clear of the sticks, and are no part of the game's own glass
// On a controller: View (Back), which the game leaves free. A short press steps the light, half a second's hold steps the water, once a hold. js/input.js has already read every controller this frame, odd button orders put right.
// A press that begins, or is still down, while a look loads or the game is paused counts for nothing, even if it is let go afterwards
const KEY = { Light: 'View', Water: 'hold View' }, pills = {}, held = new Map(); let padsOn = null;
function pad() { requestAnimationFrame(pad); const l = globalThis.Input ? Input.pads : [], s = Look.sim(), off = !!(s && s.staged) || Look.paused() || Look.busy(), t = performance.now(), on = l.length > 0;
  if (on !== padsOn) { padsOn = on; for (const k in pills) pills[k].key.textContent = on ? KEY[k] : ''; }
  for (const id of held.keys()) if (!l.some(p => p.id === id)) held.delete(id);
  for (const p of l) { const d = p.b(8) > .5, h = held.get(p.id); if (d && !h) held.set(p.id, { t, done: off }); else if (h) { if (off) h.done = true; if (!h.done && t - h.t >= 500) { h.done = true; pills.Water && pills.Water.b.click(); } else if (!d && !h.done) pills.Light && pills.Light.b.click(); if (!d) held.delete(p.id); } } }
let row = null; function button(what, all, name, now, set) { if (!row) { row = document.createElement('div'); row.id = 'lookRow'; row.style.cssText = 'position:fixed;right:calc(64px + env(safe-area-inset-right));top:calc(8px + env(safe-area-inset-top));z-index:70;display:flex;gap:8px'; document.body.append(row); requestAnimationFrame(pad); setInterval(() => { const s = Look.sim(), h = !!(s && s.staged) || Look.paused(); row.style.display = h ? 'none' : 'flex'; }, 400); }
  const b = document.createElement('button'); b.id = 'look' + what; b.tabIndex = -1; b.style.cssText = 'height:44px;min-width:44px;padding:0 12px;border:2px solid #ffd21f;border-radius:22px;background:#10202ecc;color:#fff;font:700 14px/1 system-ui,sans-serif;touch-action:manipulation;-webkit-user-select:none;user-select:none;cursor:pointer;white-space:nowrap'; const txt = document.createElement('span'), key = document.createElement('span'); key.style.cssText = 'display:block;font-size:10px;line-height:12px;opacity:.8'; key.textContent = padsOn ? KEY[what] : ''; b.append(txt, key); pills[what] = { b, key };
  let t = 0; const head = () => what + ' ' + (now() ? now().toUpperCase() : 'Now'), say = () => { txt.textContent = head() + (now() ? ' ' + name[now()] : ''); clearTimeout(t); t = setTimeout(() => { txt.textContent = head(); }, 2500); };
  for (const n of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown']) b.addEventListener(n, e => { e.stopPropagation(); if (n === 'mousedown' || n === 'pointerdown') e.preventDefault(); });
  b.addEventListener('click', e => { e.stopPropagation(); if (Look.paused() || Look.busy()) return; clearTimeout(t); set(all[(all.indexOf(now()) + 1) % all.length]); const l = () => { if (!Look.busy()) return say(); txt.textContent = head() + ' loading'; setTimeout(l, 120); }; l(); }); row.append(b); say(); }
function post() { if (P) return P; const u = { z: { value: null }, m: { value: null }, a: { value: null }, box: { value: new T.Vector4() }, px: { value: new T.Vector2() }, nf: { value: new T.Vector2() }, pj: { value: new T.Vector4() }, amt: { value: 1 } }, vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', D = 'varying vec2 v;uniform sampler2D z,m,a;uniform vec4 box,pj;uniform vec2 px,nf;uniform float amt;float zz(vec2 q){float d=texture2D(z,q).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}';
  const mk = fragmentShader => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader, depthTest: false, depthWrite: false, blending: T.NoBlending });
  const A = mk(D + `vec3 at(vec2 q){float d=zz(q);vec2 n=(q-box.xy)/box.zw*2.-1.;return vec3((n+pj.zw)/pj.xy*d,d);}
void main(){vec2 q=box.xy+v*box.zw;vec3 p=at(q);if(p.z>110.){gl_FragColor=vec4(1.);return;}vec3 r=at(q+vec2(px.x,0.)),l=at(q-vec2(px.x,0.)),t=at(q+vec2(0.,px.y)),b=at(q-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b;vec3 n=normalize(cross(dx,dy));if(n.z>0.)n=-n;
float h=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))*6.283,o=0.;for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,g=h+float(i)*2.4,R=i<6?.55:1.9;vec2 s=vec2(cos(g),sin(g))*(.15+.85*fract(f*2.))*R*pj.xy*.5/p.z;s=clamp(s,-.12,.12);vec3 e=at(clamp(q+s*box.zw,box.xy,box.xy+box.zw))-p;float k=length(e)+1e-3;o+=max(dot(n,e)/k-.12-.0015*p.z,0.)*smoothstep(R*1.6,R*.4,k);}
gl_FragColor=vec4(vec3(clamp(1.-o/12.*2.6,0.,1.)),1.);}`), B = mk(D + `void main(){vec2 q=box.xy+v*box.zw;float d=zz(q),s=0.,w=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 o=(vec2(float(i),float(j))-1.5)*2.*px;float k=exp(-abs(zz(q+o)-d)*3./(1.+d*.05))+1e-3;s+=k*texture2D(a,q+o).r;w+=k;}float o=mix(s/w,1.,smoothstep(45.,105.,d));vec3 c=texture2D(m,q).rgb;gl_FragColor=vec4(c*mix(vec3(1.),mix(vec3(.12,.15,.2),vec3(1.),o),amt),1.);}`);
  const s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), m = new T.Mesh(new T.PlaneGeometry(2, 2), A); m.frustumCulled = false; s.add(m); return P = { s, c, m, u, A, B }; }
})();
