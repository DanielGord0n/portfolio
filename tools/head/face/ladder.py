# mouth shapes for answers with no recording, and the smile: rows of small steps so neighbours can be blended
import sys; from dren import *; import dren; from smile import smile; from tune import tune
dren.S=S=pickle.load(open('dt/src165.pkl','rb')); xs=pickle.load(open('dt/m/hi-c.pkl','rb'))['x_s']
A=np.concatenate([np.load(f'dt/mouth/{i}.npy')[8:-8] for i in ('lead','who','fun','hi','how','facts')]); D=A-xs; ref=np.linalg.norm(D.reshape(len(D),-1),axis=1)
ys=A[:,19,1]-A[:,17,1] if 0 else ref; wd=np.abs(A[:,20,0]-A[:,14,0]); print('width',wd.min(),wd.max(),np.abs(xs[0,20,0]-xs[0,14,0]))
from lift import Lift; from PIL import Image
o=A[int(np.argmax(ref))][None]-xs; r=A[int(np.argmin(wd))][None]-xs; MB=[352,540,760,876]; L=Lift(np.load('dt/rest.npy'),MB); W=Image.new('RGB',(408*6,336*3)); K=[0,.18,.38,.6,.8,1.]
for y in range(3):
    for x in range(6):
        k=K[x]; p=xs+o*k*.9 if y==0 else xs+r*1.5*min(1,k*2.5)+o*k*.42 if y==1 else smile(xs,.62*x/5)
        if x==0 and y: T=T0
        else: T=Image.fromarray(L(face(xs,p).clip(0,255).round().astype('u1')).round().astype('u1'))
        if x+y==0: T0=T
        W.paste(T,(x*408,y*336))
W.save('out/shapes-1.webp',quality=88,method=6); W.resize((1224,504)).save('work/lad1.jpg')
