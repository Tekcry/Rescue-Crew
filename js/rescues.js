// Every rescue lists its own roles. The crew screen, controls help and AI fill-ins all read from here.
{
const roles = {
  pilot: { name: 'Pilot', ai: true, help: {
    pad: 'Left stick tilts. RT adds power, LT cuts it. LB and RB turn. Y raises the winch, A lowers it. Right stick moves the camera, press it to look past the nose.', keysL: 'W A S D tilt. R F power. Q E turn. T raises the winch, G lowers it. Z C look.', keysR: 'Arrows tilt. I K power. U O turn. Y raises the winch, H lowers it. , . look.', touch: 'Top half of the screen.' }, boat: {
    pad: 'RT goes ahead, LT astern. Left stick or LB and RB steer. Y raises the winch, A lowers it. Right stick moves the camera.', keysL: 'R ahead, F astern. A D or Q E steer. T raises the winch, G lowers it. Z C look.', keysR: 'I ahead, K astern. Left and right or U O steer. Y raises the winch, H lowers it. , . look.', touch: 'Top half of the screen.' } },
  swimmer: { name: 'Swimmer', ai: true, max: 3, help: {
    pad: 'Left stick swims and runs. Hold LT for your left hand, RT for your right. X clips whoever you hold to the winch, or takes them off. With empty hands it clips or unclips you. Hold X and you clip on as soon as the hook is in reach. A climbs out and in, and over a ship\'s rail. Sitting down, hold X to dive. Y fires a flare. B is your float in the water. LB or RB calls the next person. Right stick looks around.', keysL: 'W A S D swim and run. Hold Q for your left hand, E for your right. X clips whoever you hold to the winch, or you. Space climbs out and in, and over a ship\'s rail. Sitting down, hold X to dive. R fires a flare. F is your float. V calls the next person. Z C look.', keysR: 'Arrows swim and run. Hold U for your left hand, O for your right. J clips whoever you hold to the winch, or you. L climbs out and in, and over a ship\'s rail. Sitting down, hold J to dive. I fires a flare. K is your float. M calls the next person. , . look.', touch: 'Bottom half of the screen. Sitting down, hold Clip to dive.' } },
  winch: { name: 'Winch', help: {
    pad: 'Takes the winch from the pilot. Y or RT raises, A or LT lowers. Left stick aims the light. B throws a life ring, or helps people out.', keysL: 'Takes the winch from the pilot. T raises, G lowers. W A S D aim the light. Space throws a life ring, or helps people out.', keysR: 'Takes the winch from the pilot. Y raises, H lowers. Arrows aim the light. L throws a life ring, or helps people out.' } },
  lookout: { name: 'Lookout', help: {
    pad: 'Left stick aims the light. Right stick looks around. A throws a life ring, or helps people out.', keysL: 'W A S D aim the light. Z C look around. Space throws a life ring, or helps people out.', keysR: 'Arrows aim the light. , . look around. L throws a life ring, or helps people out.' } }
};
globalThis.RESCUES = { trawler: { name: 'Trawler', roles }, tanker: { name: 'Tanker', roles }, fleet: { name: 'Fleet', roles }, collision: { name: 'Collision', roles } };
}
