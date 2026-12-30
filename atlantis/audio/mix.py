"""Mix: VO + music + SFX -> 48 kHz stereo WAV. All cue times in seconds on the 117 s picture timeline."""
import numpy as np,subprocess,os,sys
from scipy.signal import butter,sosfilt,fftconvolve
D=os.path.dirname(os.path.abspath(__file__));SR=48000;T=117.0;N=int(T*SR)
def load(f):
    r=subprocess.run(['ffmpeg','-v','error','-i',f'{D}/{f}','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2).copy()
def hp(x,f):return sosfilt(butter(2,f,'high',fs=SR,output='sos'),x,axis=0)
def lp(x,f):return sosfilt(butter(2,f,'low',fs=SR,output='sos'),x,axis=0)
def norm(x,db):return x*10**(db/20)/(np.sqrt(np.mean(x**2))+1e-9)
def fade(x,a,b):
    x=x.copy();n=int(a*SR);m=int(b*SR)
    if n:x[:n]*=np.sin(np.linspace(0,np.pi/2,n))[:,None]
    if m:x[-m:]*=np.cos(np.linspace(0,np.pi/2,m))[:,None]
    return x
def loop(x,L,xf=1.5):
    k=int(xf*SR);o=x
    while len(o)<L*SR:
        a=o[-k:]*np.cos(np.linspace(0,np.pi/2,k))[:,None]+x[:k]*np.sin(np.linspace(0,np.pi/2,k))[:,None];o=np.vstack([o[:-k],a,x[k:]])
    return o[:int(L*SR)]
def put(b,x,t,g=1.):
    i=int(t*SR);j=min(N,i+len(x));b[i:j]+=x[:j-i]*g
rng=np.random.default_rng(1)
def ir(sec,lpf):
    n=int(sec*SR);h=rng.standard_normal((n,2))*np.exp(-np.linspace(0,6.9,n))[:,None];h=hp(lp(h,lpf),180);return h/np.sqrt((h**2).sum(0))
def verb(x,h):return np.stack([fftconvolve(x[:,c],h[:,c])for c in(0,1)],1)
# --- voice
vo=load('vo_a.mp3');vo=hp(vo,70);V=np.zeros((N,2))
CUES=[(0,9.15,2.3),(9.45,21.95,13.4),(22.1,31.85,27.2),(32.05,41.6,41.0),(41.75,49.6,54.6),(49.8,56.0,70.2),(56.25,66.85,82.6),(67.0,76.6,94.6),(76.85,84.05,105.6)]
for a,b,t in CUES:put(V,fade(vo[int(a*SR):int(b*SR)],.02,.06),t)
V=V/np.sqrt(np.mean(V[np.abs(V[:,0])>.01]**2))*10**(-17/20)
env=np.sqrt(sosfilt(butter(1,12,'low',fs=SR,output='sos'),(V**2).mean(1)).clip(0));V=V*(1/(1+np.maximum(0,env/.16-1)*.55))[:,None]
W=verb(V,ir(2.6,3800))[:N]
# --- music: drop aligned to the 81 s cut; quiet coda extended with a crossfade
m=load('music.mp3');s=lambda a,b:m[int(a*SR):int(b*SR)]
A,B=s(3,102),s(92,114);k=int(4*SR);q=np.linspace(0,np.pi/2,k)[:,None];Mx=np.vstack([A[:-k],A[-k:]*np.cos(q)+B[:k]*np.sin(q),B[k:]]);M=np.zeros((N,2));put(M,Mx,0)
M=M*10**(-15.5/20)/np.sqrt(np.mean(M**2))
act=(env>.012).astype(float);h=np.hanning(int(.9*SR));h/=h.sum();duck=np.clip(fftconvolve(act,h,'same')*1.25,0,1);M*=(10**(-6.5*duck/20))[:,None]
# --- effects
F=np.zeros((N,2));g=lambda f,db:norm(load('sfx/'+f+'.mp3'),db)
put(F,fade(loop(g('waves',-29),14.5),1.5,1.5),0);put(F,fade(loop(g('city',-31),27),1.5,1.5),12.6);put(F,fade(g('waves',-33)[:int(6*SR)],.8,.8),20.6)
put(F,fade(g('door',-23),.05,1),39.8)
put(F,fade(loop(g('quake',-24),27),.8,2.5),54.6);put(F,fade(loop(g('storm',-25),26.5),2,1.2),54.8);put(F,fade(g('tsunami',-20),1.5,2.5),62.5);put(F,fade(g('collapse',-18),.02,1.5),71.2);put(F,fade(g('collapse',-23),.3,1.5),75.4)
put(F,fade(loop(g('underwater',-28),22.5),.6,2.2),80.9);put(F,fade(g('diver',-30)[:int(8.6*SR)],.8,1),93.6)
put(F,fade(loop(g('waves',-31),6),.8,2),101.2)
bm=g('boom',-19)
for t,x in((12.95,.6),(38.9,.45),(64.9,.8),(81.0,1.0),(105.4,.7),(107.3,.9)):put(F,bm,t,x)
F*=(10**(-3.0*duck/20))[:,None]
X=hp(V+W*.10+M+F,28);e=np.ones(N);n=int(2.2*SR);e[-n:]=np.cos(np.linspace(0,np.pi/2,n))**1.3;X*=e[:,None]
# look-ahead limiter
pk=np.abs(X).max(1);from scipy.ndimage import maximum_filter1d,uniform_filter1d
c=.84;gr=np.minimum(1,c/np.maximum(maximum_filter1d(pk,481),1e-6));X*=uniform_filter1d(gr,481)[:,None]
out=sys.argv[1];subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-c:a','pcm_s24le',out],input=X.astype(np.float32).tobytes(),check=True)
r=lambda b:[round(20*np.log10(np.sqrt(np.mean(b[int(i*SR):int((i+3)*SR)]**2))+1e-6)) for i in range(0,117,3)]
print('music',r(M));print('sfx',r(F));print('vo',r(V))
