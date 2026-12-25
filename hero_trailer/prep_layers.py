import cv2,numpy as np,onnxruntime as ort,time
from scipy import ndimage as ndi
import sys; W=sys.argv[1].rstrip('/')+'/a/'
im=cv2.imread(W+'src.png'); m=np.load(W+'m.npz'); A,B,D=m['A'],m['B'],m['D']
s=ort.InferenceSession(W+'../models/sr.onnx'); i=s.get_inputs()[0]; print(i.shape,i.type)
def sr1(x):
    o=s.run(None,{i.name:(x[...,::-1]/255.).transpose(2,0,1)[None].astype(np.float32)})[0][0]
    return (o.clip(0,1).transpose(1,2,0)[...,::-1]*255).astype(np.float32)
def sr(x,T=104,p=12):
    h,w=x.shape[:2]; out=np.zeros((h*4,w*4,3),np.float32); X=cv2.copyMakeBorder(x,p,p+T,p,p+T,cv2.BORDER_REFLECT_101) if min(h,w)>T+p else cv2.copyMakeBorder(x,p,p+T,p,p+T,cv2.BORDER_REPLICATE)
    for y in range(0,h,T):
        for z in range(0,w,T):
            o=sr1(X[y:y+T+2*p,z:z+T+2*p])[p*4:(p+T)*4,p*4:(p+T)*4]
            hh,ww=min(T,h-y)*4,min(T,w-z)*4; out[y*4:y*4+hh,z*4:z*4+ww]=o[:hh,:ww]
    return out
mix=lambda x:.65*sr(x)+.35*cv2.resize(x,None,fx=4,fy=4,interpolation=cv2.INTER_LANCZOS4)
P=np.maximum(A,B); P[P<.12]=0; P=np.clip((P-.3)/.5,0,1)
lab,n=ndi.label(P>.2); big=np.argmax(ndi.sum(P>.2,lab,range(1,n+1)))+1; P=P*(ndi.binary_dilation(lab==big,iterations=2))
# foreground plants: closer than person
yy,xx=np.mgrid[:1080,:608]
F=np.clip((D-.44)/.08,0,1)*np.clip((yy-440)/60,0,1); F[:, :200]*=(yy[:, :200]>860)
bgm=(ndi.binary_dilation((P>.03),iterations=7)).astype(np.uint8)
bg=cv2.inpaint(im,bgm*255,9,cv2.INPAINT_TELEA)
# texture the hole from the neighbouring stream
sh=np.roll(im,-150,1); bl=cv2.GaussianBlur
hole=bl(bgm.astype(np.float32),(0,0),6)[...,None]
det=sh.astype(np.float32)-bl(sh,(0,0),18).astype(np.float32)
bg=np.clip(bl(bg,(0,0),4)*hole+bg*(1-hole)+det*hole*.7,0,255).astype(np.uint8)
t=time.time(); S=mix(im); BG=mix(bg); print(time.time()-t)
u=lambda a:cv2.resize(a.astype(np.float32),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC).clip(0,1)
Pu=np.clip((u(P)-.35)/.4,0,1)
np.savez(W+'l.npz',S=S.clip(0,255).astype(np.uint8),BG=BG.clip(0,255).astype(np.uint8),P=(Pu*255).astype(np.uint8),F=(u(F)*255).astype(np.uint8),D=u(D).astype(np.float16))
cv2.imwrite(W+'bg.png',cv2.resize(BG,(608,1080)))
cv2.imwrite(W+'fg.png',cv2.resize(S*u(F)[...,None],(608,1080)))
# x16 face
f=S[470*4:590*4,240*4:360*4].clip(0,255).astype(np.uint8); cv2.imwrite(W+'face4.png',f)
cv2.imwrite(W+'chk2.png',np.hstack([cv2.resize(BG,(608,1080)),cv2.resize(S*u(F)[...,None],(608,1080)),cv2.resize(S*Pu[...,None]+60*(1-Pu[...,None]),(608,1080)),cv2.resize(f,(1080,1080))]))
