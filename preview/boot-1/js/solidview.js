// Debug view of the solid-thing declarations (js/solid.js): the edges of every solid part drawn over the picture, where the game's own collision has it.
// Green: can be stood on. Red: stops a person, cannot be stood on. Blue: stops the helicopter and the wire only. Fetched only when the address has ?solids=1 (last line of js/main.js).
// It draws and reads; it changes nothing in the rescue. Today it knows the flood town's buildings, the one thing declared so far (handover/tools/SOLID.md).
(function () {
const COL = { stand: 0x22ff66, blocks: 0xff3344, air: 0x33aaff, none: 0x999999 }, mats = {};
const mat = k => mats[k] || (mats[k] = new THREE.LineBasicMaterial({ color: COL[k], depthTest: false, depthWrite: false, transparent: true, opacity: .95, fog: false, toneMapped: false }));
let town = null, group = null, tag = null;
// The lines of one deck, in its own metres: one set of line pieces per colour
function lines(d) {
  const g = new THREE.Group(), by = {}; for (const w of Solid.wires(Solid.fromDeck(d), null, { caved: d.cavedIn })) (by[w.is] || (by[w.is] = [])).push(...w.seg);
  for (const k in by) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(by[k], 3)); const l = new THREE.LineSegments(geo, mat(k)); l.renderOrder = 999; l.frustumCulled = false; g.add(l); }
  g.userData.d = d; g.userData.caved = d.cavedIn; return g;
}
function clear() { if (group) { if (group.parent) group.parent.remove(group); group.traverse(o => o.geometry && o.geometry.dispose()); } group = town = null; }
// Called every frame: makes the lines when a flood rescue is on, and keeps each set where its deck is
function update() {
  const G = globalThis.__game, s = G && G.sim, t = s && s.town, scene = G && G.scene; if (!t || !scene || !globalThis.Solid) { clear(); if (tag) tag.style.display = 'none'; return 0; }
  if (t !== town) { clear(); town = t; group = new THREE.Group(); group.name = 'solids'; for (const d of t.decks) group.add(lines(d)); }
  if (group.parent !== scene) scene.add(group);
  group.children.forEach((g, i) => { const d = g.userData.d; if (g.userData.caved !== d.cavedIn) { const n = lines(d); group.children[i] = n; n.parent = group; g.traverse(o => o.geometry && o.geometry.dispose()); g = n; } g.visible = !d.gone; g.position.copy(d.pos); g.quaternion.copy(d.q); g.updateMatrixWorld(true); });
  if (!tag && document.body) { tag = document.createElement('div'); tag.id = 'solids-tag'; tag.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;font:12px sans-serif;color:#fff;background:rgba(0,0,0,.6);padding:4px 8px;border-radius:4px;pointer-events:none'; tag.innerHTML = 'solids: <b style="color:#22ff66">stand on</b> &middot; <b style="color:#ff3344">blocks</b> &middot; <b style="color:#33aaff">helicopter and wire only</b>'; document.body.append(tag); }
  if (tag) tag.style.display = ''; return group.children.length;
}
const loop = () => { try { update(); } catch (e) { console.error(e); } requestAnimationFrame(loop); };
globalThis.SolidView = { update, clear, get group() { return group; } };
requestAnimationFrame(loop);
})();
