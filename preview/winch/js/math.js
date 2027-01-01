// The same sums on every browser. Adding, multiplying and square roots come out identical everywhere, but each browser has its own way of working out sines, powers and the like,
// and in online play every computer runs the whole rescue itself, so the last decimal place matters. These replace the browser's versions.
{
const sqrt = Math.sqrt, floor = Math.floor, abs = Math.abs, F = new Float64Array(1), I = new Uint32Array(F.buffer), P1 = 1.57079632673412561417, P2 = 6.07710050650619224932e-11, INV = .63661977236758134308, PI = Math.PI;
const ks = x => { const z = x * x; return x + x * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))))); };
const kc = x => { const z = x * x; return 1 - z * .5 + z * z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11))))); };
const wave = (x, s) => { if (!(abs(x) < 1e9)) return x - x === 0 ? wave(x % (2 * PI), s) : NaN; const n = floor(x * INV + .5), r = x - n * P1 - n * P2, q = ((n + s) % 4 + 4) % 4; return q === 0 ? ks(r) : q === 1 ? kc(r) : q === 2 ? -ks(r) : -kc(r); };
const at = x => { // arctangent of 0 to 1, brought near zero first
  let b = 0; if (x > .41421356237309503) { b = PI / 4; x = (x - 1) / (x + 1); } if (x > .19891236737965800) { b += PI / 8; x = (x - .41421356237309503) / (1 + x * .41421356237309503); } else if (x < -.19891236737965800) { b -= PI / 8; x = (x + .41421356237309503) / (1 - x * .41421356237309503); }
  const z = x * x; let s = 0; for (let k = 23; k > 0; k -= 2) s = 1 / k - z * s; return b + x * s; };
const atan = x => x !== x ? NaN : x < 0 ? -atan(-x) : x > 1 ? PI / 2 - at(1 / x) : at(x);
const atan2 = (y, x) => { if (x !== x || y !== y) return NaN; if (y === 0) return x > 0 || Object.is(x, 0) ? y : Object.is(y, -0) ? -PI : PI; if (x === 0) return y > 0 ? PI / 2 : -PI / 2; const ax = abs(x), ay = abs(y), a = ax >= ay ? at(ay / ax) : PI / 2 - at(ax / ay), b = x < 0 ? PI - a : a; return y < 0 ? -b : b; };
const LN2 = .693147180559945309417, H2 = 6.93147180369123816490e-1, L2 = 1.90821492927058770002e-10;
const two = n => { let r = 1, b = n < 0 ? .5 : 2; n = abs(n); while (n) { if (n & 1) r *= b; b *= b; n >>= 1; } return r; };
const exp = x => { if (x !== x) return NaN; if (x > 709.7) return Infinity; if (x < -745) return 0; const n = floor(x / LN2 + .5), r = x - n * H2 - n * L2; let s = 1; for (let k = 14; k > 0; k--) s = 1 + s * r / k; return n < -1000 ? s * two(-1000) * two(n + 1000) : s * two(n); };
const log = x => { if (x !== x || x < 0) return NaN; if (x === 0) return -Infinity; if (x === Infinity) return x; let e = 0; if (x < 1e-300) { x *= 18014398509481984; e = -54; } F[0] = x; e += (I[1] >>> 20 & 2047) - 1023; I[1] = I[1] & 0xfffff | 0x3ff00000; let m = F[0]; if (m > 1.4142135623730951) { m /= 2; e++; } const s = (m - 1) / (m + 1), z = s * s; let t = 0; for (let k = 21; k > 0; k -= 2) t = 1 / k + z * t; return e * H2 + (2 * s * t + e * L2); };
const whole = (x, n) => { let r = 1, b = x, k = abs(n); while (k) { if (k & 1) r *= b; b *= b; k = floor(k / 2); } return n < 0 ? 1 / r : r; };
const pow = (x, y) => { if (y === 0) return 1; if (y !== y || x !== x) return NaN; if (y === floor(y) && abs(y) < 1025) return whole(x, y); if (x === 0) return y > 0 ? 0 : Infinity; if (x < 0) return NaN; return y === .5 ? sqrt(x) : exp(y * log(x)); };
const asin = x => abs(x) > 1 ? NaN : atan2(x, sqrt((1 - x) * (1 + x))), hypot = (...l) => { let s = 0; for (let i = 0; i < l.length; i++) s += l[i] * l[i]; return sqrt(s); };
Object.assign(Math, { sin: x => abs(x) < 1e-8 ? x : wave(x, 0), cos: x => wave(x, 1), tan: x => wave(x, 0) / wave(x, 1), atan, atan2, asin, acos: x => abs(x) > 1 ? NaN : atan2(sqrt((1 - x) * (1 + x)), x), exp, log, log2: x => { const l = log(x) / LN2, r = Math.round(l); return abs(l - r) < 1e-13 ? r : l; }, pow });
Math.hypot = (a, b, c) => b === undefined ? abs(a) : c === undefined ? sqrt(a * a + b * b) : sqrt(a * a + b * b + c * c); if (Math.hypot(1, 2, 2) !== hypot(1, 2, 2)) throw Error('math');
// One run of luck, shared by everyone in the rescue
let d = Math.random() * 4294967296 >>> 0; globalThis.Dice = { seed(n) { d = n >>> 0; }, get state() { return d; }, roll() { d = d + 0x6d2b79f5 >>> 0; let t = d; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; } };
}
