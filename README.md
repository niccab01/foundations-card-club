# Foundations Card Club

A personal-use fan game: Magic: The Gathering played like the Pokémon Trading Card Game for the Game Boy Color.
Not for distribution: the game shows real card art, which is downloaded locally and never committed here.

## Layout

| Folder | What's in it |
|---|---|
| `src/` | Game code: rules engine, card scripts, AI, graphics, UI, rooms. `shell.html` is the page template, `platform.js` talks to the exe. |
| `electron/` | The exe's shell: `main.js` (window, saves, art files, downloads) and `preload.js` (the bridge the game uses). |
| `data/` | Card data (`carddata.json`), Forge card scripts and theme decks used to generate it. |
| `assets/portraits/` | Portraits the game uses: 96 px masters and 64 px duel icons. |
| `assets/maps/` | Overworld island maps (640x400) and their tower spots, made by `tools/maps/make_game_map.py`. |
| `tools/` | `package.py` (makes the exe folder), `import_art.py` (card art importer), `forge_sets.py` (Forge sets → card data), `portraits/` (portrait pipeline and Forge prompts). |
| `test/` | Unit tests, duel simulations and screenshot scripts. |
| `game/` | The playable game (made by `package.py`). Ignored by git. |

## Commands

**First time** (downloads Electron once, about 110 MB, and makes `game/`):

```
python tools/package.py
```

Then run `game/Foundations Card Club.exe`. On first launch it downloads each card's art from Scryfall and pixelizes it
into `game/art/` (a few minutes, once). Press B to skip; the rest loads as you play.
**Card art importer** (optional; fills `game/art/src/` before or instead of the in-game download).
Put either or both of these inside the workshop folder (git ignores them):

- `art_cache/`: the cache folder made by the old `add_art.py`
- `Foundations Card Club (with art).html`: an old build with the art embedded

Then run:

```
python tools/import_art.py
```

It imports from those two automatically, then downloads whatever is still missing. Other locations: `--from "<folder or .html>"`.
Imports never overwrite existing files; add `--no-download` to only import. Then start the game: it pixelizes the new art.

**After changing code or data:**

```
python build.py
```

That rewrites `game/resources/app/`. Press **F5** in the game to reload. No need to repackage.

**Controls:** arrows = D-pad, Z/Space = A, X/Backspace = B, Enter = START, Shift/C = SELECT, Q = L, W = R.
L/R page through long lists; in a duel's main menu L opens FIELD and R opens the LOG; in FIELD they jump between your side and your opponent's.

**Keys in the exe:** F11 or Alt+Enter = fullscreen (remembered), F5 = reload, F12 = developer tools.

**Urza's tower 2F and 3F (2026-12-23):** the tower is complete. 2F URZA'S LEGACY (GRUNT, VEX, LUMEN, TEMPO: Crusher,
Phyrexian Assault, Radiant's Revenge, Time Drain) and 3F URZA'S DESTINY (SHADE, KITE, ALINA, THORNE: Assassin, Battle Surge,
Enchanter, Fiendish Nature). Lists from Forge's precons, checked against mtg.wtf: Forge files Battle Surge and Fiendish
Nature under Legacy (fixed in `tools/forge_block.py`, SET_FIX) and its Crusher has 2 Cradle Guard / 1 Disenchant where the
official list has 1 / 2 (corrected in carddata). 106 new cards in src/cards_ulg.js. New rules: lands that become
creatures until end of turn (Treetop Village...), "assign damage as though unblocked" (Lone Wolf), damage redirected to
the controller (Treacherous Link), skip the next draw (Fatigue), "doesn't untap next untap step" (Exhaustion), creature-
type cost reduction (Urza's Incubator). 
**Former gaps, closed 2026-12-24** (`node test/unit_gaps.js`): a real "becomes tapped" event (`Game.tap`, Goblin Medics);
players can "become the target" (Rayne, who also asks before each draw); spells that cost more to cast at a spell on the stack
(Kaervek's Torch); discarding as a special action (Circling Vultures); Vision Charm changes any land type, and a changed land
loses its own abilities and mana (CR 305.7).
AI fixes on the way: helpful auras were only cast with two Forests in play (now only Blanchwood Armor cares), sorcery
drains (Soul Feast) were never cast, Arc Lightning crashed the AI when splitting damage onto a player.

**Island 1 is complete (2026-12-29):** the six empty towers have their duelists. 18 floors, 72 duelists, one theme deck each, with
a hall, a library, boosters, traders and a binder per set.
- `src/blocks_people.js`: one line per duelist (deck, colors, theme, name, greeting, look). Sprite, portrait, table and lending
  counter all come from that line. Mirage and Urza duelists now have portraits of their own too.
- `src/blocks_floors.js`: per set: booster, colors, tapestries, books. `src/world_planes.js` draws 1F, `src/world_blocks.js` 2F-4F.
- Theme deck lists come from Forge's precons. Three Odyssey lists were short there and were completed from mtg.wtf. Ice Age and Alliances
  never had theme decks, on paper or online: their eight are the club's own (`tools/block_decks.py`), and the game calls them club decks.
- **Tower Leaders (4F):** the stairs open when all 12 duelists of the tower are beaten. Each leader's deck mixes the whole block and
  starts from a real Pro Tour list, changed to include the third set, which those events were too early for
  (`data/leader_sources.md`). First win: a medal, a booster of each set and 15 tokens; rematches pay one booster. The
  book in the room shows the leader's list once you've won.
- **Medals and ticket:** START > MEDALS. All eight medals give the skyship ticket to Island 2, which is now closed without it. Saves that had
  already visited the Time Spiral tower keep access (`SAVE.oldPass`). The TEST button opens Island 2 and the leaders' stairs.
- Leaders against their own tower's precons, AI on both sides: `node test/sim_leaders.js 6`.

**Card translator** (`src/forge*.js`, `src/ai_fx.js`): cards nobody wrote by hand run straight from their Forge script, which
`tools/forge_block.py` stores in `data/carddata.json` (`fs`, `fk`). It is strict: a script line it doesn't fully understand leaves the card
out of boosters, binders and downloads instead of guessing. `tools/forge_fill.py` gave the scripts to the sets imported
before it existed, which completed most of Mirage's and Urza's sets. `node tools/list_missing.js` lists what still can't be played.

**The rarer cards.** `src/forge_more.js` adds the filters, costs, triggers and rules that only a few cards use, and
`src/forge_scripts.js` rewrites single cards in terms of the common effects (`patch`, `whole`) or with a short function
(`X.js`). With them every card of the open floors can
be played except Paradox Haze. (Shaman's Trance: `playYards` in the engine, and a FOE GRAVE entry in the duel menu while it lasts.) Future Sight, whose floor
isn't open, still lacks 48. This game is never played for ante, so Amulet of Quoz isn't in the data at all
(`NEVER` in `tools/forge_block.py`). Choices worth knowing:

- A card's colors as a *source of damage* come from `G.sourceColors`, not `G.colorsOf`: Ghostly Flame changes only the first.
- "Outside the game" (the Wishes) is your collection, minus the cards in the deck you're playing. A duelist wishes from
  15 random cards of their deck's sets and colors.
- Lightning Storm asks both players for lands as it resolves, not while it waits on the stack. Fatal Lore picks its
  creatures as it resolves. Cards that say "before the first combat" only check the step.
- Duelists never play the word changers (Mind Bend, Sleight of Mind...) or Melee: they can't judge them.

**Economy** (numbers at the top of `src/club_logic.js`): the first win against a duelist pays 2 boosters of their set, a
rematch win 1. A loss pays 2 club tokens and a draw 3, only after 5 turns of your own, and at most 5 tokens between two
wins. Beating every duelist on a floor pays 10 tokens once (floors cleared before this rule are paid on the next load);
beating a duelist with a deck you built pays 2, once each. Any vending machine sells boosters of its set for 5 tokens.
Boosters open as soon as you get them, won or bought; machines only sell. Unopened ones are counted in `SAVE.packs` until each
is opened, so closing the game halfway loses nothing (the rest open in the next room). Time Spiral boosters use the Time
Spiral cards in the game (10 C, 3 U, 1 R and a timeshifted card).
The FREE PACK options only show while the skyship TEST button is on.
**Card traders:** every library and the Foundations Spire have two machines on the right wall. BLUE: 3 spares for 1 card
(79% common, 19% uncommon, 2% rare). RED: 10 spares (6 / 69 / 25), switched on when that floor is cleared. Spares are
copies beyond the 4th, from any set; the prize is from the set of that floor. What goes in doesn't change the odds. If you
already own the card rolled, it may roll again within the same rarity (25 / 50 / 62.5 / 75% with 1 / 2 / 3 / 4+ copies).
The game saves before the reveal. Modelled on the chip traders in the Battle Network disassemblies (Silenthal/bn1 and
dism-exe/bn6f).
**Binders:** START > BINDERS. One per set plus TIME SPIRAL and STARTER DECKS (cards that only come with borrowed decks), 3x3
pages, book style: page 1 alone, then pairs, the last page alone if one is left over. Only cards the game can use are
listed. CARD LIST is the old filterable collection screen.
**Flavor text:** downloaded by the exe from Scryfall in the background (about 16 requests) into `art/flavor.json`, next to the
card art. Never committed. Shown under the rules text in the card reader, card windows and binders.
**New game:** press START on the title for CONTINUE / NEW GAME / OPTIONS. NEW GAME erases the save (options kept).
**Coin flip:** each duel opens with a coin toss (you call heads: a Black Lotus; tails: the card back's five dots on copper); the winner chooses PLAY FIRST or DRAW FIRST (the AI always plays),
before opening hands and mulligans.
**Test button:** the red button right of the skyship dock door in the Foundations Spire opens the dock without beating
the five duelists (press it again to turn test mode off).
**Duel layout:** 576x300. 48px portraits, a full-height GAME LOG column right of the battlefield, bigger tiles (52x40, lands 28x38). Each side has a
creature row and a support row (lands from the left, artifacts/enchantments from the right). Auras and equipment hang
behind their host as tabs; a card exiled by Banishing Light-style cards peeks out under it (and the exile view says
which permanent holds it). The "YOU DREW" window stays until you press A.
**Picking cards:** when the choices are on the board or the stack, the arrow keys move across the cards themselves, by where
they are (`Duel.spatial` in src/ui.js); L and R step through them in order. Everything you can choose has a gold frame. The
stack shows as a row of tiles over the middle of the board. Hand, graveyard and library choices are still lists.
**Hand order:** SELECT in the hand cycles order drawn, card type, mana cost. It's remembered; only the display changes.

**Spell effects** (`src/spellfx.js`, first experiment): red, black and colorless damage flies as a bolt, +X/+X grows vines
around the creature, and a countered spell falls apart. Picked from each card's own text, so new sets get them for free.
OPTIONS > SPELL EFFECTS turns them off.
**Tower rules** (`src/towers.js`): inside a tower you can only duel with cards from its block. Your usual deck waits outside
and comes back when you leave; each tower remembers the deck you last used there. The first time you enter, the receptionist
walks up and offers the tower's precons, and the inner door stays shut until you take one. The deck desk only shows cards from
the block. Decks made inside a tower stay tied to it. Saves from before this rule wake up at the tower's entrance.
**Ground floors without duelists** (`src/world_planes.js`): the towers of island 2 (except Time Spiral) are open to visitors, with an
entrance, a hall (six tapestries), an empty dueling room and a library (six mechanics, three history books). One spec per
tower: colors, props, centrepiece, map tower, texts. To bring one to life: its cards, then its duelists in `blocks_people.js` and its
sets in `blocks_floors.js`.

**Screen size:** the window opens at the biggest whole multiple of 576x300 that fits the screen. OPTIONS > SCREEN SCALE:
SHARP (default) keeps every game pixel the same size, counted in real screen pixels so Windows display scaling (125%, 150%)
doesn't shrink the game; FILL stretches to the whole window, with slightly uneven pixels.
On a 1080p screen: duels are 576x300 at 3x, rooms 320x200 at 5x fullscreen.
Saves: `%APPDATA%\Foundations Card Club\save.json` (previous version kept as `save.json.bak`).

**Portraits:** put square crops in `tools/portraits/sources/<id>.png` (face centre in `tools/portraits/faces.json`), then:

```
python tools/portraits/make_assets.py
python build.py
```

Ids: `player_white`/`blue`/`black`/`red`/`green`, NPC names in lower case with `_` for spaces (`celeste`, `sir_roland`).
Mood variants: `<id>_happy.png`, `<id>_sad.png`. Anyone without an image uses the old code-drawn portrait.
Needs Pillow and NumPy (`pip install pillow numpy`).

**Island maps:** `tools/maps/make_layout.py` draws the island sketch (`island1_layout.png`, 1280x800) and its tower
spots. For the painted version, save the Forge result as `tools/maps/island1_art.png` (same size), then:

```
python tools/maps/make_game_map.py
python build.py
```

It uses `island1_art.png` when it exists (otherwise the sketch), shrinks it to 640x400 and writes `assets/maps/`.
Island 2 works the same way: `make_layout2.py` makes `island2_layout.png`, and Forge's version goes in `island2_art.png`.
Roads between towers are in `WORLD_ROADS` in `src/world.js`.

**Painted art from Google Flow** (`tools/flow/`): open `checklist.html` for everything still to paint, by type, with the pictures to
attach and a button that copies the prompt (`PROMPTS.md` is the same list as text; both are written by `make_prompts.py`, people are
described in `people.json`). References are in `refs/`, results go in `sources/` under the same file name, avatar portraits straight in
`tools/portraits/sources/`. `faces_*` sheets become portraits, `props_1` and `medals_1` single objects. `room_kit_duel` and
`room_kit_library` are uncolored rooms meant for the dueling rooms and libraries of all eight towers; the code that colors them is
written once those paintings exist. `python tools/flow/import_flow.py` cuts them back onto the game's grid (`assets/flow/`, and `assets/maps/` for
the islands). Anything without an image keeps its code-drawn version, so pieces can arrive in any order. Text on painted rooms
(CLOSED, DUELS, mana symbols...) is put back by the game: it notes every label the code version draws and repeats it over the
painting, unless the room has its own `signs`. Card traders are still code-drawn, because they switch on and off. Check with `python test/flow_art.py`.

**Tests** (need Node.js; the `.py` screenshot scripts use Playwright and run in Claude's workspace):

```
node test/unit_fdn.js      # Foundations card unit tests
node test/unit_tsp.js      # Time Spiral card unit tests
node test/sim3.js          # 20 AI-vs-AI duels
node test/sim_new.js       # Planar Chaos / Urza's Saga duels
node test/sim_pool.js plc  # booster-pool duels (plc or usg)
node test/unit_mir.js      # Mirage card unit tests
node test/unit_banding.js  # banding rules
node test/sim_new.js burningsky,junglejam,nightterrors,ridelikethewind   # Mirage deck duels
python test/mirage_tower.py   # Mirage tower rooms, duelists, boosters (after build.py --test)
node test/unit_vis.js      # Visions/Weatherlight card unit tests
node test/sim_new.js legionofglory,savagestompdown,unnaturalforces,wildeyedfrenzy,airforces,deadandalive,fieryfury,gatecrasher
python test/mirage_upper.py   # Mirage tower 2F/3F stairs, rooms, duelists, boosters
python test/duel_layout.py    # duel layout screenshot: tabs, held cards, log, exile view
python test/economy.py        # tokens, vending purchase, new game, dock test button
python test/coinflip.py       # opening coin flip animation and the play/draw choice
node test/unit_ulg.js      # Urza's Legacy / Destiny card unit tests
node test/unit_fx.js       # card translator
node test/unit_more.js     # the rarer cards
node test/unit_rare.js     # cards that need a special situation (counterspells, combat timing, X = mana value) and whether the AI uses them
python3 test/mana_ui.py      # extra mana (Wild Growth) on the duel screen
node test/unit_text.js     # bugs found by comparing cards with their printed text
node test/transcript.js "Card;Card"   # what a card really does, next to its printed text (EXTRA=1: threshold, morph, counterspells)
node test/check_text.js    # keywords, costs, sizes and colors of every Island 1 card against the printed text
node test/ai_sense.js      # cards the AI casts that leave it worse off
node test/smoke_fx.js 0/4  # casts and activates every translated card (quarters 0 to 3)
node test/sim_blocks.js iceage,tempest,home,leaders 2   # AI duels for whole blocks
node test/sim_leaders.js 6 # Tower Leaders against their tower's precons
python test/islands.py     # every room of Island 1
python test/medals.py      # leaders, medals, ticket, skyship gate
python test/autoplay.py    # whole duels on the real duel screen, AI on both sides
python test/electron_art.py  # the exe's downloads against a fake Scryfall (Linux build)
node test/unit_club.js     # rewards, trader odds, binders, flavor downloader
python test/club.py           # binders, traders and rewards on screen
python test/urza_upper.py     # Urza's tower 2F/3F stairs, rooms, duelists, boosters
python test/skyship.py     # dock door, skyship travel, Dominaria map, mini-map (after build.py --test)
python build.py --test     # test page for the screenshot scripts: dist/
```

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

**Adding a block's cards (2026-12-22):** `python tools/forge_block.py <block>` (blocks are listed in the script) reads a
Forge checkout (`FORGE=...`, default `/home/claude/forge`; a sparse checkout with the block's edition files, card scripts
and precons is enough) and adds the sets, every card of them and their theme decks to `data/carddata.json`. Cards stay
unplayable (out of boosters, no art download) unless the translator understands their script or they're implemented by hand. It also writes `data/<block>/forge_raw.json` (Forge's script lines, for writing implementations) and
`data/<block>/decks.json` (deck names and descriptions).

**Mirage tower (2026-12-22):** island 1's Mirage tower (Zhalfir) has 1F MIRAGE: four duelists (ZAHIR, NALA, KAERA, TAU)
playing the four Magic Online Mirage theme decks (2005: Burning Sky, Jungle Jam, Night Terrors, Ride Like the Wind), a hall,
a library with Mirage books and boosters. Deck lists come from Forge's precons; all four were checked card for card against
mtg.wtf's copies of the MTGO lists. New engine rules: phasing (with auras phasing along), next-upkeep delayed triggers,
coin flips, spells-only damage reduction, "can't be the target of" restrictions, black-only X costs, additional life costs.

**Mirage tower 2F and 3F (2026-12-22):** the tower is complete. 2F VISIONS (IMANI, KOFI, ZURI, GRIX: Legion of Glory,
Savage Stompdown, Unnatural Forces, Wild-Eyed Frenzy) and 3F WEATHERLIGHT (SKYE, MORDA, EMBER, ROOK: Air Forces, Dead and
Alive, Fiery Fury, Gatecrasher), each with a hall, a dueling court and a library with books and boosters. All eight MTGO
theme deck lists were checked card for card against mtg.wtf. 129 new cards (src/cards_vis.js). New engine rules:
cumulative upkeep (mana, life or -1/-1 counters, Heart of Bogardan's eruption), discard-X costs (Firestorm), sacrifice/exile
alternative costs (Fireblast, Spinning Darkness), "lethal damage from one source" (Ogre Enforcer), per-turn land type
changes, non-tapping mana (Wall of Roots), "becomes unblocked" triggers (Ophidian, Coral Fighters, Goblin Vandal), Talruum
Piper's lure, regenerate-and-steal (Debt of Loyalty). Fixed: Mirage duelists now reward Mirage boosters.

**Banding (2026-12-22), after CR 702.22:** attacking bands (one or more creatures with banding plus up to one without,
same target, asked right after attackers are declared); blocking one member blocks the whole band (702.22h); an attacker
blocked by a creature with banding has its damage divided by the defending player, among its blockers, as they like, with
no lethal-first order and no trample through (702.22j); a creature blocking a band member with banding has its damage
divided by the attacking player (702.22k); a creature removed from combat leaves its band (702.22f). The AI divides
damage to lose as little as possible (all splits tried), bands only when it helps, and blocks a band as one attacker.
Not done: "bands with other" (Legends), which no card in the game has yet. Tests: `node test/unit_banding.js`,
`python test/banding_ui.py` (the human menus).
Also fixed: the AI never cast counterspells in response (Essence Scatter, Negate and so on now get cast too).

## Design ideas (not built yet)

**Set range and early-era towers (2026-12-22)**
- Current range: from the **Ice Age block** to the **Scars of Mirrodin block**. Ice Age's block is Ice Age, Alliances
  and **Coldsnap**, which replaces Homelands as its third set (Coldsnap was made as the block's "lost" third set).
- Towers in that range: Ice Age, Mirage, Tempest, Urza, Masques, Invasion, Odyssey, Onslaught, Mirrodin, Kamigawa,
  Ravnica, Time Spiral, Lorwyn-Shadowmoor, Shards of Alara, Zendikar, Scars of Mirrodin. Core sets of the same era
  (Fourth Edition to Magic 2012) go to the citadel.
- Pre-Ice Age sets, later, in two towers:
  - Arabian Nights, Legends and Homelands;
  - Antiquities, The Dark and Fallen Empires (a block lore-wise).

**Two islands (2026-12-22)**
- Island 1, the old-frame era (Dominaria and the Weatherlight saga): Ice Age, Mirage, Tempest, Urza, Masques,
  Invasion, Odyssey, Onslaught.
- Island 2, the modern-frame era (the wider multiverse): Mirrodin, Kamigawa, Ravnica, Time Spiral,
  Lorwyn-Shadowmoor, Shards of Alara, Zendikar, Scars of Mirrodin.
- Travel between them by ship (the Weatherlight). Island art: Forge img2img from the layout sketches in
  `tools/maps/` (`make_layout.py`). Towers are separate sprites the game places at the spots in
  `island*_spots.json`, so they can show locked/unlocked states.
- Island 1's shape: the real Dominarian landmasses (Fleischer's official map) fused into one island, layout
  variant C (Otaria hangs north from Jamuraa, Mercadia sits between Rath and Zhalfir).
- **Scrolling overworld:** each island map is 640x400 game px (twice the screen; Forge works at 1280x800 and is
  halved), the camera follows the player, so towers can be 48-64 px sprites. The overworld stays at 320x200 like
  the rooms. A **mini-map** (Select or L) shows the whole island shrunk to the screen, with "you are here" and
  open/sealed towers.
- **Citadel Isle (built 2026-12-22):** the Core Set Citadel stands on a home island of its own. Beating the five
  Foundations duelists opens a door in the back wall of the Foundations Spire, up to the citadel's SKYSHIP DOCK.
  The skyship (gangplank, or ask the captain) lets you choose a destination; you board again at each island's dock.
- Built so far: Citadel Isle; **Dominaria** (island 1); **the Multiverse**
  (island 2); and **Time-Torn Dominaria**, reached only through the Time Rift on island 2:
  the island 1 map faded and cracked by time rifts (Time Spiral is Dominaria centuries later), with the Time Spiral
  tower on Zhalfir. You arrive at the Tolarian Rift (where Tolaria used to be), which leads back to island 2.
- Island 2's shape is invented (there's no official map of the multiverse): `tools/maps/make_layout2.py`. Ravnica's
  city in the middle; Mirrodin and Scars of Mirrodin side by side in the west (the same plane, before and after
  Phyrexia); Kamigawa north-east; Lorwyn-Shadowmoor east (half meadow, half twilight); Shards of Alara south (five
  wedges); Zendikar south-west; the rocky cape with the Time Rift in the north; the skyship dock on the west coast.

**World progression (2026-12-22)**
- The Foundations citadel becomes the **Core Set Citadel**, where every core set since Alpha converges.
- Foundations is the entry-level tutorial: beating the five Foundations precons opens the other wizard towers.
- Each tower beaten opens another spire of the citadel, with more core sets.
- The most broken core sets unlock last: Alpha, Beta, Unlimited and Revised (Revised still has the dual lands).

**Challenge mode, one per tower (decided 2026-12-24)**
- Beating every duelist of a tower unlocks challenge mode for that tower. Its duelists come back with improved versions of
  their own precons, upgraded with cards from the same block. (This replaces the older idea of lifting the player's deck
  restrictions; whether they stay block-only is still to be confirmed.)
- Rewards for challenge mode: to be decided.

**Avatars for clearing a tower:** in the game for Mirage, Urza and Time Spiral (`TOWER_PORTRAITS` in src/art.js), one per
tower, given when every duelist there has been beaten. The six towers added on 2026-12-29 still need theirs.

**Combat effects by creature type (later)**
- Strike effects that match the creature: sword slashes for Soldiers and Knights, claw, tusk or bite marks for Beasts, and so on.
- For now: blockers line up across from the attacker they block, and creatures lunge at each other when combat damage is dealt.

**More spell effects (later; the first three are in, see Spell effects above)**
- Bolts or fire flying from burn spells to the player or creature they hit, a growth effect for pump spells
  like Giant Growth, a fizzle for counterspells, and so on.

**Coin flip faces**
- Heads: done. `python tools/extra_art.py` downloads the Black Lotus painting; without it the coin keeps the drawn lotus
  (`lotusSprite`).
- Tails: done. The five glossy dots of the card back's pentagon on a copper face, drawn in code (`pentagonSprite`)
  with colors and layout measured from a card back; no card back image is stored.

**Sets without enough precons (open question)**
- Antiquities and other early sets have no precons at all.
- From War of the Spark on, sets have only two small planeswalker decks (WAR: Gideon, the Oathsworn and
  Jace, Arcane Strategist), and later Commander precons, which don't fit block-restricted towers.
- Options: our own theme decks built from each set's archetypes and lore (Antiquities: Urza against Mishra);
  sealed towers where the gatekeeper hands out boosters to build from instead of a precon; planeswalker decks
  topped up with custom decks.
- Sets after the end of blocks get grouped into themed towers, still deck-restricted to the group: for example a
  "Hat sets" tower (Murders at Karlov Manor, Outlaws of Thunder Junction, Aetherdrift, Duskmourn), one floor per set,
  or towers by plane or story arc.
- Invented precons for those floors: 4 two-color archetypes per set, 60 cards at old theme-deck power (mostly
  commons/uncommons, one or two rares as the face card), built from Forge's exact card data, balanced with the AI
  simulations, each with an NPC from the set's story. Only the precons' cards need implementing to open a floor.

## Card art pipeline

**Black Lotus and basic lands:** `python tools/extra_art.py` downloads the coin's Black Lotus and every basic land illustration of
Foundations, Time Spiral and the first set of each Island 1 block into `game/art/src/` (never committed). The game finds them on the next start
or F5. In duels each side's basics show their deck's set, and each copy keeps its own illustration; small sets use the lands
of their block's first set (`LAND_SET` in src/gfx.js). `--list` shows what you have. New big sets go in `SETS` in the script.

The game downloads each card's art crop from Scryfall into `game/art/src/` and bakes four sizes with its own pixelizer into
`game/art/baked/d10/` (10 colors + strong ordered dither). Changing the recipe means a new style id in `src/gfx.js`
(`ART_STYLE_ID`): the game then bakes again from the cached sources, no new downloads.
