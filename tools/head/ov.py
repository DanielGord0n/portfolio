import numpy as np
from PIL import Image, ImageDraw
z=np.load('models/gnm-v4/v4_0/gnm_head.npz'); F=np.load('work/fit.npz'); g=list(z['vertex_group_names']); G=z['vertex_groups']
T,I,X=z['template_vertex_positions'],z['vertex_identity_basis'],z['expression_basis']
def rot(r):
    a=np.linalg.norm(r)+1e-12;k=r/a;K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def verts(n): return T-F['C']+np.tensordot(F['identity'],I,1)+np.tensordot(F[n+'_e'],X,1)
def view(n): p=F[n+'_p']; return rot(p[:3])@np.diag([1.,-1,-1]), np.array([p[3],p[4],1])*np.exp(p[5]), np.exp(p[6])*max(F[n+'_size']), F[n+'_size']/2.
def project(v,n): R,t,f,c=view(n); q=v@R.T+t; return q[:,:2]/q[:,2:]*f+c,q[:,2]
if __name__=='__main__':
    W=[]
    for n in ['main','front','park','above','cabin','suit']:
        im=Image.open(f'work/v_{n}.png'); p,d=project(verts(n),n); D=ImageDraw.Draw(im,'RGBA')
        Q=z['quads']; sk=G[g.index('skin_exterior')]>.5
        for q in Q[sk[Q].all(1)]:
            a=p[q]; e,h=a[1]-a[0],a[2]-a[0]; area=e[0]*h[1]-e[1]*h[0]
            if area*1>0: continue
            D.polygon([tuple(x) for x in a],outline=(0,255,120,110))
        im.thumbnail((640,800)); W.append(im)
    S=Image.new('RGB',(1920,1600))
    for i,im in enumerate(W): S.paste(im,((i%3)*640,(i//3)*800))
    S.save('work/ov.jpg')
