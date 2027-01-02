// The rain: drawing only, nothing here is read by a sim. It takes the place of rain() in js/storm/art.js, which stays as what the cost page (bench/?cost) compares it with
(function () {
const T = THREE, before = Art.rain, tv4 = new T.Vector4();
// Rain. Every drop is its own: big ones fall at 9 m/s and small ones at 4 (Gunn and Kinzer), each carried along by the wind as much as its size lets it be and wandering a little in the eddies, so no two go the same way at the same speed.
// A streak is how far the drop goes while a camera's shutter is open (a fiftieth of a second): short in still air, long and flat in a gale, longer and quicker across the picture the nearer it is. A drop is thinner than a dot of the screen from a few metres off, and is then drawn a dot wide and fainter.
// They are kept in three boxes about the eye, a small one of near drops inside two larger. own: its wind share and fall speed, both in sixteenths so the distance carried can be wound back every 768 m without a jump; its wander; its box
function rain(n = 14000) {
  const BOX = [12, 24, 48], LAP = 768, SPAN = 64, c = new Float32Array(n * 12), o = new Float32Array(n * 16), e = new Float32Array(n * 8), ix = new Uint32Array(n * 6), R = Math.random;
  for (let i = 0; i < n; i++) { const big = R() ** 1.6, b = i % 8 < 2 ? 0 : i % 8 < 5 ? 1 : 2, x = R() * 48, y = R() * 48, z = R() * 48, own = [Math.round(16 * (1.02 - .3 * big + (R() - .5) * .16)) / 16, Math.round(16 * (.45 + .55 * big + (R() - .5) * .08)) / 16, Math.floor(R() * 1000) + R() * .99, b + big * .9];
    for (let j = 0; j < 4; j++) { c.set([x, y, z], (i * 4 + j) * 3); o.set(own, (i * 4 + j) * 4); e.set([j >> 1, (j & 1) * 2 - 1], (i * 4 + j) * 2); } ix.set([0, 1, 2, 2, 1, 3].map(q => q + i * 4), i * 6); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(c, 3)); g.setAttribute('own', new T.BufferAttribute(o, 4)); g.setAttribute('e', new T.BufferAttribute(e, 2)); g.setIndex(new T.BufferAttribute(ix, 1));
  const u = { off: { value: new T.Vector3() }, v: { value: new T.Vector3(6, -9, 4) }, tt: { value: 0 }, px: { value: new T.Vector2(1000, 700) }, nt: Art.dark, ...Art.beams, k: { value: 1 }, l: { value: .02 } };
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: `attribute vec4 own;attribute vec2 e;uniform float k,l,nt,tt;uniform vec3 v,off;uniform vec2 px;varying float a,sx;${Art.BEAM}
void main(){float b=floor(own.w),big=fract(own.w)/.9,s=b<.5?${BOX[0]}.:b<1.5?${BOX[1]}.:${BOX[2]}.;vec3 sh=vec3(own.x,own.y,own.x),vel=v*sh;
float w1=(6.+floor(fract(own.z)*18.))*${(2 * Math.PI / SPAN).toFixed(8)},w2=(9.+floor(fract(own.z*7.)*21.))*${(2 * Math.PI / SPAN).toFixed(8)},am=(.2+.035*length(v.xz))*(1.-.6*big); /* metres a second it is thrown about by eddies */
vec3 p=position+off*sh+am*vec3(sin(tt*w1+own.z)/w1,.3*sin(tt*w2+own.z*3.)/w2,sin(tt*w2+own.z*2.)/w2);vel+=am*vec3(cos(tt*w1+own.z),.3*cos(tt*w2+own.z*3.),cos(tt*w2+own.z*2.));
p=mod(p-cameraPosition,vec3(s))-s*.5+cameraPosition;vec4 A=viewMatrix*vec4(p,1.),B=viewMatrix*vec4(p-vel*l,1.);float z=-A.z;
if(z<.5||-B.z<.4){a=0.;sx=0.;gl_Position=vec4(2.,2.,2.,1.);return;}
vec4 P=projectionMatrix*A,Q=projectionMatrix*B;vec2 d=(P.xy/P.w-Q.xy/Q.w)*px;float len=length(d);d=len>.001?d/len:vec2(0.,1.);float w=(.0035+.0045*big)*projectionMatrix[1][1]*px.y/z,wd=clamp(w,1.15,7.);
vec4 C=mix(P,Q,e.x);C.xy+=vec2(-d.y,d.x)*e.y*wd/px*C.w*.5*2.;gl_Position=C;sx=e.y;
a=k*min(1.,.42+w*.3)*smoothstep(.6,2.2,z)*(1.-smoothstep(s*.34,s*.5,length(p-cameraPosition)))*min(1.,len/6.+.3);if(nt>.5)a*=.16+2.6*beam(p,0);}`, fragmentShader: `varying float a,sx;uniform float nt;void main(){gl_FragColor=vec4(vec3(.86,.95,.97)*(1.-.45*nt),a*(1.-sx*sx*.75)*(.5-.2*nt));}` }));
  m.frustumCulled = false; m.onBeforeRender = (r, s, cam) => { const q = r.getCurrentViewport(tv4); u.px.value.set(q.z / 2, q.w / 2); m.material.uniformsNeedUpdate = true; };
  return { m, u, blow(w, dt) { const v = u.v.value, o = u.off.value, c = 1 - Math.exp(-dt * 6); v.set(v.x + (w.x - v.x) * c, -9, v.z + (w.z - v.z) * c); o.addScaledVector(v, dt); o.set(o.x % LAP, o.y % LAP, o.z % LAP); u.tt.value = (u.tt.value + dt) % SPAN; },
    level(w) { g.setDrawRange(0, 6 * Math.round(n * [.34, .7, 1][w] * (globalThis.Device ? Device.rain : 1))); u.k.value = [.7, 1, 1.15][w]; } };
}
Art.rain = rain; if (!globalThis.Costs) return;
// On the cost page: this rain in place of the one before it. Off, the one before it is what falls, and 'rain (in the game today)' is then the cost of that one
Art.rain = () => {
  const r = rain(), o = before(), m = r.m, { level, blow } = r, seen = m.layers.mask; m.add(o.m); o.m.visible = false; m.geometry.addEventListener('dispose', () => o.m.geometry.dispose()); // the page frees the memory of the rain by this one geometry
  r.level = k => { level(k); o.level(k); }; r.blow = (v, dt) => { blow(v, dt); o.u.t.value += dt; o.u.v.value.set(v.x * .8, -27, v.z * .8); };
  Costs.push({ name: 'new rain in place of the old', more: 1, on() { m.layers.mask = seen; o.m.visible = false; o.m.geometry.dispose(); }, off() { m.layers.mask = 0; m.geometry.dispose(); o.m.visible = true; } }); return r;
};
})();
