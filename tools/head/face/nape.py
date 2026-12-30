# the hair behind the neck, cut from the photo, as one flat card that sits behind the neck
from lift import *; from scipy import ndimage as nd; from PIL import Image
B=[320,560,808,760]; x0,y0,x1,y1=B; im=PH[y0:y1,x0:x1]; m=np.load('work/m_main.npz'); cr=lambda a:a[y0:y1,x0:x1].astype('f4'); a=cr(m['alpha']); skin=np.clip(cr(m['seg'][...,3])+cr(m['seg'][...,2]),0,1); X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); st=lambda x,a,b:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
sk=cv2.dilate((skin>.12).astype('u1'),np.ones((5,5)))>0; hair=(a>.92)&~sk&(X>715)&(Y>588)&(im.mean(-1)<95); lb,n=nd.label(hair); s=nd.sum(hair,lb,range(1,n+1)); hair=lb==1+int(np.argmax(s)); print(hair.sum(),np.argwhere(hair).min(0),np.argwhere(hair).max(0))
idx=nd.distance_transform_edt(~hair,return_distances=False,return_indices=True); far=nd.distance_transform_edt(~hair); rng=np.random.default_rng(2); g=np.tile(rng.normal(0,1,(1,x1-x0)),(y1-y0,1)); g=cv2.GaussianBlur((g+rng.normal(0,.25,g.shape)).astype('f4'),(0,0),1.2)
C=im[tuple(idx)]; C=np.where(hair[...,None],C,cv2.GaussianBlur(C.astype('f4'),(0,0),2.)*(1+.22*g[...,None])); 
A=np.where(sk&(X>640)&(Y<738),1,a*(X>700)); A=cv2.GaussianBlur(np.where(sk,A,a*(X>690)).astype('f4'),(0,0),.8); A*=st(X,655,690)*st(745-Y+4*g,0,16)*st(Y,560,580)
# the same behind the other side, tucked in: it shows only when the head turns
sh=34; mx=lambda k:np.roll(k[:,::-1],0,1); XM=(x0+x1)-X; A2=mx(A); C2=mx(C); A2=np.roll(A2,(x0+x1-(772+0))-0-0,1)*0+cv2.warpAffine(A2,np.float32([[1,0,(352+sh)-((x0+x1)-775)],[0,1,0]]),(x1-x0,y1-y0)); C2=cv2.warpAffine(C2,np.float32([[1,0,(352+sh)-((x0+x1)-775)],[0,1,0]]),(x1-x0,y1-y0),borderMode=cv2.BORDER_REPLICATE)
L=X<560; A=np.where(L,0*A2,A); C=np.where(L[...,None],C2,C)
Image.fromarray(np.dstack([C,A*255]).clip(0,255).round().astype('u1')).save('out/nape-1.webp',quality=88,method=6,exact=True); cv2.imwrite('work/nape0.jpg',(C*A[...,None]+np.array([42,61,11])*(1-A[...,None]))[...,::-1])
