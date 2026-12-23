"""Adds a block's sets, cards and theme decks to data/carddata.json from a Forge checkout.

    python tools/forge_block.py mirage

Needs the Forge repo with the block's edition files, card scripts and precons (a sparse checkout is fine):
FORGE=/home/claude/forge by default. Cards already in carddata keep their entry (and their original set);
each set's card list still names every card printed in it, for boosters. Also writes data/<block>/forge_raw.json,
the Forge script lines of every card in the block (reference for writing the implementations).
"""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
from forge2data import parse_cost, SUPERS, CTYPES

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FORGE = os.environ.get('FORGE', '/home/claude/forge') + '/forge-gui/res'
BLOCKS = {
    # code: (edition file, set name in the game)
    'mirage': {'mir': ('Mirage', 'MIRAGE'), 'vis': ('Visions', 'VISIONS'), 'wth': ('Weatherlight', 'WEATHERLIGHT')},
    'urza': {'ulg': ("Urza's Legacy", "URZA'S LEGACY"), 'uds': ("Urza's Destiny", "URZA'S DESTINY")},
}
# deck -> set where Forge's precon file has the wrong Set= line (checked against mtg.wtf's set pages)
SET_FIX = {'battlesurge': 'UDS', 'fiendishnature': 'UDS'}
SIMPLE_KW = {'flying', 'trample', 'haste', 'first strike', 'double strike', 'defender', 'vigilance', 'reach', 'shroud', 'fear',
             'shadow', 'flanking', 'banding', 'deathtouch', 'lifelink', 'hexproof', 'indestructible', 'menace'}

def fname(n):
    n = unicodedata.normalize('NFKD', n).encode('ascii', 'ignore').decode().lower().replace("'", '').replace(',', '')
    n = re.sub(r'[^a-z0-9]+', '_', n).strip('_')
    return os.path.join(FORGE, 'cardsfolder', n[0], n + '.txt')

def edition(file):
    t = open(os.path.join(FORGE, 'editions', file + '.txt'), encoding='utf-8').read()
    out = []
    for line in re.split(r'\n\[', t.split('[cards]')[1])[0].splitlines():
        m = re.match(r'\s*(\S+)\s+(\S+)\s+(.+?)(\s+@.*)?$', line)
        if m: out.append((int(re.sub(r'\D', '', m.group(1)) or 0), m.group(2), m.group(3).strip()))
    return out

def script(path):
    d, raw = {'K': []}, []
    for line in open(path, encoding='utf-8').read().split('\nALTERNATE\n')[0].splitlines():
        if ':' not in line: continue
        k, v = line.split(':', 1)
        if k in ('Name', 'ManaCost', 'Types', 'PT', 'Oracle', 'Loyalty') and k not in d: d[k] = v
        elif k == 'K': d['K'].append(v); raw.append(line)
        elif k in ('A', 'T', 'S', 'R', 'SVar'): raw.append(line)
    return d, raw

def entry(d, num, rar, code):
    types = d.get('Types', '').split()
    e = {'name': d['Name'], 'cost': parse_cost(d.get('ManaCost', '')), 'super': [t for t in types if t in SUPERS],
         'types': [t for t in types if t in CTYPES], 'sub': [t for t in types if t not in SUPERS and t not in CTYPES],
         'oracle': d.get('Oracle', '').replace('\\n', '\n'), 'num': num, 'rarity': rar if rar in 'CURML' else 'S', 'set': code}
    if e['cost'] is None: del e['cost']
    if 'PT' in d:
        p, t = d['PT'].split('/')
        e['p'] = int(p) if p.lstrip('-').isdigit() else p; e['t'] = int(t) if t.lstrip('-').isdigit() else t
    if d['K']: e['fk'] = d['K']
    o = re.sub(r'\([^)]*\)', '', e['oracle']).strip()
    if 'Land' in e['types']:
        m = re.fullmatch(r'(?:\S.* enters tapped\.\n)?\{T\}: Add \{([WUBRGC])\}\.', o)
        if m: e['mana'] = m.group(1)
        if re.search(r'enters tapped', o) and m: e['etbTapped'] = True
        if m: e['simple'] = True
    elif 'Creature' in e['types']:
        words = [w.strip().lower() for w in re.split(r'[,\n]', o) if w.strip()]
        if all(w in SIMPLE_KW or re.fullmatch(r'protection from (white|blue|black|red|green)', w) for w in words): e['simple'] = True
    return e

def decks(codes):
    out = {}
    for f in sorted(os.listdir(os.path.join(FORGE, 'quest', 'precons'))):
        t = open(os.path.join(FORGE, 'quest', 'precons', f), encoding='utf-8', errors='ignore').read()
        m = re.search(r'^Set=(\w+)', t, re.M)
        if not m or m.group(1).lower() not in codes: continue
        name = re.search(r'^Name=(.+)$', t, re.M).group(1).strip()
        main = re.split(r'\n\[', t.split('[Main]')[-1] if '[Main]' in t else t.split('[main]')[-1])[0]
        cards = {}
        for line in main.splitlines():
            mm = re.match(r'\s*(\d+)\s+([^|\n]+)', line)
            if mm: n = mm.group(2).strip(); cards[n] = cards.get(n, 0) + int(mm.group(1))
        desc = re.search(r'^Description=(.+)$', t, re.M)
        key = re.sub(r'[^a-z0-9]', '', name.lower())
        if key in SET_FIX: m = re.match(r'(.*)', SET_FIX[key])
        out[key] = {'name': name, 'set': m.group(1).lower(), 'desc': desc.group(1).strip() if desc else '',
                    'cards': [[c, n] for n, c in cards.items()]}
    return out

def main():
    block = sys.argv[1]
    sets = BLOCKS[block]
    path = os.path.join(ROOT, 'data', 'carddata.json')
    data = json.load(open(path, encoding='utf-8'))
    raw, added = {}, 0
    for code, (file, title) in sets.items():
        names = []
        for num, rar, n in edition(file):
            if n in names: continue
            names.append(n)
            d, lines = script(fname(n))
            raw[n] = lines
            if n not in data['cards']: data['cards'][n] = entry(d, num, rar, code); added += 1
        data['sets'][code] = {'name': title, 'cards': names}
    dk = decks(set(sets))
    missing = sorted({n for d in dk.values() for _, n in d['cards'] if n not in data['cards']})
    if missing: print('deck cards with no data:', missing)
    for key, d in dk.items(): data['decks'][key] = d['cards']
    meta = {k: {kk: v for kk, v in d.items() if kk != 'cards'} for k, d in dk.items()}
    os.makedirs(os.path.join(ROOT, 'data', block), exist_ok=True)
    json.dump(raw, open(os.path.join(ROOT, 'data', block, 'forge_raw.json'), 'w', encoding='utf-8'), indent=0)
    json.dump(meta, open(os.path.join(ROOT, 'data', block, 'decks.json'), 'w', encoding='utf-8'), indent=1)
    json.dump(data, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{block}: {added} new cards, {len(raw)} in the block, {len(dk)} decks: {", ".join(sorted(dk))}')

if __name__ == '__main__':
    main()
