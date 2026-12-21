from PIL import Image, ImageDraw, ImageFont
import numpy as np
from mock import cell
names=['white','blue','black','red','green','celeste','nox','knight']
FACE=(0.30,0.28,0.70,0.68)
def mc(arr,n):  # median-cut palette of an Nx3 uint8 array -> (n,3)
    im=Image.fromarray(arr.reshape(1,-1,3).astype('uint8')).quantize(colors=n,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    return np.array(im.getpalette()[:n*3]).reshape(-1,3)
def nearest(a,pal):
    d=((a[:,None,:].astype(int)-pal[None,:,:].astype(int))**2).sum(2); return d.argmin(1), d.min(1)
def convert(img,n,accents):
    a=np.array(img).reshape(-1,3); W=img.size[0]
    fa=np.array(img.crop(tuple(int(v*W) for v in FACE))).reshape(-1,3)
    base=mc(np.concatenate([a]+[fa]*10),n-accents)
    if accents:
        idx,err=nearest(a,base)
        mx=a.max(1).astype(int); mn=a.min(1).astype(int); sat=(mx-mn)/np.maximum(mx,1)
        score=err*(0.3+sat)            # badly represented AND colourful
        cand=a[score>np.percentile(score,97)]
        acc=mc(cand,accents) if len(cand)>=accents else np.zeros((0,3),int)
        pal=np.concatenate([base,acc])
    else: pal=base
    idx,_=nearest(a,pal)
    return Image.fromarray(pal[idx].reshape(img.size[1],img.size[0],3).astype('uint8'))
VARS=[('32 colors - face-weighted only',lambda b:convert(b,32,0)),
      ('32 colors - face-weighted + 6 accent slots',lambda b:convert(b,32,6)),
      ('64 colors - face-weighted only',lambda b:convert(b,64,0)),
      ('64 colors - face-weighted + 10 accent slots',lambda b:convert(b,64,10)),
      ('Original colors (reference)',lambda b:b)]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
Z=2;T=96*Z; ZOOM=[('black',(60,10,96,46),'Black: skull glow'),('blue',(62,30,96,64),'Blue: sparkles'),('celeste',(31,29,65,63),'Celeste: face')]
ZW=150
out=Image.new('RGB',(16+8*(T+8)+3*(ZW+10)+20, 16+len(VARS)*(T+40)),(32,32,40)); d=ImageDraw.Draw(out)
for r,(lab,fn) in enumerate(VARS):
    y=12+r*(T+40); d.text((16,y),lab,fill='white',font=F)
    conv={}
    for i,nm in enumerate(names):
        p=fn(cell(nm).resize((96,96),Image.BOX)); conv[nm]=p
        out.paste(p.resize((T,T),Image.NEAREST),(16+i*(T+8),y+28))
    for k,(nm,box,zl) in enumerate(ZOOM):
        x=16+8*(T+8)+20+k*(ZW+10)
        out.paste(conv[nm].crop(box).resize((ZW,ZW),Image.NEAREST),(x,y+28+(T-ZW)//2))
        if r==0: d.text((x,y+4),zl,fill='#ccc',font=f2)
out.save('Palette 32 vs 64 with accents.png'); print(out.size)
