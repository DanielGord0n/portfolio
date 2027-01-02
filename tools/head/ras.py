import numpy as np, numba as nb
@nb.njit(cache=True)
def raster(P,D,F,H,W,cull=0):
    """P (n,2) pixel pos, D depth (small=near), F tris -> id, bary, depth. P is per-corner if F is None-like (P shape (m,3,2))"""
    Z=np.full((H,W),1e9); I=np.full((H,W),-1,np.int32); B=np.zeros((H,W,3),np.float32)
    for t in range(F.shape[0]):
        x0,y0=P[t,0];x1,y1=P[t,1];x2,y2=P[t,2]
        a=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if a==0 or (cull and a*cull<0): continue
        for y in range(max(0,int(np.floor(min(y0,y1,y2)-.5))),min(H-1,int(np.ceil(max(y0,y1,y2)+.5)))+1):
            for x in range(max(0,int(np.floor(min(x0,x1,x2)-.5))),min(W-1,int(np.ceil(max(x0,x1,x2)+.5)))+1):
                px,py=x+.5,y+.5
                w0=((x1-px)*(y2-py)-(x2-px)*(y1-py))/a; w1=((x2-px)*(y0-py)-(x0-px)*(y2-py))/a; w2=1-w0-w1
                if w0<-1e-6 or w1<-1e-6 or w2<-1e-6: continue
                d=w0*D[t,0]+w1*D[t,1]+w2*D[t,2]
                if d<Z[y,x]: Z[y,x]=d; I[y,x]=t; B[y,x,0]=w0;B[y,x,1]=w1;B[y,x,2]=w2
    return I,B,Z
def normals(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V)
    for k in range(3): np.add.at(N,F[:,k],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
