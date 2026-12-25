"""Island 1 layout sketch for img2img in Forge (1280x800): the Dominarian landmasses of the island-1 blocks,
cut from the official map, pulled together and fused into a single island. Also writes a labeled key.

    python tools/maps/make_layout.py          (the chosen layout, variant C)
    python tools/maps/make_layout.py B        (alternate layout B; see VARIANTS)

Reads  ref/dominaria_vector_map.png  (Ethan Fleischer's 2018 vector map of Dominaria, from Wizards' "Dominarian
       Cartography" article; save the screenshot there yourself, it is not committed). Needs numpy, scipy, Pillow.
Writes island1_layout.png (no text: feed this to img2img), island1_key.png (labels, tower spots, dock)
       and island1_spots.json (tower spots in 320x200 game pixels).

Each PIECE is a set of connected landmasses on the reference map (by their bounding boxes there), scaled and moved
to a spot on the canvas. Rath and Mercadia aren't on Dominaria, so they're invented blobs. BRIDGES are isthmuses
drawn between pieces so everything joins into one landmass.
"""
import json, os
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1280, 800
SHIFT = (90, 20)   # moves the whole island on the work canvas
MARGIN = 24        # sea left around the island in the final, zoomed frame (work-canvas px)
SEA, SHALLOW, BEACH = (52, 100, 182), (86, 144, 206), (228, 212, 160)
SNOW = ((232, 238, 244), (205, 215, 230))

# name: (reference bounding boxes of the landmasses to take (x0, y0, x1, y1), scale, canvas spot of the piece's
#        top-left corner, biome seeds in reference pixels (x, y, colour, texture colour))
PIECES = {
    'aerona': ([(107, 107, 224, 248)], 2.0, (170, 110), [
        (130, 118) + SNOW,                                  # Icehaven
        (125, 165, (150, 190, 110), (118, 160, 88)),        # Benalia: plains
        (175, 150, (80, 136, 76), (58, 108, 60)),           # Llanowar: forest
        (160, 220, (120, 150, 104), (94, 122, 82)),         # Keld side: moors
    ]),
    'tolaria': ([(31, 158, 63, 175), (52, 179, 90, 211)], 2.4, (80, 300), [
        (45, 167, (96, 156, 86), (70, 124, 66)),
        (70, 195, (96, 156, 86), (70, 124, 66)),
    ]),
    'jamuraa': ([(285, 215, 555, 372), (244, 180, 333, 274)], 1.3, (370, 450), [
        (300, 240, (210, 196, 110), (176, 160, 80)),        # Zhalfir and Suq'Ata: savanna
        (330, 300, (214, 190, 132), (190, 160, 104)),       # western desert
        (455, 245, (92, 150, 80), (66, 122, 60)),           # central jungle
        (480, 330, (150, 176, 96), (120, 146, 72)),         # southern grassland
    ]),
    'otaria': ([(604, 176, 674, 314)], 2.0, (870, 290), [
        (635, 205, (80, 128, 80), (56, 100, 62)),           # Krosa: forest
        (640, 245, (150, 150, 110), (124, 124, 88)),        # Pardic Mountains
        (650, 290, (214, 190, 132), (190, 160, 104)),       # Cabal City side: desert
    ]),
    'terisiare': ([(662, 145, 694, 179), (690, 171, 791, 241), (672, 212, 694, 238)], 2.0, (740, 80), [
        (680, 160) + SNOW,
        (740, 200, (196, 214, 206), (160, 184, 176)),       # tundra
        (760, 225, (92, 140, 90), (66, 112, 70)),           # Yavimaya edge
    ]),
}
# invented pieces: name: (centre, radii, colour, texture colour)
BLOBS = {
    'rath': ((570, 190), (105, 75), (78, 58, 96), (52, 38, 70)),
    'mercadia': ((610, 380), (95, 65), (176, 166, 160), (140, 130, 128)),
}
# isthmuses joining the pieces: (piece, piece, width in px), drawn between the closest points of the two coasts
BRIDGES = [   # Otaria only hangs from Terisiare, so it stays a peninsula
    ('tolaria', 'aerona', 50), ('aerona', 'rath', 70), ('aerona', 'jamuraa', 80), ('rath', 'mercadia', 80),
    ('mercadia', 'jamuraa', 80), ('rath', 'terisiare', 70), ('terisiare', 'otaria', 80), ('aerona', 'mercadia', 60),
]
# towers: (label, piece, x, y) with x, y in that piece's reference pixels (canvas pixels for the blobs)
TOWERS = [
    ('ICE AGE (TERISIARE)', 'terisiare', 735, 200),
    ('URZA (TOLARIA)', 'tolaria', 60, 190),
    ('INVASION (BENALIA)', 'aerona', 128, 168),
    ('TEMPEST (RATH)', 'rath', 570, 190),
    ('MASQUES (MERCADIA)', 'mercadia', 610, 380),
    ('MIRAGE (ZHALFIR)', 'jamuraa', 300, 235),
    ('ONSLAUGHT (KROSA)', 'otaria', 634, 205),
    ('ODYSSEY (OTARIA)', 'otaria', 648, 282),
]
DOCK = ('WEATHERLIGHT DOCK', 'aerona', 190, 245)   # snapped to the nearest coast

# Alternate layouts, from fewest to most changes. Each overrides piece origins (canvas top-left, before SHIFT),
# blob centres and bridges; 'close' is a closing radius that shuts narrow bays and straits, and every variant
# fills enclosed lakes.
VARIANTS = {
    'A': dict(note='same layout, lakes filled, narrow bays closed', close=20),
    'B': dict(note='pieces pulled tighter around Mercadia', close=28,
              pieces={'aerona': (215, 120), 'tolaria': (125, 310), 'jamuraa': (380, 420),
                      'terisiare': (700, 95), 'otaria': (830, 300)},
              blobs={'rath': (570, 200), 'mercadia': (600, 370)}),
    'C': dict(note='Otaria hangs north from Jamuraa; Terisiare joins Rath directly', close=34,
              pieces={'aerona': (215, 120), 'tolaria': (125, 310), 'jamuraa': (360, 410),
                      'terisiare': (690, 70), 'otaria': (790, 330)},
              blobs={'rath': (565, 205), 'mercadia': (590, 370)},
              bridges=[('tolaria', 'aerona', 60), ('aerona', 'rath', 90), ('aerona', 'jamuraa', 90),
                       ('rath', 'mercadia', 100), ('mercadia', 'jamuraa', 100), ('rath', 'terisiare', 100),
                       ('aerona', 'mercadia', 80), ('jamuraa', 'otaria', 100)]),
    'D': dict(note='compact continent: Ice Age north, Otaria off Mercadia\'s east coast', close=36,
              pieces={'aerona': (150, 150), 'tolaria': (70, 360), 'jamuraa': (340, 440),
                      'terisiare': (420, 20), 'otaria': (880, 250)},
              blobs={'rath': (560, 280), 'mercadia': (640, 420)},
              bridges=[('tolaria', 'aerona', 70), ('aerona', 'terisiare', 100), ('terisiare', 'rath', 110),
                       ('aerona', 'rath', 110), ('aerona', 'jamuraa', 110), ('rath', 'mercadia', 120),
                       ('mercadia', 'jamuraa', 120), ('mercadia', 'otaria', 80)]),
}

CHOSEN = 'C'   # the layout the game uses

def use_variant(v):
    """Rewrites PIECES, BLOBS and BRIDGES in place for a variant; returns its closing radius."""
    global BRIDGES
    cfg = VARIANTS[v]
    for name, org in cfg.get('pieces', {}).items():
        boxes, sc, _, seeds = PIECES[name]; PIECES[name] = (boxes, sc, org, seeds)
    for name, c in cfg.get('blobs', {}).items():
        old = BLOBS[name]; BLOBS[name] = (c,) + old[1:]
    for i, t in enumerate(TOWERS):
        if t[1] in cfg.get('blobs', {}): TOWERS[i] = (t[0], t[1]) + cfg['blobs'][t[1]]
    if 'bridges' in cfg: BRIDGES = cfg['bridges']
    return cfg['close']

def place(piece, x, y):
    boxes, s, (ox, oy), _ = PIECES[piece]
    ox, oy = ox + SHIFT[0], oy + SHIFT[1]
    x0 = min(b[0] for b in boxes); y0 = min(b[1] for b in boxes)
    return ox + (x - x0) * s, oy + (y - y0) * s

def biggest(mask):
    lab, n = ndimage.label(mask)
    return lab == 1 + int(np.argmax(ndimage.sum(mask, lab, range(1, n + 1)))) if n > 1 else mask

def noise(scale, seed):
    r = np.random.default_rng(seed)
    small = r.random((H // scale + 2, W // scale + 2))
    img = Image.fromarray((small * 255).astype('uint8')).resize((W + scale * 2, H + scale * 2), Image.BICUBIC)
    return np.asarray(img, dtype=float)[:H, :W] / 255

def main(suffix='', close=0, flat=None):
    # flat: only write this file, one plain colour per region (image models copy blotches as if they were terrain)
    a = np.asarray(Image.open(os.path.join(HERE, 'ref', 'dominaria_vector_map.png')).convert('L')).copy()
    a[340:430, 0:340] = 255                                 # title, compass and scale bar
    refland = ndimage.binary_closing(a < 215, iterations=2)  # closes the holes left by the map's labels
    lab, n = ndimage.label(refland)
    owner = np.full((H, W), -1, int)                        # which piece each land pixel came from
    names = list(PIECES) + list(BLOBS)
    for pi, (name, (boxes, s, (ox, oy), _)) in enumerate(PIECES.items()):
        ox, oy = ox + SHIFT[0], oy + SHIFT[1]
        x0 = min(b[0] for b in boxes); y0 = min(b[1] for b in boxes)
        x1 = max(b[2] for b in boxes); y1 = max(b[3] for b in boxes)
        keep = set()
        for bx0, by0, bx1, by1 in boxes:                    # landmasses whose centre falls in one of the boxes
            for i, sl in enumerate(ndimage.find_objects(lab)):
                if sl is None: continue
                cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
                if bx0 <= cx <= bx1 and by0 <= cy <= by1 and (lab[sl] == i + 1).sum() > 100: keep.add(i + 1)
        m = np.isin(lab[y0:y1, x0:x1], list(keep))
        big = Image.fromarray((m * 255).astype('uint8')).resize((round((x1 - x0) * s), round((y1 - y0) * s)), Image.LANCZOS)
        big = np.asarray(big.filter(ImageFilter.GaussianBlur(1.2))) > 128
        disk = np.hypot(*np.mgrid[-18:19, -18:19]) <= 18
        big = ndimage.binary_closing(np.pad(big, 19), structure=disk)[19:-19, 19:-19]   # fuse the piece's own islets
        h, w = big.shape
        sub = owner[oy:oy + h, ox:ox + w]
        sub[big[:sub.shape[0], :sub.shape[1]]] = pi
    yy, xx = np.mgrid[0:H, 0:W]
    for bi, ((cx, cy), (rx, ry), *_c) in enumerate(BLOBS.values()):
        cx, cy = cx + SHIFT[0], cy + SHIFT[1]
        wob = (noise(10, 40 + bi) - 0.5) * 0.7
        owner[(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 + wob < 1) & (owner < 0)] = len(PIECES) + bi
    land = owner >= 0
    # isthmuses: thick strokes between the closest coast points of two pieces, with ragged edges
    br = Image.new('L', (W, H), 0); d = ImageDraw.Draw(br)
    for pa, pb, wd in BRIDGES:
        A, B = biggest(owner == names.index(pa)), biggest(owner == names.index(pb))   # join the main bodies
        dist, (iy, ix) = ndimage.distance_transform_edt(~B, return_indices=True)
        dA = np.where(A, dist, np.inf); k = np.unravel_index(np.argmin(dA), dA.shape)
        (y0, x0), (y1, x1) = k, (iy[k], ix[k])
        ux, uy = (x1 - x0), (y1 - y0); ln = max(np.hypot(ux, uy), 1); ux, uy = ux / ln * wd / 2, uy / ln * wd / 2
        d.line([(x0 - ux, y0 - uy), (x1 + ux, y1 + uy)], fill=255, width=wd)
        for px, py in ((x0 - ux, y0 - uy), (x1 + ux, y1 + uy)): d.ellipse([px - wd / 2, py - wd / 2, px + wd / 2, py + wd / 2], fill=255)
    soft = np.asarray(br.filter(ImageFilter.GaussianBlur(10)), dtype=float) / 255
    bridge = soft > 0.5 + (noise(12, 7) - 0.5) * 0.5
    land |= bridge
    land = ndimage.binary_closing(land, structure=np.ones((9, 9)))
    land = ndimage.binary_opening(land, structure=np.ones((3, 3)))
    if close:                                               # shut narrow bays and straits, fill enclosed lakes
        disk = np.hypot(*np.mgrid[-close:close + 1, -close:close + 1]) <= close
        p = close + 1
        land = ndimage.binary_closing(np.pad(land, p), structure=disk)[p:-p, p:-p]
        land = ndimage.binary_fill_holes(land)
    lab2, n2 = ndimage.label(land)
    sizes = ndimage.sum(land, lab2, range(1, n2 + 1))
    main_id = 1 + int(np.argmax(sizes))
    stray = [s for i, s in enumerate(sizes) if i + 1 != main_id and s > 2000]
    land = lab2 == main_id                                  # one island (tiny islets around it are dropped)
    if stray: print('warning: pieces not joined to the island, sizes', stray)
    # biomes: nearest seed of the piece the pixel belongs to
    reg = np.zeros((H, W), int); colors = []; allseeds = []
    wob = (noise(40, 3) - 0.5) * 50, (noise(40, 4) - 0.5) * 50
    for pi, name in enumerate(names):
        if name in PIECES:
            seeds = [place(name, x, y) + (c, t) for x, y, c, t in PIECES[name][3]]
        else:
            (cx, cy), _, c, t = BLOBS[name]; seeds = [(cx + SHIFT[0], cy + SHIFT[1], c, t)]
        m = owner == pi
        dist = np.stack([(xx + wob[0] - sx) ** 2 + (yy + wob[1] - sy) ** 2 for sx, sy, *_ in seeds])
        reg[m] = len(colors) + dist.argmin(0)[m]
        colors += [(c, t) for *_, c, t in seeds]
        if name in PIECES: allseeds += [q + (len(colors) - len(seeds) + j,) for j, q in enumerate(seeds)]
    # isthmuses take the nearest Dominarian seed, so each one blends the lands it joins (Rath and Mercadia stay compact)
    dist = np.stack([(xx + wob[0] - sx) ** 2 + (yy + wob[1] - sy) ** 2 for sx, sy, *_ in allseeds])
    idx = np.array([q[-1] for q in allseeds])
    reg[owner < 0] = idx[dist.argmin(0)][owner < 0]
    tex = (noise(8, 5) > 0.55) & (not flat)
    img = np.zeros((H, W, 3), dtype=float); img[:] = SEA
    shelf = ndimage.binary_dilation(land, iterations=10)
    img[shelf & ~land] = SHALLOW
    for i, (c, t) in enumerate(colors):
        m = land & (reg == i); img[m & tex] = t; img[m & ~tex] = c
    coast = land & ~ndimage.binary_erosion(land, iterations=3)
    snowy = np.isin(reg, [i for i, (c, _) in enumerate(colors) if c == SNOW[0]])
    img[coast & ~snowy] = BEACH
    out = Image.fromarray(img.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))
    # zoom: frame the island tightly (MARGIN px of sea around it, screen aspect) and scale that frame up to W x H
    ys, xs = np.nonzero(land)
    fx0, fx1, fy0, fy1 = xs.min() - MARGIN, xs.max() + MARGIN, ys.min() - MARGIN, ys.max() + MARGIN
    fw, fh = fx1 - fx0, fy1 - fy0
    if fw / fh < W / H: fx0 -= (fh * W / H - fw) / 2; fw = fh * W / H
    else: fy0 -= (fw * H / W - fh) / 2; fh = fw * H / W
    zoom = W / fw
    print(f'zoom x{zoom:.2f}')
    out = out.crop((round(fx0), round(fy0), round(fx0 + fw), round(fy0 + fh))).resize((W, H), Image.LANCZOS)
    def frame(x, y): return (x - fx0) * zoom, (y - fy0) * zoom
    if flat: out.save(flat); return
    out.save(os.path.join(HERE, f'island1_layout{suffix}.png'))
    # key
    key = out.copy(); dk = ImageDraw.Draw(key)
    try: f = ImageFont.truetype('DejaVuSans-Bold.ttf', 17)
    except OSError: f = ImageFont.load_default()
    cy_, cx_ = np.nonzero(coast)
    spots = {}
    for name, piece, x, y in TOWERS + [DOCK]:
        cx, cy = place(piece, x, y) if piece in PIECES else (x + SHIFT[0], y + SHIFT[1])
        if name == DOCK[0]:
            k = np.argmin((cx_ - cx) ** 2 + (cy_ - cy) ** 2); cx, cy = frame(float(cx_[k]), float(cy_[k]))
            dk.rectangle([cx - 10, cy - 10, cx + 10, cy + 10], fill=(240, 200, 60), outline=(255, 255, 255), width=3)
        else:
            if not land[int(cy), int(cx)]: print('warning: tower off the island:', name)
            cx, cy = frame(cx, cy)
            dk.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=(200, 40, 40), outline=(255, 255, 255), width=3)
        tw = dk.textlength(name, font=f); lx = min(max(cx - tw / 2, 4), W - tw - 4)
        dk.rectangle([lx - 5, cy + 13, lx + tw + 5, cy + 36], fill=(20, 20, 30)); dk.text((lx, cy + 15), name, font=f, fill=(255, 255, 255))
        spots[name] = [round(cx / 4), round(cy / 4)]
    key.save(os.path.join(HERE, f'island1_key{suffix}.png'))
    json.dump(spots, open(os.path.join(HERE, f'island1_spots{suffix}.json'), 'w', encoding='utf-8'), indent=1)
    print(f'wrote island1_layout{suffix}.png, island1_key{suffix}.png, island1_spots{suffix}.json')

if __name__ == '__main__':
    import sys
    # no argument: the chosen layout (island1_*.*); a variant letter (A-D): writes island1_*_<letter>.*
    v = sys.argv[1].upper() if len(sys.argv) > 1 else ''
    main('_' + v if v else '', use_variant(v or CHOSEN))
