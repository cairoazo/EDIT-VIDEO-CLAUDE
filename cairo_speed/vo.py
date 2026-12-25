from kokoro_onnx import Kokoro; import soundfile as sf
k=Kokoro('dl/kokoro.onnx','dl/voices.bin')
for n,t,s in (('focus','Focus.',.85),('start','Start.',.9),('final','Cairo. Speed.',.8)):
  for v in ('am_onyx','am_fenrir'):
    a,r=k.create(t,voice=v,speed=s,lang='en-us'); sf.write(f'vo_{n}_{v}.wav',a,r); print(n,v,len(a)/r)
