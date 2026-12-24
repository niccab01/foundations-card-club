'use strict';
// ============ Time Spiral tower: props and room backgrounds (320x192 each, drawn from code) ============

// ---------- small pixel helpers ----------
function pxEll(x, cx, cy, rx, ry, col) { x.fillStyle = col; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let k = Math.floor(cx - rx); k <= cx + rx; k++) { const dx = (k + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) x.fillRect(k, y, 1, 1); } }
function shade(x, cx, cy, rx, ry, a = 0.22) { pxEll(x, cx, cy, rx, ry, `rgba(24,10,40,${a})`); }
function dither(x, x0, y0, w, h, col, step = 2) { x.fillStyle = col; for (let y = y0; y < y0 + h; y++) for (let k = x0 + ((y - y0) % step); k < x0 + w; k += step) x.fillRect(k, y, 1, 1); }
function hline(x, col, x0, y, w) { R(x, col, x0, y, w, 1); }
function vline(x, col, x0, y, h) { R(x, col, x0, y, 1, h); }

// ---------- architecture ----------
// stone wall along the top (row 0), with bricks, a moulding and a soft shadow on the floor below
function wallStone(x, cols, gaps = []) {
  const [face, dark, light, trim] = cols, W2 = x.canvas.width;
  R(x, INK, 0, 0, W2, 16); R(x, face, 0, 1, W2, 12);
  for (let row = 0; row < 3; row++) {
    const y = 1 + row * 4, off = row % 2 ? 6 : 0;
    hline(x, dark, 0, y + 3, W2);
    for (let k = off; k < W2; k += 12) { vline(x, dark, k, y, 3); hline(x, light, k + 1, y, 10); }
  }
  R(x, trim, 0, 13, W2, 2); hline(x, hexMix(trim, '#ffffff', 0.4), 0, 13, W2); hline(x, INK, 0, 15, W2);
  dither(x, 0, 16, W2, 2, 'rgba(20,8,30,0.35)', 1); dither(x, 0, 18, W2, 2, 'rgba(20,8,30,0.25)', 2);
  for (const gx of gaps) { R(x, '#100818', gx, 0, 32, 16); }
}
// left/right wall edges; doors: [{side:'left'|'right', row}]
function sideEdges(x, col, doors = []) {
  const W2 = x.canvas.width, H2 = x.canvas.height;
  for (let y = 16; y < H2; y++) {
    const cell = Math.floor(y / 16);
    const gapL = doors.some(d => d.side === 'left' && d.row === cell), gapR = doors.some(d => d.side === 'right' && d.row === cell);
    if (!gapL) { R(x, col[0], 0, y, 3, 1); R(x, col[1], 3, y, 1, 1); }
    if (!gapR) { R(x, col[0], W2 - 3, y, 3, 1); R(x, col[1], W2 - 4, y, 1, 1); }
  }
}
// big flagstones; cols: [base, dark, light]
function floorFlag(x, y0, cols) {
  const W2 = x.canvas.width, H2 = x.canvas.height;
  for (let ty = y0; ty < H2; ty += 16) for (let tx = 0; tx < W2; tx += 16) {
    const v = ((tx >> 4) * 7 + (ty >> 4) * 13) % 5;
    const base = v === 0 ? hexMix(cols[0], cols[1], 0.18) : v === 1 ? hexMix(cols[0], cols[2], 0.15) : cols[0];
    R(x, base, tx, ty, 16, 16);
    hline(x, cols[2], tx, ty, 15); vline(x, cols[2], tx, ty, 15);
    hline(x, cols[1], tx, ty + 15, 16); vline(x, cols[1], tx + 15, ty, 16);
    const s = (tx * 31 + ty * 17) % 97;
    x.fillStyle = cols[1]; x.fillRect(tx + 3 + s % 9, ty + 4 + s % 7, 1, 1); x.fillRect(tx + 9 + s % 5, ty + 10 - s % 4, 1, 1);
    if (s % 11 === 0) { x.fillRect(tx + 4, ty + 7, 3, 1); x.fillRect(tx + 7, ty + 8, 2, 1); x.fillRect(tx + 9, ty + 9, 1, 1); }
  }
}
// carpet with a gold border; vertical or horizontal
function carpet(x, x0, y0, w, h, cols) {
  const [base, dark, gold, pat] = cols;
  R(x, INK, x0, y0, w, h); R(x, gold, x0 + 1, y0 + 1, w - 2, h - 2); R(x, base, x0 + 3, y0 + 3, w - 6, h - 6);
  for (let yy = y0 + 5; yy < y0 + h - 5; yy += 8) for (let xx = x0 + 5; xx < x0 + w - 5; xx += 8) { x.fillStyle = pat; x.fillRect(xx + 2, yy, 1, 1); x.fillRect(xx + 1, yy + 1, 3, 1); x.fillRect(xx + 2, yy + 2, 1, 1); }
  hline(x, dark, x0 + 3, y0 + h - 4, w - 6);
}
// light falling from a window: translucent slanted beam
function lightBeam(x, x0, y0, w, len) {
  for (let i = 0; i < len; i++) { x.fillStyle = `rgba(255,244,200,${0.13 * (1 - i / len)})`; x.fillRect(x0 + Math.round(i * 0.5), y0 + i, w, 1); }
}
// arched window set into the top wall
function archWindow(x, px, py, glass = ['#78b8f0', '#b8e0ff']) {
  R(x, INK, px, py + 2, 14, 12); R(x, INK, px + 2, py, 10, 2);
  R(x, glass[0], px + 1, py + 3, 12, 10); R(x, glass[0], px + 3, py + 1, 8, 2);
  R(x, glass[1], px + 2, py + 3, 3, 3); R(x, glass[1], px + 4, py + 2, 2, 1);
  vline(x, INK, px + 7, py + 1, 12); hline(x, INK, px + 1, py + 8, 12);
  R(x, '#a89878', px - 1, py + 13, 16, 2);
}
// stained-glass window (colored panes)
function stainedWindow(x, px, py, panes) {
  R(x, INK, px, py + 2, 18, 12); R(x, INK, px + 2, py, 14, 2);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) R(x, panes[(r * 4 + c) % panes.length], px + 1 + c * 4, py + 2 + r * 4, 3, 3);
  R(x, panes[0], px + 3, py + 1, 12, 1);
  R(x, '#e8d8a8', px - 1, py + 13, 20, 2);
}
function propPillar(x, px, py, cols = ['#b8b0c8', '#8880a0', '#e0d8f0']) { // 16 wide; occupies its cell, rises 22px above
  const [m, d, l] = cols;
  shade(x, px + 8, py + 15, 8, 2.5);
  outlineRect(x, px + 1, py + 9, 14, 7, m); hline(x, l, px + 2, py + 10, 12);
  outlineRect(x, px + 3, py - 18, 10, 28, m);
  vline(x, l, px + 4, py - 17, 26); vline(x, l, px + 5, py - 17, 26); vline(x, d, px + 11, py - 17, 26); vline(x, d, px + 8, py - 17, 26);
  outlineRect(x, px + 1, py - 22, 14, 5, m); hline(x, l, px + 2, py - 21, 12); hline(x, d, px + 2, py - 19, 12);
}
function propBanner(x, px, py, base, emblem) { // hangs from the top wall, 12x22
  R(x, '#c8a040', px - 1, py, 14, 2); R(x, INK, px, py + 2, 12, 18);
  R(x, base, px + 1, py + 2, 10, 17); vline(x, hexMix(base, '#ffffff', 0.25), px + 2, py + 2, 16); vline(x, hexMix(base, '#000000', 0.3), px + 10, py + 2, 16);
  R(x, INK, px + 1, py + 19, 4, 3); R(x, INK, px + 7, py + 19, 4, 3); R(x, base, px + 2, py + 19, 2, 2); R(x, base, px + 8, py + 19, 2, 2);
  if (emblem) emblem(x, px + 6, py + 10);
}
function emblemSpiral(x, cx, cy, col = '#f0d870') { for (let i = 0; i < 26; i++) { const a = i * 0.55, r = i * 0.17; x.fillStyle = col; x.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1); } }
function emblemHourglass(x, cx, cy, col = '#f0d870') { hline(x, col, cx - 3, cy - 4, 7); hline(x, col, cx - 3, cy + 4, 7); for (let i = 0; i < 4; i++) { x.fillStyle = col; x.fillRect(cx - 3 + i, cy - 3 + i, 1, 1); x.fillRect(cx + 3 - i, cy - 3 + i, 1, 1); x.fillRect(cx - 3 + i, cy + 3 - i, 1, 1); x.fillRect(cx + 3 - i, cy + 3 - i, 1, 1); } }
function emblemEye(x, cx, cy, col = '#f0d870') { for (let k = -4; k <= 4; k++) { const h = Math.round(2.2 * Math.cos(k / 4 * 1.4)); x.fillStyle = col; x.fillRect(cx + k, cy - h, 1, 1); x.fillRect(cx + k, cy + h, 1, 1); } x.fillRect(cx - 1, cy - 1, 3, 3); }
function emblemCracks(x, cx, cy, col = '#f0d870') { for (const [dx, dy] of [[0, 0], [1, -1], [2, -2], [2, -3], [-1, 1], [-2, 1], [-3, 2], [1, 1], [1, 2], [2, 3], [-1, -1], [-1, -2], [-2, -3]]) { x.fillStyle = col; x.fillRect(cx + dx, cy + dy, 1, 1); } }
// grand double door set into the top wall (32x16)
function doubleDoor(x, px, open = false) {
  R(x, INK, px - 2, 0, 36, 16); R(x, '#a89060', px - 1, 1, 34, 15); R(x, INK, px, 2, 32, 14);
  if (open) { R(x, '#1a0c28', px + 1, 3, 30, 13); dither(x, px + 1, 10, 30, 6, '#2c1840', 2); return; }
  R(x, '#7a4a28', px + 1, 3, 14, 13); R(x, '#7a4a28', px + 17, 3, 14, 13);
  for (const bx of [px + 1, px + 17]) { vline(x, '#a06838', bx + 1, 3, 13); vline(x, '#5a3018', bx + 12, 3, 13); R(x, '#5a3018', bx + 3, 6, 8, 1); R(x, '#5a3018', bx + 3, 11, 8, 1); }
  R(x, '#e8c050', px + 13, 9, 2, 2); R(x, '#e8c050', px + 17, 9, 2, 2);
  R(x, '#c8a040', px + 4, 4, 24, 1);
}
// doorway on a side wall (row r), drawn into the floor edge
function sideDoor(x, side, row, cols = ['#5a3a90', '#8868d0']) {
  const W2 = x.canvas.width, y = row * 16 - 6;
  if (side === 'left') { R(x, INK, 0, y, 10, 22); R(x, cols[0], 0, y + 1, 9, 21); R(x, cols[1], 6, y + 2, 2, 19); R(x, '#f0d058', 5, y + 12, 2, 2); }
  else { R(x, INK, W2 - 10, y, 10, 22); R(x, cols[0], W2 - 9, y + 1, 9, 21); R(x, cols[1], W2 - 8, y + 2, 2, 19); R(x, '#f0d058', W2 - 7, y + 12, 2, 2); }
}
// open archway in the bottom edge (leads to another room / outside)
function bottomExit(x, px, w, cols = ['#c03028', '#e05040']) { outlineRect(x, px, 182, w, 10, cols[0]); R(x, cols[1], px + 2, 184, w - 4, 2); }

// ---------- furniture & props ----------
function propReception(x, px, py, w = 48) { // counter (one row), with papers and a bell
  shade(x, px + w / 2, py + 16, w / 2, 2.5);
  outlineRect(x, px, py + 1, w, 15, '#6a3a90'); R(x, '#8a5ab8', px + 1, py + 2, w - 2, 3); hline(x, '#b890e0', px + 1, py + 2, w - 2); R(x, '#4a2468', px + 1, py + 13, w - 2, 2);
  for (let k = px + 8; k < px + w - 4; k += 12) { R(x, '#4a2468', k, py + 7, 1, 5); R(x, '#c8a040', k - 3, py + 9, 2, 2); }
  R(x, '#f8f0e0', px + 6, py + 2, 8, 2); R(x, '#d8d0c0', px + 7, py + 1, 6, 1); // papers
  R(x, INK, px + w - 12, py - 1, 6, 4); R(x, '#f0c838', px + w - 11, py, 4, 2); R(x, '#f8f0a0', px + w - 11, py, 1, 1); // bell
}
function propDirectory(x, px, py) { // floor guide sign, 32x22 on two legs
  shade(x, px + 16, py + 15, 12, 2);
  R(x, INK, px + 6, py + 6, 2, 10); R(x, INK, px + 24, py + 6, 2, 10);
  outlineRect(x, px, py - 10, 32, 18, '#e8dcc0'); R(x, '#5a3a90', px + 1, py - 9, 30, 4);
  drawMini(x, 'GUIDE', px + 6, py - 9, '#f8e8a0');
  const rows = [['1F', '#58a858'], ['2F', '#c84848'], ['3F', '#c84848']];
  rows.forEach(([t, c], i) => { drawMini(x, t, px + 3, py - 4 + i * 4 - 1, INK); R(x, c, px + 13, py - 4 + i * 4, 16, 2); });
}
function propHourglassStatue(x, px, py) { // 16 wide, 30 tall
  shade(x, px + 8, py + 15, 8, 2.5);
  outlineRect(x, px + 1, py + 8, 14, 8, '#8a7ca8'); hline(x, '#b8aad0', px + 2, py + 9, 12);
  outlineRect(x, px + 2, py - 18, 12, 3, '#c8a040'); outlineRect(x, px + 2, py + 5, 12, 3, '#c8a040');
  for (let i = 0; i < 10; i++) { const w = Math.max(2, 10 - Math.round(Math.abs(i - 4.5) * 2) * 1); }
  // glass bulbs
  for (let y = 0; y < 20; y++) { const t = Math.abs(y - 9.5) / 9.5, w = Math.max(2, Math.round(2 + t * 8)); const x0 = px + 8 - Math.floor(w / 2); R(x, INK, x0 - 1, py - 15 + y, w + 2, 1); R(x, '#c8e8f8', x0, py - 15 + y, w, 1); if (y > 12) R(x, '#e8c868', x0 + 1, py - 15 + y, Math.max(0, w - 2), 1); if (y < 7 && y > 2) R(x, '#e8c868', x0 + 1, py - 15 + y, Math.max(0, w - 2), 1); }
  vline(x, '#e8c868', px + 8, py - 8, 7); R(x, '#ffffff', px + 5, py - 13, 1, 3);
  vline(x, '#8a6a28', px + 3, py - 15, 20); vline(x, '#8a6a28', px + 12, py - 15, 20);
}
function propBench(x, px, py, w = 32) {
  shade(x, px + w / 2, py + 14, w / 2, 2);
  outlineRect(x, px, py + 4, w, 6, '#9a6030'); hline(x, '#c88848', px + 1, py + 5, w - 2);
  R(x, INK, px + 2, py + 10, 3, 4); R(x, INK, px + w - 5, py + 10, 3, 4);
}
function propPlantTall(x, px, py) { // potted fern, 16x24
  shade(x, px + 8, py + 15, 7, 2);
  outlineRect(x, px + 3, py + 6, 10, 10, '#b05830'); hline(x, '#d07848', px + 4, py + 7, 8); R(x, '#803818', px + 4, py + 13, 8, 2);
  const leaf = (lx, ly, dir) => { for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#3c9a40' : '#58c050'; x.fillRect(lx + dir * i, ly - i + (i > 3 ? i - 3 : 0), 2, 2); } };
  leaf(px + 7, py + 5, -1); leaf(px + 8, py + 5, 1); leaf(px + 7, py + 2, -1); leaf(px + 8, py + 1, 1); R(x, '#2c7030', px + 7, py - 3, 2, 9); R(x, '#78d860', px + 6, py - 4, 1, 2);
}
// grand staircase going up into the top wall (w px wide, rows 0-2)
function propStairs(x, px, w) {
  R(x, INK, px - 2, 0, w + 4, 48);
  for (let s = 0; s < 8; s++) {
    const y = 46 - s * 6, inset = s;
    R(x, '#8a80a8', px + inset, y - 5, w - inset * 2, 5); hline(x, '#c8c0e0', px + inset, y - 5, w - inset * 2); hline(x, '#5a5078', px + inset, y - 1, w - inset * 2);
  }
  R(x, '#100818', px + 8, 0, w - 16, 4);
  // banisters
  for (const bx of [px - 2, px + w - 1]) { R(x, '#6a4428', bx, 0, 3, 48); vline(x, '#a06838', bx + 1, 0, 48); R(x, '#c8a040', bx - 1, 44, 5, 4); }
}
function propBarricade(x, px, py, w) { // striped barrier with sign and cones (one row)
  shade(x, px + w / 2, py + 15, w / 2, 2);
  R(x, INK, px + 3, py + 4, 3, 12); R(x, INK, px + w - 6, py + 4, 3, 12);
  R(x, INK, px, py + 3, w, 7);
  for (let k = 0; k < w - 2; k++) { x.fillStyle = Math.floor((k + 2) / 4) % 2 ? '#f8d030' : '#282028'; x.fillRect(px + 1 + k, py + 4, 1, 5); }
  // sign
  outlineRect(x, px + w / 2 - 14, py - 9, 28, 11, '#f8d030'); drawMini(x, 'CLOSED', px + w / 2 - 11, py - 6, INK);
  for (const cx of [px - 4, px + w - 4]) { R(x, INK, cx, py + 8, 8, 8); R(x, '#f07020', cx + 1, py + 9, 6, 6); R(x, '#f8f0e0', cx + 2, py + 11, 4, 2); R(x, INK, cx - 1, py + 15, 10, 1); }
}
function propBrazier(x, px, py) { // stand only; flame is animated in the room
  shade(x, px + 8, py + 15, 6, 2);
  R(x, INK, px + 7, py + 4, 2, 11); R(x, INK, px + 4, py + 13, 8, 2); R(x, '#c8a040', px + 5, py + 13, 6, 1);
  R(x, INK, px + 3, py + 1, 10, 4); R(x, '#c8a040', px + 4, py + 2, 8, 2); hline(x, '#f8e080', px + 4, py + 2, 8);
}
function drawFlame(g, cx, by, t) {
  const h = 6 + ((t >> 2) % 3), cols = ['#f05020', '#f8a030', '#f8e870'];
  for (let i = 0; i < 3; i++) { const w = 6 - i * 2, hh = h - i * 2; g.fillStyle = cols[i]; for (let y = 0; y < hh; y++) { const ww = Math.max(1, Math.round(w * (1 - y / hh))); g.fillRect(cx - Math.floor(ww / 2) + ((y + (t >> 3)) % 3 === 0 ? 1 : 0), by - y, ww, 1); } }
}
// Time Spiral monument (2x2 cells): plinth with an hourglass inside rings; rings animated in-room
function propMonument(x, px, py) {
  shade(x, px + 16, py + 30, 16, 3);
  outlineRect(x, px + 2, py + 22, 28, 9, '#7a6c98'); hline(x, '#a89cc8', px + 3, py + 23, 26); R(x, '#5a4c78', px + 3, py + 28, 26, 2);
  outlineRect(x, px + 6, py + 18, 20, 5, '#c8a040'); hline(x, '#f0d070', px + 7, py + 19, 18);
  drawMini(x, 'TSP', px + 11, py + 24, '#f0d870');
}
function drawMonumentRings(g, px, py, t) {
  const cx = px + 16, cy = py + 9;
  const ring = (rx, ry, rot, col) => { for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; const x0 = Math.cos(a) * rx, y0 = Math.sin(a) * ry; const xr = x0 * Math.cos(rot) - y0 * Math.sin(rot), yr = x0 * Math.sin(rot) + y0 * Math.cos(rot); g.fillStyle = col; g.fillRect(Math.round(cx + xr), Math.round(cy + yr), 1, 1); } };
  ring(13, 5, t / 40, '#c8a040'); ring(11, 4, -t / 30 + 1, '#f0d870'); ring(9, 9, t / 55, '#a080f8');
  // hourglass core
  for (let y = 0; y < 12; y++) { const w = Math.max(1, Math.round(1 + Math.abs(y - 5.5) * 0.9)); g.fillStyle = INK; g.fillRect(cx - w - 1, cy - 6 + y, w * 2 + 2, 1); g.fillStyle = y > 6 ? '#e8c868' : '#c8e8f8'; g.fillRect(cx - w, cy - 6 + y, w * 2, 1); }
  if ((t >> 3) % 2) { g.fillStyle = '#e8c868'; g.fillRect(cx, cy - 1, 1, 3); }
}
// small framed story picture on the top wall (14x12)
function storyPanel(x, px, py, n) {
  R(x, '#c8a040', px - 1, py - 1, 16, 14); R(x, INK, px, py, 14, 12);
  const P = (c, xx, yy, w = 1, h = 1) => R(x, c, px + 1 + xx, py + 1 + yy, w, h);
  const bg = ['#3a2858', '#283858', '#4a2c2c', '#203848', '#3a2020', '#283048'][n % 6]; P(bg, 0, 0, 12, 10);
  if (n === 0) { // the rifts: cracked sky over a broken land
    P('#7040e0', 2, 1, 8, 4); P('#c0a0f8', 5, 2, 2, 2); P('#f0e8ff', 6, 3, 1, 1); P('#6a5848', 0, 7, 12, 3); P('#3a2c28', 3, 8, 2, 1); P('#3a2c28', 8, 7, 1, 2);
  } else if (n === 1) { // Teferi & Jhoira return: two figures, a bubble
    P('#78b8f0', 1, 1, 10, 8); P('#b8e0ff', 2, 1, 3, 2); P('#4a2c18', 3, 4, 2, 2); P('#4060c8', 3, 6, 2, 3); P('#c03028', 7, 4, 2, 2); P('#e8b088', 7, 5, 2, 1); P('#c8702c', 7, 6, 2, 3);
  } else if (n === 2) { // Venser and his device
    P('#e8e0f0', 4, 2, 3, 2); P('#5a4a3a', 4, 1, 3, 1); P('#504878', 3, 4, 5, 5); P('#a0e8f8', 9, 4, 2, 2); P('#f8f8ff', 9, 4, 1, 1); P('#8890a8', 8, 6, 3, 3);
  } else if (n === 3) { // Radha, Keldon elf warrior
    P('#c87830', 4, 1, 4, 2); P('#e8b088', 4, 3, 3, 2); P('#38a048', 3, 5, 5, 4); P('#d0d8e8', 9, 2, 1, 7); P('#a0a8b8', 8, 2, 3, 1);
  } else if (n === 4) { // Nicol Bolas: dragon horns and eyes
    P('#a03020', 2, 3, 8, 6); P('#60180c', 1, 1, 2, 3); P('#60180c', 9, 1, 2, 3); P('#f8e040', 4, 5, 1, 1); P('#f8e040', 7, 5, 1, 1); P('#f8f0e0', 5, 8, 2, 1);
  } else { // the price: a spark breaking to close a rift
    P('#7040e0', 4, 2, 4, 6); P('#201030', 5, 3, 2, 4); P('#f8f0a0', 2, 1, 1, 1); P('#f8f0a0', 9, 2, 1, 1); P('#f8f0a0', 3, 7, 1, 1); P('#f8f0a0', 10, 6, 1, 1); P('#fff8e0', 1, 4, 2, 1);
  }
}
// tall bookshelf against the top wall, one cell (16x30), seed varies the spines
function propShelfTall(x, px, py, seed = 0, wood = ['#7a4824', '#a86a38', '#4a2810']) {
  outlineRect(x, px, py - 14, 16, 30, wood[0]); vline(x, wood[1], px + 1, py - 13, 28); vline(x, wood[2], px + 14, py - 13, 28);
  const SP = ['#c83828', '#3858c8', '#e8c040', '#38a048', '#8848a8', '#e87830', '#f8f0e0', '#2c7a78', '#a84870'];
  for (let r = 0; r < 3; r++) {
    const sy = py - 12 + r * 9; R(x, wood[2], px + 2, sy, 12, 8);
    let bx = px + 2;
    for (let b = 0; bx < px + 14; b++) {
      const bw = ((seed + b + r) % 4 === 0) ? 2 : 1 + ((seed * 3 + b) % 2), bh = 5 + ((seed + b * 2 + r) % 3), bc = SP[(seed * 5 + b * 3 + r * 2) % SP.length];
      const ww = Math.min(bw, px + 14 - bx); R(x, bc, bx, sy + 8 - bh, ww, bh); if (ww > 1) R(x, hexMix(bc, '#000', 0.35), bx + ww - 1, sy + 8 - bh, 1, bh); R(x, '#f0d870', bx, sy + 8 - bh + 1, 1, 1);
      bx += ww;
      if ((seed + b + r) % 7 === 3 && bx < px + 13) { R(x, SP[(b + 2) % SP.length], bx, sy + 5, 3, 1); R(x, SP[(b + 4) % SP.length], bx, sy + 6, 3, 2); bx += 3; } // lying books
    }
    R(x, wood[1], px + 1, sy + 8, 14, 1);
  }
}
function propShelfRow(x, px, py, n, seed) { for (let i = 0; i < n; i++) propShelfTall(x, px + i * 16, py, seed + i * 3); shade(x, px + n * 8, py + 16, n * 8, 2); }
function propChalkboard(x, px, py, word = 'SUSPEND') { // 32 wide, on the wall/shelf row
  outlineRect(x, px, py - 12, 32, 24, '#8a5a30'); R(x, '#2c4a38', px + 2, py - 10, 28, 18);
  drawMini(x, word, px + 16 - (miniWidth(word) >> 1), py - 9, '#e8f0e0');
  for (let i = 0; i < 4; i++) { R(x, '#e8f0e0', px + 5 + i * 6, py - 2, 3, 3); R(x, '#2c4a38', px + 6 + i * 6, py - 1, 1, 1); }
  R(x, '#e8f0e0', px + 4, py + 4, 22, 1); R(x, '#e8f0e0', px + 25, py + 3, 1, 3);
  R(x, '#c8a878', px + 2, py + 9, 28, 2); R(x, '#f8f8f0', px + 6, py + 9, 4, 1);
}
function propReadingTable(x, px, py) { // 32x16 with an open book and a candle
  shade(x, px + 16, py + 15, 15, 2);
  outlineRect(x, px, py + 2, 32, 11, '#8a5428'); hline(x, '#b8784a', px + 1, py + 3, 30); R(x, '#5a3018', px + 1, py + 11, 30, 2);
  R(x, INK, px + 2, py + 13, 3, 3); R(x, INK, px + 27, py + 13, 3, 3);
  R(x, INK, px + 9, py + 3, 13, 7); R(x, '#f8f0d8', px + 10, py + 4, 5, 5); R(x, '#f8f0d8', px + 16, py + 4, 5, 5); vline(x, '#c8b898', px + 15, py + 4, 5);
  for (let l = 0; l < 3; l++) { hline(x, '#8a8070', px + 11, py + 5 + l * 1.5 | 0, 3); hline(x, '#8a8070', px + 17, py + 5 + l * 1.5 | 0, 3); }
  R(x, INK, px + 25, py - 1, 3, 5); R(x, '#f8f0e0', px + 26, py, 1, 4); R(x, '#c8a040', px + 24, py + 3, 5, 1);
}
function propGlobe(x, px, py) { // Dominaria globe on a stand
  shade(x, px + 8, py + 15, 6, 2);
  R(x, INK, px + 7, py + 8, 2, 7); R(x, INK, px + 4, py + 13, 8, 2); R(x, '#c8a040', px + 5, py + 13, 6, 1);
  pxEll(x, px + 8, py + 2, 7, 7, INK); pxEll(x, px + 8, py + 2, 6, 6, '#3868c8');
  R(x, '#58a848', px + 4, py - 1, 4, 3); R(x, '#58a848', px + 9, py + 2, 3, 4); R(x, '#58a848', px + 6, py + 4, 2, 2); R(x, '#a8d8f8', px + 5, py - 3, 2, 1);
  for (let a = -8; a <= 8; a++) { x.fillStyle = '#c8a040'; x.fillRect(px + 8 + Math.round(Math.sin(a / 8 * 1.6) * 8), py + 2 + a * 0.9 | 0, 1, 1); }
}
function propLotusCase(x, px, py) { // pedestal with a glass case holding a Lotus Bloom
  shade(x, px + 8, py + 15, 7, 2);
  outlineRect(x, px + 2, py + 6, 12, 10, '#7a6c98'); hline(x, '#a89cc8', px + 3, py + 7, 10);
  R(x, INK, px + 1, py - 9, 14, 16); R(x, '#d8f0ff', px + 2, py - 8, 12, 14); R(x, '#ffffff', px + 3, py - 7, 1, 6);
  for (const [dx, dy, c] of [[7, -4, '#f8f8ff'], [5, -2, '#e8a8e8'], [9, -2, '#e8a8e8'], [6, -3, '#d880d8'], [8, -3, '#d880d8'], [7, -1, '#c060c0'], [4, 0, '#a858b8'], [10, 0, '#a858b8']]) { R(x, c, px + dx, py + dy, 2, 2); }
  R(x, '#58a848', px + 5, py + 2, 6, 2);
}
function propSliverJar(x, px, py) { // a preserved sliver specimen
  shade(x, px + 8, py + 15, 6, 2);
  R(x, INK, px + 2, py - 6, 12, 22); R(x, '#88d8b0', px + 3, py - 4, 10, 19); R(x, '#b8f0d8', px + 4, py - 3, 2, 12);
  R(x, '#606878', px + 2, py - 8, 12, 3); R(x, '#9098a8', px + 3, py - 8, 10, 1);
  R(x, '#c08848', px + 6, py, 4, 8); R(x, '#6a4828', px + 6, py + 2, 4, 1); R(x, '#6a4828', px + 6, py + 5, 4, 1);
  R(x, '#ece0c0', px + 5, py - 2, 1, 3); R(x, '#ece0c0', px + 10, py - 2, 1, 3); R(x, '#ece0c0', px + 7, py + 8, 1, 4); R(x, '#d89818', px + 7, py + 1, 1, 1); R(x, '#d89818', px + 8, py + 1, 1, 1);
  for (const [bx, by] of [[4, 6], [11, 9], [9, -1]]) R(x, '#e8fff0', px + bx, py + by, 1, 1);
}
function propWorkbench(x, px, py) { // Jhoira's workbench with gears and a Timebug (32x16)
  shade(x, px + 16, py + 15, 15, 2);
  outlineRect(x, px, py + 3, 32, 10, '#5a5048'); hline(x, '#8a8070', px + 1, py + 4, 30); R(x, '#3a322c', px + 1, py + 11, 30, 2);
  R(x, INK, px + 2, py + 13, 3, 3); R(x, INK, px + 27, py + 13, 3, 3);
  const gear = (cx, cy, r, col) => { pxEll(x, cx, cy, r, r, INK); pxEll(x, cx, cy, r - 1, r - 1, col); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.fillStyle = col; x.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1); } x.fillStyle = INK; x.fillRect(cx - 1, cy - 1, 2, 2); };
  gear(px + 7, py + 1, 4, '#c8a040'); gear(px + 13, py + 3, 3, '#a8a8b8');
  // Timebug: a small brass beetle with a clock face
  pxEll(x, px + 23, py + 2, 5, 3.5, INK); pxEll(x, px + 23, py + 2, 4, 2.5, '#c89838'); R(x, '#f8f0d8', px + 22, py + 1, 3, 2); R(x, INK, px + 23, py + 1, 1, 1);
  R(x, INK, px + 18, py + 5, 1, 2); R(x, INK, px + 28, py + 5, 1, 2); R(x, INK, px + 21, py + 5, 1, 2); R(x, INK, px + 25, py + 5, 1, 2);
  R(x, '#e05050', px + 16, py + 8, 3, 2); R(x, '#f8f0e0', px + 10, py + 8, 4, 2);
}
function propCatalog(x, px, py) { // card catalog: drawers (16x24)
  shade(x, px + 8, py + 15, 8, 2);
  outlineRect(x, px, py - 8, 16, 24, '#8a5428'); vline(x, '#b8784a', px + 1, py - 7, 22);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const dx = px + 2 + c * 6, dy = py - 6 + r * 5; R(x, INK, dx, dy, 6, 4); R(x, '#c88a50', dx + 1, dy + 1, 4, 2); R(x, '#f8f0d8', dx + 2, dy + 1, 2, 1); R(x, '#c8a040', dx + 2, dy + 2, 2, 1); }
}
function propDeckDesk(x, px, py) { // deckbuilding desk with spread cards (32x16)
  shade(x, px + 16, py + 15, 15, 2);
  outlineRect(x, px, py + 2, 32, 11, '#3a6848'); hline(x, '#5a9068', px + 1, py + 3, 30); R(x, '#284830', px + 1, py + 11, 30, 2);
  R(x, INK, px + 2, py + 13, 3, 3); R(x, INK, px + 27, py + 13, 3, 3);
  const cols = ['#f8f0d8', '#a8c8f0', '#d8c8d8', '#f0b0a0', '#b8d8a8'];
  for (let i = 0; i < 5; i++) { const cx = px + 4 + i * 5, cy = py + 4 + (i % 2); R(x, INK, cx, cy, 5, 6); R(x, cols[i], cx + 1, cy + 1, 3, 4); }
  R(x, INK, px + 28, py, 3, 4); R(x, '#5a3a90', px + 28, py + 1, 3, 3); // deck box
}
function propCandelabra(x, px, py) {
  shade(x, px + 8, py + 15, 5, 2);
  R(x, INK, px + 7, py + 2, 2, 13); R(x, INK, px + 4, py + 13, 8, 2); R(x, '#c8a040', px + 5, py + 13, 6, 1);
  R(x, INK, px + 3, py + 1, 10, 2); R(x, '#c8a040', px + 4, py + 1, 8, 1);
  for (const cx of [px + 3, px + 7, px + 11]) { R(x, '#f8f0e0', cx, py - 3, 2, 4); R(x, '#f8c040', cx, py - 5, 2, 2); R(x, '#fff8c0', cx, py - 5, 1, 1); }
}
// clock face inlaid in the floor (decoration you can walk on)
function floorClock(x, cx, cy, r) {
  pxEll(x, cx, cy, r + 1, (r + 1) * 0.62, '#c8a040'); pxEll(x, cx, cy, r, r * 0.62, '#6c6488'); pxEll(x, cx, cy, r - 2, (r - 2) * 0.62, '#9c94b8');
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; R(x, i % 3 ? '#c8a040' : '#f0d870', Math.round(cx + Math.cos(a) * (r - 4)), Math.round(cy + Math.sin(a) * (r - 4) * 0.62), i % 3 ? 1 : 2, 1); }
  for (let k = 0; k < r - 7; k++) { R(x, '#5a3a90', cx + k, cy, 1, 1); } for (let k = 0; k < (r - 9) * 0.62; k++) R(x, '#5a3a90', cx, cy - k, 1, 1);
  R(x, '#f0d870', cx - 1, cy - 1, 3, 2);
}

// ---------- room backgrounds ----------
const TOWER = { wall: ['#5a4c7a', '#3e3260', '#7a6ca0', '#c8a040'], floor: ['#8c84a8', '#6c6488', '#aca4c8'], edge: ['#2a2048', '#c8a040'] };

function drawTspEntranceBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorFlag(x, 16, TOWER.floor);
  // long runner from the exit to the hall doors
  carpet(x, 144, 16, 32, 176, ['#7a2848', '#501830', '#c8a040', '#a84068']);
  wallStone(x, TOWER.wall);
  doubleDoor(x, 144);
  for (const wx of [56, 250]) { archWindow(x, wx, 1, ['#6858c8', '#a898f0']); lightBeam(x, wx, 16, 12, 60); }
  floorClock(x, 80, 136, 22); floorClock(x, 240, 136, 22);
  propBanner(x, 98, 0, '#5a3a90', emblemSpiral); propBanner(x, 210, 0, '#5a3a90', emblemSpiral);
  propBanner(x, 76, 0, '#a83040', emblemCracks); propBanner(x, 232, 0, '#3a8a68', emblemEye);
  sideEdges(x, TOWER.edge);
  propPlantTall(x, 0, 16); propPlantTall(x, 304, 16);
  for (const [cx, cy] of [[2, 1], [17, 1], [2, 8], [17, 8]]) propPillar(x, cx * 16, cy * 16);
  propReception(x, 32, 64, 48);
  propDirectory(x, 240, 64);
  propHourglassStatue(x, 96, 96); propHourglassStatue(x, 208, 96);
  propBench(x, 0, 144); propBench(x, 288, 144);
  bottomExit(x, 144, 32, ['#5a3a90', '#8868d0']);
  return c;
}
function drawTspHallBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorFlag(x, 16, ['#9a8cb8', '#74689a', '#bab0d8']);
  // spiral mosaic around the monument
  for (let i = 0; i < 420; i++) { const a = i * 0.08, r = 4 + i * 0.13; const px = Math.round(160 + Math.cos(a) * r * 1.3), py = Math.round(112 + Math.sin(a) * r * 0.8); if (py > 20) { x.fillStyle = i % 9 < 5 ? '#c8a040' : '#e8d080'; x.fillRect(px, py, 2, 2); } }
  carpet(x, 144, 128, 32, 64, ['#4a2c78', '#2c1850', '#c8a040', '#7a50b8']);
  carpet(x, 4, 98, 120, 12, ['#4a2c78', '#2c1850', '#c8a040', '#7a50b8']); carpet(x, 196, 98, 120, 12, ['#4a2c78', '#2c1850', '#c8a040', '#7a50b8']);
  wallStone(x, ['#4e4070', '#342858', '#6e60a0', '#c8a040']);
  propStairs(x, 128, 64);
  // story panels on the wall: cells 1,3,5 and 14,16,18
  [1, 3, 5, 14, 16, 18].forEach((cx, i) => storyPanel(x, cx * 16 + 1, 2, i));
  // stained windows between panels
  for (const wx of [100, 202]) stainedWindow(x, wx, 1, ['#c83848', '#3868c8', '#e8c040', '#7a48c8']);
  hline(x, '#c8a040', 0, 15, 320);
  sideEdges(x, TOWER.edge, [{ side: 'left', row: 6 }, { side: 'right', row: 6 }]);
  sideDoor(x, 'left', 6, ['#3a6848', '#5a9068']); sideDoor(x, 'right', 6, ['#7a4a28', '#a06838']);
  drawMini(x, 'DUELS', 6, 82, '#f0d8a0'); drawMini(x, 'LIBRARY', 286, 82, '#f0d8a0');
  propBarricade(x, 128, 48, 64);
  for (const [bx, by] of [[2, 5], [17, 5], [2, 9], [17, 9]]) propBrazier(x, bx * 16, by * 16);
  propMonument(x, 144, 96);
  bottomExit(x, 144, 32, ['#5a3a90', '#8868d0']);
  return c;
}
function drawTspDuelBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorMarble(x, 16, ['#9888c8', '#6858a0', '#b8a8e0', '#8878b8']);
  // carpet runner from the east door to the rift, and up to the deck counter
  for (let k = 192; k < 320; k += 16) { R(x, '#a02838', k, 98, 16, 12); R(x, '#d04050', k, 99, 16, 1); R(x, '#e8c050', k, 98, 16, 1); R(x, '#e8c050', k, 109, 16, 1); }
  R(x, '#a02838', 160, 34, 16, 46); R(x, '#e8c050', 160, 34, 1, 46); R(x, '#e8c050', 175, 34, 1, 46);
  wallTop(x, ['#3a2c60', '#c8a040', '#181028', '#5a4888']);
  for (let i = 0; i < 8; i++) { const cx = 22 + i * 39; R(x, INK, cx - 5, 2, 11, 11); R(x, '#c8a850', cx - 4, 3, 9, 9); R(x, '#f8f0d8', cx - 3, 4, 7, 7); R(x, '#382850', cx, 5, 1, 3); R(x, '#382850', cx, 7, 2, 1); }
  sideEdges(x, ['#181028', '#c8a040'], [{ side: 'right', row: 6 }]);
  propClock(x, 0, 16); propClock(x, 304, 16);
  propDeckCounter(x, TSP_DUEL.shelfX * 16, 16, DECK_ORDER2, ['#5a4890', '#8878c0', '#302058']);
  for (const t of TSP_DUEL.tables) propDuelTable(x, t.x * 16, t.row * 16, ['#281a50', '#4a3890', '#8070d0'], ['#3a2c60', '#5a4888', '#181028']);
  sideDoor(x, 'right', 6, ['#5a3a90', '#8868d0']);
  drawMini(x, 'HALL', 300, 82, '#f0d8a0');
  propPlantTall(x, 0, 160); propPlantTall(x, 304, 160);
  return c;
}
function drawTspLibraryBg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorParquet(x, 16, ['#c89868', '#a87448', '#e0b888']);
  carpet(x, 40, 52, 240, 40, ['#2c5a48', '#1c3c30', '#c8a040', '#3e7a62']);
  wallStone(x, ['#5a4838', '#3e3024', '#7a6650', '#c8a040']);
  for (const wx of [292]) archWindow(x, wx, 1, ['#78b8f0', '#b8e0ff']);
  sideEdges(x, ['#2a1c10', '#c8a040'], [{ side: 'left', row: 6 }]);
  sideDoor(x, 'left', 6, ['#5a3a90', '#8868d0']); drawMini(x, 'HALL', 2, 82, '#f0d8a0');
  // wall of mechanic books (cells 1-7 and 10-17 of row 1), chalkboard at 8-9
  propShelfRow(x, 16, 16, 7, 1); propShelfRow(x, 160, 16, 8, 5);
  propChalkboard(x, 128, 16);
  lightBeam(x, 292, 16, 12, 70);
  // lore shelves in the middle (row 8)
  propShelfRow(x, 32, 128, 4, 11); propShelfRow(x, 192, 128, 4, 17);
  propLotusCase(x, 32, 64); propGlobe(x, 272, 64); propSliverJar(x, 272, 112);
  propReadingTable(x, 80, 64); propReadingTable(x, 176, 64);
  propCatalog(x, 0, 144); propDeckDesk(x, 32, 144); propWorkbench(x, 208, 144);
  propCandelabra(x, 128, 160); propPlantTall(x, 288, 160);
  propVending(x, 304, 144, ['#6848b0', '#9070d8', '#382070'], ['#8858d8', '#4878e0', '#c8a040'], 'TSP');
  return c;
}
