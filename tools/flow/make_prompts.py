"""Writes PROMPTS.md and checklist.html: every picture still to paint, by type, with its prompt and the files to attach.

    python tools/flow/make_prompts.py

checklist.html ticks a picture off by itself as soon as its result is in the sources folder (reload the page).
People are described in people.json (used by their sprite and their portrait); the first batch's prompts are in prompts_first_batch.md.
"""
import html, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
rd = lambda f: open(os.path.join(HERE, f), encoding='utf-8').read()
CFG, WHO = json.loads(rd('sheets.json')), json.loads(rd('people.json'))
OLD = {m[1]: m[2] for m in re.finditer(r'^## (\S+)\.png.*?\n```\n(.*?)\n```', rd('prompts_first_batch.md'), re.S | re.M)}

# ---------- rooms ----------
TOWERS = {   # id: tower, what it is built of, the object in its corners, (floor: carpet and mood, centrepiece) x3, view from the top floor
    'ice': ('Ice Age Tower', 'cold blue-grey stone walls with frost and icicles, pale snowy flagstone floor', 'clusters of tall blue ice crystals', [
        ('ice', 'ice blue carpets with white trim, snow in the corners', 'a cluster of tall blue ice spikes'),
        ('all', 'dark green carpets with cream trim; the frost is thawing, with moss and small puddles', 'an old brown steam engine with two chimneys and a glowing orange furnace'),
        ('csp', 'dark navy carpets with white trim, thick fresh snow and deep blue shadows', 'a big block of dark blue ice with a large shadowy shape with two pale eyes frozen inside')], 'northern lights over snowy mountains at night'),
    'mir': ('Mirage Tower', 'warm sandstone walls, sandy yellow flagstone floor with a little drifted sand', 'potted palms with green leaves and clay amphoras with turquoise bands', [
        ('mir', 'turquoise carpets with golden trim', 'a low bronze brazier without fire'),
        ('vis', 'royal purple carpets with golden trim, purple stone walls', 'a low bronze brazier without fire'),
        ('wth', 'deep blue carpets with golden trim, grey-blue stone walls', 'a low bronze brazier without fire')], 'a desert with dunes and a small city at sunset'),
    'tmp': ('Tempest Tower', 'dark violet-black stone walls with glowing orange seams, grey-mauve flagstone floor with thin cracks', 'dark jagged spires of rock with small glowing orange cracks', [
        ('tmp', 'dark red carpets with orange trim', 'a model of a black spiky fortress standing in a small pool of glowing lava'),
        ('sth', 'dark plum carpets with orange trim, an ominous mood', 'a black spiky throne with a red seat'),
        ('exo', 'deep blue carpets with pale gold trim', 'a round stone portal on a base, showing blue sky and green hills')], 'a red stormy sky with black rock spires and lightning'),
    'usg': ("Urza's Tower", 'blue-grey academy stone walls, clean pale stone floor', 'brass gear stands and small glowing golden crystals on brass feet', [
        ('usg', 'royal blue carpets with golden trim', 'a small empty stone plinth'),
        ('ulg', 'royal blue carpets with golden trim, cream stone floor', 'a low bronze brazier without fire'),
        ('uds', 'forest green carpets with golden trim, dark green-grey stone walls', 'a low bronze brazier without fire')], 'a deep green forest'),
    'mmq': ('Mercadian Tower', 'tan market-hall stone walls, cream flagstone floor', 'wooden stands hung with four colorful carnival masks', [
        ('mmq', 'crimson carpets with golden trim', 'a model of a city with colorful roofs on the flat top of an upside-down mountain'),
        ('nem', 'dark wine red carpets with beige trim, browner walls', 'a big globe on a wooden stand, its left half dark red-brown land, its right half blue sea and green land'),
        ('pcy', 'burnt orange carpets with yellow trim', 'a big bonfire in a round stone bowl')], 'the crowded roofs of a sunny city under a blue sky'),
    'inv': ('Invasion Tower', 'light grey castle stone walls, off-white flagstone floor', 'stands with two upright spears and a round shield striped in five colors (cream, blue, black, red, green)', [
        ('inv', 'royal blue carpets with golden trim', 'a round stone table with five colored gems and a small red flag'),
        ('pls', 'green carpets with orange trim, slightly greenish stone', 'two model landscapes that overlap: a flat green island and a dark rock with spikes'),
        ('apc', 'dark red carpets with cream trim, reddish-grey stone', 'a golden pedestal with one large glowing cream-colored diamond, a small red gem and a small blue gem')], 'a harbor with a wooden flying ship and flags in five colors'),
    'ody': ('Odyssey Tower', 'terracotta brick walls, sandy orange flagstone floor', 'wooden blocks with two crossed swords tied with a red cloth', [
        ('ody', 'brick red carpets with golden trim', 'a perfect silver sphere, shining, on a wooden pedestal'),
        ('tor', 'dark violet carpets with lilac trim, a gloomy mood', 'a big black iron-bound chest with violet light coming out of it'),
        ('jud', 'olive gold carpets with white trim, bright warm light', 'large golden scales on a stone base')], 'a torch-lit fighting arena with a crowd, seen from above at night'),
    'ons': ('Onslaught Tower', 'mossy green-grey stone walls with a few roots, pale olive flagstone floor', 'smooth grey stone figures without a face, on small plinths', [
        ('ons', 'forest green carpets with golden trim', 'three smooth egg-shaped stone figures without faces, one tall and two small'),
        ('lgn', 'brown carpets with cream trim', 'a glass tank of turquoise liquid with a small brown snake-like creature with a blade-shaped head inside'),
        ('scg', 'bright red carpets with golden trim, browner stone, a few scorch marks', 'a huge dragon skull with long dark horns')], 'a forest with a huge round beast with two glowing eyes behind the trees'),
}
KEEP = 'Redraw this game room as detailed 16-bit pixel art, same top-down RPG view. Keep every object, wall, door, carpet and table exactly where it is and at the same size, and add no new furniture. '
END = ' Rich but calm colors, soft light from the upper left, thin dark outlines. No characters, no text, no letters, no symbols on the signs.'
SIGNS = ' The colored plate beside the stairs and the small dark plates above the side doors stay blank.'
ALL_FLOORS = {f[0]: (t, i, f) for t, T in TOWERS.items() for i, f in enumerate(T[3])}
def tower_room(rid):
    f, kind = rid.split('_'); t = f if kind == 'top' else ALL_FLOORS[f][0]; name, stone, prop, floors, view = TOWERS[t]; i = 0 if kind in ('top', 'entrance') else ALL_FLOORS[f][1]; _, mood, mid = floors[i]
    if kind == 'entrance':
        extra = ' Two small bronze braziers without fire.' if t == 'mir' else ' Two silver robot statues, one at the left wall and one at the right. Two small empty stone plinths beside the carpet.' if t == 'usg' else ''
        return KEEP + f'The entrance of a magic tower: {stone}. {mood[0].upper() + mood[1:]}: one long carpet leads from the bottom to the wooden double doors in the back wall. A purple reception desk with papers and a small golden bell, a notice board on two legs, two wooden benches, arched windows with soft light, two cloth banners on the back wall. In the corners: {prop if t != "usg" else "small glowing golden crystals on brass feet"}.{extra}' + END
    if kind == 'top':
        mood = 'dark green carpets with golden trim, sage green stone floor and dark green stone walls' if t == 'usg' else mood
        prop = 'small trees with copper trunks and blue-green leaves' if t == 'usg' else 'potted palms with green leaves' if t == 'mir' else prop
        return KEEP + f"The champion's room at the very top of a magic tower, richer and more solemn than a normal room: {stone}. {mood[0].upper() + mood[1:]}. In the middle a raised stone dais with steps and a carpet, on it a golden-edged dueling table with cards and a chair behind it. Behind the dais a wide window in three parts with a view of {view}. Cloth banners and barred windows on the back wall. Thin concentric circles inlaid in the floor around the dais. On the left a small pedestal with an empty velvet cushion, on the right a small pedestal with an open book. {prop[0].upper() + prop[1:]}. A staircase going down at the bottom of the carpet." + END
    side = 'At the bottom a doormat in the color of the carpet.' if i == 0 else 'At the bottom a staircase going down.'
    more = ' Left of the carpet a white stone angel statue, on the right a dark metal vat with glowing green liquid.' if f == 'usg' else ''
    prop = 'brass gear stands' if f == 'usg' else prop
    fix = ' The second image is an older painting of the same room: copy its look, its colors, its ice and its snow exactly, but take the layout from the first image. The black and yellow barrier is gone: the stairs are open and a blue carpet runs down from them.' if f == 'ice' else ''
    return KEEP + f'The great hall of a magic tower: {stone}. {mood[0].upper() + mood[1:]}. Wide open stone stairs in the middle of the back wall with a carpet running down from them, six small framed pictures and two colorful leaded windows on the back wall. In the center of the room, inside thin concentric circles inlaid in the floor: {mid}. {prop[0].upper() + prop[1:]}.{more} A door in the left wall and one in the right wall, each with a narrow carpet. {side}' + fix + SIGNS + END

ROOMS = {
    'kit_duel': ('Dueling room, uncolored', 'One painting for the 24 dueling rooms of Island 1: the game colors the cloth and adds each tower\'s own objects.',
        KEEP + 'A dueling room in a card club, painted without colors on purpose, because it gets colored later: a warm honey-brown herringbone parquet floor and dark brown wooden chairs, and everything else in clean neutral white and light grey. White stone back wall with a thin white trim, two arched windows with white glass, four dueling tables covered in light grey cloth with cards on them and a wooden chair behind each, a light grey counter at the back with four plain white boxes, a narrow light grey carpet leading to a light grey door on the right. Shading on the cloth, the carpet and the wall stays soft and grey, with no tint.' + END),
    'kit_library': ('Library, uncolored', 'One painting for the 24 libraries of Island 1, colored by the game in the same way.',
        KEEP + 'A library in a card club, painted without colors on purpose, because it gets colored later: a warm honey-brown herringbone parquet floor, dark brown wooden bookshelves full of colorful books, a green chalkboard with a few plain chalk lines between the shelves, three brown reading tables with an open book and a candle, a small green desk with playing cards, a wooden cabinet with small drawers on the left wall, a brass candelabra. Everything else in clean neutral white and light grey: the stone wall, one arched window with white glass, the wide light grey carpet with white trim, the light grey door on the left, the light grey vending machine on the right wall. Shading on them stays soft and grey, with no tint.' + END),
    'tsp_entrance': ('Time Spiral Tower, entrance', '', KEEP + 'The entrance of a tower where time has gone wrong: violet brick walls, polished lilac stone floor. A long crimson carpet with golden trim leads from the bottom to wooden double doors. White marble pillars, two tall hourglass statues, two golden clock faces inlaid in the floor, red, violet and green banners, arched violet windows with soft beams of light, a purple reception desk with papers and a golden bell, a notice board on two legs, two wooden benches, two potted ferns.' + END),
    'tsp_hall': ('Time Spiral Tower, 1F hall', '', KEEP + 'The great hall of a tower where time has gone wrong: violet brick walls, polished lilac stone floor, deep violet carpets with golden trim. Wide open stairs in the middle of the back wall, six small framed pictures and two shelves of colorful books on the back wall. In the center a low stone plinth inside swirling dotted golden circles inlaid in the floor. Four low bronze braziers without fire. A green door in the left wall, a brown door in the right wall.' + SIGNS + END),
    'tsp_duel': ('Time Spiral Tower, 1F dueling room', '', KEEP + 'A dueling room in a tower where time has gone wrong: dark violet wall with a row of white clocks, two grandfather clocks in the corners, violet tiled floor. Four dueling tables with violet cloth and cards, a dark chair behind each, a violet counter at the back with four colored boxes, crimson carpets with golden trim, a violet door on the right, two potted ferns.' + END),
    'tsp_library': ('Time Spiral Tower, 1F library', '', KEEP + 'A cozy library in a magic tower: warm brown herringbone parquet, dark wooden shelves full of colorful books, a green chalkboard with a few plain chalk lines, a wide dark green carpet with golden trim, reading tables with an open book and a candle, a glass case with a pink flower on a pedestal, a blue globe on a stand, a green glass jar with a small brown creature in it, a workbench with brass gears, a small desk with playing cards, a wooden cabinet with small drawers, a brass candelabra, a potted fern, a violet vending machine on the right wall.' + END),
    'plc_hall': ('Time Spiral Tower, 2F hall', 'The barrier stays: 3F, Future Sight, does not exist yet.', KEEP + 'A hall in a parallel world where all colors are swapped: dark teal stone walls, sea green tiled floor, magenta carpets with golden trim, windows of glittering blue and pink crystal. Stairs at the back closed off with a black and yellow barrier with two orange lamps and a blank yellow sign. In the center a low teal plinth with a pink top, inside a spiral of tiny dots of light. Two standing mirrors with golden frames, a green stone ape statue on the left, a hedge cut like a sheep on the right. A teal door on the left, a magenta door on the right, stairs going down at the bottom.' + END),
    'plc_duel': ('Time Spiral Tower, 2F dueling room', '', KEEP + 'A dueling room in a parallel world where all colors are swapped: dark teal wall with four windows of glittering blue and pink crystal, sea green tiled floor. Four dueling tables with teal cloth and cards, a dark magenta chair behind each, a teal counter at the back with four colored boxes, magenta carpets with golden trim, an oval rug in turquoise, pink and cream in the middle, two standing mirrors with golden frames, a hedge cut like a sheep, a green stone ape statue, a teal door on the right.' + END),
    'plc_library': ('Time Spiral Tower, 2F library', '', KEEP + 'A library in a parallel world where all colors are swapped: blue-grey herringbone parquet, dark wooden shelves full of colorful books, a green chalkboard with a few plain chalk lines, a wide magenta carpet with golden trim, reading tables with an open book and a candle, a standing mirror with a golden frame, a low teal plinth with a pink top, a green stone ape statue, a hedge cut like a sheep, a small desk with playing cards, a wooden cabinet with small drawers, a brass candelabra, a potted fern, a teal vending machine on the right wall, a window of glittering crystal.' + END),
}
ROOMS['room1'] = ('Foundations Spire', 'The first room everybody sees.', OLD['room_room1']); ROOMS['citadel_dock'] = ('Skyship dock', '', OLD['room_citadel_dock'])
for t, T in TOWERS.items(): ROOMS[t + '_entrance'] = (f'{T[0]}, entrance', '', tower_room(t + '_entrance'))
for t, T in TOWERS.items():
    for i, f in enumerate(T[3]): ROOMS[f[0] + '_hall'] = (f'{T[0]}, {i + 1}F hall', 'Repaint: the old painting still has the barrier, and those stairs are open now.' if f[0] == 'ice' else '', tower_room(f[0] + '_hall'))
for t, T in TOWERS.items(): ROOMS[t + '_top'] = (f"{T[0]}, 4F leader's room", '', tower_room(t + '_top'))
def room_ids(): return list(ROOMS)

# ---------- people ----------
SIX = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']
def listed(sheet): c = [x.split('/')[0] for x in CFG[sheet]['cells']]; n = CFG[sheet]['grid'][0]; j = lambda l: '; '.join(WHO[w] for w in l); return f'Top row, left to right: {j(c[:n])}. Bottom row, left to right: {j(c[n:])}.'
SPRITE = OLD['chars_mirage'][OLD['chars_mirage'].index(' Use exactly the same big square pixels'):]
def sprites(sheet): n = len(CFG[sheet]['cells']); return f'Redraw these {"twelve" if n == 12 else "eight"} characters as detailed 16-bit pixel art RPG sprites, all standing and seen from the front. The words decide hair, headgear and clothes; the image gives the places, the size and the colors. {listed(sheet)}{SPRITE}'
def faces(sheet): return ('The first image is a layout sheet with eight character portraits in a grid of four columns and two rows. The second image shows the art style: three finished portraits. '
    'Repaint the eight portraits of the first image in exactly that style. The words below decide hair, headgear and clothes; the first image gives the places, the colors and the skin tones (its smooth round tops are hair, not caps). Detailed pixel art portraits like those in a classic Japanese fantasy strategy game, visible square pixels, dark outlines, rich shading on hair and cloth, expressive eyes. '
    'Eight different people, each with their own face shape, eyes, nose, age and expression, not eight versions of one face. Do not draw the three people of the second image. Each one shows head and shoulders, facing the viewer, the head in the same place and at the same size as in the first image, nothing important cut off at the top, one plain flat background color per portrait, the main background color of the first image. '
    f'{listed(sheet)} Keep the eight squares exactly where they are, at the same size, with the plain grey gaps between them. No text, no frames, no borders.')
BOY = 'Use the boy in the attached portrait: same person, same face, same age, same brown eyes, same confident little smile, same pixel art style, same framing (head and shoulders, facing the viewer, centered). Change only his costume and the background. '
BOYEND = ' It is clearly a boy in a costume. His face must stay fully visible. No text, no border. Square image.'
AVATARS = {   # id: (what it is for, prompt, note)
    'urza': ('Urza\'s Tower: ARTIFICER', re.search(r'Avatar portrait.*?```\n(.*?)\n```', rd('prompts_first_batch.md'), re.S)[1], 'Replaces the current one, which looks like an old man.'),
    'iceage': ('Ice Age Tower: SNOW SCOUT', BOY + 'He is dressed up as a snow scout: a thick white and grey fur hood over his brown hair, wooden snow goggles with narrow slits pushed up on his forehead, a dark blue quilted coat with white fur trim and a silver snowflake clasp, a small lantern with a pale blue flame in one hand. A few snowflakes in the air. Plain pale ice blue background.' + BOYEND, ''),
    'tempest': ('Tempest Tower: HONORARY SLIVER', BOY + 'He is dressed up as a strange insect-like monster: a homemade hood of dark red and brown leather plates shaped like a long pointed beak-like crest that rises over his forehead, his brown fringe visible underneath, a brown segmented armor vest with bone-colored spikes on the shoulders, one glove with a single long toy claw raised in greeting. Plain dark red background.' + BOYEND, ''),
    'masques': ('Mercadian Tower: MASKED REBEL', BOY + 'He is dressed up as a rebel from a masked carnival: a white and gold carnival mask pushed up on top of his head, a crimson hooded cloak with golden trim, a teal scarf around his neck, a small round golden pin on the chest. Plain warm golden background.' + BOYEND, ''),
    'invasion': ('Invasion Tower: COALITION KNIGHT', BOY + 'He is dressed up as a knight: slightly too big silver plate armor with golden edges, a royal blue cape, an open helmet tucked under one arm, a small round shield striped in five colors (cream, blue, black, red, green) in the other hand. Plain royal blue background.' + BOYEND, ''),
    'odyssey': ('Odyssey Tower: PIT FIGHTER', BOY + 'He is dressed up as an arena fighter: a red headband over his brown hair, one stripe of dust on the cheek, a leather shoulder guard with brass studs over a sand-colored tunic, wrapped hands, and in one hand a perfect shining silver sphere the size of an apple. Plain burnt orange background.' + BOYEND, ''),
    'onslaught': ('Onslaught Tower: GOBLIN IN DISGUISE', BOY + 'He is dressed up as a goblin: a homemade green cloth hood with two big pointed goblin ears, his brown fringe visible underneath, a paper goblin nose hanging loose on a string around his neck, a patched brown leather vest with a bone necklace, a small wooden toy club over the shoulder. Plain forest green background.' + BOYEND, ''),
}
WALK = OLD['chars_player_model']
OBJ = ' Dark outlines, light from the upper left. Flat pure magenta background, no ground, no shadows, no text.'
PORT = '../portraits/sources/'

# ---------- the list: (type, intro, [(result file, title, attachments, prompt, format, note)]) ----------
R = lambda i, extra=(): (f'sources/room_{i}.png', ROOMS[i][0], [f'refs/room_{i}.png', *extra], ROOMS[i][2], '16:9', ROOMS[i][1])
def group(pred): return [R(i, ['refs/room_ice_hall_old.png'] if i == 'ice_hall' else ()) for i in ROOMS if pred(i)]
WALKERS = [('red', 'RED WIZARD', ''), ('green', 'GREEN WIZARD', ''), ('mirage', 'DESERT MAGE', ''), ('timespiral', 'RIFT WANDERER', '')] + [(a, AVATARS[a][0].split(': ')[1], 'Needs its portrait first.') for a in AVATARS]
CHARS = [('chars_club', 'Foundations Spire: six people, front and side', ['refs/portraits_club.png'], OLD['chars_club']), ('chars_greeters', 'Gatekeeper and Warden, all six poses', [], OLD['chars_greeters']), ('chars_leaders', 'The eight Tower Leaders', [], None), ('chars_mirage', 'Mirage Tower duelists', [], None), ('chars_urza', "Urza's Tower duelists", [], None)] \
    + [('chars_' + t, TOWERS[t][0] + ' duelists', [], None) for t in ('ice', 'tmp', 'mmq', 'inv', 'ody', 'ons')] + [('chars_timespiral', 'Time Spiral Tower duelists and staff', [PORT + 'sir_roland.png'], OLD['chars_timespiral'])]
FACES = [('leaders', 'The eight Tower Leaders'), ('club', 'Blaze, Fern and the Time Spiral duelists'), ('staff', 'Rix and the club staff')] + [(f'{a}_{i}', f'{b}, {i} of 3') for a, b in (('mir_usg', "Mirage and Urza's duelists"), ('ice_tmp', 'Ice Age and Tempest duelists'), ('mmq_inv', 'Masques and Invasion duelists'), ('ody_ons', 'Odyssey and Onslaught duelists')) for i in (1, 2, 3)]
LIST = [
    ('player', 'Player', 'How you look, on the map and in duels. Portraits are square (1:1).',
        [(PORT + f'player_{a}.png', 'Portrait, ' + t, [PORT + 'player_red.png'], p, '1:1', n) for a, (t, p, n) in AVATARS.items()] +
        [(f'sources/chars_player_{a}.png', f'Walking sprite, {t}', ['refs/chars_player_model.png', PORT + f'player_{a}.png'], WALK, '16:9', n) for a, t, n in WALKERS]),
    ('faces', 'Duelist portraits', 'Eight faces per sheet, shown in dialogs and duels. Attach the sheet first and the style sample second.',
        [(f'sources/faces_{k}.png', t, [f'refs/faces_{k}.png', 'refs/portraits_style.png'], faces('faces_' + k), '16:9', '') for k, t in FACES]),
    ('chars', 'Character sprites', 'The little people standing in the rooms.',
        [(f'sources/{k}.png', t, [f'refs/{k}.png', *x], p or sprites(k), '16:9', '') for k, t, x, p in CHARS]),
    ('rooms_home', 'Rooms: shared and home', 'Two uncolored rooms cover 48 dueling rooms and libraries.', group(lambda i: i in ('room1', 'citadel_dock', 'kit_duel', 'kit_library'))),
    ('rooms_hall', 'Rooms: tower halls', 'The big room of each floor, with its centrepiece.', group(lambda i: i.endswith('_hall') and i[:3] not in ('tsp', 'plc'))),
    ('rooms_top', "Rooms: leaders' rooms", 'The top floors.', group(lambda i: i.endswith('_top'))),
    ('rooms_entrance', 'Rooms: tower entrances', '', group(lambda i: i.endswith('_entrance') and i[:3] != 'tsp')),
    ('rooms_tsp', 'Rooms: Time Spiral Tower', 'Its rooms have their own layout, so each needs its own painting.', group(lambda i: i[:3] in ('tsp', 'plc'))),
    ('objects', 'Objects', '', [
        ('sources/props_1.png', 'Room objects for the uncolored rooms', ['refs/props_1.png'], 'Redraw these twelve objects as detailed 16-bit pixel art sprites for a top-down RPG. Keep each one in the same position, at the same size, with the same silhouette. Top row, left to right: a cluster of tall blue ice crystals; a dark jagged spire of rock with small glowing orange cracks; a wooden stand with four carnival masks in yellow, red, teal and cream; a stand with two upright spears and a round shield striped in cream, blue, black, red and green; a wooden block with two crossed swords tied with a red cloth; a smooth grey stone figure without a face on a small plinth. Bottom row, left to right: a potted palm with green leaves; a clay amphora with a turquoise band; a low bronze brazier without fire; a brass stand with three gears; a glowing golden crystal on a small brass foot; a small tree with a copper trunk and blue-green leaves.' + OBJ, '16:9', ''),
        ('sources/medals_1.png', 'The eight Island 1 medals', ['refs/medals_1.png'], 'Redraw these eight medals as detailed 16-bit pixel art icons. Keep each one in the same position, at the same size, with the same silhouette: a cloth ribbon in two shades above a round medal with a scalloped metal rim and a shiny enamel center. Top row, left to right: a silver medal, blue enamel with a white snowflake; a gold medal, turquoise enamel with a small golden sun with rays; a gold medal, dark red enamel with an orange lightning bolt; a gold medal, green enamel with a leafy tree. Bottom row, left to right: a gold medal, crimson enamel with a white carnival mask; a silver medal, blue enamel with five upright stripes in cream, blue, black, red and green; a silver medal, brown enamel with a shining silver sphere; a gold medal, green enamel with three golden claw marks.' + OBJ, '16:9', ''),
    ]),
]

CSS = '''body{font:16px/1.5 system-ui,sans-serif;margin:0;background:#16181d;color:#e9e7e0}main{max-width:1100px;margin:auto;padding:24px}h1{font-size:28px;margin:0 0 8px}h2{margin:40px 0 4px;font-size:22px}p{margin:4px 0 12px}
nav{position:sticky;top:0;background:#16181df2;padding:10px 0;display:flex;flex-wrap:wrap;gap:6px;z-index:2}nav a,button{font:inherit;font-size:14px;color:inherit;background:#2a2e38;border:1px solid #444a58;border-radius:6px;padding:6px 10px;text-decoration:none;cursor:pointer}button:hover,nav a:hover{background:#39404f}
.i{border:1px solid #363b47;border-radius:8px;padding:14px;margin:12px 0;display:grid;grid-template-columns:300px 1fr;gap:16px;background:#1d2027}.i.done{border-color:#3f8f5a}.i.done .t::after{content:" done";color:#6fd08f}.i img{max-width:100%;display:block;margin-bottom:6px;image-rendering:auto;background:#333}
.t{font-weight:600}.f{font-family:ui-monospace,Consolas,monospace;font-size:13px;overflow-wrap:anywhere}.n{color:#e8c46a}details{margin-top:8px}pre{white-space:pre-wrap;font-size:13px;background:#12141a;padding:10px;border-radius:6px}.hide .done{display:none}@media(max-width:700px){.i{grid-template-columns:1fr}}'''
JS = '''const upd=()=>{let a=0,b=0;document.querySelectorAll('section').forEach(s=>{const i=s.querySelectorAll('.i').length,d=s.querySelectorAll('.done').length;a+=i;b+=d;document.querySelector('nav a[href="#'+s.id+'"] b').textContent=d+'/'+i});document.getElementById('tot').textContent=b+' of '+a+' done'};
document.querySelectorAll('.i').forEach(e=>{const f=e.dataset.out;if(e.dataset.redo){try{if(localStorage[f])e.classList.add('done')}catch(_){}return}['.png','.webp'].forEach(x=>{const m=new Image();m.onload=()=>{e.classList.add('done');upd()};m.src=f.replace('.png',x)})});upd();
document.addEventListener('click',async v=>{const m=v.target.closest('button[data-m]');if(m){const e=m.closest('.i'),d=e.classList.toggle('done');try{d?localStorage[e.dataset.out]=1:localStorage.removeItem(e.dataset.out)}catch(_){}upd()}const k=v.target.closest('button[data-c]');if(!k)return;const t=document.getElementById(k.dataset.c).textContent;try{await navigator.clipboard.writeText(t)}catch(_){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}const o=k.textContent;k.textContent='Copied';setTimeout(()=>k.textContent=o,1200)});'''

def main():
    md = ['# Prompts for Google Flow (Nano Banana 3)', '', 'Written by `make_prompts.py`; `checklist.html` is the same list with pictures and copy buttons.', '',
          'Attach the pictures in the order given, set the format, paste the prompt, and save the result as a PNG under the name in the heading. Then `python tools/flow/import_flow.py` and `python build.py`. The prompts of what is already painted are in `prompts_first_batch.md`.', '']
    e, nav, body, n = html.escape, [], [], 0
    for key, title, intro, items in LIST:
        nav.append(f'<a href="#{key}">{e(title)} <b></b></a>'); body.append(f'<section id="{key}"><h2>{e(title)}</h2><p>{e(intro)}</p>'); md += [f'# {title}', *([intro] if intro else []), '']
        for out, t, att, prompt, fmt, note in items:
            n += 1; f = os.path.basename(out); where = 'tools/portraits/sources/' if out.startswith('../') else 'tools/flow/sources/'; redo = 'Replaces' in note
            md += [f'## {f}', f'{t}. {note}'.strip(), f'Attach: {", then ".join("`" + a.replace(PORT, "tools/portraits/sources/") + "`" for a in att)}. Format {fmt}. Save in `{where}`.', '```', prompt, '```', '']
            pics = ''.join(f'<img loading="lazy" src="{e(a)}" alt=""><div class="f">{k + 1}. {e(a.replace(PORT, "portraits/sources/"))}</div>' for k, a in enumerate(att))
            body.append(f'<div class="i" data-out="{e(out)}"{" data-redo=1" if redo else ""}><div>{pics}</div><div><div class="t">{e(t)}</div>' + (f'<p class="n">{e(note)}</p>' if note else '') +
                f'<p>Format {fmt}. Save as <span class="f">{where}{f}</span></p><button data-c="p{n}">Copy prompt</button> <button data-c="f{n}">Copy file name</button>{" <button data-m>Mark done</button>" if redo else ""}<span id="f{n}" hidden>{f}</span><details><summary>Read the prompt</summary><pre id="p{n}">{e(prompt)}</pre></details></div></div>')
        body.append('</section>')
    open(os.path.join(HERE, 'PROMPTS.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(md))
    open(os.path.join(HERE, 'checklist.html'), 'w', encoding='utf-8', newline='\n').write(f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Foundations Card Club: pictures to paint</title><style>{CSS}</style><main><h1>Pictures to paint</h1><p><span id="tot"></span>. Attach the pictures on the left in that order, set the format, paste the prompt, and save the result as a PNG under the given name. Reload this page to tick it off.</p><nav>{"".join(nav)}<button onclick="document.body.classList.toggle(\'hide\')">Hide done</button></nav>{"".join(body)}</main><script>{JS}</script></html>')
    need = sorted({a for *_, items in LIST for _, _, att, *_ in items for a in att if not os.path.exists(os.path.join(HERE, a))})
    print(n, 'pictures;', {t: len(i) for _, t, _, i in LIST}); print('not there yet:', need)
if __name__ == '__main__': main()
