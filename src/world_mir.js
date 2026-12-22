'use strict';
// ============ the Mirage tower on Dominaria (Zhalfir): 1F MIRAGE ============
// Decks: the four Mirage theme decks made for Magic Online in 2005 (paper Mirage never had theme decks).

// ---------- duelists ----------
Object.assign(DECK_INFO, {
  burningsky: { col: 'R', cols: ['U', 'R'], name: 'BURNING SKY', theme: 'Efreets, djinns & fire', kind: 'theme deck', set: 'MIRAGE' },
  junglejam: { col: 'G', cols: ['W', 'G'], name: 'JUNGLE JAM', theme: 'Griffins & jungle beasts', kind: 'theme deck', set: 'MIRAGE' },
  nightterrors: { col: 'B', cols: ['B'], name: 'NIGHT TERRORS', theme: 'Nightstalkers & the Spirit of the Night', kind: 'theme deck', set: 'MIRAGE' },
  ridelikethewind: { col: 'W', cols: ['R', 'W'], name: 'RIDE LIKE THE WIND', theme: 'Flanking knights of Zhalfir', kind: 'theme deck', set: 'MIRAGE' },
});
const DECK_ORDER5 = ['burningsky', 'junglejam', 'nightterrors', 'ridelikethewind'];
const NPCS5 = [
  { deck: 'burningsky', name: 'ZAHIR', hi: 'My efreets were born in fire, and my drakes come and go like a mirage. Try to keep up.' },
  { deck: 'junglejam', name: 'NALA', hi: 'The griffins of the savanna answer to me. Down in the jungle, everything else does.' },
  { deck: 'nightterrors', name: 'KAERA', hi: 'Gather the shadow, the breathstealer and the panther... and the Spirit of the Night will come.' },
  { deck: 'ridelikethewind', name: 'TAU', hi: 'Zhalfirin knights never charge straight in. We ride around your flanks.' },
];
Object.assign(HEADS2, { ZAHIR: HEADS2.NOX, NALA: HEADS2.MARIN, KAERA: HEADS2.NOX_LONG, TAU: HEADS2.BLAZE });
Object.assign(CHAR, {
  ZAHIR: { body: 'cape', h: '#201820', s: '#a86840', c: '#3858c0', p: '#282040', a: '#e8b030', A: '#e05030', o: '#201818' },
  NALA: { glasses: false, body: 'dress', h: '#2a1a10', s: '#8a5430', c: '#e8d8a0', p: '#4a7a38', a: '#58a040', o: '#3a2818' },
  KAERA: { body: 'cape', h: '#181018', s: '#6a4030', c: '#281828', p: '#181018', a: '#8858b0', A: '#8858b0', o: '#100810' },
  TAU: { body: 'armor', h: '#1a1008', s: '#7a4a28', c: '#e8d8b0', p: '#6a3020', a: '#e8b030', A: '#c83828', o: '#2a1808' },
});

// ---------- books ----------
const MIR_MECH_BOOKS = [
  ['PHASING', ['Introduced in Mirage. A permanent with phasing phases out during its controller\'s untap step, and back in at the next one.', 'While phased out it is treated as though it doesn\'t exist. Teferi\'s Drake comes and goes every other turn.']],
  ['PHASING TRICKS', ['Some cards phase things out on purpose. Dream Fighter takes the creature it fights out of the battle with it. Mist Dragon can phase itself out to dodge removal.', 'Vaporous Djinn needs {U}{U} every upkeep, or it drifts away for a turn.']],
  ['FLANKING', ['Introduced in Mirage. Whenever a creature without flanking blocks a creature with flanking, the blocker gets -1/-1 until end of turn.', 'Zhalfir\'s knights are famous for it. TAU\'s deck is full of them, and Telim\'Tor pumps them all.']],
  ['NEXT-UPKEEP CANTRIPS', ['Many Mirage spells say "draw a card at the beginning of the next turn\'s upkeep". The card comes a little late, but it comes.', 'Aleatory, Bone Harvest and Ritual of Steel work this way.']],
  ['TUTORS', ['Mirage printed the famous tutors. Mystical Tutor finds an instant or sorcery, Worldly Tutor a creature. Both put the card on top of your library.']],
  ['FETCH LANDS', ['Grasslands and Mountain Valley enter tapped, then sacrifice themselves to fetch a land of one of two types straight onto the battlefield.']],
  ['DJINNS AND EFREETS', ['Jamuraa\'s djinns are big for their cost with a drawback: Nettletooth Djinn bites you every upkeep. Efreets are their fiery cousins.']],
  ['COIN FLIPS', ['Aleatory flips a coin. Win, and your creature gets +1/+1. Win or lose, you draw a card next upkeep.']],
  ['BANDING', ['Teremko Griffin has banding, a very old rule about attacking and blocking in groups.', 'In this game, banding is shown on the card but doesn\'t do anything yet.']],
  ['THE ONLINE DECKS', ['Mirage was put on Magic Online in 2005, nine years after the paper set. Four theme decks were made for it then.', 'Burning Sky was picked by readers of MagicTheGathering.com in a series of online polls.']],
];
const MIR_LORE_BOOKS = [
  ['JAMURAA', ['A continent of savanna, jungle and desert on Dominaria, home to the nations of Zhalfir, Femeref and Suq\'Ata.']],
  ['ZHALFIR', ['The proudest kingdom of Jamuraa. Its knights and riders are the best in the land, and they never charge straight in.']],
  ['KAERVEK', ['A ruthless wizard who set Jamuraa\'s nations against each other so he could rise above them all.']],
  ['MANGARA', ['A mage who worked for peace. Kaervek trapped him inside the Amber Prison.']],
  ['TEFERI', ['A young Zhalfirin wizard who studied time at Urza\'s academy on Tolaria. Many years later he would phase all of Zhalfir out of time to protect it.']],
  ['VISIONS', ['The pages are sealed. A note says: "2F - under construction."']],
  ['VISITOR\'S GUIDE', ['Welcome to the Mirage Tower! 1F holds MIRAGE. 2F (Visions) and 3F (Weatherlight) are being built.', 'Duels to the west of the hall, this Library to the east, with Mirage boosters by the window.']],
];
const MIR_STORY = [
  ['THE CONTINENT', ['Jamuraa: savanna, jungle and desert, and three nations that don\'t trust each other.']],
  ['A SCHEMING WIZARD', ['Kaervek whispers to every court in turn, and the nations drift toward war.']],
  ['THE AMBER PRISON', ['The peacemaker Mangara is sealed in amber. No one is left to keep the peace.']],
  ['ZHALFIR RIDES', ['The knights of Zhalfir ride out, wheeling around their enemies\' flanks.']],
  ['A WIZARD OF TIME', ['Teferi, the young genius of Zhalfir, studies time far away on Tolaria.']],
  ['VISIONS', ['The story continues on 2F: VISIONS... once it is built.']],
];

// ---------- art: sandstone, turquoise and gold ----------
const MIRPAL = { wall: ['#b08850', '#8a6438', '#d0a870', '#2aa098'], floor: ['#e0c898', '#c0a070', '#f0dcb0'], edge: ['#4a3018', '#e8c040'], carpet: ['#1a8078', '#105850', '#e8c040', '#30b0a0'] };
function propPalm(x, px, py) { // potted palm, 16x32 (stands on the cell below its top)
  shade(x, px + 8, py + 30, 7, 2);
  outlineRect(x, px + 3, py + 22, 10, 9, '#b0603a'); hline(x, '#d08050', px + 4, py + 23, 8);
  R(x, INK, px + 7, py + 8, 3, 15); R(x, '#8a6438', px + 8, py + 8, 1, 14);
  for (const [dx, dy, l] of [[-7, -1, 8], [6, -2, 8], [-5, -5, 6], [5, -6, 6], [0, -7, 5]]) for (let i = 0; i < l; i++) {
    const fx = px + 8 + Math.round(dx * i / l), fy = py + 8 + Math.round(dy * i / l + (i * i) / (l * 2));
    R(x, INK, fx - 1, fy - 1, 3, 3); R(x, i % 2 ? '#3a9848' : '#58b860', fx, fy, 1, 1);
  }
}
function propBrazier(x, px, py) { // 16x16 bronze bowl on a tripod (flame animated in-room)
  shade(x, px + 8, py + 15, 6, 2);
  for (const k of [3, 8, 13]) vline(x, INK, px + k, py + 8, 7);
  outlineRect(x, px + 1, py + 4, 14, 5, '#c88838'); hline(x, '#e8b050', px + 2, py + 5, 12);
}
function drawBrazierFlame(g, px, py, t) {
  const f = (t >> 2) % 3;
  g.fillStyle = '#e85020'; g.fillRect(px + 4, py + 1 - f % 2, 8, 3); g.fillStyle = '#f8a028'; g.fillRect(px + 5, py - 1 - f, 6, 3); g.fillStyle = '#f8e878'; g.fillRect(px + 7, py - 2 - (f === 1 ? 1 : 0), 2, 3);
}
function propVase(x, px, py) { // tall amphora, 16x16
  shade(x, px + 8, py + 15, 5, 2);
  pxEll(x, px + 8, py + 9, 5, 6, INK); pxEll(x, px + 8, py + 9, 4, 5, '#c86838'); R(x, '#2aa098', px + 4, py + 8, 9, 2);
  R(x, INK, px + 6, py + 1, 5, 4); R(x, '#c86838', px + 7, py + 2, 3, 2);
}
function tapestry(x, px, py, col, motif) { // 14x13 hanging cloth on the top wall
  outlineRect(x, px, py, 14, 13, col); hline(x, '#e8c040', px + 1, py + 1, 12); hline(x, '#e8c040', px + 1, py + 11, 12);
  const cx = px + 7, cy = py + 6;
  if (motif === 'sun') { pxEll(x, cx, cy, 3, 3, '#e8c040'); for (const [dx, dy] of [[-5, 0], [5, 0], [0, -4], [0, 4]]) R(x, '#e8c040', cx + dx, cy + dy, 1, 1); }
  else if (motif === 'eye') { hline(x, '#f8f0e0', cx - 4, cy, 9); pxEll(x, cx, cy, 2, 2, '#c02838'); }
  else if (motif === 'amber') { pxEll(x, cx, cy, 3, 4, '#e8a030'); pxEll(x, cx, cy, 1, 2, '#6a3818'); }
  else if (motif === 'horse') { R(x, '#f8f0e0', cx - 3, cy - 1, 6, 3); R(x, '#f8f0e0', cx + 2, cy - 3, 2, 3); R(x, '#f8f0e0', cx - 3, cy + 2, 1, 2); R(x, '#f8f0e0', cx + 2, cy + 2, 1, 2); }
  else if (motif === 'clock') { pxEll(x, cx, cy, 3, 3, '#f8f0e0'); vline(x, INK, cx, cy - 2, 2); hline(x, INK, cx, cy, 2); }
  else { R(x, '#e8c040', cx - 3, cy - 2, 6, 5); R(x, INK, cx - 1, cy - 1, 2, 3); }
}
function drawMirEntranceBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorFlag(x, 16, MIRPAL.floor);
  carpet(x, 144, 16, 32, 176, MIRPAL.carpet);
  wallStone(x, MIRPAL.wall);
  doubleDoor(x, 144);
  for (const wx of [56, 250]) { archWindow(x, wx, 1, ['#58c8d8', '#b8f0f0']); lightBeam(x, wx, 16, 12, 60); }
  propBanner(x, 98, 0, '#1a8078', emblemSpiral); propBanner(x, 210, 0, '#1a8078', emblemEye);
  sideEdges(x, MIRPAL.edge);
  propReception(x, 32, 48, 48); propDirectory(x, 240, 64);
  propPalm(x, 32, 48); propPalm(x, 272, 48);
  propBrazier(x, 96, 96); propBrazier(x, 208, 96);
  propVase(x, 32, 128); propVase(x, 272, 128);
  propBench(x, 0, 144); propBench(x, 288, 144);
  bottomExit(x, 144, 32, MIRPAL.carpet.slice(0, 2));
  return c;
}
function drawMirHallBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorFlag(x, 16, ['#d8bc88', '#b89868', '#ecd4a4']);
  for (let r = 6; r < 46; r += 5) for (let i = 0; i < r * 6; i++) { const a = i / (r * 6) * Math.PI * 2; x.fillStyle = r % 2 ? '#2aa098' : '#e8c040'; x.fillRect(Math.round(160 + Math.cos(a) * r * 1.4), Math.round(112 + Math.sin(a) * r * 0.8), 1, 1); }
  carpet(x, 144, 128, 32, 64, MIRPAL.carpet);
  carpet(x, 4, 98, 120, 12, MIRPAL.carpet); carpet(x, 196, 98, 120, 12, MIRPAL.carpet);
  wallStone(x, MIRPAL.wall);
  propStairs(x, 128, 64);
  [['sun', 1, '#c87830'], ['eye', 3, '#5a2840'], ['amber', 5, '#8a5428'], ['horse', 14, '#1a8078'], ['clock', 16, '#3858a0'], ['seal', 18, '#6a6a6a']].forEach(([m, cx, col]) => tapestry(x, cx * 16 + 1, 2, col, m));
  for (const wx of [100, 202]) stainedWindow(x, wx, 1, ['#2aa098', '#e8c040', '#58c8d8', '#c84828']);
  hline(x, '#e8c040', 0, 15, 320);
  sideEdges(x, MIRPAL.edge, [{ side: 'left', row: 6 }, { side: 'right', row: 6 }]);
  sideDoor(x, 'left', 6, ['#7a3028', '#a85040']); sideDoor(x, 'right', 6, MIRPAL.carpet.slice(0, 2));
  drawMini(x, 'DUELS', 6, 82, '#f8f0d8'); drawMini(x, 'LIBRARY', 286, 82, '#f8f0d8');
  propBarricade(x, 128, 48, 64);
  propPalm(x, 32, 64); propPalm(x, 272, 64);
  propVase(x, 32, 144); propVase(x, 272, 144);
  propBrazier(x, 152, 104);
  bottomExit(x, 144, 32, MIRPAL.carpet.slice(0, 2));
  return c;
}
function drawMirDuelBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorParquet(x, 16, ['#d0a070', '#a87848', '#e8c090']);
  for (let k = 192; k < 320; k += 16) { R(x, '#1a8078', k, 98, 16, 12); R(x, '#30b0a0', k, 99, 16, 1); R(x, '#e8c040', k, 98, 16, 1); R(x, '#e8c040', k, 109, 16, 1); }
  R(x, '#1a8078', 160, 34, 16, 46); R(x, '#e8c040', 160, 34, 1, 46); R(x, '#e8c040', 175, 34, 1, 46);
  wallTop(x, ['#8a6438', '#e8c040', '#4a3018', '#b08850']);
  for (const wx of [40, 248]) archWindow(x, wx, 1, ['#58c8d8', '#b8f0f0']);
  sideEdges(x, MIRPAL.edge, [{ side: 'right', row: 6 }]);
  propPalm(x, 0, 0); propPalm(x, 304, 0);
  propDeckCounter(x, MIR_DUEL.shelfX * 16, 16, DECK_ORDER5, ['#1a8078', '#30b0a0', '#105850']);
  for (const t of MIR_DUEL.tables) propDuelTable(x, t.x * 16, t.row * 16, ['#105850', '#1a8078', '#30b0a0'], ['#6a3a20', '#9a6030', '#2a1808']);
  propBrazier(x, 152, 72);
  sideDoor(x, 'right', 6, MIRPAL.carpet.slice(0, 2));
  drawMini(x, 'HALL', 300, 82, '#f8f0d8');
  propVase(x, 0, 160); propVase(x, 304, 160);
  return c;
}
function drawMirLibraryBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorParquet(x, 16, ['#c09060', '#9a6c40', '#dcb080']);
  carpet(x, 40, 52, 240, 40, MIRPAL.carpet);
  wallStone(x, ['#8a6438', '#6a4828', '#a88050', '#e8c040']);
  archWindow(x, 292, 1, ['#58c8d8', '#b8f0f0']);
  sideEdges(x, ['#2a1808', '#e8c040'], [{ side: 'left', row: 6 }]);
  sideDoor(x, 'left', 6, MIRPAL.carpet.slice(0, 2)); drawMini(x, 'HALL', 2, 82, '#f8f0d8');
  propShelfRow(x, 16, 16, 7, 5); propShelfRow(x, 160, 16, 8, 9);
  propChalkboard(x, 128, 16);
  lightBeam(x, 292, 16, 12, 70);
  propShelfRow(x, 32, 128, 4, 17); propShelfRow(x, 192, 128, 4, 21);
  propVase(x, 32, 64); propPalm(x, 272, 48); propBrazier(x, 272, 112);
  propReadingTable(x, 80, 64); propReadingTable(x, 176, 64);
  propCatalog(x, 0, 144); propDeckDesk(x, 32, 144); propReadingTable(x, 208, 144);
  propCandelabra(x, 128, 160); propPlantTall(x, 288, 160);
  propVending(x, 304, 144, ['#1a8078', '#30b0a0', '#105850'], ['#e8c040', '#58c8d8', '#c84828'], 'MIR');
  return c;
}
// the Mirage tower on the overworld: sandstone with a turquoise dome and a golden finial
function drawMirageTower(x, cx, by) {
  shade(x, cx, by + 2, 13, 3);
  R(x, INK, cx - 9, by - 28, 18, 29); R(x, '#d0a870', cx - 8, by - 27, 16, 27); R(x, '#e8c898', cx - 8, by - 27, 3, 27); R(x, '#a07848', cx + 5, by - 27, 3, 27);
  for (let y = by - 24; y < by; y += 6) hline(x, '#a07848', cx - 8, y, 16);
  R(x, INK, cx - 3, by - 9, 6, 9); R(x, '#1a8078', cx - 2, by - 8, 4, 8);
  R(x, INK, cx - 10, by - 30, 20, 3); R(x, '#e8c040', cx - 9, by - 29, 18, 1);
  pxEll(x, cx, by - 35, 8, 7, INK); pxEll(x, cx, by - 35, 7, 6, '#2aa098'); pxEll(x, cx - 2, by - 37, 2, 2, '#78e0d0'); R(x, '#2aa098', cx - 7, by - 34, 15, 4);
  R(x, INK, cx - 1, by - 46, 3, 6); R(x, '#e8c040', cx, by - 45, 1, 5);
}

// ---------- rooms ----------
const MIR_ENTRANCE = {
  id: 'mir_entrance', name: 'MIRAGE TOWER', music: 'tower',
  map: ['#########DD#########', '....................', '....................', '..WWW...............', '..K............GGK..', '....................', '......b......b......', '....................', '..p..............p..', 'UU................UU', '....................', '.........EE.........'],
  doors: [{ cell: [9, 0], to: 'mir_hall', px: 9, py: 10, dir: 'up' }, { cell: [10, 0], to: 'mir_hall', px: 10, py: 10, dir: 'up' }, { cell: [9, 11], to: 'world', node: 'mir' }, { cell: [10, 11], to: 'world', node: 'mir' }],
  people: [{ name: 'GATEKEEPER', x: 3, y: 2, dir: 'down', talk: () => NPCS5.every(n => SAVE.beaten[n.deck]) ? ['You have beaten every duelist here! 2F and 3F will open when the builders are done.'] : ['Welcome to the Mirage Tower, in the heart of Zhalfir.', 'Only 1F, MIRAGE, is open. Duelists are west of the hall, the Library is east.', 'Don\'t trust everything you see in here. Some of the drakes are only half there.'] }],
  drawBg: () => drawMirEntranceBg(),
  anim: (g, t) => { drawBrazierFlame(g, 96, 96, t); drawBrazierFlame(g, 208, 96, t + 5); },
  welcome: () => ['The MIRAGE TOWER. Warm air shimmers over the braziers, and for a moment the far wall seems to ripple like a desert mirage.'],
  interact: {
    W: () => Room.personAt(3, 2).talk().map(t => 'GATEKEEPER: ' + t),
    G: () => ['TOWER GUIDE', '1F  MIRAGE - OPEN. Hall straight ahead, Duels to the west, Library to the east.', '2F  VISIONS - UNDER CONSTRUCTION.', '3F  WEATHERLIGHT - UNDER CONSTRUCTION.'],
  },
  look: { K: 'A potted palm from the oases of Jamuraa.', b: 'A bronze brazier. The fire inside never seems to burn down.', p: 'A tall amphora painted with turquoise bands.', U: 'A bench for visitors.' },
};
const MIR_HALL = {
  id: 'mir_hall', name: 'HALL OF ZHALFIR', music: 'tower',
  map: ['#1#2#3##^^^^##4#5#6#', '........^^^^........', '........^^^^........', '........XXXX........', '....................', '..g..............g..', 'D...................D', '.........oo.........', '....................', '..A..............V..', '....................', '.........DD.........'],
  doors: [{ cell: [0, 6], to: 'mir_duel', px: 18, py: 6, dir: 'left' }, { cell: [19, 6], to: 'mir_library', px: 1, py: 6, dir: 'right' }, { cell: [9, 11], to: 'mir_entrance', px: 9, py: 1, dir: 'down' }, { cell: [10, 11], to: 'mir_entrance', px: 10, py: 1, dir: 'down' }],
  drawBg: () => drawMirHallBg(),
  anim: (g, t) => { drawBrazierFlame(g, 152, 104, t); },
  welcome: () => ['The HALL OF ZHALFIR. Tapestries tell the story of Jamuraa. Stand below one and press A to read it.'],
  interact: Object.assign({
    X: () => ['UNDER CONSTRUCTION', 'The stairs to 2F (VISIONS) and 3F (WEATHERLIGHT) are closed for now.'],
    '^': () => ['The staircase up. A barricade blocks the way.'],
    o: () => ['A BRONZE BRAZIER', 'The fire dances in shapes: a griffin, a knight, a drake that flickers out and back in.', 'Mirage (October 1996) began the Mirage block: phasing, flanking, and the first of the famous tutors.'],
    g: () => ['A potted palm.'],
    A: () => ['An amphora full of cool water.'],
    V: () => ['An amphora painted with a griffin in flight.'],
  }, Object.fromEntries(MIR_STORY.map((s, i) => [String(i + 1), () => bookDialog(s, 'A tapestry: ')]))),
};
const MIR_DUEL = {
  id: 'mir_duel', name: 'DUELING COURT', music: 'room2',
  map: ['####################', 'g.......SSSS.......g', '....................', '...NN..........NN...', '...TT..........TT...', '.........b..........', '...................D', '....................', '...NN..........NN...', '...TT..........TT...', 'p..................K', '....................'],
  tables: [{ npc: 0, row: 4, x: 3 }, { npc: 1, row: 4, x: 15 }, { npc: 2, row: 9, x: 3 }, { npc: 3, row: 9, x: 15 }],
  npcs: () => NPCS5, decks: DECK_ORDER5, shelfX: 8,
  doors: [{ cell: [19, 6], to: 'mir_hall', px: 1, py: 6, dir: 'right' }],
  drawBg: () => drawMirDuelBg(),
  anim: (g, t) => { drawBrazierFlame(g, 152, 72, t); },
  welcome: () => ['The DUELING COURT. Duelists from all over Jamuraa come here to test their decks.', 'They play the four Mirage theme decks. You can borrow any of them from the counter at the back.'],
  look: { g: 'A potted palm.', b: 'A brazier on a plinth.', p: 'An amphora.', K: 'An amphora.' },
};
const MIR_LIBRARY = {
  id: 'mir_library', name: 'LIBRARY OF JAMURAA', music: 'library', set: 'mir',
  map: ['####################', '.BBBBBBBccBBBBBBBB..', '....................', '....................', '..w..tt.....tt...c..', '....................', 'D...................', '.................v..', '..BBBB......BBBB....', 'Y.QQ.........ww....V', '........n.........PV', '....................'],
  doors: [{ cell: [0, 6], to: 'mir_hall', px: 18, py: 6, dir: 'left' }],
  people: [{ name: 'SCHOLAR', x: 10, y: 3, dir: 'down', talk: () => ['Welcome to the Library of Jamuraa.', 'The back wall explains the mechanics of Mirage: phasing, flanking, tutors and more. The shelves in the middle tell the history of Jamuraa.', 'The machine by the window sells Mirage boosters, and the desk lets you build decks.'] }],
  drawBg: () => drawMirLibraryBg(),
  welcome: () => ['The LIBRARY OF JAMURAA. Scrolls are stacked between the books, and the air smells of cedar.'],
  interact: {
    B: (fx, fy) => {
      if (fy === 1) { const i = fx <= 7 ? fx - 1 : fx - 3; return bookDialog(MIR_MECH_BOOKS[Math.max(0, Math.min(MIR_MECH_BOOKS.length - 1, i))]); }
      const i = fx <= 5 ? fx - 2 : 4 + fx - 12; return bookDialog(MIR_LORE_BOOKS[Math.max(0, Math.min(MIR_LORE_BOOKS.length - 1, i))]);
    },
    c: (fx, fy) => fy === 1 ? ['A chalkboard: "PHASED OUT = DOESN\'T EXIST. IT COMES BACK BEFORE YOU UNTAP."'] : ['A potted palm.'],
    Q: () => new DeckMenu(),
    Y: () => new CollectionView(),
    w: () => ['An amphora.'],
    v: () => ['A brazier. Someone is warming tea on it.'],
    t: () => ['A reading table covered in maps of Jamuraa.'],
    n: () => ['A brass candelabra.'],
  },
  look: { P: 'A potted fern by the window.' },
};
Object.assign(ROOMS, { mir_entrance: MIR_ENTRANCE, mir_hall: MIR_HALL, mir_duel: MIR_DUEL, mir_library: MIR_LIBRARY });
Object.assign(WORLD_NODES.mir, { desc: 'Zhalfir. Open: 1F MIRAGE', open: true, tower: drawMirageTower, enter: () => Room.goto('mir_entrance', 9, 10, 'up') });
