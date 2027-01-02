import sys,cv2,numpy as np,mediapipe as mp,glob
from mediapipe.tasks import python as P; from mediapipe.tasks.python import vision as V
def tracker(video=True): return V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path='ref/fl.task'),running_mode=V.RunningMode.VIDEO if video else V.RunningMode.IMAGE,num_faces=1))
STABLE=[33,133,263,362,168,6,197,195,5,4,10,151,9,8,107,336,127,356,234,454,93,323]
def norm(L,ref=None):
    s=STABLE[:14]; A=L[s]; c=A.mean(0); 
    if ref is None: k=np.linalg.norm(L[33]-L[263]); return (L-c)/k
    B=ref[s]; cb=B.mean(0); A=A-c; B=B-cb; U,S,Vt=np.linalg.svd(A.T@B); D=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]); R=U@D@Vt; k=(S*np.diag(D)).sum()/(A**2).sum(); return (L-c)@R*k+cb
if __name__=='__main__':
    v=cv2.VideoCapture(sys.argv[1]); fps=v.get(5); T=tracker(); O=[]; i=0
    while 1:
        ok,f=v.read()
        if not ok: break
        r=T.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(f,cv2.COLOR_BGR2RGB)),int(i*1000/fps)); h,w=f.shape[:2]; i+=1
        O.append(np.array([[p.x*w,p.y*h,p.z*w] for p in r.face_landmarks[0]]) if r.face_landmarks else np.full((478,3),np.nan))
    np.savez(sys.argv[2],L=np.array(O,'f4'),fps=fps); print(len(O),np.isnan(O).any((1,2)).sum())
