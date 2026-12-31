(() => { const o = globalThis.WHICH === 'B' ? B : A, out = [], f2 = v => v.toFixed(2), P3 = q => [q.x, q.y - 2 * F, q.z].map(f2).join(',');
  for (let i = 0; i < 30; i++) { go(1); const e = Object.entries(o.p).map(([k, q]) => [k, Math.hypot(q.vx, q.vy, q.vz)]).sort((a, b) => b[1] - a[1]);
    out.push(i + ' ' + e.slice(0, 3).map(v => v[0] + ' ' + f2(v[1])).join(', ') + '  kR ' + P3(o.p.kR) + ' fR ' + P3(o.p.fR) + ' hR ' + P3(o.p.hR) + ' kL ' + P3(o.p.kL) + ' fL ' + P3(o.p.fL)); }
  return out.join('\n') + '\nstate ' + o.state + ' life ' + o.life + ' ' + o.look + '\n' + Object.entries(o.p).map(([k, q]) => k + ' ' + P3(q)).join(' / '); })()
