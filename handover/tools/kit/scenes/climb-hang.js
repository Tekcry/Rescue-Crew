// Too little left for the climb (ships.js climbTakes): the same catch with grip at .15. They hang, start up, and half way the arms give out: back on to straight arms, one hand opens, then the other 0.4 s later,
// and they drop 2.5 m into the flood, limp (ships.js dropLimp). Until 3 Jan 2027 they hung here and never tried.
module.exports = require('./climb-catch.js').make('climb-hang', 'Nearly spent: caught the shop roof, runs out half way up, falls', 'shop', -1, 0, .55, .5, 1.5, -1, .15);
