# SDF modelling -> meshes.npz
import numpy as np
from skimage.measure import marching_cubes
class G:
    def __init__(s,lo,hi,h):
        s.lo=np.array(lo,float); s.h=h; ax=[np.arange(a,b+h,h,dtype=np.float32) for a,b in zip(lo,hi)]
        s.X,s.Y,s.Z=np.meshgrid(*ax,indexing='ij')
    def ell(s,c,r):
        x,y,z=(s.X-c[0])/r[0],(s.Y-c[1])/r[1],(s.Z-c[2])/r[2]
        k0=np.sqrt(x*x+y*y+z*z); k1=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2)
        return k0*(k0-1)/np.maximum(k1,1e-6)
    def cap(s,a,b,ra,rb):
        a=np.array(a,float);b=np.array(b,float);d=b-a
        t=np.clip(((s.X-a[0])*d[0]+(s.Y-a[1])*d[1]+(s.Z-a[2])*d[2])/(d@d+1e-9),0,1)
        return np.sqrt((s.X-a[0]-t*d[0])**2+(s.Y-a[1]-t*d[1])**2+(s.Z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
    def box(s,c,b,r):
        q=[np.abs(P-c[i])-b[i]+r for i,P in enumerate((s.X,s.Y,s.Z))]
        return np.sqrt(sum(np.maximum(a,0)**2 for a in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r
    def mesh(s,d):
        v,f,_,_=marching_cubes(d,0,spacing=(s.h,)*3); return v+s.lo,f[:,::-1]
def su(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def ss(a,b,k): return -su(-a,b,k)
def bez(a,m,b,n): t=np.linspace(0,1,n)[:,None]; a,m,b=map(np.array,(a,m,b)); return (1-t)**2*a+2*t*(1-t)*m+t*t*b
def lock(g,a,m,b,r0,r1,n=6,k=.02):
    P=bez(a,m,b,n+1); R=r0+(r1-r0)*np.linspace(0,1,n+1)**1.4; d=None
    for i in range(n):
        c=g.cap(P[i],P[i+1],R[i],R[i+1]); d=c if d is None else su(d,c,k)
    return d
O={}
# head
g=G((-.56,-.56,-.52),(.56,.5,.56),.0105)
d=su(g.ell((0,0,.05),(.42,.40,.42)),g.ell((0,-.05,-.17),(.35,.32,.26)),.12)
for s in(1,-1):
    d=su(d,g.ell((s*.2,-.2,-.15),(.16,.15,.13)),.08)
    ear=ss(g.ell((s*.43,.03,-.05),(.05,.075,.105)),g.ell((s*.475,-.02,-.045),(.03,.045,.065)),.02)
    d=su(d,ear,.03)
    d=ss(d,g.ell((s*.155,-.330,.035),(.124,.110,.148)),.02)
d=su(d,g.ell((0,-.40,-.085),(.05,.055,.042)),.04)
O['head']=g.mesh(d)
# hair
g=G((-.62,-.62,-.42),(.62,.62,.82),.0115)
h=g.ell((0,.02,.09),(.455,.445,.45))
h=ss(h,g.ell((0,-.47,-.10),(.41,.41,.47)),.03)
h=np.maximum(h,-(g.Z+.24+.25*np.minimum(g.Y,0)*0))
h=ss(h,np.maximum(np.maximum(-(g.Z-0.02+0)*-1, g.Y-.16),-1),.03) if 0 else h
h=ss(h,g.box((0,-.25,-.32),(.6,.36,.36),.05),.03)
L=[]
for x0,dx,z1,r in((-.34,-.05,.10,.07),(-.27,.0,.225,.085),(-.17,.05,.285,.09),(-.06,.09,.30,.095),(.06,.11,.295,.095),(.17,.12,.255,.09),(.27,.12,.14,.075)):
    x1=x0+dx; ys=-np.sqrt(max(.0,1-(min(abs(x1),.42)/.46)**2))*.445*np.sqrt(max(0,1-((z1-.07)/.47)**2))
    L.append(((x0*.8-.04,-.10,.44),(x0*1.05-.02,-.40,.50),(x1,ys-.015,z1),r,.010))
for x0,y0,x1,y1,z1 in((-.24,-.05,-.20,-.26,.55),(-.12,-.08,.02,-.30,.61),(.02,-.08,.20,-.26,.62),(.14,-.04,.36,-.16,.54),(-.2,.10,-.10,-.06,.64),(-.02,.10,.14,-.02,.67),(.12,.12,.34,.04,.59),(-.3,.12,-.42,.1,.46),(.28,.15,.48,.16,.44),(0,.25,.1,.36,.55)):
    L.append(((x0,y0,.40),((x0*1.15-.02),(y0+.02),z1*1.05),(x1,y1,z1),.13,.012))
for s in(1,-1):
    L.append(((s*.40,.0,.2),(s*.47,-.03,.08),(s*.425,-.10,-.07),.07,.012))
    L.append(((s*.38,.2,.1),(s*.5,.22,-.05),(s*.44,.2,-.24),.09,.015))
for l in L: h=su(h,lock(g,*l),.022)
O['hair']=g.mesh(h)
# body: shirt / hoodie / hem
g=G((-.36,-.34,-.2),(.36,.34,.62),.009)
def torso(o): 
    d=su(g.ell((0,0,.02),(.215+o,.175+o,.16+o)),g.ell((0,0,.22),(.205+o,.16+o,.22+o)),.1)
    return su(d,g.cap((-.15,0,.35),(.15,0,.35),.075+o,.075+o),.08)
T=torso(0); O['shirt']=g.mesh(su(T,g.cap((0,0,.36),(0,0,.45),.115,.10),.04))
wedge=np.maximum(np.abs(g.X)-(.055+.10*np.clip(g.Z,0,.5)),g.Y)
Hd=torso(.035); hoo=ss(np.maximum(Hd,-(T-.004)),wedge,.015); hoo=np.maximum(hoo,-(g.Z+.09))
O['hoodie']=g.mesh(hoo)
hem=np.maximum(torso(.045),-torso(.0)); hem=ss(np.maximum(hem,np.abs(g.Z+.095)-.03),wedge,.01); O['hem']=g.mesh(hem)
hood=None
for a in np.linspace(-.62,np.pi+.62,22):
    c=(np.cos(a)*.165,np.sin(a)*.14+.0,.405+.05*np.sin(a)); r=.042+.045*max(0,np.sin(a))
    e=g.ell(c,(r,r,r)); hood=e if hood is None else su(hood,e,.03)
hood=su(hood,g.ell((0,.2,.36),(.15,.09,.13)),.06)
O['hood']=g.mesh(hood)
O['pelvis']=g.mesh(su(g.ell((0,0,-.04),(.2,.165,.14)),g.ell((0,0,-.08),(.17,.14,.1)),.04))
# hands: wrist origin, fingers +Z, palm -Y, thumb +X
def hand(kind):
    g=G((-.13,-.14,-.05),(.16,.08,.26),.005)
    d=su(g.ell((0,0,.065),(.058,.032,.062)),g.cap((0,0,-.03),(0,0,.03),.036,.036),.03)
    for i,x in enumerate((-.042,-.014,.014,.042)):
        l=(.062,.078,.082,.07)[i]; r=.0185
        if kind=='open' or(kind=='point' and i==3):
            sp=1.5 if kind=='open' else 1; f=g.cap((x,0,.1),(x*sp*1.15,-.004,.115+l),r,r*.88)
        else:
            f=su(g.cap((x,0,.1),(x,-.028,.135),r,r),su(g.cap((x,-.028,.135),(x,-.066,.12),r,r),g.cap((x,-.066,.12),(x,-.062,.085),r,r*.9),.005),.005)
            if kind=='hold': f=su(g.cap((x,0,.1),(x*1.05,-.022,.15),r,r),g.cap((x*1.05,-.022,.15),(x*1.05,-.052,.17),r,r*.9),.006)
        d=su(d,f,.012)
    t=dict(open=((.045,0,.04),(.085,-.005,.075),(.105,-.012,.115)),hold=((.045,0,.04),(.085,-.02,.07),(.078,-.055,.1)),point=((.04,-.01,.04),(.06,-.05,.07),(.02,-.075,.1)),fist=((.04,-.01,.04),(.06,-.05,.07),(.01,-.082,.1)))[kind]
    d=su(d,g.cap(t[0],t[1],.024,.021),.02); d=su(d,g.cap(t[1],t[2],.021,.017),.008); return g.mesh(d)
for k in('open','hold','point','fist'): O['hand_'+k]=hand(k)
# shoe: ankle origin, toe -Y
g=G((-.12,-.27,-.13),(.12,.13,.09),.006)
up=su(g.ell((0,-.12,-.05),(.075,.115,.06)),su(g.ell((0,.02,-.02),(.066,.075,.075)),g.cap((0,.01,.0),(0,.01,.05),.058,.06),.03),.06); up=np.maximum(up,-(g.Z+.075))
O['shoe']=g.mesh(up)
sole=np.maximum(su(g.ell((0,-.12,-.085),(.085,.125,.1)),g.ell((0,.02,-.085),(.077,.09,.1)),.08),np.abs(g.Z+.088)-.02); O['sole']=g.mesh(sole)
np.savez('meshes.npz',**{f'{k}_{n}':a for k,m in O.items() for n,a in zip('vf',m)})
print({k:len(m[0]) for k,m in O.items()})
