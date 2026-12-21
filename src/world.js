'use strict';
// ============ the overworld map and the Time Spiral tower (1F) ============

// ---------- library books (in-game summaries, written for this game) ----------
const MECH_BOOKS = [
  ['SUSPEND', ['Suspend is the signature mechanic of Time Spiral: a way to cast a spell from the FUTURE for cheap.', 'Instead of casting the card, pay its suspend cost and exile it with the shown number of TIME COUNTERS on it.', 'At the start of each of your upkeeps, remove one counter. When the last one is removed, you cast it for free. A creature cast this way has haste.', 'In this game, cards in your hand show a SUSPEND option when you can afford it.']],
  ['SPLIT SECOND', ['Split second freezes time for a moment.', 'While a spell with split second is on the stack, players can\'t cast spells or activate abilities that aren\'t mana abilities.', 'There is no answering it: it resolves before anyone can react. Triggered abilities still trigger, though.']],
  ['FLASH', ['Time Spiral turned "you may cast this any time you could cast an instant" into one word: FLASH.', 'A creature with flash can ambush an attacker at the end of combat, or arrive at the end of your opponent\'s turn.']],
  ['FLANKING', ['An old cavalry mechanic from the Mirage block, back from the past.', 'Whenever a creature WITHOUT flanking blocks a creature with flanking, the blocker gets -1/-1 until end of turn.', 'Several instances stack. Knights love it: just ask SIR ROLAND.']],
  ['BUYBACK', ['From the Tempest block. Buyback is an extra cost you may pay as you cast a spell.', 'If you paid it, the spell returns to your hand as it resolves instead of going to your graveyard, ready to be cast again and again.']],
  ['STORM', ['From the Scourge set. When you cast a spell with storm, copy it once for each spell cast before it this turn.', 'Cast a few cheap spells first, then storm: one Grapeshot can turn into many.']],
  ['FLASHBACK', ['From the Odyssey block. A card with flashback can be cast from your GRAVEYARD by paying its flashback cost.', 'After it resolves it is exiled, so you get exactly one second use.']],
  ['ECHO', ['From the Urza block. When a creature with echo enters, at your next upkeep you must pay its echo cost again or sacrifice it.', 'Strong creatures for cheap... if you can keep up the payments.']],
  ['MADNESS', ['From the Torment set. If you DISCARD a card with madness, you may cast it for its madness cost instead of putting it into your graveyard.', 'Discarding stops being a cost and becomes an opportunity.']],
  ['MORPH', ['From the Onslaught block. You may cast a morph card face down as a 2/2 creature with no name for {3}.', 'Any time you have priority you may pay its morph cost to turn it face up. Surprise!']],
  ['SHADOW', ['From the Tempest block. Creatures with shadow can block or be blocked only by creatures with shadow.', 'They live in a world beside ours, and slip past every normal defender.']],
  ['SLIVERS', ['Slivers are a hive: every sliver\'s ability is shared by ALL slivers on the battlefield, yours and your opponent\'s.', 'Two slivers make each other stronger, five make an army. VESPA plays them in the Duels room.']],
  ['THALLIDS', ['Thallids are fungus creatures from Fallen Empires. They grow SPORE COUNTERS each upkeep.', 'Remove three spores to make a 1/1 green SAPROLING token. Saprolings feed many fungus abilities. SPORA plays them.']],
  ['TIMESHIFTED', ['121 classic cards from Magic\'s past were reprinted in Time Spiral with their OLD card frame and a purple set symbol.', 'One came in every booster pack: a little piece of history falling through the rifts.']],
  ['KICKER', ['From the Invasion block. Kicker is an optional extra cost you pay as you cast a spell.', 'If the spell was kicked, it gets an extra effect, as the card explains.']],
];
const LORE_BOOKS = [
  ['A HISTORY OF TOLARIA', ['Tolaria was an island academy founded by Urza to study time.', 'A disaster there created pockets where time ran slow or fast. Teferi, Jhoira and Karn all studied at the Academy as young people.']],
  ['ATLAS OF DOMINARIA', ['Dominaria is the oldest-known plane of the Multiverse: Benalia, Keld, Urborg, Shiv, Otaria, Jamuraa...', 'In the age of the rifts, many of its lands have become deserts of ash and stone.']],
  ['THE PHYREXIAN INVASION', ['Long before the rifts, the machine armies of Phyrexia invaded Dominaria.', 'Dominaria won, at a terrible price. Many say the wounds in time began then.']],
  ['ZHALFIR AND SHIV', ['To protect his homeland Zhalfir from the Invasion, Teferi phased it out of time, along with part of Jhoira\'s Shiv.', 'They were meant to return safely one day. Returning them, it seems, is harder than it sounds.']],
  ['KELDON WARLORDS', ['Keld lies in the frozen north. Its warriors are known for their strength and their battle prophecies.', 'Radha, a half-Keldon half-elf, had to fight twice as hard to be accepted there.']],
  ['PLANAR CHAOS', ['This book describes a Dominaria where the colors of magic are... wrong. White mages throwing fire? Green sorcerers drawing cards?', 'The rest of the pages are sealed. A note says: "To be shelved on 2F once construction is finished."']],
  ['FUTURE SIGHT', ['You open the book. The pages are blank.', 'Of course they are: they haven\'t been written yet. A note says: "Reserved for 3F."']],
  ['VISITOR\'S GUIDE', ['Welcome to the Time Spiral Tower! Each floor holds one set of the block: 1F Time Spiral, 2F Planar Chaos, 3F Future Sight.', 'Duels are west of the Main Hall. Booster packs, the deck desk and the card catalog are here in the Library.']],
];
const STORY = [
  ['THE RIFTS', ['Wars between ancient planeswalkers, the Phyrexian Invasion and many other disasters wounded Dominaria\'s timeline.', 'Fractures called TIME RIFTS opened across the world. They drained its mana and pulled the past, and possible futures, into the present.']],
  ['THE RETURN', ['Teferi had phased his homeland of Zhalfir, and part of Jhoira\'s Shiv, out of time to shield them from the Invasion.', 'When the two friends came back, they believed a century had passed. It had been three hundred years, and Dominaria lay in ruins.']],
  ['VENSER', ['In the swamps of Urborg, a young artificer named Venser built a machine to step from place to place.', 'Teferi noticed something strange: the boy had a natural bond with the rifts.']],
  ['RADHA', ['Radha, a Keldon warrior with elven blood, joined the heroes as they crossed Dominaria to study the rifts.']],
  ['NICOL BOLAS', ['Using Venser\'s link to the rifts, the ancient dragon planeswalker Nicol Bolas returned to the world.', 'Teferi challenged him, and lost badly. The dragon was free again.']],
  ['THE PRICE', ['The heroes learned that a rift can only be sealed at a great cost: a planeswalker\'s spark, or a life.', 'Who would pay it? The rest of the story continues on the floors above... once construction is finished.']],
];
function bookDialog(book, intro) { const [title, pages] = book; return [(intro || 'You take down a book: ') + title + '.'].concat(pages); }

// ---------- rooms ----------
const TSP_ENTRANCE = {
  id: 'tsp_entrance', name: 'TIME SPIRAL TOWER', music: 'tower',
  map: ['#########DD#########', 'P.L..............L.P', '....................', '....................', '..WWW..........GG...', '....................', '......H......H......', '....................', '..L..............L..', 'UU................UU', '....................', '.........EE.........'],
  doors: [{ cell: [9, 0], to: 'tsp_hall', px: 9, py: 10, dir: 'up' }, { cell: [10, 0], to: 'tsp_hall', px: 10, py: 10, dir: 'up' }, { cell: [9, 11], to: 'world', node: 'tsp' }, { cell: [10, 11], to: 'world', node: 'tsp' }],
  people: [{ name: 'WARDEN', x: 3, y: 3, dir: 'down', talk: () => SAVE.beaten && NPCS2.every(n => SAVE.beaten[n.deck]) ? ['You have beaten every duelist on this floor! The upper floors will open when construction is done. Come back then!'] : ['Welcome to the Time Spiral Tower! Each floor holds one set of the Time Spiral block.', 'Only 1F, TIME SPIRAL, is open right now. Go through the Main Hall: duelists are to the west, the Library is to the east.', 'The Library has booster packs and a desk for building decks. Good luck!'] }],
  drawBg: () => drawTspEntranceBg(),
  welcome: () => ['The TIME SPIRAL TOWER. The air hums, and the clocks on the walls don\'t quite agree with each other.'],
  interact: {
    W: () => Room.personAt(3, 3).talk().map(t => 'WARDEN: ' + t),
    G: () => ['TOWER GUIDE', '1F  TIME SPIRAL - OPEN. Main Hall straight ahead, Duels to the west, Library to the east.', '2F  PLANAR CHAOS - UNDER CONSTRUCTION.', '3F  FUTURE SIGHT - UNDER CONSTRUCTION.'],
  },
  look: { P: 'A tall fern. Somehow it is both in bloom and losing its leaves.', L: 'A marble pillar carved with spirals.', H: 'A giant hourglass. The sand flows upward.', U: 'A stone bench. Visitors wait here for the floors above to open.' },
};
const TSP_HALL = {
  id: 'tsp_hall', name: 'MAIN HALL', music: 'tower',
  map: ['#1#2#3##^^^^##4#5#6#', '........^^^^........', '........^^^^........', '........XXXX........', '....................', '..b..............b..', 'D........OO........D', '.........OO.........', '....................', '..b..............b..', '....................', '.........DD.........'],
  doors: [{ cell: [0, 6], to: 'tsp_duel', px: 18, py: 6, dir: 'left' }, { cell: [19, 6], to: 'tsp_library', px: 1, py: 6, dir: 'right' }, { cell: [9, 11], to: 'tsp_entrance', px: 9, py: 1, dir: 'down' }, { cell: [10, 11], to: 'tsp_entrance', px: 10, py: 1, dir: 'down' }],
  people: [{ name: 'FOREMAN', x: 13, y: 3, dir: 'down', talk: () => ['Hold it right there! The stairs are closed.', 'We\'re still building 2F, PLANAR CHAOS, and 3F, FUTURE SIGHT. The cards up there aren\'t ready yet.', 'Come back later. In the meantime, the duelists to the west could use a challenge!'] }],
  drawBg: () => drawTspHallBg(),
  anim: (g, t) => { for (const [bx, by] of [[2, 5], [17, 5], [2, 9], [17, 9]]) drawFlame(g, bx * 16 + 8, by * 16 + 1, t + bx * 7); drawMonumentRings(g, 144, 96, t); },
  welcome: () => ['The MAIN HALL. Tapestries on the walls tell the story of the time rifts. Stand below one and press A to read it.'],
  interact: Object.assign({
    X: () => ['UNDER CONSTRUCTION', 'The stairs to 2F (PLANAR CHAOS) and 3F (FUTURE SIGHT) are closed for now.'],
    '^': () => ['The grand staircase. It is blocked further down by a barricade.'],
    O: () => ['THE TIME SPIRAL', 'Past, present and future turn around a single moment.', 'Time Spiral (2006) was the first set of the block. It celebrated Magic\'s PAST: old mechanics came back, and 121 classic cards returned as TIMESHIFTED reprints.'],
    b: () => ['A brazier burning with violet flames. The warmth reaches you a moment late.'],
  }, Object.fromEntries(STORY.map((s, i) => [String(i + 1), () => bookDialog(s, 'A tapestry: ')]))),
};
const TSP_DUEL = {
  id: 'tsp_duel', name: 'DUELISTS\' ROOM', music: 'room2',
  map: ['####################', 'K.......SSSS.......K', '....................', '...NN..........NN...', '...TT..........TT...', '.........RRR........', '.........RRR.......D', '....................', '...NN..........NN...', '...TT..........TT...', 'P..................P', '....................'],
  tables: [{ npc: 0, row: 4, x: 3 }, { npc: 1, row: 4, x: 15 }, { npc: 2, row: 9, x: 3 }, { npc: 3, row: 9, x: 15 }],
  npcs: () => NPCS2, decks: DECK_ORDER2, shelfX: 8,
  doors: [{ cell: [19, 6], to: 'tsp_hall', px: 1, py: 6, dir: 'right' }],
  drawBg: () => drawTspDuelBg(),
  welcome: () => ['The DUELISTS\' ROOM. A rift in time swirls in the middle of the floor.', 'The duelists here play the four Time Spiral theme decks. You can borrow any of them from the counter at the back.'],
  look: { K: 'A grandfather clock. Its hands are spinning backwards.', R: 'A swirling rift in time. You see glimpses of Dominaria... best not to touch it.', P: 'A tall fern in a heavy pot.' },
};
const TSP_LIBRARY = {
  id: 'tsp_library', name: 'LIBRARY', music: 'library', set: 'tsp',
  map: ['####################', '.BBBBBBBccBBBBBBBB..', '....................', '....................', '..l..tt.....tt...g..', '....................', 'D...................', '.................j..', '..BBBB......BBBB....', 'Y.QQ.........ww....V', '........n.........PV', '....................'],
  doors: [{ cell: [0, 6], to: 'tsp_hall', px: 18, py: 6, dir: 'left' }],
  people: [{ name: 'ARCHIVIST', x: 10, y: 3, dir: 'down', talk: () => ['Shh! Welcome to the Library.', 'The books on the back wall explain the mechanics of Time Spiral. The shelves in the middle hold history.', 'The desk on the left is for building decks, and the card catalog shows your collection. The pack machine is by the window... it\'s still waiting for its Time Spiral delivery.'] }],
  drawBg: () => drawTspLibraryBg(),
  anim: (g, t) => { if ((t >> 4) % 2) { g.fillStyle = '#fff8c0'; g.fillRect(135, 155, 1, 1); g.fillRect(139, 154, 1, 1); g.fillRect(143, 155, 1, 1); } },
  welcome: () => ['The LIBRARY. It smells of old paper and candle wax. Somewhere, a clock ticks twice per second.'],
  interact: {
    B: (fx, fy) => {
      if (fy === 1) { const i = fx <= 7 ? fx - 1 : fx - 3; return bookDialog(MECH_BOOKS[Math.max(0, Math.min(MECH_BOOKS.length - 1, i))]); }
      const i = fx <= 5 ? fx - 2 : 4 + fx - 12; return bookDialog(LORE_BOOKS[Math.max(0, Math.min(LORE_BOOKS.length - 1, i))]);
    },
    c: () => ['A chalkboard. Someone has drawn four boxes, crossed out one per turn: "SUSPEND 4 = four upkeeps of waiting."'],
    Q: () => new DeckMenu(),
    Y: () => new CollectionView(),
    l: () => ['A glass case holding a LOTUS BLOOM. It is suspended, just like the card: a little closer to blooming every day.'],
    g: () => ['A globe of Dominaria. Purple pins mark the known time rifts. There are a lot of pins.'],
    j: () => ['A jar holding a preserved sliver. Its bone crest twitches when you look away.'],
    w: () => ['Jhoira\'s workbench. Among the gears sits a brass beetle with a clock on its back: a TIMEBUG, waiting to be wound.'],
    t: () => ['A reading table. The open book explains how to count time counters on suspended cards.'],
    n: () => ['A candelabra. The candles never seem to burn down.'],
  },
  look: { P: 'A potted fern by the window.' },
};
Object.assign(ROOMS, { tsp_entrance: TSP_ENTRANCE, tsp_hall: TSP_HALL, tsp_duel: TSP_DUEL, tsp_library: TSP_LIBRARY });

// ---------- overworld map ----------
const WORLD_NODES = {
  fdn: { x: 160, y: 140, name: 'FOUNDATIONS CITADEL', desc: 'The core sets. Open: FOUNDATIONS SPIRE', open: true, enter: () => Room.goto('room1', 10, 10, 'up') },
  tsp: { x: 264, y: 70, name: 'TIME SPIRAL TOWER', desc: 'Open: 1F TIME SPIRAL', open: true, enter: () => Room.goto('tsp_entrance', 9, 10, 'up') },
  s1: { x: 48, y: 92, name: '???', desc: 'A sealed tower. Not open yet.' },
  s2: { x: 128, y: 48, name: '???', desc: 'A sealed tower. Not open yet.' },
  s3: { x: 272, y: 148, name: '???', desc: 'A sealed tower. Not open yet.' },
};
// edges: keys pressed at a / at b, and the road from a to b
const WORLD_EDGES = [
  { a: 'fdn', b: 's1', ka: ['left'], kb: ['right'], pts: [[160, 140], [96, 140], [96, 92], [48, 92]] },
  { a: 'fdn', b: 'tsp', ka: ['right'], kb: ['down'], pts: [[160, 140], [220, 140], [220, 100], [264, 100], [264, 70]] },
  { a: 'fdn', b: 's3', ka: ['down'], kb: ['left', 'down'], pts: [[160, 140], [160, 162], [272, 162], [272, 148]] },
  { a: 's1', b: 's2', ka: ['up'], kb: ['left'], pts: [[48, 92], [48, 48], [128, 48]] },
  { a: 's2', b: 'tsp', ka: ['right'], kb: ['left', 'up'], pts: [[128, 48], [200, 48], [200, 70], [264, 70]] },
];
let worldBg = null;
function drawWorldBg() {
  const c = mkCanvas(320, 200), x = c.getContext('2d');
  // sea
  R(x, '#3868c8', 0, 0, 320, 200);
  for (let y = 2; y < 200; y += 6) for (let k = (y * 7) % 13; k < 320; k += 13) { R(x, '#5888e0', k, y, 4, 1); }
  // island: union of ellipses, with a beach rim
  const blobs = [[160, 96, 150, 82], [70, 120, 70, 56], [250, 120, 72, 56], [150, 40, 120, 44], [160, 150, 110, 30]];
  const inside = (px, py, grow) => blobs.some(([cx, cy, rx, ry]) => ((px - cx) / (rx + grow)) ** 2 + ((py - cy) / (ry + grow)) ** 2 <= 1);
  for (let py = 0; py < 176; py++) for (let px = 0; px < 320; px++) {
    if (inside(px, py, 3)) { x.fillStyle = inside(px, py, 0) ? ((px * 3 + py * 7) % 23 === 0 ? '#58a838' : (px + py) % 2 && (px * py) % 7 === 1 ? '#70c048' : '#78c850') : '#f0e0a0'; x.fillRect(px, py, 1, 1); }
  }
  R(x, '#3868c8', 0, 176, 320, 24);
  // mountains along the north
  for (let i = 0; i < 9; i++) {
    const mx = 30 + i * 32 + (i % 2) * 8, my = 26 + (i % 3) * 3, h = 18 + (i % 3) * 4;
    if (Math.abs(mx - 128) < 20) continue;
    for (let y = 0; y < h; y++) { const w = Math.round(y * 1.1); R(x, INK, mx - w - 1, my - h + y, w * 2 + 3, 1); R(x, y < 5 ? '#f8f8f8' : '#9a8a78', mx - w, my - h + y, w + 1, 1); R(x, y < 5 ? '#d0d8e8' : '#7a6a58', mx + 1, my - h + y, w, 1); }
  }
  // river from the mountains down to the south-east sea
  const river = []; for (let y = 22; y < 176; y++) river.push([Math.round(232 + Math.sin(y / 18) * 8 + (y > 120 ? (y - 120) * 0.35 : 0)), y]);
  for (const [rx, ry] of river) { R(x, '#2858b8', rx - 4, ry, 9, 1); R(x, '#5888e0', rx - 2, ry, 3, 1); }
  // forests
  const tree = (tx, ty) => { pxEll(x, tx, ty, 5, 5, INK); pxEll(x, tx, ty, 4, 4, '#2c8040'); pxEll(x, tx - 1, ty - 1, 2.5, 2.5, '#48a858'); R(x, '#5a3018', tx - 1, ty + 4, 2, 3); };
  for (const [fx, fy, n] of [[30, 130, 7], [86, 64, 4], [292, 104, 4], [118, 166, 5], [24, 60, 3], [300, 60, 3]]) for (let i = 0; i < n; i++) tree(fx + (i % 3) * 9 + (i > 2 ? 4 : 0), fy + Math.floor(i / 3) * 8);
  // roads
  const road = (pts) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const xa = Math.min(x0, x1), ya = Math.min(y0, y1); R(x, '#a07848', xa - 4, ya - 4, Math.abs(x1 - x0) + 8, Math.abs(y1 - y0) + 8); } for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const xa = Math.min(x0, x1), ya = Math.min(y0, y1); R(x, '#e8c888', xa - 3, ya - 3, Math.abs(x1 - x0) + 6, Math.abs(y1 - y0) + 6); } };
  WORLD_EDGES.forEach(e => road(e.pts));
  // bridges where roads cross the river
  for (const [rx, ry] of river) { const p = x.getImageData(rx, ry, 1, 1).data; if (p[0] > 200 && p[1] > 170 && p[2] < 160) { R(x, '#8a5428', rx - 6, ry, 13, 1); if (ry % 2) R(x, '#5a3018', rx - 6, ry, 13, 1); } }
  // locations
  drawCitadel(x, 160, 128); drawTspTower(x, 264, 64);
  drawUrzaTower(x, 48, 86); drawSealedTower(x, 128, 42); drawSealedTower(x, 272, 142);
  return c;
}
function drawCitadel(x, cx, by) { // walls with five colored towers and a golden central spire; gate at (cx, by)
  const tw = (tx, ty, h, roof, col) => {
    R(x, INK, tx - 6, ty - h, 13, h); R(x, '#d8d0c0', tx - 5, ty - h + 1, 11, h - 1); vline(x, '#f8f0e0', tx - 4, ty - h + 1, h - 1); vline(x, '#a8a090', tx + 4, ty - h + 1, h - 1);
    R(x, INK, tx - 1, ty - h + 5, 3, 4); R(x, '#f8e080', tx, ty - h + 6, 1, 2);
    for (let i = 0; i < 9; i++) { const w = Math.round(i * 0.85); R(x, INK, tx - w - 1, ty - h - 9 + i, w * 2 + 3, 1); R(x, roof, tx - w, ty - h - 9 + i, w * 2 + 1, 1); }
    R(x, hexMix(roof, '#ffffff', 0.4), tx - 1, ty - h - 6, 1, 3); if (col) { R(x, INK, tx, ty - h - 15, 1, 6); R(x, col, tx + 1, ty - h - 15, 4, 3); }
  };
  // back towers
  tw(cx - 34, by - 12, 22, '#e8d070', '#f8f0c0'); tw(cx + 34, by - 12, 22, '#3868c8', '#78a8f0');
  // central spire
  R(x, INK, cx - 8, by - 66, 17, 56); R(x, '#e8e0d0', cx - 7, by - 65, 15, 55); vline(x, '#ffffff', cx - 6, by - 65, 55); vline(x, '#b8b0a0', cx + 6, by - 65, 55);
  for (const wy of [by - 58, by - 44, by - 30]) { R(x, INK, cx - 2, wy, 5, 6); R(x, '#f8e080', cx - 1, wy + 1, 3, 4); }
  for (let i = 0; i < 18; i++) { const w = Math.round(i * 0.55); R(x, INK, cx - w - 1, by - 84 + i, w * 2 + 3, 1); R(x, '#e8b030', cx - w, by - 84 + i, w * 2 + 1, 1); R(x, '#f8e080', cx - w, by - 84 + i, 1, 1); }
  R(x, INK, cx, by - 92, 1, 8); R(x, '#e83838', cx + 1, by - 92, 5, 3);
  // front wall with crenellations and gate
  R(x, INK, cx - 44, by - 18, 89, 19); R(x, '#c8c0b0', cx - 43, by - 17, 87, 17);
  for (let k = cx - 43; k < cx + 44; k += 6) { R(x, INK, k, by - 22, 4, 4); R(x, '#d8d0c0', k + 1, by - 21, 2, 3); }
  for (let y = by - 14; y < by; y += 4) hline(x, '#a8a090', cx - 43, y, 87);
  R(x, INK, cx - 7, by - 13, 15, 13); R(x, '#5a3018', cx - 6, by - 12, 13, 12); R(x, '#8a5428', cx - 5, by - 11, 2, 11); R(x, '#8a5428', cx + 3, by - 11, 2, 11);
  // front towers: black, red, green
  tw(cx - 46, by, 26, '#6a5878', '#b8a8c8'); tw(cx + 46, by, 26, '#58a050', '#a8e098'); tw(cx - 22, by + 2, 16, '#d84830', null); tw(cx + 22, by + 2, 16, '#6a5878', null);
}
function drawTspTower(x, cx, by) { // tall violet stone tower with a clock face
  R(x, INK, cx - 10, by - 44, 21, 45); R(x, '#8a7cb0', cx - 9, by - 43, 19, 43);
  for (let y = by - 40; y < by; y += 5) { hline(x, '#6a5c90', cx - 9, y, 19); for (let k = cx - 9 + ((y >> 2) % 2) * 3; k < cx + 10; k += 6) vline(x, '#6a5c90', k, y, 5); }
  vline(x, '#b8aad8', cx - 8, by - 43, 43);
  pxEll(x, cx, by - 30, 6, 6, INK); pxEll(x, cx, by - 30, 5, 5, '#f8f0d8'); vline(x, INK, cx, by - 34, 4); hline(x, INK, cx, by - 30, 3);
  R(x, INK, cx - 3, by - 10, 7, 10); R(x, '#3a2060', cx - 2, by - 9, 5, 9);
  for (let i = 0; i < 16; i++) { const w = Math.round(i * 0.8); R(x, INK, cx - w - 2, by - 60 + i, w * 2 + 5, 1); R(x, '#5a3a90', cx - w - 1, by - 60 + i, w * 2 + 3, 1); R(x, '#8868d0', cx - w - 1, by - 60 + i, 1, 1); }
  R(x, '#c8a040', cx - 13, by - 45, 27, 2);
}
function drawSealedTower(x, cx, by) {
  R(x, INK, cx - 7, by - 30, 15, 31); R(x, '#8a8890', cx - 6, by - 29, 13, 29); vline(x, '#a8a8b0', cx - 5, by - 29, 29);
  for (let y = by - 26; y < by; y += 5) hline(x, '#6a6870', cx - 6, y, 13);
  for (let i = 0; i < 10; i++) { const w = Math.round(i * 0.8); R(x, INK, cx - w - 1, by - 40 + i, w * 2 + 3, 1); R(x, '#4a4858', cx - w, by - 40 + i, w * 2 + 1, 1); }
  R(x, INK, cx - 3, by - 8, 7, 8); R(x, '#383040', cx - 2, by - 7, 5, 7);
  // chains and a padlock across the door
  for (let k = -6; k <= 6; k += 2) { R(x, '#c8c8d0', cx + k, by - 6 + Math.abs(k) / 3, 1, 1); }
  R(x, INK, cx - 2, by - 5, 5, 5); R(x, '#e8c050', cx - 1, by - 4, 3, 3); R(x, INK, cx, by - 3, 1, 1);
  dither(x, cx - 9, by - 42, 19, 44, 'rgba(240,240,255,0.18)', 3);
}
const World = {
  node: 'fdn', moving: null, step: 0, msg: null, menu: null, fade: 0, enterT: 0,
  arrive(node) { this.node = node; this.moving = null; this.fade = 16; setScene(World); },
  enter() { if (!worldBg) worldBg = drawWorldBg(); Sound.music('map'); SAVE.loc = { world: this.node }; SAVE.save(); this.menu = null; this.msg = null; this.enterT = 0; },
  edgeFor(key) {
    for (const e of WORLD_EDGES) {
      if (e.a === this.node && e.ka.includes(key)) return { to: e.b, pts: e.pts };
      if (e.b === this.node && e.kb.includes(key)) return { to: e.a, pts: e.pts.slice().reverse() };
    }
    return null;
  },
  update() {
    if (this.fade > 0) { this.fade--; return; }
    if (this.enterT) { this.enterT--; if (this.enterT === 0) WORLD_NODES[this.node].enter(); return; }
    if (this.menu) { this.menu.update(); if (this.menu.done) this.menu = null; return; }
    if (this.msg) { this.msg.update(); if (this.msg.done) this.msg = null; return; }
    if (this.moving) {
      const m = this.moving; m.d += 1.6; this.step++;
      while (m.seg < m.pts.length - 1) { const [x0, y0] = m.pts[m.seg], [x1, y1] = m.pts[m.seg + 1], len = Math.hypot(x1 - x0, y1 - y0); if (m.d <= len) break; m.d -= len; m.seg++; }
      if (m.seg >= m.pts.length - 1) { this.node = m.to; this.moving = null; SAVE.loc = { world: this.node }; SAVE.save(); Sound.sfx('move'); }
      return;
    }
    for (const k of ['up', 'down', 'left', 'right']) if (Input.pressed[k]) {
      const e = this.edgeFor(k);
      if (e) { this.moving = { to: e.to, pts: e.pts, seg: 0, d: 0 }; return; }
    }
    if (Input.p('a')) {
      const n = WORLD_NODES[this.node];
      if (n.open) { Sound.sfx('door'); this.enterT = 14; }
      else { Sound.sfx('bump'); this.msg = new Dialog(['A strange seal covers the door of this tower. It isn\'t open yet... maybe in a future update.']); }
    }
    if (Input.p('start')) { Sound.sfx('select'); this.menu = new PauseMenu(); }
  },
  pos() {
    if (!this.moving) { const n = WORLD_NODES[this.node]; return { x: n.x, y: n.y, dir: 'down' }; }
    const m = this.moving, [x0, y0] = m.pts[m.seg], [x1, y1] = m.pts[Math.min(m.seg + 1, m.pts.length - 1)], len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const dir = Math.abs(x1 - x0) > Math.abs(y1 - y0) ? (x1 > x0 ? 'right' : 'left') : (y1 > y0 ? 'down' : 'up');
    return { x: x0 + (x1 - x0) * m.d / len, y: y0 + (y1 - y0) * m.d / len, dir };
  },
  draw() {
    ctx.drawImage(worldBg, 0, 0);
    // animated bits: the TSP rift orb and twinkling seals
    const t = frame;
    { const a = t / 20; for (let r = 0; r < 4; r++) { ctx.fillStyle = '#a03050'; ctx.fillRect(Math.round(264 + Math.cos(a) * r), Math.round(34 + Math.sin(a) * r), 1, 1); } } // the tower clock runs fast
    for (const id of ['s2', 's3']) { const n = WORLD_NODES[id]; if (((t >> 4) + n.x) % 3 === 0) { ctx.fillStyle = '#e8e8ff'; ctx.fillRect(n.x + 6, n.y - 34, 1, 1); } }
    // node markers
    for (const [id, n] of Object.entries(WORLD_NODES)) { ctx.fillStyle = INK; ctx.fillRect(n.x - 4, n.y - 2, 9, 5); ctx.fillStyle = n.open ? '#e83838' : '#8888a0'; ctx.fillRect(n.x - 3, n.y - 1, 7, 3); }
    const p = this.pos(), walking = !!this.moving && ((this.step >> 3) % 2 === 0);
    drawChar(ctx, 'player', p.dir, walking, this.step >> 3, Math.round(p.x) - 8, Math.round(p.y) - 14);
    // info box
    box(ctx, 0, 176, 320, 24);
    if (!this.moving) {
      const n = WORLD_NODES[this.node];
      drawText(ctx, n.name, 8, 180, n.open ? PAL.frame : PAL.mid);
      drawMini(ctx, n.desc, 8, 191, PAL.mid);
      const hint = n.open ? 'A: ENTER   START: MENU' : 'START: MENU';
      drawMini(ctx, hint, 312 - miniWidth(hint), 182, PAL.ink);
    } else drawMini(ctx, 'WALKING...', 8, 186, PAL.mid);
    if (this.msg) this.msg.draw();
    if (this.menu) this.menu.draw();
    if (this.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${this.fade / 16})`; ctx.fillRect(0, 0, 320, 200); }
    if (this.enterT) { ctx.fillStyle = `rgba(0,0,0,${1 - this.enterT / 14})`; ctx.fillRect(0, 0, 320, 200); }
  },
};
