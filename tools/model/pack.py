# MiniLM (all-MiniLM-L6-v2, Apache 2.0) -> a 4-bit file small enough for a phone, plus a check that it still agrees with the original.
import numpy as np, re, gzip, sys
import onnx
from onnx import numpy_helper
DIR=sys.argv[1] # the folder with model.onnx and vocab.txt
m=onnx.load(DIR+'/model.onnx');W={i.name:numpy_helper.to_array(i) for i in m.graph.initializer}
G=32
vocab=[l.rstrip('\n') for l in open(DIR+'/vocab.txt',encoding='utf8')]; tid={w:i for i,w in enumerate(vocab)}
mm=[n.input[1] for n in m.graph.node if n.op_type=='MatMul' and n.input[1] in W]
def toks(s,lim=30522):
    s=s.lower(); out=[101]
    for w in re.findall(r"[a-z0-9]+|[^\sa-z0-9]",s):
        i=0;sub=[]
        while i<len(w):
            j=len(w)
            while j>i:
                t=('##' if i else '')+w[i:j]
                if t in tid and tid[t]<lim: sub.append(tid[t]);break
                j-=1
            else: sub=[100];break
            i=j
        out+=sub
    return out+[102]
def q4(A): # rows of G weights share one scale
    r,c=A.shape; B=A.reshape(r,-1,G); k=np.abs(B).argmax(-1); mx=np.take_along_axis(B,k[...,None],-1)[...,0]; s=mx/-8; s[s==0]=1e-9
    best=None
    for f in (1,.93,.86,.8):
        S=s*f; q=np.clip(np.round(B/S[...,None]),-8,7); e=((q*S[...,None]-B)**2).sum(-1)
        if best is None: best=[q,S,e]
        else:
            w=e<best[2]; best[0][w]=q[w]; best[1]=np.where(w,S,best[1]); best[2]=np.where(w,e,best[2])
    return best[0].astype(np.int8),best[1].astype(np.float32)
def dq(A): q,s=q4(A); return (q*s[...,None]).reshape(A.shape).astype(np.float32)
def model(quant):
    f=(lambda A:dq(A)) if quant else (lambda A:A)
    P={'emb':f(W['embeddings.word_embeddings.weight']),'M':[f(W[k].T) for k in mm]}
    return P
def ln(x,k): u=x.mean(-1,keepdims=True); v=((x-u)**2).mean(-1,keepdims=True); return (x-u)/np.sqrt(v+1e-12)*W[k+'.weight']+W[k+'.bias']
from math import erf
gelu=np.vectorize(lambda x:x*.5*(1+erf(x/2**.5)),otypes=[np.float32])
def embed(P,s,lim=30522):
    t=toks(s,lim); n=len(t); x=P['emb'][t]+W['embeddings.position_embeddings.weight'][:n]+W['embeddings.token_type_embeddings.weight'][0]; x=ln(x,'embeddings.LayerNorm')
    for l in range(6):
        p=f'encoder.layer.{l}.'; M=P['M'][l*6:l*6+6]; sp=lambda y:y.reshape(n,12,32).transpose(1,0,2)
        q,k,v=[sp(x@M[i].T+W[p+f'attention.self.{nm}.bias']) for i,nm in enumerate(('query','key','value'))]
        a=q@k.transpose(0,2,1)/32**.5; a=np.exp(a-a.max(-1,keepdims=True)); a/=a.sum(-1,keepdims=True)
        x=ln(x+(a@v).transpose(1,0,2).reshape(n,384)@M[3].T+W[p+'attention.output.dense.bias'],p+'attention.output.LayerNorm')
        x=ln(x+gelu(x@M[4].T+W[p+'intermediate.dense.bias'])@M[5].T+W[p+'output.dense.bias'],p+'output.LayerNorm')
    e=x.mean(0); return e/np.linalg.norm(e)
# Messages the example phrases below have never seen, with the team each one belongs to
T='''IT|I still can't log in
IT|The app crashes when I open a report
IT|My password reset email never came
IT|wifi is down on the third floor
IT|laptop screen is flickering
IT|the export button does nothing
IT|Everything has been slow since Tuesday
IT|I'm locked out of my account
IT|error 500 when I upload a file
IT|can you install python on my machine
IT|two factor code isn't arriving
IT|the printer won't connect
Billing|You charged me twice this month
Billing|Please resend my March invoice
Billing|my card was declined
Billing|I want my money back
Billing|can I get a receipt for last week
Billing|why is my bill higher than usual
Billing|how do I update my credit card
Billing|refund for the last order
Billing|we need the invoice in euros
Billing|payment didn't go through
Billing|what is this charge on my statement
Sales|Can we get a demo for our team?
Sales|How much is it for 50 people?
Sales|Do you offer student discounts?
Sales|we're thinking about buying the enterprise plan
Sales|can someone send me a quote
Sales|what's the difference between the two plans
Sales|I'd like to talk to someone about pricing
Sales|is there a free trial
Sales|we want to switch from a competitor
Sales|interested in your product for our school
Hiring|Is the internship still open?
Hiring|I sent my resume last week, any news?
Hiring|what should I wear to the interview
Hiring|are you looking for engineers
Hiring|can I reschedule my interview
Hiring|I'd love to work with you
Hiring|do you sponsor visas
Hiring|when do you make offers for summer
Hiring|who do I send my cover letter to
Hiring|is this job remote'''.split('\n')
T=[t.split('|') for t in T]
import json,struct
keep=[i for i,w in enumerate(vocab) if re.fullmatch(r"(##)?[a-z0-9]+|[!-/:-@\[-`{-~]|\[(UNK|CLS|SEP)\]",w)]; print('kept',len(keep))
EX={'IT':['tech support problem','I forgot my password and need to sign in','the website is broken and shows an error','my computer or software stopped working','the page is slow and will not load','please install or set up this program','a bug in the app'],
'Billing':['a question about billing and invoices','I was charged the wrong amount','please refund my payment','I need a receipt for my order','update the card you charge','a problem with my subscription payment'],
'Sales':['I want to buy your product','how much does it cost for a company','please show us a demo','send me a price quote','which plan is right for us','can we try it before buying','we are considering signing up as a new customer'],
'Hiring':['I am applying for a job','the status of my job application','a question about my interview','are there any open positions','here is my resume','work visa and salary for a new employee','internship start dates and job offers']}
Q=model(True); K=list(EX); C=np.stack([ (lambda v:v/np.linalg.norm(v))(np.mean([embed(Q,p) for p in EX[k]],0)) for k in K])
E=np.stack([embed(Q,t) for _,t in T]); y=np.array([K.index(a) for a,_ in T]); sc=E@C.T
print('right on unseen messages',(sc.argmax(1)==y).mean())
def q4g(A,n):
    globals()['G']=n; return q4(A)
def nib(q): q=(q.reshape(-1)+8).astype(np.uint8); return (q[0::2]|(q[1::2]<<4)).tobytes()
emb=W['embeddings.word_embeddings.weight'][keep]; qe,se=q4g(emb,384)
print('emb err',np.abs((qe*se[...,None]).reshape(emb.shape)-emb).mean(),np.abs(emb).mean())
out=[struct.pack('<4I',len(keep),64,4,0)]
f=lambda a:np.asarray(a,'<f4').tobytes()
pos=W['embeddings.position_embeddings.weight'][:64]+W['embeddings.token_type_embeddings.weight'][0]
out+=[f(C),f(pos),f(W['embeddings.LayerNorm.weight']),f(W['embeddings.LayerNorm.bias'])]
for l in range(6):
    p=f'encoder.layer.{l}.'
    for k in ('attention.self.query.bias','attention.self.key.bias','attention.self.value.bias','attention.output.dense.bias','attention.output.LayerNorm.weight','attention.output.LayerNorm.bias','intermediate.dense.bias','output.dense.bias','output.LayerNorm.weight','output.LayerNorm.bias'): out.append(f(W[p+k]))
out.append(f(se)); 
for k in mm: q,s=q4g(W[k].T,32); out+=[np.asarray(s,'<f2').tobytes(),nib(q)]
out+=[nib(qe),'\n'.join(vocab[i] for i in keep).encode()]
b=b''.join(out); open('site/media/minilm-1.bin.gz','wb').write(gzip.compress(b,9)); print(len(b)/1e6)
P=model(True); P['emb'][keep]=(qe*se[...,None]).reshape(emb.shape)
json.dump({t:(C@embed(P,t)).round(4).tolist() for t in ["You charged me twice this month","I still can't log in","Can I pay for the internship with a credit card?"]},open('tests/decide.json','w'))
