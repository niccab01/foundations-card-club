'use strict';
// ============ Time Spiral tower 2F (Planar Chaos) and Urza's tower 1F (Urza's Saga) ============

// ---------- theme decks and their duelists ----------
Object.assign(DECK_INFO, {
  endless: { col: 'W', cols: ['W', 'R'], name: 'ENDLESS MARCH', theme: 'Vanishing creatures you rescue and replay', kind: 'theme deck', set: 'PLANAR CHAOS' },
  ixidor: { col: 'U', cols: ['U'], name: "IXIDOR'S LEGACY", theme: 'Morph tricks and illusions', kind: 'theme deck', set: 'PLANAR CHAOS' },
  rituals: { col: 'G', cols: ['G', 'W', 'B'], name: 'RITUALS OF REBIRTH', theme: 'Bringing heroes back from the graveyard', kind: 'theme deck', set: 'PLANAR CHAOS' },
  unraveling: { col: 'B', cols: ['B', 'R'], name: 'UNRAVELING MIND', theme: 'Madness: discarding as a weapon', kind: 'theme deck', set: 'PLANAR CHAOS' },
  sleeper: { col: 'W', cols: ['W'], name: 'SLEEPER', theme: 'Enchantments that wake up as creatures', kind: 'theme deck', set: "URZA'S SAGA" },
  delivery: { col: 'R', cols: ['R', 'G'], name: 'SPECIAL DELIVERY', theme: 'Big creatures, delivered fast', kind: 'theme deck', set: "URZA'S SAGA" },
  plague: { col: 'B', cols: ['W', 'B'], name: 'THE PLAGUE', theme: 'Pestilence sweeps the board', kind: 'theme deck', set: "URZA'S SAGA" },
  tombstone: { col: 'U', cols: ['U', 'B'], name: 'TOMBSTONE', theme: 'Cycling and reanimation', kind: 'theme deck', set: "URZA'S SAGA" },
});
const DECK_ORDER3 = ['endless', 'ixidor', 'rituals', 'unraveling'];
const DECK_ORDER4 = ['sleeper', 'delivery', 'plague', 'tombstone'];
const NPCS3 = [
  { deck: 'endless', name: 'KAELA', hi: 'My soldiers vanish... and then they come right back. The march never ends!' },
  { deck: 'ixidor', name: 'MIRAGE', hi: 'That face-down creature? It could be anything. Care to guess?' },
  { deck: 'rituals', name: 'OSSIA', hi: 'Death is only a doorway. My heroes keep walking back through it.' },
  { deck: 'unraveling', name: 'RIX', hi: 'Discard? DISCARD? Ha! Every card I throw away comes back angrier!' },
];
const NPCS4 = [
  { deck: 'sleeper', name: 'SERAPHINE', hi: 'My enchantments are only sleeping. Cast a creature and see what wakes.' },
  { deck: 'delivery', name: 'BRAWN', hi: 'Special delivery! One very large creature, coming right up.' },
  { deck: 'plague', name: 'MORTIS', hi: 'Pestilence spares no one. Not even me. That is the point.' },
  { deck: 'tombstone', name: 'GRAVES', hi: 'Cycle, discard, dig them back up. A graveyard is just a second library.' },
];
const ALL_NPCS = () => NPCS.concat(NPCS2, NPCS3, NPCS4, typeof NPCS5 !== 'undefined' ? NPCS5 : [], typeof NPCS6 !== 'undefined' ? NPCS6 : [], typeof NPCS7 !== 'undefined' ? NPCS7 : [], typeof NPCS8 !== 'undefined' ? NPCS8 : [], typeof NPCS9 !== 'undefined' ? NPCS9 : []);

// ---------- sprites and portraits for the new people ----------
Object.assign(HEADS2, { KAELA: HEADS2.BLAZE, MIRAGE: HEADS2.CHRONO, OSSIA: HEADS2.NOX_LONG, RIX: HEADS2.BLAZE, SERAPHINE: HEADS2.CELESTE, BRAWN: HEADS2.player, MORTIS: HEADS2.NOX_LONG, GRAVES: HEADS2.MARIN, CURATOR: HEADS2.ARCHIVIST, GATEKEEPER: HEADS2.WARDEN, SCHOLAR: HEADS2.ARCHIVIST });
Object.assign(CHAR, {
  KAELA: { body: 'armor', h: '#d85020', s: '#f8c8a0', c: '#e8e0d0', p: '#7a3020', a: '#f8f0e0', A: '#d83030', o: '#3a2018' },
  MIRAGE: { body: 'cape', h: '#38b8c8', s: '#f0d0b0', c: '#2858a8', p: '#182858', a: '#88d8f8', A: '#58a0f0', y: '#c8e8f8', e: '#c8f8ff', o: '#102040' },
  OSSIA: { body: 'robe', h: '#305828', s: '#ecd4b4', c: '#e8e4d8', p: '#3a3028', a: '#58a048', A: '#202028', o: '#2a2018' },
  RIX: { body: 'shirt', h: '#7a2890', s: '#ecc8b0', c: '#c83838', p: '#281828', a: '#f8f8f8', o: '#201018' },
  SERAPHINE: { body: 'dress', h: '#f0e8c0', s: '#f8dcc0', c: '#f8f8f0', p: '#d0b878', a: '#f8f8f8', A: '#58a0f0', y: '#f0d060', o: '#c8a860' },
  BRAWN: { body: 'shirt', h: '#a05020', s: '#e8b088', c: '#589840', p: '#6a3a18', a: '#e84828', o: '#3a2010' },
  MORTIS: { body: 'cape', h: '#282030', s: '#e8e0d8', c: '#585060', p: '#201820', a: '#e8e0c0', A: '#c8b890', o: '#181018' },
  GRAVES: { glasses: true, body: 'dress', h: '#8890a0', s: '#f0d8c0', c: '#2c3858', p: '#181c30', a: '#a8b0c8', e: '#e8f8ff', o: '#181c30' },
  CURATOR: { glasses: true, body: 'dress', h: '#e05890', s: '#f8d8b8', c: '#2a6058', p: '#183830', a: '#f0a8d8', e: '#e8f8ff', o: '#183830' },
  GATEKEEPER: { body: 'robe', h: '#c8d0e0', s: '#f0c8a0', c: '#284a8a', p: '#18305a', a: '#4870c0', y: '#d0a848', o: '#18305a' },
  SCHOLAR: { glasses: true, body: 'dress', h: '#503828', s: '#f0c8a0', c: '#8a3028', p: '#3a1810', a: '#d0a848', e: '#e8f8ff', o: '#3a1810' },
});
Object.assign(PORTRAITS, {
  KAELA: { hair: 'spiky', h: '#d85020', s: '#f8c8a0', eye: '#7a2810', c: '#e8e0d0', clothes: 'armor', head: 'band', a: '#f8f0e0', A: '#d83030', bg: 'endless', eyes: 'girl', mouth: 'grin', brow: 'bold' },
  MIRAGE: { hair: 'swept', h: '#38b8c8', s: '#f0d0b0', eye: '#2858a8', c: '#2858a8', clothes: 'cape', head: 'goggles', a: '#88d8f8', bg: 'ixidor', eyes: 'sharp', mouth: 'smirk' },
  OSSIA: { hair: 'long', h: '#305828', s: '#ecd4b4', eye: '#3a7838', c: '#e8e4d8', clothes: 'robe', head: 'leaf', a: '#58a048', bg: 'rituals', eyes: 'girl', mouth: 'smile' },
  RIX: { hair: 'spiky', h: '#7a2890', s: '#ecc8b0', eye: '#c82830', c: '#c83838', clothes: 'jacket', a: '#f8f8f8', A: '#7a2890', bg: 'unraveling', eyes: 'sharp', mouth: 'open', brow: 'angry' },
  SERAPHINE: { hair: 'long', h: '#f0e8c0', s: '#f8dcc0', eye: '#3878c8', c: '#f8f8f0', clothes: 'robe', head: 'circlet', a: '#f0d060', bg: 'sleeper', eyes: 'girl', mouth: 'smile' },
  BRAWN: { hair: 'short', h: '#a05020', s: '#e8b088', eye: '#4a2810', c: '#589840', clothes: 'vest', a: '#f8f0d0', bg: 'delivery', eyes: 'boy', mouth: 'grin', brow: 'bold', freckles: true },
  MORTIS: { hair: 'long', h: '#282030', s: '#e8e0d8', eye: '#585060', c: '#585060', clothes: 'cape', a: '#e8e0c0', bg: 'plague', eyes: 'sharp', mouth: 'neutral' },
  GRAVES: { hair: 'bob', h: '#8890a0', s: '#f0d8c0', eye: '#283858', c: '#2c3858', clothes: 'collar', head: 'glasses', a: '#e8f0ff', bg: 'tombstone', eyes: 'boy', mouth: 'smirk' },
});
Object.assign(PBG, { endless: ['#e8b048', '#d85838'], ixidor: ['#2858a8', '#58a0d8'], rituals: ['#3a6a38', '#8ab868'], unraveling: ['#5a1838', '#c83838'], sleeper: ['#d8d0b0', '#f8f0d8'], delivery: ['#c85828', '#58a040'], plague: ['#403848', '#8a8070'], tombstone: ['#283050', '#506088'] });

// ---------- 1F hall: the stairs to 2F are open now ----------
TSP_HALL.map = ['#1#2#3##^^^^##4#5#6#', '........^^^^........', '........^EE^........', '....................', '....................', '..b..............b..', 'D........OO........D', '.........OO.........', '....................', '..b..............b..', '....................', '.........DD.........'];
TSP_HALL.doors = TSP_HALL.doors.concat([{ cell: [9, 2], to: 'plc_hall', px: 9, py: 10, dir: 'up' }, { cell: [10, 2], to: 'plc_hall', px: 10, py: 10, dir: 'up' }]);
TSP_HALL.people = [];
TSP_HALL.drawBg = () => drawTspHallOpenBg();
TSP_HALL.welcome = () => ['The MAIN HALL. Tapestries on the walls tell the story of the time rifts. Stand below one and press A to read it.', 'The grand staircase is open: 2F, PLANAR CHAOS, is up the stairs.'];
delete TSP_HALL.interact.X;
TSP_HALL.interact['^'] = () => ['The grand staircase. Walk up the middle to reach 2F, PLANAR CHAOS.'];
TSP_ENTRANCE.interact.G = () => ['TOWER GUIDE', '1F  TIME SPIRAL - OPEN. Main Hall straight ahead, Duels to the west, Library to the east.', '2F  PLANAR CHAOS - OPEN! Take the stairs in the Main Hall.', '3F  FUTURE SIGHT - UNDER CONSTRUCTION.'];
TSP_ENTRANCE.people[0].talk = () => (NPCS2.concat(NPCS3).every(n => SAVE.beaten[n.deck])) ? ['You have beaten every duelist on 1F and 2F! 3F, FUTURE SIGHT, opens when construction is done.'] : ['Welcome to the Time Spiral Tower! Each floor holds one set of the Time Spiral block.', '1F, TIME SPIRAL, and 2F, PLANAR CHAOS, are open. 3F is still being built.', 'Each floor has duelists to the west of its hall and a Library to the east, with booster packs and a deck desk.'];

// ---------- 2F books (in-game summaries, written for this game) ----------
const PLC_MECH_BOOKS = [
  ['VANISHING', ['From the Prophecy set, back in Planar Chaos. A creature with vanishing N enters with N TIME COUNTERS.', 'At the start of each of your upkeeps, remove one. When the last is removed, sacrifice it.', 'Strong creatures for cheap, but they only stay for a while... unless you return them to your hand and cast them again with fresh counters. KAELA does exactly that.']],
  ['COLORSHIFTED', ['Planar Chaos shows Dominarias that might have been. Its 45 COLORSHIFTED cards are classic spells reimagined in a different color.', 'A black Wrath of God called DAMNATION. A white Force Spike called MANA TITHE. A red Elvish Spirit Guide called SIMIAN SPIRIT GUIDE.']],
  ['SPLIT CARDS', ['A split card is two spells printed on one card, side by side.', 'When you cast it, choose ONE half and pay that half\'s cost. DEAD // GONE: 2 damage to a creature for {R}, or bounce an enemy creature for {2}{R}.']],
  ['MADNESS', ['If you DISCARD a card with madness, you may cast it right away for its madness cost instead of putting it into your graveyard.', 'RIX builds a whole deck around it: discard outlets turn every card in hand into a threat.']],
  ['MORPH', ['Cast a morph card face down as a nameless 2/2 for {3}. Turn it face up any time you have priority by paying its morph cost.', 'Some morphs do something when turned face up. FATHOM SEER even pays its morph cost by returning two Islands.']],
  ['ECHO', ['From the Urza block. At your next upkeep after a creature with echo enters, pay its echo cost again or sacrifice it.', 'Mogg War Marshal leaves a Goblin behind either way.']],
  ['SHADOW', ['Creatures with shadow can block or be blocked only by creatures with shadow. Dauthi Slayer swings past everything.']],
  ['RESCUE', ['Not an official keyword: it is what the Endless March deck calls creatures that return one of your creatures to your hand as they enter (Whitemane Lion, Stonecloaker, Dust Elemental).', 'Return a vanishing creature that is about to disappear, then cast it again with all its time counters back.']],
  ['PROTECTION', ['A creature with protection from a color can\'t be blocked, targeted, damaged or enchanted by anything of that color.', 'Riftmarked Knight has protection from black. Its evil twin from the rift has protection from white.']],
  ['FEAR', ['A creature with fear can only be blocked by artifact creatures and black creatures. Dust Elemental has it, in WHITE: very Planar Chaos.']],
  ['SUSPEND', ['Still around from 1F. Aeon Chronicler suspends for any X: the longer it waits, the more cards you draw as its counters tick away.']],
  ['FLANKING', ['Riftmarked Knight brings the old cavalry mechanic along: blockers without flanking get -1/-1.']],
  ['TIME COUNTERS', ['Suspend and vanishing both use time counters, so cards like TIMECRAFTING and JHOIRA\'S TIMEBUG can speed up or slow down either one.']],
  ['ILLUSIONS', ['Ixidor\'s Legacy is full of Illusions and Shapeshifters: creatures whose shape depends on a choice, like PRIMAL PLASMA or AQUAMORPH ENTITY.']],
  ['FIREBREATHING', ['Older red creatures pump their power with {R}. In Urza\'s Saga, Fiery Mantle and Shiv\'s Embrace give that to any creature.']],
];
const PLC_LORE_BOOKS = [
  ['ALTERNATE DOMINARIA', ['The rifts on this floor don\'t show the past. They show presents that never happened: a Dominaria where history took another road.', 'The visions are unstable, and they bleed into each other.']],
  ['THE COLORSHIFT REGISTRY', ['A ledger of spells found in the wrong color. The archivist keeps adding pages.', 'Entries include: DAMNATION (black), MANA TITHE (white), SIMIAN SPIRIT GUIDE (red).']],
  ['THE SHEEP INCIDENT', ['A field report. Ovinize turned a creature into a 0/1 with no abilities. Ovinomancer turned another into a Sheep token.', 'The topiary in the hall is a memorial. Or a warning.']],
  ['PONGIFY, A STUDY', ['Pongify destroys a creature, and its controller gets a 3/3 green Ape instead. The statue in the hall is NOT a former visitor. Probably.']],
  ['REBELS', ['An old creature type from the Mercadian Masques block turns up again here: Aven Riftwatcher, Children of Korlis, Big Game Hunter and Riftmarked Knight are all Rebels.']],
  ['PLANAR CHAOS', ['Planar Chaos (February 2007) was the second set of the Time Spiral block: 165 cards about what MIGHT have been, after Time Spiral celebrated the past.']],
  ['FUTURE SIGHT', ['The pages are still blank. A note says: "Reserved for 3F. Ask the foreman."']],
  ['VISITOR\'S GUIDE 2F', ['2F holds PLANAR CHAOS. Duelists to the west, this Library to the east. The pack machine by the window sells Planar Chaos boosters.']],
];
const PLC_STORY = [
  ['WHAT MIGHT HAVE BEEN', ['On this floor the rifts stopped showing the past. Instead they show presents that never were: Dominarias where history went another way.']],
  ['THE WRONG COLORS', ['In those other worlds the colors of magic are rearranged. Familiar spells turn up in strange hands, and nobody there thinks it odd.']],
  ['THE REBELS', ['Old banners return through the rifts. Rebels, mercenaries and lost knights wander out of histories that never happened.']],
  ['VANISHING', ['Some visitors from the other worlds can\'t stay. They fade a little more each day, unless someone pulls them back in time.']],
  ['ILLUSIONS', ['Shapes shift. A face-down figure could be anything; illusionists from the rifts make sure you never know until it\'s too late.']],
  ['THE RIFTS WIDEN', ['The rifts are growing. Whatever comes next lies beyond the barricade, on 3F: FUTURE SIGHT.']],
];

// ---------- 2F rooms ----------
const PLC_HALL = {
  id: 'plc_hall', name: '2F  PLANAR CHAOS', music: 'tower',
  map: ['#1#2#3##^^^^##4#5#6#', '........^^^^........', '........^^^^........', '........XXXX........', '....................', '..m..............m..', 'D........OO........D', '.........OO.........', '....................', '..a..............s..', '....................', '.........EE.........'],
  doors: [{ cell: [0, 6], to: 'plc_duel', px: 18, py: 6, dir: 'left' }, { cell: [19, 6], to: 'plc_library', px: 1, py: 6, dir: 'right' }, { cell: [9, 11], to: 'tsp_hall', px: 9, py: 3, dir: 'down' }, { cell: [10, 11], to: 'tsp_hall', px: 10, py: 3, dir: 'down' }],
  people: [{ name: 'FOREMAN', x: 13, y: 3, dir: 'down', talk: () => ['Welcome to 2F! Planar Chaos is finally open.', 'The stairs to 3F, FUTURE SIGHT, are still closed. We\'re building it as fast as we can.', 'The duelists to the west play the four Planar Chaos theme decks.'] }],
  drawBg: () => drawPlcHallBg(),
  anim: (g, t) => { drawPrismBeams(g, 144, 96, t); },
  welcome: () => ['2F: PLANAR CHAOS. The colors in here look... wrong. The mirrors don\'t agree with you about what color your shirt is.'],
  interact: Object.assign({
    X: () => ['UNDER CONSTRUCTION', 'The stairs to 3F (FUTURE SIGHT) are closed for now.'],
    '^': () => ['The staircase up to 3F. A barricade blocks the way.'],
    O: () => ['THE COLORSHIFT PRISM', 'Light goes in white and comes out in five colors, but never in the order you expect.', 'Planar Chaos (2007) was the second set of the Time Spiral block. Its theme: what might have been.'],
    m: () => ['A tall mirror. Your reflection waves back... with green skin and purple hair.'],
    a: () => ['A statue of a green ape on a plinth. The plaque just says: "PONGIFY".'],
    s: () => ['A hedge trimmed into the shape of a sheep. A small sign reads: "OVINIZE - USE WITH CARE".'],
  }, Object.fromEntries(PLC_STORY.map((s, i) => [String(i + 1), () => bookDialog(s, 'A tapestry: ')]))),
};
const PLC_DUEL = {
  id: 'plc_duel', name: '2F  DUELISTS\' ROOM', music: 'room2',
  map: ['####################', 'M.......SSSS.......M', '....................', '...NN..........NN...', '...TT..........TT...', '.........RRR........', '.........RRR.......D', '....................', '...NN..........NN...', '...TT..........TT...', 's..................a', '....................'],
  tables: [{ npc: 0, row: 4, x: 3 }, { npc: 1, row: 4, x: 15 }, { npc: 2, row: 9, x: 3 }, { npc: 3, row: 9, x: 15 }],
  npcs: () => NPCS3, decks: DECK_ORDER3, shelfX: 8,
  doors: [{ cell: [19, 6], to: 'plc_hall', px: 1, py: 6, dir: 'right' }],
  drawBg: () => drawPlcDuelBg(),
  welcome: () => ['2F DUELISTS\' ROOM. A rift in the floor flickers between colors that shouldn\'t go together.', 'The duelists here play the four Planar Chaos theme decks. You can borrow any of them from the counter at the back.'],
  look: { M: 'A mirror. In it, the room is lit by a green sun.', R: 'A rift onto another Dominaria. You hear sheep.', s: 'A sheep-shaped hedge.', a: 'A small green ape statue.' },
};
const PLC_LIBRARY = {
  id: 'plc_library', name: '2F  LIBRARY', music: 'library', set: 'plc',
  map: ['####################', '.BBBBBBBccBBBBBBBB..', '....................', '....................', '..m..tt.....tt..pp..', '................pp..', 'D...................', '.............a......', '..BBBB......BBBB....', 'Y.QQ..........s....V', '........n.........PV', '....................'],
  doors: [{ cell: [0, 6], to: 'plc_hall', px: 18, py: 6, dir: 'left' }],
  people: [{ name: 'CURATOR', x: 10, y: 3, dir: 'down', talk: () => ['Welcome to the 2F Library. Everything here is filed by color... the colors just keep changing.', 'The back wall explains the mechanics you\'ll meet on this floor. The middle shelves hold notes about the other Dominarias.', 'The machine by the window sells Planar Chaos boosters. The deck desk and card catalog work just like downstairs.'] }],
  drawBg: () => drawPlcLibraryBg(),
  anim: (g, t) => { drawPrismBeams(g, 256, 64, t); },
  welcome: () => ['The 2F LIBRARY. The books glow faintly in colors that don\'t match their covers.'],
  interact: {
    B: (fx, fy) => {
      if (fy === 1) { const i = fx <= 7 ? fx - 1 : fx - 3; return bookDialog(PLC_MECH_BOOKS[Math.max(0, Math.min(PLC_MECH_BOOKS.length - 1, i))]); }
      const i = fx <= 5 ? fx - 2 : 4 + fx - 12; return bookDialog(PLC_LORE_BOOKS[Math.max(0, Math.min(PLC_LORE_BOOKS.length - 1, i))]);
    },
    c: () => ['A chalkboard: "VANISHING 3 = three upkeeps, then gone. RESCUE IT FIRST!"'],
    Q: () => new DeckMenu(),
    Y: () => new CollectionView(),
    m: () => ['A mirror. The library behind you is reflected as a sunny garden.'],
    p: () => ['A small colorshift prism on a pedestal, splitting the lamplight into five colors.'],
    a: () => ['The ape statue has a library card tucked under one arm.'],
    s: () => ['A potted sheep topiary. It\'s been watered recently.'],
    t: () => ['A reading table. The open book compares a classic card with its colorshifted twin.'],
    n: () => ['A candelabra with five candles, each burning a different color.'],
  },
  look: { P: 'A potted fern by the window.' },
};

// ---------- Urza's tower books ----------
const USG_MECH_BOOKS = [
  ['ECHO', ['Introduced in Urza\'s Saga. When a permanent with echo comes under your control, at your next upkeep you must pay its echo cost again or sacrifice it.', 'Big creatures cheap now, a bill later.']],
  ['CYCLING', ['Introduced in Urza\'s Saga. Pay the cycling cost and discard the card from your hand to draw a new one.', 'A card you can\'t use right now becomes a fresh card instead. The Tombstone deck cycles to fill its graveyard.']],
  ['SLEEPERS', ['The Opal enchantments (Opal Caryatid, Gargoyle, Acrolith, Titan) wait quietly until an opponent casts a creature spell.', 'Then they wake up and become creatures for good. SERAPHINE\'s whole deck is built around them.']],
  ['RETURNING AURAS', ['Some Urza\'s Saga auras come back: when Brilliant Halo, Fiery Mantle or Despondency go to the graveyard from the battlefield, they return to your hand.']],
  ['FREE SPELLS', ['Several Urza\'s Saga cards untap lands as they resolve: Cloud of Faeries, Frantic Search, Great Whale and Rewind among them.', 'Cast them, untap, and cast something else.']],
  ['PESTILENCE', ['{B}: 1 damage to each creature AND each player. If no creatures are left at the end of a turn, it is sacrificed.', 'MORTIS pairs it with high-toughness creatures and protection from black.']],
  ['PROTECTION', ['Protection from black keeps a creature safe from Pestilence and from black removal. Disciple of Grace and Voice of Grace have it.']],
  ['LANDWALK', ['A creature with islandwalk, swampwalk and so on can\'t be blocked while the defending player controls that kind of land. Anaconda and Bull Hippo use it.']],
  ['DEFENDER', ['Walls can\'t attack (in the old days the rules said "Walls can\'t attack"; today the keyword is DEFENDER). Wall of Junk blocks, then hops back to your hand.']],
  ['ENCHANTRESS', ['Several Urza\'s Saga creatures and enchantments draw a card whenever you cast an enchantment.']],
  ['UNTAP SYMBOL', ['Urza\'s Saga also played with untapping: some permanents need to be TAPPED to use an ability that untaps them.']],
  ['TRAMPLE', ['Excess combat damage from a trampler goes through to the player. Argothian Wurm and Cradle Guard trample.']],
  ['REGENERATION', ['Instead of being destroyed, a regenerating creature taps and survives. Unworthy Dead regenerates for {B}.']],
  ['FLYING', ['Pegasus Charger, Voice of Grace and Pendrell Drake take to the skies.']],
  ['X SPELLS', ['Heat Ray and Power Sink let you choose X as you cast them: the more mana, the bigger the effect.']],
];
const USG_LORE_BOOKS = [
  ['THE BROTHERS\' WAR', ['Urza and Mishra, two artificer brothers, fought a war that ruined their continent, Terisiare.', 'It ended when Urza used the Golgothian Sylex. The blast devastated the land.']],
  ['A PLANESWALKER IS BORN', ['The Sylex blast awakened Urza\'s spark. He became a planeswalker, and began a very long life of plans within plans.']],
  ['SERRA\'S REALM', ['A plane created by the planeswalker Serra, home to her angels. Urza spent time there recovering after the war.']],
  ['TOLARIAN ACADEMY', ['Urza founded an academy on the island of Tolaria to study time. An experiment went badly wrong and left the island full of TIME BUBBLES, where time runs fast or slow.']],
  ['PHYREXIA', ['Phyrexia, ruled by Yawgmoth, is the true enemy Urza prepares for. Its creations are part flesh, part machine.']],
  ['THE SILVER GOLEM', ['At Tolaria, Urza built a silver golem who could travel through time. His name was Karn.']],
  ['URZA\'S LEGACY', ['The pages are sealed. A note says: "2F - under construction."']],
  ['VISITOR\'S GUIDE', ['Welcome to Urza\'s Tower! 1F holds URZA\'S SAGA. 2F (Urza\'s Legacy) and 3F (Urza\'s Destiny) are being built.', 'Duels to the west of the hall, this Library to the east, with Urza\'s Saga boosters by the window.']],
];
const USG_STORY = [
  ['THE BROTHERS\' WAR', ['Two artificer brothers, Urza and Mishra, tore their continent apart. The war ended with the blast of the Golgothian Sylex.']],
  ['A SPARK AWAKENS', ['The blast awakened Urza\'s planeswalker spark. Now he could walk between worlds.']],
  ['SERRA\'S REALM', ['Urza recovered in the realm of the planeswalker Serra, among her angels.']],
  ['TOLARIA', ['On Tolaria he founded an academy to study time. One failed experiment filled the island with time bubbles.']],
  ['PHYREXIA', ['Urza learned who his true enemy was: Phyrexia, and its ruler Yawgmoth.']],
  ['THE LEGACY', ['Urza began preparing Dominaria\'s defenses. That story continues on 2F: URZA\'S LEGACY... once it is built.']],
];

// ---------- Urza's tower rooms ----------
const USG_ENTRANCE = {
  id: 'usg_entrance', name: 'URZA\'S TOWER', music: 'tower',
  map: ['#########DD#########', '....................', '....................', '..WWW...............', '..K............GGK..', '....................', '......b......b......', '....................', '..p..............p..', 'UU................UU', '....................', '.........EE.........'],
  doors: [{ cell: [9, 0], to: 'usg_hall', px: 9, py: 10, dir: 'up' }, { cell: [10, 0], to: 'usg_hall', px: 10, py: 10, dir: 'up' }, { cell: [9, 11], to: 'world', node: 'usg' }, { cell: [10, 11], to: 'world', node: 'usg' }],
  people: [{ name: 'GATEKEEPER', x: 3, y: 2, dir: 'down', talk: () => NPCS4.every(n => SAVE.beaten[n.deck]) ? ['You have beaten every duelist here! 2F and 3F will open when the workshop is finished.'] : ['Welcome to Urza\'s Tower, modeled on the Tolarian Academy.', 'Only 1F, URZA\'S SAGA, is open. Duelists are west of the hall, the Library is east.', 'Mind the time bubbles. Stand too close and you\'ll be late for everything.'] }],
  drawBg: () => drawUsgEntranceBg(),
  anim: (g, t) => { drawTimeBubble(g, 104, 96, t); drawTimeBubble(g, 216, 96, t + 30); },
  welcome: () => ['URZA\'S TOWER. Gears tick in the walls, and two shimmering bubbles hang in the air, each holding a frozen moment.'],
  interact: {
    W: () => Room.personAt(3, 2).talk().map(t => 'GATEKEEPER: ' + t),
    G: () => ['TOWER GUIDE', '1F  URZA\'S SAGA - OPEN. Hall straight ahead, Duels to the west, Library to the east.', '2F  URZA\'S LEGACY - UNDER CONSTRUCTION.', '3F  URZA\'S DESTINY - UNDER CONSTRUCTION.'],
  },
  look: { K: 'A silver golem statue. Its plaque calls it "a traveler through time".', b: 'A time bubble. Inside, a moth hangs mid-flap, not moving at all.', p: 'A glowing Thran powerstone on a brass stand.', U: 'A bench for visitors.' },
};
const USG_HALL = {
  id: 'usg_hall', name: 'ACADEMY HALL', music: 'tower',
  map: ['#1#2#3##^^^^##4#5#6#', '........^^^^........', '........^^^^........', '........XXXX........', '....................', '..g..............g..', 'D...................D', '.........oo.........', '....................', '..A..............V..', '....................', '.........DD.........'],
  doors: [{ cell: [0, 6], to: 'usg_duel', px: 18, py: 6, dir: 'left' }, { cell: [19, 6], to: 'usg_library', px: 1, py: 6, dir: 'right' }, { cell: [9, 11], to: 'usg_entrance', px: 9, py: 1, dir: 'down' }, { cell: [10, 11], to: 'usg_entrance', px: 10, py: 1, dir: 'down' }],
  people: [{ name: 'FOREMAN', sprite: 'FOREMAN', x: 13, y: 3, dir: 'down', talk: () => ['Busy, busy! This is Urza\'s workshop floor, not a museum.', 'The stairs to 2F, URZA\'S LEGACY, and 3F, URZA\'S DESTINY, are closed until we finish.', 'If you want something to do, the duelists to the west play the Urza\'s Saga theme decks.'] }],
  drawBg: () => drawUsgHallBg(),
  anim: (g, t) => { drawTimeBubble(g, 160, 108, t, 9); },
  welcome: () => ['The ACADEMY HALL. Tapestries tell the story of Urza. Stand below one and press A to read it.'],
  interact: Object.assign({
    X: () => ['UNDER CONSTRUCTION', 'The stairs to 2F (URZA\'S LEGACY) and 3F (URZA\'S DESTINY) are closed for now.'],
    '^': () => ['The staircase up. A barricade blocks the way.'],
    o: () => ['A TIME BUBBLE', 'A pocket where time stands almost still. A souvenir of the experiment that went wrong at the Tolarian Academy.', 'Urza\'s Saga (October 1998) began the Urza block: echo, cycling, and some of the most powerful cards Magic ever printed.'],
    g: () => ['A brass orrery of gears. One of the gears turns the wrong way, on purpose.'],
    A: () => ['A white stone angel, in the style of Serra\'s Realm.'],
    V: () => ['A vat of glowing green oil from Phyrexia. A sign says: "DO NOT TOUCH. DO NOT LISTEN TO IT."'],
  }, Object.fromEntries(USG_STORY.map((s, i) => [String(i + 1), () => bookDialog(s, 'A tapestry: ')]))),
};
const USG_DUEL = {
  id: 'usg_duel', name: 'DUELING HALL', music: 'room2',
  map: ['####################', 'g.......SSSS.......g', '....................', '...NN..........NN...', '...TT..........TT...', '.........b..........', '...................D', '....................', '...NN..........NN...', '...TT..........TT...', 'p..................K', '....................'],
  tables: [{ npc: 0, row: 4, x: 3 }, { npc: 1, row: 4, x: 15 }, { npc: 2, row: 9, x: 3 }, { npc: 3, row: 9, x: 15 }],
  npcs: () => NPCS4, decks: DECK_ORDER4, shelfX: 8,
  doors: [{ cell: [19, 6], to: 'usg_hall', px: 1, py: 6, dir: 'right' }],
  drawBg: () => drawUsgDuelBg(),
  anim: (g, t) => { drawTimeBubble(g, 160, 80, t); },
  welcome: () => ['The DUELING HALL. Academy students practice here between lessons.', 'The duelists play the four Urza\'s Saga theme decks. You can borrow any of them from the counter at the back.'],
  look: { g: 'A clockwork orrery.', b: 'A time bubble on a plinth. A spilled cup of tea hangs in the air inside it.', p: 'A Thran powerstone.', K: 'A small silver golem statue.' },
};
const USG_LIBRARY = {
  id: 'usg_library', name: 'ACADEMY LIBRARY', music: 'library', set: 'usg',
  map: ['####################', '.BBBBBBBccBBBBBBBB..', '....................', '....................', '..w..tt.....tt...c..', '....................', 'D...................', '.................v..', '..BBBB......BBBB....', 'Y.QQ.........ww....V', '........n.........PV', '....................'],
  doors: [{ cell: [0, 6], to: 'usg_hall', px: 18, py: 6, dir: 'left' }],
  people: [{ name: 'SCHOLAR', x: 10, y: 3, dir: 'down', talk: () => ['Welcome to the Academy Library. Please don\'t bring food near the time bubbles.', 'The back wall explains the mechanics of Urza\'s Saga. The shelves in the middle are history: the Brothers\' War, Serra\'s Realm, Tolaria.', 'The machine by the window sells Urza\'s Saga boosters.'] }],
  drawBg: () => drawUsgLibraryBg(),
  welcome: () => ['The ACADEMY LIBRARY. Blueprints are pinned everywhere, and every book seems to have someone\'s margin notes in it.'],
  interact: {
    B: (fx, fy) => {
      if (fy === 1) { const i = fx <= 7 ? fx - 1 : fx - 3; return bookDialog(USG_MECH_BOOKS[Math.max(0, Math.min(USG_MECH_BOOKS.length - 1, i))]); }
      const i = fx <= 5 ? fx - 2 : 4 + fx - 12; return bookDialog(USG_LORE_BOOKS[Math.max(0, Math.min(USG_LORE_BOOKS.length - 1, i))]);
    },
    c: (fx, fy) => fy === 1 ? ['A chalkboard: "ECHO = pay again next upkeep. CYCLING = discard, draw. DON\'T CONFUSE THEM."'] : ['A sapling in a planter. The label says it grew from a seed of GAEA\'S CRADLE.'],
    Q: () => new DeckMenu(),
    Y: () => new CollectionView(),
    w: () => ['A Thran powerstone. It hums with stored mana.'],
    v: () => ['A sealed Phyrexian vat. Something inside taps on the glass.'],
    t: () => ['A reading table covered in notes about time bubbles.'],
    n: () => ['A brass candelabra.'],
  },
  look: { P: 'A potted fern by the window.' },
};
Object.assign(ROOMS, { plc_hall: PLC_HALL, plc_duel: PLC_DUEL, plc_library: PLC_LIBRARY, usg_entrance: USG_ENTRANCE, usg_hall: USG_HALL, usg_duel: USG_DUEL, usg_library: USG_LIBRARY });
// world map: the western tower is Urza's
Object.assign(WORLD_NODES.usg, { desc: 'Tolaria. Open: 1F URZA\'S SAGA', open: true, enter: () => Room.goto('usg_entrance', 9, 10, 'up') });
WORLD_NODES.tsp.desc = 'Open: 1F TIME SPIRAL, 2F PLANAR CHAOS';
