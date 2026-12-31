// Workbench, the node side. TOOLS ONLY. The page is bench.html + bench-page.js in this folder; a browser will not let a page read the game's files from file://, so it is served.
//
//   node handover/tools/bench/bench.js serve [--root worktree] [--port 8765] [--lan]
//        Serves the game of a worktree (default: the worktree this file is in) and prints the address of the page. Where that worktree has no handover/tools/bench or
//        handover/tools/kit of its own, this checkout's are laid over it (the rule kit/boot.js uses for the measuring tools), so any branch's body can be put on the bench unmerged.
//        --lan answers other devices on the network too (a tablet): it shows them the whole worktree, so only on a network you trust.
//   node handover/tools/bench/bench.js shot [--root worktree] [--out folder] [--look a,b|all] [--pose a,b|all] [--prop crate] [--prop-at right,up,front] [--own] [--gear] [--dry] [--balls] [--no-pics] [--viewport 956x440] [--touch] [--scene name --steps 60 --every 20] [--game] [--rewind]
//        Headless, through the kit's Boot.launch(): opens the page, takes front / side / back / other pictures and the measures, writes result.json and table.txt. Exit 0 = the page
//        started, ran with no page error and clipping was measured in every cell (n/m in the table = not measured, never clean). It is NOT "the move is right".
//   node handover/tools/bench/bench.js list [--root worktree]      looks, poses and scenes the page offers for that worktree
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const HERE = __dirname, MINE = path.resolve(HERE, '..', '..', '..'), Boot = require(path.join(HERE, '..', 'kit', 'boot.js')), fwd = Boot.fwd;
const A = process.argv.slice(2), cmd = A[0] && !A[0].startsWith('--') ? A[0] : 'serve', opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : true; };
const ROOT = path.resolve(opt('root', MINE));
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', woff2: 'font/woff2', ico: 'image/x-icon' };
const git = (root, ...a) => { try { return cp.execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };

// the scenes the kit of the served worktree has (its own first, this checkout's where it has none)
function scenes() {
  const seen = new Map(); for (const base of [MINE, ROOT]) { const dir = path.join(base, 'handover', 'tools', 'kit', 'scenes'); if (!fs.existsSync(dir)) continue; for (const f of fs.readdirSync(dir)) { if (!/\.js$/.test(f) || f[0] === '_' || f === 'MAP.js') continue; try { const p = path.join(dir, f); delete require.cache[require.resolve(p)]; const s = require(p); if (s && s.name && s.setup) seen.set(s.name, { name: s.name, title: s.title || s.name, area: s.area || '', mission: s.mission || 'trawler', weather: s.weather || 'squall', steps: s.steps || 0 }); } catch (e) { /* not a scene */ } } }
  return [...seen.values()].sort((a, b) => (a.area + a.name).localeCompare(b.area + b.name));
}
function info() { return { root: fwd(ROOT), branch: git(ROOT, 'rev-parse', '--abbrev-ref', 'HEAD'), commit: git(ROOT, 'rev-parse', '--short', 'HEAD'), dirty: !!git(ROOT, 'status', '--porcelain', '--untracked-files=no'), bench: git(MINE, 'rev-parse', '--abbrev-ref', 'HEAD') + ' ' + git(MINE, 'rev-parse', '--short', 'HEAD'), own: fs.existsSync(path.join(ROOT, 'handover', 'tools', 'bench', 'bench.html')) && ROOT !== MINE }; }

function serve(port, host) {
  const srv = http.createServer((req, res) => {
    let u; try { u = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
    const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };
    if (u === '/') { res.writeHead(302, { Location: '/handover/tools/bench/bench.html' }); return res.end(); }
    if (u === '/handover/tools/bench/scenes.json') return send(200, TYPES.json, JSON.stringify(scenes()));
    if (u === '/handover/tools/bench/info.json') return send(200, TYPES.json, JSON.stringify(info()));
    const rel = path.normalize(u).replace(/^[\\/]+/, ''); if (rel.split(/[\\/]/).includes('..') || rel.split(/[\\/]/).some(s => s === '.git')) return send(403, 'text/plain', 'no');
    // the bench's own page always comes from this checkout (it is the tool being run); every other tool file is the worktree's own where it has one
    const bench = /^handover[\\/]tools[\\/]bench[\\/]/.test(rel), tool = /^handover[\\/]tools[\\/]/.test(rel), tries = bench ? [MINE, ROOT] : tool ? [ROOT, MINE] : [ROOT];
    for (const base of tries) { const f = path.join(base, rel); if (fs.existsSync(f) && fs.statSync(f).isFile()) return fs.readFile(f, (e, b) => e ? send(500, 'text/plain', String(e)) : send(200, TYPES[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream', b)); }
    send(404, 'text/plain', 'not found: ' + u);
  });
  return new Promise((ok, no) => { srv.once('error', no); srv.listen(port, host, () => ok(srv)); });
}

(async () => {
  if (!fs.existsSync(path.join(ROOT, 'index.html'))) { console.error('bench: no game at ' + fwd(ROOT) + ' (index.html not found)'); process.exit(2); }
  if (cmd === 'serve') {
    const port = +opt('port', 8765), lan = !!opt('lan', false), srv = await serve(port, lan ? '0.0.0.0' : '127.0.0.1'), i = info();
    console.log('workbench: the game of ' + i.root + ' (' + i.branch + ' ' + i.commit + (i.dirty ? ', with uncommitted changes' : '') + '), bench ' + i.bench);
    console.log('open  http://localhost:' + srv.address().port + '/handover/tools/bench/bench.html' + (lan ? '   (other devices: this machine\'s address, port ' + srv.address().port + ')' : ''));
    console.log('a move: add ?move=<name>   scenes: ' + scenes().map(s => s.name).join(' ')); console.log('Ctrl+C stops it.'); return;
  }
  const srv = await serve(0, '127.0.0.1'), base = 'http://127.0.0.1:' + srv.address().port + '/handover/tools/bench/bench.html', b = await Boot.launch({ root: ROOT }), errors = [];
  const open = async q => { const vp = String(opt('viewport', '1280x720')).split('x').map(Number), c = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, ...(opt('touch', false) ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) }), p = await c.newPage(); p.setDefaultTimeout(600000); p.on('pageerror', e => errors.push('ERR ' + String(e.message).split('\n')[0])); p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push('CON ' + m.text().slice(0, 300)); });
    await p.goto(base + (q ? '?' + q : '')); await p.waitForFunction('globalThis.Bench && (Bench.ready || Bench.error)'); const err = await p.evaluate(() => Bench.error); if (err) throw new Error(err); return { p, close: () => c.close() }; };
  let code = 0;
  try {
    if (cmd === 'list') { const g = await open(''), l = await g.p.evaluate(() => Bench.lists()); console.log('looks (' + l.looks.length + '): ' + l.looks.join(' ')); console.log('poses (' + (l.poses.length - 1) + '): ' + l.poses.filter(Boolean).join(' ')); console.log('props: ' + l.props.filter(Boolean).join(' ')); console.log('scenes: ' + scenes().map(s => s.name + ' [' + s.mission + ']').join('  ')); await g.close(); }
    else if (cmd === 'scenes') { console.log(JSON.stringify(scenes())); /* for a static site with no server: > handover/tools/bench/scenes.json */ }
    else if (cmd === 'shot') {
      const out = path.resolve(opt('out', path.join(ROOT, 'handover', 'bench-out'))); fs.mkdirSync(out, { recursive: true }); const res = { ...info(), when: new Date().toISOString(), cells: [] }, lines = [], VIEWS = ['front', 'side', 'back', 'other'];
      const shoot = async (g, stem) => { const pics = {}; for (const v of VIEWS) { await g.p.evaluate(v => { Bench.view(v); }, v); const n = stem + '-' + v + '.png'; await g.p.screenshot({ path: path.join(out, n) }); pics[v] = n; } return pics; };
      const nm = m => (m.measured && m.measured.clip ? (m.clip || []).length : 'n/m') + ' clip, ' + (m.measured && m.measured.joints ? (m.joints || []).length : 'n/m') + ' joint', unmeasured = m => !(m.measured && m.measured.clip);
      const tell = m => (m.clip || []).map(l => '    CLIP ' + l.a + ' in ' + l.b + ': ' + l.cm + ' cm').concat((m.joints || []).map(j => '    JOINT ' + j.who + ' ' + j.joint + ' ' + j.kind + ' ' + j.value + ' ' + (j.unit || '') + ' (limit ' + j.limit + ')'));
      const scene = opt('scene', '');
      if (scene) { const g = await open('move=' + encodeURIComponent(scene)), N = +opt('steps', 60), every = +opt('every', 20);
        if (opt('balls', false)) console.log('  solids: ' + JSON.stringify(await g.p.evaluate(async () => { Bench.solids(true); await new Promise(r => setTimeout(r, 1500)); return Bench.solids(true); })));
        for (let i = 0; i <= N; i += every) { const m = await g.p.evaluate(n => n ? Bench.step(n) : Bench.measure(), i ? every : 0), stem = scene + '-' + String(m.step).padStart(4, '0'), pics = await shoot(g, stem); res.cells.push({ scene, step: m.step, label: m.label, clip: m.clip, joints: m.joints, pics }); lines.push('MOVE ' + scene + ' step ' + m.step + ' ' + (m.label || '') + ': ' + nm(m), ...tell(m)); if (unmeasured(m)) code = 1; }
        const m = await g.p.evaluate(() => Bench.measure()); res.worst = m.worst; res.jointList = m.jointList; res.notes = m.notes; res.who = m.who; lines.push('  worst over the steps run: ' + (m.worst || []).length + ' clip pairs, ' + (m.jointList || []).length + ' joint lines', ...(m.notes || []).map(n => '  note: ' + n));
        const snapPic = async (n, what) => { await g.p.screenshot({ path: path.join(out, n) }); lines.push('  ' + what + ': ' + n); };
        if (opt('game', false)) { await g.p.evaluate(() => Bench.camera('game')); await snapPic(scene + '-ingame.png', 'in-game view (the game\'s own camera and screen)'); await g.p.evaluate(() => { const d = document.getElementById('b-drag'), ev = (t, x, y) => d.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: y, button: 0, bubbles: true })); try { ev('pointerdown', 600, 300); ev('pointermove', 760, 330); ev('pointerup', 760, 330); } catch (e) { /* no pointer events here */ } }); await snapPic(scene + '-ingame-turned.png', 'in-game view after a drag of 160 px'); await g.p.evaluate(() => { Bench.camera('follow'); Bench.view({ yaw: Math.PI * .75, pitch: .35, dist: 5.5 }); Bench.camera('fixed'); const d = document.getElementById('b-drag'), ev = (t, x, y) => d.dispatchEvent(new PointerEvent(t, { pointerId: 8, clientX: x, clientY: y, button: 0, shiftKey: true, bubbles: true })); try { ev('pointerdown', 600, 300); ev('pointermove', 480, 360); ev('pointerup', 480, 360); } catch (e) { /* no pointer events here */ } }); await snapPic(scene + '-free-slid.png', 'free camera, fixed, slid 120 px left and 60 px down with Shift+drag'); await g.p.evaluate(() => Bench.camera('follow')); }
        if (opt('rewind', false)) { // the timeline: back to the middle (a picture), the round trip thing for thing, then on for 20 steps and the same against a second page that never went back
          const at = await g.p.evaluate(() => Bench.measure().step), r = await g.p.evaluate(() => Bench.rewindCheck()); lines.push('  REWIND round trip (first step, middle, back to the last): ' + JSON.stringify(r)); if (!r.ok) code = 1;
          const mid = await g.p.evaluate(() => Bench.seek((Bench.measure().recorded - 1) >> 1).step); await g.p.evaluate(() => Bench.view('other')); await snapPic(scene + '-rewound-' + String(mid).padStart(4, '0') + '.png', 'rewound to step ' + mid + ' of ' + at);
          const sum = n => { Bench.seek(1e9); Bench.step(n); const m = Bench.measure(); return JSON.stringify([m.step, Kit.state(), m.worst, m.jointList]); }, a = await g.p.evaluate(sum, 20), g2 = await open('move=' + encodeURIComponent(scene)), b = await g2.p.evaluate(n => { Bench.step(n); const m = Bench.measure(); return JSON.stringify([m.step, Kit.state(), m.worst, m.jointList]); }, at + 20); await g2.close();
          lines.push('  REWIND then on 20 steps, against a run of ' + (at + 20) + ' steps that never went back: ' + (a === b ? 'SAME (every joint of everybody watched, the clip pairs and the joint lines)' : 'DIFFERENT')); if (a !== b) code = 1; }
        await g.close(); }
      else { const g = await open(''), L = await g.p.evaluate(() => Bench.lists()), looks = opt('look', 'swimmer') === 'all' ? L.looks : String(opt('look', 'swimmer')).split(','), poses = opt('pose', '') === 'all' ? L.poses : String(opt('pose', '')).split(','), prop = opt('prop', '') === true ? '' : opt('prop', '');
        for (const look of looks) for (const pose of poses) { let m; try { m = await g.p.evaluate(o => Bench.stand(o), { look, pose, prop, balls: !!opt('balls', false), propAt: opt('prop-at', '') && opt('prop-at', '') !== true ? String(opt('prop-at')).split(',').map(Number) : undefined, own: !!opt('own', false), gear: !!opt('gear', false), dry: !!opt('dry', false) }); } catch (e) { lines.push('STAND ' + look + ' ' + (pose || 'as placed') + ': BROKE ' + String(e.message).split('\n')[0]); code = 1; continue; }
          const stem = look + '-' + (pose || 'placed') + (prop ? '-' + prop : '') + (opt('balls', false) ? '-balls' : ''), pics = opt('no-pics', false) ? {} : await shoot(g, stem); res.cells.push({ look, pose, prop, clip: m.clip, joints: m.joints, error: m.error, notes: m.notes, pics }); lines.push('STAND ' + look + ' ' + (pose || 'as placed') + (prop ? ' + ' + prop : '') + ': ' + nm(m) + (m.error ? '  [' + m.error + ']' : ''), ...tell(m), ...(m.notes || []).map(n => '    note: ' + n)); if (unmeasured(m)) code = 1; }
        if (opt('rewind', false)) { const r = await g.p.evaluate(() => { Bench.step(30); const a = JSON.stringify(Bench.measure().clip); const r = Bench.rewindCheck(); Bench.seek(0); Bench.seek(1e9); r.sameMeasure = JSON.stringify(Bench.measure().clip) === a; return r; }); lines.push('  REWIND round trip on the stage (30 steps): ' + JSON.stringify(r)); if (!r.ok || !r.sameMeasure) code = 1; await g.p.evaluate(() => Bench.seek(10)); await g.p.screenshot({ path: path.join(out, 'stand-rewound.png') }); lines.push('  rewound picture: stand-rewound.png'); }
        await g.close(); }
      res.errors = errors; lines.unshift('WORKBENCH ' + res.branch + ' ' + res.commit + (res.dirty ? ' (uncommitted changes)' : '') + ', bench ' + res.bench + ', ' + res.when); lines.push('page errors: ' + errors.length, ...errors.slice(0, 20).map(e => '  ' + e), 'pictures and result.json: ' + fwd(out));
      fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(res)); fs.writeFileSync(path.join(out, 'table.txt'), lines.join('\r\n') + '\r\n'); console.log(lines.join('\n'));
    } else { console.error('bench: serve | shot | list'); code = 2; }
  } catch (e) { console.error('bench: ' + (e.message || e)); for (const l of errors.slice(0, 20)) console.error('  ' + l); code = 1; }
  if (errors.length) code = code || 1;
  await b.close(); srv.close(); process.exit(code);
})();
