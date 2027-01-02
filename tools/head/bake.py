import numpy as np,cv2
from ras import *; import ov
from scipy import ndimage as nd
SZ=2048; z=ov.z; F=z['triangles']; uv=z['triangle_uvs']; g=ov.g; G=ov.G; grp=lambda n:G[g.index(n)]>.5
sk=grp('skin')[F].all(1); FS=F[sk]; P=(uv[sk]*[1,-1]*SZ+[0,SZ]).astype('f8'); I,B,_=raster(P,np.zeros((len(P),3)),FS,SZ,SZ)
ok=I>=0; f=FS[I[ok]]; b=B[ok]; interp=lambda a:(a[f]*b.reshape(b.shape+(1,)*(a.ndim-1))).sum(1)
def sh(n): x,y,zz=n.T; return np.stack([np.ones_like(x),x,y,zz,x*y,y*zz,3*zz**2-1,x*zz,x*x-y*y],1)
rgb2l=lambda c:np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4); l2s=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
Nm=interp(normals(ov.verts('main'),F)); Nm/=np.linalg.norm(Nm,axis=1,keepdims=True)
def remap(a,x,y,it,**k):
    n=len(x); w=8192; h=-(-n//w); X=np.zeros(h*w,'f4')-9; Y=X.copy(); X[:n]=x; Y[:n]=y; o=cv2.remap(a,X.reshape(h,w),Y.reshape(h,w),it,**k); return o.reshape((h*w,)+o.shape[2:])[:n]
views={}
for n in ['main','above','park','suit']:
    im=rgb2l(cv2.imread(f'work/v_{n}.png')[:,:,::-1]/255.); H,W=im.shape[:2]; m=np.load(f'work/m_{n}.npz'); seg=m['seg']
    V=ov.verts(n); p,d=ov.project(V,n); up=2; I2,B2,Z=raster(p[F]*up,d[F],F,H*up,W*up)
    R,t,_,_=ov.view(n); N=normals(V,F); q=interp(V); pq,dq=ov.project(q,n); nn=interp(N); nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    vd=q@R.T+t; cos=-((nn@R.T)*vd).sum(1)/np.linalg.norm(vd,axis=1)
    mx,my=pq.T.astype('f4'); zb=remap(Z.astype('f4'),mx*up-.5,my*up-.5,cv2.INTER_NEAREST,borderValue=0)
    vis=(dq<zb+.0025)&(cos>.12)
    s=seg[...,3]+seg[...,2]; s=cv2.erode(s.astype('f4'),np.ones((3,3)),iterations=max(1,int(W/370))); hair=cv2.dilate(seg[...,1],np.ones((3,3)),iterations=max(2,int(W/300)))
    s=np.clip(s-1.2*hair,0,1); s=cv2.GaussianBlur(s,(0,0),W/500)
    lum=cv2.GaussianBlur(im@[.2,.7,.1],(0,0),W/600); face=(seg[...,3]>.9)&(seg[...,1]<.02); med=np.median(lum[face]); near=cv2.dilate((seg[...,1]>.15).astype('u1'),np.ones((3,3)),iterations=W//28)
    sat=(im[...,0]-im[...,2])/(im.max(-1)+1e-3)
    far=nd.distance_transform_edt(~((seg[...,1]>.3)|((lum<.42*med)&(near>0)&(seg[...,3]<.98)))); s=s*np.clip((far-W/220)/(W/45),0,1)
    if n!='main': s=s*(seg[...,3]>.5)
    else:
        hz=np.load('work/hair.npz'); ke=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
        s=np.where((cv2.erode(m['alpha'].astype('f4'),ke(3))>.9),1.,0)*(hz['ha']<.8)*(cv2.dilate(hz['ca'],ke(6))<.05); s=cv2.GaussianBlur(cv2.erode(s.astype('f4'),ke(1)),(0,0),1.2)
    rm=lambda a:remap(a.astype('f4'),mx-.5,my-.5,cv2.INTER_CUBIC,borderValue=0)
    c=rm(im); w=np.where(vis,rm(s.astype('f4')).clip(0,1)*np.clip((cos-.12)/.5,0,1)**1.5,0); views[n]=(c.clip(1e-4,1),w); print(n,(w>.05).mean())
tex=lambda a,fill=0:(lambda o:(o.__setitem__(ok,a),o)[1])(np.full((SZ,SZ)+a.shape[1:],fill,'f4'))
cm,wm=views['main']; A=sh(Nm)[:,:9]
# light on the skin in the headshot: 9 numbers per colour channel, fitted on plain skin
seg0=np.load('work/m_main.npz')['seg']; sel=(wm>.7)&(cm@[.2,.7,.1]>.45*np.median(cm[wm>.7]@[.2,.7,.1])); X=A[sel]; al0=np.median(cm[sel],0); w_=np.ones(len(X))
for _ in range(12):
    SHc=np.linalg.solve((X*w_[:,None]).T@X+np.eye(9)*len(X)*4e-3*np.array([0,1,1,1,3,3,3,3,3]),(X*w_[:,None]).T@(cm[sel]/al0)); e=(X@SHc-cm[sel]/al0).mean(1); w_=1/(1+(e/.08)**2)
shade=np.clip(A@SHc,.16,3); print('sh',SHc.round(2)[:,1],'albedo',al0, 'shade',np.percentile(shade[sel].mean(1),[2,50,98]))
def pull(c,k):
    if min(k.shape)<=2: return c/np.maximum(k,1e-6)[...,None]
    h=lambda a:cv2.resize(a,(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA); c2,k2=h(c),h(k); k3=np.clip(k2*4,0,1); low=pull(c2/np.maximum(k2,1e-6)[...,None]*k3[...,None],k3)
    lo=cv2.resize(low.astype('f4'),(c.shape[1],c.shape[0]),interpolation=cv2.INTER_LINEAR); return c+lo*(1-k)[...,None]
am=cm/shade; C=tex(am); W0=tex(np.clip(wm*7,0,1)); W0=cv2.GaussianBlur(W0,(0,0),5)*(W0>0); K=W0.copy(); C=C*K[...,None]
sm=lambda a,q=8:cv2.resize(cv2.resize(a.astype('f4'),(SZ//q,SZ//q),interpolation=cv2.INTER_AREA),(SZ,SZ),interpolation=cv2.INTER_LINEAR)
def lowp(a,k,sg):
    r=lambda q:cv2.resize(q.astype('f4'),(256,256),interpolation=cv2.INTER_AREA); n_=cv2.GaussianBlur(r(a*k[...,None]),(0,0),sg); d_=cv2.GaussianBlur(r(k),(0,0),sg); return cv2.resize(n_/np.maximum(d_,1e-4)[...,None],(SZ,SZ),interpolation=cv2.INTER_LINEAR)
lowm=np.log(np.clip(pull(np.where(K[...,None]>.98,C,0),(K>.98)*1.).astype('f4'),1e-3,2)); lowm=cv2.resize(cv2.GaussianBlur(cv2.resize(lowm,(256,256),interpolation=cv2.INTER_AREA),(0,0),5),(SZ,SZ))
for n in ['suit','above','park']:
    c,w=views[n]; a_=tex(np.log(c/shade)); ww=tex(np.clip(w*2.5,0,1)); c2=np.exp(np.clip(a_-lowp(a_,ww,3.2),-.6,.35)+lowm); ww=cv2.GaussianBlur(ww,(0,0),6)*(ww>0)*(1-K); C+=c2*ww[...,None]; K+=ww
C=C/np.maximum(K,1e-4)[...,None]
# mirror what only one side shows
mi=z['mirror_indices']; uvv=np.zeros((len(ov.T),2)); uvv[F[sk].ravel()]=uv[sk].reshape(-1,2); mu=interp(uvv[mi]); mm=((mu*[1,-1]*SZ+[0,SZ])-.5).astype('f4')
CM=remap(C*K[...,None],mm[:,0],mm[:,1],cv2.INTER_LINEAR); KM=remap(K,mm[:,0],mm[:,1],cv2.INTER_LINEAR)
CM=CM/np.maximum(KM,1e-4)[:,None]; km=tex(KM*.9)*(1-K); C=(C*K[...,None]+tex(CM)*km[...,None]); K=K+km; C/=np.maximum(K,1e-4)[...,None]; K=np.clip(K,0,1)
# fill the rest: pull-push
base=al0*[.97,.95,.95]; far=nd.distance_transform_edt(K<.3); full=pull(C*K[...,None],K).astype('f4'); mixf=np.clip((far-30)/160,0,1)[...,None]; full=np.clip(full*(1-mixf)+base*mixf,1e-3,1.5); alb=full; full=full*tex(shade)
hz=np.load('work/hair.npz'); hb=cv2.GaussianBlur(cv2.erode(hz['ha'].astype('f4'),np.ones((3,3)),iterations=14),(0,0),7); qm,_=ov.project(interp(ov.verts('main')),'main'); hh=remap(hb,qm[:,0].astype('f4'),qm[:,1].astype('f4'),cv2.INTER_LINEAR,borderValue=0); full=full*(1-.8*np.clip(tex(np.clip(hh*1.8,0,1))*(1-tex(np.clip(wm*7,0,1))),0,1))[...,None]
np.savez('work/skin.npz',alb=alb.astype('f2'),SH=SHc,lin=full.astype('f2'),K=K.astype('f2'),ok=ok)
cv2.imwrite('work/skin.png',(l2s(full)*255).clip(0,255).astype('u1')[:,:,::-1])
cv2.imwrite('work/skin_s.jpg',np.hstack([cv2.resize((l2s(full)*255).clip(0,255).astype('u1')[:,:,::-1],(1000,1000)),cv2.cvtColor(cv2.resize((K*255).astype('u1'),(1000,1000)),cv2.COLOR_GRAY2BGR)]))
