import cv2,numpy as np
W,H=1920,1309
def fit(i):
    im=cv2.imread(f'up/{i:02d}.png'); h,w=im.shape[:2]; r=W/H
    if w/h>r: c=int((w-h*r)/2); im=im[:,c:w-c]
    else: c=int((h-w/r)/2); im=im[c:h-c]
    return cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC)
def ease(x): x=np.clip(x,0,1); return x*x*(3-2*x)
class Start:
    def __init__(s):
        s.im=fit(10); k=W/1284; oy=(844*k-H)/2
        P=np.array([(-20,480),(110,456),(400,452),(590,436),(645,455),(676,500),(686,560),(672,615),(600,680),(500,712),(380,745),(200,770),(60,840),(-20,870)],float)*k; P[:,1]-=oy
        m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[P.round().astype(int)],255); s.m=cv2.GaussianBlur(m,(0,0),2)[...,None]/255.
        d=cv2.dilate(m,np.ones((41,41)));small=cv2.resize(s.im,None,fx=.25,fy=.25); s.bg=cv2.resize(cv2.inpaint(small,cv2.resize(d,(small.shape[1],small.shape[0]),interpolation=cv2.INTER_NEAREST),9,cv2.INPAINT_TELEA),(W,H),interpolation=cv2.INTER_CUBIC)
        a=(cv2.GaussianBlur(d,(0,0),4)/255.)[...,None]; 
        z=np.zeros((H,W),np.float32); cv2.circle(z,tuple(((np.array([655,560])*k)-[0,oy]).astype(int).tolist()),int(95*k),1.,-1); z=cv2.GaussianBlur(z,(0,0),16)[...,None]
        s.bg=s.bg*(1-z)+np.array([24,12,44.])*z; s.bg=s.im*(1-a)+s.bg*a; s.P=P
    def __call__(s,t):  # press at .30s
        p=ease(t/.28); dx,dy=-95*(1-p),50*(1-p)
        lit=0. if t<.3 else 1-.25*np.abs(np.sin((t-.3)*40)*np.exp(-(t-.3)*5))
        def light(x):
            b,g,r=[x[...,i] for i in range(3)]; red=np.clip((r-np.maximum(b,g)*.55-25)/90,0,1)[...,None]
            glow=np.clip(x.mean(-1,keepdims=True)/150,0,1); q=np.maximum(red,0)
            return x*(1-q*(1-lit)*.8)
        bg=light(s.bg.astype(np.float32))
        M=np.float32([[1,0,dx],[0,1,dy]]); f=cv2.warpAffine(s.im,M,(W,H),borderMode=cv2.BORDER_REPLICATE).astype(np.float32); m=cv2.warpAffine(s.m.astype(np.float32),M,(W,H),borderMode=cv2.BORDER_REPLICATE)[...,None]
        sh=cv2.GaussianBlur(cv2.warpAffine(m[...,0],np.float32([[1,0,18],[0,1,26]]),(W,H)),(0,0),18)[...,None]
        o=bg*(1-.5*sh)*(1-m)+f*(.8+.2*lit)*m
        if t>=.3:
            g=np.clip(o-150,0,255)*np.array([.5,.6,1.]); g=cv2.resize(cv2.GaussianBlur(cv2.resize(g.astype(np.float32),None,fx=.125,fy=.125),(0,0),9),(W,H)); o=o+g*(1.0*np.exp(-(t-.3)*4)+.35)
        return np.clip(o,0,255).astype(np.uint8)
class Gauge:
    def __init__(s):
        im=fit(11); k=W/1284; oy=(911*k-H)/2; s.f=lambda p:(np.array(p,float)*k-[0,oy])
        m=np.zeros((H,W),np.uint8)
        q=s.f([(545,640),(1100,190),(1165,135),(1225,165),(1130,265),(1000,365),(610,690),(570,695)]); cv2.fillPoly(m,[q.round().astype(int)],255)
        sm=cv2.resize(im,None,fx=.25,fy=.25); b=cv2.resize(cv2.inpaint(sm,cv2.resize(m,(sm.shape[1],sm.shape[0]),interpolation=cv2.INTER_NEAREST),7,cv2.INPAINT_TELEA),(W,H),interpolation=cv2.INTER_CUBIC)
        
        c0,c1=s.f((560,660)),s.f((1190,160)); yy,xx=np.mgrid[0:H,0:W]; u=np.clip(((xx-c0[0])*(c1-c0)[0]+(yy-c0[1])*(c1-c0)[1])/((c1-c0)**2).sum(),0,1)[...,None]
        b=np.array([30,24,34.])*(1-u)+np.array([38,24,74.])*u
        q2=s.f([(985,240),(1010,205),(1090,190),(1120,215),(1100,290),(1010,330)]); cv2.fillPoly(m,[q2.round().astype(int)],255)
        a=(cv2.GaussianBlur(m,(0,0),5)/255.)[...,None]; o=im*(1-a)+b*a
        from PIL import Image,ImageDraw,ImageFont
        L=Image.new('L',(W,H)); F=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBoldItalic.otf',int(128*k)); c=s.f((1050,262)); ImageDraw.Draw(L).text(tuple(c),'6',font=F,fill=255,anchor='mm')
        L=np.array(L); l=L[...,None]/255.; o=o*(1-l)+245*l
        # tick at 6
        t0,t1=s.f((1118,192)),s.f((1158,140)); cv2.line(o,tuple(t0.round().astype(int).tolist()),tuple(t1.round().astype(int).tolist()),(240,240,245),int(14*k),cv2.LINE_AA)
        # redraw knob
        c=s.f((543,672)); cv2.ellipse(o,tuple(c.round().astype(int).tolist()),(int(146*k),int(134*k)),-10,0,360,(92,82,86),-1,cv2.LINE_AA); cv2.ellipse(o,tuple(c.round().astype(int).tolist()),(int(146*k),int(134*k)),-10,0,360,(150,155,185),5,cv2.LINE_AA)
        yy,xx=np.mgrid[0:H,0:W]; e=((xx-c[0])/(146*k))**2+((yy-c[1])/(134*k))**2<.94; o=np.where(e[...,None],o*(1.12-.45*np.clip(((xx-c[0])+(yy-c[1]))/(290*k)+.5,0,1))[...,None],o)
        cv2.ellipse(o,tuple(c.round().astype(int).tolist()),(int(118*k),int(108*k)),-10,0,360,(58,50,54),3,cv2.LINE_AA)
        s.o=o.astype(np.float32); s.c=c; s.k=k
        s.v=[0.3,1,2,3,4,5,6.05,6.5,7.2]; s.T=s.f([(28,850),(60,690),(180,390),(400,190),(660,85),(905,70),(1135,140),(1200,165),(1245,235)])
    def __call__(s,t):
        v=np.interp(t,[0,.05,.18,.27,.62,.7,.76,.85],[1.6,2.1,1.2,1.9,6.9,6.45,7.05,6.6]); 
        from scipy.interpolate import CubicSpline
        tip=CubicSpline(s.v,s.T)(v); d=tip-s.c; d/=np.hypot(*d); n=np.array([-d[1],d[0]]); a=s.c+d*10; o=s.o.copy()
        def poly(w0,w1,e=0): return np.array([a-n*w0,tip-n*w1+d*e,tip+n*w1+d*e,a+n*w0]).round().astype(int)
        g=np.zeros((H,W),np.float32); cv2.fillPoly(g,[poly(46,20,4)],1.,cv2.LINE_AA); g=cv2.resize(cv2.GaussianBlur(cv2.resize(g,None,fx=.25,fy=.25),(0,0),9),(W,H))[...,None]
        o=o+g*np.array([25,35,235.]); cv2.fillPoly(o,[poly(36,15)],(20,40,250),cv2.LINE_AA); cv2.fillPoly(o,[poly(15,6,-12)],(215,235,255),cv2.LINE_AA)
        o*=1+.25*max(0,(v-6)/1)*np.array([.4,.5,1.]); return np.clip(o,0,255).astype(np.uint8)
if __name__=='__main__':
    S,G=Start(),Gauge(); r=[S(.0),S(.2),S(.4),G(0),G(.45),G(.75)]; r=[cv2.resize(x,(960,654)) for x in r]
    cv2.imwrite('c.png',np.vstack([np.hstack(r[:3]),np.hstack(r[3:]),cv2.resize(cv2.imread('up/00.png')[:,2400:4600],(2880,508))]))
