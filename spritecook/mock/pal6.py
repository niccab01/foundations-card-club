from PIL import Image
import numpy as np
from pal3 import mc, nearest
from pal5 import lab
FACE=(0.32,0.30,0.68,0.66); MOUTH=(0.36,0.48,0.64,0.66)
def final(img,n=32,face_slots=10,lip_slots=1,acc_slots=6,hi_slots=1):
    a=np.array(img).reshape(-1,3); W=img.size[0]
    fa=np.array(img.crop(tuple(int(v*W) for v in FACE))).reshape(-1,3)
    base=mc(np.concatenate([a]+[fa]*4),n-face_slots-lip_slots-acc_slots-hi_slots)
    _,ferr=nearest(fa,base); pal=np.concatenate([base,mc(fa[ferr>np.percentile(ferr,60)],face_slots)])
    # lip/blush slot: the reddest pixels (Lab a*) of the lower face, relative to the skin there
    ma=np.array(img.crop(tuple(int(v*W) for v in MOUTH))).reshape(-1,3); L=lab(ma)
    skin=np.median(L,0); red=L[:,1]-skin[1]
    lips=ma[red>=np.percentile(red,94)]
    pal=np.concatenate([pal,mc(lips,lip_slots)])
    # eye-highlight slot: the brightest pixels in the face (catchlights / eye whites)
    lum=fa.sum(1); pal=np.concatenate([pal,mc(fa[lum>=np.percentile(lum,98.5)],hi_slots)])
    _,err=nearest(a,pal); mx=a.max(1).astype(int); mn=a.min(1).astype(int); sat=(mx-mn)/np.maximum(mx,1)
    score=err*(0.3+sat); pal=np.concatenate([pal,mc(a[score>np.percentile(score,97)],acc_slots)])
    idx,_=nearest(a,pal)
    return Image.fromarray(pal[idx].reshape(img.size[1],img.size[0],3).astype('uint8'))
