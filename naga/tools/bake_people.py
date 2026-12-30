"""Low-key human figures (capsule SDF, smooth-blended) for boats and the village. Generic, no ethnographic costume invented."""
import numpy as np,sys,json
from skimage.measure import marching_cubes
OUT=sys.argv[1];H=.0125
def cap(P,a,b,ra,rb):
    a=np.array(a,float);b=np.array(b,float);ba=b-a;h=np.clip(((P-a)@ba)/(ba@ba),0,1)
    return np.linalg.norm(P-a-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def ell(P,c,r):
    q=(P-np.array(c))/np.array(r);k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/np.array(r),axis=-1)+1e-9;return k0*(k0-1)/k1
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
# joints: y up, facing +z
def fig(j,k=1.0,skirt=False,hair='short',paddle=None):
    sh=np.array(j['neck']);hp=np.array(j['hip']);up=(sh-hp)/np.linalg.norm(sh-hp);X=np.array([1.,0,0])
    def parts(P):
        S=[];C=[];HR=[];C2=[];W=[]
        hd=np.array(j['head'])
        S+= [ell(P,hd,(.078*k,.105*k,.095*k)),cap(P,sh+up*.0,hd-[0,.05,0],.052*k,.05*k),ell(P,hd+[0,-.055*k,.03*k],(.055*k,.055*k,.06*k)),cap(P,hd+[0,-.005,.088*k],hd+[0,-.035,.103*k],.013*k,.017*k)]
        if hair=='bun': HR+=[ell(P,hd+[0,.025,-.018],(.09*k,.108*k,.10*k)),ell(P,hd+[0,.03,-.125*k],(.05,.05,.05))]
        else: HR+=[ell(P,hd+[0,.032,-.016],(.087*k,.10*k,.10*k))]
        ch=sh-up*.13*k
        C+= [ell(P,ch,(.17*k,.15*k,.105*k)),cap(P,ch-up*.05,hp+up*.08,.125*k,.115*k),cap(P,sh-up*.05-X*.155*k,sh-up*.05+X*.155*k,.062*k,.062*k)]
        for s,l in ((1,'R'),(-1,'L')):
            a=sh-up*.05+X*.17*k*s;e=np.array(j['el'+l]);h=np.array(j['ha'+l])
            C.append(cap(P,a,a+(e-a)*.6,.057*k,.05*k));S+= [cap(P,a+(e-a)*.4,e,.042*k,.036*k),cap(P,e,h,.036*k,.026*k),ell(P,h+(h-e)/np.linalg.norm(h-e)*.05,(.034*k,.04*k,.045*k))]
            t=hp+X*.085*k*s;kn=np.array(j['kn'+l]);f=np.array(j['fo'+l])
            C2.append(cap(P,t,kn,.088*k,.062*k))
            if skirt: C2.append(cap(P,kn,f+[0,.12,0],.075*k,.07*k))
            S+= [cap(P,kn,f,.052*k,.034*k),cap(P,f+[0,-.0,-.03],f+[0,-.02,.13*k],.036*k,.026*k)]
        C2.append(ell(P,hp,(.155*k,.12*k,.12*k)))
        if skirt: C2.append(cap(P,(np.array(j['knR'])+j['knL'])/2,(np.array(j['foR'])+j['foL'])/2+[0,.13,0],.12*k,.11*k))
        if paddle is not None: a,b=map(np.array,paddle);W+=[cap(P,a,b,.018,.018),ell(P,b,(.075,.26,.03))]
        def u(L,q):
            d=L[0]
            for e in L[1:]: d=smin(d,e,q)
            return d
        D=[u(S,.03*k),u(C,.06*k)-.006,u(HR,.02)-.004*np.sin(P[...,0]*90)*np.sin(P[...,1]*70+P[...,2]*60),u(C2,.09*k)-.006*np.sin(P[...,0]*38+P[...,1]*11)*np.sin(P[...,2]*31)]
        face=(P[...,2]-hd[2]>.028*k)&(P[...,1]-hd[1]<.055*k)&(P[...,1]-hd[1]>-.3*k)
        D[2]=np.where(face,np.maximum(D[2],(P[...,2]-hd[2]-.028*k)),D[2])
        if W: D.append(u(W,.02))
        return D
    return parts
def bake(parts,lo,hi):
    ax=[np.arange(lo[i],hi[i],H) for i in range(3)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32)
    f=lambda P:np.min(np.stack(parts(P)),0)
    F=np.concatenate([f(g) for g in np.array_split(G,8)]);v,t,_,_=marching_cubes(F,0,spacing=(H,)*3);v=v+np.array(lo)
    e=.006;n=np.stack([f(v+d)-f(v-d) for d in np.eye(3)*e],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
    m=np.argmin(np.stack(parts(v)),0);occ=0;w=1
    for s in (.03,.07,.14): occ=occ+w*np.maximum(s-f(v+n*s),0)/s;w*=.7
    a=np.stack([np.clip(1-occ*.5,0,1),m.astype(float),m*0.],-1)
    p=v[t[0]];
    if np.cross(p[1]-p[0],p[2]-p[0])@n[t[0][0]]<0:t=t[:,::-1]
    return v,n,a,t
FG={
 'paddler':(fig(dict(neck=[0,.62,.05],hip=[0,.10,-.03],head=[0,.83,.09],elR=[.27,.42,.20],haR=[.24,.34,.44],elL=[-.20,.50,.24],haL=[.10,.66,.42],knR=[.16,.24,.38],knL=[-.16,.24,.38],foR=[.14,.03,.62],foL=[-.14,.03,.62]),paddle=([.02,.86,.40],[.56,-.42,.54])),(-.5,-.75,-.3),(.75,1.05,.9)),
 'stand':(fig(dict(neck=[0,1.40,0],hip=[0,.90,0],head=[0,1.61,.03],elR=[.25,1.12,.0],haR=[.24,.88,.10],elL=[-.25,1.12,.0],haL=[-.24,.88,.08],knR=[.09,.48,.03],knL=[-.10,.48,.0],foR=[.10,.06,.02],foL=[-.12,.06,-.04]),skirt=True,hair='bun'),(-.45,-.05,-.3),(.45,1.8,.35)),
 'child':(fig(dict(neck=[0,.92,0],hip=[0,.58,0],head=[0,1.10,.03],elR=[.20,.80,.12],haR=[.22,.98,.32],elL=[-.18,.74,.0],haL=[-.17,.57,.07],knR=[.07,.31,.03],knL=[-.07,.31,.0],foR=[.08,.05,.02],foL=[-.08,.05,-.02]),k=.82),(-.4,-.05,-.3),(.45,1.3,.5)),
 'elder':(fig(dict(neck=[0,.60,.05],hip=[0,.12,-.05],head=[0,.80,.11],elR=[.30,.40,.16],haR=[.30,.55,.40],elL=[-.27,.34,.12],haL=[-.22,.22,.34],knR=[.34,.14,.22],knL=[-.34,.14,.22],foR=[-.06,.05,.36],foL=[.08,.05,.30])),(-.6,-.05,-.35),(.6,1.0,.7)),
 'sit':(fig(dict(neck=[0,.56,.05],hip=[0,.12,-.05],head=[0,.76,.10],elR=[.24,.34,.18],haR=[.14,.26,.36],elL=[-.24,.34,.18],haL=[-.12,.26,.36],knR=[.32,.16,.22],knL=[-.32,.16,.22],foR=[-.06,.05,.36],foL=[.08,.05,.30]),k=.92,hair='bun',skirt=True),(-.6,-.05,-.35),(.6,1.0,.6))}
meta={};off=0
with open(OUT+'/people.bin','wb') as fh:
    for k,(p,lo,hi) in FG.items():
        v,n,a,t=bake(p,lo,hi);m={'nv':len(v),'nf':len(t)}
        for q,r in (('pos',v.astype('f4')),('nrm',n.astype('f4')),('att',a.astype('f4')),('idx',t.astype('u4'))): m[q]=off;b=r.tobytes();fh.write(b);off+=len(b)
        meta[k]=m;print(k,len(v))
json.dump(meta,open(OUT+'/people.json','w'))
