// preview-check.js <url-or-name> : loads a preview page headless and prints its label and `errors 0 []`, as review1/live.js does for the live game.
// A bare name means the published preview: https://tekcry.github.io/Rescue-Crew/preview/<name>/ . A URL (for example http://127.0.0.1:8123/preview/<name>/) is used as given.
// Playwright lives only in rc-climb:  export NODE_PATH="C:/Users/Micha/RescueCrew/rc-climb/node_modules"
// Also proves, in the page, that saved data goes under the preview's own keys and that online room names carry the preview's prefix (no network used for that).
// Exit code 0 only when the label is a PREVIEW label, there are no errors and both isolation checks pass.
const { chromium } = require('playwright');
const arg = process.argv[2]; if (!arg) { console.error('usage: node handover/tools/preview-check.js <url-or-name> [picture.png]'); process.exit(2); }
const url = /^https?:\/\//.test(arg) ? arg : `https://tekcry.github.io/Rescue-Crew/preview/${arg}/`, shot = process.argv[3];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push('console ' + m.text())); p.on('requestfailed', r => errs.push('failed ' + r.url()));
  const res = await p.goto(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 }); await p.waitForTimeout(3000);
  if (!res || !res.ok()) errs.push('status ' + (res && res.status()));
  const label = await p.textContent('#ver').catch(() => null), tag = await p.textContent('#pvTag').catch(() => null);
  const iso = await p.evaluate(async () => {
    const P = window.PREVIEW; if (!P) return { storage: 'NO SHIM', rooms: 'NO SHIM' };
    const raw = k => Object.getOwnPropertyNames(localStorage).includes(k); // the real key names, past the shim
    localStorage.setItem('rescue-crew.pvcheck', '1'); const own = raw(P.storage + 'rescue-crew.pvcheck') && !raw('rescue-crew.pvcheck'); localStorage.removeItem('rescue-crew.pvcheck');
    const game = Object.getOwnPropertyNames(localStorage).filter(k => /rescue-crew/.test(k) && !k.startsWith('preview.'));
    let rooms; try { // a stand-in for the connection library: what names would the game's calls reach the introducer with
      window.Peer = function (id) { this.id = id; this.connect = function (to) { return to; }; }; const x = new window.Peer('rc-coop-TEST'), want = P.rooms + 'rc-coop-TEST';
      rooms = x.id === want && x.connect('rc-coop-TEST') === want && new window.Peer(undefined).id === undefined;
      await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => no(Error('vendor/peerjs.min.js did not load')); document.head.append(s); });
      rooms = rooms && window.Peer.preview === P.rooms; // the real library, once loaded, is wrapped too
    } catch (e) { rooms = 'FAILED ' + e.message; }
    return { storage: own && !game.length ? 'ok' : 'FAILED ' + JSON.stringify(game), rooms: rooms === true ? 'ok' : rooms || 'FAILED', prefix: P.storage, room: P.rooms };
  });
  console.log('url', url); console.log('label', label); console.log('tag shown', tag === label && await p.isVisible('#pvTag'));
  console.log('saved data', iso.storage, iso.prefix || ''); console.log('online rooms', iso.rooms, iso.room || '');
  console.log('errors', errs.length, errs.slice(0, 5));
  if (shot) await p.screenshot({ path: shot });
  await b.close();
  process.exit(/^PREVIEW /.test(label || '') && tag === label && !errs.length && iso.storage === 'ok' && iso.rooms === 'ok' ? 0 : 1);
})().catch(e => { console.error('preview-check failed:', e.message); process.exit(1); });
