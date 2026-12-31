// Input: every controller and each half of the keyboard is one device, and any device can play any role.
{
const dead = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAP = {
  keysL: { x: ['KeyD', 'KeyA'], y: ['KeyW', 'KeyS'], turn: ['KeyE', 'KeyQ'], lift: ['KeyR', 'KeyF'], look: ['KeyC', 'KeyZ'], winch: ['KeyT', 'KeyG'], roll: ['Digit3', 'Digit2'], order: 'KeyV', hit: { Space: 'act', KeyB: 'top', KeyT: 'tee', KeyG: 'gee', KeyX: 'clip', Digit1: 'swap', KeyR: 'flare', KeyF: 'float', KeyQ: 'back', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' } },
  keysR: { x: ['ArrowRight', 'ArrowLeft'], y: ['ArrowUp', 'ArrowDown'], turn: ['KeyO', 'KeyU'], lift: ['KeyI', 'KeyK'], look: ['Period', 'Comma'], winch: ['KeyY', 'KeyH'], roll: ['Digit9', 'Digit8'], order: 'Slash', hit: { KeyL: 'act', KeyN: 'top', KeyY: 'tee', KeyH: 'gee', KeyJ: 'clip', Digit0: 'swap', KeyI: 'flare', KeyK: 'float', KeyU: 'back', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } }
};
const NAMES = { keysL: 'Keyboard left', keysR: 'Keyboard right', touchP: 'Touch', touchS: 'Touch' };
const PADHIT = { 0: 'act', 1: 'back', 2: 'clip', 3: 'top', 9: 'menu', 11: 'center', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const down = {}, was = {};
// Browsers put most controllers in one standard order. PlayStation pads in Firefox keep their own, and some pads report the D-pad as one axis.
const SONY = { 0: 1, 1: 2, 2: 0, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9 }, HAT = { 12: [-1, -.714, 1], 15: [-.714, -.429, -.143], 13: [-.143, .143, .429], 14: [.429, .714, 1] };
function wrap(p) {
  const odd = p.mapping !== 'standard', sony = odd && /054c|sony|dualshock|dualsense|wireless controller/i.test(p.id), hat = odd && p.axes.length > 9 ? p.axes[9] : null, raw = n => p.buttons[n] ? Math.max(p.buttons[n].value || 0, +p.buttons[n].pressed) : 0;
  return { id: 'pad' + p.index, axes: sony && p.axes.length > 5 ? [p.axes[0], p.axes[1], p.axes[2], p.axes[5]] : p.axes, b: n => n > 11 && hat !== null && Math.abs(hat) <= 1.01 ? +HAT[n].some(v => Math.abs(v - hat) < .08) : raw(sony && n in SONY ? SONY[n] : n), vib: p.vibrationActuator, sony: /054c|sony|dualshock|dualsense|playstation|wireless controller/i.test(p.id) };
}
const Input = globalThis.Input = {
  pads: [], blocked: false, hits: [], touch: { touchP: { x: 0, y: 0, turn: 0, lift: 0, look: 0, act: 0, clip: 0, handL: 0, handR: 0, winch: 0 }, touchS: { x: 0, y: 0, turn: 0, lift: 0, look: 0, act: 0, clip: 0, handL: 0, handR: 0, winch: 0, use: 0, top: 0, swap: 0 } },
  kind: id => id.startsWith('pad') ? 'pad' : id.startsWith('touch') ? 'touch' : id,
  name: id => id.startsWith('pad') ? 'Controller ' + (+id.slice(3) + 1) : NAMES[id],
  short: id => id.includes('/') ? 'Online' : ({ keysL: 'WASD', keysR: 'Arrows' })[id] || (id.startsWith('pad') ? 'Pad ' + (+id.slice(3) + 1) : 'Touch'),
  owns: code => Object.values(MAP).some(m => code in m.hit || code === m.order || ['x', 'y', 'turn', 'lift', 'look', 'winch'].some(k => m[k].includes(code))),
  last: '', // the kind of device used most recently
  hit(id, k) { this.last = this.kind(id); this.hits.push({ id, k }); },
  key(code, on, repeat) { down[code] = on; if (on && !repeat) for (const id in MAP) if (MAP[id].hit[code]) this.hit(id, MAP[id].hit[code]); if (on && !repeat && code === 'Enter') this.enter = true; },
  clear() { for (const k in down) down[k] = false; },
  // iPhone and iPad only listen for controllers if the page already has input focus when it first asks, and a page gets that from a tap.
  // Asking any earlier can leave it deaf until a reload, so wait for the first finished tap.
  wait: /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  // Read controllers once a frame. Returns ids that have just come or gone.
  poll() {
    let l = []; if (!this.wait) try { if ((document.permissionsPolicy || document.featurePolicy)?.allowsFeature?.('gamepad') === false) this.blocked = true; l = [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected !== false); } catch { this.blocked = true; }
    const old = this.pads.map(p => p.id), pads = this.pads = l.map(wrap), ids = pads.map(p => p.id);
    for (const p of pads) { const w = was[p.id] || (was[p.id] = {}); for (const n in PADHIT) { const v = p.b(n) > .5; if (v && !w[n]) this.hit(p.id, PADHIT[n]); w[n] = v; }
      const [x, y] = p.axes, far = Math.max(Math.abs(x), Math.abs(y)), s = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'); if (far > .6 && !w.s) { this.hit(p.id, 'stick-' + s); w.s = true; } else if (far < .35) w.s = false; } // the stick must come back before it moves again
    return { gone: old.filter(i => !ids.includes(i)), came: ids.filter(i => !old.includes(i)) };
  },
  // x, y: main stick. lift: power. turn: pedals. winch: up or down. handL, handR, act, clip, use, top, swap: held buttons. look, tilt: the camera, never the helicopter.
  // Orders for an AI partner: is the button down, and which way is the player pointing? While the wheel is open the pointing hand moves nothing else.
  quiet: {},
  order(id, shoulder) { if (this.touch[id]) return !!this.touch[id].order; if (MAP[id]) return !!down[MAP[id].order]; const p = this.pads.find(p => p.id === id); return !!p && (p.b(15) > .5 || shoulder && p.b(4) > .5); },
  seat(id, flies) { const t = this.touch[id]; if (t) return !!t.seat; const m = MAP[id]; if (m) return !!down[flies ? m.winch[0] : m.lift[0]]; const p = this.pads.find(p => p.id === id); return !!p && p.b(3) > .5; }, /* is the seat button down? Y on a controller; on a keyboard T or Y at the controls, R or I in the other seats */
  point(id, left) { /* left: the left stick on a controller (the seat wheel). Keys and touch have one way to point */ const t = this.touch[id]; if (t) return [t.ox || 0, t.oy || 0]; const m = MAP[id]; if (m) return [(down[m.x[0]] ? 1 : 0) - (down[m.x[1]] ? 1 : 0), (down[m.y[0]] ? 1 : 0) - (down[m.y[1]] ? 1 : 0)]; const p = this.pads.find(p => p.id === id); return p ? left ? [dead(p.axes[0] || 0), -dead(p.axes[1] || 0)] : [dead(p.axes[2] || 0), -dead(p.axes[3] || 0)] : [0, 0]; },
  read(id) { const o = this.sense(id); return !this.quiet[id] || this.touch[id] ? o : MAP[id] || this.quiet[id] === 'L' ? { ...o, x: 0, y: 0 } /* the stick that is pointing at a seat flies nothing meanwhile */ : { ...o, look: 0, tilt: 0, stick: 0, winch: o.face || 0 }; },
  sense(id) {
    if (this.touch[id]) return this.touch[id];
    const m = MAP[id]; if (m) { const o = {}; for (const k of ['x', 'y', 'turn', 'lift', 'look', 'winch', 'roll']) o[k] = (down[m[k][0]] ? 1 : 0) - (down[m[k][1]] ? 1 : 0); for (const k of ['act', 'clip', 'swap']) o[k] = Object.keys(m.hit).some(c => m.hit[c] === k && down[c]); o.handL = !!down[m.turn[1]]; o.handR = !!down[m.turn[0]]; o.use = !!down[m.lift[0]]; o.top = Object.keys(m.hit).some(c => m.hit[c] === 'top' && down[c]); return o; }
    const p = this.pads.find(p => p.id === id); if (!p) return { x: 0, y: 0, turn: 0, lift: 0, look: 0 }; const [x, y, u, v] = [0, 1, 2, 3].map(n => dead(p.axes[n] || 0));
    return { x, y: -y, act: p.b(0) > .5, top: p.b(3) > .5, use: p.b(5) > .5, clip: p.b(2) > .5, swap: p.b(1) > .5, handL: p.b(6) > .3, handR: p.b(7) > .3, winch: clamp(p.b(3) + p.b(12) - p.b(0) - p.b(13), -1, 1), stick: Math.abs(v) > Math.abs(u) * 1.2 ? -v : 0, dpad: p.b(13) - p.b(12), face: p.b(3) - p.b(0), turn: p.b(5) - p.b(4), roll: p.b(5) - p.b(4), dup: p.b(12) > .5, l3: p.b(10) > .5, lift: clamp(p.b(7) - p.b(6), -1, 1), look: u, tilt: v }; /* roll and dup: on foot in space the shoulder buttons roll the body and Use is D-pad up (js/space/stage.js) */
  },
  rumble(id, strong, weak, ms) { try { this.pads.find(p => p.id === id)?.vib?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) })?.catch?.(() => {}); } catch {} }
};
if (Input.wait) {
  // Safari gives the page input focus once the tap is recognised. Buttons then send a click, empty space sends nothing, so also allow a moment after the finger lifts.
  const wake = () => { if (!Input.wait) return; Input.wait = false; addEventListener('gamepadconnected', () => {}); };
  addEventListener('click', () => setTimeout(wake, 60), { once: true, capture: true }); addEventListener('touchend', () => setTimeout(wake, 500), { once: true, capture: true, passive: true });
}
}
