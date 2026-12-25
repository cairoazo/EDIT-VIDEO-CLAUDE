import cv2,numpy as np
from math import sin,cos,pi,radians
W,H,FPS=1920,1080,25
def local(img,c,ang,fn,ru,rv0,rv1,paint=None):
    """remap in rotated local coords; fn(u,v)->src v"""
    a=radians(ang);R=int(max(ru,abs(rv0),abs(rv1))*1.5)+4;h,w=img.shape[:2]
    x0,x1=max(int(c[0])-R,0),min(int(c[0])+R,w);y0,y1=max(int(c[1])-R,0),min(int(c[1])+R,h)
    y,x=np.mgrid[y0:y1,x0:x1].astype('f4');dx,dy=x-c[0],y-c[1]
    u=dx*cos(a)+dy*sin(a);v=-dx*sin(a)+dy*cos(a);v2=fn(u,v).astype('f4');d=v2-v
    roi=cv2.remap(img,x-d*sin(a),y+d*cos(a),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    if paint is not None: roi=paint(roi,u,v)
    img[y0:y1,x0:x1]=roi
def sm(x): x=np.clip(x,0,1);return x*x*(3-2*x)
def mouth_open(img,c,ang,hw,hh,o,fall=1.15):
    # c = mouth centre; interior spans v in [-hh,hh]
    H0=2*hh;F=H0*(1+fall)
    def fn(u,v):
        w=1-sm((np.abs(u)-hw*.9)/(hw*1.0));e=1-(1-o)*w;t=v+hh;b=H0*e
        s=np.where(t<=0,t,np.where(t<b,t/np.maximum(e,.05),H0+(t-b)*(F-H0)/(F-b)));s=np.where(t>=F,t,s);return s-hh
    local(img,c,ang,fn,hw*2,-hh,F)
def mouth_closed(img,c,ang,hw,sag,g,maxg,teeth=True):
    if g<1: return
    F=maxg*2.3
    line=lambda u:sag*(1-(u/hw)**2)
    prof=lambda u:np.sqrt(np.clip(1-(u/hw)**2,0,1))
    def fn(u,v):
        w=np.where(np.abs(u)<hw,prof(u),0);G=g*w;t=v-line(np.clip(u,-hw,hw))
        s=np.where(t<=0,t,np.where(t<G,0,(t-G)*F/(F-G)));s=np.where(t>=F,t,s)
        return s+line(np.clip(u,-hw,hw))
    def paint(r,u,v):
        w=prof(u*1.03);G=g*w;t=v-line(np.clip(u,-hw,hw))
        a=np.clip(t+.8,0,1)*np.clip(G-t+.5,0,1)*(np.abs(u)<hw*.97)
        col=np.empty(r.shape,'f4');col[:]=(28,18,62)
        q=t/np.maximum(G,1);col=np.where(((q>.62)&(np.abs(u)<hw*.6))[...,None],(86,78,176),col)
        if teeth: col=np.where(((t<min(g*.28,maxg*.24))&(np.abs(u)<hw*.72))[...,None],(236,240,244),col)
        col=cv2.GaussianBlur(col.astype('f4'),(0,0),1.3);a=cv2.GaussianBlur(a.astype('f4'),(0,0),1)[...,None]
        return (r*(1-a)+col*a).astype('u1')
    local(img,c,ang,fn,hw*1.2,-hw*.4,F,paint)
def blink(img,c,ang,hw,hh,b):
    if b<.03:return
    a=radians(ang);bx,by=c[0]-sin(a)*hh*1.45,c[1]+cos(a)*hh*1.45
    skin=np.median(img[int(by)-3:int(by)+4,int(bx)-6:int(bx)+7].reshape(-1,3),0)
    def paint(r,u,v):
        q=np.clip(1-(u/(hw*1.1))**2,0,1);env=np.sqrt(q);top=-hh*1.12*env;bot=hh*1.12*env
        edge=top+(hh*.62*env+hh*.12-top)*b
        lid=np.clip(v-top+.5,0,1)*np.clip(edge-v+.5,0,1)*(np.abs(u)<hw*1.1)
        th=max(2.,hh*.13);ls=np.clip(th/2+.5-np.abs(v-edge),0,1)*(np.abs(u)<hw*1.05)
        lid,ls=[cv2.GaussianBlur(k.astype('f4'),(0,0),1.1)[...,None] for k in(lid,ls)]
        sh=skin*(1-.10*np.clip((v-top)/(2*hh),0,1))[...,None]
        r=r*(1-lid)+sh*lid;return (r*(1-ls)+np.array([22,24,38])*ls).clip(0,255).astype('u1')
    local(img,c,ang,lambda u,v:v,hw*1.4,-hh*1.8,hh*1.8,paint)
def blinkcurve(t,seed,active=True):
    p=2.7+.5*(seed%3);x=(t+seed*.77)%p;return max(0,1-abs(x-.1)/.1) if x<.2 else 0
class Field:
    """sum of soft rigid transforms (inverse map approx)"""
    def __init__(s,x,y): s.x,s.y=x,y;s.dx=np.zeros_like(x);s.dy=np.zeros_like(x)
    def ell(s,c,r,soft=.45): return 1-sm((np.sqrt(((s.x-c[0])/r[0])**2+((s.y-c[1])/r[1])**2)-1)/soft)
    def move(s,c,r,piv,ang,tx=0,ty=0,sy=1,soft=.45):
        w=s.ell(c,r,soft);a=-radians(ang);X,Y=s.x-piv[0]-tx,s.y-piv[1]-ty
        s.dx+=w*(X*cos(a)-Y*sin(a)-(s.x-piv[0]));s.dy+=w*((X*sin(a)+Y*cos(a))/sy-(s.y-piv[1]))
def camera(cx,cy,vh):
    z=vh/H;x,y=np.meshgrid(np.arange(W,dtype='f4'),np.arange(H,dtype='f4'))
    return cx+(x-W/2)*z,cy+(y-H/2)*z
def affine_over(dst,rgba,M):
    h,w=dst.shape[:2];o=cv2.warpAffine(rgba,M,(w,h),flags=cv2.INTER_LINEAR)
    a=o[...,3:4].astype('f4')/255;return (dst*(1-a)+o[...,:3]*a).astype('u1')

_g=(1+5**.5)/2
_V=np.array([(0,a,b*_g) for a in(1,-1) for b in(1,-1)]+[(a,b*_g,0) for a in(1,-1) for b in(1,-1)]+[(b*_g,0,a) for a in(1,-1) for b in(1,-1)],'f4');_V/=np.linalg.norm(_V[0])
_F=[]
for i in range(12):
    for j in range(i):
        for k in range(j):
            if min(_V[i]@_V[j],_V[j]@_V[k],_V[i]@_V[k])>.4:_F.append(_V[i]+_V[j]+_V[k])
_F=np.array(_F);_F/=np.linalg.norm(_F[0])
def ball(r,roll,tilt=.4):
    n=int(2*r+8);y,x=(np.mgrid[:n,:n].astype('f4')-(n-1)/2)/r;q=x*x+y*y;z=np.sqrt(np.clip(1-q,0,1));P=np.stack([x,y,z],-1)
    c,s=cos(roll),sin(roll);Rz=np.array([[c,-s,0],[s,c,0],[0,0,1]]);c,s=cos(tilt),sin(tilt);Rx=np.array([[1,0,0],[0,c,-s],[0,s,c]])
    p=P@(Rz@Rx);dv=np.sort(p@_V.T,-1);df=np.sort(p@_F.T,-1)
    pen=np.clip((dv[...,-1]-.935)/.012,0,1);seam=1-np.clip((df[...,-1]-df[...,-2])/.03,0,1)
    L=np.clip(P@np.array([.35,-.75,.56]),0,1);sh=.50+.55*L
    col=np.array([236,242,246])*(1-.45*seam*(1-pen))[...,None];col=col*(1-pen[...,None])+np.array([40,36,36])*pen[...,None]
    col=col*sh[...,None]+np.array([10,45,25])*(np.clip(y,0,1)*.6)[...,None]
    a=np.clip((1-np.sqrt(q))*r+.5,0,1)*255
    return np.dstack([col.clip(0,255),a]).astype('u1')
