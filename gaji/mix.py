import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000;N=30*SR; rng=np.random.default_rng(1); fx=np.zeros((N,2)); A='/home/user/EDIT-VIDEO-CLAUDE/snovax/assets/sfx/'
def add(x,t,g=1,pan=0):
    i=int(t*SR); x=x[:max(0,N-i)]; fx[i:i+len(x),0]+=x*g*(1-max(0,pan)); fx[i:i+len(x),1]+=x*g*(1+min(0,pan))
def T(d): return np.arange(int(d*SR))/SR
def bell(f,d,h=((1,1),(2.76,.45),(5.4,.2)),k=5): t=T(d); return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-k*r**.5*t) for r,a in h)*np.minimum(1,t*800)
def bp(x,a,b): return sosfilt(butter(2,[a,b],'bp',fs=SR,output='sos'),x)
def whoosh(d=.45,lo=400,hi=3500):
    t=T(d); n=rng.standard_normal(len(t)); o=np.zeros_like(t); K=8
    for k in range(K):
        c=lo*(hi/lo)**(k/(K-1)); o+=bp(n,c*.8,c*1.25)*np.exp(-((t/d-(k+.5)/K)/.16)**2)
    return o/np.abs(o).max()*np.sin(np.pi*t/d)
def ding(): 
    x=np.zeros(int(1.2*SR)); a=bell(1318,1.0); b=bell(1760,1.0); x[:len(a)]+=a; i=int(.13*SR); x[i:i+len(b)]+=b; return x/2
def pop(f=520): t=T(.12); return np.sin(2*np.pi*np.cumsum(f*(1+1.6*t/.12))/SR)*np.exp(-t*34)
def alert(f): t=T(.32); return (np.sign(np.sin(2*np.pi*f*t))*.25+np.sin(2*np.pi*f*t))*((t%.11)<.07)*np.exp(-t*4)*.7
def buzz(): t=T(.4); return bp(np.sign(np.sin(2*np.pi*165*t)),120,900)*np.minimum(1,np.minimum(t,.4-t)*60)
def register():
    x=np.zeros(int(1.1*SR)); 
    for k,t in enumerate((0,.05)): c=bp(rng.standard_normal(int(.03*SR)),1500,7000)*np.exp(-T(.03)*120); i=int(t*SR); x[i:i+len(c)]+=c*2
    b=bell(2093,.95,((1,1),(1.5,.6),(2.67,.5),(4.1,.25)),4); i=int(.10*SR); x[i:i+len(b)]+=b*.55
    for k in range(9): c=bell(4200+rng.random()*2500,.12,((1,1),),35); i=int((.22+k*.028)*SR); x[i:i+len(c)]+=c*.22
    return x
def boing(): t=T(.4); return np.sin(2*np.pi*np.cumsum(180+260*t/.4+40*np.sin(2*np.pi*22*t))/SR)*np.exp(-t*7)
def thud(): t=T(.25); return np.sin(2*np.pi*np.cumsum(110*np.exp(-t*14)+45)/SR)*np.exp(-t*16)
def cricket():
    x=np.zeros(int(.5*SR))
    for k in range(4): t=T(.045); c=np.sin(2*np.pi*4300*t)*np.sin(np.pi*t/.045)*(1+.5*np.sin(2*np.pi*140*t)); i=int(k*.07*SR); x[i:i+len(c)]+=c
    return x
def gulpwah(): t=T(.7); return np.sin(2*np.pi*np.cumsum(330*np.exp(-t*1.3)*(1+.03*np.sin(2*np.pi*6*t)))/SR)*np.exp(-t*2.2)*np.minimum(1,t*50)
add(buzz(),.62,.22); add(ding(),.66,.55); add(whoosh(.3),1.42,.25); add(ding(),1.6,.25); add(whoosh(.35),2.2,.35)
for k in range(4): add(boing(),2.38+.62*k,.20*(.75**k)); add(thud(),2.97+.62*k,.5*(.75**k))
for k,(t,p) in enumerate(((6.18,-.4),(6.80,.4),(7.42,-.3))): add(pop(480+90*k),t,.5,p); add(alert(880+110*k),t+.03,.16,p)
for k in range(9): add(alert(980+60*(k%4)),5.45+k*.27,.05,(-.5,.5)[k%2])
add(whoosh(.42,250,4500),7.98,.6); add(thud(),8.34,.9)
for t in(10,11.6,13.1):
    add(whoosh(.22),t-.1,.3); add(pop(700),t+.24,.4); add(register(),t+.28,.42)
    for k in range(5): add(whoosh(.35,700,5000),t+.32+k*.12,.16,(-.5,.5)[k%2])
for t in(10.9,12.5,13.95,14.62): add(whoosh(.22,500,5000),t-.1,.35)
for k in range(9): add(whoosh(.5,500,4500),14.7+k*.24,.17,(-.6,.6)[k%2])
add(pop(),15.95,.5); add(register(),15.98,.4); add(thud(),17.0,.6); add(gulpwah(),17.15,.13)
for t in(18.95,19.55,21.1,23.0,23.55): add(cricket(),t,.13,.45)
add(cricket(),19.25,.07,-.5); add(cricket(),23.3,.07,-.5)
t=T(1.5); fl=bp(rng.standard_normal(len(t)),900,3000)*(np.sin(2*np.pi*15*t)>0)*np.sin(np.pi*t/1.5); add(fl,19.5,.05,.2)
add(whoosh(.3),23.88,.25); add(whoosh(.35),24.42,.2); add(whoosh(.35),27.45,.35); add(thud(),27.72,.6); add(thud(),28.42,.6)
vo,_=sf.read('vo.wav'); mu,sr=sf.read('music.wav'); mu=mu[:N]; assert sr==SR
ir=rng.standard_normal((int(.22*SR)))*np.exp(-T(.22)*28); ir/=np.sqrt((ir**2).sum()); v2=np.stack([vo+.07*fftconvolve(vo,ir)[:N]]*2,1)
env=np.convolve(np.abs(vo),np.ones(4800)/4800,'same'); duck=1-.55*np.clip(env/.05,0,1); duck=np.convolve(duck,np.ones(3600)/3600,'same')[:,None]
mix=v2*1.25+mu*duck*.85+fx*.75*(.6+.4*duck); mix[-int(.25*SR):]*=np.linspace(1,0,int(.25*SR))[:,None]
mix=np.tanh(mix*1.1)/1.1; sf.write('mix_raw.wav',mix,SR)
r=lambda x:20*np.log10(np.sqrt(np.mean(x**2))+1e-9)
for a,b in((2.1,5),(5.4,8),(8.2,9),(10.3,13.9),(14.7,15.9),(20,23),(24.7,27.6)): s=slice(int(a*SR),int(b*SR)); print(a,b,'vo %.1f mu %.1f fx %.1f'%(r(v2[s]*1.25),r((mu*duck*.85)[s]),r(fx[s]*.75)))
