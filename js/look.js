// PREVIEW of natural light on the whole game. Not even fetched unless the address asks for it (index.html): ?look=real. Drawing only: nothing here is read by a sim.
// All light is worked out in linear numbers and goes through one film curve at the end. Every shader holds both today's picture and this one, and a number (lkOn) says which:
// whatever draws the scene without asking this file (the heat camera, the map of the water, under the surface, a fire or a station) still gets today's.
(function () {
const T = THREE, V3 = (x, y, z) => new T.Vector3(x, y, z), want = /^(real|[a-f])$/.test(new URLSearchParams(location.search).get('look')) /* a to f: the links of the first rough, v0.5.79 */; if (!want) return;
// the light of each hour. sun: where it stands, and its light; fog: how thick the air; exp: the exposure a camera would choose; far: what wires and the like fade into, as a screen colour
const SKY = { day: { sun: [-.42, .8, -.42], sunC: [.10, .10, .10], kind: 0, fog: .0026, exp: 1.75, far: [.60, .635, .64] }, night: { sun: [-.5, .62, -.45], sunC: [.006, .007, .009], kind: 2, fog: .0034, exp: 3.2, far: [.085, .09, .105] } };
// what each quality draws. film: to one side first, so that it can glow and the water can mirror it; not on an iPhone or iPad, where nobody has tried that yet
const LEVEL = { low: { film: 0 }, medium: { film: 0 }, high: { film: 1 } };
const val = v => ({ value: v }), U = { lkEnv: val(null), lkHm: val(null), lkSunD: val(V3(0, 1, 0)), lkSunC: val(V3()), lkBoltD: val(V3(0, 1, 0)), lkHb: val(V3()), lkOn: val(0), lkHdr: val(0), lkExp: val(1), lkT: val(0), lkFl: val(0), lkFog: val(0), lkLv: val(0), lkKind: val(0), lkMud: val(0), lkWind: val(V3(1, 0, 0)), lkMi: val(0) };
const NS = `float lkH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lkN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(lkH(i),lkH(i+vec2(1,0)),f.x),mix(lkH(i+vec2(0,1)),lkH(i+vec2(1,1)),f.x),f.y);}
float lkF(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*lkN(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s*1.032;}
`;
const COM = `uniform sampler2D lkEnv,lkHm;uniform vec3 lkSunD,lkSunC,lkBoltD,lkHb,lkWind;uniform float lkOn,lkHdr,lkExp,lkT,lkFog,lkFl,lkLv,lkKind,lkMud,lkMi;
${NS}
/* the sky as it stands, from a small picture of it; l: how blurred */
vec3 lkSky(vec3 d,float l){return textureLod(lkEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),l).rgb;}
/* how high the highest thing over this place is */
float lkTop(vec2 p){vec2 u=(p-lkHb.xy)*lkHb.z;u.y=-u.y;return max(abs(u.x),abs(u.y))>.495?-50.:textureLod(lkHm,u+.5,0.).r-50.;}
/* how much of the sky this place sees: twelve looks round it on that map. Dark under an awning, grey along the foot of a wall, full on a roof */
float lkVis(vec3 p,vec3 n){if(max(abs(p.x-lkHb.x),abs(p.z-lkHb.y))*lkHb.z>.49)return 1.;vec3 q=p+n*.3;float a=.3,s=0.;
for(int i=0;i<8;i++){vec2 o=vec2(cos(a),sin(a));a+=.7854;float w=1.;for(int j=0;j<2;j++){float r=j==0?(i%2==0?.5:.9):(i%2==0?2.2:4.6),h=lkTop(q.xz+o*r)-q.y-.12;w=min(w,mix(1.,r*r/(r*r+h*h),smoothstep(0.,.25,h)));}s+=w;}s/=8.;float over=lkTop(q.xz)-q.y;return s*mix(1.,.45,smoothstep(.15,.5,over));}
float lkOpen(vec3 p,vec3 n){return smoothstep(.55,.12,lkTop(p.xz+n.xz*.22)-p.y);}
/* the air between: thicker low down, the colour of the sky behind it, brighter towards the sun */
vec3 lkAir(vec3 c,vec3 p){vec3 v=p-cameraPosition;float d=length(v);vec3 r=v/d;float k=lkFog*d*mix(1.,.5,smoothstep(5.,70.,p.y));float f=1.-exp(-k*(1.+k*.35));vec3 a=lkSky(normalize(vec3(r.x,.05+max(r.y,0.)*.6,r.z)),4.)*mix(.62,1.,min(lkKind,1.));a+=lkSunC*.05*pow(max(dot(r,lkSunD),0.),6.);return mix(c,a,f);}
vec3 lkTone(vec3 x){x*=lkExp;x=max(mix(vec3(dot(x,vec3(.3,.59,.11))),x,1.16),0.);x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);x=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x;return pow(clamp(x,0.,1.),vec3(.4545));}
vec3 lkOut(vec3 c){return lkHdr>.5?c:lkTone(c);}
float lkGG(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d);}
`;
// The ordinary paint: one light from the sun or moon, one from the whole sky, both shaded, and water lying on whatever the rain reaches
const PAINT = `if(lkOn>.5){vec3 p=vSeaW,v=normalize(cameraPosition-p),n=normalize((vec4(normal,0.)*viewMatrix).xyz),al=max(diffuseColor.rgb,0.);
float lu=dot(al,vec3(.3,.59,.11)),mx=max(al.r,max(al.g,al.b)),sa=smoothstep(.5,.85,(mx-min(al.r,min(al.g,al.b)))/(mx+.001))*smoothstep(.06,.3,mx);
al=max(mix(vec3(lu),al,.93+.17*sa),0.)*mix(.86,1.12,sa); /* drawn colours are cleaner and brighter than paint outdoors ever is; but what is meant to be seen, the orange, yellow and red of rescue, keeps all of it */
float vis=lkVis(p,n),open=lkOpen(p,n),wet=open*mix(.55,1.,smoothstep(-.2,.6,n.y)),ro=lkRough;
float gr=lkN(p.xz*.9+p.y*.7)*.6+lkN(p.xz*3.7+p.y*2.9)*.4;al*=.86+.28*gr; /* nothing outdoors is one flat colour */
al*=mix(1.,.72+.28*smoothstep(0.,1.6,p.y-lkLv),lkMud); /* a flooded wall is stained at its foot */
float flat_=smoothstep(.9,.985,n.y),pud=wet*flat_*smoothstep(.42,.6,lkN(p.xz*.55+3.)*.7+lkN(p.xz*1.9)*.3);al*=mix(1.,mix(.55,.85,sa),wet);ro=mix(ro,mix(.34,.06,pud),wet);
if(pud>0.){vec2 g=vec2(0.);{vec2 rq=p.xz*3.7,ci=floor(rq);float h=lkH(ci),tt=lkT*(1.1+h)+h*7.;vec2 f=fract(rq)-.5-.3*(vec2(lkH(ci+floor(tt)*1.3),lkH(ci+floor(tt)*2.1+5.))-.5);float l=length(f),a=fract(tt);g+=f/(l+.01)*sin((l-a*.45)*42.)*smoothstep(.09,0.,abs(l-a*.45))*(1.-a);}n=normalize(n+vec3(g.x,0.,g.y)*.35*pud);}
float nv=max(dot(n,v),.001),f0=mix(.04,.6,lkMetal),nl=max(dot(n,lkSunD),0.);
vec3 E=lkSky(n,6.)*vis,gnd=lkSky(vec3(0.,1.,0.),7.)*mix(vec3(.05,.07,.08),vec3(.13,.095,.06),lkMud)*(.35+.65*vis);E+=gnd*(.5-.5*n.y);
E+=vec3(1.5,1.7,2.)*lkFl*(.35*vis+1.1*max(dot(n,lkBoltD),0.)*mix(.25,1.,vis));
vec3 c=al*(E+lkSunC*nl)*(1.-lkMetal*.7);
vec3 r=reflect(-v,n);float fr=f0+(max(1.-ro,f0)-f0)*pow(1.-nv,5.),so=clamp(vis*1.25-.1,0.,1.)*smoothstep(-.25,.2,r.y);vec3 rc=lkSky(r,ro*7.)*so+gnd*(1.-so)*1.5;c+=rc*fr*mix(vec3(1.),al*1.6,lkMetal);
vec3 h=normalize(lkSunD+v);float a=max(ro*ro,.012);c+=lkSunC*nl*min(lkGG(max(dot(n,h),0.),a),60.)*(f0+(1.-f0)*pow(1.-max(dot(h,v),0.),5.))*.25/max(.2,nv);
vec3 lp=outgoingLight*1.3;float ll=dot(lp,vec3(.3,.59,.11));lp=mix(lp,ll*vec3(1.04,1.,.93),.8*smoothstep(.04,.5,ll)); /* a strong lamp washes out to its own warm white, not to a pure colour */
outgoingLight=c+lp/lkExp;}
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
else{ /* night: a moon behind the cloud */
float k=smoothstep(.34,.66,den),m=max(dot(d,lkSunD),0.);s=mix(vec3(.0125,.0145,.0185),vec3(.0042,.005,.0066),k)*(1.+rel*.5);s+=vec3(.022,.026,.032)*(pow(m,10.)*.35+pow(m,90.)*1.3)*mix(1.,.28,k);s=mix(s,vec3(.0085,.0098,.012),exp(-h*9.)*.8);}
if(lkKind==0.)s*=vec3(.93,1.,1.07);s+=vec3(1.1,1.25,1.5)*lkFl*(.18+1.6*exp(-distance(d,lkBoltD)*2.6))*(.4+den);
return s;}`;
const TRI = new T.BufferGeometry(); TRI.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const quad = (frag, u) => { const m = new T.Mesh(TRI, new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag, depthTest: false, depthWrite: false, blending: T.NoBlending })); m.material.userData.lk = 1; m.frustumCulled = false; const s = new T.Scene(); s.add(m); return { s, m, u }; }, FC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
// the game's own effects (spray, ropes, smoke, lamps) write screen colours: in a picture drawn to one side they are turned into light again, by the film curve run backwards
const other = function (sh) { if (this.userData.lk || sh.fragmentShader.includes('lkOn')) return; if (sh.fragmentShader.includes('varying vec3 wp;varying vec3 vc;')) { Object.assign(sh.uniforms, U); HILLS(sh); } else for (const k of ['lkOn', 'lkHdr', 'lkExp']) sh.uniforms[k] = U[k];
  const f = sh.fragmentShader, i = f.lastIndexOf('}'); sh.fragmentShader = (f.includes('float lkOn') ? '' : 'uniform float lkOn,lkHdr,lkExp;\n') + f.slice(0, i) + (this.transparent ? /* what is seen through is laid over light, not over a finished picture: run backwards it came out far too strong */ ';if(lkOn*lkHdr>.5)gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2))*.85/lkExp;}' : ';if(lkOn*lkHdr>.5){vec3 y=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(2.2))*.9,k=1.-.983729*y,h=.0245786-.432951*y;gl_FragColor.rgb=(sqrt(h*h+4.*k*(.000090537+.238081*y))-h)/(2.*k)/lkExp;}}'); };
const HILLS = sh => { const f = sh.fragmentShader, i = f.lastIndexOf('}'); sh.fragmentShader = COM + f.slice(0, i) + `if(lkOn>.5){vec3 a=pow(max(vc,0.),vec3(2.2));float u=dot(a,vec3(.3,.59,.11)),g=lkF(wp.xz*.035)*.6+lkF(wp.xz*.19)*.4;a=mix(vec3(u),a,.8)*.55*(.55+.9*g);vec3 nn=normalize(cross(dFdx(wp),dFdy(wp)));if(nn.y<0.)nn=-nn;gl_FragColor=vec4(lkTone(lkAir(a*(lkSky(nn,6.)+lkSunC*max(dot(nn,lkSunD),0.)),wp)),1.);}}`; };
for (const C of [T.ShaderMaterial, T.MeshBasicMaterial, T.SpriteMaterial, T.LineBasicMaterial, T.PointsMaterial]) C.prototype.onBeforeCompile = other;
const Look = globalThis.Look = { want,
  patch(sh) { Object.assign(sh.uniforms, U); const has = (a, b) => { if (!sh.fragmentShader.includes(a)) throw new Error('look: the paint has changed: ' + a); sh.fragmentShader = sh.fragmentShader.replace(a, () => b); }; sh.uniforms.lkRough = val(.75); sh.uniforms.lkMetal = val(0);
    has('#include <gradientmap_pars_fragment>', 'uniform float lkRough,lkMetal;' + COM + '#define getGradientIrradiance lkOld\n#include <gradientmap_pars_fragment>\n#undef getGradientIrradiance\nvec3 getGradientIrradiance(vec3 n,vec3 l){return lkOn>.5?vec3(max(dot(n,l),0.)):lkOld(n,l);}'); has('#include <opaque_fragment>', PAINT);
    has('#include <colorspace_fragment>', 'if(lkOn<.5)gl_FragColor=linearToOutputTexel(gl_FragColor);'); has('if(seaOn>0.){', 'if(seaOn>0.&&lkOn<.5){'); has('#include <fog_fragment>', 'if(lkOn>.5)gl_FragColor.rgb=lkOut(lkAir(gl_FragColor.rgb,vSeaW));else{\n#include <fog_fragment>\n}'); },
  init(g) { Object.assign(this, g); const { R, sea, sky } = g, half = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'); this.ok = half; for (const u of [sea.u, sky.u]) for (const k in U) u[k] = U[k]; for (const m of [sea.m, sky.m]) m.material.userData.lk = 1;
    const edit = (m, k, a, b) => { if (!m[k].includes(a)) throw new Error('look: a shader has changed: ' + a.slice(0, 50)); m[k] = m[k].replace(a, () => b); m.needsUpdate = true; }, S = sky.m.material, W = sea.m.material, last = (m, add) => { const f = m.fragmentShader, i = f.lastIndexOf('}'); m.fragmentShader = f.slice(0, i) + add + '}'; };
    edit(S, 'fragmentShader', 'void main(){', COM + DOME + 'void main(){if(lkOn>.5){vec3 d=normalize(p);gl_FragColor=vec4(lkOut(lkDome(d)*mix(.56,1.,min(lkKind,1.))),1.);return;}');
    edit(W, 'vertexShader', 'p.y+=clamp(dot(vel,g/gl),-1.4,3.2)*.26*', 'p.y+=clamp(dot(vel,g/gl),-1.4,3.2)*(fld.x>.5?.05:.2)*');
    edit(W, 'fragmentShader', 'void main(){vec2 q=w.xz;', 'uniform sampler2D lkCol;uniform mat4 lkPj,lkVw;uniform vec4 lkBx;\n' + COM + WATER + 'void main(){vec2 q=w.xz;'); last(W, 'if(lkOn>.5)gl_FragColor=vec4(lkOut(lkAir(lkWater(w,nm,n,v,fo,brk,h,d,fv,t,wash,heli,sp,sd,fl,fk,nt,fld.x),w)),1.);');
    Object.assign(sea.u, this.su = { lkCol: val(null), lkPj: val(new T.Matrix4()), lkVw: val(new T.Matrix4()), lkBx: val(new T.Vector4(0, 0, 1, 1)) }); this.mirror(); if (half) { this.make(); this.say = document.createElement('div'); this.say.textContent = 'Building the new light. The first time takes up to half a minute.'; this.say.style.cssText = 'position:fixed;right:24px;bottom:24px;z-index:5;padding:10px 14px;border-radius:10px;background:#16232ed0;color:#fff;font:600 15px Nunito,sans-serif;pointer-events:none'; document.body.append(this.say); } },
  say: null, // on the screen until the first whole picture: the card is building the shaders, the water's above all
  free() { for (const k of ['rt', 'cp', 'b1', 'b2']) if (this[k]) { if (this[k].depthTexture) this[k].depthTexture.dispose(); this[k].dispose(); this[k] = null; } },
  make() {
    const half = { type: T.HalfFloatType, depthBuffer: false }; this.env = new T.WebGLRenderTarget(256, 128, { ...half, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping }); this.envQ = quad('varying vec2 v;' + COM.replace('uniform sampler2D lkEnv,', 'uniform sampler2D ').replace(/vec3 lkSky\(vec3 d,float l\)\{[^}]*\}/, 'vec3 lkSky(vec3 d,float l){return vec3(0.);}') + DOME + 'void main(){float a=(v.x-.5)*6.28318531,e=(v.y-.5)*3.14159265;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)),c=lkDome(normalize(vec3(d.x,max(d.y,.004),d.z)));if(d.y<0.)c*=mix(vec3(.3,.34,.36),vec3(.30,.24,.17),lkMud)*mix(1.,.6,-d.y);gl_FragColor=vec4(min(c,12.),1.);}', { ...U, lkEnv: val(null) });
      const S = this.HS = 128; this.hm = new T.WebGLRenderTarget(640, 640, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.hc = new T.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 1, 260); this.hc.rotation.x = -Math.PI / 2;
      this.hM = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying float y;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(y+50.,0.,0.,1.);}', blending: T.NoBlending }); this.hM.userData.lk = 1;
  },
  // things that are not solid, and the water, are drawn after the rest: what the water mirrors is then already there
  sort() { const n = this.scene.children.length; if (this.age-- > 0 && n === this.kids) return; this.age = 40; this.kids = n; const o = this.over = []; this.flat = []; this.lamps = []; this.scene.traverse(m => { if (m.isLight) { this.lamps.push(m); return; } const q = m.material; if (!q) return; const a = Array.isArray(q) ? q[0] : q; if (m === this.sea.m || a.transparent || a.opacity < 1 || m.isSprite || m.isPoints || m.isLine) o.push(m); else if (a === Art.lineMat || m === this.sky.m) this.flat.push(m); }); },
  age: 0, n: 0,
  before(c, film) { const { R, sun, hemi, sea, sky: S } = this, s = SKY[this.night() ? 'night' : 'day'], sim = this.sim(), b = this.b = { sun: sun.intensity, hemi: hemi.intensity, cl: R.getClearColor(new T.Color()).clone(), al: R.getClearAlpha(), nu: R.shadowMap.needsUpdate, ink: Art.lineMat.visible, rt: R.getRenderTarget(), fog: this.scene.fog.color.clone() }; this.scene.fog.color.setRGB(...s.far); sun.intensity = hemi.intensity = 0; Art.lineMat.visible = false;
    U.lkHdr.value = +film; U.lkMi.value = +film; U.lkExp.value = s.exp; U.lkKind.value = s.kind; U.lkSunD.value.set(...s.sun).normalize(); U.lkSunC.value.set(...s.sunC); U.lkFog.value = s.fog; U.lkT.value = sea.u.t.value; U.lkLv.value = sea.u.lv.value; U.lkFl.value = sea.u.flash.value; U.lkBoltD.value.copy(S.u.bolt.value); U.lkMud.value = sim.town ? 1 : 0; if (sim.wind) { U.lkWind.value.copy(sim.wind).setY(0); if (U.lkWind.value.lengthSq() > .01) U.lkWind.value.normalize(); else U.lkWind.value.set(1, 0, 0); }
    this.sort(); R.shadowMap.needsUpdate = false; if (this.n % 3 === 0 || this.kind !== s.kind) { this.kind = s.kind; R.setRenderTarget(this.env); R.render(this.envQ.s, FC); } U.lkEnv.value = this.env.texture;
    // how high everything stands, seen from above, in front of this camera. The helicopter is left out: it hides too little of the sky from so far up
    const d = c.getWorldDirection(V3()), cx = Math.round((c.position.x + d.x * 34) / 8) * 8, cz = Math.round((c.position.z + d.z * 34) / 8) * 8, hb = U.lkHb.value; if (hb.x !== cx || hb.y !== cz || !hb.z || this.n % 10 === 0) { hb.set(cx, cz, 1 / this.HS); this.hc.position.set(cx, 150, cz); this.hc.updateMatrixWorld(); const hid = [...this.over, ...this.flat], ms = hid.map(m => m.layers.mask), hv = this.heli.visible; for (const m of hid) m.layers.mask = 0; this.heli.visible = false; this.scene.overrideMaterial = this.hM; R.setRenderTarget(this.hm); R.setClearColor(0x000000, 1); R.clear(); R.render(this.scene, this.hc); this.scene.overrideMaterial = null; this.heli.visible = hv; hid.forEach((m, i) => { m.layers.mask = ms[i]; }); U.lkHm.value = this.hm.texture; }
    R.setRenderTarget(b.rt); R.setClearColor(b.cl, b.al); R.shadowMap.needsUpdate = b.nu; U.lkOn.value = 1; this.n++; },
  after() { const { sun, hemi } = this, b = this.b; U.lkOn.value = U.lkHdr.value = 0; sun.intensity = b.sun; hemi.intensity = b.hemi; this.scene.fog.color.copy(b.fog); Art.lineMat.visible = b.ink; },
  get films() { return !!LEVEL[Device.level].film && !Device.apple; },
  // the mirror in the water is most of the wait for the first picture: only what will use it has it built
  mirror() { const W = this.sea.m.material; if (!this.films === !W.defines.LK_MIRROR) return; if (this.films) W.defines.LK_MIRROR = 1; else return; W.needsUpdate = true; },
  // a fire, a station or a ship in space has its own light: today's picture there
  get here() { return this.ok && !this.sim().staged; },
  draw(c, x, y, w, h) { const { R, scene, sun } = this, on = this.here, film = on && this.films; if (sun.castShadow === on) sun.castShadow = !on; /* a storm sky throws no shadow of the sun: nothing is drawn for one */ if (!film && this.rt) this.free(); if (film) this.mirror(); if (!on) { R.clear(); R.render(scene, c); return; } this.before(c, film); const S = this.shade, late = S.late; try { if (film) this.film(c, x, y, w, h); else { R.clear(); R.render(scene, c); } } finally { this.after(); } if (this.say && w > 100 && S.late === late) { this.say.remove(); this.say = null; } },
  // the air's share of a diver's picture (js/storm/under.js), inside the piece of the screen already set
  air(c) { const { R, scene } = this; if (this.here) { this.before(c, false); R.clear(); R.render(scene, c); this.after(); } else { R.clear(); R.render(scene, c); } },
  film(c, x, y, w, h) { const { R, scene } = this, dw = R.domElement.width, dh = R.domElement.height, k0 = Math.min(1, Math.sqrt(2.8e6 / (dw * dh))) /* never more than 2.8 million dots: a sharper screen is filled from those */, W = Math.ceil(dw * k0), H = Math.ceil(dh * k0), pr = R.getPixelRatio() * k0, half = { type: T.HalfFloatType };
    if (!this.rt || this.rt.width !== W || this.rt.height !== H) { this.free(); this.rt = new T.WebGLRenderTarget(W, H, { ...half, samples: 4, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType), colorSpace: T.SRGBColorSpace }); this.rt.isXRRenderTarget = true; /* so that the shaders of the plain picture serve here too */ this.cp = new T.WebGLRenderTarget(W >> 1, H >> 1, { ...half, depthBuffer: false }); this.b1 = new T.WebGLRenderTarget(W >> 2, H >> 2, { ...half, depthBuffer: false }); this.b2 = this.b1.clone(); }
    const q = POST(), X = x * pr, Y = y * pr, PW = w * pr, PH = h * pr, t = this.rt, view = (r, k) => { r.viewport.set(X / k, Y / k, PW / k, PH / k); r.scissor.copy(r.viewport); r.scissorTest = true; }; view(t, 1); view(this.cp, 2); view(this.b1, 4); view(this.b2, 4); const pass = (p, r) => { R.setRenderTarget(r); R.render(p.s, FC); }, e = c.projectionMatrix.elements, u = q.u; u.z.value = t.depthTexture; u.m.value = t.texture; u.box.value.set(X / W, Y / H, PW / W, PH / H); u.px.value.set(1 / W, 1 / H); u.nf.value.set(c.near, c.far); u.pj.value.set(e[0], e[5], e[8], e[9]); 
    const ov = this.over, cm = c.layers.mask, om = ov.map(m => m.layers.mask), BIT = 1 << 20; ov.forEach((m, i) => { m.layers.mask = om[i] & cm ? BIT : 0; }); for (const l of this.lamps) l.layers.enable(20);
    R.setRenderTarget(t); R.clear(); R.render(scene, c); const nu = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; pass(q.copy, this.cp); const S = this.su; S.lkCol.value = this.cp.texture; S.lkPj.value.copy(c.projectionMatrix); S.lkVw.value.copy(c.matrixWorldInverse); S.lkBx.value.copy(u.box.value);
    c.layers.mask = BIT; R.setRenderTarget(t); R.render(scene, c); c.layers.mask = cm; ov.forEach((m, i) => { m.layers.mask = om[i]; });
    pass(q.bright, this.b1); u.s.value = this.b1.texture; u.dir.value.set(4 / W, 0); pass(q.blur, this.b2); u.s.value = this.b2.texture; u.dir.value.set(0, 4 / H); pass(q.blur, this.b1); u.s.value = this.b1.texture; u.dir.value.set(12 / W, 0); pass(q.blur, this.b2); u.s.value = this.b2.texture; u.dir.value.set(0, 12 / H); pass(q.blur, this.b1); u.g.value = this.b1.texture; 
    R.setRenderTarget(null); R.setViewport(x, y, w, h); R.setScissor(x, y, w, h); R.setScissorTest(true); R.render(q.out.s, FC); R.shadowMap.needsUpdate = nu; }
};
// The water. Flood: silt in it, so it is its own brown with the sky lying on top; the sea: dark, with light coming through the thin crests
const WATER = `
vec2 lkGr(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=lkH(i),b=lkH(i+vec2(1,0)),c=lkH(i+vec2(0,1)),e=lkH(i+vec2(1,1));return d*vec2(mix(b-a,e-c,u.y),mix(c-a,e-b,u.x));}
vec2 lkRip(vec2 q,vec2 f,float t,float far,out vec2 lo){vec2 g=vec2(0.);float P=3.,a=fract(t/P),b=fract(t/P+.5),w=abs(2.*a-1.);vec2 A=q-f*(a-.5)*P,B=q-f*(b-.5)*P+19.7;mat2 m=mat2(.8,.6,-.6,.8);vec2 wi=lkWind.xz*t;
g+=mix(lkGr(A*.8),lkGr(B*.8),w)*.30;A=m*A;B=m*B;g+=mix(lkGr(A*2.1-wi*.6),lkGr(B*2.1-wi*.6),w)*.30*mix(.4,1.,far);lo=g;A=m*A;B=m*B;g+=mix(lkGr(A*5.3-wi*1.3),lkGr(B*5.3-wi*1.3),w)*.22*far;g+=lkGr(m*q*13.-wi*2.4)*.14*far*far;return g;}
#ifdef LK_MIRROR
vec4 lkMir(vec3 p,vec3 r){vec3 o=(lkVw*vec4(p,1.)).xyz,d=(lkVw*vec4(r,0.)).xyz;vec4 O=lkPj*vec4(o,1.),D=lkPj*vec4(d,0.);float s=.5,l=0.,lo=0.,on=1.,hit=0.;
/* one plain search with no way out of it half way: the card's own builder took many seconds over anything cleverer */
for(int i=0;i<26;i++){float nl=l+s*on;vec4 k=O+D*nl;vec2 u=k.xy/k.w*.5+.5;float z=-(o.z+d.z*nl),e=z-textureLod(lkCol,lkBx.xy+clamp(u,0.,1.)*lkBx.zw,0.).a,h=on*step(0.,e)*step(e,s*1.5+.4)*step(.1,z);lo=mix(lo,l,h);l=nl;hit=max(hit,h);on*=(1.-h)*step(.1,z)*step(max(abs(u.x-.5),abs(u.y-.5)),.5);s*=1.2;}
float hi=l;for(int b=0;b<5;b++){float m=(lo+hi)*.5;vec4 k=O+D*m;float q=step(textureLod(lkCol,lkBx.xy+clamp(k.xy/k.w*.5+.5,0.,1.)*lkBx.zw,0.).a,-(o.z+d.z*m));hi=mix(hi,m,q);lo=mix(m,lo,q);}
vec4 k=O+D*hi;vec2 u=k.xy/k.w*.5+.5,e=smoothstep(0.,.08,u)*smoothstep(1.,.92,u);return vec4(textureLod(lkCol,lkBx.xy+clamp(u,0.,1.)*lkBx.zw,0.).rgb,e.x*e.y*hit);}
#endif
/* in a flood the game's own finest ripple (n0) is left out: it is worked out from one dot to the next, and in a mirror that is white specks */
vec3 lkWater(vec3 p,vec3 nm,vec3 n0,vec3 v,float fo,float brk,float h,float d,vec2 fv,float t,float wash,vec3 heli,vec3 sp,vec3 sd,vec3 fl,float fk,float nt,float mud){
float far=exp(-d*.022);vec2 lo,g=lkRip(p.xz,mud>.5?fv:lkWind.xz*.6,t,far,lo)*mix(.55,.42,mud);vec2 gg=vec2(0.);float rk=smoothstep(38.,6.,d);
if(rk>0.)for(int i=0;i<3;i++){float fi=float(i);vec2 rq=p.xz*(1.7+fi*1.3)+fi*9.3,ci=floor(rq);float hh=lkH(ci+fi),tt=t*(1.2+hh)+hh*7.;vec2 f=fract(rq)-.5-.34*(vec2(lkH(ci+floor(tt)*1.3),lkH(ci+floor(tt)*2.1+5.))-.5);float l=length(f),a=fract(tt),r=l-a*.42;gg+=f/(l+.01)*sin(r*46.)*smoothstep(.1,0.,abs(r))*(1.-a)*(1.-a);}
float hw=wash*smoothstep(20.,5.,length(p.xz-heli.xz));vec2 hd=normalize(p.xz-heli.xz+.001);g+=hd*sin(length(p.xz-heli.xz)*3.-t*17.+lkN(p.xz)*3.)*.35*hw;
vec3 n=normalize(nm+(n0-nm)*.35*(1.-mud)+vec3(-g.x,0.,-g.y)*mix(.35,1.,far)+vec3(gg.x,0.,gg.y)*.5*rk);
if(dot(n,v)<.02)n=normalize(n+v*(.04-dot(n,v)));
float nv=max(dot(n,v),.001),F=.02+.98*pow(1.-nv,5.);F=mix(F,min(F,.72),1.-far*.6);F=mix(F,min(1.,F*1.25+.02),mud);float vis=lkVis(p,vec3(0.,1.,0.));
vec3 E=lkSky(vec3(n.x*.5,1.,n.z*.5),6.)*mix(.35,1.,vis)+vec3(1.5,1.7,2.)*lkFl*(.3+.8*max(lkBoltD.y,0.)),S=lkSunC*max(dot(n,lkSunD),0.);
vec3 body;if(mud>.5){float m=lkN(p.xz*.11+3.)*.6+lkN(p.xz*.5-fv*t*.02)*.4;body=mix(vec3(.066,.040,.019),vec3(.135,.086,.043),m)*(E+S);}
else{float th=smoothstep(.25,1.05,h);body=vec3(.008,.030,.040)*(E*1.6+S*.6)+vec3(.018,.115,.110)*th*th*(E*.9+lkSunC*(.25+.9*pow(max(dot(-v,lkSunD),0.),3.)));}
vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;r=normalize(r);vec3 rc=lkSky(r,1.+2.5*(1.-far))*mix(.55,1.,vis);

#ifdef LK_MIRROR
if(lkMi>.5){vec3 ns=normalize(nm+(n0-nm)*.3*(1.-mud)+vec3(-lo.x,0.,-lo.y)*.14*far),rs=reflect(-v,ns);vec4 m=lkMir(p+vec3(0.,.05,0.),normalize(vec3(rs.x,max(rs.y,.03),rs.z)));rc=mix(rc,m.rgb,m.a*.9);}
#endif
vec3 c=body*(1.-F)+rc*F;
vec3 hh=normalize(lkSunD+v);float ro=mix(.28,.1,far);c+=lkSunC*min(lkGG(max(dot(n,hh),0.),ro*ro*4.),90.)*F*.9;
/* foam: bubbles, so it is rough and white and takes all the light; it breaks up into lace at its edges */
float la=lkN(p.xz*2.3-fv*t*.3)*.5+lkN(p.xz*6.1+t*.2)*.3+lkN(p.xz*15.)*.2*far+.1*(1.-far),f=clamp(fo*1.15,0.,1.);f=smoothstep(.12,.75,f*(.55+.9*la)+f*f*.25);vec3 fc=mix(vec3(.78,.82,.83),vec3(.36,.30,.22),mud);c=mix(c,fc*(E*.95+lkSunC*max(lkSunD.y,.3)*.8)*(.7+.45*la),f*mix(.94,.7,mud));
/* the lamp, and flares */
vec3 l=p-sp;float ll=length(l);l/=ll;float cone=smoothstep(.95,.985,dot(l,normalize(sd)))*exp(-ll*.011)*nt;if(cone>0.){cone/=lkExp;vec3 hl=normalize(v-l);c+=vec3(1.,.93,.78)*cone*(mix(mix(vec3(.02,.07,.07),vec3(.17,.12,.07),mud),fc,f)*.5+.9*F*pow(max(dot(n,hl),0.),60.)*4.);}
vec3 rl=fl-p;float fd=length(rl);rl/=fd;c+=vec3(1.,.13,.06)*fk*exp(-fd*.12)/lkExp*(mix(body*.0+.05,vec3(.5),f)*max(dot(n,rl),0.)+2.*F*pow(max(dot(n,normalize(rl+v)),0.),50.))*mix(.5,.25,step(.5,nt));
return c;}`;
// What is done to a picture drawn to one side: a copy for the water to mirror, the glow round what is brighter than white, the dark where things meet, drops on the glass, the film curve
let PS = null; function POST() { if (PS) return PS; const u = { z: val(null), m: val(null), g: val(null), s: val(null), cp: val(null), box: val(new T.Vector4()), px: val(new T.Vector2()), nf: val(new T.Vector2()), pj: val(new T.Vector4()), dir: val(new T.Vector2()), lkExp: U.lkExp, lkT: U.lkT, lkKind: U.lkKind }, H = `varying vec2 v;uniform sampler2D z,m,g,s,cp;uniform vec4 box,pj;uniform vec2 px,nf,dir;uniform float lkExp,lkT,lkKind;float zz(vec2 q){float d=texture2D(z,q).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}`; const q = (f) => quad(H + f, u);
  PS = { u, copy: q('void main(){vec2 q=box.xy+v*box.zw;gl_FragColor=vec4(min(texture2D(m,q).rgb,3./lkExp),zz(q));}'),
    bright: q('void main(){vec2 q=box.xy+v*box.zw;vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(m,q+px*vec2(i%2==0?-1.:1.,i<2?-1.:1.)).rgb,30.);c*=.25*lkExp;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,2.2,l),1.);}'),
    blur: q('void main(){vec2 q=box.xy+v*box.zw;vec3 c=texture2D(s,q).rgb*.227;c+=(texture2D(s,q+dir*1.385).rgb+texture2D(s,q-dir*1.385).rgb)*.316;c+=(texture2D(s,q+dir*3.231).rgb+texture2D(s,q-dir*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}'),
    out: q(NS + `vec3 at(vec2 q){float d=zz(q);vec2 n=(q-box.xy)/box.zw*2.-1.;return vec3((n+pj.zw)/pj.xy*d,d);}
vec3 tone(vec3 x){x=max(mix(vec3(dot(x,vec3(.3,.59,.11))),x,1.16),0.);x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);x=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x;return pow(clamp(x,0.,1.),vec3(.4545));}
void main(){vec2 q=box.xy+v*box.zw;vec3 c=texture2D(m,q).rgb;
{vec3 p=at(q);if(p.z<120.){vec3 r=at(q+vec2(px.x,0.)),l=at(q-vec2(px.x,0.)),t=at(q+vec2(0.,px.y)),b=at(q-vec2(0.,px.y)),dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b,n=normalize(cross(dx,dy));if(n.z>0.)n=-n;float R=.55,o=0.,a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sc=min(R*pj.y*.5/p.z,.09);for(int i=0;i<10;i++){float k=(float(i)+.6)/10.;vec2 e=vec2(cos(a),sin(a))*sc*k*vec2(px.x/px.y,1.)*box.zw;a+=2.39996;vec3 w=at(q+e)-p;float l2=dot(w,w);o+=max(dot(w,n)-.035-.004*p.z,0.)/(l2+.05)*smoothstep(R*R*2.,0.,l2);}c*=mix(1.,clamp(1.-o*.13,.35,1.),smoothstep(120.,60.,p.z));}}
c*=lkExp;c+=texture2D(g,q).rgb*.35;vec2 e=v-.5;c*=1.-dot(e,e)*.42;c=tone(c);c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(lkT)*60.,vec2(.06711056,.00583715))))-.5)*.014;gl_FragColor=vec4(c,1.);}`) }; return PS; }
})();
