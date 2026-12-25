import cv2,numpy as np,onnxruntime as ort
from PIL import Image
import sys; W=sys.argv[1].rstrip('/')+'/'  # work dir with models/ and a/
im=np.array(Image.open(sys.argv[2]).convert('RGB'))
cv2.imwrite(W+'a/src.png',im[...,::-1])
def run(m,x): 
    s=ort.InferenceSession(W+'models/'+m,providers=['CPUExecutionProvider']); return s.run(None,{s.get_inputs()[0].name:x.astype(np.float32)})[0].squeeze()
# crop round the person for sharper mask
x0,y0,x1,y1=130,440,480,1010
c=im[y0:y1,x0:x1]
def seg(m,sz,mean,std):
    a=cv2.resize(c,(sz,sz),interpolation=cv2.INTER_AREA if sz<350 else cv2.INTER_CUBIC)/255.; a=(a-mean)/std
    o=run(m,a.transpose(2,0,1)[None]); o=(o if o.ndim==2 else o[0]); o=(o-o.min())/(o.max()-o.min())
    full=np.zeros(im.shape[:2],np.float32); full[y0:y1,x0:x1]=cv2.resize(o,(x1-x0,y1-y0)); return full
A=seg('isnet.onnx',1024,.5,1.); B=seg('human.onnx',320,np.array([.485,.456,.406]),np.array([.229,.224,.225]))
h,w=im.shape[:2]; a=cv2.resize(im,(w//14*14//1,h//14*14))/255.; a=cv2.resize(a,(518,924)); a=(a-[.485,.456,.406])/[.229,.224,.225]
D=run('depth.onnx',a.transpose(2,0,1)[None]); D=(D-D.min())/(D.max()-D.min()); D=cv2.resize(D,(w,h))
np.savez(W+'a/m.npz',A=A,B=B,D=D)
g=lambda m:np.repeat((m*255).astype(np.uint8)[...,None],3,2)
cut=(im*A[...,None]+np.array([255,0,255])*(1-A[...,None])).astype(np.uint8)
cv2.imwrite(W+'a/chk.png',np.hstack([g(A),g(B),g(D),cut])[...,::-1])
