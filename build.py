"""Builds the game.

    python build.py          -> game/resources/app/   (what the exe runs; then press F5 in the game)
    python build.py --test   -> dist/Foundations Card Club.html   (test page for the automated checks)

The exe itself is made once by tools/package.py; this script only refreshes the game code.
"""
import base64, json, os, shutil, sys

# Always read and write UTF-8: on Windows, Python's default is cp1252,
# which can't decode characters used in the card data and source files.
ROOT = os.path.dirname(os.path.abspath(__file__))

def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()

def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)

FILES = ['platform', 'engine', 'cards', 'cards_tsp', 'cards_fdn2', 'cards_fdn3', 'cards_plc', 'cards_usg2', 'cards_usg', 'cards_mir', 'cards_vis', 'cards_ulg',
         'cards_block', 'FORGE', 'auto', 'ai', 'ai_fx', 'gfx', 'art', 'art_tower', 'art_tower2', 'blocks_floors', 'collection', 'club_logic', 'spellfx', 'ui', 'world', 'world2', 'world_mir', 'world_urza', 'blocks_people', 'world_planes', 'world_blocks', 'ui_decks', 'towers', 'club']

def page():
    parts = ['<script>window.CARD_DATA=' + read('data/carddata.json') + ';</script>']
    pj = os.path.join(ROOT, 'assets', 'portraits', 'portraits.json')
    if os.path.exists(pj):
        parts.append('<script>window.PORTRAITS_PNG=' + read('assets/portraits/portraits.json') + ';</script>')
    maps = {}   # overworld maps made by tools/maps/make_game_map.py, embedded as data URLs
    for n in range(1, 10):
        png = os.path.join(ROOT, 'assets', 'maps', f'island{n}.png')
        if os.path.exists(png):
            with open(png, 'rb') as f: data = base64.b64encode(f.read()).decode('ascii')
            maps[f'island{n}'] = {'png': 'data:image/png;base64,' + data, 'spots': json.loads(read(f'assets/maps/island{n}.json'))}
    parts.append('<script>window.MAPS=' + json.dumps(maps) + ';</script>')
    flow = {}   # towers, rooms and small maps painted in Google Flow (tools/flow/import_flow.py)
    fd = os.path.join(ROOT, 'assets', 'flow')
    for f in sorted(os.listdir(fd)) if os.path.isdir(fd) else []:
        if f.endswith('.png'):
            with open(os.path.join(fd, f), 'rb') as h: flow[f[:-4]] = 'data:image/png;base64,' + base64.b64encode(h.read()).decode('ascii')
    parts.append('<script>window.FLOW_ART=' + json.dumps(flow) + ';</script>')
    for f in FILES:
        if f == 'FORGE':   # the card translator: four files in one private scope
            parts.append('<script>\nwindow.FX = (function(){' + '\n'.join(read(f'src/{x}.js') for x in ['forge', 'forge_fx', 'forge_chain', 'forge_card', 'forge_more', 'forge_scripts']) + '\nreturn FX; })(); if (window.CARD_DATA) FX.init(IMPL, window.CARD_DATA);\n</script>')
            continue
        parts.append('<script>\n' + read(f'src/{f}.js') + '\n</script>')
    return read('src/shell.html').replace('<!--SCRIPTS-->', '\n'.join(parts))

def build_app(app_dir):
    html = page()
    write(os.path.join(app_dir, 'index.html'), html)
    for f in ['main.js', 'preload.js', 'flavor.js', 'package.json']:
        shutil.copyfile(os.path.join(ROOT, 'electron', f), os.path.join(app_dir, f))
    src = os.path.join(ROOT, 'assets', 'portraits')
    dst = os.path.join(app_dir, 'portraits')
    if os.path.isdir(dst): shutil.rmtree(dst)
    if os.path.isdir(src): shutil.copytree(src, dst)
    print('built', app_dir, f'({len(html) // 1024} KB)')

if __name__ == '__main__':
    if '--test' in sys.argv:
        out = os.path.join(ROOT, 'dist', 'Foundations Card Club.html')
        html = page()
        write(out, html)
        src = os.path.join(ROOT, 'assets', 'portraits')
        dst = os.path.join(ROOT, 'dist', 'portraits')
        if os.path.isdir(dst): shutil.rmtree(dst)
        if os.path.isdir(src): shutil.copytree(src, dst)
        print('built', out, f'({len(html) // 1024} KB)')
    else:
        build_app(os.path.join(ROOT, 'game', 'resources', 'app'))
