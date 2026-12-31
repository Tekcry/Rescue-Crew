// The flag rules. One object per rule; add a rule by adding an object to RULES (see FLAGS.md).
//   code   short name printed on the frame
//   tier   1 = a measured fault, 2 = worth a look (near miss, biggest change), 3 = a pose a person must judge
//   means  one line for the first page of the sheet
//   run(scene, add, L, model)   call add(step, reason, { view, key, rank }) for every step to flag.
//     step  the step the measure belongs to; the engine moves it to the nearest pictured step and says so in the reason.
//           null = the record gives no step.
//     view  only when the flag is about one view's picture (CAMERA, MOTION). All views of a flagged step are still shown.
//     key   reasons with the same key on the same pictured step are merged, keeping the one with the highest rank.
// scene fields are described at newScene() in lib.js. L is the limits table (lib.js LIMITS).
const pair = c => c.b ? `${c.a} in ${c.b}` : c.a;
// anim-audit takes each view on a separate run, and the runs are not identical step for step: say which run a measure came from
const from = (s, x) => s.source === "audit" && s.views.length > 1 && x.run ? ` (${x.run} run)` : "";

const RULES = [
  { code: 'CLIP', tier: 1, means: 'A clipping line over 2 cm (from the run record). Joined segments of one body (allowance 99) are left out.',
    run(s, add, L) { for (const c of s.clip) if (c.allowed < 99 && c.cm > L.clipCm) add(c.step, `${pair(c)} ${c.cm} cm${c.allowed > L.clipCm ? ` (the run allowed ${c.allowed})` : ''}${c.span ? ', ' + c.span : ''}${c.seen === false ? ', hidden from this camera' : ''}${from(s, c)}`, { key: pair(c), rank: c.cm }); } },

  { code: 'JOINT', tier: 1, means: 'A joint line: elbow or knee past straight or the wrong way, range exceeded, limb longer than its bones, or a joint that jumped between steps.',
    run(s, add) { for (const j of s.joints) add(j.step, j.text + (j.step == null ? ' (the record gives no step for this)' : '') + from(s, j), { key: j.key, rank: j.rank }); } },

  { code: 'PLANT', tier: 1, means: 'A planted hand or boot moved more than the limit from where it was put (1 cm; a kit run carries its own limit, 2 cm, and the reason line says which).',
    run(s, add, L) {
      const lim = s.slideCm ?? L.slideCm;
      for (const p of s.slide) if (p.cm > lim) {
        const txt = `${p.who}: ${p.what} moved ${p.cm} cm (limit ${lim})${from(s, p)}`;
        if (p.step != null) add(p.step, txt, { key: p.who + '|' + p.what, rank: p.cm });
        else if (s.pictured.length) for (const st of [s.pictured[0], s.pictured[s.pictured.length - 1]]) add(st, txt + ' - the record gives no step: compare the first and last picture', { key: p.who + '|' + p.what, rank: p.cm });
        else add(null, txt, { key: p.who + '|' + p.what, rank: p.cm });
      }
    } },

  { code: 'WIRE', tier: 1, means: 'The winch wire came within 35 cm of the middle of a head.',
    run(s, add) { for (const w of s.wire) add(w.step, w.text + from(s, w), { key: w.text.replace(/\d+/g, '#') }); } },

  { code: 'KIT', tier: 1, means: 'A step the tool kit itself flagged in run.json.',
    run(s, add) { for (const k of s.kit) add(k.step, 'kit: ' + k.why, { key: 'kit' + k.step }); } },

  { code: 'CAMERA', tier: 1, means: 'NOT a body fault: the camera is inside a solid or under water (the record says so, or the picture is one flat colour). Retake the picture before judging the step.',
    run(s, add, L) {
      for (const c of s.camera) add(c.step, c.text, { view: c.view, key: 'rec' });
      for (const f of s.frames) if (f.flat != null && (f.flat >= L.flatShare || f.spread <= L.flatSpread)) add(f.step, `${Math.round(f.flat * 100)}% of the picture is one colour (${f.flatColour}), spread ${f.spread}`, { view: f.view, key: 'flat' });
      for (const f of s.frames) if (f.missing || f.unreadable) add(f.step, f.missing ? 'picture file named in the record is missing' : 'picture could not be read: ' + f.unreadable, { view: f.view, key: 'unread' });
    } },

  { code: 'DEEP', tier: 2, means: 'The deepest clipping of the scene, whatever its size.',
    run(s, add, L) { const c = s.clip.filter(c => c.allowed < 99 && c.cm >= L.deepFloorCm).sort((a, b) => b.cm - a.cm)[0]; if (c) add(c.step, `deepest of the scene: ${pair(c)} ${c.cm} cm${from(s, c)}`, { key: 'deep' }); } },

  { code: 'NEAR', tier: 2, means: 'The nearest miss: the deepest clipping that is still under the 2 cm limit.',
    run(s, add, L) { const c = s.clip.filter(c => c.allowed < 99 && c.cm >= L.deepFloorCm && c.cm <= L.clipCm).sort((a, b) => b.cm - a.cm)[0]; if (c) add(c.step, `nearest miss: ${pair(c)} ${c.cm} cm of ${L.clipCm}${from(s, c)}`, { key: 'near' }); } },

  { code: 'MOTION', tier: 2, means: 'The greatest change between two consecutive pictures of one view (pixel difference): where a pop, a jump or a swap of pose would show.',
    run(s, add) { for (const v of s.views) { const f = s.frames.filter(f => f.view === v && f.change != null).sort((a, b) => b.change - a.change)[0]; if (f && f.change > 0) add(f.step, `greatest change in the ${v} view: ${f.change} from step ${f.changeFrom}`, { view: v, key: 'motion' }); } } },

  { code: 'KEY', tier: 3, means: 'A key pose a person must judge for technique, contact and weight: the start, each contact change, the end.',
    run(s, add) {
      const p = s.pictured; if (!p.length) return; const lab = st => s.labels[st] ?? '', ph = st => require('./lib.js').phaseOf(lab(st));
      add(p[0], 'start' + (lab(p[0]) ? `: ${lab(p[0])}` : ''), { key: 'start' });
      for (let i = 1; i < p.length; i++) if (ph(p[i]) !== ph(p[i - 1])) add(p[i], `contact change: "${lab(p[i - 1])}" to "${lab(p[i])}"`, { key: 'change' });
      add(p[p.length - 1], 'end' + (lab(p[p.length - 1]) ? `: ${lab(p[p.length - 1])}` : ''), { key: 'end' });
    } },

  { code: 'PHASE', tier: 3, means: 'The first and last pictured step of every phase.',
    run(s, add) {
      const p = s.pictured; if (!p.length) return; const lab = st => s.labels[st] ?? '', ph = st => require('./lib.js').phaseOf(lab(st));
      for (let i = 0; i < p.length; i++) { const first = i === 0 || ph(p[i]) !== ph(p[i - 1]), last = i === p.length - 1 || ph(p[i]) !== ph(p[i + 1]); if (first || last) add(p[i], `${first && last ? 'only' : first ? 'first' : 'last'} step of phase "${ph(p[i]) || 'whole scene'}"`, { key: 'phase' }); }
    } }
];
module.exports = { RULES };
