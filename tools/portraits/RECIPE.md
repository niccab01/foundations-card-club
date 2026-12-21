# Portrait recipe (locked 2026-12-19)

Source designs: GPT-Image-2 medium (SpriteCook), official sheet in `spritecook/official/`.

| Output | Size | Used in |
|---|---|---|
| Master | 96×96 native pixels | Pre-duel face-off, dialogs, win/loss screen |
| Icon | 64×64 native pixels, shown through a 34×34 window | Duel status boxes |

## Palette: 32 colors per portrait, split by role
- 14 general (clothes, hair, background), face pixels weighted ×4
- 10 face: face-box pixels the general colors represent worst
- 1 lips/blush: reddest lower-face tone (Lab a*) relative to the skin
- 1 eye highlight: brightest face pixels
- 6 accents: colorful pixels still badly represented (glows, gems, sparkles)
- No dithering. Area-average (box) downscale before quantizing.

## Duel icon centering
Each portrait has its own face center in `faces.json` (relative x, y on the 64 px icon).
The 34×34 window is centered there and clamped to the image. New characters need an entry;
check with `preview_icons.py` (writes `icon_centering.png`).

## Known gaps
- Eye catchlights (tiny white highlights) are lost at any palette size; add by hand in the touch-up pass.

## Files
- `convert.py`: `quantize()` and `build(src, face_center)`, which returns master, icon and window origin
- `faces.json`: per-portrait face centers
- `out/`: converted 96 and 64 px PNGs for the 8 official designs

## Forge generation (locked 2026-12-19)
- Checkpoint: WAI-illustrious-SDXL; LoRA: Fire Emblem GBA Portrait Style [Illustrious] (FEGBA-PortraitsV2-illus_Fp)
- img2img from the official GPT-Image-2 medium crop, upscaled to 896x1024
- LoRA 0.8, denoise 0.5 (0.55 drifted: red eyes, hair specks, split face lighting)
- Prompt keeps: brown hair, brown eyes, fire magic, flame floating above open palm
- Negative keeps: long hair, torch, stick, outline, border, frame, child, chibi, red eyes
- Expressions: inpaint face only on the img2img result, denoise 0.5-0.6
