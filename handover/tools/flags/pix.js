// Picture measures for the flag rules. No browser: the PNG and JPEG readers that ship inside playwright-core are used.
// stats(file) -> { w, h, g (Uint8Array, small grey copy), flat (0..1 share of the picture in its one commonest colour), spread (grey standard deviation) }
const fs = require('fs');
let U = null;
function codecs() {
  if (U) return U;
  try { U = require('playwright-core/lib/utilsBundle'); } catch (e) { throw new Error('playwright-core not found. Set NODE_PATH, e.g. export NODE_PATH="C:/Users/Micha/RescueCrew/rc-climb/node_modules"'); }
  if (!U.PNG || !U.jpegjs) throw new Error('this playwright-core has no PNG/JPEG reader in lib/utilsBundle');
  return U;
}
const GW = 160; // the small grey copy is this many samples wide
function decode(file) {
  const u = codecs(), b = fs.readFileSync(file);
  if (b[0] === 0x89) { const p = u.PNG.sync.read(b); return { w: p.width, h: p.height, d: p.data }; }
  const j = u.jpegjs.decode(b, { useTArray: true, maxMemoryUsageInMB: 1024 }); return { w: j.width, h: j.height, d: j.data };
}
function stats(file) {
  const { w, h, d } = decode(file), gh = Math.max(1, Math.round(GW * h / w)), g = new Uint8Array(GW * gh), hist = new Map();
  let sum = 0, sum2 = 0;
  for (let y = 0; y < gh; y++) for (let x = 0; x < GW; x++) {
    const sx = Math.min(w - 1, Math.floor((x + .5) * w / GW)), sy = Math.min(h - 1, Math.floor((y + .5) * h / gh)), i = (sy * w + sx) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
    const v = (r * 299 + gg * 587 + b * 114) / 1000; g[y * GW + x] = v; sum += v; sum2 += v * v;
    const key = (r >> 4) << 8 | (gg >> 4) << 4 | (b >> 4); hist.set(key, (hist.get(key) || 0) + 1);
  }
  const n = GW * gh, top = [...hist.entries()].sort((a, b) => b[1] - a[1])[0], mean = sum / n;
  return { w, h, g, gw: GW, gh, flat: +(top[1] / n).toFixed(3), flatColour: '#' + top[0].toString(16).padStart(3, '0'), spread: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(1), colours: hist.size };
}
// mean grey difference, 0..255, between two small copies of the same size (null when the sizes differ)
function change(a, b) { if (!a || !b || a.g.length !== b.g.length) return null; let s = 0; for (let i = 0; i < a.g.length; i++) s += Math.abs(a.g[i] - b.g[i]); return +(s / a.g.length).toFixed(2); }
module.exports = { stats, change, decode };
