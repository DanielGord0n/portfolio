# skin for the closed eye: the lid without the lashes and eye edge that the open photo leaves on it
import numpy as np,cv2; from ras import *; import ov
from scipy import ndimage as nd
SZ=2048; z=ov.z; F=z['triangles']; uv=z['triangle_uvs']; g=ov.g; G=ov.G; grp=lambda n:G[g.index(n)]>.5
sk=grp('skin')[F].all(1); FS=F[sk]; P=(uv[sk]*[1,-1]*SZ+[0,SZ]).astype('f8'); I,B,_=raster(P,np.zeros((len(P),3)),FS,SZ,SZ); ok=I>=0; f=FS[I.clip(0)]; it=lambda a:(a[f]*B.reshape(B.shape+(1,)*(a.ndim-1))).sum(2)*(ok if a.ndim==1 else ok[...,None])
V=ov.verts('main'); fit=np.load('work/fit.npz'); J=z['template_joint_positions']+np.tensordot(fit['identity'],z['joint_identity_basis'],1)-fit['C']
Q=it(V); s=cv2.imread('work/skin.png').astype('f4'); sock=it(G[g.index('eye_sockets')].astype(float)); print('sock px',(sock>.5).sum())
ox=np.load('models/gnm-v4/v4_0/gnm_openxr_head.npz',allow_pickle=True); n=[str(x) for x in ox['expression_names']]; mv=np.linalg.norm(ox['expression_basis'][n.index('eyes_closed_l')]+ox['expression_basis'][n.index('eyes_closed_r')],axis=1); M=it(mv)
bad=(ok&(nd.distance_transform_edt(sock<.4)<26)&(M>.0006))|(sock>.4); bad=cv2.dilate(bad.astype('u1'),np.ones((5,5)))>0
box=np.argwhere(bad); print(box.min(0),box.max(0),'maxmove',mv.max())
np.save('work/M.npy',M.astype('f4')); y0,x0=box.min(0)-40; y1,x1=box.max(0)+40; dbg=np.hstack([s[y0:y1,x0:x1],cv2.cvtColor(((sock[y0:y1,x0:x1]*127)+bad[y0:y1,x0:x1]*100).astype('u1'),cv2.COLOR_GRAY2BGR).astype('f4'),cv2.applyColorMap((M[y0:y1,x0:x1]/mv.max()*255).astype('u1'),2).astype('f4')]); cv2.imwrite('work/lid.jpg',dbg)
up=bad&(np.indices(bad.shape)[0]<1e9); s0=s.copy(); inv=cv2.dilate(bad.astype('u1'),np.ones((3,3)),iterations=3)>0; inv|=(s.mean(2)<92)&(cv2.dilate(bad.astype('u1'),np.ones((3,3)),iterations=14)>0)
sub=lambda a:a[y0:y1,x0:x1]; src=sub(s); hole=sub(inv); w=(~hole).astype('f4')
def pull(c,k):
    if min(k.shape)<=3: return c/np.maximum(k,1e-6)[...,None]
    h=lambda a:cv2.resize(a,(max(1,a.shape[1]//2),max(1,a.shape[0]//2)),interpolation=cv2.INTER_AREA); c2,k2=h(c),h(k); k3=np.clip(k2*3,0,1); lo=pull(c2/np.maximum(k2,1e-6)[...,None]*k3[...,None],k3); return c+cv2.resize(lo.astype('f4'),(c.shape[1],c.shape[0]),interpolation=cv2.INTER_CUBIC)*(1-k)[...,None]
fill=cv2.GaussianBlur(pull(src*w[...,None],w),(0,0),3); fill=fill*np.array([.985,.97,.985]); 
# a little skin grain, borrowed from the cheek
ch=s0[880:880+110,640:640+240]; gr=ch-cv2.GaussianBlur(ch,(0,0),5); gr=np.vstack([gr,gr[::-1]]); gr=np.hstack([gr,gr[:,::-1],gr])[:src.shape[0],:src.shape[1]]; fill=fill+gr*.8
so=sub(sock); d=nd.distance_transform_edt(so<.5); edge=np.exp(-(np.maximum(d-3,0)/4.2)**2); lash=np.array([34,36,48.]); fill=fill*(1-.86*edge[...,None])+lash*.86*edge[...,None]; side_=np.zeros(so.shape); xx_=np.indices(so.shape)[1]; ls=np.zeros(so.shape,'f4'); rg=np.random.default_rng(5); L0,n0_=nd.label(so>.5)
for k_ in range(1,n0_+1):
    cc,_=cv2.findContours((L0==k_).astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cc=max(cc,key=len)[:,0].astype(float); m0=cc.mean(0); inner=1 if m0[0]<so.shape[1]/2 else -1; hw=np.ptp(cc[:,0])/2
    for _q in range(420):
        p_=cc[rg.integers(len(cc))]; a_=(p_-m0)/hw; out_=-a_[0]*inner
        if out_<-.75 or abs(a_[1])>2: continue
        L_=(7+6*np.clip(out_+.3,0,1))*rg.uniform(.6,1.15); di=np.array([a_[0]*.8-inner*.25+rg.normal(0,.12),a_[1]*1.3]); di/=np.linalg.norm(di)+1e-6; mm=np.zeros(so.shape,'u1'); prev=p_
        for i_ in range(5):
            q_=p_+di*L_*(i_+1)/5+np.array([-inner*.25*(i_**2)*.25,0]); cv2.line(mm,tuple(int(v*16) for v in prev),tuple(int(v*16) for v in q_),int(255*(1-i_/8)),2 if i_<3 else 1,cv2.LINE_AA,4); prev=q_
        ls=np.maximum(ls,mm/255.)
fill=fill*(1-ls[...,None]*.85)+lash*.85*ls[...,None]; fill=np.where((so>.5)[...,None],np.array([40,42,58.]),fill)
lb_,_n=nd.label(so>.5); cy=np.zeros(so.shape); ix=nd.distance_transform_edt(so<.5,return_distances=False,return_indices=True); near_=lb_[tuple(ix)]
for k_ in range(1,_n+1): cy[near_==k_]=np.where(lb_==k_)[0].mean()
yy_=np.indices(so.shape)[0]; upw=np.clip((cy-yy_-14)/22,0,1); crease=np.exp(-((d-25)/3.2)**2)*.2*upw; fill*=1-crease[...,None]; fill*=(1-.13*np.exp(-(d/17)**2)*np.clip((cy-yy_)/12+.5,0,1))[...,None]
a=cv2.GaussianBlur((sub(inv)).astype('f4'),(0,0),4); a=np.clip(a*1.25,0,1)*np.clip(sub(M)/.0012,0,1); a=np.maximum(a,(so>.5)*1.); a=cv2.GaussianBlur(a.astype('f4'),(0,0),1.5)
cv2.imwrite('out/lids.png',np.dstack([fill,a*255]).clip(0,255).astype('u1')); np.save('work/lidbox.npy',np.array([x0,y0,x1,y1])/SZ); cv2.imwrite('work/lid.jpg',np.vstack([src,fill,fill*a[...,None]+src*(1-a[...,None])]))
