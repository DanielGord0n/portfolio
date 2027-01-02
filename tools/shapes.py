# Height maps for the pin wall: one 144 px square per shape, side by side. White is a pin pushed fully out.
import numpy as np,re,subprocess,sys,json
from scipy import ndimage as nd
from PIL import Image
N=144;K=4;M=N*K
y,x=np.mgrid[0:M,0:M];X=(x+.5)/M*2-1;Y=(y+.5)/M*2-1;R=np.hypot(X,Y)
def down(a): return np.clip(a,0,1).reshape(N,K,N,K).mean((1,3))
def bev(mask,w,lo=.0): # flat top, rounded edge of width w (fraction of the frame)
    d=nd.distance_transform_edt(mask)/M/w;return np.where(mask,np.sqrt(1-(1-np.clip(d,0,1))**2)*(1-lo)+lo,0)
# logo
L=Image.open('logo-big.png').convert('L').point(lambda v:255 if v>127 else 0)
w=int(M*.96);h=int(w*L.height/L.width);m=Image.new('L',(M,M));m.paste(L.resize((w,h)),((M-w)//2,(M-h)//2))
logo=bev(np.array(m)>127,.02,.55)
# Colosseum from above
def e(a,b): return np.hypot(X/a,Y/b)
t=np.arctan2(Y/.76,X/.95);r=e(.95,.76)
arch=lambda n:(np.abs(((t/(2*np.pi)*n)%1)-.5)<.27)
col=np.zeros((M,M))
col=np.where((r<1)&(r>.40),.12+.5*np.clip((r-.42)/.4,0,1),col)              # seating bowl
col=np.where((r<.84)&(r>.40)&(((r-.40)/.055)%1<.3),col-.12,col)              # tiers
col=np.where((r<.86)&(r>.42)&(np.abs(((t/(2*np.pi)*40)%1)-.5)<.08),col-.1,col)
col=np.where((r<.86)&(r>.80),.72,col)
outer=(t<.55)&(t>-2.75)                                                       # the tall outer wall that still stands
col=np.where((r<1.0)&(r>.935),np.where(outer,1.0,.5),col)
col=np.where((r<.935)&(r>.86),np.where(arch(76),.58,.3),col)
col=np.where(r<.40,.05,col);col=np.where((r<.37)&((np.abs((Y*17)%1-.5)<.2)),.3,col)
col=np.where((r<.37)&(np.abs(Y)<.03),.42,col)
# decision: five options, one clearly ahead
dec=np.zeros((M,M));p=[.34,.55,1.,.42,.26];bw=.30
for i,q in enumerate(p):
    cx=-.76+i*.38;H=1.7*q;top=.85-H
    mk=(np.abs(X-cx)<bw/2)&(Y<.85)&(Y>top);dec=np.maximum(dec,bev(mk,.02,.5)*(1. if i==2 else .42))
# vault door
a=np.arctan2(Y,X);v=np.zeros((M,M))
v=np.where(R<.95,.42,v);v=np.where((R<.95)&(R>.87),.62,v);v=np.where((R<.80)&(R>.77),.2,v)
for k in range(12):
    b=k*np.pi/6;v=np.where(np.hypot(X-.60*np.cos(b),Y-.60*np.sin(b))<.07,.85,v)
v=np.where((R<.46),.3,v)
sp=np.zeros((M,M),bool)
for k in range(5):
    b=k*2*np.pi/5-np.pi/2;u=X*np.cos(b)+Y*np.sin(b);q=-X*np.sin(b)+Y*np.cos(b);sp|=(u>0)&(u<.42)&(np.abs(q)<.035)|(np.hypot(u-.43,q)<.065)
v=np.where((np.abs(R-.31)<.04)|sp,.9,v);v=np.where(R<.13,1.,v)
# head: face.npy from face.py
hd,ht=[np.array(Image.fromarray((q*255).astype('u1')).resize((M,M),Image.LANCZOS))/255. for q in np.load('face.npy')]
# records: BS(47,46), the real rows. + is out, - is in
rows=json.load(open('rows.json'));rec=np.zeros((N,N))
for j,rw in enumerate(rows):
    for i,ch in enumerate(rw): rec[14+j*31:14+j*31+24,1+i*3:3+i*3]=1. if ch=='+' else .2
# cloud
def disc(cx,cy,r): return np.hypot(X-cx,Y-cy)<r
cm=disc(-.50,.22,.36)|disc(-.12,-.16,.46)|disc(.36,-.02,.36)|disc(.62,.26,.32)|((np.abs(X-.06)<.56)&(Y>.0)&(Y<.58))
cl=bev(cm,.09,.45)
# small icons for the other projects: Phosphor Icons (MIT), fill set, drawn at 576 px
def icon(n):
    k=np.array(Image.open(f'ic/{n}.png').convert('L').resize((M,M)))>128
    d=nd.distance_transform_edt(k)/M*2;return np.where(k,.45+.5*np.sqrt(np.clip(1-(1-np.clip(d/.10,0,1))**2,0,1)),0)
icons=[icon(n) for n in 'bird pill medal palette house-line crown browser boat file-text'.split()]
A=np.concatenate([down(q) for q in (logo,icon('map-pin'),icon('envelope-simple'),v,hd)]+[down(icon('plus-minus')),down(cl)]+[down(q) for q in icons],1)
T=np.ones_like(A);k=4*N   # green channel: how light each pin is, only the head uses it
T[:,k:k+N]=down(ht)
Image.fromarray((np.stack([A,T,A*0],2)*255).round().astype('u1')).save('shapes-3.png',optimize=True);print(A.shape)
