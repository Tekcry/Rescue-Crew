// What everything drawn is made of. Every mesh in the game has one of four material types, so that tools and the game can tell a fault from something that is allowed:
//   solid   nothing goes into it: hulls, decks, the helicopter, the hook, helmets, bodies
//   soft    gives a centimetre or two: lifejackets, strops, fins, pads
//   thin    a line with a thickness: the winch wire, ropes, lanyards, straps
//   liquid  may be entered: the sea, the flood, the sky, rain, spray, smoke and flame
// A tag lives in userData.mat on a mesh or on any group above it; the nearest one counts (Materials.of). TABLE below says what each kind of thing is.
// Things are tagged as they are made: this file loads after the art and before the game, and wraps the makers named in MAKERS. Anything put into a scene with no tag of its own is 'scenery' (solid) or,
// for points, sprites and lines, 'weather' (liquid): Materials.defaults counts those, so a new thing that is not solid shows up in test/materials.js until it is given a line here.
(function () {
const T = globalThis.THREE, TAGS = ['solid', 'soft', 'thin', 'liquid'];
const TABLE = {
  // the helicopter and what hangs from it
  helicopter: 'solid', hook: 'solid', basket: 'solid', wire: 'thin', 'slide ropes': 'thin', strop: 'soft', wreck: 'solid', junk: 'solid', raft: 'soft',
  // a person
  body: 'solid', head: 'solid', hand: 'solid', foot: 'solid', boot: 'solid', fin: 'soft', 'knee pad': 'soft', 'leg loop': 'thin', 'strop round the chest': 'soft', gear: 'solid', jacket: 'soft', vest: 'soft', outfit: 'soft',
  // the world
  sea: 'liquid', sky: 'liquid', weather: 'liquid', fire: 'liquid', scenery: 'solid'
};
// Art's makers and the gear files, and what each makes. A maker not listed still gets the default when its thing is put in a scene
const MAKERS = {
  Art: { helicopter: 'helicopter', hook: 'hook', wreck: 'wreck', junk: 'junk', ocean: 'sea', water: 'sea', wetPatch: 'sea', seaMask: 'sea', skyDome: 'sky', rain: 'weather', Puffs: 'weather', glow: 'weather', shaft: 'weather', beams: 'weather', ash: 'weather', air: 'weather', SlideRopes: 'slide ropes' },
  Jacket: '*jacket', Vest: '*vest', Strop: '*strop', Fin: '*fin', Outfit: '*outfit'
};
const is3 = o => !!o && o.isObject3D === true;
const M = globalThis.Materials = {
  TAGS, TABLE, MAKERS, scenes: [], defaults: { scenery: 0, weather: 0 },
  // set(thing, 'wire') or set(thing, 'thin'): on a mesh or on the group that holds it
  set(o, role) { const tag = TAGS.includes(role) ? role : TABLE[role]; if (!tag) throw new Error('Materials: no such material or kind of thing: ' + role); if (is3(o)) { o.userData.mat = tag; o.userData.matRole = role; } return o; },
  of(m) { for (let q = m; q; q = q.parent) if (q.userData && q.userData.mat) return q.userData.mat; return null; },
  roleOf(m) { for (let q = m; q; q = q.parent) if (q.userData && q.userData.mat) return q.userData.matRole || q.userData.mat; return null; },
  // everything Object3D that a made thing holds, one level down: a figure's groups, a rope set's meshes
  holds(o) { const out = []; if (is3(o)) return [o]; if (o && typeof o === 'object') for (const k of Object.keys(o)) { const v = o[k]; if (is3(v)) out.push(v); else if (Array.isArray(v)) for (const e of v) { if (is3(e)) out.push(e); else if (e && is3(e.g)) out.push(e.g); else if (e && is3(e.m)) out.push(e.m); } } return out; },
  mark(o, role, args) { for (const q of M.holds(o)) if ((!q.userData.mat || q.userData.matDefault) && !(args && args.includes(q))) { if (q.userData.matDefault) { q.userData.matDefault = false; M.defaults[q.userData.matRole]--; } M.set(q, role); } return o; },
  // a person, as js/storm/art.js builds one: the body is solid, and the parts that are not say so
  figure(f) {
    if (!f || !is3(f.g)) return f; M.set(f.g, 'body'); const put = (o, role) => { if (is3(o) && o.userData.matRole === undefined) M.set(o, role); };
    put(f.head, 'head'); (f.ends || []).forEach((e, i) => put(e && e[0], i < 2 ? 'hand' : 'foot')); (f.hands || []).forEach(h => h && put(h.g, 'hand'));
    (f.fins || []).forEach(p => { if (p) { put(p[0], 'fin'); put(p[1], 'boot'); } }); (f.knees || []).forEach(p => p && put(p[0], 'knee pad')); (f.loops || []).forEach(p => p && put(p[0], 'leg loop'));
    for (const o of [].concat(f.spare || [], f.pistol || [], f.inHand || [])) put(o, 'gear'); put(f.loop, 'strop round the chest'); return f;
  },
  // every mesh below here that has no material, for the test: [{ path, colour }]
  untagged(root) { const out = []; root.traverse(m => { if (!m.isMesh || M.of(m)) return; let p = [], q = m; for (; q && q !== root && p.length < 5; q = q.parent) p.push(q.name || q.type); const c = m.material && m.material.color; out.push({ path: p.reverse().join(' > '), colour: c ? '#' + c.getHexString() : '' }); }); return out; },
  count(root) { const n = {}, roles = {}; root.traverse(m => { if (!m.isMesh) return; const t = M.of(m) || 'none', r = M.roleOf(m) || 'none'; n[t] = (n[t] || 0) + 1; roles[r] = (roles[r] || 0) + 1; }); return { tags: n, roles }; }
};
// ----- tagging as things are made -----
const wrapFn = (host, k, role) => { const f = host[k]; if (typeof f !== 'function') return; const isClass = /^class\b/.test(Function.prototype.toString.call(f));
  if (isClass) { const C = class extends f { constructor(...a) { super(...a); if (role === 'figure') M.figure(this); else M.mark(this, role, a); } }; Object.defineProperty(C, 'name', { value: f.name }); host[k] = C; }
  else { const g = function (...a) { const into = a.filter(is3).map(o => [o, o.children.slice()]), r = f.apply(this, a); if (r && typeof r === 'object' && !a.includes(r)) M.mark(r, role, a); for (const [o, was] of into) for (const c of o.children) if (!was.includes(c) && !c.userData.mat) M.set(c, role); /* what it added to something it was handed: a jacket on to a body */ return r; }; Object.assign(g, f); host[k] = g; } };
for (const [name, what] of Object.entries(MAKERS)) { const host = globalThis[name]; if (!host) continue;
  if (typeof what === 'string') { const role = what.slice(1); if (typeof host === 'function') continue; for (const k of Object.keys(host)) if (typeof host[k] === 'function') wrapFn(host, k, role); }
  else for (const [k, role] of Object.entries(what)) if (host[k]) wrapFn(host, k, role); }
if (globalThis.Art && Art.Figure) wrapFn(Art, 'Figure', 'figure');
// a rod drawn many times over is a line: the winch wire and the ropes are built that way (js/main.js), and say so here by their shape
if (globalThis.Art && Art.rod) { const rod = Art.rod; Art.rod = function (...a) { const g = rod.apply(this, a); if (g && g.userData) g.userData.rod = true; return g; }; }
// ----- and the rest as it goes into a scene -----
if (T && T.Scene) { const add = T.Scene.prototype.add; T.Scene.prototype.add = function (...os) { if (!M.scenes.includes(this)) M.scenes.push(this);
  for (const o of os) if (is3(o) && !o.userData.mat && !o.isLight && !o.isCamera) { if (o.isInstancedMesh && o.geometry && o.geometry.userData.rod) { M.set(o, 'wire'); continue; } const air = o.isPoints || o.isSprite || o.isLine; M.set(o, air ? 'weather' : 'scenery'); o.userData.matDefault = true; M.defaults[air ? 'weather' : 'scenery']++; } return add.apply(this, os); }; }
})();
