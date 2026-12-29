#!/usr/bin/env python3
"""Gives older cards their Forge script lines, so the card translator can play them (sets imported before it existed:
Mirage, Urza, Planar Chaos, Foundations). Needs the list of cards that nobody wrote by hand:

    node tools/list_missing.js > /tmp/missing.json && python tools/forge_fill.py /tmp/missing.json
"""
import json, os, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_block import script, fname, entry, token, ROOT
P = os.path.join(ROOT, 'data', 'carddata.json')
d = json.load(open(P, encoding='utf-8')); done, none = 0, []
# Forge's file for this deck spells one card without its accent
for l in d['decks'].values():
    for r in l:
        if r[1] == 'Legions of Lim-Dul': r[1] = 'Legions of Lim-Dûl'
d['cards'].pop('Legions of Lim-Dul', None)
for n in json.load(open(sys.argv[1], encoding='utf-8')):
    c = d['cards'].get(n)
    if not c or 'fs' in c: continue   # 'fs': [] = checked, the card has nothing but keywords
    if not os.path.exists(fname(n)): none.append(n); continue
    s, raw = script(fname(n)); e = entry(s, c.get('num'), c.get('rarity'), c.get('set'), raw)
    for k in ('fs', 'fk', 'split', 'colors'):
        if k in e: c[k] = e[k]
    if 'split' not in c: c.setdefault('fs', [])
    for l in raw:
        for tk in re.findall(r'TokenScript\$ ([\w,]+)', l):
            for t in tk.split(','): d.setdefault('tokens', {}).setdefault(t, token(t))
    done += 1
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('filled', done, 'no script', none)
