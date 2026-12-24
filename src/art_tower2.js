'use strict';
// ============ pixel art: Time Spiral tower 2F (Planar Chaos) and Urza's tower (Urza's Saga) ============
const PLCPAL = { wall: ['#3a5a6a', '#24404e', '#5a8090', '#e05890'], floor: ['#6a9a98', '#4a7a78', '#8ab8b4'], edge: ['#183038', '#e05890'], carpet: ['#7a2858', '#4a1438', '#e8c050', '#c04888'] };
const USGPAL = { wall: ['#4a5a78', '#30405a', '#6a7aa0', '#d0a848'], floor: ['#c8d0e0', '#98a4bc', '#e8ecf4', '#b0bcd0'], edge: ['#1c2438', '#d0a848'], carpet: ['#284a8a', '#18305a', '#d0a848', '#4870c0'] };

// ---------- Planar Chaos props ----------
function propPrism(x, px, py) { // 2x2 plinth holding a floating crystal; beams animated in-room
  shade(x, px + 16, py + 30, 16, 3);
  outlineRect(x, px + 2, py + 22, 28, 9, '#4a7a80'); hline(x, '#7ab0b4', px + 3, py + 23, 26); R(x, '#2a5058', px + 3, py + 28, 26, 2);
  outlineRect(x, px + 6, py + 18, 20, 5, '#e05890'); hline(x, '#f8a0c8', px + 7, py + 19, 18);
  drawMini(x, 'PLC', px + 11, py + 24, '#f8c8e0');
}
function drawPrismBeams(g, px, py, t) {
  const cx = px + 16, cy = py + 9, cols = ['#f8f0b0', '#58a0f0', '#303040', '#f05040', '#58c058'];
  for (let i = 0; i < 5; i++) { const a = t / 50 + i * Math.PI * 2 / 5; for (let r = 7; r < 15; r++) { g.fillStyle = cols[i]; g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.6), 1, 1); } }
  const bob = Math.round(Math.sin(t / 18) * 1.5);
  for (let y = 0; y < 12; y++) { const w = y < 6 ? y : 11 - y; g.fillStyle = INK; g.fillRect(cx - w - 1, cy - 6 + y + bob, w * 2 + 3, 1); g.fillStyle = y < 6 ? '#c8f0f8' : '#e898c8'; g.fillRect(cx - w, cy - 6 + y + bob, w * 2 + 1, 1); }
  g.fillStyle = '#ffffff'; g.fillRect(cx - 1, cy - 3 + bob, 1, 2);
}
function propMirror(x, px, py) { // standing mirror; the reflection is in the wrong colours
  shade(x, px + 8, py + 15, 7, 2);
  R(x, INK, px + 1, py - 14, 14, 29); R(x, '#c8a040', px + 2, py - 13, 12, 27); R(x, INK, px + 3, py - 12, 10, 23);
  R(x, '#284860', px + 4, py - 11, 8, 21); dither(x, px + 4, py - 11, 8, 21, '#3a6078', 2);
  // inverted silhouette: green skin, purple hair
  R(x, '#a040c0', px + 6, py - 8, 4, 2); R(x, '#78d890', px + 6, py - 6, 4, 3); R(x, '#f0e030', px + 5, py - 2, 6, 6);
  hline(x, '#e8f8ff', px + 4, py - 11, 3); vline(x, '#e8f8ff', px + 4, py - 11, 4);
  R(x, INK, px + 3, py + 11, 10, 4); R(x, '#8a6030', px + 4, py + 12, 8, 2);
}
function propApeStatue(x, px, py) { // a green stone ape: someone got Pongified
  shade(x, px + 8, py + 15, 7, 2);
  outlineRect(x, px + 1, py + 9, 14, 7, '#8a8070'); hline(x, '#b0a898', px + 2, py + 10, 12);
  const g = '#4a8a48', gl = '#6ab060', gd = '#2c5a30';
  R(x, INK, px + 3, py - 7, 10, 17); R(x, g, px + 4, py - 6, 8, 15); R(x, gl, px + 5, py - 6, 3, 4);
  R(x, INK, px + 2, py - 2, 2, 9); R(x, INK, px + 12, py - 2, 2, 9); R(x, gd, px + 3, py - 1, 1, 7); R(x, gd, px + 12, py - 1, 1, 7);
  R(x, '#a0c890', px + 5, py - 3, 6, 3); R(x, INK, px + 6, py - 4, 1, 1); R(x, INK, px + 9, py - 4, 1, 1);
  drawMini(x, 'APE', px + 2, py + 11, '#3a3028');
}
function propSheep(x, px, py) { // topiary sheep (Ovinize)
  shade(x, px + 8, py + 15, 7, 2);
  R(x, INK, px + 2, py + 11, 12, 5); R(x, '#a05a30', px + 3, py + 12, 10, 3); hline(x, '#c87848', px + 3, py + 12, 10);
  pxEll(x, px + 8, py + 6, 7, 5, INK); pxEll(x, px + 8, py + 6, 6, 4, '#58a048'); for (const [dx, dy] of [[-3, -2], [1, -3], [4, -1], [-1, 1], [3, 2]]) pxEll(x, px + 8 + dx, py + 6 + dy, 1.6, 1.4, '#78c060');
  R(x, INK, px + 12, py + 3, 4, 4); R(x, '#f8f0e0', px + 13, py + 4, 2, 2); R(x, INK, px + 14, py + 4, 1, 1);
}
function propRiftWindow(x, px, py) { // a window onto an alternate Dominaria
  R(x, INK, px - 1, py, 18, 15); R(x, '#e05890', px, py + 1, 16, 13); R(x, INK, px + 1, py + 2, 14, 11);
  for (let yy = 0; yy < 11; yy++) for (let k = 0; k < 14; k++) { const v = (k * 3 + yy * 5 + (k ^ yy)) % 7; x.fillStyle = v < 2 ? '#40c8b8' : v < 4 ? '#7848c0' : v < 6 ? '#2a8070' : '#f0a8d8'; x.fillRect(px + 1 + k, py + 2 + yy, 1, 1); }
  R(x, '#f8f8ff', px + 6, py + 6, 2, 2);
}
// ---------- Urza's Saga props ----------
function propTimeBubble(x, px, py) { // plinth; the bubble itself shimmers in-room
  shade(x, px + 8, py + 15, 7, 2);
  R(x, INK, px + 2, py + 10, 12, 6); R(x, '#7888a8', px + 3, py + 11, 10, 4); hline(x, '#a8b8d8', px + 3, py + 11, 10);
}
function drawTimeBubble(g, cx, cy, t, r = 7) {
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const rr = r + Math.sin(a * 3 + t / 10) * 0.6; g.fillStyle = i % 3 ? '#a8e0f8' : '#f8f8ff'; g.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr), 1, 1); }
  // a frozen moth inside, wings stopped mid-flap
  g.fillStyle = '#e8d8a0'; g.fillRect(cx - 2, cy - 1, 2, 2); g.fillRect(cx + 1, cy - 1, 2, 2); g.fillStyle = INK; g.fillRect(cx, cy - 1, 1, 3);
  if ((t >> 4) % 4 === 0) { g.fillStyle = '#ffffff'; g.fillRect(cx - 3, cy - 4, 1, 1); }
}
function propGolem(x, px, py) { // silver golem statue (16x30)
  shade(x, px + 8, py + 15, 7, 2);
  outlineRect(x, px + 1, py + 10, 14, 6, '#6a6a80'); hline(x, '#9898b0', px + 2, py + 11, 12);
  const s = '#c8ccd8', sl = '#f0f4fa', sd = '#8a90a4';
  R(x, INK, px + 5, py - 14, 6, 7); R(x, s, px + 6, py - 13, 4, 5); R(x, sl, px + 6, py - 13, 2, 2); R(x, INK, px + 6, py - 11, 1, 1); R(x, INK, px + 9, py - 11, 1, 1);
  R(x, INK, px + 3, py - 7, 10, 12); R(x, s, px + 4, py - 6, 8, 10); R(x, sl, px + 5, py - 6, 2, 8); R(x, sd, px + 10, py - 6, 2, 10);
  R(x, INK, px + 1, py - 6, 3, 10); R(x, sd, px + 2, py - 5, 1, 8); R(x, INK, px + 12, py - 6, 3, 10); R(x, sd, px + 13, py - 5, 1, 8);
  R(x, INK, px + 4, py + 4, 3, 6); R(x, INK, px + 9, py + 4, 3, 6); R(x, s, px + 5, py + 4, 1, 5); R(x, s, px + 10, py + 4, 1, 5);
}
function propAngelStatue(x, px, py) { // white stone angel (16x30)
  shade(x, px + 8, py + 15, 7, 2);
  outlineRect(x, px + 2, py + 10, 12, 6, '#a8a098'); hline(x, '#d8d0c8', px + 3, py + 11, 10);
  const w = '#f0ece4', wd = '#c0b8b0';
  for (let i = 0; i < 9; i++) { R(x, INK, px - i * 0 + 0 + (i > 4 ? 1 : 0), py - 12 + i, 5 - Math.floor(i / 3), 1); R(x, INK, px + 11 + Math.floor(i / 3), py - 12 + i, 5 - Math.floor(i / 3), 1); }
  R(x, wd, px + 1, py - 11, 3, 7); R(x, wd, px + 12, py - 11, 3, 7);
  R(x, INK, px + 5, py - 14, 6, 6); R(x, w, px + 6, py - 13, 4, 4); R(x, '#f8e080', px + 5, py - 15, 6, 1);
  R(x, INK, px + 4, py - 8, 8, 18); R(x, w, px + 5, py - 7, 6, 17); R(x, wd, px + 9, py - 7, 2, 17);
}
function propVat(x, px, py) { // a Phyrexian vat of glowing oil (16x26)
  shade(x, px + 8, py + 15, 7, 2);
  R(x, INK, px + 2, py - 10, 12, 26); R(x, '#5a5048', px + 3, py - 9, 10, 24);
  R(x, INK, px + 4, py - 7, 8, 16); R(x, '#38a848', px + 5, py - 6, 6, 14); dither(x, px + 5, py - 6, 6, 14, '#68d870', 2);
  R(x, '#a8f8b0', px + 6, py - 4, 1, 2); R(x, '#a8f8b0', px + 9, py, 1, 1);
  for (const yy of [-9, 13]) { R(x, '#8a7a68', px + 3, py + yy, 10, 2); }
  R(x, '#c83030', px + 7, py + 10, 2, 2);
}
function propPowerstone(x, px, py) { // a Thran powerstone on a stand
  shade(x, px + 8, py + 15, 6, 2);
  R(x, INK, px + 4, py + 9, 8, 7); R(x, '#8a6a38', px + 5, py + 10, 6, 5); hline(x, '#c8a050', px + 5, py + 10, 6);
  for (let y = 0; y < 10; y++) { const w = y < 4 ? y + 1 : Math.max(1, 9 - y); R(x, INK, px + 7 - w, py - 1 + y, w * 2 + 2, 1); R(x, y < 4 ? '#f8f0b0' : '#e8b848', px + 8 - w, py - 1 + y, w * 2, 1); }
  R(x, '#ffffff', px + 7, py + 1, 1, 2);
}
function propBlueprints(x, px, py) { // Urza's drafting table: blueprints, gears, a compass (32x16)
  shade(x, px + 16, py + 15, 15, 2);
  R(x, INK, px + 1, py + 2, 30, 10); R(x, '#8a5a30', px + 2, py + 3, 28, 8); hline(x, '#b07a44', px + 2, py + 3, 28);
  R(x, '#2858a8', px + 4, py + 3, 14, 7); for (let k = 0; k < 14; k += 3) vline(x, '#5888d8', px + 4 + k, py + 3, 7); hline(x, '#c8e0ff', px + 6, py + 5, 9); R(x, '#c8e0ff', px + 9, py + 6, 3, 3);
  pxEll(x, px + 23, py + 6, 3, 3, INK); pxEll(x, px + 23, py + 6, 2, 2, '#c8a040'); R(x, INK, px + 23, py + 6, 1, 1);
  R(x, '#d8d8e0', px + 27, py + 4, 1, 5); R(x, '#d8d8e0', px + 26, py + 8, 3, 1);
  R(x, INK, px + 3, py + 11, 2, 5); R(x, INK, px + 27, py + 11, 2, 5);
}
function propCradle(x, px, py) { // a young tree in a planter, said to be a seedling of Gaea's Cradle
  shade(x, px + 8, py + 15, 7, 2);
  R(x, INK, px + 2, py + 9, 12, 7); R(x, '#a86a38', px + 3, py + 10, 10, 5); hline(x, '#d08a50', px + 3, py + 10, 10);
  R(x, INK, px + 7, py - 2, 3, 12); R(x, '#6a4020', px + 8, py - 1, 1, 10);
  pxEll(x, px + 8, py - 6, 7, 6, INK); pxEll(x, px + 8, py - 6, 6, 5, '#3a8a38'); pxEll(x, px + 6, py - 8, 3, 2, '#5ab050'); pxEll(x, px + 11, py - 5, 2, 2, '#5ab050');
  R(x, '#f8e070', px + 4, py - 6, 1, 1); R(x, '#f8e070', px + 12, py - 8, 1, 1);
}
function propClockwork(x, px, py) { // brass orrery of gears (16x24)
  shade(x, px + 8, py + 15, 7, 2);
  R(x, INK, px + 6, py, 4, 16); R(x, '#8a6a38', px + 7, py + 1, 2, 14);
  for (const [cx, cy, r] of [[8, -4, 5], [3, 3, 3], [13, 4, 3]]) { pxEll(x, px + cx, py + cy, r + 1, r + 1, INK); pxEll(x, px + cx, py + cy, r, r, '#d0a848'); pxEll(x, px + cx, py + cy, Math.max(1, r - 2), Math.max(1, r - 2), '#8a6a28'); }
  R(x, INK, px + 3, py + 14, 10, 2);
}
// ---------- story pictures for the new floors (14x12 frames) ----------
function storyPanel2(x, px, py, kind) {
  R(x, '#c8a040', px - 1, py - 1, 16, 14); R(x, INK, px, py, 14, 12);
  const P = (c, xx, yy, w = 1, h = 1) => R(x, c, px + 1 + xx, py + 1 + yy, w, h);
  const bgs = { alt: '#204848', color: '#302040', rebels: '#403028', vanish: '#283048', morph: '#18304a', widen: '#301838', war: '#4a2818', spark: '#201838', serra: '#5878b0', academy: '#203858', phyrexia: '#203020', legacy: '#283040' };
  P(bgs[kind] || '#283048', 0, 0, 12, 10);
  if (kind === 'alt') { P('#40c8b8', 1, 6, 10, 4); P('#f0a8d8', 3, 2, 3, 3); P('#7848c0', 7, 1, 3, 4); P('#f8f8ff', 4, 3, 1, 1); }
  else if (kind === 'color') { P('#f8f0b0', 1, 2, 2, 6); P('#58a0f0', 3, 2, 2, 6); P('#202028', 5, 2, 2, 6); P('#f05040', 7, 2, 2, 6); P('#58c058', 9, 2, 2, 6); }
  else if (kind === 'rebels') { for (const k of [1, 5, 9]) { P('#e8b088', k, 2, 2, 2); P('#c8c8d8', k, 4, 2, 4); } P('#c83030', 0, 1, 12, 1); }
  else if (kind === 'vanish') { P('#e8e8f8', 4, 2, 4, 6); dither(x, px + 5, py + 3, 4, 6, '#283048', 2); P('#a8c8f8', 2, 8, 8, 1); }
  else if (kind === 'morph') { P('#8a8aa0', 3, 3, 6, 6); P('#f8e040', 5, 5, 2, 2); P('#58a0f0', 9, 1, 2, 2); }
  else if (kind === 'widen') { P('#7040e0', 2, 1, 8, 8); P('#f0a8d8', 4, 3, 4, 4); P('#201030', 5, 4, 2, 2); }
  else if (kind === 'war') { P('#f8c040', 4, 1, 4, 4); P('#f87030', 2, 4, 8, 3); P('#6a4030', 0, 7, 12, 3); P('#ffffff', 5, 2, 2, 1); }
  else if (kind === 'spark') { P('#4060c8', 4, 4, 4, 5); P('#e8b088', 5, 2, 2, 2); P('#f8f0a0', 2, 1, 1, 1); P('#f8f0a0', 9, 2, 1, 1); P('#f8f0a0', 10, 6, 1, 1); P('#f8f0a0', 1, 7, 1, 1); }
  else if (kind === 'serra') { P('#f8f8ff', 1, 6, 10, 4); P('#f0ece4', 4, 2, 4, 5); P('#f8e080', 4, 1, 4, 1); P('#d8d8e0', 1, 3, 3, 2); P('#d8d8e0', 8, 3, 3, 2); }
  else if (kind === 'academy') { P('#3878c0', 0, 7, 12, 3); P('#d8d8e8', 4, 2, 4, 5); P('#4a5a78', 5, 1, 2, 1); P('#a8e0f8', 9, 2, 2, 2); P('#a8e0f8', 1, 3, 2, 2); }
  else if (kind === 'phyrexia') { P('#58a048', 0, 7, 12, 3); P('#2a2a30', 3, 2, 6, 6); P('#c83030', 4, 4, 1, 1); P('#c83030', 7, 4, 1, 1); P('#8a8a90', 2, 1, 1, 3); P('#8a8a90', 9, 1, 1, 3); }
  else { P('#d0a848', 2, 3, 8, 3); P('#8a6a28', 1, 5, 10, 1); P('#c8e0ff', 5, 1, 2, 2); P('#d8d8e0', 3, 6, 6, 2); }
}

// ---------- backgrounds ----------
function drawTspHallOpenBg() { // 1F hall with the stairs to 2F open
  const c = drawTspHallBg();
  const x = c.getContext('2d');
  // repaint the barricade row with floor, then put a sign up
  for (let tx = 128; tx < 192; tx += 16) { R(x, '#9a8cb8', tx, 48, 16, 16); hline(x, '#bab0d8', tx, 48, 15); vline(x, '#bab0d8', tx, 48, 15); hline(x, '#74689a', tx, 63, 16); vline(x, '#74689a', tx + 15, 48, 16); }
  carpet(x, 144, 40, 32, 24, ['#4a2c78', '#2c1850', '#c8a040', '#7a50b8']);
  outlineRect(x, 200, 34, 42, 11, '#40c8b8'); drawMini(x, '2F PLC', 206, 37, INK);
  return c;
}
function drawPlcHallBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorFlag(x, 16, PLCPAL.floor);
  for (let i = 0; i < 360; i++) { const a = i * 0.09, r = 4 + i * 0.14; const px = Math.round(160 + Math.cos(a) * r * 1.3), py = Math.round(112 + Math.sin(a) * r * 0.8); if (py > 20) { x.fillStyle = ['#e05890', '#40c8b8', '#f8f0b0'][i % 3]; x.fillRect(px, py, 1, 1); } }
  carpet(x, 144, 128, 32, 64, PLCPAL.carpet);
  carpet(x, 4, 98, 120, 12, PLCPAL.carpet); carpet(x, 196, 98, 120, 12, PLCPAL.carpet);
  wallStone(x, PLCPAL.wall);
  propStairs(x, 128, 64);
  [['alt', 1], ['color', 3], ['rebels', 5], ['vanish', 14], ['morph', 16], ['widen', 18]].forEach(([k, cx]) => storyPanel2(x, cx * 16 + 1, 2, k));
  for (const wx of [100, 202]) propRiftWindow(x, wx, 0);
  hline(x, '#e05890', 0, 15, 320);
  sideEdges(x, PLCPAL.edge, [{ side: 'left', row: 6 }, { side: 'right', row: 6 }]);
  sideDoor(x, 'left', 6, ['#2a6058', '#48a090']); sideDoor(x, 'right', 6, ['#7a2858', '#c04888']);
  drawMini(x, 'DUELS', 6, 82, '#f8e0f0'); drawMini(x, 'LIBRARY', 286, 82, '#f8e0f0');
  propBarricade(x, 128, 48, 64);
  propMirror(x, 32, 80); propMirror(x, 272, 80);
  propApeStatue(x, 32, 144); propSheep(x, 272, 144);
  propPrism(x, 144, 96);
  // stairs down (bottom)
  R(x, INK, 142, 176, 36, 16); for (let s = 0; s < 3; s++) { R(x, '#6a8a90', 144 + s, 178 + s * 4, 32 - s * 2, 3); hline(x, '#9ac0c4', 144 + s, 178 + s * 4, 32 - s * 2); }
  drawMini(x, '1F', 152, 168, '#f8e0f0');
  return c;
}
function drawPlcDuelBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorMarble(x, 16, ['#78a8a8', '#4a7a7a', '#a0d0cc', '#68989a']);
  for (let k = 192; k < 320; k += 16) { R(x, '#7a2858', k, 98, 16, 12); R(x, '#c04888', k, 99, 16, 1); R(x, '#e8c050', k, 98, 16, 1); R(x, '#e8c050', k, 109, 16, 1); }
  R(x, '#7a2858', 160, 34, 16, 46); R(x, '#e8c050', 160, 34, 1, 46); R(x, '#e8c050', 175, 34, 1, 46);
  wallTop(x, ['#24404e', '#e05890', '#102028', '#3a5a6a']);
  for (const wx of [24, 72, 232, 280]) propRiftWindow(x, wx, 0);
  sideEdges(x, PLCPAL.edge, [{ side: 'right', row: 6 }]);
  propMirror(x, 0, 16); propMirror(x, 304, 16);
  propDeckCounter(x, PLC_DUEL.shelfX * 16, 16, DECK_ORDER3, ['#2a6058', '#48a090', '#183830']);
  for (const t of PLC_DUEL.tables) propDuelTable(x, t.x * 16, t.row * 16, ['#183838', '#2a6060', '#48a8a0'], ['#4a1838', '#7a2858', '#200818']);
  // the 'wrong-coloured' rift in the middle
  pxEll(x, 160, 92, 22, 13, INK); pxEll(x, 160, 92, 21, 12, '#40c8b8'); pxEll(x, 160, 92, 15, 8, '#e05890'); pxEll(x, 160, 92, 9, 5, '#f8f0b0'); pxEll(x, 160, 92, 4, 2, '#ffffff');
  sideDoor(x, 'right', 6, ['#2a6058', '#48a090']);
  drawMini(x, 'HALL', 300, 82, '#f8e0f0');
  propSheep(x, 0, 160); propApeStatue(x, 304, 160);
  return c;
}
function drawPlcLibraryBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorParquet(x, 16, ['#88a0a8', '#607880', '#a8c0c8']);
  carpet(x, 40, 52, 240, 40, PLCPAL.carpet);
  wallStone(x, PLCPAL.wall);
  propRiftWindow(x, 292, 1);
  sideEdges(x, PLCPAL.edge, [{ side: 'left', row: 6 }]);
  sideDoor(x, 'left', 6, ['#2a6058', '#48a090']); drawMini(x, 'HALL', 2, 82, '#f8e0f0');
  propShelfRow(x, 16, 16, 7, 2); propShelfRow(x, 160, 16, 8, 9);
  propChalkboard(x, 128, 16, 'ECHO');
  propShelfRow(x, 32, 128, 4, 13); propShelfRow(x, 192, 128, 4, 21);
  propMirror(x, 32, 64); propPrism(x, 256, 64);
  propReadingTable(x, 80, 64); propReadingTable(x, 176, 64);
  propCatalog(x, 0, 144); propDeckDesk(x, 32, 144); propSheep(x, 224, 144); propApeStatue(x, 208, 112);
  propCandelabra(x, 128, 160); propPlantTall(x, 288, 160);
  propVending(x, 304, 144, ['#2a6058', '#48a090', '#183830'], ['#e05890', '#40c8b8', '#f8f0b0'], 'PLC');
  return c;
}
function drawUsgEntranceBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorMarble(x, 16, USGPAL.floor);
  carpet(x, 144, 16, 32, 176, USGPAL.carpet);
  wallStone(x, USGPAL.wall);
  doubleDoor(x, 144);
  for (const wx of [56, 250]) archWindow(x, wx, 1, ['#88c8f8', '#c8e8ff']);
  sideEdges(x, USGPAL.edge);
  propGolem(x, 32, 64); propGolem(x, 272, 64);
  propTimeBubble(x, 96, 96); propTimeBubble(x, 208, 96);
  propPowerstone(x, 32, 128); propPowerstone(x, 272, 128);
  propReception(x, 32, 48, 48); propDirectory(x, 240, 64);
  propBench(x, 0, 144); propBench(x, 288, 144);
  bottomExit(x, 144, 32, ['#284a8a', '#4870c0']);
  return c;
}
function drawUsgHallBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorFlag(x, 16, ['#a8b4c8', '#7884a0', '#c8d0e0']);
  for (let r = 6; r < 46; r += 5) for (let i = 0; i < r * 6; i++) { const a = i / (r * 6) * Math.PI * 2; x.fillStyle = r % 2 ? '#8a98b8' : '#d0a848'; x.fillRect(Math.round(160 + Math.cos(a) * r * 1.4), Math.round(112 + Math.sin(a) * r * 0.8), 1, 1); }
  carpet(x, 144, 128, 32, 64, USGPAL.carpet);
  carpet(x, 4, 98, 120, 12, USGPAL.carpet); carpet(x, 196, 98, 120, 12, USGPAL.carpet);
  wallStone(x, USGPAL.wall);
  propStairs(x, 128, 64);
  [['war', 1], ['spark', 3], ['serra', 5], ['academy', 14], ['phyrexia', 16], ['legacy', 18]].forEach(([k, cx]) => storyPanel2(x, cx * 16 + 1, 2, k));
  for (const wx of [100, 202]) stainedWindow(x, wx, 1, ['#3868c8', '#d0a848', '#88c8f8', '#c83848']);
  hline(x, '#d0a848', 0, 15, 320);
  sideEdges(x, USGPAL.edge, [{ side: 'left', row: 6 }, { side: 'right', row: 6 }]);
  sideDoor(x, 'left', 6, ['#7a3028', '#a85040']); sideDoor(x, 'right', 6, ['#284a8a', '#4870c0']);
  drawMini(x, 'DUELS', 6, 82, '#f0e8c8'); drawMini(x, 'LIBRARY', 286, 82, '#f0e8c8');
  carpet(x, 144, 40, 32, 24, ['#284a8a', '#18305a', '#d0a848', '#4870c0']); outlineRect(x, 200, 34, 42, 11, '#4870c0'); drawMini(x, '2F ULG', 206, 37, INK);
  propClockwork(x, 32, 80); propClockwork(x, 272, 80);
  propAngelStatue(x, 32, 144); propVat(x, 272, 144);
  propTimeBubble(x, 152, 104);
  bottomExit(x, 144, 32, ['#284a8a', '#4870c0']);
  return c;
}
function drawUsgDuelBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorParquet(x, 16, ['#c89868', '#a87448', '#e0b888']);
  for (let k = 192; k < 320; k += 16) { R(x, '#284a8a', k, 98, 16, 12); R(x, '#4870c0', k, 99, 16, 1); R(x, '#d0a848', k, 98, 16, 1); R(x, '#d0a848', k, 109, 16, 1); }
  R(x, '#284a8a', 160, 34, 16, 46); R(x, '#d0a848', 160, 34, 1, 46); R(x, '#d0a848', 175, 34, 1, 46);
  wallTop(x, ['#30405a', '#d0a848', '#141c2c', '#4a5a78']);
  for (const wx of [40, 248]) archWindow(x, wx, 1, ['#88c8f8', '#c8e8ff']);
  sideEdges(x, USGPAL.edge, [{ side: 'right', row: 6 }]);
  propClockwork(x, 0, 16); propClockwork(x, 304, 16);
  propDeckCounter(x, USG_DUEL.shelfX * 16, 16, DECK_ORDER4, ['#284a8a', '#4870c0', '#18305a']);
  for (const t of USG_DUEL.tables) propDuelTable(x, t.x * 16, t.row * 16, ['#1c3058', '#284a8a', '#4870c0'], ['#5a3a20', '#8a5a30', '#2a1808']);
  propTimeBubble(x, 152, 72);
  sideDoor(x, 'right', 6, ['#284a8a', '#4870c0']);
  drawMini(x, 'HALL', 300, 82, '#f0e8c8');
  propPowerstone(x, 0, 160); propGolem(x, 304, 160);
  return c;
}
function drawUsgLibraryBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorParquet(x, 16, ['#b08860', '#8a6440', '#d0a878']);
  carpet(x, 40, 52, 240, 40, USGPAL.carpet);
  wallStone(x, ['#4a3c30', '#30261c', '#6a5848', '#d0a848']);
  archWindow(x, 292, 1, ['#88c8f8', '#c8e8ff']);
  sideEdges(x, ['#20160c', '#d0a848'], [{ side: 'left', row: 6 }]);
  sideDoor(x, 'left', 6, ['#284a8a', '#4870c0']); drawMini(x, 'HALL', 2, 82, '#f0e8c8');
  propShelfRow(x, 16, 16, 7, 4); propShelfRow(x, 160, 16, 8, 7);
  propChalkboard(x, 128, 16, 'ECHO');
  lightBeam(x, 292, 16, 12, 70);
  propShelfRow(x, 32, 128, 4, 15); propShelfRow(x, 192, 128, 4, 19);
  propPowerstone(x, 32, 64); propCradle(x, 272, 64); propVat(x, 272, 112);
  propReadingTable(x, 80, 64); propReadingTable(x, 176, 64);
  propCatalog(x, 0, 144); propDeckDesk(x, 32, 144); propBlueprints(x, 208, 144);
  propCandelabra(x, 128, 160); propPlantTall(x, 288, 160);
  propVending(x, 304, 144, ['#284a8a', '#4870c0', '#18305a'], ['#d0a848', '#88c8f8', '#c83848'], 'USG');
  return c;
}
// Urza's tower on the world map: blue-and-silver academy tower crowned with gears
function drawUrzaTower(x, cx, by) {
  shade(x, cx, by + 2, 13, 3);
  R(x, INK, cx - 9, by - 30, 18, 31); R(x, '#5a6a90', cx - 8, by - 29, 16, 29); R(x, '#8090b8', cx - 8, by - 29, 4, 29); R(x, '#3a4868', cx + 5, by - 29, 3, 29);
  for (let y = by - 26; y < by; y += 6) hline(x, '#3a4868', cx - 8, y, 16);
  R(x, INK, cx - 3, by - 8, 6, 8); R(x, '#d0a848', cx - 2, by - 7, 4, 7);
  R(x, INK, cx - 11, by - 34, 22, 5); R(x, '#d0a848', cx - 10, by - 33, 20, 3);
  pxEll(x, cx, by - 39, 6, 6, INK); pxEll(x, cx, by - 39, 5, 5, '#d0a848'); pxEll(x, cx, by - 39, 2, 2, '#8a6a28');
  for (const a of [0, 1, 2, 3, 4, 5]) { const ang = a * Math.PI / 3; R(x, INK, Math.round(cx + Math.cos(ang) * 6) - 1, Math.round(by - 39 + Math.sin(ang) * 6) - 1, 3, 3); }
  R(x, '#a8e0f8', cx - 5, by - 22, 2, 3); R(x, '#a8e0f8', cx + 3, by - 16, 2, 3);
}
