from dren import *; import dren
from lift import *; dren.S=S=pickle.load(open('dt/src165.pkl','rb')); xs=pickle.load(open('dt/m/hi-c.pkl','rb'))['x_s']
import eyes_de; D6=eyes_de.D6; E=[11,13,15,16,18]; F=[np.asarray(face(xs,xs))]
for a in (.22,.42,.6,.78,1.):
    x=xs.copy(); x[0,E]+=D6[E]*1.45*a; F.append(np.asarray(face(xs,x)))
np.save('dt/lids.npy',np.stack(F).astype('f4')); np.save('dt/rest.npy',F[0].astype('f4'))
L=Lift(F[0],[400,400,720,540]); R=[L(f) for f in F]+[L.ph]; cv2.imwrite('work/lidsteps.jpg',np.vstack([np.hstack([cv2.resize(r,(960,420)) for r in R[i:i+2]]) for i in (0,2,4)]+[np.hstack([cv2.resize(L.ph,(960,420))]*2)])[...,::-1])
