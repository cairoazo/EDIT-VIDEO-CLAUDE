"""plan.py dir [total] [max]: segments are START_COUNT.mp4; prints missing ranges 'a b'. With --list: checks full coverage, writes list.txt"""
import sys,glob,os,re
d=sys.argv[1];T=2880;M=40
seg=sorted((int(a),int(b),f) for f in glob.glob(d+'/*.mp4') for a,b in re.findall(r'/(\d{4})_(\d{3})\.mp4$',f))
c=0;gap=[]
for a,n,f in seg+[(T,0,'')]:
    assert a>=c,f'overlap at {a}'
    if a>c:gap.append((c,a))
    c=a+n
if '--list' in sys.argv:
    assert not gap,gap
    open(d+'/list.txt','w').write(''.join(f"file '{os.path.abspath(f)}'\n" for _,_,f in seg))
else:
    for a,b in gap:
        k=-(-(b-a)//M)
        for i in range(k):print(a+(b-a)*i//k,a+(b-a)*(i+1)//k-1)
