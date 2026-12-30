import numpy as np, jax, jax.numpy as jnp
from PIL import Image
jax.config.update('jax_enable_x64',True)
z=np.load('models/gnm-v4/v4_0/gnm_head.npz'); L=np.load('work/lm.npz')
print({k:z[k].shape for k in z.files if z[k].ndim>1})
idx=L['idx']; names=['main','front','park','above','cabin','suit']; wt=dict(main=1.,front=.55,park=.45,above=.5,cabin=.35,suit=.3)
T=z['template_vertex_positions'].astype(float); I=z['vertex_identity_basis'].astype(float); X=z['expression_basis'].astype(float)
I=I.reshape(I.shape[0],-1,3); X=X.reshape(X.shape[0],-1,3)
g=list(z['vertex_group_names']); G=z['vertex_groups']; neckw=z['skinning_weights'][0][idx]
C=T[G[g.index('eyes')]>.5].mean(0)
t=jnp.array(T[idx]-C); i_=jnp.array(I[:,idx]); x_=jnp.array(X[:,idx])
S={n:Image.open(f'work/v_{n}.png').size for n in names}
def rot(r):
    a=jnp.sqrt(jnp.sum(r*r)+1e-12); k=r/a; K=jnp.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); return jnp.eye(3)+jnp.sin(a)*K+(1-jnp.cos(a))*K@K
def cam(p,size):
    # y up, looking down -z in model space: flip y,z
    r,lf=p[:3],p[6]; tr=jnp.array([p[3],p[4],1.])*jnp.exp(p[5]); return rot(r)@jnp.diag(jnp.array([1.,-1.,-1.])),tr,jnp.exp(lf)*max(size)
def proj(v,p,size):
    R,tr,f=cam(p,size); q=v@R.T+tr; return q[:,:2]/q[:,2:]*f+jnp.array(size)/2.
nI,nX=I.shape[0],X.shape[0]; B=nX+7
def res(u,k_):
    zi=u[:nI]; out=[zi*1.0]
    for k,n in enumerate(names):
        q=u[nI+k*B:nI+(k+1)*B]; e,p=q[:nX],q[nX:]
        v=t+jnp.tensordot(zi,i_,1)+jnp.tensordot(e,x_,1)
        d=(proj(v,p,S[n])-L[n+'_c'])/jnp.maximum(L[n+'_s'],1.)/k_
        d=d/jnp.sqrt(1+(d/3)**2)  # soft outliers
        w=wt[n]*jnp.where(neckw>.4,.25,1.)*1.6
        out+= [(d*w[:,None]).ravel(), e*1.1, (p[6:]-jnp.log(1.9 if n in('main',) else 1.1))*8]
    return jnp.concatenate(out)
u=np.zeros(nI+len(names)*B)
for k,n in enumerate(names):
    o=nI+k*B; c=L[n+'_c']; s=max(S[n]); f=1.9 if n=='main' else 1.1
    w3=np.ptp(T[idx][:,1]); w2=np.ptp(c[:,1]); dep=w3/w2*f*s
    ctr=(c.mean(0)-np.array(S[n])/2)/(f*s)*dep
    u[o+nX+3:o+nX+6]=[ctr[0]/dep,ctr[1]/dep,np.log(dep)]; u[o+nX+6]=np.log(f)
K=60.
J_=jax.jit(jax.jacfwd(res)); R_=jax.jit(res); J=lambda u:J_(u,K); R=lambda u:R_(u,K)
# pose first
def step(mask,n,lam):
    global u
    r=np.asarray(R(u)); cost=r@r
    for it in range(n):
        j=np.asarray(J(u))[:,mask]; H=j.T@j; gr=j.T@r
        for _ in range(8):
            du=np.linalg.solve(H+lam*np.diag(np.diag(H)+1e-9),-gr); v=u.copy(); v[mask]+=du; rr=np.asarray(R(v)); c=rr@rr
            if c<cost: u,r=v,rr; lam/=4; break
            lam*=5
        else: break
        if cost-c<1e-4*cost: cost=c; break
        cost=c
    print(it,cost)
pose=np.zeros(len(u),bool)
for k in range(len(names)): pose[nI+k*B+nX:nI+(k+1)*B]=True
step(pose,12,1e-1)
K=1.; step(np.ones(len(u),bool),14,1e-2)
zi=u[:nI]; sv=dict(identity=zi,C=C)
for k,n in enumerate(names):
    q=u[nI+k*B:nI+(k+1)*B]; e,p=q[:nX],q[nX:]; v=T[idx]-C+np.tensordot(zi,I[:,idx],1)+np.tensordot(e,X[:,idx],1)
    d=np.asarray(proj(v,p,S[n]))-L[n+'_c']; print(n,'px err',np.median(np.linalg.norm(d,axis=1)),'f',np.exp(p[6]),'|e|',np.abs(e).max(),'rot',p[:3])
    sv[n+'_e']=e; sv[n+'_p']=p; sv[n+'_size']=S[n]
print('|id|',np.abs(zi).max(),np.sqrt((zi**2).mean())); np.savez('work/fit.npz',**sv)
