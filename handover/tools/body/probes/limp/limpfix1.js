const fs = require('fs'), f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const a = "line(t, S, E); { const y = q * t.dot(rt), z = t.dot(fw), y1 = clamp(y, -.3, 1), z1 = clamp(z, -.55, 1); if (y1 !== y || z1 !== z) {", b = "if (n < r && n > .01) {";
if (!s.includes(a) || !s.includes(b)) throw new Error('anchor');
s = s.replace(a, "let held = false; line(t, S, E); { const y = q * t.dot(rt), z = t.dot(fw), y1 = clamp(y, -.3, 1), z1 = clamp(z, -.55, 1); if (y1 !== y || z1 !== z) { held = true;").replace(b, "if (!held && n < r && n > .01) {");
fs.writeFileSync(f, s);
