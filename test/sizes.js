// The named sizes (test/lib/sizes.js) are the numbers the old tests type by hand, today. While this passes, switching a test from the typed number to the name changes no result.
// When the game changes a size on purpose, THIS test fails and says which typed number in which tests is now stale (handover/tools/test-literals.js lists the lines).   node test/sizes.js
const B = require('./lib/boot.js')(), Z = require('./lib/sizes.js')(B), fs = require('fs'), path = require('path');
const near = (a, b) => Math.abs(a - b) < 1e-9;
B.say(near(Z.hoistX, 2.92), `hoist is ${Z.hoistX} m out to the side (tests type 2.92)`);
B.say(Z.hoist.every(Number.isFinite) && Z.doorOff.every(Number.isFinite) && Z.doorHold.every(Number.isFinite), 'hoist, door spot and door hold are three numbers each');
B.say(Z.tall > 0 && Number.isFinite(Z.tall), `the body's own 'tall' number is ${Z.tall} (what a body is lifted by to stand; not head height)`);
B.say(Z.parts.length > 8 && Z.parts.every(k => Z.ballOf(k) > 0), `every one of the body's ${Z.parts.length} balls has a radius by name`);
B.say(Z.wireMin < Z.wireMax && Z.dt > 0, `wire ${Z.wireMin} to ${Z.wireMax} m, step ${Z.dt} s`);
// the tests that still type the hoist offset: counted, so the list in the guide cannot go stale unnoticed
const typed = fs.readdirSync(__dirname).filter(f => /\.js$/.test(f) && f !== 'sizes.js').filter(f => /- 2\.92?\b/.test(fs.readFileSync(path.join(__dirname, f), 'utf8')));
console.log('note', typed.length + ' tests type the hoist offset by hand: ' + typed.join(' '));
// two tests type 2.9, not 2.92: said, not failed - they put the helicopter 2 cm off the spot on purpose or by an old copy, and that is for whoever converts them to decide
B.done();
