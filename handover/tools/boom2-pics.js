// Boom lift step 2, in pictures from a camera of its own: the basket at a window, the gate towards the ambulances, the end of the ladder, the ambulance pair at the basket and on their way.
// node handover/tools/boom2-pics.js ROOT OUTDIR
const [,, R, OUT] = process.argv, path = require('path'), fs = require('fs'), { chromium } = require('playwright'); (async () => {
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: require(__dirname + '/flags.js') }), p = await b.newPage({ viewport: { width: 1100, height: 700 } }); p.setDefaultTimeout(400000); p.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').split('\n')[1]));
await p.addInitScript(() => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: 'fire', weather: 'squall', time: 'day' })); let T = 0; performance.now = () => T; globalThis.tickT = ms => { T += ms; }; globalThis.P = [{ index: 0, id: 'Xbox', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }]; navigator.getGamepads = () => P; let q = 77; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; });
await p.goto('file:///' + path.resolve(R).replace(/\\/g, '/') + '/index.html'); await p.waitForFunction('globalThis.__game');
await p.addScriptTag({ path: path.join(__dirname, 'clipping.js') }); const report = []; let fails = 0;
const ev = (f, a) => p.evaluate(f, a), snap = async (name, from, to) => { const r = await ev(([name, from, to]) => B2.shoot(name, from, to), [name, from, to]); await p.screenshot({ path: path.join(OUT, name + '.jpg'), quality: 88, type: 'jpeg' }); report.push(r.text); if (r.bad) fails++; console.log(r.text); fs.writeFileSync(path.join(OUT, 'clipping.txt'), 'What is inside what in each picture, by handover/tools/clipping.js: every separate piece of every mesh as a tight box, depth in cm. More than 2 cm is a failure, unless the two are joined or one holds the other.\n\n' + report.join('\n') + '\n'); };
// set up: no fire, nobody else about, the basket sent to a window on the second floor
const q = await ev(() => { requestAnimationFrame = () => 0; const V = (x, y, z) => new THREE.Vector3(x, y, z), G = __game, go = n => { for (let i = 0; i < n; i++) { tickT(1000 / 60); G.controls(); Orders.update(); G.advance(1 / 60); } }; Crew.join('pad0', 'firefighter'); G.start(); go(20);
  const s = G.sim, st = G.stage, T = s.tower, L = s.lift, F = Fire.F, Z1 = Fire.Z1; T.b.fill(0); T.h.fill(0); T.e.fill(0); for (const z of T.zones) { z.T = z.S = z.U = z.M = 0; z.sealed = false; z.o = 1; } s.mains = true; s.rules = () => {};
  const m = s.people.find(m => !m.dog && !m.heavy && !m.shut && !m.trap) || s.people[0]; for (const o of s.people) { o.state = 'safe'; o.taken = true; o.still = true; o.place(V(40, 1, 40), V(0, 0, 1)); }
  const you = s.crew.find(d => d.human), park = () => { you.place(V(14, you.tall, 24), V(0, 0, 1)); for (const k of you.all) k.vx = k.vy = k.vz = 0; };
  const cam = new THREE.PerspectiveCamera(55, View.w / View.h, .08, 700); cam.layers.enable(1);
  const q = T.ports.filter(q => q.kind === 'window' && q.wall.at === Z1 && q.k === 2 && q.x < -1).sort((a, b) => b.x - a.x)[0]; go(60 * 3); st.ai[0].tell({ kind: 'ladder', port: T.ports.indexOf(q), by: s.crew.indexOf(you) });
  globalThis.B2 = { V, G, s, st, L, m, you, park, go, q, team: () => s.medics.teams.find(t => t.job === m), state: () => ({ lift: [L.pos.x, L.pos.y, L.pos.z].map(v => +v.toFixed(2)), head: +L.head.toFixed(3), gate: +L.gate.toFixed(2), pair: (B2.team() || {}).st, t: +s.t.toFixed(1) }),
    shoot(name, from, to) { st.night = false; for (const c of st.cams) c.fresh = true; G.render(); cam.position.set(...from); cam.lookAt(...to); cam.updateMatrixWorld(); st.shot(cam, 0, 0, View.w, View.h, null); const r = Clipping.check(Clipping.fire(G), cam); return { text: Clipping.text(name, r), bad: r.bad.length }; },
    until(f, max) { let n = 0; for (; n < max * 60; n++) { if (n % 30 === 0) park(); go(1); if (f()) return +(n / 60).toFixed(1); } return -1; } };
  park(); B2.until(() => false, 30); return { x: q.x, y: q.k * F, z: Z1, ...B2.state(), vans: s.medics.vans.map(v => [v.x, v.z]) }; });
console.log('window', JSON.stringify(q)); const [x, y, z] = q.lift;
await snap('01-window-from-the-side', [x + 6.5, y + 1.2, q.z + .9], [x, y + .5, z]);
await snap('02-window-from-above', [x, y + 8, z + .02], [x, y, z]);
await snap('03-window-from-the-street', [x - 1.5, 1.7, z + 9], [x, y + .4, z]);
await snap('04-ladder-end-at-window', [x - 3.2, y + 1.6, z + 3.2], [x, y, z + .6]);
await snap('05-ladder-end-at-window-other-side', [x + 3.2, y + .2, z + 3.4], [x, y, z + .6]);
// somebody lying is set down in the basket; it comes down by itself and the gate opens
const d = await ev(() => { const { V, L, m, s } = B2; m.still = false; m.shut = m.trap = null; m.asleep = false; m.perchAt = null; m.life = .4; m.plight = 'walk'; m.place(V(L.pos.x - .1, L.pos.y + .3, L.pos.z), V(0, 1, 0), V(1, 0, 0)); for (const k of m.all) k.vx = k.vy = k.vz = 0; m.state = 'in'; m.taken = null; m.care = null; m.by = null; m.g = L;
  const down = B2.until(() => L.pos.y < 1.2 && L.gate > .95, 60); return { down, ...B2.state() }; });
console.log('down', JSON.stringify(d)); const [kx, ky, kz] = d.lift, look = [kx, .6, kz];
const views = { 'walk-from-above': [[kx - 6, 19, kz + 2.02], [kx - 6, 0, kz + 2]], 'from-above': [[kx - 2.5, 13, kz + .02], [kx - 2.5, 0, kz]], 'from-the-ambulances': [[kx - 6.5, 2.4, kz + .7], look], 'from-the-street': [[kx + 4.2, 2.7, kz + 2.3], [kx - 1.5, .6, kz]], 'gate-facing-ambulances': [[kx + 5.5, 3.6, kz - 1.3], [kx - 5, .5, kz + 1.5]] };
await snap('06-kerb-gate-open-facing-ambulances', ...views['gate-facing-ambulances']); await snap('07-kerb-gate-from-above', ...views['from-above']); await snap('08-kerb-gate-from-the-ambulances', ...views['from-the-ambulances']);
await snap('09-ladder-end-at-kerb', [kx - 3.4, 2.7, kz + .5], [kx - .8, 1.5, kz + 1.6]); await snap('10-ladder-end-at-kerb-from-above', [kx + .3, 6, kz + 1.2], [kx + .3, 0, kz + 1.1]);
const step = async (name, f, max, shots) => { const t = await ev(([f, max]) => B2.until(new Function('return ' + f), max), [f, max]); console.log(name, 'after', t, 's'); for (const v of shots) await snap(name + '-' + v, ...views[v]); };
await step('11-walk-in', 'B2.team() && B2.team().st === "go" && Math.hypot(B2.team().bed.x - B2.L.pos.x, B2.team().bed.z - B2.L.pos.z) < 7', 60, ['walk-from-above', 'gate-facing-ambulances']);
await step('12-stretcher-at-gate', 'B2.team() && B2.team().st === "down" && B2.team().t > 1.2', 60, ['from-above', 'from-the-ambulances', 'from-the-street']);
await step('13-lifting-in-the-basket', 'B2.team() && B2.team().st === "lift" && B2.team().t > .9', 60, ['from-above', 'from-the-ambulances', 'from-the-street']);
await step('14-carrying-out-by-the-gate', 'B2.team() && B2.team().st === "lift" && B2.team().t > 2.3', 60, ['from-above', 'from-the-ambulances', 'from-the-street']);
await step('15-on-the-stretcher', 'B2.s.medics.beds.some(b => b.load === B2.m) && B2.team().t > .6', 60, ['from-above', 'from-the-street']);
await step('16-walk-back', 'B2.s.medics.beds.some(b => b.load === B2.m && Math.hypot(b.x - B2.L.pos.x, b.z - B2.L.pos.z) > 6)', 60, ['walk-from-above', 'gate-facing-ambulances']);
console.log(fails ? fails + ' pictures with clipping' : 'no clipping in any picture'); await b.close(); process.exit(fails ? 1 : 0); })();
