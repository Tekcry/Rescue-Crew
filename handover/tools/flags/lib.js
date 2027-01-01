// Flagged frames: reads a run folder (pictures + measurements) into one model, then applies the flag rules.
// Three kinds of run folder are understood, and one folder may hold more than one kind:
//   kit    <run>/<scene>/run.json                      (feedback/status/kit-run-format.md, format 1)
//   audit  <run>/<scene>.json + <scene>-NN.png, views/ (handover/tools/anim-audit.js and anim-views.js)
//   hull   <run>/<set>/<set>-step-NNN-<phase>-<view>.png + clipping.txt   (handover/tools/sea/hullclip.js)
// Any PNG no record claims is still listed (kind "plain"): picture rules only.
const fs = require('fs'), path = require('path');
const LIMITS = {
  clipCm: 2,        // the standing rule: 2 cm flat
  slideCm: 1,       // a planted hand or boot may not move further than this
  jumpCm: 8,        // a joint may not move further than this in one step (same figure as joints.js)
  wireCm: 35,       // wire to the middle of the head
  flatShare: .7,    // CAMERA: this share of the picture in one colour
  flatSpread: 12,   // CAMERA: or the whole picture this flat (grey standard deviation, 0..255)
  cameraM: .05,     // CAMERA: a recorded camera distance outside a solid at or under this
  deepFloorCm: .3   // overlaps under this are not worth a DEEP or NEAR flag
};
const STEP = 1 / 60;
const ls = d => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return []; } };
const readJ = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const phaseOf = label => String(label || '').replace(/-?\d+(\.\d+)?/g, '#').replace(/\s+/g, ' ').trim();
const isPic = n => /\.(png|jpe?g)$/i.test(n), isOurs = n => /^review-\d+\.png$/i.test(n) || n === 'review.html' || n === 'flags.json';
const newScene = (name, title, source, dir) => ({
  name, title: title || '', source, dir, stepSeconds: STEP, stepsRun: 0, views: [], frames: [], overviews: [],
  clip: [],     // { step, run, a, b, cm, allowed, span }   every overlap the record holds that is not a joined pair (allowed < 99), over or not
  joints: [],   // { step|null, run, who, text, key, rank }  joint lines that are over
  slide: [],    // { step|null, run, who, what, cm }         planted hands and boots, however far they moved
  camera: [],   // { step, view, text }                      camera inside a solid, from the record
  wire: [],     // { step, run, text }                       wire near the head
  kit: [],      // { step, why }                             the kit's own flagged steps
  labels: {},   // step -> caption of the step, from the scene's main run
  measured: { clipEveryStep: false, clipAtPictures: false, joints: false, slide: false, parts: [] }, notes: []
});
const addView = (s, v) => { if (!s.views.includes(v)) s.views.push(v); };

// ---------- kit ----------
function readKit(run, M, claimed) {
  const dirs = [run, ...ls(run).filter(e => e.isDirectory()).map(e => path.join(run, e.name))];
  for (const d of dirs) {
    const f = path.join(d, 'run.json'); if (!fs.existsSync(f)) continue;
    const j = readJ(f); if (!j || !Array.isArray(j.steps)) { M.notes.push(`${f}: not a kit run record, skipped`); continue; }
    const s = newScene(j.scene || path.basename(d), j.title, 'kit', d), lim = Object.assign({}, LIMITS, j.limits || {});
    if (j.format !== 1) s.notes.push(`run.json says format ${j.format}; this reader knows format 1 and reads the fields it knows`);
    s.stepSeconds = j.stepSeconds || STEP; s.stepsRun = j.stepsRun || j.steps.length; s.slideCm = lim.slideCm;
    for (const v of j.views || []) addView(s, v);
    // a real kit run has one row per pair, joint line and planted limb in `worst`, each with its worst step and how long it lasted: ONE flag each, at that step. (Flagging every step a line is over on would flag nearly every picture: a line that lasts 300 steps is one fault, not 12.) A record without `worst` is read step by step
    const W = j.worst || {}, perStep = { clip: !Array.isArray(W.clip), joints: !Array.isArray(W.joints), slide: !Array.isArray(W.slide) };
    for (const st of j.steps) {
      if (perStep.clip) for (const c of st.clip || []) s.clip.push({ step: st.step, run: 'kit', a: c.a, b: c.b, cm: c.cm, allowed: c.allowed ?? lim.clipCm, over: true });
      if (perStep.joints) for (const q of st.joints || []) s.joints.push({ step: st.step, run: 'kit', who: q.who, text: `${q.who} ${q.joint} ${q.kind} ${q.value} ${q.unit || ''} (limit ${q.limit})`, key: `${q.who}|${q.joint}|${q.kind}`, rank: Math.abs((q.value || 0) - (q.limit || 0)) });
      if (perStep.slide) for (const q of st.slide || []) s.slide.push({ step: st.step, run: 'kit', who: q.who, what: `${q.limb} on ${q.on}`, cm: q.cm });
      if (st.label) s.labels[st.step] = st.label;
      if (st.pics) for (const [v, file] of Object.entries(st.pics)) { const p = path.join(d, file); addView(s, v); claimed.add(path.resolve(p)); s.frames.push({ view: v, step: st.step, n: null, label: st.label || '', file: p, missing: !fs.existsSync(p), kind: st.kind || '' }); }
    }
    const TOP = 8, cut = (list, what) => { if (list.length > TOP) s.notes.push(`${list.length - TOP} more ${what} are in table.txt and run.json and are NOT flagged one by one here: the ${TOP} worst are`); return list.slice(0, TOP); }; /* a scene with 135 pairs would otherwise be 100 pages: the worst are shown, the count is said */
    for (const c of cut([...(W.clip || [])].sort((a, b) => b.cm - a.cm), 'clipping pairs')) s.clip.push({ step: c.step, run: 'kit', a: c.a, b: c.b, cm: c.cm, allowed: c.allowed ?? lim.clipCm, over: true, span: c.steps ? `over on ${c.steps} steps, ${c.first} to ${c.last}` : '' });
    for (const q of cut(W.joints || [], 'joint lines')) s.joints.push({ step: q.step, run: 'kit', who: q.who, text: `${q.who} ${q.joint} ${q.kind} ${q.value} ${q.unit || ''} (limit ${q.limit})` + (q.steps ? `, over on ${q.steps} steps` + (q.first != null ? `, ${q.first} to ${q.last}` : '') : ''), key: `${q.who}|${q.joint}|${q.kind}`, rank: Math.abs((q.value || 0) - (q.limit || 0)) });
    for (const q of (j.worst && j.worst.slide) || []) if (q.step != null) s.slide.push({ step: q.step, run: 'kit', who: q.who, what: `${q.limb} on ${q.on}`, cm: q.cm });
    for (const w of j.wire || []) if (w.underSteps > 0) s.wire.push({ step: w.step, run: 'kit', text: `wire ${w.nearestCm} cm from the middle of the head of ${w.who} (limit ${LIMITS.wireCm}), under on ${w.underSteps} steps` });
    for (const q of j.flagged || []) s.kit.push({ step: q.step, why: (q.why || []).join('; ') });
    for (const p of j.parts || []) if (!s.measured.parts.includes(p)) s.measured.parts.push(p); const jm = j.measured || {}; s.measured.clipEveryStep = jm.clipping !== false; s.measured.joints = jm.joints !== false; if (jm.clipping === false) M.unmeasured.push(`${s.name} run.json: clipping was NOT measured in this run (measured.clipping is false)`); if (j.failed) s.notes.push('the scene BROKE in the kit run: nothing was measured'); s.measured.slide = j.steps.some(st => (st.slide || []).length) || !!((j.worst && j.worst.slide) || []).length;
    for (const n of j.notes || []) { s.notes.push('kit note: ' + n); if (/not measured|unmeasured|could not be measured/i.test(n)) M.unmeasured.push(`${s.name} run.json: ${n}`); }
    for (const e of j.errors || []) s.notes.push('page error in the run: ' + String(e).slice(0, 200));
    if (j.totals && j.totals.repeatable === false) s.notes.push('the second run (flagged pictures) was NOT identical to the first: flagged pictures may not show the measured step exactly');
    if (j.pass === true) s.notes.push('kit says pass (lists only; says nothing about technique, contact or weight)');
    const strip = path.join(d, (j.pictures && j.pictures.strip) || 'strip.jpg'); if (fs.existsSync(strip)) { claimed.add(path.resolve(strip)); M.others.push(strip); }
    M.scenes.push(s);
  }
}

// ---------- anim-audit ----------
function readAudit(run, M, claimed) {
  const found = [];
  for (const d of [run, ...ls(run).filter(e => e.isDirectory()).map(e => path.join(run, e.name))]) for (const e of ls(d)) {
    if (!e.isFile() || !/\.json$/.test(e.name) || e.name === 'run.json' || isOurs(e.name)) continue;
    const j = readJ(path.join(d, e.name)); if (j && j.scene && j.clipping && Array.isArray(j.clipping.frames)) found.push({ d, j, root: d === run });
  }
  const bases = found.filter(x => x.root).map(x => x.j.scene).sort((a, b) => b.length - a.length), byName = {};
  for (const x of found.sort((a, b) => (b.root - a.root) || a.j.scene.localeCompare(b.j.scene))) {
    const j = x.j, base = x.root ? j.scene : bases.find(b => j.scene.startsWith(b + '-')), name = base || j.scene, view = x.root || !base ? 'main' : j.scene.slice(base.length + 1);
    const s = byName[name] || (byName[name] = newScene(name, j.title, 'audit', x.d)); if (!M.scenes.includes(s)) M.scenes.push(s);
    addView(s, view); const main = view === 'main';
    const picDirs = [x.d, path.join(x.d, 'frames')]; let pictured = 0;
    for (const fr of j.clipping.frames) {
      const fn = `${j.scene}-${String(fr.frame).padStart(2, '0')}.png`, dir = picDirs.find(p => fs.existsSync(path.join(p, fn)));
      if (main || !(fr.step in s.labels)) s.labels[fr.step] = fr.label || '';
      if (dir) { const p = path.join(dir, fn); claimed.add(path.resolve(p)); s.frames.push({ view, step: fr.step, n: fr.frame, label: fr.label || '', file: p }); pictured++; }
      for (const l of fr.bad || []) s.clip.push({ step: fr.step, run: view, a: l.a, b: l.b, cm: l.cm, allowed: l.allowed, over: true, seen: l.seen });
      for (const l of fr.touching || []) if (l.allowed < 99) s.clip.push({ step: fr.step, run: view, a: l.a, b: l.b, cm: l.cm, allowed: l.allowed, over: l.cm > l.allowed });
      if ((fr.cameraInside || []).length) s.camera.push({ step: fr.step, view, text: 'the record says the camera is inside ' + fr.cameraInside.map(c => typeof c === 'string' ? c : c.part || c.name || JSON.stringify(c)).join(', ') });
      s.stepsRun = Math.max(s.stepsRun, fr.step + 1);
    }
    if (pictured < j.clipping.frames.length) s.notes.push(`${view} run: ${j.clipping.frames.length - pictured} of ${j.clipping.frames.length} strip frames have no PNG in the folder (measured, not pictured)`);
    for (const n of ['view.png', 'strip.jpg']) for (const dir of picDirs) { const p = path.join(dir, `${j.scene}-${n}`); if (fs.existsSync(p)) { claimed.add(path.resolve(p)); if (n === 'view.png') s.overviews.push({ view, file: p }); else M.others.push(p); } }
    const e = j.clipping.everyStep;
    if (e) {
      s.measured.clipEveryStep = true; s.stepsRun = Math.max(s.stepsRun, e.steps || 0);
      for (const l of e.over || []) { const [a, b] = String(l.pair).split(/ in | \/ /); s.clip.push({ step: Math.round((l.at || 0) / STEP), run: view, a, b: b || '', cm: l.cm, allowed: l.allowed ?? LIMITS.clipCm, over: true, span: `over on ${l.steps} steps` + (l.first != null ? `, ${l.first} to ${l.last} s` : '') }); }
      for (const l of e.within || []) { const [a, b] = String(l.pair).split(/ in | \/ /); s.clip.push({ step: Math.round((l.at || 0) / STEP), run: view, a, b: b || '', cm: l.cm, allowed: l.allowed ?? LIMITS.clipCm, over: false, span: `touching on ${l.steps} steps` }); }
    } else s.measured.clipAtPictures = true;
    if (j.clipping.model) for (const m of j.clipping.model) { const part = String(m).replace(/: \d+ balls.*$/, ''); if (!s.measured.parts.includes(part)) s.measured.parts.push(part); }
    for (const [who, w] of Object.entries(j.who || {})) {
      s.measured.joints = true; s.stepsRun = Math.max(s.stepsRun, w.steps || 0);
      const sec = t => t == null ? null : Math.round(t / STEP), when = txt => { const m = / at (-?[\d.]+) s/.exec(txt || ''); return m ? sec(+m[1]) : null; };
      for (const q of w.joints || []) if (q.over) s.joints.push({ step: sec(q.at), run: view, who, text: `${who}: ${q.what} ${q.most} ${q.unit} (limit ${q.limit})`, key: `${who}|${q.what}`, rank: q.most - q.limit });
      if (w.jointJump && w.jointJump.cm > LIMITS.jumpCm) s.joints.push({ step: when(w.jointJump.where), run: view, who, text: `${who}: ${w.jointJump.where.replace(/ at .*/, '')} moved ${w.jointJump.cm} cm in one step (limit ${LIMITS.jumpCm})`, key: `${who}|jump`, rank: w.jointJump.cm });
      for (const q of w.planted || []) { s.measured.slide = true; s.slide.push({ step: null, run: view, who, what: q.what, cm: q.slideCm }); }
    }
    for (const line of Array.isArray(j.joints) ? j.joints : []) {
      s.measured.joints = true; if (!/^JOINT /.test(line)) continue;
      const m = / step (\d+)/.exec(line); s.joints.push({ step: m ? +m[1] : null, run: view, who: '', text: line.replace(/^JOINT /, ''), key: line.replace(/\d+(\.\d+)?/g, '#'), rank: 1 });
    }
    for (const [k, w] of Object.entries(j.wireToHeadSteps || {})) if (w.under35cm > 0) s.wire.push({ step: w.nearestAtStep, run: view, text: `wire ${(w.min * 100).toFixed(1)} cm from the middle of the head of person ${+k + 1} (limit ${LIMITS.wireCm}), under on ${w.under35cm} steps` });
  }
  for (const s of Object.values(byName)) if (!s.measured.joints) s.notes.push('no joint or planted-limb measurement in this record');
}

// ---------- hull climb ----------
function readHull(run, M, claimed) {
  for (const d of [run, ...ls(run).filter(e => e.isDirectory()).map(e => path.join(run, e.name))]) {
    const pics = ls(d).filter(e => e.isFile()).map(e => /^(.*)-step-(\d+)-([a-z]+)-(.+)\.png$/.exec(e.name)).filter(Boolean); if (!pics.length) continue;
    const s = newScene(pics[0][1], '', 'hull', d); M.scenes.push(s);
    let camNames = null; const txt = [path.join(d, 'clipping.txt'), path.join(path.dirname(d), s.name + '-clipping.txt')].find(f => fs.existsSync(f));
    const phase = {}; for (const m of pics) { phase[+m[2]] = m[3]; s.labels[+m[2]] = m[3]; }
    if (txt) {
      for (const line of fs.readFileSync(txt, 'utf8').split(/\r?\n/)) {
        let m = /^SHOT (.*?)-step-(\d+)-[a-z]+: (.*?)\. Cameras (.*?) m outside the steel \((.*)\)/.exec(line);
        if (m) {
          const step = +m[2]; s.measured.clipAtPictures = true;
          for (const c of m[3].matchAll(/([^;]+?) in ([^;]+?) (\d+(?:\.\d+)?) cm/g)) s.clip.push({ step, run: 'pictures', a: c[1].trim(), b: c[2].trim(), cm: +c[3], allowed: LIMITS.clipCm, over: +c[3] > LIMITS.clipCm });
          const dist = m[4].split(',').map(Number); camNames = m[5].split(',').map(v => v.trim().replace(/ /g, '-'));
          dist.forEach((v, i) => { if (v <= LIMITS.cameraM) s.camera.push({ step, view: camNames[i], text: `the record puts this camera ${v} m outside the steel (inside or touching it)` }); });
          continue;
        }
        m = /^CLIP (\{.*\})\s*$/.exec(line); const j = m && (() => { try { return JSON.parse(m[1]); } catch (e) { return null; } })();
        if (j) {
          s.measured.clipEveryStep = true; s.stepsRun = j.steps || 0; s.title = `climb at z ${j.z}, side ${j.SIDE}, ${j.people} on the hull, up ${j.up}, slips ${j.slips}`;
          for (const [grp, tag] of [['worst', 'climb'], ['walk', 'standing after'], ['swim', 'swimming']]) for (const [pair, v] of Object.entries(j[grp] || {})) { const [a, b] = pair.split(' in '); if (v && v.step != null) s.clip.push({ step: v.step, run: 'every step', a, b: b || '', cm: v.cm, allowed: LIMITS.clipCm, over: v.cm > LIMITS.clipCm, span: `${tag}, phase ${v.ph}` }); }
          const noStep = o => Object.entries(o || {}).map(([k, v]) => `${k} ${v} cm`).join('; ');
          if (noStep(j.byBox)) s.notes.push('in the record with NO step, by the older box measure (round limbs measure less): ' + noStep(j.byBox));
          if (noStep(j.within)) s.notes.push('in the record with NO step, inside a wider allowance: ' + noStep(j.within));
          if (j.splay) s.notes.push(`widest thigh ${j.splay.deg} deg at step ${j.splay.step} (${j.splay.ph}); both thighs ${j.splay.both} deg at step ${j.splay.bothStep}`);
        }
      }
    } else s.notes.push('no clipping.txt found: picture rules only');
    s.notes.push('no joint or planted-limb measurement in this record');
    const order = camNames || ['side', 'end-on', 'above', 'other-player'];
    for (const m of pics.sort((a, b) => +a[2] - +b[2] || order.indexOf(a[4]) - order.indexOf(b[4]))) { const p = path.join(d, m[0]); claimed.add(path.resolve(p)); s.frames.push({ view: m[4], step: +m[2], n: null, label: m[3], file: p }); s.stepsRun = Math.max(s.stepsRun, +m[2] + 1); }
    for (const v of order) if (s.frames.some(f => f.view === v)) addView(s, v); for (const f of s.frames) addView(s, f.view);
  }
}

// ---------- anything left ----------
function readPlain(run, M, claimed) {
  const groups = {};
  const walk = (d, depth) => { for (const e of ls(d)) { const p = path.join(d, e.name); if (e.isDirectory()) { if (depth < 3 && e.name !== 'node_modules') walk(p, depth + 1); continue; } if (!isPic(e.name) || isOurs(e.name) || claimed.has(path.resolve(p))) continue;
    if (!/\.png$/i.test(e.name)) { M.others.push(p); continue; }
    const base = e.name.replace(/\.png$/i, ''), m = /^(.*?)[-_ ]?(\d+)$/.exec(base), key = path.relative(run, d).replace(/\\/g, '/') + '|' + (m ? m[1] : base);
    (groups[key] || (groups[key] = [])).push({ p, n: m ? +m[2] : null, base }); } };
  walk(run, 0);
  for (const [key, list] of Object.entries(groups)) {
    const [rel, pre] = key.split('|'), s = newScene((rel ? rel + '/' : '') + (pre || 'pictures'), 'pictures with no record', 'plain', path.dirname(list[0].p)); s.notes.push('no measurements found for these pictures: picture rules only');
    list.sort((a, b) => (a.n ?? 0) - (b.n ?? 0)); addView(s, 'main');
    list.forEach((x, i) => { if (x.n == null && list.length === 1) s.overviews.push({ view: 'main', file: x.p }); else s.frames.push({ view: 'main', step: x.n ?? i, n: null, label: '', file: x.p }); });
    s.stepsRun = 0; M.scenes.push(s);
  }
}

function notesFromText(run, M) {
  // lines in the run's own report files that say something was not measured: printed on the first page, never used to pass anything
  for (const d of [run, ...ls(run).filter(e => e.isDirectory()).map(e => path.join(run, e.name))]) for (const e of ls(d)) {
    if (!e.isFile() || !/\.(md|txt)$/i.test(e.name) || /^FLAGS\.md$/i.test(e.name)) continue; let t = ''; try { t = fs.readFileSync(path.join(d, e.name), 'utf8'); } catch (err) { continue; }
    for (const line of t.split(/\r?\n/)) if (/not measured|unmeasured|not checked by the tool|by picture only/i.test(line)) { const txt = `${path.relative(run, path.join(d, e.name)).replace(/\\/g, '/')}: ${line.trim().slice(0, 400)}`; if (!M.unmeasured.includes(txt)) M.unmeasured.push(txt); }
  }
}

function load(run) {
  run = path.resolve(run); if (!fs.existsSync(run) || !fs.statSync(run).isDirectory()) throw new Error('not a folder: ' + run);
  const M = { run, scenes: [], others: [], notes: [], unmeasured: [] }, claimed = new Set();
  readKit(run, M, claimed); readAudit(run, M, claimed); readHull(run, M, claimed); readPlain(run, M, claimed); notesFromText(run, M);
  for (const s of M.scenes) { s.frames.sort((a, b) => a.step - b.step || s.views.indexOf(a.view) - s.views.indexOf(b.view)); for (const f of s.frames) { f.scene = s.name; f.phase = phaseOf(s.labels[f.step] ?? f.label); } }
  return M;
}

// ---------- picture measures ----------
function measurePictures(M, log) {
  const pix = require('./pix.js'); let n = 0, bad = 0;
  for (const s of M.scenes) {
    const last = {};
    for (const f of [...s.frames, ...s.overviews]) {
      if (f.missing || !fs.existsSync(f.file)) { f.missing = true; continue; }
      let st; try { st = pix.stats(f.file); } catch (e) { f.unreadable = String(e.message || e).slice(0, 120); bad++; continue; }
      f.w = st.w; f.h = st.h; f.flat = st.flat; f.flatColour = st.flatColour; f.spread = st.spread;
      if (f.step != null) { f.change = last[f.view] ? pix.change(last[f.view].st, st) : null; f.changeFrom = last[f.view] ? last[f.view].step : null; last[f.view] = { st, step: f.step }; }
      if (++n % 50 === 0 && log) log(`  pictures read: ${n}`);
    }
  }
  M.picturesRead = n; M.picturesUnreadable = bad; return M;
}

// ---------- apply the rules ----------
function flag(M, opts = {}) {
  const { RULES } = require('./rules.js'), L = Object.assign({}, LIMITS, opts.limits || {});
  const rules = RULES.filter(r => !(opts.skip || []).includes(r.code));
  for (const s of M.scenes) {
    const pictured = [...new Set(s.frames.map(f => f.step))].sort((a, b) => a - b), byStep = new Map();
    s.pictured = pictured;
    const nearest = step => pictured.length ? pictured.reduce((b, p) => Math.abs(p - step) < Math.abs(b - step) ? p : b, pictured[0]) : step;
    for (const r of rules) {
      const add = (step, reason, o = {}) => {
        if (step == null) step = pictured[0] ?? 0; const t = nearest(step);
        if (t !== step) reason += ` [measured at step ${step}; nearest picture is step ${t}]`;
        if (!pictured.length) reason += ' [NO PICTURE of this scene exists]';
        const list = byStep.get(t) || (byStep.set(t, []), byStep.get(t)), key = r.code + '|' + (o.key || reason) + '|' + (o.view || ''), old = list.find(x => x.key === key);
        if (old) { if ((o.rank || 0) > old.rank) Object.assign(old, { reason, rank: o.rank }); return; }
        list.push({ code: r.code, tier: r.tier, reason, view: o.view || null, key, rank: o.rank || 0 });
      };
      try { r.run(s, add, L, M); } catch (e) { s.notes.push(`rule ${r.code} failed on this scene: ${e.message}`); }
    }
    s.steps = [...byStep.entries()].sort((a, b) => a[0] - b[0]).map(([step, flags]) => ({ step, tier: Math.min(...flags.map(f => f.tier)), flags: flags.sort((a, b) => a.tier - b.tier || b.rank - a.rank), frames: s.frames.filter(f => f.step === step) }));
    for (const f of s.frames) { const st = byStep.get(f.step); f.flagged = !!st; f.tier = st ? Math.min(...st.map(x => x.tier)) : null; f.codes = st ? [...new Set(st.filter(x => !x.view || x.view === f.view).map(x => x.code))] : []; }
  }
  const frames = M.scenes.flatMap(s => s.frames), byCode = {};
  for (const s of M.scenes) for (const st of s.steps) for (const c of new Set(st.flags.map(f => f.code))) { const b = byCode[c] || (byCode[c] = { steps: 0, frames: 0 }); b.steps++; b.frames += st.frames.length; }
  M.rules = rules.map(r => ({ code: r.code, tier: r.tier, means: r.means }));
  M.totals = { scenes: M.scenes.length, stepsRun: M.scenes.reduce((a, s) => a + s.stepsRun, 0), frames: frames.length, overviews: M.scenes.reduce((a, s) => a + s.overviews.length, 0), others: M.others.length,
    flaggedSteps: M.scenes.reduce((a, s) => a + s.steps.length, 0), picturedSteps: M.scenes.reduce((a, s) => a + s.pictured.length, 0), flaggedFrames: frames.filter(f => f.flagged).length,
    byTier: [1, 2, 3].map(t => ({ tier: t, steps: M.scenes.reduce((a, s) => a + s.steps.filter(x => x.tier === t).length, 0), frames: frames.filter(f => f.tier === t).length })), byCode };
  M.limits = L; return M;
}

const CANNOT = [
  'Gate 2 item 1, technique: whether the move is the researched method. Compare the key poses with the research line yourself.',
  'Gate 2 item 2, contact: whether people who should hold each other DO touch and hold. The tool measures passing through, never holding.',
  'Gate 2 item 3, weight and gravity: load under what carries it, limp parts drooping, effort, momentum.',
  'Gate 2 item 4, limbs do the work: only joint lines and planted-limb slide are read, and only where the run recorded them. Gliding and "is this limb doing the work" are not judged.',
  'Anything the clipping tool was not given as a part (straps, ropes, lines, new gear): it is not measured, so no flag can come from it. See "measured parts" and "the run\'s own notes" below.',
  'Gate 2 item 6, seconds, tests, lockstep, AI crew: not read.',
  'Looks: whether a pose reads as stiff, awkward or wrong although nothing is over a limit.'
];

function run(dir, opts = {}) { const M = load(dir); if (opts.pictures !== false) measurePictures(M, opts.log); return flag(M, opts); }
module.exports = { load, measurePictures, flag, run, LIMITS, STEP, CANNOT, phaseOf, isOurs };
