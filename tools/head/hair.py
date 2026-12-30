import numpy as np,cv2
from ras import *; import ov
from scipy import ndimage as nd
rng=np.random.default_rng(7)
im=cv2.imread('work/v_main.png')[:,:,::-1]/255.; H,W=im.shape[:2]; m=np.load('work/m_main.npz'); al=m['alpha'].astype(float); seg=m['seg'].astype(float); Zf=np.load('work/z.npz'); zz=Zf['zz']; ZM=Zf['Z']
lin=np.where(im<.04045,im/12.92,((im+.055)/1.055)**2.4); lum=lin@[.2,.7,.1]; yy,xx=np.mgrid[:H,:W]
sat=(im[...,0]-im[...,2])/(im.max(-1)+1e-3)
# --- mattes
med=np.median(lum[(seg[...,3]>.98)&(seg[...,1]<.01)]); hl=np.median(lum[(seg[...,1]>.95)]); print('skin',med,'hair',hl)
dark=np.clip((.62*med-lum)/(.62*med-.30*med),0,1)
F=np.load('work/lm.npz'); V=ov.verts('main'); G,g=ov.G,ov.g; grp=lambda n:G[g.index(n)]>.5
core=np.zeros((H,W),'u1'); pv,_=ov.project(V,'main')
for n in ['left_orbital_region','right_orbital_region','nose_region','upper_lip_region','lower_lip_region','chin_region','left_cheek_region','right_cheek_region','middle_brow_region','left_infraorbital_region','right_infraorbital_region']: cv2.fillConvexPoly(core,cv2.convexHull(pv[grp(n)].astype('i4')),1)
hs=cv2.GaussianBlur(seg[...,1],(0,0),2); nearh=cv2.dilate((hs>.12).astype('u1'),np.ones((3,3)),iterations=9)>0
nape=(yy>560)&(yy<742)&((xx>742)|(xx<372))&(cv2.GaussianBlur(lum,(0,0),1.2)<.33*med)
ha=np.where((hs>.9)&(core==0),1,0)+np.where((hs<=.9)&nearh&(core==0)|((hs>.9)&(core>0)),dark*np.clip(hs*6-.4,0,1),0); ha=np.maximum(ha,nape*1.)
ears=np.zeros((H,W),'u1')
ha=cv2.GaussianBlur(np.clip(ha,0,1),(0,0),.8)*al*np.clip((742-yy)/45,0,1)
lab,nn=nd.label(ha>.4); sz=nd.sum(ha>.4,lab,range(1,nn+1)); keep=np.isin(lab,1+np.where(sz>250)[0]); ha*=cv2.dilate(keep.astype('u1'),np.ones((5,5)))
skin=(sat>.3)&(cv2.GaussianBlur(lum,(0,0),2)>.10*1); cl=((al>.5)&(yy>742)&~((cv2.GaussianBlur(sat,(0,0),1.5)>.27)&(xx>395)&(xx<745)&(yy<1125))).astype('u1')
lab,nn=nd.label(cl); cl=(lab==1+np.argmax(nd.sum(cl,lab,range(1,nn+1)))).astype('u1'); cl=nd.binary_fill_holes(cv2.morphologyEx(cl,cv2.MORPH_CLOSE,np.ones((5,5)))).astype(float); ca=cv2.GaussianBlur(cl,(0,0),1.0)*np.where(yy>742,al,0)
ring=(yy<345)&(cv2.dilate((ha>.5).astype('u1'),np.ones((3,3)),iterations=16)>0)&(nd.distance_transform_edt(al>.03)<34)
ha=np.where(ring,np.maximum(ha,al),ha)
cv2.imwrite('work/mattes.jpg',(np.hstack([ha,ca,al-ha-ca])*255).clip(0,255).astype('u1'))
# --- flow of the hair in the photo
gx=cv2.Sobel(cv2.GaussianBlur(np.log(lum+.01),(0,0),1.1),cv2.CV_64F,1,0); gy=cv2.Sobel(cv2.GaussianBlur(np.log(lum+.01),(0,0),1.1),cv2.CV_64F,0,1); w=(ha>.7)*1.; w=cv2.erode(w,np.ones((5,5)))
J=[cv2.GaussianBlur(a*w,(0,0),6) for a in (gx*gx,gx*gy,gy*gy)]; th=.5*np.arctan2(2*J[1],J[0]-J[2])+np.pi/2; coh=np.sqrt((J[0]-J[2])**2+4*J[1]**2)/(J[0]+J[2]+1e-6)
# smooth prior: away from the parting, then down
px,py=522,205; dx,dy=xx-px,yy-py; pr=np.arctan2(np.maximum(dy,0)*1.0+60+.0*dx,dx*1.0+1e-3); c2,s2=np.cos(2*th)*coh+.18*np.cos(2*pr),np.sin(2*th)*coh+.18*np.sin(2*pr)
c2,s2=[cv2.GaussianBlur(a*(ha>.4),(0,0),4) for a in (c2,s2)]; th=.5*np.arctan2(s2,c2); dirx,diry=np.cos(th),np.sin(th); fl=np.sign(dirx*np.cos(pr)+diry*np.sin(pr)); dirx*=fl; diry*=fl
# --- depth of the visible hair: smooth, never inside the head
k=(ha>.6)*1.; zs=cv2.GaussianBlur(zz*k,(0,0),5)/np.maximum(cv2.GaussianBlur(k,(0,0),5),1e-3); zz_d=cv2.GaussianBlur((zz-zs)*k,(0,0),1.5); zh=np.where(k>0,zs+zz_d,zs)
# where the matte ends, keep the nearest depth
idx=nd.distance_transform_edt(ha<.6,return_distances=False,return_indices=True); zh=np.where(ha<.6,zh[tuple(idx)],zh)
zh=np.where((ZM>0)&(zh>ZM-.004),ZM-.004,zh)
R,t,f,c=ov.view('main'); unp=lambda x,y,z_:(np.stack([(x-c[0])/f*z_,(y-c[1])/f*z_,z_],-1)-t)@R
def at(a,x,y):
    x,y=np.asarray(x,'f4').ravel(),np.asarray(y,'f4').ravel(); n=len(x); w=8192; p=(-n)%w
    return cv2.remap(np.asarray(a,'f4'),np.pad(x,(0,p),constant_values=-99).reshape(-1,w),np.pad(y,(0,p),constant_values=-99).reshape(-1,w),cv2.INTER_LINEAR,borderValue=0).ravel()[:n]
# --- strands you can see in the photo
NP=10; cand=np.argwhere(ha>.55); S=[]; dens=np.zeros((H,W)); order=rng.permutation(len(cand))[:26000]
P0=cand[order][:,::-1]+rng.random((len(order),2))-.5; L=rng.uniform(50,190,len(P0)); 
def trace(P,L,sg,n=24):
    out=[P.copy()]; alive=np.ones(len(P),bool); pdx=None
    for i in range(n):
        dx_=at(dirx,*P.T); dy_=at(diry,*P.T)
        nr=np.hypot(dx_,dy_)+1e-6; d=np.stack([dx_/nr,dy_/nr],1)*sg
        if pdx is not None: d=d*.6+pdx*.4; d/=np.linalg.norm(d,axis=1,keepdims=True)
        q=P+d*(L/n)[:,None]; alive&=at(ha,*q.T)>.35; P=np.where(alive[:,None],q,P); pdx=d; out.append(P.copy())
    return np.stack(out,1)
A=trace(P0,L*rng.uniform(.3,.7,len(L)),-1)[:,::-1]; B=trace(P0,L*.5,1); T=np.concatenate([A[:,:-1],B],1)
seg_=np.linalg.norm(np.diff(T,axis=1),axis=2); cum=np.concatenate([np.zeros((len(T),1)),np.cumsum(seg_,1)],1); tot=cum[:,-1]; good=np.where(tot>34)[0]
occ=np.zeros((H//3+2,W//3+2)); keepS=[]
for i in good:
    u=np.linspace(0,tot[i],NP); q=np.stack([np.interp(u,cum[i],T[i,:,0]),np.interp(u,cum[i],T[i,:,1])],1); cells=tuple((q[:,::-1]/3).astype(int).T)
    if occ[cells].mean()>1.6: continue
    occ[cells]+=1; keepS.append(q)
    if len(keepS)>=5200: break
Q=np.array(keepS); print('visible strands',len(Q)); u=np.linspace(0,1,NP)
zq=np.stack([at(zh,*Q[:,i].T) for i in range(NP)],1); zq=nd.gaussian_filter1d(zq,1.,axis=1); off=rng.uniform(-.0012,.0045,len(Q))[:,None]+rng.normal(0,.0008,(len(Q),1))*np.sin(np.pi*u)
VS=unp(Q[...,0],Q[...,1],zq+off)
# --- strands behind and at the sides, grown from the scalp
rest=V; N=normals(V,ov.z['triangles']); ex=grp('skin_exterior')&~grp('ears')&~grp('hockey_mask'); ear=V[grp('ears')]
top=V[:,1].max(); eyeY=0.; cen=np.array([0,.035,-.055+0*V[:,2].mean()]); 
hairline=lambda p:np.where(p[:,2]>.02,.075,np.interp(p[:,2],[-.12,-.05,-.015,.02],[-.075,-.045,.0,.055]))
sc=ex&(V[:,1]>hairline(V))&(V[:,1]>-.09)&(V[:,2]<.055); tri=ov.z['triangles']; ts=tri[sc[tri].all(1)]; ar=np.linalg.norm(np.cross(V[ts[:,1]]-V[ts[:,0]],V[ts[:,2]]-V[ts[:,0]]),axis=1); pick=rng.choice(len(ts),3600,p=ar/ar.sum()); b=rng.dirichlet([1,1,1],3600); rp=(V[ts[pick]]*b[...,None]).sum(1); rn=(N[ts[pick]]*b[...,None]).sum(1); rn/=np.linalg.norm(rn,axis=1,keepdims=True)
print('scalp',sc.sum(),'top',top,'cen',cen, 'V z',V[:,2].min(),V[:,2].max())
from scipy.spatial import cKDTree
kt=cKDTree(V[ex|grp('ears')]); KN=N[ex|grp('ears')]; KV=V[ex|grp('ears')]
crown=np.array([.0,.13,-.09]); nst=18; pos=rp.copy(); path=[pos.copy()]; Ln=np.interp(rp[:,1],[-.08,0,.06,.13],[.045,.062,.085,.10])*rng.uniform(.8,1.15,len(rp)); hgt=np.interp(rp[:,1],[-.08,-.02,.05,.12],[.010,.02,.026,.024])*rng.uniform(.25,1.0,len(rp))**.6
fa=rng.normal(0,.16,(len(rp),1))
for i in range(nst):
    dd,j=kt.query(pos,k=4); wj=1/(dd+1e-4); wj/=wj.sum(1,keepdims=True); n_=(KN[j]*wj[...,None]).sum(1); n_/=np.linalg.norm(n_,axis=1,keepdims=True); surf=(KV[j]*wj[...,None]).sum(1); h=((pos-surf)*n_).sum(1)
    away=pos-crown; away[:,1]*=.3; away/=np.linalg.norm(away,axis=1,keepdims=True)+1e-6; side=np.sign(pos[:,:1]); fl_=away*.55+np.array([0,-1.,0])*np.clip(1.2-(pos[:,1:2]-.0)*8,.25,1.2)+np.array([0,0,-.35])*(np.abs(pos[:,:1])>.05); fl_=fl_+np.cross(n_,fl_)*fa
    fl_-=n_*(fl_*n_).sum(1,keepdims=True); fl_/=np.linalg.norm(fl_,axis=1,keepdims=True)+1e-6; e=(hgt*np.sin(np.clip((i+1.5)/nst*2.2,0,np.pi/2))-h)[:,None]
    pos=pos+(Ln/nst)[:,None]*fl_+n_*np.clip(e*.5,-.004,.006); path.append(pos.copy())
P_=np.stack(path,1); ii=np.linspace(0,nst,NP); BS=np.stack([[P_[:,:,k][:,int(a)]*(1-a%1)+P_[:,:,k][:,min(nst,int(a)+1)]*(a%1) for a in ii] for k in range(3)],-1).transpose(1,0,2)
# keep those that don't cover the face or stick out past the photo's outline from the front
pp,dp=ov.project(BS.reshape(-1,3),'main'); ins=(at(cv2.dilate(ha,np.ones((3,3))),*pp.T)>.3)|((at(ZM,*pp.T)>0)&(dp>at(ZM,*pp.T)+.004)&(at(ha,*pp.T)<.3)); ins=ins.reshape(len(BS),NP); behind=dp.reshape(len(BS),NP)>=(at(np.where(ha>.5,zh,0),*pp.T).reshape(len(BS),NP)); lenk=np.where(ins.all(1),NP,np.argmin(ins,1)); ok=lenk>=5
for i in np.where(ok&(lenk<NP))[0]: k_=lenk[i]; uu=np.linspace(0,k_-1,NP); BS[i]=np.stack([np.interp(uu,range(NP),BS[i,:,a]) for a in range(3)],1)
BS=BS[ok]; print('back strands',len(BS))
np.savez('work/hair.npz',VS=VS.astype('f4'),BS=BS.astype('f4'),Q=Q.astype('f4'),ha=ha.astype('f4'),ca=ca.astype('f4'),zh=zh.astype('f4'))
vis=(im*255).astype('u1')[:,:,::-1].copy()
for q in Q[:5200:3]: cv2.polylines(vis,[(q*8).astype('i4')],False,tuple(int(x) for x in rng.integers(60,255,3)),1,cv2.LINE_AA,3)
qq,_=ov.project(BS.reshape(-1,3),'main'); vb=(im*255).astype('u1')[:,:,::-1].copy()
for q in qq.reshape(len(BS),NP,2)[::3]: cv2.polylines(vb,[(q*8).astype('i4')],False,(0,255,120),1,cv2.LINE_AA,3)
cv2.imwrite('work/hair.jpg',np.hstack([vis,vb])[80:780])
