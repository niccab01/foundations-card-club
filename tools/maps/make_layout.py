"""Island 1 layout sketch for img2img in Forge (1280x800), traced from the official Dominaria map, plus a labeled key.

    python tools/maps/make_layout.py

Reads  ref/dominaria_vector_map.png  (Ethan Fleischer's 2018 vector map of Dominaria, from Wizards' "Dominarian
       Cartography" article; save the screenshot there yourself, it is not committed). Needs numpy, scipy, Pillow.
Writes island1_layout.png (no text: feed this to img2img), island1_key.png (labels, tower spots, dock)
       and island1_spots.json (tower spots in 320x200 game pixels).
"""
import json, os
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1280, 800
CROP = (30, 18, 800, 499)   # part of the reference map used (x0, y0, x1, y1): 1.6:1 like the canvas

def to_canvas(x, y): return ((x - CROP[0]) * W / (CROP[2] - CROP[0]), (y - CROP[1]) * H / (CROP[3] - CROP[1]))

# biome seeds in reference-map pixels: (x, y, base colour, texture colour)
BIOMES = [
    (400, 40, (232, 238, 244), (205, 215, 230)),   # Northland: snow
    (400, 475, (232, 238, 244), (205, 215, 230)),  # Frozen Reaches: snow
    (130, 118, (232, 238, 244), (205, 215, 230)),  # Icehaven: snow
    (720, 200, (196, 214, 206), (160, 184, 176)),  # Terisiare: tundra and ice
    (800, 150, (232, 238, 244), (205, 215, 230)),  # Greater Videnth: snow
    (635, 212, (80, 128, 80), (56, 100, 62)),      # northern Otaria: Krosan forest
    (648, 280, (214, 190, 132), (190, 160, 104)),  # southern Otaria: desert
    (552, 160, (150, 92, 70), (116, 64, 52)),      # Shiv: volcanic
    (330, 140, (160, 172, 150), (128, 140, 122)),  # Stahaan: steppe
    (150, 165, (150, 190, 110), (118, 160, 88)),   # Aerona: plains and forests
    (60, 200, (96, 156, 86), (70, 124, 66)),       # Spice Isles: jungle
    (285, 232, (96, 74, 70), (70, 52, 52)),        # Burning Isles and Urborg: volcanic swamp
    (240, 190, (120, 140, 110), (92, 112, 86)),    # Orvada
    (370, 212, (176, 160, 120), (146, 128, 96)),   # Corondor: hills
    (330, 272, (210, 196, 110), (176, 160, 80)),   # western Jamuraa: savanna
    (455, 245, (92, 150, 80), (66, 122, 60)),      # central Jamuraa: jungle
    (470, 335, (150, 176, 96), (120, 146, 72)),    # southern Jamuraa: grassland
    (780, 355, (120, 110, 120), (92, 84, 96)),     # Sarpadia: dark lands
    (245, 330, (132, 170, 110), (104, 140, 86)),   # Madara
    (575, 375, (110, 160, 100), (84, 132, 78)),    # Caliman
]
# extra islets for the planes that aren't on Dominaria (reached through rifts): (x, y, rx, ry, colour, texture)
RIFTS = [
    (440, 150, 26, 18, (78, 58, 96), (52, 38, 70)),     # Rath
    (560, 410, 26, 18, (176, 166, 160), (140, 130, 128)),  # Mercadia
]
# towers and the dock, in reference-map pixels
TOWERS = [
    ('ICE AGE (TERISIARE)', 712, 196),
    ('URZA (TOLARIA)', 48, 168),
    ('INVASION (BENALIA)', 128, 165, 'up'),
    ('TEMPEST (RATH)', 440, 150),
    ('MASQUES (MERCADIA)', 560, 410),
    ('MIRAGE (ZHALFIR)', 318, 262),
    ('ONSLAUGHT (KROSA)', 634, 214),
    ('ODYSSEY (OTARIA)', 646, 276),
]
DOCK = ('WEATHERLIGHT DOCK', 175, 212)

def noise(scale, seed):
    r = np.random.default_rng(seed)
    small = r.random((H // scale + 2, W // scale + 2))
    img = Image.fromarray((small * 255).astype('uint8')).resize((W + scale * 2, H + scale * 2), Image.BICUBIC)
    return np.asarray(img, dtype=float)[:H, :W] / 255

def main():
    ref = Image.open(os.path.join(HERE, 'ref', 'dominaria_vector_map.png')).convert('L')
    a = np.asarray(ref).copy()
    a[340:430, 0:340] = 255                       # drop the title, compass and scale bar (they sit on the sea)
    land = Image.fromarray(np.where(a < 215, 255, 0).astype('uint8')).crop(CROP).resize((W, H), Image.LANCZOS)
    land = land.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))   # close the holes left by labels
    land = np.asarray(land.filter(ImageFilter.GaussianBlur(1.5))) > 128
    lab, n = ndimage.label(land)                  # drop specks (stray label letters, tiny islets)
    sizes = ndimage.sum(land, lab, range(1, n + 1))
    land = np.isin(lab, 1 + np.flatnonzero(sizes >= 120))
    yy, xx = np.mgrid[0:H, 0:W]
    for x, y, rx, ry, *_ in RIFTS:
        cx, cy = to_canvas(x, y); sx, sy = rx * W / (CROP[2] - CROP[0]), ry * H / (CROP[3] - CROP[1])
        land |= ((xx - cx) / sx) ** 2 + ((yy - cy) / sy) ** 2 + (noise(12, int(x)) - 0.5) * 0.6 < 1
    # biomes: nearest seed, with wobbly borders
    wob = (noise(50, 3) - 0.5) * 70, (noise(50, 4) - 0.5) * 70
    seeds = [to_canvas(x, y) + (c, t) for x, y, c, t in BIOMES] + [to_canvas(x, y) + (c, t) for x, y, _, _, c, t in RIFTS]
    dist = np.stack([(xx + wob[0] - sx) ** 2 + (yy + wob[1] - sy) ** 2 for sx, sy, *_ in seeds])
    reg = dist.argmin(0)
    tex = noise(8, 5) > 0.55
    img = np.zeros((H, W, 3), dtype=float); img[:] = (52, 100, 182)
    near = np.asarray(Image.fromarray((land * 255).astype('uint8')).filter(ImageFilter.MaxFilter(15))) > 128
    img[near & ~land] = (86, 144, 206)
    polar = (yy < 95) | (yy > 690)                # the Northland and the Frozen Reaches are ice all the way across
    reg[polar] = 0
    for i, (_, _, col, tcol) in enumerate(seeds):
        m = land & (reg == i)
        img[m & tex] = tcol; img[m & ~tex] = col
    coast = np.asarray(Image.fromarray((land * 255).astype('uint8')).filter(ImageFilter.MinFilter(5))) < 128
    img[land & coast & ~polar & (reg > 2)] = (228, 212, 160)   # beaches (not on the polar ice)
    out = Image.fromarray(img.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))
    out.save(os.path.join(HERE, 'island1_layout.png'))
    # key
    key = out.copy(); dk = ImageDraw.Draw(key)
    try: f = ImageFont.truetype('DejaVuSans-Bold.ttf', 17)
    except OSError: f = ImageFont.load_default()
    spots = {}
    for name, x, y, *pos in TOWERS + [DOCK]:
        cx, cy = to_canvas(x, y)
        ly = cy - 49 if pos == ['up'] else cy
        if name == DOCK[0]: dk.rectangle([cx - 10, cy - 10, cx + 10, cy + 10], fill=(240, 200, 60), outline=(255, 255, 255), width=3)
        else: dk.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=(200, 40, 40), outline=(255, 255, 255), width=3)
        tw = dk.textlength(name, font=f); lx = min(max(cx - tw / 2, 4), W - tw - 4)
        dk.rectangle([lx - 5, ly + 13, lx + tw + 5, ly + 36], fill=(20, 20, 30)); dk.text((lx, ly + 15), name, font=f, fill=(255, 255, 255))
        spots[name] = [round(cx / 4), round(cy / 4)]
    key.save(os.path.join(HERE, 'island1_key.png'))
    json.dump(spots, open(os.path.join(HERE, 'island1_spots.json'), 'w', encoding='utf-8'), indent=1)
    print('wrote island1_layout.png, island1_key.png, island1_spots.json')

if __name__ == '__main__':
    main()
