# headshot + recorded answer -> stored keypoints (no pixels yet), so looks can be tuned before the slow part
import sys,os,time,pickle; sys.path.insert(0,'ext2/ditto-talkinghead'); import inference as I, numpy as np, librosa, math
from stream_pipeline_offline import StreamSDK
def motion(ids,tag='',seed=7,src='work/v_main.png',**kw):
    S=StreamSDK('models/ditto/cpu.pkl','models/ditto/ditto_pytorch'); R=[]
    S.warp_f3d=lambda f,s,d:(R.append((s.copy(),d.copy())),0)[1]; S.decode_f3d=lambda f:0; S.putback=lambda a,b,c:0
    for i in ids:
        R.clear(); os.system(f'ffmpeg -y -v error -i /home/user/portfolio/site/audio/mcg/{i}-1.mp3 -af apad=pad_dur=0.4 -ar 16000 -ac 1 work/{i}.wav'); I.seed_everything(seed)
        S.setup(src,'work/_x.mp4',**kw); S.writer=lambda *a,**k:0
        a,_=librosa.load(f'work/{i}.wav',sr=16000); S.setup_Nd(math.ceil(len(a)/640))
        S.audio2motion_queue.put(S.wav2feat.wav2feat(a)); t=time.time()
        try: S.close()
        except AttributeError as e: print('close',e)
        s=S.source_info; pickle.dump(dict(x_s=R[0][0],x_d=np.concatenate([d for _,d in R])),open(f'dt/m/{i}{tag}.pkl','wb'))
        pickle.dump(dict(f_s=s['f_s_lst'][0],M=s['M_c2o_lst'][0],img=s['img_rgb_lst'][0]),open('dt/src.pkl','wb'))
        print(i,len(R),round(time.time()-t),'s',S.worker_exception)
if __name__=='__main__': motion(sys.argv[1:])
