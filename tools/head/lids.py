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
so=sub(sock); d=nd.distance_transform_edt(so<.5); edge=np.exp(-(np.maximum(d-1,0)/3.2)**2); lash=np.array([34,36,48.]); fill=fill*(1-.86*edge[...,None])+lash*.86*edge[...,None]; fill=np.where((so>.5)[...,None],np.array([40,42,58.]),fill)
crease=np.exp(-((d-25)/2.2)**2)*.10; fill*=1-crease[...,None]
a=cv2.GaussianBlur((sub(inv)).astype('f4'),(0,0),4); a=np.clip(a*1.25,0,1)*np.clip(sub(M)/.0012,0,1); a=np.maximum(a,(so>.5)*1.); a=cv2.GaussianBlur(a.astype('f4'),(0,0),1.5)
cv2.imwrite('out/lids.png',np.dstack([fill,a*255]).clip(0,255).astype('u1')); np.save('work/lidbox.npy',np.array([x0,y0,x1,y1])/SZ); cv2.imwrite('work/lid.jpg',np.vstack([src,fill,fill*a[...,None]+src*(1-a[...,None])]))
