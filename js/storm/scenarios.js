// The scenario sheets: one entry a mission, plain data. How to write one: handover/tools/SCENARIOS.md. Check one: node handover/tools/scenario.js <name>
// At load each sheet is turned into the MISSIONS entry the sim already reads and the RESCUES entry the menu and the crew screen already read. Only the ending of a mission that has one of its own runs during a rescue (Ending, below).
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
  },
  // Seven out there, time for four, and the hull goes early. An ending of its own: see SCENARIOS.md
  'take-four': {
    name: 'Take four', draft: true, weather: 'storm', time: 'day', cabin: 5, minutes: 12,
    places: [['wreck', 0, 0, { yaw: .7, life: 1 }], ['raft', 24, 12]],
    base: ['rock', 0, 105],
    people: [
      ['Skipper', 'skipper', ['hull', 0], { flare: 1 }],
      ['Deckhand', 'deckhand', ['hull', 0], { seat: [0, 3.08, 1.8], wait: 'sit' }],
      ['Bosun', 'bosun', ['sea', -9, -7, 0], { jacket: 'A' }],
      ['Cook', 'cook', ['sea', 9, 10, 0]],
      ['Engineer', 'engineer', ['raft', 0]],
      ['Cadet', 'cadet', ['raft', 0]],
      ['Biscuit', 'dog', ['raft', 0]]
    ],
    win: { save: 4, more: true },
    lose: { clock: 360, say: { clock: 'The storm has closed in' } },
    together: { time: 20 },
    when: [
      { at: 60, say: 'She is going down. The raft can wait', sink: 0, in: 90 },
      { left: 60, say: 'One minute left' }
    ]
  }
};

// ---------- The words a sheet may use ----------
const LEVELS = ['squall', 'storm', 'monster'];
const LINES = ['name', 'draft', 'weather', 'time', 'minutes', 'places', 'base', 'cabin', 'fuel', 'swell', 'blow', 'count', 'people', 'win', 'lose', 'when', 'together', 'by'];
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
    const own = (v, ...k) => v && Object.keys(v).some(q => !k.includes(q) || q === 'save' && v[q] !== 'all' || q === 'crew' && v[q] !== true); if (own(s.win, 'save') || own(s.lose, 'crew') || s.when || s.together || was.ends) o.ends = ends(s, was.ends, { bad, num, only, levels }); /* everybody, and no crew left, is what the sim does by itself */ return o; };
  let first = {}; if (!sheet.name || !sheet.places || !sheet.people || !sheet.cabin) bad('a sheet needs at least name, places, people and cabin'); if (sheet.weather && !LEVELS.includes(sheet.weather)) bad(`no weather called "${sheet.weather}"`); if (sheet.time && !['any', 'day', 'night'].includes(sheet.time)) bad(`time is any, day or night, not "${sheet.time}"`);
  first = { name: sheet.name, ...lines(sheet) }; const out = { ...first };
  if (sheet.by) { only(sheet.by, LEVELS, 'by'); out.by = {}; for (const w in sheet.by) out.by[w] = lines(sheet.by[w], w); }
  for (const w of LEVELS) { const M = { ...out, ...(out.by && out.by[w]) }; M.people = { ...out.people, ...M.people }; if (M.ends) endsFit(M, w, bad); } return out;
}

// ---------- An ending of its own ----------
// Only a mission whose sheet says win, lose, when or together has one; every other runs as it always has. It is worked out from the rescue alone, a step at a time, so every computer in an online game comes to the same
const SHOW = 6, HAND = 2, WHY = { clock: 'late', lost: 'lost', save: 'short', crew: 'crew' }, WORDS = { done: 'Done', late: 'Out of time', lost: 'Too many lost', short: 'Too few left to save', crew: 'No crew left' }; // SHOW: seconds a line stays up. HAND: seconds a second rescuer is at somebody's side before it is work done together
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, gone = s => s.people.filter(d => d.dead || d.state === 'lost').length;
const Ending = Rescue.Ending = {
  of(s) { const { win = {}, lose = {}, when = [], together } = s.M.ends, n = s.people.length, all = win.save === undefined || win.save === 'all', c = lose.clock; return { need: all ? n : win.save, all, more: !!win.more, aboard: !!win.aboard, lost: lose.lost, clock: typeof c === 'object' ? c[s.weather] : c, when, together, win, lose, won: false, extra: 0, left: null, pairs: 0, hands: new Map(), paired: new Set(), done: new Set(), going: [], line: '', until: -1 }; },
  say(s, text) { const E = s.ending; if (text) { E.line = text; E.until = s.t + SHOW; } },
  landed(s) { return s.base && !s.ending.aboard ? s.people.filter(d => d.state === 'safe' && !d.dead).length : s.saved; },
  goal(s) { const E = s.ending, n = s.people.length; return `${E.need < n ? `Save ${E.need} of ${n}` : n > 1 ? `Save all ${n}` : 'Save them'}${E.clock ? ' in ' + mmss(E.clock) : ''}`; },
  // One step. True: it is over
  step(s) {
    if (s.demo) return false; const first = !s.ending, E = s.ending ||= this.of(s); if (first && !E.when.some(q => q.at === 0 && q.say)) this.say(s, this.goal(s)); this.pair(s);
    const safe = this.landed(s), lost = gone(s), left = () => E.clock ? E.clock + E.extra - s.t : null;
    if (!E.won && safe >= E.need) { E.won = true; if (E.more && safe + lost < s.people.length) this.say(s, 'Enough are safe. Get the rest if you can'); }
    E.when.forEach((q, i) => { if (E.done.has(i)) return; const l = left(); if (!('at' in q ? s.t >= q.at : 'left' in q ? l !== null && l <= q.left && !E.won : 'saved' in q ? safe >= q.saved : 'lost' in q ? lost >= q.lost : E.pairs >= q.together)) return;
      E.done.add(i); this.say(s, q.say); if (q.time) E.extra += q.time; if ('sink' in q) { const b = q.sink === 'tanker' ? s.tanker : s.boats[q.sink], k = q.sink === 'tanker' ? s.t / b.T : s.t / s.wx.sink / b.life; if (k < 1) { E.going = E.going.filter(g => g.b !== b); E.going.push({ b, k, t: s.t, end: s.t + q.in }); } } });
    for (const g of E.going) { const end = s.t >= g.end ? g.end : s.t / (g.k + (1 - g.k) * (s.t - g.t) / (g.end - g.t)); if (g.b === s.tanker) g.b.T = end; else g.b.life = end / s.wx.sink; } E.going = E.going.filter(g => s.t < g.end); // from as far down as it is now to all the way, evenly: it never jumps
    E.left = left(); const over = why => { s.end(why); return true; };
    if (E.left !== null && E.left <= 0) return over(E.won ? 'done' : 'late'); if (E.won) return false;
    if (E.lost && lost >= E.lost) return over('lost'); if (!E.all && s.people.length - lost < E.need) return over('short'); return false;
  },
  // Who had a hand in bringing each person in: held by two rescuers, one after the other or both at once, or a second one at their side with both hands free while the first has hold. Counted once, when they are in the cabin
  pair(s) {
    const E = s.ending; for (const d of s.people) { if (E.paired.has(d)) continue; const in_ = d.state === 'aboard' || d.state === 'safe'; if (d.dead || d.state === 'lost') continue; let h = E.hands.get(d);
      if (in_) { E.paired.add(d); if (h && [...h.values()].filter(t => t >= HAND).length > 1) { E.pairs++; if (E.together) { if (E.clock) E.extra += E.together.time || 0; if (!E.won) this.say(s, E.together.say || (E.together.time ? `Brought in together: ${E.together.time} seconds more` : '')); } } continue; }
      const by = s.swimmers.filter(m => m.own.arm.L === d || m.own.arm.R === d); if (!by.length) continue; if (!h) E.hands.set(d, h = new Map()); for (const m of by) h.set(m, HAND);
      for (const m of s.swimmers) if (!by.includes(m) && m.mode === 'free' && !m.own.arm.L && !m.own.arm.R && !(m.down > 0) && m.own.fade === null && m.f.c.distanceTo(d.f.c) < 2.4) h.set(m, (h.get(m) || 0) + 1 / 60); }
  },
  why(s) { const E = s.ending, k = s.over, own = k === 'done' ? E.won && E.win.say : typeof E.lose.say === 'string' ? E.lose.say : (E.lose.say || {})[Object.keys(WHY).find(q => WHY[q] === k)]; return own || (k === 'done' && !E.won ? 'Not all of them' : WORDS[k] || ''); },
  // What the page at the end is told. Finished early with some still out there: it is marked out of as many as were asked for
  card(s) { const E = s.ending, saved = E.won || s.over === 'done' ? s.saved : this.landed(s); return { saved, of: E.more ? s.people.length : Math.max(E.need, saved), why: this.why(s), won: E.won && s.over !== 'crew', together: E.pairs }; },
  count(s) { const E = s.ending; return `${s.saved}/${E && !(E.won && E.more) ? E.need : s.people.length}`; },
  // The time left, and the line that was last said
  draw(s) {
    const E = s.ending; let e = document.getElementById('ending'); if (!E) { if (e) e.hidden = true; return; } if (!e) { e = document.createElement('div'); e.id = 'ending'; e.append(document.createElement('b'), document.createElement('p')); e.lastChild.setAttribute('role', 'status'); document.getElementById('roster').after(e); }
    e.hidden = false; const put = (o, t) => { if (o.textContent !== t) o.textContent = t; }, [c, p] = e.children, l = E.left === null || E.won && !E.more ? null : Math.max(0, Math.ceil(E.left)); put(c, l === null ? '' : mmss(l)); c.classList.toggle('low', l !== null && l <= 30); put(p, s.over ? this.why(s) : s.t < E.until ? E.line : '');
  }
};
// The same words as a sheet has them. goal: how many people there are in each weather
function ends(s, was, { bad, num, only, levels }) {
  const out = { ...was }, whole = (v, what) => Number.isInteger(num(v, what)) && v >= 1 ? v : bad(`${what} is a whole number from 1, not ${v}`), secs = (v, what) => num(v, what) > 0 ? v : bad(`${what} is a number of seconds, not ${v}`), text = (v, what) => typeof v === 'string' && v && v.length <= 60 ? v : bad(`${what} is a line of 60 letters at most${typeof v === 'string' ? `, not ${v.length}` : ''}`);
  if (s.win) { const w = only(s.win, ['save', 'aboard', 'more', 'say'], 'win'); if (w.save !== undefined && w.save !== 'all') whole(w.save, "win's save"); for (const k of ['aboard', 'more']) if (k in w && w[k] !== true) bad(`win's ${k} is true or left out`); if (w.more && (w.save === undefined || w.save === 'all')) bad("win's more goes with a number to save: with all of them there are no more"); if ('say' in w) text(w.say, "win's say"); out.win = w; }
  if (s.lose) { const l = only(s.lose, ['crew', 'clock', 'lost', 'say'], 'lose'); if ('crew' in l && l.crew !== true) bad("lose's crew is true or left out: no ending goes on without a crew"); if ('lost' in l) whole(l.lost, "lose's lost"); if ('clock' in l) for (const v of Object.values(levels(l.clock, "lose's clock"))) secs(v, "lose's clock"); if (typeof l.say === 'object' && l.say) for (const k in only(l.say, Object.keys(WHY), "lose's say")) text(l.say[k], `lose's say for ${k}`); else if ('say' in l) text(l.say, "lose's say"); out.lose = l; }
  if (s.together) { const t = only(s.together, ['time', 'say'], 'together'); if ('time' in t) secs(t.time, "together's time"); if ('say' in t) text(t.say, "together's say"); out.together = t; }
  if (s.when) { if (!Array.isArray(s.when)) bad('when is a list: [{ at: 60, say: "..." }]'); const ON = ['at', 'left', 'saved', 'lost', 'together']; s.when.forEach((q, i) => { const n = `when, line ${i + 1}`; only(q, [...ON, 'say', 'time', 'sink', 'in'], n); const on = ON.filter(k => k in q); if (on.length !== 1) bad(`${n}: one of ${ON.join(', ')} says when, and it has ${on.length ? on.join(' and ') : 'none'}`); if (on[0] === 'at' || on[0] === 'left') { if (!(num(q[on[0]], n) >= 0)) bad(`${n}: ${on[0]} is a number of seconds`); } else whole(q[on[0]], `${n}: ${on[0]}`);
    if (!('say' in q || 'time' in q || 'sink' in q)) bad(`${n}: nothing happens. It may have: say, time, sink`); if ('say' in q) text(q.say, `${n}: say`); if ('time' in q) num(q.time, `${n}: time`); if ('sink' in q !== 'in' in q) bad(`${n}: sink and in go together: what goes down, and in how many seconds`); if ('in' in q) secs(q.in, `${n}: in`); }); out.when = s.when; }
  return out;
}
// Once the people and the places of each weather are known
function endsFit(M, w, bad) {
  const E = M.ends, n = M.people[w], { win = {}, lose = {}, when = [], together } = E, at = `in a ${w}`; if (win.save > n) bad(`its ending asks for ${win.save} saved, and there are ${n} people ${at}`); if (lose.lost > n) bad(`its ending is lost with ${lose.lost} dead, and there are ${n} people ${at}`); const clock = lose.clock !== undefined;
  if (!clock && (together && together.time || when.some(q => 'left' in q || 'time' in q))) bad('its ending gives or counts time, and has no clock: lose: { clock: seconds }');
  when.forEach((q, i) => { for (const k of ['saved', 'lost', 'together']) if (q[k] > n) bad(`when, line ${i + 1}: ${q[k]} ${k}, and there are ${n} people ${at}`); if ('sink' in q && (q.sink === 'tanker' ? !M.tanker : !(M.wrecks || [])[q.sink])) bad(`when, line ${i + 1}: sink ${q.sink}, and there is no such wreck ${at} (a number, the first is 0, or 'tanker')`); });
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
