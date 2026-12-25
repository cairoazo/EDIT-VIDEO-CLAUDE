"""Builds the 30 s animatic: camera moves on the frames, captions, synthesised sound.
usage: animatic.py <workdir with cap*.png> out.mp4"""
import json,sys,os,subprocess,math,wave
import numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); W_,out=sys.argv[1:3]; D=json.load(open(H+'/shots.json'))['shots']; FPS=30; W,Ht=1080,1920; SR=44100
ims=[Image.open(f'{H}/frames/shot{s["n"]:02d}.png').convert('RGB') for s in D]; caps=[Image.open(f'{W_}/cap{s["n"]}.png') for s in D]
rng=np.random.default_rng(4); T0=np.cumsum([0]+[s['d'] for s in D]); N=int(round(T0[-1]*FPS))
def shot(i,t):
    s=D[i]; iw,ih=ims[i].size; u=min(1,max(0,t/s['d'])); e=u*u*(3-2*u)*.6+u*.4; z0,z1,x0,y0,x1,y1=s['mv']
    if s['n']==6: e=min(1,max(0,(u-.45)/.12)); e=e*e*(3-2*e)*.85+u*.15
    z=z0+(z1-z0)*e; cx=.5+x0+(x1-x0)*e; cy=.5+y0+(y1-y0)*e
    if s['n']==5: cx+=.004*math.sin(t*17)+.003*math.sin(t*29); cy+=.004*math.sin(t*21)
    hw=.5/z; cx=min(1-hw,max(hw,cx)); cy=min(1-hw,max(hw,cy)); k=iw/z/W
    f=ims[i].transform((W,Ht),Image.AFFINE,(k,0,(cx-hw)*iw,0,k,(cy-hw)*ih),Image.BICUBIC)
    if s['n']==5:
        fl=max(0,1-abs(t-.35)/.09)+.7*max(0,1-abs(t-.58)/.12)
        if fl>0: f=Image.blend(f,Image.new('RGB',f.size,(225,235,255)),min(.75,.7*fl))
    return f
# ---- sound: everything is synthesised here, so there is nothing to license ----
n=int(T0[-1]*SR); A=np.zeros(n+SR*3); tt=lambda d:np.arange(int(d*SR))/SR
def add(x,t,g=1): i=int(t*SR); A[i:i+len(x)]+=(x*g)[:max(0,len(A)-i)]
def noise(d,lo,hi):
    m=int(d*SR); F=np.fft.rfft(rng.standard_normal(m)); f=np.fft.rfftfreq(m,1/SR); F*=1/(1+(f/hi)**4)*(1-1/(1+(f/max(lo,1))**4)); x=np.fft.irfft(F,m); return x/np.abs(x).max()
def bed(i,lo,hi,g,j=None):
    a,b=T0[i],T0[(j or i)+1]; x=noise(b-a+.3,lo,hi); e=np.minimum(1,np.minimum(tt(b-a+.3)[:len(x)]/.15,(b-a+.3-tt(b-a+.3)[:len(x)])/.3)); add(x*e,a,g)
def pluck(f,d=1.4,b=.996):
    P=int(SR/f); buf=rng.uniform(-1,1,P); o=np.zeros(int(d*SR))
    for k in range(0,len(o),P): m=min(P,len(o)-k); o[k:k+m]=buf[:m]; buf=b*.5*(buf+np.roll(buf,1))
    return o*np.minimum(1,(d-tt(d)[:len(o)])/.2)
def kick(g=1): t=tt(.35); return g*np.sin(2*np.pi*(48*t+28*(1-np.exp(-t*28))/6))*np.exp(-t*9)
def chirp(f): t=tt(.12); return np.sin(2*np.pi*(f*t+900*np.sin(t*60)/60))*np.sin(np.pi*t/.12)**2
bed(0,3500,7000,.035,1); bed(2,300,2600,.17); bed(3,3500,7000,.03); bed(4,500,9000,.26); bed(5,3500,7000,.03); bed(6,4200,5200,.03); bed(7,120,700,.14); bed(8,120,900,.12,9)
for t in (.3,.9,1.05,1.9,3.4,4.6,9.6,10.8,15.6): add(chirp(rng.uniform(2300,3600)),t,.07)
for k in range(5): add(noise(.09,200,1800)*np.exp(-tt(.09)*40),3.05+k*.48,.22)                         # steps
for k in range(5): t=tt(.35); add(sum(np.sin(2*np.pi*f*t) for f in(820,1370,2210))*np.exp(-t*16),9.2+k*.55,.045)  # ladder
t=tt(2.2); add(noise(2.2,25,240)*np.exp(-t*1.7),T0[4]+.36,.75)                                       # thunder
t=tt(.3); add(np.sin(2*np.pi*(120*t+520*t*t))*np.sin(np.pi*t/.3)**2,T0[5]+1.5,.35)                    # mud pop
for k in range(34): add(noise(.02,800,6000)*np.exp(-tt(.02)*200),T0[6]+rng.uniform(0,2.4),rng.uniform(.04,.2))   # fire
BPM=96; q=60/BPM/2; CH=[(130.8,164.8,196,261.6),(98,146.8,196,246.9),(110,164.8,220,261.6),(87.3,130.8,174.6,220)]
k=0; t=0.0
while t<T0[-1]-.6:
    c=CH[int(t/(q*8))%4]; lv=.17 if t<T0[4] else .08 if t<T0[5] else .16 if t<T0[7] else .22 if t<T0[8] else .27
    add(pluck(c[[0,2,1,3,2,1,3,2][k%8]]*(2 if k%2 else 1)),t,lv)
    if t>=T0[7] and k%2==0: add(kick(),t,.28+.3*(t>=T0[8]))
    if t>=T0[8]:
        if k%8==0:
            u=tt(q*8+.3); add(sum(np.sin(2*np.pi*f*2*u+.3*np.sin(2*np.pi*5*u)) for f in c)*np.minimum(1,np.minimum(u/.1,(u[-1]-u)/.3)),t,.035)
        if k%4==2: add(noise(.16,900,7000)*np.exp(-tt(.16)*24),t,.2)
    t+=q; k+=1
u=tt(2.5); add(noise(2.5,400,6000)*(u/2.5)**3,T0[8]-2.5,.22); add(kick(1.4),T0[8]+.02,.8); t=tt(1.6); add(noise(1.6,2500,12000)*np.exp(-t*3),T0[8]+.02,.22)
for i in range(1,10):
    if i!=8: t=tt(.32); add(noise(.32,500,5000)*np.sin(np.pi*t/.32)**2,T0[i]-.16,.16)
for f in (261.6,329.6,392,523.2): add(pluck(f,2,.998),T0[9]+.9,.16)
A=A[:n]; A[-int(.5*SR):]*=np.linspace(1,0,int(.5*SR)); A=np.tanh(A*1.5); A*=.84/np.abs(A).max()
w=wave.open(W_+'/a.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((A*32767).astype('<i2').tobytes()); w.close()
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{Ht}','-r',str(FPS),'-i','-','-i',W_+'/a.wav','-c:v','libx264','-crf','20','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out],stdin=subprocess.PIPE)

X=5  # cross-dissolve frames
for f in range(N):
    t=f/FPS; i=min(len(D)-1,int(np.searchsorted(T0,t+1e-6,'right')-1)); lt=t-T0[i]; fr=shot(i,lt)
    if i and lt*FPS<X: fr=Image.blend(shot(i-1,D[i-1]['d']+lt),fr,(lt*FPS+1)/(X+1))
    a=min(1,max(0,(lt-.12)/.2))
    if i<9: a=min(a,max(0,(D[i]['d']-lt)/.12))
    if a>0:
        c=caps[i]; q=1-(1-a)**3; dy=int((1-q)*40)
        m=c.getchannel('A').point(lambda v:int(v*a)); fr.paste(c.convert('RGB'),(0,dy),m)
    p.stdin.write(fr.tobytes())
p.stdin.close(); p.wait()
