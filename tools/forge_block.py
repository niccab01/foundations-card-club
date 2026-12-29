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
    'iceage': {'ice': ('Ice Age', 'ICE AGE'), 'all': ('Alliances', 'ALLIANCES'), 'csp': ('Coldsnap', 'COLDSNAP')},
    'tempest': {'tmp': ('Tempest', 'TEMPEST'), 'sth': ('Stronghold', 'STRONGHOLD'), 'exo': ('Exodus', 'EXODUS')},
    'masques': {'mmq': ('Mercadian Masques', 'MERCADIAN MASQUES'), 'nem': ('Nemesis', 'NEMESIS'), 'pcy': ('Prophecy', 'PROPHECY')},
    'invasion': {'inv': ('Invasion', 'INVASION'), 'pls': ('Planeshift', 'PLANESHIFT'), 'apc': ('Apocalypse', 'APOCALYPSE')},
    'odyssey': {'ody': ('Odyssey', 'ODYSSEY'), 'tor': ('Torment', 'TORMENT'), 'jud': ('Judgment', 'JUDGMENT')},
    'onslaught': {'ons': ('Onslaught', 'ONSLAUGHT'), 'lgn': ('Legions', 'LEGIONS'), 'scg': ('Scourge', 'SCOURGE')},
    'future': {'fut': ('Future Sight', 'FUTURE SIGHT')},
    'urza': {'ulg': ("Urza's Legacy", "URZA'S LEGACY"), 'uds': ("Urza's Destiny", "URZA'S DESTINY")},
}
# deck -> set where Forge's precon file has the wrong Set= line (checked against mtg.wtf's set pages)
SET_FIX = {'battlesurge': 'UDS', 'fiendishnature': 'UDS'}
HOME = {'future': 'tsp'}
FORGE_CODE = {'nms': 'nem'}   # set codes Forge's precons spell differently
SKIP_SVAR = re.compile(r'^SVar:(AI\w*|NeedsTo\w*|NonStacking\w*|PlayMain1|BuffedBy|SacMe|Has\w*Effect|EndOfTurnLeavePlay|RemAIDeck|MustBeBlocked|MustAttack|NonCombatPriority|AntiBuffedBy|EnchantMe|EquipMe|UntapMe|BlockMe|DiscardMe|SVarsToKeep|Picture):')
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
    parts = re.split(r'\n+ALTERNATE\n+', open(path, encoding='utf-8').read())
    d, raw = half(parts[0])
    if len(parts) > 1 and 'AlternateMode:Split' in parts[0]: d['split'] = [(d, raw), half(parts[1])]
    return d, raw

def half(text):
    d, raw = {'K': []}, []
    for line in text.splitlines():
        if ':' not in line: continue
        k, v = line.split(':', 1)
        if k in ('Name', 'ManaCost', 'Types', 'PT', 'Oracle', 'Loyalty', 'Colors') and k not in d: d[k] = v
        elif k == 'K': d['K'].append(v); raw.append(line)
        elif k in ('A', 'T', 'S', 'R', 'SVar'): raw.append(line)
    return d, raw

def entry(d, num, rar, code, raw=()):
    e = entry1(d, num, rar, code, raw)
    if 'split' in d:   # split cards: one entry, two halves
        hs = [entry1(x, num, rar, code, l) for x, l in d['split']]
        e['name'] = ' // '.join(h['name'] for h in hs); e['split'] = hs
        e['oracle'] = '\n//\n'.join(f"{h['name']}: {h['oracle']}" for h in hs)
        for h in hs:
            for k in ('num', 'rarity', 'set'): del h[k]
        e.pop('fs', None)
    return e

def entry1(d, num, rar, code, raw=()):
    types = d.get('Types', '').split()
    e = {'name': d['Name'], 'cost': parse_cost(d.get('ManaCost', '')), 'super': [t for t in types if t in SUPERS],
         'types': [t for t in types if t in CTYPES], 'sub': [t for t in types if t not in SUPERS and t not in CTYPES],
         'oracle': d.get('Oracle', '').replace('\\n', '\n'), 'num': num, 'rarity': rar if rar in 'CURML' else 'S', 'set': code}
    if e['cost'] is None: del e['cost']
    if 'PT' in d:
        p, t = d['PT'].split('/')
        e['p'] = int(p) if p.lstrip('-').isdigit() else p; e['t'] = int(t) if t.lstrip('-').isdigit() else t
    if d['K']: e['fk'] = d['K']
    if 'Colors' in d: e['colors'] = [dict(white='W', blue='U', black='B', red='R', green='G')[x] for x in d['Colors'].split(',') if x != 'colorless']
    fs = [l for l in raw if not l.startswith('K:') and not SKIP_SVAR.match(l) and re.sub(r'^SVar:\w+:', '', l).strip() not in ('True', 'TRUE')]
    if fs: e['fs'] = fs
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

def token(name):
    d, raw = script(os.path.join(FORGE, 'tokenscripts', name + '.txt'))
    e = entry1(d, 0, 'T', 'tok', raw); e['name'] = re.sub(r' Token$', '', e['name'])
    for k in ('num', 'rarity', 'set', 'cost'): e.pop(k, None)
    return e

def decks(codes):
    out = {}
    for f in sorted(os.listdir(os.path.join(FORGE, 'quest', 'precons'))):
        t = open(os.path.join(FORGE, 'quest', 'precons', f), encoding='utf-8', errors='ignore').read()
        m = re.search(r'^Set=(\w+)', t, re.M)
        if m: code = FORGE_CODE.get(m.group(1).lower(), m.group(1).lower())
        if not m or code not in codes: continue
        name = re.search(r'^Name=(.+)$', t, re.M).group(1).strip()
        main = re.split(r'\n\[', t.split('[Main]')[-1] if '[Main]' in t else t.split('[main]')[-1])[0]
        cards = {}
        for line in main.splitlines():
            mm = re.match(r'\s*(\d+)\s+([^|\n]+)', line)
            if mm: n = mm.group(2).strip().replace('AE', 'Ae'); cards[n] = cards.get(n, 0) + int(mm.group(1))
        desc = re.search(r'^Description=(.+)$', t, re.M)
        key = re.sub(r'[^a-z0-9]', '', name.lower())
        if key in SET_FIX: code = SET_FIX[key].lower()
        out[key] = {'name': name, 'set': code, 'desc': desc.group(1).strip() if desc else '',
                    'cards': [[c, n] for n, c in cards.items()]}
    return out

NEVER = {'Amulet of Quoz'}  # this game is never played for ante

def main():
    block = sys.argv[1]
    sets = BLOCKS[block]
    path = os.path.join(ROOT, 'data', 'carddata.json')
    data = json.load(open(path, encoding='utf-8'))
    raw, added = {}, 0
    for code, (file, title) in sets.items():
        names = []
        for num, rar, n in edition(file):
            if n in names or n in NEVER: continue
            names.append(n)
            d, lines = script(fname(n))
            raw[n] = lines
            if n not in data['cards']: data['cards'][n] = entry(d, num, rar, code, lines); added += 1
            for l in lines:
                for tk in re.findall(r'TokenScript\$ ([\w,]+)', l):
                    for t in tk.split(','): data.setdefault('tokens', {}).setdefault(t, token(t))
        data['sets'][code] = {'name': title, 'cards': names}
    dk = decks(set(sets))
    missing = sorted({n for d in dk.values() for _, n in d['cards'] if n not in data['cards']})
    for n in missing[:]:   # a deck can hold cards of an older set the game only has in part (Time Spiral)
        if os.path.exists(fname(n)):
            d, lines = script(fname(n)); raw[n] = lines; data['cards'][n] = entry(d, 0, 'C', HOME.get(block, block), lines); missing.remove(n)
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
