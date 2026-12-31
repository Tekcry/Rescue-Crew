// Sizes BY NAME, read from the game itself, for tests (SPEEDUP-AUDIT item 5). A test that types 2.92 for the hoist breaks when the helicopter or the body changes without being wrong;
// a test that asks Sizes.hoistX does not. Nothing here is a typed size: every value comes out of a sim made from the game's files.
//   const B = require('./lib/boot.js')(), Sizes = require('./lib/sizes.js')(B);
module.exports = (B, o = {}) => {
  B.Dice.seed(o.seed || 5); const s = new B.Sim(o.weather || 'squall', { mission: o.mission || 'trawler' }), C = s.C, d = s.swimmer, arr = v => [v.x, v.y, v.z];
  return {
    sim: s,
    hoist: arr(C.hoist),            // where the wire leaves the helicopter, in the helicopter's own metres
    hoistX: C.hoist.x,              // how far out to the side the wire hangs: what 13 tests subtract as 2.9 or 2.92 to put the hook over a spot
    hoistY: C.hoist.y,
    doorOff: arr(C.off),            // the spot outside the door a person is brought to
    doorHold: arr(C.hold),          // the hand hold at the door
    pilotSeat: arr(C.pilot), crewSeat: arr(C.crew),
    seats: C.seats.length, sills: C.sills.length,
    home: C.home, reeled: C.reeled, near: C.near,
    wireMin: B.Rescue.LMIN, wireMax: B.Rescue.LMAX, dt: B.Rescue.DT,
    tall: d.tall,                   // the body's own 'tall' number: what the sim lifts a body by to stand it on a surface. NOT head height (0.93 on main)
    ballOf: name => d.p[name] ? d.p[name].r : undefined,   // radius of one of the body's balls, by the game's own part name
    parts: Object.keys(d.p)
  };
};
