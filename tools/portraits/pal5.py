from PIL import Image
import numpy as np
from pal3 import mc
FACE=(0.32,0.30,0.68,0.66)
def lab(rgb):
    c=rgb.astype(float)/255; c=np.where(c>0.04045,((c+0.055)/1.055)**2.4,c/12.92)
    M=np.array([[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]])
    xyz=c@M.T/np.array([0.9505,1,1.089]); f=np.where(xyz>0.008856,np.cbrt(xyz),7.787*xyz+16/116)
    return np.stack([116*f[:,1]-16,500*(f[:,0]-f[:,1]),200*(f[:,1]-f[:,2])],1)
def nearest_lab(a,pal):
    A=lab(a); P=lab(pal); d=((A[:,None,:]-P[None])**2).sum(2); return d.argmin(1),np.sqrt(d.min(1))
def tiered_lab(img,n=32,face_slots=10,acc_slots=6):
    a=np.array(img).reshape(-1,3); W=img.size[0]
    fa=np.array(img.crop(tuple(int(v*W) for v in FACE))).reshape(-1,3)
    base=mc(np.concatenate([a]+[fa]*4),n-face_slots-acc_slots)
    pal=base
    # face tier, added greedily: each round take the face pixels with worst perceptual (Lab) error and add their median
    for _ in range(face_slots):
        _,e=nearest_lab(fa,pal); worst=fa[e>=np.percentile(e,93)]
        pal=np.concatenate([pal,np.median(worst,0,keepdims=True).astype(int)])
    _,e=nearest_lab(a,pal); mx=a.max(1).astype(int); mn=a.min(1).astype(int); sat=(mx-mn)/np.maximum(mx,1)
    cand=a[(e*(0.3+sat))>np.percentile(e*(0.3+sat),97)]
    for _ in range(acc_slots):
        _,ce=nearest_lab(cand,pal); worst=cand[ce>=np.percentile(ce,80)]
        pal=np.concatenate([pal,np.median(worst,0,keepdims=True).astype(int)])
    idx,_=nearest_lab(a,pal)
    return Image.fromarray(pal[idx].reshape(img.size[1],img.size[0],3).astype('uint8'))
