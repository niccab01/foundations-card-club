import json, sys
sys.path.insert(0,'../../spritecook/mock')
from PIL import Image, ImageDraw, ImageFont
from mock import cell
from convert import build, RECIPE
names=['white','blue','black','red','green','celeste','nox','knight']
faces=json.load(open('faces.json', encoding='utf-8'))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
Z=3; out=Image.new('RGB',(8*(64*Z+16)+16, 64*Z+34*Z+70),(32,32,40)); d=ImageDraw.Draw(out)
for i,nm in enumerate(names):
    m,ic,(x0,y0)=build(cell(nm),tuple(faces[nm]))
    m.save(f'out/{nm}_96.png'); ic.save(f'out/{nm}_64.png')
    x=16+i*(64*Z+16)
    big=ic.resize((64*Z,64*Z),Image.NEAREST); dd=ImageDraw.Draw(big); dd.rectangle((x0*Z,y0*Z,(x0+34)*Z-1,(y0+34)*Z-1),outline=(255,255,0),width=2)
    out.paste(big,(x,26)); d.text((x,6),f'{nm} {faces[nm]}',fill='white',font=f)
    out.paste(ic.crop((x0,y0,x0+34,y0+34)).resize((34*Z,34*Z),Image.NEAREST),(x+(64-34)*Z//2,40+64*Z))
out.save('icon_centering.png')
