"""Exports page images and inlines shots.json into page/index.html."""
import json,os
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); D=json.load(open(H+'/shots.json'))
for s in D['shots']: Image.open(f'{H}/frames/shot{s["n"]:02d}.png').convert('RGB').save(f'{H}/page/shot{s["n"]:02d}.jpg',quality=88)
for o in('trail','rain','summit'):
    i=Image.open(f'{H}/characters/{o}.png').convert('RGB')
    for k,n in enumerate(('arif','mei','ravi','siti','jai','pakman')): c=1350+(k-2.5)*442; i.crop((int(c-221),30,int(c+221),1040)).save(f'{H}/page/{n}-{o}.jpg',quality=88)
p=H+'/page/index.html'; t=open(p).read(); a=t.index('/*DATA*/'); b=t.index('\n',a); 
t=t[:a]+'/*DATA*/'+json.dumps(D,ensure_ascii=False)+";const $=q=>document.querySelector(q),v=$('#v');let t=0;D.shots.forEach(s=>{s.a=t;t+=s.d});"+t[b:]; open(p,'w').write(t)
