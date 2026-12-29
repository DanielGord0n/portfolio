# Height map of a face from one front photo (me.jpg, not in this repository). Needs mediapipe, scipy and pillow.
import numpy as np,mediapipe as mp
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import LinearNDInterpolator
im=Image.open('me.jpg').convert('RGB');S=720;im=im.resize((S,S),Image.LANCZOS);a=np.array(im);L=a@np.array([.3,.59,.11])/255
f=mp.solutions.face_mesh.FaceMesh(static_image_mode=True,refine_landmarks=True).process(a).multi_face_landmarks[0].landmark
P=np.array([[p.x*S,p.y*S,-p.z*S] for p in f]);print('mouth',P[13][:2]/S,P[14][:2]/S,P[61][:2]/S,P[291][:2]/S,'chin',P[152][:2]/S,'top',P[10][:2]/S,'w',P[234],P[454],'z',P[:,2].min(),P[:,2].max())
m=mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=0).process(a).segmentation_mask
m=nd.gaussian_filter(m,1.5)>.5;l,n=nd.label(m);m=l==(1+np.argmax([ (l==i+1).sum() for i in range(n)]));m=nd.binary_fill_holes(m)
y,x=np.mgrid[0:S,0:S]
face=LinearNDInterpolator(P[:468,:2],P[:468,2])(x,y);inside=~np.isnan(face)
chin=P[152];cx=(P[234][0]+P[454][0])/2
# the head behind the face: rounded from the outline
head=m&(y<chin[1]+10);d=nd.distance_transform_edt(np.pad(m,((0,0),(200,200)),mode='edge'))[:,200:-200]
rw=150;round_=np.sqrt(np.clip(1-(1-np.clip(d/rw,0,1))**2,0,1))
z0=np.nanpercentile(face,2);top=np.nanmax(face)
body=round_*(top-z0)*.62+z0-(top-z0)*.28      # head, hair, neck, shoulders
neck=nd.gaussian_filter(((y>P[234][1]+70)&~inside).astype(float),6)
body-=neck*(top-z0)*.42
shirt=m&(y>chin[1])&(L<.27);shirt=nd.binary_opening(shirt,iterations=4);body+=nd.gaussian_filter(shirt.astype(float),4)*(top-z0)*.20
up=np.clip((P[159][1]+20-y)/90,0,1);up=up*up*(3-2*up)
d2=np.sqrt(np.clip(1-(1-np.clip(d/170,0,1))**2,0,1));fz=np.nanmean(face[int(P[10][1])+6:int(P[10][1])+14,int(cx)-30:int(cx)+30])
body=body*(1-up)+(z0+(fz-z0)*(d2*1.06))*up
f0=np.where(inside,np.nan_to_num(face),-1e3);soft=(top-z0)*.05
z=np.where(m,soft*np.logaddexp(np.clip(f0,-600,None)/soft,body/soft),body)
z=nd.gaussian_filter(z,2.2)
# hair: a soft step out from the forehead
hair=m&(y<P[159][1]-22);dark=np.clip((.50-nd.gaussian_filter(L,3))/.22,0,1)*hair;dark=nd.gaussian_filter(dark,5)
z+=dark*(top-z0)*.10
# small relief from the photo: strands, brows, lids, lips
det=nd.gaussian_filter(L,1.8)-nd.gaussian_filter(L,16);core=nd.gaussian_filter(nd.binary_erosion(m,iterations=8).astype(float),4)
z+=np.clip(det,-.2,.2)*(top-z0)*(.42+dark*.5)*core
b=z0-(top-z0)*.55;h=np.where(m,.24+.76*np.clip((z-b)/(z.max()-b),0,1),0)
# tone: the photo's own light and dark, evened out
t=nd.gaussian_filter(L,1.0);lo,hi=np.percentile(t[m],[2,97]);t=np.clip((t-lo)/(hi-lo),0,1)**.8
t=np.clip(t+1.1*(t-nd.gaussian_filter(t,9)),0,1);t=.95*t**1.35
c=(slice(14,594),slice(70,650));h=h[c];t=t[c];n=h.shape[0];yy,xx=np.mgrid[0:n,0:n]
e=np.clip((330-np.hypot(xx-290,(yy-245)))/16,0,1);h*=np.where(yy>300,np.sin(e*np.pi/2),1)
np.save('face.npy',np.stack([h,t]));Image.fromarray(np.hstack([h,t]).__mul__(255).astype('u1')).save('face.png')
for k in (13,14,61,291,152): print(k,(P[k][:2]-[70,14])/580*144)
