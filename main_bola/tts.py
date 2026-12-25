import torch,sys,time,soundfile as sf
torch.set_num_threads(4)
_l=torch.load;torch.load=lambda *a,**k:_l(*a,**{**k,'map_location':'cpu'})
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as M
m=M.from_pretrained(torch.device('cpu'))
L=[('2.1c','budak','Maaf, emak.',.5),('2.1d','budak','Maaf, kakak.',.5),('2.1e','budak','Maaf mak, maaf kak.',.5),('1.2a','mak','Eh, awak semua!',.8),('1.2b','mak','Dah pukul berapa ni? Kerja rumah dah buat belum?',.7),
('1.3a','kakak','Kakak dah pesan tadi! Tolong kemas halaman, buang sampah, lepas tu baru boleh main!',.7),
('1.3b','kakak','Sekarang ni, cepat masuk rumah!',.8),
('2.1a','budak','Maaf, mak. Maaf, kak.',.4),('2.1b','budak','Kami leka main bola.',.4),
('2.2a','mak','Main bola tu bagus, badan sihat, semangat pun kuat.',.5),
('2.2b','mak','Tapi, jangan sampai lupa tanggungjawab.',.6),
('2.2c','mak','Pelajaran, kerja rumah, dan tolong keluarga tetap utama!',.6),
('2.3a','kakak','Kita kena pandai urus masa.',.5),('2.3b','kakak','Main, boleh. Tapi janji, tanggungjawab dah selesai dulu. Setuju?',.5),
('3.1a','budak','Setuju, mak!',.8),('3.1b','budak','Kami janji, lepas ni kami siap dulu kerja rumah, tolong mak dan kakak, baru main bola.',.6),
('3.2a','mak','Bagus. Itulah anak-anak yang bertanggungjawab.',.5),
('3.3a','narr','Bermain itu menyeronokkan, tapi tanggungjawab itu lebih utama.',.5)]
seed=int(sys.argv[1]);only=sys.argv[2].split(',') if len(sys.argv)>2 else None
for k,v,t,e in L:
    if only and k not in only: continue
    torch.manual_seed(seed);s=time.time()
    w=m.generate(t,language_id='ms',audio_prompt_path=f'ref_{v}.wav',exaggeration=e,cfg_weight=.5)
    sf.write(f'tts/{k}_{seed}.wav',w[0].numpy(),m.sr);print(k,round(w.shape[1]/m.sr,2),round(time.time()-s),flush=True)
