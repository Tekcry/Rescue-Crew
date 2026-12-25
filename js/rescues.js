// Every rescue lists its own roles. The crew screen, controls help and AI fill-ins all read from here.
globalThis.RESCUES = {
  storm: {
    name: 'Storm winch',
    roles: {
      pilot: { name: 'Pilot', ai: true, help: {
        pad: 'Left stick flies. RT climbs, LT descends. LB and RB turn. Right stick looks around, press it to look ahead.', keysL: 'W A S D lean. R F climb. Q E turn. Z C look.', keysR: 'Arrows lean. I K climb. U O turn. , . look.', touch: 'Top half of the screen.' } },
      swimmer: { name: 'Swimmer', ai: true, help: {
        pad: 'Left stick swims. LT lowers, RT reels in. A climbs and grabs. Right stick looks around.', keysL: 'W A S D swim. F lowers, R reels in. Space climbs and grabs.', keysR: 'Arrows swim. K lowers, I reels in. L climbs and grabs.', touch: 'Bottom half of the screen.' } },
      winch: { name: 'Winch', help: {
        pad: 'LT lowers, RT reels in. Left stick aims the light. A throws a life ring.', keysL: 'F lowers, R reels in. W A S D aim the light. Space throws a life ring.', keysR: 'K lowers, I reels in. Arrows aim the light. L throws a life ring.' } },
      lookout: { name: 'Lookout', help: {
        pad: 'Left stick aims the light. Right stick looks around. A throws a life ring.', keysL: 'W A S D aim the light. Z C look around. Space throws a life ring.', keysR: 'Arrows aim the light. , . look around. L throws a life ring.' } }
    }
  }
};
