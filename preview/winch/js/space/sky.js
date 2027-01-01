// Space as it is seen from the station: the Earth turning underneath, the edge of its air, the sun, the moon and the stars. Drawing only.
// One triangle covers the whole picture and every pixel looks out along its own line. Anything that would take many layers of noise is painted once, at the start, into four small textures:
//   tile  noise that repeats, for fine detail    land  a strip of the Earth under the orbit    deck  the weather over that strip, and its towns    band  the Milky Way
(function () {
const T = THREE, { V } = Art;
const DIP = .342, ORBIT = 900; // the Earth's edge stands 20 degrees below level, and the sun goes once round in this many seconds
const STRIP = .76; // how much of the Earth the strip is wide, as an angle at its middle: a little more than can ever be seen

// ---------- Painted once ----------
const PLAIN = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HASH = `vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}`;
const GRAD = HASH + `
float gn(vec3 p){vec3 i=floor(p),f=p-i,w=f*f*f*(f*(f*6.-15.)+10.);
#define G(o) dot(h3(i+o)*2.-1.,f-o)
return mix(mix(mix(G(vec3(0,0,0)),G(vec3(1,0,0)),w.x),mix(G(vec3(0,1,0)),G(vec3(1,1,0)),w.x),w.y),mix(mix(G(vec3(0,0,1)),G(vec3(1,0,1)),w.x),mix(G(vec3(0,1,1)),G(vec3(1,1,1)),w.x),w.y),w.z);}
float fb(vec3 p,int n){float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*gn(p);p=p.yzx*2.03+vec3(7.1,3.7,5.3);a*=.5;}return s;}
float rg(vec3 p,int n){float s=0.,a=.5,w=1.;for(int i=0;i<n;i++){float k=1.-abs(gn(p))*2.2;k=max(k,0.);k*=k*w;w=clamp(k*1.6,0.,1.);s+=a*k;p=p.yzx*2.07+vec3(3.1,8.7,1.3);a*=.5;}return s;}
vec2 wo(vec3 p){vec3 i=floor(p),f=p-i;float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 o=vec3(x,y,z),q=o+h3(i+o)-f;float e=dot(q,q);if(e<a){b=a;a=e;}else if(e<b)b=e;}return sqrt(vec2(a,b));}
vec3 at(vec2 u){float a=u.x*6.2831853,b=(u.y-.5)*${STRIP.toFixed(3)};return vec3(sin(b),cos(b)*cos(a),cos(b)*sin(a));}
const vec3 POLE=vec3(.47,.74,-.482);`; // where the Earth's north is, so that one trip round passes over both the tropics and the cold
// Noise that repeats at the edges. r: soft, g: heaped like cumulus, b: streaks, a: pin pricks of light
const TILE = HASH + `varying vec2 u;
vec2 gr(vec2 i,float n,float s){return h3(vec3(mod(i,n),s)).xy*2.-1.;}
float pn(vec2 p,float n,float s){vec2 i=floor(p),f=p-i,w=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(gr(i,n,s),f),dot(gr(i+vec2(1,0),n,s),f-vec2(1,0)),w.x),mix(dot(gr(i+vec2(0,1),n,s),f-vec2(0,1)),dot(gr(i+vec2(1,1),n,s),f-vec2(1,1)),w.x),w.y);}
float pf(vec2 p,float n,float s,int k){float v=0.,a=.5;for(int i=0;i<k;i++){v+=a*pn(p*n,n,s+float(i)*3.7);n*=2.;a*=.56;}return v;}
float pw(vec2 p,float n,float s){p*=n;vec2 i=floor(p),f=p-i;float a=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 o=vec2(x,y),q=o+h3(vec3(mod(i+o,n),s)).xy-f;a=min(a,dot(q,q));}return sqrt(a);}
void main(){vec2 w=vec2(pf(u,4.,51.,4),pf(u,4.,73.,4))*.06;float r=.5+pf(u,4.,1.,7)*.95,g=1.-(pw(u+w,9.,5.)*.55+pw(u+w,21.,8.)*.3+pw(u+w,47.,9.)*.2),b=.5+pf(u+w*2.,3.,21.,3)*.5+pf(u*vec2(1.,6.)+w,8.,31.,4)*.5;
float c=0.;for(int k=0;k<2;k++){float n=k<1?46.:97.;vec2 p=u*n,i=floor(p);vec3 h=h3(vec3(mod(i,n),40.+float(k)));float e=length(p-i-.25-.5*h.xy);c+=(1.-smoothstep(.1,.34,e))*h.z*h.z*h.z*(k<1?1.:.75);}
gl_FragColor=vec4(r,g,b,c);}`;
// The land. rgb: its colour, a: its height, the sea being anything under a half
const LAND = GRAD + `varying vec2 u;
void main(){vec3 r=at(u),q=r*2.05+vec3(4.3,1.7,9.2),w=vec3(fb(q*1.3+11.,4),fb(q*1.3+23.,4),fb(q*1.3+37.,4));
float h=fb(q+w*.9,3)*1.5+fb(r*7.+w*2.+3.,7)*.42+fb(r*2.9+60.,2)*.3,isle=rg(r*9.+w*3.+17.,4)*.16-.09;h=.505+h*.62+isle*smoothstep(.22,.0,abs(h));
float la=asin(clamp(dot(r,POLE),-1.,1.)),al=abs(la)+fb(r*6.+5.,4)*.22,wet=.5+fb(r*4.+w*1.6+80.,5)*1.5-.42*exp(-pow((al-.42)/.17,2.))+.25*exp(-pow(al/.2,2.)),mt=rg(r*11.+w*2.4+42.,7)*smoothstep(.53,.66,h)*smoothstep(-.08,.2,fb(r*2.6+130.,3))*1.25;
vec3 jungle=vec3(.09,.24,.08),wood=vec3(.15,.27,.1),grass=vec3(.4,.42,.18),sand=vec3(.78,.59,.34),red=vec3(.66,.38,.2),rock=vec3(.4,.32,.25),taiga=vec3(.13,.22,.15),snow=vec3(.9,.94,.98);
vec3 c=mix(mix(sand,red,smoothstep(-.1,.16,fb(r*8.+9.,5))),grass,smoothstep(.24,.42,wet));c=mix(c,mix(jungle,wood,smoothstep(.3,.5,al)),smoothstep(.4,.6,wet));c=mix(c,taiga,smoothstep(.72,.86,al));
c*=.82+.36*smoothstep(-.25,.25,fb(r*24.+2.,6));c=mix(c,c*vec3(.6,.68,.62),smoothstep(.06,.0,abs(fb(r*13.+w*3.+31.,5)))*.55*smoothstep(.3,.5,wet)); /* valleys, with greener or darker water along them */
c=mix(c,rock*(.7+.5*fb(r*40.,4)),smoothstep(.16,.5,mt)*.8);c=mix(c,snow,max(smoothstep(1.,1.1,al+(fb(r*30.,4))*.25),smoothstep(.44,.62,mt+max(0.,al-.5)*.3)));
c=mix(vec3(.8,.72,.5),c,.55+.45*smoothstep(.503,.516,h+.02*fb(r*30.+7.,4)));
gl_FragColor=vec4(c,clamp(h,0.,1.));}`;
// The weather. r: how much cloud, g: thin high cloud, b: thunder, a: towns and the roads between them, which only show at night
const DECK = GRAD + `varying vec2 u;uniform sampler2D land;
vec3 turn(vec3 r,vec3 c,float a){return r*cos(a)+cross(c,r)*sin(a)+c*dot(c,r)*(1.-cos(a));}
void main(){vec3 r0=at(u),r=r0;float eye=1.,arm=0.,storm=0.;
for(int i=0;i<15;i++){vec3 h=h3(vec3(float(i)*3.1+2.,7.3,1.9)),h2=h3(vec3(float(i)*5.7+1.,2.3,8.9));vec3 c=at(vec2((float(i)+.15+.7*h.x)/15.,.5+(h.y-.5)*.78));float la=dot(c,POLE),R=.075+.13*h.z*h.z,l=length(r0-c),s=la>0.?1.:-1.,k=exp(-l*l/(R*R));
r=turn(r,c,s*k*(2.2+2.6*h2.x));if(h2.y>.5){vec3 e=normalize(cross(c,POLE)),f=cross(c,e);float th=atan(dot(r0-c,f),dot(r0-c,e)),a=.5+.5*cos(th*(h2.z>.5?2.:3.)+s*5.2*log(l/R+.045)+fb(r0*22.,4)*2.6);float v=smoothstep(1.35,.12,l/R);arm=max(arm,v*(.34+.66*a*a)*(.75+.5*h2.x));eye=min(eye,smoothstep(.035,.1,l/R+(h2.x<.5?0.:.1)));storm=max(storm,v*a);}}
vec3 w=vec3(fb(r*3.+5.,4),fb(r*3.+15.,4),fb(r*3.+25.,4));float la=asin(clamp(dot(r0,POLE),-1.,1.)),ba=fb(r*2.6+w*1.3,3),d=.515+ba*1.05+fb(r*vec3(9.,7.,9.)+w*3.2,7)*.85;
float belt=exp(-pow((la-.06+w.x*.4)/.13,2.)),dry=exp(-pow((abs(la)-.42)/.16,2.));vec2 ce=wo(r0*58.+w*3.);float open=smoothstep(.1,.5,ce.y-ce.x);
d+=belt*.16-dry*.12;d+=(open-.5)*.13*smoothstep(.36,.5,d)*smoothstep(.62,.5,d)*smoothstep(-.05,.2,fb(r0*4.+33.,2)); /* where the deck is thin it breaks into cells */
d=mix(d,max(d*.55,.24+.62*arm+fb(r*16.+w*3.,6)*.55),smoothstep(.0,.35,arm));d*=mix(1.,.45,1.-eye);
float thin=smoothstep(.08,.42,fb(vec3(r.x*4.,r.y*11.,r.z*4.)+w*4.2+70.,6)+ba*.4+.1);storm=max(storm,belt*1.1)*smoothstep(.56,.74,d);
float h=texture2D(land,u).a,on=smoothstep(.506,.514,h),sea=1.-smoothstep(.51,.6,h),al=abs(la);vec3 lc=texture2D(land,u).rgb;float bare=smoothstep(.12,.42,lc.r-lc.b),live=(.5+.9*sea)*(1.-.75*bare)*smoothstep(1.02,.8,al)*smoothstep(-.2,.12,fb(r0*5.+90.,3)+.08);
vec2 a=wo(r0*26.+fb(r0*20.,3)*.8),b=wo(r0*74.+fb(r0*50.,3)*.8+9.);vec3 id=h3(floor(r0*26.));float web=smoothstep(.055,.0,a.y-a.x)*.75+smoothstep(.07,.0,b.y-b.x)*.4,town=exp(-a.x*a.x*30.)*(.6+1.*id.x)+exp(-b.x*b.x*26.)*.7;
gl_FragColor=vec4(clamp(d,0.,1.),thin,clamp(storm,0.,1.),clamp(on*live*(town+web),0.,1.));}`;
// The Milky Way, unrolled: x along it, y across. rgb: its glow with the dust in front of it, a: how thick the faint stars lie
const BAND = GRAD + `varying vec2 u;
void main(){float a=u.x*6.2831853,y=(u.y-.5)*1.3;vec3 r=vec3(cos(a)*cos(y),sin(y),sin(a)*cos(y)),w=vec3(fb(r*3.+1.,4),fb(r*3.+9.,4),fb(r*3.+19.,4));float core=exp(-(1.-cos(a))*1.15),y2=y+w.x*.09;
float wide=mix(.085,.17,core),g=exp(-y2*y2/(wide*wide)),bulge=exp(-(y2*y2*26.+(1.-cos(a))*2.*7.)),cl=fb(r*9.+w*2.4+40.,8);
float lane=smoothstep(-.16,.42,rg(vec3(r.x*4.,r.y*9.,r.z*4.)+w*2.2+5.,6)-.16+cl*.6+fb(r*30.+w*4.,5)*1.)*exp(-pow((y+w.y*.12+.012)/(wide*.62),2.)),wisp=smoothstep(.0,.35,fb(r*14.+w*5.+7.,6)+.05)*g;
float v=(g*(.5+1.5*cl+.2*core)+bulge*.3)*(1.-.84*lane)*(.72+1.5*max(-.3,fb(r*46.,5)+.2));v=max(v,0.);vec3 c=mix(vec3(.58,.68,.95),vec3(1.,.88,.74),clamp(bulge*.9+core*.35*g,0.,1.))*v;c=mix(c,c*vec3(1.05,.72,.55),lane*.5);
float neb=smoothstep(.2,.42,fb(r*5.+w*2.+61.,5)+.1*g)*exp(-y*y*26.),teal=smoothstep(.22,.46,fb(r*4.+w*2.6+97.,5))*exp(-y*y*9.);c+=vec3(.62,.13,.2)*neb*.34*(.4+wisp)+vec3(.05,.22,.3)*teal*.3;
c+=vec3(.05,.06,.1)*(.3+fb(r*2.4+w,4))*exp(-y*y*5.);c*=smoothstep(.5,.38,abs(u.y-.5));
gl_FragColor=vec4(clamp(c*.72,0.,1.),clamp(v*.8,0.,1.));}`;
const tex = { tile: { value: null }, land: { value: null }, deck: { value: null }, band: { value: null } }, rts = {}, mats = {}; let painted = null, heard = null;
function paint(R) {
  if (painted === R) return; painted = R; const shade = R.shade, late = shade ? shade.late : 0; /* shade: the game's watch on shaders the card has not finished (main.js). A picture painted with one of those is empty, and is painted again */ const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const was = R.getRenderTarget(), clear = R.autoClear, sh = R.shadowMap.needsUpdate, cam = new T.Camera(), one = (k, w, h, f, wt) => {
    const rt = rts[k] || (rts[k] = new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: wt, anisotropy: k === 'tile' ? 2 : 4 })), S = new T.Scene(), m = new T.Mesh(g, mats[k] || (mats[k] = new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { land: tex.land, Z: { value: 0 } }, vertexShader: PLAIN, fragmentShader: R.capabilities.isWebGL2 ? 'uniform int Z;' + f.replace(/i<n;/g, 'i<n+Z;') : f }))); /* Z is nought. With it in the count of every loop of noise the shader is built as written, loops and all; without it Windows unrolls every loop of every call and takes twenty seconds over each of these, with the whole game standing still */
    m.frustumCulled = false; S.add(m); R.setRenderTarget(rt); R.render(S, cam); tex[k].value = rt.texture; };
  R.autoClear = false; R.shadowMap.needsUpdate = false; one('tile', 512, 512, TILE, T.RepeatWrapping); one('land', 4096, 512, LAND, T.ClampToEdgeWrapping); one('deck', 4096, 512, DECK, T.ClampToEdgeWrapping); one('band', 2048, 512, BAND, T.ClampToEdgeWrapping); g.dispose(); R.setRenderTarget(was); R.autoClear = clear; R.shadowMap.needsUpdate = sh;
  if (shade && (shade.dry || shade.late !== late)) { painted = null; return; } for (const k in mats) { mats[k].dispose(); delete mats[k]; }
  if (heard !== R) { heard = R; R.domElement.addEventListener('webglcontextrestored', () => { painted = null; }); } // a tablet that was put away can lose its pictures: they are painted again
}

// ---------- Every frame ----------
const VERT = `uniform vec3 sun;uniform vec2 turn;uniform float lit;varying vec3 p;varying float ex;
void main(){vec2 n=position.xy;p=vec3((n.x+projectionMatrix[2][0])/projectionMatrix[0][0],(n.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.)*mat3(viewMatrix);p.xz=vec2(turn.x*p.x+turn.y*p.z,turn.x*p.z-turn.y*p.x); /* the station turns, so everything out there goes round it */
vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);f.xz=vec2(turn.x*f.x+turn.y*f.z,turn.x*f.z-turn.y*f.x);float w=atan(1./projectionMatrix[1][1]);ex=1.-lit*(.6+.25*smoothstep(cos(w*2.2),cos(w*.7),dot(f,sun))+.12*smoothstep(.35,-.3,f.y)); /* the eye closes against the sun and the bright Earth, and opens in the dark */
gl_Position=vec4(n,1.,1.);}`;
const FRAG = `uniform float t,lit,calm;uniform vec2 turn;uniform vec3 sun;uniform sampler2D tile,land,deck,band;varying vec3 p;varying float ex;const float C=1.0642;${HASH}
// Light scattered by the air along a line whose lowest point is h up, over ground where the sun stands mu high. Low light has come a long way through thick air and lost its blue: that is all a sunset is
vec3 air(float h,float mu){float m=mu+sqrt(h*2.)*.95+.02,dn=exp(-h*125.),lo=exp(-h*300.);vec3 T=exp(-(dn*.5+lo)/(.04+max(m,0.))*vec3(.013,.062,.17));return T*smoothstep(-.03,.07,m)*(vec3(.1,.33,.95)*dn*.6+vec3(.72,.8,.92)*lo*.6);}
vec3 stars(vec3 d,float N,float px,float many,float size,float seed){vec3 a=abs(d);float k=a.x>a.y?(a.x>a.z?0.:2.):(a.y>a.z?1.:2.);vec3 q=k<.5?d.xyz:k<1.5?d.yzx:d.zxy;float s=sign(q.x);vec2 f=q.yz/a[int(k)],i=floor(f*N);vec3 h=h3(vec3(i,k*7.+s*3.+seed));if(h.z>many)return vec3(0.);
vec2 g=(i+.22+.56*h.xy)/N;vec3 e=normalize(vec3(s,g)),c=h3(vec3(i+.5,seed+k-s*5.));float l=length((k<.5?e:k<1.5?e.zxy:e.yzx)-d),m=pow(c.x,5.),w=max(px*.62,size*(.45+m)),z=l/w;
return mix(mix(vec3(1.,.72,.5),vec3(1.,.96,.9),smoothstep(.0,.35,c.y)),vec3(.62,.77,1.),smoothstep(.5,.95,c.y))*(.16+.9*m+.2*c.z)*(exp(-z*z*1.4)+m*.09/(1.+z*z*.35));}
void main(){vec3 d=normalize(p);float b=-d.y*C,q=b*b-(C*C-1.),e=sqrt(max(0.,C*C-b*b)),px=length(fwidth(d))*.7,ns=max(0.,dot(d,sun)),grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
vec3 c=vec3(0.),n=d*(b-sqrt(max(q,0.)))+vec3(0.,C,0.);vec2 s=vec2(atan(n.z,n.y)+t*.0012+.35,asin(clamp(n.x,-1.,1.))),sc=s-vec2(t*.00007,0.); /* where on the strip this is, the cloud sliding slowly over the land */
bool hit=q>0.&&b>0.;const vec2 K=vec2(.15915494,${(1 / STRIP).toFixed(5)}),O=vec2(0.,.5);
if(hit){float mu=dot(n,sun),nv=max(0.,-dot(n,d)),day=smoothstep(-.09,.16,mu),dark=1.-smoothstep(-.16,.02,mu),veil=(1.-exp(-.05/(nv+.045)))/.6709;
vec4 k=texture2D(deck,sc*K+O),t1=texture2D(tile,sc*4.6),t2=texture2D(tile,vec2(sc.x*.8-sc.y*.6,sc.x*.6+sc.y*.8)*17.);float D=k.r+(t1.r-.5)*.24+(t1.g-.5)*.2+(t2.g-.52)*.19+(t2.r-.5)*.1+.12*smoothstep(.64,.86,t2.g+(t1.r-.5)*.9)*smoothstep(.37,.45,k.r)*smoothstep(.6,.5,k.r),cl=smoothstep(.565,.64,D),deep=smoothstep(.6,.86,D),thin=k.g*smoothstep(.2,.8,t1.r*.7+t2.g*.3)*.5;
if(mu>-.2){vec4 g=texture2D(land,s*K+O),tg=texture2D(tile,s*7.),t3=texture2D(tile,vec2(s.x*.6+s.y*.8,s.y*.6-s.x*.8)*29.);float h=g.a+(tg.r-.5)*.035+(t3.r-.5)*.012,on=smoothstep(.503,.506,h);
vec3 to=(sun-n*mu)/max(mu,.16);vec2 so=vec2(dot(to,vec3(0.,-s.x*0.,1.)),to.x)*.0021;float Ds=texture2D(deck,(sc+so)*K+O).r+(texture2D(tile,(sc+so)*4.6).r-.5)*.34+(t2.g-.52)*.1,sh=smoothstep(.55,.67,Ds),face=clamp(.5+(D-Ds)*3.2,0.,1.);
vec3 sea=mix(vec3(.012,.07,.2),vec3(.02,.17,.36),smoothstep(.34,.48,h));sea=mix(sea,vec3(.07,.46,.55),smoothstep(.475,.502,h));sea*=.8+.4*tg.r;sea+=vec3(.0,.02,.03)*(t3.r-.4);
vec3 w=mix(sea,g.rgb*(.72+.56*tg.r+.25*(t3.g-.5)),on);
float r=max(0.,dot(reflect(d,n),sun)),gl=pow(r,mix(24.,80.,tg.r))*.5+pow(r,260.)*(.8+.9*t3.r)+pow(r,1400.)*1.2;vec3 sl=mix(mix(vec3(.95,.3,.2),vec3(1.,.62,.34),smoothstep(-.06,.1,mu)),vec3(1.,.97,.93),smoothstep(.06,.34,mu));w+=vec3(1.,.93,.78)*gl*(1.-on)*(1.-thin);
w*=1.-.55*sh*(1.-cl);w=mix(w,vec3(.8,.87,.95),thin);vec3 top=mix(vec3(.42,.52,.68),vec3(1.),clamp(face*.6+deep*.3+(t2.g-.5)*.55+(t1.g-.5)*.5+.08,0.,1.));w=mix(w,top,cl*(.8+.2*deep));c=w*sl*day+w*vec3(.1,.17,.36)*smoothstep(-.2,.06,mu)*(1.-.8*smoothstep(.1,.4,mu));}
if(dark>.01){vec2 ls=s*K+O;float tw=texture2D(deck,ls).a,pt=texture2D(tile,s*52.).a,cov=max(cl*.93,thin*.5);c+=mix(vec3(.005,.011,.026)+vec3(.012,.014,.016)*tw,vec3(.05,.066,.1),max(cl*(.45+.55*deep)*(.6+.8*t2.g),thin*.35))*dark;
c+=mix(vec3(1.,.56,.2),vec3(1.,.9,.7),clamp(tw*pt*1.6,0.,1.))*(tw*(.3+4.6*pt)+tw*tw*.7)*(1.-cov)*dark;
if(k.b>.12){vec2 cp=sc*vec2(9.,9.),ci=floor(cp);vec3 lh=h3(vec3(ci,3.));float tt=t*.55+lh.x*7.,ti=floor(tt);vec3 fh=h3(vec3(ci,ti));if(fh.x>.55){float f=(tt-ti)*1.8,o=length(cp-ci-.3-.4*fh.yz)/.3;c+=vec3(.62,.72,1.)*k.b*(.25+cl)*(.3+1.1*t2.g)*pow(max(0.,1.-o*o),2.)*exp(-f*7.)*1.4*(.55+.45*sin(f*70.))*step(f,1.)*1.5*dark*calm;}}}
c=mix(c,vec3(0.),veil*.86)+air(0.,mu)*veil*(1.+2.2*pow(ns,8.));}
else{float h=e-1.,lim=b>0.?1.:0.,clear=b>0.?1.-exp(-max(h,0.)*150.):1.;
c=vec3(.0012,.0016,.0042);if(ex>.0){c+=stars(d,9.,px,.62,.0016,1.)*1.5*(.45+.55*ex)*clear;c+=stars(d,31.,px,.55,.0009,2.)*.8*(.2+.8*ex)*clear;
const mat3 G=mat3(-.474,.369,-.8,.62,.784,-.006,.625,-.499,-.6);vec3 g=d*G;if(abs(g.y)<.6){vec2 mu=vec2(atan(g.z,g.x)*.15915494+.5,asin(g.y)/1.3+.5);mu.x-=.5;vec4 m=textureLod(band,mu,max(0.,log2(px/.0031)));float x=ex*ex;c+=(m.rgb*m.rgb*.78+m.rgb*.15)*x*clear;c+=stars(d,95.,px,.12+m.a*.9,.0005,3.)*(.24+.4*m.a)*x*clear;}
else c+=stars(d,95.,px,.12,.0005,3.)*.24*ex*ex*clear;}
const vec3 M=vec3(.485,.37,-.792);float md=distance(d,M);if(md<.12){float a=smoothstep(.0275+px,.0275-px,md);vec3 mn=(d-M)/.0275;mn-=M*sqrt(max(0.,1.-dot(mn,mn)));vec3 L=normalize(sun-M*dot(sun,M)*1.-M*-.62);float li=smoothstep(-.02,.3,dot(mn,L)),mr=texture2D(tile,mn.xy*.22+.4).r;c=mix(c,vec3(.9,.9,.86)*(li*(.55+.8*mr)+.016),a)+vec3(.4,.46,.56)*exp(-md*55.)*.12*(1.-a);}
if(b>0.&&h<.09){vec3 P=d*b+vec3(0.,C,0.);float mu=dot(P,sun)/e,dk=1.-smoothstep(-.2,-.02,mu);c+=air(max(h,0.),mu)*(1.+2.2*pow(ns,8.));
c+=(vec3(.3,.62,.26)*exp(-pow((h-.0145)*520.,2.))*.13+vec3(.12,.3,.2)*exp(-abs(h-.012)*150.)*.07+vec3(.34,.09,.12)*exp(-pow((h-.036)*90.,2.))*.05)*dk;}}
// Curtains of light over the pole, on the night side only. Thin and pale, in stretches with dark between them, and now and then almost gone
float au=1.-smoothstep(-.42,-.3,sun.y),y=d.y+${DIP};if(au>0.&&y>-.13&&y<.15){float az=atan(d.x,-d.z)+.32,ed=smoothstep(1.,.3,abs(az));if(ed>0.)for(int i=0;i<3;i++){float fi=float(i),H=.026+.013*fi,b0=-.002-.026*fi*fi*.62;vec4 f=textureLod(tile,vec2(az*.17+fi*.37+t*.0011*(fi-.6),.13+fi*.31+t*.0007),1.);float f2=textureLod(tile,vec2(az*.62+fi*.2-t*.0016,.71+fi*.23),1.).r,k=(y-b0-(f.r-.5)*(.17+.1*fi)-(f2-.5)*.05)/H;if(k<-.12||k>4.)continue;
float gap=smoothstep(.4,.62,textureLod(tile,vec2(az*.21+t*.0021+fi*.41,.27+fi*.29-t*.0013),1.).r+.09*sin(t*.047+fi*2.1));if(gap<=0.)continue;
float ray=textureLod(tile,vec2(az*(3.1-.6*fi)+(f2-.5)*.5+t*.004,.2+fi*.3+t*.0012+k*.012),1.5).r,fold=smoothstep(.34,.74,textureLod(tile,vec2(az*.4-t*.0023+fi*.6,.45+fi*.17),1.).r),I=smoothstep(-.1,.08,k)*smoothstep(4.,2.,k)*exp(-max(k,0.)*mix(2.5,.85,smoothstep(.35,.7,ray)))*(.3+1.1*smoothstep(.3,.78,ray))*(.25+.9*fold);
c+=mix(vec3(.3,.78,.5),mix(vec3(.3,.56,.62),vec3(.56,.34,.78),smoothstep(.7,2.,k)),smoothstep(.25,1.2,k))*I*gap*ed*au*(.78-.12*fi);}}
// The sun: a small hard light, and what it does to a lens: a halo, a streak along the picture, and a flare as it breaks over the edge
{vec3 v=d-sun;v.xz=vec2(turn.x*v.x-turn.y*v.z,turn.x*v.z+turn.y*v.x);v=mat3(viewMatrix)*v;float l=length(d-sun),up=smoothstep(-.03,.03,sun.y+${DIP}),br=exp(-pow((sun.y+${DIP}-.012)*17.,2.));if(l<1.3&&up>0.){float core=hit?0.:min(1.,exp(-l*l*9000.)*1.5);vec3 w=mix(vec3(1.,.95,.86),vec3(1.,.66,.32),br*.6);
c+=up*(vec3(1.,.98,.94)*core*3.+w*(.0005/(l*l+.0005)*1.+.012/(l+.05)*(1.-l/1.3)*.5+exp(-abs(v.y)*330.)*exp(-abs(v.x)*mix(9.,4.,br))*(.3+.5*br)+exp(-abs(v.x)*420.)*exp(-abs(v.y)*16.)*.16+br*exp(-l*8.)*.2));}}
c=mix(c,.62+.38*(1.-exp(-(c-.62)/.38)),step(.62,c));c+=(grain-.5)/200.;gl_FragColor=vec4(c,1.);}`;
function sky() {
  const u = { t: { value: 0 }, sun: { value: V(0, 1, 0) }, lit: { value: 1 }, turn: { value: new T.Vector2(1, 0) }, calm: { value: matchMedia('(prefers-reduced-motion: reduce)').matches ? .25 : 1 }, ...tex }, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new T.Mesh(g, new T.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: u, vertexShader: VERT, fragmentShader: FRAG })); m.frustumCulled = false; m.renderOrder = -10; m.onBeforeRender = R => paint(R); return { m, u };
}
// ---------- What it does to everything else ----------
// The light of the sun at a moment of the orbit. up: how much of it is over the Earth's edge, low: how much it has reddened, earth: how brightly the ground below is lit
const wash = (o, a, b, k) => o.setRGB(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k), ease = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
function light(sun, o = {}) { const y = sun.y + DIP; o.up = Math.max(0, Math.min(1, y / .13 + .5)); o.low = 1 - ease(.0, .3, y); o.earth = ease(-.1, .75, sun.y); o.col = wash(o.col || new T.Color(), [1, .965, .9], [1, .36, .1], o.low); o.k = 3.05 * o.up * (1 - .42 * o.low) /* less of it as it reddens, or the colour would wash out */; return o; }
// Light for whatever is out in the open: a hard key from the sun, blue from the Earth on every underside, a last warm glow along the edge as the sun goes, and very little at night but the lamps. Give it the two lights and the direction of the sun
const L0 = {};
function shine(sunL, hemi, sun) { const l = light(sun, L0), dusk = l.low * ease(-.62, -.3, sun.y); sunL.color.copy(l.col); sunL.intensity = l.up > .01 ? l.k : 0; hemi.intensity = 1; wash(hemi.color, [.016, .024, .05], [.1, .12, .17], l.earth); wash(hemi.groundColor, [.02, .034, .07], [.42, .66, 1.02], l.earth); hemi.groundColor.r += .2 * dusk; hemi.groundColor.g += .075 * dusk; hemi.groundColor.b += .06 * dusk; return l; }
globalThis.SpaceSky = { sky, paint, tex, rts, light, shine, DIP, ORBIT };
})();
