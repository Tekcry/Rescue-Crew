// CONCEPTS for the look of the water. Not even fetched unless the address asks (index.html): ?water=a to e starts with that one, ?water=now or ?look= alone with today's water, and a second small button steps through them while playing. Drawing only.
// The shape of the sea is never touched: the waves in the vertex shader stay the sums of Sea.at in js/storm/sim.js, so what floats still sits on what is drawn. Only the colour, the foam and the glints on that shape change, and a few beads of spray.
//   a  drawn         flat bands of colour and hard-edged foam with a dark line round it; fewer noise lookups than today: cheaper at sea, about the same in the flood once the wakes are on
//   b  wind streaks  near black water, fine white lines drawn out along the crests and carried over them
//   c  gold glitter  dark water that throws back every light: the lamp, the sun or moon, flares
//   d  deep clear    light through the crests, the cloud mirrored on the faces, foam with a paler ghost of itself lying under the surface
//   e  storm water   b, c and d together, three levels on the Quality setting
// All five get the same readable extras: a wake behind whatever moves through the water (or stands in a current), rings and a flattened middle under the rotor
(function () {
let want = (/[?&]water=([a-e])(?:&|$)/.exec(location.search) || [])[1] || ''; // '' is today's water
const ALL = ['', 'a', 'b', 'c', 'd', 'e'], NAME = { '': 'today', a: 'drawn', b: 'wind streaks', c: 'gold glitter', d: 'deep clear', e: 'storm water' }, T = THREE, on = (...l) => l.includes(want), N = 8, v4 = () => Array.from({ length: N }, () => new T.Vector4()), U = { wkA: { value: v4() }, wkB: { value: v4() }, wlL: { value: 2 } }, seen = new WeakMap(), tmp = new T.Vector3(), O = {};
const DEF = () => `#define WA ${+on('a')}\n#define WB ${+on('b', 'e')}\n#define WC ${+on('c', 'e')}\n#define WD ${+on('d', 'e')}\n#define WE ${+on('e')}\n`;
const PARS = `uniform vec4 wkA[${N}],wkB[${N}];uniform float wlL;
float rdg(vec2 p){return 1.-abs(2.*ns(p)-1.);}
/* the sky as the water sees it: pale low down, darker overhead, with broken cloud */
vec3 wsky(vec3 r,vec3 fog){r.y=abs(r.y);vec2 p=r.xz/(r.y+.22);float cl=ns(p*.9+t*.03)*.65+ns(p*2.3-t*.05)*.35;return mix(fog*1.12+.03,fog*.42,smoothstep(.05,.8,r.y))*(.72+.6*smoothstep(.35,.7,cl));}
`;
const BASE = `
#if WA
{float kk=k+(n0-.5)*.08;c=mix(cD*1.05,cM,smoothstep(.55,.565,kk));c=mix(c,mix(cM,cC,.5),smoothstep(.82,.835,kk));c=mix(c,cC,smoothstep(1.08,1.095,kk));c=mix(c,cD*.72,smoothstep(.36,.345,kk));}
#endif
float stk=0.;
#if WB
if(fld.x<.5){/* long fine lines lying along the crests, carried over them by the wind: three sizes, the finest only close by */
vec2 a=vec2(dot(q,wp),dot(q,wd)),b=a+vec2(n0*2.4,(gp-.5)*3.+cr*1.5);float face=smoothstep(-.35,.45,cr)*.75+.25;
float l1=pow(rdg(vec2(b.x*.16,b.y*.85-t*.5)),9.),l2=pow(rdg(vec2(b.x*.34+5.,b.y*2.1-t*.8)),8.),l3=pow(rdg(vec2(b.x*.8+9.,b.y*5.2-t*1.1)),7.)*near;
stk=(l1*.8+l2*.75+l3*.6*step(.5,wlL))*face*(.35+.9*ruff+.25*blow.z)*mix(.35,1.,mid)*smoothstep(.25,.6,ns(a*.07+t*.05)+.15)*smoothstep(.3,.62,ns(vec2(a.x*.3,a.y*1.1)+t*.2)+.1)*(1.-wash*smoothstep(13.,6.,length(q-heli.xz)));}
c=mix(c,mix(cD*.38,cM*.62,smoothstep(.4,1.15,k)),fld.x>.5?.35:.82);
#endif
#if WC
c=mix(c,mix(cD*.45,cM*.7,smoothstep(.45,1.2,k)),WE==1?.3:.7);
#endif
#if WD
{/* light comes through a crest where it is thin and the light is behind it, and the faces carry the sky */
float thin=smoothstep(.55,1.25,h*.75+lit*.35)*(1.-ruff*.3),back=pow(max(dot(-v,normalize(vec3(sun.x,.12,sun.z))),0.),2.);vec3 deep=fld.x>.5?cD*.8:mix(cD*.62,cM*.9,smoothstep(.35,1.,k));
c=mix(c,deep,WE==1?.45:.85);c+=(fld.x>.5?vec3(.16,.11,.05):vec3(.02,.3,.26))*thin*(.35+1.1*back)*(1.-.88*nt);
if(wlL>.5||WE==0){vec3 rf=reflect(-v,normalize(n+vec3(0.,.6,0.)*(1.-near)));float f5=.03+.97*pow(1.-max(dot(n,v),0.),5.);c=mix(c,wsky(rf,fog),min(.8,f5*1.25)*(1.-.4*fld.x)*mix(.3+.7*exp(-d*.016),.45*exp(-d*.02),fld.x));}}
#endif
float fr=`;
const FOAM = `
#if WB
fo=max(fo*.8,stk*.85);
#endif
/* what moves through the water, or stands in running water, leaves two lines of foam opening behind it and a churned track between them */
for(int i=0;i<${N};i++){vec4 A=wkA[i],B=wkB[i];if(B.z<=0.)break;vec2 r=q-A.xy;float a=dot(r,A.zw),s=abs(r.x*A.w-r.y*A.z);if(a<-B.x||a>B.y||s>B.x+a*.5+1.)continue;float am=max(a,0.),e=1.-am/B.y,wn=ns(q*1.7+t*.25),bk=ns(q*3.9-t*.35),arm=smoothstep(1.,.1,abs(s+(wn-.5)*(.25+am*.3)-B.x*.8-am*.36)/(.14+.12*B.x+am*.07))*smoothstep(-B.x,B.x*.4,a),ch=smoothstep(B.x*.95+am*.14,B.x*.1,s)*smoothstep(0.,B.x*.7,a);
fo=max(fo,B.z*e*max(arm*smoothstep(.5-.4*e,.78-.38*e,bk*.6+lc*.4)*.95,ch*smoothstep(.5,.7,lc*.6+bk*.3+.2*e*e)*.75));c+=sin((a+(wn-.5)*(2.+B.x*2.))*2.2/(.4+B.x*.5)-t*4.)*.045*e*e*B.z*smoothstep(B.x+am*.36,0.,s)*step(0.,a)*(1.-.8*nt);}
#if WD
{/* foam that has sunk a little: the same lace, paler, seen through the surface and slid by the angle it is seen at */
vec2 q2=q-v.xz/max(v.y,.35)*.35;float g2=fb(q2*.9-t*.2)*.6+ns(q2*3.3)*.4;float ring=smoothstep(-.1,.35,cr+ruff*.25-.05)*(1.-fo);c=mix(c,mix(cC,cF,.25),ring*smoothstep(.5,.64,g2)*.34*near*(1.-.6*fld.x)*(1.-.7*nt));}
#endif
#if WA
{float edge=smoothstep(.2,.24,fo)*(1.-smoothstep(.36,.4,fo));c=mix(c,cD*.55,edge*.75*mid);fo=smoothstep(.37,.41,fo)*.96;}
#endif
fo=clamp(fo,0.,1.);`;
// r, wk: how far from under the helicopter, and how hard it blows there
const WASH = `float r=length(q-heli.xz),wk=wash*smoothstep(26.,8.,r);if(wk>0.){vec2 dr=(q-heli.xz)/max(r,.01);float an=ns(dr*6.+t*.3)*.6+ns(dr*19.-t*.5)*.4,fl2=smoothstep(7.5,4.5,r+an*2.),run=ns(vec2(dot(dr,vec2(7.3,3.1))*4.+an*3.,r*.55-t*5.5)),p2=r*1.15-t*7.+an*2.2,rg=pow(.5+.5*sin(p2),5.)*smoothstep(4.,8.,r),rim=smoothstep(3.2,0.,abs(r-9.5-an*3.));
c=mix(c,mix(cM,cC,.25)*(.9-.3*fl2),wk*.45);c+=(rg-.25)*.1*wk*(1.-.75*nt);fo=mix(fo,fo*.25,fl2*wk);fo=max(fo,wk*max(rg*smoothstep(.35,.62,lc+.1)*.8,max(rim*smoothstep(.4,.6,lc*.6+run*.5)*.95,smoothstep(.62,.8,run)*.45*smoothstep(2.,6.,r))));}`;
const GLINT = `
#if WC
if(d<220.){/* every small facet of the water is a mirror turned its own way: the picture of a light is broken into flecks that come and go */
vec2 gq=q+wd*t*.6;vec3 f1=vec3(ns(gq*3.1+t*.7)-.5,0.,ns(gq*3.1+17.-t*.6)-.5)*1.1+vec3(ns(gq*9.3-t*1.3)-.5,0.,ns(gq*9.3+31.+t*1.1)-.5)*.9*near;vec3 gn=normalize(n+f1*(.45+.3*ruff)*(1.-.6*fld.x));
vec3 rs=reflect(-v,gn);float sg=pow(max(dot(rs,normalize(sun*vec3(1.,.62,1.))),0.),42.);c+=mix(vec3(1.,.93,.78)*.95,vec3(.5,.62,.8)*.5,nt)*smoothstep(.12,.5,sg)*(1.-fo*.7)*mix(.35,1.,mid);
if(sd.y<0.&&nt>.5){vec3 tl=sp-w;float ld=length(tl);tl/=ld;float ct=dot(-tl,normalize(sd)),g3=pow(max(dot(reflect(-v,normalize(n+f1*(1.1-.5*fld.x))),tl),0.),9.);float fk2=ns(gq*vec2(5.1,6.3)+t*.9)*.55+ns(gq*12.7-t*1.7)*.45*near+.2*(1.-near);c+=vec3(1.,.7,.28)*min(1.,pool*1.7)*smoothstep(.54,.68,fk2+g3*.25)*1.6*(1.-.55*fo);}
if(fk>.02){vec3 tf=fl+vec3(0.,1.2,0.)-w;float lf=length(tf);c+=vec3(1.,.34,.2)*fk*(.35+1.1*smoothstep(.45,.8,ns(gq*11.3+t)))*smoothstep(.1,.6,pow(max(dot(rs,tf/lf),0.),26.))*exp(-lf*.05)*.9;}
c+=flash*vec3(.8,.9,1.)*smoothstep(.1,.5,pow(max(dot(rs,normalize(vec3(.3,.3,-.8))),0.),14.))*.8;}
#endif
float fd=length(w-fl);`;
globalThis.WaterLook = { get want() { return want; }, level: 2,
  init(g) { Object.assign(this, g); Object.assign(g.sea.u, U); this.paint(); Look.button('Water', ALL, NAME, () => want, k => this.set(k)); },
  // another water, while playing. The card keeps a shader once built, so going back to one seen before is quick
  set(k) { if (k === want) return; want = k; this.sea.m.material.fragmentShader = this.dry; for (const v of U.wkB.value) v.z = 0; this.paint(); this.again(); },
  paint() { const g = this; let f = this.dry = g.sea.m.material.fragmentShader; g.sea.m.material.needsUpdate = true; if (!want) return; const put = (a, b) => { if (!f.includes(a)) throw new Error('water look: the sea shader has changed: ' + a.slice(0, 60)); f = f.replace(a, () => b); };
    if (want === 'a') { put('float fb(vec2 p){return ns(p)*.55+ns(p*2.1+3.)*.3+ns(p*4.3+7.)*.15;}', 'float fb(vec2 p){return ns(p*1.35)*.9+.05;}'); put('if(d<150.)dn=vec3(n0-fb((q+e.xy)*.7+t*.35),0.,n0-fb((q+e.yx)*.7+t*.35))*1.5;', ''); put('+ns(q*8.7-vec2(t*.3,t*.5))*.15*near+.075*(1.-near)', '+.075'); put('float ws=fb(', 'float ws=ns('); }
    put('vec2 chop(vec2 p', DEF() + PARS + 'vec2 chop(vec2 p'); put('float fr=', BASE); put('fo=clamp(fo,0.,1.);', FOAM); put('float fd=length(w-fl);', GLINT);
    const a = f.indexOf('float r=length(q-heli.xz)'), b = f.indexOf('float mr=length(q-mk.xy)'); if (a < 0 || b < a) throw new Error('water look: no rotor wash in the sea shader'); f = f.slice(0, a) + WASH + '\n' + f.slice(b);
    if (want !== 'a') put('*(1.-ra)*(1.-ra);}', '*(1.-ra)*(1.-ra)+smoothstep(.07,.0,rl)*step(ra,.16)*step(.4,hs(ri+cy*.731+2.))*1.4;}'); // where each drop lands a white speck stands up for a moment
    g.sea.m.material.fragmentShader = f; g.sea.m.material.needsUpdate = true; },
  // who leaves a wake: how fast each goes through the water round it, smoothed over about a second
  wakes() { const s = this.sim(), t = s.t, h = s.heli.pos, l = [], far = p => { let n = h.distanceToSquared(p); for (const m of s.swimmers) n = Math.min(n, m.f.c.distanceToSquared(p)); return n; };
    const put = (o, p, r, len, hold) => { const n = far(p); if (n > 22500) return; let q = seen.get(o); if (!q) seen.set(o, q = { x: p.x, z: p.z, t, u: 0, w: 0 }); const dt = t - q.t; if (dt > .015) { const S = s.sea.at(p.x, p.z, t, O), cx = s.town ? S.vx : s.sea.set ? s.sea.set.x : 0, cz = s.town ? S.vz : s.sea.set ? s.sea.set.z : 0, k = Math.min(1, dt * 1.6); if (dt < .5) { q.u += ((p.x - q.x) / dt - cx - q.u) * k; q.w += ((p.z - q.z) / dt - cz - q.w) * k; } q.x = p.x; q.z = p.z; q.t = t; } const v = Math.hypot(q.u, q.w); if (v > .3) l.push([n * (hold ? 2 : 1), p, -q.u / v, -q.w / v, r, len * Math.min(1.6, .5 + v * .5), Math.min(1, (v - .3) * 1.4)]); };
    for (const d of s.dolls) if (d.wet > .15 && d.state !== 'aboard') put(d, d.f.c, .42 * (d.S || 1), 6); for (const j of s.junk) if (!j.stowed && !j.on && j.pos.y > -40) put(j, j.pos, (j.r || .5), 5 + (j.r || .5) * 4); for (const d of s.decks) if (s.town && d.pos && !d.gone && !d.raft && d.hw) put(d, d.pos, Math.min(d.hw, d.half || d.hw) * .9, 16 + d.hw * 2.2, true); if (s.rib && s.rib.pos) put(s.rib, s.rib.pos, 1.1, 22);
    l.sort((a, b) => a[0] - b[0]); for (let i = 0; i < N; i++) { const w = l[i], B = U.wkB.value[i]; if (!w) { B.z = 0; continue; } U.wkA.value[i].set(w[1].x, w[1].z, w[2], w[3]); B.set(w[4], w[5], w[6], 0); } },
  // a slap of water up off anybody the sea runs into, and more torn off the crests
  spray() { const s = this.sim(), t = s.t, dt = Math.min(.05, t - (this.t || t)); this.t = t; if (dt <= 0 || !(want === 'e' || want === 'd') || s.staged) return; const P = this.puffs, W = s.wind, nt = this.night(); for (const d of s.dolls) { if (!(d.wet > .2) || d.state === 'aboard') continue; const c = d.f.c, S = s.sea.at(c.x, c.z, t, O), up = S.vy; if (Math.random() < dt * (1.5 + Math.max(0, up) * 5)) for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28; P.add(c.x + Math.cos(a) * .4, S.h + .08, c.z + Math.sin(a) * .4, Math.cos(a) * .8 + W.x * .1, 1 + Math.random() * 1.4, Math.sin(a) * .8 + W.z * .1, .025 + Math.random() * .03, .5 + Math.random() * .3, 0xf2fffb, { drop: true, drag: .4, grav: 9.8, op: .8 }); } }
    if (want === 'e' && !s.town) { const c = s.swimmer.f.c; for (let i = 0; i < 3; i++) if (Math.random() < dt * 26) { const g = Math.random() * 6.28, r = 4 + Math.random() * 34, x = c.x + Math.cos(g) * r, z = c.z + Math.sin(g) * r, y = s.sea.at(x, z, t, O).h; if (y > s.sea.amp * .28) for (let j = 0; j < 3; j++) P.add(x + Math.random() * 2, y + .1, z + Math.random() * 2, W.x * .8, .8 + Math.random(), W.z * .8, .35, .9 + Math.random() * .5, 0xe6f3f2, { grav: 1.8, grow: 3.2, op: nt ? .12 : .24, drag: 1.1 }); } } },
  before() { if (!want) return; this.level = ['low', 'medium', 'high'].indexOf(Device.level); U.wlL.value = want === 'e' ? this.level / 2 : 1; this.wakes(); this.spray(); } };
})();
