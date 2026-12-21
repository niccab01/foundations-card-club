# Foundations Card Club

A personal-use fan game: Magic: The Gathering played like the Pokémon Trading Card Game for the Game Boy Color.
Not for distribution: the game shows real card art, which is downloaded locally and never committed here.

## Layout

| Folder | What's in it |
|---|---|
| `src/` | Game code: rules engine, card scripts, AI, graphics, UI, rooms. `shell.html` is the page template. |
| `data/` | Card data (`carddata.json`), Forge card scripts and theme decks used to generate it. |
| `tools/` | `add_art.py` (card art), `forge_sets.py` (Forge sets → card data), `portraits/` (portrait converter and Forge prompts). |
| `test/` | Unit tests, duel simulations and screenshot scripts. |
| `spritecook/` | Portrait mockup tools and the official portrait design sheet. |
| `dist/` | Build output. Ignored by git. |

## Commands

Build the game (one HTML file, about 1 MB, no art):

```
python build.py
```

Output: `dist/Foundations Card Club.html`. Open it in Chrome.

Add card art (run from the folder that holds the built HTML):

```
python tools/add_art.py
```

Tests (need Node.js):

```
node test/unit_fdn.js      # Foundations card unit tests
node test/unit_tsp.js      # Time Spiral card unit tests
node test/sim3.js          # 20 AI-vs-AI duels
node test/sim_new.js       # Planar Chaos / Urza's Saga duels
node test/sim_pool.js plc  # booster-pool duels (plc or usg)
```

The screenshot scripts in `test/*.py` use Playwright and paths from Claude's workspace; they aren't meant to run on Windows yet.

## Git routine

Two people work on this repo: Nicolás on his PC and Claude in its workspace. Rule: pull before you start, push when you finish.

```
git pull                       # before starting
git add -A
git commit -m "what changed"
git push                       # when done
```

If a pull reports a conflict, don't force anything: open the file, keep the right version, then `git add` it and `git commit`.

Never commit card art (`*.jpg`), generated portraits, or build output. `.gitignore` already blocks them; don't use `git add -f` on them.

## Decisions log

- Portrait design reference: `spritecook/official/design sheet - gpt-image-2 medium.png`.
- Portrait recipe (96 px masters, 64 px duel icons centered per face, 32 colors): `tools/portraits/RECIPE.md`.
- Forge settings for portraits: WAI-illustrious-SDXL + Fire Emblem GBA Portrait Style LoRA, img2img from the official crops at LoRA 0.8 / denoise 0.5; old NPC portraits at denoise 0.8. Prompts: `tools/portraits/forge/Forge prompts.txt`.
- Card art style (2026-12-21): 10 colors + strong ordered dither:
  `pixelizeV2(img, w, h, { focus:false, colors:10, dither:40, edgeQ:0.9, sat:1.15 })`.
  Replaces Detailed (18 colors, no dither). To be pre-rendered for the Electron build.

## Planned: Electron executable

- Package with Electron as a folder with `Foundations Card Club.exe` (no installer).
- Card art pre-rendered by `add_art.py` into `game/art/`, loaded only when needed; no IndexedDB cache.
- Remove the startup placeholder loop.
- Saves as JSON in `%APPDATA%\Foundations Card Club\`.
- `build.py` writes code to `game/resources/app/`; F5 reloads the game without rebuilding the exe.
