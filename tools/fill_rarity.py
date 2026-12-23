"""Fills in missing rarities in data/carddata.json from Forge's edition files (usage: fill_rarity.py <forge checkout>).
The Time Spiral and Foundations starter cards came from deck lists, which don't carry a rarity."""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ED = os.path.join(sys.argv[1], 'forge-gui', 'res', 'editions')
FILES = {'tsp': 'Time Spiral.txt', 'tsb': 'Time Spiral Timeshifted.txt', None: 'Foundations.txt'}
rar = {}
for code, f in FILES.items():
    for line in open(os.path.join(ED, f), encoding='utf-8'):
        m = re.match(r'(\S+) ([CURMSL]) ([^@$|]+)', line.strip())
        if m: rar.setdefault((code, m[3].strip()), m[2])
p = os.path.join(ROOT, 'data', 'carddata.json')
d = json.load(open(p, encoding='utf-8')); n = 0; left = []
for name, c in d['cards'].items():
    if c.get('rarity'): continue
    r = rar.get((c.get('set'), name))
    if r: c['rarity'] = r; n += 1
    else: left.append(name)
# a card printed in several of our sets has one entry in `cards`; its number and rarity in each other set go here
SETS = {'fdn': 'Foundations.txt', 'plc': 'Planar Chaos.txt', 'usg': "Urza's Saga.txt", 'mir': 'Mirage.txt', 'vis': 'Visions.txt', 'wth': 'Weatherlight.txt', 'ulg': "Urza's Legacy.txt", 'uds': "Urza's Destiny.txt"}
for code, f in SETS.items():
    info = {}
    for line in open(os.path.join(ED, f), encoding='utf-8'):
        m = re.match(r'(\d+)\S* ([CURMSL]) ([^@$|]+)', line.strip())
        if m: info.setdefault(m[3].strip(), [int(m[1]), m[2]])
    pr = {n: info[n] for n in d['sets'][code]['cards'] if n in info and (d['cards'][n].get('set') or 'fdn') != code and info[n][1] != 'L'}
    d['sets'][code]['prints'] = pr; print(code, pr)
json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('filled', n, 'still missing', left)
