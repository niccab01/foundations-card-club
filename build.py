import json,sys
data=open('data/carddata.json').read()
parts=['<script>window.CARD_DATA='+data+';</script>']
for f in ['engine','cards','cards_tsp','cards_fdn2','cards_fdn3','cards_plc','cards_usg2','cards_usg','auto','ai','gfx','art','art_tower','art_tower2','collection','ui','world','world2','ui_decks']:
    parts.append('<script>\n'+open(f'src/{f}.js').read()+'\n</script>')
html=open('src/shell.html').read().replace('<!--SCRIPTS-->','\n'.join(parts))
out=sys.argv[1] if len(sys.argv)>1 else 'dist/Foundations Card Club.html'
import os; os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'w').write(html); print(out,len(html))
