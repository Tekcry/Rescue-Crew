// PICTURES ONLY - head torch concepts for the owner, not game code. Body of function (f, T, look); helmet-sheet.js sets VARIANT (first letter of the row label), LABEL and NIGHT.
// Row labels: "1 ..." the Coast Guard photo's light at the photo's size, "2 ..." the same at 1.4 times, "3 ..." a task light on a clip, "4 ..." a cartoon-readable lamp. References: feedback/research/HELMET-GOGGLES-TORCH-CARD.md, section 4.
const h = f.eyes[0].parent, lamp = h.userData.lamp; if (!lamp) return; const S = Math.abs(lamp.x) / .2215, INK = 0x20242c, SLATE = 0x3a4652, near = (a, b) => Math.abs(a - b) < .004 * S;
for (const m of [...h.children]) { const q = m.position; if (near(q.x, -.195 * S) && near(q.y, .138 * S) || near(q.x, -.213 * S) && near(q.y, .141 * S)) h.remove(m); } // today's lamp block and lens come off
const toon = c => new T.MeshToonMaterial({ color: c, gradientMap: Art.steps }), lit = new T.MeshBasicMaterial({ color: 0xf4f8ff });
const g = new T.Group(); h.add(g); // the lamp's own space: -z is where it points, +x is in towards the shell (it sits on the wearer's left, -x)
const add = (geo, c, x, y, z, rot) => { const m = new T.Mesh(geo, c.isMaterial ? c : toon(c)); m.position.set(x * S, y * S, z * S); if (rot) m.rotation.set(...rot); g.add(m); return m; };
const cyl = (r, l, r2 = r) => new T.CylinderGeometry(r2 * S, r * S, l * S, 18), box = (x, y, z) => new T.BoxGeometry(x * S, y * S, z * S), fwd = [Math.PI / 2, 0, 0];
// where it sits on the shell (centre 0, .035, .03, radius .282): round to the wearer's left by `az`, up by `el`; `out` how far the lamp's axis stands off the shell; `toe` how far it turns outward from straight ahead
const seat = (az, el, out, toe) => { const n = new T.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); g.position.set(0, .035 * S, .03 * S).addScaledVector(n, (.284 + out) * S); g.rotation.set(-.1, toe, -.25); };
let front = 0, lens = .04;
if (VARIANT === '1' || VARIANT === '2') { const k = VARIANT === '2' ? 1.4 : 1; seat(.62, .42, .05 * k, .1); // a small dive torch lying fore-and-aft in a cradle on the shell
  add(cyl(.05 * k, .05 * k), INK, 0, 0, -.045 * k, fwd); add(cyl(.036 * k, .085 * k), SLATE, 0, 0, .02 * k, fwd); add(cyl(.041 * k, .006 * k), lit, 0, 0, -.071 * k, fwd); // head with its bezel, body, lens
  add(box(.03 * k, .06 * k, .1 * k), INK, .04 * k, 0, .01 * k); for (const z of [-.005, .045]) add(new T.TorusGeometry(.038 * k * S, .006 * k * S, 5, 14), INK, 0, 0, z * k); front = -.075 * k; lens = .041 * k; } // the cradle under it, a tie round body and cradle at each end
if (VARIANT === '3') { seat(.95, .3, .034, .05); // a boxy task light with a turning head, held by a clip plate on the side of the shell
  add(box(.014, .09, .12), INK, .03, 0, .0); add(box(.02, .03, .03), 0x8a94a0, .03, .052, .0); add(box(.02, .03, .03), 0x8a94a0, .03, -.052, .0); // the mount plate and its two clip ends
  add(box(.045, .06, .1), SLATE, 0, 0, .01); add(cyl(.032, .04), INK, 0, 0, -.055, fwd); add(cyl(.025, .006), lit, 0, 0, -.077, fwd); front = -.08; lens = .025; }
if (VARIANT === '4') { seat(.62, .42, .068, .1); // a fat round lamp on a foot: big lens, bright ring, nothing fine
  add(cyl(.066, .07), SLATE, 0, 0, 0, fwd); add(new T.TorusGeometry(.062 * S, .014 * S, 6, 18), 0xffd21f, 0, 0, -.036); add(cyl(.052, .008), lit, 0, 0, -.04, fwd); add(cyl(.045, .02, .06), INK, 0, 0, .044, fwd); // body, bright bezel ring, lens, tail cap
  add(box(.05, .075, .07), INK, .05, 0, .0); add(box(.02, .1, .1), INK, .078, 0, .0); front = -.046; lens = .052; } // the foot and its base plate on the shell
if (NIGHT) { const cone = new T.Mesh(new T.CylinderGeometry(.34 * S, lens * S, 1.5 * S, 20, 1, true), new T.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide })); cone.rotation.set(-Math.PI / 2, 0, 0); cone.position.set(0, 0, (front - .75) * S); g.add(cone);
  const glow = new T.Mesh(new T.SphereGeometry(lens * 1.9 * S, 12, 8), new T.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: .5, depthWrite: false })); glow.position.set(0, 0, front * S); g.add(glow); } // the night view: the beam leaves from the lens, straight ahead
