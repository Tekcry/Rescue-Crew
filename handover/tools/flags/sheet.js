// One review sheet for a run: the frames worth a person's eyes first, enlarged, then an index of EVERY frame.
//   node handover/tools/flags/sheet.js <run folder> [--out <folder>] [--max-tier 1|2|3] [--no-render] [--skip CODE,CODE]
// Writes <out>/review.html, <out>/review-1.png, review-2.png ... and <out>/flags.json. Default <out> is the run folder.
// Needs playwright (for the PNG pages): export NODE_PATH="C:/Users/Micha/RescueCrew/rc-climb/node_modules"
const fs = require('fs'), path = require('path'), lib = require('./lib.js'), { args, summary, plain } = require('./flag.js');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const W = 2000, PAD = 16, GAP = 12, CELL = (W - 2 * PAD - GAP) / 2, INDEX_COLS = 12, INDEX_LABEL = 120, INDEX_MAX_H = 2500;
const SECTION = { 1: 'A. Measured faults - and CAMERA frames, which are picture faults, not body faults', 2: 'B. Worth a look: deepest clipping, nearest miss, greatest change', 3: 'C. Key poses: judge technique, contact, weight and limbs here' };
const TIER = { 1: 'fault', 2: 'look', 3: 'key pose' };

function build(M, out, o = {}) {
  const maxTier = o.maxTier || 3, src = f => { const r = path.relative(out, f); return (path.isAbsolute(r) ? 'file:///' + f.replace(/\\/g, '/') : r.replace(/\\/g, '/')).split('/').map((p, i) => /^(file:|[A-Za-z]:)$/.test(p) || p === '' ? p : encodeURIComponent(p)).join('/'); };
  const rel = f => path.relative(M.run, f).replace(/\\/g, '/'), T = M.totals, pages = [];
  const tag = f => `<span class="tag ${f.code === 'CAMERA' ? 'cam' : 't' + f.tier}">${f.code}</span>`;

  // ---- flagged steps, in the order a person should look ----
  const steps = M.scenes.flatMap((s, si) => s.steps.map(st => ({ s, si, st }))).sort((a, b) => a.st.tier - b.st.tier || a.si - b.si || a.st.step - b.st.step);
  const shown = steps.filter(x => x.st.tier <= maxTier && x.st.frames.length), unpictured = steps.filter(x => !x.st.frames.length), held = steps.filter(x => x.st.tier > maxTier && x.st.frames.length);
  const cell = (s, st, f) => {
    const mine = st.flags.filter(x => !x.view || x.view === f.view), other = st.flags.filter(x => x.view && x.view !== f.view);
    const t = (f.step * s.stepSeconds).toFixed(2), lab = s.labels[f.step] ?? f.label;
    return `<div class="cell tier${st.tier}"><div class="pic"><img src="${src(f.file)}"><div class="on"><b>${esc(s.name)}</b> &nbsp;|&nbsp; view <b>${esc(f.view)}</b> &nbsp;|&nbsp; step <b>${f.step}</b>${f.n ? ` (frame ${String(f.n).padStart(2, '0')})` : ''} &nbsp;|&nbsp; ${t} s${lab ? `<br><span class="lab">${esc(String(lab).slice(0, 110))}</span>` : ''}</div><div class="fn">${esc(rel(f.file))}</div></div>`
      + `<div class="why">${mine.map(x => `<div>${tag(x)} ${x.view ? '<i>this view:</i> ' : ''}${esc(x.reason)}</div>`).join('')}${other.length ? `<div class="dim">other views of this step: ${other.map(x => `${x.code} [${esc(x.view)}]`).join(', ')}</div>` : ''}</div></div>`;
  };
  let cur = null; const flush = () => { if (cur && cur.cells.length) pages.push({ kind: 'flag', title: SECTION[cur.tier], html: `<div class="grid">${cur.cells.join('')}</div>` }); cur = null; };
  for (const { s, st } of shown) {
    const cells = st.frames.map(f => cell(s, st, f));
    for (let i = 0; i < cells.length; i += 4) { const part = cells.slice(i, i + 4); if (!cur || cur.tier !== st.tier || cur.cells.length + part.length > 4) { flush(); cur = { tier: st.tier, cells: [] }; } cur.cells.push(...part); }
  }
  flush(); const flagPages = pages.length;
  if (unpictured.length) { const rows = unpictured.flatMap(({ s, st }) => st.flags.map(f => `<tr><td>${esc(s.name)}</td><td>${st.step}</td><td>${tag(f)}</td><td>${esc(f.reason)}</td></tr>`)); for (let i = 0; i < rows.length; i += 60) pages.push({ kind: 'text', title: 'Flagged, but NO PICTURE exists for the scene: nothing to look at, the fault is in the record only', html: `<table class="t"><tr><th>scene</th><th>step</th><th>flag</th><th>why</th></tr>${rows.slice(i, i + 60).join('')}</table>` }); }

  // ---- the index of every frame ----
  const bands = [], tw = Math.floor((W - 2 * PAD - INDEX_LABEL) / INDEX_COLS) - 6;
  for (const s of M.scenes) {
    const ps = s.pictured, ratio = (s.frames.find(f => f.w) || s.overviews.find(f => f.w) || { w: 16, h: 10 }), th = Math.round(tw * ratio.h / ratio.w);
    const head = `<div class="sh"><b>${esc(s.name)}</b> ${esc(s.title.slice(0, 120))} <span class="dim">- ${s.frames.length} step pictures, ${s.steps.filter(x => x.frames.length).length} of ${ps.length} steps flagged</span></div>`;
    for (let i = 0; i < Math.max(1, ps.length); i += INDEX_COLS) {
      const cols = ps.slice(i, i + INDEX_COLS); if (!cols.length && !s.overviews.length) break;
      let h = (i === 0 ? 40 : 8) + 22, html = (i === 0 ? head : '') + (cols.length ? `<div class="row"><div class="vl"></div>${cols.map(st => `<div class="ch" style="width:${tw + 6}px">step ${st} <span class="dim">${esc(String(lib.phaseOf(s.labels[st] ?? '')).slice(0, 14))}</span></div>`).join('')}</div>` : '');
      if (cols.length) for (const v of s.views) {
        html += `<div class="row"><div class="vl">${esc(v)}</div>${cols.map(st => { const f = s.frames.find(x => x.step === st && x.view === v); if (!f) return `<div class="th none" style="width:${tw}px;height:${th}px"></div>`; const cam = f.codes.includes('CAMERA'); return `<div class="th ${f.flagged ? 'f' + f.tier : ''} ${cam ? 'fcam' : ''}" style="width:${tw}px;height:${th}px"><img src="${src(f.file)}">${f.flagged ? `<span>${esc(f.codes.join(' ') || 'step')}</span>` : ''}</div>`; }).join('')}</div>`; h += th + 8;
      }
      if (i + INDEX_COLS >= ps.length && s.overviews.length) { html += `<div class="row"><div class="vl">overview pictures</div>${s.overviews.map(f => `<div class="th" style="width:${tw}px;height:${th + 16}px"><img src="${src(f.file)}" style="height:${th}px"><em>${esc(f.view)}</em></div>`).join('')}</div>`; h += (th + 24) * Math.ceil(s.overviews.length / INDEX_COLS); }
      bands.push({ html, h });
    }
  }
  if (M.others.length) bands.push({ h: 60 + 20 * Math.ceil(M.others.length / 3), html: `<div class="sh"><b>Other pictures in the folder</b> <span class="dim">(strips and sheets made from the frames above; listed, not shown)</span></div><div class="others">${M.others.map(f => `<span>${esc(rel(f))}</span>`).join('')}</div>` });
  let acc = [], hh = 0; const flushI = () => { if (acc.length) pages.push({ kind: 'index', title: 'Index of EVERY frame. Outlined = flagged (red fault, purple camera, amber look, blue key pose). Rows are views, columns are steps.', html: acc.join('') }); acc = []; hh = 0; };
  for (const b of bands) { if (hh + b.h > INDEX_MAX_H) flushI(); acc.push(b.html); hh += b.h; } flushI();

  // ---- the first page ----
  const total = pages.length + 1 + Math.max(0, Math.ceil((M.scenes.length - 12) / 30)), byCode = M.rules.map(r => ({ r, n: T.byCode[r.code] || { steps: 0, frames: 0 } }));
  const sceneRow = s => { const tiers = [1, 2, 3].map(t => s.steps.filter(x => x.tier === t).map(x => x.step)); const m = s.measured;
    return `<tr><td><b>${esc(s.name)}</b><br><span class="dim">${esc(s.title.slice(0, 80))}</span></td><td>${s.views.length}: ${esc(s.views.join(', '))}</td><td>${s.stepsRun}</td><td>${s.frames.length}${s.overviews.length ? ' + ' + s.overviews.length : ''}</td><td>${s.steps.length} of ${s.pictured.length}</td>`
      + `<td>${tiers[0].length ? `<span class="tag t1">fault</span> ${tiers[0].join(', ')}<br>` : ''}${tiers[1].length ? `<span class="tag t2">look</span> ${tiers[1].join(', ')}<br>` : ''}${tiers[2].length ? `<span class="tag t3">key</span> ${tiers[2].join(', ')}` : ''}</td>`
      + `<td>clipping: ${m.clipEveryStep ? 'every step' : m.clipAtPictures ? '<b>pictured steps only</b>' : '<b>NOT measured</b>'}<br>joints: ${m.joints ? 'yes' : '<b>NOT measured</b>'}<br>planted limbs: ${m.slide ? 'yes' : '<b>NOT measured</b>'}</td></tr>`; };
  const sceneHead = '<tr><th>scene</th><th>views</th><th>steps run</th><th>pictures (+ overview)</th><th>steps flagged</th><th>flagged steps</th><th>what the record measured</th></tr>';
  const parts = [...new Set(M.scenes.flatMap(s => s.measured.parts))], bodies = parts.filter(p => /: /.test(p)), things = parts.filter(p => !/: /.test(p)), people = [...new Set(bodies.map(p => p.split(': ')[0]))];
  const notes = M.scenes.flatMap(s => s.notes.map(n => `<li><b>${esc(s.name)}</b>: ${esc(n)}</li>`)).concat(M.notes.map(n => `<li>${esc(n)}</li>`));
  const first = `<div class="big">${T.flaggedFrames} of ${T.frames} step pictures flagged <span class="dim">(${T.flaggedSteps} of ${T.picturedSteps} pictured steps, every view of a flagged step is shown)</span></div>`
    + `<div class="cols"><div><table class="t"><tr><th>count</th><th></th></tr><tr><td>${T.scenes}</td><td>scenes</td></tr><tr><td>${T.stepsRun}</td><td>steps run (sum over scenes)</td></tr><tr><td>${T.frames}</td><td>step pictures</td></tr><tr><td>${T.overviews}</td><td>overview pictures (in the index)</td></tr><tr><td>${T.others}</td><td>strips and sheets (listed in the index)</td></tr>`
    + T.byTier.map(t => `<tr><td>${t.steps} steps / ${t.frames} pictures</td><td><span class="tag t${t.tier}">${TIER[t.tier]}</span> ${esc(SECTION[t.tier])}${t.tier > maxTier ? ' <b>- NOT ENLARGED in this sheet (--max-tier), outlined in the index only</b>' : ''}</td></tr>`).join('')
    + `<tr><td>${flagPages}</td><td>enlarged pages, then ${pages.length - flagPages} index and list pages</td></tr></table></div>`
    + `<div><table class="t"><tr><th>flag</th><th>steps</th><th>pictures</th><th>what it means</th></tr>${byCode.map(({ r, n }) => `<tr class="${n.steps ? '' : 'dim'}"><td><span class="tag ${r.code === 'CAMERA' ? 'cam' : 't' + r.tier}">${r.code}</span></td><td>${n.steps}</td><td>${n.frames}</td><td>${esc(r.means)}</td></tr>`).join('')}</table></div></div>`
    + `<div class="warn"><b>What this sheet CANNOT judge - a clean sheet is not an accepted move (ACCEPTANCE-GATE.md):</b><ul>${lib.CANNOT.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>`
    + (M.unmeasured.length ? `<div class="warn"><b>Not measured, by the run's own notes - look for these by eye in every view:</b><ul>${M.unmeasured.slice(0, 12).map(u => `<li>${esc(u)}</li>`).join('')}</ul></div>` : '')
    + `<div class="box"><b>Parts the clipping record measured</b> (anything drawn that is not in this list was not measured): ${parts.length ? `${people.length} bodies (${esc(people.join(', '))}); ${esc(things.join('; ') || 'no gear or surfaces named')}` : 'the record does not list its parts'}</div>`
    + `<table class="t">${sceneHead}${M.scenes.slice(0, 12).map(sceneRow).join('')}</table>`
    + (notes.length ? `<div class="box"><b>Notes from the records</b><ul>${notes.slice(0, 40).join('')}</ul>${notes.length > 40 ? `<div class="dim">and ${notes.length - 40} more in flags.json</div>` : ''}</div>` : '')
    + `<div class="dim">Limits: clipping ${M.limits.clipCm} cm, planted limb ${M.limits.slideCm} cm, joint jump ${M.limits.jumpCm} cm, wire ${M.limits.wireCm} cm, CAMERA at ${M.limits.flatShare * 100}% one colour or spread under ${M.limits.flatSpread}. Order: faults, then worth a look, then key poses, then the index. Made ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC by handover/tools/flags/sheet.js.</div>`;
  const firsts = [{ kind: 'first', title: `Review sheet - ${M.run}`, html: first }];
  for (let i = 12; i < M.scenes.length; i += 30) firsts.push({ kind: 'text', title: 'Scenes, continued', html: `<table class="t">${sceneHead}${M.scenes.slice(i, i + 30).map(sceneRow).join('')}</table>` });
  const all = [...firsts, ...pages];
  const css = `body{margin:0;background:#000;font:18px/1.3 Arial,Helvetica,sans-serif;color:#eee}.page{width:${W}px;box-sizing:border-box;padding:${PAD}px;background:#14171c;margin:0 0 24px}
.ph{display:flex;justify-content:space-between;align-items:baseline;font-size:26px;font-weight:700;padding:0 0 12px}.ph span{font-size:18px;font-weight:400;color:#9aa}
.grid{display:grid;grid-template-columns:${CELL}px ${CELL}px;gap:${GAP}px}.cell{background:#1e232b;border-top:6px solid #555}.cell.tier1{border-color:#e5484d}.cell.tier2{border-color:#f5a524}.cell.tier3{border-color:#3b9eff}
.pic{position:relative}.pic img{display:block;width:100%}.on{position:absolute;left:0;top:0;background:rgba(0,0,0,.78);padding:6px 10px;font-size:21px;max-width:96%}.on .lab{font-size:16px;color:#cde}.fn{position:absolute;right:0;bottom:0;background:rgba(0,0,0,.7);padding:2px 8px;font-size:14px;color:#bbb}
.why{padding:8px 10px;font-size:18px;min-height:52px}.why div{margin:2px 0}.dim{color:#8a93a0}tr.dim td{color:#6f7782}
.tag{display:inline-block;font-weight:700;font-size:14px;padding:1px 7px;border-radius:4px;color:#000;vertical-align:1px}.t1{background:#e5484d;color:#fff}.t2{background:#f5a524}.t3{background:#3b9eff}.cam{background:#b06cf0}
.big{font-size:40px;font-weight:700;margin:4px 0 14px}.big .dim{font-size:20px;font-weight:400}.cols{display:grid;grid-template-columns:780px 1fr;gap:20px;align-items:start}
table.t{border-collapse:collapse;width:100%;margin:0 0 14px}table.t td,table.t th{border:1px solid #333a45;padding:5px 8px;text-align:left;vertical-align:top;font-size:17px}table.t th{background:#232a33}
.warn{border:2px solid #f5a524;padding:8px 14px;margin:0 0 14px;background:#2a2416}.warn ul,.box ul{margin:6px 0 2px;padding-left:24px}.box{border:1px solid #333a45;padding:8px 14px;margin:0 0 14px}
.sh{font-size:20px;padding:14px 0 6px}.row{display:flex;align-items:center}.vl{width:${INDEX_LABEL}px;flex:none;font-size:15px;color:#cde;overflow:hidden}.ch{font-size:13px;text-align:center;white-space:nowrap;overflow:hidden;height:20px}
.th{position:relative;margin:1px;border:2px solid #2b313a;flex:none;overflow:hidden;background:#000}.th img{width:100%;display:block}.th.none{border-style:dashed}.th.f1{border-color:#e5484d}.th.f2{border-color:#f5a524}.th.f3{border-color:#3b9eff}.th.fcam{border-color:#b06cf0}
.th span{position:absolute;left:0;bottom:0;background:rgba(0,0,0,.8);font-size:10px;padding:0 3px;color:#fff}.th em{font-size:11px;font-style:normal;color:#9aa;display:block;white-space:nowrap}.others span{display:inline-block;width:32%;font-size:14px;color:#9aa}`;
  const html = `<!doctype html><meta charset="utf-8"><title>Review sheet - ${esc(path.basename(M.run))}</title><style>${css}</style>` + all.map((p, i) => `<div class="page ${p.kind}" id="p${i + 1}"><div class="ph"><div>${esc(p.title)}</div><span>${esc(path.basename(M.run))} - page ${i + 1} of ${all.length}</span></div>${p.html}</div>`).join('\n');
  return { html, pages: all.length, flagPages, held: held.length, unpictured: unpictured.length };
}

async function render(out, n) {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { throw new Error('playwright not found: review.html is written, the PNG pages are not. Set NODE_PATH, e.g. export NODE_PATH="C:/Users/Micha/RescueCrew/rc-climb/node_modules"'); }
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: 1400 }, deviceScaleFactor: 1 });
  await p.goto('file:///' + path.join(out, 'review.html').replace(/\\/g, '/'), { waitUntil: 'load', timeout: 300000 });
  const broken = await p.evaluate(() => [...document.images].filter(i => !i.naturalWidth).map(i => i.getAttribute('src')));
  for (let i = 1; i <= n; i++) await p.locator('#p' + i).screenshot({ path: path.join(out, `review-${i}.png`), timeout: 120000 });
  await b.close(); return broken;
}

if (require.main === module) (async () => {
  const o = args(process.argv.slice(2)); if (!o._[0]) { console.error('usage: node sheet.js <run folder> [--out <folder>] [--max-tier 1|2|3] [--no-render] [--skip CODE,CODE]'); process.exit(2); }
  const out = path.resolve(o.out || o._[0]); fs.mkdirSync(out, { recursive: true });
  const M = lib.run(o._[0], { skip: o.skip, log: m => console.error(m) }), r = build(M, out, o);
  fs.writeFileSync(path.join(out, 'flags.json'), JSON.stringify(plain(M), null, 1)); fs.writeFileSync(path.join(out, 'review.html'), r.html);
  for (const e of fs.readdirSync(out)) { const m = /^review-(\d+)\.png$/.exec(e); if (m && +m[1] > r.pages) fs.unlinkSync(path.join(out, e)); } // pages left by an earlier, longer sheet
  console.log(summary(M).split('\n').slice(0, 5).join('\n'));
  if (!o['no-render']) { const broken = await render(out, r.pages); if (broken.length) console.log(`WARNING: ${broken.length} pictures did not load in the sheet: ${broken.slice(0, 5).join(', ')}`); }
  console.log(`\n${path.join(out, 'review.html')}\n${o['no-render'] ? 'PNG pages not rendered (--no-render)' : `review-1.png to review-${r.pages}.png`}: 1 first page, ${r.flagPages} enlarged pages, the rest index and lists` + (r.held ? `\n${r.held} flagged steps above --max-tier are NOT enlarged (index only)` : '') + (r.unpictured ? `\n${r.unpictured} flagged steps have no picture: listed in text` : ''));
})().catch(e => { console.error(e.message || e); process.exit(1); });
module.exports = { build, render };
