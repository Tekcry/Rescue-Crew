// Every rescue lists its own roles. The crew screen, controls help and AI fill-ins all read from here.
{
// The helicopter missions all have the same crew: one flies and up to three go in the water. The seat they start in is not for keeps: js/storm/seats.js lets them change over
const sea = {
  pilot: { name: 'Pilot', ai: true, body: true, touch: 'touchP' },
  swimmer: { name: 'Swimmer', many: 'Swimmers', ai: true, max: 3, body: true, touch: 'touchS' }
};
// The rescue boat (js/storm/rib.js) is put away until it has a mission of its own. Set boat to true on the flood and it is back, with its wharf and its crew
const afloat = { ...sea, boat: { name: 'Boat', max: 4, body: true, touch: 'touchS' } };
// The fire crew. The AI runs the truck or goes in, whichever is left empty.
const fire = {
  truck: { name: 'Truck', ai: true, touch: 'touchP', help: {
    pad: 'Left stick turns and raises the ladder. RT and LT extend and retract it. Right stick aims the water, hold RB to spray. A gets on and off. On foot you work like a firefighter. The four lights are the tank. Run the big orange hose from the truck to the hydrant to keep it full.', keysL: 'A D turn the ladder, W S raise and lower it, R F extend and retract. Z C and T G aim the water, hold E to spray. Space gets on and off.', keysR: 'Left and right turn the ladder, up and down raise and lower it, I K extend and retract. , . and Y H aim the water, hold O to spray. L gets on and off.', touch: 'Stick moves the ladder. Drag to aim the water.' } },
  firefighter: { name: 'Firefighter', ai: true, max: 3, touch: 'touchS', help: {
    pad: 'Left stick moves, right stick looks and aims. Hold RT to use what you are holding: axe, heat camera or hose. Hold LT to stay low, and doors open just a crack. A opens and shuts doors, takes a hose reel and connects or disconnects it, climbs through windows and onto the ladder, takes the water cannon on its platform, and swaps your air bottle at the truck. X lifts someone over your shoulder, puts them down, or lifts a beam off them. Y changes tool, or puts the reel down. A hose only works once its reel is connected to the red pipe on a landing or to the truck. The reel stays there, and the hose is 28 metres long. B switches the hose between jet and fog.', keysL: 'W A S D move. Z C turn, T G look up and down, or drag the mouse. Hold E to use your tool, Q to stay low. Space does doors, hose reels, connections, windows, the ladder, its water cannon and air bottles. X lifts someone, puts them down or lifts a beam off them. R changes tool or puts the reel down. F switches jet and fog.', keysR: 'Arrows move. , . turn, Y H look up and down. Hold O to use your tool, U to stay low. L does doors, hose reels, connections, windows, the ladder, its water cannon and air bottles. J lifts someone or puts them down. I changes tool or puts the reel down. K switches jet and fog.', touch: 'Stick moves. Drag to look and aim.' } }
};
globalThis.RESCUES = { trawler: { name: 'Trawler', roles: sea }, tanker: { name: 'Tanker', roles: sea }, rig: { name: 'Oil rig', roles: sea }, flood: { name: 'Flood', boat: false, get roles() { return this.boat ? afloat : sea; } }, fire: { name: 'Fire', roles: fire, fire: true } };
// Everyone can give an AI partner orders
for (const k in fire) { const b = { pad: 'LB', keysL: 'V', keysR: '/', touch: 'Orders' }, how = { pad: 'the right stick', keysL: 'W A S D', keysR: 'the arrows' }, h = { ...fire[k].help }; for (const d in b) if (h[d] && !h[d].includes('AI partner')) h[d] += ` Tap ${b[d]} to send an AI partner to what you are looking at. Hold it ${how[d] ? 'and use ' + how[d] : 'and slide'} for more orders.`; fire[k] = { ...fire[k], help: h }; }
}
