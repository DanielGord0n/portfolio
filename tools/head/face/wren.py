import subprocess,os,sys
ids='hi lead math tools fun who fix now grad mail dunno where study how langs users tours facts models cloud'.split()
from dren import *; from tune import tune; import dren; from smile import smile
K=dict(hi=(.5,.6),fun=(.45,.6),dunno=(.3,.35),who=(.3,.35)); ss=lambda a:(lambda q:q*q*(3-2*q))(np.clip(a,0,1))
dren.S=S=pickle.load(open('dt/src165.pkl','rb'))
for i in ids:
    o=f'dt/warm/{i}.mp4'
    if os.path.exists(o): continue
    if i=='idle':
        xs=pickle.load(open('dt/m/hi-c.pkl','rb'))['x_s']; Y=np.concatenate([smile(xs,.6*k/11) for k in range(12)])
    elif not os.path.exists(f'dt/m/{i}-c.pkl'): subprocess.run([sys.executable,'mot_all.py',i],stdout=open('dt/log','a'),stderr=subprocess.STDOUT,timeout=300)
    if i!='idle':
     m=pickle.load(open(f'dt/m/{i}-c.pkl','rb')); xs=m['x_s']; Y,_=tune(xs,m['x_d'],u=.014,l=-.013); n=len(Y); k=6
     for j in range(k): a=j/k; a=a*a*(3-2*a); Y[j]=xs[0]*(1-a)+Y[j]*a; Y[n-1-j]=xs[0]*(1-a)+Y[n-1-j]*a
     # a warm face while speaking; it lingers after the last word, then lets go
     a,b=K.get(i,(.2,.26)); hold=20 if i in K else 10; off=18; Y=np.concatenate([Y,np.repeat(xs,hold+off,0)]); j=np.arange(len(Y)); w=ss(j/14)*(a+(b-a)*ss((j-n+18)/18))*(1-ss((j-n-hold)/off)); Y=np.stack([smile(y,q) for y,q in zip(Y,w)])
    n=len(Y); p=subprocess.Popen(f'ffmpeg -y -v error -f rawvideo -pix_fmt rgb24 -s 512x512 -r 25 -i - -c:v libx264 -crf 8 -pix_fmt yuv444p {o}.part.mp4',shell=True,stdin=subprocess.PIPE)
    last=None; t=time.time(); c=0
    for y in Y:
        if last is None or np.abs(y-last).max()>.0006: im=np.asarray(face(xs,y[None])).clip(0,255).round().astype('u1'); last=y; c+=1
        p.stdin.write(im.tobytes())
    p.stdin.close(); p.wait(); os.rename(o+'.part.mp4',o); np.save(f'dt/warm/{i}.npy',Y); print(i,n,c,round(time.time()-t),'s',flush=True)
