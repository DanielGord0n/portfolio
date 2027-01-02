import sys,pickle,numpy as np,cv2,time; sys.path.insert(0,'ext2/ditto-talkinghead'); import torch; torch.set_num_threads(4)
from core.atomic_components.warp_f3d import WarpF3D; from core.atomic_components.decode_f3d import DecodeF3D
from core.atomic_components.putback import PutBack
c=pickle.load(open('models/ditto/cpu.pkl','rb'))
b='models/ditto/ditto_pytorch/'
def P(d):
    d=dict(d); d['model_path']=b+d['model_path'] if not d['model_path'].startswith('models/ditto') else d['model_path']; return d
k=c['base_cfg'] if 'base_cfg' in c else c
W=WarpF3D(P(k['warp_network_cfg'])); D=DecodeF3D(P(k['decoder_cfg'])); S=pickle.load(open('dt/src.pkl','rb')); PB=PutBack()
def face(xs,xd): return D(W(S['f_s'],xs,xd))
def full(xs,xd): return PB(S['img'],face(xs,xd),S['M'])
