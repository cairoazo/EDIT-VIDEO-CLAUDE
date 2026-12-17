"""Placeholder ambient pad (A minor: Am F C G), synthesized — replace with the real song."""
import numpy as np, wave, sys
SR=44100; T=float(sys.argv[1]); n=int(SR*T); t=np.arange(n)/SR
f=lambda m:440*2**((m-69)/12)
prog=[[45,57,60,64],[41,53,57,60],[48,55,60,64],[43,55,59,62]]  # Am F C G
bar=8.0; out=np.zeros(n)
for k in range(int(T/bar)+1):
    s=int(k*bar*SR); e=min(n,int((k+1)*bar*SR+2*SR))
    if s>=n: break
    tt=np.arange(e-s)/SR; env=np.minimum(tt/2.5,1)*np.clip((bar+2-tt)/2.5,0,1)
    for i,m in enumerate(prog[k%4]):
        for det in (-0.12,0.12):
            fr=f(m)*2**(det/12/8)
            out[s:e]+=env*(np.sin(2*np.pi*fr*tt)+.3*np.sin(4*np.pi*fr*tt)+.1*np.sin(6*np.pi*fr*tt))*(.5 if i==0 else .28)
    # soft bell melody note on each bar
    mel=[76,72,72,74][k%4]; bt=tt[:int(4*SR)]
    out[s:s+len(bt)]+=.18*np.sin(2*np.pi*f(mel)*bt)*np.exp(-bt*1.2)*np.minimum(bt/0.02,1)
# simple reverb: multi-tap feedback delays
y=out.copy()
for d,g in ((0.137,.35),(0.211,.3),(0.317,.25),(0.493,.2)):
    D=int(d*SR); y[D:]+=g*out[:-D]
y*=np.minimum(t/4,1)*np.clip((T-t)/4,0,1)
y=y/np.abs(y).max()*0.5
w=wave.open(sys.argv[2],'w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((y*32767).astype(np.int16).tobytes()); w.close()
