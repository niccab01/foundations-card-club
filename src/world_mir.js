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
  ['BANDING', ['Teremko Griffin has banding, a very old rule about attacking and blocking in groups.', 'Attack with a bander and some friends together as one BAND: if one of them is blocked, they all are. And whoever controls a bander in the fight decides how the combat damage is split.']],
  ['THE ONLINE DECKS', ['Mirage was put on Magic Online in 2005, nine years after the paper set. Four theme decks were made for it then.', 'Burning Sky was picked by readers of MagicTheGathering.com in a series of online polls.']],
];
const MIR_LORE_BOOKS = [
  ['JAMURAA', ['A continent of savanna, jungle and desert on Dominaria, home to the nations of Zhalfir, Femeref and Suq\'Ata.']],
  ['ZHALFIR', ['The proudest kingdom of Jamuraa. Its knights and riders are the best in the land, and they never charge straight in.']],
  ['KAERVEK', ['A ruthless wizard who set Jamuraa\'s nations against each other so he could rise above them all.']],
  ['MANGARA', ['A mage who worked for peace. Kaervek trapped him inside the Amber Prison.']],
  ['TEFERI', ['A young Zhalfirin wizard who studied time at Urza\'s academy on Tolaria. Many years later he would phase all of Zhalfir out of time to protect it.']],
  ['VISIONS', ['The story goes on upstairs. 2F holds VISIONS, and 3F holds WEATHERLIGHT.']],
  ['VISITOR\'S GUIDE', ['Welcome to the Mirage Tower! 1F holds MIRAGE, 2F holds VISIONS and 3F holds WEATHERLIGHT.', 'Duels to the west of the hall, this Library to the east, with Mirage boosters by the window.']],
];
const MIR_STORY = [
  ['THE CONTINENT', ['Jamuraa: savanna, jungle and desert, and three nations that don\'t trust each other.']],
  ['A SCHEMING WIZARD', ['Kaervek whispers to every court in turn, and the nations drift toward war.']],
  ['THE AMBER PRISON', ['The peacemaker Mangara is sealed in amber. No one is left to keep the peace.']],
  ['ZHALFIR RIDES', ['The knights of Zhalfir ride out, wheeling around their enemies\' flanks.']],
  ['A WIZARD OF TIME', ['Teferi, the young genius of Zhalfir, studies time far away on Tolaria.']],
  ['VISIONS', ['The story continues on 2F: VISIONS. Take the stairs.']],
];

// ---------- art: sandstone, turquoise and gold ----------
const MIRPAL = { wall: ['#b08850', '#8a6438', '#d0a870', '#2aa098'], floor: ['#e0c898', '#c0a070', '#f0dcb0'], edge: ['#4a3018', '#e8c040'], carpet: ['#1a8078', '#105850', '#e8c040', '#30b0a0'] };
function propPalm(x, px, py) { // potted palm, 16x32 (stands on the cell below its top)
  shade(x, px + 8, py + 30, 7, 2);
  outlineRect(x, px + 3, py + 22, 10, 9, '#b0603a'); hline(x, '#d08050', px + 4, py + 23, 8);
  R(x, INK, px + 7, py + 8, 3, 15); R(x, '#8a6438', px + 8, py + 8, 1, 14);
  // outline first, then the green on top: in one pass each step's outline covered the leaf before it
  for (const leaf of [false, true]) for (const [dx, dy, l] of [[-7, -1, 8], [6, -2, 8], [-5, -5, 6], [5, -6, 6], [0, -7, 5]]) for (let i = 0; i < l; i++) {
    const fx = px + 8 + Math.round(dx * i / l), fy = py + 8 + Math.round(dy * i / l + (i * i) / (l * 2));
    if (leaf) R(x, i % 2 ? '#3a9848' : '#58b860', fx, fy, 2, 2); else R(x, INK, fx - 1, fy - 1, 4, 4);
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
  else if (motif === 'ship') { hline(x, '#f8f0e0', cx - 4, cy + 2, 9); hline(x, '#f8f0e0', cx - 3, cy + 3, 7); vline(x, '#f8f0e0', cx, cy - 4, 6); R(x, '#f8f0e0', cx - 3, cy - 2, 3, 2); R(x, '#f8f0e0', cx + 1, cy - 2, 3, 2); }
  else if (motif === 'skull') { pxEll(x, cx, cy - 1, 3, 3, '#f8f0e0'); R(x, INK, cx - 2, cy - 1, 1, 1); R(x, INK, cx + 1, cy - 1, 1, 1); R(x, '#f8f0e0', cx - 1, cy + 2, 3, 2); }
  else if (motif === 'flame') { pxEll(x, cx, cy + 1, 3, 3, '#e05030'); pxEll(x, cx, cy - 1, 2, 3, '#e8a030'); R(x, '#f8e070', cx, cy, 1, 2); }
  else if (motif === 'charm') { pxEll(x, cx, cy, 3, 3, '#e8c040'); pxEll(x, cx, cy, 2, 2, '#8858b0'); R(x, '#f8f0e0', cx, cy - 1, 1, 1); }
  else if (motif === 'goblin') { pxEll(x, cx, cy, 3, 3, '#58a040'); R(x, '#58a040', cx - 5, cy - 2, 2, 2); R(x, '#58a040', cx + 4, cy - 2, 2, 2); R(x, '#f8e070', cx - 1, cy - 1, 1, 1); R(x, '#f8e070', cx + 1, cy - 1, 1, 1); }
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
  propPalm(x, 0, 48); propPalm(x, 272, 48);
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
  carpet(x, 144, 40, 32, 24, MIRPAL.carpet);
  outlineRect(x, 200, 34, 42, 11, '#2aa098'); drawMini(x, '2F VIS', 206, 37, INK);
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
  propChalkboard(x, 128, 16, 'PHASING');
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
  map: ['#########DD#########', '....................', '....................', '..WWW...............', 'K..............GGK..', '....................', '......b......b......', '....................', '..p..............p..', 'UU................UU', '....................', '.........EE.........'],
  doors: [{ cell: [9, 0], to: 'mir_hall', px: 9, py: 10, dir: 'up' }, { cell: [10, 0], to: 'mir_hall', px: 10, py: 10, dir: 'up' }, { cell: [9, 11], to: 'world', node: 'mir' }, { cell: [10, 11], to: 'world', node: 'mir' }],
  people: [{ name: 'GATEKEEPER', x: 3, y: 2, dir: 'down', talk: () => gateTalk('mir', 'Mirage Tower', ['MIRAGE', 'VISIONS', 'WEATHERLIGHT']) }],
  drawBg: () => drawMirEntranceBg(),
  anim: (g, t) => { drawBrazierFlame(g, 96, 96, t); drawBrazierFlame(g, 208, 96, t + 5); },
  welcome: () => ['The MIRAGE TOWER. Warm air shimmers over the braziers, and for a moment the far wall seems to ripple like a desert mirage.'],
  interact: {
    W: () => Room.personAt(3, 2).talk().map(t => 'GATEKEEPER: ' + t),
    G: () => ['TOWER GUIDE', '1F  MIRAGE - Hall straight ahead, Duels to the west, Library to the east.', '2F  VISIONS - take the stairs in the Hall.', '3F  WEATHERLIGHT - one more floor up.', '4F  SAFIYA, the Burning Mirage - only for those who have beaten every duelist below.'],
  },
  look: { K: 'A potted palm from the oases of Jamuraa.', b: 'A bronze brazier. The fire inside never seems to burn down.', p: 'A tall amphora painted with turquoise bands.', U: 'A bench for visitors.' },
};
const MIR_HALL = {
  id: 'mir_hall', name: 'HALL OF ZHALFIR', music: 'tower',
  map: ['#1#2#3##^^^^##4#5#6#', '........^^^^........', '........^EE^........', '....................', '....................', '..g..............g..', 'D..................D', '.........oo.........', '....................', '..A..............V..', '....................', '.........DD.........'],
  doors: [{ cell: [0, 6], to: 'mir_duel', px: 18, py: 6, dir: 'left' }, { cell: [19, 6], to: 'mir_library', px: 1, py: 6, dir: 'right' }, { cell: [9, 11], to: 'mir_entrance', px: 9, py: 1, dir: 'down' }, { cell: [10, 11], to: 'mir_entrance', px: 10, py: 1, dir: 'down' }, { cell: [9, 2], to: 'vis_hall', px: 9, py: 10, dir: 'up' }, { cell: [10, 2], to: 'vis_hall', px: 10, py: 10, dir: 'up' }],
  drawBg: () => drawMirHallBg(),
  anim: (g, t) => { drawBrazierFlame(g, 152, 104, t); },
  welcome: () => ['The HALL OF ZHALFIR. Tapestries tell the story of Jamuraa. Stand below one and press A to read it.'],
  interact: Object.assign({
    '^': () => ['The staircase. Walk up the middle to reach 2F, VISIONS.'],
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
Object.assign(WORLD_NODES.mir, { desc: 'Zhalfir. 1F MIRAGE, 2F VISIONS, 3F WEATHERLIGHT', open: true, tower: drawMirageTower, enter: () => Room.goto('mir_entrance', 9, 10, 'up') });

// ============ 2F VISIONS and 3F WEATHERLIGHT ============
// Decks: the Visions and Weatherlight theme decks made for Magic Online (verified card-for-card against mtg.wtf).
Object.assign(DECK_INFO, {
  legionofglory: { col: 'W', cols: ['W'], name: 'LEGION OF GLORY', theme: 'Soldiers, knights & combat tricks', kind: 'theme deck', set: 'VISIONS' },
  savagestompdown: { col: 'G', cols: ['R', 'G'], name: 'SAVAGE STOMPDOWN', theme: 'Cyclopes, drakes & jungle beasts', kind: 'theme deck', set: 'VISIONS' },
  unnaturalforces: { col: 'U', cols: ['U', 'B'], name: 'UNNATURAL FORCES', theme: 'Man-o\'-War, Nekrataal & dirty tricks', kind: 'theme deck', set: 'VISIONS' },
  wildeyedfrenzy: { col: 'R', cols: ['R'], name: 'WILD-EYED FRENZY', theme: 'A goblin horde and Fireblast', kind: 'theme deck', set: 'VISIONS' },
  airforces: { col: 'U', cols: ['W', 'U'], name: 'AIR FORCES', theme: 'Flyers, Ophidians & counterspells', kind: 'theme deck', set: 'WEATHERLIGHT' },
  deadandalive: { col: 'B', cols: ['B'], name: 'DEAD AND ALIVE', theme: 'Graveyard creatures & Crypt Rats', kind: 'theme deck', set: 'WEATHERLIGHT' },
  fieryfury: { col: 'R', cols: ['R'], name: 'FIERY FURY', theme: 'Burn, burn and more burn', kind: 'theme deck', set: 'WEATHERLIGHT' },
  gatecrasher: { col: 'G', cols: ['R', 'G'], name: 'GATECRASHER', theme: 'Cumulative upkeep beasts & Wall of Roots', kind: 'theme deck', set: 'WEATHERLIGHT' },
});
const DECK_ORDER6 = ['legionofglory', 'savagestompdown', 'unnaturalforces', 'wildeyedfrenzy'];
const DECK_ORDER7 = ['airforces', 'deadandalive', 'fieryfury', 'gatecrasher'];
const NPCS6 = [
  { deck: 'legionofglory', name: 'IMANI', hi: 'One soldier is nothing. A legion that fights as one is unstoppable. Ready?' },
  { deck: 'savagestompdown', name: 'KOFI', hi: 'My cyclopes hit hard and my drakes spit fire. Try not to get stepped on.' },
  { deck: 'unnaturalforces', name: 'ZURI', hi: 'Man-o\'-War sends your creature home. Nekrataal sends it to the grave. Pick one.' },
  { deck: 'wildeyedfrenzy', name: 'GRIX', hi: 'GOBLINS! MORE GOBLINS! And when they run out... FIREBLAST!' },
];
const NPCS7 = [
  { deck: 'airforces', name: 'SKYE', hi: 'From the deck of a skyship, everything below looks like a target.' },
  { deck: 'deadandalive', name: 'MORDA', hi: 'My creatures feed on the graveyard. Lucky for them, you\'re about to fill it.' },
  { deck: 'fieryfury', name: 'EMBER', hi: 'Incinerate, Fireblast, Cone of Flame... I hope you brought a lot of life.' },
  { deck: 'gatecrasher', name: 'ROOK', hi: 'My beasts get hungrier every turn. Better finish this before they eat me too.' },
];
Object.assign(HEADS2, { IMANI: HEADS2.CELESTE, KOFI: HEADS2.BLAZE, ZURI: HEADS2.NOX_LONG, GRIX: HEADS2.FERN, SKYE: HEADS2.MARIN, MORDA: HEADS2.NOX, EMBER: HEADS2.BLAZE, ROOK: HEADS2.WARDEN });
Object.assign(CHAR, {
  IMANI: { body: 'armor', h: '#201010', s: '#7a4828', c: '#f0e8d0', p: '#d0c098', a: '#e8c040', A: '#f8f0e0', o: '#3a2818' },
  KOFI: { body: 'shirt', h: '#140c08', s: '#6a3c20', c: '#c84828', p: '#4a6a28', a: '#58a040', o: '#2a1808' },
  ZURI: { body: 'cape', h: '#100c18', s: '#8a5838', c: '#283878', p: '#181028', a: '#7848a0', A: '#3858c0', o: '#100810' },
  GRIX: { glasses: false, body: 'stripes', h: '#c83828', s: '#88b048', c: '#c84828', p: '#5a3018', a: '#e8b030', o: '#2a1808' },
  SKYE: { body: 'shirt', h: '#e8d8a0', s: '#e8c0a0', c: '#3878c8', p: '#e8e0c8', a: '#f8f8f8', o: '#283858' },
  MORDA: { body: 'robe', h: '#e8e0e0', s: '#c8b8b0', c: '#302838', p: '#201820', a: '#6a8a58', A: '#6a8a58', o: '#100810' },
  EMBER: { body: 'dress', h: '#e05030', s: '#f0c8a0', c: '#c82820', p: '#601810', a: '#f8b030', o: '#401008' },
  ROOK: { body: 'armor', h: '#3a2410', s: '#b07850', c: '#4a7a38', p: '#5a4028', a: '#c84828', A: '#a06030', o: '#2a1808' },
});

const VIS_MECH_BOOKS = [
  ['CHARMS', ['Visions has a cycle of five CHARMS, one per color. Each is a cheap instant with three modes: pick one when you cast it.', 'CHAOS CHARM kills a Wall, deals 1 damage, or gives haste. HOPE CHARM gives first strike, gains 2 life, or destroys an Aura.']],
  ['ENTERS-THE-BATTLEFIELD CREATURES', ['MAN-O\'-WAR bounces a creature when it enters. NEKRATAAL destroys one. Visions made creatures that do something on arrival a staple.', 'ZURI\'s deck is built around them.']],
  ['FLANKING AND PHASING', ['Both Mirage mechanics are back in Visions. Ether Well, Vision Charm and friends play with them.']],
  ['RETURN-A-LAND CREATURES', ['BULL ELEPHANT and WATERSPOUT DJINN are big for their cost, but you must return lands to your hand to keep them.', 'Replaying those lands lets you trigger landfall... fifteen years too early.']],
  ['FIREBLAST', ['Instead of paying {4}{R}{R}, you may sacrifice two Mountains. Four damage for free is a great way to end a game.']],
  ['NEXT-UPKEEP CANTRIPS', ['Feral Instinct and Flare draw you a card at the start of the next turn, just like their Mirage cousins.']],
];
const VIS_LORE_BOOKS = [
  ['VISIONS (1997)', ['The second set of the Mirage block, released in February 1997. 167 cards, sold in 15-card boosters.']],
  ['THE WAR GOES ON', ['Jamuraa\'s nations are still at war. Zhalfir\'s legions march, and the jungles of Femeref grow wilder.']],
  ['GOBLINS OF JAMURAA', ['Goblin tribes live in the hills of Jamuraa. GOBLIN RECRUITER can stack the whole tribe on top of your library.']],
  ['THE ONLINE DECKS', ['Like Mirage, Visions got four theme decks only when it came to Magic Online.']],
];
const WTH_MECH_BOOKS = [
  ['CUMULATIVE UPKEEP', ['At the start of your upkeep, put an AGE counter on the permanent, then pay its cost once for each age counter. If you don\'t, sacrifice it.', 'UKTABI EFREET costs {G}, then {G}{G}, then {G}{G}{G}... ABOROTH takes -1/-1 counters instead, and MORINFEN costs life.']],
  ['HEART OF BOGARDAN', ['If you stop paying for the Heart, it erupts: it deals damage to a player and each creature they control.']],
  ['THE GRAVEYARD', ['Weatherlight cares about the top creature card of your graveyard. BARROW GHOUL eats one each turn, NECRATOG eats them to grow, MISTMOON GRIFFIN brings one back when it dies.']],
  ['OPHIDIAN', ['When OPHIDIAN attacks and isn\'t blocked, you may draw a card instead of dealing damage.']],
  ['WALL OF ROOTS', ['Wall of Roots makes {G} without tapping, once each turn, by putting a -0/-1 counter on itself. You can even do it on your opponent\'s turn.']],
  ['BURIED ALIVE', ['Put up to three creature cards from your library into your graveyard. Then NECROMANCY or STRANDS OF NIGHT brings them back.']],
];
const WTH_LORE_BOOKS = [
  ['WEATHERLIGHT (1997)', ['The third set of the Mirage block, released in June 1997. It starts a new story that runs through the Tempest block.']],
  ['THE SKYSHIP', ['The WEATHERLIGHT is a flying ship that can cross between planes. Its crew is searching for the pieces of a powerful legacy.']],
  ['GERRARD', ['Gerrard Capashen is the ship\'s reluctant hero. When the captain, Sisay, is kidnapped, the crew follows her trail to the plane of Rath.']],
  ['THE CREW', ['Hanna the navigator, Mirri the cat warrior, Tahngarth the minotaur, Ertai the young wizard, Crovax, Squee the goblin and Karn the silver golem.']],
];
const VIS_STORY = [
  ['LEGIONS', ['Zhalfir\'s soldiers fight shoulder to shoulder, and every one of them makes the others stronger.']],
  ['THE JUNGLE WAKES', ['In Femeref the beasts grow bigger, and the cyclopes come down from the hills.']],
  ['SHADOWS', ['Necromancers raise the dead, and nekrataal hunt in the dark.']],
  ['THE HORDE', ['A goblin tribe follows the smell of the fighting, looking for loot.']],
  ['CHARMS', ['Five charms, one for each color of magic, are sold in every market of Jamuraa.']],
  ['UP THE TOWER', ['The story goes on at the top floor: WEATHERLIGHT.']],
];
const WTH_STORY = [
  ['THE SHIP', ['A skyship built to cross between worlds, with a crew that doesn\'t always get along.']],
  ['THE LEGACY', ['Gerrard is meant to gather a legacy of ancient artifacts. He would rather be anywhere else.']],
  ['KIDNAPPED', ['Captain Sisay is taken by agents of Volrath, ruler of the dark plane of Rath.']],
  ['THE CHASE', ['The crew sets out to rescue her. The trail leads to the Stronghold, in TEMPEST.']],
  ['THE CREW', ['A navigator, a cat warrior, a minotaur, a wizard, a goblin and a silver golem.']],
  ['TO BE CONTINUED', ['The Weatherlight\'s journey continues in the Tempest block.']],
];

// ---------- art for the upper floors ----------
const VISPAL = { wall: ['#7a6890', '#584870', '#9a88b0', '#e8c040'], floor: ['#d8c8b0', '#b8a888', '#ecdcc4'], edge: ['#3a2848', '#e8c040'], carpet: ['#5a2878', '#3a1850', '#e8c040', '#8858b0'], acc: ['#5a2878', '#8858b0', '#3a1850'] };
const WTHPAL = { wall: ['#6a7888', '#4a5868', '#8a98a8', '#c8a040'], floor: ['#c8b898', '#a89878', '#dccca8'], edge: ['#283038', '#c8a040'], carpet: ['#284868', '#183048', '#c8a040', '#3870a0'], acc: ['#284868', '#3870a0', '#183048'] };
function stairsDown(x, label, cols) { R(x, INK, 142, 176, 36, 16); for (let s2 = 0; s2 < 3; s2++) { R(x, '#8a7858', 144 + s2, 178 + s2 * 4, 32 - s2 * 2, 3); hline(x, '#b8a888', 144 + s2, 178 + s2 * 4, 32 - s2 * 2); } drawMini(x, label, 152, 168, cols); }
function drawUpperHallBg(pal, motifs, top, upLabel = '3F WTH', downLabel = '1F') {
  const c = mkCanvas(320, 192), x = c.getContext('2d'), { tall = propPalm, small = propVase } = pal;
  floorFlag(x, 16, pal.floor);
  for (let r = 6; r < 46; r += 5) for (let i = 0; i < r * 6; i++) { const a = i / (r * 6) * Math.PI * 2; x.fillStyle = r % 2 ? pal.carpet[3] : '#e8c040'; x.fillRect(Math.round(160 + Math.cos(a) * r * 1.4), Math.round(112 + Math.sin(a) * r * 0.8), 1, 1); }
  carpet(x, 144, 112, 32, 64, pal.carpet);
  carpet(x, 4, 98, 120, 12, pal.carpet); carpet(x, 196, 98, 120, 12, pal.carpet);
  wallStone(x, pal.wall);
  if (top === 'stairs') { propStairs(x, 128, 64); carpet(x, 144, 40, 32, 24, pal.carpet); outlineRect(x, 200, 34, 42, 11, pal.carpet[3]); drawMini(x, upLabel, 206, 37, INK); }
  motifs.forEach(([m, cx, col]) => tapestry(x, cx * 16 + 1, 2, col, m));
  for (const wx of [100, 202]) stainedWindow(x, wx, 1, [pal.carpet[3], '#e8c040', '#58c8d8', '#c84828']);
  hline(x, '#e8c040', 0, 15, 320);
  sideEdges(x, pal.edge, [{ side: 'left', row: 6 }, { side: 'right', row: 6 }]);
  sideDoor(x, 'left', 6, pal.carpet.slice(0, 2)); sideDoor(x, 'right', 6, pal.carpet.slice(0, 2));
  drawMini(x, 'DUELS', 6, 82, '#f8f0d8'); drawMini(x, 'LIBRARY', 286, 82, '#f8f0d8');
  tall(x, 32, 64); tall(x, 272, 64);
  small(x, 32, 144); small(x, 272, 144);
  if (top !== 'stairs') { R(x, INK, 126, 18, 68, 30); R(x, '#283848', 127, 19, 66, 28); for (let i = 0; i < 30; i++) R(x, '#d8e0f0', 128 + ((i * 37) % 64), 20 + ((i * 11) % 26), 1, 1); drawSkyship(x, 160, 30); drawMini(x, 'WEATHERLIGHT', 134, 50, '#f8f0d8'); }
  propBrazier(x, 152, 88);
  stairsDown(x, downLabel, '#f8f0d8');
  return c;
}
function drawUpperDuelBg(pal, room, order) {
  const c = mkCanvas(320, 192), x = c.getContext('2d'), { tall = propPalm, small = propVase } = pal;
  floorParquet(x, 16, ['#d0a070', '#a87848', '#e8c090']);
  for (let k = 192; k < 320; k += 16) { R(x, pal.carpet[0], k, 98, 16, 12); R(x, pal.carpet[3], k, 99, 16, 1); R(x, '#e8c040', k, 98, 16, 1); R(x, '#e8c040', k, 109, 16, 1); }
  R(x, pal.carpet[0], 160, 34, 16, 46); R(x, '#e8c040', 160, 34, 1, 46); R(x, '#e8c040', 175, 34, 1, 46);
  wallTop(x, [pal.wall[1], '#e8c040', pal.edge[0], pal.wall[0]]);
  for (const wx of [40, 248]) archWindow(x, wx, 1, ['#58c8d8', '#b8f0f0']);
  sideEdges(x, pal.edge, [{ side: 'right', row: 6 }]);
  tall(x, 0, 0); tall(x, 304, 0);
  propDeckCounter(x, room.shelfX * 16, 16, order, pal.acc);
  for (const t of room.tables) propDuelTable(x, t.x * 16, t.row * 16, pal.acc, ['#6a3a20', '#9a6030', '#2a1808']);
  propBrazier(x, 152, 72);
  sideDoor(x, 'right', 6, pal.carpet.slice(0, 2));
  drawMini(x, 'HALL', 300, 82, '#f8f0d8');
  small(x, 0, 160); small(x, 304, 160);
  return c;
}
function drawUpperLibraryBg(pal, label) {
  const c = mkCanvas(320, 192), x = c.getContext('2d'), { tall = propPalm, small = propVase } = pal;
  floorParquet(x, 16, ['#c09060', '#9a6c40', '#dcb080']);
  carpet(x, 40, 52, 240, 40, pal.carpet);
  wallStone(x, [pal.wall[1], pal.edge[0], pal.wall[0], '#e8c040']);
  archWindow(x, 292, 1, ['#58c8d8', '#b8f0f0']);
  sideEdges(x, [pal.edge[0], '#e8c040'], [{ side: 'left', row: 6 }]);
  sideDoor(x, 'left', 6, pal.carpet.slice(0, 2)); drawMini(x, 'HALL', 2, 82, '#f8f0d8');
  propShelfRow(x, 16, 16, 7, 5); propShelfRow(x, 160, 16, 8, 9);
  propChalkboard(x, 128, 16, label);
  lightBeam(x, 292, 16, 12, 70);
  propShelfRow(x, 32, 128, 4, 17); propShelfRow(x, 192, 128, 4, 21);
  small(x, 32, 64); tall(x, 272, 48); propBrazier(x, 272, 112);
  propReadingTable(x, 80, 64); propReadingTable(x, 176, 64);
  propCatalog(x, 0, 144); propDeckDesk(x, 32, 144); propReadingTable(x, 208, 144);
  propCandelabra(x, 128, 160); propPlantTall(x, 288, 160);
  propVending(x, 304, 144, pal.acc, ['#e8c040', '#58c8d8', '#c84828'], label);
  return c;
}

// ---------- rooms (2F and 3F share one layout) ----------
function upperFloor(o) {
  const [tallIs, smallIs] = o.pal.names || ['A potted palm.', 'An amphora.'];
  const hall = {
    id: o.id + '_hall', name: o.floor + '  ' + o.setName, music: 'tower',
    map: o.top === 'stairs'
      ? ['#1#2#3##^^^^##4#5#6#', '........^^^^........', '........^EE^........', '....................', '....................', '..g..............g..', 'D..................D', '.........oo.........', '....................', '..A..............V..', '....................', '.........EE.........']
      : ['#1#2#3##SSSS##4#5#6#', '........SSSS........', '....................', '....................', '....................', '..g..............g..', 'D..................D', '.........oo.........', '....................', '..A..............V..', '....................', '.........EE.........'],
    doors: [{ cell: [0, 6], to: o.id + '_duel', px: 18, py: 6, dir: 'left' }, { cell: [19, 6], to: o.id + '_library', px: 1, py: 6, dir: 'right' },
      { cell: [9, 11], to: o.down, px: 9, py: 3, dir: 'down' }, { cell: [10, 11], to: o.down, px: 10, py: 3, dir: 'down' }]
      .concat(o.top === 'stairs' ? [{ cell: [9, 2], to: o.up, px: 9, py: 10, dir: 'up' }, { cell: [10, 2], to: o.up, px: 10, py: 10, dir: 'up' }] : []),
    drawBg: () => drawUpperHallBg(o.pal, o.motifs, o.top, o.upLabel, o.downLabel),
    anim: (g, t) => { drawBrazierFlame(g, 152, 88, t); },
    welcome: () => o.welcome,
    interact: Object.assign({
      '^': () => [o.upText || 'The staircase up to 3F, WEATHERLIGHT.'],
      S: () => o.window || ['A WINDOW ONTO THE SKY', 'A model of the skyship WEATHERLIGHT hangs in front of a painted night sky.', 'This is the top of the Mirage Tower.'],
      o: () => o.brazier,
      g: () => [tallIs], A: () => [smallIs], V: () => [smallIs],
    }, Object.fromEntries(o.story.map((s2, i) => [String(i + 1), () => bookDialog(s2, 'A tapestry: ')]))),
  };
  const duel = {
    id: o.id + '_duel', name: o.floor + '  DUELING COURT', music: 'room2',
    map: ['####################', 'g.......SSSS.......g', '....................', '...NN..........NN...', '...TT..........TT...', '.........b..........', '...................D', '....................', '...NN..........NN...', '...TT..........TT...', 'p..................K', '....................'],
    tables: [{ npc: 0, row: 4, x: 3 }, { npc: 1, row: 4, x: 15 }, { npc: 2, row: 9, x: 3 }, { npc: 3, row: 9, x: 15 }],
    npcs: () => o.npcs, decks: o.order, shelfX: 8,
    doors: [{ cell: [19, 6], to: o.id + '_hall', px: 1, py: 6, dir: 'right' }],
    anim: (g, t) => { drawBrazierFlame(g, 152, 72, t); },
    welcome: () => [o.floor + ' DUELING COURT.', 'The duelists here play the four ' + o.setName + ' theme decks. You can borrow any of them from the counter at the back.'],
    look: { g: tallIs, b: 'A brazier on a plinth.', p: smallIs, K: smallIs },
  };
  duel.drawBg = () => drawUpperDuelBg(o.pal, duel, o.order);
  const library = {
    id: o.id + '_library', name: o.floor + '  LIBRARY', music: 'library', set: o.set,
    map: ['####################', '.BBBBBBBccBBBBBBBB..', '....................', '....................', '..w..tt.....tt...c..', '....................', 'D...................', '.................v..', '..BBBB......BBBB....', 'Y.QQ.........ww....V', '........n.........PV', '....................'],
    doors: [{ cell: [0, 6], to: o.id + '_hall', px: 18, py: 6, dir: 'left' }],
    people: [{ name: 'SCHOLAR', x: 10, y: 3, dir: 'down', talk: () => ['Welcome to the ' + o.floor + ' library.', 'The back wall explains the mechanics of ' + o.setName + '. The shelves in the middle tell its story.', 'The machine by the window sells ' + o.setName + ' boosters, and the desk lets you build decks.'] }],
    drawBg: () => drawUpperLibraryBg(o.pal, o.short),
    welcome: () => ['The ' + o.floor + ' LIBRARY. Scrolls and books about ' + o.setName + '.'],
    interact: {
      B: (fx, fy) => {
        if (fy === 1) { const i = fx <= 7 ? fx - 1 : fx - 3; return bookDialog(o.mech[Math.max(0, Math.min(o.mech.length - 1, i))]); }
        const i = fx <= 5 ? fx - 2 : 4 + fx - 12; return bookDialog(o.lore[Math.max(0, Math.min(o.lore.length - 1, i))]);
      },
      c: (fx, fy) => fy === 1 ? [o.chalk] : [tallIs],
      Q: () => new DeckMenu(), Y: () => new CollectionView(),
      w: () => [smallIs], v: () => ['A brazier.'], t: () => ['A reading table.'], n: () => ['A brass candelabra.'],
    },
    look: { P: 'A potted fern by the window.' },
  };
  return { [hall.id]: hall, [duel.id]: duel, [library.id]: library };
}
Object.assign(ROOMS, upperFloor({ id: 'vis', floor: '2F', setName: 'VISIONS', set: 'vis', short: 'VIS', pal: VISPAL, top: 'stairs', up: 'wth_hall', down: 'mir_hall',
  npcs: NPCS6, order: DECK_ORDER6, mech: VIS_MECH_BOOKS, lore: VIS_LORE_BOOKS, story: VIS_STORY,
  motifs: [['horse', 1, '#c8a040'], ['flame', 3, '#5a2840'], ['skull', 5, '#303038'], ['goblin', 14, '#8a5428'], ['charm', 16, '#5a2878'], ['clock', 18, '#3858a0']],
  welcome: ['2F: VISIONS. The air smells of incense, and the tapestries seem to move when you look away.'],
  brazier: ['A BRONZE BRAZIER', 'In the smoke you see a soldier, a cyclops, a man-o\'-war and a goblin with a torch.', 'Visions (February 1997) was the second set of the Mirage block.'],
  chalk: 'A chalkboard: "CHARMS: PICK ONE MODE WHEN YOU CAST IT."' }));
Object.assign(ROOMS, upperFloor({ id: 'wth', floor: '3F', setName: 'WEATHERLIGHT', set: 'wth', short: 'WTH', pal: WTHPAL, top: 'stairs', up: 'mir_top', upLabel: '4F TOP', upText: 'The staircase up to 4F, where SAFIYA, the leader of the Mirage Tower, holds court.', downLabel: '2F', down: 'vis_hall',
  npcs: NPCS7, order: DECK_ORDER7, mech: WTH_MECH_BOOKS, lore: WTH_LORE_BOOKS, story: WTH_STORY,
  motifs: [['ship', 1, '#284868'], ['seal', 3, '#6a6a6a'], ['amber', 5, '#8a5428'], ['skull', 14, '#303038'], ['flame', 16, '#7a3028'], ['eye', 18, '#5a2840']],
  welcome: ['3F: WEATHERLIGHT. Up the stairs, through a big window, you can almost hear the engines of a skyship.'],
  brazier: ['A BRASS BRAZIER', 'Its flames burn steady, like the engine of a ship that has to keep flying.', 'Weatherlight (June 1997) closed the Mirage block and began the story of the skyship.'],
  chalk: 'A chalkboard: "CUMULATIVE UPKEEP: ADD AN AGE COUNTER, THEN PAY FOR EACH ONE."' }));
