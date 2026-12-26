"""Cuts small terrain samples out of the finished Island 2 painting: a style example for Flow that has no map layout to copy."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
src = Image.open(os.path.join(HERE, 'sources', 'map_island2.png')).convert('RGB'); assert src.size == (1344, 756), src.size
W, H = 130, 90   # pasted at the painting's own scale, so pixel and tree sizes carry over
SPOTS = [(610, 95), (925, 335), (885, 35), (395, 632)]   # rock, round trees, grassy hills on the coast, palms
GAP = 60; out = Image.new('RGB', (640, 360), (128, 128, 128))
x0, y0 = (640 - 2 * W - GAP) // 2, (360 - 2 * H - GAP) // 2
for i, (x, y) in enumerate(SPOTS): out.paste(src.crop((x, y, x + W, y + H)), (x0 + i % 2 * (W + GAP), y0 + i // 2 * (H + GAP)))
out.save(os.path.join(HERE, 'refs', 'style_samples.png')); print(out.size)

# the finished white avatar laid back on the pose sheet, square by square: the model for the other avatars
im = Image.open(os.path.join(HERE, '..', '..', 'assets', 'flow', 'char_player_white.png')).convert('RGBA'); out = Image.new('RGB', (1920, 1080), (255, 0, 255)); Z = 24
for i, n in enumerate((0, 2, 4, 1, 3, 5)):
    p = im.crop((n * 20, 0, n * 20 + 20, 20)).resize((20 * Z, 20 * Z), Image.NEAREST); out.paste(p, (i % 3 * 640 + 128 - 2 * Z, i // 3 * 540 + 78 - 2 * Z), p)
out.save(os.path.join(HERE, 'refs', 'chars_player_model.png'))
