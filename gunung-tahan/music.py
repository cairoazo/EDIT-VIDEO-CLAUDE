import numpy as np,soundfile as sf,librosa
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;N=int(15.0417*SR);B=1.875;b=B/4;rng=np.random.default_rng(3)
y,_=librosa.load('orig44.wav',sr=SR,mono=False)
ch=librosa.feature.chroma_cqt(y=librosa.to_mono(y),sr=SR).mean(1)
maj=np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88])
key=int(np.argmax([np.corrcoef(ch,np.roll(maj,k))[0,1] for k in range(12)])); print('key',librosa.midi_to_note(60+key),ch.round(2))
# keep only noisy/percussive SFX from the original
P=[]
for c in y:
    D=librosa.stft(c,n_fft=4096,hop_length=1024);_,p=librosa.decompose.hpss(D,margin=(1,2.5),kernel_size=(41,31));P.append(librosa.istft(p,hop_length=1024,length=len(c)))
sfx=np.zeros((2,N));q=np.array(P);n=min(N,q.shape[1]);sfx[:,:n]=q[:,:n];sf.write('out/sfx.wav',sfx.T,SR)
f=lambda m:440*2**((m-69)/12)
R=60+(key if key<7 else key-12)
mix=np.zeros((2,N));wet=np.zeros((2,N))
def add(s,t,g=1,pan=0,w=.2):
    i=int(t*SR)
    if i>=N:return
    s=s[:N-i]*g;a=(pan+1)*np.pi/4;st=np.array([np.cos(a)*s,np.sin(a)*s])
    mix[:,i:i+len(s)]+=st;wet[:,i:i+len(s)]+=st*w
def pluck(m,d=1.2):
    n=int(d*SR);p=SR/f(m);t=np.arange(n)/SR;o=np.zeros(n)
    for h in range(1,14):
        if h*f(m)<9000:o+=np.sin(2*np.pi*h*f(m)*t)*np.sin(np.pi*h*.22)/h*np.exp(-t*(2.6+h*1.3))
    return o*np.minimum(1,t/.002)
def mar(m,d=.8):
    t=np.arange(int(d*SR))/SR;F=f(m);return (np.sin(2*np.pi*F*t)*np.exp(-t*6)+.3*np.sin(2*np.pi*3.93*F*t)*np.exp(-t*20))*np.minimum(1,t/.002)
def pad(m,d,att=.35):
    t=np.arange(int((d+.5)*SR))/SR;o=sum(np.sin(2*np.pi*h*f(m)*(1+dt)*t+h+dt*999)/h**1.7 for h in range(1,7) for dt in(-.0022,0,.0025))
    return o/3*np.minimum(1,t/att)*np.clip((d+.5-t)/.5,0,1)
def bass(m,d):
    t=np.arange(int(d*SR))/SR;return np.tanh(1.5*np.sin(2*np.pi*f(m)*t)+.3*np.sin(4*np.pi*f(m)*t))*np.exp(-t*1.6)*np.minimum(1,t/.006)*np.clip((d-t)/.05,0,1)
def drum(d=.6,lo=62,hi=130):
    t=np.arange(int(d*SR))/SR;ph=2*np.pi*(lo*t+(hi-lo)/28*(1-np.exp(-28*t)));return np.sin(ph)*np.exp(-t*7)+.15*rng.standard_normal(len(t))*np.exp(-t*70)
def noise(d,lo,hi,dec):
    t=np.arange(int(d*SR))/SR;return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),rng.standard_normal(len(t)))*np.exp(-t*dec)
def rise(d):
    t=np.arange(int(d*SR))/SR;return sosfilt(butter(2,[1500,9000],'band',fs=SR,output='sos'),rng.standard_normal(len(t)))*(t/d)**2.5
I,V,vi,IV=[0,4,7],[-5,-1,2],[-3,0,4],[-7,-3,0]
C=[I,V,vi,IV,I,IV,V,I]
E=[.45,.7,.85,.75,.95,.3,.85,1.0]
mel=[[4,None,7,None,9,7,4,None],[2,None,7,None,11,7,2,None],[4,None,9,None,12,9,7,None],[5,None,4,None,0,None,-3,None],
     [4,7,12,None,9,7,4,None],[9,None,None,None,7,None,5,None],[7,None,11,None,14,None,11,None],[16,None,None,12,None,None,None,None]]
for k in range(8):
    t0=k*B;c=C[k];e=E[k]
    for x in c: add(pad(R+x,B),t0,.055*(.7+e*.6),0,.6)
    if e>.8: 
        for x in c: add(pad(R+12+x,B),t0,.03*e,.3,.7)
    last=k==7
    for j in range(8 if not last else 1):
        if e<.4 and j%2: continue
        for q_,x in enumerate(c): add(pluck(R+x+(12 if q_==0 else 0),2 if last else 1),t0+j*b/2+q_*.012,(.13 if j%2==0 else .08)*(.6+.5*e),-.35)
    for j,x in enumerate(mel[k]):
        if x is not None: add(mar(R+12+x,1.6 if last else .8),t0+j*b/2,.17*(.7+.4*e),.3,.5)
    r=R-24+c[0]+(12 if R-24+c[0]<33 else 0)
    for bt,d in ([(0,B)] if last or e<.5 else [(0,1.4*b),(1.5,.5*b),(2,1.4*b),(3.5,.5*b)]): add(bass(r,d),t0+bt*b,.2,0,0)
    if e>=.7 and not last:
        for bt,g in [(0,1),(1.5,.5),(2,.8),(3,.4),(3.5,.45)]: add(drum(),t0+bt*b,.26*g*e,0,.2)
        for j in range(8): add(noise(.12,5000,12000,45),t0+j*b/2,.09 if j%2 else .05,.5,.1)
        for bt in(1,3): add(noise(.2,900,4500,28),t0+bt*b,.13*e,-.1,.35)
add(rise(1.0),10.25,.07,0,.4);add(rise(1.6),13.125-1.6,.09,0,.4)
for t in(11.25,13.125): add(drum(1.2,48,110),t,.42,0,.5);add(noise(1.9,3500,13000,2.6),t,.075,.1,.6)
ir=rng.standard_normal((2,int(1.6*SR)))*np.exp(-np.arange(int(1.6*SR))/SR*3.6);ir/=np.sqrt((ir**2).sum(1,keepdims=True))
mix+=np.array([fftconvolve(wet[i],ir[i])[:N] for i in(0,1)])*.6
tt=np.arange(N)/SR;mix*=np.clip((15.04-tt)/.7,0,1)**.8
mix*=.7/np.abs(mix).max();sf.write('out/music.wav',mix.T,SR)
