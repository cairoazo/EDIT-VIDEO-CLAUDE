import numpy as np,soundfile as sf,json,subprocess,sys
from faster_whisper import WhisperModel
SR=24000;T=json.load(open('takes.json'))
m=WhisperModel('small',compute_type='int8')
from math import pi
def load(k):
    f=f'tts/{k}_{T.get(k,1)}.wav';s,_=m.transcribe(f,language='ms',word_timestamps=True,condition_on_previous_text=False)
    end=max(w.end for g in s for w in g.words);x,_=sf.read(f)
    if k=='2.1c':end=0.90;x=x[:int((0.90+.06)*SR)]
    e=np.convolve(np.abs(x),np.ones(480)/480,'same');th=.06*e.max()
    a=max(0,np.argmax(e>th)-700);b=int(end*SR)+1200
    q=np.where(e[b:b+int(.5*SR)]<th)[0];b=min(len(x),b+(q[0] if len(q) else 0)+1200)
    x=x[a:b];n=700;x[:n]*=np.linspace(0,1,n);x[-n*2:]*=np.linspace(1,0,n*2)
    sf.write('tmp.wav',x,SR);subprocess.run(['ffmpeg','-v','error','-y','-i','tmp.wav','-af','highpass=f=80,atempo=1.08,acompressor=threshold=-20dB:ratio=3:attack=5:release=80','tmp2.wav'],check=True)
    x,_=sf.read('tmp2.wav');act=np.abs(x)>.02;return x/np.sqrt((x[act]**2).mean())*.13
# shot: (id, lead, [(line,gap)], tail)
P=[('1.1',3.4,[],0),('1.2',.25,[('1.2a',.2),('1.2b',0)],.3),('1.3',.2,[('1.3a',.2),('1.3b',0)],.35),
('2.1',.7,[('2.1c',.25),('2.1d',.3),('2.1b',0)],.6),('2.2',.2,[('2.2a',.2),('2.2b',.25),('2.2c',0)],.3),('2.3',.2,[('2.3a',.15),('2.3b',0)],.35),
('3.1',.25,[('3.1a',.2),('3.1b',0)],.35),('3.2',.3,[('3.2a',0)],.5),('3.3',.8,[('3.3a',0)],1.9)]
t=0;shots=[];lines=[];V=[]
for k,l,ls,tail in P:
    s0=t;t+=l
    for n,g in ls:
        x=load(n);V.append((t,x));lines.append((n,t,t+len(x)/SR));t+=len(x)/SR+g
    t=round((t+tail)*25)/25;shots.append((k,s0,t))
N=int(t*SR);vo=np.zeros(N)
for a,x in V:
    i=int(a*SR);vo[i:i+len(x)]+=x[:N-i]
# music: plucked ukulele-ish (Karplus-Strong)
rng=np.random.default_rng(3)
def pluck(f,d,a=1):
    n=int(SR/f);b=rng.uniform(-1,1,n);b=np.convolve(b,np.ones(5)/5,'same');L=int(d*SR);o=np.empty(L)
    for i in range(0,L,n):
        c=o[i:i+n];c[:]=b[:len(c)];b=.4985*(b+np.roll(b,1))
    return a*o*np.exp(-np.arange(L)/SR*2.2)
mu=np.zeros(N+SR*4);hz=lambda m:440*2**((m-69)/12)
def add(t0,x):
    i=int(t0*SR)
    if i<N: mu[i:i+len(x)]+=x[:len(mu)-i]
st={k:(a,b) for k,a,b in shots}
def sect(a,b,ch,bpm,pat,g,oct=0):
    bt=60/bpm;t=a;i=0
    while t<b-.05:
        c=ch[(i//8)%len(ch)];p=pat[i%8]
        if p is not None: add(t,pluck(hz(c[p%len(c)]+12*(p//len(c))+oct),1.4,g))
        if i%8==0: add(t,pluck(hz(c[0]-12),1.8,g*.9))
        t+=bt/2;i+=1
C,G,Am,F,Dm,E=(60,64,67),(55,59,62),(57,60,64),(53,57,60),(50,53,57),(52,56,59)
sect(0,st['1.2'][0],[C,G],132,[3,1,2,3,4,2,1,2],.5)
sect(st['1.2'][0],st['2.1'][0],[Am,E],96,[0,None,2,None,1,None,2,None],.32)
sect(st['2.1'][0],st['2.2'][0],[Am,F],72,[0,1,2,3,2,1,2,1],.32)
sect(st['2.2'][0],st['3.1'][0],[F,C,Dm,G],84,[0,1,2,3,2,1,2,1],.3)
sect(st['3.1'][0],t-1.9,[C,F,Am,G],104,[3,1,2,3,4,2,1,2],.38)
for i,n in enumerate((48,55,60,64,67,72)): add(t-1.9+i*.045,pluck(hz(n),2,.5))
mu=mu[:N]
# sfx: kicks, footsteps, breeze, birds
fx=np.zeros(N+SR)
def ad(t0,x,g=1):
    i=int(t0*SR)
    if 0<=i<N: fx[i:i+len(x)]+=g*x[:len(fx)-i]
u=np.arange(int(.18*SR))/SR;kick=np.sin(2*pi*(90*u+60*(1-np.exp(-u*40))/40*3))*np.exp(-u*28)+rng.normal(0,.25,len(u))*np.exp(-u*160)
for j in range(4): ad(.25+j*1.05/1,kick,.55)
for j in range(13): v=np.arange(int(.06*SR))/SR;ad(.05+j/3.8,np.convolve(rng.normal(0,1,len(v)),np.ones(12)/12,'same')*np.exp(-v*70),.35)
bz=rng.normal(0,1,N+SR);bz=np.convolve(bz,np.ones(30)/30,'same');fx+=bz*.018*(1+.5*np.sin(np.arange(N+SR)/SR*.7))
tb=.6
while tb<t-1:
    f0=rng.uniform(2800,4200)
    for j in range(rng.integers(2,5)):
        v=np.arange(int(.09*SR))/SR;ad(tb+j*.13,np.sin(2*pi*(f0*v+rng.uniform(-3000,5000)*v*v))*np.sin(pi*v/.09)**2,.022)
    tb+=rng.uniform(1.5,3.8)
fx=fx[:N]
e=np.convolve((np.abs(vo)>.01).astype(float),np.ones(int(.35*SR))/int(.35*SR),'same');duck=1-.6*np.clip(e*1.6,0,1)
mix=vo+mu*.30*duck+fx*.8
f=int(.6*SR);mix[-f:]*=np.linspace(1,0,f)
sf.write('mix.wav',mix/np.abs(mix).max()*.9,SR)
# lip envelope per frame
nf=round(t*25);env=np.array([np.sqrt((vo[max(0,int((i-.5)*960)):int((i+.7)*960)]**2).mean()+1e-12) for i in range(nf)])
o=np.clip((env-.018)/.17,0,1)**.7;o=np.convolve(np.pad(o,1),[.18,.64,.18],'valid')
ac=np.convolve(np.pad(o,8,mode='edge'),np.ones(17)/17,'valid')
json.dump(dict(shots=shots,lines=lines,o=o.tolist(),act=ac.tolist(),nf=nf),open('tl.json','w'));print(t,shots);print([(a,round(c-b,1)) for a,b,c in lines])
