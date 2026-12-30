"""Bake tileable textures: scales, water normals, fbm atlas, rock, 3D mist noise."""
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
OUT=sys.argv[1]; rng=np.random.default_rng(7)
def spec(n,beta,lo=1,hi=1e9,seed=0,dim=2):
    r=np.random.default_rng(seed); f=np.meshgrid(*[np.fft.fftfreq(n)*n]*dim,indexing='ij')
    k=np.sqrt(sum(a*a for a in f)); k[(0,)*dim]=1
    A=k**(-beta/2); A[(k<lo)|(k>hi)]=0; A[(0,)*dim]=0
    x=np.fft.ifftn(np.fft.fftn(r.standard_normal((n,)*dim))*A).real
    return x/x.std()
def nrm(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*s
    l=1/np.sqrt(dx*dx+dy*dy+1); return -dx*l,-dy*l
u8=lambda a:np.clip(a*255+.5,0,255).astype(np.uint8)
def n01(h): 
    a,b=np.percentile(h,[.5,99.5]); return np.clip((h-a)/(b-a),0,1)
# ---- scales (tile = 8 x 8 cells; v increases toward head, tips point -v)
N=1024;C=8
v,u=np.mgrid[0:N,0:N]/N*C
best=np.full((N,N),-9.);sid=np.zeros((N,N));edge=np.zeros((N,N))
for r in range(-2,2*C+3):
    cy=r*.5
    for c in range(-1,C+1):
        cx=c+.5*(r%2)+.0
        h0=np.random.default_rng((r%(2*C))*97+(c%C)*13+5).random(3)
        for ox in (0,):
            dx=(u-cx+C/2)%C-C/2; dy=(v-cy)
            a=np.abs(dx)/.56; b=dy/.78           # b: -1 tip .. +1 root
            w=np.where(b<0,np.clip(1-np.abs(b)**1.75,0,1),1)   # width profile, pointed tip
            m=(np.abs(b)<1)&(a<w)
            e=np.minimum((w-a)*.56,(b+1)*.5)
            hh=.62-.50*b+ .10*(h0[0]-.5) + .16*np.exp(-(dx/.045)**2)*(b<.4) + .20*np.sqrt(np.clip(1-(a/np.maximum(w,.05))**2,0,1)) 
            hh-=.22*np.exp(-e/.035)
            hh+=.009*np.sin((np.abs(dx)*60+dy*16))*np.clip(e*6,0,1)
            hh=np.where(m,hh,-9)
            k=hh>best; best=np.where(k,hh,best); sid=np.where(k,h0[1],sid); edge=np.where(k,e,edge)
h=best; h=gaussian_filter(h,1.0,mode='wrap')
bl=gaussian_filter(h,14,mode='wrap'); ao=np.clip(1-2.2*np.clip(bl-h,0,1),0,1)
nx,ny=nrm(h,34)
Image.fromarray(np.dstack([u8(nx*.5+.5),u8(ny*.5+.5),u8(ao*np.clip(edge*9+.25,0,1)),u8(sid)])).save(OUT+'/scales.png')
# ---- water normals (two scales) RG, BA
w1=spec(512,3.2,3,60,1); w2=spec(512,2.6,8,170,2)
a=nrm(w1,2.6);b=nrm(w2,1.2)
Image.fromarray(np.dstack([u8(q*.5+.5) for q in (*a,*b)])).save(OUT+'/water.png')
# ---- noise atlas: fbm, mid fbm, ridged, blotch
f=spec(1024,2.6,2,400,3);g=spec(1024,1.8,6,500,4);rd=1-np.abs(spec(1024,2.8,3,300,5));bl=spec(1024,3.4,2,40,6)
Image.fromarray(np.dstack([u8(n01(q)) for q in (f,g,rd,bl)])).save(OUT+'/noise.png')
# ---- rock normal + height + cavity
hr=spec(1024,2.5,3,400,8)*.5+ .9*np.minimum(np.abs(spec(1024,3.0,3,90,9)),1.0)
a=nrm(gaussian_filter(hr,.8,mode='wrap'),5.0); cav=np.clip(.5+(hr-gaussian_filter(hr,10,mode='wrap'))*.7,0,1)
Image.fromarray(np.dstack([u8(a[0]*.5+.5),u8(a[1]*.5+.5),u8(n01(hr)),u8(cav)])).save(OUT+'/rock.png')
# ---- 3D mist
m=n01(spec(96,3.1,2,30,10,3))*.75+n01(spec(96,2.0,8,48,11,3))*.25
u8(m).tofile(OUT+'/mist96.bin')
