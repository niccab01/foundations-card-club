"""Turns portrait sources into game assets.

    python tools/portraits/make_assets.py

Reads   tools/portraits/sources/<id>.png   (square crops, any size; 384 px is plenty)
        tools/portraits/faces.json         (face centre of each portrait, 0..1, for the duel window)
Writes  assets/portraits/<id>_96.png       (master: face-off, dialogs, win/loss)
        assets/portraits/<id>_64.png       (duel icon)
        assets/portraits/portraits.json    (34x34 window position inside each 64 px icon)

Mood variants: name the source <id>_<mood>.png (moods: happy, sad). They reuse the face centre of <id>.
Ids: player_white/blue/black/red/green for the player; NPC names in lower case with "_" for spaces
(celeste, marin, nox, sir_roland ...).
"""
import json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from convert import build

ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(HERE, 'sources')
OUT = os.path.join(ROOT, 'assets', 'portraits')

def main():
    faces = json.load(open(os.path.join(HERE, 'faces.json'), encoding='utf-8'))
    os.makedirs(OUT, exist_ok=True)
    index = {}
    for f in sorted(os.listdir(SRC)):
        if not f.endswith('.png'): continue
        pid = f[:-4]
        base = pid.rsplit('_', 1)[0] if pid.rsplit('_', 1)[-1] in ('happy', 'sad') else pid
        img = Image.open(os.path.join(SRC, f)).convert('RGB')
        s = min(img.size); img = img.crop(((img.width - s) // 2, 0, (img.width - s) // 2 + s, s))
        master, icon, win = build(img, tuple(faces.get(base, (0.5, 0.45))))
        master.save(os.path.join(OUT, f'{pid}_96.png'))
        icon.save(os.path.join(OUT, f'{pid}_64.png'))
        index[pid] = {'window': list(win)}
        print(f'{pid}: window {win}')
    json.dump(index, open(os.path.join(OUT, 'portraits.json'), 'w', encoding='utf-8'), indent=1)

if __name__ == '__main__':
    main()
