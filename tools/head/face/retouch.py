# takes the photo's dark background out of the neck, and the grey smudges off the temples
import numpy as np,cv2
s=cv2.imread('keep/skin0.png').astype('f4'); H=2048; Y,X=np.mgrid[:H,:H]/2.048
m=np.zeros((H,H),'f4'); L=s.mean(-1); lo=cv2.GaussianBlur(s,(0,0),40)
for q in ([[275,672],[318,680],[345,770],[405,850],[380,868],[300,800],[262,750]],):
    for f in (0,1):
        p=np.array(q,'f4'); p[:,0]=1000-p[:,0] if f else p[:,0]; cv2.fillPoly(m,[(p*2.048).astype('i4')],1)
for q in ([[285,335],[308,335],[315,400],[312,450],[262,452],[238,420],[232,372],[250,330]],):
    for f in (0,1):
        p=np.array(q,'f4'); p[:,0]=1000-p[:,0] if f else p[:,0]; cv2.fillPoly(m,[(p*2.048).astype('i4')],1)
m=cv2.dilate(m,np.ones((13,13))); k=s.copy(); hole=m>0
sm=cv2.resize(s,(512,512),interpolation=cv2.INTER_AREA); hs=cv2.resize(m,(512,512))>0; f=sm.copy(); f[hs]=sm[~hs].mean(0)
for r in range(3000):
    b=cv2.blur(f,(3,3)); f[hs]=b[hs]
F=cv2.resize(f,(H,H),interpolation=cv2.INTER_CUBIC); g=s[1300:1500,900:1100]; g=g-cv2.GaussianBlur(g,(0,0),8); g=np.tile(np.block([[[g],[g[:,::-1]]],[[g[::-1]],[g[::-1,::-1]]]]) if 0 else np.concatenate([np.concatenate([g,g[:,::-1]],1),np.concatenate([g[::-1],g[::-1,::-1]],1)]),(6,6,1))[:H,:H]
a=cv2.GaussianBlur(m,(0,0),7)[...,None]; o=s*(1-a)+(F+g*.7)*a; cv2.imwrite('out/skin.png',o.clip(0,255).round().astype('u1')); cv2.imwrite('work/z3.png',cv2.resize(o.clip(0,255).astype('u1'),(1000,1000),interpolation=3))
