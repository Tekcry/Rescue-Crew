// For a browser test that is not itself written for a machine without a graphics card: node --require ./test/lib/soft-page.js test/jump.js, with SOFT=1. test/release.js does this for jump.
// Every page it opens gets a quarter of the dots, low quality, and its pictures are ordered and not filled in (test/lib/soft.js, blind). For tests that do not judge the picture only.
const soft = require('./soft.js');
if (soft.soft) { let P = null; try { P = require('playwright'); } catch (e) { /* the test says so itself */ }
  if (P) { const launch = P.chromium.launch.bind(P.chromium); P.chromium.launch = async (...a) => { const b = await launch(...a), page = b.newPage.bind(b); b.newPage = async (o = {}) => { const p = await page(o.viewport ? { ...o, viewport: soft.size(o.viewport.width, o.viewport.height) } : o); await soft.blind(p);
    await p.addInitScript(low => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'rescue-crew.opt') try { v = JSON.stringify({ ...JSON.parse(v), ...low }); } catch (e) { /* as it is */ } return set.call(this, k, v); }; }, soft.low); return p; }; return b; }; } }
