#!/usr/bin/env python3
"""Final sound mix for the 120 s film. usage: mix.py audio_dir out.wav  (numpy, scipy, ffmpeg)"""
import sys,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;D=120.0;N=int(SR*D);A,OUT=sys.argv[1:3];rng=np.random.default_rng(7)
def load(n):
    b=subprocess.run(['ffmpeg','-loglevel','error','-i',f'{A}/{n}.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(b,np.float32).reshape(-1,2).astype(np.float64)
def filt(x,kind,f,o=2):return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x,axis=0)
def rms(x,db):
    e=np.sqrt((x**2).mean(1));g=e>e.max()*.05;return x*10**(db/20)/np.sqrt((x[g]**2).mean())
def fade(x,a,b):
    x=x.copy();a=max(int(a*SR),1);b=max(int(b*SR),1);x[:a]*=np.linspace(0,1,a)[:,None]**1.3;x[-b:]*=np.linspace(1,0,b)[:,None]**1.3;return x
def loop(x,sec,xf=2.):
    n=int(sec*SR);k=int(xf*SR);o=x.copy()
    while len(o)<n:
        r=np.linspace(0,1,k)[:,None];o=np.vstack([o[:-k],o[-k:]*np.sqrt(1-r)+x[:k]*np.sqrt(r),x[k:]])
    return o[:n]
def put(bus,x,t,g=1.):
    i=int(t*SR);n=min(len(x),N-i);bus[i:i+n]+=x[:n]*g
def ir(sec,lp,seed):
    r=np.random.default_rng(seed);n=int(sec*SR);h=r.standard_normal((n,2))*np.exp(-np.arange(n)/SR*6.9/sec)[:,None];h=filt(h,'low',lp);return h/np.sqrt((h**2).sum(0))
def rev(x,sec,lp,wet,seed=1):
    h=ir(sec,lp,seed);w=np.stack([fftconvolve(x[:,c],h[:,c]) for c in(0,1)],1);w[:len(x)]*=1;o=w*wet;o[:len(x)]+=x;return o
def pitch(x,r): # tape-style slowdown
    n=int(len(x)/r);t=np.arange(n)*r;return np.stack([np.interp(t,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
vo,mu,fx,amb=[np.zeros((N,2)) for _ in range(4)]
VT=[1.2,17.4,35.0,49.6,65.4,81.4,94.2,107.0]
for i,t in enumerate(VT):
    x=rms(filt(load(f'vo{i+1}'),'high',65),-19);x=np.tanh(x*1.5)/1.5;x=rev(x,1.1 if i not in(2,4) else 1.8,3800,.07 if i not in(2,4) else .12,i);put(vo,x,t)
m=load('music');put(mu,fade(rms(m,-19),1.2,2.6),0)
# ambiences: (file,start,len,level dB,fade in/out)
for n,t,l,db,a,b in[('amb_day',0,17.6,-33,1.5,.9),('amb_day',16.8,18.2,-33,.8,.6),('amb_night',48.7,17.,-31,.5,.8),('amb_day',80.6,13.4,-32,.8,.8),('amb_night',92.9,14.1,-29,.8,.8),('amb_night',105.6,10.8,-31,.8,.05),
    ('underwater',34.3,15.1,-25,.25,.5),('underwater',64.6,16.6,-25,.5,.5),('boat',22,9,-34,1.5,2),('boat',81.2,6.4,-31,.6,.8),('boat',93.6,10,-31,1,.6)]:
    put(amb,fade(loop(rms(load(n),db),l),a,b),t)
R1,R2,SP=load('roar1'),load('roar2'),load('splash')
# scene 2: something moves far away in the mist
put(fx,fade(rev(filt(rms(pitch(R2,.6)[:int(4.5*SR)],-32),'low',500),3.5,900,.8,11),.8,2.),29.0)
# scene 3: deep passes under the surface
put(fx,fade(rev(filt(rms(pitch(R2,.42)[:int(8*SR)],-24),'low',260),3.,600,.5,12),1.5,2.),40.2)
# scene 4: breach, breathing, roar
put(fx,fade(rms(SP,-15),.01,3.),53.45);put(fx,fade(filt(rms(pitch(SP,.55)[:int(7*SR)],-19),'low',420),.02,3.),53.5)
def breath(l,db,f0,f1):
    n=int(l*SR);e=np.sin(np.pi*np.linspace(0,1,n)**.7)**1.6;x=np.random.default_rng(int(f0)).standard_normal((n,2));a=filt(filt(x,'low',f1),'high',f0);b=filt(x,'low',150)*2.2;tr=1+.35*np.sin(2*np.pi*23*np.arange(n)/SR);return rms((a+b)*(e*tr)[:,None],db)
for t,l,db,a,b in[(57.7,1.5,-23,160,900),(59.3,1.05,-21,220,1400)]:put(fx,rev(breath(l,db,a,b),1.6,2000,.25,13),t)
r=rev(rms(R1,-11.5),3.2,3000,.35,14);put(fx,fade(r,.01,2.),60.35);put(fx,fade(rms(filt(pitch(R1,.62),'low',900),-15),.02,2.)[:int(6*SR)],60.38)
# scene 5: the same voice heard through water
put(fx,fade(rev(filt(rms(pitch(R2,.7),-18),'low',480),3.6,700,.7,15),.6,1.2)[:int(6*SR)],76.6)
# scene 7: hull shudder, then the coil turning over
put(fx,fade(filt(rms(pitch(R2,.38)[:int(6*SR)],-22),'low',180),1.2,1.5),98.6)
put(fx,fade(rms(SP,-24)[:int(5*SR)],.25,2.),103.1);put(fx,fade(filt(rms(pitch(SP,.5)[:int(5*SR)],-24),'low',350),.1,2.),103.1)
def boom(l,f0,f1,db):
    n=int(l*SR);t=np.arange(n)/SR;f=f1+(f0-f1)*np.exp(-t*5);s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.1);return rms(np.stack([s,s],1),db)
put(fx,rev(boom(2.6,95,34,-17),3,500,.4,16),60.3);put(fx,boom(2.4,80,36,-20),53.5);put(fx,rev(boom(3.,72,30,-16),2.6,400,.35,17)[:int(3.4*SR)],116.4)
# scene 8: rising pressure until the cut
n=int(6*SR);e=np.linspace(0,1,n)**2.4;w=filt(filt(rng.standard_normal((n,2)),'low',420),'high',50);put(fx,rms(w,-20)*(e*1.6)[:,None],110.4)
# ducking: narration > effects > music
def env(x,a,b):
    k=int(.02*SR);e=np.sqrt((x**2).mean(1));e=np.array([e[i:i+k].max() for i in range(0,N,k)]);o=np.zeros_like(e);s=0.
    for i,v in enumerate(e):s+=(v-s)*(a if v>s else b);o[i]=s
    return np.interp(np.arange(N),np.arange(len(o))*k,o)
ev=np.clip(env(vo,.35,.035)/.05,0,1);ex=np.clip(env(fx,.4,.05)/.16,0,1)
mu*=(10**((-9.5*ev-3.5*ex)/20))[:,None];amb*=(10**((-4*ev)/20))[:,None];fx*=(10**((-3*ev)/20))[:,None]
cut=np.ones(N);i=int(116.35*SR);cut[i:]=np.clip(1-(np.arange(N-i)/SR)/.25,.32,1);mu*=cut[:,None]
mx=vo*1.05+mu*.9+fx*.9+amb;mx=filt(mx,'high',26)
import tempfile,os
f=tempfile.mktemp('.f32');mx.astype(np.float32).tofile(f)
p=['ffmpeg','-loglevel','info','-y','-f','f32le','-ar',str(SR),'-ac','2','-i',f,'-af']
lim='acompressor=threshold=-16dB:ratio=2:attack=15:release=180:makeup=1.5'
j=subprocess.run(p+[lim+',loudnorm=I=-15:TP=-1.2:LRA=14:print_format=json','-f','null','-'],capture_output=True,text=True).stderr
import json;j=json.loads(j[j.rindex('{'):])
af=lim+f",loudnorm=I=-15:TP=-1.2:LRA=14:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,afade=t=out:st=119.2:d=0.8"
subprocess.run(p+[af,'-ar',str(SR),'-c:a','pcm_s24le',OUT],check=True,capture_output=True);os.remove(f)
print(subprocess.run(['ffmpeg','-i',OUT,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr[-420:])
