// The log's steps made small enough to paste, and back again. Whole numbers only, so every browser and Node write and read the very same thing. Used by js/log.js in the game and by handover/tools/replay.js.
// Every value that goes into a step is its own column: how many steps since it last changed, and by how much. Each bit is then coded by how often that bit has gone that way before in that column (a binary range coder, as in LZMA).
{
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', TOP = 2 ** 24;
class Out { // the coder: bit(name of what is being said, 0 or 1)
  constructor() { this.low = 0; this.range = 0xffffffff; this.held = 0; this.more = 0; this.first = true; this.b = []; this.p = new Map(); }
  shift() { if (this.low < 0xff000000 || this.low >= 2 ** 32) { const c = this.low >= 2 ** 32 ? 1 : 0; if (!this.first) this.b.push(this.held + c & 255); this.first = false; for (; this.more; this.more--) this.b.push(255 + c & 255); this.held = Math.floor(this.low / TOP) & 255; } else this.more++; this.low = (this.low % TOP) * 256; }
  bit(k, v) { const p = this.p.get(k) ?? [2048, 2048], q = p[0] + p[1] >> 1, m = (this.range >>> 12) * q; if (v) { this.low += m; this.range = this.range - m >>> 0; } else this.range = m; learn(this.p, k, p, v); while (this.range < TOP) { this.range = this.range * 256 >>> 0; this.shift(); } return v; }
  done() { for (let i = 0; i < 5; i++) this.shift(); return this.b; }
}
class In {
  constructor(b) { this.b = b; this.i = 0; this.range = 0xffffffff; this.code = 0; this.p = new Map(); for (let i = 0; i < 4; i++) this.code = this.code * 256 + this.next(); }
  next() { return this.i < this.b.length ? this.b[this.i++] : 0; }
  bit(k) { const p = this.p.get(k) ?? [2048, 2048], q = p[0] + p[1] >> 1, m = (this.range >>> 12) * q; let v = 0; if (this.code >= m) { v = 1; this.code -= m; this.range = this.range - m >>> 0; } else this.range = m; learn(this.p, k, p, v); while (this.range < TOP) { this.range = this.range * 256 >>> 0; this.code = (this.code * 256 + this.next()) % 2 ** 32; } return v; }
}
// two guesses at how likely a 0 is, one quick to change its mind and one slow
const learn = (P, k, p, v) => { const a = v ? p[0] - (p[0] >> 4) : p[0] + (4096 - p[0] >> 4), b = v ? p[1] - (p[1] >> 7) : p[1] + (4096 - p[1] >> 7); P.set(k, [Math.min(4064, Math.max(32, a)), Math.min(4064, Math.max(32, b))]); };
const size = n => { let b = 0; for (let m = n + 1; m > 1; m = Math.floor(m / 2)) b++; return b; };
// a whole number from 0: its length, then its bits; the same words read and write (c is an Out or an In)
const num = (c, k, n) => { const wr = c instanceof Out, L = wr ? size(n) : 0; let l = 0; while (c.bit(k + 'l' + l, wr ? +(l < L) : 0)) l++; let m = 1; const w = wr ? n + 1 : 0; for (let i = l - 1; i >= 0; i--) { const v = c.bit(k + 'b' + l + '.' + (l - i < 5 ? m : 'x' + i), wr ? Math.floor(w / 2 ** i) % 2 : 0); m = m * 2 + v; } return m - 1; };
const text = (c, k, t) => { const wr = c instanceof Out, u = wr ? unescape(encodeURIComponent(t)) : '', n = num(c, k + 'n', u.length); let s = '', p = 0; for (let i = 0; i < n; i++) { const ch = wr ? u.charCodeAt(i) : 0; let m = 1; for (let j = 7; j >= 0; j--) m = m * 2 + c.bit(k + p + ',' + m, wr ? ch >> j & 1 : 0); p = m - 256; s += String.fromCharCode(p); } return wr ? t : decodeURIComponent(escape(s)); };
const whole = v => typeof v === 'number' && Math.abs(v) < 1e6 && !Object.is(v, -0) && Math.round(v * 1000) / 1000 === v, same = (a, b) => a === b;
// one change of one column. kinds: 0 hundredths, 1 thousandths, 2 the other of yes and no, 3 anything else written out, 4 not there any more
const change = (c, k, h, v) => { const wr = c instanceof Out, d = whole(h.v) && whole(v) ? Math.round(v * 1000) - Math.round(h.v * 1000) : NaN; let kind = 0; if (wr) kind = v === undefined ? 4 : d === d ? (d % 10 ? 1 : 0) : typeof v === 'boolean' && h.v === !v ? 2 : 3; for (let i = 0, on = 1; i < 4 && on; i++) { on = c.bit(k + 'k' + h.k + i, +(kind > i)); if (!wr) kind = i + on; } h.k = kind;
  if (kind < 2) { const u = kind ? 1 : 10, o = `${k}${kind}${Math.min(3, size(Math.abs(h.d)))}${h.d < 0 ? 'm' : 'p'}`, neg = c.bit(o + 's', wr ? +(d < 0) : 0), a = (num(c, o, wr ? Math.abs(d / u) - 1 : 0) + 1) * (neg ? -1 : 1); h.d = a; if (!wr) v = (Math.round(h.v * 1000) + a * u) / 1000; } else if (kind === 2) { if (!wr) v = !h.v; } else if (kind === 3) { const t = text(c, 'j', wr ? JSON.stringify(v) : ''); if (!wr) v = JSON.parse(t); } h.v = v; return v; };
// steps: one { put: { name: value }, gone: [names], told: [...], sum } each (js/log.js says what they are)
const run = (c, doc) => {
  const wr = c instanceof Out, out = wr ? doc : { head: null, ev: [], steps: [] }; out.head = JSON.parse(text(c, 'h', wr ? JSON.stringify(doc.head) : '')); const words = []; { const n = num(c, 'en', wr ? doc.ev.length : 0); let p = 0; for (let i = 0; i < n; i++) { const [s, t] = wr ? doc.ev[i] : []; const at = p + num(c, 'eg', wr ? s - p : 0), j = wr ? words.indexOf(t) : 0, w = num(c, 'ew', wr ? (j < 0 ? 0 : words.length - j) : 0); let x = t; if (!w) { x = text(c, 'e', t || ''); words.push(x); } else if (!wr) x = words[words.length - w]; p = at; if (!wr) out.ev.push([at, x]); } }
  const N = num(c, 'N', wr ? doc.steps.length : 0), cols = new Map(), add = (k, s, v) => { let l = cols.get(k); if (!l) cols.set(k, l = { at: [], v: [], last: undefined }); if (same(l.last, v) && k[0] !== '!') return; l.at.push(s); l.v.push(v); l.last = v; };
  if (wr) doc.steps.forEach((q, s) => { for (const k in q.put) add(k, s, q.put[k]); for (const k of q.gone || []) add(k, s, undefined); if (q.told && q.told.length) add('!', s, q.told); if (q.sum !== undefined) add('#', s, q.sum); }); else for (let i = 0; i < N; i++) out.steps.push({});
  const names = [...cols.keys()], K = num(c, 'K', names.length); for (let i = 0; i < K; i++) { const k = text(c, 'c', names[i] || ''), l = cols.get(k), n = num(c, 'n', wr ? l.at.length : 0), h = { v: undefined, d: 0, k: 0 }; let p = -1, g = 0;
    for (let j = 0; j < n; j++) { const at = p + 1 + num(c, i + 'g' + Math.min(2, g), wr ? l.at[j] - p - 1 : 0); g = at - p - 1; p = at; let v; if (k === '#') { v = 0; for (let b = 23; b >= 0; b--) v = v * 2 + c.bit('#', wr ? l.v[j] >> b & 1 : 0); } else v = change(c, k === '!' ? '!' : 'v' + i, k === '!' ? { v: undefined, d: 0, k: 0 } : h, wr ? l.v[j] : undefined); if (wr) continue; const q = out.steps[at]; if (k === '#') q.sum = v; else if (k === '!') q.told = v; else if (h.k === 4) (q.gone || (q.gone = [])).push(k); else (q.put || (q.put = {}))[k] = v; } }
  return out;
};
const Squeeze = { pack(doc) { const c = new Out(); run(c, doc); const b = c.done(); let s = ''; for (let i = 0; i < b.length; i += 3) { const n = b[i] * 65536 + (b[i + 1] || 0) * 256 + (b[i + 2] || 0); s += B64[n >> 18] + B64[n >> 12 & 63] + B64[n >> 6 & 63] + B64[n & 63]; } return s; }, unpack(s) { const b = []; for (let i = 0; i + 3 < s.length; i += 4) { const n = [0, 1, 2, 3].reduce((a, j) => a * 64 + B64.indexOf(s[i + j]), 0); b.push(n >> 16, n >> 8 & 255, n & 255); } return run(new In(b), null); } };
if (typeof module !== 'undefined' && module.exports) module.exports = Squeeze; else globalThis.Squeeze = Squeeze;
}
