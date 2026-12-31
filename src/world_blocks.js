'use strict';
// ===================== 2F and 3F of the six block towers, and the leaders' rooms on top of all eight towers of Island 1 =====================

// ---------- centrepieces of the upper halls, around (cx, cy) like MID in world_planes.js ----------
const BLOCK_MID = {
  engine: (x, cx, cy) => { shade(x, cx, cy + 14, 22, 4); outlineRect(x, cx - 14, cy - 8, 28, 20, '#8a7050'); R(x, '#b8986c', cx - 13, cy - 7, 26, 3); for (let i = -11; i < 12; i += 5) R(x, '#5a4530', cx + i, cy - 2, 2, 2); outlineRect(x, cx - 10, cy - 20, 6, 13, '#70706a'); outlineRect(x, cx + 5, cy - 16, 6, 9, '#70706a'); pxEll(x, cx, cy + 4, 6, 6, INK); pxEll(x, cx, cy + 4, 5, 5, '#e87830'); pxEll(x, cx, cy + 5, 3, 3, '#f8d060'); for (const s of [-1, 1]) { outlineRect(x, cx + s * 17 - 2, cy + 2, 5, 13, '#70706a'); outlineRect(x, cx + s * 17 - 4, cy + 12, 9, 4, '#8a7050'); } },
  iceberg: (x, cx, cy) => { shade(x, cx, cy + 14, 24, 4); const w = [4, 8, 11, 13, 16, 17, 19, 20, 21, 22, 22, 21, 20]; w.forEach((k, i) => { R(x, INK, cx - k - 1, cy - 24 + i * 3, k * 2 + 3, 4); }); w.forEach((k, i) => { R(x, '#4870a0', cx - k, cy - 23 + i * 3, k * 2 + 1, 3); R(x, '#90c0e8', cx - k, cy - 23 + i * 3, 3, 3); }); pxEll(x, cx, cy - 2, 12, 9, '#1c2c50'); pxEll(x, cx - 4, cy - 4, 1, 2, '#c8f8d8'); pxEll(x, cx + 4, cy - 4, 1, 2, '#c8f8d8'); for (const a of [-9, -3, 3, 9]) vline(x, '#1c2c50', cx + a, cy + 4, 8); },
  throne: (x, cx, cy) => { shade(x, cx, cy + 14, 18, 4); for (const [d, h] of [[-13, 26], [13, 26], [-8, 34], [8, 34]]) spike(x, cx + d, cy + 14 - h, h, 0.12, '#2a1c24', '#4a343c', '#7a5860'); outlineRect(x, cx - 9, cy - 12, 19, 24, '#5a4048'); R(x, '#a02828', cx - 6, cy - 8, 13, 12); R(x, '#d04838', cx - 6, cy - 8, 13, 2); outlineRect(x, cx - 11, cy + 4, 23, 10, '#4a343c'); R(x, '#f07028', cx - 1, cy - 11, 3, 2); },
  portal: (x, cx, cy) => { shade(x, cx, cy + 14, 16, 4); pxEll(x, cx, cy - 6, 19, 20, INK); pxEll(x, cx, cy - 6, 18, 19, '#8a8a98'); pxEll(x, cx, cy - 6, 13, 14, INK); pxEll(x, cx, cy - 6, 12, 13, '#88c8f0'); x.save(); x.beginPath(); x.rect(cx - 14, cy - 2, 28, 12); x.clip(); pxEll(x, cx, cy - 6, 12, 13, '#58a848'); x.restore(); pxEll(x, cx - 4, cy - 2, 6, 3, '#78c060'); R(x, '#f8f8f8', cx + 2, cy - 14, 6, 2); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; gem(x, Math.round(cx + Math.cos(a) * 15), Math.round(cy - 6 + Math.sin(a) * 16), 2, '#e8c040', '#fff'); } plinth(x, cx - 14, cy + 9, 28, ['#6a6a78', '#a8a8b4']); },
  overlay: (x, cx, cy) => { plinth(x, cx - 11, cy + 6, 22, ['#6a5048', '#a08070']); pxEll(x, cx, cy - 9, 16, 16, INK); pxEll(x, cx, cy - 9, 15, 15, '#4880c8'); pxEll(x, cx + 6, cy - 14, 6, 5, '#58a848'); pxEll(x, cx + 8, cy - 3, 4, 4, '#58a848'); x.save(); x.beginPath(); x.rect(cx - 17, cy - 26, 17, 34); x.clip(); pxEll(x, cx, cy - 9, 15, 15, '#5a4048'); for (const [a, b] of [[-10, -14], [-5, -6], [-12, -4], [-4, -18]]) R(x, '#f07028', cx + a, cy + b, 3, 1); x.restore(); vline(x, INK, cx, cy - 24, 30); },
  keld: (x, cx, cy) => { shade(x, cx, cy + 14, 20, 4); pxEll(x, cx, cy + 6, 20, 9, INK); pxEll(x, cx, cy + 5, 19, 8, '#6a4a38'); pxEll(x, cx, cy + 3, 15, 5, '#2a1410'); for (const [d, h, c] of [[-9, 14, '#c83818'], [9, 13, '#c83818'], [-4, 22, '#e86020'], [5, 20, '#e86020'], [0, 28, '#f08828']]) spike(x, cx + d, cy + 5 - h, h, 0.2, '#a82810', c, '#f8d060'); },
  overlap: (x, cx, cy) => { shade(x, cx, cy + 14, 24, 4); pxEll(x, cx - 6, cy + 4, 18, 9, INK); pxEll(x, cx - 6, cy + 3, 17, 8, '#58a040'); pxEll(x, cx - 10, cy + 2, 5, 2, '#4880c8'); pxEll(x, cx + 7, cy - 2, 18, 9, INK); pxEll(x, cx + 7, cy - 3, 17, 8, '#6a5058'); for (const [d, h] of [[2, 14], [11, 20], [18, 11]]) spike(x, cx + d, cy - h - 1, h, 0.25, '#3a2830', '#5a4048', '#8a6870'); },
  legacy: (x, cx, cy) => { shade(x, cx, cy + 14, 14, 4); for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; for (let k = 14; k < 21; k++) R(x, '#f8e088', Math.round(cx + Math.cos(a) * k), Math.round(cy - 10 + Math.sin(a) * k), 1, 1); } plinth(x, cx - 12, cy + 6, 24, ['#8a6a30', '#d0a850']); outlineRect(x, cx - 5, cy - 4, 11, 11, '#a08850'); gem(x, cx, cy - 11, 11, '#f8e8a0', '#ffffff'); gem(x, cx - 11, cy + 1, 4, '#c83828', '#f8a890'); gem(x, cx + 11, cy + 1, 4, '#4878d0', '#b8d0f8'); },
  coffers: (x, cx, cy) => { shade(x, cx, cy + 14, 22, 4); outlineRect(x, cx - 20, cy - 4, 41, 19, '#38283c'); R(x, '#5a4060', cx - 19, cy - 3, 39, 2); outlineRect(x, cx - 20, cy - 16, 41, 9, '#483450'); for (const d of [-16, 0, 16]) { outlineRect(x, cx + d - 2, cy - 16, 5, 31, '#8a7038'); } pxEll(x, cx, cy - 6, 17, 3, '#9858c8'); pxEll(x, cx, cy - 6, 11, 2, '#d8a8f8'); outlineRect(x, cx - 4, cy + 1, 9, 8, '#d0a848'); R(x, INK, cx, cy + 3, 1, 3); },
  scales: (x, cx, cy) => { plinth(x, cx - 11, cy + 6, 22, ['#988848', '#e0d080']); R(x, INK, cx - 2, cy - 24, 5, 31); R(x, '#e8c040', cx - 1, cy - 24, 3, 30); for (let i = -18; i <= 18; i++) { const y = cy - 21 + Math.round(i * 0.14); R(x, INK, cx + i, y - 1, 1, 4); R(x, '#e8c040', cx + i, y, 1, 2); } for (const s of [-1, 1]) { const px = cx + s * 17, py = cy - 19 + s * 2; for (let i = 0; i < 11; i++) { R(x, '#a08830', px - Math.round(i * 0.7), py + i, 1, 1); R(x, '#a08830', px + Math.round(i * 0.7), py + i, 1, 1); } pxEll(x, px, py + 13, 9, 4, INK); pxEll(x, px, py + 12, 8, 3, '#e8c040'); } pxEll(x, cx + 17, cy - 8, 3, 3, '#c8d0e8'); R(x, '#f8f8f8', cx - 20, cy - 12, 6, 2); },
  tank: (x, cx, cy) => { shade(x, cx, cy + 14, 16, 4); outlineRect(x, cx - 13, cy + 7, 27, 8, '#686870'); outlineRect(x, cx - 13, cy - 26, 27, 6, '#686870'); outlineRect(x, cx - 11, cy - 21, 23, 29, '#58b0a0'); R(x, '#90e0d0', cx - 9, cy - 19, 2, 25); pxEll(x, cx + 1, cy - 12, 4, 5, '#8a5838'); for (let i = 0; i < 14; i++) R(x, '#8a5838', cx + 1 + Math.round(Math.sin(i / 2.5) * 4), cy - 8 + i, 3 - (i >> 3), 1); R(x, '#f8e060', cx + 2, cy - 13, 2, 1); for (const [a, b] of [[-5, -4], [6, 0], [-3, 3]]) R(x, '#d8f8f0', cx + a, cy + b, 1, 1); },
  dragonskull: (x, cx, cy) => { shade(x, cx, cy + 14, 24, 4); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { R(x, INK, cx + s * (10 + i) - 1, cy - 12 - Math.round(i * i / 18), 3, 6 - (i >> 2)); R(x, '#c8b890', cx + s * (10 + i), cy - 11 - Math.round(i * i / 18), 2, 4 - (i >> 2)); } pxEll(x, cx, cy - 6, 14, 10, INK); pxEll(x, cx, cy - 6, 13, 9, '#e8dcc0'); outlineRect(x, cx - 8, cy, 17, 14, '#e8dcc0'); pxEll(x, cx - 6, cy - 6, 3, 3, '#301810'); pxEll(x, cx + 6, cy - 6, 3, 3, '#301810'); R(x, '#f07028', cx - 7, cy - 6, 2, 1); R(x, '#f07028', cx + 5, cy - 6, 2, 1); for (let i = -6; i < 8; i += 4) { R(x, INK, cx + i, cy + 9, 3, 6); R(x, '#f8f4e8', cx + i, cy + 9, 2, 5); } R(x, '#301810', cx - 3, cy + 2, 2, 3); R(x, '#301810', cx + 2, cy + 2, 2, 3); },
};

// ---------- 2F and 3F: the tower's own furniture in the colours of the set ----------
function planeUpper(o, i) {
  const set = o.sets[i], U = UPPER_FLOORS[set], S = BLOCK_SETS[set], F = SET_FLOOR[set], last = i === o.sets.length - 1, floor = `${i + 1}F`, short = set.toUpperCase(), boss = LEADERS[o.id], P = o.pal;
  const tinted = P.wall.map((c, k) => k === 3 ? U.carpet[2] : hexMix(c, U.tint, 0.5));
  const v = Object.assign({}, o, { pal: Object.assign({}, P, { wall: tinted, floor: P.floor.map(c => hexMix(c, U.tint, 0.16)), edge: [P.edge[0], U.carpet[2]], carpet: U.carpet, acc: [U.carpet[0], U.carpet[3], U.carpet[1]], glass: U.glass }), motifs: U.motifs });
  const upLabel = last ? `${i + 2}F TOP` : `${i + 2}F ${o.sets[i + 1].toUpperCase()}`, up = last ? o.id + '_top' : o.sets[i + 1] + '_hall', down = o.sets[i - 1] + '_hall';
  const hall = {
    id: set + '_hall', name: `${floor}  ${S.name}`, music: 'tower',
    map: ['#1#2#3##^^^^##4#5#6#', '........^^^^........', '........^EE^........', '....................', '....................', '..g..............g..', 'D........oo........D', '........oooo........', '....................', '..g..............g..', '....................', '.........EE.........'],
    doors: [{ cell: [0, 6], to: set + '_duel', px: 18, py: 6, dir: 'left' }, { cell: [19, 6], to: set + '_library', px: 1, py: 6, dir: 'right' }, { cell: [9, 11], to: down, px: 9, py: 3, dir: 'down' }, { cell: [10, 11], to: down, px: 10, py: 3, dir: 'down' }].concat(stairsUp(up)),
    drawBg: () => planeHallBg(v, { up: upLabel, down: `${i}F`, mid: BLOCK_MID[U.mid] }), welcome: () => [U.welcome],
    interact: Object.assign({ '^': () => [last ? `The staircase up to ${i + 2}F, where ${boss.name} is waiting.` : `The staircase up to ${i + 2}F, ${BLOCK_SETS[o.sets[i + 1]].name}.`], o: () => U.centre.concat([`${titleCase(S.name)} came out in ${S.date}.`]), g: () => [o.corner] },
      Object.fromEntries(U.story.map((b, k) => [String(k + 1), () => bookDialog(b, 'A tapestry: ')]))),
  };
  const lib = {
    id: set + '_library', name: `${floor}  LIBRARY`, music: 'library', set,
    map: ['####################', '.BBBBBBBccBBBBBBBB..', '....................', '....................', '..w..tt.....tt...w..', '....................', 'D...................', '.................w..', '..BBBB......BBBB....', 'Y.QQ.........tt...wV', '........n.........wV', '....................'],
    doors: [{ cell: [0, 6], to: set + '_hall', px: 18, py: 6, dir: 'left' }],
    people: [{ name: 'SCHOLAR', x: 10, y: 3, dir: 'down', talk: () => [`Welcome to the ${floor} library.`, `The back wall explains the mechanics of ${titleCase(S.name)}. The shelves in the middle are about the set itself.`, `The machine by the window sells ${titleCase(S.name)} boosters, and the desk lets you build decks.`] }],
    drawBg: () => planeLibraryBg(v, S.pack, short), welcome: () => [`The ${floor} LIBRARY. Everything here is about ${S.name}.`],
    interact: { B: (fx, fy) => fy === 1 ? shelfPick(U.mech, fx <= 7 ? fx - 1 : fx - 3, 15) : shelfPick(U.lore, fx <= 5 ? fx - 2 : fx - 8, 8), c: () => [`A chalkboard: "${U.chalk}"`], Q: () => new DeckMenu(), Y: () => new CollectionView(), t: () => ['A reading table.'], n: () => ['A brass candelabra.'] },
    look: { w: o.corner },
  };
  return { [hall.id]: hall, [set + '_duel']: duelRoom(v, set, floor, S.name, F), [lib.id]: lib };
}
const shelfPick = (books, i, n) => bookDialog(books[Math.min(books.length - 1, Math.floor(i * books.length / n))]);
for (const o of PLANES) if (SET_FLOOR[o.sets[0]]) for (let i = 1; i < o.sets.length; i++) Object.assign(ROOMS, planeUpper(o, i));

// ---------- medals (one per tower of Island 1) ----------
const ISLAND1 = ['ice', 'mir', 'tmp', 'usg', 'mmq', 'inv', 'ody', 'ons'];
const GOLD_MED = ['#e8b030', '#f8e078', '#986018'], SILVER_MED = ['#b0b8c8', '#f0f4fc', '#606878'];
const emblemTree = (x, cx, cy, col = '#d8f0a8') => { for (let i = 0; i < 7; i++) { const w = [0, 1, 2, 1, 3, 4, 2][i]; R(x, col, cx - w, cy - 5 + i, w * 2 + 1, 1); } vline(x, col, cx, cy + 2, 4); hline(x, col, cx - 2, cy + 5, 5); };
const emblemSunset = (x, cx, cy) => { pxEll(x, cx, cy, 2.5, 2.5, '#f8e078'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; R(x, '#f8e078', Math.round(cx + Math.cos(a) * 5), Math.round(cy + Math.sin(a) * 5), 1, 1); } };
const planeOf = (id) => PLANES.find(o => o.id === id);
const MEDALS = {
  ice: { name: 'GLACIER MEDAL', rim: SILVER_MED, col: ['#305888', '#4880b8'] }, mir: { name: 'MIRAGE MEDAL', rim: GOLD_MED, col: ['#1a8078', '#30b0a0'], emblem: emblemSunset },
  tmp: { name: 'STRONGHOLD MEDAL', rim: GOLD_MED, col: ['#8a2818', '#c84828'] }, usg: { name: 'YAVIMAYA MEDAL', rim: GOLD_MED, col: ['#2e5a28', '#4a8a40'], emblem: emblemTree },
  mmq: { name: 'REBEL MEDAL', rim: GOLD_MED, col: ['#a02840', '#d04860'] }, inv: { name: 'COALITION MEDAL', rim: SILVER_MED, col: ['#384878', '#5870a8'] },
  ody: { name: 'PIT MEDAL', rim: SILVER_MED, col: ['#6a4028', '#a06840'] }, ons: { name: 'WARCHIEF MEDAL', rim: GOLD_MED, col: ['#4a6a28', '#78a040'] },
};
// 40x44: ribbon, scalloped rim, enamel centre with the tower's emblem at double size. Not won yet: a dark blank
const _medals = {};
function medalArt(t, won = true) {
  const im = won && FlowArt.img['medal_' + t]; if (im) { const k = 'painted ' + t; if (!_medals[k]) (_medals[k] = mkCanvas(40, 44)).getContext('2d').drawImage(im, -4, -5); return _medals[k]; }
  const key = t + won; if (_medals[key]) return _medals[key];
  const c = mkCanvas(40, 44), x = c.getContext('2d'), M = MEDALS[t], rim = won ? M.rim : ['#585460', '#6c6874', '#3c3844'], col = won ? M.col : ['#48444f', '#524e5a'];
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { R(x, INK, 20 + s * (5 + (i >> 2)) - 5, i, 10, 1); R(x, won ? (s < 0 ? M.col[0] : M.col[1]) : '#48444f', 20 + s * (5 + (i >> 2)) - 4, i, 8, 1); if (won) R(x, '#f8f0d8', 20 + s * (5 + (i >> 2)) - 1, i, 2, 1); }
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; pxEll(x, Math.round(20 + Math.cos(a) * 14), Math.round(27 + Math.sin(a) * 14), 3, 3, INK); }
  pxEll(x, 20, 27, 15, 15, INK); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; pxEll(x, Math.round(20 + Math.cos(a) * 14), Math.round(27 + Math.sin(a) * 14), 2, 2, i > 5 && i < 10 ? rim[1] : rim[0]); }
  pxEll(x, 20, 27, 14, 14, rim[0]); pxEll(x, 19, 26, 13, 13, rim[1]); pxEll(x, 21, 28, 13, 13, rim[2]); pxEll(x, 20, 27, 13, 13, rim[0]); pxEll(x, 20, 27, 11, 11, INK); pxEll(x, 20, 27, 10, 10, col[0]); pxEll(x, 18, 24, 6, 5, col[1]);
  if (won) { const e = mkCanvas(16, 16), g = e.getContext('2d'), p = planeOf(t); (M.emblem || p.emblem)(g, 8, 8); x.imageSmoothingEnabled = false; x.drawImage(e, 0, 0, 16, 16, 12, 19, 16, 16); x.save(); x.globalAlpha = 0.6; x.fillStyle = '#fff'; x.fillRect(12, 18, 3, 1); x.fillRect(11, 19, 2, 2); x.restore(); }
  else drawText(x, '?', 18, 23, '#7c7886');
  return _medals[key] = c;
}
const medalCount = () => ISLAND1.filter(t => SAVE.medals[t]).length;
function winMedal(t) {
  if (SAVE.medals[t]) return; SAVE.medals[t] = true; SAVE.awards.push(t); if (hasTicket()) SAVE.awards.push('ticket');
}
const hasTicket = () => medalCount() === ISLAND1.length;
// 96x44 boarding ticket for the skyship
let _ticket = null;
function ticketArt() {
  if (_ticket) return _ticket; const c = mkCanvas(96, 44), x = c.getContext('2d');
  outlineRect(x, 0, 0, 96, 44, '#f0dca8'); R(x, '#d8b870', 1, 38, 94, 5); R(x, '#fff4d0', 1, 1, 94, 1); for (let y = 3; y < 42; y += 4) R(x, INK, 70, y, 1, 2);
  for (const y of [0, 43]) pxEll(x, 70, y, 3, 3, 'rgba(0,0,0,0)'); R(x, '#284878', 3, 3, 64, 9); drawMini(x, 'SKYSHIP TICKET', 7, 5, '#f8f0d8');
  drawMini(x, 'DOMINARIA', 6, 15, INK); drawMini(x, 'TO ISLAND 2', 6, 23, '#a03828'); drawMini(x, 'ANY SEAT', 6, 31, '#806840');
  x.save(); x.translate(83, 21); x.scale(0.62, 0.62); drawSkyship(x, 0, 0); x.restore(); drawMini(x, '1', 91, 5, '#a03828');
  for (let i = 0; i < 16; i++) R(x, INK, 74 + i, 33, i % 3 === 1 ? 0 : 1, 5);
  return _ticket = c;
}
// full-screen award, shown once per medal right after the duel (and once for the ticket)
class AwardView {
  constructor(what) { this.what = what; this.t = 0; this.done = false; Sound.sfx('medal'); }
  update() { this.t++; if (this.t > 60 && (Input.p('a') || Input.p('b') || Input.p('start'))) { Sound.sfx('select'); this.done = true; } }
  draw() {
    const T = this.what === 'ticket', M = T ? { col: ['#284878', '#4878b0'], name: 'SKYSHIP TICKET' } : MEDALS[this.what], art = T ? ticketArt() : medalArt(this.what), k = Math.min(1, this.t / 24), z = T ? 2 : 3;
    R(ctx, M.col[0], 0, 0, 320, 200);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + this.t / 90; ctx.fillStyle = i & 1 ? M.col[1] : M.col[0]; ctx.beginPath(); ctx.moveTo(160, 78); ctx.arc(160, 78, 240, a, a + 0.2); ctx.fill(); }
    const w = Math.round(art.width * z * k), h = Math.round(art.height * z * k), spin = T || this.t > 48 ? 1 : Math.abs(Math.cos(this.t / 48 * Math.PI * 3));
    ctx.drawImage(art, 160 - Math.round(w * spin / 2), 78 - (h >> 1), Math.max(1, Math.round(w * spin)), h);
    if (this.t > 48) for (let i = 0; i < 9; i++) { const q = (this.t + i * 23) % 60; if (q < 12) { const sx = 90 + (i * 47) % 140, sy = 20 + (i * 31) % 110; ctx.fillStyle = '#fff'; ctx.fillRect(sx, sy, 1, 1); if (q > 3 && q < 9) { ctx.fillRect(sx - 2, sy, 5, 1); ctx.fillRect(sx, sy - 2, 1, 5); } } }
    box(ctx, 20, 152, 280, 40);
    const head = T ? 'You got the SKYSHIP TICKET!' : `You won the ${M.name}!`, n = medalCount();
    const sub = T ? 'All eight medals! The skyship will take you to Island 2.' : n === ISLAND1.length ? `Medals: ${n}/${ISLAND1.length}. That's all of them!` : `Medals: ${n}/${ISLAND1.length}. START > MEDALS shows them all.`;
    drawText(ctx, head, 160 - (richWidth(head) >> 1), 160, PAL.frame); wrapRich(sub, 264).forEach((l, i) => drawText(ctx, l, 160 - (richWidth(l) >> 1), 172 + i * 9, PAL.ink));
  }
}
// START > MEDALS
class MedalCase {
  constructor() { this.sel = 0; this.done = false; }
  update() {
    const go = (d) => { const s = this.sel + d; if (s >= 0 && s < 8) { this.sel = s; Sound.sfx('move'); } };
    if (Input.p('left')) go(-1); else if (Input.p('right')) go(1); else if (Input.p('up')) go(-4); else if (Input.p('down')) go(4);
    if (pA() || pB() || Input.p('start')) this.done = true;
  }
  draw() {
    for (let y = 0; y < 200; y += 10) { R(ctx, (y / 10) & 1 ? '#5a3820' : '#643f26', 0, y, 320, 10); R(ctx, '#43280f', 0, y + 9, 320, 1); }
    R(ctx, '#202030', 0, 0, 320, 16); R(ctx, '#e8b030', 0, 15, 320, 1); drawText(ctx, 'MEDALS OF ISLAND 1', 6, 4, '#fffbf0'); const n = `${medalCount()}/${ISLAND1.length}`; drawText(ctx, n, 314 - richWidth(n), 4, '#fffbf0');
    outlineRect(ctx, 8, 22, 304, 122, '#3a1420'); for (let y = 26; y < 142; y += 6) for (let k = 12 + (y % 12 ? 3 : 0); k < 310; k += 6) R(ctx, '#46202c', k, y, 1, 1);
    ISLAND1.forEach((t, i) => {
      const x = 28 + (i % 4) * 74, y = 27 + (i >> 2) * 60, won = !!SAVE.medals[t]; if (i === this.sel) { ctx.strokeStyle = blinkOn() ? '#f8d840' : '#c89820'; ctx.lineWidth = 1; ctx.strokeRect(x - 7.5, y - 2.5, 55, 57); }
      ctx.drawImage(medalArt(t, won), x, y); const s = TOWERS[t].name.replace(/ TOWER$/, '').replace('MERCADIAN', 'MASQUES'); drawMini(ctx, s, x + 20 - (miniWidth(s) >> 1), y + 47, won ? '#f8e078' : '#9a8088');
    });
    const t = this.sel === undefined ? null : ISLAND1[this.sel], won = SAVE.medals[t], L = LEADERS[t], left = towerLeft(t);
    box(ctx, 8, 148, hasTicket() ? 200 : 304, 40); drawText(ctx, won ? MEDALS[t].name : '???', 16, 154, PAL.frame);
    const info = won ? `Won from ${L.name}, ${titleCase(L.title)}.` : left ? `${TOWERS[t].name}: beat ${left} more duelist${left > 1 ? 's' : ''} to meet its leader.` : `${TOWERS[t].name}: ${L.name} is waiting on the top floor.`;
    wrapRich(info, hasTicket() ? 184 : 288).slice(0, 2).forEach((l, i) => drawText(ctx, l, 16, 165 + i * 9, PAL.ink));
    if (hasTicket()) ctx.drawImage(ticketArt(), 214, 146);
    drawMini(ctx, 'ARROWS: LOOK   B: BACK', 8, 192, '#f8f0d8');
  }
}

// ---------- the leaders' rooms ----------
const MIR_STYLE = { id: 'mir', block: 'Mirage block', sets: ['mir', 'vis', 'wth'], prop: (x, a, b) => propPalm(x, a, b), corner: 'A potted palm, taller than the ones downstairs.', emblem: emblemSunset, view: 'desert',
  pal: { wall: MIRPAL.wall, floor: ['#e8d4a8', '#c8ac7c', '#f8e8c4'], edge: MIRPAL.edge, carpet: MIRPAL.carpet, acc: ['#1a8078', '#30b0a0', '#105850'], glass: ['#58c8d8', '#b8f0f0'] } };
const USG_STYLE = { id: 'usg', block: 'Urza block', sets: ['usg', 'ulg', 'uds'], prop: (x, a, b) => PROP.coppertree(x, a, b), corner: 'A living tree, growing up through a gap in the machinery.', emblem: emblemTree, view: 'forest',
  pal: { wall: ['#4a5a48', '#2e3a2c', '#6a7a64', '#d0a848'], floor: ['#c4ccb0', '#98a488', '#dce4c8'], edge: ['#1a2418', '#d0a848'], carpet: ['#3a5a28', '#243a18', '#d0a848', '#5a8040'], acc: ['#3a5a28', '#5a8040', '#243a18'], glass: ['#a8e078', '#e8f8c8'] } };
const TOP_TEXT = {
  ice: ['the top of the Ice Age Tower. The roof is glass, and above it the sky is full of green light.', ['THE AURORA', 'Curtains of green light over an endless glacier. On clear nights BOREAS opens the window. Nobody visits on clear nights.']],
  mir: ['the top of the Mirage Tower. It\'s as hot as noon up here, and the horizon won\'t stay still.', ['THE DESERT', 'Dunes as far as you can see, and a city on the horizon that was a little further left a moment ago.']],
  tmp: ['the top of the Tempest Tower. The windows shake, and the floor slowly flows from one wall to the other.', ['THE STORM OVER RATH', 'Pale lightning jumps between towers of flowstone. IGNIS says it\'s a nice day.']],
  usg: ['the top of Urza\'s Tower. The machines end here, and a forest begins.', ['YAVIMAYA', 'Trees taller than the tower, and all of them seem to lean in to watch the duel.']],
  mmq: ['the top of the Mercadian Tower, once a merchant prince\'s penthouse. The Rebels kept the curtains.', ['MERCADIA CITY', 'Rooftops, awnings and flags. From here you can see that the mountain gets thinner toward the bottom.']],
  inv: ['the top of the Invasion Tower. Maps cover the floor, and every one of them has been used.', ['THE COALITION FLEET', 'Five flags fly side by side over the harbor. The Weatherlight passes in front of the sun.']],
  ody: ['the top of the Odyssey Tower, high above the pits. You can hear the crowd all the way up here.', ['THE PITS', 'A ring of torches, sand, and thousands of tiny people shouting. Some of them are shouting your name. Possibly.']],
  ons: ['the top of the Onslaught Tower. It smells of goblin. There are a lot of rocks.', ['THE KROSAN FOREST', 'The trees have grown past the window since yesterday. Something out there is bigger than the trees.']],
};
// painted view behind the leader: sky, horizon and something of the plane, 126 x 28
function leaderView(x, o, x0, y0) {
  const W = 126, H = 28, v = o.view || o.id, [sky, sky2, land, land2] = { ice: ['#0c1838', '#1c3058', '#a8c8e0', '#e8f8ff'], desert: ['#f0a850', '#f8d890', '#d89850', '#f0c078'], tmp: ['#4a4460', '#786c88', '#a88c70', '#d0b898'], forest: ['#88c8b8', '#c8e8c8', '#2c5a30', '#4a8a40'], mmq: ['#58a0c8', '#a8d8e8', '#c8a068', '#e8c890'], inv: ['#5878b8', '#a8c0e8', '#3868a0', '#5890c8'], ody: ['#201830', '#402848', '#8a5c38', '#c89058'], ons: ['#6898a8', '#b8d8c8', '#2c5830', '#48804a'] }[v];
  R(x, INK, x0 - 1, y0 - 1, W + 2, H + 2); R(x, sky, x0, y0, W, H); R(x, sky2, x0, y0 + 10, W, H - 10); for (let i = 0; i < W; i += 2) R(x, sky, x0 + i, y0 + 10, 1, 1);
  x.save(); x.beginPath(); x.rect(x0, y0, W, H); x.clip();
  const rnd = (i, m) => (i * 37 + 11) % m;
  if (v === 'ice') { for (let i = 0; i < 24; i++) R(x, '#fff', x0 + rnd(i, W), y0 + (i * 7) % 14, 1, 1); for (let i = 0; i < W; i++) { const h = 7 + Math.sin(i / 9) * 4; for (let k = 0; k < h; k += 1) if ((k + i) % 2) R(x, k < h / 2 ? '#78f0b0' : '#3a9888', x0 + i, Math.round(y0 + 5 + Math.sin(i / 14) * 3 + k), 1, 1); } for (let i = 0; i < 9; i++) spike(x, x0 + 6 + i * 15, y0 + 16 + rnd(i, 5), 14, 0.6, '#6890b0', land, land2); }
  else if (v === 'desert') { pxEll(x, x0 + 95, y0 + 10, 6, 6, '#fff4c8'); for (const [a, r, c] of [[20, 40, land], [80, 50, land2], [120, 30, land]]) pxEll(x, x0 + a, y0 + 30, r, 11, c); for (let i = 0; i < 5; i++) R(x, '#b87848', x0 + 34 + i * 4, y0 + 14 - (i % 2) * 3, 3, 6 + (i % 2) * 3); }
  else if (v === 'tmp') { for (let i = 0; i < 8; i++) spike(x, x0 + 8 + i * 16, y0 + 9 + rnd(i, 9), 24, 0.3, '#6a5440', land, land2); for (const a of [30, 74, 108]) for (let i = 0; i < 12; i++) R(x, '#e8f0ff', x0 + a + [0, 1, 2, 1, 0, -1, 0, 1, 2, 3, 2, 1][i], y0 + i, 1, 1); for (let i = 0; i < W; i++) R(x, land, x0 + i, Math.round(y0 + 23 + Math.sin(i / 7) * 1.5), 1, 8); }
  else if (v === 'forest' || v === 'ons') { for (let i = 0; i < 11; i++) { const cx = x0 + 4 + i * 12, y = y0 + 8 + rnd(i, 9); R(x, '#5a3a20', cx, y, 3, 24); pxEll(x, cx + 1, y, 9, 7, land); pxEll(x, cx - 1, y - 2, 5, 4, land2); } if (v === 'ons') { pxEll(x, x0 + 63, y0 + 12, 13, 9, '#584838'); R(x, '#f8e070', x0 + 57, y0 + 9, 3, 2); R(x, '#f8e070', x0 + 67, y0 + 9, 3, 2); } }
  else if (v === 'mmq') { for (let i = 0; i < 14; i++) { const h = 8 + rnd(i, 11); R(x, '#a07848', x0 + i * 9, y0 + H - h, 9, h); R(x, i % 2 ? land : land2, x0 + i * 9, y0 + H - h, 8, h); tri(x, x0 + i * 9 + 4, y0 + H - h - 4, 5, 0.9, ['#c03848', '#3890a8', '#e8c040'][i % 3]); R(x, '#5a4028', x0 + i * 9 + 3, y0 + H - h + 4, 2, 2); } }
  else if (v === 'inv') { R(x, land, x0, y0 + 19, W, 9); for (let i = 0; i < 20; i++) R(x, land2, x0 + rnd(i, W), y0 + 20 + i % 7, 4, 1); pxEll(x, x0 + 63, y0 + 9, 7, 7, '#fff0c0'); drawSkyship(x, x0 + 63, y0 + 8); ['#f8f0d0', '#4878d0', '#484050', '#d04030', '#48a048'].forEach((c, i) => { const a = x0 + [8, 24, 92, 106, 119][i]; vline(x, INK, a, y0 + 6, 16); R(x, c, a + 1, y0 + 6, 6, 5); R(x, '#6a4830', a - 5, y0 + 20, 12, 3); }); }
  else { pxEll(x, x0 + 63, y0 + 24, 52, 12, '#5a3820'); pxEll(x, x0 + 63, y0 + 24, 40, 8, land2); for (let i = 0; i < 60; i++) { const a = Math.PI + i / 60 * Math.PI; R(x, ['#d8c0a0', '#a05840', '#5878a0', '#c8a040'][i % 4], Math.round(x0 + 63 + Math.cos(a) * (43 + i % 3 * 3)), Math.round(y0 + 24 + Math.sin(a) * (9 + i % 3)), 1, 1); } for (const a of [10, 40, 86, 116]) { R(x, '#6a4830', x0 + a, y0 + 9, 1, 8); R(x, '#f8a030', x0 + a - 1, y0 + 6, 3, 3); } }
  x.restore(); for (const k of [41, 83]) { R(x, INK, x0 + k, y0, 2, H); } hline(x, o.pal.wall[3], x0 - 1, y0 + H, W + 2);
}
function leaderRoomBg(o) {
  const c = mkCanvas(320, 192), x = c.getContext('2d'), P = o.pal, prop = o.prop || PROP[o.a];
  floorFlag(x, 16, P.floor);
  for (let r = 40; r < 78; r += 6) for (let i = 0; i < r * 5; i++) { const a = i / (r * 5) * Math.PI * 2; x.fillStyle = r % 4 ? P.carpet[3] : P.wall[3]; x.fillRect(Math.round(160 + Math.cos(a) * r * 1.6), Math.round(102 + Math.sin(a) * r * 0.75), 1, 1); }
  carpet(x, 144, 90, 32, 86, P.carpet); wallStone(x, P.wall); hline(x, P.wall[3], 0, 15, 320);
  for (const wx of [20, 276]) stainedWindow(x, wx, 1, [P.carpet[3], P.wall[3], P.glass[0], P.carpet[0]]);
  for (const bx of [52, 74, 234, 256]) propBanner(x, bx, 0, P.carpet[0], o.emblem);
  leaderView(x, o, 97, 2);
  // the dais: two steps, a carpet and the leader's table
  outlineRect(x, 104, 36, 112, 56, P.wall[1]); R(x, P.wall[0], 105, 37, 110, 50); outlineRect(x, 110, 40, 100, 42, P.wall[2]); R(x, P.carpet[0], 114, 43, 92, 36); for (let k = 114; k < 206; k += 4) { R(x, P.carpet[2], k, 43, 2, 1); R(x, P.carpet[2], k, 78, 2, 1); } R(x, P.carpet[3], 117, 46, 86, 1); R(x, P.carpet[3], 117, 75, 86, 1);
  for (let s = 0; s < 3; s++) { R(x, INK, 143 + s, 84 + s * 3, 34 - s * 2, 4); R(x, [P.wall[2], P.wall[0], P.wall[1]][s], 144 + s, 84 + s * 3, 32 - s * 2, 3); }
  propDuelTable(x, 144, 64, P.acc, ['#8a5a20', '#d0a040', '#3a2408']);
  sideEdges(x, P.edge);
  for (const [a, b] of [[32, 48], [272, 48], [32, 128], [272, 128]]) prop(x, a, b);
  // medal on its cushion (left), book of winners (right)
  for (const [a, col] of [[48, P.carpet[0]], [256, '#5a3a20']]) { shade(x, a + 8, 111, 9, 2); outlineRect(x, a + 1, 98, 14, 13, P.wall[0]); hline(x, P.wall[2], a + 2, 99, 12); outlineRect(x, a - 1, 92, 18, 7, col); }
  outlineRect(x, 257, 88, 14, 8, '#f8f0d8'); vline(x, INK, 264, 88, 8); for (const y of [90, 92]) { hline(x, '#a09078', 259, y, 4); hline(x, '#a09078', 266, y, 4); }
  stairsDown(x, `${o.sets.length}F`, '#f8f0d8');
  return c;
}
function leaderRoom(o) {
  const L = LEADERS[o.id], top = o.sets.length + 1, text = TOP_TEXT[o.id], below = o.sets[o.sets.length - 1] + '_hall';
  return {
    id: o.id + '_top', name: `${top}F  ${L.title}`, music: 'tower',
    map: ['######SSSSSSSS######', '......SSSSSSSS......', '....................', '..g......NN......g..', '..g......TT......g..', '....................', '...M............H...', '....................', '..g..............g..', '..g..............g..', '....................', '.........EE.........'],
    tables: [{ npc: 0, row: 4, x: 9 }], npcs: () => [L],
    doors: [{ cell: [9, 11], to: below, px: 9, py: 3, dir: 'down' }, { cell: [10, 11], to: below, px: 10, py: 3, dir: 'down' }],
    drawBg: () => leaderRoomBg(o),
    anim: (g, t) => { if (!SAVE.medals[o.id]) { const im = medalArt(o.id); g.drawImage(im, 0, 0, 40, 44, 49, 76 + ((t >> 5) & 1), 15, 17); if ((t >> 2) % 24 < 4) { g.fillStyle = '#fff'; g.fillRect(59, 81, 1, 3); g.fillRect(58, 82, 3, 1); } } },
    welcome: () => [`You have reached ${text[0]}`, `At the table, ${L.name}, ${titleCase(L.title)}, looks up and shuffles a deck.`],
    interact: {
      S: () => text[1], g: () => [o.corner],
      M: () => SAVE.medals[o.id] ? ['An empty cushion. The medal that lay here is yours now.'] : [`The ${MEDALS[o.id].name}, on a velvet cushion. It goes to whoever beats ${L.name}.`],
      H: () => SAVE.medals[o.id] ? new DeckViewer(L.deck, false) : ['THE BOOK OF WINNERS', `The names of everyone who has beaten ${L.name}, and a copy of the deck they faced.`, 'You may read it once your own name is in it.'],
    },
  };
}
{
  const styles = [MIR_STYLE, USG_STYLE].concat(PLANES.filter(o => LEADERS[o.id]));
  for (const o of styles) {
    ROOMS[o.id + '_top'] = leaderRoom(o);
    const L = LEADERS[o.id], hall = ROOMS[o.sets[o.sets.length - 1] + '_hall'];
    for (const d of hall.doors) if (d.to === o.id + '_top') {
      d.locked = () => !SAVE.testDock && towerLeft(o.id) > 0; // test mode lets you in at once
      d.lockedMsg = () => { const l = [].concat(...TOWERS[o.id].floors().map(([, ds], i) => { const n = ds.filter(k => !SAVE.beaten[k]).length; return n ? [`${n} on ${i + 1}F`] : []; })); return [`A velvet rope closes the stairs. The sign says: "${L.name} only sees challengers who have beaten every duelist in this tower."`, `Still to beat: ${l.join(', ')}.`]; };
    }
  }
}
