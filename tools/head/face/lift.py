# puts a generated 512 face crop back on the photo's own pixels, and gives it the photo's fine detail back
import numpy as np,cv2,pickle
S=pickle.load(open('dt/src165.pkl','rb')); M=S['M'][:2].astype('f8'); PH=S['img'].astype('f4'); H,W=PH.shape[:2]
def up(im,box): # box in photo pixels
    x0,y0,x1,y1=box; A=M.copy(); A[:,2]-=[x0,y0]; return cv2.warpAffine(im.astype('f4'),A,(x1-x0,y1-y0),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
class Lift:
    def __init__(s,rest,box):
        s.box=box; x0,y0,x1,y1=box; s.ph=PH[y0:y1,x0:x1]; s.r=up(rest,box); s.low=cv2.GaussianBlur(s.ph,(0,0),14)/np.maximum(cv2.GaussianBlur(s.r,(0,0),14),1)
        s.hf=s.ph-s.r*s.low; s.g0=cv2.cvtColor(s.r.clip(0,255).astype('u1'),cv2.COLOR_RGB2GRAY); s.dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); s.yy,s.xx=np.mgrid[:y1-y0,:x1-x0].astype('f4')
    def __call__(s,im):
        u=up(im,s.box); g=cv2.cvtColor(u.clip(0,255).astype('u1'),cv2.COLOR_RGB2GRAY); f=s.dis.calc(g,s.g0,None); f=cv2.GaussianBlur(f,(0,0),2)
        w=lambda a:cv2.remap(a,s.xx+f[...,0],s.yy+f[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        e=np.abs(w(s.r)-u).max(-1); e=cv2.GaussianBlur(e,(0,0),2.5); k=np.clip(1-(e-5)/9,0,1)[...,None]  # no old detail where something new shows: teeth, tongue, eyelid
        return (u*s.low+w(s.hf)*k).clip(0,255)
