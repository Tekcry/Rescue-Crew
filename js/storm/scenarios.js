// The scenario sheets: one entry a mission, plain data. How to write one: handover/tools/SCENARIOS.md. Check one: node handover/tools/scenario.js <name>
// At load each sheet is turned into the MISSIONS entry the sim already reads and the RESCUES entry the menu and the crew screen already read. Nothing here runs during a rescue.
// A draft (draft: true) is in neither list that anything counts through: it opens from a link, index.html?m=<name>, and DRAFT and its name stay on the screen.
(function () {
// Missions that are still written out in ships.js as well. Until a name is put in here the game plays the old entry, and its sheet opens as a draft called <name>-sheet
const TAKEN = [];

const SHEETS = {
  tanker: {
    name: 'Tanker', swell: 120, blow: 5.2, cabin: 6, minutes: 20,
    places: [['tanker', 0, 0, { yaw: 1.25, sinks: { squall: 215, storm: 200, monster: 190 } }]],
    base: ['rock', 0, 135],
    count: { squall: 10, storm: 12, monster: 14 }, // the first so many of the list
    people: [
      ['Captain', 'skipper', ['deck', 1.5, 73]],
      ['Cook', 'cook', ['deck', 4, 18], { flare: 1 }],
      ['Deckhand', 'deckhand', ['deck', -5, -45]],
      ['Biscuit', 'dog', ['deck', 3, 24]],
      ['Engineer', 'engineer', ['deck', -12.8, 35]],
      ['Bosun', 'bosun', ['deck', 12.8, -30]],
      ['Cadet', 'cadet', ['deck', 4, -49]],
      ['Stoker', 'stoker', ['deck', -4, 51]],
      ['Mate', 'mate', ['deck', 5, -14]],
      ['Medic', 'medic', ['deck', -6, 21]],
      ['Purser', 'purser', ['deck', 7, 90.5]],
      ['Oiler', 'oiler', ['deck', -6, 90]],
      ['Painter', 'painter', ['deck', -4, -76]],
      ['Welder', 'welder', ['deck', -5, -12]]
    ]
  },
  // One boat in a squall, two in a storm, three in a monster storm
  trawler: {
    name: 'Trawler', cabin: 5, minutes: 20,
    places: [['wreck', 0, 0, { yaw: .7 }]],
    people: [
      ['Skipper', 'skipper', ['hull', 0], { flare: 1, wait: 'stand' }],
      ['Biscuit', 'dog', ['sea', 7.5, -4.5]],
      ['Deckhand', 'deckhand', ['hull', 0], { flare: 1, seat: [0, 3.08, 1.8], wait: 'sit', warm: .9 }]
    ],
    by: {
      storm: {
        places: [['wreck', 0, 0, { yaw: .7, life: .7 }], ['wreck', -56, -30, { yaw: 2.1, life: 1 }], ['raft', 13, 12], ['raft', -44, -16]],
        base: ['rock', 0, 105],
        people: [
          ['Skipper', 'skipper', ['hull', 0], { flare: 1 }],
          ['Cook', 'cook', ['hull', 1], { flare: 1, pocket: .5 }],
          ['Biscuit', 'dog', ['sea', 9, -6, 0]],
          ['Deckhand', 'deckhand', ['sea', -10, 8, 1]],
          ['Cadet', 'cadet', ['sea', -12, 7, 0]],
          ['Stoker', 'stoker', ['sea', 9, 10, 1]]
        ]
      },
      monster: {
        places: [['wreck', 0, 0, { yaw: .7, life: .6 }], ['wreck', -56, -30, { yaw: 2.1, life: .85 }], ['wreck', 54, -42, { yaw: -.4, life: 1.1 }], ['raft', 13, 12], ['raft', -44, -16], ['raft', 41, -30]],
        base: ['rock', 0, 105],
        people: [
          ['Skipper', 'skipper', ['hull', 0], { flare: 1 }],
          ['Cook', 'cook', ['hull', 1], { flare: 1, pocket: .5 }],
          ['Engineer', 'engineer', ['hull', 2], { flare: 1 }],
          ['Biscuit', 'dog', ['sea', 9, -6, 0]],
          ['Deckhand', 'deckhand', ['sea', -10, 8, 1]],
          ['Bosun', 'bosun', ['sea', 10, 9, 2]],
          ['Cadet', 'cadet', ['sea', -12, 7, 0]],
          ['Stoker', 'stoker', ['sea', 9, 10, 1]],
          ['Mate', 'mate', ['sea', -9, -10, 2]]
        ]
      }
    }
  },
  // The proof: a small one at night, from what was already there
  'two-rafts': {
    name: 'Two rafts', draft: true, weather: 'storm', time: 'night', cabin: 4, minutes: 12,
    places: [['wreck', 0, 0, { yaw: .7, life: .9 }], ['raft', 17, 14], ['raft', -34, -20]],
    base: ['rock', 0, 105],
    people: [
      ['Skipper', 'skipper', ['hull', 0], { flare: 1 }],
      ['Deckhand', 'deckhand', ['hull', 0], { seat: [0, 3.08, 1.8], wait: 'sit' }],
      ['Cook', 'cook', ['raft', 0]],
      ['Engineer', 'engineer', ['raft', 1]],
      ['Biscuit', 'dog', ['raft', 1]]
    ]
  },
  // A ship going down with two hurt and two on their feet still aboard. The raft can wait, the deck cannot
  'last-off': {
    name: 'Last off', draft: true, weather: 'storm', time: 'day', swell: 120, blow: 5.2, cabin: 4, minutes: 12,
    places: [['tanker', 0, 0, { yaw: 1.25, sinks: { squall: 330, storm: 300, monster: 270 } }], ['raft', 10, 38]],
    base: ['rock', 0, 135],
    people: [
      ['Mate', 'mate', ['deck', 5, -14], { hurt: 1 }],
      ['Cook', 'cook', ['deck', 4, 18], { hurt: 1 }],
      ['Bosun', 'bosun', ['deck', -5, -45], { flare: 1 }],
      ['Captain', 'skipper', ['deck', 1.5, 73], { flare: 1 }],
      ['Purser', 'purser', ['raft', 0]],
      ['Cadet', 'cadet', ['raft', 0]],
      ['Biscuit', 'dog', ['raft', 0]]
    ]
  }
};

// ---------- The words a sheet may use ----------
const LEVELS = ['squall', 'storm', 'monster'];
const LINES = ['name', 'draft', 'weather', 'time', 'minutes', 'places', 'base', 'cabin', 'fuel', 'swell', 'blow', 'count', 'people', 'win', 'lose', 'by'];
const PLACES = { wreck: ['yaw', 'life'], raft: [], tanker: ['yaw', 'sinks'], rig: [], town: [] }, BASES = ['rock', 'tender', 'hill'];
const LOOKS = ['skipper', 'cook', 'deckhand', 'dog', 'engineer', 'bosun', 'cadet', 'stoker', 'mate', 'medic', 'purser', 'oiler', 'painter', 'welder'];
// where: how many numbers or ids follow the word, and what the mission must have for it
const WHERE = { hull: [1, 1, 'wrecks'], sea: [2, 3], raft: [1, 1, 'rafts'], deck: [2, 2, 'tanker'], rig: [3, 3, 'rig'], roof: [3, 3, 'town'], perch: [3, 3, 'town'] };
// Trouble as the sim knows it: a chance from 0 to 1, or a place and a chance. The rest is how they wait
const TROUBLE = ['flare', 'pocket', 'attic', 'car', 'slip', 'cab', 'dangle', 'hurt', 'wait', 'seat', 'warm', 'jacket'];
// Badly hurt: they cannot stand, hold on or get up, so only where somebody can lie or float, and with no other trouble that needs a pair of hands. The sim is told it as lies: the rig's own list in rig.js has hurt: 1 on some of its people, which nothing has ever read
const LIES = ['deck', 'rig', 'roof', 'sea'], HANDS = ['flare', 'pocket', 'attic', 'car', 'slip', 'cab', 'dangle', 'wait'];

const looks = () => new Set([...LOOKS, ...Object.values(Rescue.MISSIONS).flatMap(m => m.cast || []).map(c => c.look)]);
function entry(key, sheet) {
  const M = Rescue.MISSIONS, bad = why => { throw new Error(`scenario "${key}": ${why}`); }, known = looks();
  const num = (v, what) => typeof v === 'number' && isFinite(v) ? v : bad(`${what} must be a number, not ${JSON.stringify(v)}`);
  const only = (o, l, what) => { for (const k in o) if (!l.includes(k)) bad(`${what} has no "${k}". It may have: ${l.join(', ') || 'nothing'}`); return o; };
  const levels = (v, what) => { if (typeof v === 'number') return Object.fromEntries(LEVELS.map(w => [w, v])); only(v, LEVELS, what); for (const w of LEVELS) num(v[w], `${what} in a ${w}`); return v; };
  const places = l => { const o = {}, one = (k, v) => { if (o[k]) bad(`only one ${k}`); o[k] = v; };
    for (const [what, x, z, more = {}] of l) { if (!PLACES[what]) bad(`no place called "${what}". Places: ${Object.keys(PLACES).join(', ')}`); only(more, PLACES[what], `a ${what}`);
      if (what === 'town') { one('town', true); o.waves = M.flood.waves; if (M.flood.fuel) o.fuel = M.flood.fuel; o.base = M.flood.base; continue; } // the town and the rig come whole, and stand where they stand
      if (what === 'rig') { one('rig', 1); o.base = M.rig.base; continue; }
      num(x, `a ${what}'s x`); num(z, `a ${what}'s z`);
      if (what === 'wreck') (o.wrecks ||= []).push({ x, z, yaw: 0, ...more }); else if (what === 'raft') (o.rafts ||= []).push([x, z]);
      else { one('tanker', { x, z, yaw: more.yaw || 0 }); if (!more.sinks) bad('a tanker needs sinks: the seconds it has'); o.time = levels(more.sinks, 'sinks'); } } return o; };
  const base = ([what, x, z, yaw]) => { if (!BASES.includes(what)) bad(`no base called "${what}". Bases: ${BASES.join(', ')}`); num(x, "the base's x"); num(z, "the base's z"); return { x, z, ...(yaw === undefined ? {} : { yaw }), ...(what === 'rock' ? {} : { [what]: what === 'tender' ? 1 : true }) }; };
  const person = (row, has) => { const [name, look, where, more = {}] = row; if (typeof name !== 'string' || !Array.isArray(where)) bad(`a person is [name, looks, where, trouble], not ${JSON.stringify(row)}`);
    if (!known.has(look)) bad(`${name} looks like "${look}", and nobody does. Looks: ${[...known].join(', ')}`); only(more, TROUBLE, name); const [at, ...v] = where, W = WHERE[at]; if (!W) bad(`${name} is at "${at}". Where: ${Object.keys(WHERE).join(', ')}`);
    if (v.length < W[0] || v.length > W[1]) bad(`${name}: ${at} takes ${W[0]}${W[1] > W[0] ? ' or ' + W[1] : ''} after it`); if (W[2] && !has[W[2]]) bad(`${name} is on a ${at}, and the mission has no ${W[2]}`);
    v.forEach((q, i) => { if (!(i === 0 && (at === 'rig' || at === 'roof'))) num(q, `${name}'s place`); }); const boat = n => { if (!(has.wrecks || [])[n]) bad(`${name} is by wreck ${n}, and there is none (the first is 0)`); return n; }; if (at === 'raft' && !has.rafts[v[0]]) bad(`${name} is in raft ${v[0]}, and there is none (the first is 0)`);
    if (at === 'roof' && Rescue.TOWN && !Rescue.TOWN.by[v[0]]) bad(`${name} is on roof "${v[0]}", which the town has not got. Roofs: ${Object.keys(Rescue.TOWN.by).join(', ')}`);
    if ('hurt' in more) { if (!(num(more.hurt, `${name}'s hurt`) >= 0 && more.hurt <= 1)) bad(`${name}'s hurt is a chance from 0 to 1, not ${more.hurt}`); if (look === 'dog') bad(`${name} is the dog: only people can be hurt`); if (!LIES.includes(at)) bad(`${name} is hurt on a ${at}, and has to lie or float: ${LIES.join(', ')}`); const two = HANDS.find(k => k in more); if (two) bad(`${name} is hurt and has "${two}": one or the other`); }
    const { hurt, ...rest } = more, put = at === 'hull' ? { hull: boat(v[0]) } : at === 'raft' ? { raft: v[0] } : at === 'sea' ? { at: [v[0], v[1]], ...(v[2] === undefined ? {} : { by: boat(v[2]) }) } : { [at]: v };
    return { name, look, warm: 1, jacket: look === 'dog' ? 'dog' : 'E', ...put, ...rest, ...(hurt === undefined ? {} : { lies: hurt }) }; };
  const lines = (s, level) => { const top = !level; only(s, top ? LINES : LINES.filter(k => !['name', 'draft', 'weather', 'time', 'by', 'minutes'].includes(k)), 'a sheet'); const o = s.places ? places(s.places) : {}, was = top ? {} : first;
    if (!top && s.places && !s.people && (first.cast || []).some(c => c.raft >= (o.rafts || []).length)) bad(`somebody starts in a raft that its places in a ${level} have not got`); if (!top && s.places) for (const k of ['wrecks', 'rafts', 'tanker', 'rig', 'town', 'waves', 'time']) if (k in was && !(k in o)) o[k] = undefined; // another set of places takes the place of the first
    if (s.base) o.base = base(s.base); if (s.cabin !== undefined) o.cap = num(s.cabin, 'cabin'); for (const k of ['fuel', 'swell', 'blow']) if (s[k] !== undefined) o[k] = num(s[k], k);
    if (s.people) o.cast = s.people.map(p => person(p, { ...was, ...o })); const cast = o.cast || was.cast || []; (o.rafts || was.rafts || []).forEach((_, i) => { const n = cast.filter(c => c.raft === i).length; if (n > 6) bad(`${n} people in raft ${i}, and it holds six`); }); if (s.count !== undefined || s.people) o.people = s.count === undefined ? Object.fromEntries((top ? LEVELS : [level]).map(w => [w, cast.length])) : typeof s.count === 'number' && level ? { [level]: s.count } : levels(s.count, 'count');
    for (const w in o.people || {}) if (o.people[w] > cast.length || o.people[w] < 1) bad(`count says ${o.people[w]} people in a ${w}, and the list has ${cast.length}`);
    if (s.win && (Object.keys(s.win).join() !== 'save' || s.win.save !== 'all') || s.lose && (Object.keys(s.lose).join() !== 'crew' || s.lose.crew !== true)) bad("the only ending the sim has is win: { save: 'all' }, lose: { crew: true }"); return o; };
  let first = {}; if (!sheet.name || !sheet.places || !sheet.people || !sheet.cabin) bad('a sheet needs at least name, places, people and cabin'); if (sheet.weather && !LEVELS.includes(sheet.weather)) bad(`no weather called "${sheet.weather}"`); if (sheet.time && !['any', 'day', 'night'].includes(sheet.time)) bad(`time is any, day or night, not "${sheet.time}"`);
  first = { name: sheet.name, ...lines(sheet) }; const out = { ...first };
  if (sheet.by) { only(sheet.by, LEVELS, 'by'); out.by = {}; for (const w in sheet.by) out.by[w] = lines(sheet.by[w], w); }
  return out;
}

// ---------- Into the game ----------
const hidden = (o, k, v) => Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true, writable: true });
const Scenarios = globalThis.Scenarios = { SHEETS, TAKEN, LEVELS, PLACES, WHERE, TROUBLE, names: {}, /* the name in a link, to its sheet */ entry,
  add(key, sheet) {
    const old = key in Rescue.MISSIONS && !this.names[key], name = old && !TAKEN.includes(key) ? key + '-sheet' : key, draft = !!sheet.draft || name !== key; let M;
    try { M = entry(key, sheet); } catch (e) { if (!draft) throw e; console.error(e.message); return null; } // a draft with a mistake in it never stops the rest of the game: its link says there is no such rescue, and the console says why
    const R = { name: sheet.name, draft, get roles() { return RESCUES.trawler.roles; } }; this.names[name] = sheet;
    if (draft) { hidden(Rescue.MISSIONS, name, M); if (globalThis.RESCUES) hidden(RESCUES, name, R); } else { Rescue.MISSIONS[name] = M; if (globalThis.RESCUES && !RESCUES[name]) RESCUES[name] = R; } return name; },
  // A link that does not say which weather or time of day gets the sheet's own (js/jump.js)
  ask(j) { const s = this.names[j.m]; if (!s) return; j.d ||= s.weather; if (!j.t && s.time !== 'any') j.t = s.time; },
  // DRAFT and its name, for as long as the mission chosen is one
  tag() { const e = document.createElement('div'); e.id = 'draftTag'; e.hidden = true; e.style.cssText = 'position:fixed;left:calc(8px + env(safe-area-inset-left));top:calc(46% + 24px);z-index:60;pointer-events:none;font:700 12px/1.2 system-ui,sans-serif;letter-spacing:.06em;color:#2a1600;background:#ffc14d;border-radius:9px;padding:4px 10px;white-space:nowrap';
    const look = () => { const r = globalThis.Crew && RESCUES[Crew.rescue]; e.hidden = !(r && r.draft); if (!e.hidden && e.textContent !== 'DRAFT ' + r.name) e.textContent = 'DRAFT ' + r.name; }; document.body.append(e); look(); setInterval(look, 300); }
};
for (const k in SHEETS) Scenarios.add(k, SHEETS[k]);
if (typeof document !== 'undefined' && document.body) Scenarios.tag();
})();
