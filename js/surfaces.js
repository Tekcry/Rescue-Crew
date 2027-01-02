// What things are made of, close up: corrugated iron, brick, weatherboard, timber, render, bark and ships' plate, with the flood's mud line, dirt, rust and peeling paint on them, and trees with real leaves.
// A PREVIEW: nothing here is used unless the address has ?surf=a to f (or globalThis.FID = 'a'). Looks only: no solid shape, roof edge or hand hold is touched.
//   a dirt    the mud line, silt, rain streaks and rust runs. No textures
//   b made of + what each thing is made of: one small repeating sheet for each, all in one stack
//   c worn    + ridges and joints that catch the light, rust, peeled paint
//   d lived in + add-on detail: window bars, curtains, vents, signs, meter boxes, bolts, flood rubbish on posts and poles
//   e trees   + trees that fork, with leaves in clumps and sky between
//   f rich    + iron that is really corrugated at its edges, lifted sheets, no black outline on buildings
(function () {
const T = THREE, want = () => { const q = globalThis.FID || (typeof location !== 'undefined' && new URLSearchParams(location.search).get('surf')) || (globalThis.Look ? 'f' : ''); return 'abcdef'.indexOf(String(q).toLowerCase() || '-') + 1; }, level = want(), PI = Math.PI;
const Surf = globalThis.Surf = { level, dress: r => r, stats: { tris: 0, mats: 0, tex: 0 } }; if (!level) return;
const KINDS = { none: 0, iron: 1, brick: 2, board: 3, render: 4, timber: 5, trim: 6, sheet: 7, bark: 8, glass: 9, hull: 10, junk: 11 }, N = 512;
// ---------- The sheets ----------
// Each is N x N and repeats. R: how light (128 = as painted). G: how much of the second colour shows (mortar, rust, bare wood). B: a slow change of tone from one brick or board to the next. A: height
const fr = v => v - Math.floor(v), h2 = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453), sm = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), step = (a, b, v) => sm(clamp((v - a) / (b - a)));
const noise = (u, v, nx, ny, s = 0) => { const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j), w = (a, b) => h2(((a % nx) + nx) % nx + s, ((b % ny) + ny) % ny + s * 1.7); return (w(i, j) * (1 - f) + w(i + 1, j) * f) * (1 - g) + (w(i, j + 1) * (1 - f) + w(i + 1, j + 1) * f) * g; };
const fbm = (u, v, nx, ny, s) => noise(u, v, nx, ny, s) * .5 + noise(u, v, nx * 2, ny * 2, s + 7) * .3 + noise(u, v, nx * 4, ny * 4, s + 13) * .2;
const DRAW = [
  // iron: 762 mm of cover, ten ribs, 3 m long. u runs across the ribs. A lap at one side, a row of screws every 900 mm
  (u, v) => { const r = u * 10, c = .5 + .5 * Math.cos(r * 2 * PI), lap = step(.02, .0, Math.min(u, 1 - u)), sy = Math.abs(fr(v * 3.33) - .5) * .9, sx = Math.abs(fr(r) - .0) , sd = Math.hypot((Math.min(sx, 1 - sx)) * .076, sy), screw = step(.011, .007, sd) * (Math.round(r) % 2 ? 0 : 1), b = fbm(u, v, 4, 6, 3), run = noise(u, v, 40, 2, 21); return [.5 + (c - .5) * .16 + (b - .5) * .14 - lap * .2 - screw * .15, clamp(step(.6, .82, b * .7 + run * .35) * .8 + lap * step(.35, .7, noise(u, v, 2, 14, 5)) + step(.03, .0, sd) * .55), run, .1 + c * .75 + screw * .15]; },
  // brick: stretcher bond, four bricks across and eight courses: 960 x 688 mm
  (u, v) => { const row = Math.floor(v * 8), x = u * 4 + (row % 2) * .5, i = Math.floor(x) % 4, fx = fr(x), fy = fr(v * 8), ex = Math.min(fx, 1 - fx) * 240, ey = Math.min(fy, 1 - fy) * 86, n = fbm(u, v, 24, 24, 4), e = Math.min(ex, ey) + (n - .5) * 3, m = step(7.5, 4, e), t = h2(i + 3, row + 9), pit = step(.66, .8, noise(u, v, 90, 64, 8)); return [.5 + (t - .5) * .3 + (n - .5) * .24 - pit * .1, m, t, (1 - m) * (.72 + n * .22 - pit * .2)]; },
  // weatherboard: six boards of 150 mm, 2.4 m long. Each leans out to its foot, and a shadow line sits under it
  (u, v) => { const y = v * 6, row = Math.floor(y), f = fr(y), join = Math.abs(u - h2(row, 5)) < .0016, g = noise(u, v, 6, 260, 2) * .6 + noise(u, v, 14, 120, 6) * .4, p = fbm(u, v, 9, 20, 30 + 1), peel = step(.60, .66, p * .8 + step(.3, 0, f) * .1 + g * .1), nail = step(.006, .004, Math.hypot(Math.abs(fr(u * 5) - .5) * .48, (f - .2) * .15)); return [.5 + (g - .5) * .14 - (f < .07 ? .30 : 0) - (join ? .22 : 0) - nail * .2 + (h2(row, 2) - .5) * .05, peel, h2(row, 8), clamp(.95 - f * .75 - (f < .05 ? .9 : 0) - peel * .12 + (g - .5) * .1 - (join ? .5 : 0))]; },
  // render and fibro: soft blotches, hair cracks, a few patches gone: 3 x 3 m
  (u, v) => { const b = fbm(u, v, 4, 4, 11), f = noise(u, v, 120, 120, 2), k = Math.abs(fbm(u, v, 5, 5, 17) - .5), crack = step(.007, .002, k) * step(.45, .6, noise(u, v, 3, 3, 9)), gone = step(.72, .745, fbm(u, v, 6, 6, 40)); return [.5 + (b - .5) * .26 + (f - .5) * .07 - crack * .22, clamp(gone + crack * .4), b, clamp(.7 + (f - .5) * .2 + (b - .5) * .2 - gone * .4 - crack * .5)]; },
  // timber: planks 140 mm wide with long grain, 2.4 x 1.12 m
  (u, v) => { const y = v * 8, row = Math.floor(y), f = fr(y), e = Math.min(f, 1 - f), g = noise(u + h2(row, 1), v, 4, 200, 3) * .55 + noise(u + h2(row, 1), v, 10, 90, 9) * .45, kn = Math.hypot((fr(u * 2 + h2(row, 4)) - .5) * 1.2, (f - .5) * .14) * 9, knot = step(.35, .15, kn); return [.5 + (g - .5) * .42 + (h2(row, 7) - .5) * .2 - knot * .25, step(.05, .02, e), h2(row, 3), clamp(.75 + (g - .5) * .5 - step(.05, .0, e) * .7)]; },
  // painted trim: brush marks, chips down to the wood: 1.5 m
  (u, v) => { const g = noise(u, v, 5, 110, 1), c = fbm(u, v, 30, 22, 50), ch = step(.70, .73, c); return [.5 + (g - .5) * .08 + (c - .5) * .1, ch, c, .7 - ch * .35 + (g - .5) * .1]; },
  // upright sheeting for sheds: the iron again, its ribs square, dents and rust at the foot of the sheet
  (u, v) => { const r = fr(u * 5), rib = step(.06, .13, r) * step(.5, .43, r), b = fbm(u, v, 5, 5, 61), run = noise(u, v, 46, 2, 23); return [.5 + (rib - .5) * .1 + (b - .5) * .16 - (Math.min(r, Math.abs(r - .55)) < .03 ? .12 : 0), clamp(step(.62, .85, b * .7 + run * .32)), run, clamp(.2 + rib * .6 + (b - .5) * .25)]; },
  // bark: smooth, with patches where a plate has come away
  (u, v) => { const b = fbm(u, v, 5, 3, 71), p = step(.5, .53, b), q = step(.62, .64, fbm(u, v, 7, 4, 83)), g = noise(u, v, 60, 8, 3); return [.5 + (p - .5) * .2 + (g - .5) * .14, q, p, .4 + p * .25 + q * .2 + (g - .5) * .1]; },
  // ship's plate: 6 x 3 m, two rows of plates with welds between, pushed in a little between the frames every 600 mm
  (u, v) => { const row = Math.floor(v * 2), x = fr(u * 2 + row * .37), f = fr(v * 2), we = Math.min(Math.min(x, 1 - x) * 3, Math.min(f, 1 - f) * 1.5), weld = step(.03, .012, we), fm = .5 + .5 * Math.cos(u * 10 * 2 * PI), b = fbm(u, v, 5, 4, 91), run = noise(u, v, 70, 2, 27), fine = noise(u, v, 150, 90, 5); return [.5 + (b - .5) * .2 + (fine - .5) * .06 + weld * .08, clamp(step(.64, .84, b * .62 + run * .42) + weld * step(.5, .75, noise(u, v, 30, 18, 15)) * .8), run, clamp(.35 + fm * .35 + weld * .35 + (b - .5) * .1)]; },
  // dirt, for all of them: R big blotches, G runs down a wall, B patches of rust, A fine specks
  (u, v) => [fbm(u, v, 3, 3, 101), noise(u, v, 48, 2, 111) * .6 + noise(u, v, 110, 4, 121) * .4, fbm(u, v, 7, 7, 131), noise(u, v, 128, 128, 141)]
], DIRT = DRAW.length - 1;
function stack() { const n = DRAW.length, a = new Uint8Array(N * N * 4 * n); DRAW.forEach((f, k) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = f((i + .5) / N, (j + .5) / N), o = (k * N * N + j * N + i) * 4; for (let q = 0; q < 4; q++) a[o + q] = clamp(c[q]) * 255; } });
  const t = new T.DataArrayTexture(a, N, N, n); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; Surf.stats.tex = Math.round(N * N * 4 * n * 4 / 3 / 1048576 * 10) / 10; return t; }
const U = { sfT: { value: level > 1 ? stack() : null }, sfMud: { value: 1 }, sfTime: { value: 0 }, sfWind: { value: new T.Vector3(1, 0, .9) } };
// metres to one repeat of each sheet, across and up, and the colour that shows through it
const SIZE = ['1.,1.', '.762,3.', '.96,.688', '2.4,.9', '3.,3.', '2.4,1.12', '1.5,1.5', '1.,3.', '1.2,2.2', '1.,1.', '6.,3.'], LAYER = [5, 0, 1, 2, 3, 4, 5, 6, 7, 5, 8], SECOND = ['.25,.2,.15', '.30,.105,.035', '.42,.37,.30', '.29,.235,.175', '.40,.33,.25', '.05,.035,.025', '.30,.24,.18', '.28,.10,.035', '.52,.33,.22', '.1,.1,.1', '.30,.10,.03'], SHOW = ['0.', '.9', '.9', '.85', '.55', '.8', '.7', '.8', '.6', '0.', '.9'], BUMP = ['0.', '.016', '.008', '.014', '.004', '.006', '.002', '.02', '.01', '0.', '.02'];
const pick = (l, type) => `${type}(` + `${l[l.length - 1].includes(',') ? l[0] : l[0]})`, table = (name, l, type) => `${type} ${name}(int k){${l.map((v, i) => `if(k==${i})return ${type === 'float' ? v : `${type}(${v})`};`).join('')}return ${type === 'float' ? '0.' : `${type}(1.)`};}`; void pick;
const HEAD = `varying vec3 vSfP,vSfN;varying float vSfK,vSfD;uniform float sfMud;
float sfH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float sfNo(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sfH(i),sfH(i+vec2(1,0)),f.x),mix(sfH(i+vec2(0,1)),sfH(i+vec2(1,1)),f.x),f.y);}
#if SURF>1
precision highp sampler2DArray;uniform sampler2DArray sfT;
${table('sfSize', SIZE, 'vec2')}
${table('sfLay', LAYER.map(v => v + '.'), 'float')}
${table('sfSec', SECOND, 'vec3')}
${table('sfShow', SHOW, 'float')}
${table('sfBump', BUMP, 'float')}
#endif
int sfK;vec2 sfUV;vec2 sfM;float sfUp;
`;
const COLOUR = `
sfK=int(floor(vSfK+.5));vec3 sfA=abs(normalize(vSfN));sfUp=normalize(vSfN).y;
// laid on from the side each face looks to. On a roof the ribs run down the slope, whichever way that is
if(sfA.y>.5)sfM=sfA.x>=sfA.z?vSfP.zx:vSfP.xz;else sfM=sfA.x>sfA.z?vSfP.zy:vSfP.xy;
if(sfK==10)sfM=vec2(vSfP.z,atan(vSfP.x,-(vSfP.y+.25))*1.7)*2.2;
if(sfK==1&&sfA.y>.5){float sl=max(sfA.y,.5);sfM.y/=sl;}
float sfWall=1.-smoothstep(.35,.7,sfA.y),sfWy=vSeaW.y;vec2 sfWh=vec2(vSeaW.x+vSeaW.z*.83,vSeaW.y);
#if SURF>1
if(sfK>0&&sfK!=9&&sfK!=11){vec2 sz=sfSize(sfK);if(sfK==5&&sfA.y<.5&&vSfD>.5)sfM=sfM.yx;sfUV=sfM/sz;vec4 sf=texture(sfT,vec3(sfUV,sfLay(sfK)));vec4 sg=texture(sfT,vec3(sfM/vec2(7.3,5.1)+vSfD*.37,${DIRT}.));
float br=sf.r*2.;
#if SURF>2
br=mix(1.,br,1.25);
#endif
diffuseColor.rgb*=br;diffuseColor.rgb*=1.+(sf.b-.5)*(sfK==2?.55:.12)*vec3(1.,.8,.7);
#if SURF>2
float worn=sfK==1||sfK==7||sfK==10?smoothstep(.40,.62,sg.b+sg.r*.25-.1):smoothstep(.3,.62,sg.r);worn=max(worn,sfK==2||sfK==5?1.:.12);
#else
float worn=sfK==2||sfK==5?1.:.22;
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,sfSec(sfK)*(.75+.5*sf.r),sf.g*sfShow(sfK)*worn);
#if SURF>2
if(sfK==1||sfK==7){float ru=smoothstep(.56,.68,sg.b+(sf.b-.5)*.3+(sg.a-.5)*.16+(sg.g-.5)*.2);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.34,.13,.05),vec3(.20,.07,.03),sg.a)*(.7+sf.r*.6),ru*.8);}
#endif
}
#endif
// the flood: silt up to where it has been, a dark line at the top of it, and on timber and brick the wet climbing a little higher
if(sfK!=9&&sfK!=11&&sfK!=10){float n1=sfNo(sfWh*vec2(1.3,.6)),n2=sfNo(sfWh*vec2(7.,3.)),n3=sfNo(sfWh*vec2(26.,1.2)),top=sfMud+(n1-.5)*.16+(n2-.5)*.05,dn=top+seaLv-sfWy;vec3 mud=vec3(.235,.155,.085)*(.8+.45*n2);
float in_=smoothstep(-.015,.03,dn),line=smoothstep(.11,.0,abs(dn-.05));float amt=in_*(.58+.25*n1)*(.72+.4*n3);diffuseColor.rgb=mix(diffuseColor.rgb,mud*1.15,clamp(amt,0.,.9)*(sfWall*.35+.65));diffuseColor.rgb=mix(diffuseColor.rgb,mud*.45,line*.6*sfWall);
float wick=smoothstep(-.55,-.0,dn)*(1.-in_)*sfWall;diffuseColor.rgb*=1.-wick*.28*(.6+.6*n3);
// rain runs: from the eaves down a wall, and down a roof
float ru=smoothstep(.55,.9,sfNo(vec2((sfM.x)*9.,sfWy*.35)))*smoothstep(.35,.8,sfNo(vec2(sfM.x*1.7,3.)));diffuseColor.rgb*=1.-ru*.42*sfWall;
if(sfK==1||sfK==7||sfK==6||sfK==4||sfK==10){float rs=smoothstep(.62,.92,sfNo(vec2(sfM.x*6.,sfM.y*.3+7.)))*smoothstep(.45,.75,sfNo(sfM*vec2(.5,.35)+3.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.12,.045),rs*(sfK==6?.35:.62));}
float bl=sfNo(sfWh*.37+sfM*.21);diffuseColor.rgb*=.86+.28*bl;
if(sfUp>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.115,.06),smoothstep(.62,.9,sfNo(sfM*.8+9.))*.3);}
// a ship: rust weeping down from the welds and the rail, scrapes along the side, slime under the waterline
if(sfK==10){float a=sfNo(vec2(sfM.x*7.,sfM.y*.5)),b=sfNo(vec2(sfM.x*.9,2.)),c=sfNo(vec2(sfM.x*.45,sfM.y*9.)),d=sfNo(sfM*1.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.10,.035),smoothstep(.56,.86,a)*smoothstep(.35,.7,b)*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.48,.45),smoothstep(.80,.88,c)*smoothstep(.5,.7,sfNo(sfM*.6+5.))*.6);diffuseColor.rgb*=.8+.4*d;}
#if SURF>3
if(sfK==9){float g=sfNo(vec2(vSeaW.x+vSeaW.z,vSeaW.y*.7)*.9);diffuseColor.rgb=mix(vec3(.035,.05,.06),diffuseColor.rgb*1.15,smoothstep(.3,.75,g+(vSeaW.y-seaLv)*.06));}
#endif
`;
const NORMAL = `
#if SURF>2
if(sfK>0&&sfK!=9&&sfK!=11){float la=sfLay(sfK),am=sfBump(sfK);vec2 dx=dFdx(sfUV),dy=dFdy(sfUV);float h0=texture(sfT,vec3(sfUV,la)).a,hx=texture(sfT,vec3(sfUV+dx,la)).a-h0,hy=texture(sfT,vec3(sfUV+dy,la)).a-h0;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float de=dot(px,r1);float fa=smoothstep(.045,.008,max(length(dx),length(dy)));
vec3 gr=sign(de)*(hx*r1+hy*r2)*am*1.6*fa;vec3 nn=abs(de)*normal-gr;if(dot(nn,nn)>1e-20&&abs(de)>1e-9)normal=normalize(nn);}
#endif
`;
// The wind in a tree: nothing below the fork moves (people hold on there), then more the higher and the further out. Every limb leans and sways in its own time
const BEND = `uniform vec3 sfWind;uniform float seaT;vec3 sfBend(vec3 p){vec3 w=vec3(sfWind.x,0.,sfWind.y)*mat3(modelMatrix);float h=max(0.,p.y+1.25),r=length(p.xz),k=h*h*.03+h*r*.035,g=.6+.4*sin(seaT*.9+modelMatrix[3].x*.13)+.25*sin(seaT*2.3+p.x*1.3+p.z*.9);return (w*g-vec3(0.,.18*r*.3,0.))*k*sfWind.z;}
`;
function patch(sh) { Art.wetPatch(sh); Object.assign(sh.uniforms, U);
  sh.vertexShader = BEND + 'attribute vec2 sfA;varying vec3 vSfP,vSfN;varying float vSfK,vSfD;uniform float seaLv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSfP=position;vSfN=normal;vSfK=sfA.x;vSfD=sfA.y;if(sfA.x>7.5&&sfA.x<8.5)transformed+=sfBend(position);if(sfA.x>10.5)transformed.y+=seaLv;');
  sh.fragmentShader = HEAD + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOUR).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + NORMAL); shine(sh, 'ro=sfK==9?.14:sfK==1||sfK==7?.5:sfK==10?.55:sfK==11?1.:lkRough;if(sfK==11||sfK==8)wet*=.3;'); }
const mat = Surf.mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: Art.steps }); mat.defines = { ...(mat.defines || {}), SURF: level }; mat.onBeforeCompile = patch; mat.customProgramCacheKey = () => 'surf' + level;
// ---------- Add-on detail (d and up): thin things on walls and posts. Nothing stands out more than a hand's width, and nothing is put on a roof, a pipe or a rail
const box = (w, h, e) => new T.BoxGeometry(w, h, e);
const put = (g, geo, c, x, y, z, rot) => { const m = Art.mesh(geo, c, { line: false, at: [x, y, z], ...(rot ? { rot } : {}) }); g.add(m); return m; };
// flood rubbish: grass, twigs and a bit of rag caught round a post, at the height the water stands. R: how thick the post is
function caught(g, x, z, R, free, s, n = 22) { const C = [0x6f5a36, 0x8a7443, 0x54452c, 0x7d8a4a]; n = Math.round(n * 1.5); for (let i = 0; i < n; i++) { const a = h2(i, s) * 6.28, l = .2 + h2(s, i) * .42, band = h2(i + 3, s), y = .3 + band * .32 - free, hang = i % 4, r = R + .015 + h2(i, s + 8) * .05, c = C[Math.floor(h2(i, s + 2) * 4)]; hang ? put(g, box(.03 * h2(i, 9) + .012, l, .01), c, x + Math.cos(a) * r, y - l * .42, z + Math.sin(a) * r, [h2(i, 1) * .24 - .12, a, h2(i, 2) * .3 - .15]) : put(g, box(R * 2 + l * .55, .022, .022), c, x + Math.cos(a) * r, y, z + Math.sin(a) * r, [0, -a + PI / 2, h2(i, 6) * .6 - .3]); } }
Surf.win = level > 3 ? (add, d, side, u, y, w, h) => { const ax = Math.abs(side) === 1, k = Math.sign(side), W = ax ? d.hw - d.wall : d.half - d.wall, lay = (ww, hh, c, du, dy, o, t = .03) => add(box(ax ? t : ww, hh, ax ? ww : t), c, ax ? k * (W + o) : u + du, y + dy, ax ? u + du : k * (W + o), { line: false }), s = h2(u * 3.1 + side, y + d.pos.z), q = h2(d.pos.x + u, side * 7);
  lay(.045, h, 0xf4f2ea, 0, 0, .1); lay(w, .045, 0xf4f2ea, 0, .05, .1); // glazing bars
  if (s > .8) for (let i = 0; i < 5; i++) lay(w + .3, h / 5 - .02, i % 2 ? 0x9a7c58 : 0x8d7150, (h2(i, u) - .5) * .12, (i + .5) / 5 * h - h / 2, .135, .03); // boarded up for the cyclone
  else if (s > .55) { const c = [0xd8cdb5, 0xb9a98f, 0x8fa3a0][Math.floor(q * 3)]; for (const e of [-1, 1]) for (let i = 0; i < 3; i++) lay(w * .09, h * .96, new T.Color(c).multiplyScalar(1 - i * .12).getHex(), e * (w * .45 - i * w * .09), 0, .084, .01); } // curtains
  else if (s > .35) for (const e of [-1, 1]) { const m = lay(.05, Math.hypot(w, h) * .96, 0xe6dfc8, 0, 0, .094, .012); m.rotation[ax ? 'x' : 'z'] = e * Math.atan2(w, h); } // taped
  else if (s > .2) for (let i = 0; i < 7; i++) lay(w * .96, .03, 0xe9e6da, 0, h / 2 - .08 - i * .09, .085, .012); } : null; // a blind half down
let SIGNS; const ADS = ['TEA ROOMS', 'SADDLER', 'IRONMONGER', 'GENERAL STORE', 'FLOUR & FEED', 'COLD DRINKS'];
function signs() { if (SIGNS) return SIGNS; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  ADS.forEach((n, i) => { const X = (i % 2) * 512, Y = Math.floor(i / 2) * 128; x.fillStyle = ['#e6d9b4', '#2d4a52', '#7a2e26', '#e6d9b4', '#31513f', '#a8402f'][i]; x.fillRect(X + 6, Y + 6, 500, 116); x.strokeStyle = x.fillStyle = ['#7a2e26', '#e6d9b4', '#f0dfb0', '#2d4a52', '#f0dfb0', '#f4ead0'][i]; x.lineWidth = 5; x.strokeRect(X + 16, Y + 16, 480, 96); x.font = 'bold 60px Georgia,serif'; x.fillText(n, X + 256, Y + 60, 440); x.font = '20px Georgia,serif'; x.fillText('ESTABLISHED 19' + (11 + i * 7), X + 256, Y + 98); });
  ['CLOSED', 'SANDBAGS', 'RAFFLE', 'RODEO', 'FISH', 'DANCE', 'SALE', 'LOST DOG'].forEach((n, i) => { const X = i * 128, Y = 384; x.fillStyle = ['#f6f0dc', '#f2c53a', '#f6f0dc', '#d0563a', '#9cc4c9', '#f6f0dc', '#c93a2c', '#f6f0dc'][i]; x.fillRect(X + 14, Y + 6, 100, 116); x.fillStyle = [0, 1, 2, 5, 7].includes(i) ? '#3a2a22' : '#fff6dc'; x.font = 'bold 24px Arial'; x.fillText(n, X + 64, Y + 30, 90); for (let k = 0; k < 4; k++) x.fillRect(X + 26, Y + 52 + k * 15, 76 - k * 9, 5); });
  const D = x.getImageData(0, 0, 1024, 512), a = D.data; for (let j = 0; j < 512; j++) for (let i = 0; i < 1024; i++) { const o = (j * 1024 + i) * 4, w = noise(i / 1024, j / 512, 40, 20, 5) * .6 + noise(i / 1024, j / 512, 160, 80, 9) * .4; if (j < 384 && w > .62) a[o + 3] = 0; else { const k = .8 + w * .35; a[o] *= k; a[o + 1] *= k; a[o + 2] *= k; } } x.putImageData(D, 0, 0); // painted walls wear away in flakes
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; Surf.stats.tex += 2.7; SIGNS = new T.MeshToonMaterial({ map: t, gradientMap: Art.steps, alphaTest: .4 }); return SIGNS; }
function plate(u0, v0, u1, v1, w, h) { const p = new T.PlaneGeometry(w, h), q = p.attributes.uv; for (let i = 0; i < 4; i++) q.setXY(i, q.getX(i) ? u1 : u0, q.getY(i) ? 1 - v0 : 1 - v1); return p; }
function details(g, d) { const s = Math.round(Math.abs(d.pos.x * 7 + d.pos.z * 3)), wall = d.wall || .1, free = d.free;
  if (d.type === 'pole') { caught(g, 0, 0, .17, free, s, 34); for (let i = 0; i < 3; i++) put(g, new T.CylinderGeometry(.172, .175, .05, 9), 0x9aa5ab, 0, .9 - i * .9 - 1.6, 0); put(g, box(.02, .22, .3), 0xf2c53a, .17, 2.6 - free + 1, 0); return; }
  if (d.type === 'bus' || d.type === 'tree') return;
  for (const b of d.solid) if (b.post) caught(g, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, .09, free, s + Math.round(b.z0 * 9), 12);
  if (d.type !== 'flat' && d.type !== 'house' || d.plan && d.plan.roof.shape === 'hip') return;
  for (const e of [-1, 1]) { const z = e * (d.half - wall + .03), lay = (w, h, c, x, y, t = .1, o = .03) => put(g, box(w, h, t), c, x, y, z + e * o), X = e * (d.hw * .55); if (d.type === 'flat') { lay(.4, .55, 0xb9c0c4, X, -1.7); lay(.34, .03, 0x59636e, X, -1.58, .11); lay(.035, 1.5, 0x8c8a84, X + .08, -.75, .04, .01); lay(.035, 1.4, 0x8c8a84, X - .1, -.8, .04, .01); for (let i = 0; i < 3; i++) { lay(.5, .26, 0x59636e, (i - 1) * d.hw * .5 - .4, -.55, .03, 0); for (let k = 0; k < 3; k++) lay(.46, .03, 0xaab4b8, (i - 1) * d.hw * .5 - .4, -.47 - k * .08, .05, 0); } } }
  const S = [], sign = (q, x, y, z, ry) => { q.rotateY(ry); q.translate(x, y, z); S.push(q); };
  if (d.type === 'flat' && (d.shop || d.door || d.shed)) { const front = d.pos.x < 0 ? 1 : -1; for (const e of [-1, 1]) { const i = (s + (e > 0 ? 1 : 0)) % 6, w = Math.min(6, d.hw * 1.15), h = w / 4; sign(plate((i % 2) / 2 + .005, Math.floor(i / 2) / 4 + .01, (i % 2) / 2 + .495, Math.floor(i / 2) / 4 + .24, w, h), -e * d.hw * .1, -.95 - h / 2, e * (d.half - wall + .075), e > 0 ? 0 : PI); }
    if (d.shop) for (let i = 0; i < 6; i++) { const k = (s + i * 3) % 8, z = (i - 2.5) / 3 * d.half * .85 + h2(i, s) * .3; sign(plate(k / 8 + .012, .76, k / 8 + .113, .99, .42, .5), front * (d.hw + .1), -2 - h2(s, i) * .25, z, front * PI / 2); } }
  if (S.length) { const P = [], Q = [], UV = [], I = []; for (const q of S) { const o = P.length / 3; P.push(...q.attributes.position.array); Q.push(...q.attributes.normal.array); UV.push(...q.attributes.uv.array); for (const i of q.index.array) I.push(o + i); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); q.setIndex(I); const m = new T.Mesh(q, signs()); m.receiveShadow = true; m.userData.keep = true; g.add(m); }
  if (level > 5) for (const l of d.plan ? d.plan.ledges : []) if (l.id !== 'floor') waves(g, l.ax, l.k, (l.ax ? d.hw : d.half) + l.deep, l.yOut - .02, l.a0, l.a1, l.id === 'awning' ? 0xaab4b8 : d.tile);
  if (level > 5 && d.pitch) for (const e of [-1, 1]) if (!(d.plan && d.plan.ledges.some(l => l.ax && l.k === e))) waves(g, true, e, d.hw + .35, -.35 * d.pitch + .1, -d.half - .35, d.half + .35, d.type === 'house' ? d.tile : 0xaab4b8); }
// The cut edge of corrugated iron, where the waves show
function waves(g, ax, k, W, y, a0, a1, c) { const n = Math.round((a1 - a0) / .0254), P = [], I = [], H = [.022, -.011, -.011]; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, h = y + H[i % 3]; for (const o of [-.05, .07]) P.push(ax ? k * (W + o) : a, h - o * .3, ax ? a : k * (W + o)); if (i < n) { const q = i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3, q, q + 2, q + 1, q + 2, q + 3, q + 1); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); q.setIndex(I); put(g, q, c, 0, 0, 0); }
// ---------- Trees (e and up) ----------
// Three sorts: a river red gum (pale patched trunk, heavy limbs held wide, thin leaves that hang), a jacaranda (a vase of limbs under a wide flat top, violet), and a brush box, the street tree (a dense dome of broad dark leaves)
let LEAVES; function leafSheet() { if (LEAVES) return LEAVES; const c = document.createElement('canvas'), N = 256; c.width = N * 3; c.height = N; const x = c.getContext('2d'); let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  const leaf = (X, Y, a, l, w, k) => { x.save(); x.translate(X, Y); x.rotate(a); const v = Math.round(255 * k); x.fillStyle = `rgb(${v},${v},${Math.round(v * .93)})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(w, l * .4, 0, l); x.quadraticCurveTo(-w, l * .4, 0, 0); x.fill(); x.restore(); };
  for (let s = 0; s < 3; s++) { const ox = s * N; x.save(); x.beginPath(); x.rect(ox + 2, 2, N - 4, N - 4); x.clip(); const n = [150, 46, 190][s]; for (let i = 0; i < n; i++) { const a = r() * 6.283, R = Math.sqrt(r()) * 88, X = ox + 128 + Math.cos(a) * R * 1.05, Y = 112 + Math.sin(a) * R * .8, k = .55 + .45 * (i / n);
      if (s === 0) leaf(X, Y, (r() - .5) * 1.1, 34 + r() * 22, 7, k); else if (s === 2) leaf(X, Y, a - 1.57 + (r() - .5), 24 + r() * 14, 13, k); else { const dir = (r() - .5) * 2.6; for (let j = 0; j < 9; j++) for (const e of [-1, 1]) leaf(X + Math.sin(-dir) * j * 6, Y + Math.cos(dir) * j * 6, dir + e * 1.15, 17 - Math.abs(j - 4) * 1.6, 5, k); } } x.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; Surf.stats.tex += 1; LEAVES = new T.MeshToonMaterial({ map: t, vertexColors: true, gradientMap: Art.steps, alphaTest: .42, side: T.DoubleSide, shadowSide: T.DoubleSide });
  LEAVES.onBeforeCompile = sh => { Art.wetPatch(sh); Object.assign(sh.uniforms, U); sh.vertexShader = BEND + 'attribute vec2 sfL;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=sfBend(position)+normal*(sin(seaT*7.+sfL.x*6.3)*.03+sin(seaT*12.7+sfL.x*17.)*.018)*sfL.y*sfWind.z;'); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(vNormal);'); shine(sh, MATT); }; LEAVES.customProgramCacheKey = () => 'leaf'; return LEAVES; }
function tree(r, d) { const i = +d.id.slice(4), sort = i % 5 === 3 ? 1 : i % 5 === 1 ? 2 : 0, H = d.free + 2, g = new T.Group(), V = (x, y, z) => new T.Vector3(x, y, z); let q = 31 + i * 77; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 5; k++) rnd();
  const bark = [0xd6cab4, 0x8a7358, 0x8a7358][sort], P = [], Q = [], C = [], I = [], A = [], col = new T.Color(bark), tips = [];
  // a limb: a bent tube that narrows, its foot sunk in the one it grows from
  const limb = (pts, r0, r1, n = 7) => { const c = new T.CatmullRomCurve3(pts), m = Math.max(2, pts.length * 2), F = c.computeFrenetFrames(m), o = P.length / 3; for (let a = 0; a <= m; a++) { const p = c.getPointAt(a / m), rr = r0 + (r1 - r0) * Math.pow(a / m, .8); for (let b = 0; b <= n; b++) { const t = b / n * 2 * PI, nx = Math.cos(t), ny = Math.sin(t), v = F.normals[a].clone().multiplyScalar(nx).addScaledVector(F.binormals[a], ny); P.push(p.x + v.x * rr, p.y + v.y * rr, p.z + v.z * rr); Q.push(v.x, v.y, v.z); const s = .8 + .2 * Math.min(1, Math.max(0, v.y + .7)); C.push(col.r * s, col.g * s, col.b * s); A.push(KINDS.bark, 0); if (a < m && b < n) { const e = o + a * (n + 1) + b; I.push(e, e + 1, e + n + 1, e + 1, e + n + 2, e + n + 1); } } } };
  limb([V(0, -H, 0), V(0, -H * .5 - .5, 0), V(0, -1.6, 0), V(.02, -1.02, 0)], .34, .22, 9);
  const TOP = [1.75, 1.7, 2.05][sort], OUT = [1.95, 2.05, 1.75][sort];
  const grow = (p, dir, len, r0, gen) => { const e = p.clone().addScaledVector(dir, len), mid = p.clone().lerp(e, .55).add(V((rnd() - .5) * .22, (rnd() - .3) * .2, (rnd() - .5) * .22).multiplyScalar(len)); const R = Math.hypot(e.x, e.z); if (R > OUT) { e.x *= OUT / R; e.z *= OUT / R; } e.y = Math.min(e.y, TOP - (sort === 1 ? .12 : .32) * Math.pow(Math.hypot(e.x, e.z) / OUT, 2) * TOP); limb([p, mid, e], r0, r0 * .6, gen > 1 ? 4 : 6); if (gen >= 3) { tips.push(e); return; } if (gen === 2) tips.push(e.clone().lerp(mid, .3));
    const n = gen === 0 ? 3 : 2 + (rnd() > .6 ? 1 : 0), t0 = rnd() * 6.28; for (let k = 0; k < n; k++) { const a = t0 + k / n * 6.28, side = V(Math.cos(a), sort === 1 ? .15 : .25 * (rnd() - .2), Math.sin(a)), nd = dir.clone().multiplyScalar(.75).addScaledVector(side, .62).normalize(); grow(e, nd, len * (.62 + rnd() * .22), r0 * .6, gen + 1); } };
  const M = [4, 5, 5][sort], a0 = rnd() * 6.28; for (let k = 0; k < M; k++) { const a = a0 + (k + (rnd() - .5) * .4) / M * 6.28, lean = [.85, .62, .75][sort] + (rnd() - .5) * .25; grow(V(0, -1.2 + (k % 2) * .08, 0), V(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize(), [1.3, 1.45, 1.15][sort], .15, 0); }
  if (sort === 2) grow(V(0, -1.1, 0), V(.05, 1, 0), 1.3, .14, 0);
  for (const [x, z, y, n] of [[.45, .9, -1.74, 1.9], [-.8, -.3, -1.1, 1.5], [.5, -.75, -.5, 1.3]]) { const e = V(x * n, y + .26, z * n); limb([V(0, y, 0), V(x * n * .5, y + .1, z * n * .5), e], .1, .05, 6); tips.push(e); } // the three low branches stay where they were
  const B = new T.BufferGeometry(); B.setAttribute('position', new T.Float32BufferAttribute(P, 3)); B.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); B.setAttribute('color', new T.Float32BufferAttribute(C, 3)); B.setAttribute('sfA', new T.Float32BufferAttribute(A, 2)); B.setIndex(I); const bm = new T.Mesh(B, mat); bm.castShadow = bm.receiveShadow = true; g.add(bm);
  // leaves: clumps of cards on the branch ends, each lit as part of a round crown, darker low down and inside
  const p = [], nn = [], uv = [], cc = [], ix = [], sl = [], base = new T.Color([[0x8fa06a, 0x98a86f, 0x7f9660][i % 3], 0xa08ad0, 0x5d8044][sort]), c2 = new T.Color(), X = V(), Y = V(), N = V(), size = [.95, .9, .85][sort]; const E = new T.Euler();
  for (const t of tips) { const ph = rnd(), cards = sort === 2 ? 4 : 3, sh = Math.max(.66, Math.min(1, .62 + t.y * .17 + Math.hypot(t.x, t.z) * .1)); for (let k = 0; k < cards; k++) { E.set((rnd() - .5) * (sort === 0 ? .7 : 1.5), k / cards * PI + rnd() * .6, (rnd() - .5) * .6); const s = size * (.85 + rnd() * .4); X.set(1, 0, 0).applyEuler(E).multiplyScalar(s / 2); Y.set(0, 1, 0).applyEuler(E).multiplyScalar(s / 2 * .9); const o = p.length / 3, off = V((rnd() - .5) * .3, sort === 0 ? -.12 : .05, (rnd() - .5) * .3); c2.copy(base).multiplyScalar(sh * (.85 + rnd() * .3)); if (sort === 1 && rnd() > .72) c2.setHex(0x86a060).multiplyScalar(sh);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = t.clone().add(off).addScaledVector(X, a).addScaledVector(Y, b); p.push(v.x, v.y, v.z); N.copy(v).sub(V(0, .1, 0)).multiply(V(1, 1.5, 1)).normalize().add(V(0, .35, 0)).normalize(); nn.push(N.x, N.y, N.z); uv.push((sort + (a + 1) / 2) / 3, (b + 1) / 2); const u = b < 0 ? .78 : 1.06; cc.push(c2.r * u, c2.g * u, c2.b * u); sl.push(ph + k * .13, b < 0 ? 1.4 : .6); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
  const L = new T.BufferGeometry(); L.setAttribute('position', new T.Float32BufferAttribute(p, 3)); L.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); L.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); L.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); L.setAttribute('sfL', new T.Float32BufferAttribute(sl, 2)); L.setIndex(ix); const lm = new T.Mesh(L, leafSheet()); lm.castShadow = lm.receiveShadow = true; g.add(lm);
  const jk = new T.Group(); caught(jk, 0, 0, .33, d.free, i * 13 + 5, 40); Scenery.bake(jk); jk.traverse(m => { if (!m.isMesh) return; m.geometry.setAttribute('sfA', new T.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 2).map((_, k) => k % 2 ? 0 : KINDS.junk), 2)); m.material = mat; }); g.add(...jk.children); g.userData.sway = true; r.g = g; return r; }
// ---------- The valley's sides and the bush on them (c and up the ground, e and up the trees) ----------
// The ground: under the trees leaf litter and scrub, darker down the gullies, bare rock where it is steep, and grass in tufts on the cleared flats
Surf.land = level > 2 ? m => { const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.fragmentShader = `float lnH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float lnN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lnH(i),lnH(i+vec2(1,0)),f.x),mix(lnH(i+vec2(0,1)),lnH(i+vec2(1,1)),f.x),f.y);}
float lnF(vec2 p){return lnN(p)*.5+lnN(p*2.3+7.)*.3+lnN(p*5.1+3.)*.2;}
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{vec2 p=vSeaW.xz;vec3 fn=normalize(cross(dFdx(vSeaW),dFdy(vSeaW)));float st=1.-abs(fn.y),h=vSeaW.y,far=length(vViewPosition),fine=1.-smoothstep(60.,260.,far),n=lnF(p*.045),m=lnF(p*.21+h*.05),k=lnN(p*1.7);vec2 dn=normalize(fn.xz+1e-4);float gul=1.-abs(lnF(vec2(atan(p.y,p.x)*22.,h*.02))*2.-1.);
float bush=smoothstep(5.,24.,h+(n-.5)*16.);vec3 g0=diffuseColor.rgb,grass=g0*(.62+.5*m)*mix(1.,.7+.6*k,fine),scrub=mix(vec3(.050,.066,.030),vec3(.125,.125,.058),m)*(.75+.5*mix(.5,k,fine));scrub*=1.-.5*smoothstep(.72,.98,gul);
diffuseColor.rgb=mix(grass,scrub,bush*.92);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.17,.135)*(.6+.8*m),smoothstep(.34,.6,st+(n-.5)*.3)*smoothstep(.5,.72,m)*.8);
float mud=1.-smoothstep(.3,1.6,h-seaLv+(m-.5)*.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.105,.06)*(.7+.6*m),mud*.8);}`); shine(sh, MATT); }; m.customProgramCacheKey = () => 'land' + level; m.needsUpdate = true; } : null;
// A tree seen from the side, drawn leaf by leaf: a spreading gum and a tall one. Three cards through one another make a tree that has sky in it from every side, for 6 triangles
let GUMS; function gums(airy) { if (GUMS) return GUMS; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); let q = 99; const r = () => (q = q * 16807 % 2147483647) / 2147483647; x.lineCap = 'round';
  const line = (a, b, d, e, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + d) / 2 + (r() - .5) * 16, (b + e) / 2 + 8, d, e); x.stroke(); };
  for (const [ox, tall] of [[0, 0], [512, 1]]) { x.save(); x.beginPath(); x.rect(ox + 3, 3, 506, 509); x.clip(); const X = ox + 256, fork = tall ? 300 : 350, tips = []; line(X, 512, X + 4, fork, tall ? 21 : 26, '#b9ad96');
    for (let i = 0; i < (tall ? 9 : 8); i++) { const k = (i + .5) / (tall ? 9 : 8) * 2 - 1, ex = X + k * (tall ? 118 : 205) * (.8 + r() * .3), ey = tall ? 62 + r() * 215 + Math.abs(k) * 30 : 85 + k * k * 150 + r() * 55; line(X + 2, fork + 6 + r() * 30, ex, ey, 11, i % 2 ? '#a99d86' : '#c6baa2'); for (let j = 0; j < 4; j++) { const a = ex + (r() - .5) * 96, b = ey + (r() - .6) * 74; line(ex, ey, a, b, 4, '#9a8e78'); tips.push([a, b]); } }
    tips.sort((a, b) => b[1] - a[1]); for (const [a, b] of tips) { const R = 30 + r() * 20, lit = 1 - b / 512; for (let i = 0; i < 125; i++) { const an = r() * 6.283, d = Math.sqrt(r()), px = a + Math.cos(an) * d * R * 1.35, py = b + Math.sin(an) * d * R * .8, up = .5 - Math.sin(an) * d * .5, v = .42 + up * .4 + lit * .22 + (r() - .5) * .16; x.fillStyle = `rgb(${Math.round(112 * v)},${Math.round(126 * v)},${Math.round(74 * v)})`; x.beginPath(); x.ellipse(px, py, 3 + r() * 2.5, 8 + r() * 5, (r() - .5) * 1.3, 0, 7); x.fill(); } } x.restore(); }
  const D = x.getImageData(0, 0, 1024, 512), a = D.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 8) { a[i] = 62; a[i + 1] = 70; a[i + 2] = 42; a[i + 3] = 1; } x.putImageData(D, 0, 0); // what the edges blend with is leaf, not black
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; Surf.stats.tex += 2.7; const m = airy(new T.MeshToonMaterial({ map: tx, gradientMap: Art.steps, alphaTest: .3, side: T.DoubleSide })), was = m.onBeforeCompile; m.onBeforeCompile = (sh, R) => { was.call(m, sh, R); sh.uniforms.sfWind = U.sfWind; sh.vertexShader = 'uniform vec3 sfWind;uniform float seaT;\n' + sh.vertexShader.replace('#include <project_vertex>', `vec4 swI=vec4(0.,0.,0.,1.);
#ifdef USE_INSTANCING
swI=instanceMatrix*swI;transformed.xz+=(transpose(mat3(instanceMatrix))*vec3(sfWind.x,0.,sfWind.y)).xz*position.y*position.y*.006*sfWind.z*(.7+.5*sin(seaT*1.3+swI.x*.07+swI.z*.05)+.25*sin(seaT*3.1+swI.x));
#endif
#include <project_vertex>`); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(vNormal);'); shine(sh, MATT); }; m.customProgramCacheKey = () => 'gums';
  const shape = (u, w, h) => { const P = [], Q = [], UV = [], I = []; for (let k = 0; k < 3; k++) { const a = k * PI / 3, cx = Math.cos(a), cz = Math.sin(a), o = P.length / 3; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(cx * s * w, y * h - .2, cz * s * w); const n = new T.Vector3(cx * s * .6, .35 + y * .8, cz * s * .6).normalize(); Q.push(n.x, n.y, n.z); UV.push(u + (s + 1) / 4 * .99 + .002, y * .995 + .003); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); return g; };
  GUMS = { m, round: shape(0, 3.3, 6.2), tall: shape(.5, 2.7, 7.6) }; return GUMS; }
// More trees where there is bush already: three to five beside each one up on the slopes
Surf.bush = level > 4 ? { make: gums, more(trees, gh, free) { const out = []; for (const t of trees) { if (t[1] < 7 && Math.hypot(t[0], t[2]) < 330 || t[1] < 3) continue; const n = t[1] > 16 ? 6 : 3; for (let i = 0; i < n; i++) { const a = h2(t[0] + i * 3.1, t[2]) * 6.283, d = 3.5 + h2(t[2], t[0] + i * 7.7) * 12, x = t[0] + Math.cos(a) * d, z = t[2] + Math.sin(a) * d; out.push([x, gh(x, z), z, t[3] * (.6 + .6 * h2(x, z)), h2(z, x) > .5]); } } return out; } } : null;
// ---------- A ship's hull ----------
const hullMat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: Art.steps, side: T.DoubleSide }); hullMat.defines = { ...(hullMat.defines || {}), SURF: level }; hullMat.onBeforeCompile = patch; hullMat.customProgramCacheKey = () => 'hull' + level;
Surf.ship = mesh => { const n = mesh.geometry.attributes.position.count; mesh.geometry.setAttribute('sfA', new T.BufferAttribute(new Float32Array(n * 2).map((_, k) => k % 2 ? 0 : KINDS.hull), 2)); mesh.material = hullMat; };
// The natural light (js/look.js) asks how rough a thing is. Leaves are never a wet plate: as such they shone white
const shine = (sh, s) => { sh.fragmentShader = sh.fragmentShader.replace('ro=lkRough;', s); }, MATT = 'ro=1.;wet=0.;';
// ---------- Which is which ----------
const hex = (r, g, b) => new T.Color(r, g, b).getHex(), near = (a, b) => Math.abs((a >> 16) - (b >> 16)) < 4 && Math.abs((a >> 8 & 255) - (b >> 8 & 255)) < 4 && Math.abs((a & 255) - (b & 255)) < 4, dull = (c, k) => new T.Color(c).multiplyScalar(k).getHex();
const IRON = [0xaab4b8, 0x8a3c32, 0x9aa5aa, 0x788a7c, 0xa4684a, 0xb4bdc0, 0x66727a, 0x56606a], BRICK = [0x9a4a3a, 0x9c5a44, 0xa4684a], TIMBER = [0x9a7c58, 0x8d7150, 0x7a6248, 0x6b4a2e, 0x8a7358, 0xd9cfb8], TRIM = [0xf4f2ea, 0xefe3c4, 0x2f5a46, 0x2b4d57, 0x6a2f2a, 0xe9e6da, 0xe9e2d2, 0xd9d3c4], GLASS = [0x6f8fa3, 0xcfd9df, 0x2b3038], BARKS = [0xd6cab4];
const JUNK = [0x6f5a36, 0x8a7443, 0x54452c, 0x7d8a4a], CLOTH = [0xd8cdb5, 0xb9a98f, 0x8fa3a0];
const has = (l, c) => l.some(q => near(q, c));
function kind(c, ny, d) { const wall = Math.abs(ny) < .5, house = d.type === 'house' || d.type === 'church', fibro = d.col === 0xbccdb4 || d.col === 0xc6d0cc;
  if (has(JUNK, c)) return KINDS.junk; if (d.type === 'tree') return has([0xd6cab4, 0x8a7358], c) ? KINDS.bark : KINDS.none; if (d.type === 'pole') return has([0x6b4a2e], c) ? KINDS.timber : KINDS.none; if (d.type === 'bus') return has(GLASS, c) ? KINDS.glass : KINDS.sheet * 0;
  if (has(GLASS, c)) return KINDS.glass; const mine = d.col !== undefined && near(d.col, c); // one sort for the whole of a thing, whichever way its corners face: a wall with two sorts at its corners blends through all the sorts between
  if (d.tile !== undefined && near(d.tile, c) || has(IRON, c) && !(mine && wall)) return KINDS.iron; if (mine) return d.plan && d.plan.roof.shape === 'hip' ? KINDS.brick : house ? fibro ? KINDS.render : KINDS.board : d.shed || d.door || d.civic === 'fire' ? KINDS.sheet : d.civic ? KINDS.board : has(BRICK, c) ? KINDS.brick : KINDS.render;
  if (has(BRICK, c)) return KINDS.brick; if (has(TIMBER, c)) return KINDS.timber; if (has(TRIM, c)) return KINDS.trim; if (has([0xdccba4, 0xbccdb4, 0xb9b2a2], c)) return KINDS.render; return KINDS.none; }
// The lines and ribs drawn as thin boxes before are in the sheets now: they go, and the iron comes up to where the ribs' tops were, which is where feet are
const gone = (c, d) => { const w = [d.col, 0x9c5a44, 0xefe3c4, 0xdccba4].filter(v => v !== undefined), i = [...IRON, d.tile].filter(v => v !== undefined); if (d.type === 'pole' || d.type === 'tree' || d.type === 'bus') return 0; if (w.some(v => near(dull(v, .84), c) || near(dull(v, .9), c))) return 1; if (i.some(v => near(dull(v, .78), c) || near(dull(v, .8), c)) || near(0x8a9499, c)) return 2; return 0; };
Surf.dress = (r, d) => { if (d.type === 'tree' && level > 4) return tree(r, d); const g = r.g, up = new Set(), key = (P, i) => Math.round(P.getX(i) * 200) + ',' + Math.round(P.getY(i) * 200) + ',' + Math.round(P.getZ(i) * 200);
  if (level > 3) { details(g, d); Scenery.bake(g); }
  g.traverse(m => { const k = m.material; if (!m.isMesh || !k || !k.isMeshToonMaterial || !k.vertexColors || k === mat) return; const G = m.geometry, C = G.attributes.color, P = G.attributes.position, Q = G.attributes.normal; if (!C) return; const a = new Float32Array(P.count * 2), cut = new Uint8Array(P.count), I = G.index;
    for (let i = 0; i < P.count; i++) { const c = hex(C.getX(i), C.getY(i), C.getZ(i)), q = kind(c, Q.getY(i), d); a[i * 2] = q; a[i * 2 + 1] = d.type === 'pole' || has([0xf4f2ea], c) ? 1 : 0; if (level > 1) { const z = gone(c, d); if (z) cut[i] = z; } }
    if (level > 1 && I) { // thin boxes only: the same colour on something big stays
      const keep = [], seen = new Map(), root = i => { while (seen.get(i) !== i) { seen.set(i, seen.get(seen.get(i))); i = seen.get(i); } return i; }; for (let i = 0; i < I.count; i += 3) { const x = I.getX(i); if (!cut[x]) { keep.push(x, I.getX(i + 1), I.getX(i + 2)); continue; } const A = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], e = A.map(j => [P.getX(j), P.getY(j), P.getZ(j)]), far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), s = [far(e[0], e[1]), far(e[1], e[2]), far(e[0], e[2])].sort((p, q) => p - q); if (s[0] > .13) keep.push(...A); } void root; G.setIndex(keep); }
    if (level > 1) for (let i = 0; i < P.count; i++) if (a[i * 2] === KINDS.iron && Q.getY(i) > .55) up.add(key(P, i));
    G.setAttribute('sfA', new T.BufferAttribute(a, 2)); m.material = mat; });
  if (up.size) g.traverse(m => { if (!m.isMesh || m.material !== mat && m.material !== Art.lineMat) return; const P = m.geometry.attributes.position, hit = []; for (let i = 0; i < P.count; i++) if (up.has(key(P, i))) hit.push(i); for (const i of hit) P.setY(i, P.getY(i) + .03); });
  if (level > 5) g.traverse(m => { if (m.material === Art.lineMat) m.visible = false; });
  return r; };
Surf.kinds = KINDS; Surf.U = U;
})();
