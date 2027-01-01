// Not a scene (no name). Makes a kit scene out of one entry of the animation audit's own list, handover/tools/anim-audit-scenes.js, read from the WORKTREE BEING CHECKED
// (its own copy, so a branch that changed the set-up is measured with its own; the kit checkout's copy where the worktree has none). Nothing is copied: the old list stays the one place the set-up is written.
// What is taken: title, mission (M), weather (W), seed, role and more (the crew), frames * every (the steps), clip, setup, and measure's contacts as planted limbs. CAM is not used: the kit's four views are.
const path = require('path'), fs = require('fs');
module.exports = (key, o) => {
  const i = process.argv.indexOf('--root'), root = path.resolve(i > 0 ? process.argv[i + 1] : '.'), own = path.join(root, 'handover', 'tools', 'anim-audit-scenes.js'), mine = path.resolve(__dirname, '..', '..', 'anim-audit-scenes.js');
  let sc = null, from = own; try { sc = require(fs.existsSync(own) ? own : (from = mine))[key]; } catch (e) { sc = null; }
  if (!sc) return { ...o, absent: 'anim-audit-scenes.js of this worktree has no scene ' + key /* check.js leaves an absent scene out of an area, all and changed, and says so; named outright it runs and prints BROKE */, title: o.title || key, mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 1, every: 1, clip: {}, setup: new Function('throw new Error(' + JSON.stringify('anim-audit-scenes.js of this worktree has no scene ' + key) + ')') };
  const spec = sc.measure || {}, planted = []; (Array.isArray(spec) ? spec : [spec, spec.other]).forEach((m, k) => { for (const c of (m && m.contacts) || []) planted.push({ who: k, j: c.j, on: c.on, frame: c.frame || m.frame || 'hl', when: c.when, from: c.from, to: c.to }); });
  const clip = { ...(sc.clip || {}) }; delete clip.strict;
  return { title: String(sc.title).replace(/^\d+[a-z]?\s+/, ''), mission: sc.M || 'trawler', weather: sc.W || 'squall', seed: sc.seed || 3, crew: [sc.role || 'swimmer', ...(sc.more || [])], steps: sc.frames * sc.every, every: sc.every, clip, setup: sc.setup, planted, audit: key, auditFile: from.replace(/\\/g, '/'), ...o };
};
