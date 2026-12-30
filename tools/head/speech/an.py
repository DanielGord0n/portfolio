import sys; sys.path.insert(0,'ref')
from track import *; import json,os
def img(D):
    T=tracker(False); O={}
    for f in sorted(glob.glob(D+'/*.png')):
        r=T.detect(mp.Image.create_from_file(f)); im=cv2.imread(f); h,w=im.shape[:2]
        if r.face_landmarks: O[os.path.basename(f)[:-4]]=np.array([[p.x*w,p.y*h,p.z*w] for p in r.face_landmarks[0]])
    return O
M=dict(gap=(13,14),width=(78,308),owidth=(61,291))
def meas(L): # aligned landmarks (n,478,3)
    g=lambda i:L[:,i]
    return dict(gap=(g(14)-g(13))[:,1],width=np.linalg.norm(g(78)-g(308),axis=1),upin=g(13)[:,1],upout=g(0)[:,1],lowin=g(14)[:,1],lowout=g(17)[:,1],chin=g(152)[:,1],corner=(g(61)[:,1]+g(291)[:,1])/2,prot=-(g(0)[:,2]+g(17)[:,2])/2)
def align(L,ref): return np.array([norm(l,ref) for l in L])
if __name__=='__main__':
    J=img('work/jac'); R=norm(J['neutral']); np.savez('work/jac.npz',ref=R,**{k:norm(v,R) for k,v in J.items()})
    base={k:v[0] for k,v in meas(R[None]).items()}; print('neutral',{k:round(v,3) for k,v in base.items()})
    for k,v in J.items():
        if k.endswith('@1'): m=meas(norm(v,R)[None]); print(f'{k:26s}',' '.join(f'{q}{(m[q][0]-base[q])*100:6.1f}' for q in m))
    for n in ('one','two'):
        z=np.load(f'ref/{n}.npz'); L=z['L'].astype(float); r=norm(L[0]); 
        for _ in range(3): A=align(L,r); r=A.mean(0); r/=np.linalg.norm(r[33]-r[263])
        A=align(L,r); np.savez(f'ref/{n}a.npz',A=A.astype('f4'))
        m=meas(A); cl=m['gap']<np.percentile(m['gap'],15); print(n,'neutral',{k:round(float(np.median(v[cl])),3) for k,v in m.items()})
        for q in m: d=(m[q]-np.median(m[q][cl]))*100; print(f'  {q:7s} p5/25/50/75/90/98',np.round(np.percentile(d,[5,25,50,75,90,98]),1),'speed',round(np.abs(np.diff(d)).mean()*25,1))
