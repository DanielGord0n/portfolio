import numpy as np, glob, time
from PIL import Image, ImageOps, ImageDraw
from gnm.prediction.predictors import landmarks, gmr
from gnm.prediction.predictors.core import camera as pc, rectangle
from gnm.prediction.predictors.detectors import iterative_detector
D='photos/'  # private, never committed
f=lambda k:glob.glob(D+f'*{k}*')[0]
# flip = selfie saved mirrored (mole on the wrong side); crop keeps Daniel only
S={'suit':(sorted(glob.glob(D+'*0849*'))[-1],1,(100,150,720,900)),'main':(f('38e6012f'),0,None),'front':(D+'front.png',0,None),
 'park':(f('0848'),1,(150,400,1320,1900)),'above':(f('0846'),1,(100,350,1320,1700)),'cabin':(f('0847'),0,(250,300,1230,1500))}
L=landmarks.LandmarkModel.from_custom_dir('models/glr-v4/v4_0/tflite/glr_head_large')
G=gmr.GMRModel.from_custom_dir('models/gmr-v4/v4_0/tflite/gmr_head')
det=iterative_detector.IterativeDetector(model=L)
out={}
sheet=[]
for n,(p,fl,cr) in S.items():
    im=ImageOps.exif_transpose(Image.open(p)).convert('RGB')
    if cr: im=im.crop(cr)
    if fl: im=ImageOps.mirror(im)
    im.save(f'work/v_{n}.png'); a=np.asarray(im)
    t=time.time(); b=det.predict_from_image(a); r=L.roi_from_box(b[0]); q=L.predict_from_image(a,roi=r)
    c=np.asarray(q.image_coordinates[0]); s=np.asarray(q.image_sigmas[0])
    g=G.predict_from_rois([a],[G.roi_from_box(rectangle.Rectangle.from_points(c))])
    for k in ['identity','expression','rotations','translation']: out[f'{n}_{k}']=np.asarray(getattr(g,k)[0])
    out[n+'_c']=c; out[n+'_s']=s; print(n,a.shape,time.time()-t,s.mean(),b[0])
    d=ImageDraw.Draw(im); 
    for x,y in c: d.ellipse((x-1.5,y-1.5,x+1.5,y+1.5),fill=(0,255,80))
    im.thumbnail((600,750)); sheet.append(im)
out['idx']=np.asarray(L.decoder.metadata.landmark_indices)
np.savez('work/lm.npz',**out)
W=Image.new('RGB',(sum(i.width for i in sheet),750)); x=0
for i in sheet: W.paste(i,(x,0)); x+=i.width
W.save('work/lm.jpg')
