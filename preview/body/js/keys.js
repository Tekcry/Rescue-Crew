// Controls: one drawing of the device in your hands, a few words on each button, and nothing else.
// solo: nobody human is flying or on the winch, so the swimmers run it themselves.
// Every label here is read off Input.sense (js/input.js), input() in js/main.js and input() in js/fire/stage.js and js/space/stage.js. Change a button there, change it here.
{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- What each control does: [words, smaller words] ----------
// Controller. lt rt lb rb: triggers and shoulders. ls rs: sticks. dr dl du: D-pad right, left and up. dv: D-pad up and down. a b x y, start.
const PADS = {
  pilot: rig => ({ ls: ['Tilt'], rs: ['Look, and turn', 'Press: look ahead'], lt: ['Power down'], rt: ['Power up'], lb: ['Winch down'], rb: ['Winch up'], x: ['Guide line'], y: ['Change seat', 'Hold: pick with left stick'], b: rig ? ['Water cannon', 'On / off'] : ['Life raft'], a: ['Step out'], dr: ['Orders'], du: ['Rescue basket', 'Winch wound in'], dl: ['Ping'], start: ['Pause'] }),
  swimmer: (rig, solo) => ({ ...(solo ? { lb: ['Winch down'], rb: ['Winch up'], dr: ['Orders'] } : { lb: ['Orders'] }), ls: ['Swim / run'], rs: ['Look'], lt: ['Left hand', 'Hold'], rt: ['Right hand', 'Hold. Pulls the guide line'], x: ['Clip on / off', 'Hold: fit strop, or dive from the doorway'], y: ['Flare', 'Doorway: seat. Hold: left stick picks'], b: ['Life ring', 'Lets the guide line go'], a: ['Climb', 'Doorway: take the hook, on to the skid'], dl: ['Ping'], start: ['Pause'] }),
  camera: rig => ({ ls: ['Aim'], rs: ['Aim', 'Press: look ahead'], ...(rig ? { rt: ['Water cannon', 'Hold'] } : { lt: ['Zoom out'], rt: ['Zoom in'] }), y: ['Change seat', 'Hold: pick with left stick'], b: ['Heat picture', 'On / off'], ...(rig ? {} : { rb: ['Laser', 'Hold'] }), x: rig ? ['Water cannon', 'Open'] : ['Open camera'], a: ['Look up', 'Parked: step out'], dr: ['Orders'], dl: ['Ping'], start: ['Pause'] }),
  boat: () => ({ ls: ['Steer', 'Standing: walk'], rs: ['Look'], lt: ['Reverse', 'Standing: left hand'], rt: ['Go', 'Standing: right hand, haul'], y: ['Flare'], b: ['Throw ring'], a: ['Wheel', 'Take or leave it'], x: ['Free someone', 'Hold'], start: ['Pause'] }),
  firefighter: () => ({ ls: ['Move'], rs: ['Look / aim', 'Press: level'], lt: ['Stay low', 'Hold'], rt: ['Use tool', 'Hold'], lb: ['Orders'], x: ['Lift person', 'Or a beam off them'], y: ['Change tool', 'Puts the reel down'], b: ['Jet / fog'], a: ['Interact', 'Doors, hose, tools, people'], start: ['Pause'] }),
  astronaut: () => ({ ls: ['Which way to pull', 'Or where you look'], rs: ['Look', 'Press: level'], lt: ['Left hand', 'Grip and pull'], rt: ['Right hand', 'Grip and pull'], lb: ['Roll left', 'Hold'], rb: ['Roll right', 'Hold'], dr: ['Orders'], du: ['Use', 'Work, tie on'], y: ['Reel in', 'Hold'], dd: ['The list', 'Hold'], x: ['Lanyard on / off', 'Hold: the last one off'], b: ['Next tool'], a: ['Push off', 'Hold, let go'], start: ['Pause'] }),
  shipper: () => ({ ls: ['Fly', 'Where you look'], rs: ['Look', 'The ship turns to follow'], lt: ['Down', 'Docking: back'], rt: ['Up', 'Docking: closer'], rb: ['Get up', 'Once joined on'], a: ['Docking camera', 'Joined on: undock'], y: ['Change seat'], dr: ['Orders'], dd: ['The list', 'Hold'], start: ['Pause'] }),
  shipcam: () => ({ rs: ['Aim the camera'], lt: ['Zoom out'], rt: ['Zoom in'], rb: ['Get up', 'Once joined on'], b: ['Heat picture'], a: ['Camera', 'On / off'], y: ['Change seat'], dr: ['Orders'], dd: ['The list', 'Hold'], start: ['Pause'] }),
  shaft: () => ({ ls: ['Slide the ring', 'Then wind the hooks'], rs: ['Lean the ring'], lt: ['Shaft in'], rt: ['Shaft out'], rb: ['Hooks, slowly', 'Hold'], y: ['Change seat'], dr: ['Orders'], dd: ['The list', 'Hold'], start: ['Pause'] }),
  truck: () => ({ ls: ['Turn / raise ladder'], rs: ['Aim water'], lt: ['Retract'], rt: ['Extend'], lb: ['Orders'], rb: ['Spray', 'Hold'], a: ['Get on / off', 'On foot: as a firefighter'], start: ['Pause'] })
};
// Keyboard half. move: W A S D or the arrows. tn tp: Q E or U O. lp ln: R F or I K. kn kp: Z C or , . wp wn: T G or Y H. act: Space or L. top: B or N. clip: X or J. order: V or /. Two words split by | go on two lines.
const KEYS = {
  pilot: rig => ({ move: ['Tilt'], tn: 'Winch down', tp: 'Winch up', lp: 'Power up', ln: 'Power down', kn: 'Look left', kp: 'Look right', wp: 'Change|seat', wn: 'Rescue|basket', top: 'Ping', clip: 'Guide line', act: rig ? 'Cannon /|step out' : 'Life raft /|step out', order: 'Orders', mouse: 'Drag: look' }),
  swimmer: (rig, solo) => ({ ...(solo ? { wp: 'Winch up', wn: 'Winch down' } : {}), move: ['Swim / run'], tn: 'Left hand', tp: 'Right hand', lp: 'Flare /|seat', ln: 'Life ring', kn: 'Look left', kp: 'Look right', top: 'Ping', clip: 'Clip|on / off', act: 'Climb', order: 'Orders', mouse: 'Drag: look' }),
  camera: rig => ({ move: ['Aim'], clip: rig ? 'Water|cannon' : 'Camera,|hold: laser', ...(rig ? { tp: 'Water|cannon' } : { tn: 'Zoom out', tp: 'Zoom in' }), lp: 'Change|seat', ln: 'Heat|picture', kn: 'Aim left', kp: 'Aim right', top: 'Ping', act: 'Step out', order: 'Orders', mouse: 'Drag: aim' }),
  boat: () => ({ move: ['Steer'], tn: 'Reverse', tp: 'Go / haul', lp: 'Flare', ln: 'Throw|ring', kn: 'Look left', kp: 'Look right', clip: 'Free|someone', act: 'Take or leave the wheel', mouse: 'Drag: look' }),
  firefighter: () => ({ move: ['Move'], tn: 'Stay low', tp: 'Use tool', lp: 'Change|tool', ln: 'Jet / fog', kn: 'Turn left', kp: 'Turn right', wp: 'Look up', wn: 'Look down', clip: 'Lift|person', act: 'Interact', order: 'Orders', mouse: 'Drag: look' }),
  astronaut: () => ({ move: ['Which way'], tn: 'Left hand', tp: 'Right hand', lp: 'Use|(hold)', ln: 'The list|(hold)', kn: 'Look left', kp: 'Look right', wp: 'Look up', wn: 'Look down', rl: 'Roll left', rr: 'Roll right', top: 'Reel in', clip: 'Lanyard|on / off', swap: 'Next|tool', act: 'Push off', order: 'Orders', mouse: 'Drag: look' }),
  shipper: () => ({ move: ['Ahead', 'Left', 'Back', 'Right'], lp: 'Up /|get up', ln: 'Down', kn: 'Turn left', kp: 'Turn right', wp: 'Nose up', wn: 'Nose down', act: 'Docking camera on / off', top: 'Change|seat', clip: 'The list|(hold)', order: 'Orders', mouse: 'Drag: turn' }),
  shipcam: () => ({ tn: 'Zoom out', tp: 'Zoom in', lp: 'Get up', ln: 'Heat|picture', kn: 'Aim left', kp: 'Aim right', wp: 'Aim up', wn: 'Aim down', act: 'Camera on / off', top: 'Change|seat', clip: 'The list|(hold)', order: 'Orders', mouse: 'Drag: aim' }),
  shaft: () => ({ move: ['Slide the ring'], tn: 'Shaft in', tp: 'Shaft out', lp: 'Hooks|(hold)', top: 'Change|seat', clip: 'The list|(hold)', order: 'Orders' }),
  truck: () => ({ move: ['Raise', 'Turn', 'Lower', 'Turn'], tp: 'Spray', lp: 'Extend', ln: 'Retract', kn: 'Aim left', kp: 'Aim right', wp: 'Aim up', wn: 'Aim down', act: 'Get|on / off', order: 'Orders', mouse: 'Drag: aim' })
};
// Touch: the buttons as they sit on the screen, two to a row, and what the stick and a drag do.
const TOUCH = {
  pilot: rig => ({ stick: ['Tilt'], drag: 'Drag: look', wide: ['Down', 'Up', 'Seat', 'Lower', 'Reel in', 'Ping', 'Line', rig ? 'Water' : 'Raft', 'Basket', 'Orders', 'Step out'] }),
  swimmer: (rig, solo) => ({ stick: ['Swim / run'], drag: 'Drag: look', wide: ['Left', 'Right', 'Ping', 'Clip', 'Climb', 'Flare', 'Float', ...(solo ? ['Lower', 'Reel in'] : []), 'Orders'] }),
  camera: rig => ({ stick: ['Aim'], drag: 'Drag: aim', wide: ['Zoom out', 'Zoom in', 'Seat', 'Heat', ...(rig ? ['Spray'] : []), 'Ping', 'Orders', 'Step out'] }),
  boat: () => ({ stick: ['Steer'], drag: 'Drag: look', rows: [['Left', 'Reverse'], ['Right', 'Go, haul'], ['Clip', 'Free someone'], ['Climb', 'Wheel'], ['Flare', 'Flare'], ['Float', 'Throw ring']] }),
  firefighter: () => ({ stick: ['Move'], drag: 'Drag: look / aim', rows: [['Low', 'Stay low'], ['Use', 'Use tool'], ['Open', 'Interact'], ['Lift', 'Lift person'], ['Tool', 'Change tool'], ['Fog', 'Jet / fog'], ['Orders', 'Orders']] }),
  astronaut: () => ({ stick: ['Move along'], drag: 'Drag: look', rows: [['Hold', 'Person or line'], ['Push off', 'Hold, let go'], ['Use', 'Hold: work'], ['Reel in', 'Hold'], ['Clip', 'Lanyard on / off'], ['Next tool', 'Which one is in hand'], ['List', 'What has been found'], ['Orders', 'Orders']] }),
  shipper: () => ({ stick: ['Ahead, back, across'], drag: 'Drag: turn', rows: [['Up', 'Up'], ['Down', 'Down'], ['Dock', 'Docking camera'], ['Seat', 'Change seat'], ['List', 'What has been found'], ['Orders', 'Orders']] }),
  shipcam: () => ({ stick: ['Aim the camera'], drag: 'Drag: aim', rows: [['Camera', 'On / off'], ['Zoom in', 'Hold'], ['Heat', 'Heat picture'], ['Seat', 'Change seat'], ['List', 'What has been found'], ['Orders', 'Orders']] }),
  shaft: () => ({ stick: ['Slide the ring', 'Then wind the hooks'], rows: [['Out', 'Shaft out'], ['In', 'Shaft in'], ['Use', 'Hooks, slowly'], ['Seat', 'Change seat'], ['Orders', 'Orders']] }),
  truck: () => ({ stick: ['Turn / raise ladder'], drag: 'Drag: aim water', rows: [['Extend', 'Extend'], ['Retract', 'Retract'], ['Water', 'Spray'], ['On / off', 'Get on / off'], ['Orders', 'Orders']] })
};
const TABS = { sea: [['Pilot', 'pilot'], ['Swimmer', 'swimmer'], ['Camera seat', 'camera']], flood: [['Pilot', 'pilot'], ['Swimmer', 'swimmer'], ['Camera seat', 'camera'], ['Boat', 'boat']], fire: [['Firefighter', 'firefighter'], ['Truck', 'truck']], space: [['Ship', 'shipper'], ['Camera', 'shipcam'], ['Shaft', 'shaft'], ['On foot', 'astronaut']], get dead() { return this.space; } }, NAMES = { pad: 'Controller', keysL: 'W A S D', keysR: 'Arrows', touch: 'Touch' };

// ---------- Drawing ----------
const W = 900, H = 270;
// A label on the end of a leader line. how: l (text to the left), r (to the right), up (above), dn (below, centred), dl and dr (below, to one side)
function tag(o, pts, [main, small], how) {
  const [x, y] = pts[pts.length - 1], [x0, y0] = pts[0], a = how === 'l' || how === 'dl' ? 'end' : how === 'r' || how === 'dr' ? 'start' : 'middle', tx = how === 'l' ? x - 7 : how === 'r' ? x + 7 : how === 'dl' ? x + 6 : how === 'dr' ? x - 6 : x;
  const my = how === 'up' ? (small ? y - 19 : y - 6) : how === 'l' || how === 'r' ? y + 5 : y + 16, sy = how === 'up' ? y - 6 : how === 'l' || how === 'r' ? y + 18 : y + 29;
  o.push(`<polyline class="ld" points="${pts.map(p => p.join(',')).join(' ')}"/><circle class="dot" cx="${x0}" cy="${y0}" r="2.6"/><text class="m" x="${tx}" y="${my}" text-anchor="${a}">${esc(main)}</text>`); if (small) o.push(`<text class="s" x="${tx}" y="${sy}" text-anchor="${a}">${esc(small)}</text>`);
  o.said.push(main + (small ? ' (' + small + ')' : ''));
}
// A generic two-stick controller, seen from the front with the shoulders folded up into view
function pad(d) {
  const o = [], on = k => d[k] ? ' on' : ''; o.said = [];
  o.push(`<path class="body" d="M345 92C390 84 510 84 555 92C590 98 606 150 614 200C620 240 588 250 570 226C556 206 540 192 520 192L380 192C360 192 344 206 330 226C312 250 280 240 286 200C294 150 310 98 345 92Z"/>`);
  o.push(`<rect class="c${on('lt')}" x="346" y="50" width="54" height="20" rx="8"/><rect class="c${on('rt')}" x="500" y="50" width="54" height="20" rx="8"/><rect class="c${on('lb')}" x="338" y="75" width="70" height="12" rx="6"/><rect class="c${on('rb')}" x="492" y="75" width="70" height="12" rx="6"/>`);
  o.push(`<circle class="c${on('ls')}" cx="372" cy="128" r="20"/><circle class="c${on('ls')}" cx="372" cy="128" r="10"/><circle class="c${on('rs')}" cx="490" cy="168" r="20"/><circle class="c${on('rs')}" cx="490" cy="168" r="10"/>`);
  o.push(`<path class="c" d="M405 154h10v9h9v10h-9v9h-10v-9h-9v-10h9Z"/>${d.dr ? '<rect class="c on fill" x="415" y="163" width="9" height="10"/>' : ''}${d.dl ? '<rect class="c on fill" x="396" y="163" width="9" height="10"/>' : ''}${d.dd ? '<rect class="c on fill" x="405" y="173" width="10" height="9"/>' : ''}${d.du ? '<rect class="c on fill" x="405" y="154" width="10" height="9"/>' : ''}${d.dv ? '<rect class="c on fill" x="405" y="154" width="10" height="9"/><rect class="c on fill" x="405" y="173" width="10" height="9"/>' : ''}<rect class="c" x="424" y="112" width="16" height="8" rx="4"/><rect class="c${on('start')}" x="460" y="112" width="16" height="8" rx="4"/>`);
  for (const [k, x, y] of [['y', 528, 110], ['b', 546, 128], ['a', 528, 146], ['x', 510, 128]]) o.push(`<circle class="c${on(k)}" cx="${x}" cy="${y}" r="9"/><text class="b${on(k)}" x="${x}" y="${y + 3.6}" text-anchor="middle">${k.toUpperCase()}</text>`);
  for (const [k, x, y, t] of [['lt', 373, 64, 'LT'], ['rt', 527, 64, 'RT'], ['lb', 373, 84.5, 'LB'], ['rb', 527, 84.5, 'RB']]) o.push(`<text class="b${on(k)}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`);
  const at = { lt: [[[346, 60], [300, 40], [258, 40]], 'l'], lb: [[[338, 81], [258, 81]], 'l'], ls: [[[352, 128], [258, 128]], 'l'], rt: [[[554, 60], [600, 40], [642, 40]], 'r'], rb: [[[562, 81], [600, 74], [642, 74]], 'r'], y: [[[537, 108], [642, 108]], 'r'], b: [[[555, 130], [600, 142], [642, 142]], 'r'], a: [[[535, 151], [590, 176], [642, 176]], 'r'], rs: [[[508, 177], [556, 210], [642, 210]], 'r'], x: [[[505, 120], [478, 48]], 'up'], dr: [[[420, 173], [420, 214]], 'dl'], dv: [[[405, 158], [352, 158], [322, 170], [258, 170]], 'l'], du: [[[405, 158], [352, 158], [322, 170], [258, 170]], 'l'], dl: [[[396, 168], [350, 180], [318, 212], [258, 212]], 'l'], dd: [[[410, 178], [350, 190], [318, 212], [258, 212]], 'l'], /* nobody has both a left and a down */ start: [[[468, 120], [450, 142], [450, 214]], d.dr ? 'dr' : 'dn'] };
  for (const k in at) if (d[k]) tag(o, at[k][0], d[k], at[k][1]);
  return o;
}
// One half of the keyboard as tiles in their real places, with the words inside the key. The mouse sits beside it.
function board(d, right) {
  const o = [], tw = 80, th = 50, px = 86, py = 56, y0 = 28; o.said = [];
  const rows = right ? [[0, ['Y:wp', 'U:tn', 'I:lp', 'O:tp', 'P:pause']], [20, ['H:wn', 'J:clip', 'K:ln', 'L:act']], [52, ['N:top', 'M:', ',:kn', '.:kp', '/:order']]] : [[0, ['Q:tn', 'W:up', 'E:tp', 'R:lp', 'T:wp']], [20, ['A:left', 'S:down', 'D:right', 'F:ln', 'G:wn']], [52, ['Z:kn', 'X:clip', 'C:kp', 'V:order', 'B:top']]], x0 = right ? 24 : 96;
  const mv = d.move || [], words = k => k === 'pause' ? 'Pause' : k === 'up' ? mv[0] : ['left', 'down', 'right'].includes(k) ? (mv.length > 1 ? mv[['', 'left', 'down', 'right'].indexOf(k)] : mv.length ? '' : null) : d[k];
  const tile = (x, y, w, cap, k, arrow) => {
    const t = words(k), used = t !== null && t !== undefined, l = !used || !t ? [] : w > 150 ? [t.replace('|', ' ')] : t.includes('|') ? t.split('|') : t.length > 10 && t.includes(' ') ? (i => [t.slice(0, i), t.slice(i + 1)])(t.lastIndexOf(' ', Math.ceil(t.length / 2) + 2)) : [t];
    o.push(`<rect class="k${used ? ' on' : ''}" x="${x}" y="${y}" width="${w}" height="${th}" rx="9"/>`);
    o.push(arrow ? `<path class="g${used ? ' on' : ''}" transform="translate(${x + 15} ${y + 14}) rotate(${arrow})" d="M0 -5L5 4H-5Z"/>` : `<text class="cap${used ? ' on' : ''}" x="${x + 9}" y="${y + 18}">${esc(cap)}</text>`);
    l.forEach((s, i) => o.push(`<text class="w" x="${x + w / 2}" y="${y + (l.length > 1 ? 32 + i * 13 : 39)}" text-anchor="middle">${esc(s)}</text>`)); if (l.length) o.said.push(cap + ': ' + l.join(' '));
  };
  rows.forEach(([off, l], r) => l.forEach((s, c) => { const [cap, k] = s.split(':'); tile(x0 + off + c * px, y0 + r * py, tw, cap, k || 'none'); }));
  if (d.rl) { const x = x0 + (right ? 0 : 20) + 5 * px + (right ? 0 : 6), y = y0 + (right ? 0 : py); tile(x, y, tw, right ? '8' : '2', 'rl'); tile(x + px, y, tw, right ? '9' : '3', 'rr'); } /* the number keys that roll the body, on foot in space */
  let mx; if (right) { const ax = x0 + 52 + 5 * px + 10, ay = y0 + 2 * py; tile(ax + px, ay - py, tw, '', 'up', 0.001); tile(ax, ay, tw, '', 'left', -90); tile(ax + px, ay, tw, '', 'down', 180); tile(ax + 2 * px, ay, tw, '', 'right', 90); mx = 822; }
  else { tile(x0 + 52 + px, y0 + 3 * py, 3 * px - 6, 'Space', 'act'); tile(x0 + 52 + 5 * px + 24, y0, tw, 'P', 'pause'); mx = 790; }
  if (d.mouse) { const my = right ? 56 : 146; o.push(`<rect class="c on" x="${mx - 24}" y="${my}" width="48" height="76" rx="22"/><path class="c on" d="M${mx - 24} ${my + 30}h48M${mx} ${my}v30"/><text class="w" x="${mx}" y="${my + 96}" text-anchor="middle">${esc(d.mouse)}</text>`); o.said.push('Mouse: ' + d.mouse); }
  return o;
}
// The screen, with the stick and the buttons where the game puts them
function touch(d) {
  const o = [], bw = 50, bh = 24, gx = 5, gy = 5, x1 = 648 - 2 * bw - gx - 8, n = Math.ceil((d.rows || []).length / 2), top = 242 - n * (bh + gy); o.said = [];
  o.push(`<rect class="body" x="250" y="24" width="400" height="226" rx="16"/><circle class="c on" cx="298" cy="204" r="26"/><circle class="c on" cx="298" cy="204" r="11"/><path class="c on" d="M623 38v12M630 38v12"/>`);
  tag(o, [[272, 204], [240, 204]], d.stick, 'l'); tag(o, [[636, 44], [662, 44]], ['Pause'], 'r');
  o.push(`<circle class="c on" cx="372" cy="62" r="8"/><path class="c on" d="M346 62h-14m5 -5l-5 5l5 5M398 62h14m-5 -5l5 5l-5 5"/><text class="m" x="372" y="94" text-anchor="middle">${esc(d.drag)}</text>`); o.said.push(d.drag);
  if (d.wide) { const w = 62, h = 32, g = 6, rows = Math.ceil(d.wide.length / 3), y0 = 242 - rows * (h + g); d.wide.forEach((cap, i) => { const x = 640 - 3 * (w + g) + (i % 3) * (w + g), y = y0 + (i / 3 | 0) * (h + g); o.push(`<rect class="c on" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/><text class="w" x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle">${esc(cap)}</text>`); o.said.push(cap); }); return o; } /* their names say what they do */
  d.rows.forEach(([cap, words], i) => { const c = i % 2, r = i >> 1, x = x1 + c * (bw + gx), y = top + r * (bh + gy), cy = y + bh / 2;
    o.push(`<rect class="c on" x="${x}" y="${y}" width="${bw}" height="${bh}" rx="7"/><text class="b on" x="${x + bw / 2}" y="${cy + 3.4}" text-anchor="middle">${esc(cap)}</text>`);
    if (c) tag(o, [[x + bw, cy], [662, cy]], [words], 'r'); else tag(o, [[x, cy], [x - 16, cy]], [words], 'l'); });
  return o;
}

// ---------- The panel ----------
const Keys = globalThis.Keys = {
  open: false, from: '', tab: 0, dev: 'pad', by: '', alive: null, was: {},
  get stage() { return RESCUES[Crew.rescue].stage; }, get rig() { return Crew.rescue === 'rig'; }, seat: null, /* where a player is just now, which can be another page than the role they started in: js/main.js knows */
  get tabs() { return TABS[this.stage || (Crew.roles.boat ? 'flood' : 'sea')]; },
  // Whoever opened it: the device that pressed the button, or else the first player at this screen
  viewer() { const mine = [...Crew.members.keys()].filter(id => Net.mine(id)), fits = id => !Input.last || Input.kind(id).startsWith(Input.last === 'keys' ? 'keys' : Input.last); return mine.includes(this.by) && fits(this.by) ? this.by : mine.find(fits) || mine[0] || null; },
  devs() { const l = [], finger = document.body.classList.contains('touch'); if (Input.pads.length) l.push('pad'); if (!finger || Input.last.startsWith('keys') || [...Crew.members.keys()].some(id => id.startsWith('keys'))) l.push('keysL', 'keysR'); if (finger) l.push('touch'); if (!l.includes(this.dev)) l.push(this.dev); return l; },
  show(from, alive) {
    const id = this.viewer(), role = id && Crew.members.get(id).role, finger = document.body.classList.contains('touch');
    this.from = from; this.alive = alive; this.open = true; this.tab = Math.max(0, this.tabs.findIndex(t => t[1] === (this.seat?.(id) || role)));
    this.dev = id ? Input.kind(id) : Input.pads.length && (Input.last === 'pad' || !Input.last.startsWith('keys') && !finger) ? 'pad' : finger && !Input.last.startsWith('keys') ? 'touch' : Input.last === 'keysR' ? 'keysR' : 'keysL';
    $(from).hidden = true; $('ctl').hidden = false; for (const p of Input.pads) this.was[p.id] = [p.b(4) > .5, p.b(5) > .5]; this.draw(); if (Input.last === 'pad') Menu.focus($('ctlBack')); else $('ctlBack').focus({ preventScroll: true });
  },
  // Put away without going back anywhere: the rescue started, or the game needs the screen
  shut() { if (!this.open) return; this.open = false; if ($('ctl').contains(document.activeElement)) document.activeElement.blur(); $('ctl').hidden = true; if (Menu.sel && $('ctl').contains(Menu.sel)) Menu.clear(); },
  close() { if (!this.open) return; if (this.alive && !this.alive()) return this.shut(); const from = this.from, b = $(from === 'crew' ? 'crewHelp' : 'keys2'); this.shut(); $(from).hidden = false; if (Input.last === 'pad') Menu.focus(b); else b.focus({ preventScroll: true }); },
  pick(n) { this.tab = (n + this.tabs.length) % this.tabs.length; this.draw(); },
  // Shoulder buttons turn the page, and the panel goes away with whatever it was opened from
  tick() { if (!this.open) return; if (this.alive && !this.alive()) return this.shut(); for (const p of Input.pads) { const w = this.was[p.id] || [true, true], now = [p.b(4) > .5, p.b(5) > .5]; if (now[0] && !w[0]) this.pick(this.tab - 1); if (now[1] && !w[1]) this.pick(this.tab + 1); this.was[p.id] = now; } },
  nav(k) { const box = $('ctl'), b = Menu.buttons(box), at = Menu.at(b); if (['up', 'down', 'left', 'right'].includes(k)) { if (at) { const to = Menu.next(at, b, k); if (to) Menu.focus(to); } else Menu.focus($('ctlBack')); } else if (k === 'act') (at || $('ctlBack')).click(); else if (k === 'back') this.close(); },
  hit({ id, k }) { k = k.replace('stick-', ''); if (k === 'menu') { this.close(); return true; } this.nav(k); return false; },
  draw() {
    if (!this.open) return; const role = this.tabs[this.tab][1], rig = this.rig, solo = this.solo ? this.solo() : !Crew.holder('pilot'), kind = this.dev === 'pad' ? 'pad' : this.dev === 'touch' ? 'touch' : 'keys';
    const o = kind === 'pad' ? pad(PADS[role](rig, solo)) : kind === 'touch' ? touch(TOUCH[role](rig, solo)) : board(KEYS[role](rig, solo), this.dev === 'keysR');
    $('ctlPic').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(NAMES[this.dev] + ', ' + this.tabs[this.tab][0] + '. ' + o.said.join('. '))}">${o.join('')}</svg>`;
    const had = document.activeElement, mk = (box, l, on, go) => { const keep = [...box.children].indexOf(had), sel = [...box.children].indexOf(Menu.sel); box.replaceChildren(...l.map((t, i) => { const b = document.createElement('button'); b.className = 'tab'; b.textContent = t; b.setAttribute('aria-pressed', i === on); b.onclick = () => go(i); return b; })); if (sel >= 0) Menu.focus(box.children[sel]); else if (keep >= 0) box.children[keep]?.focus({ preventScroll: true }); };
    mk($('ctlTabs'), this.tabs.map(t => t[0]), this.tab, i => this.pick(i)); const l = this.devs(); $('ctlDevs').hidden = l.length < 2; mk($('ctlDevs'), l.map(k => NAMES[k]), l.indexOf(this.dev), i => { this.dev = l[i]; this.draw(); });
  }
};
}
