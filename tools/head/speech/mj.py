import sys; sys.path[:0]=['ref','.']
import numpy as np,struct,json,gzip
b=gzip.open('out/head-1.bin.gz').read(); n=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+n])
def steps(name,k,sum_):
    o,c,t=H['parts'][name]; a=np.frombuffer(b,'u1',c,4+n+o); m=len(a)//2; v=(a[:m].astype('u2')|(a[m:].astype('u2')<<8)).astype('i2').astype('i4').reshape(k,-1); 
    if sum_: v=np.cumsum(v,1); v=((v+32768)%65536)-32768
    return v.T
P=steps('pos',3,True)*H['q']; di=steps('di',1,False)[:,0]; dv=steps('dv',3,False); X={}; o=0
for nm,c,s in H['shapes']: i=np.cumsum(di[o:o+c]); d=np.zeros_like(P); d[i]=dv[o:o+c]*s; X[nm]=d; o+=c
import ov; from scipy.spatial import cKDTree
z=ov.z; g=ov.g; V=ov.verts('main'); tr=cKDTree(V).query(P)[1]; grp=lambda q:(ov.G[g.index(q)]>.5)[tr]
R=np.array(H['R']); t=np.array(H['t']); q=P@R.T+t; px=np.stack([q[:,0]/q[:,2]*H['f']+H['c'][0],q[:,1]/q[:,2]*H['f']+H['c'][1]],1)
L=np.load('work/lmn.npy') if len(sys.argv)<0 else None
def landmark_ids(lm): # lm: neutral landmarks in photo pixels
    front=grp('skin')&(P[:,2]>-.03); ids=[]
    UP={13,82,312,81,311,80,310,191,415,0,37,267,39,269,40,270,185,409}; LO={14,87,317,88,318,178,402,95,324,17,84,314,181,405,91,321,146,375}
    for i,p in enumerate(lm):
        m=front&~grp('mouth_sock')
        if i in UP: m=m&grp('upper_lip')
        elif i in LO: m=m&grp('lower_lip')
        d=np.linalg.norm(px-p,axis=1)+1e4*~m; ids.append(int(d.argmin()))
    return ids
