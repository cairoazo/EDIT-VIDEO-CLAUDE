import numpy as np,soundfile as sf,parselmouth,json,os
from scipy.signal import butter,sosfiltfilt,resample_poly
SR=48000; N=30*SR; vo=np.zeros(N)
def put(f,a,b,at,g=1):
    x,sr=sf.read(f'vo/{f}.wav'); x=resample_poly(x,2,1) if sr==24000 else x; x=x[int(a*SR):int(b*SR)].copy()
    fa=int(.012*SR); x[:fa]*=np.linspace(0,1,fa); x[-3*fa:]*=np.linspace(1,0,3*fa)
    e=np.sqrt(np.mean(x[np.abs(x)>.03]**2)) if (np.abs(x)>.03).any() else 1; x*=.17/e*g; i=int(at*SR); x=x[:N-i]; vo[i:i+len(x)]+=x
put('s1_2',0,3.15,2.05)
put('s2_2',0,2.70,5.35); put('s2_2',2.70,3.44,8.22,1.15)
put('s3c_2',.76,1.80,10.30,1.05); put('s3c_2',1.86,2.58,11.88,1.05); put('s3c_2',2.70,3.35,13.35,1.05); put('s3b_1',1.20,2.40,14.75,1.15)
put('s4_2',0,1.22,20.0,.85); put('s4_2',1.26,2.62,21.62,.85)
put('s5_2',0,1.22,24.65,.92); put('s5_2',1.30,2.95,26.05,.95)
if os.environ.get('HA'): f,a,b=os.environ['HA'].split(','); put(f,float(a),float(b),28.72,.9)
sos=butter(2,90,'hp',fs=SR,output='sos'); vo=sosfiltfilt(sos,vo); vo=np.tanh(vo*1.5)/1.5; sf.write('vo.wav',vo,SR)
F=720; op=np.zeros(F); wd=np.full(F,.5); snd=parselmouth.Sound(vo,SR); fm=snd.to_formant_burg(time_step=.01,maximum_formant=7000,window_length=.03)
h=SR//24; env=np.array([np.sqrt(np.mean(vo[max(0,int((f-.3)*h)):int((f+1.1)*h)]**2)) for f in range(F)])
for f in range(F):
    t=(f+.4)/24
    if env[f]>.012:
        f1=np.nanmedian([fm.get_value_at_time(1,t+d) for d in(-.015,0,.015)]); f2=np.nanmedian([fm.get_value_at_time(2,t+d) for d in(-.015,0,.015)])
        f1=700 if np.isnan(f1) else f1; f2=1800 if np.isnan(f2) else f2
        op[f]=np.clip((env[f]/.17)**.7,0,1.1)*np.clip(.45+(f1-400)/900,.35,1); wd[f]=np.clip((f2-1000)/1900,0,1)
k=np.array([.18,.64,.18]); op=np.convolve(op,k,'same'); wd=np.convolve(wd,[.25,.5,.25],'same'); op[op<.05]=0
np.savez('lip.npz',open=op,wide=wd)
json.dump(dict(cards=[6.18,6.80,7.42],dapur=15.95,s3=[[10,'pay','elektrik'],[10.9,'face',1],[11.6,'pay','air'],[12.5,'face',-1],[13.1,'pay','internet'],[13.95,'face',1],[14.62,'wide',0]]),open('timing.json','w'))
print(np.round(op[48:120],2))
