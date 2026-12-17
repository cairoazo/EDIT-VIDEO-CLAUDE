import json, sys
import os; S=os.environ['WORK']  # folder with tr/video.json and hf/proj
d=json.load(open(f'{S}/tr/video.json'))
W=[(w['word'].strip(),w['start'],w['end']) for s in d['segments'] for w in s['words']]
SRC_END=46.646
POST,PRE=0.12,0.10
DRAMA={6.42,7.32}   # keep a longer beat after "Free ke?" and "Tak semua."
def tighten(a,b):
    """split source range [a,b] at long gaps between words"""
    out=[]; cur=a
    for (w1,s1,e1),(w2,s2,e2) in zip(W,W[1:]):
        if not (a<=e1 and s2<=b): continue
        g=s2-e1
        if g>0.36:
            keep_post = 0.16 if round(e1,2) in DRAMA else POST
            keep_pre  = 0.12 if round(e1,2) in DRAMA else PRE
            out.append((cur,e1+keep_post)); cur=s2-keep_pre
    out.append((cur,b)); return out
segs=[]
segs+=[('hook',30.24-PRE,32.42+0.14)]
segs+=[('main',x,y) for x,y in tighten(0.0,29.82+0.14)]
segs+=[('main',32.86-PRE,34.02+0.14)]
segs+=[('main',x,y) for x,y in tighten(34.50-PRE,43.55)]   # keep CTA, trim long brand card
segs+=[('end',43.55,45.35)]
t=0; clips=[]
for i,(k,a,b) in enumerate(segs):
    clips.append(dict(i=i,kind=k,src=round(a,3),dur=round(b-a,3),out=round(t,3))); t+=b-a
TOTAL=round(t,3)
def m(src):
    for c in clips:
        if c['src']-1e-3<=src<=c['src']+c['dur']+1e-3: return round(c['out']+src-c['src'],3)
    raise ValueError(src)
def word(txt,near):
    c=[w for w in W if w[0].lower().strip(',.?')==txt.lower() and abs(w[1]-near)<1.5]
    return m(c[0][1])
json.dump(dict(clips=clips,total=TOTAL),open(f'{S}/tools/edl.json','w'),indent=1)
for c in clips: print(c)
print('TOTAL',TOTAL,'(orig',SRC_END,')')

# ---------- overlay events (output times) ----------
H=clips[0]['dur']                      # hook length
E=dict(
 sekarang=m(0.0), free=word('Free',6.0), tunggu=word('Tunggu',7.7), nama=word('Nama',8.8),
 n94=word('94',10.7), mula=m(16.28), lepas=word('Lepas',20.46), contoh=word('Contoh',21.76),
 director=word('Skill',24.36), rancang=word('Rancang',26.0), bina=word('bina',27.22),
 driver=word('driver',28.4), sendiri=m(32.86), memang=word('memang',35.6),
 tapi=word('Tapi',36.72), d20=m(38.86), comment=m(40.34), endc=clips[-1]['out'])
print(E)
sfx=[('boom',0.0,0.9),('whoosh',E['sekarang']-0.22,0.6),('pop',E['free'],0.7),('click',E['tunggu'],0.6),
     ('whoosh',E['nama']-0.2,0.5),('pop',E['n94'],0.6),('whoosh',E['mula']-0.2,0.45),('whoosh',E['lepas']-0.2,0.45),
     ('whoosh',E['director']-0.2,0.45),('click',E['rancang'],0.55),('click',E['bina'],0.55),('click',E['driver'],0.55),
     ('ding',E['sendiri']+0.25,0.5),('ding',E['memang']+0.3,0.4),('boom',E['d20'],0.8),('pop',E['comment'],0.7),
     ('whoosh',E['endc']-0.2,0.5)]
# alternating punch-in per cut hides jump cuts
vid=[]
for c in clips:
    sc = 1.0 if c['i']%2==0 else 1.045
    if c['kind']=='end': sc=1.0
    vid.append(f'''        <video id="vid{c['i']}" class="clip vid" src="assets/source.mp4" data-start="{c['out']}" data-duration="{c['dur']}" data-media-start="{c['src']}" data-has-audio="true" data-track-index="1" data-layout-allow-overflow style="--s:{sc}"></video>''')
D=dict(boom=0.6,whoosh=0.45,pop=0.12,click=0.05,ding=0.8)
aud=[f'      <audio id="sfx{i}" src="assets/sfx/{n}.wav" data-start="{max(0,round(t,3))}" data-duration="{D[n]}" data-volume="{v}" data-track-index="{5+i%3}"></audio>' for i,(n,t,v) in enumerate(sfx)]
html=f'''<!doctype html>
<html lang="ms" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="assets/gsap.min.js"></script>
    <style>
      @font-face {{ font-family: "Montserrat"; font-weight: 800; src: url(assets/fonts/montserrat-latin-800-normal.woff2) format("woff2"); }}
      @font-face {{ font-family: "Montserrat"; font-weight: 900; src: url(assets/fonts/montserrat-latin-900-normal.woff2) format("woff2"); }}
      :root {{ --ground:#0d0720; --ink:#fff; --hot:#ff6a1a; --red:#ff3b47; --green:#20d27a; --font-display:"Montserrat",sans-serif; }}
      * {{ margin:0; padding:0; box-sizing:border-box; }}
      html, body {{ width:1080px; height:1920px; overflow:hidden; background:var(--ground); }}
      #root {{ position:relative; width:1080px; height:1920px; overflow:hidden; font-family:var(--font-display); }}
      .vwrap {{ position:absolute; inset:0; overflow:hidden; }}
      .vid {{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; transform:scale(var(--s)); }}
      #punch {{ position:absolute; inset:0; }}
      .tag {{ position:absolute; left:50%; top:1150px; transform:translateX(-50%); display:flex; gap:18px; align-items:center;
              padding:22px 38px; border-radius:22px; white-space:nowrap; color:#fff; font-weight:900; font-size:54px; letter-spacing:-0.01em;
              box-shadow:0 18px 50px rgba(0,0,0,.55); z-index:20; }}
      .tag small {{ font-size:30px; font-weight:800; padding:8px 16px; border-radius:12px; background:rgba(0,0,0,.45); letter-spacing:.06em; }}
      #tagDulu {{ background:var(--red); }}
      #tagNow  {{ background:var(--green); color:#062b17; }}
      #tagNow small {{ background:rgba(255,255,255,.45); }}
      #tagWait {{ top:1150px; background:#fff; color:#1a0f33; font-size:40px; padding:18px 30px; }}
      #tagWait small {{ background:var(--hot); color:#fff; }}
      #flash {{ position:absolute; inset:0; background:#fff; opacity:0; z-index:30; pointer-events:none; }}
      #redflash {{ position:absolute; inset:0; box-shadow:inset 0 0 0 18px var(--red), inset 0 0 160px rgba(255,59,71,.65); opacity:0; z-index:29; }}
      #ring {{ position:absolute; left:118px; top:842px; width:842px; height:96px; border:6px solid var(--hot); border-radius:20px; opacity:0; z-index:25; }}
      #arrow {{ position:absolute; left:700px; top:700px; font-size:120px; color:var(--hot); font-weight:900; opacity:0; z-index:25; text-shadow:0 10px 30px rgba(0,0,0,.6); }}
      #bar {{ position:absolute; left:0; top:0; height:10px; width:1080px; background:linear-gradient(90deg,var(--hot),#ffb36b); transform-origin:0 50%; transform:scaleX(0); z-index:40; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1080" data-height="1920">
      <div id="punch">
{chr(10).join(vid)}
      </div>
      <div id="tagDulu" class="tag clip" data-start="0" data-duration="{H}" data-track-index="2"><small>DULU</small>KENA UPAH ORANG</div>
      <div id="tagNow" class="tag clip" data-start="{H}" data-duration="2.2" data-track-index="2"><small>SEKARANG</small>CLAUDE BUAT</div>
      <div id="tagWait" class="tag clip" data-start="{E['tunggu']}" data-duration="1.9" data-track-index="2"><small>HARGA</small>jawapan di hujung video</div>
      <div id="ring" class="clip" data-start="{E['comment']}" data-duration="{round(E['endc']-E['comment'],3)}" data-track-index="3"></div>
      <div id="arrow" class="clip" data-start="{E['comment']}" data-duration="{round(E['endc']-E['comment'],3)}" data-track-index="3">&#8595;</div>
      <div id="redflash" class="clip" data-layout-allow-occlusion data-start="{E['d20']}" data-duration="0.9" data-track-index="3"></div>
      <div id="flash" class="clip" data-layout-allow-occlusion data-start="0" data-duration="{TOTAL}" data-track-index="4"></div>
      <div id="bar" class="clip" data-start="0" data-duration="{E['endc']}" data-track-index="4"></div>
{chr(10).join(aud)}
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      const tl = gsap.timeline({{ paused: true }});
      const E = {json.dumps(E)}, H = {H};
      // hook: slam-in zoom + DULU tag
      tl.fromTo("#punch", {{ scale: 1.18 }}, {{ scale: 1, duration: 0.45, ease: "power3.out" }}, 0);
      tl.fromTo("#tagDulu", {{ y: 80, opacity: 0, scale: 0.7 }}, {{ y: 0, opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.2)" }}, 0.15);
      tl.to("#tagDulu", {{ rotation: -3, duration: 0.08, yoyo: true, repeat: 3, ease: "none" }}, 0.6);
      // cut to "Sekarang": white flash + green tag
      tl.fromTo("#flash", {{ opacity: 0.85 }}, {{ opacity: 0, duration: 0.25, ease: "power2.out", immediateRender: false }}, H);
      tl.fromTo("#tagNow", {{ y: 80, opacity: 0, scale: 0.7 }}, {{ y: 0, opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.2)" }}, H + 0.05);
      tl.to("#tagNow", {{ opacity: 0, y: 40, duration: 0.2 }}, H + 1.95);
      // punch zooms on key words
      const punch = (t, s = 1.07) => {{
        tl.fromTo("#punch", {{ scale: s }}, {{ scale: 1, duration: 0.4, ease: "power3.out", immediateRender: false }}, t);
      }};
      [E.free, E.nama, E.n94, E.sendiri, E.d20].forEach((t) => punch(t));
      // "Free ke?" shake
      tl.to("#punch", {{ x: 14, duration: 0.04, yoyo: true, repeat: 5, ease: "none" }}, E.free + 0.05);
      tl.set("#punch", {{ x: 0 }}, E.free + 0.3);
      tl.fromTo("#tagWait", {{ y: 60, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.25, ease: "back.out(2)" }}, E.tunggu);
      tl.to("#tagWait", {{ opacity: 0, duration: 0.2 }}, E.tunggu + 1.7);
      // $20 reveal: red edge flash + shake
      tl.fromTo("#redflash", {{ opacity: 1 }}, {{ opacity: 0, duration: 0.8, ease: "power2.in", immediateRender: false }}, E.d20);
      tl.to("#punch", {{ x: -16, duration: 0.04, yoyo: true, repeat: 7, ease: "none" }}, E.d20 + 0.02);
      tl.set("#punch", {{ x: 0 }}, E.d20 + 0.4);
      // CTA: ring pulse + bouncing arrow on the comment box
      tl.fromTo("#ring", {{ opacity: 0, scale: 1.3 }}, {{ opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }}, E.comment + 0.1);
      tl.to("#ring", {{ scale: 1.05, duration: 0.35, yoyo: true, repeat: 5, ease: "sine.inOut" }}, E.comment + 0.4);
      tl.fromTo("#arrow", {{ opacity: 0, y: -60 }}, {{ opacity: 1, y: 0, duration: 0.3, ease: "back.out(2)" }}, E.comment + 0.2);
      tl.to("#arrow", {{ y: 30, duration: 0.3, yoyo: true, repeat: 7, ease: "sine.inOut" }}, E.comment + 0.5);
      // end card: flash in
      tl.fromTo("#flash", {{ opacity: 0.6 }}, {{ opacity: 0, duration: 0.3, immediateRender: false }}, E.endc);
      // retention progress bar
      tl.fromTo("#bar", {{ scaleX: 0 }}, {{ scaleX: 1, duration: E.endc, ease: "none" }}, 0);
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
'''
open(f'{S}/hf/proj/index.html','w').write(html)
