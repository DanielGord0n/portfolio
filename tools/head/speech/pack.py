import sys; sys.path.insert(0,'ref')
from fitw import SH; import numpy as np,json
z=np.load('work/us.npz'); KEEP=[i for i,s in enumerate(SH) if s not in('lip_suck_b','lip_pressor')]; out={}
for n in z.files:
    W=z[n]; m=len(W)//2; w=(W[:m*2:2]+W[1:m*2:2])/2; q=np.round(np.clip(w[:,KEEP],0,1.1)/1.1*89).astype(int); q[q>=57]+=1 # skip backslash
    out[n]=''.join(chr(35+v) for v in q.ravel())
open('out/move.js','w').write('// Written by tools/head/speech/pack.py: how the lips and jaw move in each recording, 25 times a second.\nexport const PARTS = '+json.dumps([SH[i] for i in KEEP])+';\nexport const MOVE = '+json.dumps(out,separators=(',',':'),ensure_ascii=False)+';\n')
import os,gzip; print(os.path.getsize('out/move.js'),len(gzip.compress(open('out/move.js','rb').read())))
hd=json.load(open('work/hd.json')); s=open('out/move.js').read()+'// The head turning, nodding and tilting, and the brows, 12.5 times a second.\nexport const HEAD = '+json.dumps(hd,separators=(',',':'),ensure_ascii=False)+';\n'; open('out/move.js','w').write(s); print(len(s),len(gzip.compress(s.encode())))
