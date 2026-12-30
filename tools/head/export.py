import numpy as np,cv2,json,gzip,sys
from ras import *; import ov
from scipy import ndimage as nd
rng=np.random.default_rng(3)
z=ov.z; Fc=z['triangles']; uv=z['triangle_uvs']; G=ov.G; g=ov.g; grp=lambda n:G[g.index(n)]>.5; V=ov.verts('main').astype('f8'); H,W=1402,1122
hz=np.load('work/hair.npz'); ha,ca,zh=hz['ha'].astype(float),hz['ca'].astype(float),hz['zh'].astype(float); zz=np.load('work/z.npz')['zz']; al=np.load('work/m_main.npz')['alpha']
R,t,f,c=ov.view('main'); unp=lambda x,y,zq:(np.stack([(x-c[0])/f*zq,(y-c[1])/f*zq,zq],-1)-t)@R
fit=np.load('work/fit.npz'); J=z['template_joint_positions']+np.tensordot(fit['identity'],z['joint_identity_basis'],1)-fit['C']
px,_=ov.project(V,'main'); smp=lambda a,p:nd.map_coordinates(a,[p[:,1].clip(0,H-1),p[:,0].clip(0,W-1)],order=1)
# ---- faces kept
skin,ext,mat=grp('skin'),grp('eye_exteriors'),None
dead=skin&(px[:,1]>850)&((smp(cv2.erode(ca,np.ones((9,9))),px)>.6)|(smp(al.astype(float),px)<.3)|(px[:,1]>1330)|(px[:,0]<0)|(px[:,0]>W-1))
N=normals(V,Fc); back=skin&(V[:,2]<-.125)&(V[:,1]>-.12)
# only the outer layer of the eye is drawn
outs=skin&((smp(al.astype(float),px)<.6)|(smp(cv2.dilate(ca,np.ones((3,3))),px)>.02)&(np.abs(px[:,0]-570)>190))&(px[:,1]>800)
keep=~(grp('eye_interiors')[Fc].any(1))&~outs[Fc].any(1)&~dead[Fc].all(1)&~back[Fc].all(1); F_,U_=Fc[keep],uv[keep]
key=np.round(np.concatenate([F_.reshape(-1,1),np.round(U_.reshape(-1,2)*65535)],1)).astype('i8'); u,inv=np.unique(key,axis=0,return_inverse=True); src=u[:,0]; UV=u[:,1:]/65535; UV=np.stack([UV[:,0],1-UV[:,1]],1); idx=inv.reshape(-1,3)
# order: skin, then the rest, so each material is one draw
mats=np.where(skin[src],0,np.where(ext[src]&grp('left_eye')[src],1,np.where(ext[src],2,np.where(grp('tongue')[src],4,3)))); fm=mats[idx[:,0]]; o=np.argsort(fm,kind='stable'); idx=idx[o]; fm=fm[o]; cnt=[int((fm==k).sum()*3) for k in range(5)]
used=np.unique(src); re=-np.ones(len(V),int); re[used]=np.arange(len(used)); src=re[src]; P=V[used]; print('verts',len(P),'render verts',len(UV),'tris',len(idx))
pr,dr=ov.project(V,'main'); FK=Fc[keep]; RI_,_,RZ=raster(pr[FK],dr[FK],FK,H,W); eyeF=ext[FK].all(1); LID=[]
for j in (2,3):
    q,_=ov.project(J[j:j+1],'main'); xc=int(q[0,0]); col=[y for y in range(int(q[0,1])-40,int(q[0,1])+40) if RI_[y,xc]>=0 and eyeF[RI_[y,xc]]]; a,b=min(col),max(col); e=[]
    for y,s_ in ((a-1,-1),(b+1,1)):
        w3=unp(np.array([xc+.5]),np.array([y+.5]),np.array([RZ[y,xc]]))[0]; cand=np.where(skin&(np.linalg.norm(V-w3,axis=1)<.004))[0]; e.append(int(re[cand[np.argmin(np.linalg.norm(V[cand]-w3,axis=1))]])); print('lid',a,b,V[used][e[-1]].round(4),w3.round(4))
    LID+=e
sw=z['skinning_weights'][:,used]; mi=z['mirror_indices']
# scalp: dark roots under the hair
hl=lambda p:np.where(p[:,2]>.02,.09,np.interp(p[:,2],[-.14,-.085,-.06,-.03,.02],[-.085,-.04,.02,.045,.085])); roots=np.clip((V[:,1]-hl(V))/.012,0,1)*skin*(~grp('ears')); roots=np.maximum(roots,0)[used]
inside=np.clip((grp('mouth_sock')|((G[g.index('skin')]>.5)&~grp('skin_exterior')&~grp('eye_sockets'))).astype(float),0,1)[used]; gum=G[g.index('gums')][used]
lowt=grp('lower_teeth_and_gums')[used]; attr=np.stack([sw[0],roots,np.where(lowt,1,inside),gum],1)
mid=np.abs(V[:,0])<.0016; ul=np.where(grp('upper_lip')&mid&(V[:,2]>V[grp('upper_lip')&mid][:,2].max()-.006))[0]; ll=np.where(grp('lower_lip')&mid&(V[:,2]>V[grp('lower_lip')&mid][:,2].max()-.006))[0]; LIP=[int(re[ul[np.argmin(V[ul,1])]]),int(re[ll[np.argmax(V[ll,1])]])]; print('lips',V[used][LIP].round(4))
# ---- the shapes the face can make
ox=np.load('models/gnm-v4/v4_0/gnm_openxr_head.npz',allow_pickle=True); names=[str(n) for n in ox['expression_names']]; X=ox['expression_basis'][:,used]; shp=[]; dv=[]; di=[]
skip={'tongue_left','tongue_right','jaw_sideways_left','jaw_sideways_right','cheek_suck_l','cheek_suck_r'}
for n,x in zip(names,X):
    if n in skip: continue
    m=np.linalg.norm(x,axis=1); k=np.where(m>7e-5)[0]; s=1.5e-5; shp.append([n,len(k),s]); di.append(np.diff(k,prepend=0).astype('u2')); dv.append(np.round(x[k]/s).astype('i2'))
print('shape data kB',sum(a.nbytes for a in dv+di)/1e3)
# ---- hair you see in the photo: a sheet that follows its depth
def fg(rgb,a,solid):
    k=(a>solid).astype('f4'); idxn=nd.distance_transform_edt(k<1,return_distances=False,return_indices=True); near=cv2.GaussianBlur(rgb[tuple(idxn)],(0,0),2.5); w=np.clip((a-.75)/.24,0,1)[...,None]; return rgb*w+near*(1-w)
im=cv2.imread('work/v_main.png')[:,:,::-1].astype('f4')
def sheet(a,depth,step,bend,outer,x0,y0,x1,y1):
    gx,gy=np.arange(x0,x1+step,step),np.arange(y0,y1+step,step); XX,YY=np.meshgrid(gx,gy); q=np.stack([XX.ravel(),YY.ravel()],1).astype(float); ok=smp(cv2.dilate(a,np.ones((2*step+1,)*2)),q)>.02
    zq=smp(depth,q); 
    if bend: d=smp(nd.distance_transform_edt(outer),q); zq=zq+bend*np.clip(1-d/60,0,1)**2
    P3=unp(q[:,0],q[:,1],zq); n=len(gx); A=np.arange(len(q)).reshape(len(gy),n); T=np.concatenate([np.stack([A[:-1,:-1],A[1:,:-1],A[:-1,1:]],-1).reshape(-1,3),np.stack([A[1:,:-1],A[1:,1:],A[:-1,1:]],-1).reshape(-1,3)]); T=T[ok[T].any(1)]; us=np.unique(T); r=-np.ones(len(q),int); r[us]=np.arange(len(us)); return P3[us],np.stack([(q[us,0]-x0)/(x1-x0),(q[us,1]-y0)/(y1-y0)],1),r[T]
ys,xs=np.where(ha>.02); hb=[int(xs.min())-4,int(ys.min())-4,int(xs.max())+5,int(ys.max())+5]; hb[2]=hb[0]+-(-(hb[2]-hb[0])//8)*8; hb[3]=hb[1]+-(-(hb[3]-hb[1])//8)*8
outside=(al>.35)|((ha>.35)); ed=nd.distance_transform_edt(outside); hk=(ha>.5)*1.; soft=cv2.GaussianBlur(zh*hk,(0,0),16)/np.maximum(cv2.GaussianBlur(hk,(0,0),16),1e-4); wE=np.clip(1-(ed-8)/45,0,1); far_=(cv2.dilate((ha>.5).astype('u1'),np.ones((3,3)),iterations=20)>0); zs=np.where(far_,cv2.GaussianBlur(zh,(0,0),3)*(1-wE)+soft*wE,zh); zs=cv2.GaussianBlur(zs,(0,0),2); HP,HU,HI=sheet(ha,zs,7,.028,outside,*hb)
hc=fg(im,ha,.93)
# over the forehead the photo's own pixels blend best; against the background the matte's grainy halo is cut off
inn=np.clip((nd.distance_transform_edt(al>.6)-14)/10,0,1)[...,None]; hc=hc*(1-inn)+im*inn; q_=np.clip((ha-.5)/.42,0,1); cut=q_*q_*(3-2*q_); i1=inn[...,0]; ht=cut*(1-i1)+ha*i1
lum=cv2.GaussianBlur(im.mean(2),(0,0),1.1); inside_=nd.distance_transform_edt(ha>.5); band=np.clip(1-(inside_-26)/22,0,1)*i1; dk=np.clip((128-lum)/46,0,1); dk=dk*dk*(3-2*dk); ht=ht*(1-band*(1-dk))
lb,n_=nd.label(ht>.06); sz=nd.sum(np.ones_like(ht),lb,np.arange(n_+1)); ht=np.where((lb>0)&(sz[lb]<900),0,ht)
tex=np.dstack([hc[:,:,::-1],ht*255])[hb[1]:hb[3],hb[0]:hb[2]].clip(0,255).astype('u1'); cv2.imwrite('out/hair.png',tex)
cs=cv2.GaussianBlur(np.where(ca>.5,zz,0),(0,0),5)/np.maximum(cv2.GaussianBlur((ca>.5)*1.,(0,0),5),1e-3); i2=nd.distance_transform_edt(ca<.5,return_distances=False,return_indices=True); cs=np.where(ca<.5,cs[tuple(i2)],cs)
cc=fg(im,ca,.96)
# the photo cuts the shoulders off: carry the jacket on to where the arms would end
LP,RP=80,170; pad=lambda a_:np.concatenate([a_[:,1:LP+1][:,::-1],a_,a_[:,-RP-1:-1][:,::-1]],1); yy_,xx_=np.mgrid[:H,-LP:W+RP].astype(float)
colt=lambda x_:np.argmax(ca[:,x_]>.5); yl,yr=colt(2),colt(W-3); print('outline',yl,yr)
line_r=yr+38*(np.clip(xx_-W,0,None)/62)+300*(np.clip(xx_-W-25,0,None)/110)**2.6; line_l=yl+330*(np.clip(-xx_,0,None)/62)**1.25
ap=pad(ca); er=np.clip((yy_-line_r)/2.2+.5,0,1); el_=np.clip((yy_-line_l)/2.2+.5,0,1); ap=np.where(xx_>W-3,er,np.where(xx_<2,el_,ap)); cp=pad(cc); 
# cloth copied from below where the mirrored part is background
msk=pad((ca>.9).astype('f4')); msk[:,:LP+3]=0; msk[:,LP+W-3:]=0; idc=nd.distance_transform_edt(msk<.5,return_distances=False,return_indices=True); lo=cv2.GaussianBlur(cp,(0,0),9); fillc=cv2.GaussianBlur(lo[tuple(idc)],(0,0),4); weave=pad(im)[1200:1330]; wv=np.tile(weave-cv2.GaussianBlur(weave,(0,0),6),(12,1,1))[:H]; cp=np.where((msk<.5)[...,None],fillc+wv*.8,cp)
dr=nd.distance_transform_edt(ap>.5); side=np.where((xx_>W-90)|(xx_<20),1,0)*1.; side=cv2.GaussianBlur(side,(0,0),25); cp=cp*(1-.42*side*np.exp(-dr/26))[...,None]
zp=pad(cs)+.05*np.clip((xx_-W)/RP,0,1)**2+.05*np.clip(-xx_/LP,0,1)**2; H2=1300; cb=[0,736,W+LP+RP,H2]; oldS=smp
def smp(a,p): return nd.map_coordinates(a,[p[:,1].clip(0,a.shape[0]-1),p[:,0].clip(0,a.shape[1]-1)],order=1)
_u=unp; unp=lambda x,y,zq:_u(x-LP,y,zq); CP,CU,CI=sheet(ap,cv2.GaussianBlur(zp,(0,0),3)-.003,13,0,None,*cb); unp=_u; smp=oldS
tip=np.zeros_like(ap); tip[715:772,LP+715:LP+752]=1; ap=np.where((tip>0)&(cv2.GaussianBlur(cp.astype('f4').mean(2),(0,0),1)<178),0,ap)
cv2.imwrite('out/cloth.png',np.dstack([cp[:,:,::-1],ap*255])[cb[1]:cb[3],cb[0]:cb[2]].clip(0,255).astype('u1'))
# ---- hair behind it, strand by strand
BS=hz['BS']; nb=min(len(BS),2600); BS=BS[rng.permutation(len(BS))[:nb]][:,np.linspace(0,9,8).round().astype(int)]
q,d=ov.project(BS.reshape(-1,3).astype('f8'),'main'); cover=smp(cv2.dilate(ha,np.ones((3,3))),q)>.25; lim=smp(zs,q)+.008; bad=cover&(d<lim); q3=np.concatenate([q*0,d[:,None]],1); BSf=BS.reshape(-1,3).astype('f8'); BSf[bad]=unp(q[bad,0],q[bad,1],lim[bad]); BS=nd.gaussian_filter1d(BSf.reshape(BS.shape),1.1,axis=1,mode='nearest'); sg=np.diff(BS,axis=1); sl=np.linalg.norm(sg,axis=2,keepdims=True); cs_=(sg[:,1:]*sg[:,:-1]/(sl[:,1:]*sl[:,:-1]+1e-12)).sum(2).min(1); q9,_=ov.project(BS[:,-1],'main'); BS=BS[(cs_>.55)&(sl[...,0].max(1)<.03)&(q9[:,1]<690)&(BS[...,1].min(1)>-.078)&~((np.abs(BS[...,0])>.05)&(BS[...,1]<-.03)&(BS[...,2]>-.075)).any(1)]; print('kept',len(BS)); print('pushed back',bad.mean())
sk=cv2.imread('work/skin.png'); 
for s,n in ((2048,'skin'),): 
    cv2.imwrite(f'out/{n}.png',sk)
SH=np.load('work/skin.npz')['SH']
# ---- pack
B=[]; info={}; off=0
def put(n,a):
    global off
    a=np.ascontiguousarray(a); pad=(-off)%4; B.append(b'\0'*pad); off+=pad; info[n]=[off,a.size,a.dtype.str[1:]]; B.append(a.tobytes()); off+=a.nbytes
Q=.3/32767; q16=lambda a:np.round(a/Q).clip(-32767,32767).astype('i2')
planes=lambda a:np.ascontiguousarray(a.T).reshape(-1).view('u1').reshape(-1,2).T.ravel().copy()
put('pos',planes(np.diff(q16(P).astype('i4'),axis=0,prepend=0).astype('i2'))); put('src',src.astype('u2')); put('uv',np.round(UV*65535).astype('u2')); put('idx',planes(np.diff(idx.astype('i4'),axis=0,prepend=0).astype('i2'))); put('attr',np.round(attr*255).clip(0,255).astype('u1'))
put('di',planes(np.concatenate(di)[:,None])); put('dv',planes(np.concatenate(dv)))
for n,(p,u_,i) in dict(hair=(HP,HU,HI),cloth=(CP,CU,CI)).items(): put(n+'P',planes(np.diff(q16(p*(.3/.45 if n=='cloth' else 1)).astype('i4'),axis=0,prepend=0).astype('i2'))); put(n+'U',np.round(np.clip(u_,0,1)*65535).astype('u2')); put(n+'I',planes(np.diff(i.astype('i4'),axis=0,prepend=0).astype('i2')))
BQ=np.round(BS/4e-5).astype('i4'); BQ[:,1:]=np.diff(BQ,axis=1); put('back',planes(BQ.reshape(-1,3).astype('i2'))); head=dict(q=Q,clothScale=.45/.3,counts=cnt,shapes=shp,joints=J.round(5).tolist(),sh=SH.round(4).tolist(),R=R.round(6).tolist(),t=t.round(6).tolist(),f=float(f),c=[float(a) for a in c],size=[W,H],backLen=8,backStep=4e-5,lids=LID,lips=LIP,lidBox=np.load('work/lidbox.npy').tolist(),parts=info)
h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*((-len(h)-4)%4); blob=np.uint32(len(h)).tobytes()+h+b''.join(B); open('out/head.bin','wb').write(blob); open('out/head-1.bin.gz','wb').write(gzip.compress(blob,9,mtime=0)); print('head.bin kB',len(blob)//1000,'gz',len(gzip.compress(blob))//1000,'hair verts',len(HP),'cloth',len(CP),'boxes',hb,cb)
from PIL import Image
for n,q in (('skin',95),('hair',88),('cloth',84),('lids',88)):
    import os; i=Image.open(f'out/{n}.png'); i.save(f'out/{n}-1.webp',quality=q,method=6)
    if n=='skin': i.resize((1024,1024),3).save('out/skin-s-1.webp',quality=92,method=6)
    print(n,i.size,os.path.getsize(f'out/{n}-1.webp')//1000,'kB')
