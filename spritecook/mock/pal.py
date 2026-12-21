from PIL import Image, ImageDraw, ImageFont
import numpy as np
from mock import cell
names=['white','blue','black','red','green','celeste','nox','knight']
def q(img,n): return img.quantize(colors=n,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB') if n else img
VARS=[('16 colors (real GBA limit)',16),('32 colors',32),('64 colors',64),('Original colors (no limit)',0)]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
Z=2; T=96*Z
out=Image.new('RGB',(16+8*(T+8)+300, 16+len(VARS)*(T+40)),(32,32,40)); d=ImageDraw.Draw(out)
for r,(lab,n) in enumerate(VARS):
    y=12+r*(T+40); d.text((16,y),lab,fill='white',font=F)
    for i,nm in enumerate(names):
        base=cell(nm).resize((96,96),Image.BOX); p=q(base,n)
        uniq=len(np.unique(np.array(p).reshape(-1,3),axis=0))
        out.paste(p.resize((T,T),Image.NEAREST),(16+i*(T+8),y+28))
        d.text((16+i*(T+8),y+28+T-16),f'{uniq} col',fill='white',font=f2,stroke_width=2,stroke_fill='black')
        if nm=='celeste':
            face=p.crop((30,30,66,66)).resize((36*7,36*7),Image.NEAREST)  # zoomed mouth/eyes
            out.paste(face.resize((T,T),Image.NEAREST),(16+8*(T+8)+40,y+28))
    d.text((16+8*(T+8)+40,y+8),'Celeste face x5',fill='#ccc',font=f2)
out.save('Palette comparison 96px.png'); print(out.size)
# lips check: find mouth region colours
c=cell('celeste').resize((96,96),Image.BOX)
for n in (16,32,64,0):
    a=np.array(q(c,n)); print(n, a[60:64,44:52].reshape(-1,3).tolist()[:6])
