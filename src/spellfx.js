'use strict';
// ===================== Spell effects (first experiment): fire, growth and a counterspell's fizzle =====================
// Sprites are small character grids; everything else is drawn with the same square pixels as the rest of the duel.
// spellFxFor() decides from the card's own text, so any set gets them without per-card work.
const FX_PAL = { k: '#201018', r: '#c02818', o: '#f07828', y: '#f8c838', w: '#fff8d8', g: '#2c8038', l: '#58c048', L: '#b8f078', p: '#4a2868', v: '#9058c8', V: '#e0b0ff' };
const FX_SPR = {
  fire: [['...rr.......', '..rooorr....', 'rroyyyooork.', '.ooyywwwyyok', 'roooywwwwyok', '.ooyywwwyyok', 'rroyyyooork.', '..roorrr....', '....r.......'],
    ['.....rr.....', '.rrooorr....', '..ooyyyoork.', 'rrooywwwyyok', '.ooyywwwwyok', 'rrooywwwyyok', '..ooyyyoork.', '.rroorr.....', '...r........']],
  dark: [['...pp.......', '..pvvvpp....', 'ppvVVVvvvpk.', '.vvVVwwVVvpk', 'pvvvVwwwVVvk', '.vvVVwwVVvpk', 'ppvVVVvvvpk.', '..pvvppp....', '....p.......']],
  leaf: [['..kk.', '.kLLk', 'kLlgk', 'klgk.', '.kk..'], ['.kkk.', 'kLLlk', 'kllgk', '.kkk.', '.....']],
};
function fxSprite(rows) { if (rows._cv) return rows._cv; const c = mkCanvas(rows[0].length, rows.length), g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (FX_PAL[ch]) { g.fillStyle = FX_PAL[ch]; g.fillRect(x, y, 1, 1); } })); return rows._cv = c; }
const boxMid = (b) => [b.x + b.w / 2, b.y + b.h / 2];
// which effect a spell or ability gets as it resolves, or null
function spellFxFor(d, item) {
  const card = item.card || item.source; if (!card || !card.def) return null;
  const G = d.G, mode = item.v && item.v.mode !== undefined && card.im.modes && card.im.modes[item.v.mode];
  const text = (item.kind === 'ability' ? item.text || '' : mode ? mode.label : card.def.oracle || '').toLowerCase();
  const boxes = (item.targets || []).filter(t => t && t.o && (t.o.life !== undefined || t.o.zone === 'battlefield')).map(t => d.boxOf(t.o)).filter(Boolean);
  if (!boxes.length) return null;
  const src = item.kind === 'ability' && card.zone === 'battlefield' && d.boxOf(card), from = src || d.boxOf(G.P(item.controller));
  const cols = G.colorsOf(card), fiery = !cols.length || cols.includes('R') || cols.includes('B'); // bees, spears of light and bites aren't fire
  if (fiery && !/creature you control deals/.test(text) && /deals? (x|\d+|that much|damage)[^.]*damage|^\d* ?damage|deals damage/.test(text) && !/prevent/.test(text)) { const dark = cols.includes('B') && !cols.includes('R'); return { kind: 'spellfx', fx: 'bolt', dark, from, boxes, dur: 40 }; }
  if (/\+\d+\/\+\d+/.test(text) && !/-\d+\/-\d+/.test(text) && !(G.hasSub(card, 'Aura') || G.hasSub(card, 'Equipment'))) return { kind: 'spellfx', fx: 'grow', boxes, dur: 40 };
  return null;
}
const FX_FLY = 20; // frames a bolt takes to arrive
function drawSpellFx(d, a) {
  const t = a.t;
  if (t <= 1 && !a.snd) { a.snd = true; Sound.sfx(a.fx === 'grow' ? 'heal' : a.fx === 'bolt' ? 'attack' : 'suspend'); }
  if (a.fx === 'bolt') for (const b of a.boxes) {
    const [x0, y0] = boxMid(a.from), [x1, y1] = boxMid(b), col = a.dark ? ['#e0b0ff', '#9058c8', '#4a2868'] : ['#fff8d8', '#f8c838', '#f07828', '#c02818'];
    const at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 14];
    if (t < FX_FLY) {
      const k = t / FX_FLY, [x, y] = at(k * k * 0.5 + k * 0.5), [xn, yn] = at(Math.min(1, k + 0.05)), spr = a.dark ? FX_SPR.dark : FX_SPR.fire, s = fxSprite(spr[(t >> 1) % spr.length]);
      for (let i = 1; i < 9; i++) { const q = k - i * 0.035; if (q < 0) break; const [tx, ty] = at(q * q * 0.5 + q * 0.5), z = i < 3 ? 4 : i < 6 ? 3 : 2; ctx.fillStyle = col[Math.min(col.length - 1, 1 + (i >> 2))]; ctx.fillRect(Math.round(tx + ((i * 7) % 5) - 2 - z / 2), Math.round(ty + ((i * 11) % 5) - 2 - z / 2), z, z); }
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(Math.atan2(yn - y, xn - x)); ctx.drawImage(s, -10, -(s.height * 1.5) / 2, s.width * 1.5, s.height * 1.5); ctx.restore();
    } else { // the hit: a square-pixel burst and sparks
      const q = t - FX_FLY, r = 4 + q * 2; if (q < 4) { ctx.fillStyle = 'rgba(255,248,216,0.75)'; ctx.fillRect(b.x, b.y, b.w, b.h); }
      if (q < 9) for (let i = 0; i < 3; i++) { const rr = r - i * 4; if (rr > 0) pxEll(ctx, x1, y1, Math.min(rr, 20), Math.min(rr, 16), col[Math.min(col.length - 1, 2 - i + (q > 5 ? 1 : 0))]); }
      for (let i = 0; i < 12; i++) { const an = i * 0.55 + 0.2, sp = 1.2 + (i % 4) * 0.5, z = q < 8 ? 3 : 2; if (q > 16) continue; ctx.fillStyle = col[(i + (q >> 2)) % col.length]; ctx.fillRect(Math.round(x1 + Math.cos(an) * q * sp), Math.round(y1 + Math.sin(an) * q * sp * 0.8 + q * q * 0.05), z, z); }
    }
  }
  if (a.fx === 'grow') for (const b of a.boxes) { // vines climb the frame, leaves float up
    const k = Math.min(1, t / 22), per = 2 * (b.w + b.h), n = Math.round(per * k), fade = t > 30 ? (40 - t) / 10 : 1; ctx.save(); ctx.globalAlpha = Math.max(0, fade);
    const pt = (s) => s < b.w / 2 ? [b.x + b.w / 2 + s, b.y + b.h] : s < b.w / 2 + b.h ? [b.x + b.w, b.y + b.h - (s - b.w / 2)] : [b.x + b.w - (s - b.w / 2 - b.h), b.y];
    for (let s = 0; s < n / 2; s += 2) for (const m of [0, 1]) { let [x, y] = pt(s); if (m) x = 2 * (b.x + b.w / 2) - x; const j = (s >> 2) % 2; ctx.fillStyle = INK; ctx.fillRect(Math.round(x) - 2 + j, Math.round(y) - 2, 4, 4); ctx.fillStyle = s % 12 < 4 ? FX_PAL.L : s % 12 < 8 ? FX_PAL.l : FX_PAL.g; ctx.fillRect(Math.round(x) - 1 + j, Math.round(y) - 1, 2, 2); if (s % 14 === 0) ctx.drawImage(fxSprite(FX_SPR.leaf[(s / 14) % 2]), Math.round(x) - 2, Math.round(y) - 3); }
    for (let i = 0; i < 7; i++) { const q = t - i * 3; if (q < 0 || q > 26) continue; ctx.drawImage(fxSprite(FX_SPR.leaf[i % 2]), Math.round(b.x + 3 + (i * 17) % (b.w - 8) + Math.sin((t + i * 9) / 5) * 3), Math.round(b.y + b.h - q * 1.6)); }
    ctx.restore();
  }
  if (a.fx === 'fizzle') { // the countered card comes apart row by row inside a shrinking blue ring
    const b = a.box, k = t / a.dur, card = a.card, tile = d.renderTile(card, b.w, b.h), [cx, cy] = boxMid(b);
    if (t < 12) { ctx.fillStyle = INK; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2); ctx.drawImage(tile, b.x, b.y); }
    else { const q = t - 12; for (let y = 0; y < b.h; y += 2) for (let x = 0; x < b.w; x += 4) { const h = (x * 7 + y * 13) % 23; if (q > h) continue; const dx = Math.round(Math.sin((y + t) / 4) * q * 0.35); ctx.drawImage(tile, x, y, 4, 2, b.x + x + dx, b.y + y - Math.round(q * 0.4), 4, 2); } }
    const r = Math.max(0, 38 * (1 - Math.min(1, t / 26))) + 6; if (t < 30) for (let i = 0; i < 48; i++) { const an = i / 48 * Math.PI * 2 + t / 9; ctx.fillStyle = i % 3 ? '#58a8f8' : '#e8f8ff'; ctx.fillRect(Math.round(cx + Math.cos(an) * r * 1.25) - 1, Math.round(cy + Math.sin(an) * r) - 1, 2, 2); }
    for (let i = 0; i < 10; i++) { const q = t - 14 - i; if (q < 0 || q > 24) continue; ctx.fillStyle = i % 2 ? '#a8d8ff' : '#ffffff'; ctx.fillRect(Math.round(cx + ((i * 19) % 44) - 22 + Math.sin(q / 3 + i) * 2), Math.round(cy + 8 - q * 1.3), 2, 2); }
  }
}
