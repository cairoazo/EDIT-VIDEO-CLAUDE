"""Muzik + SFX disintesis sepenuhnya dengan kod (tiada sampel), VO, ducking, dan subs.json.
python3 audio/make_audio.py  -> audio/mix.wav, audio/subs.json"""
import numpy as np, subprocess, json, os
from scipy.signal import butter, sosfilt, fftconvolve, sosfiltfilt
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SR=48000; D=85.0; N=int(SR*D); H=os.path.dirname(os.path.abspath(__file__)); BAR=2.5; rg=np.random.default_rng(118)
f0=lambda m:440*2**((m-69)/12)
def filt(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,'hp',fs=SR,output='sos'),x,axis=-1)
    if hi: x=sosfilt(butter(o,hi,'lp',fs=SR,output='sos'),x,axis=-1)
    return x
def env(n,a,r,p=1.):
    e=np.ones(n);A=min(n,int(a*SR));R=min(n,int(r*SR))
    if A:e[:A]*=np.linspace(0,1,A)**p
    if R:e[-R:]*=np.linspace(1,0,R)**1.6
    return e
def noise(n):return rg.standard_normal(n)
class Bus:
    def __init__(s):s.b=np.zeros((2,N+SR*8))
    def add(s,x,t,g=1.,pan=0.):
        i=int(t*SR)
        if x.ndim==1:x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)])*1.2
        n=min(x.shape[1],s.b.shape[1]-i);s.b[:,i:i+n]+=x[:,:n]*g
def saw(f,n,ph=0.):
    p=(np.arange(n)*f/SR+ph)%1;dt=f/SR;y=2*p-1
    a=p<dt;q=p[a]/dt;y[a]-=q+q-q*q-1
    a=p>1-dt;q=(p[a]-1)/dt;y[a]-=q*q+q+q+1
    return y
def pad(notes,dur,cut,a=.6,r=1.2,det=.006,vo=5):
    n=int((dur+r)*SR);o=np.zeros((2,n))
    for m in notes:
        for k in range(vo):
            d=(k/(vo-1)-.5)*2;x=saw(f0(m)*(1+d*det),n,rg.random());p=(d*.8+1)*np.pi/4
            o[0]+=x*np.cos(p);o[1]+=x*np.sin(p)
    return filt(o,70,cut)*env(n,a,r)/(len(notes)*vo)**.5*.35
def choir(notes,dur,a=.9,r=1.5):
    n=int((dur+r)*SR);t=np.arange(n)/SR;o=np.zeros((2,n))
    for m in notes:
        for k in range(4):
            v=1+.004*np.sin(2*np.pi*(4.7+.4*k)*t+k*2)+(k-1.5)*.0028;ph=np.cumsum(f0(m)*v)/SR
            x=sum(np.sin(2*np.pi*h*ph)/h for h in range(1,15) if f0(m)*h<5000)
            p=(k/3)*np.pi/2;o[0]+=x*np.cos(p);o[1]+=x*np.sin(p)
    y=sum(sosfilt(butter(1,[c/1.12,c*1.12],'bp',fs=SR,output='sos'),o,axis=-1)*g for c,g in[(620,1.),(1050,.7),(2600,.28)])
    return y*env(n,a,r)*.22
def stab(m,dur,cut,g=1.):                       # string pendek
    n=int((dur+.12)*SR);x=saw(f0(m)*1.003,n,rg.random())+saw(f0(m)*.997,n,rg.random())
    return filt(x,120,cut)*env(n,.012,.16)*np.exp(-np.arange(n)/SR*3.5)*g*.3
def brass(notes,dur,g=1.,bright=2600):
    n=int((dur+.8)*SR);t=np.arange(n)/SR;o=np.zeros((2,n))
    for j,m in enumerate(notes):
        for d in(-.003,.0,.0035):
            x=saw(f0(m)*(1+d),n,rg.random());p=np.clip(.5+d*110,0,1)*np.pi/2;o+=np.stack([x*np.cos(p),x*np.sin(p)])
    k=np.minimum(1,t/(dur*.55))**1.5;y=filt(o,60,420)*(1-k)+filt(o,60,bright)*k
    return np.tanh(y*env(n,.12,.8)*.35)*g*.6
def bell(m,dur=2.2,br=1.):
    n=int(dur*SR);t=np.arange(n)/SR
    return sum(a*np.sin(2*np.pi*f0(m)*r*t)*np.exp(-t*d) for r,a,d in[(1,1,2.2),(2.001,.45*br,3.4),(3.01,.22*br,5),(5.43,.12*br,9)])*env(n,.003,.1)*.25
def piano(m,dur=3.):
    n=int(dur*SR);t=np.arange(n)/SR;y=np.zeros(n)
    for h in range(1,12):
        f=f0(m)*h*np.sqrt(1+.0004*h*h)
        if f<9000:y+=np.sin(2*np.pi*f*t+h)*np.exp(-t*(.9+.5*h))/h**1.35
    return (y+filt(noise(n),300,1800)*np.exp(-t*90)*.15)*env(n,.002,.2)*.3
def boom(f1=150,f2=36,dur=2.6,drive=1.6):
    n=int(dur*SR);t=np.arange(n)/SR;f=f2+(f1-f2)*np.exp(-t*16);b=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*1.9)
    return np.tanh((b+filt(noise(n),None,900)*np.exp(-t*22)*.5)*drive)*env(n,.001,.4)*.8
def taiko(g=1.,p=1.):
    n=int(.8*SR);t=np.arange(n)/SR;f=62*p+90*p*np.exp(-t*30);return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*6.5)+filt(noise(n),200,2600)*np.exp(-t*45)*.35)*g*.7
def hat(g=1.):
    n=int(.07*SR);return filt(noise(n),7500)*np.exp(-np.arange(n)/SR*70)*g*.25
def swell(dur,lo,hi,p=2.5):
    n=int(dur*SR);k=np.linspace(0,1,n);x=noise(n);S=5;o=np.zeros(n)
    for j in range(S):
        c=lo*(hi/lo)**(j/(S-1));o+=filt(x,c*.6,c*1.6)*np.clip(1-abs(k*(S-1)-j),0,1)
    return np.stack([o,np.roll(o,331)])*k**p
def whoosh(dur=1.6,c=900,g=1.,dirn=1):
    n=int(dur*SR);t=np.linspace(-1,1,n);x=filt(noise(n),c*.4,c*1.8)*np.exp(-t*t*7);p=(np.clip(t*1.3*dirn,-1,1)+1)*np.pi/4
    return np.stack([x*np.cos(p),x*np.sin(p)])*g*.5
def rev(b,T,pre=.02,cut=6500):
    n=int(T*1.3*SR);t=np.arange(n)/SR;ir=filt(rg.standard_normal((2,n)),180,cut)*10**(-3*t/T);ir/=np.sqrt((ir**2).sum(1,keepdims=True))
    return np.roll(np.stack([fftconvolve(b[c],ir[c])[:b.shape[1]] for c in(0,1)]),int(pre*SR),axis=1)
curve=lambda pts:np.interp(np.arange(N+SR*8)/SR,*zip(*pts))
# ---------------- muzik
C={'Dm':(38,[62,65,69]),'Bb':(34,[62,65,70]),'F':(41,[60,65,69]),'C':(36,[60,64,67]),'Gm':(43,[62,67,70]),'A':(45,[61,64,69]),'D':(38,[62,66,69])}
prog='Dm Dm Bb F C Dm Bb C Dm Dm Bb Gm Dm A Dm Bb F C Dm Bb Gm A Bb C A Dm Bb F C Dm Bb F C D'.split()
mu,dr=Bus(),Bus()
for b,c in enumerate(prog):
    t=b*BAR;r,ch=C[c];e=BAR/4;s16=BAR/16
    low=r if r<40 else r-12
    if b<3:   mu.add(pad([r,r+7]+[x-12 for x in ch],BAR,480+b*160,.9),t,.9)
    elif b<8: mu.add(pad([r]+ch,BAR,1000,.7),t,.75);[mu.add(piano(x),t+k*e/2,.62,(-1)**k*.35) for k,x in enumerate([ch[0],ch[1],ch[2],ch[0]+12,ch[2],ch[1]])]
    elif b<14:
        mu.add(pad([low,r]+[x-12 for x in ch],BAR,650+60*(b-8),.4),t,.85)
        for k in range(8):mu.add(stab([r+12,r+12,r+19,r+12,r+12,r+24,r+19,r+12][k],.2,1100+110*(b-8)),t+k*e/2,.62,-.35 if k%2 else .35)
        dr.add(taiko(.9),t);dr.add(taiko(.55,1.2),t+e*2.5)
    elif b<22:
        q=(b-14)/7;mu.add(pad([r]+ch,BAR,1100+1300*q,.25),t,.7+.15*q)
        for k in range(16):
            m=[0,12,7,12,3 if c in('Dm','Gm') else 4,12,7,12][k%8]+r+12;mu.add(stab(m,.11,1500+2200*q),t+k*s16,(.62 if k%4==0 else .42),.45*np.sin(k*1.7))
        if b%2==0 or b>19:mu.add(brass([r,r+7,ch[0]],BAR*.92,.34+.3*q,1500+1300*q),t)
        for k,g in[(0,1.),(3,.5),(6,.8),(10,.6),(12,.8),(14,.5)]:dr.add(taiko(g*(.75+.35*q),1+.1*(k%4)),t+k*s16,1,.3*np.sin(k))
        if b>=16:[dr.add(hat(.5+.5*(k%4==2)),t+k*s16,.6,.4*(-1)**k) for k in range(16)]
    elif b<25:
        mu.add(pad([r+12]+[x+12 for x in ch],BAR,1900,.4),t,.42);mu.add(choir(ch,BAR),t,.42)
        for k in range(12 if b==24 else 16):mu.add(bell(ch[k%3]+12*(1+(k//3)%2),1.6),t+k*s16,.40,.7*np.sin(k*2.3))
    elif b<27:
        mu.add(pad([r]+ch+[x+12 for x in ch],BAR,5200,.02,1.2,.009,7),t,1.15);mu.add(brass([low,r,r+7,ch[0],ch[1],ch[2]],BAR*.9,.85,3400),t);mu.add(choir([x+12 for x in ch],BAR,.1),t,.8)
        n=int(BAR*SR);mu.add(np.tanh(np.sin(2*np.pi*f0(low-12 if low>36 else low)*np.arange(n)/SR)*1.5)*env(n,.01,.3),t,.36)
        for k in range(16):mu.add(stab(r+24+[0,7,12,7][k%4],.11,4200),t+k*s16,.4,.5*np.sin(k))
        for k,g in[(0,1.2),(4,.7),(6,.8),(8,1.),(11,.6),(12,.9),(14,.8)]:dr.add(taiko(g),t+k*s16,1.1)
    else:
        L=b==33;d=4.6 if L else BAR
        mu.add(pad([r]+ch+[ch[0]+12],d,2300,.35,2.),t,.8);mu.add(choir([x+(0 if L else 12) for x in ch],d),t,.55)
        if not L:
            for k in range(8):mu.add(bell([ch[0],ch[2],ch[1]+12,ch[2],ch[0]+12,ch[2],ch[1]+12,ch[2]][k]+12,1.8,.7),t+k*e/2,.33,.6*(-1)**k)
            [dr.add(taiko(g,.9),t+k*s16,.6) for k,g in[(0,1.),(6,.5),(8,.6)]]
        else:mu.add(brass([26,38,45,50,54,57],1.9,.5,2400),t);[mu.add(piano(x,4.),t+.04*k,.8) for k,x in enumerate([38,50,57,62,66,74])]
for t,g in[(0,.8),(7.5,.7),(20,1.),(35,1.),(45,.55),(55,.8),(62.5,1.5),(67.5,.7),(82.5,1.)]:dr.add(boom(170 if t==62.5 else 130,31 if t==62.5 else 38,4. if t==62.5 else 2.8),t,g)
for t,d,g in[(18.,2.,.20),(32.5,2.5,.26),(52.5,2.5,.26),(59.3,3.05,.5),(65.5,2,.2)]:mu.add(swell(d,300,7000),t,g)
n=int(2.4*SR);dr.add(filt(rg.standard_normal((2,n)),4500)*np.exp(-np.arange(n)/SR*2.2)*.16,62.5)
gate=curve([(0,1),(62.24,1),(62.32,.04),(62.49,.04),(62.5,1),(93,1)])
music=(mu.b*gate*.9+rev(mu.b*gate,2.8)*.42+dr.b+rev(dr.b,1.9)*.22)[:,:N]
# ---------------- SFX
fx=Bus();n0=N
wind=filt(rg.standard_normal((2,n0)),160,750);T=np.arange(n0)/SR;wind*=(.55+.45*np.sin(2*np.pi*.13*T+.5)*np.sin(2*np.pi*.047*T))
fx.add(wind*curve([(0,.55),(6,.5),(8,.22),(19,.16),(22,.05),(34,.04),(37,.12),(50,.5),(55,.42),(58.7,.42),(62,.2),(68,.16),(85,.2),(93,0)])[:n0],0,.22)
for k in range(26):                               # cengkerik
    t=.2+rg.random()*6.6;m=int(.32*SR);q=np.arange(m)/SR;fx.add(np.sin(2*np.pi*(4300+300*rg.random())*q)*np.maximum(0,np.sin(2*np.pi*27*q))**2*env(m,.05,.1),t,.014,rg.random()*1.8-.9)
m=int(6.6*SR);q=np.arange(m)/SR                   # dengung hologram, naik bersama menara
ph=np.cumsum(np.interp(q,[0,2.4,6.6],[55,110,110]))/SR;h=sum(np.sin(2*np.pi*ph*k)/k*(1+.4*np.sin(2*np.pi*(.7*k)*q)) for k in(1,2,3,5,8));fx.add(h*np.interp(q,[0,.3,2.4,6,6.4,6.6],[0,.5,1,1,.7,0]),.25,.075)
m=int(2.5*SR);q=np.arange(m)/SR;fx.add(np.sin(2*np.pi*np.cumsum(np.interp(q,[0,2.4],[180,1500]))/SR)*env(m,.4,.5)*(.6+.4*np.sin(2*np.pi*18*q)),.3,.035)
m=int(.7*SR);q=np.arange(m)/SR;fx.add(np.sin(2*np.pi*np.cumsum(900*np.exp(-q*5)+40)/SR)*np.exp(-q*5)+filt(noise(m),1500)*np.exp(-q*16)*.4,6.35,.22)
for k in range(15):                               # burung
    t=8+rg.random()*10;pn=rg.random()*1.8-.9;b0=2300+rg.random()*1700
    for j in range(rg.integers(2,5)):
        m=int(.09*SR);q=np.arange(m)/SR;fx.add(np.sin(2*np.pi*np.cumsum(b0+700*np.sin(q*50+j)-3000*q)/SR)*np.hanning(m),t+j*.14,.026,pn)
m=int(6.2*SR);q=np.arange(m)/SR;s=(filt(noise(m),1800,5200)*.5+np.sin(2*np.pi*(620+90*q)*q)*.35)*(.55+.45*np.sin(2*np.pi*11*q))*env(m,.3,.8);fx.add(np.stack([s*np.linspace(1,.3,m),s*np.linspace(.3,1,m)]),13.4,.075)
def engine(d,f,g):
    m=int(d*SR);q=np.arange(m)/SR;return filt(np.sign(np.sin(2*np.pi*f*(q+.02*np.sin(q*1.3))))*.5+noise(m)*.5,40,330)*(1+.3*np.sin(2*np.pi*f/3*q))*env(m,.8,1.2)*g
fx.add(engine(10.8,33,.16),20,1,-.4);fx.add(engine(9,41,.11),21,1,.5)
m=int(6*SR);q=np.arange(m)/SR;fx.add(filt(noise(m),500,1900)*(np.sin(2*np.pi*15*q)>0)*env(m,.6,1.),21.5,.045,.25)   # gerudi
fx.add(whoosh(2.6,320,.6),22.4)                    # kamera menembusi tanah
m=int(4.6*SR);fx.add(filt(noise(m),250,1500)*uniform_filter1d(np.abs(noise(m)),900)*env(m,.3,.6),30.4,.10,.2)       # konkrit
def clang(f,d=1.1):
    m=int(d*SR);q=np.arange(m)/SR;return sum(np.sin(2*np.pi*f*r*q)*np.exp(-q*k) for r,k in[(1,5),(2.76,8),(5.4,13),(8.9,20)])*.25
for t in(31.2,32.45,33.7,37.5,41.25,43.1,46.9,49.4,51.25,53.1):fx.add(clang(520+rg.random()*500),t,.075,rg.random()*1.4-.7)
for k in range(32):                                # pam konkrit berdenyut mengikut rentak
    m=int(.4*SR);q=np.arange(m)/SR;fx.add(np.sin(2*np.pi*(58+30*np.exp(-q*20))*q)*np.exp(-q*9)+filt(noise(m),300,1100)*np.exp(-q*14)*.4,35+k*.625,.13)
m=int(19*SR);q=np.arange(m)/SR;fx.add(filt(saw(92,m)+saw(139,m)*.5,200,1300)*(.5+.5*np.sin(2*np.pi*.16*q))*env(m,1,1.5),35.5,.016,-.6)          # motor kren
m=int(5*SR);q=np.arange(m)/SR;fx.add(filt(np.sin(2*np.pi*np.cumsum(760+190*np.sin(2*np.pi*.45*q))/SR),300,1100)*env(m,1.5,2),38,.012,.8)         # siren jauh
for k in range(64):                                # denting kaca
    t=55.1+rg.random()**.8*6.7;fx.add(bell(rg.choice([86,89,93,98,101]),.9,1.7),t,.075*(1.3-.1*(t-55)),rg.random()*1.8-.9)
m=int(3.4*SR);q=np.arange(m)/SR;fx.add(filt(saw(48,m)*.6+noise(m)*.5,60,700)*(1+.4*np.sin(2*np.pi*6*q))*env(m,.3,.2),58.9,.10)                   # jek
for t,p in[(67.6,1),(69.4,-1),(71.3,1),(73.6,-1),(76.,1),(78.1,-1),(80.3,1)]:fx.add(whoosh(1.7,700+rg.random()*900,.5,p),t,.32)
m=int(16*SR);q=np.arange(m)/SR;fx.add(sum(np.sin(2*np.pi*f*q)*(1+np.sin(q*a)) for f,a in[(147,.7),(220,.9),(294,1.1)])*env(m,2,3),68,.010)
sfx=(fx.b+rev(fx.b,1.6)*.25)[:,:N]
# ---------------- VO: klip dipotong pada jeda, diletak mengikut visual
W=json.load(open(H+'/vo/words.json'))
P=[(1,0,6.93,.25,1),(2,0,11.08,8.,1),(3,0,11.08,20.8,1),(4,0,6.45,36.,1),(4,6.45,11.2,43.8,1),(4,11.2,14.85,50.,1),(5,0,6.54,55.1,1.06),(5,6.54,7.9,61.24,1.06),(5,7.9,12.85,62.9,1.06),(6,0,15.7,68.,1)]
vo=np.zeros(N);tl=[]
for k,a,b,t,sp in P:
    raw=subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-t',str(b-a),'-i',f'{H}/vo/vo{k}.mp3','-af',f'highpass=f=75,atempo={sp},aresample={SR}','-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout
    x=np.frombuffer(raw,np.float32).astype(float);act=x[np.abs(x)>.02];x=x*.13/np.sqrt((act**2).mean())
    F=int(.008*SR);x=x.copy();x[:F]*=np.linspace(0,1,F);x[-F:]*=np.linspace(1,0,F);i=int(t*SR);x=x[:N-i];vo[i:i+len(x)]+=x
    tl+=[(w,t+(s-a)/sp,t+(e-a)/sp) for w,s,e in W[k-1] if s>=a-.06 and s<b-.06]
e=np.sqrt(np.maximum(uniform_filter1d(vo**2,int(.02*SR)),0));g=np.minimum(1,(.17/np.maximum(e,1e-4))**.55);vo*=uniform_filter1d(g,int(.015*SR))*1.35
vo+=filt(vo,3500,9000,1)*.18
act=maximum_filter1d((np.abs(vo)>.02).astype(float),int(.5*SR));duck=uniform_filter1d(act,int(.28*SR))
V=np.stack([vo,vo])+rev(np.stack([vo,vo]),1.1)*.05
music/=np.sqrt((music**2).mean())/.105
def ride(x,tgt,p,w=3.):                            # aras perlahan supaya babak senyap dan kuat seimbang
    r=np.sqrt(np.maximum(uniform_filter1d((x**2).mean(0),int(w*SR)),1e-8));return x*np.clip((tgt/r)**p,.35,4)
music=ride(music,.10,.62);sfx=ride(sfx,.022,.55)
lvl=curve([(0,.95),(7,.85),(20,.8),(35,.9),(55,.85),(62.4,1.),(62.5,1.5),(67,1.15),(69,.9),(82,1.),(93,1)])[:N]
fade=curve([(0,0),(.03,1),(83.9,1),(85,0),(93,0)])[:N]
stems={'musik':music*lvl*1.35*(1-.64*duck)*fade,'sfx':sfx*(1-.40*duck)*1.5*fade,'vo':V*fade}
mix=sum(stems.values());mix=filt(mix,24)

wv=lambda x:subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128','-f','null','-'],input=x.T.astype(np.float32).tobytes(),capture_output=True).stderr.decode()
L=float(wv(mix).split('I:')[-1].split('LUFS')[0]);mix*=10**((-14.2-L)/20);print('LUFS sebelum gandaan',L)
pk=maximum_filter1d(np.abs(mix).max(0),int(.004*SR));gr=np.minimum(1,.80/np.maximum(pk,1e-6));mix*=uniform_filter1d(gr,int(.003*SR))
def wav(p,x):subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_s24le',p],input=x.T.astype(np.float32).tobytes(),check=True)
wav(H+'/mix.wav',mix)
db=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9)
print('babak  '+'  '.join(stems));[print(i+1,[round(db(s[:,int(a*SR):int(b*SR)]),1) for s in stems.values()]) for i,(a,b) in enumerate(zip([0,7.5,20,35,55,62.5,67.5],[7.5,20,35,55,62.5,67.5,85]))]
# ---------------- sari kata: teks skrip asal, masa daripada perkataan
S=json.load(open(H+'/vo/subs_text.json'));out=[];i=0
for s,nw in S:
    ws=tl[i:i+nw];i+=nw;z=ws[-1][2]+.25;z=next((c-.01 for c in (7.5,20,35,55,67.5) if ws[0][1]<c-1<c<z),z);out.append([round(ws[0][1]-.05,2),round(z,2),s]);print(out[-1],'<-',ws[0][0],ws[-1][0])
assert i==len(tl),(i,len(tl))
for a,b in zip(out,out[1:]):a[1]=min(a[1],round(b[0]-.02,2))
json.dump(out,open(H+'/subs.json','w'),ensure_ascii=False,indent=0)
