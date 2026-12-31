// Boot 1 close-up sheet, the page half (boot1-closeup.js opens the game's own page and adds this after foot.js).
// Every person is the game's own Doll and Figure of the tree the page was opened from, stood on a flat deck by Foot.build(..., 'today'): nothing of the boot is redrawn here.
// BootClose.shoot(tile, only) draws people x views (front, side, back, sole) and returns a PNG data URL; BootClose.sheet(todayURL, tile) draws this tree's grid beside it, with the labels.
(function (root) {
'use strict';
const T = root.THREE, A = root.Art, F = root.Foot, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), DEG = Math.PI / 180;
Object.assign(F.WEAR, { pilot: { who: 'Pilot', look: 'pilot', S: 1.02 }, crew: { who: 'Crewman (winch)', look: 'crew', S: 1.02 } }); // as the game adds them (js/storm/sim.js: look pilot / crew, scale 1.02, no fins)
const PEOPLE = [['pilot', 'Pilot'], ['crew', 'Crewman'], ['casualty', 'Casualty'], ['fire', 'Firefighter'], ['kid', 'Kid']];
// a view: name, the eye's direction from the boots, the picture's up, whether the deck is drawn
const VIEWS0 = [['Front', V(0, .16, -1), V(0, 1, 0), true], ['Side', V(1, .1, 0), V(0, 1, 0), true], ['Back', V(0, .16, 1), V(0, 1, 0), true], ['Sole (from below, deck and body left out)', V(0, -1, 0), V(0, 0, -1), false]];
const BACK = 0xdfe6ec, UP = V(0, 40, 0); let R3, sc, key, cam, lift;
function open(w, h) { if (!R3) { R3 = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R3.setPixelRatio(1); R3.setScissorTest(true); sc = new T.Scene(); sc.add(new T.HemisphereLight(0xdfe8f2, 0x8090a4, 1.5)); key = new T.DirectionalLight(0xfff4e0, 2.4); sc.add(key, key.target); cam = new T.PerspectiveCamera(26, 1, .05, 100); lift = new T.Group(); lift.position.copy(UP); sc.add(lift); }
  R3.setSize(w, h); R3.setViewport(0, 0, w, h); R3.setScissor(0, 0, w, h); R3.setClearColor(BACK); R3.clear(); return h; }
function tile(HH, x, top, w, h, g, target, from, high, up, far = 100) { const y = HH - top - h, dist = 9; cam.far = far; R3.setViewport(x, y, w, h); R3.setScissor(x, y, w, h); cam.fov = 2 * Math.atan(high / 2 / dist) / DEG; cam.aspect = w / h; cam.up.copy(up); const tg = target.clone().add(UP), pos = tg.clone().addScaledVector(from.clone().normalize(), dist); cam.position.copy(pos); cam.lookAt(tg); cam.updateProjectionMatrix();
  key.position.copy(pos).add(V(-.4, .9, 0).applyQuaternion(cam.quaternion)); key.target.position.copy(tg); lift.add(g); sc.updateMatrixWorld(true); R3.render(sc, cam); lift.remove(g); }
function person(wk) { const S = F.WEAR[wk].S, b = F.build('flat', wk, 'today'), g = b.g; g.remove(g.children[1]); /* foot.js's deck: this sheet lays its own pale one, so a dark boot shows against it */
  const deck = A.mesh(new T.BoxGeometry(2.6, .04, 2.6), 0xaeb9c2, { line: false }); deck.position.y = -.02; g.add(deck); g.traverse(m => { m.frustumCulled = false; }); return { g, deck, S }; }
function shoot(t = 340, only, vs) { const VIEWS = vs ? vs.map(i => VIEWS0[i]) : VIEWS0, who = PEOPLE.filter(q => !only || only.includes(q[0])), HH = open(t * VIEWS.length, t * who.length);
  who.forEach(([wk], r) => { const P = person(wk), S = P.S; VIEWS.forEach(([, from, up, deck], c) => { P.deck.visible = deck; tile(HH, c * t, r * t, t, t, P.g, deck ? V(0, .2 * S, -.07 * S) : V(0, 0, -.07 * S), from, .6 * S, up, deck ? 100 : 9 + .3 * S /* from below only the boots and the shins are drawn: the rest of the body above them is left out */); }); });
  return R3.domElement.toDataURL('image/png'); }
const load = url => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = url; });
async function sheet(todayURL, t = 340, only, vs, mainRef = 'main') { const VIEWS = vs ? vs.map(i => VIEWS0[i]) : VIEWS0, who = PEOPLE.filter(q => !only || only.includes(q[0])), nv = VIEWS.length, LEFT = 190, HEAD = 250, GAP = 26, half = t * nv, W = LEFT + half * 2 + GAP + 20, H = HEAD + t * who.length + 20;
  const a = await load(todayURL), b = await load(shoot(t, only, vs)), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#0c0f14'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff'; x.font = '900 50px "Segoe UI", sans-serif'; x.fillText('Boot 1 (rounded work boot) close up, as the game draws it', 30, 62);
  x.fillStyle = '#e6eaee'; x.font = '24px "Segoe UI", sans-serif';
  x.fillText('Who wears it where you can see it: everyone not in fins - pilot, crewman, casualties, kid, firefighter. The swimmer has it too, under the fins (fins stay on for now).', 32, 104);
  x.fillText('Space suits keep today\'s boot. Each person is the game\'s own figure standing on a flat deck, feet only, no fins. Left half: today (' + mainRef + '). Right half: branch boot-1.', 32, 138);
  const x0 = [LEFT, LEFT + half + GAP]; x.font = '800 34px "Segoe UI", sans-serif'; x.fillStyle = '#ffcf1f'; x.fillText('TODAY', x0[0] + 6, 190); x.fillStyle = '#7fe08a'; x.fillText('BOOT 1', x0[1] + 6, 190);
  x.drawImage(a, x0[0], HEAD); x.drawImage(b, x0[1], HEAD);
  x.font = '600 20px "Segoe UI", sans-serif'; x.fillStyle = '#c9d3dc'; for (const h of x0) VIEWS.forEach(([n], i) => x.fillText(n.replace(/ \(.*/, ' - from below, boots only'), h + i * t + 8, HEAD - 14));
  x.strokeStyle = '#0c0f14'; x.lineWidth = 3; for (const h of x0) for (let r = 0; r < who.length; r++) for (let i = 0; i < nv; i++) x.strokeRect(h + i * t, HEAD + r * t, t, t);
  x.fillStyle = '#fff'; x.font = '800 28px "Segoe UI", sans-serif'; who.forEach(([wk, n], r) => { x.fillText(n, 20, HEAD + r * t + t / 2); x.font = '18px "Segoe UI", sans-serif'; x.fillStyle = '#9fb0c0'; x.fillText('look: ' + F.WEAR[wk].look, 20, HEAD + r * t + t / 2 + 28); x.fillStyle = '#fff'; x.font = '800 28px "Segoe UI", sans-serif'; });
  return c.toDataURL('image/png'); }
root.BootClose = { PEOPLE, VIEWS: VIEWS0, shoot, sheet };
})(globalThis);
