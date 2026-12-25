import numpy as np, soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000; T=15.0; N=int(SR*T); rng=np.random.default_rng(7)
bus={k:np.zeros((N+SR*4,2)) for k in('mus','sfx','eng','vo')}
def add(b,x,t,g=1.,pan=0.):
    i=int(t*SR); x=np.asarray(x)
    if x.ndim==1: x=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1)*1.414
    x=x[:len(bus[b])-i]; bus[b][i:i+len(x)]+=x*g
def tt(d): return np.arange(int(d*SR))/SR
def flt(x,f,k='low',o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x,axis=0)
def nz(d): return rng.standard_normal(int(d*SR))
def sweep(x,f0,f1,q=.6):  # time varying bandpass (SVF)
    f=np.geomspace(f0,f1,len(x)) if np.isscalar(f0) else f0
    g=2*np.sin(np.pi*np.minimum(f,7500)/SR); lo=bp=0.; o=np.empty(len(x))
    for i in range(len(x)):
        lo+=g[i]*bp; hi=x[i]-lo-q*bp; bp+=g[i]*hi; o[i]=bp
    return o
# ---- SFX
def boom(d=1.4,f=120,e=36):
    t=tt(d); ph=2*np.pi*np.cumsum(e+(f-e)*np.exp(-t*22))/SR
    return np.tanh(2.2*np.sin(ph)*np.exp(-t*3.4))+.35*flt(nz(d),900)*np.exp(-t*16)
def whoosh(d=.5,a=300,b=5000,pk=.65):
    t=tt(d)/d; env=np.where(t<pk,(t/pk)**2.2,((1-t)/(1-pk))**1.6)
    x=sweep(nz(d),a,b); x=x*env/np.abs(x).max()
    p=np.linspace(-.7,.7,len(x)); return np.stack([x*np.sqrt((1-p)/2),x*np.sqrt((1+p)/2)],1)*1.4
def riser(d):
    t=tt(d)/d; return sweep(nz(d),300,6500,.35)*t**2.5*.25+np.sin(2*np.pi*np.cumsum(180*2**(t*2.2))/SR)*t**3*.12
def shing(d=1.2,b=2600):
    t=tt(d); return sum(np.sin(2*np.pi*b*r*t+i)*np.exp(-t*(4+i*1.3))/(i+1) for i,r in enumerate((1,1.48,2.09,2.83,3.7)))*.3*np.minimum(1,t/.004)
def click(f=1800,d=.05):
    t=tt(d); return (np.sin(2*np.pi*f*t)+.6*nz(d))*np.exp(-t*110)
def beep(f,d=.085):
    t=tt(d); return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.minimum(1,np.minimum(t,d-t)/.005)
def thunk():
    t=tt(.35); return np.tanh(2*(np.sin(2*np.pi*(70+60*np.exp(-t*40))*t)*np.exp(-t*16)+.5*flt(nz(.35),1800)*np.exp(-t*45)))
def splash(d=.7):
    t=tt(d); return flt(flt(nz(d),900,'high'),7500)*np.exp(-t*6)*np.minimum(1,t/.01)*.6
def heart():
    t=tt(.4); return np.sin(2*np.pi*(48+40*np.exp(-t*30))*t)*np.exp(-t*11)
CUT=[0,.7,1.5,2.5,3.2,4,4.7,5.5,6.3,7.1,8,8.8,10,11,12.5]
for i,c in enumerate(CUT[1:],1):
    if i in(9,): continue
    add('sfx',whoosh(.42,350,4500+rng.integers(1500)),max(0,c-.27),.42)
add('sfx',heart(),.02,.9); add('sfx',heart(),.24,.6); add('sfx',shing(),.3,.5,.3)
add('sfx',boom(),1.5,.6)
add('sfx',thunk(),2.78,1.); add('sfx',splash(),2.78,.6); add('sfx',boom(.8,100,42),2.78,.5)
add('sfx',shing(.9,3100),4.3,.35,-.3)
add('sfx',click(),5.02,.6); add('sfx',beep(1950),5.1,.22); add('sfx',beep(2450),5.22,.22)
add('sfx',shing(1.,1900),5.62,.4,.3); add('sfx',boom(.9,90,50),5.62,.4)
t=tt(.6); add('sfx',np.sin(2*np.pi*np.cumsum(200+900*(t/.6)**2)/SR)*np.exp(-t*4)*.2,5.62)
add('sfx',click(900,.07),6.45,.7); add('sfx',thunk(),6.93,.8)
add('sfx',click(1300,.06),7.4,.9); add('sfx',thunk(),7.41,.5)
# ---- ENGINE
def engine(rpm,thr):
    n=len(rpm); f=rpm/60; ph=2*np.pi*np.cumsum(f)/SR; x=np.zeros(n); r=np.random.default_rng(3)
    for h,a in ((.5,.25),(1,.35),(1.5,.5),(2,.3),(2.5,.25),(3,1.),(4.5,.45),(6,.7),(7.5,.25),(9,.45),(12,.3),(15,.2),(18,.13),(24,.08)):
        x+=a*np.sin(h*ph+r.uniform(0,6.28)+.25*np.sin(.5*ph+h))
    fire=np.maximum(0,np.sin(3*ph))**4
    x+=flt(r.standard_normal(n),[300,3500],'band')*fire*1.6*(.4+thr)
    x=np.tanh(x*(.6+1.3*thr))
    y=.55*flt(x,900)+.6*flt(x,[250,700],'band')+.35*flt(x,[1200,3200],'band')*(.3+thr)
    w=.05*np.sin(2*np.pi*np.cumsum(rpm*1.05+600)/SR)*thr**2 # turbo whine
    return (y+w)*(.35+.65*thr)
def curve(pts,d): p=np.array(pts); return np.interp(tt(d),p[:,0],p[:,1])
# starter crank
t=tt(.42); am=.5+.5*np.sin(2*np.pi*11*t)
add('eng',flt(np.sign(np.sin(2*np.pi*95*t+2*np.sin(2*np.pi*11*t)))*.5+nz(.42)*.4,[150,2500],'band')*am*np.minimum(1,t/.02),7.42,.55)
E0=7.8; d=15.6-E0
rp=curve([(0,500),(.12,2600),(.3,1500),(.42,2200),(.85,7000),(.93,6600),(1.0,7100),(1.12,5200),(1.45,3000),(1.6,4500),(2.05,7000),(2.2,5000),(3.15,7300),(3.25,4900),(4.55,7200),(4.65,5000),(5.7,6900),(5.85,4600),(7.8,5200)],d)
th=curve([(0,.2),(.1,1),(.3,.4),(.45,.9),(1.,1),(1.2,.35),(1.5,.4),(1.7,.9),(2.1,1),(5.6,1),(5.9,.6),(7.8,.4)],d)
rp=flt(rp-500,18,o=1)+500
g=curve([(0,.7),(.4,.8),(1,1),(1.3,.5),(1.9,.7),(2.2,1),(4.7,1),(5.2,.75),(5.9,.38),(6.8,.15),(7.8,.0)],d)
e=engine(rp,th)*g; e2=engine(rp*1.003,th)*g; add('eng',np.stack([e,e2*.8+e*.2],1),E0,.62)
add('eng',boom(.7,160,50),7.82,.6)
# tyre screech
def screech(d,f=950):
    t=tt(d); fm=f*(1+.05*np.sin(2*np.pi*7*t)+.03*flt(nz(d),30)*8)
    ph=2*np.pi*np.cumsum(fm)/SR; x=sum(np.sin(h*ph+1.5*np.sin(ph*.5))/h for h in(1,2,3,4))
    x+=flt(nz(d),[700,3500],'band')*1.6; return x*np.minimum(1,t/.03)*np.clip((d-t)/(d*.5),0,1)
add('sfx',screech(1.1),9.97,.20,.2); add('sfx',screech(.9,820),12.5,.13,-.3)
add('sfx',splash(1.4),10.0,.5); add('sfx',splash(1.2),11.05,.35,-.3); add('sfx',splash(1.2),12.55,.35,.3)
# flyby whoosh
add('sfx',whoosh(1.1,2500,250,.4),11.95,.7)
# ---- MUSIC 150bpm
b=.4
def kick():
    t=tt(.35); return np.tanh(2.5*np.sin(2*np.pi*np.cumsum(45+150*np.exp(-t*38))/SR)*np.exp(-t*9))
def snare():
    t=tt(.28); return .7*flt(nz(.28),1200,'high')*np.exp(-t*17)+.6*np.sin(2*np.pi*195*t)*np.exp(-t*24)
def hat(d=.06): t=tt(d); return flt(nz(d),7500,'high')*np.exp(-t*(3.5/d))*.5
def komp(hi=0): # kompang frame drum
    t=tt(.3); f=310 if hi else 165
    return (sum(np.sin(2*np.pi*f*r*t)*np.exp(-t*(18+9*i)) for i,r in enumerate((1,1.59,2.14,2.65)))*.4+flt(nz(.3),2500,'high' if hi else 'low')*np.exp(-t*60)*.5)
def gong(f,d=1.1): # bonang / gamelan
    t=tt(d); return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r,a,k in((1,1,3.5),(2.01,.4,6),(2.76,.35,8),(5.4,.15,18)))*np.minimum(1,t/.002)
def bass(f,d):
    t=tt(d); return np.tanh(2.8*np.sin(2*np.pi*np.cumsum(f*(1+1.2*np.exp(-t*45)))/SR)*np.exp(-t*1.6))*np.minimum(1,(d-t)/.02)
def lead(f,d):
    t=tt(d); x=sum(((f*c*t)%1)*2-1 for c in(.994,1,1.006,.5)); return flt(x*np.exp(-t*3),2600)*.25*np.minimum(1,(d-t)/.01)
mt=lambda n:440*2**((n-69)/12)
D=38 # D minor
pel=[0,1,5,7,8] # pelog-ish
K,S,k0,k1=kick(),snare(),komp(0),komp(1)
def pad(ns,d,c0,c1):
    t=tt(d); x=sum(((mt(n)*c*t+i*.37)%1)*2-1 for i,n in enumerate(ns) for c in(.996,1.004)); m=np.linspace(0,1,len(t))
    return (flt(x,c0)*(1-m)+flt(x,c1)*m)*np.minimum(1,np.minimum(t/.15,(d-t)/.05))/len(ns)
add('mus',pad([38,45,50,53],4,250,700),0,.20); add('mus',pad([34,41,50,53],1.6,600,1100),4.0,.22); add('mus',pad([36,43,52,55],1.5,900,2600),5.6,.22)
mel=[4,3,2,3,1,2,0,1,4,3,2,4,3,2,1,0]
for i in range(18):   # intro/build 0-7.2
    tm=i*b
    if tm>7.0: break
    if i%4==0 or i>=10 and i%2==0: add('mus',K,tm,.75)
    if tm>=1.5 and i%4==2: add('mus',S,tm,.4)
    for j,h in enumerate((0,1,1,0)):
        if tm>=.7 and (h or j==0 or i%2): add('mus',k1 if h else k0,tm+j*b/4,.26+.1*(i>9),.35 if h else -.35)
    if tm>=1.5: add('mus',gong(mt(74+pel[mel[i%16]])),tm,.15,.3*(-1)**i)
    if tm>=4:
        for j in range(4): add('mus',hat(),tm+j*b/4,.22,.2)
    if i%4==0: add('mus',bass(mt([38,38,34,36,36][min(4,i//4)]-0),.75),tm,.42)
for j in range(12): add('mus',S,6.3+j*.0667,.08+.025*j)
add('sfx',riser(2.2),4.95,.8)
add('sfx',riser(1.1),8.9,1.2)
# drums sparse 8-10, drop at 10
for i in range(5): add('mus',K,8+i*b,.5); add('mus',hat(),8.2+i*b,.2)
add('mus',bass(mt(38),1.6),8.,.35)
for j in range(8): add('mus',S,9.6+j*.05,.1+.05*j)
bl=[38,38,41,38,36,38]; ld=[62,65,62,69,68,65,62,60,62,65,70,69]
for i in range(6):
    tm=10+i*b
    if tm>12.45: break
    add('mus',K,tm,.95)
    if i%2==1: add('mus',S,tm,.8)
    if i%2==1: add('mus',K,tm+.3,.6)
    add('mus',bass(mt(bl[i]),.38),tm,.5)
    for j in range(4): add('mus',hat(.12 if j==2 else .05),tm+j*b/4,.3,.2); add('mus',k1 if j%2 else k0,tm+j*b/4,.2,-.4)
    for j in range(2): add('mus',lead(mt(ld[2*i+j]),.22),tm+j*b/2,.55); add('mus',gong(mt(ld[2*i+j]+12),.6),tm+j*b/2,.13,.4)
add('mus',K,12.4,.8); add('sfx',boom(2.2),12.5,.7)
add('mus',pad([38,45,50,57,62,65],2.5,2500,500),12.5,.3)
for j in range(3): add('mus',K,12.8+j*.2,.6); add('mus',k1,12.9+j*.2,.3)
add('sfx',boom(2.4,140,32),13.5,1.); add('sfx',shing(1.6,2200),13.5,.45); add('mus',gong(mt(50),1.9),13.5,.4); add('mus',gong(mt(74),1.5),13.5,.2)
add('sfx',whoosh(.5),13.12,.6)
# ---- VO
def vo(n,t0,g,pit=1.):
    a,r=sf.read(f'vo_{n}_am_onyx.wav'); w=np.where(np.abs(a)>.02)[0]; a=a[w[0]:w[-1]+2000]
    a=resample_poly(a,int(SR/100/pit),int(r/100)); a=a/np.abs(a).max(); a=np.tanh(1.8*flt(a,90,'high'))
    add('vo',a,t0,g); print(n,t0,len(a)/SR); return len(a)/SR
vo('focus',4.08,.55,.94); L=vo('final',13.6,.95,.95)
# reverb + mix
def ir(d,k): t=tt(d); return np.stack([flt(nz(d),5000)*np.exp(-t*k) for _ in(0,1)],1)*.03
def rev(x,d,k,m): I=ir(d,k); return x+m*np.stack([fftconvolve(x[:,c],I[:,c])[:len(x)] for c in(0,1)],1)
vd=np.abs(bus['vo']).max(1); vd=flt(vd,6,o=1); duck=1/(1+2.0*np.clip(vd,0,1)/.3)[:,None]
bus['mus'][int(7.12*SR):int(7.8*SR)]*=.12   # hush before ignition
mix=(rev(bus['mus'],1.2,5,.35)*.8+rev(bus['sfx'],1.6,4,.4)*.75+rev(bus['eng'],.7,8,.25)*.8)*duck+rev(bus['vo'],1.5,4,.35)*1.
mix=flt(mix[:N],28,'high'); f=int(.25*SR); mix[-f:]*=np.linspace(1,0,f)[:,None]**1.5
mix=np.tanh(mix*.6); sf.write('mix.wav',mix/np.abs(mix).max()*.94,SR)
for i in range(15): s=mix[i*SR:(i+1)*SR]; print(i,round(20*np.log10(np.sqrt((s**2).mean())),1),end=' | ')
