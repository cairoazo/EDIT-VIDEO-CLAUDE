"""Mix music + SFX onto the silent keynote render. usage: python3 tools/keynote_mix.py silent.mp4 out.mp4"""
import subprocess, sys
def pio(t): return 4*t**3 if t < .5 else 1-(-2*t+2)**3/2
ticks = []  # slot reel: 8 steps over 27.0..28.9, power3.inOut
for k in range(1, 9):
    lo, hi = 0, 1
    for _ in range(40):
        m = (lo+hi)/2
        lo, hi = (m, hi) if pio(m) < (k-.5)/8 else (lo, m)
    ticks.append(27.0+1.9*lo)
S = 'snovax-keynote/assets/sfx/'
ev = [('boom', .95, .55), ('whoosh', 3.3, .8), ('boom', 4.12, .35), ('whoosh', 5.2, .45), ('whoosh', 9.55, .6),
      ('pop', 10.4, .9), ('pop', 11.55, .9), ('pop', 12.7, .9), ('whoosh', 14.55, .6),
      ('whoosh', 15.55, .35), ('whoosh', 16.85, .35), ('whoosh', 18.15, .35), ('whoosh', 19.45, .35),
      ('click', 21.2, .9), ('click', 22.4, .9), ('click', 23.6, .9), ('click', 24.8, .9), ('boom', 23.6, .25),
      *[('click', t, .6) for t in ticks], ('ding', 28.9, .6), ('whoosh', 30.5, .5), ('ding', 32.6, .55)]
args = ['ffmpeg', '-y', '-loglevel', 'error', '-i', sys.argv[1], '-i', S+'music.wav']
fc = ['[1:a]atrim=0:36,asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=33.8:d=2.2,volume=0.8[m]']
for i, (n, t, v) in enumerate(ev):
    args += ['-i', S+n+'.wav']; ms = int(t*1000)
    fc.append(f'[{i+2}:a]adelay={ms}|{ms},volume={v}[s{i}]')
fc.append('[m]'+''.join(f'[s{i}]' for i in range(len(ev)))+f'amix=inputs={len(ev)+1}:normalize=0:dropout_transition=0,alimiter=limit=0.95,aresample=48000[a]')
args += ['-filter_complex', ';'.join(fc), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', '36', '-movflags', '+faststart', sys.argv[2]]
subprocess.run(args, check=True)
