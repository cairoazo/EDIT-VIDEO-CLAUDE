#!/usr/bin/env python3
"""assemble.py <chunks> <titles> <mix.wav> <outdir> [segment...]
Each segment = chunks + title plates + fades -> HEVC; then stream-copy concat + audio. Finished segments are kept.
Portrait 1080x1920: set WIDE=<16:9 chunks>; <chunks> holds the portrait renders, all other shots are reframed from the 4K ones."""
import subprocess as sp,sys,os,glob
R,T,MIX,O=map(os.path.abspath,sys.argv[1:5]);only=sys.argv[5:]
CRF=os.environ.get('CRF','20');MAX=os.environ.get('MAXRATE','9M')
DUR=dict(zip('1a 1b 2a 2b 3a 3b 4a 4b 5a 5b 6a 6b 6c 7a 7b 8a'.split(),[7,6,8,5,7.5,6,6.5,8,5.5,5.5,6,4.5,5.5,6.5,6.5,7.5]))
SEG=[];t=0
for k,d in DUR.items(): SEG.append((k,[k],t,d));t+=d
SEG.append(('8bc',['8b','8c'],t,117-t))
# plate, in, out
P=[('l1',2.4,6.6),('main',7.6,11.9),('l2',15,20),('l3',28,32.5),('l4',46.6,51),('l6',65.5,70),('l7',87.8,92.5),('l8',95,100.5),('end',107.6,115.4),
   ('k1',2.4,7),('k1',13.2,64.9),('k2',65.3,101.2)]
WIDE=os.environ.get('WIDE');V=bool(WIDE);NAME='ATLANTIS_9x16.mp4' if V else 'ATLANTIS_4K.mp4'
# frame centre (0..1 of the wide picture) over the shot, following the subject
PAN={'1b':[(0,.51),(1,.54)],'2b':[(0,.31),(.36,.29),(.8,.80),(1,.82)],'3a':[(0,.42),(.45,.44),(1,.60)],'3b':[(0,.47),(.5,.45),(1,.42)],'4a':[(0,.525),(.5,.51),(1,.5)],
     '4b':[(0,.46),(.12,.46),(.42,.64),(.68,.51),(1,.5)],'5b':[(0,.40),(1,.36)],'6c':[(0,.5),(1,.5)],'7a':[(0,.5),(1,.54)],'7b':[(0,.19),(.08,.19),(.6,.46),(1,.5)],'8b':[(0,.62),(.6,.55),(1,.45)]}
def pan(s):
    K=PAN[s];d={**DUR,'8b':4.6}[s];e=str(K[-1][1])
    for (a,x),(b,y) in reversed(list(zip(K,K[1:]))): e=f"if(lt(t,{b*d}),{x}+({y-x})*(3-2*((t-{a*d})/{(b-a)*d}))*pow((t-{a*d})/{(b-a)*d},2),{e})"
    return f",format=yuv444p,crop=1215:2160:'clip(iw*({e})-607.5,0,iw-1215)':0:exact=1,scale=1080:1920:flags=lanczos"
src=lambda s:WIDE if V and s in PAN else R
fr=lambda s:pan(s) if V and s in PAN else ''
os.makedirs(O,exist_ok=True)
def lst(s):
    f=f'{O}/{s}.txt';c=[x for x in sorted(glob.glob(f'{src(s)}/{s}_*.mkv')) if '.part.' not in x]
    open(f,'w').write(''.join(f"file '{x}'\n" for x in c));return f
for name,shots,t0,d in SEG:
    out=f'{O}/{name}.mp4'
    if (only and name not in only) or os.path.exists(out): continue
    need={s:-(-round({**DUR,'8b':4.6,'8c':11.5}[s]*24)//60) for s in shots}
    if any(len([x for x in glob.glob(f'{src(s)}/{s}_*.mkv') if '.part.' not in x])<k for s,k in need.items()): print('skip (still rendering)',name,flush=True);continue
    n=round(d*24);inp=[];fg=[]
    for s in shots: inp+=['-f','concat','-safe','0','-i',lst(s)]
    if len(shots)==2: fg.append(f'[0]settb=1/24,setpts=N,fps=24{fr(shots[0])},format=yuv444p[a];[1]settb=1/24,setpts=N,fps=24,format=yuv444p[b];[a][b]xfade=transition=fade:duration=0.6:offset=4[v]')
    else: fg.append(f'[0]settb=1/24,setpts=N,fps=24{fr(shots[0])}[v]')
    cur='v';i=len(shots)
    for p,a,b in P:
        if b<=t0 or a>=t0+d: continue
        inp+=['-i',f'{T}/{p}.png']
        a-=t0;b-=t0;f=1.1 if p=='end' else .7;e=1.4 if p=='end' else .6
        # a plate that runs across a cut is only faded at its real ends
        x=(f'fade=in:st={a}:d={f}:alpha=1,' if a>=0 else '')+(f'fade=out:st={b-e}:d={e}:alpha=1,' if b<=d else '')
        fg.append(f"[{i}]format=yuva444p,loop=loop=-1:size=1,setpts=N/24/TB,trim=duration={d},fps=24,{x}null[p{i}];[{cur}][p{i}]overlay=enable='between(t,{max(a,0)},{min(b,d)})':format=yuv444[c{i}]");cur=f'c{i}';i+=1
    fx=[]
    if name=='1a': fx.append('fade=in:st=0:d=1.6')
    if name=='6c': fx.append('fade=out:st=5.0:d=0.5')
    if name=='7a': fx.append('fade=in:st=0:d=0.9')
    if name=='8bc': fx.append(f'fade=out:st={115.3-t0}:d=1.5')
    fg.append(f"[{cur}]{','.join(fx+['format=yuv420p' if V else 'format=yuv420p10le'])}[o]")
    sp.run(['nice','-n','5','ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fg),'-map','[o]','-frames:v',str(n),'-fps_mode','passthrough',*(['-c:v','libx264','-preset',os.environ.get('PRESET','medium'),'-crf',CRF,'-maxrate',MAX,'-bufsize',str(int(MAX[:-1])*2)+'M','-g','48'] if V else ['-c:v','libx265','-preset',os.environ.get('PRESET','medium'),'-crf',CRF,
      '-x265-params',f'log-level=error:keyint=48:open-gop=0:repeat-headers=1:aq-mode=3:vbv-maxrate={int(MAX[:-1])*1000}:vbv-bufsize={int(MAX[:-1])*2000}:colorprim=bt709:transfer=bt709:colormatrix=bt709']),
      '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-tag:v','avc1' if V else 'hvc1',out+'.tmp.mp4'],check=True)
    # guard: right length, and no held frames (grain changes every frame, so true repeats never occur outside black)
    m=[l.split(',')[-1] for l in sp.run(['ffmpeg','-v','error','-i',out+'.tmp.mp4','-vf','scale=960:-2:flags=neighbor','-f','framemd5','-'],capture_output=True,text=True,check=True).stdout.splitlines() if l[0]=='0']
    held=sum(a==b for a,b in zip(m,m[1:]));print(name,len(m),'frames, held',held,flush=True)
    assert len(m)==n and held<=12,(name,len(m),n,held)
    os.rename(out+'.tmp.mp4',out)
if all(os.path.exists(f'{O}/{s[0]}.mp4') for s in SEG):
    open(f'{O}/all.txt','w').write(''.join(f"file '{os.path.abspath(O)}/{s[0]}.mp4'\n" for s in SEG))
    sp.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{O}/all.txt','-i',MIX,'-map','0:v','-map','1:a','-c:v','copy','-tag:v','avc1' if V else 'hvc1','-c:a','aac','-b:a','320k','-ar','48000','-t','117','-movflags','+faststart',f'{O}/{NAME}'],check=True)
    print('assembled')
