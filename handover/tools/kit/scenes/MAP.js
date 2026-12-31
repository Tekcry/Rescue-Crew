// Which scenes a changed file calls for: [pattern of the path, [areas or scene names, or 'all']]. Every pattern that matches adds its scenes. Used by `check.js changed` and `area.js changed`.
// Areas: heli (doorway, wire), trawler (hull climb), rest (bodies at rest), water (swimming), deck (on a ship's deck), fire, space. A new scene needs no line here if its area already has one.
module.exports = [
  [/^js\/(main|math|water|crew|input|heli)\.js$/, ['all']],
  [/^vendor\//, ['all']],
  [/^handover\/tools\/(clipping|clipping-solid|joints|anim-audit)\.js$/, ['all']],
  [/^js\/storm\/(sim|art|limp)\.js$/, ['heli', 'trawler', 'rest', 'water', 'deck']],
  [/^js\/hand\.js$/, ['heli', 'trawler', 'rest', 'water', 'deck', 'fire', 'space']],
  [/^js\/storm\/seats\.js$/, ['heli', 'rest']],
  [/^js\/storm\/(ships|wreck|fleet)\.js$/, ['trawler', 'deck']],
  [/^js\/fire\//, ['fire']],
  [/^js\/(space|dead)\//, ['space']]
];
