// Every rescue lists its own roles. The crew screen, controls help and AI fill-ins all read from here.
{
const roles = {
  pilot: { name: 'Pilot', ai: true, help: {
    pad: 'Left stick tilts. LB and RB turn. RT adds power, LT cuts it. Right stick moves the camera, press it to look past the nose.', keysL: 'W A S D tilt. R F power. Q E turn. Z C look.', keysR: 'Arrows tilt. I K power. U O turn. , . look.', touch: 'Top half of the screen.' } },
  swimmer: { name: 'Swimmer', ai: true, help: {
    pad: 'Left stick swims and runs. LT lowers, RT reels in. A climbs. Hold A to grab someone and keep hold. Y hooks on the person you hold, or hooks and unhooks you. Right stick looks around.', keysL: 'W A S D swim and run. F lowers, R reels in. Space climbs. Hold Space to grab someone and keep hold. G hooks on the person you hold, or hooks and unhooks you.', keysR: 'Arrows swim and run. K lowers, I reels in. L climbs. Hold L to grab someone and keep hold. H hooks on the person you hold, or hooks and unhooks you.', touch: 'Bottom half of the screen.' } },
  winch: { name: 'Winch', help: {
    pad: 'LT lowers, RT reels in. Left stick aims the light. A throws a life ring, or helps people out.', keysL: 'F lowers, R reels in. W A S D aim the light. Space throws a life ring, or helps people out.', keysR: 'K lowers, I reels in. Arrows aim the light. L throws a life ring, or helps people out.' } },
  lookout: { name: 'Lookout', help: {
    pad: 'Left stick aims the light. Right stick looks around. A throws a life ring, or helps people out.', keysL: 'W A S D aim the light. Z C look around. Space throws a life ring, or helps people out.', keysR: 'Arrows aim the light. , . look around. L throws a life ring, or helps people out.' } }
};
globalThis.RESCUES = { trawler: { name: 'Trawler', roles }, tanker: { name: 'Tanker', roles }, fleet: { name: 'Fleet', roles }, collision: { name: 'Collision', roles } };
}
