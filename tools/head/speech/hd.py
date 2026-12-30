import sys; sys.path.insert(0,'ref')
from fitw import *; from scipy.ndimage import gaussian_filter1d as gf; import glob,os
db=[]
for n in('one','two'):
    y=np.load(f'ref/{n}p.npz')['ypr']; A=np.load(f'ref/{n}a.npz')['A'].astype(float); s=gf(y,1.6,axis=0); s=s-gf(s,45,axis=0); br=-A[:,[105,66,334,296],1].mean(1)+A[:,[159,386,145,374],1].mean(1)*0; br=gf(br,1.6); br=br-gf(br,60); L=np.load(f'ref/{n}f.npz')['L']; e=gf(np.log(np.exp(L).sum(1)+1e-5),6)[::2]; o_=dict(one=6,two=2)[n]; e=e[o_:]; m=min(len(e),len(s)); db.append((n,s[:m],br[:m],e[:m]))
r=(-rig('inner_brow_raiser')-rig('outer_brow_raiser'))[[105,66,334,296],1].mean(); print('brow rig',r,[ (np.std(d[2])/r).round(3) for d in db])
out={}
for f in sorted(glob.glob('ref/c_*.npz')):
    L=np.load(f)['L']; n=os.path.basename(f)[2:-4]; e=gf(np.log(np.exp(L).sum(1)+1e-5),6)[::2]; k=len(e); best=(-9,)
    e0=(e-e.mean())/e.std()
    for nm,s,b,E in db[:1]:
        for a in range(30,len(E)-k-30,2):
            w=E[a:a+k]; c=(e0*(w-w.mean())).mean()/w.std(); pk=np.abs(s[a:a+k]).max(0)*np.array([.8,.62,.8]); mv=np.abs(np.diff(s[a:a+k],axis=0)).mean()*25
            sc=c-3*max(0,pk[0]-.12)-3*max(0,pk[1]-.10)-3*max(0,pk[2]-.08)+.8*min(mv,.10)
            if sc>best[0]: best=(sc,nm,a,c)
    d=[d for d in db if d[0]==best[1]][0]; a=best[2]; s=d[1][a:a+k]*np.array([.8,.62,.8]); b=np.clip(d[2][a:a+k]/r,-1,1); print(n,best[1],a,round(best[3],2),np.abs(s).max(0).round(3)); H_=np.c_[s/.16,b*(3 if d[0]=='one' else 1)][::2]; out[n]=''.join(chr(c+(c>=92)) for c in np.round(np.clip(H_,-1,1)*44+80).astype(int).ravel())
json.dump(out,open('work/hd.json','w'))
