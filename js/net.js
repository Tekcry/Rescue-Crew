// Online play. One computer hosts and the others join with its four-letter code. A free public server introduces them, then they talk directly to each other.
// Every computer runs the whole rescue itself. The host gathers everyone's controls, sends each step's worth to all, and everybody takes the same steps (see math.js). Nothing else needs sending.
{
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', ROOM = 'rc-coop-', $ = i => document.getElementById(i);
const VERSION = $('ver').textContent.replace(/^v/, '');
const plain = v => JSON.parse(JSON.stringify(v));
const Net = globalThis.Net = {
  role: null, code: '', me: '', owner: null, /* whose computer the controls and the cannon belong to just now, by its letter: js/main.js says */ peers: new Map(), queue: [], parts: {}, batch: [], frozen: false, sums: {}, slipped: false, spot: null, note: '', opt: null, // opt: the settings, supplied by the game
  get on() { return !!this.role; }, get host() { return this.role === 'host'; }, get guest() { return this.role === 'guest'; }, get up() { return this.on && !!this.me; },
  mine: id => !!id && !id.includes('/'), server: null, // server: another introducer, for tests
  async load() { if (globalThis.Peer) return; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => no(Error('load')); document.head.append(s); }); },
  say(t) { this.note = t; this.onNote?.(t); },
  async open() {
    this.leave(true); this.role = 'host'; this.say('Connecting'); const turn = this.turn = {}; try { await this.load(); } catch { return this.fail('No connection'); } if (this.turn !== turn) return;
    const go = n => { const code = Array.from({ length: 4 }, () => LETTERS[Math.random() * LETTERS.length | 0]).join(''), p = this.peer = new Peer(ROOM + code, this.server || undefined); let ready = false;
      p.on('open', () => { if (this.peer !== p) return; ready = true; this.code = code; this.me = 'h'; this.say(''); this.onRoom?.(); });
      p.on('connection', c => this.welcome(c)); p.on('disconnected', () => { if (this.peer === p && ready) setTimeout(() => { if (this.peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 2000); }); // the introducer dropped out: those already here do not need it
      p.on('error', e => { if (this.peer !== p || ready) return; p.destroy(); if (e.type === 'unavailable-id' && n < 5) go(n + 1); else this.fail('No connection'); }); };
    go(0); setTimeout(() => { if (this.turn === turn && !this.me) this.fail('No connection'); }, 15000);
  },
  async join(code) {
    code = code.toUpperCase().replace(/[^A-Z]/g, ''); if (code.length !== 4) return; this.leave(true); this.role = 'guest'; this.code = code; this.say('Connecting'); const turn = this.turn = {}; try { await this.load(); } catch { return this.fail('No connection'); } if (this.turn !== turn) return;
    const p = this.peer = new Peer(this.server || undefined); setTimeout(() => { if (this.turn === turn && !this.me) this.fail('Could not connect'); }, 20000);
    p.on('open', () => { if (this.peer !== p) return; const c = this.link = p.connect(ROOM + code, { reliable: true, serialization: 'json' }); c.on('open', () => c.send({ t: 'hi', v: VERSION })); c.on('data', m => this.heard(m)); c.on('close', () => { if (this.link === c) this.fail('Host left'); }); this.watch(c); });
    p.on('error', e => { if (this.peer !== p || this.me) return; this.fail(e.type === 'peer-unavailable' ? 'No game with that code' : 'Could not connect'); });
  },
  // A computer that loses its network does not say goodbye
  watch(c) { c.seen = performance.now(); clearInterval(c.beat); c.beat = setInterval(() => { if (c.open) c.send({ t: 'beat' }); if (performance.now() - c.seen > 12000) { clearInterval(c.beat); c.close(); this.host ? this.gone(c) : this.link === c && this.fail('Connection lost'); } }, 2000); },
  fail(t) { this.leave(true); this.say(t); this.onEnd?.(t); },
  leave(quiet) { const was = this.role, p = this.peer; for (const c of [...this.peers.values(), this.link]) if (c) { clearInterval(c.beat); } this.role = null; this.turn = this.peer = this.link = null; this.me = this.code = ''; this.peers.clear(); this.queue = []; this.parts = {}; this.batch = []; this.frozen = this.slipped = false; this.sums = {}; this.spot = null; if (p) setTimeout(() => p.destroy(), 50); if (was && !quiet) { this.say(''); this.onEnd?.(''); } },
  all(m) { for (const c of this.peers.values()) if (c.open) c.send(m); },
  // ---- Host ----
  welcome(c) { // anyone who arrives mid-rescue waits for the next one (live marks those already in it)
    c.on('data', m => { c.seen = performance.now(); if (m.t === 'hi') { if (m.v !== VERSION) { c.send({ t: 'no', why: `Host has v${VERSION}. Refresh the page` }); return setTimeout(() => c.close(), 500); } const k = ['a', 'b', 'c'].find(k => !this.peers.has(k)); if (!k) { c.send({ t: 'no', why: 'Game is full' }); return setTimeout(() => c.close(), 500); } c.key = k; this.peers.set(k, c); this.watch(c); this.onRoom?.(); this.lobby(); }
      else if (!c.key) return; else if (m.t === 'mine') { c.ack = m.n; if (!this.busy || c.live) this.onMine?.(c.key, m.l); this.lobby(); } else if (m.t === 'i') { const p = this.parts[c.key] || (this.parts[c.key] = { now: {}, hits: {} }); p.now = m.i; for (const k in m.h) p.hits[k] = { ...p.hits[k], ...m.h[k] }; if (m.i.spot) this.spot = m.i.spot; } else if (m.t === 'order' && this.busy && c.live) this.onOrder?.(m.to, m.o); else if (m.t === 'talk' && this.busy && c.live) { const o = { t: 'talk', who: +m.who || 0, text: String(m.text).slice(0, 40), quiet: !!m.quiet }; this.onTalk?.(o); for (const d of this.peers.values()) if (d !== c && d.open) d.send(o); } });
    c.on('close', () => this.gone(c));
  },
  gone(c) { if (!c.key || this.peers.get(c.key) !== c) return; clearInterval(c.beat); this.peers.delete(c.key); delete this.parts[c.key]; this.onMine?.(c.key, []); this.onRoom?.(); },
  // Settings and who holds what, as everyone should see it
  lobby(busy = this.busy) { if (!this.host) return; this.busy = busy; const l = [...Crew.members].map(([id, m]) => [id.includes('/') ? id : 'h/' + id, { role: m.role, n: m.n, ready: m.ready, body: m.body }]); for (const [k, c] of this.peers) if (c.open) c.send({ t: 'lobby', you: k, opt: this.opt(), l, busy, ack: c.ack || 0 }); },
  begin(o) { this.busy = true; for (const c of this.peers.values()) c.live = true; this.lobby(true); this.parts = {}; this.batch = []; this.n = 0; this.frozen = false; this.all({ t: 'go', ...o }); },
  step(i, sum) { this.batch.push(sum === undefined ? [i] : [i, sum]); }, flush() { if (this.batch.length) { this.all({ t: 'f', l: this.batch, s: this.spotOut || undefined }); this.batch = []; } },
  freeze(v) { if (this.host && this.busy) this.all({ t: 'p', v }); },
  // Lay the guests' controls over the host's own. Presses are kept until a step has used them.
  merge(i) {
    for (const [key, p] of Object.entries(this.parts)) { const n = p.now, h = p.hits; p.hits = {}; for (const k of ['pilot', 'winch', 'jet']) if ((!this.owner || this.owner[k === 'jet' ? k : 'pilot'] === key) && n[k] !== undefined && n[k] !== null && !(k === 'jet' && i.jet?.on && !n.jet.on)) i[k] = n[k]; for (const k of ['line', 'raft', 'basket']) if (h.x?.[k]) i[k] = true; if (n.crew) for (const k in n.crew) i.crew[k] = { ...n.crew[k], ...h[k] }; } return plain(i);
  },
  // ---- Guest ----
  talk(m) { if (this.host) this.all({ t: 'talk', ...m }); else if (this.link && this.link.open) this.link.send({ t: 'talk', ...m }); },
  order(to, o) { if (this.link && this.link.open) this.link.send({ t: 'order', to, o }); },
  heard(m) {
    this.link.seen = performance.now();
    if (m.t === 'no') return this.fail(m.why); if (m.t === 'lobby') { const first = !this.me; this.me = m.you; this.busy = m.busy; if (first) this.say(''); this.onLobby?.(m, first); }
    else if (m.t === 'go') { this.queue = []; this.frozen = this.slipped = false; this.onGo?.(m); } else if (m.t === 'f') { this.queue.push(...m.l); if (m.s) this.spot = m.s; } else if (m.t === 'p') { this.frozen = m.v; this.onFreeze?.(m.v); } else if (m.t === 'say') this.onSay?.(m.to, m.text); else if (m.t === 'talk') this.onTalk?.(m); else if (m.t === 'back') { this.queue = []; this.onBack?.(); }
  },
  seq: 0, claim() { if (this.guest && this.me && this.link?.open) this.link.send({ t: 'mine', n: ++this.seq, l: [...Crew.members].filter(([id]) => this.mine(id)).map(([id, m]) => [id, m.role, m.ready]) }); },
  give(i, h) { if (this.link?.open) this.link.send({ t: 'i', i, h }); },
  // How many steps to take now. Normally as many as time has passed, a few more when running behind the host.
  due(acc, dt) { const q = this.queue.length; if (!q) return [0, 0]; acc = Math.min(acc, dt * 12) + (q > 40 ? dt * 8 : q > 14 ? dt * 2 : q > 6 ? dt * .35 : 0); const n = Math.min(q, Math.floor(acc / dt + 1e-6)); return [n, Math.min(acc - n * dt, dt)]; }
};
}
