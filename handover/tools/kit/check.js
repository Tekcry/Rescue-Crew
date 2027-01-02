// Tool kit: ONE check command. For each chosen scene: clipping at every step (2 cm flat, body against body and every surface the scene names), the joint-limit list at every step,
// how far each planted hand or foot slides, a strip, and four views (front, side, back, the other player) at every strip frame and at every step the measures point at. One table at the end.
//
//   node <rc-kit>/handover/tools/kit/check.js <scene | area | changed | all> [more ...] [--out folder] [--root worktree] [--base main] [--no-flagged] [--no-pics] [--steps n] [--list] [--dry] [--no-sheet] [--sheet-tier 1|2|3] [--as "branch commit"]
//
// Run from the root of the worktree to be checked (or give --root): THAT worktree's game is run and THAT worktree's clipping.js, joints.js and anim-audit.js do the measuring.
// `changed` picks scenes from `git diff --name-only <base>` through scenes/MAP.js. Record: <out>/<scene>/run.json (format: feedback/status/kit-run-format.md). Exit code 0 when every scene passes.
// --everybody: joints (and, in space, clipping) of everyone in the scene, not only the watched bodies. The table then says so in a note.
// --as "branch commit": what to print as the branch and commit when the root is a copy of a tip (git archive) and not a checkout.
// After the table the review sheet is made from the run (handover/tools/flags/sheet.js): <out>/review.html, review-1.png ..., flags.json - flagged frames first, then every frame. --no-sheet leaves it out; --sheet-tier 2 enlarges faults and looks only.
// --baseline: judge against what is already known (baseline/<scene>.json beside this file, one a scene, committed). FAILS only on a pair that is not in the baseline, a pair more than 1 cm deeper than it is there, a page error, a scene
//   that broke or has no baseline; prints what improved. Joint lines and slides are not judged in this mode. Never with pictures: taking them draws more often, and what is eased in the drawing then stands elsewhere (door-in: one pair new, one gone). For pictures run the scene without --baseline. --rebaseline: write those files from this run, on purpose, and print what each change lets through.
// --at-once n: so many scenes side by side, each in its own page (3 with --baseline and --rebaseline, else 1).
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'), Boot = require('./boot.js');
const VIEWS = ['front', 'side', 'back', 'other'], LIMITS = { clipCm: 2, slideCm: 2 }, WIRE = .35 /* wire to the middle of a head, m: printed and flagged on the sheet, not part of pass */, J = ['hd', 'nk', 'sL', 'sR', 'hL', 'hR', 'eL', 'eR', 'aL', 'aR', 'kL', 'kR', 'fL', 'fR'];
const JN = { hd: 'head', nk: 'neck', sL: 'left shoulder', sR: 'right shoulder', hL: 'left hip', hR: 'right hip', eL: 'left elbow', eR: 'right elbow', aL: 'left hand', aR: 'right hand', kL: 'left knee', kR: 'right knee', fL: 'left foot', fR: 'right foot' };
const fwd = Boot.fwd, r3 = v => Math.round(v * 1000) / 1000, r1 = v => Math.round(v * 10) / 10, pad4 = n => String(n).padStart(4, '0');

// ---------- the scenes ----------
const SCENES = {}; for (const f of fs.readdirSync(path.join(__dirname, 'scenes'))) { if (!/\.js$/.test(f) || f === 'MAP.js') continue; const s = require('./scenes/' + f); if (s && s.name) SCENES[s.name] = s; }
const MAP = require('./scenes/MAP.js'), AREAS = [...new Set(Object.values(SCENES).map(s => s.area))];
const git = (root, ...a) => { try { return execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };
function changedScenes(root, base) {
  const from = git(root, 'merge-base', base, 'HEAD') || base /* what this branch changed, not what main has gained since it was cut */, files = git(root, 'diff', '--name-only', from).split(/\r?\n/).filter(Boolean), pick = new Set(), why = {};
  for (const f of files) for (const [re, to] of MAP) if (re.test(f)) for (const t of to) for (const s of Object.values(SCENES)) if (t === 'all' || s.area === t || s.name === t) { pick.add(s.name); (why[s.name] = why[s.name] || new Set()).add(f); }
  return { files, names: [...pick], why };
}
function choose(words, root, base) {
  const names = []; let note = '';
  for (const w of words) {
    if (w === 'all') names.push(...Object.keys(SCENES));
    else if (w === 'changed') { const c = changedScenes(root, base); names.push(...c.names); note = c.files.length + ' files differ from ' + base + '; scenes picked: ' + (c.names.length ? c.names.map(n => n + ' (' + [...c.why[n]].slice(0, 2).join(', ') + (c.why[n].size > 2 ? ', ...' : '') + ')').join('; ') : 'none (nothing that differs is in scenes/MAP.js)'); }
    else if (SCENES[w]) names.push(w);
    else if (AREAS.includes(w)) names.push(...Object.values(SCENES).filter(s => s.area === w).map(s => s.name));
    else throw new Error('no scene or area called "' + w + '". Scenes: ' + Object.keys(SCENES).join(' ') + '. Areas: ' + AREAS.join(' ') + '. Or: changed, all');
  }
  const named = new Set(words), gone = [...new Set(names)].filter(n => SCENES[n].absent && !named.has(n)); if (gone.length) note += (note ? '\n' : '') + 'left out, not in this worktree: ' + gone.map(n => n + ' (' + SCENES[n].absent + ')').join('; ');
  return { names: [...new Set(names)].filter(n => !gone.includes(n)), note };
}

// ---------- planted limbs: how far a hand or foot that ought to be still has moved from where it was put, in the frame of what it is on ----------
// The same frames the animation audit's measure() uses: hl the helicopter's own, gl the deck's, hook from the hook, hookb from the hook in the body's own axes, hookhl from the hook as the helicopter carries it, o:k:j from joint j of watched body k, w the world.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), at = (l, i) => [l[i * 3], l[i * 3 + 1], l[i * 3 + 2]], jid = j => J.indexOf(j);
function inFrame(f, r, k, j) {
  const d = r.d[k]; if (!d) return null;
  if (f === 'gl') return d.gl ? at(d.gl, jid(j)) : null; if (f === 'hookb') { if (!r.hook || !d.right) return null; const e = sub(at(d.w, jid(j)), r.hook), dot = a => e[0] * a[0] + e[1] * a[1] + e[2] * a[2]; return [dot(d.right), dot(d.up), dot(d.fwd)]; } /* from the hook, in the body's own axes: a strap sewn to the chest turns with them */ if (f === 'hook') return r.hook ? sub(at(d.w, jid(j)), r.hook) : null; if (f === 'hookhl') return r.hookL && d.hl ? sub(at(d.hl, jid(j)), r.hookL) : null;
  if (f[0] === 'o') { const [, k2, j2] = f.split(':'), o = r.d[+k2]; return o ? sub(at(d.w, jid(j)), at(o.w, jid(j2))) : null; }
  return d[f] ? at(d[f], jid(j)) : null;
}
// frame 'strap': a hand on the strap between the chest ring and the hook is measured ON THE STRAP (the line the game draws, chest ring to hook): how far along it from the chest ring, and how far the hand's middle is off its line.
// The slide is the change of the distance along it. From the hook in body axes (frame 'hookb') a hand that keeps its place on the strap still reads as moving, because the strap pivots at the chest ring as the body leans.
function strapAt(o, k, j) { const d = o && o.d && o.d[k]; if (!d || !d.ring || !o.hook) return null; const U = sub(o.hook, d.ring), L = len(U); if (L < .2 || L > 1.3) return null; const u = U.map(x => x / L), P = sub(at(d.w, jid(j)), d.ring), al = P[0] * u[0] + P[1] * u[1] + P[2] * u[2], off = len([P[0] - al * u[0], P[1] - al * u[1], P[2] - al * u[2]]); return { al, off, L, rad: d.rad ? d.rad[j] : null }; }
function slides(rec, planted, who, own) {
  const perStep = rec.map(() => []), worst = [];
  for (const c of planted || []) { const k = c.who || 0, f = c.frame || 'hl'; let p0 = null, gi = null, w = { who: who[k], limb: JN[c.j], on: c.on, cm: 0, meanCm: null, spans: 0, step: 0 }, sum = 0, cur = 0;
    for (let i = Math.max(0, c.from || 0); i <= Math.min(rec.length - 1, c.to || rec.length - 1); i++) { const r = rec[i], d = r.d[k], row = d ? { ...d, t: r.t, all: r.d } : null, on = !row ? false : c.when === 'step' ? row.pl && row.pl[c.j[1] === 'L' ? 0 : 1] : c.when ? c.when(row) : true, sp = on && f === 'strap' ? strapAt(own && own[i], k, c.j) : null, p = !on ? null : f === 'strap' ? (sp ? [sp.al, 0, 0] : null) : inFrame(f, r, k, c.j);
      if (sp) { const S = w.strap || (w.strap = { steps: 0, alongCm: [1e9, -1e9], offCm: [1e9, -1e9], lengthCm: [1e9, -1e9], handRadiusCm: sp.rad ? r1(sp.rad * 100) : null }), mm = (a, x) => { a[0] = Math.min(a[0], r1(x * 100)); a[1] = Math.max(a[1], r1(x * 100)); }; S.steps++; mm(S.alongCm, sp.al); mm(S.offCm, sp.off); mm(S.lengthCm, sp.L); }
      if (!p || d.gi !== gi && f === 'gl') { if (p0) { sum += cur; w.spans++; } p0 = null; cur = 0; gi = d ? d.gi : null; if (!p) continue; }
      if (!p0) { p0 = p; cur = 0; perStep[i].push({ who: w.who, limb: w.limb, on: c.on, cm: 0 }); continue; }
      const e = len(sub(p, p0)) * 100; cur = Math.max(cur, e); perStep[i].push({ who: w.who, limb: w.limb, on: c.on, cm: r1(e) }); if (e > w.cm) { w.cm = r1(e); w.step = i; } }
    if (p0) { sum += cur; w.spans++; } w.meanCm = w.spans ? r1(sum / w.spans) : null; w.over = !c.beside && w.cm > LIMITS.slideCm; if (c.beside) w.beside = true; if (w.strap && w.strap.handRadiusCm !== null) w.strap.palmGapCm = [r1(w.strap.offCm[0] - w.strap.handRadiusCm), r1(w.strap.offCm[1] - w.strap.handRadiusCm)]; worst.push(w); }
  return { perStep, worst };
}

// ---------- one scene ----------
async function start(b, sc, root, steps, everybody) {
  const g = await Boot.open(b, { root, mission: sc.mission, weather: sc.weather, seed: sc.seed, crew: sc.crew, before: sc.before });
  const info = await Boot.reach(g, sc.setup);
  await g.page.evaluate(([specs, clip, everybody]) => { Kit.specs = specs; Kit.begin(clip, everybody); }, [sc.views && typeof sc.views === 'object' ? Object.fromEntries(Object.entries(sc.views).filter(([, v]) => typeof v !== 'function')) : null, sc.clip || {}, !!(sc.everybody || everybody)]);
  for (const [n, v] of Object.entries(sc.views || {})) if (typeof v === 'function') await g.page.evaluate('Kit.views = Kit.views || {}; Kit.views[' + JSON.stringify(n) + '] = ' + v.toString());
  return { g, info, steps };
}
async function shots(g, dir, step, want) { const pics = {}; for (const v of want) { await g.page.evaluate(v => { Kit.draw(); Kit.shoot(v); }, v); const name = v + '-' + pad4(step) + '.png'; await g.page.screenshot({ path: path.join(dir, name) }); pics[v] = name; } await g.page.evaluate(() => bare(false)); return pics; }

async function runScene(b, sc, o) {
  const t0 = Date.now(), dir = path.join(o.out, sc.name); fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) if (/\.(png|jpg|json)$/.test(f)) fs.unlinkSync(path.join(dir, f));
  const N = o.steps || sc.steps, every = sc.every || Math.max(1, Math.round(N / 8)), notes = [], run = { format: 1, scene: sc.name, title: sc.title, area: sc.area, root: fwd(o.root), branch: o.branch, commit: o.commit, dirty: o.dirty, mission: sc.mission, weather: sc.weather, seed: sc.seed || 3, crew: sc.crew, when: new Date().toISOString(), seconds: 0, stepSeconds: +(1 / 60).toFixed(6), stepsRun: 0, limits: LIMITS };
  let g = null, rows = [];
  try {
    const st = await start(b, sc, o.root, N, o.everybody); g = st.g; run.tools = { clipping: g.tools.clipping && fwd(g.tools.clipping), joints: g.tools.joints && fwd(g.tools.joints), audit: g.tools.audit && fwd(g.tools.audit), clippingSolid: g.tools.clippingSolid ? fwd(g.tools.clippingSolid) : undefined }; run.setup = st.info || null; notes.push(...g.tools.notes);
    // the first run: every step measured, a picture set at every strip frame
    const stripSteps = []; let ended = false, cur = 0, frames = 0; const maxFrames = sc.maxFrames || 99;
    for (let to = 0; !ended; to += every) { const r = await g.page.evaluate(to => Kit.run(to), Math.min(to, N)); rows.push(...r.rows); cur = r.at; ended = r.ended || cur >= N;
      const take = !o.noPics && (frames < maxFrames - 1 || ended) && (cur === Math.min(to, N) || ended); if (take) { rows[cur].pics = await shots(g, dir, cur, VIEWS); rows[cur].kind = 'strip'; stripSteps.push(cur); frames++; } }
    const res = await g.page.evaluate(() => Kit.result()); run.who = res.who; run.parts = res.parts || []; if (res.soles && res.soles.length) run.soles = res.soles; notes.push(...res.notes);
    const rec = (res.rec && res.rec.length >= rows.length ? res.rec : res.own).slice(0, rows.length), state = res.own;
    run.stepsRun = rows.length; run.views = VIEWS; run.everybody = !!(sc.everybody || o.everybody); if (run.everybody) notes.push('joint lines are of EVERYBODY in the scene, not only the watched: ' + res.who.join(', '));
    // planted limbs
    const SL = slides(rec, sc.planted, res.who, res.own); SL.perStep.forEach((l, i) => { if (rows[i]) rows[i].slide = l; });
    // the audit's own measure() on the same record, where the worktree has it: its planted figures beside the kit's, and its motion numbers
    if (g.measure && res.rec && sc.planted && sc.planted.length) { try { run.audit = {}; res.who.forEach((w, k) => { const cs = sc.planted.filter(c => (c.who || 0) === k && c.frame !== 'strap' /* the audit's own measure() does not know that frame */); if (!cs.length) return; const m = g.measure(rec, k, { frame: cs[0].frame === 'hookhl' ? 'hl' : cs[0].frame || 'hl', contacts: cs }); run.audit[w] = { planted: m.planted, jointJump: m.jointJump, pop: m.pop, bodyTravel: m.bodyTravel };
      m.planted.forEach((p, i) => { const all = SL.worst.filter(x => x.who === w && !x.strap), named = all.filter(x => x.limb + ' on ' + x.on === p.what), mine = named.length ? named.reduce((b, x) => Math.abs(x.cm - p.slideCm) < Math.abs(b.cm - p.slideCm) ? x : b) : null /* paired by name, not by place in the list: the audit leaves out a limb that was never planted, and may name one limb twice (two holds) */; if (mine && Math.abs(mine.cm - p.slideCm) > .11) notes.push('planted ' + p.what + ': the audit\'s measure() says ' + p.slideCm + ' cm, the kit ' + mine.cm + ' cm'); }); }); } catch (e) { notes.push('the audit\'s measure() could not be run on this record: ' + e.message); } }
    // the animation audit's motion numbers for EVERY watched body (the old anim-audit.js printed these; anim-audit-numbers.js listed them): largest move of one joint in a step, the pop, the torso's turn, the body's travel and how much of it with no hand or foot held, the body's kick. In the frame the scene's planted limbs name, else the deck's where the body is on one, else the helicopter's.
    if (g.measure && res.rec) { run.motion = []; res.who.forEach((w, k) => { try { const cs = (sc.planted || []).filter(c => (c.who || 0) === k && c.frame !== 'strap'), f0 = cs.length ? cs[0].frame === 'hookhl' ? 'hl' : cs[0].frame || 'hl' : rec.every(r => r.d[k] && r.d[k].gl) ? 'gl' : 'hl', m = g.measure(rec, k, { frame: /^(hl|gl|w)$/.test(f0) ? f0 : 'hl' }); run.motion.push({ who: w, frame: m.bodyTravel.frame, seconds: m.seconds, jointJump: { cm: m.jointJump.cm, where: m.jointJump.where }, pop: m.pop, torsoTurn: m.torsoTurn, bodyTravel: { cm: m.bodyTravel.cm, withNoLimbHolding: m.bodyTravel.withNoLimbHolding }, bodyKick: m.bodyKick }); } catch (e) { notes.push('motion numbers of ' + w + ' could not be made: ' + e.message); } }); }
    // the winch wire against the middle of each watched player's head, every step (the audit's WIRE measure): nearest, where, and for how many steps under 35 cm
    { const W = []; res.who.forEach((w, k) => { let min = null, step = 0, under = 0, n = 0; state.slice(0, rows.length).forEach((r, i) => { const v = r && r.d[k] ? r.d[k].wire : null; if (v === null || v === undefined) return; n++; if (min === null || v < min) { min = v; step = i; } if (v < WIRE) under++; }); if (n) W.push({ who: w, nearestCm: r1(min * 100), step, t: r3(step / 60), underSteps: under, steps: n, limitCm: WIRE * 100 }); }); if (W.length) run.wire = W; }
    // worst of each, and the steps to look at
    const clipW = new Map(); rows.forEach(r => r.clip.forEach(l => { const key = l.a + ' in ' + l.b, w = clipW.get(key); if (!w) clipW.set(key, { a: l.a, b: l.b, cm: l.cm, allowed: l.allowed, step: r.step, t: r3(r.step / 60), steps: 1, first: r.step, last: r.step, at: l.at }); else { w.steps++; w.last = r.step; if (l.cm > w.cm) { w.cm = l.cm; w.step = r.step; w.t = r3(r.step / 60); w.at = l.at; } } }));
    const worst = { clip: [...clipW.values()].sort((a, b) => b.cm - a.cm), joints: (res.jointList || []).map(f => ({ ...f, t: r3(f.step / 60) })), slide: SL.worst.map(w => ({ ...w, t: r3(w.step / 60) })) };
    const flag = new Map(), add = (step, why) => { if (flag.size >= 8 && !flag.has(step)) return; (flag.get(step) || flag.set(step, []).get(step)).push(why); };
    worst.clip.slice(0, 4).forEach(w => add(w.step, 'clip: ' + w.a + ' in ' + w.b + ' ' + w.cm + ' cm')); worst.joints.slice(0, 3).forEach(w => add(w.step, 'joint: ' + w.who + ' ' + w.joint + ' ' + w.kind + ' ' + w.value + ' ' + w.unit + ' (limit ' + w.limit + ')')); worst.slide.filter(w => w.over).slice(0, 1).forEach(w => add(w.step, 'slide: ' + w.who + ' ' + w.limb + ' on ' + w.on + ' ' + w.cm + ' cm'));
    const flagged = [...flag.entries()].sort((a, b) => a[0] - b[0]).map(([step, why]) => ({ step, t: r3(step / 60), why }));
    // the second run, for pictures at the flagged steps: the same scene again, nothing measured, and the joints compared with the first run at each of those steps
    let repeatable = null; const need = flagged.filter(f => !rows[f.step].pics);
    if (need.length && !o.noFlagged && !o.noPics) { await g.close(); g = null; const st2 = await start(b, sc, o.root, N, o.everybody); g = st2.g; repeatable = true; let worstOff = 0;
      for (const f of need) { await g.page.evaluate(to => { Kit.run(to, true); }, f.step); const now = await g.page.evaluate(i => Kit.rec[i], f.step), was = state[f.step]; let off = 0; if (now && was) now.d.forEach((d, k) => d.w.forEach((v, i) => { off = Math.max(off, Math.abs(v - was.d[k].w[i])); })); else off = 9; if (off > 1.5e-4) { repeatable = false; worstOff = Math.max(worstOff, off); } rows[f.step].pics = await shots(g, dir, f.step, VIEWS); rows[f.step].kind = 'flagged'; }
      if (!repeatable) notes.push('the second run (for the flagged pictures) was not the same run: joints up to ' + r1(worstOff * 100) + ' cm from where the first run had them at a flagged step. The flagged pictures show the second run'); }
    flagged.forEach(f => { const r = rows[f.step]; if (r.kind === 'strip') r.kind = 'strip+flagged'; });
    // the strip: the side view of every strip frame on one sheet
    if (stripSteps.length && !o.noPics) { const n = stripSteps.length, cols = n > 12 ? 5 : n > 6 ? 4 : n > 3 ? 3 : n, W = 500, H = 320, q = await b.newPage({ viewport: { width: cols * W, height: Math.ceil(n / cols) * H + 34 } });
      await q.setContent(`<body style="margin:0;background:#111;font:bold 16px sans-serif"><div style="height:34px;line-height:34px;color:#fff;padding-left:8px">${sc.title} - ${sc.mission}, ${sc.weather} - side view, a frame every ${(every / 60).toFixed(2)} s - ${o.branch} ${o.commit}</div>` + stripSteps.map(s => `<div style="position:relative;float:left;width:${W}px;height:${H}px"><img style="width:${W}px;height:${H}px;display:block" src="data:image/png;base64,${fs.readFileSync(path.join(dir, rows[s].pics.side)).toString('base64')}"><span style="position:absolute;left:6px;top:4px;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000">step ${s}  ${(s / 60).toFixed(2)} s  ${rows[s].label || ''}${rows[s].clip.length || rows[s].joints.length ? '  [' + rows[s].clip.length + ' clip, ' + rows[s].joints.length + ' joint]' : ''}</span></div>`).join(''));
      await q.screenshot({ path: path.join(dir, 'strip.jpg'), type: 'jpeg', quality: 88 }); await q.close(); }
    const jointSteps = rows.filter(r => r.joints.length).length;
    run.totals = { clipPairs: worst.clip.length, clipWorstCm: worst.clip.length ? worst.clip[0].cm : 0, clipSteps: rows.filter(r => r.clip.length).length, jointLines: worst.joints.length, jointSteps, slideWorstCm: worst.slide.filter(w => !w.beside).length ? Math.max(...worst.slide.filter(w => !w.beside).map(w => w.cm)) : null, slideOver: worst.slide.filter(w => w.over).length, pageErrors: g ? g.errors.length : 0, repeatable };
    run.worst = worst; run.flagged = flagged; run.steps = rows.map(r => ({ step: r.step, t: r3(r.step / 60), clip: r.clip, joints: r.joints, slide: r.slide || [], label: r.label, ...(r.pics ? { pics: r.pics, kind: r.kind } : {}) }));
    run.pictures = { strip: stripSteps.length && !o.noPics ? 'strip.jpg' : null, stripSteps, flaggedSteps: flagged.map(f => f.step) }; run.viewNotes = sc.viewNotes || undefined; run.errors = g ? g.errors.slice(0, 40) : [];
    run.measured = { clipping: !notes.some(n => /NOT measured/.test(n)), joints: !!res.jointList, slide: !!(sc.planted && sc.planted.length) };
    run.pass = run.measured.clipping && run.totals.clipPairs === 0 && run.totals.jointLines === 0 && run.totals.slideOver === 0 && run.totals.pageErrors === 0;
  } catch (e) { run.errors = [(g ? g.errors : []).slice(0, 20), 'KIT ' + (e.stack || e.message).split('\n').slice(0, 4).join(' | ')].flat(); run.pass = false; run.failed = true; run.totals = run.totals || { clipPairs: null, clipWorstCm: null, clipSteps: null, jointLines: null, jointSteps: null, slideWorstCm: null, slideOver: null, pageErrors: 1, repeatable: null }; run.steps = run.steps || []; }
  if (g) await g.close();
  run.notes = [...new Set(notes)]; run.seconds = +((Date.now() - t0) / 1000).toFixed(1); fs.writeFileSync(path.join(dir, 'run.json'), JSON.stringify(run));
  return run;
}

// ---------- the table ----------
function table(runs, o) {
  const L = [], cell = (v, n) => String(v === null || v === undefined ? '-' : v).padEnd(n), num = (v, n) => String(v === null || v === undefined ? '-' : v).padStart(n);
  L.push(''); L.push('KIT CHECK  ' + fwd(o.root) + '  ' + o.branch + ' ' + o.commit + (o.dirty ? ' +uncommitted' : '') + '  limit ' + LIMITS.clipCm + ' cm clipping, ' + LIMITS.slideCm + ' cm slide');
  L.push(cell('scene', 22) + cell('result', 7) + num('steps', 6) + num('clip pairs', 11) + num('deepest cm', 11) + num('joint lines', 12) + num('slide cm', 9) + num('errors', 7) + cell('  same twice', 13) + num('seconds', 8));
  for (const r of runs) { const t = r.totals; L.push(cell(r.scene, 22) + cell(r.failed ? 'BROKE' : r.pass ? 'pass' : 'FAIL', 7) + num(r.stepsRun, 6) + num(r.measured && !r.measured.clipping ? 'n/m' : t.clipPairs, 11) + num(r.measured && !r.measured.clipping ? 'n/m' : t.clipWorstCm, 11) + num(t.jointLines, 12) + num(t.slideWorstCm === null ? 'none set' : t.slideWorstCm, 9) + num(t.pageErrors, 7) + cell('  ' + (t.repeatable === null ? '-' : t.repeatable ? 'yes' : 'NO'), 13) + num(r.seconds, 8)); }
  for (const r of runs) { if (r.pass && !(r.notes || []).length && !(r.motion || []).length && !(r.wire || []).length) continue; L.push(''); L.push(r.scene + ':');
    for (const w of (r.worst ? r.worst.clip : []).slice(0, 6)) L.push('  CLIP  ' + w.a + ' in ' + w.b + ' ' + w.cm + ' cm at step ' + w.step + ' (' + w.steps + ' steps, ' + w.first + '-' + w.last + ')');
    if (r.worst && r.worst.clip.length > 6) L.push('  ... ' + (r.worst.clip.length - 6) + ' more pairs in run.json');
    for (const w of (r.worst ? r.worst.joints : []).slice(0, 6)) L.push('  JOINT ' + w.who + ' ' + w.joint + ' ' + w.kind + ' ' + w.value + ' ' + w.unit + ' (limit ' + w.limit + ') at step ' + w.step + ' (' + w.steps + ' steps)');
    if (r.worst && r.worst.joints.length > 6) L.push('  ... ' + (r.worst.joints.length - 6) + ' more joint lines in run.json');
    for (const w of (r.worst ? r.worst.slide : [])) if (w.spans) L.push('  ' + (w.over ? 'SLIDE' : 'slide') + ' ' + w.who + ' ' + w.limb + ' on ' + w.on + ' ' + w.cm + ' cm at step ' + w.step + (w.beside ? ' (printed beside, not judged)' : '') + (w.strap ? '; on the strap ' + w.strap.steps + ' steps, ' + w.strap.alongCm[0] + ' to ' + w.strap.alongCm[1] + ' cm up it from the chest ring; middle of the hand ' + w.strap.offCm[0] + ' to ' + w.strap.offCm[1] + ' cm off its line' + (w.strap.palmGapCm ? ' = ' + w.strap.palmGapCm[0] + ' to ' + w.strap.palmGapCm[1] + ' cm between the surface of the hand (radius ' + w.strap.handRadiusCm + ') and the strap\'s middle line' : '') + '; strap drawn ' + w.strap.lengthCm[0] + ' to ' + w.strap.lengthCm[1] + ' cm long' : ''));
    for (const w of r.soles || []) L.push('  sole  ' + w.who + ' ' + w.limb + ' (boot and fin, every drawn point) on the ' + w.on + ': deepest ' + w.deepCm + ' cm under the surface at step ' + w.deepStep + ' (over 2 cm for ' + w.deepSteps + ' of ' + w.steps + ' steps, mean ' + w.meanDeepCm + ' cm), lowest point on average ' + w.meanHeightCm + ' cm above it, widest gap under a planted foot ' + w.gapCm + ' cm at step ' + w.gapStep + (w.surfaceSamples ? '; the surface function against the DRAWN surface under the foot: ' + w.surfaceOffCm + ' cm (worst ' + w.surfaceWorstCm + ' cm, ' + w.surfaceSamples + ' samples' + (w.surfaceNone ? ', ' + w.surfaceNone + ' with nothing drawn within 50 cm' : '') + ')' : w.surfaceSamples === 0 ? '; the surface function was NOT checked against the drawn surface' + (w.surfaceNone ? ' (' + w.surfaceNone + ' samples, nothing drawn within 50 cm): figures n/m against the picture' : '') : ''));
    for (const w of r.wire || []) L.push('  ' + (w.underSteps ? 'WIRE ' : 'wire ') + w.who + ': the winch wire comes to ' + w.nearestCm + ' cm from the middle of the head at step ' + w.step + (w.underSteps ? ' (under ' + w.limitCm + ' cm on ' + w.underSteps + ' of ' + w.steps + ' steps)' : ' (never under ' + w.limitCm + ' cm)') + '; not part of pass');
    for (const m of r.motion || []) L.push('  motion ' + m.who + ' (' + m.seconds + ' s, frame ' + m.frame + '): one joint moves at most ' + m.jointJump.cm + ' cm in a step (' + m.jointJump.where + '), pop ' + m.pop.cm + ' cm (' + m.pop.where + '), torso turns at most ' + m.torsoTurn.degPerStep + ' deg in a step, body travels ' + m.bodyTravel.cm + ' cm, ' + m.bodyTravel.withNoLimbHolding + ' cm of it with no hand or foot held still, body kick ' + m.bodyKick.cmPerStep + ' cm per step');
    for (const e of (r.errors || []).slice(0, 4)) L.push('  ERROR ' + e); for (const n of r.notes || []) L.push('  note: ' + n);
    if (r.flagged && r.flagged.length) L.push('  look at: ' + r.flagged.map(f => 'step ' + f.step).join(', ') + ' (front/side/back/other-NNNN.png)'); }
  L.push(''); L.push('pictures and records: ' + fwd(o.out) + '/<scene>/  (strip.jpg, <view>-<step>.png, run.json)');
  L.push('n/m = not measured. pass means the lists are clean. It does NOT mean the move is right: technique, contact and weight are judged by a person from the pictures (feedback/ACCEPTANCE-GATE.md).');
  return L.join('\n');
}

// ---------- the review sheet: the flagged-frames tool on the folder just written (every scene folder in <out>, so an old scene left there from an earlier run is on the sheet too) ----------
function sheet(out, tier) {
  const tool = path.join(__dirname, '..', 'flags', 'sheet.js'); if (!fs.existsSync(tool)) { console.log('no review sheet: ' + fwd(tool) + ' is not in this checkout'); return false; }
  const mods = [process.env.NODE_PATH, process.env.RC_PLAYWRIGHT, path.resolve(Boot.KITROOT, '..', 'rc-climb', 'node_modules'), 'C:/Users/Micha/RescueCrew/rc-climb/node_modules'].filter(Boolean).join(path.delimiter), t0 = Date.now();
  try { const txt = execFileSync(process.execPath, [tool, out, '--out', out, ...(tier ? ['--max-tier', String(tier)] : [])], { encoding: 'utf8', env: { ...process.env, NODE_PATH: mods }, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
    const say = '\nREVIEW SHEET (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s): open ' + fwd(path.join(out, 'review-1.png')) + ' first, then the rest in order (or review.html)\n' + txt.trim().split(/\r?\n/).filter(l => /FLAGGED|tier 1|by rule|review-1\.png to|NOT enlarged|no picture|WARNING/.test(l)).map(l => '  ' + l.trim()).join('\n');
    console.log(say); fs.appendFileSync(path.join(out, 'table.txt'), say + '\n'); return true;
  } catch (e) { console.log('\nREVIEW SHEET NOT MADE: ' + String(e.stderr || e.message).trim().split(/\r?\n/).slice(-2).join(' | ')); return false; }
}

// ---------- against the baseline ----------
const BASE = path.join(__dirname, 'baseline'), DEEPER = 1, pairKey = l => [l.a, l.b].sort().join(' | '), baseFile = n => path.join(BASE, n + '.json'), readBase = n => { try { return JSON.parse(fs.readFileSync(baseFile(n), 'utf8')); } catch (e) { return null; } };
// every pair of a run by name, the deepest of the two ways round
function pairsOf(r) { const m = {}; for (const l of r.worst ? r.worst.clip : []) { const k = pairKey(l); if (!(m[k] >= l.cm)) m[k] = l.cm; } return m; }
function against(r, B) {
  const now = pairsOf(r), v = { scene: r.scene, fresh: [], deeper: [], better: [], gone: [], why: [], now: Object.keys(now).length, deep: Math.max(0, ...Object.values(now)), was: B && B.pairs ? Object.keys(B.pairs).length : null, wasDeep: B && B.pairs ? Math.max(0, ...Object.values(B.pairs)) : null };
  if (r.failed) v.why.push('the scene broke: ' + (r.errors || []).slice(-1)[0]); else if (r.measured && !r.measured.clipping) { v.nm = true; if (!B || B.pairs) v.why.push('clipping was not measured'); } if (r.totals.pageErrors) v.why.push(r.totals.pageErrors + ' page errors: ' + (r.errors || [])[0]); if (!B) v.why.push('no baseline for this scene: node handover/tools/kit/check.js ' + r.scene + ' --rebaseline');
  if (B && B.pairs && !r.failed && !v.nm) { if (B.steps !== r.stepsRun) v.why.push('ran ' + r.stepsRun + ' steps, the baseline ' + B.steps); for (const k in now) if (B.pairs[k] === undefined) v.fresh.push([k, null, now[k]]); else if (now[k] > B.pairs[k] + DEEPER) v.deeper.push([k, B.pairs[k], now[k]]); else if (now[k] < B.pairs[k] - DEEPER) v.better.push([k, B.pairs[k], now[k]]); for (const k in B.pairs) if (now[k] === undefined) v.gone.push([k, B.pairs[k], null]); }
  v.pass = !v.why.length && !v.fresh.length && !v.deeper.length; return v;
}
function baseTable(vs, o) {
  const L = ['', 'KIT CHECK AGAINST THE BASELINE  ' + fwd(o.root) + '  ' + o.branch + ' ' + o.commit + (o.dirty ? ' +uncommitted' : '') + '  fails on a new pair or one more than ' + DEEPER + ' cm deeper', 'scene'.padEnd(24) + 'result'.padEnd(8) + 'pairs was/now'.padStart(15) + 'deepest was/now'.padStart(18) + 'new'.padStart(6) + 'deeper'.padStart(8) + 'better'.padStart(8) + 'gone'.padStart(6)], d = x => x === null ? '-' : String(r1(x));
  for (const v of vs) L.push(v.scene.padEnd(24) + (v.pass ? v.nm ? 'n/m' : 'pass' : 'FAIL').padEnd(8) + (d(v.was) + ' / ' + v.now).padStart(15) + (d(v.wasDeep) + ' / ' + d(v.deep)).padStart(18) + String(v.fresh.length).padStart(6) + String(v.deeper.length).padStart(8) + String(v.better.length).padStart(8) + String(v.gone.length).padStart(6));
  const list = (v, name, l, n) => { l.sort((a, b) => (b[2] || b[1]) - (a[2] || a[1])).slice(0, n).forEach(([k, a, b]) => L.push('  ' + name + ' ' + k + ': ' + (a === null ? '' : d(a) + ' cm -> ') + (b === null ? 'clear' : d(b) + ' cm'))); if (l.length > n) L.push('  ... ' + (l.length - n) + ' more ' + name.trim()); };
  for (const v of vs) { if (!(v.unsteady && v.unsteady.length) && !v.why.length && !v.fresh.length && !v.deeper.length && !v.better.length && !v.gone.length) continue; L.push('', v.scene + ':'); v.why.forEach(w => L.push('  FAIL ' + w)); if (v.unsteady && v.unsteady.length) L.push('  unsteady, failed in one run of two and not counted: ' + v.unsteady.join('; ')); list(v, 'FAIL new pair', v.fresh, 12); list(v, 'FAIL deeper', v.deeper, 12); list(v, 'better', v.better, 6); list(v, 'gone', v.gone, 6); }
  const sum = k => vs.reduce((n, v) => n + v[k].length, 0); L.push('', vs.filter(v => !v.pass).length + ' of ' + vs.length + ' scenes FAIL; ' + sum('fresh') + ' new pairs, ' + sum('deeper') + ' deeper, ' + sum('better') + ' better, ' + sum('gone') + ' gone. ' + (vs.some(v => v.nm) ? 'NOT MEASURED, so not judged: ' + vs.filter(v => v.nm).map(v => v.scene).join(', ') + '. ' : '') + 'Known pairs still there: ' + vs.reduce((n, v) => n + v.now, 0) + '. A pass is NOT a clean scene: it is no worse than the baseline.'); return L.join('\n');
}
// The same tree gives the same figures every time (boot.js drives the title screen's frames itself; before that the strop's swing and the sim's first step hung on how busy the computer was). --rebaseline runs each scene twice and says so if the two differ: then something has
// brought real time or real chance back, and that is what to mend. Should it happen all the same, the baseline is the deepest of the two, and a scene that fails is run again and fails only on what fails both times
function rebase(runs, again, o) { fs.mkdirSync(BASE, { recursive: true }); let n = 0; for (const r of runs) { const l = [r, again[r.scene]].filter(Boolean); if (l.some(q => q.failed || q.totals.pageErrors)) { console.log('NOT WRITTEN ' + r.scene + ': it broke or had page errors'); continue; } const all = {}; for (const q of l) { const m = pairsOf(q); for (const k in m) if (!(all[k] >= m[k])) all[k] = m[k]; } const pairs = {}; for (const k of Object.keys(all).sort()) pairs[k] = all[k];
  fs.writeFileSync(baseFile(r.scene), JSON.stringify({ scene: r.scene, from: o.branch + ' ' + o.commit + (o.dirty ? ' +uncommitted' : ''), runs: l.length, steps: r.stepsRun, pairs: r.measured.clipping ? pairs : null /* null: this scene's clipping cannot be measured */ }, null, 1) + '\n'); n++; } return n; }
// both runs of a scene, one verdict: what is wrong in both
function both(a, b) { const has = (l, k) => l.some(x => x[0] === k), bad = v => [...v.fresh, ...v.deeper]; if (b.pass) return { ...b, unsteady: bad(a).map(x => x[0]) }; const f = k => a[k].filter(x => has(bad(b), x[0])), v = { ...a, fresh: f('fresh'), deeper: f('deeper'), why: b.why.length ? a.why : [] }; v.unsteady = bad(a).filter(x => !has(bad(b), x[0])).map(x => x[0]); v.pass = !v.why.length && !v.fresh.length && !v.deeper.length; return v; }

async function main() {
  const a = process.argv.slice(2), opt = {}, words = []; for (let i = 0; i < a.length; i++) { const w = a[i]; if (w === '--out') opt.out = a[++i]; else if (w === '--root') opt.root = a[++i]; else if (w === '--base') opt.base = a[++i]; else if (w === '--steps') opt.steps = +a[++i]; else if (w === '--no-flagged') opt.noFlagged = true; else if (w === '--no-pics') opt.noPics = true; else if (w === '--baseline') opt.baseline = true; else if (w === '--rebaseline') opt.rebaseline = true; else if (w === '--at-once') opt.atOnce = +a[++i]; else if (w === '--list') opt.list = true; else if (w === '--dry') opt.dry = true; else if (w === '--as') opt.as = a[++i]; else if (w === '--everybody') opt.everybody = true; else if (w === '--no-sheet') opt.noSheet = true; else if (w === '--sheet') opt.noSheet = false; else if (w === '--sheet-tier') opt.sheetTier = a[++i]; else words.push(w); }
  if (opt.list || !words.length) { console.log('scenes:'); for (const s of Object.values(SCENES)) console.log('  ' + s.name.padEnd(24) + s.area.padEnd(9) + s.title); console.log('areas: ' + AREAS.join(' ') + '\nalso: changed (from git diff --name-only main), all\nusage: node ' + fwd(path.relative(process.cwd(), __filename)) + ' <scene|area|changed|all> [--out folder] [--root worktree] [--base main] [--no-flagged] [--no-pics] [--steps n] [--no-sheet] [--sheet-tier 1|2|3]'); process.exit(words.length || opt.list ? 0 : 1); }
  const known = opt.baseline || opt.rebaseline; if (known) opt.noPics = opt.noFlagged = true; if (known && opt.steps) throw new Error('--steps cannot be judged against a baseline');
  const root = path.resolve(opt.root || '.'), o = { root, out: path.resolve(opt.out || path.join(root, 'handover', 'kit-out')), base: opt.base || 'main', steps: opt.steps, everybody: opt.everybody, noFlagged: opt.noFlagged, noPics: opt.noPics, branch: opt.as ? opt.as.split(' ')[0] : git(root, 'rev-parse', '--abbrev-ref', 'HEAD') || '?', commit: opt.as ? opt.as.split(' ')[1] || '?' : git(root, 'rev-parse', '--short', 'HEAD') || '?', dirty: !!git(root, 'status', '--porcelain', '--untracked-files=no') };
  const c = choose(words, root, o.base); if (c.note) console.log(c.note); if (!c.names.length) { console.log('nothing to check'); process.exit(0); } if (opt.dry) { console.log('would check: ' + c.names.join(' ')); process.exit(0); }
  fs.mkdirSync(o.out, { recursive: true }); const t0 = Date.now(), b = await Boot.launch({ root }), runs = [];
  const twice = {}, left = [...c.names], got = {}, many = opt.atOnce || (known ? 3 : 1); await Promise.all(Array.from({ length: Math.min(many, left.length) }, async () => { while (left.length) { const n = left.shift(), r = await runScene(b, SCENES[n], o); let v = opt.baseline ? against(r, readBase(n)) : null; if (opt.rebaseline || v && !v.pass && readBase(n)) { const r2 = await runScene(b, SCENES[n], { ...o, out: path.join(o.out, 'again') }); if (v) v = both(v, against(r2, readBase(n))); else twice[n] = r2; } got[n] = r; r.against = v; console.log(n + ' ... ' + (r.failed ? 'BROKE' : opt.rebaseline ? 'measured' : (v || r).pass ? 'pass' : 'FAIL') + ' ' + r.seconds + ' s'); } })); runs.push(...c.names.map(n => got[n]));
  await b.close();
  const sum = { format: 1, root: fwd(root), branch: o.branch, commit: o.commit, dirty: o.dirty, when: new Date().toISOString(), seconds: +((Date.now() - t0) / 1000).toFixed(1), scenes: runs.map(r => ({ scene: r.scene, area: r.area, pass: r.pass, seconds: r.seconds, folder: r.scene, totals: r.totals })) };
  fs.writeFileSync(path.join(o.out, 'summary.json'), JSON.stringify(sum, null, 1)); const txt = table(runs, o) + '\ntotal ' + sum.seconds + ' s'; fs.writeFileSync(path.join(o.out, 'table.txt'), txt + '\n'); if (!known) console.log(txt);
  if (!opt.noSheet && !opt.noPics) sheet(o.out, opt.sheetTier);
  if (known) { const vs = runs.map(r => r.against || against(r, readBase(r.scene))); const txt = baseTable(vs, o) + '\ntotal ' + sum.seconds + ' s'; fs.writeFileSync(path.join(o.out, 'baseline.txt'), txt + '\n'); console.log(txt); if (opt.rebaseline) { const n = rebase(runs, twice, o); const odd = runs.filter(r => twice[r.scene] && !r.failed && !twice[r.scene].failed && JSON.stringify(pairsOf(r)) !== JSON.stringify(pairsOf(twice[r.scene]))).map(r => r.scene); console.log(odd.length ? 'NOT THE SAME TWICE on one tree: ' + odd.join(' ') : 'Every scene came out the same twice.'); console.log('BASELINE WRITTEN for ' + n + ' scenes in ' + fwd(BASE) + ': every FAIL above is now accepted. Commit it with the reason.'); process.exit(runs.some(r => r.failed || r.totals.pageErrors) ? 1 : 0); } process.exit(vs.every(v => v.pass) ? 0 : 1); }
  process.exit(runs.every(r => r.pass) ? 0 : 1);
}
if (require.main === module) main().catch(e => { console.error(e.stack || e); process.exit(2); });
module.exports = { rebase, against, both, SCENES, AREAS, choose, changedScenes, runScene, table, slides, sheet, LIMITS, VIEWS };
