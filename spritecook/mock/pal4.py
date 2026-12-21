from PIL import Image, ImageDraw, ImageFont
import numpy as np
from mock import cell
from pal3 import mc, nearest, convert
names=['white','blue','black','red','green','celeste','nox','knight']
FACE=(0.32,0.30,0.68,0.66)
def tiered(img,n,face_slots,acc_slots):
    a=np.array(img).reshape(-1,3); W=img.size[0]
    fa=np.array(img.crop(tuple(int(v*W) for v in FACE))).reshape(-1,3)
    base=mc(np.concatenate([a]+[fa]*4), n-face_slots-acc_slots)
    # face tier: face pixels the base palette represents badly
    _,ferr=nearest(fa,base)
    fc=fa[ferr>np.percentile(ferr,60)]
    pal=np.concatenate([base,mc(fc,face_slots)])
    # accent tier: colourful pixels anywhere still badly represented
    _,err=nearest(a,pal); mx=a.max(1).astype(int); mn=a.min(1).astype(int); sat=(mx-mn)/np.maximum(mx,1)
    score=err*(0.3+sat); cand=a[score>np.percentile(score,97)]
    pal=np.concatenate([pal,mc(cand,acc_slots)])
    idx,_=nearest(a,pal)
    return Image.fromarray(pal[idx].reshape(img.size[1],img.size[0],3).astype('uint8'))
VARS=[('32 + accents (previous)',lambda b:convert(b,32,6)),
      ('32 tiered: 18 general + 8 face + 6 accent',lambda b:tiered(b,32,8,6)),
      ('32 tiered: 14 general + 12 face + 6 accent',lambda b:tiered(b,32,12,6)),
      ('64 + accents (target)',lambda b:convert(b,64,10)),
      ('Original colors',lambda b:b)]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
Z=2;T=96*Z;ZW=170
ZOOM=[('celeste',(31,29,65,63),'Celeste'),('nox',(30,26,64,60),'Nox'),('knight',(28,22,66,60),'Knight'),('black',(60,10,96,46),'Black: glow')]
out=Image.new('RGB',(16+8*(T+8)+len(ZOOM)*(ZW+8)+20,16+len(VARS)*(T+40)),(32,32,40)); d=ImageDraw.Draw(out)
for r,(lab,fn) in enumerate(VARS):
    y=12+r*(T+40); d.text((16,y),lab,fill='white',font=F); conv={}
    for i,nm in enumerate(names):
        p=fn(cell(nm).resize((96,96),Image.BOX)); conv[nm]=p; out.paste(p.resize((T,T),Image.NEAREST),(16+i*(T+8),y+28))
    for k,(nm,box,zl) in enumerate(ZOOM):
        x=16+8*(T+8)+20+k*(ZW+8); out.paste(conv[nm].crop(box).resize((ZW,ZW),Image.NEAREST),(x,y+28+(T-ZW)//2))
        if r==0: d.text((x,y+4),zl,fill='#ccc',font=f2)
out.save('Palette 32 tiered.png'); print(out.size)
