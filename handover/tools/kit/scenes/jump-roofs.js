// A running jump from one roof to the next: the feed store to the cafe, 2 m of water between them. Set-up: jump.js.
module.exports = require('./jump.js').make('jump-roofs', 'A running jump from roof to roof', { id: 'feed', from: [0, 1, 4.6], n: [0, 1], run: .75, hold: .2, steer: 1, steps: 170, wide: 7 });
