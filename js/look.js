// CONCEPTS for the look of the game: natural light, air, water and weather. Not even fetched unless the address asks (index.html): ?look=a to f, or ?look=now for today's look with the button. &sky=storm, clear or night asks for that weather's light.
// Drawing only: nothing here is read by a sim. All light is worked out in linear numbers and goes through one film curve at the end.
(function () {
const T = THREE, V3 = (x, y, z) => new T.Vector3(x, y, z), Q = new URLSearchParams(location.search);
// What each package is made of. hdr: drawn to one side first, so that it can glow, blur and reflect. cas: how many boxes of sun shadow. refl: the water mirrors what is on the screen. ao: dark where things meet. ink: the black outline
const PACK = {
  a: { name: 'phone', hdr: 0, cas: 1, ink: 0, rain: 1, splash: 0, drip: 0, refl: 0, ao: 0, glow: 0, lens: 0, clo: 0 },
  b: { name: 'phone, outline', hdr: 0, cas: 1, ink: 1, rain: 1, splash: 1, drip: 1, refl: 0, ao: 0, glow: 0, lens: 0, clo: 1 },
  c: { name: 'film', hdr: 1, cas: 1, ink: 0, rain: 1, splash: 1, drip: 1, refl: 0, ao: 0, glow: 1, lens: 0, clo: 1 },
  d: { name: 'mirror', hdr: 1, cas: 2, ink: 0, rain: 1, splash: 1, drip: 1, refl: 1, ao: 0, glow: 1, lens: 0, clo: 1 },
  e: { name: 'deep, outline', hdr: 1, cas: 2, ink: 1, rain: 1, splash: 1, drip: 1, refl: 1, ao: 1, glow: 1, lens: 0, clo: 1 },
  f: { name: 'everything', hdr: 1, cas: 2, ink: 0, rain: 1, splash: 1, drip: 1, refl: 1, ao: 1, glow: 1, lens: 1, clo: 1 }
}, ALL = ['', ...Object.keys(PACK)], NAME = { '': 'today' }; for (const k in PACK) { NAME[k] = PACK[k].name; for (const o of (Q.get('off') || '').split(',')) if (o in PACK[k]) PACK[k][o] = 0; for (const o of (Q.get('on') || '').split(',')) if (o in PACK[k]) PACK[k][o] = Math.max(1, PACK[k][o]); }
// The light of each weather. sun: where it stands, its light; cov: how closed the sky; fog: how thick the air; wet; exp: the exposure a camera would choose
const SKY = {
  storm: { sun: [-.42, .8, -.42], sunC: [.10, .10, .10], kind: 0, fog: .0026, wet: 1, rain: 1, exp: 1.75, cov: 1 },
  clear: { sun: [-.62, .36, -.42], sunC: [4.6, 3.3, 2.05], kind: 1, fog: .0021, wet: .8, rain: .12, exp: .82, cov: .5 },
  night: { sun: [-.5, .62, -.45], sunC: [.022, .028, .04], kind: 2, fog: .006, wet: 1, rain: 1, exp: 9, cov: .9 }
};
let want = ALL.includes(Q.get('look')) ? Q.get('look') : '', P = PACK[want], sky = Q.get('sky');
const val = v => ({ value: v }), U = { lkEnv: val(null), lkHm: val(null), lkC0: val(null), lkC1: val(null), lkM0: val(new T.Matrix4()), lkM1: val(new T.Matrix4()), lkSunD: val(V3(0, 1, 0)), lkSunC: val(V3()), lkBoltD: val(V3(0, 1, 0)), lkHb: val(V3()), lkOn: val(0), lkHdr: val(0), lkExp: val(1), lkT: val(0), lkWet: val(0), lkFog: val(0), lkFl: val(0), lkLv: val(0), lkCas: val(0), lkClo: val(0), lkKind: val(0), lkPix: val(new T.Vector2(1, 1)), lkMud: val(0), lkWind: val(V3(1, 0, 0)), lkRain: val(0) };
const NS = `float lkH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lkN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(lkH(i),lkH(i+vec2(1,0)),f.x),mix(lkH(i+vec2(0,1)),lkH(i+vec2(1,1)),f.x),f.y);}
float lkF(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*lkN(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s*1.032;}
`;
const COM = `uniform sampler2D lkEnv,lkHm,lkC0,lkC1;uniform mat4 lkM0,lkM1;uniform vec3 lkSunD,lkSunC,lkBoltD,lkHb,lkWind;uniform vec2 lkPix;uniform float lkOn,lkHdr,lkExp,lkT,lkWet,lkFog,lkFl,lkLv,lkCas,lkClo,lkKind,lkMud,lkRain;
${NS}
/* the sky as it stands, from a small picture of it; l: how blurred */
vec3 lkSky(vec3 d,float l){return textureLod(lkEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),l).rgb;}
/* how high the highest thing over this place is */
float lkTop(vec2 p){vec2 u=(p-lkHb.xy)*lkHb.z;u.y=-u.y;return max(abs(u.x),abs(u.y))>.495?-50.:textureLod(lkHm,u+.5,0.).r;}
/* how much of the sky this place sees: twelve looks round it on that map. Dark under an awning, grey along the foot of a wall, full on a roof */
float lkVis(vec3 p,vec3 n){if(max(abs(p.x-lkHb.x),abs(p.z-lkHb.y))*lkHb.z>.49)return 1.;vec3 q=p+n*.3;float a=.3,s=0.;
for(int i=0;i<8;i++){vec2 o=vec2(cos(a),sin(a));a+=.7854;float w=1.;for(int j=0;j<2;j++){float r=j==0?(i%2==0?.5:.9):(i%2==0?2.2:4.6),h=lkTop(q.xz+o*r)-q.y-.12;w=min(w,mix(1.,r*r/(r*r+h*h),smoothstep(0.,.25,h)));}s+=w;}s/=8.;float over=lkTop(q.xz)-q.y;return s*mix(1.,.45,smoothstep(.15,.5,over));}
float lkOpen(vec3 p,vec3 n){return smoothstep(.55,.12,lkTop(p.xz+n.xz*.22)-p.y);}
float lkTap(sampler2D m,vec2 u,float z){return step(z,dot(texture2D(m,u),vec4(.99609375,.99609375/256.,.99609375/65536.,1./16777216.)*vec4(1.,1.,1.,1.)));}
float lkBox(sampler2D m,mat4 M,vec3 p,float e,out float in_){vec4 c=M*vec4(p,1.);vec3 q=c.xyz/c.w;vec2 f=smoothstep(.5,.44,abs(q.xy-.5));in_=f.x*f.y*step(q.z,1.);if(in_<=0.)return 1.;float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.)*e;s+=lkTap(m,q.xy+r*vec2(cos(a),sin(a)),q.z-.0006);a+=2.39996;}return s*.125;}
float lkSun(vec3 p,vec3 n){if(lkCas<.5)return 1.;vec3 q=p+n*.06;float k,k1,s=1.;if(lkCas>1.5){s=lkBox(lkC1,lkM1,q+n*.1,.0011,k1);s=mix(1.,s,k1);}float s0=lkBox(lkC0,lkM0,q,.0014,k);s=mix(s,s0,k);
if(lkClo>.5&&lkKind==1.)s*=mix(.12,1.,smoothstep(.44,.6,lkF((p.xz-lkSunD.xz/lkSunD.y*p.y)*.011+lkT*.02)));return s;}
/* the air between: thicker low down, the colour of the sky behind it, brighter towards the sun */
vec3 lkAir(vec3 c,vec3 p){vec3 v=p-cameraPosition;float d=length(v);vec3 r=v/d;float k=lkFog*d*mix(1.,.5,smoothstep(5.,70.,p.y));float f=1.-exp(-k*(1.+k*.35));vec3 a=lkSky(normalize(vec3(r.x,.05+max(r.y,0.)*.6,r.z)),4.)*mix(.62,1.,min(lkKind,1.));a+=lkSunC*.05*pow(max(dot(r,lkSunD),0.),6.);return mix(c,a,f);}
vec3 lkTone(vec3 x){x*=lkExp;x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);x=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x;return pow(clamp(x,0.,1.),vec3(.4545));}
vec3 lkOut(vec3 c){return lkHdr>.5?c:lkTone(c);}
float lkGG(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d);}
`;
// The ordinary paint: one light from the sun or moon, one from the whole sky, both shaded, and water lying on whatever the rain reaches
const PAINT = `if(lkOn>.5){vec3 p=vSeaW,v=normalize(cameraPosition-p),n=normalize((vec4(normal,0.)*viewMatrix).xyz),al=max(diffuseColor.rgb,0.);
float lu=dot(al,vec3(.3,.59,.11));
#ifndef LK_BODY
al=mix(vec3(lu),al,.93)*.86; /* drawn colours are cleaner and brighter than paint outdoors ever is */
#endif
float vis=lkVis(p,n),open=lkOpen(p,n),wet=lkWet*open*mix(.55,1.,smoothstep(-.2,.6,n.y)),ro=lkRough;
#ifndef LK_BODY
float gr=lkN(p.xz*.9+p.y*.7)*.6+lkN(p.xz*3.7+p.y*2.9)*.4;al*=.86+.28*gr; /* nothing outdoors is one flat colour */
al*=mix(1.,.72+.28*smoothstep(0.,1.6,p.y-lkLv),lkMud); /* a flooded wall is stained at its foot */
#endif
float flat_=smoothstep(.9,.985,n.y),pud=wet*flat_*smoothstep(.42,.6,lkN(p.xz*.55+3.)*.7+lkN(p.xz*1.9)*.3);al*=mix(1.,.5,wet*clamp(ro*1.3,0.,1.));ro=mix(ro,mix(.34,.06,pud),wet);
if(pud>0.){vec2 g=vec2(0.);for(int i=0;i<2;i++){vec2 rq=p.xz*(3.1+float(i)*1.7)+float(i)*9.3,ci=floor(rq);float h=lkH(ci),tt=lkT*(1.1+h)+h*7.;vec2 f=fract(rq)-.5-.3*(vec2(lkH(ci+floor(tt)*1.3),lkH(ci+floor(tt)*2.1+5.))-.5);float l=length(f),a=fract(tt);g+=f/(l+.01)*sin((l-a*.45)*42.)*smoothstep(.09,0.,abs(l-a*.45))*(1.-a);}n=normalize(n+vec3(g.x,0.,g.y)*.35*pud*lkRain);}
float nv=max(dot(n,v),.001),f0=mix(.04,.6,lkMetal),sh=lkSun(p,n),nl=max(dot(n,lkSunD),0.);
vec3 E=lkSky(n,6.)*vis,gnd=lkSky(vec3(0.,1.,0.),7.)*mix(vec3(.05,.07,.08),vec3(.13,.095,.06),lkMud)*(.35+.65*vis);E+=gnd*(.5-.5*n.y);
#ifdef LK_BODY
nl=max(dot(n,lkSunD)*.8+.2,0.);E*=1.12;
#endif
E+=vec3(1.5,1.7,2.)*lkFl*(.35*vis+1.1*max(dot(n,lkBoltD),0.)*mix(.25,1.,vis));
vec3 c=al*(E+lkSunC*nl*sh)*(1.-lkMetal*.7);
vec3 r=reflect(-v,n);float fr=f0+(max(1.-ro,f0)-f0)*pow(1.-nv,5.),so=clamp(vis*1.25-.1,0.,1.)*smoothstep(-.25,.2,r.y);vec3 rc=lkSky(r,ro*7.)*so+gnd*(1.-so)*1.5;c+=rc*fr*mix(vec3(1.),al*1.6,lkMetal);
vec3 h=normalize(lkSunD+v);float a=max(ro*ro,.012);c+=lkSunC*sh*nl*min(lkGG(max(dot(n,h),0.),a),60.)*(f0+(1.-f0)*pow(1.-max(dot(h,v),0.),5.))*.25/max(.2,nv);
outgoingLight=c+outgoingLight*1.15;}
#include <opaque_fragment>`;
// The sky: two decks of cloud, lit from where the sun stands, shaped by their own thickness
const DOME = `
vec3 lkDome(vec3 d){float h=max(d.y,0.),sd=max(dot(d,lkSunD),0.);vec2 w=lkWind.xz*lkT*.0045,q=d.xz/(h+.14),L=normalize(lkSunD.xz)*.22;
float a=lkF(q*.42+w),b=lkF(q*1.05+w*1.8+a*1.5),c=lkF(q*2.9+w*2.6+b*1.3),den=a*.52+b*.33+c*.15,a2=lkF(q*.42+w+L*.42),b2=lkF((q+L)*1.05+w*1.8+a2*1.5),rel=clamp((den-(a2*.52+b2*.33+c*.15))*3.2,-1.,1.);
vec3 s;
if(lkKind==0.){ /* a storm: the light comes from everywhere and nowhere. Dark heavy bases, paler where the deck is thin, a dirty bright strip far off under the edge of it */
float k=smoothstep(.38,.62,den);s=mix(vec3(.88,.95,.99),vec3(.13,.16,.195),k);s*=1.+rel*.6;s*=.8+.45*h;
float az=dot(normalize(d.xz+1e-4),normalize(vec2(.55,-.83)));s*=mix(1.,.62,smoothstep(-.1,.95,az)*smoothstep(.9,.15,h));
s=mix(s,vec3(.66,.72,.71)*(.85+.3*a),exp(-h*11.)*.85);}
else if(lkKind==1.){ /* clearing: blue again above, the back of the storm lit from the side by a low sun */
s=mix(vec3(.62,.72,.84),vec3(.10,.22,.50),pow(h,.45));s+=vec3(1.3,.75,.34)*pow(sd,7.)*.5+vec3(6.,4.4,2.8)*pow(sd,420.);
float k=smoothstep(.47,.6,den),th=smoothstep(.5,.78,den);vec3 lit=mix(vec3(1.75,1.5,1.25),vec3(2.9,2.1,1.35),pow(sd,2.)),shd=vec3(.27,.31,.40);s=mix(s,mix(lit,shd,clamp(th*.95-rel*.75+.12,0.,1.)),k*.97);s+=vec3(3.,2.2,1.3)*pow(sd,14.)*k*(1.-th)*.9;
s=mix(s,vec3(.78,.74,.70)+vec3(1.1,.62,.25)*pow(sd,3.),exp(-h*9.)*.85);}
else{ /* night: a moon behind the cloud */
float k=smoothstep(.34,.66,den),m=max(dot(d,lkSunD),0.);s=mix(vec3(.011,.016,.027),vec3(.0032,.0045,.0075),k)*(1.+rel*.5);s+=vec3(.055,.07,.095)*(pow(m,10.)*.35+pow(m,90.)*1.3)*mix(1.,.28,k);s+=vec3(.9,1.,1.15)*smoothstep(.99935,.9996,m)*(1.-k)*.5;s=mix(s,vec3(.0075,.0098,.0145),exp(-h*9.)*.8);}
if(lkKind==0.)s*=vec3(.93,1.,1.07);s+=vec3(1.1,1.25,1.5)*lkFl*(.18+1.6*exp(-distance(d,lkBoltD)*2.6))*(.4+den);
return s;}`;
const TRI = new T.BufferGeometry(); TRI.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const quad = (frag, u) => { const m = new T.Mesh(TRI, new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag, depthTest: false, depthWrite: false, blending: T.NoBlending })); m.material.userData.lk = 1; m.frustumCulled = false; const s = new T.Scene(); s.add(m); return { s, m, u }; }, FC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
// ---- what every paint is asked for: today's shader when the look is today's, this file's otherwise. three keeps both, so going back builds nothing
const inks = new Set(), ink = new WeakSet(), kind = () => want ? 'r' + P.hdr : '', baseKey = T.Material.prototype.customProgramCacheKey, note = m => { if (!ink.has(m)) { ink.add(m); inks.add(new WeakRef(m)); } };
for (const C of [T.MeshToonMaterial, T.ShaderMaterial]) Object.defineProperty(C.prototype, 'customProgramCacheKey', { configurable: true, get() { const m = this, f = m.lkKey || baseKey; return () => { note(m); return f.call(m) + '|look ' + kind(); }; }, set(f) { Object.defineProperty(this, 'lkKey', { value: f, configurable: true }); } });
// the game's own effects (spray, ropes, smoke) write screen colours: in a picture drawn to one side they are turned into light again
T.ShaderMaterial.prototype.onBeforeCompile = function (sh) { if (want && sh.fragmentShader.includes('varying vec3 wp;varying vec3 vc;')) { Object.assign(sh.uniforms, U); const f = sh.fragmentShader, i = f.lastIndexOf('}'); sh.fragmentShader = COM + f.slice(0, i) + `if(lkOn>.5){vec3 a=pow(max(vc,0.),vec3(2.2));float u=dot(a,vec3(.3,.59,.11)),g=lkF(wp.xz*.035)*.6+lkF(wp.xz*.19)*.4;a=mix(vec3(u),a,.8)*.55*(.55+.9*g);vec3 nn=normalize(cross(dFdx(wp),dFdy(wp)));if(nn.y<0.)nn=-nn;gl_FragColor=vec4(lkOut(lkAir(a*(lkSky(nn,6.)+lkSunC*max(dot(nn,lkSunD),0.)*(lkKind==1.?mix(.15,1.,smoothstep(.44,.6,lkF((wp.xz-lkSunD.xz/lkSunD.y*wp.y)*.011+lkT*.02))):1.)),wp)),1.);}}`; return; }
  if (!want || !P.hdr || this.userData.lk || this.lkOwn) return; sh.uniforms.lkOn = U.lkOn; sh.uniforms.lkExp = U.lkExp; const i = sh.fragmentShader.lastIndexOf('}'); sh.fragmentShader = 'uniform float lkOn,lkExp;\n' + sh.fragmentShader.slice(0, i) + ';if(lkOn>.5)gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2))*.8/lkExp;}'; };
const Look = globalThis.Look = { get want() { return want; },
  patch(sh) { Object.assign(sh.uniforms, U); if (!want) return; const has = (a, b) => { sh.fragmentShader = sh.fragmentShader.replace(a, () => b); }; sh.uniforms.lkRough = sh.uniforms.lkRough || val(.75); sh.uniforms.lkMetal = sh.uniforms.lkMetal || val(0);
    has('void main() {', 'uniform float lkRough,lkMetal;' + COM + 'void main() {'); has('#include <gradientmap_pars_fragment>', 'vec3 getGradientIrradiance(vec3 n,vec3 l){return vec3(max(dot(n,l),0.));}'); has('#include <opaque_fragment>', PAINT);
    has('#include <colorspace_fragment>', 'if(lkOn<.5)gl_FragColor=linearToOutputTexel(gl_FragColor);'); has('#include <fog_fragment>', 'if(lkOn>.5)gl_FragColor.rgb=lkOut(lkAir(gl_FragColor.rgb,vSeaW));else{\n#include <fog_fragment>\n}'); },
  init(g) { Object.assign(this, g); const { sea, sky } = g; sea.m.material.lkOwn = sky.m.material.lkOwn = 1; for (const u of [sea.u, sky.u]) for (const k in U) u[k] = U[k]; this.was = { sea: sea.m.material.fragmentShader, sky: sky.m.material.fragmentShader };
    const sr = g.R.shadowMap.render; g.R.shadowMap.render = (l, s, c) => { if (!U.lkOn.value) return sr.call(g.R.shadowMap, l, s, c); if (this.cast && this.cast.length) { const k = g.R.shadowMap; k.needsUpdate = true; sr.call(k, this.cast, s, c); k.needsUpdate = false; this.cast = null; } };
    this.enter(); this.button('Light', ALL, NAME, () => want, k => this.set(k)); },
  button,
  set(k) { if (k === want || !this.was) return; want = k; P = PACK[k]; this.sea.m.material.fragmentShader = this.was.sea; this.sky.m.material.fragmentShader = this.was.sky; if (this.was.sv) this.sea.m.material.vertexShader = this.was.sv; for (const r of inks) { const m = r.deref(); if (m) m.needsUpdate = true; else inks.delete(r); } this.free(); this.enter(); this.again(); },
  free() { for (const k of ['rt', 'cp', 'b1', 'b2', 'aoT']) if (this[k]) { if (this[k].depthTexture) this[k].depthTexture.dispose(); this[k].dispose(); this[k] = null; } },
  enter() { const { sea, sky, sun } = this, L = Art.lineMat; sea.m.material.needsUpdate = sky.m.material.needsUpdate = true; L.visible = !want || !!P.ink; sun.castShadow = !want; if (!want) return;
    sky.m.material.fragmentShader = 'varying vec3 p;\n' + COM + DOME + 'void main(){vec3 d=normalize(p);gl_FragColor=vec4(lkOut(lkDome(d)*mix(.56,1.,lkKind*.5)),1.);}';
    this.was.sv = this.was.sv || sea.m.material.vertexShader; const climb = 'p.y+=clamp(dot(vel,g/gl),-1.4,3.2)*'; if (!this.was.sv.includes(climb + '.26*')) throw new Error('look: the sea vertex shader has changed'); sea.m.material.vertexShader = this.was.sv.replace(climb + '.26*', climb + '(fld.x>.5?.05:.2)*');
    let f = sea.m.material.fragmentShader; const put = (a, b) => { if (!f.includes(a)) throw new Error('look: the sea shader has changed: ' + a.slice(0, 50)); f = f.replace(a, () => b); };
    put('void main(){vec2 q=w.xz;', (P.refl ? '#define LK_REFL\nuniform sampler2D lkCol;uniform mat4 lkPj,lkVw;uniform vec4 lkBx;\n' : '') + COM + WATER + 'void main(){vec2 q=w.xz;'); const e = f.lastIndexOf('gl_FragColor=vec4(c,1.);'); f = f.slice(0, e) + `gl_FragColor=vec4(lkOut(lkAir(lkWater(w,nm,n,v,fo,brk,h,d,fv,t,wash,heli,sp,sd,fl,fk,nt,fld.x),w)),1.);` + f.slice(e + 24); sea.m.material.fragmentShader = f;
    Object.assign(sea.u, this.su || (this.su = { lkCol: val(null), lkPj: val(new T.Matrix4()), lkVw: val(new T.Matrix4()), lkBx: val(new T.Vector4(0, 0, 1, 1)) }));
    if (!this.env) { const half = { type: T.HalfFloatType, depthBuffer: false }; this.env = new T.WebGLRenderTarget(256, 128, { ...half, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping }); this.envQ = quad('varying vec2 v;' + COM.replace('uniform sampler2D lkEnv,', 'uniform sampler2D ') .replace(/vec3 lkSky\(vec3 d,float l\)\{[^}]*\}/, 'vec3 lkSky(vec3 d,float l){return vec3(0.);}') + DOME + 'void main(){float a=(v.x-.5)*6.28318531,e=(v.y-.5)*3.14159265;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)),c=lkDome(normalize(vec3(d.x,max(d.y,.004),d.z)));if(d.y<0.)c*=mix(vec3(.3,.34,.36),vec3(.30,.24,.17),lkMud)*mix(1.,.6,-d.y);gl_FragColor=vec4(min(c,12.),1.);}', { ...U, lkEnv: val(null) });
      const S = this.HS = 128; this.hm = new T.WebGLRenderTarget(640, 640, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.hc = new T.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 1, 260); this.hc.rotation.x = -Math.PI / 2;
      this.hM = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying float y;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(y,0.,0.,1.);}', blending: T.NoBlending }); this.hM.userData.lk = 1;
      this.L = [[13, 2048], [60, 2048]].map(([H, n]) => { const l = new T.DirectionalLight(0xffffff, 0), c = l.shadow.camera; l.castShadow = true; c.left = c.bottom = -H; c.right = c.top = H; c.near = 1; c.far = 240; c.updateProjectionMatrix(); l.shadow.mapSize.set(n, n); l.H = H; return l; }); }
  },
  light() { return SKY[sky && (sky !== 'clear' || !this.night()) ? sky : this.night() ? 'night' : 'storm'] || SKY.storm; },
  // things that are not solid, and the water, are drawn after the rest: what the water mirrors is then already there
  sort() { const n = this.scene.children.length; if (this.age-- > 0 && n === this.kids) return; this.age = 40; this.kids = n; const o = this.over = []; this.flat = []; this.lamps = []; this.scene.traverse(m => { if (m.isLight) { this.lamps.push(m); return; } const q = m.material; if (!q) return; const a = Array.isArray(q) ? q[0] : q; if (m === this.sea.m || a.transparent || a.opacity < 1 || m.isSprite || m.isPoints || m.isLine) o.push(m); else if (a === Art.lineMat || m === this.sky.m) this.flat.push(m); }); },
  age: 0, n: 0,
  before(c) { const { R, sun, hemi, sea, sky: S, rain } = this, s = this.s = this.light(), b = this.b = this.b || {}; b.sun = sun.intensity; b.hemi = hemi.intensity; b.rain = rain.m.visible; b.cl = R.getClearColor(new T.Color()).getHex(); sun.intensity = hemi.intensity = 0;
    U.lkOn.value = 1; U.lkHdr.value = P.hdr; U.lkExp.value = s.exp; U.lkKind.value = s.kind; U.lkSunD.value.set(...s.sun).normalize(); U.lkSunC.value.set(...s.sunC); U.lkFog.value = s.fog; U.lkWet.value = s.wet; U.lkRain.value = s.rain; U.lkT.value = sea.u.t.value; U.lkLv.value = sea.u.lv.value; U.lkFl.value = sea.u.flash.value; U.lkBoltD.value.copy(S.u.bolt.value); U.lkClo.value = P.clo; U.lkMud.value = this.sim().town ? 1 : 0; const W = this.sim().wind; if (W) U.lkWind.value.copy(W).setY(0).normalize();
    this.sort(); const nu = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; const old = R.getRenderTarget();
    if (this.n % 3 === 0) { R.setRenderTarget(this.env); R.render(this.envQ.s, FC); } U.lkEnv.value = this.env.texture;
    const d = c.getWorldDirection(V3()), cx = Math.round((c.position.x + d.x * 34) / 8) * 8, cz = Math.round((c.position.z + d.z * 34) / 8) * 8, hb = U.lkHb.value; if (hb.x !== cx || hb.y !== cz || !hb.z || this.n % 10 === 0) { hb.set(cx, cz, 1 / this.HS); this.hc.position.set(cx, 150, cz); this.hc.updateMatrixWorld(); const hid = [...this.over, ...this.flat], ms = hid.map(m => m.layers.mask); for (const m of hid) m.layers.mask = 0; this.scene.overrideMaterial = this.hM; R.setRenderTarget(this.hm); R.setClearColor(0x000000, 1); const on = U.lkOn.value; U.lkOn.value = 0; R.shadowMap.needsUpdate = false; R.clear(); R.render(this.scene, this.hc); U.lkOn.value = on; this.scene.overrideMaterial = null; hid.forEach((m, i) => { m.layers.mask = ms[i]; }); U.lkHm.value = this.hm.texture; }
    R.setRenderTarget(old); R.setClearColor(b.cl, 1); R.shadowMap.needsUpdate = nu;
    // the sun's shadows: a small sharp box round what the camera looks at, and a wide one behind it every few pictures
    U.lkCas.value = s.kind === 0 ? 0 : P.cas; if (U.lkCas.value) { this.cast = []; this.L.slice(0, P.cas).forEach((l, i) => { if (i && this.n % 4 && l.shadow.map) return; const H = l.H, z = U.lkSunD.value, at = V3().copy(c.position).addScaledVector(d, H * .85); at.y = Math.max(U.lkLv.value, Math.min(at.y, c.position.y)); const x = V3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), k = 2 * H / l.shadow.mapSize.x, a = at.dot(x), e = at.dot(y); at.addScaledVector(x, Math.round(a / k) * k - a).addScaledVector(y, Math.round(e / k) * k - e); l.target.position.copy(at); l.position.copy(at).addScaledVector(z, 120); l.updateMatrixWorld(); l.target.updateMatrixWorld(); this.cast.push(l); }); R.shadowMap.needsUpdate = true; if (!this.cast.length) this.cast = null; }
    this.L.forEach((l, i) => { if (l.shadow.map) { U['lkC' + i].value = l.shadow.map.texture; } U['lkM' + i].value = l.shadow.matrix; }); this.n++; },
  after() { U.lkOn.value = 0; const { sun, hemi, rain, R } = this, b = this.b; sun.intensity = b.sun; hemi.intensity = b.hemi; rain.m.visible = b.rain; },
  draw(c, x, y, w, h) { const { R, scene } = this; if (!want) { R.clear(); R.render(scene, c); return; } this.before(c); if (!P.hdr) { R.clear(); R.render(scene, c); } else this.film(c, x, y, w, h); this.after(); },
  film(c, x, y, w, h) { const { R, scene } = this, pr = R.getPixelRatio(), W = R.domElement.width, H = R.domElement.height, half = { type: T.HalfFloatType }; if (!this.rt || this.rt.width !== W || this.rt.height !== H) { this.free(); this.rt = new T.WebGLRenderTarget(W, H, { ...half, samples: 4, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) }); this.cp = new T.WebGLRenderTarget(W >> 1, H >> 1, { ...half, depthBuffer: false }); this.b1 = new T.WebGLRenderTarget(W >> 2, H >> 2, { ...half, depthBuffer: false }); this.b2 = this.b1.clone(); }
    const q = POST(), X = x * pr, Y = y * pr, PW = w * pr, PH = h * pr, t = this.rt, view = (r, k) => { r.viewport.set(X / k, Y / k, PW / k, PH / k); r.scissor.copy(r.viewport); r.scissorTest = true; }; view(t, 1); view(this.cp, 2); view(this.b1, 4); view(this.b2, 4); const pass = (p, r) => { R.setRenderTarget(r); R.render(p.s, FC); }, e = c.projectionMatrix.elements, u = q.u; u.z.value = t.depthTexture; u.m.value = t.texture; u.box.value.set(X / W, Y / H, PW / W, PH / H); u.px.value.set(1 / W, 1 / H); u.nf.value.set(c.near, c.far); u.pj.value.set(e[0], e[5], e[8], e[9]); u.ao.value = P.ao; u.glow.value = P.glow; u.lens.value = P.lens * this.s.rain;
    const ov = this.over, om = ov.map(m => m.layers.mask), BIT = 1 << 20; ov.forEach((m, i) => { m.layers.mask = om[i] & 1 ? BIT : om[i]; }); for (const l of this.lamps) l.layers.enable(20); const cm = c.layers.mask;
    R.setRenderTarget(t); R.clear(); R.render(scene, c); const nu = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; pass(q.copy, this.cp); const S = this.su; S.lkCol.value = this.cp.texture; S.lkPj.value.copy(c.projectionMatrix); S.lkVw.value.copy(c.matrixWorldInverse); S.lkBx.value.copy(u.box.value);
    c.layers.mask = BIT; R.setRenderTarget(t); R.render(scene, c); c.layers.mask = cm; ov.forEach((m, i) => { m.layers.mask = om[i]; });
    if (P.glow) { pass(q.bright, this.b1); u.s.value = this.b1.texture; u.dir.value.set(4 / W, 0); pass(q.blur, this.b2); u.s.value = this.b2.texture; u.dir.value.set(0, 4 / H); pass(q.blur, this.b1); u.s.value = this.b1.texture; u.dir.value.set(12 / W, 0); pass(q.blur, this.b2); u.s.value = this.b2.texture; u.dir.value.set(0, 12 / H); pass(q.blur, this.b1); } u.g.value = this.b1.texture; u.cp.value = this.cp.texture;
    pass(q.out, null); R.shadowMap.needsUpdate = nu; }
};
// The water. Flood: silt in it, so it is its own brown with the sky lying on top; the sea: dark, with light coming through the thin crests
const WATER = `
vec2 lkGr(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=lkH(i),b=lkH(i+vec2(1,0)),c=lkH(i+vec2(0,1)),e=lkH(i+vec2(1,1));return d*vec2(mix(b-a,e-c,u.y),mix(c-a,e-b,u.x));}
vec2 lkRip(vec2 q,vec2 f,float t,float far){vec2 g=vec2(0.);float P=3.,a=fract(t/P),b=fract(t/P+.5),w=abs(2.*a-1.);vec2 A=q-f*(a-.5)*P,B=q-f*(b-.5)*P+19.7;mat2 m=mat2(.8,.6,-.6,.8);vec2 wi=lkWind.xz*t;
g+=mix(lkGr(A*.8),lkGr(B*.8),w)*.30;A=m*A;B=m*B;g+=mix(lkGr(A*2.1-wi*.6),lkGr(B*2.1-wi*.6),w)*.30;A=m*A;B=m*B;g+=mix(lkGr(A*5.3-wi*1.3),lkGr(B*5.3-wi*1.3),w)*.22*far;g+=lkGr(m*q*13.-wi*2.4)*.14*far*far;return g;}
#ifdef LK_REFL
vec4 lkMir(vec3 p,vec3 r){vec3 o=(lkVw*vec4(p,1.)).xyz,d=(lkVw*vec4(r,0.)).xyz;float s=.5,l=0.;vec2 hit=vec2(-1.);
for(int i=0;i<30;i++){l+=s;s*=1.17;vec3 a=o+d*l;if(a.z>-.1)break;vec4 k=lkPj*vec4(a,1.);vec2 u=k.xy/k.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float z=textureLod(lkCol,lkBx.xy+u*lkBx.zw,0.).a,e=-a.z-z;if(e>0.&&e<s*1.5+.4){float lo=l-s/1.17,hi=l;for(int b=0;b<5;b++){float m=(lo+hi)*.5;a=o+d*m;k=lkPj*vec4(a,1.);u=k.xy/k.w*.5+.5;z=textureLod(lkCol,lkBx.xy+u*lkBx.zw,0.).a;if(-a.z>z)hi=m;else lo=m;}hit=u;break;}}
if(hit.x<0.)return vec4(0.);vec2 e=smoothstep(0.,.08,hit)*smoothstep(1.,.92,hit);return vec4(textureLod(lkCol,lkBx.xy+hit*lkBx.zw,0.).rgb,e.x*e.y);}
#endif
vec3 lkWater(vec3 p,vec3 nm,vec3 n0,vec3 v,float fo,float brk,float h,float d,vec2 fv,float t,float wash,vec3 heli,vec3 sp,vec3 sd,vec3 fl,float fk,float nt,float mud){
float far=exp(-d*.022);vec2 g=lkRip(p.xz,mud>.5?fv:lkWind.xz*.6,t,far)*mix(.55,.42,mud);vec2 gg=vec2(0.);float rk=lkRain*smoothstep(38.,6.,d);
if(rk>0.)for(int i=0;i<3;i++){float fi=float(i);vec2 rq=p.xz*(1.7+fi*1.3)+fi*9.3,ci=floor(rq);float hh=lkH(ci+fi),tt=t*(1.2+hh)+hh*7.;vec2 f=fract(rq)-.5-.34*(vec2(lkH(ci+floor(tt)*1.3),lkH(ci+floor(tt)*2.1+5.))-.5);float l=length(f),a=fract(tt),r=l-a*.42;gg+=f/(l+.01)*sin(r*46.)*smoothstep(.1,0.,abs(r))*(1.-a)*(1.-a);}
float hw=wash*smoothstep(20.,5.,length(p.xz-heli.xz));vec2 hd=normalize(p.xz-heli.xz+.001);g+=hd*sin(length(p.xz-heli.xz)*3.-t*17.+lkN(p.xz)*3.)*.35*hw;
vec3 n=normalize(nm+(n0-nm)*.35+vec3(-g.x,0.,-g.y)*mix(.35,1.,far)+vec3(gg.x,0.,gg.y)*.5*rk);
if(dot(n,v)<.02)n=normalize(n+v*(.04-dot(n,v)));
float nv=max(dot(n,v),.001),F=.02+.98*pow(1.-nv,5.);F=mix(F,min(F,.72),1.-far*.6);F=mix(F,min(1.,F*1.5+.02),mud);float sh=lkSun(p,vec3(0.,1.,0.)),vis=lkVis(p,vec3(0.,1.,0.));
vec3 E=lkSky(vec3(n.x*.5,1.,n.z*.5),6.)*mix(.35,1.,vis)+vec3(1.5,1.7,2.)*lkFl*(.3+.8*max(lkBoltD.y,0.)),S=lkSunC*max(dot(n,lkSunD),0.)*sh;
vec3 body;if(mud>.5){float m=lkN(p.xz*.11+3.)*.6+lkN(p.xz*.5-fv*t*.02)*.4;body=mix(vec3(.058,.036,.018),vec3(.118,.078,.042),m)*(E+S);}
else{float th=smoothstep(.25,1.05,h);body=vec3(.008,.030,.040)*(E*1.6+S*.6)+vec3(.018,.115,.110)*th*th*(E*.9+lkSunC*sh*(.25+.9*pow(max(dot(-v,lkSunD),0.),3.)));}
vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;r=normalize(r);vec3 rc=lkSky(r,1.+2.5*(1.-far))*mix(.55,1.,vis);
#ifdef LK_REFL
vec4 m=lkMir(p+vec3(0.,.05,0.),normalize(vec3(r.x,max(r.y,.03),r.z)));rc=mix(rc,m.rgb,m.a);
#endif
vec3 c=body*(1.-F)+rc*F;
vec3 hh=normalize(lkSunD+v);float ro=mix(.28,.1,far);c+=lkSunC*sh*min(lkGG(max(dot(n,hh),0.),ro*ro*4.),90.)*F*.9;
/* foam: bubbles, so it is rough and white and takes all the light; it breaks up into lace at its edges */
float la=lkN(p.xz*2.3-fv*t*.3)*.5+lkN(p.xz*6.1+t*.2)*.3+lkN(p.xz*15.)*.2*far+.1*(1.-far),f=clamp(fo*1.15,0.,1.);f=smoothstep(.12,.75,f*(.55+.9*la)+f*f*.25);vec3 fc=mix(vec3(.78,.82,.83),vec3(.36,.30,.22),mud);c=mix(c,fc*(E*.95+lkSunC*max(lkSunD.y,.3)*sh*.8)*(.7+.45*la),f*mix(.94,.7,mud));
/* the lamp, and flares */
vec3 l=p-sp;float ll=length(l);l/=ll;float cone=smoothstep(.95,.985,dot(l,normalize(sd)))*exp(-ll*.011)*nt;if(cone>0.){vec3 hl=normalize(v-l);c+=vec3(1.,.93,.78)*cone*(mix(mix(vec3(.02,.07,.07),vec3(.17,.12,.07),mud),fc,f)*.5+.9*F*pow(max(dot(n,hl),0.),60.)*4.);}
vec3 rl=fl-p;float fd=length(rl);rl/=fd;c+=vec3(1.,.13,.06)*fk*exp(-fd*.12)*(mix(body*.0+.05,vec3(.5),f)*max(dot(n,rl),0.)+2.*F*pow(max(dot(n,normalize(rl+v)),0.),50.))*mix(.5,.25,step(.5,nt));
return c;}`;
// What is done to a picture drawn to one side: a copy for the water to mirror, the glow round what is brighter than white, the dark where things meet, drops on the glass, the film curve
let PS = null; function POST() { if (PS) return PS; const u = { z: val(null), m: val(null), g: val(null), s: val(null), cp: val(null), box: val(new T.Vector4()), px: val(new T.Vector2()), nf: val(new T.Vector2()), pj: val(new T.Vector4()), dir: val(new T.Vector2()), ao: val(0), glow: val(0), lens: val(0), lkExp: U.lkExp, lkT: U.lkT, lkKind: U.lkKind }, H = `varying vec2 v;uniform sampler2D z,m,g,s,cp;uniform vec4 box,pj;uniform vec2 px,nf,dir;uniform float ao,glow,lens,lkExp,lkT,lkKind;float zz(vec2 q){float d=texture2D(z,q).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}`; const q = (f) => quad(H + f, u);
  PS = { u, copy: q('void main(){vec2 q=box.xy+v*box.zw;gl_FragColor=vec4(min(texture2D(m,q).rgb,20.),zz(q));}'),
    bright: q('void main(){vec2 q=box.xy+v*box.zw;vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(m,q+px*vec2(i%2==0?-1.:1.,i<2?-1.:1.)).rgb,30.);c*=.25*lkExp;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,2.2,l),1.);}'),
    blur: q('void main(){vec2 q=box.xy+v*box.zw;vec3 c=texture2D(s,q).rgb*.227;c+=(texture2D(s,q+dir*1.385).rgb+texture2D(s,q-dir*1.385).rgb)*.316;c+=(texture2D(s,q+dir*3.231).rgb+texture2D(s,q-dir*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}'),
    out: q(NS + `vec3 at(vec2 q){float d=zz(q);vec2 n=(q-box.xy)/box.zw*2.-1.;return vec3((n+pj.zw)/pj.xy*d,d);}
vec3 tone(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);x=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x;return pow(clamp(x,0.,1.),vec3(.4545));}
void main(){vec2 uv=v;float wd=0.;
if(lens>.1){float asp=px.y/px.x;for(int k=0;k<2;k++){float fk=float(k);vec2 gq=v*vec2(asp,1.)*(5.+fk*6.)+fk*3.7,ci=floor(gq);float h=lkH(ci+fk*17.),tt=lkT*(.12+.1*h)+h*9.,a=fract(tt);vec2 o=.25+.5*vec2(lkH(ci+floor(tt)*1.7),lkH(ci+floor(tt)*2.9+3.)),f=fract(gq)-o;float r=(.07+.14*lkH(ci+floor(tt)*.7+8.))*step(.86,h)*lens,l=length(f*vec2(1.,.82));if(l<r){float e=l/r;uv-=f*.055*(1.-e*e*.4)*smoothstep(1.,.7,e)*(1.-a*a)*1.4;wd=max(wd,smoothstep(1.,.75,e)*(1.-a));}}uv=clamp(uv,.002,.998);}
vec2 q=box.xy+uv*box.zw;vec3 c=mix(texture2D(m,q).rgb,texture2D(cp,q).rgb,wd*.18);
if(ao>.5){vec3 p=at(q);if(p.z<120.){vec3 r=at(q+vec2(px.x,0.)),l=at(q-vec2(px.x,0.)),t=at(q+vec2(0.,px.y)),b=at(q-vec2(0.,px.y)),dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b,n=normalize(cross(dx,dy));if(n.z>0.)n=-n;float R=.55,o=0.,a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sc=min(R*pj.y*.5/p.z,.09);for(int i=0;i<10;i++){float k=(float(i)+.6)/10.;vec2 e=vec2(cos(a),sin(a))*sc*k*vec2(px.x/px.y,1.)*box.zw;a+=2.39996;vec3 w=at(q+e)-p;float l2=dot(w,w);o+=max(dot(w,n)-.035-.004*p.z,0.)/(l2+.05)*smoothstep(R*R*2.,0.,l2);}c*=mix(1.,clamp(1.-o*.13,.35,1.),smoothstep(120.,60.,p.z));}}
c*=lkExp;if(glow>.5)c+=texture2D(g,q).rgb*.35;vec2 e=v-.5;c*=1.-dot(e,e)*.42;c=tone(c);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.06);c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(lkT)*60.,vec2(.06711056,.00583715))))-.5)*.014;gl_FragColor=vec4(c,1.);}`) }; return PS; }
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
})();
