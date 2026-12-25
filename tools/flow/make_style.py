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
