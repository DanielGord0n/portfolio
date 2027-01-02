# generated face crops -> pictures of the mouth, lined up with the photo and with its detail back
import sys,os,subprocess; from lift import *
MB=[352,540,760,876]; L=Lift(np.load('dt/rest.npy'),MB)
for i in sys.argv[1:]:
    d=f'out/mf/{i}'; os.makedirs(d,exist_ok=True); [os.remove(f'{d}/{f}') for f in os.listdir(d)]
    r=subprocess.run(['ffmpeg','-v','error','-i',(f'dt/warm/{i}.mp4' if os.path.exists(f'dt/warm/{i}.mp4') else f'dt/mouth/{i}.mp4'),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout; F=np.frombuffer(r,'u1').reshape(-1,512,512,3)
    last=None
    for n,f in enumerate(F): cv2.imwrite(f'{d}/{n+1:04d}.webp',L(f)[...,::-1].round().astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,96])
    print(i,len(F))
