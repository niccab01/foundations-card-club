"""Turns the images painted in Google Flow (Nano Banana 3) into game art.

    python tools/flow/import_flow.py
    python build.py

Put each result in tools/flow/sources/ under the name of the reference it was painted from (any 16:9 size):

    map_island1.png, map_island2.png   an island            -> assets/maps/island<N>.png (640x400)
    map_home.png                       the Citadel Isle     -> assets/flow/map_home.png (320x176)
    towers_1.png, towers_2.png ...     six towers on magenta -> assets/flow/tower_<id>.png (80x67, see sheets.json)
    chars_<group>.png                  a character sheet    -> assets/flow/char_<id>.png (six 20x20 poses, see sheets.json)
    chars_player_<avatar>.png          the player's sheet, painted as one avatar -> assets/flow/char_player_<avatar>.png
    faces_<group>.png                  eight portraits      -> tools/portraits/sources/<name>.png, then make_assets.py
    props_1.png, medals_1.png          objects on magenta   -> assets/flow/prop_<id>.png (40x67), medal_<tower>.png (48x54)
    room_<room id>.png                 a room, no text      -> assets/flow/room_<room id>.png (320x192)

The references come from tools/flow/make_refs.py. Whatever has no image keeps its code-drawn art, so sheets can arrive in
any order. Needs Pillow and NumPy.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC, OUT, MAPS = os.path.join(HERE, 'sources'), os.path.join(ROOT, 'assets', 'flow'), os.path.join(ROOT, 'tools', 'maps')
FACES = os.path.join(ROOT, 'tools', 'portraits', 'sources')
sys.path[:0] = [MAPS, os.path.dirname(FACES)]
CELL_W, CELL_H, SCALE = 80, 67, 8         # tower cell in game px; the sheets are drawn at 8x (1920x1080)
INK = (32, 24, 36)

def crisp(im, colors=256):
    """Sharpen a little after shrinking and cut to one palette. MAXCOVERAGE keeps small bright spots (lava, signs)."""
    return im.filter(ImageFilter.UnsharpMask(0.8, 70, 0)).quantize(colors, method=Image.Quantize.MAXCOVERAGE, kmeans=4, dither=Image.Dither.NONE).convert('RGB')

def load(path, size):
    im = Image.open(path).convert('RGB'); r = im.width / im.height
    if abs(r - size[0] / size[1]) > 0.03: print(f'  ! {os.path.basename(path)} is {im.width}x{im.height}, not 16:9: positions may be off')
    return im.resize(size, Image.LANCZOS)

def island(path, n):       # reference: 1280x800 centred on 1422x800
    a = np.array(load(path, (1422, 800)).crop((71, 0, 1351, 800))).astype(int)
    mid = np.median(np.concatenate([a[:20].reshape(-1, 3), a[-12:].reshape(-1, 3)]), axis=0)      # the open sea's usual blue
    a[abs(a - mid).max(2) < 14] = mid                                                    # flattens slow colour drifts, keeps the waves
    Image.fromarray(a.astype('uint8')).save(os.path.join(MAPS, f'island{n}_art.png'))

def home(path):            # reference: 320x176 at 5x, centred on 320x180
    crisp(load(path, (1600, 900)).crop((0, 10, 1600, 890)).resize((320, 176), Image.LANCZOS)).save(os.path.join(OUT, 'map_home.png'))

def towers(path, ids, grid=(3, 2), z=SCALE, prefix='tower'):
    t = np.array(load(path, (1920, 1080))).astype(int)
    r, g, b = t[..., 0], t[..., 1], t[..., 2]
    key = (np.minimum(r, b) > 200) & (g < 80) & (abs(r - b) < 45)                          # the flat background
    # its blends with the outlines, only right next to it: violet art (more blue than red, or away from the edge) is safe
    blend = (np.minimum(r, b) - g > 45) & (abs(r - b) < 50)
    grow = lambda m, n: np.array(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(n))) > 0
    for _ in range(4): key |= grow(key, 3) & blend
    key = grow(key, 3); (c, r), (w, h) = grid, (1920 // grid[0], 1080 // grid[1]); CELL_W, CELL_H = w // z, h // z
    for i, tid in enumerate(ids):
        x0, y0 = (i % c) * w, (i // c) * h
        rgb, solid = t[y0:y0 + CELL_H * z, x0:x0 + CELL_W * z].astype('float32'), ~key[y0:y0 + CELL_H * z, x0:x0 + CELL_W * z]
        shrink = lambda ch: np.array(Image.fromarray(ch.astype('float32')).resize((CELL_W, CELL_H), Image.BOX))
        a = shrink(solid * 1.0); col = np.dstack([shrink(rgb[..., k] * solid) for k in range(3)]) / np.maximum(a, 1e-3)[..., None]
        on = a > 0.4; p = np.pad(on, 1); ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~on   # one-pixel dark outline
        col[ring] = INK
        out = np.dstack([col, (on | ring) * 255.0]).clip(0, 255).astype('uint8')
        if not on.any(): print(f'  ! nothing found for {tid}'); continue
        Image.fromarray(out, 'RGBA').save(os.path.join(OUT, f'{prefix}_{tid}.png'))

POSES = ['down', 'down+', 'up', 'up+', 'side', 'side+']
def squares(t, x0, y0, z):
    """20x20 squares of z px, each one's own colour (transparent where it is background), and how far they are from being one flat colour."""
    k, out, rough = int(max(1, z // 4)), np.zeros((round(20 * REF / z), round(20 * REF / z), 4)), []
    for y in range(out.shape[0]):
        for x in range(out.shape[1]):
            yy, xx = int(y0 + y * z), int(x0 + x * z)
            if yy < 0 or xx < 0 or yy + z > t.shape[0] or xx + z > t.shape[1]: continue
            sq = t[yy + k:int(yy + z - k), xx + k:int(xx + z - k)].reshape(-1, 3); p = np.median(sq, axis=0)
            # the background, or a blend with it
            if min(p[0], p[2]) - p[1] > 70 and abs(p[0] - p[2]) < 60 and p[1] < 90: continue
            out[y, x] = [*p, 255]; rough.append(abs(sq - p).mean())
    return out, rough

def halve(a):
    """2x2 fine squares -> one: solid if half of them are, in the colour closest to the others (never a blend); ties go to the darker one."""
    out = np.zeros((20, 20, 4))
    for y in range(20):
        for x in range(20):
            q = a[y * 2:y * 2 + 2, x * 2:x * 2 + 2].reshape(-1, 4); q = q[q[:, 3] > 0][:, :3]
            if len(q) < 2: continue
            d = np.abs(q[:, None] - q[None]).sum((1, 2)) + q.sum(1) * 0.02; out[y, x] = [*q[d.argmin()], 255]
    return out

def chars(path, sheet, who=None, touchups={}):
    """Reads the sprites square by square off the pose sheet's own 16x16 grid, plus 2 squares around for hats and feet.
    Flow sometimes paints squares half that size: those are read on their own grid and halved."""
    global REF
    (c, r), REF = sheet['grid'], 24 if sheet['grid'][0] == 3 else 17; strips = {}
    t = np.array(load(path, (1920, 1080))).astype(float); cw, ch = 1920 // c, 1080 // r
    spots = [(i % c * cw + (cw - 16 * REF) // 2 - 2 * REF, i // c * ch + (ch - 16 * REF) // 2 - 2 * REF) for i in range(len(sheet['cells']))]
    rough = {z: np.mean(sum((squares(t, x, y, z)[1] for x, y in spots), [])) for z in (REF, REF / 2)}
    fine = rough[REF] > 12
    if fine: print(f'  {os.path.basename(path)}: squares half the usual size, halved' + ('' if rough[REF / 2] < 12 else '  ! and off their grid: check it by eye'))
    for cell, (x, y) in zip(sheet['cells'], spots):
        name, pose = cell.split('/'); name = who or name.lower().replace(' ', '_')
        a = halve(squares(t, x, y, REF / 2)[0]) if fine else squares(t, x, y, REF)[0]
        strips.setdefault(name, np.zeros((20, 120, 4), 'uint8'))[:, POSES.index(pose) * 20:][:, :20] = a
    for name, a in strips.items():
        on = a[..., 3] > 0; im = Image.fromarray(a[..., :3]).quantize(24, method=Image.Quantize.MAXCOVERAGE, kmeans=4, dither=Image.Dither.NONE).convert('RGB')
        px = np.dstack([np.array(im), on * 255]).astype('uint8')
        for x, y, *rgb in touchups.get(name, []): px[y, x] = [*rgb, 255]          # squares fixed by hand (sheets.json)
        Image.fromarray(px, 'RGBA').save(os.path.join(OUT, f'char_{name}.png'))

def faces(path, sheet):     # eight 432 px squares in 480x540 cells; 6 px off each side in case the grey gutter moved
    im = Image.open(path).convert('RGB'); k = im.width / 1920; os.makedirs(FACES, exist_ok=True)
    if abs(im.width / im.height - 16 / 9) > 0.03: print(f'  ! {os.path.basename(path)} is {im.width}x{im.height}, not 16:9: positions may be off')
    for i, who in enumerate(sheet['cells']):
        x, y = i % 4 * 480 + 30, i // 4 * 540 + 60
        im.crop([round(v * k) for v in (x, y, x + 420, y + 420)]).save(os.path.join(FACES, who.lower().replace(' ', '_') + '.png'))

def room(path, rid, patches):   # reference: 320x192 at 5x, centred on 342x192
    im = load(path, (1710, 960))
    for x0, y0, x1, y1, dx, dy in patches: im.paste(im.crop((x0, y0, x1, y1)), (x0 + dx, y0 + dy))   # copy a good part over a bad one
    crisp(im.resize((342, 192), Image.LANCZOS).crop((11, 0, 331, 192))).save(os.path.join(OUT, f'room_{rid}.png'))

def main():
    os.makedirs(OUT, exist_ok=True)
    cfg, isl, face = json.load(open(os.path.join(HERE, 'sheets.json'), encoding='utf-8')), False, False
    for f in sorted(os.listdir(SRC)):
        name, ext = os.path.splitext(f); path = os.path.join(SRC, f)
        if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp'): continue
        print(f)
        if name.startswith('map_island'): island(path, int(name[10:])); isl = True
        elif name == 'map_home': home(path)
        elif name in cfg and name.startswith('towers_'): towers(path, cfg[name])
        elif name in cfg and name.startswith('faces_'): faces(path, cfg[name]); face = True
        elif name in cfg and name.startswith('props_'): towers(path, cfg[name]['cells'], cfg[name]['grid'], 8, 'prop')
        elif name in cfg and name.startswith('medals_'): towers(path, cfg[name]['cells'], cfg[name]['grid'], 10, 'medal')
        elif name.startswith('chars_player_'): chars(path, cfg['chars_player'], name[6:], cfg['char_touchups'])
        elif name in cfg and name.startswith('chars_'): chars(path, cfg[name], None, cfg['char_touchups'])
        elif name.startswith('room_') and name != 'room_patches': room(path, name[5:], cfg['room_patches'].get(name[5:], []))
        else: print('  ? no rule for this name')
    if isl: import make_game_map; make_game_map.main()
    out = lambda f: os.path.join(ROOT, 'assets', 'portraits', f[:-4] + '_96.png')      # avatar portraits are saved straight into the portrait sources
    if face or any(f.endswith('.png') and (not os.path.exists(out(f)) or os.path.getmtime(os.path.join(FACES, f)) > os.path.getmtime(out(f))) for f in os.listdir(FACES)): import make_assets; make_assets.main()

if __name__ == '__main__': main()
