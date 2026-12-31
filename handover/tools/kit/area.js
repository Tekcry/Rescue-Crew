// Tool kit: an area's own tests, lockstep and smoke in one go, one table.
//
//   node <rc-kit>/handover/tools/kit/area.js <area | changed> [more areas] [--root worktree] [--base main] [--jobs 3] [--no-smoke] [--no-lockstep] [--timeout seconds] [--out folder]
//
// Run from the root of the worktree to be checked (or give --root): its own test/ files are run. For each area: every test named in AREAS below that the worktree has,
// then test/same.js for the area's missions, with a full crew and as one person plus one AI (SOLO=1), then test/smoke.js once.
// A failing line that fails on main too (the handover's list, KNOWN below) prints as KNOWN and does not fail the run. Exit code 0 when nothing is FAIL or TIMEOUT.
// Logs: <out>/<test>.log, default out handover/kit-out/area.
const path = require('path'), fs = require('fs'), { spawn, execFileSync } = require('child_process');
const fwd = p => p.replace(/\\/g, '/');
// name, or "name arg arg". "space-*" is every test of the worktree whose name starts so. lockstep: the missions test/same.js is run for (storm, 90 s, as the release steps have it)
const AREAS = {
  heli: { tests: ['apart', 'hoist', 'wire-heli', 'winch-call', 'carry', 'strop', 'solo-winch', 'seats', 'skid', 'winch-pose', 'pilot-seat', 'seat-wheel', 'swimmers', 'dive-stays', 'joints door-sit seat-to-skid swim'], lockstep: ['sea', 'trawler'] },
  trawler: { tests: ['hull-climb', 'hull-clip', 'hull-prompt', 'climb', 'swimmers', 'orders-sea trawler', 'joints hull-climb'], lockstep: ['trawler'] },
  rest: { tests: ['limp', 'bodies', 'body', 'seats', 'carry'], lockstep: ['trawler'] },
  water: { tests: ['swimmers', 'dive-stays', 'joints swim'], lockstep: ['sea'] },
  deck: { tests: ['deck', 'orders-sea tanker', 'joints deck-run-turn'], lockstep: ['tanker'] },
  fire: { tests: ['axe', 'blaze', 'doors', 'escape', 'hose', 'lift-clip', 'lift-operator', 'nozzle', 'orders-fire', 'plights-fire', 'reel', 'respawn-fire', 'rope', 'shaft', 'fire squall 1', 'joints walk-flat boom-lift'], lockstep: ['fire'] },
  space: { tests: ['space-*', 'dead-*', 'dead', 'space', 'joints space-float space-hand-over-hand dead-float dead-hand-over-hand'], lockstep: ['space', 'dead'] }
};
// Fails on main too (feedback/HANDOVER-2026-12-31.md section 3). A test is KNOWN when every one of its failing lines matches; `any` marks a test whose miss is by chance on main
const KNOWN = [
  { test: 'orders-sea', line: /goes down into the sea in -1 s|then waits: down/, why: 'same on main' },
  { test: 'space-ship', line: /roof: and through into the station/, why: 'same on main' },
  { test: 'water', line: /./, max: 1, why: '1 line fails on main' },
  { test: 'hull-climb', line: /with somebody in hand there is no climb/, why: 'the test\'s swimmer never takes the person in tow; climb-fix is fixing the test' },
  { test: 'limp', line: /still at rest: 0\.50 m\/s/, why: 'fails on main a6bab8e every run; found by the kit 31 Dec, not in the handover list' },
  { test: 'hull-clip', line: /storm/, why: 'storm misses about one run in three on main; climb-fix is fixing it' }
];
const failLines = txt => txt.split(/\r?\n/).filter(l => /^\s*(FAIL|not ok)\b/.test(l) || /\b(TypeError|ReferenceError|RangeError|SyntaxError|Error:)/.test(l)).map(l => l.trim().slice(0, 220));

function expand(root, list) {
  const have = fs.readdirSync(path.join(root, 'test')).filter(f => /\.js$/.test(f)).map(f => f.slice(0, -3)), out = [];
  for (const e of list) { const [n, ...args] = e.split(' '); if (n.endsWith('*')) { for (const h of have) if (h.startsWith(n.slice(0, -1))) out.push({ name: h, test: h, args: [], env: {} }); } else out.push({ name: e, test: n, args, env: {}, absent: !have.includes(n) }); }
  return out;
}
function run(root, job, out, timeout) {
  return new Promise(done => { if (job.absent) return done({ ...job, status: 'absent', code: null, seconds: 0, lines: [] });
    const t0 = Date.now(), log = path.join(out, job.name.replace(/[^\w.-]+/g, '_') + (job.env.SOLO ? '_solo' : '') + '.log'); let txt = '', dead = false;
    const p = spawn(process.execPath, [path.join(root, 'test', job.test + '.js'), ...job.args], { cwd: root, env: { ...process.env, ...job.env } }), timer = setTimeout(() => { dead = true; p.kill(); }, timeout * 1000);
    p.stdout.on('data', d => txt += d); p.stderr.on('data', d => txt += d);
    p.on('close', code => { clearTimeout(timer); fs.writeFileSync(log, txt); const lines = failLines(txt), kn = KNOWN.filter(k => k.test === job.test); let status = dead ? 'TIMEOUT' : code === 0 ? 'ok' : 'FAIL', why = '';
      if (status === 'FAIL' && kn.length && lines.length && lines.every(l => kn.some(k => k.line.test(l))) && kn.every(k => !k.max || lines.length <= k.max)) { status = 'KNOWN'; why = kn[0].why; }
      done({ ...job, status, why, code, seconds: +((Date.now() - t0) / 1000).toFixed(1), lines: status === 'ok' ? [] : lines.length ? lines : txt.trim().split(/\r?\n/).slice(-3).map(l => l.slice(0, 220)), log }); }); });
}
async function pool(jobs, n, f) { const res = []; let next = 0; await Promise.all(Array.from({ length: n }, async () => { while (next < jobs.length) { const i = next++; res[i] = await f(jobs[i]); process.stdout.write(res[i].status === 'ok' ? '.' : res[i].status[0]); } })); return res; }

async function main() {
  const a = process.argv.slice(2), o = { jobs: 3, timeout: 900 }, words = []; for (let i = 0; i < a.length; i++) { const w = a[i]; if (w === '--root') o.root = a[++i]; else if (w === '--base') o.base = a[++i]; else if (w === '--jobs') o.jobs = +a[++i]; else if (w === '--timeout') o.timeout = +a[++i]; else if (w === '--out') o.out = a[++i]; else if (w === '--no-smoke') o.noSmoke = true; else if (w === '--no-lockstep') o.noLock = true; else words.push(w); }
  if (!words.length) { console.log('areas: ' + Object.keys(AREAS).join(' ') + ' (or: changed)\nusage: node area.js <area|changed> [--root worktree] [--jobs 3] [--no-smoke] [--no-lockstep] [--timeout seconds]'); process.exit(1); }
  const root = path.resolve(o.root || '.'), out = path.resolve(o.out || path.join(root, 'handover', 'kit-out', 'area')); fs.mkdirSync(out, { recursive: true });
  let areas = []; for (const w of words) { if (w === 'changed') { const MAP = require('./scenes/MAP.js'); let files = []; try { const mb = execFileSync('git', ['-C', root, 'merge-base', o.base || 'main', 'HEAD'], { encoding: 'utf8' }).trim(); files = execFileSync('git', ['-C', root, 'diff', '--name-only', mb], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean); } catch (e) { /* not a checkout */ } for (const f of files) for (const [re, to] of MAP) if (re.test(f)) areas.push(...(to.includes('all') ? Object.keys(AREAS) : to)); console.log(files.length + ' files differ from ' + (o.base || 'main')); } else if (AREAS[w]) areas.push(w); else { console.log('no area "' + w + '": ' + Object.keys(AREAS).join(' ')); process.exit(1); } }
  areas = [...new Set(areas)].filter(x => AREAS[x]); if (!areas.length) { console.log('nothing to run'); process.exit(0); }
  const seen = new Set(), jobs = []; for (const x of areas) for (const j of expand(root, AREAS[x].tests)) if (!seen.has(j.name)) { seen.add(j.name); jobs.push({ ...j, kind: 'test' }); }
  if (!o.noLock) for (const m of [...new Set(areas.flatMap(x => AREAS[x].lockstep))]) for (const solo of [false, true]) { if (solo && !['sea', 'trawler', 'tanker', 'rig', 'flood'].includes(m)) continue; /* one person plus one AI happens in the helicopter rescues only */ jobs.push({ name: 'same ' + m + ' storm 90' + (solo ? ' (one person + AI)' : ''), test: 'same', args: [m, 'storm', '90'], env: solo ? { SOLO: '1' } : {}, kind: 'lockstep' }); }
  const t0 = Date.now(); console.log('area ' + areas.join(' ') + ': ' + jobs.length + ' runs, ' + o.jobs + ' at a time' + (o.noSmoke ? '' : ', then smoke'));
  const res = await pool(jobs, o.jobs, j => run(root, j, out, o.timeout)); if (!o.noSmoke) { res.push(await run(root, { name: 'smoke', test: 'smoke', args: [], env: {}, kind: 'smoke' }, out, Math.max(o.timeout, 1200))); }
  const L = ['', 'KIT AREA  ' + areas.join(' ') + '  ' + fwd(root), 'run'.padEnd(52) + 'kind'.padEnd(10) + 'exit'.padStart(5) + 'seconds'.padStart(9) + '  result'];
  for (const r of res) L.push(r.name.padEnd(52) + r.kind.padEnd(10) + String(r.code === null ? '-' : r.code).padStart(5) + String(r.seconds).padStart(9) + '  ' + r.status + (r.why ? ' (' + r.why + ')' : ''));
  for (const r of res) if (!['ok', 'absent'].includes(r.status)) { L.push(''); L.push(r.name + ' - ' + r.status + ':'); for (const l of r.lines.slice(0, 12)) L.push('  ' + l); if (r.lines.length > 12) L.push('  ... ' + (r.lines.length - 12) + ' more in ' + fwd(r.log)); }
  const bad = res.filter(r => r.status === 'FAIL' || r.status === 'TIMEOUT'), c = s => res.filter(r => r.status === s).length;
  L.push(''); L.push(c('ok') + ' ok, ' + c('KNOWN') + ' KNOWN (fail on main too), ' + c('FAIL') + ' FAIL, ' + c('TIMEOUT') + ' TIMEOUT, ' + c('absent') + ' absent (this worktree has no such test). ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s. Logs: ' + fwd(out));
  const txt = L.join('\n'); fs.writeFileSync(path.join(out, 'table.txt'), txt + '\n'); console.log('\n' + txt); process.exit(bad.length ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e.stack || e); process.exit(2); });
module.exports = { AREAS, KNOWN };
