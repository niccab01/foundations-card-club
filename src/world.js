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

// ---------- overworld: several maps, travelled between by skyship ----------
// The screen shows a 320x176 window of a map (the info box covers the bottom 24 px); bigger maps scroll with the
// player. Node ids are unique across maps, so a room door only needs a node id to land on the right map.
const VIEW_W = 320, VIEW_H = 176;
const WORLD_MAPS = {
  home: { name: 'CITADEL ISLE', w: 320, h: 176, bg: () => drawHomeBg() },
  dominaria: { name: 'DOMINARIA', w: 640, h: 400, bg: () => drawDominariaBg(), img: 'island1' },
  multiverse: { name: 'THE MULTIVERSE', w: 640, h: 400, bg: () => drawIslandBg('island2', 'multiverse'), img: 'island2' },
  rift: { name: 'TIME-TORN DOMINARIA', w: 640, h: 400, bg: () => drawRiftBg(), img: 'island1' }, // Time Spiral: the same plane, centuries later
};
// tower: how the node is drawn (open towers get their own art; the rest are sealed)
const WORLD_NODES = {
  fdn: { map: 'home', x: 160, y: 140, name: 'CORE SET CITADEL', desc: 'Open: FOUNDATIONS SPIRE', open: true, tower: drawCitadel, enter: () => Room.goto('room1', 10, 10, 'up') },
  dock1: { map: 'dominaria', name: 'WEATHERLIGHT DOCK', desc: 'The skyship waits here.', open: true, ship: 'dominaria' },
  usg: { map: 'dominaria', name: 'URZA\'S TOWER', desc: 'Tolaria. Sealed.', tower: drawUrzaTower },
  inv: { map: 'dominaria', name: 'INVASION TOWER', desc: 'Benalia. Sealed.' },
  tmp: { map: 'dominaria', name: 'TEMPEST TOWER', desc: 'Rath. Sealed.' },
  mmq: { map: 'dominaria', name: 'MERCADIAN TOWER', desc: 'Mercadia. Sealed.' },
  mir: { map: 'dominaria', name: 'MIRAGE TOWER', desc: 'Zhalfir. Sealed.' },
  ice: { map: 'dominaria', name: 'ICE AGE TOWER', desc: 'Terisiare. Sealed.' },
  ons: { map: 'dominaria', name: 'ONSLAUGHT TOWER', desc: 'Krosa. Sealed.' },
  ody: { map: 'dominaria', name: 'ODYSSEY TOWER', desc: 'Otaria. Sealed.' },
  rift1: { map: 'rift', name: 'THE TOLARIAN RIFT', desc: 'A tear in time. It leads back to the Multiverse.', open: true, rift: true, portal: 'rift2' },
  // island 2: the modern-frame planes
  dock2: { map: 'multiverse', name: 'SKYSHIP DOCK', desc: 'The skyship waits here.', open: true, ship: 'multiverse' },
  rav: { map: 'multiverse', name: 'RAVNICA TOWER', desc: 'Ravnica. Sealed.' },
  mrd: { map: 'multiverse', name: 'MIRRODIN TOWER', desc: 'Mirrodin. Sealed.' },
  som: { map: 'multiverse', name: 'SCARS TOWER', desc: 'Scars of Mirrodin. Sealed.' },
  chk: { map: 'multiverse', name: 'KAMIGAWA TOWER', desc: 'Kamigawa. Sealed.' },
  lrw: { map: 'multiverse', name: 'LORWYN TOWER', desc: 'Lorwyn-Shadowmoor. Sealed.' },
  ala: { map: 'multiverse', name: 'ALARA TOWER', desc: 'Shards of Alara. Sealed.' },
  zen: { map: 'multiverse', name: 'ZENDIKAR TOWER', desc: 'Zendikar. Sealed.' },
  rift2: { map: 'multiverse', name: 'THE TIME RIFT', desc: 'Time Spiral: it opens onto Dominaria, centuries on.', open: true, rift: true, portal: 'rift1' },
  tsp: { map: 'rift', name: 'TIME SPIRAL TOWER', desc: 'Zhalfir, returned. Open: 1F TIME SPIRAL', open: true, tower: drawTspTower, enter: () => Room.goto('tsp_entrance', 9, 10, 'up') },
};
// Dominaria's node spots come from the map asset (tools/maps/make_game_map.py)
{ const sp = (window.MAPS && window.MAPS.island1 && window.MAPS.island1.spots) || {};
  for (const id in WORLD_NODES) if (WORLD_NODES[id].map === 'dominaria') { const p = sp[id] || [320, 200]; WORLD_NODES[id].x = p[0]; WORLD_NODES[id].y = p[1]; }
  // time-torn Dominaria reuses the same spots: the ship moors at the Weatherlight dock, the tower stands on Zhalfir
  for (const [id, at] of [['rift1', 'usg'], ['tsp', 'mir']]) { const p = sp[at] || [320, 200]; WORLD_NODES[id].x = p[0]; WORLD_NODES[id].y = p[1]; } }
{ const sp = (window.MAPS && window.MAPS.island2 && window.MAPS.island2.spots) || {};
  for (const id in WORLD_NODES) if (WORLD_NODES[id].map === 'multiverse') { const p = sp[id] || [320, 200]; WORLD_NODES[id].x = p[0]; WORLD_NODES[id].y = p[1]; } }
// roads: [a, b, bends between them]; which key walks a road is worked out from its direction
const WORLD_ROADS = [
  ['dock1', 'usg', [[160, 195], [130, 200]]], ['dock1', 'inv'], ['dock1', 'mir'], ['inv', 'tmp'], ['tmp', 'mmq'], ['tmp', 'ice'], ['mmq', 'mir'],
  ['mir', 'ody', [[300, 330], [470, 330]]], ['ody', 'ons'],
  ['rift1', 'tsp', [[130, 200], [160, 195], [204, 234]]],
  ['dock2', 'som'], ['som', 'mrd'], ['som', 'rav'], ['som', 'zen', [[140, 320]]], ['mrd', 'rift2', [[250, 110]]],
  ['rift2', 'rav'], ['rift2', 'chk'], ['chk', 'lrw'], ['rav', 'lrw'], ['rav', 'ala'], ['zen', 'ala'], ['lrw', 'ala', [[490, 290]]],
];
const WORLD_EDGES = WORLD_ROADS.map(([a, b, mid]) => ({ a, b, pts: [[WORLD_NODES[a].x, WORLD_NODES[a].y], ...(mid || []), [WORLD_NODES[b].x, WORLD_NODES[b].y]] }));
// keys: the road's main direction from each end, plus its second direction when no other road there uses it
(function assignKeys() {
  const dirOf = (p, q, second) => { const dx = q[0] - p[0], dy = q[1] - p[1], horiz = Math.abs(dx) >= Math.abs(dy);
    return (horiz !== !!second) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); };
  const ends = {};
  for (const e of WORLD_EDGES) {
    const n = e.pts.length;
    (ends[e.a] = ends[e.a] || []).push({ e, side: 'ka', p: e.pts[0], q: e.pts[1] });
    (ends[e.b] = ends[e.b] || []).push({ e, side: 'kb', p: e.pts[n - 1], q: e.pts[n - 2] });
  }
  for (const id in ends) {
    const list = ends[id];
    for (const r of list) r.e[r.side] = [dirOf(r.p, r.q)];
    const used = new Set(list.map(r => r.e[r.side][0]));
    if (used.size < list.length) console.warn('overworld: two roads leave', id, 'in the same direction');
    for (const r of list) { const s = dirOf(r.p, r.q, true); if (!used.has(s) && list.filter(o => dirOf(o.p, o.q, true) === s).length === 1) r.e[r.side].push(s); }
  }
})();

// ---------- skyship travel ----------
const DESTINATIONS = [
  { map: 'home', name: 'CORE SET CITADEL', go: () => Room.goto('citadel_dock', 9, 5, 'down') },
  { map: 'dominaria', name: 'DOMINARIA', go: () => World.arrive('dock1') },
  { map: 'multiverse', name: 'THE MULTIVERSE', go: () => World.arrive('dock2') },
];
// Island 2 needs the ticket (all eight medals of Island 1). The TEST button opens the way too.
const canSail = (d) => d.map !== 'multiverse' || SAVE.testDock || SAVE.oldPass || hasTicket();
function skyshipMenu(here) {
  const dests = DESTINATIONS.filter(d => d.map !== here);
  return new MiniMenu('THE SKYSHIP', ['Where shall we sail?'], dests.map(d => canSail(d) ? d.name : `${d.name} (TICKET)`).concat(['STAY HERE']), (i, m) => {
    m.done = true;
    if (i < dests.length && !canSail(dests[i])) { Sound.sfx('bump'); const msg = new Dialog(['CAPTAIN: Island 2? That\'s a long way over open sky, and I only take passengers with a TICKET.', `CAPTAIN: Win the medals of all eight Tower Leaders of Dominaria and it's yours. You have ${medalCount()} of ${ISLAND1.length}.`]); if (scene === Room) Room.dialog = msg; else World.msg = msg; }
    else if (i < dests.length) { Sound.sfx('door'); dests[i].go(); }
  }, { w: 176 });
}

// ---------- map backgrounds ----------
const mapImgs = {};
for (const k in (window.MAPS || {})) { const im = new Image(); im.onload = () => { mapImgs[k] = im; }; im.src = window.MAPS[k].png; }
const worldBgs = {};
function worldBg(mapId) {
  if (!worldBgs[mapId]) { const c = WORLD_MAPS[mapId].bg(); if (c) worldBgs[mapId] = c; }
  return worldBgs[mapId] || null;
}
function drawSea(x, w, h) {
  R(x, '#3868c8', 0, 0, w, h);
  for (let y = 2; y < h; y += 6) for (let k = (y * 7) % 13; k < w; k += 13) R(x, '#5888e0', k, y, 4, 1);
}
// island made of ellipses [cx, cy, rx, ry], with a beach rim
function drawBlobIsland(x, blobs, w, h) {
  const inside = (px, py, grow) => blobs.some(([cx, cy, rx, ry]) => ((px - cx) / (rx + grow)) ** 2 + ((py - cy) / (ry + grow)) ** 2 <= 1);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) if (inside(px, py, 3)) {
    x.fillStyle = inside(px, py, 0) ? ((px * 3 + py * 7) % 23 === 0 ? '#58a838' : (px + py) % 2 && (px * py) % 7 === 1 ? '#70c048' : '#78c850') : '#f0e0a0';
    x.fillRect(px, py, 1, 1);
  }
}
function drawTree(x, tx, ty) { pxEll(x, tx, ty, 5, 5, INK); pxEll(x, tx, ty, 4, 4, '#2c8040'); pxEll(x, tx - 1, ty - 1, 2.5, 2.5, '#48a858'); R(x, '#5a3018', tx - 1, ty + 4, 2, 3); }
// dirt paths: a trodden track with ragged edges and a few pebbles (seeded, so they never change)
function drawRoads(x, mapId) {
  const pts = []; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const e of WORLD_EDGES) if (WORLD_NODES[e.a].map === mapId) for (let i = 1; i < e.pts.length; i++) {
    const [x0, y0] = e.pts[i - 1], [x1, y1] = e.pts[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), L = Math.hypot(x1 - x0, y1 - y0) || 1, ph = rnd() * 6;
    // a gentle sway that dies out at both ends, so the walker stays on the track
    for (let s = 0; s <= n; s++) { const w = Math.sin(s / 17 + ph) * 1.2 * Math.min(1, s / 20, (n - s) / 20); pts.push([Math.round(x0 + (x1 - x0) * s / n - (y1 - y0) / L * w), Math.round(y0 + (y1 - y0) * s / n + (x1 - x0) / L * w)]); }
  }
  for (const [a, b] of pts) { const r = rnd(); R(x, 'rgba(58,38,24,0.55)', a - 3 + (r < 0.2 ? -1 : 0), b - 2, 7 + (r > 0.8 ? 1 : 0), 5); R(x, 'rgba(58,38,24,0.55)', a - 2, b - 3, 5, 7); }
  for (const [a, b] of pts) { R(x, '#9a7448', a - 2, b - 2, 5, 5); }
  for (const [a, b] of pts) { R(x, '#c49c64', a - 1, b - 2, 3, 4); R(x, '#c49c64', a - 2, b - 1, 4, 2); }
  for (const [a, b] of pts) { const r = rnd(); if (r < 0.14) R(x, '#dcbc88', a - 1 + Math.floor(rnd() * 3), b - 1 + Math.floor(rnd() * 3), 2, 1); else if (r > 0.9) R(x, '#80603c', a - 2 + Math.floor(rnd() * 5), b - 2 + Math.floor(rnd() * 5), 1, 1); }
}
function drawNodes(x, mapId) {
  for (const id in WORLD_NODES) {
    const n = WORLD_NODES[id]; if (n.map !== mapId) continue;
    if (n.rift) { if (!FlowArt.centred(x, 'rift', n.x, n.y - 14)) drawRiftPortal(x, n.x, n.y - 14); }
    else if (n.ship) { if (!FlowArt.centred(x, 'ship', n.x, n.y - 16)) drawSkyship(x, n.x, n.y - 16); }
    else if (n.open && n.tower) { if (!FlowArt.tower(x, id, n.x, n.y - 10)) n.tower(x, n.x, n.y - 10); }
    else drawSealedTower(x, n.x, n.y - 8);
  }
}
// a swirling tear in time, standing upright
function drawRiftPortal(x, cx, cy) {
  shade(x, cx, cy + 16, 12, 3, 0.3);
  for (let r = 14; r > 0; r -= 2) pxEll(x, cx, cy, r * 0.6, r, ['#2a1040', '#5a3a90', '#8868d0', '#c890ff'][(14 - r) / 2 % 4]);
  pxEll(x, cx, cy, 2, 5, '#f8ecff');
}
// a small flying ship: wooden hull, a mast with a sail and two swept wings
function drawSkyship(x, cx, cy) {
  shade(x, cx, cy + 20, 16, 3, 0.25);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const wx = cx + s * (8 + i), wy = cy - 2 + Math.round(i * 0.5); R(x, INK, wx, wy - 1, 1, 5 - (i >> 2)); R(x, '#d8e0f0', wx, wy, 1, 3 - (i >> 2)); }
  R(x, INK, cx - 14, cy, 29, 9); R(x, '#8a5428', cx - 13, cy + 1, 27, 7); hline(x, '#b87838', cx - 13, cy + 1, 27); hline(x, '#5a3018', cx - 12, cy + 6, 25);
  R(x, INK, cx - 16, cy - 2, 4, 4); R(x, '#c8a040', cx - 15, cy - 1, 2, 2);
  for (const k of [-8, -2, 4]) R(x, '#f0d870', cx + k, cy + 3, 2, 2);
  vline(x, INK, cx, cy - 16, 16);
  for (let i = 0; i < 11; i++) { const w = 2 + Math.round(i * 0.7); R(x, INK, cx + 1, cy - 15 + i, w + 1, 1); R(x, '#f8f0e0', cx + 1, cy - 15 + i, w, 1); }
  R(x, '#e83838', cx + 1, cy - 18, 5, 3);
}
function drawHomeBg() {
  const c = mkCanvas(320, 176), x = c.getContext('2d');
  if (FlowArt.img.map_home) { x.drawImage(FlowArt.img.map_home, 0, 0); return c; }
  drawSea(x, 320, 176);
  drawBlobIsland(x, [[160, 100, 128, 64], [96, 118, 64, 44], [228, 110, 62, 46], [160, 54, 96, 36]], 320, 176);
  for (let i = 0; i < 6; i++) { // mountains along the north
    const mx = 92 + i * 28 + (i % 2) * 6, my = 44 + (i % 3) * 3, h = 16 + (i % 3) * 4;
    if (Math.abs(mx - 160) < 26) continue;
    for (let y = 0; y < h; y++) { const w = Math.round(y * 1.1); R(x, INK, mx - w - 1, my - h + y, w * 2 + 3, 1); R(x, y < 5 ? '#f8f8f8' : '#9a8a78', mx - w, my - h + y, w + 1, 1); R(x, y < 5 ? '#d0d8e8' : '#7a6a58', mx + 1, my - h + y, w, 1); }
  }
  for (const [fx, fy, n] of [[48, 108, 6], [240, 120, 6], [100, 150, 3], [200, 150, 3]]) for (let i = 0; i < n; i++) drawTree(x, fx + (i % 3) * 9 + (i > 2 ? 4 : 0), fy + Math.floor(i / 3) * 8);
  drawNodes(x, 'home');
  // the citadel's skyship moored at a pier off the central spire
  R(x, INK, 168, 62, 50, 3); R(x, '#8a5428', 169, 63, 48, 1);
  drawSkyship(x, 232, 50);
  return c;
}
// Time Spiral's Dominaria: the island map drained of colour, cracked by glowing rifts, with tears hanging in the sky
function drawRiftBg() {
  const im = mapImgs.island1;
  const c = mkCanvas(640, 400), x = c.getContext('2d');
  if (!im) { if (window.MAPS && window.MAPS.island1) return null; drawSea(x, 640, 400); }
  else x.drawImage(im, 0, 0, 640, 400);
  const d = x.getImageData(0, 0, 640, 400), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2], l = r * 0.3 + g * 0.55 + b * 0.15, sea = b > r + 40 && b > g;
    const tint = sea ? [70, 60, 120] : [150, 118, 120];             // violet sea, ashen land
    for (let k = 0; k < 3; k++) p[i + k] = Math.round(l * 0.35 + tint[k] * 0.25 + [r, g, b][k] * 0.4);
  }
  x.putImageData(d, 0, 0);
  // jagged rifts across the land (seeded, so the map looks the same every time)
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [sx, sy, len] of [[120, 150, 60], [420, 60, 70], [300, 230, 50], [470, 300, 40], [220, 330, 55], [560, 140, 35]]) {
    let px = sx, py = sy, a = rnd() * Math.PI;
    for (let k = 0; k < len; k++) { a += (rnd() - 0.5) * 0.9; px += Math.cos(a) * 1.5; py += Math.sin(a) * 1.5;
      R(x, 'rgba(176,112,240,0.35)', Math.round(px) - 3, Math.round(py) - 3, 7, 7); R(x, '#2a1040', Math.round(px) - 2, Math.round(py) - 2, 4, 4);
      R(x, k % 5 ? '#c890ff' : '#f8ecff', Math.round(px) - 1, Math.round(py) - 1, 2, 2); }
  }
  for (const [cx, cy, r] of [[60, 60, 18], [600, 360, 16], [590, 40, 12], [40, 360, 14]]) {
    for (let k = r; k > 0; k -= 3) pxEll(x, cx, cy, k, k * 0.45, k % 2 ? '#5a3a90' : '#8868d0'); pxEll(x, cx, cy, 3, 1.5, '#f8f0ff');
  }
  drawRoads(x, 'rift');
  drawNodes(x, 'rift');
  return c;
}
function drawDominariaBg() { return drawIslandBg('island1', 'dominaria'); }
function drawIslandBg(key, mapId) {
  const im = mapImgs[key];
  const c = mkCanvas(640, 400), x = c.getContext('2d');
  if (!im) { if (window.MAPS && window.MAPS[key]) return null; drawSea(x, 640, 400); } // image still loading
  else x.drawImage(im, 0, 0, 640, 400);
  drawRoads(x, mapId);
  drawNodes(x, mapId);
  return c;
}

// ---------- the overworld scene ----------
const World = {
  node: 'fdn', moving: null, step: 0, msg: null, menu: null, fade: 0, enterT: 0, cam: { x: 0, y: 0 },
  get map() { return WORLD_MAPS[WORLD_NODES[this.node].map]; },
  get mapId() { return WORLD_NODES[this.node].map; },
  arrive(node) { this.node = WORLD_NODES[node] ? node : 'fdn'; this.moving = null; this.fade = 16; setScene(World); },
  enter() { syncTower(null); Sound.music('map'); SAVE.loc = { world: this.node }; SAVE.save(); this.menu = null; this.msg = null; this.enterT = 0; this.snapCam(); },
  camTarget() { const p = this.pos(), m = this.map;
    return { x: Math.max(0, Math.min(m.w - VIEW_W, p.x - VIEW_W / 2)), y: Math.max(0, Math.min(m.h - VIEW_H, p.y - VIEW_H / 2 - 8)) }; },
  snapCam() { this.cam = this.camTarget(); },
  edgeFor(key) {
    for (const e of WORLD_EDGES) {
      if (e.a === this.node && e.ka.includes(key)) return { to: e.b, pts: e.pts };
      if (e.b === this.node && e.kb.includes(key)) return { to: e.a, pts: e.pts.slice().reverse() };
    }
    return null;
  },
  update() {
    const t = this.camTarget(); this.cam.x += (t.x - this.cam.x) * 0.2; this.cam.y += (t.y - this.cam.y) * 0.2;
    if (this.fade > 0) { this.fade--; return; }
    if (this.enterT) { this.enterT--; if (this.enterT === 0) WORLD_NODES[this.node].enter(); return; }
    if (this.menu) { this.menu.update(); if (this.menu && this.menu.done) this.menu = null; return; }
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
      if (n.portal) { Sound.sfx('door'); this.arrive(n.portal); }
      else if (n.ship) { Sound.sfx('select'); this.menu = skyshipMenu(n.ship); }
      else if (n.open) { Sound.sfx('door'); this.enterT = 14; }
      else { Sound.sfx('bump'); this.msg = new Dialog(['A strange seal covers the door of this tower. It isn\'t open yet... maybe in a future update.']); }
    }
    if (Input.p('select') || Input.p('l')) { Sound.sfx('select'); this.menu = new WorldMiniMap(this); }
    if (Input.p('start')) { Sound.sfx('select'); this.menu = new PauseMenu(); }
  },
  pos() {
    if (!this.moving) { const n = WORLD_NODES[this.node]; return { x: n.x, y: n.y, dir: 'down' }; }
    const m = this.moving, [x0, y0] = m.pts[m.seg], [x1, y1] = m.pts[Math.min(m.seg + 1, m.pts.length - 1)], len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const dir = Math.abs(x1 - x0) > Math.abs(y1 - y0) ? (x1 > x0 ? 'right' : 'left') : (y1 > y0 ? 'down' : 'up');
    return { x: x0 + (x1 - x0) * m.d / len, y: y0 + (y1 - y0) * m.d / len, dir };
  },
  draw() {
    const id = this.mapId, bg = worldBg(id), cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    ctx.fillStyle = '#3868c8'; ctx.fillRect(0, 0, 320, 200);
    if (bg) ctx.drawImage(bg, -cx, -cy);
    const t = frame;
    for (const [nid, n] of Object.entries(WORLD_NODES)) {
      if (n.map !== id) continue;
      const x = n.x - cx, y = n.y - cy;
      if (!n.open && ((t >> 4) + n.x) % 3 === 0) { ctx.fillStyle = '#e8e8ff'; ctx.fillRect(x + 6, y - 38, 1, 1); } // twinkling seals
      ctx.fillStyle = INK; ctx.fillRect(x - 4, y - 2, 9, 5); ctx.fillStyle = n.ship ? '#e8c050' : n.open ? '#e83838' : '#8888a0'; ctx.fillRect(x - 3, y - 1, 7, 3);
    }
    const p = this.pos(), walking = !!this.moving && ((this.step >> 3) % 2 === 0);
    drawChar(ctx, 'player', p.dir, walking, this.step >> 3, Math.round(p.x) - 8 - cx, Math.round(p.y) - 14 - cy);
    // info box
    box(ctx, 0, 176, 320, 24);
    if (!this.moving) {
      const n = WORLD_NODES[this.node];
      drawText(ctx, n.name, 8, 180, n.open ? PAL.frame : PAL.mid);
      drawMini(ctx, n.desc, 8, 191, PAL.mid);
      const hint = (n.rift ? 'A: STEP IN   ' : n.ship ? 'A: BOARD   ' : n.open ? 'A: ENTER   ' : '') + 'SELECT: MAP';
      drawMini(ctx, hint, 312 - miniWidth(hint), 182, PAL.ink);
    } else drawMini(ctx, 'WALKING...', 8, 186, PAL.mid);
    drawMini(ctx, this.map.name, 312 - miniWidth(this.map.name), 191, PAL.mid);
    if (this.msg) this.msg.draw();
    if (this.menu) this.menu.draw();
    if (this.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${this.fade / 16})`; ctx.fillRect(0, 0, 320, 200); }
    if (this.enterT) { ctx.fillStyle = `rgba(0,0,0,${1 - this.enterT / 14})`; ctx.fillRect(0, 0, 320, 200); }
  },
};
// the whole island shrunk to the screen: you are here, and which towers are open
class WorldMiniMap {
  constructor(w) { this.w = w; this.done = false; this.t = 0; }
  update() { this.t++; if (this.t > 2 && (pA() || pB() || Input.p('select') || Input.p('l') || Input.p('start'))) { Sound.sfx('select'); this.done = true; } }
  draw() {
    const id = this.w.mapId, m = WORLD_MAPS[id], bg = worldBg(id);
    const s = Math.min(304 / m.w, 160 / m.h), dw = Math.round(m.w * s), dh = Math.round(m.h * s), x0 = Math.round(160 - dw / 2), y0 = 12 + Math.round((164 - dh) / 2);
    ctx.fillStyle = 'rgba(16,8,24,0.75)'; ctx.fillRect(0, 0, 320, 176);
    box(ctx, x0 - 4, y0 - 12, dw + 8, dh + 16);
    drawText(ctx, m.name, x0, y0 - 9, PAL.frame);
    if (bg) { ctx.imageSmoothingEnabled = true; ctx.drawImage(bg, x0, y0, dw, dh); ctx.imageSmoothingEnabled = false; }
    for (const n of Object.values(WORLD_NODES)) {
      if (n.map !== id) continue;
      const px = Math.round(x0 + n.x * s), py = Math.round(y0 + n.y * s);
      ctx.fillStyle = INK; ctx.fillRect(px - 2, py - 2, 5, 5); ctx.fillStyle = n.ship ? '#e8c050' : n.open ? '#e83838' : '#8888a0'; ctx.fillRect(px - 1, py - 1, 3, 3);
    }
    const p = this.w.pos();
    if ((this.t >> 3) % 2 === 0) { const px = Math.round(x0 + p.x * s), py = Math.round(y0 + p.y * s); ctx.fillStyle = '#f8f8f8'; ctx.fillRect(px - 1, py - 6, 3, 3); ctx.fillStyle = INK; ctx.fillRect(px, py - 3, 1, 2); }
  }
}

// ---------- the citadel's skyship dock ----------
HEADS2.CAPTAIN = { // tricorne hat with gold trim
  down: ['................', '..kkk......kkk..', '.kaaakkkkkkaaak.', '.kaaaaayyaaaaak.', 'kkyyyyyyyyyyyykk', '.khhhhhhhhhhhhk.', ...FACE],
  up: ['................', '..kkk......kkk..', '.kaaakkkkkkaaak.', '.kaaaaaaaaaaaak.', 'kkyyyyyyyyyyyykk', '.khhhhhhhhhhhhk.', '.kskhhhhhhhhksk.', '.kshhhhhhhhhhsk.', '..khhhhhhhhhhk..', '...kkSssssSkk...'],
  side: ['................', '.kkk.....kkk....', 'kaaakkkkkaaak...', 'kaaaaaayaaaak...', 'kyyyyyyyyyyyykk.', '.khhhhhhhhshhsk.', ...FACE_SIDE],
};
CHAR.CAPTAIN = { body: 'cape', h: '#3a2818', s: '#c08860', c: '#284878', p: '#302838', a: '#283050', y: '#e8c050', o: '#201818' };
const dockUnlocked = () => SAVE.testDock || NPCS.every(n => SAVE.beaten[n.deck]);
const CITADEL_DOCK = {
  id: 'citadel_dock', name: 'SKYSHIP DOCK', music: 'map',
  map: ['####################', '####################', '####################', '####################', '#########gg#########', '||................||', '||................||', '||................||', '||..XX........XX..||', '||................||', '||................||', '|||||||||EE|||||||||'],
  doors: [{ cell: [9, 11], to: 'room1', px: 12, py: 1, dir: 'down' }, { cell: [10, 11], to: 'room1', px: 13, py: 1, dir: 'down' }],
  people: [{ name: 'CAPTAIN', sprite: 'CAPTAIN', x: 6, y: 5, dir: 'down', talk: () => new Dialog(['CAPTAIN: Welcome aboard! This skyship can take you to any island where wizards keep their towers.', 'CAPTAIN: Walk up the gangplank when you are ready to sail.']) }],
  interact: { g: () => skyshipMenu('home') },
  drawBg: () => drawCitadelDockBg(),
  welcome: () => ['The SKYSHIP DOCK, high on the citadel walls. A skyship strains at its moorings, its wings folded, ready to sail.'],
  look: { X: 'Crates of booster packs, stamped with the symbols of a dozen sets.', '|': 'A railing. Far below, the sea glitters around Citadel Isle.' },
};
ROOMS.citadel_dock = CITADEL_DOCK;
// the Foundations Spire gets a door in its back wall that leads up to the dock
ROOM1.map[0] = '############DDK#####';
ROOM1.doors.push({ cell: [12, 0], to: 'citadel_dock', px: 9, py: 10, dir: 'up' }, { cell: [13, 0], to: 'citadel_dock', px: 10, py: 10, dir: 'up' });
for (const d of ROOM1.doors) if (d.to === 'citadel_dock') { d.locked = () => !dockUnlocked(); d.lockedMsg = () => ['The door to the SKYSHIP DOCK is locked.', `Beat all five Foundations duelists in this room to open it. (${NPCS.filter(n => SAVE.beaten[n.deck]).length}/5 so far)`]; }
{ const draw1 = ROOM1.drawBg; ROOM1.drawBg = () => { const c = draw1(), x = c.getContext('2d'); doubleDoor(x, 192); testButton(x, 229, 3); return c; }; }
// TEST button beside the dock door: opens the skyship dock without beating the five Foundations duelists
function testButton(x, bx, by) { R(x, INK, bx, by, 10, 10); R(x, '#a8a8b0', bx + 1, by + 1, 8, 8); R(x, '#d8d8e0', bx + 1, by + 1, 8, 1); pxEll(x, bx + 5, by + 5, 2.5, 2.5, '#c82820'); R(x, '#f87060', bx + 4, by + 3, 2, 1); }
ROOM1.interact = Object.assign(ROOM1.interact || {}, { K: () => new MiniMenu('TEST BUTTON', ['A red button on a metal plate. The label says:', '"TEST: OPEN EVERY DOCK AND STAIR".', `The dock is ${dockUnlocked() ? 'OPEN' : 'LOCKED'}${SAVE.testDock ? ' (by this button)' : ''}.`],
  SAVE.testDock ? ['TURN TEST MODE OFF', 'LEAVE IT'] : ['PRESS IT', 'LEAVE IT'], (i, m) => { m.done = true; if (i === 0) { SAVE.testDock = !SAVE.testDock; SAVE.save(); Sound.sfx(SAVE.testDock ? 'coin' : 'select'); Room.dialog = new Dialog([SAVE.testDock ? 'Click! The dock door unlocks. (Test mode: the dock, Island 2 and the Tower Leaders\' stairs are open.)' : 'Click. Test mode is off: the dock opens normally again.']); } }, { w: 220 }) });
function drawCitadelDockBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  // sky with clouds
  for (let y = 0; y < 192; y++) R(x, hexMix('#78b8f0', '#d8ecf8', y / 192), 0, y, 320, 1);
  for (const [cx, cy, r] of [[40, 40, 14], [60, 36, 10], [280, 30, 16], [300, 40, 10], [150, 120, 10], [20, 150, 12], [300, 160, 12]]) { pxEll(x, cx, cy, r, r * 0.5, '#f8f8ff'); pxEll(x, cx + 3, cy + 2, r * 0.8, r * 0.35, '#d8e4f4'); }
  // the skyship along the top, hull towards the pier
  const hy = 34;
  for (const s of [-1, 1]) for (let i = 0; i < 70; i++) { const wx = 160 + s * (70 + i), wy = hy + 6 + Math.round(i * 0.25); R(x, INK, wx, wy - 2, 1, 10 - (i >> 3)); R(x, '#d8e0f0', wx, wy - 1, 1, 8 - (i >> 3)); }
  R(x, INK, 40, hy, 240, 34); R(x, '#8a5428', 41, hy + 1, 238, 32);
  for (let y = hy + 5; y < hy + 33; y += 6) hline(x, '#6a3e1c', 41, y, 238);
  hline(x, '#b87838', 41, hy + 1, 238); R(x, '#c8a040', 41, hy + 26, 238, 2);
  for (let k = 56; k < 270; k += 22) { R(x, INK, k, hy + 10, 8, 8); R(x, '#f0d870', k + 1, hy + 11, 6, 6); }
  R(x, INK, 10, hy + 8, 32, 12); R(x, '#c8a040', 11, hy + 9, 30, 10); // prow
  for (const mx of [100, 220]) { vline(x, INK, mx, 0, hy); for (let i = 0; i < hy - 4; i++) { const w = 4 + Math.round(i * 0.6); R(x, INK, mx + 1, i, w + 1, 1); R(x, '#f8f0e0', mx + 1, i, w, 1); } }
  // pier planks, railings and the gangplank
  R(x, INK, 31, 79, 258, 113); R(x, '#a06838', 32, 80, 256, 112);
  for (let y = 80; y < 192; y += 8) { hline(x, '#7a4a28', 32, y + 7, 256); for (let k = 32 + ((y >> 3) % 2) * 16; k < 288; k += 32) vline(x, '#7a4a28', k, y, 7); }
  for (const rx of [16, 288]) { R(x, INK, rx, 76, 16, 116); R(x, '#c8a040', rx + 2, 78, 12, 2); for (let y = 86; y < 192; y += 12) R(x, '#8a5428', rx + 6, y, 4, 10); }
  R(x, INK, 142, 64, 36, 18); R(x, '#c89050', 143, 65, 34, 16); for (let y = 67; y < 81; y += 3) hline(x, '#8a5428', 143, y, 34);
  for (const bx of [64, 224]) { R(x, INK, bx, 128, 32, 16); R(x, '#b88848', bx + 1, 129, 30, 14); R(x, '#8a5428', bx + 1, 135, 30, 1); vline(x, '#8a5428', bx + 15, 129, 14); }
  bottomExit(x, 144, 32, ['#284878', '#4870c0']);
  return c;
}

// ---------- tower sprites for the overworld ----------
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
