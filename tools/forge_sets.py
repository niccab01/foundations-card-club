"""Convert Forge scripts for new sets into carddata entries + a raw-script index for implementation work."""
import re, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from forge2data import parse_cost, SUPERS, CTYPES
S = json.load(open('/tmp/sets.json'))
def faces(path):
    blocks = open(path, encoding='utf8').read().split('\nALTERNATE\n')
    out = []
    for b in blocks:
        d = {'K': [], 'lines': []}
        for line in b.splitlines():
            if ':' not in line: continue
            k, v = line.split(':', 1)
            if k in ('Name', 'ManaCost', 'Types', 'PT', 'Oracle', 'Loyalty', 'AlternateMode') and k not in d: d[k] = v
            elif k == 'K': d['K'].append(v)
            elif k in ('A', 'T', 'S', 'R', 'SVar'): d['lines'].append(line)
        out.append(d)
    return out
def entry(d):
    types = d.get('Types', '').split()
    e = {'name': d['Name'], 'cost': parse_cost(d.get('ManaCost', '')), 'super': [t for t in types if t in SUPERS],
         'types': [t for t in types if t in CTYPES], 'sub': [t for t in types if t not in SUPERS and t not in CTYPES],
         'oracle': d.get('Oracle', '').replace('\\n', '\n')}
    if e['cost'] is None: del e['cost']
    if 'PT' in d:
        p, t = d['PT'].split('/')
        e['p'] = int(p) if p.lstrip('-').isdigit() else p; e['t'] = int(t) if t.lstrip('-').isdigit() else t
    if d['K']: e['fk'] = d['K']
    return e
tsb = json.load(open('/home/claude/mtg/data/tsp/sets.json')) if os.path.exists('/home/claude/mtg/data/tsp/sets.json') else {}
rar = {}
for code in ('tsp', 'plc', 'usg'):
    for num, r, n in S[code]: rar.setdefault(n, (int(re.sub(r'\D', '', num) or 0), r, code))
cards, raw = {}, {}
for n, p in S['fname'].items():
    fs = faces(p)
    if len(fs) > 1 and fs[0].get('AlternateMode') == 'Split':
        a, b = entry(fs[0]), entry(fs[1])
        e = {'name': n, 'split': [a, b], 'cost': a.get('cost'), 'super': [], 'types': a['types'], 'sub': [],
             'oracle': f"{a['name']} {{cost}}: {a['oracle']}\n//\n{b['name']}: {b['oracle']}".replace('{cost}', '')}
    else: e = entry(fs[0])
    num, r, code = rar.get(n, (0, 'S', 'tsb'))   # TSB timeshifted cards aren't in the TSP edition list
    e['num'], e['rarity'], e['set'] = num, ('L' if r == 'L' else r if r in 'CURM' else 'S'), code
    cards[n] = e; raw[n] = [l for f in fs for l in (['K:' + k for k in f['K']] + f['lines'])]
json.dump(cards, open('/home/claude/mtg/data/newsets/cards.json', 'w'), indent=0)
json.dump(raw, open('/home/claude/mtg/data/newsets/forge_raw.json', 'w'), indent=0)
json.dump({k: v for k, v in S['decks'].items()}, open('/home/claude/mtg/data/newsets/decks.json', 'w'), indent=1)
json.dump({'plc': [n for _, _, n in S['plc']], 'usg': [n for _, _, n in S['usg']]}, open('/home/claude/mtg/data/newsets/sets.json', 'w'))
print(len(cards))
