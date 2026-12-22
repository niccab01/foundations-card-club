"""Card art importer: fills game/art/src/ with each card's art crop, so the game only has to pixelize it.

    python tools/import_art.py                          import from the usual places (below), then download what's missing

Usual places, checked automatically (both inside the workshop folder, both ignored by git):
    art_cache/                                  the cache folder made by the old add_art.py
    Foundations Card Club (with art).html       an old build with embedded art (any "* (with art).html")

Other sources:
    python tools/import_art.py --from "<folder>"        copy an old art_cache folder (from add_art.py)
    python tools/import_art.py --from "<file>.html"     extract the art embedded in an old "(with art)" HTML
    python tools/import_art.py --from ... --no-download import only, don't download the rest

Several --from are allowed. Existing files in game/art/src/ are never overwritten.
After importing, start the game: it bakes the new art on the "Preparing card art" screen.
Uses only the Python standard library.
"""
import base64, json, os, re, shutil, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(ROOT, 'game', 'art', 'src')
UA = 'FoundationsCardClub/1.0 (personal fan project)'

def art_key(name, card):  # same rule as artKey() in src/gfx.js
    return f"{card['set']}_{re.sub(r'[^a-z0-9]+', '_', name.lower())}" if card.get('set') else f"fdn_{card['num']}"

def is_image(b):
    return b[:3] == b'\xff\xd8\xff' or b[:8] == b'\x89PNG\r\n\x1a\n'

def load_cards():
    # only cards the game can use: carddata also lists whole sets whose cards aren't implemented yet.
    # A card counts if it is a plain keyword card ('simple'), a basic, or is named in one of the src/cards*.js files.
    with open(os.path.join(ROOT, 'data', 'carddata.json'), encoding='utf-8') as f:
        cards = json.load(f)['cards']
    src = ''
    for fn in os.listdir(os.path.join(ROOT, 'src')):
        if fn.startswith('cards') and fn.endswith('.js'):
            with open(os.path.join(ROOT, 'src', fn), encoding='utf-8') as f: src += f.read()
    def used(n, c):
        if not c.get('set') or c.get('simple') or 'Basic' in c.get('super', []): return True
        return f"'{n}'" in src or f"'{n.replace(chr(39), chr(92) + chr(39))}'" in src or f'"{n}"' in src or f'\n    {n}:' in src
    return {n: c for n, c in cards.items() if used(n, c)}

def save(key, data):
    path = os.path.join(DEST, key + '.jpg')
    if os.path.exists(path) or not is_image(data): return False
    with open(path + '.part', 'wb') as f: f.write(data)
    os.replace(path + '.part', path)
    return True

def import_folder(folder, cards):
    wanted = {art_key(n, c) for n, c in cards.items()}
    n = 0
    for f in os.listdir(folder):
        key, ext = os.path.splitext(f)
        if ext.lower() not in ('.jpg', '.jpeg', '.png') or key not in wanted: continue
        with open(os.path.join(folder, f), 'rb') as fh:
            if save(key, fh.read()): n += 1
    return n

def import_html(path, cards):
    with open(path, encoding='utf-8') as f: html = f.read()
    m = re.search(r'<script>window\.ART_EMBED=(\{.*?\});</script>', html, re.S)
    if not m: sys.exit(f'No embedded art found in {path}. Is it the "(with art)" file?')
    n = 0
    for name, uri in json.loads(m.group(1)).items():
        if name not in cards or ',' not in uri: continue
        if save(art_key(name, cards[name]), base64.b64decode(uri.split(',', 1)[1])): n += 1
    return n

def get(url, accept):
    for attempt in range(5):  # Scryfall answers 429 when requests come too fast
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': accept})
            with urllib.request.urlopen(req, timeout=30) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404 or attempt == 4: raise
            wait = max(2 ** attempt, 3 if e.code == 429 else 0)
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt == 4: raise
            wait = 2 ** attempt
        time.sleep(wait)

def lookup_urls(name, c):
    """Scryfall lookups to try, most precise first (same order as electron/main.js)."""
    q = urllib.parse.quote(name)
    urls = []
    if c.get('set') and c.get('num') is not None: urls.append(f"https://api.scryfall.com/cards/{c['set']}/{c['num']}")
    if c.get('set'): urls.append(f"https://api.scryfall.com/cards/named?exact={q}&set={c['set']}")
    else: urls.append(f"https://api.scryfall.com/cards/fdn/{c['num']}")
    urls.append(f"https://api.scryfall.com/cards/named?exact={q}")  # any printing, as a last resort
    return urls

def same_card(info, name):
    names = [info.get('name', '')] + [f.get('name', '') for f in info.get('card_faces', [])]
    return name.lower() in (n.lower() for n in names)

def lookup(name, c):
    last = None
    for url in lookup_urls(name, c):
        try:
            info = json.loads(get(url, 'application/json'))
            time.sleep(0.12)
            if same_card(info, name): return info
            last = ValueError(f'{url} returned "{info.get("name")}"')
        except urllib.error.HTTPError as e:
            if e.code != 404: raise
            last = e; time.sleep(0.12)
    raise last

def download_missing(cards):
    missing = [n for n, c in sorted(cards.items()) if not os.path.exists(os.path.join(DEST, art_key(n, c) + '.jpg'))]
    failed = []
    for i, name in enumerate(missing, 1):
        c = cards[name]
        try:
            info = lookup(name, c)
            uris = info.get('image_uris') or info['card_faces'][0]['image_uris']
            time.sleep(0.12)
            data = get(uris['art_crop'], 'image/*')
            if not save(art_key(name, c), data): raise ValueError('download was not an image')
            time.sleep(0.12)
            print(f'[{i:3}/{len(missing)}] {name}')
        except Exception as e:
            failed.append(name); print(f'[{i:3}/{len(missing)}] {name}  FAILED: {e}')
    return len(missing) - len(failed), failed

def main():
    args = sys.argv[1:]
    sources = [args[i + 1] for i, a in enumerate(args) if a == '--from' and i + 1 < len(args)]
    # the usual places inside the workshop folder
    default_cache = os.path.join(ROOT, 'art_cache')
    if os.path.isdir(default_cache): sources.append(default_cache)
    sources += [os.path.join(ROOT, f) for f in sorted(os.listdir(ROOT)) if f.lower().endswith('(with art).html')]
    if '-h' in args or '--help' in args: print(__doc__); return
    cards = load_cards()
    os.makedirs(DEST, exist_ok=True)
    for src in sources:
        if os.path.isdir(src): n = import_folder(src, cards)
        elif src.lower().endswith(('.html', '.htm')): n = import_html(src, cards)
        else: sys.exit(f'Not a folder or an .html file: {src}')
        print(f'imported {n} images from {src}')
    if '--no-download' not in args:
        got, failed = download_missing(cards)
        print(f'downloaded {got}' + (f', {len(failed)} failed (run again to retry): ' + ', '.join(failed) if failed else ''))
    have = sum(1 for n, c in cards.items() if os.path.exists(os.path.join(DEST, art_key(n, c) + '.jpg')))
    print(f'\n{have} of {len(cards)} cards have art in {DEST}. Start the game to pixelize the new ones.')

if __name__ == '__main__':
    main()
