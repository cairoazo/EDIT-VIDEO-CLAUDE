import numpy as np,cv2,subprocess,sys,os
from proc import Start,Gauge,ease
FPS=24; W,H,FH=1920,1080,1309
CUT=[0,.7,1.5,2.5,3.2,4,4.7,5.5,6.3,7.1,8,8.8,10,11,12.5,15]
CF=[round(c*FPS) for c in CUT]
# shot: y-anchor, zoom0, zoom1, x-drift, shake
CAM={1:(.5,1.12,1.02,0,3),2:(.15,1.1,1.0,30,0),3:(.55,1.0,1.1,0,0),4:(.6,1.12,1.02,0,0),5:(.12,1.0,1.08,-25,0),6:(.55,1.16,1.0,0,0),7:(.3,1.0,1.1,0,0),
 8:(.5,1.1,1.02,40,0),9:(.45,1.02,1.1,0,0),10:(.5,1.0,1.08,0,0),11:(.35,1.0,1.07,0,7),12:(.1,1.0,1.08,0,4),13:(.5,1.04,1.12,0,9),14:(.6,1.12,1.0,0,5),15:(.5,1.0,1.05,0,3)}
SEL=dict(a.split('=') for a in os.environ.get('SEL','').split() ); START=dict(a.split('=') for a in os.environ.get('START','').split())
def cam(im,y,z,dx=0,dy=0,rot=0):
    cy=H/2+(FH-H)*y; hh=H/2/z; cy=np.clip(cy+dy,hh+2,FH-hh-2); hw=W/2/z; cx=np.clip(W/2+dx,hw,W-hw)
    M=cv2.getRotationMatrix2D((float(cx),float(cy)),rot,z); M[:,2]+=[W/2-cx,H/2-cy]
    return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def mb(im,n,ang):
    if n<3: return im
    k=np.zeros((n,n),np.float32); c=n//2; d=np.array([np.cos(ang),np.sin(ang)])*c
    cv2.line(k,tuple((c-d).round().astype(int).tolist()),tuple((c+d).round().astype(int).tolist()),1); s=cv2.resize(im,(W//2,H//2)); return cv2.resize(cv2.filter2D(s,-1,k/k.sum(),borderType=cv2.BORDER_REPLICATE),(W,H))
rng=np.random.default_rng(5)
def streaks(im,n,cols,ang,seed,inten=1.):  # light streaks crossing the frame
    r=np.random.default_rng(seed); L=np.zeros((H//2,W//2,3),np.float32); a=np.array([np.cos(ang),np.sin(ang)])
    for _ in range(n):
        p=r.uniform([0,0],[W/2,H/2]); l=r.uniform(120,420); cv2.line(L,tuple((p-a*l).astype(int).tolist()),tuple((p+a*l).astype(int).tolist()),cols[r.integers(len(cols))],int(r.integers(1,4)),cv2.LINE_AA)
    L=L+cv2.GaussianBlur(L,(0,0),6)*1.5; return np.clip(im+cv2.resize(L,(W,H))*inten,0,255)
def radial(im,seed,inten,cx=.5,cy=.5):  # anime speed lines
    r=np.random.default_rng(seed); L=np.zeros((H//2,W//2),np.float32); c=np.array([cx*W/2,cy*H/2])
    for _ in range(70):
        th=r.uniform(0,6.283); d=np.array([np.cos(th),np.sin(th)]); i=r.uniform(330,520); w=r.uniform(.002,.009); e=np.array([-d[1],d[0]])
        cv2.fillPoly(L,[np.array([c+d*i,c+d*1200+e*1200*w,c+d*1200-e*1200*w]).astype(int)],1.,cv2.LINE_AA)
    return np.clip(im+cv2.resize(L,(W,H))[...,None]*255*inten,0,255)
def bloom(im,g):
    s=cv2.resize(im,(W//8,H//8)).astype(np.float32); s=cv2.GaussianBlur(np.clip(s-185,0,255),(0,0),7); return im+cv2.resize(s,(W,H))*g
# logo
lg=cv2.imread('up/00.png')[:,2380:4500].astype(np.float32); b,g,r=[lg[...,i] for i in range(3)]
wh=np.clip((np.minimum(np.minimum(b,g),r)-110)/90,0,1); rd=np.clip((r-np.maximum(g,b)*1.3-60)/80,0,1)*(g<90)
hh,ww=wh.shape; yy,xx=np.mgrid[0:hh,0:ww]; rd[(xx<170)&(yy<230)]=0
core=np.maximum(wh,rd)
n,lab,st,_=cv2.connectedComponentsWithStats((core>.5).astype(np.uint8)); 
for i in range(1,n):
    if st[i,4]<250: core[lab==i]=0
pad=60; core=np.pad(core,pad); col=np.pad(lg,((pad,pad),(pad,pad),(0,0)))*core[...,None]
out=cv2.dilate(core.astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,23))); out=np.maximum(out,cv2.warpAffine(out,np.float32([[1,0,14],[0,1,14]]),out.shape[::-1])); out=cv2.GaussianBlur(out,(0,0),1.2)
LOGO=col.astype(np.float32); LA=np.maximum(out,core).astype(np.float32); LW=1500; LS=LW/LOGO.shape[1]
def logo(im,s,cx,cy,al=1.,shine=None,rot=0):
    h,w=LA.shape; M=cv2.getRotationMatrix2D((w/2,h/2),rot,LS*s); M[:,2]+=[cx-w/2,cy-h/2]
    c=cv2.warpAffine(LOGO,M,(W,H),flags=cv2.INTER_AREA); a=cv2.warpAffine(LA,M,(W,H),flags=cv2.INTER_AREA)[...,None]*al
    if shine is not None:
        yy,xx=np.mgrid[0:H,0:W]; band=np.exp(-((xx+yy*.5-shine)/60.)**2)[...,None]; c=c+(c.max(-1,keepdims=True)>60)*band*np.array([90,170,255.])
        c=np.where(c.min(-1,keepdims=True)>150,c*(1-.35*band*np.array([1,.4,0])),c)
    g=cv2.resize(cv2.GaussianBlur(cv2.resize(a,(W//4,H//4)),(0,0),12),(W,H))[...,None]
    return (im*(1-.45*g*al))*(1-a)+np.clip(c,0,255)*al*a/np.maximum(al,1e-3)
def main(outp,only=None):
    S=G=None; p=None if only is not None else subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf scale=out_color_matrix=bt709 {outp}'.split(),stdin=subprocess.PIPE)
    res={}
    for s in range(1,16):
        f0,f1=CF[s-1],CF[s]
        if only is not None and not any(f0<=f<f1 for f in only): continue
        if s==10: S=Start()
        elif s==11: G=Gauge()
        else: A=np.load(f'hi/{s:02d}_{SEL.get(str(s),"1")}.npy',mmap_mode='r')
        n=f1-f0; y,z0,z1,dx,sh=CAM[s]; whip=(s*2.4)%6.28 if s not in(14,13) else 0.
        for i in range(n):
            f=f0+i
            if only is not None and f not in only: continue
            t=i/FPS; u=i/max(1,n-1)
            if s==10: im=S(t)
            elif s==11: im=G(t)
            else: im=np.array(A[min(int(START.get(str(s),1))+i,len(A)-1)])
            q=ease(u); z=z0+(z1-z0)*q; j=lambda a:np.array([np.sin(f*2.3)*a+np.sin(f*5.1)*a*.5,np.cos(f*2.9)*a])
            k=sh*(u if s==11 else 1); jx,jy=j(k)
            punch=.10*np.exp(-i/1.6) if s>1 else 0
            hit={4:6,10:7,15:24}.get(s)
            if hit is not None and i>=hit: e=np.exp(-(i-hit)/3.); a=j({4:22,10:14,15:26}[s]*e); jx+=a[0]; jy+=a[1]; punch+=.05*e
            im=cam(im,y,z*(1+punch),dx*(u-.5)*2+jx,jy,rot={2:1.5,5:-1.5}.get(s,0)*(u-.5)).astype(np.float32)
            # shot effects
            org=[(60,130,255),(120,200,255),(40,80,255)]; blu=[(255,220,120),(255,255,220)]
            if s==1: im*=ease(i/5+.15); im=streaks(im,7,org,2.7,f,.55)
            if s in(4,13): im=radial(im,f//2,.32 if s==4 else .22,.5,.55)
            if s==4 and i>=6: im=im*(1+.2*np.exp(-(i-6)/1.5))
            if s==6: c=np.exp(-((u-.45)/.16)**2); im=im+c*np.array([90,60,25])*1.0
            if s==7 and i>=9: e=.5*np.exp(-(i-9)/2.)+.4*np.exp(-abs(i-12)/1.); im=im*(1+.18*e)+np.array([70,40,10])*e
            if s==8:
                on=0 if i<3 else (.9 if i in(3,4) else .35 if i==5 else 1); im=im*(.45+.55*on)
                fx,fy=.46*W+(u-.5)*60,.55*H; yy,xx=np.mgrid[0:H:4,0:W:4]; d=np.exp(-((xx-fx)/900.)**2-((yy-fy)/10.)**2)+1.0*np.exp(-(((xx-fx)**2+(yy-fy)**2)/210.**2)); im=im+cv2.resize(d.astype(np.float32),(W,H))[...,None]*np.array([255,225,150])*.75*on*(1+.8*np.exp(-max(0,i-6)/3.) if i>=6 else 1)
            if s==9: im=streaks(im,3,org,2.7,f,.35)
            if s==11: im=streaks(im,int(2+7*u),org,2.6,f,.5*u); 
            if s==12: im=streaks(im,3,[(60,90,255),(255,200,120)],.05,f,.35); L=np.sin(t*9)*.5+.5; im=im*(1+.12*L*np.array([.6,.8,1.2]))
            if s==14: im=radial(im,f//2,.18,.55,.4); im=streaks(im,3,org+blu,.12,f,.3)
            im=bloom(im,.2 if s==4 else .7)
            if s==15:
                T=24
                if i>=T-6: im=im*(1-.38*ease((i-T+6)/8))
                if i>=T-3:
                    m=(i-(T-3))/3.; sc=1+2.2*max(0,1-m)**1.5 if m<1 else 1+.045*np.exp(-(m-1)*1.2)*np.cos((m-1)*3)+.02*ease((i-T)/36)
                    im=logo(im,sc,W/2,H*.47,min(1,.3+m),shine=(-200+(i-T-6)*110) if T+6<=i<=T+36 else None,rot=0)
                if T<=i<T+6: im=im+np.array([190,215,255])*.75*np.exp(-(i-T)/1.4)
                if T<=i<T+30: im=streaks(im,6,org,2.95,f,.6*np.exp(-(i-T)/8))
                if i>n-9: im=im*(1-ease((i-(n-9))/8))
            # transitions
            if s>1 and i<3 : im=mb(np.clip(im,0,255).astype(np.uint8),[61,31,11][i],whip).astype(np.float32); im=im+np.array([150,190,255])*[.55,.22,.07][i]*(1.05 if s in(13,15) else .75)
            if s<15 and i>=n-2: im=mb(np.clip(im,0,255).astype(np.uint8),[17,41][i-(n-2)],((s+1)*2.4)%6.28 if s+1 not in(14,13) else 0.).astype(np.float32)
            im=np.clip(im,0,255).astype(np.uint8)
            if only is not None: res[f]=im
            else: p.stdin.write(im.tobytes())
    if p: p.stdin.close(); p.wait()
    return res
if __name__=='__main__':
    if sys.argv[1]=='sheet':
        fr=list(map(int,sys.argv[2].split(','))); r=main(None,fr); fr=[f for f in fr if f in r]; c=[cv2.resize(r[f],(640,360),interpolation=cv2.INTER_AREA) for f in fr]
        while len(c)%4: c.append(np.zeros_like(c[0]))
        cv2.imwrite('c.png',np.vstack([np.hstack(c[i:i+4]) for i in range(0,len(c),4)]))
    else: main(sys.argv[1])
