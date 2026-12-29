// The camera seat: hold Y for the seat wheel, pick Camera, X for the camera picture, then hold RB for the laser
const o = await p.evaluate(() => { const s = S(), fr = n => { for (let i = 0; i < n; i++) { go(1); Orders.update(); } Orders.draw(); }, b = s.boats[0]; pin = b.pos.clone(); pin.x += 14; pin.y = 24; fr(60);
  P[0].buttons[3] = { value: 1, pressed: true }; fr(40); P[0].axes[2] = -.87; P[0].axes[3] = .5; fr(10); P[0].buttons[3] = { value: 0, pressed: false }; P[0].axes[2] = P[0].axes[3] = 0; fr(120);
  const seat = s.seatOf(s.swimmer) || s.swimmer.mode; hold(2); fr(4); hold(2, false); fr(60); hold(5); fr(40); return 'seat: ' + seat; });
console.log(o); await snap('laser-rb');
