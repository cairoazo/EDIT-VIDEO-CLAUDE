"""Semakan kelipan: python3 qa.py frames/540 -> lompatan luminans/warna antara bingkai, selain pada potongan."""
import sys,glob,subprocess,numpy as np
from concurrent.futures import ThreadPoolExecutor
f=sorted(glob.glob(sys.argv[1]+'/babak*/*.jpg'));W,H=96,54
nums=[int(x[-9:-4]) for x in f];gap=[n for n in range(2550) if n not in set(nums)];print('bingkai',len(f),'hilang',gap[:10])
def part(b):
    raw=subprocess.run(['ffmpeg','-v','error','-start_number',str(b[0]),'-framerate','30','-i',b[1]+'/f%05d.jpg','-vf',f'scale={W}:{H}:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.float32)
C=[0,225,600,1050,1650,2025,2550];a=np.concatenate(list(ThreadPoolExecutor(4).map(part,[(C[i],f'{sys.argv[1]}/babak{i+1}') for i in range(6)])))
m=a.mean((1,2,3));d1=np.abs(np.diff(m));cut={225,600,915,1050,1650,1763,2025}
# kelipan = songsang arah: |2b-a-c| besar berbanding |c-a|
fl=np.abs(2*a[1:-1]-a[:-2]-a[2:])-np.abs(a[2:]-a[:-2]);fl=np.clip(fl,0,None).mean((1,2,3))
near=lambda n:any(abs(n-c)<=4 for c in cut)
for name,v,o in(('lompat luminans',d1,1),('kelipan',fl,1)):
    r=[(int(i+o),round(float(v[i]),2)) for i in np.argsort(-v) if not near(i+o)][:12];print(name,'median',round(float(np.median(v)),3),r)
