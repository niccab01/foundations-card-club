"""Island layout sketches for img2img in Forge (1280x800), plus a labeled key.

    python tools/maps/make_layout.py

Writes island1_layout.png (no text: feed this to img2img) and island1_key.png (labels + tower spots).
Tower spots are also saved to island1_spots.json (in 320x200 game pixels) for placing the tower sprites.
"""
import json, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1280, 800
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)

def noise(scale, seed):
    r = np.random.default_rng(seed)
    small = r.random((H // scale + 2, W // scale + 2))
    img = Image.fromarray((small * 255).astype('uint8')).resize((W + scale * 2, H + scale * 2), Image.BICUBIC)
    return np.asarray(img, dtype=float)[:H, :W] / 255

# island 1: Dominaria and the Weatherlight saga. Seeds in 1280x800 space: (x, y, name, color, texture color)
REGIONS = [
    (300, 170, 'ICE AGE', (226, 234, 242), (190, 205, 222)),        # snowy north-west
    (700, 140, 'URZA (TOLARIA)', (150, 196, 150), (110, 160, 120)),  # green academy coast, north
    (1000, 230, 'TEMPEST (RATH)', (92, 70, 110), (60, 45, 80)),     # dark stormy east
    (640, 400, 'INVASION', (168, 120, 92), (130, 90, 70)),          # scarred central plain
    (330, 470, 'ONSLAUGHT', (70, 110, 70), (50, 85, 55)),           # forests and swamps, west
    (560, 640, 'ODYSSEY (OTARIA)', (220, 196, 140), (196, 166, 110)), # desert, south-west
    (860, 620, 'MIRAGE (JAMURAA)', (196, 186, 96), (120, 160, 70)), # savanna and jungle, south
    (1040, 470, 'MASQUES (MERCADIA)', (180, 172, 170), (140, 130, 132)), # city, east
]
PORT = (170, 640)  # the Weatherlight's dock, south-west coast

def main():
    yy, xx = np.mgrid[0:H, 0:W]
    # island mask: elliptical falloff + two octaves of noise
    d = np.sqrt(((xx - W / 2) / (W * 0.46)) ** 2 + ((yy - H / 2) / (H * 0.44)) ** 2)
    n = 0.6 * noise(80, 1) + 0.4 * noise(24, 2)
    land = (d + (n - 0.5) * 0.55) < 0.92
    # regions: nearest seed with wobbly borders
    wob = (noise(60, 3) - 0.5) * 160, (noise(60, 4) - 0.5) * 160
    px, py = xx + wob[0], yy + wob[1]
    dist = np.stack([(px - x) ** 2 + (py - y) ** 2 for x, y, *_ in REGIONS])
    reg = dist.argmin(0)
    tex = noise(10, 5)
    img = np.zeros((H, W, 3), dtype=float)
    sea = np.array([60, 110, 190]); deep = np.array([40, 80, 160])
    img[:] = sea * (1 - d[..., None] * 0.25).clip(0.7, 1)
    img[d > 1.15] = deep
    for i, (_, _, _, col, tcol) in enumerate(REGIONS):
        m = land & (reg == i)
        mix = (tex > 0.55)[..., None]
        img[m] = np.where(mix[m], np.array(tcol), np.array(col))
    # beaches
    edge = np.asarray(Image.fromarray((land * 255).astype('uint8')).filter(ImageFilter.MinFilter(9))) < 128
    img[land & edge] = (230, 214, 160)
    # shallow water ring
    near = np.asarray(Image.fromarray((land * 255).astype('uint8')).filter(ImageFilter.MaxFilter(25))) > 128
    img[near & ~land] = (90, 150, 210)
    out = Image.fromarray(img.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
    out.save(os.path.join(HERE, 'island1_layout.png'))  # no roads or text: the game draws roads and towers itself
    # key: roads, labels and tower spots
    out = out.copy(); dr = ImageDraw.Draw(out)
    spots = [(x, y) for x, y, *_ in REGIONS]
    hub = REGIONS[3][:2]
    for s in spots:
        if s != hub: dr.line([hub, s], fill=(214, 190, 140), width=7)
    for a, b in [(0, 1), (1, 2), (2, 7), (7, 6), (6, 5), (5, 4), (4, 0)]: dr.line([spots[a], spots[b]], fill=(214, 190, 140), width=5)
    dr.line([spots[5], PORT], fill=(214, 190, 140), width=5)
    key = out; dk = dr
    try: f = ImageFont.truetype('DejaVuSans-Bold.ttf', 22)
    except OSError: f = ImageFont.load_default()
    for x, y, name, *_ in REGIONS:
        dk.ellipse([x - 12, y - 12, x + 12, y + 12], fill=(200, 40, 40), outline=(255, 255, 255), width=3)
        tw = dk.textlength(name, font=f); dk.rectangle([x - tw / 2 - 6, y + 16, x + tw / 2 + 6, y + 44], fill=(20, 20, 30))
        dk.text((x - tw / 2, y + 18), name, font=f, fill=(255, 255, 255))
    dk.rectangle([PORT[0] - 14, PORT[1] - 14, PORT[0] + 14, PORT[1] + 14], fill=(240, 200, 60), outline=(255, 255, 255), width=3)
    dk.text((PORT[0] - 60, PORT[1] + 18), 'WEATHERLIGHT DOCK', font=f, fill=(255, 255, 255))
    key.save(os.path.join(HERE, 'island1_key.png'))
    sc = 320 / W
    json.dump({'towers': {name: [round(x * sc), round(y * sc)] for x, y, name, *_ in REGIONS}, 'port': [round(PORT[0] * sc), round(PORT[1] * sc)]},
              open(os.path.join(HERE, 'island1_spots.json'), 'w', encoding='utf-8'), indent=1)
    print('wrote island1_layout.png, island1_key.png, island1_spots.json')

if __name__ == '__main__':
    main()
