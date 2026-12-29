// ===================== GBC-style graphics: font, mana icons, art pixelizer, sprites =====================
'use strict';
const W = 320, H = 200;
const ART_W = 160, ART_H = 116, MID_W = 72, MID_H = 52, THUMB = 24, FULL_W = 256, FULL_H = 186;
const SAT_LEVELS = [1.0, 1.15, 1.3];

const PAL = {
  ink: '#202030', paper: '#fffbf0', mid: '#8890a8', light: '#d0d8e8', frame: '#b02818', frame2: '#f08838', navy: '#304890',
  red: '#d83830', green: '#309040', gold: '#e8b030', felt: '#c8e0b0', felt2: '#a8c898', opp: '#f0e0d0', opp2: '#e0c8b8',
  white: '#ffffff', black: '#000000',
};
const CARD_COL = { W: ['#f8f0c8', '#c8b878'], U: ['#90c0f8', '#3868b8'], B: ['#a898a8', '#483848'], R: ['#f89070', '#b83820'], G: ['#90d080', '#307830'], C: ['#c8c8d0', '#686878'], L: ['#d8c098', '#806040'] };
const MANA_COL = { W: '#f8f0b0', U: '#68a8f0', B: '#584858', R: '#f06848', G: '#50b058', C: '#c0c0c8', N: '#c0c0c8', '*': '#d8b078' };

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// ---------------- 5x8 font ----------------
const FONT = {
  ' ': '.....|.....|.....|.....|.....|.....|.....',
  'A': '.###.|#...#|#...#|#####|#...#|#...#|#...#', 'B': '####.|#...#|#...#|####.|#...#|#...#|####.',
  'C': '.###.|#...#|#....|#....|#....|#...#|.###.', 'D': '####.|#...#|#...#|#...#|#...#|#...#|####.',
  'E': '#####|#....|#....|####.|#....|#....|#####', 'F': '#####|#....|#....|####.|#....|#....|#....',
  'G': '.###.|#...#|#....|#.###|#...#|#...#|.####', 'H': '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  'I': '.###.|..#..|..#..|..#..|..#..|..#..|.###.', 'J': '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
  'K': '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', 'L': '#....|#....|#....|#....|#....|#....|#####',
  'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', 'N': '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  'O': '.###.|#...#|#...#|#...#|#...#|#...#|.###.', 'P': '####.|#...#|#...#|####.|#....|#....|#....',
  'Q': '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', 'R': '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  'S': '.###.|#...#|#....|.###.|....#|#...#|.###.', 'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  'U': '#...#|#...#|#...#|#...#|#...#|#...#|.###.', 'V': '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  'W': '#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.', 'X': '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', 'Z': '#####|....#|...#.|..#..|.#...|#....|#####',
  'a': '.....|.....|.###.|....#|.####|#...#|.####', 'b': '#....|#....|####.|#...#|#...#|#...#|####.',
  'c': '.....|.....|.###.|#....|#....|#...#|.###.', 'd': '....#|....#|.####|#...#|#...#|#...#|.####',
  'e': '.....|.....|.###.|#...#|#####|#....|.###.', 'f': '..##.|.#..#|.#...|###..|.#...|.#...|.#...',
  'g': '.....|.....|.####|#...#|#...#|.####|....#|.###.', 'h': '#....|#....|#.##.|##..#|#...#|#...#|#...#',
  'i': '..#..|.....|.##..|..#..|..#..|..#..|.###.', 'j': '...#.|.....|..##.|...#.|...#.|...#.|#..#.|.##..',
  'k': '#....|#....|#..#.|#.#..|##...|#.#..|#..#.', 'l': '.##..|..#..|..#..|..#..|..#..|..#..|.###.',
  'm': '.....|.....|##.#.|#.#.#|#.#.#|#.#.#|#.#.#', 'n': '.....|.....|#.##.|##..#|#...#|#...#|#...#',
  'o': '.....|.....|.###.|#...#|#...#|#...#|.###.', 'p': '.....|.....|####.|#...#|#...#|####.|#....|#....',
  'q': '.....|.....|.####|#...#|#...#|.####|....#|....#', 'r': '.....|.....|#.##.|##..#|#....|#....|#....',
  's': '.....|.....|.###.|#....|.###.|....#|####.', 't': '.#...|.#...|###..|.#...|.#...|.#..#|..##.',
  'u': '.....|.....|#...#|#...#|#...#|#..##|.##.#', 'v': '.....|.....|#...#|#...#|#...#|.#.#.|..#..',
  'w': '.....|.....|#...#|#...#|#.#.#|#.#.#|.#.#.', 'x': '.....|.....|#...#|.#.#.|..#..|.#.#.|#...#',
  'y': '.....|.....|#...#|#...#|#...#|.####|....#|.###.', 'z': '.....|.....|#####|...#.|..#..|.#...|#####',
  '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', '1': '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  '2': '.###.|#...#|....#|...#.|..#..|.#...|#####', '3': '#####|...#.|..#..|...#.|....#|#...#|.###.',
  '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', '5': '#####|#....|####.|....#|....#|#...#|.###.',
  '6': '..##.|.#...|#....|####.|#...#|#...#|.###.', '7': '#####|....#|...#.|..#..|.#...|.#...|.#...',
  '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.', '9': '.###.|#...#|#...#|.####|....#|...#.|.##..',
  '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..', '"': '.#.#.|.#.#.|.....|.....|.....|.....|.....',
  '#': '.#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.', '%': '##..#|##.#.|...#.|..#..|.#...|.#.##|#..##',
  '&': '.##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#', "'": '..#..|..#..|.....|.....|.....|.....|.....',
  '(': '...#.|..#..|.#...|.#...|.#...|..#..|...#.', ')': '.#...|..#..|...#.|...#.|...#.|..#..|.#...',
  '*': '.....|..#..|#.#.#|.###.|#.#.#|..#..|.....', '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
  ',': '.....|.....|.....|.....|.##..|..#..|.#...', '-': '.....|.....|.....|#####|.....|.....|.....',
  '.': '.....|.....|.....|.....|.....|.##..|.##..', '/': '.....|....#|...#.|..#..|.#...|#....|.....',
  ':': '.....|.##..|.##..|.....|.##..|.##..|.....', ';': '.....|.##..|.##..|.....|.##..|..#..|.#...',
  '<': '...#.|..#..|.#...|#....|.#...|..#..|...#.', '=': '.....|.....|#####|.....|#####|.....|.....',
  '>': '.#...|..#..|...#.|....#|...#.|..#..|.#...', '?': '.###.|#...#|....#|...#.|..#..|.....|..#..',
  '[': '.###.|.#...|.#...|.#...|.#...|.#...|.###.', ']': '.###.|...#.|...#.|...#.|...#.|...#.|.###.',
  '_': '.....|.....|.....|.....|.....|.....|#####', '$': '..#..|.####|#.#..|.###.|..#.#|####.|..#..',
  '♥': '.....|.#.#.|#####|#####|.###.|..#..|.....', '▶': '#....|##...|###..|####.|###..|##...|#....',
  '▼': '.....|.....|#####|.###.|..#..|.....|.....', '•': '.....|.....|.###.|.###.|.###.|.....|.....',
  '▲': '.....|.....|..#..|.###.|#####|.....|.....', '★': '..#..|..#..|#####|.###.|.#.#.|#...#|.....',
  '✓': '.....|....#|...##|#.##.|###..|.#...|.....', 'z': '.....|.....|#####|...#.|..#..|.#...|#####',
};
const FONT_CHARS = Object.keys(FONT);
const FONT_IDX = {}; FONT_CHARS.forEach((c, i) => FONT_IDX[c] = i);
const fontAtlas = {};
function getFontAtlas(color) {
  if (fontAtlas[color]) return fontAtlas[color];
  const c = mkCanvas(FONT_CHARS.length * 7, 10), x = c.getContext('2d');
  x.fillStyle = color;
  FONT_CHARS.forEach((ch, i) => {
    FONT[ch].split('|').forEach((row, y) => { for (let k = 0; k < 5; k++) if (row[k] === '#') x.fillRect(i * 7 + 1 + k, y + 1, 1, 1); });
  });
  return fontAtlas[color] = c;
}
function normChar(ch) {
  if (FONT_IDX[ch] !== undefined) return ch;
  const map = { '—': '-', '–': '-', '’': "'", '‘': "'", '“': '"', '”': '"', '−': '-', 'é': 'e', 'á': 'a', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ñ': 'n', '…': '.' };
  return map[ch] || '?';
}
// while rec is a list, every label and mana symbol drawn is also noted there (painted rooms put them back on top)
const LABELS = { rec: null };
function drawText(ctx, s, x, y, color = PAL.ink) { if (LABELS.rec) LABELS.rec.push([drawText, [...arguments].slice(1), ctx.getTransform ? ctx.getTransform() : null]);
  const a = getFontAtlas(color);
  x = Math.round(x); y = Math.round(y);
  for (const ch0 of s) { const ch = normChar(ch0); ctx.drawImage(a, FONT_IDX[ch] * 7 + 1, 1, 5, 8, x, y, 5, 8); x += 6; }
  return x;
}

// ---------------- mini 3x5 font (P/T, mana icons) ----------------
const MINI = {
  '0': '###|#.#|#.#|#.#|###', '1': '.#.|##.|.#.|.#.|###', '2': '##.|..#|.#.|#..|###', '3': '##.|..#|.#.|..#|##.',
  '4': '#.#|#.#|###|..#|..#', '5': '###|#..|##.|..#|##.', '6': '.##|#..|###|#.#|###', '7': '###|..#|.#.|.#.|.#.',
  '8': '###|#.#|###|#.#|###', '9': '###|#.#|###|..#|##.', '/': '..#|..#|.#.|#..|#..', '-': '...|...|###|...|...',
  '+': '...|.#.|###|.#.|...', 'W': '#.#|#.#|###|###|#.#', 'U': '#.#|#.#|#.#|#.#|###', 'B': '##.|#.#|##.|#.#|##.',
  'R': '##.|#.#|##.|#.#|#.#', 'G': '###|#..|#.#|#.#|###', 'C': '###|#..|#..|#..|###', 'X': '#.#|#.#|.#.|#.#|#.#',
  'T': '###|.#.|.#.|.#.|.#.', 'L': '#..|#..|#..|#..|###', 'H': '#.#|#.#|###|#.#|#.#', ' ': '...|...|...|...|...',
  'A': '.#.|#.#|###|#.#|#.#', 'D': '##.|#.#|#.#|#.#|##.', 'E': '###|#..|##.|#..|###', 'F': '###|#..|##.|#..|#..',
  'I': '###|.#.|.#.|.#.|###', 'J': '..#|..#|..#|#.#|.#.', 'K': '#.#|#.#|##.|#.#|#.#', 'M': '#.#|###|###|#.#|#.#',
  'N': '##.|#.#|#.#|#.#|#.#', 'O': '.#.|#.#|#.#|#.#|.#.', 'P': '##.|#.#|##.|#..|#..', 'Q': '.#.|#.#|#.#|##.|.##',
  'S': '.##|#..|.#.|..#|##.', 'V': '#.#|#.#|#.#|#.#|.#.', 'Y': '#.#|#.#|.#.|.#.|.#.', 'Z': '###|..#|.#.|#..|###',
  '.': '...|...|...|...|.#.', ':': '...|.#.|...|.#.|...', '(': '.#.|#..|#..|#..|.#.', ')': '.#.|..#|..#|..#|.#.',
  '=': '...|###|...|###|...', '!': '.#.|.#.|.#.|...|.#.', ',': '...|...|...|.#.|#..', "'": '.#.|.#.|...|...|...',
  '&': '.#.|#.#|.#.|#.#|.##', '#': '#.#|###|#.#|###|#.#', '%': '#.#|..#|.#.|#..|#.#', '*': '...|#.#|.#.|#.#|...', '"': '#.#|#.#|...|...|...', ';': '...|.#.|...|.#.|#..', '[': '##.|#..|#..|#..|##.', ']': '.##|..#|..#|..#|.##', '_': '...|...|...|...|###', '✓': '...|..#|#.#|.#.|...', '♥': '...|#.#|###|.#.|...', '$': '.##|##.|.#.|.##|##.', '@': '###|#.#|#.#|#..|.##',
  '<': '..#|.#.|#..|.#.|..#', '>': '#..|.#.|..#|.#.|#..', '?': '##.|..#|.#.|...|.#.',
};
const miniAtlas = {};
function getMiniAtlas(color) {
  if (miniAtlas[color]) return miniAtlas[color];
  const keys = Object.keys(MINI), c = mkCanvas(keys.length * 5, 7), x = c.getContext('2d');
  x.fillStyle = color;
  keys.forEach((k, i) => MINI[k].split('|').forEach((row, y) => { for (let j = 0; j < 3; j++) if (row[j] === '#') x.fillRect(i * 5 + 1 + j, y + 1, 1, 1); }));
  return miniAtlas[color] = c;
}
const MINI_KEYS = Object.keys(MINI);
function drawMini(ctx, s, x, y, color = PAL.ink) { if (LABELS.rec) LABELS.rec.push([drawMini, [...arguments].slice(1), ctx.getTransform ? ctx.getTransform() : null]);
  const a = getMiniAtlas(color);
  x = Math.round(x); y = Math.round(y);
  for (const ch of String(s).toUpperCase()) { const i = MINI_KEYS.indexOf(ch); if (i >= 0) ctx.drawImage(a, i * 5 + 1, 1, 3, 5, x, y, 3, 5); x += 4; }
  return x;
}
function miniWidth(s) { return String(s).length * 4 - 1; }

// mana symbol: 7x7 circle
const CIRCLE = ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'];
// mana symbols as tiny pictograms: W sun, U drop, B skull, R fireball, G tree, C diamond
const MANA_ICON = {
  W: ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'],
  U: ['..#..', '.##..', '.###.', '#####', '.###.'],
  B: ['.###.', '#####', '#.#.#', '#####', '.#.#.'],
  R: ['...#.', '..##.', '.####', '#####', '.###.'],
  G: ['.###.', '#####', '#####', '..#..', '.###.'],
  C: ['..#..', '.###.', '#####', '.###.', '..#..'],
};
const MANA_INK = { W: '#a07818', U: '#183878', B: '#f0e8f0', R: '#881808', G: '#185018', C: '#585860' };
function drawManaSym(ctx, sym, x, y) { if (LABELS.rec) LABELS.rec.push([drawManaSym, [...arguments].slice(1), ctx.getTransform ? ctx.getTransform() : null]);
  x = Math.round(x); y = Math.round(y); sym = sym ? String(sym) : '?';
  const col = MANA_COL[sym] || MANA_COL.N;
  ctx.fillStyle = col;
  CIRCLE.forEach((r, yy) => { for (let k = 0; k < 7; k++) if (r[k] === '#') ctx.fillRect(x + k, y + yy, 1, 1); });
  const icon = MANA_ICON[sym];
  if (icon) {
    ctx.fillStyle = MANA_INK[sym];
    icon.forEach((r, yy) => { for (let k = 0; k < 5; k++) if (r[k] === '#') ctx.fillRect(x + 1 + k, y + 1 + yy, 1, 1); });
    return;
  }
  const letterCol = sym === 'B' ? '#f0f0f0' : PAL.ink;
  const ch = sym.length === 1 ? sym : sym[0];
  if (sym.length === 2) { drawMini(ctx, sym[0], x, y + 1, letterCol); drawMini(ctx, sym[1], x + 4, y + 1, letterCol); }
  else drawMini(ctx, ch, x + 2, y + 1, letterCol);
}
const MANA_BIG = {
  W: ['.....#.....', '.#...#...#.', '..#.....#..', '....###....', '...#####...', '##.#####.##', '...#####...', '....###....', '..#.....#..', '.#...#...#.', '.....#.....'],
  U: ['.....#.....', '.....#.....', '....###....', '....###....', '...#####...', '..#######..', '..##.####..', '..##.####..', '..#######..', '...#####...', '....###....'],
  B: ['...........', '...#####...', '..#######..', '.#########.', '.##..#..##.', '.##..#..##.', '.#########.', '..###.###..', '...#####...', '...#.#.#...', '...........'],
  R: ['......#....', '.....##....', '....###..#.', '...####.##.', '..########.', '.#########.', '.####.####.', '.###...###.', '.###...###.', '..###.###..', '...#####...'],
  G: ['....###....', '..#######..', '.#########.', '.#########.', '###########', '.#########.', '..#######..', '.....#.....', '.....#.....', '...#####...', '..#######..'],
};
function drawManaBig(ctx, sym, x, y) { if (LABELS.rec) LABELS.rec.push([drawManaBig, [...arguments].slice(1), ctx.getTransform ? ctx.getTransform() : null]); // 13x13
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.fillRect(x + 4, y, 5, 13); ctx.fillRect(x, y + 4, 13, 5); ctx.fillRect(x + 2, y + 1, 9, 11); ctx.fillRect(x + 1, y + 2, 11, 9);
  ctx.fillStyle = MANA_COL[sym] || MANA_COL.N; ctx.fillRect(x + 4, y + 1, 5, 11); ctx.fillRect(x + 1, y + 4, 11, 5); ctx.fillRect(x + 2, y + 2, 9, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 3, y + 2, 3, 1); ctx.fillRect(x + 2, y + 3, 1, 2);
  const icon = MANA_BIG[sym]; if (!icon) return;
  ctx.fillStyle = MANA_INK[sym];
  icon.forEach((r, yy) => { for (let k = 0; k < 11; k++) if (r[k] === '#') ctx.fillRect(x + 1 + k, y + 1 + yy, 1, 1); });
}
// rich text with {X} tokens
function tokenize(s) {
  const out = []; const re = /\{([^}]+)\}/g; let last = 0, m;
  while ((m = re.exec(s))) { if (m.index > last) out.push({ t: 'text', s: s.slice(last, m.index) }); out.push({ t: 'mana', s: m[1] }); last = re.lastIndex; }
  if (last < s.length) out.push({ t: 'text', s: s.slice(last) });
  return out;
}
function richWidth(s) { let w = 0; for (const tk of tokenize(s)) w += tk.t === 'mana' ? 8 : [...tk.s].length * 6; return w; }
function drawRich(ctx, s, x, y, color = PAL.ink) {
  for (const tk of tokenize(s)) {
    if (tk.t === 'mana') { drawManaSym(ctx, tk.s, x, y); x += 8; }
    else x = drawText(ctx, tk.s, x, y, color);
  }
  return x;
}
function wrapRich(s, width) {
  const lines = [];
  for (const para of s.split('\n')) {
    const words = para.split(' '); let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (richWidth(test) <= width) line = test;
      else {
        if (line) lines.push(line);
        if (richWidth(w) > width) { // hard break
          let chunk = ''; for (const ch of w) { if (richWidth(chunk + ch) > width) { lines.push(chunk); chunk = ''; } chunk += ch; } line = chunk;
        } else line = w;
      }
    }
    lines.push(line);
  }
  return lines;
}
function costString(cost) {
  if (!cost) return '';
  let s = '';
  if (cost.X) s += '{X}';
  if (cost.g) s += `{${cost.g}}`;
  for (const c of ['W', 'U', 'B', 'R', 'G']) for (let i = 0; i < (cost[c] || 0); i++) s += `{${c}}`;
  if (!s) s = '{0}';
  return s;
}

// ---------------- framed boxes ----------------
function box(ctx, x, y, w, h, fill = PAL.paper, border = PAL.frame) {
  if (border === PAL.frame) { // GBC-style window: dark red / orange / red double frame on cream paper
    ctx.fillStyle = '#681810'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#f08838'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = '#f8b868'; ctx.fillRect(x + 1, y + 1, w - 2, 1);
    ctx.fillStyle = '#c83820'; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = fill; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    return;
  }
  ctx.fillStyle = border; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = PAL.white; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = border; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = fill; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
}

// ---------------- art pixelizer (4 colors per 8x8 tile, 15-bit color) ----------------
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function q15(v) { const k = Math.max(0, Math.min(31, Math.round(v / 255 * 31))); return (k << 3) | (k >> 2); }
function medianCut(px, n) {
  let boxes = [px];
  while (boxes.length < n) {
    let bi = -1, br = -1, bc = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      for (let c = 0; c < 3; c++) {
        let mn = 255, mx = 0; for (const p of b) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; }
        if (mx - mn > br) { br = mx - mn; bi = i; bc = c; }
      }
    });
    if (bi < 0 || br <= 0) break;
    const b = boxes[bi].slice().sort((a, b) => a[bc] - b[bc]);
    const mid = b.length >> 1;
    boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
  }
  return boxes.map(b => { const s = [0, 0, 0]; for (const p of b) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return s.map(v => q15(v / b.length)); });
}
function dist2(a, b) { const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2]; return dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11; }
function nearest(p, pal) { let bi = 0, bd = Infinity; for (let i = 0; i < pal.length; i++) { const d = dist2(p, pal[i]); if (d < bd) { bd = d; bi = i; } } return bi; }

function pixelize(img, w, h, opts = {}) {
  let sw = img.width, sh = img.height, sx = 0, sy = 0;
  const ar = w / h;
  if (sw / sh > ar) { const nw = sh * ar; sx = (sw - nw) / 2; sw = nw; } else { const nh = sw / ar; sy = (sh - nh) / 2; sh = nh; }
  let c = mkCanvas(Math.round(sw), Math.round(sh));
  c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  while (c.width / 2 >= w * 2) {
    const n = mkCanvas(c.width >> 1, c.height >> 1), nx = n.getContext('2d');
    nx.imageSmoothingEnabled = true; nx.imageSmoothingQuality = 'high'; nx.drawImage(c, 0, 0, n.width, n.height); c = n;
  }
  const out = mkCanvas(w, h), ox = out.getContext('2d');
  ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = 'high';
  ox.drawImage(c, 0, 0, w, h);
  const id = ox.getImageData(0, 0, w, h), d = id.data;
  // enhance saturation + contrast
  const px = [];
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const l = 0.3 * r + 0.59 * g + 0.11 * b, sat = 1.35, con = 1.12;
    r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
    r = (r - 128) * con + 128 + 6; g = (g - 128) * con + 128 + 6; b = (b - 128) * con + 128 + 6;
    const p = [Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, g)), Math.max(0, Math.min(255, b))];
    px.push(p);
  }
  const global = medianCut(px.slice(), opts.colors || 24);
  const gi = px.map(p => nearest(p, global));
  for (let ty = 0; ty < h; ty += 8) for (let tx = 0; tx < w; tx += 8) {
    const counts = new Map();
    for (let y = ty; y < Math.min(h, ty + 8); y++) for (let x = tx; x < Math.min(w, tx + 8); x++) { const k = gi[y * w + x]; counts.set(k, (counts.get(k) || 0) + 1); }
    let pal = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => global[e[0]]);
    for (let y = ty; y < Math.min(h, ty + 8); y++) for (let x = tx; x < Math.min(w, tx + 8); x++) {
      const i = y * w + x, p = px[i];
      const bias = (BAYER4[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * (opts.dither ?? 22);
      const pp = [p[0] + bias, p[1] + bias, p[2] + bias];
      const col = pal[nearest(pp, pal)];
      d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255;
    }
  }
  ox.putImageData(id, 0, 0);
  return out;
}


// ---------------- pixelizer v2: edge-preserving simplification + outlines (GBC TCG look) ----------------
function integral(arr, w, h) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += arr[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } }
  return I;
}
function rsum(I, w, x0, y0, x1, y1) { const W1 = w + 1; return I[(y1 + 1) * W1 + x1 + 1] - I[y0 * W1 + x1 + 1] - I[(y1 + 1) * W1 + x0] + I[y0 * W1 + x0]; }
function kuwahara(rgb, w, h, r) {
  const n = w * h, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), L = new Float32Array(n), L2 = new Float32Array(n);
  for (let i = 0; i < n; i++) { R[i] = rgb[i * 3]; G[i] = rgb[i * 3 + 1]; B[i] = rgb[i * 3 + 2]; const l = 0.3 * R[i] + 0.59 * G[i] + 0.11 * B[i]; L[i] = l; L2[i] = l * l; }
  const IR = integral(R, w, h), IG = integral(G, w, h), IB = integral(B, w, h), IL = integral(L, w, h), IL2 = integral(L2, w, h);
  const out = new Float32Array(n * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = Infinity, br = 0, bg = 0, bb = 0;
    for (const [qx0, qy0, qx1, qy1] of [[x - r, y - r, x, y], [x, y - r, x + r, y], [x - r, y, x, y + r], [x, y, x + r, y + r]]) {
      const x0 = Math.max(0, qx0), y0 = Math.max(0, qy0), x1 = Math.min(w - 1, qx1), y1 = Math.min(h - 1, qy1);
      const cnt = (x1 - x0 + 1) * (y1 - y0 + 1);
      const ml = rsum(IL, w, x0, y0, x1, y1) / cnt, v = rsum(IL2, w, x0, y0, x1, y1) / cnt - ml * ml;
      if (v < best) { best = v; br = rsum(IR, w, x0, y0, x1, y1) / cnt; bg = rsum(IG, w, x0, y0, x1, y1) / cnt; bb = rsum(IB, w, x0, y0, x1, y1) / cnt; }
    }
    const i = (y * w + x) * 3; out[i] = br; out[i + 1] = bg; out[i + 2] = bb;
  }
  return out;
}
function cropTo(img, w, h, zoom = 1, ybias = 0) {
  let sw = img.width, sh = img.height; const ar = w / h;
  let nw, nh; if (sw / sh > ar) { nh = sh; nw = sh * ar; } else { nw = sw; nh = sw / ar; }
  nw /= zoom; nh /= zoom;
  const x0 = Math.max(0, Math.min(sw - nw, sw / 2 - nw / 2)), y0 = Math.max(0, Math.min(sh - nh, sh / 2 + ybias * sh - nh / 2));
  return [x0, y0, nw, nh];
}
function sampleRGB(img, rect, w, h) {
  let c = mkCanvas(Math.round(rect[2]), Math.round(rect[3]));
  c.getContext('2d').drawImage(img, rect[0], rect[1], rect[2], rect[3], 0, 0, c.width, c.height);
  while (c.width / 2 >= w * 2) { const n = mkCanvas(c.width >> 1, c.height >> 1), nx = n.getContext('2d'); nx.imageSmoothingQuality = 'high'; nx.drawImage(c, 0, 0, n.width, n.height); c = n; }
  const o = mkCanvas(w, h), ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(c, 0, 0, w, h);
  const d = ox.getImageData(0, 0, w, h).data, f = new Float32Array(w * h * 3);
  for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { f[j] = d[i]; f[j + 1] = d[i + 1]; f[j + 2] = d[i + 2]; }
  return f;
}
function boxDown(f, w, h, s) { // average s x s blocks
  const W2 = w / s | 0, H2 = h / s | 0, o = new Float32Array(W2 * H2 * 3);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    let r = 0, g = 0, b = 0;
    for (let yy = 0; yy < s; yy++) for (let xx = 0; xx < s; xx++) { const i = ((y * s + yy) * w + x * s + xx) * 3; r += f[i]; g += f[i + 1]; b += f[i + 2]; }
    const k = s * s, j = (y * W2 + x) * 3; o[j] = r / k; o[j + 1] = g / k; o[j + 2] = b / k;
  }
  return o;
}
function quantile(arr, q) { const a = Array.from(arr).sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; }
function pixelizeV2(img, w, h, opts = {}) {
  const S = 3, w3 = w * S, h3 = h * S;
  const rect = cropTo(img, w, h, opts.zoom || 1, opts.ybias || 0);
  let a3 = sampleRGB(img, rect, w3, h3);
  let k = kuwahara(a3, w3, h3, 2);
  if (opts.focus) {
    const k2 = kuwahara(kuwahara(a3, w3, h3, 4), w3, h3, 3);
    for (let y = 0; y < h3; y++) for (let x = 0; x < w3; x++) {
      const dx = (x - w3 / 2) / (w3 / 2), dy = (y - h3 * 0.47) / (h3 / 2);
      const t = Math.max(0, Math.min(1, (Math.sqrt(dx * dx + dy * dy) - 0.45) / 0.5));
      const i = (y * w3 + x) * 3; for (let c = 0; c < 3; c++) k[i + c] = k[i + c] * (1 - t) + k2[i + c] * t;
    }
  }
  // gradient at 3x, averaged down
  const g3 = new Float32Array(w3 * h3);
  const lum = (i) => 0.3 * k[i * 3] + 0.59 * k[i * 3 + 1] + 0.11 * k[i * 3 + 2];
  for (let y = 1; y < h3 - 1; y++) for (let x = 1; x < w3 - 1; x++) {
    const gx = lum(y * w3 + x + 1) - lum(y * w3 + x - 1), gy = lum((y + 1) * w3 + x) - lum((y - 1) * w3 + x);
    g3[y * w3 + x] = Math.hypot(gx, gy);
  }
  const a = boxDown(k, w3, h3, S);
  const gl = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) s += g3[(y * S + yy) * w3 + x * S + xx]; gl[y * w + x] = s / (S * S); }
  // enhance: gamma lift shadows, saturation, levels
  const n = w * h, px = [], L = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 255 * Math.pow(Math.max(0, a[i * 3]) / 255, opts.gamma || 0.92), g = 255 * Math.pow(Math.max(0, a[i * 3 + 1]) / 255, opts.gamma || 0.92), b = 255 * Math.pow(Math.max(0, a[i * 3 + 2]) / 255, opts.gamma || 0.92);
    const l = 0.3 * r + 0.59 * g + 0.11 * b, sat = opts.sat || 1.15;
    px.push([l + (r - l) * sat, l + (g - l) * sat, l + (b - l) * sat]); L[i] = l;
  }
  const lo = quantile(L, opts.qlo ?? 0.003), hi = quantile(L, opts.qhi ?? 0.999), con = opts.con ?? 1.0;
  for (const p of px) for (let c = 0; c < 3; c++) p[c] = Math.max(0, Math.min(255, ((p[c] - lo) / Math.max(1, hi - lo) * 255 - 128) * con + 128));
  // palette: median cut + k-means refine
  let pal = medianCut(px.slice(), opts.colors || 14).map(c => c.slice());
  for (let it = 0; it < 4; it++) {
    const sums = pal.map(() => [0, 0, 0, 0]);
    for (const p of px) { const k2 = nearest(p, pal); const s2 = sums[k2]; s2[0] += p[0]; s2[1] += p[1]; s2[2] += p[2]; s2[3]++; }
    pal = pal.map((c, i) => sums[i][3] ? [sums[i][0] / sums[i][3], sums[i][1] / sums[i][3], sums[i][2] / sums[i][3]] : c);
  }
  pal = pal.map(c => c.map(q15));
  const gi = px.map(p => nearest(p, pal));
  const Lq = px.map(p => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]);
  const thr = quantile(gl, opts.edgeQ || 0.87);
  const out = new Array(n);
  const fsErr = opts.fs ? Array.from({ length: n }, () => [0, 0, 0]) : null;
  for (let ty = 0; ty < h; ty += 8) for (let tx = 0; tx < w; tx += 8) {
    const counts = new Map();
    for (let y = ty; y < Math.min(h, ty + 8); y++) for (let x = tx; x < Math.min(w, tx + 8); x++) { const kk = gi[y * w + x]; counts.set(kk, (counts.get(kk) || 0) + 1); }
    const tp = [...counts.entries()].sort((p1, p2) => p2[1] - p1[1]).slice(0, 4).map(e => pal[e[0]]);
    let dark = tp[0], dl = 1e9; for (const c of tp) { const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; if (l < dl) { dl = l; dark = c; } }
    for (let y = ty; y < Math.min(h, ty + 8); y++) for (let x = tx; x < Math.min(w, tx + 8); x++) {
      const i = y * w + x;
      let q = px[i];
      if (opts.dither) { const d = (BAYER4[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * opts.dither; q = [q[0] + d, q[1] + d, q[2] + d]; }
      else if (opts.fs) { const e = fsErr[i]; q = [q[0] + e[0], q[1] + e[1], q[2] + e[2]]; }
      let col = tp[nearest(q, tp)];
      if (opts.fs) {
        const er = [(q[0] - col[0]) * opts.fs, (q[1] - col[1]) * opts.fs, (q[2] - col[2]) * opts.fs];
        const add = (j, f) => { const t = fsErr[j]; t[0] += er[0] * f; t[1] += er[1] * f; t[2] += er[2] * f; };
        if (x + 1 < w) add(i + 1, 7 / 16);
        if (y + 1 < h) { if (x > 0) add(i + w - 1, 3 / 16); add(i + w, 5 / 16); if (x + 1 < w) add(i + w + 1, 1 / 16); }
      }
      if (opts.outline !== false && dl < 110 && x > 0 && y > 0 && x < w - 1 && y < h - 1) {
        const nb = (Lq[i - 1] + Lq[i + 1] + Lq[i - w] + Lq[i + w]) / 4;
        if (gl[i] > thr && Lq[i] < nb) col = dark;
      }
      out[i] = col;
    }
  }
  // despeckle: isolated pixels take the majority neighbour colour
  const key = (c) => (c[0] << 16) | (c[1] << 8) | c[2];
  const res = out.slice();
  if (!opts.dither && !opts.fs) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, me = key(out[i]);
    const nb = [out[i - w], out[i + w], out[i - 1], out[i + 1]], nk = nb.map(key);
    if (!nk.includes(me)) { const cnt = {}; nk.forEach((v, j) => cnt[v] = (cnt[v] || 0) + 1); const best = Object.keys(cnt).find(v => cnt[v] >= 3); if (best !== undefined) res[i] = nb[nk.indexOf(+best)]; }
  }
  const c = mkCanvas(w, h), cx = c.getContext('2d'), id = cx.createImageData(w, h);
  for (let i = 0; i < n; i++) { const col = res[i]; id.data[i * 4] = col[0]; id.data[i * 4 + 1] = col[1]; id.data[i * 4 + 2] = col[2]; id.data[i * 4 + 3] = 255; }
  cx.putImageData(id, 0, 0);
  return c;
}
// GBC "4-color" style: shapes first. Strong smoothing, one 4-color palette per card, ordered dither on transitions.
function pixelizeGBC4(img, w, h, opts = {}) {
  const S = 3, w3 = w * S, h3 = h * S;
  const rect = cropTo(img, w, h, opts.zoom || 1, opts.ybias || 0);
  const a3 = sampleRGB(img, rect, w3, h3);
  const k = kuwahara(kuwahara(a3, w3, h3, opts.r || 3), w3, h3, 2);
  const a = boxDown(k, w3, h3, S), n = w * h;
  const px = [], L = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 255 * Math.pow(Math.max(0, a[i * 3]) / 255, 0.8), g = 255 * Math.pow(Math.max(0, a[i * 3 + 1]) / 255, 0.8), b = 255 * Math.pow(Math.max(0, a[i * 3 + 2]) / 255, 0.8);
    const l = 0.3 * r + 0.59 * g + 0.11 * b, sat = (opts.sat || 1.3) * 1.15;
    px.push([l + (r - l) * sat, l + (g - l) * sat, l + (b - l) * sat]); L[i] = l;
  }
  const lo = quantile(L, 0.02), hi = quantile(L, 0.99);
  for (const p of px) for (let c = 0; c < 3; c++) p[c] = Math.max(0, Math.min(255, (p[c] - lo) / Math.max(1, hi - lo) * 255));
  const lum = p => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
  // init 4 clusters at luminance quantiles, refine with k-means (weighted towards keeping a dark and a light)
  const order = px.map((p, i) => i).sort((i, j) => lum(px[i]) - lum(px[j]));
  const NC = opts.colors || 4;
  let pal = []; for (let q = 0; q < NC; q++) { const lo2 = Math.floor(order.length * q / NC), hi2 = Math.floor(order.length * (q + 1) / NC); const m = [0, 0, 0]; for (let t = lo2; t < hi2; t++) { const p = px[order[t]]; m[0] += p[0]; m[1] += p[1]; m[2] += p[2]; } pal.push(m.map(v => v / Math.max(1, hi2 - lo2))); }
  for (let it = 0; it < 6; it++) {
    const sums = pal.map(() => [0, 0, 0, 0]);
    for (const p of px) { const j = nearest(p, pal); const s2 = sums[j]; s2[0] += p[0]; s2[1] += p[1]; s2[2] += p[2]; s2[3]++; }
    pal = pal.map((c, i) => sums[i][3] ? [sums[i][0] / sums[i][3], sums[i][1] / sums[i][3], sums[i][2] / sums[i][3]] : c);
  }
  pal.sort((x, y) => lum(x) - lum(y));
  // push the ends apart for contrast
  pal[0] = pal[0].map(v => v * 0.55); pal[NC - 1] = pal[NC - 1].map(v => Math.min(255, v * 1.08 + 12));
  pal = pal.map(c => c.map(q15));
  const out = new Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, p = px[i];
    let b1 = 0, b2 = 1, d1 = 1e12, d2 = 1e12;
    for (let j = 0; j < NC; j++) { const d = dist2(p, pal[j]); if (d < d1) { d2 = d1; b2 = b1; d1 = d; b1 = j; } else if (d < d2) { d2 = d; b2 = j; } }
    const t = d1 / (d1 + d2 + 1e-6); // 0 = exactly b1, 0.5 = halfway
    out[i] = (t > 0.36 && Math.abs(b1 - b2) === 1 && BAYER4[(y & 3) * 4 + (x & 3)] < 8) ? b2 : b1;
  }
  // outlines: darkest index where luminance drops sharply
  const res = out.slice();
  const lq = out.map(j => j);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, me = lq[i];
    const nb = [lq[i - 1], lq[i + 1], lq[i - w], lq[i + w]];
    if (nb.filter(v => v >= me + 2).length >= 1 && me <= 1) res[i] = 0;
    // despeckle
    const cnt = nb.filter(v => v === me).length;
    if (cnt === 0) { const m = {}; nb.forEach(v => m[v] = (m[v] || 0) + 1); const best = Object.keys(m).find(v => m[v] >= 3); if (best !== undefined) res[i] = +best; }
  }
  const c = mkCanvas(w, h), cx = c.getContext('2d'), id = cx.createImageData(w, h);
  for (let i = 0; i < n; i++) { const col = pal[res[i]]; id.data[i * 4] = col[0]; id.data[i * 4 + 1] = col[1]; id.data[i * 4 + 2] = col[2]; id.data[i * 4 + 3] = 255; }
  cx.putImageData(id, 0, 0);
  return c;
}
const ART_STYLES = {
  gbc4: { label: '4-COLOR', big: (img, sat, w = ART_W, h = ART_H) => pixelizeGBC4(img, w, h, { sat, r: w > 160 ? 4 : 3 }), thumb: (img, sat) => pixelizeGBC4(img, THUMB, THUMB, { zoom: 1.35, ybias: -0.05, sat, r: 2 }) },
  clean: { label: 'CLEAN', big: (img, sat, w = ART_W, h = ART_H) => pixelizeV2(img, w, h, { focus: true, colors: 14, sat }), thumb: (img, sat) => pixelizeV2(img, THUMB, THUMB, { zoom: 1.35, ybias: -0.05, colors: 8, edgeQ: 0.9, sat }) },
  detailed: { label: 'DETAILED', big: (img, sat, w = ART_W, h = ART_H) => pixelizeV2(img, w, h, { focus: false, colors: 18, edgeQ: 0.9, sat }), thumb: (img, sat) => pixelizeV2(img, THUMB, THUMB, { zoom: 1.35, ybias: -0.05, colors: 10, edgeQ: 0.93, sat }) },
  classic: { label: 'CLASSIC', big: (img, sat, w = ART_W, h = ART_H) => pixelize(img, w, h, { colors: 24 }), thumb: (img) => pixelize(img, THUMB, THUMB, { colors: 10, dither: 14 }) },
};

// placeholder art in GBC style (shown until the real art is loaded or baked). Drawn into ImageData: cheap.
function placeholderArt(card, w, h) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  const cols = card.cost ? ['W', 'U', 'B', 'R', 'G'].filter(k => card.cost[k]) : [];
  const key = card.types.includes('Land') ? 'L' : (cols[0] || 'C');
  const [a, b] = CARD_COL[key].map(hexRGB);
  const id = x.createImageData(w, h), d = id.data;
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const t = yy / h + (BAYER4[(yy & 3) * 4 + (xx & 3)] / 16 - 0.5) * 0.35, col = t < 0.55 ? a : b, i = (yy * w + xx) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  x.imageSmoothingEnabled = false;
  const sc = Math.max(1, Math.floor(Math.min(w / 12, h / 16)));
  x.save(); x.scale(sc, sc); drawText(x, card.name[0], Math.round(w / sc / 2 - 2.5), Math.round(h / sc / 2 - 4), PAL.ink); x.restore();
  return c;
}
function hexRGB(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(ch => ch + ch).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }

// ---------------- card art: downloaded once, baked once into pixel-art PNGs, loaded on demand ----------------
// Baked style (decided 2026-12-21): 10 colors + strong ordered dither, saturation 1.15.
// Changing the recipe means a new ART_STYLE_ID: the game then re-bakes into a new folder from the cached sources.
const ART_STYLE_ID = 'd10';
const ART_SAT = 1.15;
const ART_SIZES = { big: [ART_W, ART_H], mid: [MID_W, MID_H], thumb: [THUMB, THUMB], full: [FULL_W, FULL_H] };
function bakeArt(img, size) {
  if (size === 'thumb') return pixelizeV2(img, THUMB, THUMB, { zoom: 1.35, ybias: -0.05, colors: 10, edgeQ: 0.93, sat: ART_SAT });
  const [w, h] = ART_SIZES[size];
  return pixelizeV2(img, w, h, { focus: false, colors: 10, dither: 40, edgeQ: 0.9, sat: ART_SAT });
}
// file name for a card's art; same names add_art.py used, so an old art_cache folder can be copied into art/src
function artKey(name, card) {
  return card.set ? `${card.set}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}` : `fdn_${card.num}`;
}
function canvasPNG(c) { return new Promise(res => c.toBlob(b => b.arrayBuffer().then(buf => res(new Uint8Array(buf))), 'image/png')); }

// ---- basic lands by set (files from tools/extra_art.py: land_<set>_<name>_<number>.jpg) ----
// small sets have no basics of their own: their decks use the ones from the first set of the block
const LAND_SET = { plc: 'tsp', vis: 'mir', wth: 'mir', ulg: 'usg', uds: 'usg', all: 'ice', csp: 'ice', sth: 'tmp', exo: 'tmp', nem: 'mmq', pcy: 'mmq', pls: 'inv', apc: 'inv', tor: 'ody', jud: 'ody', lgn: 'ons', scg: 'ons' };
function landSetOf(deck) {
  const mine = typeof SAVE !== 'undefined' && SAVE.custom.find(d => d.id === deck);
  const s = mine ? (mine.tower && TOWERS[mine.tower] ? TOWERS[mine.tower].sets[0] : 'fdn') : setOfDeck(deck);
  return LAND_SET[s] || s;
}

const ArtStore = {
  lands: {},      // 'mir_plains' -> ['land_mir_plains_331', ...]
  bakedX: new Set(), // the ones already pixelized
  coin: null,     // the Black Lotus for the coin, if it was downloaded
  scanExtras() {
    this.lands = {}; const all = new Set(Platform.listArt('src'));
    for (const f of all) { const m = /^(land_([a-z0-9]+_[a-z]+)_[a-z0-9]+)\.jpg$/.exec(f); if (m) (this.lands[m[2]] = this.lands[m[2]] || []).push(m[1]); }
    for (const k in this.lands) this.lands[k].sort();
    if (all.has('coin_black_lotus.jpg')) loadImage(this.url('src/coin_black_lotus.jpg'), true).then(img => { this.coin = pixelizeV2(img, 38, 38, { zoom: 1.15, colors: 12, dither: 30, edgeQ: 0.9, sat: ART_SAT }); }).catch(() => { });
  },
  // which illustration a land in a duel shows: each copy keeps its own for the whole game
  variant(c) { if (!c || typeof c === 'string' || !c.artSet) return null; const l = this.lands[`${c.artSet}_${c.name.toLowerCase()}`]; return l && l.length ? l[c.id % l.length] : null; },
  data: null, total: 0, baked: null, mem: { big: {}, mid: {}, thumb: {}, full: {} }, ph: {}, req: {},
  queue: [], busy: false, failed: 0, offline: false, waiters: {}, current: '',
  init(data) {
    this.data = data;
    this.total = this.names().length;
    const done = Platform.listArt(`baked/${ART_STYLE_ID}/big`).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4));
    this.baked = new Set(done.filter(k => !k.startsWith('land_'))); this.bakedX = new Set(done.filter(k => k.startsWith('land_')));
    this.scanExtras();
  },
  get loaded() { return this.baked ? this.baked.size : 0; },
  // only cards the game can use: the data also lists whole sets whose cards aren't implemented yet
  // (and sets whose floor isn't open: those cards are in no binder)
  names() { const open = typeof BINDERS !== 'undefined' ? new Set(BINDERS.flatMap(poolOf)) : null; return Object.keys(this.data.cards).filter(n => open ? isBasic(n) || open.has(n) : typeof cardIsReady !== 'function' || cardIsReady(n)); },
  missing() { return this.names().filter(n => !this.baked.has(artKey(n, this.data.cards[n]))); },
  url(rel) { return `${Platform.artBase}/${rel}`; },
  // lookups used by the UI: return the art if it's in memory, otherwise start loading it and return a placeholder
  thumbOf(c) { return this.lookup(c, 'thumb') || this.placeholder(c, 'thumb'); },
  bigOf(c) { return this.lookup(c, 'big') || this.placeholder(c, 'big'); },
  midOf(c) { return this.lookup(c, 'mid'); },
  lookup(c, size) {
    const n = typeof c === 'string' ? c : c.name;
    if (c.isToken || !this.data.cards[n]) return null;
    const v = this.variant(c); if (v) { if (this.mem[size][v]) return this.mem[size][v]; this.requestLand(v, size); }
    const got = this.mem[size][n]; if (got) return got;
    this.request(n, size);
    return null;
  },
  placeholder(c, size) {
    const n = typeof c === 'string' ? c : c.name;
    const [w, h] = ART_SIZES[size];
    if (c.isToken || !this.data.cards[n]) return this.tokenArt(c, w, h, size[0]);
    const k = size + ':' + n;
    return this.ph[k] || (this.ph[k] = placeholderArt(this.data.cards[n], w, h));
  },
  tokenArt(c, w, h, k) {
    this._tok = this._tok || {};
    const key = (c.name || c) + k;
    if (!this._tok[key]) this._tok[key] = tokenPicture(c.def || { name: String(c), types: ['Creature'], colors: [] }, w, h);
    return this._tok[key];
  },
  request(n, size) {
    if (!Platform.artBase) return;
    const rk = size + ':' + n; if (this.req[rk]) return; this.req[rk] = true;
    const key = artKey(n, this.data.cards[n]);
    if (!this.baked.has(key)) { this.enqueue(n, true); return; }
    loadImage(this.url(`baked/${ART_STYLE_ID}/${size}/${key}.png`), true)
      .then(img => { this.mem[size][n] = img; this.wake(n); })
      .catch(() => { this.baked.delete(key); this.enqueue(n, true); });
  },
  requestLand(v, size) {
    const rk = size + ':' + v; if (this.req[rk]) return; this.req[rk] = true;
    if (this.bakedX.has(v)) loadImage(this.url(`baked/${ART_STYLE_ID}/${size}/${v}.png`), true).then(img => { this.mem[size][v] = img; }).catch(() => { this.bakedX.delete(v); this.enqueue('@' + v, true); });
    else this.enqueue('@' + v, true);
  },
  async bakeLand(v) {
    if (this.bakedX.has(v)) return;
    const img = await loadImage(this.url(`src/${v}.jpg`), true);
    for (const size of ['big', 'mid', 'thumb', 'full']) { const c = bakeArt(img, size); this.mem[size][v] = c; await Platform.writeArt(`baked/${ART_STYLE_ID}/${size}/${v}.png`, await canvasPNG(c)); await sleep(0); }
    this.bakedX.add(v);
  },
  // full-screen version (card detail view); resolves once it's loaded or baked
  async getFull(n, c) {
    const v = this.variant(c);
    if (v) { try { if (!this.mem.full[v]) { if (this.bakedX.has(v)) this.mem.full[v] = await loadImage(this.url(`baked/${ART_STYLE_ID}/full/${v}.png`), true); else await this.bakeLand(v); } return this.mem.full[v]; } catch (e) { console.warn('land art', v, e); } }
    return this.getFull0(n);
  },
  getFull0(n) {
    const card = this.data.cards[n];
    if (!card) return Promise.resolve(this.tokenArt(n, FULL_W, FULL_H, 'f'));
    if (this.mem.full[n]) return Promise.resolve(this.mem.full[n]);
    if (!Platform.artBase) return Promise.resolve(placeholderArt(card, FULL_W, FULL_H));
    return new Promise(res => { (this.waiters[n] = this.waiters[n] || []).push(() => res(this.mem.full[n] || placeholderArt(card, FULL_W, FULL_H))); this.request(n, 'full'); });
  },
  wake(n) { const w = this.waiters[n]; if (w && this.mem.full[n]) { delete this.waiters[n]; w.forEach(f => f()); } },
  urgent: new Set(), // asked for by a screen: kept in memory once baked; the rest goes straight to disk (thousands of cards don't fit)
  enqueue(n, urgent) {
    if (urgent) this.urgent.add(n);
    if (this.queue.includes(n)) { if (urgent) { this.queue.splice(this.queue.indexOf(n), 1); this.queue.unshift(n); } }
    else if (urgent) this.queue.unshift(n); else this.queue.push(n);
    if (!this.busy) this.pump();
  },
  async pump() {
    this.busy = true;
    while (this.queue.length) {
      const n = this.queue.shift(); this.lookAhead();
      try { await this.bake(n); } catch (e) { this.failed++; this.early.delete(n); console.warn('art failed', n, e); const w = this.waiters[n]; if (w) { delete this.waiters[n]; w.forEach(f => f()); } }
      await sleep(0);
    }
    this.busy = false; this.current = '';
  },
  // the next few downloads start while the current card is being drawn (the exe spaces out the requests to Scryfall)
  early: new Map(),
  download(n) { const card = this.data.cards[n]; return Platform.fetchArt({ name: n, set: card.set || null, num: card.num, key: artKey(n, card) }); },
  lookAhead() {
    if (this.offline) return; if (!this.have) this.have = new Set(Platform.listArt('src'));
    for (const n of this.queue.slice(0, 4)) if (n[0] !== '@' && !this.early.has(n) && !this.have.has(artKey(n, this.data.cards[n]) + '.jpg')) { const p = this.download(n); p.catch(() => {}); this.early.set(n, p); }
  },
  // source JPEG (downloading it the first time) -> 4 pixel-art PNGs on disk + in memory
  async bake(n) {
    if (n[0] === '@') return this.bakeLand(n.slice(1));
    const card = this.data.cards[n], key = artKey(n, card);
    this.current = n;
    let img;
    const early = this.early.get(n); if (early) await early.catch(() => {}); // already on its way
    try { img = await loadImage(this.url(`src/${key}.jpg`), true); }
    catch (e) {
      if (this.offline) throw new Error('offline');
      try { await (early || this.download(n)); this.dlFails = 0; }
      catch (err) { if (++this.dlFails >= 5) this.offline = true; throw err; } // 5 failures in a row: stop trying until next launch
      img = await loadImage(this.url(`src/${key}.jpg`) + '?' + Date.now(), true);
    }
    for (const size of ['big', 'mid', 'thumb', 'full']) {
      const c = bakeArt(img, size);
      if (this.urgent.has(n)) this.mem[size][n] = c;
      await Platform.writeArt(`baked/${ART_STYLE_ID}/${size}/${key}.png`, await canvasPNG(c));
      await sleep(0);
    }
    this.early.delete(n); this.baked.add(key);
    if (this.urgent.has(n)) for (const size of ['big', 'mid', 'thumb', 'full']) if (!this.mem[size][n]) { delete this.req[size + ':' + n]; this.request(n, size); } // asked for halfway through
    this.urgent.delete(n); this.wake(n);
  },
  dlFails: 0,
  // bakes everything that's missing (first launch); onTick is called after each card
  // cards of the theme decks first: they're the ones you meet at the tables
  prepareAll() { const deck = new Set(Object.values(this.data.decks || {}).flat().map(e => e[1])), l = this.missing(); for (const n of l.filter(n => deck.has(n)).concat(l.filter(n => !deck.has(n)))) this.enqueue(n, false); },
};

// ---------------- flavor text: downloaded once by the exe into art/flavor.json (never part of the repo) ----------------
const FLAVOR_COL = '#6a5480';
const Flavor = {
  text: {}, // art key -> text ('' = the card has none)
  init() { // reads what's on disk, then asks for whatever is missing in the background
    this.text = Platform.loadFlavor();
    const C = ArtStore.data.cards;
    const need = ArtStore.names().filter(n => !isBasic(n) && this.text[artKey(n, C[n])] === undefined).map(n => ({ key: artKey(n, C[n]), name: n, set: C[n].set || 'fdn', num: C[n].num }));
    if (need.length) Platform.fetchFlavor(need).then(got => Object.assign(this.text, got)).catch(e => console.warn('flavor text not downloaded; trying again next time', e));
  },
  of(card) {
    const c = ArtStore.data.cards[card.name]; if (!c || card.isToken || card.faceDown) return '';
    return (this.text[artKey(card.name, c)] || '').normalize('NFKD').replace(/[\u0300-\u036f*]/g, '').replace(/\u2014/g, '-');
  },
  // wrapped lines, with a blank line first so they stand apart from the rules text
  lines(card, w) { const t = this.of(card); return t ? [''].concat(...t.split('\n').map(p => wrapRich(p, w))) : []; },
};
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function loadImage(src, cors) { return new Promise((res, rej) => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = rej; im.src = src; }); }

// token pictures: simple original pixel creatures on a colored field
function tokenPicture(def, w, h) {
  const c = mkCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const col = (def.colors && def.colors[0]) || 'G';
  const [a, b] = CARD_COL[col] || CARD_COL.C;
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const t = yy / h + (BAYER4[(yy & 3) * 4 + (xx & 3)] / 16 - 0.5) * 0.3; x.fillStyle = t < 0.62 ? a : b; x.fillRect(xx, yy, 1, 1); }
  const shapes = {
    Saproling: ['....####....', '..########..', '.###.##.###.', '############', '..########..', '....#..#....', '....#..#....', '...##..##...'],
    Goblin: ['..#......#..', '..##....##..', '...######...', '..#.####.#..', '..########..', '...#.##.#...', '....####....', '...##..##...'],
    Citizen: ['....####....', '....####....', '.....##.....', '...######...', '..#.####.#..', '....####....', '....#..#....', '...##..##...'],
    Camarid: ['..##....##..', '.####..####.', '..########..', '...######...', '..##.##.##..', '.#..#..#..#.', '............', '............'],
    Thrull: ['...#....#...', '...######...', '..#.####.#..', '..########..', '...######...', '..##....##..', '..#......#..', '............'],
  };
  const sh = shapes[def.name] || shapes.Citizen;
  const sc = Math.max(1, Math.floor(Math.min(w / 14, h / 10)));
  const ox = Math.round((w - 12 * sc) / 2), oy = Math.round((h - 8 * sc) / 2) + (h > 40 ? 4 : 0);
  x.fillStyle = '#202030';
  sh.forEach((row, yy) => { for (let xx = 0; xx < 12; xx++) if (row[xx] === '#') x.fillRect(ox + xx * sc, oy + yy * sc, sc, sc); });
  if (w >= 60) { x.fillStyle = 'rgba(32,32,48,0.6)'; x.fillRect(0, h - 10, w, 10); drawText(x, def.name.toUpperCase() + ' TOKEN', 3, h - 9, '#f8f8f8'); }
  return c;
}

// ---------------- card back (original design) ----------------
function cardBack(w, h) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  x.fillStyle = '#201828'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#583870'; x.fillRect(1, 1, w - 2, h - 2);
  x.fillStyle = '#8858a8'; x.fillRect(2, 2, w - 4, h - 4);
  x.fillStyle = '#583870'; for (let yy = 2; yy < h - 2; yy++) for (let xx = 2; xx < w - 2; xx++) if ((xx + yy) % 4 === 0) x.fillRect(xx, yy, 1, 1);
  x.fillStyle = '#f0c850'; const cx = w / 2 | 0, cy = h / 2 | 0;
  x.fillRect(cx - 1, cy - 3, 2, 6); x.fillRect(cx - 3, cy - 1, 6, 2);
  x.fillStyle = '#fff0b0'; x.fillRect(cx - 1, cy - 1, 2, 2);
  return c;
}

// ---------------- sound: tiny chiptune synth ----------------
const Sound = {
  ctx: null, sfxOn: true, musicOn: true, master: null, track: null, timer: null, step: 0, nextT: 0,
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
    this.master = this.ctx.createGain(); this.master.gain.value = 0.18; this.master.connect(this.ctx.destination);
    this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (this.pendingMusic) { const m = this.pendingMusic; this.pendingMusic = null; this.music(m); }
    return true;
  },
  tone(freq, dur, type = 'square', vol = 0.5, when = 0, slide = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.linearRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.4, when = 0, hp = 800) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.02);
  },
  sfx(name) {
    if (!this.sfxOn || !this.ctx) return;
    const T = (f, d, ty, v, w, sl) => this.tone(f, d, ty, v, w, sl);
    switch (name) {
      case 'move': T(1320, 0.03, 'square', 0.15); break;
      case 'select': T(990, 0.05, 'square', 0.25); T(1480, 0.07, 'square', 0.25, 0.05); break;
      case 'back': T(660, 0.06, 'square', 0.2); T(440, 0.08, 'square', 0.2, 0.05); break;
      case 'text': T(1760, 0.015, 'square', 0.06); break;
      case 'draw': T(880, 0.04, 'triangle', 0.4); T(1320, 0.05, 'triangle', 0.35, 0.03); break;
      case 'shuffle': for (let i = 0; i < 9; i++) this.noise(0.03, 0.25, i * 0.06, 2500); break;
      case 'cast': [523, 659, 784, 1046].forEach((f, i) => T(f, 0.09, 'square', 0.22, i * 0.06)); break;
      case 'land': T(196, 0.12, 'triangle', 0.6); T(294, 0.1, 'triangle', 0.4, 0.06); break;
      case 'attack': T(220, 0.18, 'sawtooth', 0.25, 0, 2); this.noise(0.12, 0.2, 0.02, 1200); break;
      case 'hit': this.noise(0.16, 0.45, 0, 400); T(110, 0.12, 'square', 0.3, 0, 0.5); break;
      case 'heal': [784, 988, 1175].forEach((f, i) => T(f, 0.08, 'triangle', 0.3, i * 0.05)); break;
      case 'die': T(440, 0.35, 'square', 0.25, 0, 0.25); break;
      case 'bump': T(110, 0.05, 'square', 0.25); break;
      case 'win': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => T(f, i === 5 ? 0.5 : 0.12, 'square', 0.3, i * 0.12)); break;
      case 'lose': [392, 370, 349, 262].forEach((f, i) => T(f, i === 3 ? 0.6 : 0.2, 'square', 0.25, i * 0.22)); break;
      case 'start': [262, 392, 523, 784].forEach((f, i) => T(f, 0.1, 'square', 0.3, i * 0.08)); break;
      case 'phase': T(1568, 0.04, 'triangle', 0.22); T(2093, 0.05, 'triangle', 0.18, 0.04); break;
      case 'turn': [392, 523, 659].forEach((f, i) => T(f, 0.09, 'square', 0.22, i * 0.07)); T(784, 0.18, 'square', 0.22, 0.21); break;
      case 'oppturn': [440, 370, 330].forEach((f, i) => T(f, 0.09, 'square', 0.2, i * 0.07)); T(294, 0.18, 'square', 0.2, 0.21); break;
      case 'door': this.noise(0.08, 0.25, 0, 300); T(330, 0.08, 'square', 0.2, 0.05); T(494, 0.1, 'square', 0.2, 0.12); break;
      case 'coin': T(1975, 0.05, 'square', 0.2); T(2637, 0.12, 'square', 0.2, 0.05); this.noise(0.05, 0.2, 0.2, 600); break;
      case 'rip': for (let i = 0; i < 6; i++) this.noise(0.05, 0.3, i * 0.035, 1800 + i * 300); break;
      case 'rare': [784, 988, 1175, 1568].forEach((f, i) => T(f, 0.1, 'square', 0.25, i * 0.07)); T(2093, 0.25, 'triangle', 0.2, 0.28); break;
      case 'medal': [523, 659, 784, 1046, 1318].forEach((f, i) => T(f, 0.12, 'square', 0.28, i * 0.1)); [1046, 1318, 1568].forEach(f => T(f, 0.9, 'triangle', 0.22, 0.55)); this.noise(0.25, 0.12, 0.55, 5000); break;
      case 'suspend': [1046, 784, 523].forEach((f, i) => T(f, 0.08, 'triangle', 0.3, i * 0.06)); break;
    }
  },
  // music: arrays of [melodyNote, bassNote] per 8th; '' = rest
  tracks: {
    room: { bpm: 128, mel: 'E5 G5 C6 G5 A5 G5 E5 - D5 E5 F5 D5 E5 C5 G4 - C5 E5 G5 E5 F5 A5 C6 - B5 A5 G5 F5 E5 D5 C5 - E5 G5 C6 G5 A5 C6 E6 - D6 C6 B5 A5 G5 E5 C5 - F5 A5 C6 A5 G5 E5 C5 E5 D5 - G4 B4 C5 - - -',
      bass: 'C3 - G3 - A2 - E3 - F2 - C3 - G2 - G3 - C3 - G3 - F2 - A2 - G2 - B2 - C3 - - - C3 - G3 - A2 - E3 - F2 - C3 - G2 - G3 - F2 - A2 - C3 - G2 - G2 - B2 - C3 - - -' },
    duel: { bpm: 152, mel: 'A4 - C5 E5 A5 - G5 E5 F5 - E5 D5 E5 - - - A4 - C5 E5 A5 - B5 C6 B5 - A5 G5 A5 - - - F5 - A5 C6 F6 - E6 C6 G5 - B5 D6 G6 - F6 D6 E6 - D6 C6 B5 - G5 B5 A5 - - - - - - -',
      bass: 'A2 A3 A2 A3 A2 A3 A2 A3 D3 D4 D3 D4 E3 E4 E3 E4 A2 A3 A2 A3 A2 A3 A2 A3 D3 D4 D3 D4 E3 E4 E3 E4 F2 F3 F2 F3 F2 F3 F2 F3 G2 G3 G2 G3 G2 G3 G2 G3 E2 E3 E2 E3 E2 E3 G#2 G#3 A2 A3 A2 A3 A2 A3 A2 A3' },
    room2: { bpm: 112, mel: 'A4 - E5 - D5 C5 B4 - A4 - E5 - G5 - F5 E5 - - D5 - A5 - G5 F5 E5 - D5 - C5 - B4 - G#4 - A4 - E5 - D5 C5 B4 - C5 - E5 - A5 - G#5 - - - F5 - E5 - D5 - C5 - B4 - C5 - B4 - A4 - - -',
      bass: 'A2 - - - E3 - - - A2 - - - E3 - - - D3 - - - A2 - - - E2 - - - E3 - - - A2 - - - E3 - - - C3 - - - E3 - - - F2 - - - C3 - - - E2 - - - E3 - - -' },
    title: { bpm: 100, mel: 'C5 - E5 - G5 - C6 - B5 - G5 - E5 - - - A4 - C5 - E5 - A5 - G5 - E5 - D5 - - - F4 - A4 - C5 - F5 - E5 - C5 - G4 - - - G4 - B4 - D5 - G5 - F5 - D5 - B4 - - -',
      bass: 'C3 - - - G2 - - - C3 - - - G2 - - - A2 - - - E2 - - - A2 - - - E2 - - - F2 - - - C3 - - - F2 - - - C3 - - - G2 - - - D3 - - - G2 - - - B2 - - -' },
    map: { bpm: 136, mel: 'G4 - B4 D5 G5 - F#5 E5 D5 - B4 - C5 - D5 - E5 - G5 E5 D5 - B4 G4 A4 - B4 - A4 - - - G4 - B4 D5 G5 - A5 B5 C6 - B5 A5 G5 - E5 - D5 - G5 F#5 E5 D5 C5 B4 A4 - G4 - - - - -',
      bass: 'G2 - D3 - G2 - D3 - C3 - G3 - C3 - G3 - E3 - B3 - C3 - G3 - D3 - A3 - D3 - F#3 - G2 - D3 - G2 - D3 - C3 - G3 - A2 - E3 - C3 - G3 - D3 - A3 - D3 - F#3 - G2 - D3 -' },
    tower: { bpm: 96, mel: 'D5 - F5 - A5 - G5 F5 E5 - - - C5 - E5 - G5 - F5 E5 D5 - - - A4 - D5 - F5 - E5 D5 C#5 - - - D5 - A5 - G5 - F5 - E5 - G5 - F5 E5 D5 C#5 D5 - - - - - - - - - - -',
      bass: 'D3 - - - A2 - - - C3 - - - G2 - - - A#2 - - - F2 - - - A2 - - - A2 - - - D3 - - - A2 - - - C3 - - - G2 - - - A#2 - - - A2 - - - D3 - - - - - - -' },
    leader: { bpm: 164, mel: 'E4 E5 - E5 D5 E5 G5 - F#5 - E5 D5 B4 - - - E4 E5 - E5 D5 E5 A5 - G5 F#5 E5 F#5 B5 - - - C6 - B5 A5 G5 - E5 - A5 - G5 F#5 E5 - C5 - B4 D#5 F#5 A5 G5 F#5 D#5 B4 E5 - B4 G4 E4 - - -',
      bass: 'E2 E3 E2 E3 E2 E3 E2 E3 D2 D3 D2 D3 B2 B3 B2 B3 E2 E3 E2 E3 A2 A3 A2 A3 C3 C4 C3 C4 B2 B3 B2 B3 C3 C4 C3 C4 C3 C4 E3 E4 A2 A3 A2 A3 F#2 F#3 F#2 F#3 B2 B3 B2 B3 B2 B3 D#3 D#4 E2 E3 B2 B3 E2 - - -' },
    library: { bpm: 88, mel: 'A4 - C5 - F5 - E5 - D5 - C5 - A4 - - - G4 - A4 - A#4 - C5 - D5 - C5 - A#4 - A4 - G4 - - - F4 - A4 - C5 - F5 - G5 - F5 - E5 - D5 - C5 - - - E5 - F5 - - - - -',
      bass: 'F2 - - - C3 - - - D3 - - - A2 - - - A#2 - - - F2 - - - C3 - - - C3 - - - F2 - - - C3 - - - D3 - - - A#2 - - - C3 - - - C3 - - - F2 - - - - - - -' },
  },
  freq(n) {
    const m = /^([A-G])(#?)(\d)$/.exec(n); if (!m) return 0;
    const semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
    return 440 * Math.pow(2, (semi - 9) / 12 + (+m[3] - 4));
  },
  music(name) {
    if (this.track === name && this.timer) return;
    this.stopMusic(); this.track = name;
    if (!this.ctx) { this.pendingMusic = name; return; }
    if (!name || !this.musicOn) return;
    const tr = this.tracks[name]; const mel = tr.mel.split(' '), bass = tr.bass.split(' ');
    const len = Math.max(mel.length, bass.length), dt = 60 / tr.bpm / 2;
    this.step = 0; this.nextT = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => {
      while (this.nextT < this.ctx.currentTime + 0.25) {
        const i = this.step % len, w = this.nextT - this.ctx.currentTime;
        const m = mel[i % mel.length], b = bass[i % bass.length];
        if (m && m !== '-') this.tone(this.freq(m), dt * 0.9, 'square', 0.16, w);
        if (b && b !== '-') this.tone(this.freq(b), dt * 0.95, 'triangle', 0.5, w);
        this.step++; this.nextT += dt;
      }
    }, 60);
  },
  stopMusic() { if (this.timer) clearInterval(this.timer); this.timer = null; },
  setMusic(on) { this.musicOn = on; const t = this.track; this.stopMusic(); this.track = null; if (on && t) this.music(t); else this.track = t; },
};

// ---------------- sprites (3 colors + transparent, like GBC OBJ palettes) ----------------
const SPR = {
  down: [
    '......3333......', '....33222233....', '...3222222223...', '...3222222223...', '..333333333333..', '...3111111113...',
    '...3131111313...', '...3131111313...', '...3111111113...', '....31111113....', '...3322222233...', '..311322223113..',
    '..311322223113..', '...3333333333...', '....333..333....', '....333..333....'],
  downW: [
    '......3333......', '....33222233....', '...3222222223...', '...3222222223...', '..333333333333..', '...3111111113...',
    '...3131111313...', '...3131111313...', '...3111111113...', '....31111113....', '...3322222233...', '..311322223113..',
    '..311322223113..', '...3333333333...', '....333..333....', '....333.........'],
  up: [
    '......3333......', '....33222233....', '...3222222223...', '...3222222223...', '..333333333333..', '...3333333333...',
    '...3333333333...', '...3333333333...', '...3333333333...', '....31111113....', '...3322222233...', '..311322223113..',
    '..311322223113..', '...3333333333...', '....333..333....', '....333..333....'],
  upW: [
    '......3333......', '....33222233....', '...3222222223...', '...3222222223...', '..333333333333..', '...3333333333...',
    '...3333333333...', '...3333333333...', '...3333333333...', '....31111113....', '...3322222233...', '..311322223113..',
    '..311322223113..', '...3333333333...', '....333..333....', '.........333....'],
  right: [
    '.....3333.......', '...33222233.....', '..3222222223....', '..32222222223...', '..3333333333333.', '..33311111113...',
    '..33311111313...', '..33311111313...', '...3311111113...', '....3311113.....', '....3222223.....', '....3221223.....',
    '....3221223.....', '....3333333.....', '....333.333.....', '....333.333.....'],
  rightW: [
    '.....3333.......', '...33222233.....', '..3222222223....', '..32222222223...', '..3333333333333.', '..33311111113...',
    '..33311111313...', '..33311111313...', '...3311111113...', '....3311113.....', '....3222223.....', '....3221223.....',
    '....3221223.....', '....3333333.....', '...333...333....', '..333.....333...'],
};
const sprCache = {};
function sprite(name, pal, flip) {
  const key = name + pal.join() + (flip ? 'f' : '');
  if (sprCache[key]) return sprCache[key];
  const c = mkCanvas(16, 16), x = c.getContext('2d');
  SPR[name].forEach((row, y) => { for (let k = 0; k < 16; k++) { const ch = row[k]; if (ch === '.') continue; x.fillStyle = pal[+ch - 1]; x.fillRect(flip ? 15 - k : k, y, 1, 1); } });
  return sprCache[key] = c;
}

if (typeof module !== 'undefined') module.exports = { pixelize };
