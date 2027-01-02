# the two sheets painted on the 3D head: eyes (lid steps, eyeball, shade, shine) and the closed mouth with its mask
from lift import *; from scipy import ndimage as nd
from PIL import Image
EB=[392,436,716,528]; MB=[352,540,760,876]
F=np.load('dt/lids.npy'); L=Lift(F[0],[372,416,736,548]); crop=lambda a:a[20:112,20:344]
rows=[crop(L(f)) for f in F]; P=PH[EB[1]:EB[3],EB[0]:EB[2]]; rows[0]=P.copy(); h,w=P.shape[:2]
z=lambda pts:[((x/3+400-EB[0])*8,(y/3+400-EB[1])*8) for x,y in pts]
A=[(98,258),(130,224),(165,209),(200,205),(235,210),(270,229),(300,259),(283,268),(250,280),(205,289),(160,284),(125,272)]
B=[(600,262),(625,234),(660,212),(715,202),(765,208),(800,230),(832,254),(800,270),(760,281),(715,285),(670,281),(630,272)]
def smooth(p): p=np.array(z(p)); n=len(p); t=np.arange(n+1); from scipy.interpolate import CubicSpline; return CubicSpline(t,np.vstack([p,p[:1]]),bc_type='periodic')(np.linspace(0,n,200))
op=np.zeros((h*8,w*8),'u1'); [cv2.fillPoly(op,[smooth(p).round().astype('i4')],255) for p in (A,B)]; op=cv2.resize(op,(w,h),interpolation=cv2.INTER_AREA)/255.
yy,xx=np.mgrid[:h,:w].astype('f4'); E=P.copy(); I=np.zeros((h,w)); SP=np.zeros((h,w))
for cx,cy in ((187.5,239),(717,237)):
    cx,cy=cx/3+400-EB[0],cy/3+400-EB[1]; r=np.hypot(xx-cx,yy-cy); R=18.0; side=(np.abs(xx-cx)<45)
    # the iris: its clear lower half, turned over for the part the upper lid covers and shades
    low=cv2.remap(P.astype('f4'),xx,np.where(yy<cy+1,2*(cy+1)-yy,yy).astype('f4'),cv2.INTER_LINEAR); 
    # what the lower lid hides comes from the sides
    a=np.arctan2(yy-cy,xx-cx); a2=np.clip(np.arctan2(np.abs(yy-cy),np.abs(xx-cx)),0,.35); sx=np.sign(xx-cx+1e-6); lx=(cx+sx*np.minimum(r,16.6)*np.cos(a2)).astype('f4'); ly=(cy+np.minimum(r,16.6)*np.sin(a2)).astype('f4'); side_=cv2.remap(P.astype('f4'),lx,ly,cv2.INTER_LINEAR); q=np.clip((r-8.5)/3,0,1)[...,None]; ir=low*(1-q)+side_*q
    k=np.clip((R+1.2-r)/2.4,0,1)*side; good=(op>.98)&(r>R+2.6)&side&(yy>cy-9); good=nd.binary_erosion(good,iterations=1); idx=nd.distance_transform_edt(~good,return_distances=False,return_indices=True)
    md=np.where((xx<cx)[...,None],np.median(P[good&(xx<cx)],0),np.median(P[good&(xx>=cx)],0)); far=np.clip(nd.distance_transform_edt(~good)/5,0,1)[...,None]; sc=P[tuple(idx)]*(1-far)+md*far; sc=cv2.GaussianBlur(sc.astype('f4'),(0,0),2); sc=np.where(good[...,None],P,sc); E=np.where(side[...,None],ir*k[...,None]+sc*(1-k[...,None]),E); I=np.maximum(I,k); SP=np.maximum(SP,np.clip((15-r)/3,0,1)*np.clip((cy+5-yy)/4,0,1))
bl=lambda a,s:cv2.GaussianBlur(a.astype('f4'),(0,0),s); m=op[...,None]; lum=lambda a:a.mean(-1,keepdims=True)
SHD=bl(lum(P)*m,3.2)[...,None]/np.maximum(bl(lum(E)*m,3.2)[...,None],1); SHD=np.clip(SHD,.15,1.12); RES=np.maximum(P-E*SHD-6,0)*SP[...,None]; 
print('shade',SHD[op>.9].min(),SHD[op>.9].max(),'res',np.abs(RES[op>.9]).mean(),RES[op>.9].max())
al=lambda rgb,a:np.dstack([rgb,a*255]); pad=lambda a:cv2.copyMakeBorder(a.astype('f4'),4,4,4,4,cv2.BORDER_REPLICATE); one=np.ones((h,w))
sheet=np.vstack([pad(al(r,one)) for r in rows]+[pad(al(E,op)),pad(al(np.repeat(SHD*127.5,3,2),one)),pad(al(RES,one))]).clip(0,255).round().astype('u1'); print(sheet.shape)
Image.fromarray(sheet).save('out/eyes-1.webp',quality=93,method=6,exact=True)
def comp(gx,gy):
    e=cv2.remap(E.astype('f4'),xx-gx,yy-gy,cv2.INTER_LINEAR); rs=cv2.remap(RES.astype('f4'),xx-gx*.35,yy-gy*.35,cv2.INTER_LINEAR); k=np.clip(np.hypot(gx,gy)/2.2,0,1); return (e*SHD+rs)*m*k+P*(1-m*k)
cv2.imwrite('work/gaze.jpg',np.vstack([np.hstack([cv2.resize(comp(*g).clip(0,255),None,fx=3,fy=3,interpolation=3) for g in r]) for r in (((0,0),(5,0)),((-5,0),(0,3)),((8,-1),(-8,-2)))]+[cv2.resize(np.hstack([E,sheet[-100:-8,4:328,:3].astype('f4')]).clip(0,255),None,fx=3,fy=3)])[...,::-1])
# mouth: rest picture with the mask as alpha
sil=np.load('work/m_main.npz')['alpha'].astype('f4'); hz=np.load('work/hair.npz'); sk=(sil>.9)&(hz['ca']<.1); di=nd.distance_transform_edt(sk)[MB[1]:MB[3],MB[0]:MB[2]]
Y,X=np.mgrid[MB[1]:MB[3],MB[0]:MB[2]].astype('f4'); st=lambda x,a,b:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
mask=np.maximum(st(Y,612,634),st(Y,556,574)*st(66-np.abs(X-555),0,16))*st(876-Y,4,34)*st(X-352,6,60)*st(760-X,6,60)*st(di,4,14)
Image.fromarray(al(PH[MB[1]:MB[3],MB[0]:MB[2]],mask).round().astype('u1')).save('out/mouth-1.webp',quality=93,method=6,exact=True); cv2.imwrite('work/mask.jpg',np.hstack([PH[MB[1]:MB[3],MB[0]:MB[2]][...,::-1],np.repeat(mask[...,None]*255,3,2)]))
