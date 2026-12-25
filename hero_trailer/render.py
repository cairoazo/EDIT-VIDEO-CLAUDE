"""Mountain Explorer character trailer: layered 2.5D render from one photo.
usage: render.py ASSET_DIR OUT_DIR [frame ...]   (ASSET_DIR holds l.npz, face src and fonts)"""
import sys,os,cv2,numpy as np
from multiprocessing import Pool
from scipy import ndimage as ndi
from PIL import Image,ImageDraw,ImageFont
AD,OUT=sys.argv[1].rstrip('/')+'/',sys.argv[2].rstrip('/')+'/'
W,H,FPS,N=1920,1080,30,450
cv2.setNumThreads(1)
f32=np.float32
XX,YY=np.meshgrid(np.arange(W,dtype=f32)-W/2,np.arange(H,dtype=f32)-H/2)
C=lambda r,g,b:np.array([b,g,r],f32)
TEAL,AMB,ORG,GRN=C(.15,.85,.9),C(1,.62,.22),C(1,.36,.08),C(.45,1,.4)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
lerp=lambda a,b,t:a+(b-a)*t
ramp=lambda t,k=3:1-(1-np.clip(t,0,1))**k          # fast in, slow out
bl=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
def gl(a,s):   # cheap wide blur
    k=max(1,int(s/3)); q=cv2.resize(a,(W//k,H//k),interpolation=cv2.INTER_AREA); return cv2.resize(bl(q,s/k),(W,H))
def load():
    d=np.load(AD+'l.npz'); S,BG,P,F,D=[d[k] for k in ('S','BG','P','F','D')]
    # faces: stay close to the original pixels rather than the upscaler's guess
    src=cv2.resize(cv2.imread(AD+'src.png'),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)
    m=np.zeros(S.shape[:2],f32); cv2.ellipse(m,(292*4,534*4),(38*4,44*4),0,0,360,1,-1); m=bl(m,24)[...,None]
    S=(S*(1-.7*m)+src*.7*m).astype(np.uint8)
    q=S[2380:2780,936:1005].astype(int); hol=((q[...,1]>q[...,2]+4)|(q.mean(2)>95)).astype(np.uint8); hol=cv2.dilate(hol,np.ones((9,9)))
    P=P.copy(); P[2380:2780,936:1005]=(P[2380:2780,936:1005]*(1-bl(hol.astype(f32),2))).astype(np.uint8)
    p2=cv2.resize(P,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
    dist=ndi.distance_transform_edt(p2>110).astype(f32)
    sm=bl(p2.astype(f32)/255,7); gx=-cv2.Sobel(sm,-1,1,0);gy=-cv2.Sobel(sm,-1,0,1); n=np.hypot(gx,gy)+1e-4
    lum=bl(cv2.cvtColor(cv2.resize(S,(p2.shape[1],p2.shape[0])),cv2.COLOR_BGR2GRAY).astype(f32)/255,1)
    edge=np.exp(-dist/7)*(p2>20); infl=1-np.exp(-dist/45)
    G=np.dstack([gx/n,gy/n,edge,infl]).astype(f32)
    pyr={}
    for l in (4,2,1):
        r=lambda a:a if a.shape[0]==1080*l else cv2.resize(a,(608*l,1080*l),interpolation=cv2.INTER_AREA)
        pyr[l]=dict(bg=r(BG),s=np.dstack([r(S),r(P)]),f=np.dstack([r(S),r(F)]),d=r(D.astype(f32)))
    pyr['G']=G
    rs=np.random.RandomState(5); nz=np.zeros((540,960),f32)
    for o in range(5):
        k=2**o; nz+=cv2.resize(rs.rand(5*k,8*k).astype(f32),(960,540),interpolation=cv2.INTER_CUBIC)/k
    pyr['nz']=(nz-nz.min())/(nz.max()-nz.min())
    return pyr
T=None
def coords(cx,cy,z,rot=0):
    c,s=np.cos(rot)/z,np.sin(rot)/z
    return cx+XX*c+YY*s, cy-XX*s+YY*c
def samp(tex,l,x,y,border=cv2.BORDER_REFLECT_101,interp=cv2.INTER_LINEAR):
    return cv2.remap(tex,x.astype(f32)*l,y.astype(f32)*l,interp,borderMode=border)
lev=lambda z:1 if z<=1.3 else 2 if z<=2.6 else 4
def person(cx,cy,z,px=0,yaw=0,rot=0,foc=300):
    """px: camera shift in source px. yaw: relief swing in radians."""
    x,y=coords(cx+px,cy,z,rot); l=lev(z); BC=cv2.BORDER_CONSTANT
    if yaw:
        x=foc+(x-foc)/np.cos(yaw); inf=samp(T['G'],2,x,y,BC)[...,3]; x=x+np.sin(yaw)*10*(inf-.5)
    a=samp(T[l]['s'],l,x,y,BC,cv2.INTER_CUBIC).astype(f32)/255; g=samp(T['G'],2,x,y,BC)
    return a[...,:3],a[...,3:4],g
def jungle(cx,cy,z,px=0,rot=0,dz=.8,depth=16):
    x,y=coords(cx+px*.35,cy,z*dz,rot); l=lev(z); d=samp(T[1]['d'],1,x,y)
    return samp(T[l]['bg'],l,x+px*.8*(d-.2)*depth/16,y).astype(f32)/255
def plants(cx,cy,z,px=0,rot=0,dz=1.12):
    x,y=coords(cx+px*1.9,cy,z*dz,rot); l=lev(z); a=samp(T[l]['f'],l,x,y).astype(f32)/255; return a[...,:3],a[...,3:4]
over=lambda b,c,a:b*(1-a)+c*a
def light(rgb,g,al,amb,rims,con=1.0):
    """rims: list of (angle, colour, strength)"""
    o=np.clip(rgb,0,1)**con*amb
    for ang,col,k in rims:
        r=np.clip(g[...,0]*np.cos(ang)+g[...,1]*np.sin(ang),0,1)**1.3*g[...,2]
        o=o+(r*k)[...,None]*col*(.45+1.1*rgb.mean(2,keepdims=True))
    return o
def fog(t,s=1.,sp=40):
    n=T['nz']; a=np.roll(n,int(t*sp),1); b=np.roll(n[:, ::-1],-int(t*sp*.6),1); return cv2.resize(a*b,(W,H))[...,None]*2*s
def parts(t,n=90,seed=1,col=AMB,vy=-70,vx=20,size=(1.5,5),big=6,burst=None):
    r=np.random.RandomState(seed); im=np.zeros((H//2,W//2,3),f32)
    for i in range(n):
        d=r.uniform(.4,1.8); s=r.uniform(*size)*d; x0,y0,ph=r.uniform(0,W),r.uniform(0,H),r.uniform(0,6.28)
        if i<big: s*=6
        if burst is not None:
            a=r.uniform(0,6.28); q=ramp(burst,2)*r.uniform(200,1300); x,y=W/2+np.cos(a)*q,H*.52+np.sin(a)*q*.7
        else: x=(x0+vx*d*t*2+30*np.sin(t*1.5+ph))%(W+100)-50; y=(y0+vy*d*t*2)%(H+100)-50
        k=(.35 if i<big else 1)*(.55+.45*np.sin(t*5+ph))
        cv2.circle(im,(int(x*4),int(y*4)),max(4,int(s*4)),(col*k).tolist(),-1,cv2.LINE_AA,3)
    im=bl(im,.9)+bl(im,5)*.8; return cv2.resize(im,(W,H))
def rays(b,sx,sy,k=1.):
    q=cv2.resize(b,(480,270),interpolation=cv2.INTER_AREA); q=np.clip(q-.55,0,2)
    for s in (.985,.96,.9):
        a=q.copy(); 
        for i in range(1,8):
            zf=1+(1-s)*i; M=np.array([[zf,0,sx/4*(1-zf)],[0,zf,sy/4*(1-zf)]],f32); a+=cv2.warpAffine(q,M,(480,270),borderMode=cv2.BORDER_REPLICATE)
        q=a/8
    return cv2.resize(q,(W,H))*k
_f={}
def text(im,s,xy,sz,col,a=1.,font='Orbitron',wt=800,track=0,anchor='m'):
    key=(font,sz,wt)
    if key not in _f:
        f=ImageFont.truetype(AD+font+'.ttf',sz)
        try:f.set_variation_by_axes([wt])
        except Exception:pass
        _f[key]=f
    f=_f[key]; w=sum(f.getlength(c)+track for c in s)-track; L=Image.new('L',(W,H),0); d=ImageDraw.Draw(L); x=xy[0]-(w/2 if anchor=='m' else 0)
    for c in s: d.text((x,xy[1]),c,font=f,fill=255,anchor='lm'); x+=f.getlength(c)+track
    m=(np.asarray(L).astype(f32)/255*a)[...,None]; return over(im,np.ones(3,f32)*col,m),m
class Holo:
    def __init__(s): s.im=np.zeros((H,W,3),np.uint8)
    def line(s,p,col,w=2,closed=False): cv2.polylines(s.im,[np.round(np.array(p)*8).astype(np.int32)],closed,(np.array(col)*255).clip(0,255).tolist(),w,cv2.LINE_AA,3)
    def arc(s,cx,cy,rx,ry,a0,a1,col,w=2): 
        a=np.linspace(a0,a1,max(6,int(abs(a1-a0)*24))); s.line(np.c_[cx+np.cos(a)*rx,cy+np.sin(a)*ry],col,w)
    def get(s,k=1.): a=s.im.astype(f32)/255; return (a+gl(a,8)*1.0+gl(a,30)*.7)*k
def ring(cx,cy,r,tilt,t,col,front,seg=9,w=3,gap=.35):
    h=Holo()
    for i in range(seg):
        a=2*np.pi*i/seg+t; an=np.linspace(a,a+2*np.pi/seg*(1-gap*((i%3)+1)/3),14)
        p=np.c_[cx+np.cos(an)*r,cy+np.sin(an)*r*tilt]; keep=(np.sin(an)>=0) if front else (np.sin(an)<=0)
        if keep.sum()>1: h.line(p[keep],col,w)
    for i in range(72):
        a=2*np.pi*i/72-t*.6
        if (np.sin(a)>=0)==front: h.line([[cx+np.cos(a)*r*1.06,cy+np.sin(a)*r*1.06*tilt],[cx+np.cos(a)*r*(1.12 if i%6 else 1.18),cy+np.sin(a)*r*(1.12 if i%6 else 1.18)*tilt]],col*.7,2)
    return h.get()
def panel(h,x,y,w,hh,t,col,seed,k):
    if k<=0: return
    ww=w*k; h.line([[x,y],[x+ww,y],[x+ww,y+hh*k],[x,y+hh*k]],col*.55,1,True)
    for a,b in ((x,y),(x+ww,y+hh*k)):
        s=1 if a==x else -1; h.line([[a+s*34,b],[a,b],[a,b+s*34]],col,4)
    r=np.random.RandomState(seed)
    if seed%3==0:
        xs=np.linspace(0,ww-40,60); h.line(np.c_[x+20+xs,y+hh*k*.5+np.sin(xs*.06+t*9)*np.sin(xs*.021+t*3)*hh*.3*k],col,2)
    elif seed%3==1:
        for i in range(7):
            v=.25+.7*abs(np.sin(t*2+r.rand()*6)); yy=y+hh*k*(i+1)/8; h.line([[x+20,yy],[x+20+(ww-40)*v,yy]],col*(.9 if i%2 else .5),5)
    else:
        for q in (.18,.28,.4): h.arc(x+ww/2,y+hh*k/2,hh*q*k,hh*q*k,t*3*(1 if q!=.28 else -1),t*3*(1 if q!=.28 else -1)+4.2,col*(1.2-q),3)
# ---------- futuristic city, true 3D ----------
_r=np.random.RandomState(11); BLD=[]
for i in range(210):
    a,R=_r.uniform(0,6.283),_r.uniform(15,75); BLD.append((np.cos(a)*R,np.sin(a)*R,_r.uniform(1.2,3.4),_r.uniform(1.2,3.4),_r.uniform(3,9)+R*.22*_r.rand()**2*2.5,_r.randint(0,4),_r.randint(1<<30)))
def city(yaw,r=6.,h=1.1,grow=1.,f=1150,hor=600,t=0.,warm=1.,pitch=0):
    hor=hor+pitch; img=np.zeros((H,W,3),f32); v=(YY[:,:1]+H/2)/hor
    sky=np.clip(1-v,0,1); img[:]=(sky[...,None]**.8)*C(.012,.035,.06)+(np.exp(-sky*4.2))[...,None]*C(.62,.30,.12)*warm*.75+(np.exp(-sky*2))[...,None]*C(.03,.17,.2)
    cx,cz=np.cos(yaw)*r,np.sin(yaw)*r; fx,fz=-np.cos(yaw),-np.sin(yaw); rx,rz=-fz,fx
    # sun fixed in world
    sd=1.9; dx=np.cos(sd)*fx+np.sin(sd)*fz; sx=(np.cos(sd)*rx+np.sin(sd)*rz)
    if dx>.1:
        X=W/2+f*sx/dx; d=np.hypot(XX+W/2-X,(YY+H/2-hor+130)); img+=(np.exp(-d/60)*1.6+np.exp(-d/330)*.55)[...,None]*AMB
    cl=np.roll(cv2.resize(T['nz'],(W,H)),int(-yaw*620)%W,1)[...,None]; img*=.65+.7*cl
    u=(np.clip(img,0,1)*255).astype(np.uint8); em=np.zeros_like(u); hz=np.array([.24,.21,.21],f32)*.8
    L=[]
    for b in BLD:
        ddx,ddz=b[0]-cx,b[1]-cz; L.append((ddx*fx+ddz*fz,b))
    pr=lambda x,y,z:(lambda q,s:(W/2+f*s/q,hor-f*(y-h)/q))((x-cx)*fx+(z-cz)*fz,(x-cx)*rx+(z-cz)*rz)
    for dep,(bx,bz,bw,bd,bh,ty,sd2) in sorted(L,key=lambda q:-q[0]):
        if dep<5: continue
        g=np.clip(grow*1.9-(sd2%100)/110.,0,1); hh=bh*ramp(g,3)
        if hh<.05: continue
        fg=1-np.exp(-dep/42); col=(C(.012,.022,.03)*(1-fg)+hz*fg)
        top=1. if ty!=2 else .55
        cs=[(bx+a*bw/2,bz+c*bd/2) for a,c in ((-1,-1),(1,-1),(1,1),(-1,1))]
        fs=[]
        for i in range(4):
            p,q=cs[i],cs[(i+1)%4]; mx,mz=(p[0]+q[0])/2,(p[1]+q[1])/2; nx,nz=mx-bx,mz-bz
            if nx*(cx-mx)+nz*(cz-mz)<=0: continue
            sh=.75+.6*abs(nx*np.cos(sd)+nz*np.sin(sd))/np.hypot(nx,nz); fs.append((p,q,sh))
        nc=TEAL if sd2%5 else ORG
        for p,q,sh in fs:
            tq=[(bx+(e[0]-bx)*top,bz+(e[1]-bz)*top) for e in (p,q)]
            P0,P1,P2,P3=pr(p[0],0,p[1]),pr(q[0],0,q[1]),pr(tq[1][0],hh,tq[1][1]),pr(tq[0][0],hh,tq[0][1])
            pg=(np.array([P0,P1,P2,P3])*8).clip(-2e5,2e5).astype(np.int32); c=(col*sh*255).clip(0,255).tolist()
            cv2.fillPoly(u,[pg],c,cv2.LINE_AA,3); cv2.fillPoly(em,[pg],(0,0,0),cv2.LINE_AA,3)
            e=(nc*(1-fg*.75)*200).tolist(); nl=int(hh*1.6)
            for j in range(1,nl):
                if (sd2>>(j%20))&1: continue
                s=j/nl; a=lambda A,B:(A[0]+(B[0]-A[0])*s,A[1]+(B[1]-A[1])*s); A1,B1=a(P0,P3),a(P1,P2)
                cv2.polylines(em,[(np.array([A1,B1])*8).clip(-2e5,2e5).astype(np.int32)],False,(np.array(e)*.55).tolist(),1 if dep>18 else 2,cv2.LINE_AA,3)
            if ty in(1,3): cv2.polylines(em,[pg[[1,2]].reshape(-1,1,2)],False,e,2,cv2.LINE_AA,3)
        if ty==3:
            a,b2=pr(bx,hh,bz),pr(bx,hh*1.35,bz); cv2.polylines(em,[(np.array([a,b2])*8).clip(-2e5,2e5).astype(np.int32)],False,e,2,cv2.LINE_AA,3)
    # giant arches around the plaza
    for k in range(6):
        a0=k*np.pi/3+.4; pts=[]
        for q in np.linspace(0,np.pi*min(1,grow*1.3),40):
            rr=11+np.cos(q)*3.2; pts.append((np.cos(a0+np.cos(q)*.33)*11,np.sin(q)*6.5,np.sin(a0+np.cos(q)*.33)*11))
        dep=[(x-cx)*fx+(z-cz)*fz for x,_,z in pts]
        if min(dep)<2.2 or len(pts)<2: continue
        pp=(np.array([pr(*q) for q in pts])*8).clip(-2e5,2e5).astype(np.int32); ww=int(max(3,900/np.mean(dep)*.42))
        cv2.polylines(u,[pp],False,(10,9,7),ww,cv2.LINE_AA,3); cv2.polylines(em,[pp],False,(0,0,0),ww,cv2.LINE_AA,3); cv2.polylines(em,[pp],False,(TEAL*230).tolist(),max(2,ww//7),cv2.LINE_AA,3)
    e=em.astype(f32)/255; o=u.astype(f32)/255+e+gl(e,9)*.9+gl(e,40)*.9
    # wet reflective floor
    ho=int(hor); 
    if ho<H:
        n=H-ho; rf=o[max(0,ho-n):ho][::-1]
        if rf.shape[0]<n: rf=np.vstack([rf,np.repeat(rf[-1:],n-rf.shape[0],0)])
        rf=cv2.GaussianBlur(rf,(0,0),sigmaX=3,sigmaY=16); yy=(np.arange(n,dtype=f32)[:,None]+1.5); q=f*h/yy
        s=XX[:n]*q/f; wx,wz=cx+fx*q+rx*s,cz+fz*q+rz*s; rad=np.hypot(wx,wz); aa=np.clip(q*q/f/h*1.6,.012,3)
        ln=np.zeros_like(rad)
        for R in (1.6,2.4,4,7,10): ln+=np.clip(1-abs(rad-R*min(1,grow*1.6))/(aa+.015),0,1)
        ang=np.arctan2(wz,wx); ln+=np.clip(1-abs(((ang*12/np.pi+.5)%1)-.5)*np.pi/12*rad/(aa*.6+.008),0,1)*(rad>2.4)*(rad<30)*.4
        o[ho:]=rf*.5+C(.008,.014,.018)+(ln*np.exp(-rad/14))[...,None]*TEAL*.75*min(1,grow*2)
    return o
def grade(o,t,exp=1.,ca=0.,vig=.55,gr=.022,seed=0,sat=1.08):
    o=o*exp; b=np.clip(o-.72,0,3); o=o+gl(b,14)*.55+gl(b,60)*.5
    if ca:
        o=o.copy()
        for c,s in ((2,1+ca),(0,1-ca)):
            o[...,c]=cv2.warpAffine(o[...,c],np.array([[s,0,W/2*(1-s)],[0,s,H/2*(1-s)]],f32),(W,H),borderMode=cv2.BORDER_REPLICATE)
    o=o*(1.0+.06*o)/(1+.42*o)*1.32                      # soft shoulder
    l=o.mean(2,keepdims=True); o=l+(o-l)*sat; sh=np.clip(1-l*2.4,0,1); o=o+sh*C(-.006,.006,.014)+np.clip(l-.4,0,1)*C(.05,.012,-.04)
    o*=1-vig*np.clip((XX/1150)**2+(YY/760)**2,0,1.3)[...,None]**1.25
    rs=np.random.RandomState(seed); g=rs.randn(H//2+1,W//2+1).astype(f32); g=np.roll(cv2.resize(g,(W+2,H+2)),1,0)[:H,:W]
    return np.clip(o+g[...,None]*gr*(.5+np.sqrt(np.clip(l,0,1))),0,1)
def shake(t,a,s=0): return a*np.sin(t*71+s),a*np.cos(t*57+1.3+s),a*.0009*np.sin(t*49+s)
TOTAL=[0,1.5,2.5,3.0,3.75,4.5,5.25,6.0,7.5,9.0,10.5,12.0,13.5,15.0]
def sweep(cx,w): return np.exp(-((XX*.94+YY*.34-cx)/w)**2)[...,None]
DARK=C(.004,.010,.013)
def closeup(t,u,cx,cy,z,px,amb,rims,sw=None,rot=0,bgk=.35,yaw=0,con=1.15):
    bg=gl(jungle(cx,cy,z,px,rot,dz=.6),16)*bgk; c,a,g=person(cx,cy,z,px,yaw,rot); p=light(c,g,a,amb,rims,con)
    if sw is not None: k=.10+sw; p=p*k; bg=bg*(.25+.5*sw)
    return over(bg+DARK,p,a)
def scene(t):
    i=int(np.searchsorted(TOTAL,t+1e-6,'right')-1); i=min(i,12); a,b=TOTAL[i],TOTAL[i+1]; u=(t-a)/(b-a); s=t-a; k={}
    if i==0:                                             # darkness, rim light travels round the head
        e=ramp(u,2); ang=lerp(-2.7,-.2,ss(0,1,u)); z=lerp(8.2,9.2,e)
        c,al,g=person(303,534,z,lerp(-6,4,e),lerp(-.08,.06,e)); p=light(c,g,al,.05+.0*u,[(ang,TEAL*1.1,3.2*ss(0,.25,u)),(ang+2.6,AMB,1.6*ss(.45,.9,u))],1.3)
        p=p+c*sweep(lerp(-1300,-60,ramp((u-.35)/.6,2)),330)*2.0*ss(.35,.6,u)
        o=over(DARK+fog(t,.09)*TEAL*ss(0,.4,u),p,al)+parts(t,60,3,AMB*.7,-30,40)*ss(0,.5,u); k=dict(vig=.75)
    elif i==1:                                           # glasses, light sweep
        e=ramp(u,2); o=closeup(t,u,lerp(294,290,e),lerp(527,526,e),lerp(13,14.5,e),lerp(5,-1,e),2.0,[(-.5,AMB,1.3),(3.3,TEAL,1.6)],sweep(lerp(-1100,900,ss(0,.95,u)),620)*.68,.03,yaw=lerp(.05,-.04,e))
        x=lerp(-1100,1100,ss(.2,.8,u)); o=o+(np.exp(-(abs(YY+30)/5))*np.exp(-abs(XX-x)/420)*.55)[...,None]*TEAL; o+=parts(t,40,4,AMB*.6,-40,60)
    elif i==2:                                           # eyes: identity scan
        e=ramp(u,3); z=lerp(19,24,e); o=closeup(t,u,289,524,z,lerp(3,0,e),2.6,[(-.5,AMB,.8),(3.3,TEAL,1.2)],None,-.03)
        l=o.mean(2,keepdims=True); o=o*.35+l*TEAL*1.05; dd=np.hypot((XX%8)-4,(YY%8)-4); o*=(.35+.95*ss(5.2,2.2,dd))[...,None]; o*=(.05+.95*np.exp(-(YY/210)**4))[...,None]
        h=Holo(); q=ramp(min(1,u*2),3); ex,ey=(293.5-289)*z,(523.5-524)*z
        for r,w,d in ((230,3,1),(270,2,-1),(330,6,1)):
            for m in range(3): h.arc(W/2+ex,H/2+ey,r*lerp(1.8,1,q),r*lerp(1.8,1,q),d*t*5+m*2.09,d*t*5+m*2.09+1.3,TEAL,w)
        for sg in(-1,1): h.line([[W/2+ex+sg*380,H/2+ey],[W/2+ex+sg*(380+500*q),H/2+ey]],TEAL*.8,2)
        o+=h.get(1.); ys=lerp(-500,500,u); o+=np.exp(-abs(YY-ys)/9)[...,None]*TEAL*.7; k=dict(ca=.004)
    elif i==3:                                           # shirt graphic, fast track
        e=ramp(u,3); o=closeup(t,u,lerp(262,297,e),lerp(652,636,e),lerp(13,9.6,e),lerp(-14,3,e),1.9,[(-.4,AMB,1.5),(3.4,TEAL,1.3)],sweep(lerp(-900,1500,u),620)*1.05,lerp(-.14,-.03,e),yaw=lerp(-.3,.05,e)); o+=parts(t,50,5,ORG,-60,120)
    elif i==4:                                           # hand and watch on the strap
        e=ramp(u,3); z=lerp(9,12.5,e); o=closeup(t,u,lerp(372,352,e),lerp(590,608,e),z,lerp(14,-2,e),1.7,[(-.9,AMB,1.6),(2.6,TEAL,1.2)],sweep(lerp(1200,-1000,u),650)*1.05,lerp(.12,.02,e),yaw=lerp(.25,0,e))
        h=Holo(); q=ramp((u-.35)*2.4,3); X,Y=W/2+(364-lerp(372,352,e)-lerp(14,-2,e))*z,H/2+(615-lerp(590,608,e))*z
        if q>0:
            for r,d in((110,1),(150,-1),(210,1)): h.arc(X,Y,r*q,r*q,d*t*4,d*t*4+4.6,AMB,3)
            o+=h.get(.95)
        o+=parts(t,50,6,AMB,-60,-90)
    elif i==5:                                           # wrist band and hand
        e=ramp(u,3); o=closeup(t,u,lerp(205,221,e),lerp(675,712,e),lerp(12.5,10,e),lerp(-12,2,e),1.7,[(3.5,TEAL,1.6),(-.6,AMB,1.2)],sweep(lerp(-1100,1300,u),620)*1.1,lerp(.1,-.04,e),yaw=lerp(-.2,.05,e)); o+=parts(t,50,7,GRN*.8,-70,60)
    elif i==6:                                           # face, low light, slow push
        e=ramp(u,2); o=closeup(t,u,lerp(312,300,e),lerp(552,546,e),lerp(8.8,10,e),lerp(8,-2,e),1.75,[(-.6,AMB,1.3),(3.3,TEAL,1.3)],.22+sweep(lerp(-700,300,u),700)*.5,lerp(-.07,-.02,e),yaw=lerp(.06,-.03,e)); o+=parts(t,70,8,AMB,-60,40); o*=1-ss(.86,1,u)*.9
    elif i in(7,8):                                      # full-body reveal in the jungle, holograms
        if i==7: e=ramp(u,3); z=lerp(3.4,1.95,e); cx,cy=lerp(306,302,e),lerp(610,690,e); px=lerp(26,-6,e); rot=lerp(.05,0,e)
        else: e=ss(0,1,u); z=lerp(2.25,2.5,e); cx,cy=300,lerp(668,655,e); px=lerp(-30,24,e); rot=lerp(-.02,.015,e)
        b=jungle(cx,cy,z,px,rot); L=b.mean(2,keepdims=True); b=(b*.6+L*C(.3,.42,.42)*.5)*.62; dk=np.exp(-(XX/900)**2)[...,None]; b=b*(.35+.65*dk)
        sx,sy=W/2+(352-cx-px*.35)*z*.8,H/2+(10-cy)*z*.8; b=b+rays(b*1.6,sx,max(sy,-300),.55); b+=fog(t,.16)*C(.5,.65,.62)*ss(-300,300,YY)[...,None]
        fy=H/2+(905-cy)*z; X=W/2+(300-cx-px)*z; gk=ramp((s-.25)*1.4,3) if i==7 else 1
        for R,ti,sp,cl in((250,.2,1.1,TEAL),(350,.2,-.7,AMB)): b+=ring(X,fy-20,R*z/2.2*gk+1,ti,t*sp,cl,False)*.9*gk
        ry=fy-(ss(0,1,(s-.3)/.9) if i==7 else .5+.5*np.sin(t*2.4))*430*z; 
        b+=ring(X,ry,150*z*.8,.18,-t*2,TEAL,False,6)*.9*gk
        c,al,g=person(cx,cy,z,px,lerp(.2,-.14,e) if i==7 else lerp(-.16,.16,e),rot); p=light(c,g,al,1.5,[(-1.1,AMB*1.1,1.8),(3.2,TEAL,1.5),(.3,TEAL,.9)],1.05); p=p+(np.exp(-abs(YY+H/2-ry)/16)*.5)[...,None]*TEAL
        o=over(b,p,al)
        for R,ti,sp,cl in((250,.2,1.1,TEAL),(350,.2,-.7,AMB)): o+=ring(X,fy-20,R*z/2.2*gk+1,ti,t*sp,cl,True)*gk
        o+=ring(X,ry,150*z*.8,.18,-t*2,TEAL,True,6)*gk
        fc,fa=plants(cx,cy,z,px,rot); o=over(o,fc*.55+C(0,.02,.02),fa*np.exp(-((XX)/1000)**2)[...,None]**.5)
        if i==8:
            h=Holo(); dx=-px*4
            for j,(x,y,w,hh) in enumerate(((150,190,360,190),(210,430,280,230),(1420,170,340,230),(1480,450,290,190))): panel(h,x+dx*(1+.4*(j%2)),y,w,hh,t,TEAL if j!=2 else AMB,j+3,ramp((u-.05-j*.08)*3.2,3))
            for x0,y0,x1,y1 in((510+dx,285,X-60*z,H/2+(600-cy)*z),(1420+dx,285,X+75*z,H/2+(615-cy)*z)):
                q=ramp((u-.35)*3,2); h.line([[x0,y0],[lerp(x0,x1,q),lerp(y0,y1,q)]],TEAL*.8,2)
            o+=h.get(.8)
        o+=parts(t,130,9,AMB,-90,30)+parts(t,60,10,TEAL*.8,-140,-20,big=2)
        if i==7: o+=np.exp(-s*7)*C(.8,.95,1)*1.1; k=dict(ca=.008*np.exp(-s*5))
    elif i==9:                                           # jungle dissolves into the city
        e=ss(0,1,u); z=lerp(2.85,2.5,ramp(u,2)); cx,cy,px=300,lerp(640,652,e),lerp(20,-14,e); q=ramp(max(0,(u-.05))*1.15,2)
        b=jungle(cx,cy,z,px); b=b*.42*np.exp(-(XX/950)**2)[...,None]+C(0,.02,.025); ct=city(lerp(1.35,1.75,e)+np.pi,grow=ss(.05,.95,u)*1.0,t=t,hor=640)
        m=np.hypot(XX,YY*1.4)/1300+(cv2.resize(T['nz'],(W,H))-.5)*.55; m=m+abs(((XX/60).astype(int)*37%11)/11-.5)*.12; w=q*1.7-.25; mk=ss(-.03,.03,w-m)[...,None]; ed=np.exp(-abs(w-m)/.022)[...,None]*(q<.99)
        b=over(b,ct,mk)+ed*(TEAL*1.3+.2)+gl(ed*TEAL,20)*.9
        c,al,g=person(cx,cy,z,px,lerp(.12,-.16,e)); p=light(c,g,al,1.35,[(-1.2,AMB,1.5),(3.2,TEAL,2),(0,TEAL,1.5)],1.1); o=over(b,p,al)
        o+=fog(t,.4)*ss(230,480,YY)[...,None]*lerp(C(.25,.35,.33),C(.15,.42,.46),e)*1.3+parts(t,120,12,TEAL,-160,20); k=dict(ca=.003)
    elif i==10:                                          # stylised impact frames, held on twos and longer
        j=min(4,int(u*5)); v=u*5-j; o=impact(j,v,t); return o,dict(raw=1)
    elif i==11:                                          # orbit: the world makes a full turn
        w=lerp(u,ss(0,1,u),.7); w=.5*w+.5*ramp(u,2.2); yaw=1.9+np.pi+w*2*np.pi; z=lerp(3.5,2.55,ss(0,1,u)); cx,cy=300,lerp(615,652,ss(0,1,u))
        b=city(yaw,r=6,h=lerp(.7,1.1,u),t=t,hor=lerp(700,640,u)); y2=.42*np.cos(w*2*np.pi+1.57)*(1-ss(.85,1,u)*.6)
        c,al,g=person(cx,cy,z,0,y2); la=-yaw; p=light(c,g,al,1.35,[(la+np.pi,AMB,2.6),(la,TEAL,2.2)],1.1); o=over(b,p,al)
        o+=fog(t,.35)*ss(260,500,YY)[...,None]*C(.14,.4,.44)*1.3; vx=-lerp(1700,120,u); o+=parts(s,110,13,AMB,-60,vx)+parts(s,60,14,TEAL,-60,vx*1.5); k=dict(ca=.003)
    else:                                                # hero pose
        e=ramp(u,3); z=lerp(3.0,2.5,e)+.12*u; cx,cy=300,lerp(632,650,e)-3*u; px=lerp(8,-3,e); b=city(1.9+np.pi+.10*(1-e)+.03*u,t=t,hor=690,h=.8)
        d=np.hypot(XX,YY+60)+1; an=np.arctan2(YY+60,XX); R=lerp(60,1500,ramp(s/1.1,2)); st=.5+.5*np.sin(an*23+np.sin(an*7)*3+t*1.2); st=st**5
        b+=(np.exp(-d/330)*(.75+.35*np.exp(-s*3)))[...,None]*AMB+(st*np.exp(-d/620)*.7)[...,None]*AMB+(np.exp(-abs(d-R)/lerp(18,60,u))*1.4*np.exp(-s*1.8))[...,None]*(TEAL+.25)
        for sg in(-1,1):                                 # energy wings / arcs
            h=Holo()
            for q in range(5): h.arc(W/2,H/2-40,(330+q*44)*e,(330+q*44)*e,(0 if sg>0 else np.pi)-.75+q*.07,(0 if sg>0 else np.pi)+.5-q*.09,(AMB if q%2 else TEAL)*(1-.13*q),5-q//2)
            b+=h.get(.75)
        c,al,g=person(cx,cy,z,px,lerp(.22,.02,e)); p=light(c,g,al,1.6,[(-1.57,AMB*1.1,2.2),(3.14,AMB,2.0),(0,TEAL,2.2)],1.08); o=over(b,p,al)
        o+=fog(t,.4)*ss(230,480,YY)[...,None]*C(.35,.36,.3)*1.2+parts(t,90,15,AMB,-120,20)+parts(t,150,16,AMB,burst=s/1.6)*np.exp(-s*1.1)
        q=ss(.55,.95,s); 
        if q>0:
            o=o*(1-.62*q*ss(130,380,YY)[...,None]); tr=int(lerp(46,10,ramp((s-.55)/.7,3)))
            o,m=text(o,'MOUNTAIN EXPLORER',(W/2,908),84,1.05,q,track=tr); o+=gl(np.repeat(m,3,2)*AMB,16)*.7; wd=560*ramp((s-.6)/.6,3)
            o+=((abs(YY-438)<1.5)*np.clip((wd-abs(XX))/200,0,1)*q)[...,None]*AMB*1.2
        o+=np.exp(-s*8)*C(1,.9,.75)*1.0; o*=1-ss(1.36,1.5,s); k=dict(ca=.008*np.exp(-s*5))
    return o,k
def impact(j,v,t):
    bgc,ink,mid=[(C(.96,.42,.06),C(.02,.02,.03),C(1,.86,.6)),(C(.03,.05,.05),C(.1,.75,.72),C(.92,1,.95)),(C(.82,.9,.84),C(.02,.03,.03),C(.95,.33,.05)),(C(.05,.28,.24),C(.01,.02,.02),C(1,.6,.15)),(C(.02,.02,.03),C(1,.4,.06),C(1,.95,.85))][j]
    cx,cy,z,yaw,rot=[(300,560,4.6,.2,-.12),(300,532,9.5,-.1,.08),(330,612,6.6,.1,.16),(300,655,2.75,-.2,-.05),(300,560,5.2,.05,.03)][j]
    v=ramp(v,3); z*=lerp(1.16,1,v); hold=int(t*12); r=np.random.RandomState(hold+j*50); an=np.arctan2(YY,XX+1e-3); d=np.hypot(XX,YY*1.2)
    nb=170; w=r.rand(nb+1); w[-1]=w[0]; line=np.interp((an+np.pi)/(2*np.pi)*nb,np.arange(nb+1),w); mk=ss(0,20,d-(1300-line**.5*1050)*lerp(.8,1,v))*(line>.42)
    o=over(np.ones((H,W,3),f32)*bgc,np.ones(3,f32)*ink,mk[...,None])
    if j==3:                                              # graphic towers
        for q in range(16):
            x=(q*137%19)/19*W-W/2; hh=300+(q*71%13)*48; o=over(o,np.ones(3,f32)*ink*1.5,((abs(XX-x)<32+(q%4)*12)&(YY>H/2-hh*lerp(.5,1,v)))[...,None].astype(f32))
        sd=np.hypot(XX-20,YY+140); o=np.where((sd<330)[...,None]&(o.sum(2,keepdims=True)>.2),mid,o)
    dx=lerp(60,0,v); c,al,g=person(cx,cy,z,dx/z*3,yaw,rot); L=bl(cv2.cvtColor(np.clip(c,0,1).astype(f32),cv2.COLOR_BGR2GRAY),2.2)
    al=ss(.35,.65,al); L=np.clip(L*1.9,0,1); dark=C(.02,.02,.03); f=np.ones((H,W,3),f32)*dark
    dots=((XX*.707+YY*.707)%14-7)**2+((XX*.707-YY*.707)%14-7)**2; f=over(f,np.ones(3,f32)*(ink if ink.sum()>.6 else bgc)*.9,((L>.26)&(dots<lerp(12,60,1)*np.clip((L-.2)*3,0,1)))[...,None].astype(f32))
    f=over(f,np.ones(3,f32)*mid,ss(.5,.54,L)[...,None])
    out=cv2.dilate(al,np.ones((13,13))); out=out if out.ndim==3 else out[...,None]
    sh=np.roll(out,(18,26),(0,1)); sh[:18]=0; sh[:,:26]=0; o=over(o,np.ones(3,f32)*(mid if j in(1,4) else ink),sh*.9); o=over(o,np.ones(3,f32)*(C(1,1,.96) if j!=2 else dark),out); return over(o,f,al)
def frame(n):
    t0=n/FPS; acc=0; i=int(np.searchsorted(TOTAL,t0+1e-6,'right')-1); u=(t0-TOTAL[i])/(TOTAL[i+1]-TOTAL[i]); SUB=1 if i in(0,2,10) else 3 if(u<.4 or i==11) else 1
    for q in range(SUB):
        o,k=scene(min(t0+q/SUB*.55/FPS,TOTAL[i+1]-1e-4)); acc=acc+o
    o=(acc/SUB).astype(f32)
    s=t0-TOTAL[i]; amp={3:9,4:9,5:9,7:16,9:6,10:0,12:20}.get(i,0)*np.exp(-s*6)
    if i==10: amp=10*np.exp(-((s/.3)%1)*4)
    if amp>.3:
        x,y,r=shake(t0,amp); M=cv2.getRotationMatrix2D((W/2,H/2),np.degrees(r),1.025); M[:,2]+=(x,y); o=cv2.warpAffine(o,M,(W,H),borderMode=cv2.BORDER_REFLECT_101)
    if k.pop('raw',0):
        g=np.random.RandomState(n).randn(H,W).astype(f32); o=np.clip(o+bl(g,.8)[...,None]*.035,0,1)
    else: o=grade(o,t0,seed=n,**k)
    d=np.random.RandomState(n+9999).rand(H,W,1).astype(f32)
    cv2.imwrite(OUT+f'{n:04d}.png',(o*255+d-.5).clip(0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,1]); return n
def init():
    global T; T=load()
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); fr=[int(x) for x in sys.argv[3:]] or list(range(N))
    with Pool(4,init) as p:
        for q,n in enumerate(p.imap_unordered(frame,fr)):
            if q%50==0: print(q,flush=True)
