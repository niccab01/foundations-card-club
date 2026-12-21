from PIL import Image, ImageDraw, ImageFont
SRC=Image.open('/home/claude/mtg/spritecook/official/design sheet - gpt-image-2 medium (closeup).png').convert('RGB')
W,H=SRC.size; cw,ch=W/4,H/2
IDX={'white':0,'blue':1,'black':2,'red':3,'green':4,'celeste':5,'nox':6,'knight':7}
def cell(name):
    i=IDX[name]; r,c=divmod(i,4); s=int(min(cw,ch)*0.94); x=int(c*cw+(cw-s)/2); y=int(r*ch+min(cw,ch)*0.03)
    return SRC.crop((x,y,x+s,y+s))
def native(name,n,colors=32):
    return cell(name).resize((n,n),Image.BOX).quantize(colors=colors,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB')
INK=(24,16,32); CREAM=(248,240,216)
def framed(dst,img,x,y):
    d=ImageDraw.Draw(dst); w,h=img.size
    d.rectangle((x-3,y-3,x+w+2,y+h+2),fill=CREAM); d.rectangle((x-2,y-2,x+w+1,y+h+1),fill=INK); d.rectangle((x-1,y-1,x+w,y+h),fill=INK)
    dst.paste(img,(x,y))
FONT=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
SIZES=[48,64,96,128]
def faceoff(n):
    base=Image.open('raw_faceoff.png').convert('RGB')
    # wipe the current portraits: repaint those areas from a clean strip of the paper/band background is hard -> cover with the original background sampled from empty corner via tiling
    clean=base.copy(); bg=base.crop((140,150,300,160))  # not used; we redraw panels over
    me=native('red',n); op=native('nox',n)
    if n==48: me=me.resize((96,96),Image.NEAREST); op=op.resize((96,96),Image.NEAREST)
    # cover old portraits with paper colour patch sampled from top-middle
    paper=base.getpixel((150,20)); d=ImageDraw.Draw(base)
    d.rectangle((196,4,318,110),fill=paper); d.rectangle((20,48,124,156),fill=paper)
    w=me.size[0]
    if w<=96:
        framed(base,op,200+(96-w)//2,8+(96-w)//2); framed(base,me,24+(96-w)//2,52+(96-w)//2)
    else:
        d.rectangle((0,0,319,159),fill=paper)
        band=Image.open('raw_faceoff.png').convert('RGB')  # restore band only
        base.paste(band.crop((0,0,320,160)),(0,0))
        d=ImageDraw.Draw(base); d.rectangle((196,4,318,110),fill=paper); d.rectangle((0,0,140,40),fill=paper); d.rectangle((20,48,124,156),fill=paper); d.rectangle((128,120,240,150),fill=paper)
        framed(base,op,188,4); framed(base,me,4,28)
    return base
def talk(n):
    base=Image.open('raw_talk.png').convert('RGB'); p=native('celeste',n)
    framed(base,p,8,145-n-3)
    return base
def duel(n):
    base=Image.open('raw_duel.png').convert('RGB')
    for name,head in (('nox',0),('red',160)):
        p=native(name,n); cx,cy=int(n*0.5),int(n*0.42)
        crop=p.crop((cx-17,cy-17,cx+17,cy+17))
        base.paste(crop,(3,head+3))
    return base
if __name__=='__main__':
  SC=3
  rows=[('Pre-duel face-off',faceoff),('Dialog',talk),('In-duel status box (34x34 window, head crop)',duel)]
  out=Image.new('RGB',(len(SIZES)*(320*SC+16)+16, len(rows)*(200*SC+50)+10),(32,32,40)); d=ImageDraw.Draw(out)
  for r,(lab,fn) in enumerate(rows):
      for c,n in enumerate(SIZES):
          x=16+c*(320*SC+16); y=10+r*(200*SC+50)
          tag=f'{lab} - {n}px' + (' (shown 2x, like today)' if n==48 and r==0 else '')
          d.text((x,y),tag,fill='white',font=FONT)
          im=fn(n); im.save(f'mock_{r}_{n}.png'); out.paste(im.resize((320*SC,200*SC),Image.NEAREST),(x,y+34))
  out.save('Portrait size mockups.png'); print(out.size)
