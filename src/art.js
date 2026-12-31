'use strict';
// ============ original pixel art: overworld sprites, portraits, tiles ============
// Everything here is drawn from code (no external images).

// ---------- palette helper ----------
function hexMix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t), g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t), bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
const INK = '#201820';

// ---------- overworld character sprites (16x16, 4 directions) ----------
// Hand-drawn heads (rows 0-9) per character and view; bodies (rows 10-15) by outfit type.
// 8-char rows are mirrored. Letters: k ink, h/H/d hair (mid/light/dark), s/S skin, w white,
// c/C clothes, p/P pants, a/A accents, o shoes, e lens, y gold.
const FACE = ['.kskssss', '.kssssks', '..ksssks', '...kkSss'];
const LFACE = ['kssssssssk', 'ssskssksss', 'kssksskssk', 'kkSssssSkk'].map(c => 'khh' + c + 'hhk'); // face framed by long hair
const BFACE = ['kssssssssk', 'ssskssksss', 'kssksskssk', 'kkSssssSkk'].map((c, i) => i < 3 ? 'khh' + c + 'hhk' : '.kkk' + c.slice(1, 9) + 'kkk.');
const FACE_SIDE = ['.khhhkskssssk...', '.khhhkssssksk...', '..khhkSssssssk..', '...kkkkSssskkk..'];
const HEADS2 = {
  player: {
    down: ['...k...kk..k....', '...kk.khhkkhk...', '..khhkhhHhhhhk..', '.khhhhHHhhhhhhk.', '.kaaaaaaaaaaaak.', '.khhshhhhhhshhk.', ...FACE],
    up: ['...k...kk..k....', '...kk.khhkkhk...', '..khhkhhhhhhhk..', '.khhhhhhhhhhhhk.', '.kaaaaaaaaaaaak.', '.khhhhhhhhhhhhk.', '.kskhhhhhhhhksk.', '.kshhdhhhhdhhsk.', '..khhhhhhhhhhk..', '...kkSssssSkk...'],
    side: ['....k..kk.k.....', '...khk.khkhk....', '..khhkkhhHhhk...', '.khhhhhHHhhhhk..', '.kaaaaaaaaaaaak.', 'kakhhhhhhshhhk..', '.kkhhhkskssssk..', '..khhhkssssksk..', '..khhhkSssskssk.', '...kkkkkSsskkk..'],
  },
  BLAZE: {
    down: ['..k..k.kk.k..k..', '..kkkhkhhkhkkk..', '.khhkhhhhhhkhhk.', 'khhhhhHHhhhhhhhk', '.khhhhhhhhhhhhk.', '.khshhshhshhshk.', ...FACE],
    up: ['..k..k.kk.k..k..', '..kkkhkhhkhkkk..', '.khhkhhhhhhkhhk.', 'khhhhhhhhhhhhhhk', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', '.kskhhhhhhhhksk.', '.kshhhhhhhhhhsk.', '..khhhhhhhhhhk..', '...kkSssssSkk...'],
    side: ['...k.k..kk.k....', '..khkhkkhhkhk...', 'kkhhhhhhhhhhhk..', '.khhhhhHHhhhhhk.', 'khhhhhhhhhhhhk..', '.khhhhhhhshhhsk.', ...FACE_SIDE],
  },
  CELESTE: {
    down: ['......kyyk......', '....kkyAAykk....', '...khhhyyhhhk...', '..khhHHhhhhhhk..', '.khhHhhhhhhhhhk.', 'khhhhhshhshhhhhk', ...LFACE],
    up: ['......kyyk......', '....kkyyyykk....', '...khhhhhhhhk...', '..khhhhhhhhhhk..', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk'],
    side: ['......kyyk......', '....kkyAAkk.....', '...khhhyyhhhk...', '..khhhhhHHhhhk..', '.khhhhhhhHhhhhk.', 'khhhhhhhhhshhsk.', 'khhhhhkskssssk..', 'khhhhhkssssksk..', 'khhhhkSsssssssk.', 'khhhkkkkSssskkk.'],
    hang: true,
  },
  MARIN: {
    down: ['................', '.....kkkkkk.....', '...kkhhhhhhkk...', '..khhHHhhhhhhk..', '.khhHhhhhhhhhhk.', 'khhhhhhhhhhhhhhk', ...BFACE],
    up: ['................', '.....kkkkkk.....', '...kkhhhhhhkk...', '..khhhhhhhhhhk..', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk', '.kkkkSssssSkkkk.'],
    side: ['................', '....kkkkkkk.....', '..kkhhhhhhhkk...', '.khhhhhHHhhhhk..', 'khhhhhhhHhhhhhk.', 'khhhhhhhhhhhhhk.', 'khhhhhkskaaaak..', 'khhhhhksssaeak..', 'khhhhhkSssaaask.', '.kkkkkkkSssskkk.'],
  },
  NOX: { // slicked-back short hair (the official portrait design is a man)
    down: ['................', '....kkkkkkkk....', '...khhhhhhhhk...', '..khhHHHHHhhhk..', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', ...FACE],
    up: ['................', '....kkkkkkkk....', '...khhhhhhhhk...', '..khhhhhhhhhhk..', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', '.kskhhhhhhhhksk.', '.kshhhhhhhhhhsk.', '..khhhhhhhhhhk..', '...kkSssssSkk...'],
    side: ['................', '...kkkkkkkk.....', '..khhhhhhhhk....', '.khhhhHHHHhhk...', 'khhhhhhhhhhhhk..', '.khhhhhhhhshhsk.', ...FACE_SIDE],
  },
  NOX_LONG: {
    down: ['................', '.....kkkkkk.....', '...kkhhhhhhkk...', '..khhhhhhHHhhk..', '.khhhhhhhhHhhhk.', 'khhhhshhhhhhhhhk', ...LFACE],
    up: ['................', '.....kkkkkk.....', '...kkhhhhhhkk...', '..khhhhhhhhhhk..', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk'],
    side: ['................', '....kkkkkkk.....', '..kkhhhhhhhkk...', '.khhhhhHHhhhhk..', 'khhhhhhhhHhhhhk.', 'khhhhhhhhhhshsk.', 'khhhhhkskssssk..', 'khhhhhkssssAsk..', 'khhhhkSsssssssk.', 'khhhkkkkSssskkk.'],
    hang: true,
  },
  FERN: {
    down: ['........kAAk....', '....kkkkkAk.....', '...khhhhhkhhk...', '..khhHHhhhhhhk..', '.khhHhhhhhhhhhk.', '.khshhhshhhshhk.', ...FACE],
    up: ['........kAAk....', '....kkkkkAk.....', '...khhhhhkhhk...', '..khhhhhhhhhhk..', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', '.kskhhhhhhhhksk.', '.kshhhhhhhhhhsk.', '..khhhhhhhhhhk..', '...kkSssssSkk...'],
    side: ['......kAAk......', '....kkkAkkk.....', '..kkhhhkhhhkk...', '.khhhhhHHhhhhk..', 'khhhhhhhHhhhhhk.', '.khhhhhhhhshhsk.', ...FACE_SIDE],
  },
  SPORA: {
    down: ['.....kkkkkk.....', '...kkaaawaaakk..', '..kawwaaaaawwak.', '.kaawwaaaaaaaaak', 'kaaaaaaawwaaaaak', 'kkkkkkkkkkkkkkkk', '.khskssssssskhk.', '.khssskssksssk..', '..kssskssksssk..', '...kkSssssSkk...'],
    up: ['.....kkkkkk.....', '...kkaaawaaakk..', '..kawwaaaaawwak.', '.kaawwaaaaaaaaak', 'kaaaaaaawwaaaaak', 'kkkkkkkkkkkkkkkk', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', '..khhhhhhhhhhk..', '...kkSssssSkk...'],
    side: ['....kkkkkk......', '..kkaawaaaakk...', '.kawwaaaaawwak..', 'kaaaaaaaaaaaaak.', 'kawaaaaaawwaaaak', 'kkkkkkkkkkkkkkkk', '..khhkskssssk...', '..khhkssssksk...', '..khhkSssssssk..', '...kkkkSssskkk..'],
  },
  'SIR ROLAND': {
    down: ['.......kAk......', '......kAAAk.....', '....kkkkAkkk....', '...kaawaaaaak...', '..kawaaaaaaaak..', '.kaakkkkkkkkaak.', '.kaksssssssskak.', '.kaksskssksskak.', '..kakssssssak k.'.replace(' k', 'k.'), '...kkkkkkkkkk...'],
    up: ['.......kAk......', '......kAAAk.....', '....kkkkAkkk....', '...kaaaaaaaak...', '..kaaaaaaaaaak..', '..kaaaaaaaaaak..', '.kaaaaaaaaaaaak.', '.kaaaaaaaaaaaak.', '..kaaaaaaaaaak..', '...kkkkkkkkkk...'],
    side: ['....kAk.........', '...kAAAk........', '...kkkAkkkk.....', '..kaaawaaaaak...', '.kaaaaaaaaaaak..', '.kaaaaaakkkkkk..', '.kaaaaaksssskk..', '.kaaaaaksssksk..', '..kaaaakSsssssk.', '...kkkkkkkkkkk..'],
  },
  CHRONO: {
    down: ['................', '....kkkkkkkk....', '...khhhhHHhhk...', '..khhHHhhhhhhk..', '.kyykeykkyekyyk.'.slice(0, 16), '.khhyykkkkyyhhk.', ...FACE],
    up: ['................', '....kkkkkkkk....', '...khhhhhhhhk...', '..khhhhhhhhhhk..', '.kyyyyyyyyyyyyk.', '.khhhhhhhhhhhhk.', '.kskhhhhhhhhksk.', '.kshhhhhhhhhhsk.', '..khhhhhhhhhhk..', '...kkSssssSkk...'],
    side: ['................', '....kkkkkkk.....', '..kkhhhhHHhkk...', '.khhhhHHhhhhhk..', '.kyyyyyyyykeyk..', '.khhhhhhhhhyykk.', ...FACE_SIDE],
  },
  VESPA: { // sliver-inspired: bone crest blades, slate hair
    down: ['.yk..........ky.', '.kyk........kyk.', '..kyk.kkkk.kyk..', '...kykhhhhkyk...', '..khhhhHHhhhhk..', 'khhhhhhhhhhhhhhk', ...BFACE],
    up: ['.yk..........ky.', '.kyk........kyk.', '..kyk.kkkk.kyk..', '...kykhhhhkyk...', '..khhhhhhhhhhk..', 'khhhhhhhhhhhhhhk', 'khhhhhdhhdhhhhhk', 'khhhhhhhhhhhhhhk', 'khhhhhhhhhhhhhhk', '.kkkkSssssSkkkk.'],
    side: ['yk..............', 'kyk.............', '.kyk.kkkkkk.....', '..kykhhhhhhkk...', '.khhhhhhHHhhhk..', 'khhhhhhhhhhhhsk.', 'khhhhhkskssssk..', 'khhhhhkssssksk..', 'khhhhhkSsssssk..', '.kkkkkkkSssskkk.'],
  },
  WARDEN: { // tower keeper: pointed wizard hat, white beard
    down: ['.......kk.......', '......kaak......', '.....kaaaak.....', '....kaayyaak....', '..kkaaaaaaaakk..', '.kkkkkkkkkkkkkk.', '.kskssss', '.kssssks', '..khhhhh', '...khhhh'],
    up: ['.......kk.......', '......kaak......', '.....kaaaak.....', '....kaaaaaak....', '..kkaaaaaaaakk..', '.kkkkkkkkkkkkkk.', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', '..khhhhhhhhhhk..', '...kkhhhhhhkk...'],
    side: ['......kk........', '.....kaak.......', '....kaaaak......', '...kaayyaak.....', '.kkaaaaaaaakk...', 'kkkkkkkkkkkkkk..', '.khhhkskssssk...', '.khhhkssssksk...', '..khhkhhhhhhhk..', '...kkkhhhhhkk...'],
  },
  ARCHIVIST: { // librarian: hair bun and glasses
    down: ['......kkkk......', '.....khhhhk.....', '....kkhhhhkk....', '..kkhhhhhhhhkk..', '.khhHHhhhhhhhhk.', '.khhhhhhhhhhhhk.', ...FACE],
    up: ['......kkkk......', '.....khhhhk.....', '....kkhhhhkk....', '..kkhhhhhhhhkk..', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', '.kskhhhhhhhhksk.', '.kshhhhhhhhhhsk.', '..khhhhhhhhhhk..', '...kkSssssSkk...'],
    side: ['.......kkkk.....', '......khhhhk....', '.....kkhhhhkk...', '..kkhhhhhhhhk...', '.khhhhhHHhhhhk..', '.khhhhhhhhshhsk.', ...FACE_SIDE],
  },
  FOREMAN: { // builder: yellow hard hat
    down: ['................', '.....kkkkkk.....', '...kkaaaaaakk...', '..kaaawaaaaaak..', '.kaaaaaaaaaaaak.', 'kkkkkkkkkkkkkkkk', ...FACE],
    up: ['................', '.....kkkkkk.....', '...kkaaaaaakk...', '..kaaaaaaaaaak..', '.kaaaaaaaaaaaak.', 'kkkkkkkkkkkkkkkk', '.khhhhhhhhhhhhk.', '.khhhhhhhhhhhhk.', '..khhhhhhhhhhk..', '...kkSssssSkk...'],
    side: ['................', '....kkkkkk......', '..kkaaaaaakk....', '.kaaawaaaaaak...', 'kaaaaaaaaaaaak..', 'kkkkkkkkkkkkkkk.', ...FACE_SIDE],
  },
};
// body rows 10-15
const BODIES = {
  shirt: {
    down: ['...kcccc', '..kcCkcc', '..ksSkcc', '...kkppp', '....kppk', '....kook'],
    downW: ['...kcccccccck...', '..kcCkcccckCck..', '..ksSkcccckSsk..', '...kkppppppkk...', '....kppk.kppk...', '....kook..kk....'],
    side: ['....kcccccck....', '....kcccCcck....', '....kcCsSk......', '....kppppk......', '....kppppk......', '....koooook.....'],
    sideW: ['....kcccccck....', '....kcccCcck....', '....kcCsSk......', '...kpppppk......', '..kppk.kppk.....', '..kook..kook....'],
  },
  dress: {
    down: ['...kcccc', '..kcCkcc', '..ksSkcc', '..kccccc', '...kkkkk', '....kook'],
    downW: ['...kcccccccck...', '..kcCkcccckCck..', '..ksSkcccckSsk..', '..kcccccccccck..', '...kkkkkkkkkk...', '....kook..kk....'],
    side: ['....kcccccck....', '....kcccCcck....', '....kcCsSkck....', '...kcccccccck...', '....kkkkkkkk....', '.....kook.......'],
    sideW: ['....kcccccck....', '....kcccCcck....', '....kcCsSkck....', '...kcccccccck...', '...kkkkkkkkk....', '..kook..kook....'],
  },
  robe: {
    down: ['...kcaac', '..kcCkac', '..ksSkac', '..kcccac', '..kccccc', '...kkkkk'],
    downW: ['...kcaacaaccck..'.slice(0, 16), '..kcCkacaakCck..', '..ksSkacaakSsk..', '..kcccacaaccck..', '..kccccccccccck.'.slice(0, 16), '...kkkkkkkkkk...'],
    side: ['....kcccccck....', '....kcccCcck....', '....kcCsSkck....', '....kccccaack...', '...kccccccaak...', '...kkkkkkkkkk...'],
    sideW: ['....kcccccck....', '....kcccCcck....', '....kcCsSkck....', '...kcccccaack...', '..kccccccccaak..', '..kkkkk..kkkkk..'],
  },
  cape: {
    down: ['..kAcccc', '.kAcCkcc', '.kcsSkcc', '.kcckppp', '.kcckppk', '..kkkook'],
    downW: ['..kAcccccccccAk.', '.kAcCkcccckCcAk.', '.kcsSkcccckSsck.', '.kcckppppppkcck.', '.kcckppk.kppkck.', '..kkkook..kkkk..'],
    side: ['...kAcccccck....', '..kAccccCcck....', '..kccccCsSk.....', '..kcccckppk.....', '..kcccckppk.....', '...kkkkkoook....'],
    sideW: ['...kAcccccck....', '..kAccccCcck....', '..kccccCsSk.....', '..kccccpppk.....', '..kccckppkppk...', '...kkkook.kook..'],
  },
  armor: {
    down: ['...kaaaa', '..kawkcc', '..kaakcc', '...kkaaa', '....kppk', '....kook'],
    downW: ['...kaaaaaaaak...', '..kawkcccckwak..', '..kaakcccckaak..', '...kkaaaaaakk...', '....kppk.kppk...', '....kook..kk....'],
    side: ['....kaaaaaak....', '....kaawaaak....', '....kacwaak.....', '....kaaaak......', '....kppppk......', '....koooook.....'],
    sideW: ['....kaaaaaak....', '....kaawaaak....', '....kacwaak.....', '...kaaaaak......', '..kppk.kppk.....', '..kook..kook....'],
  },
  stripes: {
    down: ['...kcccc', '..kcCkCC', '..ksSkcc', '...kkppp', '....kppk', '....kook'],
    downW: ['...kcccccccck...', '..kcCkCCCCkCck..', '..ksSkcccckSsk..', '...kkppppppkk...', '....kppk.kppk...', '....kook..kk....'],
    side: ['....kcccccck....', '....kCCCCCCk....', '....kcCsSk......', '....kppppk......', '....kppppk......', '....koooook.....'],
    sideW: ['....kcccccck....', '....kCCCCCCk....', '....kcCsSk......', '...kpppppk......', '..kppk.kppk.....', '..kook..kook....'],
  },
};
const CHAR = {
  player: { body: 'shirt', h: '#6a3a18', s: '#f8c8a0', c: '#e03830', p: '#3850a0', a: '#f8f8f8', o: '#583020' },
  CELESTE: { body: 'dress', h: '#f0c030', s: '#f8d8b8', c: '#f8f0f8', p: '#c8a040', a: '#f8f8f8', A: '#e83858', o: '#c8a040' },
  MARIN: { glasses: true, body: 'dress', h: '#3060c8', s: '#f8d8b8', c: '#78b8f0', p: '#283878', a: '#7888c8', e: '#e8f8ff', o: '#283878' },
  NOX: { redEyes: true, body: 'cape', h: '#382848', s: '#ece0ea', c: '#382040', p: '#201828', a: '#c02838', A: '#c02838', o: '#181018' },
  BLAZE: { body: 'shirt', h: '#e84818', s: '#f0b890', c: '#f8c030', p: '#7a3018', a: '#f8f8f8', o: '#302020' },
  FERN: { body: 'shirt', h: '#389830', s: '#f8d0a8', c: '#98c858', p: '#6a4828', a: '#f8f8f8', A: '#68d050', o: '#4a3018' },
  SPORA: { body: 'dress', h: '#6a4830', s: '#ecd4b4', c: '#688838', p: '#4a3020', a: '#b05098', o: '#4a3020' },
  'SIR ROLAND': { body: 'armor', h: '#806040', s: '#f8c8a0', c: '#d8c8a0', p: '#585068', a: '#b8c0d8', A: '#d83030', o: '#383040' },
  CHRONO: { body: 'robe', h: '#e8e8f0', s: '#f0c8a0', c: '#4050c0', p: '#302848', a: '#e8c050', y: '#c89838', e: '#78e0f8', o: '#302848' },
  WARDEN: { body: 'robe', h: '#e8e8f0', s: '#f0c8a0', c: '#5a3a90', p: '#302048', a: '#7050b8', y: '#e8c050', o: '#302048' },
  ARCHIVIST: { glasses: true, body: 'dress', h: '#a04828', s: '#f8d8b8', c: '#3a7848', p: '#284830', a: '#c8b890', e: '#e8f8ff', o: '#284830' },
  FOREMAN: { body: 'stripes', h: '#503020', s: '#e8b088', c: '#f08020', C: '#f8e040', p: '#385080', a: '#f8d020', o: '#402818' },
  VESPA: { body: 'stripes', tail: true, h: '#3a4652', s: '#f0d0b0', c: '#c89050', C: '#6a4828', p: '#4a3828', a: '#f8f8f8', y: '#ece0c0', o: '#302020' },
};
function spriteColors(sp) {
  const sh = (c, t) => hexMix(c, '#100818', t);
  return {
    k: INK, h: sp.h, H: hexMix(sp.h, '#ffffff', 0.45), d: sh(sp.h, 0.35), s: sp.s, S: hexMix(sp.s, '#a05040', 0.3), w: '#f8f8f8',
    c: sp.c, C: sp.C || sh(sp.c, 0.3), p: sp.p, P: sh(sp.p, 0.3), a: sp.a, A: sp.A || sp.a, o: sp.o || INK, e: sp.e || '#e8f8ff', y: sp.y || '#f0c838',
  };
}
function mirrorRows(rows) { return rows.map(r => r.length === 8 ? r + r.split('').reverse().join('') : r); }
const charCache = {};
function charSprite(id, dir, walk, flip) {
  const sp = CHAR[id] || CHAR.player, key = id + dir + (walk ? 1 : 0) + (flip ? 1 : 0);
  if (charCache[key]) return charCache[key];
  const H = HEADS2[id] || HEADS2.player, B = BODIES[sp.body] || BODIES.shirt;
  const head = mirrorRows(dir === 'side' ? H.side : dir === 'up' ? H.up : H.down.map((r, i) => i >= 6 && r.length === 8 ? r : r));
  let body = mirrorRows(dir === 'side' ? (walk ? B.sideW : B.side) : (walk ? B.downW : B.down));
  if (dir === 'up') body = body.map((r, y) => y === 2 ? r.replace(/S/g, 's') : r);
  const full = []; for (let y = 0; y < 16; y++) full.push('................'.split(''));
  for (let y = 0; y < 6; y++) for (let x = 0; x < 16; x++) full[y + 10][x] = body[y][x] || '.';
  head.forEach((r, y) => { for (let x = 0; x < 16; x++) if (r[x] && r[x] !== '.') full[y][x] = r[x]; });
  // long hair hangs beside the body
  if (H.hang) {
    if (dir === 'side') { for (const [x, y] of [[1, 10], [2, 10], [1, 11], [2, 11], [2, 12]]) full[y][x] = full[y][x] === '.' || x < 3 ? 'h' : full[y][x]; full[10][0] = 'k'; full[11][0] = 'k'; full[12][1] = 'k'; full[13][2] = 'k'; }
    else if (dir === 'up') { for (let y = 10; y <= 12; y++) for (let x = 1; x <= 14; x++) if (x < 4 || x > 11 || y < 12) full[y][x] = 'h'; for (let x = 1; x <= 14; x++) full[13][x] = full[13][x] === '.' ? '.' : full[13][x]; for (let y = 10; y <= 12; y++) { full[y][0] = 'k'; full[y][15] = 'k'; } for (let x = 1; x < 15; x++) if (full[13][x] === '.') full[13][x] = 'k'; }
    else { for (const y of [10, 11]) { full[y][0] = 'k'; full[y][1] = 'h'; full[y][15] = 'k'; full[y][14] = 'h'; } full[12][1] = 'k'; full[12][14] = 'k'; }
  }
  if (sp.glasses && dir !== 'up') { // thin round frames beside each eye
    const eyes = dir === 'side' ? [11] : [6, 9];
    for (const ex of eyes) { full[6][ex - 1] = 'a'; full[6][ex] = 'a'; full[6][ex + 1] = 'a'; full[7][ex - 1] = 'a'; full[7][ex + 1] = 'a'; full[8][ex] = 'e'; }
  }
  if (sp.tail) { // hooked sliver tail
    if (dir === 'side') { for (const [tx, ty, ch] of [[3, 12, 'C'], [2, 13, 'C'], [1, 13, 'k'], [2, 12, 'k'], [1, 12, 'y'], [0, 11, 'y'], [0, 10, 'k'], [1, 11, 'k'], [3, 13, 'k'], [2, 14, 'k']]) full[ty][tx] = ch; }
    if (dir === 'up') { for (const [tx, ty, ch] of [[8, 13, 'C'], [8, 14, 'C'], [9, 15, 'C'], [10, 15, 'y'], [11, 14, 'y'], [7, 13, 'k'], [7, 14, 'k'], [9, 14, 'k'], [8, 15, 'k'], [11, 15, 'k']]) full[ty][tx] = ch; }
  }
  if (sp.redEyes && dir !== 'up') { for (let y = 6; y < 10; y++) for (let k = 0; k < 16; k++) if (full[y][k] === 'k' && full[y - 1][k] === 'k' && /[s]/.test(full[y][k - 1] || '') && /[s]/.test(full[y][k + 1] || '')) full[y][k] = 'A'; }
  // cel shading: light from the upper left, shadow on the lower-right edges of hair, clothes and pants
  const src = full.map(r => r.slice());
  const at = (yy, xx) => (src[yy] && src[yy][xx]) || '.';
  for (let y = 0; y < 16; y++) for (let k = 0; k < 16; k++) {
    const ch = src[y][k], edgeR = /[k.]/.test(at(y, k + 1)), edgeD = /[k.]/.test(at(y + 1, k)), edgeUL = /[k.]/.test(at(y - 1, k)) && /[k.]/.test(at(y, k - 1));
    if (ch === 'h') { if (edgeR && y > 1) full[y][k] = 'd'; else if (edgeUL && y < 6) full[y][k] = 'H'; }
    else if (ch === 'c') { if (edgeR || (edgeD && y > 12)) full[y][k] = 'C'; else if (edgeUL) full[y][k] = 'L'; }
    else if (ch === 'p') { if (edgeR) full[y][k] = 'P'; }
    else if (ch === 'a' && y < 6) { if (edgeR) full[y][k] = 'A2'; else if (edgeUL) full[y][k] = 'aL'; }
  }
  const col = spriteColors(sp);
  col.L = hexMix(sp.c, '#ffffff', 0.35); col.A2 = hexMix(sp.a, '#100818', 0.3); col.aL = hexMix(sp.a, '#ffffff', 0.4);
  const c = mkCanvas(16, 16), x = c.getContext('2d');
  for (let y = 0; y < 16; y++) for (let k = 0; k < 16; k++) { const ch = full[y][k]; if (ch === '.' || ch === ' ') continue; x.fillStyle = col[ch] || INK; x.fillRect(flip ? 15 - k : k, y, 1, 1); }
  return charCache[key] = c;
}
function drawChar(g, id, dir, walk, step, x, y) {
  g.fillStyle = 'rgba(32,16,24,0.28)'; g.fillRect(x + 4, y + 15, 8, 2); g.fillRect(x + 3, y + 16, 10, 1);
  if (FlowArt.person(g, id, dir, walk, step, x, y)) return;
  let img;
  if (dir === 'down' || dir === 'up') img = charSprite(id, dir, walk, walk && step % 2);
  else img = charSprite(id, 'side', walk, dir === 'left');
  g.drawImage(img, x, y);
}

// ---------- portraits (48x48, in the style of the Pokémon TCG GBC duelist faces) ----------
// Built as a grid of named regions; ink lines are drawn wherever two regions meet (on the one behind),
// then each region is cel-shaded and the eyes/mouth are stamped on by hand-drawn pixel patterns.
const PORTRAITS = {
  player: { hair: 'spiky', h: '#704020', s: '#f8c8a0', eye: '#3a2010', c: '#d83830', clothes: 'jacket', head: 'band', a: '#f8f8f8', A: '#d83830', bg: 'player', eyes: 'boy', mouth: 'smile', brow: 'bold' },
  CELESTE: { hair: 'long', h: '#f0c838', s: '#f8d8b8', eye: '#2860c0', c: '#f8f4f8', clothes: 'robe', head: 'circlet', a: '#e8b830', bg: 'W', eyes: 'girl', mouth: 'smile' },
  MARIN: { hair: 'bob', h: '#2858c0', s: '#f8d8b8', eye: '#183070', c: '#70b0e8', clothes: 'collar', head: 'glasses', a: '#f8f8f8', bg: 'U', eyes: 'girl', mouth: 'neutral' },
  NOX: { hair: 'long', h: '#382850', s: '#f0e4ee', eye: '#d02030', c: '#2c2034', clothes: 'cape', a: '#c02030', bg: 'B', eyes: 'sharp', mouth: 'fang' },
  BLAZE: { hair: 'spiky', h: '#e84818', s: '#f0b890', eye: '#702010', c: '#f8c030', clothes: 'jacket', a: '#f8f8f8', A: '#e84818', bg: 'R', eyes: 'boy', mouth: 'grin', brow: 'angry' },
  FERN: { hair: 'short', h: '#389830', s: '#f8d0a8', eye: '#205c20', c: '#a8d068', clothes: 'vest', head: 'leaf', a: '#f8f0d0', bg: 'G', eyes: 'boy', mouth: 'smile', freckles: true },
  SPORA: { hair: 'bob', h: '#6a4830', s: '#ecd4b4', eye: '#5a3870', c: '#6a8838', clothes: 'collar', head: 'mushroom', a: '#b04890', bg: 'fungus', eyes: 'girl', mouth: 'smile' },
  'SIR ROLAND': { hair: 'short', h: '#806040', s: '#f8c8a0', eye: '#283858', c: '#e8e0c8', clothes: 'armor', head: 'helmet', a: '#b8c0d8', A: '#d83030', bg: 'crusaders', eyes: 'boy', mouth: 'neutral', brow: 'bold', mustache: true },
  CHRONO: { hair: 'short', h: '#e4e4f0', s: '#f0c8a0', eye: '#3050b8', c: '#4050c0', clothes: 'robe', head: 'goggles', a: '#c89838', bg: 'fracture', eyes: 'boy', mouth: 'smirk' },
  VESPA: { hair: 'swept', h: '#3a4652', s: '#f0d0b0', eye: '#d89818', c: '#c08848', clothes: 'carapace', head: 'crest', a: '#ece0c0', A: '#ece0c0', bg: 'slivers', eyes: 'sharp', mouth: 'smirk' },
};
const PW = 48, PH = 48;
function pGrid() { const g = []; for (let y = 0; y < PH; y++) g.push(new Array(PW).fill(null)); return g; }
function pEll(g, cx, cy, rx, ry, id, only) { for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1 && (!only || only(g[y][x]))) g[y][x] = id; } }
function pRect(g, x0, y0, x1, y1, id) { for (let y = Math.max(0, y0); y <= Math.min(PH - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(PW - 1, x1); x++) g[y][x] = id; }
function pPoly(g, pts, id, only) {
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    let ins = false; const px = x + 0.5, py = y + 0.5;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins; }
    if (ins && (!only || only(g[y][x]))) g[y][x] = id;
  }
}
function pPx(g, x, y, id) { if (x >= 0 && y >= 0 && x < PW && y < PH) g[y][x] = id; }
// --- backgrounds: a theme colour with a simple pattern; happy = starburst, sad = dark with gloom streaks ---
const PBG = { player: ['#e04040', '#f06868'], W: ['#f0d878', '#f8ecb0'], U: ['#3070d0', '#5890e8'], B: ['#4a3068', '#6a4890'], R: ['#d83020', '#f06030'], G: ['#40a840', '#68c860'], fungus: ['#58702c', '#7a9440'], crusaders: ['#d8a838', '#f0cc68'], fracture: ['#3058b8', '#c84040'], slivers: ['#e08838', '#f0a858'] };
function portraitBg(id, mood) {
  const c = mkCanvas(PW, PH), x = c.getContext('2d');
  const [base, light] = PBG[id] || PBG.player;
  const dot = (px, py, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  if (mood === 'sad') {
    dot(0, 0, hexMix(base, '#080410', 0.82), PW, PH);
    const streak = hexMix(base, '#080410', 0.45);
    for (let k = 0; k < PW; k += 2) { const len = 6 + ((k * 7) % 13) + ((k * 3) % 5); for (let y = PH - len; y < PH; y++) dot(k + (((y + k) >> 2) % 2), y, streak); }
    return c;
  }
  dot(0, 0, base, PW, PH);
  if (mood === 'happy') { // white-cream starburst behind the head
    x.fillStyle = light; for (let a = 0; a < 16; a++) { const an = a * Math.PI / 8; x.beginPath(); x.moveTo(24, 22); x.lineTo(24 + Math.cos(an - 0.09) * 70, 22 + Math.sin(an - 0.09) * 70); x.lineTo(24 + Math.cos(an + 0.09) * 70, 22 + Math.sin(an + 0.09) * 70); x.fill(); }
    x.fillStyle = '#fff8e0'; x.beginPath(); for (let i = 0; i < 24; i++) { const an = i * Math.PI / 12, r = i % 2 ? 17 : 23; const px = 24 + Math.cos(an) * r, py = 24 + Math.sin(an) * r; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.fill();
    return c;
  }
  switch (id) {
    case 'W': for (let y = 0; y < PH; y += 8) for (let k = (y / 8) % 2 * 4; k < PW; k += 8) { dot(k + 1, y + 3, light, 3, 1); dot(k + 2, y + 2, light, 1, 3); } break;
    case 'U': for (let y = 3; y < PH; y += 8) for (let k = 0; k < PW; k++) dot(k, y + Math.round(Math.sin(k / 3) * 1.5), light); break;
    case 'B': for (let i = 0; i < 26; i++) dot((i * 13 + 5) % 48, (i * 29 + 3) % 48, light); dot(6, 5, '#e8e0f0', 3, 3); dot(5, 6, base); break;
    case 'R': for (let k = 0; k < 8; k++) { const bx = k * 7 - 3; x.fillStyle = light; x.beginPath(); x.moveTo(bx, 48); x.lineTo(bx + 4, 26 + (k % 3) * 6); x.lineTo(bx + 8, 48); x.fill(); } break;
    case 'G': for (let y = 0; y < PH; y += 10) for (let k = ((y / 10) % 2) * 5; k < PW; k += 10) { dot(k + 1, y + 2, light, 3, 1); dot(k, y + 3, light, 5, 2); dot(k + 1, y + 5, light, 3, 1); } break;
    case 'fungus': for (let i = 0; i < 24; i++) { const px = (i * 13 + 3) % 46, py = (i * 19 + 7) % 46; dot(px, py, light, 2, 2); } break;
    case 'crusaders': for (let k = -48; k < 48; k += 8) for (let y = 0; y < PH; y++) dot(k + y, y, light, 3, 1); break;
    case 'fracture': x.fillStyle = '#c84040'; x.beginPath(); x.moveTo(48, 0); x.lineTo(48, 48); x.lineTo(10, 48); x.lineTo(32, 22); x.lineTo(20, 17); x.lineTo(40, 0); x.fill(); break;
    case 'slivers': for (let y = 0; y < PH; y += 6) for (let k = (y / 6 % 2) * 6; k < PW; k += 12) { dot(k, y, light, 6, 1); dot(k + 2, y + 1, light, 2, 2); } break;
    default: for (let y = 0; y < PH; y += 6) for (let k = (y / 6 % 2) * 6; k < PW; k += 12) dot(k, y, light, 6, 6);
  }
  return c;
}
// --- eyes (left eye; the right one is mirrored). k ink, w white, I iris, D dark iris, h highlight, L lash ---
const EYES = {
  boy: { normal: ['..kkkk.', '.kkkkkk', 'kwhIDIk', '.wIDDIk', '.wwIIIk', '..wIIk.', '...kk..'], happy: ['.......', '.......', '..kkk..', '.k...k.', 'k.....k', '.......', '.......'], sad: ['.......', '.......', 'kkkkkkk', '.wIDIIk', '..wIIk.', '...kk..', '.......'] },
  girl: { normal: ['..kkkkk', '.kkkkkk', 'kkwhIIk', '.wIDDIk', '.wwIIIk', '..wIIk.', '...kk..'], happy: ['.......', '.......', '..kkk..', '.k...k.', 'kk....k', '.......', '.......'], sad: ['.......', '.......', 'kkkkkkk', 'kwIDIIk', '..wIIk.', '...kk..', '.......'] },
  sharp: { normal: ['...kkkk', '.kkkkkk', 'kkwhIIk', '..wIDIk', '...IIIk', '....kk.', '.......'], happy: ['.......', '.......', '..kkkk.', '.k....k', 'k......', '.......', '.......'], sad: ['.......', '.......', 'kkkkkkk', '..wIDIk', '...IIk.', '....k..', '.......'] },
};
const MOUTHS = {
  neutral: ['kkkk'], smile: ['k...k', '.kkk.'], smirk: ['....k', 'kkkk.'], fang: ['k...k', '.kkk.', '.w..w'.slice(0, 5)],
  grin: ['kkkkkkk', 'kwwwwwk', '.krrrk.', '..kkk..'], open: ['.kkkkk.', 'krrrrrk', '.krrrk.', '..kkk..'], frown: ['.kkk.', 'k...k'], wail: ['.kkk.', 'krrrk', 'krrrk', '.kkk.'],
};
const portraitCache = {};
function portrait(id, mood = 'normal', st = null) {
  const key = id + ':' + mood + (st ? JSON.stringify(st) : ''); if (portraitCache[key]) return portraitCache[key];
  st = st || {};
  const P = PORTRAITS[id] || PORTRAITS.player, happy = mood === 'happy', sad = mood === 'sad';
  const g = pGrid();
  // z-order of regions (ink is drawn on the region that sits behind)
  const Z = { hb: 1, body: 2, cl: 3, cl2: 3.5, neck: 4, ear: 4.5, face: 5, hf: 6, hw: 7, hw2: 7.5, hw3: 7.8 };
  const zOf = (r) => Z[r] !== undefined ? Z[r] : Z[r.replace(/\d+$/, '')] !== undefined ? Z[r.replace(/\d+$/, '')] + parseInt(r.match(/\d+$/)[0]) * 0.01 : 3;
  // --- back hair ---
  if (P.hair === 'long') { pEll(g, 24, 20, 19, 17, 'hb'); pPoly(g, [[5, 20], [43, 20], [45, 48], [3, 48]], 'hb'); }
  if (P.hair === 'bob') { pEll(g, 24, 20, 19, 17, 'hb'); pPoly(g, [[5, 20], [43, 20], [42, 38], [36, 40], [12, 40], [6, 38]], 'hb'); }
  if (P.hair === 'short') pEll(g, 24, 19, 17, 15, 'hb');
  if (P.hair === 'spiky') { pEll(g, 24, 19, 17, 15, 'hb'); pPoly(g, [[8, 22], [0, 14], [9, 14]], 'hb'); pPoly(g, [[40, 22], [48, 14], [39, 14]], 'hb'); }
  if (P.hair === 'swept') { pEll(g, 24, 19, 17, 15, 'hb'); pPoly(g, [[7, 20], [9, 38], [13, 34], [13, 20]], 'hb'); pPoly(g, [[41, 20], [39, 38], [35, 34], [35, 20]], 'hb'); }
  // --- shoulders / clothes ---
  pPoly(g, [[0, 48], [2, 44], [10, 41], [18, 39], [30, 39], [38, 41], [46, 44], [48, 48]], 'body');
  // --- neck, ears, face ---
  pRect(g, 20, 33, 28, 42, 'neck');
  pEll(g, 13, 28, 2.4, 3.8, 'ear'); pEll(g, 35, 28, 2.4, 3.8, 'ear');
  pPoly(g, [[13.5, 15], [34.5, 15], [35, 27], [34, 32], [31, 36.5], [27.5, 39.5], [24, 40.5], [20.5, 39.5], [17, 36.5], [14, 32], [13, 27]], 'face');
  // --- clothes details ---
  const cl = P.clothes;
  if (cl === 'jacket') { pPoly(g, [[19, 42], [24, 48], [29, 42]], 'cl'); pPoly(g, [[13, 41], [19, 39], [23, 48], [16, 48]], 'cl2'); pPoly(g, [[35, 41], [29, 39], [25, 48], [32, 48]], 'cl3'); }
  if (cl === 'collar') { pPoly(g, [[15, 41], [24, 47], [33, 41], [29, 40], [24, 44], [19, 40]], 'cl'); }
  if (cl === 'vest') { pPoly(g, [[19, 42], [24, 48], [29, 42]], 'cl'); pPoly(g, [[3, 48], [5, 44], [15, 40], [21, 48]], 'cl2'); pPoly(g, [[45, 48], [43, 44], [33, 40], [27, 48]], 'cl3'); }
  if (cl === 'robe') { pPoly(g, [[16, 41], [24, 48], [32, 41]], 'cl'); pPoly(g, [[19, 41], [24, 46], [29, 41]], 'cl2'); }
  if (cl === 'cape') { pPoly(g, [[3, 46], [10, 26], [18, 40]], 'cl'); pPoly(g, [[45, 46], [38, 26], [30, 40]], 'cl2'); pPoly(g, [[19, 41], [24, 46], [29, 41]], 'cl3'); }
  if (cl === 'armor') { pPoly(g, [[0, 48], [2, 44], [12, 41], [14, 48]], 'cl'); pPoly(g, [[48, 48], [46, 44], [36, 41], [34, 48]], 'cl2'); pRect(g, 14, 43, 33, 47, 'cl3'); pRect(g, 22, 43, 25, 47, 'cl4'); }
  if (cl === 'carapace') { pPoly(g, [[3, 46], [0, 36], [11, 42]], 'cl'); pPoly(g, [[45, 46], [48, 36], [37, 42]], 'cl2'); pPoly(g, [[16, 42], [24, 47], [32, 42], [30, 40], [18, 40]], 'cl3'); }
  // --- front hair: bangs drawn as separate clumps so each gets its own outline ---
  let n = 0; const clump = (pts) => pPoly(g, pts, 'hf' + (++n));
  const cap = (rx = 16.5, ry = 9) => pEll(g, 24, 12.5, rx, ry, 'hf' + (++n));
  if (P.hair === 'spiky') {
    cap(17.5, 10); clump([[6, 12], [0, 4], [12, 6]]); clump([[11, 6], [9, -2], [19, 3]]); clump([[19, 3], [25, -4], [29, 3]]); clump([[28, 3], [39, -2], [37, 6]]); clump([[36, 6], [48, 4], [42, 12]]);
    clump([[7, 14], [8, 24], [15, 16]]); clump([[14, 16], [17, 23], [22, 16]]); clump([[21, 16], [25, 23], [28, 16]]); clump([[27, 16], [32, 23], [34, 15]]); clump([[33, 14], [40, 24], [41, 12]]);
  }
  if (P.hair === 'short') { cap(); clump([[8, 14], [9, 24], [15, 16]]); clump([[14, 16], [19, 22], [24, 16]]); clump([[23, 16], [30, 22], [33, 15]]); clump([[32, 15], [39, 24], [40, 13]]); }
  if (P.hair === 'long') { cap(); clump([[7, 14], [8, 40], [13, 17]]); clump([[41, 14], [40, 40], [35, 17]]); clump([[12, 15], [17, 22], [23, 16]]); clump([[24, 16], [31, 22], [36, 15]]); }
  if (P.hair === 'swept') { cap(); clump([[8, 14], [9, 30], [15, 17]]); clump([[14, 16], [20, 22], [25, 15]]); clump([[24, 15], [33, 21], [38, 14]]); clump([[40, 14], [39, 30], [34, 17]]); }
  if (P.hair === 'bob') { cap(); clump([[7, 14], [7, 37], [13, 17]]); clump([[41, 14], [41, 37], [35, 17]]); for (let x0 = 11; x0 < 36; x0 += 6) clump([[x0, 17], [x0 + 3, 22], [x0 + 6, 17]]); }
  // --- headwear ---
  const hw = P.head;
  if (hw === 'band') { for (let x0 = 8; x0 < 41; x0++) { const t = (x0 + 0.5 - 24) / 16.5, y0 = 11 + Math.round(t * t * 4); for (const yy of [y0, y0 + 1, y0 + 2]) if (g[yy][x0]) g[yy][x0] = 'hw'; } pPoly(g, [[39, 13], [47, 10], [46, 18]], 'hw2'); pPoly(g, [[40, 15], [46, 22], [42, 23]], 'hw3'); }
  if (hw === 'circlet') { for (let x0 = 9; x0 < 40; x0++) { const t = (x0 + 0.5 - 24) / 15, y0 = 12 + Math.round(t * t * 4); if (g[y0][x0]) g[y0][x0] = 'hw'; if (g[y0 + 1][x0]) g[y0 + 1][x0] = 'hw'; } pEll(g, 24, 13, 2.2, 2.2, 'hw2'); }
  if (hw === 'leaf') { pPoly(g, [[28, 9], [40, 0], [43, 6]], 'hw'); }
  if (hw === 'mushroom') { pEll(g, 24, 11, 24, 11, 'hw'); pRect(g, 0, 15, 47, 17, 'hw'); for (let y = 18; y < 22; y++) for (let x0 = 0; x0 < 48; x0++) if (g[y][x0] === 'hw') g[y][x0] = null; pEll(g, 12, 6, 3.2, 2.5, 'hw2'); pEll(g, 29, 4, 3.8, 2.8, 'hw3'); pEll(g, 39, 10, 2.6, 2.2, 'hw4'); pEll(g, 19, 12, 2.4, 2, 'hw5'); }
  if (hw === 'helmet') {
    pEll(g, 24, 18, 18, 15, 'hw'); pRect(g, 6, 18, 12, 40, 'hw'); pRect(g, 36, 18, 42, 40, 'hw');
    pPoly(g, [[13, 21], [35, 21], [35.5, 27], [34.5, 32], [31.5, 36.5], [27.5, 39.5], [24, 40.5], [20.5, 39.5], [16.5, 36.5], [13.5, 32], [12.5, 27]], 'face');
    pRect(g, 12, 17, 36, 20, 'hw2'); pRect(g, 23, 2, 24, 16, 'hw3'); pPoly(g, [[24, 3], [36, -2], [41, 5], [30, 8]], 'hw4');
  }
  if (hw === 'goggles') { for (let x0 = 4; x0 < 44; x0++) for (const yy of [14, 15]) if (g[yy][x0] && g[yy][x0].startsWith('h')) g[yy][x0] = 'hw'; pEll(g, 17, 14.5, 5, 4.5, 'hw2'); pEll(g, 31, 14.5, 5, 4.5, 'hw3'); }
  if (hw === 'crest') { const L1 = [[12, 18], [8, 12], [4, 5], [2, -2], [7, 4], [11, 10], [15, 16]]; pPoly(g, L1, 'hw'); pPoly(g, L1.map(([a, b]) => [48 - a, b]), 'hw2'); }
  // --- ink: outline the silhouette and every boundary between regions ---
  const at = (xx, yy) => (xx < 0 || yy < 0 || xx >= PW || yy >= PH) ? null : g[yy][xx];
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const ink = []; for (let y = 0; y < PH; y++) ink.push(new Array(PW).fill(false));
  for (let y = 0; y < PH; y++) for (let k = 0; k < PW; k++) {
    const r = g[y][k];
    if (!r) { if (N4.some(([dx, dy]) => at(k + dx, y + dy))) ink[y][k] = true; continue; }
    for (const [dx, dy] of N4) { const q = at(k + dx, y + dy); if (q && q !== r && (zOf(r) < zOf(q) || (zOf(r) === zOf(q) && r < q))) { ink[y][k] = true; break; } }
  }
  // --- colours ---
  const sh = (c, t) => hexMix(c, '#100818', t), li = (c, t) => hexMix(c, '#ffffff', t);
  const hairPal = [li(P.h, 0.45), P.h, sh(P.h, 0.35)];
  const pal = (r) => { const p0 = pal0(r); if (!st.hue) return p0; const b = p0[1]; return [hexMix(b, '#fff0b0', 0.42), b, hexMix(b, '#3a1858', 0.4)]; };
  const pal0 = (r) => {
    if (r === 'hb' || r.startsWith('hf')) return hairPal;
    if (r === 'face' || r === 'neck' || r === 'ear') return [P.s, P.s, hexMix(P.s, '#b05040', 0.32)];
    if (r === 'body' || r === 'cl2' || r === 'cl3' && cl !== 'armor' && cl !== 'jacket' && cl !== 'cape') return [li(P.c, 0.3), P.c, sh(P.c, 0.32)];
    if (cl === 'jacket' && (r === 'cl2' || r === 'cl3')) return [li(P.c, 0.3), P.c, sh(P.c, 0.32)];
    if (r === 'cl' && (cl === 'jacket' || cl === 'vest' || cl === 'collar')) return ['#ffffff', '#f4f4f4', '#c8c8d8'];
    if (r === 'cl' || r === 'cl2' || r === 'cl3' || r === 'cl4') { const c2 = cl === 'armor' ? (r === 'cl4' ? (P.A || P.a) : P.a) : cl === 'cape' ? (r === 'cl3' ? '#f4f4f4' : P.a) : cl === 'carapace' ? P.A : cl === 'robe' ? (r === 'cl2' ? sh(P.c, 0.4) : P.a) : P.a; return [li(c2, 0.35), c2, sh(c2, 0.3)]; }
    if (r.startsWith('hw')) {
      const m = { band: { hw: P.a, hw2: P.A || P.a, hw3: P.A || P.a }, circlet: { hw: P.a, hw2: '#e83848' }, leaf: { hw: '#58c048' }, mushroom: { hw: P.a, hw2: '#ffffff', hw3: '#ffffff', hw4: '#ffffff', hw5: '#ffffff' }, helmet: { hw: P.a, hw2: sh(P.a, 0.25), hw3: P.A, hw4: P.A }, goggles: { hw: P.a, hw2: P.a, hw3: P.a }, crest: { hw: P.A || P.a, hw2: P.A || P.a } }[hw] || {};
      const c2 = m[r] || P.a; return [li(c2, 0.4), c2, sh(c2, 0.3)];
    }
    return [P.c, P.c, P.c];
  };
  const out = mkCanvas(PW, PH), x = out.getContext('2d');
  if (st.bg === 'flat') { x.fillStyle = mood === 'sad' ? hexMix((PBG[P.bg] || PBG.player)[0], '#080410', 0.7) : (PBG[P.bg] || PBG.player)[0]; x.fillRect(0, 0, PW, PH); } else x.drawImage(portraitBg(P.bg, mood), 0, 0);
  const rim = sad ? hexMix(PBG[P.bg] ? PBG[P.bg][0] : '#e04040', '#ffffff', 0.15) : '#fff4dc';
  const isHair = (r) => r && (r === 'hb' || r.startsWith('hf'));
  for (let y = 0; y < PH; y++) for (let k = 0; k < PW; k++) {
    const r = g[y][k];
    if (ink[y][k]) {
      let ic = INK;
      if (st.outline === 'sel') { const near = r || N4.map(([dx, dy]) => at(k + dx, y + dy)).find(Boolean); ic = near ? sh(pal(near)[2], r ? 0.35 : 0.55) : INK; }
      if (st.outline === 'outer' && r) { ic = null; }
      if (ic) { x.fillStyle = ic; x.fillRect(k, y, 1, 1); continue; }
    }
    if (!r && st.rim === false) continue;
    if (!r) { if (N4.some(([dx, dy]) => { const yy = y + dy, xx = k + dx; return yy >= 0 && yy < PH && xx >= 0 && xx < PW && ink[yy][xx] && g[yy][xx] === null; })) { x.fillStyle = rim; x.fillRect(k, y, 1, 1); } continue; }
    const p3 = pal(r); let col = p3[1];
    const edge = (dx, dy) => { const q = at(k + dx, y + dy); return q !== r || (y + dy >= 0 && y + dy < PH && k + dx >= 0 && k + dx < PW && ink[y + dy][k + dx]); };
    if (r === 'face' || r === 'neck' || r === 'ear') {
      let shadow = false;
      for (let d = 1; d <= 2; d++) if (isHair(at(k, y - d)) || (at(k, y - d) || '').startsWith('hw')) shadow = true; // shadow cast by the bangs
      if (r === 'neck' && y < 37) shadow = true;
      if (r === 'face' && (edge(1, 0) || edge(2, 0)) && k > 24 && y > 26) shadow = true;
      if (r === 'ear' && k > 24 ? true : r === 'ear' && edge(1, 0)) shadow = true;
      if (shadow) col = (st.dither && (k + y) % 2 === 0 && !(isHair(at(k, y - 1)))) ? p3[1] : p3[2];
      else if (st.ramp === 4 && r === 'face' && k < 20 && y > 17 && y < 30 && (edge(-1, 0) || edge(-2, 0))) col = hexMix(P.s, '#ffffff', 0.35);
    } else {
      if (edge(1, 0) || edge(0, 1) || (isHair(r) && (edge(2, 0) || edge(0, 2)) && y > 8)) col = p3[2];
      else if (edge(-1, 0) && edge(0, -1)) col = p3[0];
      else if (isHair(r) && st.ramp !== 2) { const d = Math.hypot((k + 0.5 - 24) / 1.2, y + 0.5 - 17); if (d > 9.5 && d < 12.5 && y < 12 && ((k >> 1) + y) % 4 !== 0) col = p3[0]; } // glossy band across the crown
      if (st.ramp === 2 && col === p3[0]) col = p3[1];
      if (st.ramp === 4 && col === p3[2] && (edge(1, 0) && edge(0, 1))) col = sh(p3[2], 0.3);
      if (st.dither && col === p3[2] && (k + y) % 2 === 0 && !(edge(1, 0) || edge(0, 1))) col = p3[1];
    }
    x.fillStyle = col; x.fillRect(k, y, 1, 1);
  }
  // --- stamps: eyes, brows, nose, mouth, extras (drawn on top) ---
  const C = { k: INK, w: '#f8f8f8', I: P.eye, D: sh(P.eye, 0.5), h: '#ffffff', r: '#e05868', m: INK, b: sh(P.h, 0.5) };
  const stamp = (rows, x0, y0, mirror) => rows.forEach((row, yy) => { for (let i = 0; i < row.length; i++) { const ch = mirror ? row[row.length - 1 - i] : row[i]; if (ch === '.') continue; x.fillStyle = C[ch] || ch; x.fillRect(x0 + i, y0 + yy, 1, 1); } });
  const E = (st.eyes && mood === 'normal') ? st.eyes : (EYES[st.eyeSet || P.eyes] || EYES.boy)[mood] || EYES.boy.normal, ey = hw === 'helmet' ? 26 : 25;
  const ew = E[0].length; stamp(E, 22 - ew, ey, false); stamp(E, 27, ey, true);
  // brows
  const by = ey - 2;
  if (!happy && hw !== 'mushroom') {
    const browL = sad ? ['.bbb..', 'b.....'.replace(/b/, '.') + ''] : P.brow === 'angry' ? ['b.....', '.bbbbb'] : P.brow === 'bold' ? ['.bbbbb', 'b.....'] : ['..bbbb'];
    if (sad) { stamp(['..bbb..', '.b.....'], 15, by - 1, false); stamp(['..bbb..', '.b.....'], 27, by - 1, true); }
    else { stamp(browL, 15, by - (browL.length - 1), false); stamp(browL, 27, by - (browL.length - 1), true); }
  }
  // nose
  x.fillStyle = hexMix(P.s, '#b05040', 0.4); x.fillRect(25, 32, 1, 2); x.fillStyle = INK; x.fillRect(24, 34, 1, 1);
  // mouth
  const M = MOUTHS[happy ? (P.mouth === 'grin' ? 'grin' : 'open') : sad ? (P.mouth === 'grin' ? 'wail' : 'frown') : P.mouth] || MOUTHS.neutral;
  stamp(M, 24 - Math.floor(M[0].length / 2), 37 - (M.length > 2 ? 1 : 0), false);
  if (P.mustache) stamp(['.bbbb..bbbb.', 'bbbbbbbbbbbb'], 18, 34, false);
  if (P.freckles) for (const [fx, fy] of [[16, 32], [18, 33], [30, 33], [32, 32]]) { x.fillStyle = hexMix(P.s, '#a04030', 0.45); x.fillRect(fx, fy, 1, 1); }
  if (happy || P.eyes === 'girl') { x.fillStyle = hexMix(P.s, '#f05868', 0.45); x.fillRect(15, 32, 3, 1); x.fillRect(31, 32, 3, 1); }
  if (sad) { x.fillStyle = '#a8d8f8'; for (const tx of [17, 31]) for (let y = ey + 6; y < ey + 12; y++) x.fillRect(tx, y, 1, 1); x.fillStyle = '#d8f0ff'; x.fillRect(38, 13, 2, 3); x.fillRect(37, 16, 4, 2); x.fillStyle = INK; x.fillRect(38, 12, 2, 1); }
  // glasses / goggle lenses
  if (hw === 'glasses') { x.fillStyle = '#203058'; for (const ex of [14, 26]) { x.fillRect(ex, ey - 1, 9, 1); x.fillRect(ex, ey + 7, 9, 1); x.fillRect(ex, ey - 1, 1, 9); x.fillRect(ex + 8, ey - 1, 1, 9); } x.fillRect(23, ey + 1, 3, 1); x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillRect(16, ey, 2, 1); x.fillRect(28, ey, 2, 1); }
  if (hw === 'goggles') { x.fillStyle = '#80d8f8'; pxEll(x, 17, 14.5, 3.2, 2.8, '#80d8f8'); pxEll(x, 31, 14.5, 3.2, 2.8, '#80d8f8'); x.fillStyle = '#ffffff'; x.fillRect(15, 13, 2, 1); x.fillRect(29, 13, 2, 1); }
  if (st.post) postPortrait(x, st.post);
  return portraitCache[key] = out;
}
// post filters for style tests: 'dmg' = original Game Boy greens; 'gbc4' = at most 4 colours per 8x8 tile
function postPortrait(x, mode) {
  const im = x.getImageData(0, 0, PW, PH), d = im.data;
  if (mode === 'dmg') { const G = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]]; for (let i = 0; i < d.length; i += 4) { const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; const c = G[Math.min(3, Math.floor(l * 4.2))]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } }
  if (mode === 'gbc4') {
    for (let ty = 0; ty < PH; ty += 8) for (let tx = 0; tx < PW; tx += 8) {
      const cnt = {}; for (let y = ty; y < ty + 8; y++) for (let k = tx; k < tx + 8; k++) { const i = (y * PW + k) * 4, key = (d[i] & 0xf8) << 16 | (d[i + 1] & 0xf8) << 8 | (d[i + 2] & 0xf8); cnt[key] = (cnt[key] || 0) + 1; }
      const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 4).map(Number).map(v => [v >> 16 & 255, v >> 8 & 255, v & 255]);
      for (let y = ty; y < ty + 8; y++) for (let k = tx; k < tx + 8; k++) { const i = (y * PW + k) * 4; let best = top[0], bd = 1e9; for (const c of top) { const dd = (c[0] - d[i]) ** 2 + (c[1] - d[i + 1]) ** 2 + (c[2] - d[i + 2]) ** 2; if (dd < bd) { bd = dd; best = c; } } d[i] = best[0]; d[i + 1] = best[1]; d[i + 2] = best[2]; }
    }
  }
  x.putImageData(im, 0, 0);
}
// ---------- room tiles & props (drawn onto a 240x160 background) ----------
function R(x, c, x0, y0, w, h) { x.fillStyle = c; x.fillRect(x0, y0, w, h); }
function outlineRect(x, x0, y0, w, h, fill, ink = INK) { R(x, ink, x0, y0, w, h); R(x, fill, x0 + 1, y0 + 1, w - 2, h - 2); }
function floorParquet(x, y0, cols) {
  const [base, line, light] = cols;
  for (let ty = y0; ty < x.canvas.height; ty += 16) for (let tx = 0; tx < x.canvas.width; tx += 16) {
    R(x, base, tx, ty, 16, 16);
    const horiz = ((tx + ty) / 16) % 2 === 0;
    for (let k = 0; k < 4; k++) {
      if (horiz) { R(x, line, tx, ty + k * 4 + 3, 16, 1); R(x, light, tx, ty + k * 4, 16, 1); R(x, line, tx + ((k * 5 + tx / 16 * 3) % 12) + 2, ty + k * 4, 1, 3); }
      else { R(x, line, tx + k * 4 + 3, ty, 1, 16); R(x, light, tx + k * 4, ty, 1, 16); R(x, line, tx + k * 4, ty + ((k * 7 + ty / 16 * 5) % 12) + 2, 3, 1); }
    }
  }
}
function floorMarble(x, y0, cols) {
  const [base, edge, light, vein] = cols;
  for (let ty = y0; ty < x.canvas.height; ty += 16) for (let tx = 0; tx < x.canvas.width; tx += 16) {
    R(x, base, tx, ty, 16, 16); R(x, light, tx, ty, 15, 1); R(x, light, tx, ty, 1, 15); R(x, edge, tx + 15, ty, 1, 16); R(x, edge, tx, ty + 15, 16, 1);
    const k = (tx * 7 + ty * 13) % 5;
    R(x, vein, tx + 3 + k, ty + 4, 3, 1); R(x, vein, tx + 6 + k, ty + 5, 2, 1); R(x, vein, tx + 9 - k, ty + 10, 3, 1);
  }
}
function wallTop(x, cols) { // row 0: wall face with trims
  const [face, trim, dark, light] = cols, W2 = x.canvas.width;
  R(x, dark, 0, 0, W2, 3); R(x, face, 0, 3, W2, 10); R(x, light, 0, 3, W2, 1);
  for (let k = 0; k < W2; k += 8) R(x, hexMix(face, '#000', 0.08), k, 6, 4, 4);
  R(x, trim, 0, 12, W2, 2); R(x, dark, 0, 14, W2, 2);
}
function sideWalls(x, col, doorRows, side) {
  const W2 = x.canvas.width;
  for (let y = 16; y < x.canvas.height; y++) {
    const cell = Math.floor(y / 16), gap = doorRows && doorRows.includes(cell);
    if (side !== 'right' && !(gap && doorRows.side === 'left')) { R(x, col[0], 0, y, 3, 1); R(x, col[1], 3, y, 1, 1); }
    if (side !== 'left' && !(gap && doorRows.side === 'right')) { R(x, col[0], W2 - 3, y, 3, 1); R(x, col[1], W2 - 4, y, 1, 1); }
  }
}
function propPlant(x, px, py) {
  // pot
  outlineRect(x, px + 4, py + 10, 9, 7, '#c86830'); R(x, '#e89048', px + 5, py + 11, 3, 5); R(x, '#8a4020', px + 11, py + 11, 1, 5); R(x, INK, px + 3, py + 10, 11, 1); R(x, '#f0a860', px + 4, py + 10, 9, 1);
  // palm fronds
  const G1 = '#2c7a30', G2 = '#48a840', G3 = '#80d060';
  const fr = [[8, 9, -7, -2], [8, 9, 7, -2], [8, 9, -5, -7], [8, 9, 5, -7], [8, 9, 0, -9], [8, 9, -8, 3], [8, 9, 8, 3]];
  for (const [ox, oy, dx, dy] of fr) {
    const n = 9; for (let i = 0; i <= n; i++) { const t = i / n, X = px + ox + dx * t, Y = py + oy + dy * t + (t * t) * 3; R(x, INK, Math.round(X) - 1, Math.round(Y) - 1, 3, 3); }
  }
  for (const [ox, oy, dx, dy] of fr) {
    const n = 9; for (let i = 0; i <= n; i++) { const t = i / n, X = px + ox + dx * t, Y = py + oy + dy * t + (t * t) * 3; R(x, i < 3 ? G1 : G2, Math.round(X), Math.round(Y), 1, 1); if (i % 2) R(x, G3, Math.round(X), Math.round(Y) - 1, 1, 1); }
  }
  R(x, '#6a4a20', px + 8, py + 6, 1, 4);
}
function propBookshelf(x, px, py, w) { // stands against the wall, drawn tall
  outlineRect(x, px, py - 10, w, 26, '#8a5028'); R(x, '#b06c38', px + 1, py - 9, w - 2, 1);
  for (let r = 0; r < 3; r++) {
    const sy = py - 8 + r * 8; R(x, '#4a2810', px + 2, sy, w - 4, 7);
    for (let b = 0; b < (w - 4) / 3; b++) { const bc = ['#c83828', '#3858c8', '#e8c040', '#38a048', '#8848a8', '#e87830', '#f8f0e0'][(b * 3 + r * 2) % 7]; const bh = 5 + ((b + r) % 3 === 0 ? 0 : 1); R(x, bc, px + 2 + b * 3, sy + 7 - bh, 2, bh); R(x, hexMix(bc, '#000', 0.35), px + 3 + b * 3, sy + 7 - bh, 1, bh); }
    R(x, '#b06c38', px + 1, sy + 7, w - 2, 1);
  }
}
function propDeckCounter(x, px, py, decks, wood) {
  const w = decks.length * 16 + 8, x0 = px - 4;
  const [w1, w2, w3] = wood || ['#a86838', '#d89858', '#6a3818'];
  outlineRect(x, x0, py + 2, w, 14, w1); R(x, w2, x0 + 1, py + 3, w - 2, 2); R(x, w3, x0 + 1, py + 13, w - 2, 2);
  for (let k = x0 + 6; k < x0 + w - 4; k += 16) R(x, w3, k, py + 7, 1, 5);
  decks.forEach((d, i) => {
    const cols = DECK_INFO[d].cols, bx = px + 3 + i * 16, by = py - 3;
    R(x, INK, bx - 1, by - 1, 12, 11);
    cols.forEach((c, k) => { R(x, CARD_COL[c][0], bx + Math.floor(k * 10 / cols.length), by, Math.ceil(10 / cols.length), 9); });
    R(x, CARD_COL[cols[0]][1], bx, by + 6, 10, 3); R(x, '#ffffff', bx + 1, by + 1, 3, 1);
    R(x, 'rgba(0,0,0,0.25)', bx, by + 10, 10, 1);
  });
}
function propTrophyCase(x, px, py) {
  outlineRect(x, px, py - 10, 32, 26, '#6a4020'); R(x, '#a8d8f0', px + 2, py - 8, 28, 20); R(x, '#d8f0ff', px + 3, py - 7, 2, 10); R(x, '#88b8d8', px + 2, py + 3, 28, 1);
  for (const [cx, cy, big] of [[8, -2, 0], [16, -4, 1], [24, -2, 0], [10, 8, 0], [22, 8, 0]]) {
    const X = px + cx, Y = py + cy;
    R(x, INK, X - 3 - big, Y - 1, 7 + big * 2, 5 + big); R(x, '#f0c838', X - 2 - big, Y, 5 + big * 2, 3 + big); R(x, '#f8f0a0', X - 2 - big, Y, 1, 2);
    R(x, '#c89020', X - 1, Y + 3 + big, 3, 2); R(x, INK, X - 2, Y + 5 + big, 5, 1);
  }
  R(x, '#3a2010', px, py + 14, 32, 2);
}
function propVending(x, px, py, body = ['#d83838', '#f06060', '#a01818'], packs = ['#f0a030', '#e85030', '#f8d050'], label = 'FDN') {
  // booster-pack vending machine: 2 tiles tall, lit sign, glass front with rows of packs, coin slot and tray
  outlineRect(x, px + 1, py - 8, 15, 40, body[0]); R(x, body[1], px + 2, py - 7, 1, 38); R(x, body[2], px + 14, py - 7, 1, 38);
  R(x, INK, px + 2, py - 6, 12, 7); R(x, '#f8f0a0', px + 3, py - 5, 10, 5); drawMini(x, label, px + 3, py - 4, body[2]);
  outlineRect(x, px + 2, py + 2, 10, 17, '#a8d8f0'); R(x, '#d8f0ff', px + 3, py + 3, 1, 15);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const col = packs[(r + c) % packs.length], bx = px + 4 + c * 4, by = py + 4 + r * 5;
    R(x, INK, bx, by, 3, 4); R(x, col, bx, by, 3, 3); R(x, '#f8f8f0', bx + 1, by + 1, 1, 1);
  }
  R(x, INK, px + 13, py + 4, 1, 4); R(x, '#f8e058', px + 13, py + 10, 1, 2);
  R(x, INK, px + 4, py + 22, 8, 5); R(x, '#484040', px + 5, py + 23, 6, 3); R(x, packs[0], px + 6, py + 24, 3, 2);
}
function propSofa(x, px, py) {
  outlineRect(x, px, py + 1, 32, 15, '#a03850'); R(x, '#d05870', px + 3, py + 5, 12, 6); R(x, '#d05870', px + 17, py + 5, 12, 6);
  R(x, '#e88098', px + 3, py + 5, 12, 1); R(x, '#e88098', px + 17, py + 5, 12, 1); R(x, '#702030', px + 1, py + 12, 30, 3);
  R(x, '#c04860', px + 1, py + 2, 30, 2); R(x, INK, px + 15, py + 5, 2, 7); R(x, INK, px + 2, py + 15, 3, 1); R(x, INK, px + 27, py + 15, 3, 1);
}
function propDuelTable(x, px, py, felt, wood) {
  // NPC chair behind (in the N row), table top in the T row
  const [f1, f2, f3] = felt, [w1, w2, w3] = wood;
  outlineRect(x, px + 9, py - 14, 14, 9, w1); R(x, w2, px + 10, py - 13, 12, 2);
  outlineRect(x, px, py + 1, 32, 15, w1); R(x, w2, px + 1, py + 2, 30, 1); R(x, w3, px + 1, py + 14, 30, 1);
  R(x, f1, px + 2, py + 3, 28, 10); R(x, f2, px + 3, py + 4, 26, 8); R(x, f3, px + 3, py + 4, 26, 1);
  // card slots & cards
  for (const cx of [5, 10, 19, 24]) { R(x, f1, px + cx, py + 5, 4, 6); }
  R(x, '#f8f8f0', px + 6, py + 6, 3, 4); R(x, '#f8f8f0', px + 24, py + 6, 3, 4); R(x, '#c03030', px + 7, py + 7, 1, 2); R(x, '#3058c0', px + 25, py + 7, 1, 2);
  R(x, '#f8f8f0', px + 14, py + 6, 4, 5); R(x, '#e8c058', px + 15, py + 7, 2, 3);
  R(x, INK, px + 2, py + 15, 3, 1); R(x, INK, px + 27, py + 15, 3, 1);
  // stool for the challenger (peeks under the table edge)
}
function propClock(x, px, py) {
  outlineRect(x, px + 3, py - 10, 11, 26, '#704020'); R(x, '#985830', px + 4, py - 9, 1, 24); R(x, '#4a2810', px + 12, py - 9, 1, 24);
  R(x, INK, px + 4, py - 8, 9, 9); R(x, '#f8f0d8', px + 5, py - 7, 7, 7); R(x, INK, px + 8, py - 6, 1, 3); R(x, INK, px + 8, py - 4, 3, 1);
  R(x, INK, px + 5, py + 3, 7, 10); R(x, '#382010', px + 6, py + 4, 5, 8);
}
function rugEmblem(x, cx, cy, w, h, cols) {
  const [border, fill, inner] = cols;
  R(x, INK, cx - w / 2, cy - h / 2, w, h); R(x, border, cx - w / 2 + 1, cy - h / 2 + 1, w - 2, h - 2); R(x, fill, cx - w / 2 + 3, cy - h / 2 + 3, w - 6, h - 6);
  for (let k = cx - w / 2 + 4; k < cx + w / 2 - 4; k += 4) { R(x, inner, k, cy - h / 2 + 1, 2, 1); R(x, inner, k, cy + h / 2 - 2, 2, 1); }
  
}
function drawRoom1Bg() {
  const c = mkCanvas(320, 192), x = c.getContext('2d');
  floorParquet(x, 16, ['#f4d4a4', '#dcaa74', '#fadcb0']);
  wallTop(x, ['#f0e0c8', '#c87840', '#583018', '#fff4e0']);
  // windows on the wall
  for (const wx of [72, 224]) { outlineRect(x, wx, 2, 16, 11, '#88c8f8'); R(x, '#c8e8ff', wx + 2, 3, 4, 2); R(x, INK, wx + 7, 3, 1, 9); R(x, INK, wx + 1, 7, 14, 1); }
  // banner with the five colors, over the deck counter
  outlineRect(x, 116, 0, 72, 15, '#f8f0d8'); ['W', 'U', 'B', 'R', 'G'].forEach((col, i) => drawManaBig(x, col, 118 + i * 14, 1));
  sideWalls(x, ['#583018', '#c87840'], []);
  // mana emblem rug in the middle of the room
  rugEmblem(x, 160, 96, 60, 32, ['#c84830', '#f0c070', '#f8e8b0']);
  ['W', 'U', 'B', 'R', 'G'].forEach((col, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; drawManaSym(x, col, Math.round(160 + Math.cos(a) * 12 - 3.5), Math.round(96 + Math.sin(a) * 8 - 3.5)); });
  // entrance mat
  outlineRect(x, 144, 182, 32, 10, '#c03028'); R(x, '#e05040', 146, 184, 28, 2);
  propPlant(x, 0, 14); propPlant(x, 304, 14);
  propBookshelf(x, 16, 16, 32);
  propDeckCounter(x, ROOM1.shelfX * 16, 16, DECK_ORDER);
  propTrophyCase(x, 256, 16);
  for (const t of ROOM1.tables) propDuelTable(x, t.x * 16, t.row * 16, ['#1f6030', '#38904a', '#68c070'], ['#8a5028', '#b87038', '#5a3018']);
  propSofa(x, 0, 160);
  if (typeof propDeckDesk === 'function') propDeckDesk(x, 48, 160);
  propVending(x, 304, 144);
  return c;
}
// ---------- duel UI pieces ----------
function drawD20(g, x, y, fill, edge) {
  const rows = ['...kkk...', '.kkrrrkk.', 'krrrlrrrk', 'krrlllrrk', 'krrlllrrk', 'krlllllrk', '.kkrrrkk.', '...kkk...'];
  rows.forEach((r, j) => { for (let i = 0; i < 9; i++) { const ch = r[i]; if (ch === '.') continue; g.fillStyle = ch === 'k' ? edge : ch === 'r' ? fill : '#fff8f0'; g.fillRect(x + i, y + j, 1, 1); } });
}
// ---------- painted art (tools/flow): towers, rooms and small maps; anything without an image keeps its code-drawn version ----------
const FlowArt = {
  img: {}, poses: {}, src: window.FLOW_ART || {},
  init() { for (const k in this.src) { const im = new Image(); im.onload = () => { this.img[k] = im; this.loaded(k); }; im.src = this.src[k]; } },
  has(k) { return !!this.src[k]; },
  loaded(k) { // anything already drawn with the code version gets redrawn
    if (k.startsWith('room_') && typeof Room !== 'undefined') { const id = k.slice(5); if (Room.bgs[id]) Room.bgs[id] = roomBg(id); }
    if (/^(tower|map)_/.test(k) && typeof worldBgs !== 'undefined') for (const m in worldBgs) delete worldBgs[m];
  },
  // a tower standing on (cx, by), like the code-drawn ones; the ship and the rift are centred on (cx, cy)
  tower(g, id, cx, by) { const im = this.img['tower_' + id]; if (!im) return false; shade(g, cx, by + 2, 13, 3); g.drawImage(im, cx - 40, by - 62); return true; },
  // a painted character: six 20x20 poses (front, back, side; each standing and walking) around the old 16x16 sprite. The player looks like the avatar in use.
  person(g, id, dir, walk, step, x, y) {
    const im = this.img['char_' + PortraitPNG.key(id)]; if (!im) return false;
    const side = dir !== 'down' && dir !== 'up', n = (side ? 4 : dir === 'up' ? 2 : 0) + (walk ? 1 : 0), flip = side ? dir === 'left' : walk && step % 2;
    if (!this.poses[id = PortraitPNG.key(id) + n]) { const c = mkCanvas(20, 20), q = c.getContext('2d'); q.drawImage(im, -20 * n, 0); this.poses[id] = { c, ok: q.getImageData(0, 0, 20, 20).data.some(v => v) }; }
    const p = this.poses[id]; if (!p.ok) return false;                   // this pose isn't on its sheet
    if (!flip) g.drawImage(p.c, x - 2, y - 2);
    else { g.save(); g.translate(x + 18, y - 2); g.scale(-1, 1); g.drawImage(p.c, 0, 0); g.restore(); }
    return true;
  },
  centred(g, id, cx, cy) { const im = this.img['tower_' + id]; if (!im) return false; shade(g, cx, cy + 20, 14, 3, 0.25); g.drawImage(im, cx - 40, cy - 34); return true; },
};
FlowArt.init();
// painted room: the picture plus whatever has to stay readable or change (labels, signs) drawn on top
function roomBg(id) {
  const cfg = ROOMS[id] || Room.cfg, im = FlowArt.img['room_' + id]; if (!im) return cfg.drawBg();
  const c = mkCanvas(320, 192), g = c.getContext('2d'); g.drawImage(im, 0, 0);
  if (cfg.signs) cfg.signs(g);
  else { // the references have no text: note what the code version writes, and write it over the painting
    LABELS.rec = []; try { cfg.drawBg(); } finally { const l = LABELS.rec; LABELS.rec = null; for (const [f, args, m] of l) { g.save(); if (m) g.setTransform(m); f(g, ...args); g.restore(); } }
  }
  return c;
}

// ---------- portrait images (96 px masters + 64 px duel icons, made by tools/portraits/make_assets.py) ----------
// Falls back to the code-drawn portrait for anyone who has no image yet.
const PORTRAIT_COLORS = ['white', 'blue', 'black', 'red', 'green'];
// avatars won by clearing a tower: { id (player_<id>.png), tower, name }
const TOWER_PORTRAITS = [{ id: 'mirage', tower: 'mir', name: 'DESERT MAGE' }, { id: 'urza', tower: 'usg', name: 'ARTIFICER' }, { id: 'timespiral', tower: 'tsp', name: 'RIFT WANDERER' },
  { id: 'iceage', tower: 'ice', name: 'KJELDOR SKYKNIGHT' }, { id: 'tempest', tower: 'tmp', name: 'EVINCAR OF RATH' }, { id: 'masques', tower: 'mmq', name: 'MERCADIAN MERCHANT' }, { id: 'invasion', tower: 'inv', name: 'CAPASHEN KNIGHT' },
  { id: 'odyssey', tower: 'ody', name: 'CABAL DEMENTIST' }, { id: 'onslaught', tower: 'ons', name: 'KROSAN DRUID' }].filter((p, i) => i < 3 || (window.PORTRAITS_PNG || {})['player_' + p.id]); // the last six wait for their portrait
const PortraitPNG = {
  idx: window.PORTRAITS_PNG || {}, img: {},
  init() {
    for (const id in this.idx) for (const sz of [96, 64]) {
      const im = new Image(); im.onload = () => { this.img[`${id}_${sz}`] = im; }; im.src = `portraits/${id}_${sz}.png`;
    }
  },
  key(id) { return id === 'player' ? 'player_' + playerPortrait() : String(id).toLowerCase().replace(/[^a-z0-9]+/g, '_'); },
  get(id, mood, sz) { const k = this.key(id); return this.img[`${k}_${mood}_${sz}`] || this.img[`${k}_${sz}`] || null; },
  window(id, mood) { const k = this.key(id), e = this.idx[`${k}_${mood}`] || this.idx[k]; return e ? e.window : [15, 13]; },
};
function playerPortrait() { return (typeof SAVE !== 'undefined' && SAVE.portrait) || 'red'; }
// 34x34 duel-status icon: the 64 px image seen through a window centred on the face
function drawPortraitIcon(g, id, mood, x, y) {
  const ic = PortraitPNG.get(id, mood, 64);
  if (ic) { const [wx, wy] = PortraitPNG.window(id, mood); g.drawImage(ic, wx, wy, 34, 34, x, y, 34, 34); }
  else g.drawImage(portrait(id, mood), 7, 3, 34, 34, x, y, 34, 34);
}
// bigger duel avatar: an s x s crop of the 64px portrait icon, centred on the same face window as the 34px icon
function drawPortraitBig(g, id, mood, x, y, s = 48) {
  const ic = PortraitPNG.get(id, mood, 64);
  if (ic) { const [wx, wy] = PortraitPNG.window(id, mood), sx = Math.max(0, Math.min(64 - s, wx + 17 - (s >> 1))), sy = Math.max(0, Math.min(64 - s, wy + 17 - (s >> 1))); g.drawImage(ic, sx, sy, s, s, x, y, s, s); }
  else { const p = portrait(id, mood); g.drawImage(p, 0, 0, p.width, p.height, x, y, s, s); }
}
function drawPortrait(g, id, mood, x, y, scale = 1) {
  const png = scale === 2 && PortraitPNG.get(id, mood, 96);
  if (png) {
    g.fillStyle = INK; g.fillRect(x - 1, y - 1, 98, 98);
    g.fillStyle = '#f8f8f8'; g.fillRect(x - 2, y - 2, 100, 1); g.fillRect(x - 2, y - 2, 1, 100);
    g.drawImage(png, x, y);
    return;
  }
  const p = portrait(id, mood);
  g.fillStyle = INK; g.fillRect(x - 1, y - 1, PW * scale + 2, PH * scale + 2);
  g.fillStyle = '#f8f8f8'; g.fillRect(x - 2, y - 2, PW * scale + 4, 1); g.fillRect(x - 2, y - 2, 1, PH * scale + 4);
  g.drawImage(p, 0, 0, PW, PH, x, y, PW * scale, PH * scale);
}
// beveled plaque with big text (turn signs, WIN/LOSE stamps)
function plaque(g, cx, cy, text, cols, scale = 2) {
  const tw = richWidth(text) * scale, w = tw + 14, h = 8 * scale + 10, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
  g.fillStyle = INK; g.fillRect(x0 + 1, y0, w - 2, h); g.fillRect(x0, y0 + 1, w, h - 2);
  g.fillStyle = cols[2]; g.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
  g.fillStyle = cols[1]; g.fillRect(x0 + 2, y0 + 2, w - 4, h - 5);
  g.fillStyle = cols[0]; g.fillRect(x0 + 2, y0 + 2, w - 4, 2);
  g.save(); g.scale(scale, scale);
  const tx = (cx - tw / 2) / scale, ty = (cy - 4 * scale - 1) / scale;
  drawText(g, text, Math.round(tx) + 1 / scale, Math.round(ty) + 1 / scale, cols[3]);
  drawText(g, text, Math.round(tx), Math.round(ty), '#ffffff');
  g.restore();
  return w;
}
const PLAQUE_MINE = ['#f8d060', '#f08830', '#a84010', '#702010'];
const PLAQUE_OPP = ['#80b8f8', '#3868d0', '#183078', '#101840'];
const PLAQUE_WIN = ['#f87858', '#e03028', '#801010', '#580808'];
const PLAQUE_LOSE = ['#a8b0c8', '#606880', '#303448', '#181820'];
let boardPatterns = null;
function boardPattern(g, which) {
  if (!boardPatterns) {
    const mk = (a, b) => { const c = mkCanvas(8, 8), x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 8, 8); x.fillStyle = b; x.fillRect(0, 0, 1, 1); x.fillRect(4, 4, 1, 1); return g.createPattern(c, 'repeat'); };
    boardPatterns = { opp: mk('#f8ece0', '#e8d4c4'), me: mk('#d4ecc0', '#bcdca8'), paper: mk('#fffbf0', '#f0e8d8') };
  }
  return boardPatterns[which];
}

// ---------- wide duel screen: battlefield geometry, mana wallpaper, phase icons, half-size art ----------
const TW = 52, TH = 40, TAPW = 30; // permanent tile size on the wide battlefield (tapped: TAPW wide, TH tall)
// duel layout (576x300 screen: 3x fits a 1080p screen, windowed or not): side panel | phase column | battlefield | game log (full height);
// message panel below the battlefield.
// Each side has two rows: creatures (nearest the middle) and a support row with lands from the left and the other
// permanents (artifacts, enchantments, planeswalkers) from the right.
const BF = { x: 94, w: 386, cx: 287, mid: 111, h: 224, 1: { land: 2, cre: 52 }, 0: { cre: 130, land: 180 } };
const LOG = { x: 480, w: 96, h: 300 };
const LTW = 28, LTH = 38, LSLOT = 30; // land tiles: one per land, tapped ones turned sideways
function wrapMini(s, w) { // word-wrap for the 3x5 mini font
  const out = []; let line = '';
  for (const word of String(s).split(/\s+/)) {
    if (!word) continue;
    const t = line ? line + ' ' + word : word;
    if (miniWidth(t) <= w) line = t; else { if (line) out.push(line); line = miniWidth(word) <= w ? word : fitMini(word, w); }
  }
  if (line) out.push(line);
  return out;
}
function fitCost(cs, w) { while (cs.length && richWidth(cs) > w) cs = cs.replace(/\{[^}]*\}$/, ''); return cs; }
function fitMini(s, w) { s = String(s); if (miniWidth(s) <= w) return s; while (s.length > 1 && miniWidth(s + '.') > w) s = s.slice(0, -1); return s + '.'; }
const WALL_COL = { W: ['#eee2c0', '#dccb98'], U: ['#c0d2ee', '#a2b8e0'], B: ['#ccc0d0', '#b0a2b6'], R: ['#f0c6b2', '#dea490'], G: ['#c4dfb6', '#a6ca96'], C: ['#d8d8dc', '#c0c0c8'], frame: ['#1e2644', '#2a3460'] };
const wallCache = {};
function manaWallpaper(g, key) {
  const k = WALL_COL[key] ? key : 'C';
  if (wallCache[k]) return wallCache[k];
  const [base, ink] = WALL_COL[k];
  const t = mkCanvas(64, 32), x = t.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 64, 32);
  const syms = ['W', 'U', 'B', 'R', 'G'];
  const put = (sym, ox, oy) => { const ic = MANA_BIG[sym]; x.fillStyle = ink; ic.forEach((r, yy) => { for (let i = 0; i < 11; i++) if (r[i] === '#') x.fillRect(ox + i, oy + yy, 1, 1); }); };
  put(syms[0], 2, 2); put(syms[1], 18, 18); put(syms[2], 34, 2); put(syms[3], 50, 18); put(syms[4], 50 - 48 + 64 - 16, 2 + 64 - 64);
  return wallCache[k] = g.createPattern(t, 'repeat');
}
const PHASE_ICON = {
  untap: ['..###..', '.#...#.', '#.....#', '#...###', '#....#.', '.#.....', '..###..'],
  upkeep: ['#######', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#######'],
  draw: ['.#####.', '.#...#.', '.#.#.#.', '.#...#.', '.#.#.#.', '.#...#.', '.#####.'],
  main1: ['..#.#..', '.##.##.', '.#####.', '######.', '######.', '.####..', '.......'],
  begincombat: ['#......', '####...', '#####..', '####...', '#......', '#......', '#......'],
  attackers: ['......#', '.....#.', '....#..', '#..#...', '.##....', '.##....', '#..#...'],
  blockers: ['#######', '#.....#', '#.....#', '.#...#.', '.#...#.', '..#.#..', '...#...'],
  damage: ['#..#..#', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '#..#..#'],
  main2: ['..#.#..', '.##.##.', '.#####.', '######.', '######.', '.####..', '.......'],
  end: ['..###..', '.##....', '##.....', '##.....', '##.....', '.##....', '..###..'],
};
// small art for the side preview and battlefield tiles: pixelized natively at 72x52 by the ArtStore
const midPh = {};
function midArt(card) {
  const native = ArtStore.midOf(card); if (native) return native;
  if (card.isToken || !DATA.cards[card.name]) return ArtStore.tokenArt(card, MID_W, MID_H, 'm');
  return midPh[card.name] || (midPh[card.name] = placeholderArt(DATA.cards[card.name], MID_W, MID_H));
}
