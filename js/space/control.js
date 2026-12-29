// The control centre on the ground. It knows only what the crew have told it: they say what they find and what they are doing, and a moment later it answers, as somebody would who has to listen first and then think.
// It gives hints, not orders: what might help and roughly where to look. What to do next stands in the visor (visor.js), whose words come from step() below, so that what is said and what is marked agree. Every computer in an online rescue says it for itself, and nothing here reaches the rescue.
// The words on the right are what is said and shown. C is the control centre, A somebody in a helmet. The recordings are made from this list by tools/control.py: a line whose words have changed since is shown and not played.
(function () {
const LINES = /*[*/{
  "C": {
    "start": "Rescue Eleven, this is Control. Helmets on. Go in when you're ready.", "in": "Tell us what you find.", "look": "There may be more. Have you tried every room?",
    "copy1": "Copy that.", "copy2": "Understood.", "copy3": "Okay. Thanks for letting us know.", "good1": "Good work.", "good2": "Nicely done.", "good3": "Great work.", "good4": "That's a big help.",
    "plate": "A metal plate should cover that. Try the racks.", "weld": "It has to be welded on from outside.", "seam": "Start with the corners.", "sealed": "Good. The pressure's holding.", "small": "You should be able to patch that by hand.",
    "lineoff": "Make sure that line is off first. The switches are in the Hub.", "cabletool": "Look for a cable repair tool. There should be some in the airlock.", "ends": "Clip one end up. Then bring the other to it.", "lineon": "You can switch that line back on now.", "power": "It may have lost power. Try the switches in the Hub.",
    "wingtool": "See what's holding it. A welder should cut through.", "wingcut": "Cut away whatever is caught on it.", "wingcrank": "Try winding it out by hand.",
    "life": "It should start again by hand. The pump goes first.", "breathe": "Good. They'll all breathe easier now.",
    "valve": "Be careful near that. There should be a valve inside.", "clamps": "Let the clamps go one at a time. Wait for the green lamp.", "shove": "Now push it well away from you.", "clear": "Good. That could have been nasty.",
    "starve": "Try cutting the power to that room.", "douse": "See if you can find an extinguisher.", "relight": "It should be safe to put the power back on.",
    "people": "That's good to hear. Let's get them out of there.", "faint": "Get them to the ship and strap them in.", "rack": "See if you can pull it free.", "drift": "Take the long line with you. It's by the outer door.",
    "last": "Just one more to find.", "mend": "Fix what you can. Then head back.", "leave": "Come on back whenever you're ready.",
    "debris": "Get behind something solid.", "report": "Is everyone all right?", "airlow": "Your air is getting low. Head back inside soon.", "lanyard": "You have two lanyards. Keep one of them on a rail at all times.", "cutline": "You still have the other one. Look after it.", "cutboth": "Hold on tight. Head back inside when you can.", "loose": "Stay calm. Somebody get a line to them.", "gotthem": "Good to have you back.", "down": "Get them into some air.", "lost": "I'm sorry. The others still need you.", "shock": "Take a moment. Then make sure that line is off.",
    "alive": "We can see your lights from here. Great work, all of you.", "done": "Great work out there. Have a safe trip home."
  },
  "A": {
    "ready": "Helmets on.", "open": "The hatch is open. We're going in.", "outside": "Heading outside.",
    "hole": "There's a hole in the hull.", "holewin": "There's no air in the next room. I can see a hole.", "small": "There's a small hole here.", "cable": "There's a torn power cable outside.", "cablemap": "The board shows a broken power cable.", "wing": "One of the solar wings is jammed.", "wingmap": "The board shows a jammed solar wing.", "life": "The fans have stopped in here.", "lifemap": "The board shows life support is down.",
    "pod": "There's a fuel tank leaking out here.", "podmap": "The board shows a leaking fuel tank.", "fire": "There's a fire in here.", "firewin": "I can see a fire through the hatch.",
    "hear": "Somebody's knocking. They're alive in there.", "people": "I can see some of the crew.", "faint": "Somebody's passed out in here.", "stuck": "Somebody's trapped behind a rack.", "drift": "There's somebody floating out there. They're not moving.",
    "onit": "On it.", "copy": "Copy that.", "will": "Will do.",
    "gotplate": "I've got a plate.", "gotweld": "I've got a welder.", "gotcable": "I've got a cable repair tool.", "gotext": "I've got an extinguisher.",
    "poweroff": "That line's switched off.", "atcable": "Working on the cable now.", "atweld": "Welding it now.", "atrack": "I'm trying to pull it free.",
    "joined": "The cable's joined.", "sealed": "The hole's sealed.", "patched": "That's patched.", "wingout": "The wing's out.", "allrun": "The fans are running again.", "fireout": "The fire's out.", "clear": "The tank's clear.",
    "have": "I've got one of them.", "have2": "I've got another one here.", "aboard": "They're strapped in.", "aboard2": "That's another one in a seat.", "walked": "One of them made it aboard.", "everyone": "That's everyone aboard.",
    "off": "I've come off the station!", "cutline": "Something cut my lanyard!", "debris": "Something's hitting the station!", "fine": "We're okay.", "shock": "That cable was still live. It knocked me out.", "passed": "One of us has passed out.", "up": "They're back with us.", "lost": "We've lost one of them."
  }
}/*]*/;
const { OUT, BOAT, MODS } = Space, roomName = m => m === OUT ? 'Outside' : m === BOAT ? 'Ship' : MODS[m].name;

// ---------- The step in hand ----------
let inside = false; // somebody has been in: from then on a shut hatch is only a shut hatch
// For one of the crew, as things stand: { id, act, thing, at, say }. act and thing are what the visor puts under its bright mark. say: what the control centre has to say about it, if anything
function step(s, d) {
  const S = s.st, B = s.ship, H = S.hatch, z = d.z, o = d.own, mk = (id, act, thing, at, say) => ({ id, act, thing, at, say });
  if (s.begun && H && H.k < .5 && !inside) { const k = (Visor.goals(s, d)[0] || {}).kind, w = { hat: ['Put on', 'Helmet'], valve: ['Open', 'Air valve'], bolts: ['Loosen', 'Hatch bolts'], hatch: ['Open', 'Station hatch'] }[k]; return w ? mk(k, w[0], w[1], 'Ship') : mk('hats', 'Wait for', 'Helmets', 'Ship'); }
  { const m = s.crew.find(c => c !== d && s.adriftOut(c)); if (m) return d.line || !s.lineFree() ? mk('getthem', 'Bring back', 'Crewmate', 'Outside') : mk('getline', 'Pick up', 'Long line', 'Outer door'); }
  if (o.weld) return mk('seam', o.weld.h.seam.pinned ? 'Weld' : 'Tack', o.weld.h.seam.pinned ? 'Edge of the plate' : 'Corners', 'Outside', o.weld.h.seam.ex && o.weld.h.r ? 'seam' : undefined);
  const tied = s.tiedTo(d), held = ['L', 'R'].map(k => z.g[k] && z.g[k].d).find(Boolean), who = tied[0] || held, loose = s.people.find(m => s.loosePerson(m) && !m.z.by && m.state !== 'safe'); if (who) return z.room === BOAT && s.helpless(who) ? mk('strap', 'Strap in', who.name, 'Ship') : mk('home', 'Bring aboard', tied.length > 1 ? 'Both of them' : who.own ? 'Crewmate' : who.name, 'Ship'); if (loose && z.room === BOAT) return mk('strap', 'Strap in', loose.name, 'Ship');
  const F = (s.faults || []).filter(f => f.found && !f.done), goals = Visor.goals(s, d).filter(g => !g.dim && !g.shut), g = goals[0]; if (!g) return s.left.length ? mk('look', 'Search', 'Station', '', 'look') : F.some(f => f.job || f.kind === 'hole') ? mk('mend', 'Finish', 'Repairs', '', 'mend') : mk('leave', 'Go back to', 'Ship', '', 'leave');
  const at = roomName(g.room), big = S.big; if (g.kind === 'safe') return mk('leave', 'Go back to', 'Ship', '', 'mend');
  if (g.kind === 'plate' || g.kind === 'welder') return mk('plate', 'Pick up', g.kind === 'plate' ? 'Metal plate' : 'Welder', at, 'plate'); if (g.kind === 'hole') return big && big.open && g.room === OUT ? mk('weld', 'Repair', 'Hole', at, 'weld') : mk('small' + g.label, 'Patch', 'Hole', at, 'small');
  if (g.kind === 'people') { const p = s.people.find(p => p.plight === 'pinned' && p.behind && p.behind.moor && p.z.room === z.room); return p ? mk('rack', 'Pull free', 'Loose rack', at, 'rack') : mk('people', 'Reach', g.label, at); } if (g.kind === 'adrift') return d.line || !s.lineFree() ? mk('drift', 'Catch', 'Drifting person', at) : mk('longline', 'Pick up', 'Long line', 'Outer door', 'drift');
  const f = F.find(f => f.job && (f.kind === g.kind || g.kind === 'tool') && (g.f === undefined || g.f === f)) || F.find(f => f.job), j = f && f.job, q = j && j.next(d); if (!j || !q) return mk('look', 'Search', 'Station', '', 'look'); const sw = s.panel && s.panel.l.includes(q), tool = g.kind === 'tool';
  if (j.kind === 'cable') return sw ? j.joined ? mk('on', 'Switch on', j.place + ' power', 'Hub', 'lineon') : mk('off', 'Switch off', j.place + ' power', 'Hub', 'lineoff') : tool ? mk('ctool', 'Pick up', 'Cable repair tool', at, 'cabletool') : j.mine(d) ? mk('ends', 'Join', 'Cable', 'Outside', 'ends') : mk('cable', 'Repair', 'Cable', 'Outside');
  if (j.kind === 'wing') return tool ? mk('wtool', 'Pick up', 'Welder', at, 'wingtool') : j.cut.open ? mk('strap1', 'Cut', 'Strap on the wing', 'Outside', 'wingcut') : mk('wind', 'Crank', 'Solar wing', 'Outside', 'wingcrank');
  if (j.kind === 'life') { if (sw) return mk('power', 'Switch on', 'Power line', 'Hub', 'power'); const u = j.u.find(u => !u.run); return mk('run' + u.name, 'Start', u.name[0].toUpperCase() + u.name.slice(1), roomName(u.m), 'life'); }
  if (j.kind === 'pod') return !j.shut ? mk('valve', 'Shut', 'Tank valve', at, 'valve') : j.loose ? mk('shove', 'Shove off', 'Leaking tank', 'Outside', 'shove') : mk('clamps', 'Release', 'Clamp with green lamp', 'Outside', 'clamps');
  if (j.kind === 'fire') return sw ? S.sw[j.line] ? mk('cut', 'Switch off', 'Room power', 'Hub', 'starve') : mk('relit', 'Switch on', 'Room power', 'Hub', 'relight') : tool ? mk('etool', 'Pick up', 'Fire extinguisher', at, 'douse') : mk('douse', 'Put out', 'Fire', at);
  return mk('look', 'Search', 'Station', '', 'look');
}

// ---------- Talking ----------
const say = document.createElement('div'); say.id = 'said'; say.setAttribute('aria-live', 'polite'); document.getElementById('play').prepend(say);
// What the crew say when they come upon something, by what it is and how they know: with their own eyes, or from the plan on a wall or the board of switches, or through the window of a hatch
const FOUND = { cable: 'cable', wing: 'wing', life: 'life', pod: 'pod', fire: 'fire', adrift: 'drift' }, DONE = { cable: ['joined', 'good'], wing: ['wingout', 'good'], life: ['allrun', 'breathe'], pod: ['clear', 'clear'], fire: ['fireout', 'good'] }, GOT = { welder: 'gotweld', 'cable tool': 'gotcable', extinguisher: 'gotext' };
const ANY = { good: ['good1', 'good3', 'good2', 'good4'], copy: ['copy1', 'copy2', 'copy3'], ack: ['onit', 'will', 'copy'] };
const AGAIN = 150, rnd = (a, b) => a + Math.random() * (b - a); // a hint is not given twice within this long, and then only if nothing has come of it
const Control = globalThis.Control = {
  LINES, on: true, step, q: [], until: 0, last: {}, get inside() { return inside; },
  begin(s) { inside = false; this.s = s; this.q = []; this.until = 0; this.last = {}; this.had = new Map(); this.id = null; this.since = 0; this.told = {}; this.calm = 0; this.one = {}; this.who = null; this.was = { saved: 0, lost: 0, down: 0, crew: s.crew.map(() => ({})) }; say.className = ''; },
  // who: 'C', or which of the crew (0 to 3) speaks. Lines keep their order, one voice at a time. gap: how long after the one before, or after what it is about. Whoever is spoken to takes a moment to answer, and Control longer than somebody standing beside the thing. re: the line it answers, without which it is not said either
  put(who, key, o = {}) {
    const set = who === 'C' ? 'C' : 'A', t = this.t, l = ANY[key]; if (l) { const n = this.one[key] ?? Math.floor(Math.random() * l.length); this.one[key] = n + 1; key = l[n % l.length]; } if (!LINES[set][key] || o.re === null || !l && t - (this.last[set + key] ?? -999) < (o.again ?? 20)) return null; this.last[set + key] = t; const m = { who, set, key, t, keep: o.keep ?? 14, re: o.re, gap: o.gap ?? (set === 'C' ? rnd(1.1, 3) : rnd(.5, 1.1)), now: this.now }; this.q.push(m); return m;
  },
  // Somebody says something, and Control answers it
  tell(who, key, back, o = {}) { const m = this.put(who, key, o); if (m && back) for (const k of [].concat(back)) this.put('C', k, { keep: (o.keep ?? 14) + 12, re: m, again: ANY[k] ? 0 : AGAIN }); if (m) this.calm = this.t + 6; return m; },
  hint(key) { if (!key || this.told[key] !== undefined && this.t - this.told[key] < AGAIN) return null; const m = this.put('C', key, { again: AGAIN, keep: 20, gap: rnd(1.4, 3) }); if (m) this.told[key] = this.t; return m; },
  report(s, f, me) {
    const by = f.by >= 0 && s.crew[f.by] ? f.by : me, how = f.how, afar = how === 'map' || how === 'board'; if (f.kind === 'hole') { const small = f.hole && f.hole.r < .18; return this.tell(by, small ? 'small' : how === 'window' ? 'holewin' : 'hole', small ? 'small' : 'plate'); }
    if (f.kind === 'people') { if (how === 'hear') return this.tell(by, 'hear', 'people'); const l = f.who.filter(p => p.state === 'in'); if (l.some(p => p.plight === 'pinned' && p.behind && p.behind.moor) && s.crew[by].z.room === f.room) return this.tell(by, 'stuck', 'rack'); return l.some(p => p.out) ? this.tell(by, 'faint', 'faint') : this.tell(by, 'people', 'people'); }
    const k = FOUND[f.kind]; if (!k) return null; const back = { cable: 'lineoff', wing: 'wingtool', life: 'life', pod: 'valve', fire: 'starve', adrift: 'drift' }[f.kind]; if (f.kind === 'cable' && f.job && !f.job.live) return this.tell(by, afar ? 'cablemap' : 'cable', 'cabletool'); return this.tell(by, k + (afar && LINES.A[k + 'map'] ? 'map' : how === 'window' && LINES.A[k + 'win'] ? 'win' : ''), back);
  },
  // Called for every picture. d: whose eyes the picture is
  update(s, d, now, show) {
    this.now = now; if (!this.on || !d || !show) { say.className = ''; return; } if (this.s !== s || this.p !== undefined && s.t < this.p) this.begin(s); const t = this.t = this.p = s.t, W = this.was, me = s.crew.indexOf(d); while (W.crew.length < s.crew.length) W.crew.push({});
    if (!s.over) {
      const H = s.st.hatch; if (t > 1.2 && !W.start) { W.start = true; if (s.begun) this.put('C', 'start', { keep: 30, gap: 0 }); this.calm = t + 12; } if (s.begun && !W.hats && !s.crew.some(c => c.nohat)) { W.hats = true; this.put(me, 'ready'); } if (H && H.k > .6 && !W.open) { W.open = true; if (s.begun) this.tell(me, 'open', 'in'); } if (W.open && s.crew.some(c => c.z.room !== BOAT)) inside = true;
      s.crew.forEach((c, i) => { // what each of them does, in their own words
        const w = W.crew[i], o = c.own, z = c.z, off = s.adriftOut(c); if (o.mode === 'dead') return; if (z.room === OUT && !w.out) { w.out = true; this.tell(i, 'outside', 'lanyard'); } if (off !== !!w.off) { w.off = off; if (off) this.tell(i, 'off', 'loose', { keep: 5 }); else if (o.mode === 'on') this.put('C', 'gotthem', { keep: 6, again: 60 }); }
        const cut = s.hooks(c).filter(h => h.cut).length; if (cut > (w.cut || 0)) this.tell(i, 'cutline', s.hooks(c).some(h => !h.cut) ? 'cutline' : 'cutboth', { keep: 8 }); w.cut = cut; if (o.mode === 'stun') w.stun = true; else if (w.stun) { w.stun = false; if (o.mode === 'on') this.tell(i, 'shock', 'shock', { gap: 1, again: 10 }); } if (o.air < .3 && z.room === OUT) this.put('C', 'airlow', { keep: 6, again: 60 });
        for (const q of [...o.bag || [], o.plate]) if (q && !(w.bag || []).includes(q)) { const k = q === o.plate ? 'gotplate' : GOT[q.kind]; if (k) this.tell(i, k, null, { again: 45 }); } w.bag = [...o.bag || [], o.plate].filter(Boolean);
        const j = o.weld ? 'atweld' : o.job && o.job.t > .3 ? o.job.kind === 'free' ? 'atrack' : o.job.kind === 'job' && o.job.ref.f.kind === 'cable' ? 'atcable' : null : null; if (j && j !== w.at && !(j === 'atcable' && o.job.ref.f.live)) this.put(i, j, { again: 150, keep: 8 }); w.at = j;
        const hold = s.people.filter(p => p.z.by === c && s.helpless(p) && p.state !== 'safe' && !(w.had || (w.had = new Set())).has(p)); for (const p of hold) { w.had.add(p); const first = !W.have; W.have = true; if (this.tell(i, first ? 'have' : 'have2', first ? 'faint' : 'copy', { again: 8 })) break; }
      });
      for (const f of s.faults || []) { const h = this.had.get(f); if (f.found && !h) { this.had.set(f, { t, done: f.done }); if (!f.done) this.report(s, f, me); } else if (h && f.done && !h.done) { h.done = true; const D = f.kind === 'hole' ? f.hole && f.hole.r < .18 ? ['patched', 'good'] : ['sealed', 'sealed'] : DONE[f.kind]; if (D) this.tell(f.last ?? me, D[0], D[1], { again: 5 }); } }
      if (s.panel) { s.st.sw.forEach((on, i) => { if (W.sw && W.sw[i] && !on) { const f = s.faults.find(f => f.kind === 'cable' && f.found && !f.done && f.job.line === i); if (f) this.tell(me, 'poweroff', 'cabletool'); } }); W.sw = s.st.sw.slice(); }
      if (s.saved > W.saved) { const n = s.left.length, last = s.people.filter(p => p.state === 'safe').sort((a, b) => b.safeT - a.safeT)[0], own = last && last.buckle || last && !last.strapped; W.saved = s.saved; if (!n) this.tell(me, 'everyone', ['good', s.mended() ? 'leave' : 'mend']); else this.tell(me, own ? 'walked' : s.saved > 1 ? 'aboard2' : 'aboard', n === 1 ? 'last' : 'good', { again: 6 }); }
      const seen = s.people.filter(p => p.state === 'lost' && s.crew.some(c => c.own.mode === 'on' && c.z.room === p.z.room && Math.hypot(c.z.c.x - p.z.c.x, c.z.c.y - p.z.c.y, c.z.c.z - p.z.c.z) < 7)).length; if (seen > W.lost) { W.lost = seen; this.tell(me, 'lost', 'lost'); }
      const down = s.crew.filter(c => c.own.mode === 'down').length; if (down > W.down) { const i = s.crew.findIndex(c => c.own.mode === 'on'); if (i >= 0) this.tell(i, 'passed', 'down', { keep: 8 }); } else if (down < W.down && s.crew.every(c => c.own.mode === 'on')) this.put(me, 'up'); W.down = down;
      const w = s.wave; if (w && w.on && !W.wave) { W.wave = true; this.tell(me, 'debris', 'debris', { keep: 5, gap: .8 }); W.asked = t + 11; } if (W.asked && t > W.asked) { W.asked = 0; const m = this.put('C', 'report'); this.put(me, 'fine', { re: m }); }
      // A hint about the next step, if there is one to give: once things have gone quiet, and again only when nothing has come of it for a good while
      const g = this.g = step(s, d); if (g.id !== this.id) { this.id = g.id; this.since = t; } if (!this.q.length && now > this.until + 1 && t > this.calm && t - this.since > (g.id === 'look' ? 40 : 3)) { const fresh = this.told[g.say] === undefined && t - (this.last['C' + g.say] ?? -999) > AGAIN; if (fresh || t - Math.max(this.since, this.told[g.say] ?? -999, this.last['C' + g.say] ?? -999) > AGAIN) { const m = this.hint(g.say); if (m && !['look', 'seam', 'leave', 'mend'].includes(g.say) && (this.acks = (this.acks || 0) + 1) % 3 === 1) this.put(me, 'ack', { re: m }); } }
    } else if (!W.over) { W.over = true; this.q = []; this.last = {}; if (s.over === 'alive') this.put('C', 'alive'); else if (s.over === 'done' || s.over === 'left') this.put('C', 'done'); }
    // One voice at a time. A line nobody got round to is dropped, and so is the answer to it
    while (this.q.length) { const m = this.q[0]; if (t - m.t > m.keep || m.re && m.re.gone) { m.gone = true; this.q.shift(); continue; } if (now < Math.max(this.until, m.re ? 0 : m.now) + m.gap) break; this.q.shift(); const n = this.play(m), text = LINES[m.set][m.key]; this.who = m.who; this.until = now + n; say.replaceChildren(Object.assign(document.createElement('b'), { textContent: m.who === 'C' ? 'Control' : 'P' + (m.who + 1), className: m.who === 'C' ? 'c' : 'p' + m.who }), document.createTextNode(text)); say.className = 'on'; this.quiet = this.until + .5; break; }
    if (this.quiet && now > this.quiet) { this.quiet = 0; say.className = ''; }
  },
  // The recordings arrive on their own time. Without them, or with the radio off, the words are still shown
  async start(x, out) { this.x = x; const g = this.gain = x.createGain(); g.gain.value = Radio.mix[1]; g.connect(out); while (!globalThis.CONTROL_DATA) await new Promise(f => setTimeout(f, 300)); const D = CONTROL_DATA, v = {}; for (const k in D.voices) { const raw = Uint8Array.from(atob(D.voices[k].audio), c => c.charCodeAt(0)).buffer; let y = x; try { y = new (window.OfflineAudioContext || webkitOfflineAudioContext)(1, 1, 22050); } catch {} const b = await new Promise((ok, no) => { const p = y.decodeAudioData(raw, ok, no); p && p.catch && p.catch(no); }), d = b.getChannelData(0); let i = 0, m = 0; for (let k = 0; k < b.sampleRate * .3; k++) if (Math.abs(d[k]) > m) { m = Math.abs(d[k]); i = k; } v[k] = { b, off: i / b.sampleRate - D.mark, at: D.voices[k].at }; } this.v = v; },
  // Where a line stands in the recording of a voice, or nothing if its words are not the ones that were recorded
  cut(m) { const D = globalThis.CONTROL_DATA, a = D && D.voices[m.set === 'C' ? 'C' : 'A' + m.who % 2].at[m.key]; return a && D.words && D.words[m.set][m.key] === LINES[m.set][m.key] ? a : null; },
  play(m) { const v = this.v && this.v[m.set === 'C' ? 'C' : 'A' + m.who % 2], a = this.cut(m), n = a ? a[1] : LINES[m.set][m.key].length * .062 + .6; this.busy = performance.now() + n * 1000; if (v && a && Radio.on && this.x) { const s = this.x.createBufferSource(); s.buffer = v.b; s.connect(this.gain); s.start(this.x.currentTime + .02, a[0] + v.off, a[1]); Radio.duck(a[1]); this.src = s; } return n; },
  hush() { try { this.src?.stop(); } catch {} this.src = null; this.s = null; this.q = []; say.className = ''; }
};
})();
