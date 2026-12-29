// The seat wheel: two players, a swimmer in the doorway and a pilot. Hold Y for the wheel, push the right stick at a seat, let go
await p.evaluate(() => { P.push({ index: 1, id: 'Xbox', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }); go(2); Crew.join('pad1', 'pilot'); __game.start(); });
const o = await p.evaluate(() => { const s = S(), who = () => s.swimmers.map(d => s.seatOf(d) || d.mode).join(' '), out = [], fr = n => { for (let i = 0; i < n; i++) { go(1); Orders.update(); } Orders.draw(); };
  globalThis.fr = fr; globalThis.who = who; pin = s.heli.pos.clone(); pin.y = 30; fr(60); out.push(who());
  const y = (k, on) => { P[k].buttons[3] = { value: on ? 1 : 0, pressed: !!on }; };
  y(1, 1); fr(40); out.push('pilot holds Y: ' + [...document.querySelectorAll('.wheel.seats b')].map(b => b.innerText.replace(/\n/g, ' ') + '(' + b.className + ')').join(' | ')); y(1, 0); fr(60); out.push('and lets go in the middle: ' + who());
  y(0, 1); fr(3); y(0, 0); fr(90); out.push('P1 tapped: ' + who()); y(0, 1); fr(3); y(0, 0); fr(90); out.push('P1 tapped again: ' + who());
  y(0, 1); fr(40); P[0].axes[2] = 0; P[0].axes[3] = -1; fr(10); out.push('wheel 1 at the taken seat: ' + [...document.querySelectorAll('.wheel.seats b')].map(b => b.innerText.replace(/\n/g, ' ') + '(' + b.className + ')').join(' | ')); return out; });
console.log(o.join('\n')); await snap('seats-a');
const o2 = await p.evaluate(() => { const out = []; P[0].buttons[3] = { value: 0, pressed: false }; P[0].axes[3] = 0; fr(90); out.push('let go on a taken seat: ' + who()); P[0].buttons[3] = { value: 1, pressed: true }; fr(40); P[0].axes[2] = -.87; P[0].axes[3] = .5; fr(10); out.push([...document.querySelectorAll('.wheel.seats b')].map(b => b.innerText.replace(/\n/g, ' ') + '(' + b.className + ')').join(' | ')); return out; });
console.log(o2.join('\n')); await snap('seats-b');
const end = await p.evaluate(() => { P[0].buttons[3] = { value: 0, pressed: false }; P[0].axes[2] = P[0].axes[3] = 0; fr(90); return 'let go on the camera: ' + who(); }); console.log(end);
// What it should have said
const all = [...o, ...o2].join('\n'), say = (ok, what) => console.log(ok ? 'ok  ' : 'FAIL', what);
say(/pilot holds Y: Pilot ?P2\( here\) \| Doorway ?P1\(\) \| Camera\(\)/.test(all), 'held, the wheel shows the three seats, with who is in each'); say(/lets go in the middle: sill fly/.test(all), 'let go in the middle: nobody moves');
say(/P1 tapped: gun fly/.test(all) && /P1 tapped again: sill fly/.test(all), 'a tap is still the next free seat'); say(/Pilot ?P2\( taken\) \| Doorway ?P1\( here\)/.test(all) && /taken seat: sill fly/.test(all), 'a taken seat is greyed, and cannot be picked'); say(/Camera\(on\)/.test(all), 'a free one lights up under the stick');
say(/camera: gun fly/.test(end), 'and letting go takes that seat');
