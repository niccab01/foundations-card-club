"""Turns an island picture into the game's scrolling overworld map (640x400 game px) plus its node spots.

    python tools/maps/make_game_map.py

For each island it uses island<N>_art.png (the painting, 1280x800; tools/flow/import_flow.py writes it) when it exists, otherwise the
island<N>_layout.png sketch, and island<N>_spots.json from make_layout.py. Writes assets/maps/island<N>.png and
assets/maps/island<N>.json (spots in map pixels). build.py embeds both into the game.
"""
import json, os
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'maps')
MAP_W, MAP_H = 640, 400
COLORS = 48
# spot labels in island<N>_spots.json -> node ids used by the game
IDS = {1: {'ICE AGE (TERISIARE)': 'ice', 'URZA (TOLARIA)': 'usg', 'INVASION (BENALIA)': 'inv', 'TEMPEST (RATH)': 'tmp',
           'MASQUES (MERCADIA)': 'mmq', 'MIRAGE (ZHALFIR)': 'mir', 'ONSLAUGHT (KROSA)': 'ons', 'ODYSSEY (OTARIA)': 'ody',
           'WEATHERLIGHT DOCK': 'dock1'},
       2: None}   # island 2's spots already use the game's ids

def main():
    os.makedirs(OUT, exist_ok=True)
    for n, ids in IDS.items():
        art = os.path.join(HERE, f'island{n}_art.png')
        src = art if os.path.exists(art) else os.path.join(HERE, f'island{n}_layout.png')
        painted = src == art; im = Image.open(src).convert('RGB').resize((MAP_W, MAP_H), Image.LANCZOS if painted else Image.BOX)
        if painted: im = im.filter(ImageFilter.UnsharpMask(0.8, 70, 0)).quantize(256, method=Image.Quantize.MAXCOVERAGE, kmeans=4, dither=Image.Dither.NONE).convert('RGB')
        else: im = im.quantize(COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
        im.save(os.path.join(OUT, f'island{n}.png'))
        spots = json.load(open(os.path.join(HERE, f'island{n}_spots.json'), encoding='utf-8'))
        sx, sy = MAP_W / 320, MAP_H / 200          # spots are stored in 320x200 units
        out = {(ids[k] if ids else k): [round(x * sx), round(y * sy)] for k, (x, y) in spots.items()}
        json.dump(out, open(os.path.join(OUT, f'island{n}.json'), 'w', encoding='utf-8'), indent=1)
        print(f'island{n}: from {os.path.basename(src)} -> assets/maps/island{n}.png, island{n}.json')

if __name__ == '__main__':
    main()
