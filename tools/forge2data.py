"""Convert Forge card scripts into the game's carddata entries."""
import re, json, sys, os
def parse_cost(s):
    cost = {'g': 0}
    if not s or s == 'no cost': return None
    for tok in s.split():
        if tok.isdigit(): cost['g'] += int(tok)
        elif tok == 'X': cost['X'] = cost.get('X', 0) + 1
        elif tok in 'WUBRGC': cost[tok] = cost.get(tok, 0) + 1
        else: cost[tok] = cost.get(tok, 0) + 1  # hybrid etc.
    return cost
SUPERS = {'Legendary', 'Basic', 'Snow', 'World'}
CTYPES = {'Creature', 'Artifact', 'Enchantment', 'Instant', 'Sorcery', 'Land', 'Planeswalker', 'Battle', 'Kindred', 'Tribal'}
def parse(path):
    d = {}
    for line in open(path, encoding='utf8'):
        line = line.rstrip('\n')
        if ':' in line:
            k, v = line.split(':', 1)
            if k in ('Name', 'ManaCost', 'Types', 'PT', 'Oracle', 'Loyalty') and k not in d: d[k] = v
        if line.startswith('ALTERNATE'): break
    types = d.get('Types', '').split()
    e = {'name': d['Name'], 'cost': parse_cost(d.get('ManaCost', '')), 'super': [t for t in types if t in SUPERS],
         'types': [t for t in types if t in CTYPES], 'sub': [t for t in types if t not in SUPERS and t not in CTYPES],
         'oracle': d.get('Oracle', '').replace('\\n', '\n')}
    if e['cost'] is None: del e['cost']
    if 'PT' in d:
        p, t = d['PT'].split('/')
        e['p'] = int(p) if p.lstrip('-').isdigit() else p; e['t'] = int(t) if t.lstrip('-').isdigit() else t
    if 'Loyalty' in d: e['loyalty'] = int(d['Loyalty']) if d['Loyalty'].isdigit() else d['Loyalty']
    return e
if __name__ == '__main__':
    import re
    src, info = sys.argv[1], json.load(open(sys.argv[2], encoding='utf-8'))
    nums = {}
    for num, rar, name in info['main']: nums.setdefault(name, (num, rar))
    out = {}
    for n in info['missing']:
        f = re.sub(r'[^a-z0-9]+', '_', n.lower().replace("'", '').replace(',', '')).strip('_')
        e = parse(os.path.join(src, f + '.txt')); e['num'], e['rarity'] = nums[n]; out[n] = e
    json.dump(out, open(sys.argv[3], 'w', encoding='utf-8'), indent=0)
    print(len(out), 'cards')
