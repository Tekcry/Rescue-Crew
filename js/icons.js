// The little pictures on the buttons, drawn on a 24 by 24 grid. One for each kind of thing a player does, not one for each label: every way of getting somewhere has the same one, every way of
// fastening has the same one. Found by the words of the label, so a new label gets one by itself.
(function () {
const S = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, O = (x, y, r, w = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}"/>`, P = d => `<path d="${d}"/>`;
const PIC = {
  hand: P('M7 12V6.5a1.5 1.5 0 013 0V11V4.500a1.500 1.500 0 013 0V11V5.500a1.500 1.500 0 013 0V12V9a1.500 1.500 0 013 0v6c0 4-2.600 6.500-6 6.500c-3 0-4.600-1.300-6-4L4.400 12.700c-.8-1.600 1.200-2.700 2.200-1.400z'),
  letgo: P('M7 14V9.500a1.400 1.400 0 012.800 0V13V8a1.400 1.400 0 012.800 0v5V8.800a1.400 1.400 0 012.800 0V14v-2.200a1.400 1.400 0 012.800 0V16c0 3.500-2.300 5.500-5.500 5.500c-2.700 0-4.100-1.200-5.400-3.500l-2.200-3.800c-.8-1.500 1.100-2.500 2-1.300z') + S('M5 5L3.500 3.500M12.500 3.500v-2M20 5l1.500-1.500', 2.200),
  carry: C(7, 6, 2.6) + S('M7 11v5l-2 5M7 16l3 5M7 11.500h5', 2.6) + S('M10 8.500c3-1.500 7-1.500 9 1.500l1 4', 3.4),
  hook: O(12, 4.5, 2, 2.2) + S('M12 7v5.500M12 12.500c5 0 6 8.500 0 8.500c-3 0-4.500-2-4.500-4.500', 2.7),
  door: S('M5 3h9v18H5zM14 5l5 2v12l-5 2', 2.4) + C(11, 12.5, 1.4),
  lock: S('M8 11V7.500a4 4 0 018 0V11') + P('M5.500 10.500h13a1 1 0 011 1V20a1 1 0 01-1 1h-13a1 1 0 01-1-1v-8.500a1 1 0 011-1z'),
  move: C(15, 4.5, 2.4) + S('M13 9L9.500 14l4 2.500l-1 5M9.500 14L7 18.500H3.500M13 9L8.500 9.500L6.500 12M13 9l3 3h3.500', 2.500),
  axe: S('M6 21L15.500 6.500', 2.8) + P('M12 3.500c3-1.500 7.500-.5 9.500 4.500c-2 .3-4.300 1.300-5.700 3.300L11 8z'),
  fix: P('M21 6.500a5.500 5.500 0 01-7.300 5.200L7 20.300a2.500 2.500 0 01-3.600-3.500l8.700-6.500A5.500 5.500 0 0117.500 3l-3 3.200l.7 2.700l2.700.6z'),
  water: S('M3 19l8-8M8 8l7 7', 3) + C(17, 7, 1.5) + C(20.500, 4, 1.3) + C(20.500, 9.5, 1.3) + C(14.500, 3.500, 1.3),
  seat: S('M7 3v10h9.500v8M7 13v8', 3),
  air: S('M3 9h10.500a2.700 2.700 0 10-2.500-3.700M3 13.500h15a2.700 2.700 0 11-2.500 3.700M3 18h7', 2.4),
  ring: O(12, 12, 6.2, 5) + '<path d="M12 3v5.500M12 15.500V21M3 12h5.500M15.500 12H21" stroke="#fff" stroke-width="2.200"/>',
  say: P('M5 4h14a2 2 0 012 2v8a2 2 0 01-2 2h-7l-5 5v-5H5a2 2 0 01-2-2V6a2 2 0 012-2z') + '<path d="M7.500 8.500h9M7.500 11.800h5.500" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>'
};
const MAP = [
  [/locked|held shut|sealed off|stuck|choked|jammed|under pressure|^no |^needs|^in use$/i, 'lock'], // cannot be done now
  [/orders?$|flare|clear|\brun\b|tell/i, 'say'], // telling others
  [/hoods?\b/i, 'air'],
  [/seat|strap in|\bsit\b|get on|drive|controls|pilot|wheel|shaft|lever/i, 'seat'], // working from a place
  [/let go|unhook|unclip|disconnect|uncouple|put down|release|undo|^free/i, 'letgo'],
  [/break|swing|axe|crowbar|force|prise|cut free|window|chop/i, 'axe'],
  [/throw ring|float|raft/i, 'ring'],
  [/cannon|spray|put it out|extinguisher|water|fog|jet/i, 'water'],
  [/weld|tack|plate|\bcut\b|\bjoin|\bstart\b|^(lab|habitat|truss) o(n|ff)$|patch|^fix|repair|cable|breaker|switch|bolt|crank/i, 'fix'],
  [/strop|hook|clip|connect|couple|winch|basket/i, 'hook'], // fastening
  [/carry|drag|lift|stretcher/i, 'carry'],
  [/\bair\b/i, 'air'],
  [/push off|climb|step|dive|jump|slide|ladder|get in|get off|through|onto/i, 'move'], // getting yourself somewhere
  [/open|shut|push|door|gate/i, 'door']
], found = {};
globalThis.Icons = { PIC, of(label) { return found[label] || (found[label] = (MAP.find(m => m[0].test(label)) || [0, 'hand'])[1]); } };
})();
