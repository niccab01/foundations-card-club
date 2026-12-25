# Prompts for Google Flow (Nano Banana 3)

Attach the matching picture from `tools/flow/refs/`, set the image to **16:9**, paste the prompt. Save the result in
`tools/flow/sources/` with the same file name as the reference, then run `python tools/flow/import_flow.py` and `python build.py`.

## towers_2.png
```
Redraw these five towers and one flying ship as detailed 16-bit pixel art sprites. Keep each one in the same position, at the same size, with the same silhouette and viewing angle. Top row: a blue-grey stone academy tower with a big brass gear on top and glowing blue windows; a pale marble castle tower with battlements and a banner striped in five colors; a sandstone market tower whose top widens like an upside-down mountain, carrying three small houses with red, yellow and blue roofs. Bottom row: a desert tower with a turquoise dome and a golden finial; an old wooden tower overgrown by a huge leafy tree crown with two small glowing eyes in it; a small wooden sailing ship with short feathered wings and a white sail. Dark outlines, light from the upper left. Flat pure magenta background, no ground, no shadows, no text.
```
## towers_3.png
```
Redraw these five towers and one magic portal as detailed 16-bit pixel art sprites. Keep each one in the same position, at the same size, with the same silhouette and viewing angle. Top row: a polished steel tower topped by a chrome sphere with five tiny colored suns above it; a grey metal tower topped by a white porcelain mask with two long horns, black oil dripping down; a wooden tower topped by a round tree crown, the left half sunny green with a golden sun, the right half night blue with a crescent moon. Bottom row: a pale stone tower with five floating gems above it in an arch, colored cream, blue, dark purple, red and green; a tall violet brick tower with a clock face and a pointed purple roof; an upright oval portal of swirling dark blue and violet energy with a white center. Dark outlines, light from the upper left. Flat pure magenta background, no ground, no shadows, no text.
```
## map_island2.png
```
Repaint this map as a detailed 16-bit pixel art overworld, seen from above. Keep the coastline, the position and the size of every region exactly as in the reference. Top left, silver and orange: polished metal plains with rust streaks and copper trees. Left, black and green: corrupted metal swamp with pools of dark oil. Top center, grey: bare rocky hills. Center, grey grid: one enormous dense city of stone rooftops and narrow streets. Top right, green with pink: hills with blossoming cherry trees. Right, bright green: sunny meadows. Far right, purple: the same meadows at night, under dark twisted trees. Bottom left, teal and grey: wild jungle with broken stone ruins. Bottom center, five wedges meeting at one point: green jungle, cream wheat fields, blue-grey tidal flats, dark dead land, red volcanic rock. Blue: open sea with small waves and a lighter turquoise shallow rim. No towers, no roads, no text, no border.
```
## map_home.png
```
Repaint this small island as a detailed 16-bit pixel art overworld scene, same view. Keep the coastline and every object exactly where it is and at the same size: the white castle in the center with its tall golden-roofed spire and five smaller towers with yellow, blue, purple, red and green roofs, the closed gate at the bottom, the wooden pier leading right from the spire to a small flying sailing ship, the snowy mountains along the north, the groups of round trees. Green grass with small flowers, a sandy beach rim, blue sea with small waves and a lighter turquoise shallow rim. No characters, no roads, no text, no border.
```
## Already done: map_island1, towers_1, room_ice_hall
Rooms: `python tools/flow/make_refs.py <room id>` (for example `mir_hall`) draws the reference. Prompt used for `ice_hall`:
```
Redraw this game room as detailed 16-bit pixel art, same top-down RPG view. Keep every object, wall, door, carpet and staircase exactly where it is and at the same size. <what the room is made of>. Leave the yellow sign blank. No characters, no text.
```
