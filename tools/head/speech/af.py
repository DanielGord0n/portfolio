import sys,json,subprocess,numpy as np,onnxruntime as ort,glob,os
from scipy.signal import get_window
net=ort.InferenceSession('models/w2v/onnx/model_int8.onnx',providers=['CPUExecutionProvider'])
def af(f):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','s16le','-ac','1','-ar','16000','-'],capture_output=True).stdout,'<i2').astype('f4')/32768; n=len(x)//320; Y=np.zeros((n,392),'f4')
    for s in range(0,len(x),160000):
        a=max(0,s-16000); X=x[a:s+176000]
        if len(X)<800: continue
        y=net.run(None,{net.get_inputs()[0].name:((X-X.mean())/(X.std()+1e-7))[None]})[0][0]; c=(a+np.arange(len(y))*320+200)/320; T=np.arange(s//320,min(n,(s+160000)//320)); 
        for q in range(y.shape[1]): Y[T,q]=np.interp(T+.5,c,y[:,q])
    p=np.pad(x,(400,800)); w=get_window('hann',800); F=np.array([np.abs(np.fft.rfft(p[i*320+160:i*320+960]*w,1024)) for i in range(n)])**2; fr=np.fft.rfftfreq(1024,1/16000); mel=lambda h:2595*np.log10(1+h/700); e=700*(10**(np.linspace(mel(80),mel(7600),34)/2595)-1); B=np.array([np.maximum(0,np.minimum((fr-e[i])/(e[i+1]-e[i]),(e[i+2]-fr)/(e[i+2]-e[i+1]))) for i in range(32)]); L=np.log(F@B.T+1e-7); L-=np.percentile(L,95); return Y,np.maximum(L,-12)
if __name__=='__main__':
    for n in ('one','two'): Y,L=af(f'ref/{n}.mp4'); np.savez(f'ref/{n}f.npz',Y=Y,L=L); print(n,Y.shape)
    for f in sorted(glob.glob('/home/user/portfolio/site/audio/mcg/*-1.mp3')): Y,L=af(f); np.savez('ref/c_'+os.path.basename(f)[:-6]+'.npz',Y=Y,L=L)
