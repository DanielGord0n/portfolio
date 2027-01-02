import sys; sys.path.insert(0,'ref')
from an import *; from scipy.optimize import nnls; import json
LIPS=[61,146,91,181,84,17,314,405,321,375,291,185,40,39,37,0,267,269,270,409,78,95,88,178,87,14,317,402,318,324,308,191,80,81,82,13,312,311,310,415]; CHIN=[152,148,377,176,400,199,200,175,18,83,313,164,57,287,43,273,106,335,212,432]
INC={78,308,95,191,324,415,88,80,310,318}; MID={13:2.5,14:2.5,82:1.5,312:1.5,87:1.5,317:1.5}; PT=LIPS+CHIN; WT=np.array([MID.get(p,1.) if p in LIPS else .5 for p in PT])
SH=['jaw_drop','lower_lip_depressor','upper_lip_raiser','lip_funneler_b','lip_funneler_t','lip_pucker','lip_stretcher','lip_corner_puller','lip_corner_depressor','chin_raiser_b','lips_toward','lip_suck_b','lip_pressor']
import mj
z=np.load('work/jac_n.npy'); IDS=mj.landmark_ids(np.array([300,250])+z[:,:2]*550/700); iod=np.linalg.norm(mj.P[IDS[33]]-mj.P[IDS[263]]); use=(1,1,.35)
def vec(D): return (D[...,PT,:]*WT[:,None]*np.array(use)).reshape(*D.shape[:-2],-1)
def rig(s):
    k=[s] if s in mj.X else [s+'_l',s+'_r'] if s+'_l' in mj.X else [f"{s[:-2]}_{q}{s[-1]}" for q in 'lr']; d=sum(mj.X[a] for a in k)[IDS]; return d*np.array([1,-1,-1])/iod
J=np.stack([vec(rig(s)) for s in SH],1)
# inner contact: gap rows weigh more
lam=.05; L1=.004; COST=np.array([.3,1.6,.6,.8,.8,1,1,1,1.2,1,1,1.5,1.5])
if __name__=='__main__':
    for n in ('one','two'):
        A=np.load(f'ref/{n}a.npz')['A'].astype(float); m=meas(A); cl=m['gap']<np.percentile(m['gap'],12); N=np.median(A[cl],0); D=vec(A-N)
        JJ=np.vstack([J,lam*np.eye(len(SH))]); G=JJ.T@JJ; Lc=np.linalg.cholesky(G); W=np.array([nnls(Lc.T,np.linalg.solve(Lc,J.T@d-L1*COST))[0] for d in D]); res=D-W@J.T
        print(n,'explained',round(1-(res**2).sum()/((D-D.mean(0))**2).sum(),3)); 
        for i,s in enumerate(SH): print(f'  {s:24s}',np.round(np.percentile(W[:,i],[25,50,75,90,98]),2))
        np.save(f'ref/{n}w.npy',W)
        g=lambda D:(D[:,PT.index(14)*3+1]-D[:,PT.index(13)*3+1])/2.5; print('  gap err',np.abs(g(D)-g(W@J.T)).mean().round(4),'corr',np.corrcoef(g(D),g(W@J.T))[0,1].round(3))
