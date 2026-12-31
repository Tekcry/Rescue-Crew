// The helmet torch against everything round it, in the kit's own scenes: node -r ./handover/tools/torch-kit.js handover/tools/kit/check.js wire-hang door-sit three-up --out <folder>
// Loaded before check.js, it wraps the setup of those scenes: at every step the label in run.json also carries, for each swimmer with a torch, the least gap in cm from the torch (two cylinders: head and body)
// to the drawn surface of anyone's body, their own arms included, and of the helicopter and what is in it. Minus = into it. Not measured: the wearer's own helmet and head (they move with it), clear glass, rain and sea; something
// that holds the whole torch deep inside itself from the first step to the last. Read it with: node handover/tools/torch-kit.js <folder>
const fs = require('fs'), path = require('path');
const SETUP = () => {
  const T = THREE, a = new T.Vector3(), q = new T.Vector3(), m4 = new T.Matrix4(), tri = new T.Triangle(), sph = new T.Sphere(), was = Kit.label;
  const shown = o => { for (let k = o; k; k = k.parent) if (k.visible === false) return false; return true; };
  const torch = () => { const figs = Kit.figs(), scene = __x('scene'), out = []; scene.updateMatrixWorld(true);
    const all = []; scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.isShaderMaterial || m.transparent || !shown(o)) return; all.push(o); });
    for (const f of figs) { const h = f.eyes && f.eyes[0] && f.eyes[0].parent, L = h && h.userData.lamp; if (!L || !shown(h)) continue; const S = L.x / -.327, w = h.getWorldScale(a).x, P = []; // points down the middle of the torch, from lens to tail
      for (let z = 0; z <= .197; z += .012) P.push({ p: new T.Vector3(L.x, L.y, L.z + z * S).applyMatrix4(h.matrixWorld), r: (z < .067 ? .035 : .0265) * S * w });
      const c = P[P.length >> 1].p; let best = { g: 1e9 };
      for (const o of all) { let mine = false; for (let k = o; k; k = k.parent) if (k === h) { mine = true; break; } if (mine) continue; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (sph.center.distanceTo(c) > sph.radius + .7) continue;
        const pos = g.attributes.position, ix = g.index, n = ix ? ix.count : pos.count, at = i => ix ? ix.getX(i) : i;
        for (let i = 0; i + 2 < n; i += 3) { tri.a.fromBufferAttribute(pos, at(i)).applyMatrix4(o.matrixWorld); if (tri.a.distanceTo(c) > 6) continue; tri.b.fromBufferAttribute(pos, at(i + 1)).applyMatrix4(o.matrixWorld); tri.c.fromBufferAttribute(pos, at(i + 2)).applyMatrix4(o.matrixWorld);
          for (const s of P) { tri.closestPointToPoint(s.p, q); const d = q.distanceTo(s.p) - s.r; if (d < best.g) { const fo = figs.find(x => { for (let k = o; k; k = k.parent) if (k === x.g) return true; return false; }); best = { g: d, who: fo ? (fo === f ? 'own body' : Kit.nameOf(fo.d)) : 'helicopter or gear', at: q.toArray() }; } } } }
      out.push(Kit.nameOf(f.d) + ' = ' + (best.g > 100 ? 'nothing near' : (best.g * 100).toFixed(1) + ' cm to ' + best.who + ' at ' + h.worldToLocal(new T.Vector3(...best.at)).toArray().map(x => (x / S).toFixed(2)).join(','))); }
    return 'TORCH ' + out.join(' ; '); };
  Kit.label = i => { let t; try { t = torch(); } catch (e) { t = 'TORCH ERROR ' + e.message; } return (was ? was(i) : '') + ' | ' + t; };
};
if (require.main === module) { const dir = process.argv[2]; for (const n of fs.readdirSync(dir)) { const f = path.join(dir, n, 'run.json'); if (!fs.existsSync(f)) continue; const R = JSON.parse(fs.readFileSync(f, 'utf8')), W = {}; let bad = 0;
    for (const s of R.steps) { const t = String(s.label).split('TORCH ')[1]; if (!t || /^ERROR/.test(t)) { bad++; if (bad === 1) console.log(n, s.label); continue; } for (const e of t.split(' ; ')) { const m = e.match(/^(.*) = (-?[\d.]+) cm to (.*) at (.*)$/); if (!m) continue; const k = m[1] + ' -> ' + m[3], v = W[k] || (W[k] = { g: 1e9, n: 0, into: 0 }); v.n++; if (+m[2] < 0) v.into++; if (+m[2] < v.g) Object.assign(v, { g: +m[2], step: s.step, at: m[4] }); } }
    console.log(n + ': ' + R.steps.length + ' steps, ' + bad + ' without a figure'); for (const [k, v] of Object.entries(W)) console.log('  ' + k + ': least gap ' + v.g + ' cm at step ' + v.step + ', nearest on ' + v.n + ' steps, into it on ' + v.into + ' (head space ' + v.at + ')'); }
} else for (const n of ['wire-hang', 'door-sit', 'three-up']) { const s = require('./kit/scenes/' + n + '.js'), o = s.setup; s.setup = `(() => { const r = (${o})(); (${SETUP})(); return r; })`; }
