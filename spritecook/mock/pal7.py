from PIL import Image, ImageDraw, ImageFont
from mock import cell
from pal3 import convert
from pal6 import final
names=['white','blue','black','red','green','celeste','nox','knight']
VARS=[('32 colors - previous (face-weighted + accents)',lambda b:convert(b,32,6)),
      ('32 colors - NEW: 14 general + 10 face + 1 lips + 1 eye highlight + 6 accents',lambda b:final(b)),
      ('64 colors + accents (the face fidelity target)',lambda b:convert(b,64,10)),
      ('Original colors',lambda b:b)]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
Z=2;T=96*Z;ZW=170
ZOOM=[('celeste',(28,32,64,68),'Celeste'),('red',(28,32,64,68),'Red wizard'),('nox',(28,30,64,66),'Nox'),('black',(60,10,96,46),'Black: glow')]
out=Image.new('RGB',(16+8*(T+8)+len(ZOOM)*(ZW+8)+20,16+len(VARS)*(T+40)),(32,32,40)); d=ImageDraw.Draw(out)
for r,(lab,fn) in enumerate(VARS):
    y=12+r*(T+40); d.text((16,y),lab,fill='white',font=F); conv={}
    for i,nm in enumerate(names):
        p=fn(cell(nm).resize((96,96),Image.BOX)); conv[nm]=p; out.paste(p.resize((T,T),Image.NEAREST),(16+i*(T+8),y+28))
    for k,(nm,box,zl) in enumerate(ZOOM):
        x=16+8*(T+8)+20+k*(ZW+8); out.paste(conv[nm].crop(box).resize((ZW,ZW),Image.NEAREST),(x,y+28+(T-ZW)//2))
        if r==0: d.text((x,y+4),zl,fill='#ccc',font=f2)
out.save('Palette 32 face fidelity.png'); print(out.size)
