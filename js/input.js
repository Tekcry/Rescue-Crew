// Input: every controller and each half of the keyboard is one device, and any device can play any role.
{
const dead = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAP = {
  keysL: { x: ['KeyD', 'KeyA'], y: ['KeyW', 'KeyS'], turn: ['KeyE', 'KeyQ'], lift: ['KeyR', 'KeyF'], look: ['KeyC', 'KeyZ'], hit: { Space: 'act', KeyT: 'call', KeyQ: 'back', KeyA: 'left', KeyD: 'right' } },
  keysR: { x: ['ArrowRight', 'ArrowLeft'], y: ['ArrowUp', 'ArrowDown'], turn: ['KeyO', 'KeyU'], lift: ['KeyI', 'KeyK'], look: ['Period', 'Comma'], hit: { KeyL: 'act', KeyJ: 'call', KeyU: 'back', ArrowLeft: 'left', ArrowRight: 'right' } }
};
const NAMES = { keysL: 'Keyboard left', keysR: 'Keyboard right', touchP: 'Touch', touchS: 'Touch' };
const PADHIT = { 0: 'act', 1: 'back', 2: 'call', 9: 'menu', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const down = {}, was = {};
const Input = globalThis.Input = {
  pads: [], blocked: false, hits: [], touch: { touchP: { x: 0, y: 0, turn: 0, lift: 0, look: 0 }, touchS: { x: 0, y: 0, turn: 0, lift: 0, look: 0 } },
  kind: id => id.startsWith('pad') ? 'pad' : id.startsWith('touch') ? 'touch' : id,
  name: id => id.startsWith('pad') ? 'Controller ' + (+id.slice(3) + 1) : NAMES[id],
  short: id => ({ keysL: 'WASD', keysR: 'Arrows' })[id] || (id.startsWith('pad') ? 'Pad ' + (+id.slice(3) + 1) : 'Touch'),
  owns: code => Object.values(MAP).some(m => code in m.hit || ['x', 'y', 'turn', 'lift', 'look'].some(k => m[k].includes(code))),
  hit(id, k) { this.hits.push({ id, k }); },
  key(code, on, repeat) { down[code] = on; if (on && !repeat) for (const id in MAP) if (MAP[id].hit[code]) this.hit(id, MAP[id].hit[code]); if (on && !repeat && code === 'Enter') this.enter = true; },
  clear() { for (const k in down) down[k] = false; },
  // Read controllers once a frame. Returns ids that have just come or gone.
  poll() {
    let l = []; try { if ((document.permissionsPolicy || document.featurePolicy)?.allowsFeature?.('gamepad') === false) this.blocked = true; l = [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected !== false); } catch { this.blocked = true; }
    const old = this.pads.map(p => p.id), pads = this.pads = l.map(p => ({ id: 'pad' + p.index, axes: p.axes, b: n => p.buttons[n] ? p.buttons[n].value || +p.buttons[n].pressed : 0, n: p.buttons.length, vib: p.vibrationActuator })), ids = pads.map(p => p.id);
    for (const p of pads) { const w = was[p.id] || (was[p.id] = {}); for (const n in PADHIT) { const v = p.b(n) > .5; if (v && !w[n]) this.hit(p.id, PADHIT[n]); w[n] = v; }
      const [x, y] = p.axes, s = x > .6 ? 'right' : x < -.6 ? 'left' : y > .6 ? 'down' : y < -.6 ? 'up' : ''; if (s && !w.s) this.hit(p.id, 'stick-' + s); w.s = s; }
    return { gone: old.filter(i => !ids.includes(i)), came: ids.filter(i => !old.includes(i)) };
  },
  // x, y: main stick. lift: up, or reel in. turn, look: sideways.
  read(id) {
    if (this.touch[id]) return this.touch[id];
    const m = MAP[id]; if (m) { const o = {}; for (const k of ['x', 'y', 'turn', 'lift', 'look']) o[k] = (down[m[k][0]] ? 1 : 0) - (down[m[k][1]] ? 1 : 0); return o; }
    const p = this.pads.find(p => p.id === id); if (!p) return { x: 0, y: 0, turn: 0, lift: 0, look: 0 }; const [x, y, u, v] = [0, 1, 2, 3].map(n => dead(p.axes[n] || 0));
    return { x, y: -y, turn: clamp(u + p.b(5) - p.b(4), -1, 1), lift: clamp(p.b(7) - p.b(6) - v, -1, 1), look: p.b(15) - p.b(14) };
  },
  rumble(id, strong, weak, ms) { try { this.pads.find(p => p.id === id)?.vib?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) })?.catch?.(() => {}); } catch {} }
};
}
