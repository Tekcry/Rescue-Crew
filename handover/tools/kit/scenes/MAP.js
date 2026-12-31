// Which scenes a changed file calls for: [pattern of the path, [areas or scene names, or 'all']]. Every pattern that matches adds its scenes. Used by `check.js changed` and `area.js changed`.
// Areas: heli (doorway, wire), trawler (hull climb), rest (bodies at rest), fire, space. A new scene needs no line here if its area already has one.
module.exports = [
  [/^js\/(main|math|water|crew|input|heli)\.js$/, ['all']],
  [/^vendor\//, ['all']],
  [/^handover\/tools\/(clipping|clipping-solid|joints|anim-audit)\.js$/, ['all']],
  [/^js\/storm\/(sim|art|limp)\.js$/, ['heli', 'trawler', 'rest']],
  [/^js\/hand\.js$/, ['heli', 'trawler', 'rest', 'fire', 'space']],
  [/^js\/storm\/seats\.js$/, ['heli', 'rest']],
  [/^js\/storm\/(ships|wreck|fleet)\.js$/, ['trawler']],
  [/^js\/fire\//, ['fire']],
  [/^js\/(space|dead)\//, ['space']]
];
