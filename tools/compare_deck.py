"""Compare a deck list (stdin, lines 'N Name') with the Forge copy in data/mirage/forge_decks.json."""
import json, re, sys
deck = sys.argv[1]
forge = json.load(open('/home/claude/mtg/data/mirage/forge_decks.json'))[deck]['cards']
web = {}
for line in sys.stdin:
    m = re.match(r'\s*(\d+)\s+(.+?)\s*$', line)
    if m and not m.group(2).lower().startswith('total'): web[m.group(2)] = web.get(m.group(2), 0) + int(m.group(1))
diff = {n: (forge.get(n, 0), web.get(n, 0)) for n in set(forge) | set(web) if forge.get(n, 0) != web.get(n, 0)}
print(deck, 'forge', sum(forge.values()), 'web', sum(web.values()), 'MATCH' if not diff else 'DIFF ' + str(diff))
