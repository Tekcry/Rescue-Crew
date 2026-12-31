// The radio. Every order, every answer and every call between players is also spoken, each person with a voice of their own, over a set that hisses and clips like a real one.
// The words on the left are what is shown (js/orders.js and the AI's notes), the words on the right are what is said. The recordings are made from this list by tools/radio.py, which speaks one sentence at a time and takes out every mark inside it: the voice stalls at a comma or a dash, so write none and keep each sentence short.
(function () {
const LINES = /*[*/{
  "Winch up": "Winch up.", "Winch down": "Winch down.", "Over me": "Bring it over me.", "Drop them off": "Drop them off.", "Hold here": "Hold it there.", "Guide line": "Send the guide line.", "Drop raft": "Drop the raft.",
  "Clear the fire": "Clear that fire.", "Go there": "Go over there.", "Over to them": "Move over to them.", "Over to that ship": "Over to that ship.", "Over there": "Over there.", "Go down": "Go down.", "Come back": "Come back.",
  "Get nearest": "Get the nearest one.", "Get that one": "Get that one.", "Bring everyone": "Bring everyone up.", "Stay there": "Stay there.", "Flare": "Send up a flare.", "Into the raft": "Put them in the raft.",
  "Follow me": "Follow me.", "Fight fire": "Get that fire out.", "Fight that fire": "Fight that fire.", "Put that fire out": "Put that fire out.", "Search floor": "Search this floor.", "Wait": "Wait there.", "Take a hose": "Take a hose.", "Take that hose": "Take that hose.",
  "Ladder here": "Bring the ladder here.", "Ride ladder": "Ride the ladder.", "Ride the ladder": "Ride the ladder.", "Carry them out": "Carry them out.", "Get them": "Get them out.", "Connect a hose here": "Connect a hose here.", "Connect the hydrant": "Connect the hydrant.",
  "Look for damage": "Look for damage.", "Reel me in": "Reel me in.", "Work the shaft": "Work the shaft.", "Take us in": "Take us in.", "Fly round it": "Fly around it.", "Open hatch": "Open the hatch.", "Shut hatch": "Shut the hatch.",
  "Cabin full": "Cabin is full.", "Taking them in": "Taking them in now.", "Take them up": "On the hook. Take them up.", "Bring us up": "Last one. Bring us both up.", "Basket swinging": "The basket is swinging. Hold it steady.", "Raft away": "Raft away.",
  "No raft aboard": "We have no raft.", "No room in a raft": "The raft is full.", "Nobody in the water": "Nobody in the water.", "Nobody left here": "Nobody left here.", "Nowhere to land": "There is nowhere to land.", "Nowhere to drop it": "Nowhere to drop it.",
  "Out of reach": "They are out of reach.", "Out of water": "We are out of water.", "Ready": "Ready when you are.", "Fire out": "The fire is out.", "Can't reach it": "I can't reach it.", "Lost them": "We lost them.", "Done": "All done.", "No plates left": "No plates left.",
  "Too hot in there": "It's too hot in there.", "Floor clear": "This floor is clear.", "It will not move": "It will not move.", "Nobody close": "Nobody close.", "Not from here": "Not from here.", "Nothing there": "Nothing there.",
  "Hook closer": "Bring the hook closer.", "Send the hook down": "Send the hook down.", "Ready to go down": "Ready to go down.", "Move me on": "Nobody here. Move me on.", "Getting tired": "I'm getting tired down here.", "Standing by": "Standing by.", "Where to": "Where to next?", "Hook caught": "The hook is caught. Give me some slack.", "Slack": "Give me slack.", "Cut it": "Cut the cable now.", "New cable": "We need a new cable. Head back to the pad.",
  "Copy": "Copy that.", "On my way": "On my way.", "Need help": "I need help here.", "Moving in": "Moving in.", "Hold on": "Hold on tight.", "Big wave": "Big wave coming. Hold on.", "Where are you": "Where are you?", "Fuel low": "We are low on fuel.",
  "Water here": "I need water here.", "Coming out": "Coming out with someone.", "Low on air": "I'm low on air.", "Get out": "Get out of there now.", "Debris": "Debris coming. Take cover.",
  "We can see your lights. Well done.": "Well done we can see your lights.", "Debris coming your way. Stay out of the far rooms.": "Debris is coming so stay out of the far rooms.", "Life support is over pressure. Open the relief valve.": "Open the relief valve in life support.", "You are losing height. Push her up with the ship.": "You are losing height so push her up with the ship.", "Somebody is knocking at the far end. Their air is going.": "Somebody at the far end is knocking and their air is going.",
  "Relief, 45 seconds": "Relief is on its way about three quarters of a minute.", "Relief, 90 seconds": "Relief is on its way about a minute and a half.", "Second crew, 45 seconds": "Second crew is on its way about three quarters of a minute.", "Second crew, 90 seconds": "Second crew is on its way about a minute and a half."
}/*]*/;
const key = t => LINES[t] ? t : /^Search floor/.test(t) ? 'Search floor' : null;
// What players can say to each other: eight at most, by what they are doing
const TALK = {
  pilot: ['Copy', 'Moving in', 'Big wave', 'Hold on', 'Cabin full', 'Taking them in', 'Where are you', 'Fuel low'], swimmer: ['Take them up', 'Over me', 'Winch down', 'Need help', 'Copy', 'Slack', 'Winch up'] /* 'Cut it' went with the cutter */,
  fire: ['Copy', 'Water here', 'Need help', 'Get out', 'Coming out', 'Low on air', 'Floor clear', 'Ladder here'], space: ['Copy', 'On my way', 'Need help', 'Debris', 'Hold here', 'Low on air', 'Open hatch', 'Shut hatch']
};
// How loud the voices are in each rescue, and how far everything else steps back while somebody is speaking. Set from measurements at the game's own output (README, "Voices"): speech sits 9 dB or more over the loudest steady noise of that rescue, in the band a radio carries, and the two together stay under full level.
// [radio, the control centre, everything else while a line is spoken]. A rescue with no row of its own is at sea, under a helicopter in a storm
const LOUD = { sea: [1.33, 1, .45], fire: [1, 1, .6], space: [.62, .72, 1], dead: [.62, .72, 1] };
const Radio = globalThis.Radio = {
  LINES, TALK, LOUD, on: true, mix: LOUD.sea, q: [], until: 0, was: {},
  // x: the audio context, out: where the sound goes. The recordings arrive on their own time
  async start(x, out) { this.x = x; const g = this.g = x.createGain(); g.gain.value = this.mix[0]; g.connect(out); const wait = () => new Promise(ok => { const go = () => globalThis.RADIO_DATA ? ok(globalThis.RADIO_DATA) : setTimeout(go, 300); go(); }); const D = await wait(); this.v = []; for (const v of D.voices) { const raw = (s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; })(atob(v.audio)) /* a plain loop: Uint8Array.from with a function for every byte took thirty times as long, a third of a second of the first Play */; let y = x; try { y = new (window.OfflineAudioContext || webkitOfflineAudioContext)(1, 1, 22050); } catch {} const b = await new Promise((ok, no) => { const p = y.decodeAudioData(raw, ok, no); p && p.catch && p.catch(no); }), d = b.getChannelData(0); let i = 0, m = 0; for (let k = 0; k < b.sampleRate * .3; k++) if (Math.abs(d[k]) > m) { m = Math.abs(d[k]); i = k; } this.v.push({ b, off: i / b.sampleRate - D.mark, at: v.at }); } },
  // who: whose voice, by their place in the crew. Two people never talk at once, and nothing is said that has gone stale by the time the air is clear
  say(text, who = 0) { const k = key(text), t = performance.now() / 1000; if (!k || !this.on) return false; if (t - (this.was[k + who] ?? -99) < 3) return false; this.was[k + who] = t; if (this.q.length > 2) this.q.shift(); this.q.push({ k, who, t }); return true; },
  tick() { const x = this.x, t = performance.now() / 1000; if (!x || !this.v || !this.q.length || t < this.until || globalThis.Control && Control.busy > performance.now()) return; /* not over the control centre */ const m = this.q.shift(); if (t - m.t > 6 || !this.on) return; const v = this.v[m.who % this.v.length], at = v && v.at[m.k]; if (!at) return; const s = x.createBufferSource(); s.buffer = v.b; s.connect(this.g); s.start(x.currentTime + .02, at[0] + v.off, at[1]); this.duck(at[1]); this.until = t + at[1] + .3; },
  // Which rescue this is: its levels, from now on
  tune(m) { const l = LOUD[m] || LOUD.sea; if (l === this.mix) return; this.mix = l; if (this.g) this.g.gain.value = l[0]; if (globalThis.Control && Control.gain) Control.gain.gain.value = l[1]; },
  // Everything that is not a voice (bed, set by whoever builds the sound) steps back for as long as a line lasts, and comes up again after it
  duck(len) { const b = this.bed, x = this.x; if (!b || !x || this.mix[2] >= 1) return; const t = x.currentTime; b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(this.mix[2], t, .04); b.gain.setTargetAtTime(1, t + len + .05, .12); },
  clear() { this.q.length = 0; this.marks = {}; },

  // ---------- Kept waiting ----------
  // An AI that cannot go on until a person does something says so: once it has waited a while, again after a good deal longer, and then only now and then. Any one of them leaves a gap between one call and the next
  marks: {},
  due(id, on, first, t) { const m = this.marks[id] || (this.marks[id] = { t: null, n: 0, next: 0, off: 0 }); if (!on) { if (m.t !== null && t - m.off > 2.5) { m.t = null; m.n = 0; } return false; } m.off = t; if (m.t === null) { m.t = t; m.next = t + first; } if (t < m.next) return false; m.n++; m.next = t + [16, 32, 60, 90][Math.min(3, m.n - 1)]; return true; },
  // hand(to): the AI in that place, or nothing. Runs where the AI runs
  wait(s, hand) {
    if (s.over) return; const t = s.t, call = (to, a, l) => { if (!a || !a.led || t - (a.saidT ?? -9) < 7) return; if (a.note && a.note !== a.noteWas) { a.noteWas = a.note; a.saidT = t; return; } for (const [text, on, first] of l) if (this.due(to + text, on, first, t)) { a.note = a.noteWas = { t, text }; a.saidT = t; return; } };
    if (s.staged) { s.crew.forEach((d, i) => { const a = hand(i), O = a && a.order; call(i, a, [['Standing by', !!a && d.own.mode === 'on' && (!O || O.kind === 'follow' || O.kind === 'wait' || O.kind === 'hold') && Math.hypot(d.f ? d.f.v.x : 0, d.f ? d.f.v.z : 0) < .3, 40]]); }); return; }
    const flown = !!s.flyer, still = s.reel > -.05, idle = Math.abs(s.reel) < .05; s.swimmers.forEach((d, k) => {
      const a = hand(k); if (!a || d.mode === 'dead') return; s.as(d, () => { const work = a.order && a.order.kind === 'work', gap = d.mode === 'free' ? s.hookGap() : 0, ready = d.mode === 'free' && s.tow && !s.tow.own && s.tow.strop >= 1; call(k, a, !flown ? [] : [
        /* 'Hook caught' and 'New cable' went with the snag and the cutter */['Take them up', !!s.hung && !s.hung.own && still && s.L > 4 && d.mode === 'free', 7], ['Bring us up', d.mode === 'off' && !!s.carry && s.latched && still && s.L > 4, 6], ['Getting tired', d.mode === 'free' && d.wet > .3 && d.own.grip < .4, 1],
        ['Send the hook down', ready && !s.hung && s.L < 5 && idle, 6], ['Hook closer', ready && !s.hung && s.L >= 5 && gap > 5, 9], ['Ready to go down', d.mode === 'skid' && !d.own.skidUp && idle, 8], ['Move me on', work && d.mode === 'off' && !s.carry && idle && s.L > 6 && !a.workNear(s, d).length, 9]]); });
    });
    if (!flown) { const a = hand('pilot'), O = a && a.order; call('pilot', a, [['Where to', !!a && !s.loose && !s.carry && !s.hung && !s.parked && (!O || O.kind === 'over' || O.kind === 'hold') && s.swimmers.every(d => s.seated(d) || d.mode === 'dead'), 25], ['Standing by', !!a && !!O && (O.kind === 'over' || O.kind === 'hold') && s.loose && idle, 45]]); }
  }
};
})();
