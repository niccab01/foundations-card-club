"""Downloads the two kinds of art that aren't one-per-card:

    python tools/extra_art.py              the coin's Black Lotus + basic lands for every set in the game
    python tools/extra_art.py --lotus      only the Black Lotus
    python tools/extra_art.py --lands      only the basic lands
    python tools/extra_art.py --lands mir  only the basic lands of the sets you name
    python tools/extra_art.py --list       show what you already have, download nothing

Everything lands in game/art/src/ (ignored by git, like the rest of the card art; never commit it):

    coin_black_lotus.jpg             the heads side of the opening coin
    land_<set>_<name>_<number>.jpg   one file per illustration (old sets have about four per land)

Then start the game, or press F5 in it: it pixelizes them by itself the first time it needs each one. Without these files
nothing breaks: the coin keeps its drawn lotus and basic lands keep the Foundations art.
Small sets have no basic lands of their own (Visions, Urza's Legacy, Planar Chaos...), so their decks use the lands of
their block's first set: see LAND_SET in src/gfx.js.
When a new tower gets its cards, add its big set to SETS below. Uses only the Python standard library.
"""
import argparse, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.environ.get('FCC_ART_DIR') or os.path.join(ROOT, 'game', 'art', 'src')
API = os.environ.get('FCC_SCRYFALL') or 'https://api.scryfall.com'   # the tests point this at a fake server
UA = 'FoundationsCardClub/1.0 (personal fan project)'
SETS = {'fdn': 'Foundations', 'tsp': 'Time Spiral', 'mir': 'Mirage', 'usg': "Urza's Saga",
        'ice': 'Ice Age', 'tmp': 'Tempest', 'mmq': 'Mercadian Masques', 'inv': 'Invasion', 'ody': 'Odyssey', 'ons': 'Onslaught'}
BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']
MAX_EACH = 6      # illustrations per land and set; Foundations has a lot of them
last = 0.0

def get(url, accept):
    """One polite request: at most ~8 per second, waits and retries when Scryfall says it's busy."""
    global last
    for attempt in range(5):
        time.sleep(max(0, last + 0.12 - time.time())); last = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': accept}), timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if e.code != 429 and e.code < 500: raise
            time.sleep(3 if e.code == 429 else 1 + attempt)
        except urllib.error.URLError:
            if attempt == 4: raise
            time.sleep(1 + attempt)
    raise RuntimeError('Scryfall keeps refusing: ' + url)

def get_json(url):
    b = get(url, 'application/json')
    return json.loads(b) if b else None

def save(key, card):
    """Returns 'new', 'had' or 'no art'."""
    path = os.path.join(DEST, key + '.jpg')
    if os.path.exists(path): return 'had'
    uris = card.get('image_uris') or (card.get('card_faces') or [{}])[0].get('image_uris') or {}
    data = get(uris['art_crop'], 'image/*') if uris.get('art_crop') else None
    if not data or not (data[:3] == b'\xff\xd8\xff' or data[:8] == b'\x89PNG\r\n\x1a\n'): return 'no art'
    with open(path + '.part', 'wb') as f: f.write(data)
    os.replace(path + '.part', path)
    return 'new'

def lotus():
    # the original printing, so it's the painting everybody knows and not a later one
    for q in ('&set=lea', '&set=leb', ''):
        card = get_json(f'{API}/cards/named?exact={urllib.parse.quote("Black Lotus")}{q}')
        if card and card.get('name') == 'Black Lotus': break
    else: print('Black Lotus: not found'); return False
    r = save('coin_black_lotus', card)
    print(f"Black Lotus ({card.get('set_name', '?')}, art by {card.get('artist', '?')}): {({'new': 'downloaded', 'had': 'already there'}).get(r, r)}")
    return r != 'no art'

def lands(code):
    # unique=art gives one result per illustration
    url = f'{API}/cards/search?' + urllib.parse.urlencode({'q': f'e:{code} t:basic -t:snow', 'unique': 'art', 'order': 'set'})
    found = {b: [] for b in BASICS}
    while url:
        page = get_json(url)
        if not page: break
        for c in page.get('data', []):
            if c.get('name') in found and c.get('set') == code: found[c['name']].append(c)
        url = page.get('next_page') if page.get('has_more') else None
    out, bad = [], 0
    for name in BASICS:
        n = {'new': 0, 'had': 0, 'no art': 0}
        for c in found[name][:MAX_EACH]:
            num = re.sub(r'[^a-z0-9]+', '', c['collector_number'].lower())
            n[save(f'land_{code}_{name.lower()}_{num}', c)] += 1
        out.append(f"{name} {n['new'] + n['had']}" + (f" ({n['new']} new)" if n['new'] else ''))
        bad += (n['new'] + n['had']) == 0
    print(f"{SETS.get(code, code)}: " + ', '.join(out))
    return bad == 0

def show():
    files = sorted(os.listdir(DEST)) if os.path.isdir(DEST) else []
    print('Black Lotus:', 'yes' if 'coin_black_lotus.jpg' in files else 'no')
    for code, name in SETS.items():
        print(f'{name}: ' + ', '.join(f"{b} {sum(f.startswith(f'land_{code}_{b.lower()}_') for f in files)}" for b in BASICS))

def main():
    ap = argparse.ArgumentParser(description='Black Lotus and basic land art. See the top of this file.')
    ap.add_argument('--lotus', action='store_true'); ap.add_argument('--lands', nargs='*', metavar='SET'); ap.add_argument('--list', action='store_true')
    a = ap.parse_args()
    if a.list: return show()
    unknown = [s for s in a.lands or [] if s not in SETS]
    if unknown: sys.exit(f"Unknown set: {', '.join(unknown)}. Known: {', '.join(SETS)}")
    os.makedirs(DEST, exist_ok=True)
    ok, both = True, not a.lotus and a.lands is None
    try:
        if a.lotus or both: ok &= lotus()
        if a.lands is not None or both:
            for code in a.lands or SETS: ok &= lands(code)
    except (urllib.error.URLError, RuntimeError, OSError) as e:
        sys.exit(f'Stopped: {e}\nWhat was already downloaded is safe; run it again to continue.')
    print('Done. Start the game (or press F5 in it) to see them.' if ok else 'Done, but something is missing (see above). Run it again later.')

if __name__ == '__main__': main()
