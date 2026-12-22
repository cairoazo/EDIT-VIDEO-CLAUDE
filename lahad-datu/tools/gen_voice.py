"""Narasi Bahasa Melayu (Chatterbox Multilingual, suara terbina). guna: gen_voice.py OUT seed[,seed] [id ...]"""
import sys, json, os, time, torch, torchaudio
_l = torch.load; torch.load = lambda *a, **k: _l(*a, **{**k, "map_location": "cpu"})
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
out, seeds, only = sys.argv[1], [int(x) for x in sys.argv[2].split(",")], sys.argv[3:]
m = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
for l in json.load(open(os.path.join(os.path.dirname(__file__), "script.json"))):
    if only and l["id"] not in only: continue
    for s in seeds:
        t = time.time(); torch.manual_seed(s)
        w = m.generate(l["t"], language_id="ms", exaggeration=0.45, cfg_weight=0.5, temperature=0.7)
        torchaudio.save(f"{out}/{l['id']}_{s}.wav", w, m.sr); print(l["id"], s, round(w.shape[-1] / m.sr, 1), "s audio", round(time.time() - t), flush=True)
