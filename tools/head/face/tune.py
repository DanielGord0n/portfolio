import numpy as np
LIP=[6,12,14,17,19,20]
def tune(xs,X,amp=.9,u=.014,l=-.014,t=-.005):
    # open: 0 = lips closed, 1 = the widest vowels. The teeth fix grows with it, so the closed mouth stays the photo's.
    Y=X.copy(); g=Y[:,19,1]-Y[:,20,1]; g0=np.percentile(g,8); o=np.clip((g-g0)/(np.percentile(g,97)-g0),0,1)
    c=Y.mean(1,keepdims=True); R=Y-c; r0=R[np.argsort(g)[:max(3,len(g)//12)]].mean(0,keepdims=True)
    R[:,LIP]=r0[:,LIP]+(R[:,LIP]-r0[:,LIP])*amp; Y=R+c
    s=np.sqrt(o)[:,None]*1.; Y[:,17,1]+=u*s[:,0]; Y[:,19,2]+=l*s[:,0]; Y[:,20,1]+=t*s[:,0]; return Y,o
