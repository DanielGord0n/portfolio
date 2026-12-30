import numpy as np, onnxruntime as ort, cv2, sys
from huggingface_hub import hf_hub_download as dl
from ai_edge_litert.interpreter import Interpreter
P=dl('onnx-community/BiRefNet-portrait-ONNX','onnx/model.onnx'); Dp=dl('onnx-community/depth-anything-v2-small','onnx/model.onnx')
m=np.array([.485,.456,.406]); sd=np.array([.229,.224,.225])
a=None; b=ort.InferenceSession(Dp)
def run(s,im,h,w):
    x=((cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA)/255.-m)/sd).transpose(2,0,1)[None].astype('f4'); return s.run(None,{s.get_inputs()[0].name:x})[0].squeeze()
it=Interpreter('work/seg.tflite'); it.allocate_tensors()
for n in ['above','suit','park']:
    im=cv2.imread(f'work/v_{n}.png')[:,:,::-1]; H,W=im.shape[:2]
    al=np.ones((H,W),'f4')
    d=run(b,im,14*round(H/14*770/H) if 0 else 1036,14*round(1036*W/H/14)); d=cv2.resize(d,(W,H),interpolation=cv2.INTER_CUBIC)
    # hair segmentation on the head crop
    F=np.load('work/lm.npz')[n+'_c']; c=(F.min(0)+F.max(0))/2; s=np.ptp(F,axis=0).max()*.8; x0,y0=int(c[0]-s*.75),int(c[1]-s*1.0); q=int(1.5*s)
    pad=cv2.copyMakeBorder(im,q,q,q,q,cv2.BORDER_REPLICATE)[y0+q:y0+2*q,x0+q:x0+2*q]
    it.set_tensor(it.get_input_details()[0]['index'],(cv2.resize(pad,(256,256),interpolation=cv2.INTER_AREA)/255.).astype('f4')[None]); it.invoke(); S=it.get_tensor(it.get_output_details()[0]['index'])[0]
    S=np.exp(S-S.max(-1,keepdims=True)); S/=S.sum(-1,keepdims=True); S=cv2.resize(S,(q,q),interpolation=cv2.INTER_CUBIC); full=np.zeros((H,W,6),'f4'); full[...,0]=1
    ya,yb,xa,xb=max(0,y0),min(H,y0+q),max(0,x0),min(W,x0+q); full[ya:yb,xa:xb]=S[ya-y0:yb-y0,xa-x0:xb-x0]
    np.savez_compressed(f'work/m_{n}.npz',alpha=al.astype('f4'),depth=d.astype('f4'),seg=full)
    dv=(d-d.min())/np.ptp(d); vis=np.hstack([al,dv,full[...,1],full[...,3],full[...,2]]); cv2.imwrite(f'work/m_{n}.jpg',cv2.resize((vis*255).clip(0,255).astype('u1'),None,fx=.35,fy=.35)); print(n,d.min(),d.max())
