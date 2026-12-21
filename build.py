import os, sys

# Always read and write UTF-8: on Windows, Python's default is cp1252,
# which can't decode characters used in the card data and source files.
ROOT = os.path.dirname(os.path.abspath(__file__))

def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()

FILES = ['engine', 'cards', 'cards_tsp', 'cards_fdn2', 'cards_fdn3', 'cards_plc', 'cards_usg2', 'cards_usg',
         'auto', 'ai', 'gfx', 'art', 'art_tower', 'art_tower2', 'collection', 'ui', 'world', 'world2', 'ui_decks']

parts = ['<script>window.CARD_DATA=' + read('data/carddata.json') + ';</script>']
for f in FILES:
    parts.append('<script>\n' + read(f'src/{f}.js') + '\n</script>')
html = read('src/shell.html').replace('<!--SCRIPTS-->', '\n'.join(parts))

out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'Foundations Card Club.html')
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
with open(out, 'w', encoding='utf-8', newline='\n') as f:
    f.write(html)
print(out, len(html))
