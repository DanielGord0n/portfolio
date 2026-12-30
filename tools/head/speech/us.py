import sys; sys.path.insert(0,'ref')
from fitw import *; from sklearn.decomposition import PCA; from sklearn.linear_model import Ridge; from scipy.ndimage import gaussian_filter1d as gf
OFF=dict(one=.225,two=.08) # the pictures in these files run ahead of the sound
def interp50(T,N): return np.stack([np.interp((np.arange(N)+.5)/50,(np.arange(len(T))+.5)/25+OFF[S],t) for t in T.T],1)
S='one'; z=np.load(f'ref/{S}f.npz'); A=np.load(f'ref/{S}a.npz')['A'].astype(float); m=meas(A); cl=m['gap']<np.percentile(m['gap'],12); D=vec(A-np.median(A[cl],0)); mu=D.mean(0); pc=PCA(10).fit(D-mu); T=pc.transform(D-mu); N=min(len(z['Y']),len(T)*2)-2; T=interp50(T,N)
lim=lambda Y:np.maximum(Y-Y.max(1,keepdims=True),-15); py=PCA(60).fit(lim(z['Y'][:N]))
def X_(Y,L): F=np.c_[py.transform(lim(Y)),L*2]; n=len(F); P=np.pad(F,((20,20),(0,0)),mode='edge'); return np.concatenate([P[20+d:20+d+n] for d in range(-12,13,2)],1),F[:,:60]
X,E=X_(z['Y'][:N],z['L'][:N]); reg=Ridge(1e4).fit(X,T); k_=np.arange(N)<N*.8; q_=Ridge(1e4).fit(X[k_],T[k_]).predict(X[~k_]); print('R2',1-((q_-T[~k_])**2).sum()/((T[~k_]-T[k_].mean(0))**2).sum())
# cross-fitted predictions for the database, so they are as uncertain as a new voice's
pd=np.zeros_like(T); 
for k in range(5): q=(np.arange(N)*5//N)==k; pd[q]=Ridge(1e4).fit(X[~q],T[~q]).predict(X[q])
sT=1/np.sqrt((T**2).sum(1).mean()); sP=1/np.sqrt((pd**2).sum(1).mean()); Es=E/np.sqrt((E**2).sum(1).mean()); vT=np.gradient(T,axis=0)
wins=lambda F,w=(-6,-3,0,3,6):np.concatenate([np.pad(F,((8,8),(0,0)),mode='edge')[8+d:8+d+len(F)]*(1. if d==0 else .6) for d in w],1)
DBp,DBe=wins(pd*sP),wins(Es,(-4,0,4))
def synth(Y,L,K=140,verbose=False):
    X1,E1=X_(Y,L); p=reg.predict(X1); n=len(p); Q=wins(p*sP); Qe=wins(E1/np.sqrt((E**2).sum(1).mean()),(-4,0,4)); cand=np.zeros((n,K),int); tc=np.zeros((n,K))
    for i in range(n):
        d=((DBp-Q[i])**2).sum(1)*1.0+((DBe-Qe[i])**2).sum(1)*.35+((T-p[i])**2).sum(1)*sT**2*.35; c=np.argpartition(d,K)[:K]; cand[i]=c; tc[i]=d[c]
    C=tc[0].copy(); B=np.zeros((n,K),int)
    for i in range(1,n):
        a,b=cand[i-1],cand[i]; jn=((T[np.minimum(a+1,N-1)][:,None]-T[b][None])**2).sum(2)*sT**2*14+((vT[a][:,None]-vT[b][None])**2).sum(2)*sT**2*30+.9; jn[(a[:,None]+1)==b[None]]=0; tot=C[:,None]+jn; B[i]=tot.argmin(0); C=tot.min(0)+tc[i]
    k=int(C.argmin()); path=[k]
    for i in range(n-1,0,-1): k=B[i,k]; path.append(k)
    path=path[::-1]; f=np.array([cand[i,path[i]] for i in range(n)]); o=T[f]; br=np.diff(f)!=1; s0,s1=gf(o,.55,axis=0),gf(o,1.5,axis=0); j_=gf(np.r_[0,br.astype(float)],1.4)*3.5; j_=np.clip(j_,0,1)[:,None]; o=(s0*(1-j_)+s1*j_)*np.array([1.22]*3+[1.1]*7)
    if verbose: print('joins',br.sum(),'of',n,'corr with prediction',[round(np.corrcoef(o[:,q],p[:,q])[0,1],2) for q in range(4)])
    return o,p,f
G=np.vstack([J,lam*np.eye(len(SH))]).T@np.vstack([J,lam*np.eye(len(SH))]); Lc=np.linalg.cholesky(G)
def rigw(o,mus=mu): D_=pc.inverse_transform(o)+mus; return np.array([nnls(Lc.T,np.linalg.solve(Lc,J.T@d-L1*COST))[0] for d in D_])
import re
def spoken(n,W):
    # every sound keeps the least it needs: vowels stay open, w o oo r sh are round, ee is wide, nothing gapes
    M_=json.loads(open('out/mouth.js').read().split('MOUTH = ')[1].rstrip().rstrip(';'))[n]; ev=[(k,int(t)/100) for k,t in re.findall(r'([_A-Z])(\d+)',M_)]; t=(np.arange(len(W))+.5)/50; W=W.copy(); ix={s:i for i,s in enumerate(SH)}
    JAW=dict(A=.27,E=.21,I=.15,O=.25,U=.15,H=.17,K=.13,D=.10,R=.13,T=.09,C=.07,S=.05); RND=dict(U=1.,O=.8,R=.5,C=.45); WIDE=dict(I=.42,E=.25,S=.22,A=.12); r=np.zeros(len(W)); u=np.zeros(len(W)); o=np.zeros(len(W)); w=np.zeros(len(W)); j=np.zeros(len(W))
    for (k,a),(_,b) in zip(ev,ev[1:]+[('_',ev[-1][1]+.1)]):
        if k=='_' : continue
        d=max(.05,min(b-a,.22)); c=a+min(d/2,.05); s0=.05+d*.22; g=np.exp(-((t-c)/s0)**2)
        if k in RND: r=np.maximum(r,RND[k]*np.exp(-((t-c+.015)/(s0+.03))**2))
        if k=='U': u=np.maximum(u,np.exp(-((t-c+.02)/(s0+.03))**2))
        if k=='O': o=np.maximum(o,np.exp(-((t-c+.01)/(s0+.03))**2))
        if k in WIDE: w=np.maximum(w,WIDE[k]*g)
        if k in JAW: j=np.maximum(j,JAW[k]*np.exp(-((t-c)/s0)**4*.7))
    J0=W[:,ix['jaw_drop']]; J0=np.where(J0>.24,.24+.13*np.tanh((J0-.24)/.13*1.0),J0); J1=np.log(np.exp(J0*30)+np.exp(j*30)-1)/30; W[:,ix['jaw_drop']]=gf(np.maximum(0,J1),.6)
    u=gf(u,.8); q=ix['jaw_drop']; W[:,q]=W[:,q]*(1-u)+np.clip(W[:,q],.26,.30)*u; o=gf(o,.8)*(1-u); W[:,q]=np.maximum(W[:,q],.30*o); uo=np.minimum(1,u+o); W[:,ix['lips_toward']]=W[:,ix['lips_toward']]*(1-uo)+.19*u+.08*o
    W[:,ix['lower_lip_depressor']]*=1-.8*uo
    r=gf(r,.8); w=gf(w,.8)*(1-r); q=ix['lip_pucker']; W[:,q]=np.maximum(W[:,q],.8*r+.2*u)*(1-o)+.66*o*o
    for s_ in 'bt': W[:,ix['lip_funneler_'+s_]]=W[:,ix['lip_funneler_'+s_]]*(1-np.maximum(r,uo))*.8+.22*np.clip(r-uo,0,1)+(.12*u if s_=='t' else 0)
    for s in ('lip_stretcher','lip_corner_puller'): W[:,ix[s]]*=1-.85*np.minimum(1,r*1.1)
    for s in ('upper_lip_raiser','upper_lip_raiser_l','upper_lip_raiser_r'):
        if s in ix: W[:,ix[s]]*=1-.95*np.minimum(1,r)
    q=ix['lip_stretcher']; W[:,q]=np.maximum(W[:,q],W[:,q]*.6+w); return W
if __name__=='__main__':
    import glob,os; out={}
    for f in sorted(glob.glob('ref/c_*.npz')) if len(sys.argv)<2 else [f'ref/c_{q}.npz' for q in sys.argv[1:]]:
        q=np.load(f); n=os.path.basename(f)[2:-4]; o,p,_=synth(q['Y'],q['L'],verbose=True); W=spoken(n,rigw(o)); g=lambda W:(W@J.T)[:,PT.index(14)*3+1]-(W@J.T)[:,PT.index(13)*3+1]; print(n,'jaw p50/90',np.percentile(W[:,0],[50,90]).round(2)); out[n]=W
    np.savez('work/us.npz',**out)
