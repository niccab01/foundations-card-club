from PIL import Image, ImageDraw, ImageFont
import numpy as np
from mock import cell
names=['white','blue','black','red','green','celeste','nox','knight']
def smart(img,n,face=(0.30,0.28,0.70,0.68),w=10):
    W=img.size[0]; fc=img.crop(tuple(int(v*W) for v in face))
    samp=np.concatenate([np.array(img).reshape(-1,3)]+[np.array(fc).reshape(-1,3)]*w).reshape(1,-1,3).astype('uint8')
    pal=Image.fromarray(samp).quantize(colors=n,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    return img.quantize(palette=pal,dither=Image.Dither.NONE).convert('RGB')
def plain(img,n): return img.quantize(colors=n,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB')
VARS=[('A) 16 colors - real GBA limit',lambda b:smart(b,16)),('B) 32 colors',lambda b:smart(b,32)),
      ('C) 64 colors',lambda b:smart(b,64)),('D) Original colors (no limit)',lambda b:b)]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
Z=2; T=96*Z; FX=T
# top: lips diagnosis strip
src=cell('celeste'); b=src.resize((96,96),Image.BOX); fx=lambda im:im.crop((31,29,65,63)).resize((FX,FX),Image.NEAREST)
diag=[('Source, full size',src.crop((int(.32*343),int(.30*343),int(.68*343),int(.66*343))).resize((FX,FX),Image.NEAREST)),
      ('96px original colors',fx(b)),('96px 32 col - previous method',fx(plain(b,32))),('96px 32 col - face-weighted (new)',fx(smart(b,32)))]
H=60+FX+30+len(VARS)*(T+40)
out=Image.new('RGB',(16+8*(T+8)+FX+40,H),(32,32,40)); d=ImageDraw.Draw(out)
d.text((16,10),"Celeste's mouth: where it gets lost",fill='white',font=F)
for i,(lab,t) in enumerate(diag):
    x=16+i*(FX+60); out.paste(t,(x,62)); d.text((x,40),lab,fill='#ccc',font=f2)
y0=62+FX+30
for r,(lab,fn) in enumerate(VARS):
    y=y0+r*(T+40); d.text((16,y),lab,fill='white',font=F)
    for i,nm in enumerate(names):
        p=fn(cell(nm).resize((96,96),Image.BOX)); out.paste(p.resize((T,T),Image.NEAREST),(16+i*(T+8),y+28))
        if nm=='celeste': out.paste(fx(p),(16+8*(T+8)+24,y+28))
    d.text((16+8*(T+8)+24,y+6),'Celeste face',fill='#ccc',font=f2)
out.save('Palette comparison 96px.png'); print(out.size)
