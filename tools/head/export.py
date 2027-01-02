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
outs=skin&((smp(al.astype(float),px)<.6)|(smp(cv2.dilate(ca,np.ones((3,3))),px)>.02)&((px[:,0]<398)|(px[:,0]>760)))&(px[:,1]>800)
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
hl=lambda p:np.where(p[:,2]>.02,.09,np.interp(p[:,2],[-.14,-.085,-.06,-.03,.02],[-.03,-.012,.02,.045,.085])); roots=np.clip((V[:,1]-hl(V))/.012,0,1)*skin*(~grp('ears')); lf=np.abs(V[:,0])>.05; hl2=np.interp(V[:,2],[-.14,-.085,-.06,-.035,-.02,.02],[-.03,-.016,-.020,-.006,.03,.085]); roots=np.where(lf,np.maximum(roots,np.clip((V[:,1]-hl2)/.008,0,1)*skin*(~grp('ears'))),roots); roots=np.where(lf&grp('ears'),np.clip((V[:,1]+.013)/.005,0,1),roots); roots=np.maximum(roots,0)[used]
inside=np.clip((grp('mouth_sock')|((G[g.index('skin')]>.5)&~grp('skin_exterior')&~grp('eye_sockets'))).astype(float),0,1)[used]; gum=G[g.index('gums')][used]
lowt=grp('lower_teeth_and_gums')[used]; from scipy.spatial import cKDTree
sk_=(G[g.index('skin')]>.5)[used]; dl,_=cKDTree(P[(inside>.5)&(P[:,2]>.03)]).query(P); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
tth=~sk_&(gum<.5)&~grp('tongue')[used]&~(G[g.index('gums')]>.0)[used]&((grp('upper_teeth_and_gums')|grp('lower_teeth_and_gums'))[used]); T_=src[idx]; T_=T_[tth[T_].all(1)]; E_=np.concatenate([T_[:,:2],T_[:,1:]]); nc,lab=connected_components(coo_matrix((np.ones(len(E_)),(E_[:,0],E_[:,1])),shape=(len(P),)*2),directed=False)
nt=0; TK=[]; tooth_=np.zeros(len(P))
for k in np.unique(lab[tth]):
    m_=np.where(lab==k)[0]
    if len(m_)<12: continue
    q_=P[m_].copy(); c_=q_.mean(0); th_=np.arctan2(c_[0],c_[2]-.012); tan=np.array([np.cos(th_),0,-np.sin(th_)]); lo=lowt[m_].mean()>.5; sg_=1. if lo else -1.; TK.append((m_,lo,c_,tan,(q_[:,1]*sg_).max()))
for lo in (False,True):
    tk=[a for a in TK if a[1]==lo]; ref=np.mean([a[4] for a in tk if abs(a[2][0])<.007])
    for m_,_,c_,tan,tip_ in tk:
        q_=P[m_]; sg_=1. if lo else -1.; y=q_[:,1]*sg_; b0=y.min(); u_=(y-b0)/(tip_-b0); u_=np.where(u_>.45,.45+.55*(1-(1-(u_-.45)/.55)**1.7),u_); goal=ref-.0016*(c_[0]/.02)**2; ny_=b0+u_*(goal-b0); d_=(q_-c_)@tan; P[m_]=q_+tan*(d_*(.08+.17*np.clip(u_*1.3,0,1)))[:,None]; P[m_,1]=ny_*sg_; tooth_[m_]=np.clip(np.abs(d_)/np.abs(d_).max(),0.004,1); nt+=1
upt=[a for a in TK if not a[1]]; print('tips low',P[TKL:=np.concatenate([a[0] for a in TK if a[1] and abs(a[2][0])<.007])][:,1].max().round(4),'up',P[np.concatenate([a[0] for a in upt if abs(a[2][0])<.007])][:,1].min().round(4)); lift_=float(-.0694-P[TKL][:,1].max()); lw_=lowt; P[lw_,1]+=lift_; tg_=grp('tongue')[used]; P[tg_,1]-=.0012*np.clip((P[tg_,2]+.01)/.02,0,1); P[tg_,2]-=.002; print('lift',lift_); print('teeth',nt,len(np.unique(lab[tth])))

lips_=(grp('upper_lip')|grp('lower_lip'))[used]; nl=N[used]; Pq,_d=ov.project(P,'main'); zv=RZ[Pq[:,1].astype(int).clip(0,H-1),Pq[:,0].astype(int).clip(0,W-1)]; hid=((_d-zv)>.0006)&sk_&(P[:,2]>-.005)&(np.abs(P[:,0])<.034)&(np.abs(P[:,1]-P[lips_][:,1].mean())<.016)
A_=idx; near=hid.astype(float); I3=src[A_][sk_[src[A_]].all(1)]
for _ in range(2):
    sm=np.zeros(len(P)); ct=np.zeros(len(P)); m3=near[I3].mean(1)
    for q_ in range(3): np.add.at(sm,I3[:,q_],m3); np.add.at(ct,I3[:,q_],1)
    near=np.maximum(near,sm/np.maximum(ct,1))
print('rim',hid.sum(),(near>.1).sum()); rim=np.where(sk_,near,gum); roots=np.where(tooth_>0,tooth_,roots); attr=np.stack([sw[0],roots,np.where(lowt,1,inside),rim],1)
mid=np.abs(V[:,0])<.0016; ul=np.where(grp('upper_lip')&mid&(V[:,2]>V[grp('upper_lip')&mid][:,2].max()-.006))[0]; ll=np.where(grp('lower_lip')&mid&(V[:,2]>V[grp('lower_lip')&mid][:,2].max()-.006))[0]; LIP=[int(re[ul[np.argmin(V[ul,1])]]),int(re[ll[np.argmax(V[ll,1])]])]; print('lips',V[used][LIP].round(4))
# ---- the shapes the face can make
ox=np.load('models/gnm-v4/v4_0/gnm_openxr_head.npz',allow_pickle=True); names=[str(n) for n in ox['expression_names']]; X=np.array(ox['expression_basis'][:,used]); shp=[]; dv=[]; di=[]
# lips stay together near the corners of the mouth, the way real ones do
def corners_shut(x):
    ulm,llm=np.where(grp('upper_lip')[used])[0],np.where(grp('lower_lip')[used])[0]; base=P; d_,n__=cKDTree(base[llm]).query(base[ulm]); ok_=d_<.0013; a_,b_=ulm[ok_],llm[n__[ok_]]; xs_=np.linspace(-.0265,.0285,56)
    x0_=(base[a_,0]+base[b_,0])/2; w_=np.exp(-((xs_[:,None]-x0_)/.0011)**2); pr_=(w_@(x[a_,1]-x[b_,1]))/(w_.sum(1)+1e-9); pr_[w_.sum(1)<.05]=0; pr_=np.maximum(pr_,0)
    xc_=np.abs(base[:,0]-.0012); u_=np.clip((xc_-.0115)/(.0232-.0115),0,1); k_=u_*u_*(3-2*u_); g_=np.interp(base[:,0],xs_,pr_,left=0,right=0)*k_
    y0_=-.0708; dy_=base[:,1]-y0_; isl=np.zeros(len(P),bool); isl[llm]=1; isu=np.zeros(len(P),bool); isu[ulm]=1; low_=isl|(~isu&(dy_<0)); fall=np.exp(-(np.maximum(0,np.abs(dy_)-.004)/.011)**2)*np.clip((base[:,2]+.012)/.012,0,1)*sk_; out=x.copy(); out[:,1]+=np.where(low_,.62,-.38)*g_*fall; return out
for n_ in ('jaw_drop','lower_lip_depressor_l','lower_lip_depressor_r','upper_lip_raiser_l','upper_lip_raiser_r'):
    i_=names.index(n_); X[i_]=corners_shut(X[i_])
    if n_=='jaw_drop': # the underside of the chin goes down with the chin
        r2_=(P[:,0]/.036)**2+((P[:,1]+.126)/.020)**2+((P[:,2]-.002)/.034)**2; w_=np.exp(-r2_**1.5)*sk_*(P[:,1]<-.095); pog=sk_&(np.abs(P[:,0])<.006)&(np.abs(P[:,1]+.114)<.005)&(P[:,2]>.015); tgt=X[i_][pog].mean(0); print('chin',tgt.round(4),pog.sum()); add=np.maximum(0,X[i_][:,1]-tgt[1]*.95)*w_; X[i_][:,1]-=add; X[i_][:,2]+=np.minimum(0,tgt[2]*.8-X[i_][:,2])*w_
    if n_=='jaw_drop': # and the corners themselves drop less than the model's
        for sx_ in (-1,1):
            c_=np.array([.0012+sx_*.0240,-.0705]); w_=np.exp(-(((P[:,0]-c_[0])/.015)**2+((P[:,1]-c_[1])/.013)**2))*sk_*np.clip((P[:,2]+.012)/.012,0,1); m_=w_>.85; X[i_][:,1]-=.62*X[i_][m_,1].mean()*w_
skip={'tongue_left','tongue_right','jaw_sideways_left','jaw_sideways_right','cheek_suck_l','cheek_suck_r'}
for n,x in zip(names,X):
    if 'brow' not in n: continue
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
ha[585:,690:]=0; ys,xs=np.where(ha>.02); hb=[int(xs.min())-30,int(ys.min())-30,int(xs.max())+30,int(ys.max())+8]
inn=np.clip((nd.distance_transform_edt(al>.6)-14)/10,0,1); core=cv2.morphologyEx((ha>.9).astype('u1'),cv2.MORPH_OPEN,np.ones((9,9),'u1')); din=nd.distance_transform_edt((core>0)|(inn>.5)); cut=np.clip((din-3)/9,0,1); cut=cut*cut*(3-2*cut)*(core>0); ht=cut*(1-inn)+ha*inn
lum=cv2.GaussianBlur(im.mean(2),(0,0),1.1); inside_=nd.distance_transform_edt(ha>.5); band=np.clip(1-(inside_-26)/22,0,1)*inn; dk=np.clip((128-lum)/46,0,1); dk=dk*dk*(3-2*dk); ht=ht*(1-band*(1-dk))
lb,n_=nd.label(ht>.06); sz=nd.sum(np.ones_like(ht),lb,np.arange(n_+1)); ht=np.where((lb>0)&(sz[lb]<900),0,ht)
hc=fg(im,ha,.93); hc=hc*(1-inn[...,None])+im*inn[...,None]
UP=2; big=lambda a,i=cv2.INTER_CUBIC:cv2.resize(a.astype('f4'),None,fx=UP,fy=UP,interpolation=i); C2=big(hc).clip(0,255); A2=big(ht).clip(0,1)
gy=cv2.GaussianBlur(im.mean(2),(0,0),1.5); dx,dy=cv2.Sobel(gy,5,1,0),cv2.Sobel(gy,5,0,1); jj=[cv2.GaussianBlur(q*(core>0),(0,0),7) for q in (dx*dx,dx*dy,dy*dy)]; th=.5*np.arctan2(2*jj[1],jj[0]-jj[2])+np.pi/2
idn=nd.distance_transform_edt(core<1,return_distances=False,return_indices=True); th=th[tuple(idn)]; sd=cv2.GaussianBlur((din-nd.distance_transform_edt(core<1)).astype("f4"),(0,0),6); nx,ny=-cv2.Sobel(sd,5,1,0),-cv2.Sobel(sd,5,0,1)
yy0,xx0=np.where((din>4)&(din<34)&(core>0)&(inn<.5)); pick=rng.integers(0,len(yy0),2600)
for k_,j in enumerate(pick):
    x,y=xx0[j]+rng.random(),yy0[j]+rng.random(); col=hc[int(y),int(x)]*rng.uniform(.75,1.2); L_=rng.uniform(14,34) if k_%7 else rng.uniform(30,62); pts=[(x,y)]; prev=None; bend=rng.normal(0,.012); a_=0
    for i in range(int(L_/2)):
        yi,xi=int(np.clip(y,0,H-1)),int(np.clip(x,0,W-1)); v=np.array([np.cos(th[yi,xi]),np.sin(th[yi,xi])]); nn_=np.array([nx[yi,xi],ny[yi,xi]]); nn_/=np.linalg.norm(nn_)+1e-6
        if prev is None: v=v*(1 if v@nn_>=0 else -1); v=v+.28*nn_
        else: v=(v if v@prev>=0 else -v)*.25+prev*.75
        v/=np.linalg.norm(v)+1e-6; a_+=bend; v=np.array([v[0]*np.cos(a_)-v[1]*np.sin(a_),v[0]*np.sin(a_)+v[1]*np.cos(a_)]); prev=v; x+=2*v[0]; y+=2*v[1]; pts.append((x,y))
    pts=np.array(pts)*UP; x0,y0=np.floor(pts.min(0)).astype(int)-3; x1,y1=np.ceil(pts.max(0)).astype(int)+4
    if x0<0 or y0<0 or x1>=W*UP or y1>=H*UP: continue
    m=np.zeros((y1-y0,x1-x0),'f4'); n_p=len(pts)
    for i in range(n_p-1):
        f_=i/(n_p-1); o_=.85*min(1,(i+1)/3)*(1-f_)**.7*(1. if k_%7 else .7); q=np.zeros(m.shape,'u1'); cv2.line(q,*[tuple(int(v*16) for v in p-(x0,y0)) for p in pts[i:i+2]],255,2 if f_<.4 else 1,cv2.LINE_AA,4); m=np.maximum(m,q/255.*o_)
    a0=A2[y0:y1,x0:x1]; na=m+a0*(1-m); C2[y0:y1,x0:x1]=np.where(na[...,None]>.004,(col*m[...,None]+C2[y0:y1,x0:x1]*(a0*(1-m))[...,None])/np.maximum(na,.004)[...,None],C2[y0:y1,x0:x1]); A2[y0:y1,x0:x1]=na
# far from any hair, keep the nearest hair's colour so shrinking the picture leaves no pale edge
far=nd.distance_transform_edt(A2<.02,return_distances=False,return_indices=True); C2=np.where((A2<.02)[...,None],C2[tuple(far)],C2); hs=cv2.resize(A2,(W,H),interpolation=cv2.INTER_AREA); hb[2]=hb[0]+-(-(hb[2]-hb[0])//8)*8; hb[3]=hb[1]+-(-(hb[3]-hb[1])//8)*8
outside=(al>.35)|((ha>.35)); ed=nd.distance_transform_edt(outside); hk=(ha>.5)*1.; soft=cv2.GaussianBlur(zh*hk,(0,0),16)/np.maximum(cv2.GaussianBlur(hk,(0,0),16),1e-4); wE=np.clip(1-(ed-8)/45,0,1); far_=(cv2.dilate((ha>.5).astype('u1'),np.ones((3,3)),iterations=60)>0); zs=np.where(far_,cv2.GaussianBlur(zh,(0,0),3)*(1-wE)+soft*wE,zh); zs=cv2.GaussianBlur(zs,(0,0),2); HP,HU,HI=sheet(hs,zs,7,.028,outside,*hb)
tex=np.dstack([C2[:,:,::-1],A2*255])[hb[1]*UP:hb[3]*UP,hb[0]*UP:hb[2]*UP].clip(0,255).astype('u1'); cv2.imwrite('out/hair.png',tex)
cs=cv2.GaussianBlur(np.where(ca>.5,zz,0),(0,0),5)/np.maximum(cv2.GaussianBlur((ca>.5)*1.,(0,0),5),1e-3); i2=nd.distance_transform_edt(ca<.5,return_distances=False,return_indices=True); cs=np.where(ca<.5,cs[tuple(i2)],cs)
cc=fg(im,ca,.96)
# the photo cuts the shoulders off: carry the jacket on to where the arms would end
LP,RP=80,170; pad=lambda a_:np.concatenate([a_[:,1:LP+1][:,::-1],a_,a_[:,-RP-1:-1][:,::-1]],1); yy_,xx_=np.mgrid[:H,-LP:W+RP].astype(float)
colt=lambda x_:np.argmax(ca[:,x_]>.5); yl,yr=colt(2),colt(W-3); print('outline',yl,yr)
line_r=yr+38*(np.clip(xx_-W,0,None)/62)+300*(np.clip(xx_-W-25,0,None)/110)**2.6; line_l=yl+330*(np.clip(-xx_,0,None)/62)**1.25
ap=pad(ca); er=np.clip((yy_-line_r)/2.2+.5,0,1); el_=np.clip((yy_-line_l)/2.2+.5,0,1); ap=np.where(xx_>W-3,er,np.where(xx_<2,el_,ap)); cp=pad(cc); 
# cloth copied from below where the mirrored part is background
msk=pad((ca>.9).astype('f4')); msk[:,:LP+3]=0; msk[:,LP+W-3:]=0; idc=nd.distance_transform_edt(msk<.5,return_distances=False,return_indices=True); lo=cv2.GaussianBlur(cp,(0,0),9); fillc=cv2.GaussianBlur(lo[tuple(idc)],(0,0),4); weave=pad(im)[1200:1330]; wv=np.tile(weave-cv2.GaussianBlur(weave,(0,0),6),(12,1,1))[:H]; cp=np.where((msk<.5)[...,None],fillc+wv*.8,cp)
dr=nd.distance_transform_edt(ap>.5); side=np.where((xx_>W-90)|(xx_<20),1,0)*1.; side=cv2.GaussianBlur(side,(0,0),25); cp=cp*(1-.2*side*np.exp(-dr/26))[...,None]
zp=pad(cs)+.05*np.clip((xx_-W)/RP,0,1)**2+.05*np.clip(-xx_/LP,0,1)**2; H2=1300; cb=[0,736,W+LP+RP,H2]; oldS=smp
def smp(a,p): return nd.map_coordinates(a,[p[:,1].clip(0,a.shape[0]-1),p[:,0].clip(0,a.shape[1]-1)],order=1)
_u=unp; unp=lambda x,y,zq:_u(x-LP,y,zq); CP,CU,CI=sheet(ap,cv2.GaussianBlur(zp,(0,0),3)-.003,13,0,None,*cb); unp=_u; smp=oldS
tip=np.zeros_like(ap); tip[715:772,LP+715:LP+752]=1; ap=np.where((tip>0)&(cv2.GaussianBlur(cp.astype('f4').mean(2),(0,0),1)<178),0,ap)
_yy,_xx=np.indices(ap.shape); horn=(_yy<800)&(_xx-LP>705)&(_xx-LP<790)&(_yy<758+.9*np.abs(_xx-LP-772)); ap=np.where(horn,0,ap); hb_=cv2.GaussianBlur(ap.astype('f4'),(0,0),1.2); ap=np.where((_yy<812)&(_xx-LP>700)&(_xx-LP<795),np.minimum(ap,hb_),ap)
cv2.imwrite('out/cloth.png',np.dstack([cp[:,:,::-1],ap*255])[cb[1]:cb[3],cb[0]:cb[2]].clip(0,255).astype('u1'))
# ---- hair behind it, strand by strand
earY=V[grp('ears')][:,1]; print('ears',earY.min().round(3),earY.max().round(3)); eY=earY.min()*.45+earY.max()*.55
BS=hz['BS']; nb=min(len(BS),2600); BS=BS[rng.permutation(len(BS))[:nb]][:,np.linspace(0,9,8).round().astype(int)]
q,d=ov.project(BS.reshape(-1,3).astype('f8'),'main'); cover=smp(cv2.dilate(ha,np.ones((3,3))),q)>.25; lim=smp(zs,q)+.008; bad=cover&(d<lim); q3=np.concatenate([q*0,d[:,None]],1); BSf=BS.reshape(-1,3).astype('f8'); BSf[bad]=unp(q[bad,0],q[bad,1],lim[bad]); BSf[:,0]*=.95; BSf[:,1]=np.where(BSf[:,1]>.03,.03+(BSf[:,1]-.03)*.95,BSf[:,1]); BS=nd.gaussian_filter1d(BSf.reshape(BS.shape),1.1,axis=1,mode='nearest'); sg=np.diff(BS,axis=1); sl=np.linalg.norm(sg,axis=2,keepdims=True); cs_=(sg[:,1:]*sg[:,:-1]/(sl[:,1:]*sl[:,:-1]+1e-12)).sum(2).min(1); q9,_=ov.project(BS[:,-1],'main'); BS=BS[(cs_>.55)&(sl[...,0].max(1)<.03)&(q9[:,1]<600)&(BS[...,1].min(1)>eY+.016)&~((np.abs(BS[...,0])>.05)&(BS[...,1]<-.03)&(BS[...,2]>-.075)).any(1)]; print('kept',len(BS)); print('pushed back',bad.mean())
sk=cv2.imread('work/skin.png'); 
# the photo's shading beside the mouth reads as smudges once the mouth moves; the ears are redder than the face
_T=sk.shape[0]; _S=(skin[used])[src]; _uv=UV*_T
from scipy.interpolate import LinearNDInterpolator as _LI
_lab=cv2.cvtColor(sk.astype('f4')/255,cv2.COLOR_BGR2LAB)
for _c in [V[np.argmin(np.linalg.norm(px-np.array(q_),axis=1)+1e3*(~skin)+1e3*(V[:,2]<.005))] for q_ in ((474,673),(636,673))]:
    _k=_S&(np.linalg.norm(P[src]-_c,axis=1)<.03); _b0=np.maximum(_uv[_k].min(0)-4,0).astype(int); _b1=(_uv[_k].max(0)+4).astype(int); X_,Y_=np.meshgrid(np.arange(_b0[0],_b1[0]),np.arange(_b0[1],_b1[1])); D_=np.nan_to_num(_LI(_uv[_k],P[src][_k]-_c)(X_+.5,Y_+.5),nan=.05)
    cov=np.zeros(X_.shape,'u1'); [cv2.fillConvexPoly(cov,(_uv[_t]-_b0).round().astype('i4'),1) for _t in idx[_k[idx].all(1)] if np.ptp(_uv[_t],axis=0).max()<60]; D_=np.where(cov[...,None]>0,D_,.05)
    out_=D_[...,0]*np.sign(_c[0]); up_=D_[...,1]; R_=_lab[_b0[1]:_b1[1],_b0[0]:_b1[0]]; st=lambda x,a,b:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
    r_=np.hypot((out_-.001)/1.15,(up_-.003)/1.05); m_=1-st(r_,.0085,.0165); lip_=(1-st(out_,-.0060,-.0022))*(1-st(np.abs(up_-.0008),.0008-.30*np.minimum(out_,0),.0028-.30*np.minimum(out_,0)))
    bl=cv2.GaussianBlur(R_[...,0],(0,0),2); far=(out_>.004)&(up_>.009)&(up_<.024)&(out_<.02); dk=np.where(far,bl-cv2.GaussianBlur(R_[...,0],(0,0),14),99); mo=np.unravel_index(dk.argmin(),dk.shape); print('mole',dk.min().round(1),D_[mo].round(4))
    if dk.min()<-7: m_*=st(np.linalg.norm(D_-D_[mo],axis=2),.0022,.0042)
    m_*=1-lip_; lo_=cv2.GaussianBlur(R_,(0,0),4); ring=(r_>.0125)&(r_<.019)&(out_>.002)&(np.abs(D_[...,2])<.02)&(np.abs(up_)<.02)&(R_[...,0]>40); tg=np.percentile(lo_[ring],55,axis=0); dl_=np.clip(tg[0]-lo_[...,0],0,30); k_=np.clip(dl_/10,0,1)[...,None]
    crease=np.exp(-(np.minimum(out_,0)**2*.2+np.maximum(out_+.001,0)**2*4+(2.4*up_)**2)/.0016**2); w_=(m_*(.88-.35*crease))[...,None]; print('corner',tg,dl_[m_>.5].mean(),ring.sum()); R_+=(np.dstack([dl_[...,None],k_*(tg[1:]-lo_[...,1:])])*w_+(lo_-R_)*w_*k_*.3).astype('f4')
ek=np.zeros((_T,_T),'f4'); _er=(grp('ears')[used])[src]
for _t in idx[_er[idx].all(1)]: cv2.fillConvexPoly(ek,_uv[_t].round().astype('i4'),1.)
ek=cv2.GaussianBlur(ek,(0,0),9); _face=_lab[int(_T*.45):int(_T*.55),int(_T*.45):int(_T*.55)].mean((0,1)); print('ear',_lab[ek>.9].mean(0),'face',_face); _lab[...,1]-=ek*np.maximum(0,_lab[...,1]-_face[1]-2)*.6
sk=(cv2.cvtColor(_lab,cv2.COLOR_LAB2BGR)*255).clip(0,255).round().astype('u1')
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
BQ=np.round(BS/4e-5).astype('i4'); BQ[:,1:]=np.diff(BQ,axis=1); put('back',planes(BQ.reshape(-1,3).astype('i2'))); head=dict(q=Q,clothScale=.45/.3,counts=cnt,shapes=shp,joints=J.round(5).tolist(),sh=SH.round(4).tolist(),R=R.round(6).tolist(),t=t.round(6).tolist(),f=float(f),c=[float(a) for a in c],size=[W,H],backLen=8,backStep=4e-5,lids=LID,lips=LIP,corners=[float(a) for q_ in ((474,673),(636,673)) for a in V[np.argmin(np.linalg.norm(px-np.array(q_),axis=1)+1e3*(~skin)+1e3*(V[:,2]<.005))]],cornerIds=[int(re[np.argmin(np.linalg.norm(px-np.array(q_),axis=1)+1e3*(~skin)+1e3*(V[:,2]<.005))]) for q_ in ((474,673),(636,673))],lidBox=np.load('work/lidbox.npy').tolist(),parts=info)
h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*((-len(h)-4)%4); blob=np.uint32(len(h)).tobytes()+h+b''.join(B); open('out/head.bin','wb').write(blob); open('out/head-1.bin.gz','wb').write(gzip.compress(blob,9,mtime=0)); print('head.bin kB',len(blob)//1000,'gz',len(gzip.compress(blob))//1000,'hair verts',len(HP),'cloth',len(CP),'boxes',hb,cb)
from PIL import Image
for n,q in (('skin',95),('hair',88),('cloth',84),('lids',88)):
    import os; i=Image.open(f'out/{n}.png'); i.save(f'out/{n}-1.webp',quality=q,method=6)
    if n=='skin': i.resize((1024,1024),3).save('out/skin-s-1.webp',quality=92,method=6)
    print(n,i.size,os.path.getsize(f'out/{n}-1.webp')//1000,'kB')
