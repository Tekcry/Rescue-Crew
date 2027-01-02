// The rotor's wind on the water: drawing only, nothing here is read by a sim. (The water the hose throws about on the tanker's deck is wash.js.)
// What is drawn is what photographs of low hovers over sea and lakes show: under the rotor a dark, calm, pressed-down middle; from half a rotor out short steep ripples running outward in broken arcs, the nearest together and white-capped where
// the wind along the water is strongest, 1.5 to 1.8 rotor radii out (Ramasamy, J. American Helicopter Society 2017: it runs nearly twice as fast there as the air comes down, whatever the height, and lies within a tenth of a rotor width of the surface);
// beyond that white specks blown outward, dying by three to four radii. Fine mist goes out low over it. Lower than one rotor width the mist at the edge climbs, rolls over and is drawn back down through the rotor.
// Higher up each of these goes in turn: the rolling wall by 17 m, the white by 30, the ripples by 50. In forward flight the whole of it is left behind the helicopter and drawn out into a tail. On a flood all of it is brown.
// How: the ring is worked out in the water's own shader, only inside its reach. The mist is one draw of points that fly by a formula from the time alone, so the processor does nothing for them.
(function () {
const T = THREE, N = 12, R = 8.35, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ocean0 = Art.ocean, o1 = {};
const U = { dwA: { value: new T.Vector4(0, 0, 0, 1) }, dwB: { value: new T.Vector4() } }, M = { dwH: { value: new T.Vector4() }, dwV: { value: new T.Vector4() }, dwY: { value: new Float32Array(N) }, dwK: { value: new Float32Array(N) } };
let seaU = null, mist = null, simNow = null, due = 0, turn = 0;
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('downwash: the sea has changed: ' + a.slice(0, 60)); return s.replace(a, () => b); };

// ---- the water: dwG the lean of the ripples, dwC how calm the middle is, dwF how white ----
const RING = `uniform vec4 dwA,dwB;vec2 dwG=vec2(0.);float dwC=0.,dwF=0.;
float dwS(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
void dwAt(vec2 q,float t,float d){if(dwA.z<=0.||d>260.)return;vec2 p=q-dwA.xy,s=dwB.xy-dwA.xy;float u=clamp(dot(p,s)/max(dot(s,s),.01),0.,1.);p-=s*u;float l=length(p),r=l/dwA.w,a=dwA.z*(1.-.7*u*min(1.,dot(s,s)/100.));if(r>32.)return;vec2 e=p/max(l,.01);
float n1=ns(q*.31+vec2(t*.23,3.)),J=dwS(2.5,10.5,r)*(1.-dwS(13.,29.,r+(n1-.5)*10.))*a,c0=fract(t*.8),c1=fract(t*.8+.5),cw=abs(2.*c0-1.);dwC=(1.-dwS(4.,11.,r))*min(1.,a*1.3);
/* whatever lies on the water is carried outward, in two turns that fade into each other */bool low=dwB.z>.5;if(low){c0=.5;cw=1.;} /* there only the ripples run */ vec2 q0=q-e*(c0-.5)*3.2,q1=q-e*(c1-.5)*3.2+17.3;float n2=ns(q0*.95),pa=ns(q0*.24+5.);if(!low){n2=mix(n2,ns(q1*.95),cw);pa=mix(pa,ns(q1*.24+5.),cw);}pa=dwS(.3,.62,pa);
float n3=d<110.&&!low?ns(q*2.3+n1*3.):.5,near=1.-dwS(70.,170.,d),f1=r*5.3+n1*7.+n2*4.5+n3*1.6-t*10.,w1=.5+.5*sin(f1),am=J*(.3+.7*pa);float sl=cos(f1)*(.35+w1)*am*.5,f2=r*8.9-n1*5.+n2*4.-t*14.;sl+=cos(f2)*(J*.16+dwC*.05);
dwG=e*(sl*near-dwS(2.,8.,r)*(1.-dwS(8.,13.,r))*a*.1); /* the last of it: the dish */
float b=dwS(.3,.85,a);if(b>0.){float fine=1.-dwS(25.,70.,d),la=ns(q0*3.1);if(!low)la=mix(la,ns(q1*3.1),cw);la=la*.62+(d<70.?mix(.5,ns(q*9.3),fine):.5)*.38;
float cap=dwS(.74,1.08,w1*w1*w1*.42+la*.66+pa*.16)*dwS(5.,11.,r)*(1.-dwS(13.,22.,r)),sp=dwS(.52,.8,ns(e*19.+r*.11)*.2+n2*.24+la*.5+w1*.17)*dwS(8.,15.,r)*(1.-dwS(16.,29.,r+(n1-.5)*10.));dwF=min(1.,max(cap*(.45+.55*pa),sp*.75)*b);}}
`, FOAM = `vec3 dwFoam(vec3 c,vec3 light,float la,float mud){c*=1.-.28*dwC;return dwF<=0.?c:mix(c,mix(vec3(.80,.84,.85),vec3(.50,.42,.32),mud)*light*(.55+.7*la),dwF*mix(.7,.6,mud));}
`, OLD = 'float hw=wash*smoothstep(20.,5.,length(p.xz-heli.xz));vec2 hd=normalize(p.xz-heli.xz+.001);g+=hd*sin(length(p.xz-heli.xz)*3.-t*17.+lkN(p.xz)*3.)*.35*hw;', CT = 'c=ctFoam(c,E*.95+lkSunC*max(lkSunD.y,.3)*.8,la,mud);', NM = 'nm=normalize(nmV+vec3(-ct.x,0.,-ct.y)*.9);', FO = 'fo=clamp(fo,0.,1.);float lf2';
// done last, when the card is given the shader: js/look.js has put its own water in by then
Art.ocean = sea => { const s = ocean0(sea), m = s.m.material, was = m.onBeforeCompile; seaU = Object.assign(s.u, U); m.onBeforeCompile = function downwash(sh, r) { was.call(this, sh, r); let f = sh.fragmentShader; const lk = f.includes('vec3 lkWater('), only = lk ? 'if(lkOn<.5)' : '';
  f = put(f, lk ? 'vec3 lkWater(' : 'void main(){vec2 q=w.xz;', RING + FOAM + (lk ? 'vec3 lkWater(' : 'void main(){vec2 q=w.xz;')); f = put(f, NM, NM + `dwAt(q,t,distance(cameraPosition,w));${only}nm=normalize(nm+vec3(-dwG.x,0.,-dwG.y));`); f = put(f, FO, `${only}fo=max(fo,dwF*.8);` + FO);
  if (lk) { f = put(f, OLD, `if(wash>0.){${OLD}}g=g*(1.-.7*dwC)+dwG;`); f = put(f, CT, CT + 'c=dwFoam(c,E*.95+lkSunC*max(lkSunD.y,.3)*.8,la,mud);f=max(f,dwF);'); } sh.fragmentShader = f; }; return s; };

// ---- the mist ----
// Each point's way is a formula of the time: born on the ring, out along the water and up a little (a third are drops and fall back); near the water half of them go round the roll at the ring's edge instead: out, up, over and in to the rotor.
function build(k) { const low = globalThis.Device && Device.level === 'low', n = low ? 150 : globalThis.Device && Device.level === 'medium' ? 420 : 640, g = new T.BufferGeometry(), a = new Float32Array(n * 3), b = new Float32Array(n * 2); let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n * 3; i++) a[i] = rnd(); for (let i = 0; i < n; i++) { b[i * 2] = rnd(); b[i * 2 + 1] = (i + .5) / n; }
  g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('dk', new T.BufferAttribute(b, 2)); const u = { k, t: seaU.t, nt: Art.dark, pl: seaU.pl, dwN: { value: low ? 1.35 : 1 }, ...U, ...M, ...Art.beams };
  const p = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec2 dk;uniform float k,t,nt,dwN,dwY[${N}],dwK[${N}];uniform vec4 dwA,dwB,dwH,dwV,pl[6];varying vec4 v;varying vec2 w;${Art.BEAM}
float h1(float x){return fract(sin(x*12.9898+4.1)*4373.5453);}float sS(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
void main(){float L=mix(1.2,2.4,position.x),c=t/L+position.y*7.,f=fract(c),id=floor(c)+dk.x*91.,r1=h1(id),r2=h1(id+3.7),r3=h1(id+7.9),s=f*L,H=dwH.x,roll=1.-sS(8.,18.,H),an=r1*6.2832,r,y,al,z;
if(dk.y<.5*roll){float A=mix(2.,4.6,r2),B=(min(H,11.)+3.)*.5*mix(.3,.95,r3*r3),th=-1.75+4.1*f;r=13.5+r2*2.5+cos(th)*A;y=B*(1.+sin(th));z=mix(1.6,5.5,sqrt(f));al=.46*roll*sS(0.,.15,f)*(1.-sS(.5,1.,f))*(1.-.75*y/(H+3.));}
else if(dk.y<.78){r=mix(8.,14.,r2)+(8.+5.*r3)*(1.-exp(-1.1*s));y=.15+mix(.5,2.6,roll)*r3*sS(0.,1.,f);z=mix(1.,4.6,sqrt(f));al=.4*sS(0.,.12,f)*(1.-sS(.35,1.,f));}
else{float q=s*.55;r=mix(8.,13.,r2)+8.*q;y=.1+(1.5+2.5*r3)*q-3.6*q*q;z=.1+.1*r3;al=y>0.?.75*(1.-f):0.;}
vec2 e=vec2(cos(an),sin(an)),o=mix(dwA.xy,dwB.xy,r3*r3*.8);float i0=r1*${N}.,i1=floor(i0),j=i0-i1;int a=int(i1),b=a==${N - 1}?0:a+1;float Y=0.,K=0.;for(int i=0;i<${N};i++){if(i==a){Y+=dwY[i]*(1.-j);K+=dwK[i]*(1.-j);}if(i==b){Y+=dwY[i]*j;K+=dwK[i]*j;}}
vec3 p=vec3(0.,Y+y+z*.22,0.);p.xz=o+e*r*dwA.w+dwH.zw*s*(.12+.05*min(y,6.));vec4 m=viewMatrix*vec4(p,1.);float D=max(.5,-m.z);al*=dwH.y*(1.-K)*sS(3.,14.,D)*exp(-D*.006);
/* thinner in front of whoever is being picked up in the middle */vec3 C=(viewMatrix*vec4(dwA.x,Y+1.,dwA.y,1.)).xyz;float cl=length(C);C/=cl;float ag=dot(m.xyz,C);if(ag<cl)al*=mix(.35,1.,sS(1.5,6.,length(m.xyz-C*ag)));
vec3 col=mix(vec3(.97,1.,1.),vec3(.84,.80,.74),dwV.z)*(dwN>1.?.85:1.);if(nt>.5){float lp=0.;for(int i=0;i<6;i++){if(pl[i].w<=0.)continue;vec3 q=pl[i].xyz-p;lp+=pl[i].w*min(1.2,30./dot(q,q));}float bm=1.5*beam(p,0);col=col*(vec3(.6,.63,.68)+bm)+col*vec3(1.,.74,.42)*lp*.5;al*=mix(.65,1.,min(1.,bm+lp));}
v=vec4(col,min(al*(z<.3?1.:dwN),.8));w=vec2(r2,z<.3?0.:1.);if(al<.006){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}gl_PointSize=min(max(z*dwN*k/D,1.5),300.);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec4 v;varying vec2 w;uniform float nt;float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=gl_PointCoord-.5;float r=length(q);if(r>.5)discard;float m=1.,a=smoothstep(.5,.1,r);if(w.y>.5){m=n(q*5.+w.x*37.)*.5+n(q*12.+w.x*71.)*.5;a=(1.-smoothstep(.0,.5,r+(m-.5)*.16))*(.55+.9*m);}gl_FragColor=vec4(v.rgb*(.85+.25*m)*mix(1.,.5,nt),v.a*a);}` })); p.frustumCulled = false; p.renderOrder = 6; p.userData.n = n; return p; }

globalThis.Downwash = { off: false, U, get mist() { return mist; },
  // true while this draws the wash, and then the old one is left out. ab: how high it is over the water
  step(s, dt, puffs, scene) { const h = s.heli, ab = s.above ?? 99, A = U.dwA.value, B = U.dwB.value, sp = Math.hypot(h.v.x, h.v.z); if (this.off) { A.z = 0; if (mist) mist.visible = false; return false; }
    const lv = globalThis.Device && Device.level; B.z = lv === 'low' ? 1 : 0;
    if (!mist || mist.userData.lv !== lv) { if (mist) { mist.removeFromParent(); mist.geometry.dispose(); mist.material.dispose(); } mist = build(puffs.u.k); mist.visible = false; mist.userData.lv = lv; } if (mist.parent !== scene) scene.add(mist); // there from the start and hidden, so that the card builds it behind the curtain and not at the first low hover
    const a = s.parked ? 0 : s.rotor * Math.pow(clamp((50 - ab) / 43, 0, 1), 1.25) * clamp(1.5 - sp / 20, 0, 1); seaU.wash.value = 0; A.z = a < .01 ? 0 : a; if (!A.z) { if (mist) mist.visible = false; simNow = null; return true; }
    // the air takes this long to come down, and the helicopter and the wind have gone on meanwhile
    const late = Math.min(2, ab / 13), wx = clamp(s.wind.x * late * .12, -3, 3), wz = clamp(s.wind.z * late * .12, -3, 3), tx = h.pos.x - h.v.x * late * .7 + wx, tz = h.pos.z - h.v.z * late * .7 + wz; if (simNow !== s || Math.hypot(tx - A.x, tz - A.y) > 40) { simNow = s; A.x = B.x = tx; A.y = B.y = tz; due = 0; M.dwY.value.fill(h.pos.y - ab); }
    const k1 = 1 - Math.exp(-dt * 5), k2 = 1 - Math.exp(-dt * .9); A.x += (tx - A.x) * k1; A.y += (tz - A.y) * k1; B.x += (A.x - B.x) * k2; B.y += (A.y - B.y) * k2; const bl = Math.hypot(B.x - A.x, B.y - A.y); if (bl > 18) { B.x = A.x + (B.x - A.x) * 18 / bl; B.y = A.y + (B.y - A.y) * 18 / bl; } A.w = .92 + .3 * clamp(ab / 40, 0, 1);
    const w = clamp((a - .42) / .5, 0, 1); M.dwH.value.set(ab, w * w * (3 - 2 * w), s.wind.x, s.wind.z); M.dwV.value.z = s.town ? 1 : 0; if (w <= 0) { if (mist) mist.visible = false; return true; }
    mist.visible = true;
    // how high the water stands round the ring, a third of it each picture, and where a house is in the way
    turn = (turn + 1) % 3; for (let i = turn; i < N; i += 3) { const an = i / N * Math.PI * 2, y = s.sea.at(A.x + Math.cos(an) * 14, A.y + Math.sin(an) * 14, s.t, o1).h; M.dwY.value[i] += (y - M.dwY.value[i]) * Math.min(1, dt * 24); }
    if ((due -= dt) <= 0) { due = .25; const L = globalThis.Contact ? Contact.list : []; for (let i = 0; i < N; i++) { const an = i / N * Math.PI * 2; let n = 0; for (const r of [9, 13, 17]) { const x = A.x + Math.cos(an) * r, z = A.y + Math.sin(an) * r; if (L.some(e => { const dx = x - e.x, dz = z - e.z; return Math.abs(dx * e.c + dz * e.s) < e.a + .5 && Math.abs(dz * e.c - dx * e.s) < e.b + .5; })) n++; } M.dwK.value[i] = n / 3; } } return true; } };
})();
