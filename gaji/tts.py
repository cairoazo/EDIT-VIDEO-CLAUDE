import torch,sys,soundfile as sf,numpy as np,os
import parselmouth
from parselmouth.praat import call
torch.set_num_threads(3)
_l=torch.load
torch.load=lambda *a,**k:_l(*a,**{**k,'map_location':'cpu'})
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
m=ChatterboxMultilingualTTS.from_pretrained(device=torch.device('cpu'))
def gen(name,text,ex,cfg,temp,ref=None,seeds=(1,2)):
    for s in seeds:
        torch.manual_seed(s)
        w=m.generate(text,language_id='ms',exaggeration=ex,cfg_weight=cfg,temperature=temp,audio_prompt_path=ref)
        sf.write(f'vo/{name}_{s}.wav',w.squeeze(0).numpy(),m.sr); print(name,s,w.shape[-1]/m.sr,flush=True)
if not os.path.exists('vo/child_ref.wav'):
    gen('ref','Hai semua! Nama saya Adik. Hari ini saya sangat gembira sebab saya dapat hadiah baru. Jom kita main sama-sama di taman!',0.6,0.5,0.8,None,(1,))
    snd=parselmouth.Sound('vo/ref_1.wav')
    call(snd,"Change gender",100,500,1.22,310,1.25,1.0).save('vo/child_ref.wav','WAV')
R='vo/child_ref.wav'
gen('s1','Yesss! Gaji masuk! Akhirnya! Boleh shopping!',0.9,0.4,0.8,R)
gen('s2','Eh? Rumah? Kereta? Loan? Alamak!',0.9,0.4,0.8,R)
gen('s3','Bil elektrik! Bil air! Internet! Semua nak duit!',0.9,0.4,0.8,R)
gen('s4','Baru lima minit... kenapa dah miskin balik?',0.6,0.4,0.7,R)
gen('s5','Tak apalah... kita tunggu gaji bulan depan!',0.6,0.4,0.8,R)
