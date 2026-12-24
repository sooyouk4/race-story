"""Joins the two enlarged halves of a duel picture into left and right files, twice the old size, blended where they overlap."""
import sys, numpy as np
from PIL import Image
U='/private/tmp/claude-501/s/001644477458/scratchpad/up/'; race,name=sys.argv[1:3]
W,H=5440,3060
L=Image.open(U+f'out/{name}-L.png').convert('RGB'); R=Image.open(U+f'out/{name}-R.png').convert('RGB'); print(name,L.size,R.size)
L=np.asarray(L.resize((2840,H),Image.LANCZOS),dtype=np.float32); R=np.asarray(R.resize((2840,H),Image.LANCZOS),dtype=np.float32)
# how far the two differ where they overlap (x 2600..2840 of the whole)
d=np.abs(L[:,2600:2840]-R[:,0:240]).mean(); print('overlap difference',round(float(d),2))
out=np.zeros((H,W,3),np.float32); out[:,:2600]=L[:,:2600]; out[:,2840:]=R[:,240:]
k=np.linspace(0,1,240,dtype=np.float32)[None,:,None]; out[:,2600:2840]=L[:,2600:2840]*(1-k)+R[:,0:240]*k
im=Image.fromarray(out.clip(0,255).astype(np.uint8))
for side,box in (('l',(0,0,2720,H)),('r',(2720,0,W,H))):
    p=f'public/races/2026-{race}/shots/{name}-{side}.jpg'; im.crop(box).save(p,quality=86,optimize=True,progressive=True)
    import os; print(p,os.path.getsize(p)//1024,'KB')
old=Image.open(f'public/races/2026-{race}/shots/{name}.jpg').convert('RGB')
# the same spot before and after, both at the new size
x,y=int(sys.argv[3]),int(sys.argv[4]); a=old.resize((W,H),Image.BICUBIC).crop((x,y,x+1200,y+700)); b=im.crop((x,y,x+1200,y+700))
o=Image.new('RGB',(2400,700)); o.paste(a,(0,0)); o.paste(b,(1200,0)); o.save(U+f'cmp-{name}.jpg',quality=88)
