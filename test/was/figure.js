// class Figure's constructor as it was up to v0.5.95, when every person was built in code, and the table of looks it read. Kept only to compare with: js/outfit.js builds them now.
// test/outfit.js and handover/tools/outfit-sheet.js load it after the game's own files. globalThis.FigureWas(doll) makes the old figure, with the game's own way of moving it.
(function () {
const T = THREE, { mesh, rod, rbox, helm, mask, toon, lineMat, steps, hand1, boot1, shinInk, V } = Art, eyeW = new T.MeshToonMaterial({ color: 0xffffff, emissive: 0x4a4e52, gradientMap: steps }), black = new T.MeshBasicMaterial({ color: 0x14161c });
let LITE = 0; const ball = (r, a = 16, b = 10) => new T.SphereGeometry(r, LITE ? Math.min(a, LITE > 1 ? 10 : 12) : a, LITE ? Math.min(b, LITE > 1 ? 7 : 8) : b), pill = (r, l) => new T.CapsuleGeometry(r, l, LITE > 1 ? 1 : LITE ? 2 : 3, LITE > 1 ? 6 : LITE ? 8 : 10);
const CREW = /^(swimmer\d?|pilot|crew)$/;
const LOOK = {
  swimmer:  { suit: 0xffcf1f, leg: 0xffcf1f, skin: 0xf0b48a, glove: 0x20242c, boot: 0xff5a1f },
  swimmer2: { suit: 0xff7a3c, leg: 0xff7a3c, skin: 0x8d5a3a, glove: 0x20242c, boot: 0xffcf1f, head: 'swimmer' },
  swimmer3: { suit: 0x35c3b0, leg: 0x35c3b0, skin: 0xf6c6a2, glove: 0x20242c, boot: 0xff5a1f, head: 'swimmer' },
  swimmer4: { suit: 0xe86a9a, leg: 0xe86a9a, skin: 0xb8774a, glove: 0x20242c, boot: 0xffcf1f, head: 'swimmer' },
  swimmer5: { suit: 0x9be564, leg: 0x9be564, skin: 0xe0a47c, glove: 0x20242c, boot: 0xff5a1f, head: 'swimmer' },
  pilot:    { suit: 0x33507d, leg: 0x33507d, skin: 0xc98a5e, glove: 0x20242c, boot: 0x20242c },
  crew:     { suit: 0x33507d, leg: 0x33507d, skin: 0xf0b48a, glove: 0x20242c, boot: 0x20242c },
  skipper:  { suit: 0xd8332a, leg: 0x2b3a55, skin: 0xf2b08c, glove: 0xf2b08c, boot: 0x222831, vest: 1 },
  deckhand: { suit: 0x1aa79c, leg: 0x3d4f7a, skin: 0x8d5a3a, glove: 0x8d5a3a, boot: 0x222831, vest: 1 },
  cook:     { suit: 0xfafafa, leg: 0x50586a, skin: 0xf6c6a2, glove: 0xf6c6a2, boot: 0x222831, vest: 1 },
  engineer: { suit: 0x7d56d6, leg: 0x7d56d6, skin: 0xb97a50, glove: 0xb97a50, boot: 0x222831, vest: 1 },
  bosun:    { suit: 0x2f9e52, leg: 0x2b3a55, skin: 0x7a4a2e, glove: 0x7a4a2e, boot: 0x222831, vest: 1 },
  cadet:    { suit: 0x3f7fe0, leg: 0x3f7fe0, skin: 0xf6c6a2, glove: 0xf6c6a2, boot: 0x222831, vest: 1 },
  stoker:   { suit: 0x9a6a3c, leg: 0x4a3b34, skin: 0xe0a37c, glove: 0x3b2a20, boot: 0x222831, vest: 1 },
  mate:     { suit: 0xe25fa0, leg: 0x3a4660, skin: 0xb97a50, glove: 0xb97a50, boot: 0x222831, vest: 1 },
  medic:    { suit: 0xbfe8ea, leg: 0xbfe8ea, skin: 0xf0b48a, glove: 0xf4f6f4, boot: 0x222831, vest: 1 },
  purser:   { suit: 0x23304f, leg: 0x23304f, skin: 0xe0a37c, glove: 0xe0a37c, boot: 0x222831, vest: 1 },
  oiler:    { suit: 0x5b6470, leg: 0x3b424c, skin: 0x8d5a3a, glove: 0x20242c, boot: 0x222831, vest: 1 },
  painter:  { suit: 0xf2e6c8, leg: 0xb8d8e8, skin: 0xf0b48a, glove: 0xf0b48a, boot: 0x222831, vest: 1 },
  welder:   { suit: 0xc97b2a, leg: 0x5a4632, skin: 0x7a4a2e, glove: 0xd9c08a, boot: 0x222831, vest: 1 },
  sparky:   { suit: 0xf0a020, leg: 0x2f4a6b, skin: 0xf0b48a, glove: 0xd9c08a, boot: 0x222831, vest: 1 },
  driller:  { suit: 0xb8352c, leg: 0xb8352c, skin: 0xc98a5e, glove: 0xd9c08a, boot: 0x222831, vest: 1 },
  roughneck:{ suit: 0x2c6fb0, leg: 0x2c6fb0, skin: 0x7a4a2e, glove: 0xd9c08a, boot: 0x222831, vest: 1 },
  derrick:  { suit: 0x3f8f7a, leg: 0x33413e, skin: 0xf6c6a2, glove: 0x20242c, boot: 0x222831, vest: 1 },
  tester:   { suit: 0xd0d6dc, leg: 0x55657a, skin: 0x8d5a3a, glove: 0x20242c, boot: 0x222831, vest: 1 },
  diver:    { suit: 0x20242c, leg: 0x20242c, skin: 0xe0a37c, glove: 0xff5a1f, boot: 0xffcf1f, vest: 1 },
  dog:      { suit: 0xb9733a, leg: 0xb9733a, skin: 0xb9733a, glove: 0xfff0dc, boot: 0xfff0dc, vest: 1 }
};
{ const civ = (suit, leg, skin, head, hair, boot = 0x222831) => ({ suit, leg, skin, glove: skin, boot, head, hair, hat: hair });
Object.assign(LOOK, {
  civ1: civ(0xd8563a, 0x33507d, 0xf0b48a, 'short', 0x3b2a20), civ2: civ(0x4a8fc7, 0x2b3a55, 0x8d5a3a, 'long', 0x20160f), civ3: civ(0xf2e6c8, 0x5a4632, 0xf6c6a2, 'cap', 0xb0533f), civ4: civ(0x5a9a6a, 0x3b424c, 0xb97a50, 'short', 0x1c140e),
  civ5: civ(0xe0b23b, 0x50586a, 0xe0a37c, 'long', 0xc98a3c), civ6: civ(0x7d56d6, 0x23304f, 0x7a4a2e, 'bosun', 0), civ7: civ(0x9aa3ad, 0x3a4660, 0xf0b48a, 'medic', 0), civ8: civ(0xe25fa0, 0x6b5a8a, 0xf6c6a2, 'mate', 0),
  civ9: civ(0x2f4a6b, 0x8a7a5c, 0xc98a5e, 'cap', 0x2f6a3a), civ10: civ(0xfafafa, 0x33413e, 0x8d5a3a, 'short', 0x6d7680), civ11: civ(0x3f8f7a, 0x20242c, 0xe0a37c, 'long', 0x7d4520), civ12: civ(0xc97b2a, 0x2b3a55, 0xf0b48a, 'deckhand', 0),
  police: { ...civ(0x1b2238, 0x1b2238, 0xe0a37c, 'police', 0x1b2238), band: 0xe8ff7a }, police2: { ...civ(0x1b2238, 0x1b2238, 0x7a4a2e, 'police', 0x1b2238), band: 0xe8ff7a }, para: { ...civ(0x2f7d5a, 0x2f7d5a, 0xf6c6a2, 'short', 0xc98a3c), band: 0xe8ff7a }, para2: { ...civ(0x2f7d5a, 0x2f7d5a, 0x8d5a3a, 'mate', 0), band: 0xe8ff7a }
}); }
{ const suit = (coat, hat) => ({ suit: coat, leg: coat, skin: 0xf0b48a, glove: 0x20242c, boot: 0x20242c, fire: 1, hat });
Object.assign(LOOK, {
  fire1: suit(0xd9a441, 0xffd21f), fire2: { ...suit(0xc98a35, 0xe0312b), skin: 0x8d5a3a }, fire3: { ...suit(0xb99a66, 0xf4f6f4), skin: 0xf6c6a2 }, fire4: { ...suit(0x8a7a5c, 0x3f7fe0), skin: 0xb97a50 },
  /* the crew of the second truck */ fire5: { ...suit(0x5d5a52, 0xff8a2a), skin: 0xb97a50 }, fire6: { ...suit(0x6b6252, 0x2f9e5a), skin: 0xf6c6a2 }, fire7: { ...suit(0x4f5560, 0xf4f6f4), skin: 0x8d5a3a }, fire8: { ...suit(0x74664e, 0x20242c), skin: 0xf0b48a },
  nan: { suit: 0xb58ad6, leg: 0x6b5a8a, skin: 0xf6c6a2, glove: 0xf6c6a2, boot: 0xe25fa0, head: 'medic' }, student: { suit: 0x2f9e52, leg: 0x33507d, skin: 0x7a4a2e, glove: 0x7a4a2e, boot: 0xf4f6f4, head: 'bosun' }, teacher: { suit: 0xe25fa0, leg: 0x3a4660, skin: 0xb97a50, glove: 0xb97a50, boot: 0x222831, head: 'mate' },
  plumber: { suit: 0x3f7fe0, leg: 0x3f7fe0, skin: 0x8d5a3a, glove: 0x8d5a3a, boot: 0x7d4520, head: 'deckhand' }, nurse: { suit: 0x7fd6cf, leg: 0x7fd6cf, skin: 0xe0a37c, glove: 0xe0a37c, boot: 0xffffff, head: 'mate' }, neighbour: { suit: 0xf2e6c8, leg: 0x5b6470, skin: 0xf0b48a, glove: 0xf0b48a, boot: 0x7d4520, head: 'purser' },
  gardener: { suit: 0x9a6a3c, leg: 0x2f6a3a, skin: 0xe0a37c, glove: 0xe0a37c, boot: 0x2f6a3a, head: 'stoker' }, baker: { suit: 0xfafafa, leg: 0x50586a, skin: 0xf0b48a, glove: 0xf0b48a, boot: 0x222831, head: 'cook' }
}); }
{ const suit = (band, skin) => ({ suit: 0xf1f3f4, leg: 0xf1f3f4, skin, glove: 0xc9d2d8, boot: 0xaab5bd, space: 2, band, head: 'short', hair: 0x3b2a20 }), crew = (c, leg, skin, head, hair) => ({ suit: c, leg, skin, glove: skin, boot: 0x4a5663, space: 1, head, hair, hat: hair });
Object.assign(LOOK, {
  walker1: suit(0xffc21f, 0xf0b48a), walker2: suit(0x3fa8f0, 0x8d5a3a), walker3: suit(0xff7fbf, 0xf6c6a2), walker4: suit(0x7fd04a, 0xb97a50), drifter: suit(0xff5a2a, 0xb97a50),
  astro1: crew(0xd8563a, 0x8a6f52, 0xf6c6a2, 'long', 0x7d4520), astro2: crew(0x3f8f7a, 0x33413e, 0x8d5a3a, 'short', 0x1c140e), astro3: crew(0xe0b23b, 0x50586a, 0xf0b48a, 'cap', 0x2f4a6b), astro4: crew(0x7d56d6, 0x3a3a52, 0x7a4a2e, 'bosun', 0), astro5: crew(0xe25fa0, 0x3a4660, 0xe0a37c, 'mate', 0), astro7: crew(0x4a7a3a, 0x2f3a2a, 0xe0a37c, 'cap', 0x8a2f22), astro6: crew(0x5b8fb0, 0x2b3a55, 0xb97a50, 'long', 0x20160f)
}); }
class Figure {
  constructor(d) {
    this.d = d; this.hemT = 0; const S = d.S, L = LOOK[d.look], fins = d.own && !L.fire && !L.space, fat = L.space === 2 ? 1.27 : 1, dry = d.dry, g = this.g = new T.Group(), dog = d.dog; this.bones = []; this.tilt = !dog && d.D.back ? (l => [d.D.sh[1] / l, d.D.back / l])(Math.hypot(d.D.sh[1], d.D.back)) : null; /* the trunk leans forward of the hips-to-shoulders line, so the shoulder joints sit behind the middle of the chest */
    const vest = CREW.test(d.look) && !dry && !dog; /* the crew's own survival vest */ const torso = this.torso = new T.Group(), head = this.head = new T.Group(); g.add(torso, head); torso.matrixAutoUpdate = head.matrixAutoUpdate = false;
    const add = (p, geo, col, o) => { const m = mesh(geo, col, o); p.add(m); return m; };
    const bone = (x, y, r, col, l, leg) => { const m = mesh(pill(r * fat * S, l), col); g.add(m); this.bones.push([m, d.p[x], d.p[y], leg]); return m; };
    const shade = (col, k) => new T.Color(col).multiplyScalar(k).getHex(), band = (m, r, h, col, y) => m.add(mesh(rod(r * fat * S, h * S, r * fat * S, 12), col, { at: [0, y * S, 0], line: false })); /* a ring round a limb: limbs spin freely about their length, so only round things can ride on them */
    const [ua, fa] = d.D.arm, [th, sh] = d.D.leg, nb = !!d.D.back /* the approved body; a body still on the old skeleton (fire, space) keeps the limbs it has always had */, RU = nb ? .07 : .078, RF = nb ? .058 : .068, RT = nb ? .09 : .1, RS = nb ? .074 : .085; /* limb radii: upper arm, forearm, thigh, shin */
    // A dog's legs are drawn from its flanks, not from the spine where the skeleton has them: each leg is the skeleton's own, made shorter and moved out and down to the flank. [root joint, how much shorter, out to the side, along the spine, down from it]
    const DL = dog ? { L: [[d.p.sL, .22 / .34, -.04, .01, .12], [d.p.hL, .22 / .36, -.05, .04, .13]], R: [[d.p.sR, .22 / .34, .04, .01, .12], [d.p.hR, .22 / .36, .05, .04, .13]] } : null;
    for (const s of ['L', 'R']) {
      if (dog) { const [F, B] = DL[s]; bone('s' + s, 'e' + s, .062, L.suit, ua * S * F[1], F); bone('e' + s, 'a' + s, .05, L.suit, fa * S * F[1], F); bone('h' + s, 'k' + s, .068, L.suit, th * S * B[1], B); bone('k' + s, 'f' + s, .052, L.suit, sh * S * B[1], B); }
      else { const up = bone('s' + s, 'e' + s, RU, L.suit, ua * S), fore = bone('e' + s, 'a' + s, RF, L.suit, fa * S), thigh = bone('h' + s, 'k' + s, RT, L.leg, th * S), shin = bone('k' + s, 'f' + s, RS, L.leg, sh * S); if (nb && !fins && !L.space) shin.children[0].geometry = shinInk(shin.geometry, sh * S, S);
        if (L.fire) { band(fore, RF + .006, .045, 0xe8ff7a, fa / 2 - .1); band(shin, RS + .007, nb ? .044 : .05, 0xe8ff7a, sh / 2 - (nb ? .133 : .13)); /* the trouser band ends on the top of the boot's cuff (its top edge is where it was): its lower 6 mm went down into the cuff's rim and came out ragged */ band(up, RU + .006, .045, 0xe8ff7a, 0); } /* reflective bands on a turnout coat and trousers */
        else if (L.space === 2) { band(up, RU + .006, .06, L.band, 0); band(fore, RF + .005, .03, 0xb9c4cc, .02); band(thigh, RT + .006, .06, L.band, -.04); band(shin, RS + .005, .03, 0xb9c4cc, .02); } /* a pressure suit: the colour of whoever is in it, and the rings of its joints */
        else if (d.own && !L.space) { band(up, RU + .007, .05, 0xdfe6ea, -.02); if (!CREW.test(d.look)) band(thigh, RT + .008, .035, 0xe0312b, -th / 2 + .12); if (fins) { const k = new T.Group(); add(k, ball(1, 18, 12), 0x3a4652, { line: false, at: [0, 0, -.062 * S], size: [.06 * S, .076 * S, .046 * S] }); add(k, ball(1, 18, 12), 0x20242c, { line: false, at: [0, 0, -.06 * S], size: [.073 * S, .09 * S, .042 * S] }); /* the shell and its dark edge, which is its outline: ink of its own came up through the cloth as loose arcs */ add(k, new T.SphereGeometry((RT + .005) * S, 18, 2, 0, Math.PI * 2, 1.41, .32), 0x20242c, { line: false }); g.add(k); (this.knees || (this.knees = [])).push([k, d.p['h' + s], d.p['k' + s], d.p['f' + s]]); if (CREW.test(d.look)) { const q = globalThis.Vest.loop(S, RT, s === 'L' ? -1 : 1); g.add(q); (this.loops || (this.loops = [])).push([q, d.p['h' + s], d.p['k' + s]]); } } } /* arm bands, the harness leg loops (the crew's are padded, with a buckle: js/vest.js), and a swimmer's knee pads: a pad over the kneecap and its strap round the back, both centred on the joint, so they ride any bend (see update) */
        else band(shin, RS + .008, .045, shade(L.leg, .72), sh / 2 - (L.space || !nb ? .07 : .135)); /* trouser hems: over the top of the boot's cuff */
      }
    }
    this.ends = ['aL', 'aR', 'fL', 'fR'].map((k, i) => { const foot = i > 1, m = new T.Group(); m.matrixAutoUpdate = false; g.add(m);
      const hd = !dog && !foot && nb ? hand1(m, d, L, S, i) : null; if (hd) (this.hands || (this.hands = []))[i] = hd; /* the one hand, on the approved body; whoever is still on the old skeleton (the fire mission) and a bystander built as scenery keep the ball */
      if (dog) add(m, ball(.07 * S), L.glove); else if (!foot) { if (!hd) { add(m, ball(.092 * S), L.glove, { size: [1, 1.08, .9] }); add(m, ball(.042 * S), L.glove, { at: [(i ? -1 : 1) * .068 * S, .03 * S, -.055 * S], line: false }); add(m, rod((RF + .015) * S, .06 * S, (RF + .015) * S, 12), L.fire ? L.suit : L.space === 2 ? L.band : d.own && !L.space ? 0x20242c : shade(L.suit, L.suit === 0xfafafa ? .82 : 1.22), { at: [0, .105 * S, 0], line: false }); } }
      else if (fins) { const fin = new T.Group(), boot = new T.Group(), fa = nb && globalThis.Fin ? Fin.make(S, L.boot) : null; /* fin A (js/fin.js) on the approved body, over boot 1, which stays on under it; the old skeleton keeps the old fin */ if (fa) { fin.add(fa); fin.userData.fa = fa; } else { add(fin, rbox(.15 * S, .1 * S, .2 * S, .045 * S), 0x20242c, { at: [0, 0, -.03 * S] }); add(fin, rbox(.23 * S, .035 * S, .34 * S, .016 * S), L.boot, { at: [0, -.03 * S, -.26 * S] }); }
        if (nb) boot1(boot, S, i === 2 ? -1 : 1, 0x20242c, false); else { add(boot, rbox(.15 * S, .13 * S, .28 * S, .055 * S), 0x20242c, { at: [0, 0, -.07 * S] }); add(boot, rbox(.165 * S, .04 * S, .3 * S, .015 * S), 0x4a5260, { at: [0, -.062 * S, -.07 * S], line: false }); add(boot, rod((RS + .013) * S, .05 * S, (RS + .013) * S, 12), shade(0x20242c, 1.45), { at: [0, .085 * S, .01 * S], line: false }); } /* the old skeleton (the fire mission) keeps the old boot until its own fitting: boot 1's shaft is narrower than the old shin */
        for (const q of [fin, boot]) { if (globalThis.Scenery && !q.userData.fa) Scenery.bake(q); q.userData.keep = true; m.add(q); } fin.visible = false; (this.fins || (this.fins = [])).push([fin, boot]); } /* fins are worn in the water only: out of it the boots are on (see update) */
      else if (L.space || !nb) { add(m, rbox(.15 * S, .13 * S, .28 * S, .055 * S), L.boot, { at: [0, 0, -.07 * S] }); add(m, rbox(.165 * S, .04 * S, .3 * S, .015 * S), L.fire ? 0x15181d : 0x4a5260, { at: [0, -.062 * S, -.07 * S], line: false }); add(m, rod((RS + .013) * S, .05 * S, (RS + .013) * S, 12), shade(L.boot, L.fire ? 1.6 : 1.45), { at: [0, .085 * S, .01 * S], line: false }); if (L.fire) add(m, rbox(.155 * S, .03 * S, .1 * S, .01 * S), 0xe8ff7a, { at: [0, .03 * S, -.175 * S], line: false }); } /* a suit's boot is its own look, and the old skeleton keeps the old boot: as they were */ else boot1(m, S, i === 2 ? -1 : 1, L.boot, !!L.fire);
      if (!dog && globalThis.Scenery) Scenery.bake(m);
      return [m, d.p[k], d.p[(foot ? 'k' : 'e') + k[1]], foot, dog ? DL[k[1]][foot ? 1 : 0] : null]; });
    const B = (w, h, dd, r, col, x, y, z, o) => add(torso, rbox(w * S, h * S, dd * S, r * S), col, { at: [x * S, y * S, z * S], ...o });
    if (dog) {
      add(torso, pill(.17 * S, .42 * S), L.suit, { at: [0, .28 * S, 0] }); if (!dry) { add(torso, rbox(.38 * S, .3 * S, .4 * S, .12 * S), 0xff6a1f, { at: [0, .36 * S, 0] }); B(.4, .06, .42, .02, 0xffffff, 0, .36, 0, { line: false }); } else B(.3, .05, .34, .02, 0xd8332a, 0, .5, -.02, { line: false });
      this.tail = add(torso, pill(.035 * S, .26 * S), L.suit, { at: [0, -.12 * S, .18 * S] });
    } else {
      B(.42, .36, .27, .12, L.suit, 0, .37, 0); B(.35, .3, .25, .11, L.leg, 0, .07, 0); if (!vest) B(.36, .06, .27, .025, 0x20242c, 0, .2, 0, { line: false }); add(torso, rod(.075 * S, .16 * S), L.skin, { at: [0, .57 * S, 0], line: false });
      if (L.fire) { // turnout coat, reflective bands, and the air set on the back
        B(.46, .1, .32, .04, L.suit, 0, .13, 0); for (const y of [.13, .33]) { B(.465, .055, .325, .02, 0xe8ff7a, 0, y, 0, { line: false }); } B(.05, .34, .3, .02, 0x20242c, .13, .4, 0, { line: false }); B(.05, .34, .3, .02, 0x20242c, -.13, .4, 0, { line: false }); add(torso, pill(.1 * S, .34 * S), 0xffd21f, { at: [0, .34 * S, .24 * S] }); B(.26, .06, .08, .02, 0x20242c, 0, .25, .16, { line: false });
      } else if (L.space === 2) { // the hard top of the suit, the box on the chest that runs it, and the pack that keeps them alive
        B(.5, .4, .34, .13, L.suit, 0, .36, 0); B(.42, .12, .3, .05, 0xb9c4cc, 0, .1, 0, { line: false }); B(.42, .5, .2, .06, L.suit, 0, .36, .24); B(.3, .1, .03, .012, L.band, 0, .5, .345, { line: false }); B(.36, .06, .03, .012, 0x9aa6af, 0, .2, .345, { line: false }); B(.2, .13, .08, .02, 0x3a4652, 0, .3, -.18, { line: false }); for (const x of [-.055, 0, .055]) B(.03, .03, .02, .006, x ? 0xdfe6ea : 0xff6a3a, x, .32, -.225, { line: false }); add(torso, new T.TorusGeometry(.17 * S, .03 * S, 6, 18), 0xb9c4cc, { at: [0, .6 * S, 0], rot: [Math.PI / 2, 0, 0], line: false });
      } else if (dry) { B(.44, .05, .285, .02, L.leg, 0, .24, 0, { line: false }); /* a shirt: collar, buttons and a pocket */
        for (const s of [-1, 1]) B(.11, .05, .07, .018, shade(L.suit, L.suit === 0xfafafa ? .85 : 1.25), s * .075, .545, -.105, { line: false, rot: [0, 0, s * -.45] }); for (const y of [.31, .39, .47]) add(torso, ball(.017 * S, 8, 6), shade(L.suit, .6), { at: [0, y * S, -.137 * S], line: false }); B(.1, .09, .016, .006, shade(L.suit, .86), .115, .43, -.134, { line: false }); { const k = !L.space && globalThis.Jacket.of(d); if (k) globalThis.Jacket.on(k, torso, S); } /* the few ashore who had a jacket to hand */ }
      else if (L.vest) { const k = globalThis.Jacket.of(d); if (k) globalThis.Jacket.on(k, torso, S); } /* a ship's passenger jacket (js/jacket.js) */
      else if (vest) { globalThis.Vest.on(torso, S); add(torso, new T.TorusGeometry(.035 * S, .012 * S, 6, 12), 0xdfe6ea, { at: [0, .42 * S, -.16 * S], line: false }); B(.08, .112, .05, .0245, 0x20242c, -.125, .46, -.155, { line: false }); add(torso, pill(.008 * S, .09 * S), 0x20242c, { at: [-.15 * S, .56 * S, -.15 * S], line: false }); add(torso, ball(.016 * S, 8, 6), new T.MeshBasicMaterial({ color: 0xff4a3a }), { at: [-.105 * S, .5 * S, -.185 * S], line: false }); } /* the crew's survival vest with its belt and pack (js/vest.js), the chest ring the winch hook takes, and the radio */
      else { for (const s of [-1, 1]) B(.055, .42, .3, .02, 0xe0312b, s * .12, .36, 0, { line: false }); B(.44, .06, .3, .025, 0xe0312b, 0, .27, 0, { line: false }); add(torso, new T.TorusGeometry(.035 * S, .012 * S, 6, 12), 0xdfe6ea, { at: [0, .42 * S, -.16 * S], line: false });
        B(.085, .11, .055, .018, 0x20242c, -.125, .46, -.155, { line: false }); add(torso, pill(.008 * S, .09 * S), 0x20242c, { at: [-.15 * S, .56 * S, -.15 * S], line: false }); add(torso, ball(.016 * S, 8, 6), new T.MeshBasicMaterial({ color: 0xff4a3a }), { at: [-.105 * S, .5 * S, -.185 * S], line: false }); /* radio */
        B(.11, .1, .05, .015, 0xe0312b, .12, .14, -.14, { line: false }); B(.3, .16, .05, .02, 0x20242c, 0, .1, .15, { line: false }); } /* a pouch at the hip and a pack on the back of the belt */
    }
    if (!dog && !vest) B(.075, .055, .02, .008, 0xc9ced6, 0, .2, -.137, { line: false }); /* belt buckle */
    if (d.own && d.own.strops !== undefined) { // what a swimmer carries is on them to see: two spare strops hung from the belt at the back, side by side, where neither arm nor thigh swings, the flare pistol in its holster at the right
      this.spare = [-.06, .06].map(x => { const q = new T.Group(), m = globalThis.Strop.make('belt', S); m.rotation.y = Math.PI / 2; q.add(m); q.position.set(x * S, .165 * S, .192 * S); torso.add(q); return q; });
      B(.045, .13, .11, .015, 0x20242c, .232, .1, 0, { line: false }); this.pistol = add(torso, rbox(.034 * S, .05 * S, .15 * S, .01 * S), 0xff6a1f, { at: [.24 * S, .185 * S, -.015 * S], line: false });
      B(.034, .13, .026, .008, 0x20242c, -.1, .43, -.165, { line: false }); B(.03, .055, .03, .008, 0xf2c230, -.1, .52, -.165, { line: false }); /* a rescue knife, handle down on the chest strap: it cuts line and netting, and its butt breaks glass */
      if (d.axe) { B(.03, .32, .034, .012, 0x8a5a2b, .255, -.02, .1, { line: false }); B(.034, .09, .11, .008, 0xd6332a, .255, .12, .13, { line: false }); B(.03, .09, .02, .004, 0xc9ced3, .255, .12, .19, { line: false }); } /* the aircraft's crash axe, in a loop behind the right hip, head up: for roofs */
      this.inHand = mesh(rbox(.034 * S, .05 * S, .15 * S, .01 * S), 0xff6a1f, { line: false }); this.inHand.visible = false; g.add(this.inHand); for (const m of [...this.spare, this.pistol]) m.userData.keep = true; }
    this.face(head, L, S, add);
    // the parts that never move against each other become one mesh each, so that the detail costs nothing to draw
    for (const m of [...this.eyes, this.mouth, ...(this.brows || []), this.tail, ...(this.ears || [])]) if (m) m.userData.keep = true; if (globalThis.Scenery) { Scenery.bake(torso); Scenery.bake(head); }
    g.traverse(m => { m.frustumCulled = false; });
  }
  face(h, L, S, add) {
    const d = this.d, k = L.head || d.look, R = d.dog ? .19 : .235, A = (geo, col, x, y, z, o = {}) => add(h, geo, col, { ...o, at: [x * S, y * S, z * S] });
    A(ball(R * S), L.skin, 0, 0, 0, { size: d.dog ? [1, .95, 1] : [1, 1.04, .96] }); if (d.hurt) { A(rod(.243 * S, .075 * S, .243 * S, 14), 0xf4f2ea, 0, .075, 0, { size: [1, 1, .97], line: false }); A(ball(.04 * S), 0xc2332b, .15, .08, .17, { size: [1, 1, .5], line: false }); } /* a dressing round the head, and it has bled through */
    if (d.dog) {
      A(rbox(.17 * S, .13 * S, .2 * S, .06 * S), 0xfff0dc, 0, -.06, -.2); A(ball(.045 * S), 0x20242c, 0, -.01, -.31, { line: false });
      this.ears = [-1, 1].map(s => A(rbox(.05 * S, .22 * S, .13 * S, .024 * S), 0x7d4520, s * .19, .02, .02, { rot: [0, 0, s * .25] })); A(rbox(.07 * S, .1 * S, .02 * S, .009 * S), 0xff7d8a, 0, -.15, -.27, { line: false });
    }
    const helmet = k === 'swimmer' || k === 'pilot' || k === 'crew';
    this.eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .085 * S, .03 * S, -(d.dog ? .165 : .195) * S); h.add(e); const w = mesh(ball(.056 * S, 12, 10), eyeW, { line: false }); w.receiveShadow = false; e.add(w); const p = mesh(ball(.03 * S, 10, 8), black, { line: false, at: [0, 0, -.036 * S] }); e.add(p); e.pupil = p; p.add(mesh(ball(.0095 * S, 6, 5), eyeW, { line: false, cast: false, at: [.011 * S, .012 * S, -.024 * S] })); return e; });
    if (!d.dog) {
      A(ball(.036 * S), L.skin, 0, -.03, -.235, { line: false }); if (!L.fire && !helmet && (L.space !== 2 || d.nohat)) for (const s of [-1, 1]) A(ball(.058 * S, 10, 8), L.skin, s * .228, -.012, .015, { size: [.55, 1, .8] });
      this.brows = [-1, 1].map(s => A(pill(.014 * S, .055 * S), k === 'skipper' ? 0xf4f4f0 : 0x3b2a20, s * .088, .125, helmet ? -.185 : -.2, { line: false, rot: [0, 0, 1.57 + s * .25] }));
      this.mouth = A(ball(.05 * S, 12, 8), black, 0, -.115, -.195, { line: false, size: [1, .7, .5] });
    }
    if (L.fire) { // brimmed helmet, face mask and its hose
      A(new T.SphereGeometry(.28 * S, 20, 12, 0, Math.PI * 2, 0, 1.6), toon(L.hat, { side: T.DoubleSide }), 0, .07, .03); A(rod(.34 * S, .03 * S, .37 * S, 22), L.hat, 0, .09, .05, { size: [1, 1, 1.12] }); A(rbox(.06 * S, .07 * S, .5 * S, .02 * S), L.hat, 0, .34, .04, { line: false }); A(rbox(.15 * S, .15 * S, .04 * S, .015 * S), 0xfff3cf, 0, .2, -.27, { line: false, rot: [-.25, 0, 0] });
      const m = A(rbox(.36 * S, .24 * S, .1 * S, .05 * S), new T.MeshToonMaterial({ color: 0x9fe6ff, transparent: true, opacity: .3, gradientMap: steps }), 0, .0, -.215, { line: false }); m.castShadow = false; A(rbox(.16 * S, .13 * S, .13 * S, .05 * S), 0x20242c, 0, -.14, -.22, { line: false });
    } else if (L.space === 2 && d.nohat) { // the soft cap worn under it, with the headset
      A(new T.SphereGeometry(.255 * S, 16, 10, 0, Math.PI * 2, 0, 1.8), toon(0xf4f6f4, { side: T.DoubleSide }), 0, .02, .035, { rot: [.5, 0, 0] }); A(rbox(.05 * S, .3 * S, .06 * S, .02 * S), 0x3a4652, 0, .2, .06, { line: false, rot: [.5, 0, 0] }); for (const s of [-1, 1]) A(rod(.075 * S, .05 * S, .075 * S, 10), 0x3a4652, s * .245, -.02, .02, { line: false, rot: [0, 0, 1.57] }); A(rod(.009 * S, .16 * S, .009 * S, 5), 0x3a4652, .17, -.11, -.16, { line: false, rot: [1.2, 0, .5] });
    } else if (L.space === 2) { // a big round helmet, open at the front behind a gold visor, with a lamp each side
      A(new T.SphereGeometry(.32 * S, 20, 14, 0, Math.PI * 2, 0, 2.3), toon(L.suit, { side: T.DoubleSide }), 0, .02, .04, { rot: [1.3, 0, 0] }); const m = A(new T.SphereGeometry(.3 * S, 18, 10, Math.PI * .5 - 1.15, 2.3, .85, 1.35), new T.MeshToonMaterial({ color: 0xffd98a, transparent: true, opacity: .3, gradientMap: steps, side: T.DoubleSide, depthWrite: false }), 0, .02, .0, { line: false, rot: [0, Math.PI, 0] }); m.castShadow = false;
      for (const s of [-1, 1]) { A(rbox(.08 * S, .09 * S, .13 * S, .02 * S), 0x3a4652, s * .31, .12, -.02, { line: false }); A(rod(.03 * S, .02 * S, .03 * S, 10), new T.MeshBasicMaterial({ color: 0xfff6d8 }), s * .31, .12, -.092, { line: false, rot: [1.57, 0, 0] }); }
    } else if (helmet) {
      // the shell of an aircrew helmet: one surface that sweeps down over each ear and swells there over the ear cup inside it, with one edge roll round the whole edge (brow, down in front of the ear, under it, up to the nape); the chin strap comes out from under it
      const stripe = k === 'swimmer' ? 0xe0312b : 0xff6a1f, W = 0xf4f6f4, INK = 0x20242c;
      A(helm(.282 * S, .5, .5, 1.2, 2.3, .11, .42), toon(W, { side: T.DoubleSide }), 0, .035, .03, { rot: [.42, 0, 0] });
      A(helm(.282 * S, .5, .5, 1.2, 2.3, .11, .42, .014 * S), INK, 0, .035, .03, { line: false, rot: [.42, 0, 0] });
      A(new T.TorusGeometry(.284 * S, .01 * S, 6, 18, 2.2), stripe, 0, .035, .03, { line: false, rot: [0, 1.5708, .47], size: [1, 1, 3.5] });
      for (const s of [-1, 0, 1]) A(rbox(.018 * S, .02 * S, .07 * S, .006 * S), INK, s * .096, s ? .28 : .299, -.076, { line: false, rot: [-.38, 0, s * -.33] });
      A(rod(.035 * S, .03 * S, .035 * S, 10), INK, 0, -.023, .309, { line: false, rot: [1.776, 0, 0] });
      A(rbox(.12 * S, .05 * S, .012 * S, .005 * S), 0xdfe6ea, 0, .12, .3, { line: false, rot: [-.305, 0, 0] });
      A(new T.TorusGeometry(.243 * S, .011 * S, 6, 18, Math.PI), INK, 0, -.012, -.02, { line: false, rot: [0, 0, Math.PI] });
      A(rbox(.09 * S, .035 * S, .07 * S, .015 * S), INK, 0, -.252, -.03, { line: false });
      A(rbox(.03 * S, .04 * S, .018 * S, .006 * S), 0x8a94a0, .154, -.2, -.02, { line: false, rot: [0, 0, .69] });
      if (k === 'swimmer') { const gl = A(mask(S, 2), new T.MeshToonMaterial({ color: 0xe4f7ff, transparent: true, opacity: .2, gradientMap: steps, side: T.DoubleSide }), 0, 0, 0, { line: false }); gl.castShadow = false; A(mask(S, 0), INK, 0, 0, 0, { line: false }); A(mask(S, 1), toon(0x30363f, { side: T.DoubleSide }), 0, 0, 0, { line: false }); A(mask(S, 3), toon(0x30363f, { side: T.BackSide }), 0, 0, 0, { line: false }); A(mask(S, 3), L.skin, 0, 0, 0, { line: false }); // a single-lens goggle (reference: Draeger single-lens goggle) - one pane curved round the face, a thick frame, a soft skirt back to the face
        A(new T.TorusGeometry(.304 * S, .008 * S, 6, 28, Math.PI + 1.4), INK, 0, .035, .03, { line: false, rot: [1.5708, 0, -.7], size: [1, 1, 2.2] }); for (const s of [-1, 1]) { A(rbox(.016 * S, .035 * S, 0.098 * S, .006 * S), INK, s * 0.196, .035, -0.188, { line: false, rot: [0, s * 1.03, 0] }); A(rbox(.02 * S, .046 * S, .03 * S, .006 * S), 0x3a4652, s * 0.159, .035, -0.210, { line: false, rot: [0, -s * 0.84, 0] }); } /* the strap leaves a buckle on each swept-back side of the frame: nothing of it behind the glass */ A(rbox(.05 * S, .05 * S, .02 * S, .006 * S), 0x8a94a0, 0, .035, .338, { line: false }); for (const s of [-1, 1]) A(rbox(.034 * S, .046 * S, .02 * S, .006 * S), 0x8a94a0, s * .249, .035, .204, { line: false, rot: [0, s * .96, 0] }); // the goggle strap runs round the outside of the shell, held by a keeper at the back and a clip each side behind the ear
        A(rbox(0.01 * S, 0.088 * S, 0.09 * S, 0.004 * S), 0x3a4652, -0.319, 0.05, -0.01, { line: false }); A(rbox(0.068 * S, 0.022 * S, 0.09 * S, 0.006 * S), 0x3a4652, -0.29, 0.085, -0.01, { line: false }); A(rod(0.031 * S, 0.014 * S, 0.031 * S, 12), 0x3a4652, -0.327, -0.012, -0.04, { line: false, rot: [1.5708, 0, 0] }); A(rod(0.031 * S, 0.014 * S, 0.031 * S, 12), 0x3a4652, -0.327, -0.012, 0.02, { line: false, rot: [1.5708, 0, 0] }); A(rod(0.025 * S, 0.13 * S, 0.025 * S, 12), 0xffd21f, -0.327, -0.012, -0.02, { line: false, rot: [1.5708, 0, 0] }); A(rod(0.0265 * S, 0.01 * S, 0.0265 * S, 12), INK, -0.327, -0.012, -0.068, { line: false, rot: [1.5708, 0, 0] }); A(rod(0.0265 * S, 0.01 * S, 0.0265 * S, 12), INK, -0.327, -0.012, 0.038, { line: false, rot: [1.5708, 0, 0] }); A(rod(0.035 * S, 0.06 * S, 0.035 * S, 12), INK, -0.327, -0.012, -0.115, { line: false, rot: [1.5708, 0, 0] }); A(rod(0.028 * S, 0.008 * S, 0.028 * S, 12), new T.MeshBasicMaterial({ color: 0xeef4ff }), -0.327, -0.012, -0.146, { line: false, rot: [1.5708, 0, 0] }); A(rbox(0.014 * S, 0.008 * S, 0.022 * S, 0.003 * S), new T.MeshBasicMaterial({ color: 0xfff2c0 }), -0.327, -0.039, -0.07, { line: false }); A(ball(0.009 * S), new T.MeshBasicMaterial({ color: 0xff3020 }), -0.327, -0.012, 0.047, { line: false }); h.userData.lamp = new T.Vector3(-0.327 * S, -0.012 * S, -0.152 * S); /* the bracket bridges the goggle strap: a foot on the shell above it, the plate down over it, two clamps round the body, which lies against the shell just under the strap */ } // a helmet torch (reference: Adalit L-30) in a bracket on the wearer's left side of the shell, lying fore-and-aft and level: yellow body with black grip bands, wide black head, step light under it, red LED at the tail: the night beam leaves from its lens (js/main.js)
      else A(pill(.012 * S, .16 * S), INK, .13, -.13, -.22, { rot: [0, 0, 1.2], line: false });
    } else if (k === 'skipper') {
      A(rbox(.34 * S, .2 * S, .16 * S, .07 * S), 0xf4f4f0, 0, -.17, -.12); A(rod(.24 * S, .12 * S, .29 * S, 18), 0xf4f6f4, 0, .24, .02); A(rod(.245 * S, .06 * S, .245 * S, 18), 0x22305a, 0, .165, .02, { line: false }); A(rbox(.3 * S, .03 * S, .16 * S, .013 * S), 0x1b2238, 0, .15, -.24, { rot: [.25, 0, 0] });
      this.mouth.position.set(0, -.12 * S, -.215 * S);
    } else if (k === 'deckhand') { A(new T.SphereGeometry(.255 * S, 18, 10, 0, 6.3, 0, 1.5), 0x2b3a55, 0, .06, .02, { rot: [.2, 0, 0] }); A(new T.TorusGeometry(.235 * S, .035 * S, 8, 20), 0x3d4f7a, 0, .09, .02, { rot: [1.75, 0, 0] }); }
    else if (k === 'bosun') { for (let i = 0; i < 5; i++) A(ball(.1 * S), 0x2a1c14, Math.sin(i * 1.257) * .15, .19, .04 + Math.cos(i * 1.257) * .13, { line: false }); A(ball(.2 * S), 0x2a1c14, 0, .13, .06); A(new T.TorusGeometry(.225 * S, .03 * S, 8, 20), 0xffd21f, 0, .1, .01, { rot: [1.75, 0, 0], line: false }); }
    else if (k === 'cadet') { A(rod(.25 * S, .09 * S, .22 * S, 18), 0xffffff, 0, .19, .02); A(ball(.1 * S), 0xe0872f, 0, .02, .24); for (const s of [-1, 1]) A(ball(.085 * S), 0xe0872f, s * .2, .02, .08, { line: false }); }
    else if (k === 'stoker') { A(rbox(.36 * S, .16 * S, .18 * S, .07 * S), 0x6b3f22, 0, -.17, -.1); A(new T.SphereGeometry(.25 * S, 18, 10, 0, 6.3, 0, 1.4), 0x6d7680, 0, .07, .02); A(rbox(.26 * S, .03 * S, .16 * S, .013 * S), 0x59636e, 0, .13, -.22, { rot: [.2, 0, 0] }); }
    else if (k === 'mate') { A(ball(.245 * S), 0x3a2418, 0, .07, .05, { size: [1.04, .92, 1] }); A(ball(.12 * S), 0x3a2418, 0, .3, .1); }
    else if (k === 'medic') { A(ball(.245 * S), 0xd9d3c4, 0, .07, .05, { size: [1.03, .9, 1] }); for (const s of [-1, 1]) A(new T.TorusGeometry(.0755 * S, .0055 * S, 6, 20), 0x20242c, s * .085, .03, -.222, { line: false }); /* thin wire rims, clear of the eye all round: thick ones close to it read as black holes (owner, 1 Jan) */ }
    else if (k === 'cook') { A(rod(.2 * S, .14 * S, .22 * S, 18), 0xffffff, 0, .25, .03); A(ball(.25 * S), 0xffffff, 0, .36, .03, { size: [1, .5, 1] }); for (const s of [-1, 1]) A(ball(.07 * S), 0x3b2a20, s * .22, -.02, .06, { line: false }); }
    else if (k === 'short') A(new T.SphereGeometry(.25 * S, 18, 10, 0, 6.3, 0, 1.35), L.hair, 0, .05, .03, { rot: [.25, 0, 0] });
    else if (k === 'long') { A(ball(.25 * S), L.hair, 0, .06, .06, { size: [1.04, .95, 1] }); A(rbox(.4 * S, .34 * S, .14 * S, .06 * S), L.hair, 0, -.14, .17); }
    else if (k === 'cap') { A(new T.SphereGeometry(.255 * S, 18, 10, 0, 6.3, 0, 1.3), L.hat, 0, .07, .02, { rot: [.15, 0, 0] }); A(rbox(.3 * S, .03 * S, .2 * S, .013 * S), L.hat, 0, .13, -.27, { rot: [.15, 0, 0] }); }
    else if (k === 'police') { A(rod(.27 * S, .1 * S, .25 * S, 18), 0x1b2238, 0, .22, .02); A(rod(.252 * S, .05 * S, .252 * S, 18), 0xf4f6f4, 0, .16, .02, { line: false }); A(rbox(.3 * S, .03 * S, .16 * S, .013 * S), 0x10131c, 0, .14, -.24, { rot: [.25, 0, 0] }); A(rbox(.07 * S, .06 * S, .02 * S, .008 * S), 0xffd21f, 0, .23, -.25, { line: false }); }
    else if (k === 'engineer') { A(new T.SphereGeometry(.27 * S, 18, 10, 0, 6.3, 0, 1.45), 0xffd21f, 0, .07, .02); A(rod(.3 * S, .035 * S, .3 * S, 20), 0xffd21f, 0, .1, -.03); A(rbox(.2 * S, .06 * S, .06 * S, .025 * S), 0x3b2a20, 0, -.075, -.23, { line: false }); }
  }
}
globalThis.FigureWas = d => { LITE = { 12: 0, 9: 1, 6: 2 }[rod(1, 1, 1, 12).parameters.radialSegments] || 0; const f = new Figure(d); Object.setPrototypeOf(f, Art.Figure.prototype); return f; }; globalThis.FigureWas.LOOK = LOOK;
})();
