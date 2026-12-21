#!/usr/bin/env python3
"""
add_art.py - embeds Scryfall card art into Foundations Card Club.html

Usage (from the folder where the game file is):
    python add_art.py "Foundations Card Club.html"

Creates "Foundations Card Club (with art).html" next to it.
The game turns the embedded art into GBC-style pixel art when it loads,
so the new file works fully offline.

- Uses only the Python standard library. If Pillow is installed
  (pip install pillow), the art is shrunk first and the file stays
  around 10-12 MB for the full pool; without Pillow the original crops are
  embedded (~30 MB, still fine for a browser).
- Downloads are cached in an "art_cache" folder, so re-running is instant.
- Follows Scryfall's API etiquette: identifying User-Agent, ~10 requests/s max.
"""
import base64, io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

UA = 'FoundationsCardClub/1.0 (personal fan project)'

def get(url, accept='*/*'):
    # retries with backoff: Scryfall answers 429 when requests come too fast
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': accept})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404 or attempt == 4: raise
            wait = 2 ** attempt
            if e.code == 429: wait = max(wait, 3)
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt == 4: raise
            wait = 2 ** attempt
        time.sleep(wait)

def shrink(jpg_bytes):
    try:
        from PIL import Image
    except ImportError:
        return jpg_bytes, 'image/jpeg'
    im = Image.open(io.BytesIO(jpg_bytes)).convert('RGB')
    w = 360
    if im.width > w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    out = io.BytesIO()
    im.save(out, 'JPEG', quality=82)
    return out.getvalue(), 'image/jpeg'

def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    src = sys.argv[1]
    html = open(src, encoding='utf-8').read()
    m = re.search(r'window\.CARD_DATA=(\{.*?\});</script>', html, re.S)
    if not m:
        sys.exit('Could not find card data in that file. Is it the game HTML?')
    html = re.sub(r'<script>window\.ART_EMBED=.*?;</script>\n?', '', html, flags=re.S)
    cards = json.loads(m.group(1))['cards']
    cache = os.path.join(os.path.dirname(os.path.abspath(src)), 'art_cache')
    os.makedirs(cache, exist_ok=True)
    embed, failed = {}, []
    names = sorted(cards)
    for i, name in enumerate(names, 1):
        num = cards[name].get('num')
        cset = cards[name].get('set')
        path = os.path.join(cache, f'{cset}_{re.sub(r"[^a-z0-9]+", "_", name.lower())}.jpg' if cset else f'fdn_{num}.jpg')
        try:
            if not os.path.exists(path):
                url = (f'https://api.scryfall.com/cards/named?exact={urllib.parse.quote(name)}&set={cset}' if cset
                       else f'https://api.scryfall.com/cards/fdn/{num}')
                info = json.loads(get(url, 'application/json'))
                if info.get('name') != name:
                    print(f'  ! lookup returned "{info.get("name")}", expected "{name}"')
                uris = info.get('image_uris') or info['card_faces'][0]['image_uris']
                time.sleep(0.15)
                data = get(uris['art_crop'])
                if not (data[:3] == b'\xff\xd8\xff' or data[:8] == b'\x89PNG\r\n\x1a\n'):
                    raise ValueError('download was not an image')
                open(path, 'wb').write(data)
                time.sleep(0.15)
            raw = open(path, 'rb').read()
            if not (raw[:3] == b'\xff\xd8\xff' or raw[:8] == b'\x89PNG\r\n\x1a\n'):
                os.remove(path)
                raise ValueError('cached file was broken and has been deleted - run again')
            data, mime = shrink(raw)
            embed[name] = f'data:{mime};base64,' + base64.b64encode(data).decode()
            print(f'[{i:3}/{len(names)}] {name}')
        except Exception as e:
            failed.append(name)
            print(f'[{i:3}/{len(names)}] {name}  FAILED: {e}')
    tag = '<script>window.ART_EMBED=' + json.dumps(embed) + ';</script>'
    html = html.replace('<script>window.CARD_DATA=', tag + '\n<script>window.CARD_DATA=', 1)
    base, ext = os.path.splitext(src)
    out = base + ' (with art)' + ext
    open(out, 'w', encoding='utf-8').write(html)
    print(f'\nDone: {len(embed)} images embedded, {len(failed)} failed.')
    if failed: print('Failed:', ', '.join(failed), '\n(Run the script again to retry; finished downloads are cached.)')
    print('Open:', out)

if __name__ == '__main__':
    main()
