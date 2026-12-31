// A first test written on the shared boot and the named sizes (handover/tools/TEST-SIZES.md): the wire leaves the helicopter where the game says the hoist is, and the hook hangs under that point.
// No typed size anywhere in it.   node test/sizes-hoist.js
const B = require('./lib/boot.js')(), Z = require('./lib/sizes.js')(B);
B.Dice.seed(5); const s = new B.Sim('squall', { mission: 'tanker' }), at = B.V(); B.go(s, 5); s.letHook(); const p = s.heli.pos.clone();
B.go(s, 240, () => { s.heli.pos.copy(p); s.heli.v.set(0, 0, 0); return {}; }); s.heli.point(B.V(...Z.hoist), at);
B.say(Math.hypot(s.hoistNow.x - at.x, s.hoistNow.y - at.y, s.hoistNow.z - at.z) < .05, 'the wire starts at the named hoist point');
B.say(s.hook.y < at.y, `the hook hangs ${(at.y - s.hook.y).toFixed(2)} m under the hoist`);
B.say(Math.hypot(s.hook.x - at.x, s.hook.z - at.z) < Math.max(3, (at.y - s.hook.y)), 'and no further out to the side than it hangs down (squall wind leans it)');
B.done();
