"""Portrait conversion recipe (locked 2026-12-19).
master : 96x96, 32 colours = 14 general + 10 face + 1 lips + 1 eye highlight + 6 accents
icon   : 64x64 version of the same portrait (same recipe), shown in the duel through a 34x34
         window centred on each portrait's face centre (per-portrait, from faces.json).
"""
import json, sys, numpy as np
from PIL import Image
from pal3 import mc, nearest
from pal5 import lab
RECIPE=dict(master=96, icon=64, window=34, colors=32, face=10, lips=1, hi=1, acc=6)
FACE=(0.32,0.30,0.68,0.66); MOUTH=(0.36,0.48,0.64,0.66)
def quantize(img,n=32,face=10,lips=1,hi=1,acc=6):
    a=np.array(img).reshape(-1,3); W=img.size[0]
    fa=np.array(img.crop(tuple(int(v*W) for v in FACE))).reshape(-1,3)
    pal=mc(np.concatenate([a]+[fa]*4), n-face-lips-hi-acc)
    _,e=nearest(fa,pal); pal=np.concatenate([pal,mc(fa[e>np.percentile(e,60)],face)])
    ma=np.array(img.crop(tuple(int(v*W) for v in MOUTH))).reshape(-1,3); L=lab(ma); red=L[:,1]-np.median(L[:,1])
    pal=np.concatenate([pal,mc(ma[red>=np.percentile(red,94)],lips)])
    lum=fa.sum(1); pal=np.concatenate([pal,mc(fa[lum>=np.percentile(lum,98.5)],hi)])
    _,e=nearest(a,pal); mx=a.max(1).astype(int); mn=a.min(1).astype(int); s=e*(0.3+(mx-mn)/np.maximum(mx,1))
    pal=np.concatenate([pal,mc(a[s>np.percentile(s,97)],acc)])
    idx,_=nearest(a,pal)
    return Image.fromarray(pal[idx].reshape(img.size[1],img.size[0],3).astype('uint8'))
def build(src, face_center=(0.5,0.45)):
    """src: square RGB crop of one portrait. face_center: relative (x,y) of the face for the duel window."""
    master=quantize(src.resize((RECIPE['master'],)*2,Image.BOX))
    icon=quantize(src.resize((RECIPE['icon'],)*2,Image.BOX))
    n,w=RECIPE['icon'],RECIPE['window']
    cx=int(round(face_center[0]*n)); cy=int(round(face_center[1]*n))
    x0=min(max(cx-w//2,0),n-w); y0=min(max(cy-w//2,0),n-w)
    return master, icon, (x0,y0)
