// M=tanker: what the player sees once their rescuer has fallen to their death, five seconds after
const o = await p.evaluate(() => { const s = S(), d = s.swimmer, dk = s.decks.find(v => !v.raft && v.floor && v.world), at = dk.world(0, dk.floor(0, 40, 0), 0, V3(0, 0, 0)); pin = V3(at.x - 2.9, at.y + 27, at.z); go(120); tap(0); go(200); hold(13); let n = 0; while (!(d.mode === 'off' && s.L > 11) && n++ < 900) go(1); hold(13, false); go(90);
  s.as(d, () => s.unclip()); go(300); return { mode: d.mode, reliefT: s.reliefT, t: s.t }; });
console.log(JSON.stringify(o)); await snap('dead-view');
