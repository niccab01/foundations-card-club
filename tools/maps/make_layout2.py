"""Island 2 layout sketch for img2img in Forge (1280x800): the modern-frame planes as regions of one island.
There's no official map of "the multiverse", so this one is invented: each plane is a region with its own terrain.

    python tools/maps/make_layout2.py

Writes island2_layout.png (no text: feed this to img2img), island2_key.png (labels, tower spots, dock)
and island2_spots.json (spots in 320x200 game pixels). Needs numpy, scipy, Pillow.

Regions (Ravnica in the middle, the rest around it):
  Mirrodin and Scars of Mirrodin side by side in the west (the same plane, before and after Phyrexia),
  Kamigawa north-east, Lorwyn-Shadowmoor east (half sunlit meadow, half twilight), Shards of Alara south
  (five wedges), Zendikar south-west, and a rocky cape in the north with the rift to Time-Torn Dominaria.
"""
import json, math, os
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1280, 800
SEA, SHALLOW, BEACH = (52, 100, 182), (86, 144, 206), (228, 212, 160)

# name: (centre, radii, label, tower spot offset from the centre)
REGIONS = {
    'rav': ((640, 390), (190, 130), 'RAVNICA', (0, 10)),
    'mrd': ((330, 230), (170, 115), 'MIRRODIN', (10, 0)),
    'som': ((250, 480), (140, 115), 'SCARS OF MIRRODIN', (10, 0)),
    'chk': ((960, 220), (170, 110), 'KAMIGAWA', (0, 0)),
    'lrw': ((1050, 480), (150, 125), 'LORWYN-SHADOWMOOR', (-10, 0)),
    'ala': ((760, 650), (180, 100), 'SHARDS OF ALARA', (0, -10)),
    'zen': ((450, 650), (150, 100), 'ZENDIKAR', (0, -10)),
    'rift2': ((640, 150), (110, 70), 'TIME SPIRAL (THE RIFT)', (0, 10)),
}
DOCK_NEAR = (90, 640)     # the dock snaps to the coast nearest this point

def noise(scale, seed):
    r = np.random.default_rng(seed)
    small = r.random((H // scale + 2, W // scale + 2))
    img = Image.fromarray((small * 255).astype('uint8')).resize((W + scale * 2, H + scale * 2), Image.BICUBIC)
    return np.asarray(img, dtype=float)[:H, :W] / 255

def main(flat=None):
    # flat: only write this file, with one plain colour per region (image models copy blotches as if they were terrain)
    yy, xx = np.mgrid[0:H, 0:W]
    names = list(REGIONS)
    # land: noisy ellipses, fused into one island
    land = np.zeros((H, W), bool)
    for i, ((cx, cy), (rx, ry), *_r) in enumerate(REGIONS.values()):
        wob = (noise(24, 10 + i) - 0.5) * 0.9 + (noise(8, 30 + i) - 0.5) * 0.25
        land |= ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 + wob < 1
    disk = np.hypot(*np.mgrid[-30:31, -30:31]) <= 30
    land = ndimage.binary_closing(np.pad(land, 31), structure=disk)[31:-31, 31:-31]
    land = ndimage.binary_fill_holes(land)
    lab, n = ndimage.label(land)
    sizes = ndimage.sum(land, lab, range(1, n + 1))
    land = lab == 1 + int(np.argmax(sizes))
    # regions: nearest centre (scaled by size), with wobbly borders
    wx, wy = (noise(40, 3) - 0.5) * 70, (noise(40, 4) - 0.5) * 70
    d = np.stack([(((xx + wx - cx) / rx) ** 2 + ((yy + wy - cy) / ry) ** 2) for (cx, cy), (rx, ry), *_ in REGIONS.values()])
    reg = d.argmin(0)
    tex = (noise(8, 5) > 0.55) & (not flat)
    img = np.zeros((H, W, 3), dtype=float); img[:] = SEA
    img[ndimage.binary_dilation(land, iterations=10) & ~land] = SHALLOW
    def paint(name, base, alt, mask_extra=None):
        m = land & (reg == names.index(name))
        if mask_extra is not None: m &= mask_extra
        img[m & tex] = alt; img[m & ~tex] = base
        return m
    # Ravnica: a city plane, grey blocks in a street grid
    m = paint('rav', (150, 146, 140), (130, 126, 122))
    street = ((xx % 22) < 3) | ((yy % 18) < 3)
    img[m & street & (not flat)] = (96, 90, 88)
    # Mirrodin: bright metal with copper patches
    m = paint('mrd', (178, 188, 196), (150, 162, 172))
    img[m & (noise(14, 21) > 0.68) & (not flat)] = (196, 128, 72)
    # Scars of Mirrodin: metal overrun by black oil and green veins
    m = paint('som', (70, 80, 66), (46, 52, 46))
    img[m & (noise(10, 22) > 0.66) & (not flat)] = (110, 170, 60)
    img[m & (noise(18, 23) < 0.25) & (not flat)] = (24, 24, 28)
    # Kamigawa: green hills with cherry blossom groves
    m = paint('chk', (110, 160, 96), (88, 136, 80))
    img[m & (noise(9, 24) > 0.64) & (not flat)] = (236, 168, 196)
    # Lorwyn-Shadowmoor: sunlit meadow in the west half, twilight in the east half
    cx = REGIONS['lrw'][0][0]
    paint('lrw', (128, 196, 96), (104, 172, 80), xx + wx * 0.3 < cx)
    m = paint('lrw', (96, 84, 120), (72, 62, 96), xx + wx * 0.3 >= cx)
    # Shards of Alara: five wedges round the centre (Bant, Esper, Grixis, Jund, Naya)
    (ax, ay) = REGIONS['ala'][0]
    ang = (np.degrees(np.arctan2(yy - ay, xx - ax)) + 360 + 90) % 360
    shards = [((220, 214, 160), (196, 190, 136)), ((140, 164, 200), (116, 140, 180)), ((96, 50, 64), (72, 36, 50)),
              ((176, 96, 52), (150, 74, 40)), ((92, 164, 70), (70, 140, 56))]
    for k, (b, a) in enumerate(shards): paint('ala', b, a, (ang >= k * 72) & (ang < (k + 1) * 72))
    # Zendikar: wild green and grey crags
    m = paint('zen', (70, 128, 96), (52, 104, 78))
    img[m & (noise(12, 25) > 0.66) & (not flat)] = (140, 140, 130)
    # the rift isle: bare rock
    paint('rift2', (150, 140, 136), (124, 116, 114))
    coast = land & ~ndimage.binary_erosion(land, iterations=3)
    img[coast] = BEACH
    out = Image.fromarray(img.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))
    if flat: out.save(flat); return
    out.save(os.path.join(HERE, 'island2_layout.png'))
    # Zendikar's floating hedrons and the rift's glow, only on the key (Forge paints its own)
    key = out.copy(); dk = ImageDraw.Draw(key)
    try: f = ImageFont.truetype('DejaVuSans-Bold.ttf', 17)
    except OSError: f = ImageFont.load_default()
    spots = {}
    for name, ((cx, cy), _r, label, (ox, oy)) in REGIONS.items():
        x, y = cx + ox, cy + oy
        if not land[int(y), int(x)]: print('warning: spot off the island:', name)
        dk.ellipse([x - 10, y - 10, x + 10, y + 10], fill=(200, 40, 40), outline=(255, 255, 255), width=3)
        tw = dk.textlength(label, font=f); lx = min(max(x - tw / 2, 4), W - tw - 4)
        dk.rectangle([lx - 5, y + 13, lx + tw + 5, y + 36], fill=(20, 20, 30)); dk.text((lx, y + 15), label, font=f, fill=(255, 255, 255))
        spots[name] = [round(x / 4), round(y / 4)]
    cy_, cx_ = np.nonzero(coast)
    k = np.argmin((cx_ - DOCK_NEAR[0]) ** 2 + (cy_ - DOCK_NEAR[1]) ** 2); x, y = int(cx_[k]), int(cy_[k])
    dk.rectangle([x - 10, y - 10, x + 10, y + 10], fill=(240, 200, 60), outline=(255, 255, 255), width=3)
    dk.rectangle([x - 5, y + 13, x + 190, y + 36], fill=(20, 20, 30)); dk.text((x, y + 15), 'SKYSHIP DOCK', font=f, fill=(255, 255, 255))
    spots['dock2'] = [round(x / 4), round(y / 4)]
    key.save(os.path.join(HERE, 'island2_key.png'))
    json.dump(spots, open(os.path.join(HERE, 'island2_spots.json'), 'w', encoding='utf-8'), indent=1)
    print('wrote island2_layout.png, island2_key.png, island2_spots.json')

if __name__ == '__main__':
    main()
