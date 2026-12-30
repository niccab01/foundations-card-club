// ============ Urza's tower 2F URZA'S LEGACY and 3F URZA'S DESTINY ============
// Decks: the official theme decks (Legacy: Crusher, Phyrexian Assault, Radiant's Revenge, Time Drain; Destiny: Assassin,
// Battle Surge, Enchanter, Fiendish Nature), checked card for card against mtg.wtf. Rooms come from upperFloor() (world_mir.js).
'use strict';
Object.assign(DECK_INFO, {
  crusher: { col: 'G', cols: ['G', 'W'], name: 'CRUSHER', theme: 'Big green beasts & Treetop Village', kind: 'theme deck', set: 'URZA\'S LEGACY' },
  phyrexianassault: { col: 'B', cols: ['B', 'R'], name: 'PHYREXIAN ASSAULT', theme: 'Sacrifice carriers & burn', kind: 'theme deck', set: 'URZA\'S LEGACY' },
  radiantsrevenge: { col: 'W', cols: ['W', 'U'], name: 'RADIANT\'S REVENGE', theme: 'Flyers, life & counterspells', kind: 'theme deck', set: 'URZA\'S LEGACY' },
  timedrain: { col: 'U', cols: ['U', 'G'], name: 'TIME DRAIN', theme: 'Free spells that untap lands', kind: 'theme deck', set: 'URZA\'S LEGACY' },
  assassin: { col: 'B', cols: ['B'], name: 'ASSASSIN', theme: 'Discard, removal & -X/-X', kind: 'theme deck', set: 'URZA\'S DESTINY' },
  battlesurge: { col: 'R', cols: ['R', 'U'], name: 'BATTLE SURGE', theme: 'Haste attackers & card draw', kind: 'theme deck', set: 'URZA\'S DESTINY' },
  enchanter: { col: 'W', cols: ['W', 'U'], name: 'ENCHANTER', theme: 'Creatures that love auras', kind: 'theme deck', set: 'URZA\'S DESTINY' },
  fiendishnature: { col: 'G', cols: ['G', 'B'], name: 'FIENDISH NATURE', theme: 'Creatures that pay off when they die', kind: 'theme deck', set: 'URZA\'S DESTINY' },
});
const DECK_ORDER8 = ['crusher', 'phyrexianassault', 'radiantsrevenge', 'timedrain'];
const DECK_ORDER9 = ['assassin', 'battlesurge', 'enchanter', 'fiendishnature'];
const NPCS8 = [
  { deck: 'crusher', name: 'GRUNT', hi: 'My apes and wurms don\'t do tricks. They just get bigger than yours.' },
  { deck: 'phyrexianassault', name: 'VEX', hi: 'Phyrexian carriers love to sacrifice themselves. Especially when it hurts you.' },
  { deck: 'radiantsrevenge', name: 'LUMEN', hi: 'Radiant\'s angels guard the skies, and my counterspells guard the rest.' },
  { deck: 'timedrain', name: 'TEMPO', hi: 'Snap, Frantic Search, Cloud of Faeries... my spells pay for themselves. Time is on my side.' },
];
const NPCS9 = [
  { deck: 'assassin', name: 'SHADE', hi: 'First your hand, then your creatures. That\'s how an assassin works.' },
  { deck: 'battlesurge', name: 'KITE', hi: 'Haste, haste, haste! Then my birds draw me more cards for the next wave.' },
  { deck: 'enchanter', name: 'ALINA', hi: 'An aura on the right creature turns a little bird into a terror. Let me show you.' },
  { deck: 'fiendishnature', name: 'THORNE', hi: 'In my forest, every creature that dies leaves something behind. Go ahead, kill them.' },
];
Object.assign(HEADS2, { GRUNT: HEADS2.BRAWN || HEADS2.BLAZE, VEX: HEADS2.NOX, LUMEN: HEADS2.CELESTE, TEMPO: HEADS2.MARIN, SHADE: HEADS2.NOX_LONG, KITE: HEADS2.BLAZE, ALINA: HEADS2.CELESTE, THORNE: HEADS2.FERN });
Object.assign(CHAR, {
  GRUNT: { body: 'armor', h: '#3a2410', s: '#b07850', c: '#4a7a38', p: '#5a4028', a: '#e8e0c8', A: '#a06030', o: '#2a1808' },
  VEX: { body: 'robe', h: '#181018', s: '#c8b8b0', c: '#3a1820', p: '#201018', a: '#c84828', A: '#c84828', o: '#100810' },
  LUMEN: { body: 'robe', h: '#f0e0a0', s: '#f0d0b0', c: '#f0f0f8', p: '#3868c8', a: '#e8c040', A: '#88c8f8', o: '#28305a' },
  TEMPO: { body: 'cape', h: '#284a8a', s: '#e8c8a8', c: '#3878c8', p: '#2a5a28', a: '#58a040', A: '#88c8f8', o: '#182838' },
  SHADE: { body: 'cape', h: '#100c10', s: '#a89890', c: '#201820', p: '#100c10', a: '#6a8a58', A: '#3a2838', o: '#080408' },
  KITE: { body: 'shirt', h: '#c83828', s: '#f0c8a0', c: '#3878c8', p: '#c84828', a: '#e8c040', o: '#281818' },
  ALINA: { body: 'dress', h: '#e8d8a0', s: '#f0d0b0', c: '#f0f0f8', p: '#5878c8', a: '#e8c040', o: '#283858' },
  THORNE: { body: 'shirt', h: '#2a1a10', s: '#b88860', c: '#2a4a28', p: '#3a2838', a: '#6a8a58', o: '#100c08' },
});

const ULG_MECH_BOOKS = [
  ['ECHO', ['Echo is back from Urza\'s Saga. A big creature for a small price... and next turn you pay that price again or sacrifice it.']],
  ['CYCLING', ['Cycling cards can be discarded to draw a new card. Radiant\'s Judgment kills a big creature, or cycles away when there is none.']],
  ['PHYREXIAN CARRIERS', ['Phyrexian Debaser, Defiler and Plaguelord tap and sacrifice themselves to shrink an enemy creature: -2/-2, -3/-3, -4/-4.']],
  ['LANDS THAT FIGHT', ['Treetop Village, Faerie Conclave, Ghitu Encampment and Spawning Pool are lands that can become creatures until end of turn.', 'They still count as lands, and they dodge sorcery-speed removal.']],
  ['FREE SPELLS', ['Snap, Frantic Search and Cloud of Faeries untap your lands, so they can cost nothing at all.']],
  ['ENGINEERED PLAGUE', ['Name a creature type: every creature of that type gets -1/-1. Deadly against an army of 1/1s.']],
];
const ULG_LORE_BOOKS = [
  ['URZA\'S LEGACY (1999)', ['The second set of the Urza block, released in February 1999. 143 cards.']],
  ['THE ACADEMY', ['The Tolarian Academy keeps working on Urza\'s plans, surrounded by time bubbles where time runs fast or slow.']],
  ['RADIANT', ['Radiant is the archangel who rules Serra\'s Realm after Serra. Her angels and soldiers fill the white cards of the set.']],
  ['THE THEME DECKS', ['Crusher, Phyrexian Assault, Radiant\'s Revenge and Time Drain were sold in stores, each with a strategy guide.']],
];
const UDS_MECH_BOOKS = [
  ['SACRIFICE: DRAW A CARD', ['Slinking Skirge, Plague Dogs, Yavimaya Elder and friends can be sacrificed for {2} to draw a card. A creature about to die still pays you.']],
  ['WHEN IT DIES...', ['Fiendish Nature is full of creatures that do something when they die: Hunting Moa, Marker Beetles, Gamekeeper, Disease Carriers.']],
  ['ENCHANTED CREATURES', ['Some creatures get better while they wear an aura: Fledgling Osprey flies, Metathran Elite can\'t be blocked, Thran Golem becomes huge.']],
  ['ECHO AND HASTE', ['Keldon Champion has haste and echo: it hits for 3 when it arrives and can attack right away.']],
  ['NO REST FOR THE WICKED', ['Sacrifice it to return to your hand every creature card that went to your graveyard from the battlefield this turn.']],
  ['ERADICATE', ['Exile a creature, then every copy of it in its owner\'s graveyard, hand and library. Quash and Splinter do the same for spells and artifacts.']],
];
const UDS_LORE_BOOKS = [
  ['URZA\'S DESTINY (1999)', ['The third set of the Urza block, released in June 1999. 143 cards.']],
  ['PREPARING FOR WAR', ['Urza\'s plans against Phyrexia reach their final stage. The war they prepare for comes much later, in INVASION.']],
  ['PHYREXIAN AGENTS', ['Phyrexian sleeper agents hide on Dominaria, waiting. Carriers, skirges and plague creatures are their tools.']],
  ['THE THEME DECKS', ['Assassin, Battle Surge, Enchanter and Fiendish Nature closed the Urza block\'s theme decks.']],
];
const ULG_STORY = [
  ['THE ACADEMY', ['Tolaria\'s students keep studying time, and the time bubbles keep growing.']],
  ['THE SILVER GOLEM', ['Karn, the silver golem built to travel through time, is part of Urza\'s great plan.']],
  ['SERRA\'S HEIRS', ['In Serra\'s Realm, the archangel Radiant leads the angels.']],
  ['PHYREXIA STIRS', ['Phyrexian agents creep onto Dominaria. Urza knows they are coming.']],
  ['THE LEGACY', ['Urza starts to gather a legacy of artifacts meant to fight Phyrexia.']],
  ['UP THE TOWER', ['The story continues on the top floor: URZA\'S DESTINY.']],
];
const UDS_STORY = [
  ['THE PLAN', ['Every piece of Urza\'s plan falls into place, one generation at a time.']],
  ['THE FOREST', ['In Yavimaya, the living forest, creatures fight on even after they fall.']],
  ['THE ASSASSINS', ['Phyrexian killers move in the shadows, striking at minds and bodies.']],
  ['THE SKYSHIP', ['A flying ship takes shape: the WEATHERLIGHT, made to carry the legacy.']],
  ['THE WAIT', ['Now Dominaria waits. The skyship\'s crew will carry the story on, in the Mirage tower\'s WEATHERLIGHT floor.']],
  ['TO BE CONTINUED', ['Urza\'s war against Phyrexia comes at last in the Invasion block.']],
];
const urzaProps = { tall: (x, px, py) => propClockwork(x, px, py + 16), small: propPowerstone, names: ['A brass orrery of gears, still ticking.', 'A glowing Thran powerstone.'] };
const ULGPAL = { ...urzaProps, wall: ['#5a6a90', '#3a4a70', '#7a8ab0', '#d0a848'], floor: ['#d8d0c0', '#b8b0a0', '#ece4d4'], edge: ['#1c2c50', '#d0a848'], carpet: ['#284a8a', '#18305a', '#d0a848', '#4870c0'], acc: ['#284a8a', '#4870c0', '#18305a'] };
const UDSPAL = { ...urzaProps, wall: ['#4a5a48', '#2e3a2c', '#6a7a64', '#b89040'], floor: ['#c8c0a8', '#a8a088', '#dcd4bc'], edge: ['#1a2418', '#b89040'], carpet: ['#3a5a28', '#243a18', '#b89040', '#5a8040'], acc: ['#3a5a28', '#5a8040', '#243a18'] };

Object.assign(ROOMS, upperFloor({ id: 'ulg', floor: '2F', setName: 'URZA\'S LEGACY', set: 'ulg', short: 'ULG', pal: ULGPAL, top: 'stairs', up: 'uds_hall', down: 'usg_hall', upLabel: '3F UDS',
  upText: 'The staircase up to 3F, URZA\'S DESTINY.',
  npcs: NPCS8, order: DECK_ORDER8, mech: ULG_MECH_BOOKS, lore: ULG_LORE_BOOKS, story: ULG_STORY,
  motifs: [['clock', 1, '#284a8a'], ['eye', 3, '#5a2840'], ['sun', 5, '#c8a040'], ['skull', 14, '#303038'], ['flame', 16, '#7a3028'], ['ship', 18, '#3858a0']],
  welcome: ['2F: URZA\'S LEGACY. Gears tick inside the walls, and somewhere a clock runs backwards.'],
  brazier: ['A BRASS BRAZIER', 'Its flame flickers a little too fast, as if time runs quicker around it.', 'Urza\'s Legacy (February 1999) was the second set of the Urza block.'],
  chalk: 'A chalkboard: "ECHO: PAY AGAIN NEXT TURN OR SACRIFICE IT."' }));
Object.assign(ROOMS, upperFloor({ id: 'uds', floor: '3F', setName: 'URZA\'S DESTINY', set: 'uds', short: 'UDS', pal: UDSPAL, top: 'stairs', up: 'usg_top', upLabel: '4F TOP', upText: 'The staircase up to 4F, where ELOWEN, the leader of Urza\'s Tower, is waiting among the roots.', downLabel: '2F', down: 'ulg_hall',
  npcs: NPCS9, order: DECK_ORDER9, mech: UDS_MECH_BOOKS, lore: UDS_LORE_BOOKS, story: UDS_STORY,
  motifs: [['skull', 1, '#303038'], ['amber', 3, '#8a5428'], ['seal', 5, '#5a6a5a'], ['eye', 14, '#5a2840'], ['ship', 16, '#284868'], ['flame', 18, '#7a3028']],
  welcome: ['3F: URZA\'S DESTINY. Half-built machines and green Phyrexian oil fill the corners.'],
  brazier: ['A BRONZE BRAZIER', 'It burns with a green flame that smells of oil.', 'Urza\'s Destiny (June 1999) closed the Urza block.'],
  chalk: 'A chalkboard: "{2}, SACRIFICE IT: DRAW A CARD."' }));

// ---- 1F: open the stairs ----
USG_HALL.map[2] = '........^EE^........'; USG_HALL.map[3] = '....................';
USG_HALL.doors.push({ cell: [9, 2], to: 'ulg_hall', px: 9, py: 10, dir: 'up' }, { cell: [10, 2], to: 'ulg_hall', px: 10, py: 10, dir: 'up' });
delete USG_HALL.interact.X;
USG_HALL.interact['^'] = () => ['The staircase. Walk up the middle to reach 2F, URZA\'S LEGACY.'];
USG_HALL.people[0].talk = () => ['Busy, busy! This is Urza\'s workshop floor, not a museum.', 'The stairs are open now: 2F holds URZA\'S LEGACY and 3F URZA\'S DESTINY.'];
USG_ENTRANCE.interact.G = () => ['TOWER GUIDE', '1F  URZA\'S SAGA - Hall straight ahead, Duels to the west, Library to the east.', '2F  URZA\'S LEGACY - take the stairs in the Hall.', '3F  URZA\'S DESTINY - one more floor up.', '4F  ELOWEN, Voice of Yavimaya - only for those who have beaten every duelist below.'];
USG_ENTRANCE.people[0].talk = () => gateTalk('usg', 'Tower of Urza', ['URZA\'S SAGA', 'URZA\'S LEGACY', 'URZA\'S DESTINY']);
for (const b of USG_MECH_BOOKS.concat(USG_LORE_BOOKS)) {
  if (b[0] === 'URZA\'S LEGACY') b[1] = ['The story goes on upstairs. 2F holds URZA\'S LEGACY, and 3F holds URZA\'S DESTINY.'];
  if (b[0] === 'VISITOR\'S GUIDE') b[1] = ['Welcome to Urza\'s Tower! 1F holds URZA\'S SAGA, 2F URZA\'S LEGACY and 3F URZA\'S DESTINY.', 'Duels to the west of the hall, this Library to the east, with Urza\'s Saga boosters by the window.'];
}
for (const s of USG_STORY) if (s[0] === 'THE LEGACY') s[1] = ['Urza began preparing Dominaria\'s defenses. That story continues on 2F: URZA\'S LEGACY.'];
Object.assign(WORLD_NODES.usg, { desc: 'Tolaria. 1F URZA\'S SAGA, 2F URZA\'S LEGACY, 3F URZA\'S DESTINY' });
