"""Original score, synthesised from scratch. 120 BPM, D minor. usage: score.py out.wav"""
import sys,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; N=int(15*SR); r=np.random.RandomState(3); mix={k:np.zeros((N+SR*4,2)) for k in('dry','wet','duck')}
def lp(x,f,o=2): return sosfilt(butter(o,min(f,SR*.45),'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def put(b,x,t,g=1,pan=0):
    x=x if x.ndim==2 else np.c_[x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)]*1.2
    i=int(t*SR); 
    if i<0:x=x[-i:];i=0
    n=min(len(x),len(mix[b])-i); mix[b][i:i+n]+=x[:n]*g
T=lambda d:np.arange(int(d*SR))/SR
hz=lambda m:440*2**((m-69)/12)
def saw(f,d,det=(0,.06,-.07,.11,-.12)):
    t=T(d); o=np.zeros((len(t),2))
    for i,c in enumerate(det):
        s=2*((f*2**(c/12)*t+r.rand())%1)-1; p=(i%2*2-1)*.6*(i>0); o+=np.c_[s*(1-p)/2,s*(1+p)/2]
    return o/len(det)*1.6
def boom(t0,g=1,d=2.2):
    t=T(d); ph=2*np.pi*np.cumsum(34+90*np.exp(-t*22))/SR; x=np.tanh(np.sin(ph)*np.exp(-t*2.1)*2.2)*.8; n=lp(r.randn(len(t)),900)*np.exp(-t*9)*1.4
    put('dry',x+n*.5,t0,g*.75); put('wet',hp(r.randn(len(t)),1500)*np.exp(-t*7)*.18+n*.4,t0,g)
def taiko(t0,g=1,p=0,f=68):
    t=T(.8); x=np.sin(2*np.pi*np.cumsum(f+70*np.exp(-t*40))/SR)*np.exp(-t*7)+lp(r.randn(len(t)),2400)*np.exp(-t*45)*.7; x=np.tanh(x*1.6); put('dry',x,t0,g*.42,p); put('wet',x,t0,g*.25,p)
def tick(t0,g=1,p=0): t=T(.09); put('dry',hp(r.randn(len(t)),6500)*np.exp(-t*60),t0,g*.13,p)
def snare(t0,g=1):
    t=T(.5); x=hp(r.randn(len(t)),900)*np.exp(-t*13)+np.sin(2*np.pi*190*t)*np.exp(-t*22); put('dry',np.tanh(x),t0,g*.26); put('wet',x,t0,g*.2)
def braam(t0,m,d=1.6,g=1):
    t=T(d); x=sum(saw(hz(m+k),d)*a for k,a in((0,1),(12,.7),(7,.4),(-12,.8))); e=np.minimum(t/.02,1)*np.exp(-t*1.6); b=lp(x,350); br=lp(x,2600); w=np.exp(-t*3.2)[:,None]
    x=np.tanh((b*(1-w)+br*w)*e[:,None]*1.7); put('dry',x,t0,g*.30); put('wet',x,t0,g*.22)
def riser(t0,d,g=1):
    t=T(d); u=t/d; x=r.randn(len(t),2); y=np.zeros_like(x); 
    for k in range(8):
        a,b=int(k*len(t)/8),int((k+1)*len(t)/8); y[a:b]=lp(hp(x,300*(k+1)),900*1.55**k+600)[a:b]
    s=np.sin(2*np.pi*np.cumsum(180*2**(u*2.6))/SR)*.35; put('wet',(y*.35+s[:,None]*.5)*(u**2.4)[:,None],t0,g*.5); put('dry',(y*.35+s[:,None]*.3)*(u**2.4)[:,None],t0,g*.4)
def whoosh(t0,g=1,p=0):
    t=T(.45); e=np.sin(np.pi*np.clip(t/.45,0,1))**3; put('dry',hp(lp(r.randn(len(t)),3800),350)*e,t0-.25,g*.32,p)
def pad(t0,d,ns,g=1,cut=1400,a=.25):
    t=T(d); x=sum(saw(hz(n),d) for n in ns)/len(ns); e=np.minimum(t/a,1)*np.minimum((d-t)/.25,1); x=lp(x,cut)*e[:,None]; put('duck',x,t0,g*.3); put('wet',x,t0,g*.28)
def pluck(t0,m,g=1,p=0):  # staccato strings
    t=T(.2); x=lp(saw(hz(m),.2),3200)*(np.minimum(t/.006,1)*np.exp(-t*15))[:,None]; put('duck',x,t0,g*.30); put('wet',x,t0,g*.13)
def horn(t0,m,d,g=1):
    t=T(d); v=np.minimum(t/.05,1)*np.minimum((d-t)/.12,1); x=lp(saw(hz(m),d,(0,.05,-.05)),1500)*v[:,None]; put('dry',x,t0,g*.2); put('wet',x,t0,g*.3)
def bell(t0,m,g=1,p=0): t=T(1.4); x=sum(np.sin(2*np.pi*hz(m)*k*t)*np.exp(-t*(4+k*2))/k for k in(1,2.76,5.4)); put('wet',x,t0,g*.13,p); put('dry',x,t0,g*.06,p)
# 0-3 darkness
t=T(3.2); put('dry',np.sin(2*np.pi*hz(26)*t)*np.minimum(t/1.2,1)*.30+np.sin(2*np.pi*hz(38)*t+np.sin(t*3))*.07*np.minimum(t,1),0); pad(0,3.1,(38,45,50,53),.55,600,1.4)
for q in(0,.5,1,): taiko(q,.55,f=50); taiko(q+.17,.35,f=50)
bell(.75,86,1,-.4); riser(.1,1.4,.7); boom(1.5,.8); whoosh(1.5); whoosh(2.5); bell(2.5,93,1.3,.3); boom(2.5,.45,1); riser(2.0,1,.8)
# 3-6 percussion and ostinato
ost=[62,65,69,65,62,65,70,65]
def drive(a,b,g,tr=0,bass=38):
    for i in range(int(round((b-a)*8))):
        q=a+i/8; pluck(q,ost[i%8]+tr,g*(1.25 if i%4==0 else .8)); tick(q,.9 if i%2 else .5,.4 if i%2 else -.4)
        if i%2==0:
            tt=T(.22); x=lp(saw(hz(bass+tr),.22),500)*np.exp(-tt*8)[:,None]; put('duck',x,q,g*.55)
drive(3,6,.8)
for q in(3,3.75,4.5,5.25): boom(q,.7,1.2); whoosh(q,.9,(q%1.5-.4)); snare(q+.375,.6)
for q in np.arange(3,6,.25): taiko(q,.6 if q%.5==0 else .35,r.uniform(-.5,.5),80)
for i in range(8): snare(5.5+i/16,.2+i*.09)
riser(4.6,1.4,1.1); pad(3,3,(38,50,57),.6,900)
# 6-9 reveal
boom(6,1.15,3); braam(6,38,2.2,1.1); drive(6.0,9,1.0); pad(6,1.5,(50,57,62,65),1.1,2200,.05); pad(7.5,1.5,(46,53,58,62),1.1,2400,.05); boom(7.5,.8)
for a,m,d in((6,69,.75),(6.75,70,.25),(7,69,.5),(7.5,74,1),(8.5,72,.5)): horn(a,m,d,.95)
def groove(a,b,g=1):
    for q in np.arange(a,b,.5): taiko(q,g,0,60); 
    for q in np.arange(a+.5,b,1): snare(q,g)
    for q in np.arange(a+.375,b,.5): taiko(q,.5*g,.5,95)
groove(6,9); [bell(7.6+i*.12,m,1,(-1)**i*.6) for i,m in enumerate((74,81,86,89,93))]; riser(8,1,.7)
# 9-12 transformation, impact frames
boom(9,.95); braam(9,34,1.4,.95); drive(9,10.5,1.05,-4+0,38); pad(9,1.5,(46,53,58,62),1.1,2600,.05); groove(9,10.5); riser(9.4,1.1,1.1); horn(9,77,1.4,.9)
for j in range(5):
    q=10.5+j*.3; boom(q,.9,.6); braam(q,(38,38,41,36,38)[j],.3,.95); snare(q,1.1); whoosh(q,.6,(-1)**j*.6)
riser(11.1,.9,1)
# 12-15 orbit, hero
boom(12,1.05); drive(12,13.5,1.15); pad(12,.75,(50,57,62,65),1.2,3000,.03); pad(12.75,.75,(48,55,60,64),1.2,3200,.03); groove(12,13.25,1.1)
for a,m,d in((12,74,.5),(12.5,77,.25),(12.75,76,.375),(13.125,79,.375)): horn(a,m,d,1.1)
for i in range(6): snare(13.125+i/16,.4+i*.12)
riser(12.3,1.2,1.3); boom(13.5,1.5,3); braam(13.5,38,2.4,1.35); pad(13.5,1.5,(38,50,57,62,66,69),1.5,3600,.02); horn(13.5,81,1.4,1.0); horn(13.5,74,1.4,1); snare(13.5,1.2); boom(14.05,.55,1); bell(14.05,86,1.6); bell(14.17,93,1.4,.4)
# space, sidechain, master
ir=r.randn(int(2.4*SR),2)*np.exp(-T(2.4)*2.6)[:,None]; ir=hp(lp(ir,6000),180); ir/=np.sqrt((ir**2).sum(0))
wet=np.c_[fftconvolve(mix['wet'][:,0],ir[:,0]),fftconvolve(mix['wet'][:,1],ir[:,1])][:N]
tt=np.arange(N)/SR; dk=np.ones(N)
for h in list(np.arange(6,10.5,.5))+list(np.arange(12,13.5,.5))+[3,3.75,4.5,5.25]: m=tt>=h; dk[m]=np.minimum(dk[m],1-.6*np.exp(-(tt[m]-h)*9))
x=mix['dry'][:N]+wet*.9+mix['duck'][:N]*dk[:,None]
gap=np.ones(N)
for a,b in((5.9,5.985),(13.4,13.485)): gap*=1-np.clip(np.minimum((tt-a)/.02,(b-tt)/.01),0,1)*.9
x=hp(x*gap[:,None],28); x=np.tanh(x*1.15/np.percentile(abs(x),99.6)*.85); x*=np.clip((15-tt)/.45,0,1)[:,None]**.7; x*=.93/abs(x).max()
wavfile.write(sys.argv[1],SR,(x*32767).astype(np.int16))
