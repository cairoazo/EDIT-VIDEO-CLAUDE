"""Sculpt the naga head as a signed distance field, mesh it with marching cubes,
bake AO / cavity / material per vertex. Output: raw binary for Three.js."""
import numpy as np, sys, json
from numba import njit, prange
from skimage.measure import marching_cubes
OUT=sys.argv[1]; H=float(sys.argv[2]) if len(sys.argv)>2 else 0.012

@njit(inline='always')
def smin(a,b,k):
    h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25
@njit(inline='always')
def smax(a,b,k): return -smin(-a,-b,k)
@njit(inline='always')
def ell(x,y,z,cx,cy,cz,rx,ry,rz):
    px=(x-cx)/rx;py=(y-cy)/ry;pz=(z-cz)/rz
    k0=np.sqrt(px*px+py*py+pz*pz)+1e-9
    qx=px/rx;qy=py/ry;qz=pz/rz
    k1=np.sqrt(qx*qx+qy*qy+qz*qz)+1e-9
    return k0*(k0-1.0)/k1
@njit(inline='always')
def cap(x,y,z,ax,ay,az,bx,by,bz,ra,rb):
    pax=x-ax;pay=y-ay;paz=z-az;bax=bx-ax;bay=by-ay;baz=bz-az
    h=(pax*bax+pay*bay+paz*baz)/(bax*bax+bay*bay+baz*baz); h=min(max(h,0.0),1.0)
    dx=pax-bax*h;dy=pay-bay*h;dz=paz-baz*h
    return np.sqrt(dx*dx+dy*dy+dz*dz)-(ra+(rb-ra)*h)
@njit(inline='always')
def hsh(i,j,k,s):
    n=np.sin(i*127.1+j*311.7+k*74.7+s*53.3)*43758.5453
    return n-np.floor(n)
@njit
def cell(x,y,z):
    """F2-F1 cellular distance -> raised plates with grooves"""
    xi=np.floor(x);yi=np.floor(y);zi=np.floor(z);f1=9.0;f2=9.0
    for a in range(-1,2):
        for b in range(-1,2):
            for c in range(-1,2):
                i=xi+a;j=yi+b;k=zi+c
                dx=i+.15+.7*hsh(i,j,k,0.)-x;dy=j+.15+.7*hsh(i,j,k,1.)-y;dz=k+.15+.7*hsh(i,j,k,2.)-z
                d=dx*dx+dy*dy+dz*dz
                if d<f1: f2=f1;f1=d
                elif d<f2: f2=d
    return np.sqrt(f2)-np.sqrt(f1)
@njit
def vnoise(x,y,z):
    xi=np.floor(x);yi=np.floor(y);zi=np.floor(z);fx=x-xi;fy=y-yi;fz=z-zi
    ux=fx*fx*(3-2*fx);uy=fy*fy*(3-2*fy);uz=fz*fz*(3-2*fz);r=0.0
    for a in range(2):
        for b in range(2):
            for c in range(2):
                w=(ux if a else 1-ux)*(uy if b else 1-uy)*(uz if c else 1-uz)
                r+=w*hsh(xi+a,yi+b,zi+c,5.)
    return r*2-1

# polylines (x>=0 half; mirrored)
LIP=np.array([[.0,-.06,1.27],[.12,-.075,1.22],[.2,-.10,1.02],[.235,-.085,.75],[.27,-.12,.45],[.335,-.115,.12],[.385,-.05,-.2]])
LJAW=np.array([[.0,-.17,1.12],[.10,-.17,1.08],[.165,-.175,.9],[.2,-.17,.65],[.24,-.19,.4],[.30,-.18,.1],[.36,-.12,-.2]])
HORN=np.array([[.20,.40,-.42],[.27,.62,-.62],[.34,.80,-.92],[.42,.90,-1.28],[.52,1.0,-1.62],[.60,1.17,-1.88]])
HR=np.array([.105,.09,.074,.055,.035,.008])
PR1=np.array([[.33,.78,-.88],[.40,.98,-1.0],[.44,1.16,-1.2]]);PR1R=np.array([.055,.036,.006])
PR2=np.array([[.42,.90,-1.26],[.56,.86,-1.45],[.68,.88,-1.62]]);PR2R=np.array([.04,.025,.005])

@njit
def chain(x,y,z,P,R):
    d=9.0
    for i in range(len(P)-1):
        d=min(d,cap(x,y,z,P[i,0],P[i,1],P[i,2],P[i+1,0],P[i+1,1],P[i+1,2],R[i],R[i+1]))
    return d
@njit
def lipd(x,y,z,P,r):
    d=9.0
    for i in range(len(P)-1):
        d=smin(d,cap(x,y,z,P[i,0],P[i,1],P[i,2],P[i+1,0],P[i+1,1],P[i+1,2],r,r),0.03)
    return d
@njit
def teeth(x,y,z,P,n,sgn):
    """cone teeth along a polyline"""
    d=9.0
    m=len(P)-1
    for i in range(n):
        t=(i+.35)/n*(m-.7); s=int(t); f=t-s
        px=P[s,0]*(1-f)+P[s+1,0]*f; py=P[s,1]*(1-f)+P[s+1,1]*f; pz=P[s,2]*(1-f)+P[s+1,2]*f
        L=.075+.05*hsh(float(i),1.,2.,3.)
        r=.02
        if sgn<0 and (i==2 or i==3): L=.27 if i==2 else .15; r=.036
        if sgn>0 and (i==2): L=.2; r=.032
        if abs(x-px)>.35 or abs(z-pz)>.35: continue
        px*=.93
        my=py+sgn*L*.55
        d=min(d,cap(x,y,z,px,py-sgn*.02,pz,px+.012,my,pz+.004,r,r*.72))
        d=min(d,cap(x,y,z,px+.012,my,pz+.004,px+.004,py+sgn*L,pz-.035*L/.1*.5,r*.72,.002))
    return d

@njit
def upper(x,y,z):
    x=abs(x)
    # skull masses
    d=ell(x,y,z,0,.13,-.42,.40,.33,.50)
    d=smin(d,ell(x,y,z,.0,.10,.05,.335,.27,.52),.18)
    d=smin(d,cap(x*.86,y*1.12,z,0,.075,.25,0,.05,1.02,.275,.195),.16)
    d=smin(d,ell(x,y,z,0,.06,1.08,.205,.155,.19),.10)
    d=smin(d,ell(x,y,z,.115,.13,1.12,.095,.085,.125),.05)         # nostril bulb
    d=smin(d,ell(x,y,z,.36,-.02,-.42,.15,.22,.30),.16)            # cheek muscle
    d=smin(d,cap(x,y,z,.36,.06,.05,.42,.02,-.30,.055,.10),.09)     # zygomatic
    # nasal ridge with knuckled bumps
    rb=.045+.018*np.sin(z*26.0)
    d=smin(d,cap(x,y,z,0,.235,.95,0,.36,.12,rb*.7,rb*1.25),.07)
    d=smin(d,cap(x,y,z,.085,.19,.86,.15,.31,.30,.03,.05),.06)
    # heavy brow
    d=smin(d,cap(x,y,z,.135,.300,.47,.300,.340,.19,.055,.092),.055)
    d=smin(d,cap(x,y,z,.300,.340,.19,.43,.375,-.14,.092,.07),.05)
    d=smin(d,cap(x,y,z,.415,.345,-.14,.52,.43,-.40,.06,.012),.05)
    d=smin(d,cap(x,y,z,.24,.385,.2,.31,.49,.02,.045,.008),.03)
    # neck stump
    d=smin(d,ell(x,y,z,0,-.03,-1.0,.41,.42,.55),.22)
    # upper lip roll
    d=smin(d,lipd(x,y,z,LIP,.040),.045)
    # snarl folds
    fold=np.sin((z*1.0+y*.9)*46.0+x*9.0)
    w=np.exp(-((z-.62)/.26)**2-((y-.06)/.13)**2)*min(max((x-.1)/.1,0.),1.)
    d-=.014*fold*w
    # eye socket + lids
    ex=x-.302;ey=y-.215;ez=z-.215
    er=np.sqrt(ex*ex+ey*ey+ez*ez)
    d=smax(d,-(er-.118),.045)
    lid=abs(er-.112)-.013
    s1=ey*.92-ez*.30+ (ex*.25) -.040; s2=-(ey*.92-ez*.18)-.036
    lids=max(lid,-max(s1,s2))       # keep only above slit / below slit
    d=smin(d,lids,.018)
    # nostril cavity
    d=smax(d,-ell(x,y,z,.165,.14,1.19,.042,.032,.07),.022)
    # palate: carve mouth roof
    d=smax(d,-ell(x,y,z,0,-.21,.45,.215,.185,.76),.03)
    # ear/gill crease
    d+= .02*np.exp(-((np.sqrt((y-.02)**2+(z+.50)**2)-.27)/.025)**2)*min(max((x-.2)/.1,0.),1.)
    # scute relief
    sc=min(max((x*0+ (.95-z))/1.2,0.),1.)
    f=11.0+6.0*(1-sc)
    m=1.0
    if er<.16: m=min(max((er-.125)/.035,0.),1.)
    lipm=min(max((y+.10)/.05,0.),1.)
    c=cell(x*f,y*f,z*f*.75)
    d-=(min(c,.35)/.35-.5)*.0105*m*(.35+.65*lipm)
    d-=.006*vnoise(x*7,y*7,z*7)+.003*vnoise(x*19,y*19,z*19)
    mat=0.0
    h=chain(x,y,z,HORN,HR); h=min(h,chain(x,y,z,PR1,PR1R)); h=min(h,chain(x,y,z,PR2,PR2R))
    if h<.2:
        h-=.006*np.sin((z*.8-y*.55)*75.0)*min(1.,.5+.5*vnoise(x*6,y*6,z*6)+.5)+.003*vnoise(x*30,y*30,z*8)
    if h<d: mat=1.0
    d=smin(d,h,.05)
    t=teeth(x,y,z,LIP,13,-1.0)
    if t<d: d=t;mat=2.0
    if mat==0.0 and y<-.055 and x<.2+.0*z and z<1.1 and ell(x,y,z,0,-.21,.45,.235,.205,.78)<0: mat=3.0
    return d,mat
@njit
def lower(x,y,z):
    x=abs(x)
    d=cap(x*.92,y,z,.0,-.33,.35,.0,-.265,.98,.165,.09)
    d=smin(d,cap(x,y,z,.27,-.22,-.15,.15,-.27,.6,.12,.08),.13)
    d=smin(d,ell(x,y,z,.29,-.16,-.32,.13,.17,.22),.12)
    d=smin(d,ell(x,y,z,0,-.31,-.05,.30,.17,.45),.18)
    d=smin(d,lipd(x,y,z,LJAW,.036),.05)
    d=smin(d,cap(x,y,z,.0,-.36,.95,.0,-.50,.80,.05,.008),.05)
    d=smin(d,cap(x,y,z,.10,-.36,.70,.13,-.52,.52,.045,.006),.05)
    d=smin(d,cap(x,y,z,.17,-.34,.38,.22,-.52,.18,.045,.006),.05)
    d=smin(d,cap(x,y,z,.27,-.28,.08,.36,-.46,-.14,.045,.006),.05)
    d=smax(d,-ell(x,y,z,0,-.12,.45,.165,.115,.62),.03)
    c=cell(x*13,y*13,z*10)
    d-=(min(c,.35)/.35-.5)*.0095*min(max((-.17-y)/.05,0.25),1.)
    d-=.005*vnoise(x*8,y*8,z*8)+.0025*vnoise(x*19,y*19,z*19)
    mat=0.0
    if ell(x,y,z,0,-.12,.45,.185,.135,.65)<0 and y>-.27: mat=3.0
    # tongue
    tg=cap(x*.75,y*1.6,z,0,-.215*1.6,-.1,0,-.185*1.6,.72,.075,.03)
    if tg<d: mat=3.0
    d=smin(d,tg,.03)
    t=teeth(x,y,z,LJAW,12,1.0)
    if t<d: d=t;mat=2.0
    return d,mat
@njit(parallel=True)
def field(which,X,Y,Z):
    o=np.empty((len(X),len(Y),len(Z)),np.float32)
    for i in prange(len(X)):
        for j in range(len(Y)):
            for k in range(len(Z)):
                o[i,j,k]=(upper(X[i],Y[j],Z[k]) if which==0 else lower(X[i],Y[j],Z[k]))[0]
    return o
@njit(parallel=True)
def attrs(which,V,N):
    n=len(V);A=np.empty((n,3),np.float32)
    for i in prange(n):
        x,y,z=V[i];nx,ny,nz=N[i]
        f=upper(x,y,z) if which==0 else lower(x,y,z)
        occ=0.0;w=1.0
        for s in (.02,.05,.1,.18,.3):
            q=(x+nx*s,y+ny*s,z+nz*s)
            dd=(upper(*q) if which==0 else lower(*q))[0]
            if which==0 and q[1]<-.05 : dd=min(dd,lower(*q)[0])
            if which==1: dd=min(dd,upper(*q)[0])
            occ+=w*max(s-dd,0.)/s; w*=.75
        A[i,0]=max(0.,1-occ*.42)
        A[i,1]=f[1]
        s=.012
        dd=(upper(x+nx*s,y+ny*s,z+nz*s) if which==0 else lower(x+nx*s,y+ny*s,z+nz*s))[0]
        di=(upper(x-nx*s,y-ny*s,z-nz*s) if which==0 else lower(x-nx*s,y-ny*s,z-nz*s))[0]
        A[i,2]=min(max(.5+(dd+di)/s*1.4,0.),1.)   # curvature
    return A
def mesh(which,lo,hi):
    ax=[np.arange(lo[i],hi[i]+H,H) for i in range(3)]
    F=field(which,*ax)
    v,f,n,_=marching_cubes(F,0.0,spacing=(H,H,H),gradient_direction='ascent')
    v=v+np.array(lo); 
    # analytic-ish normals
    e=H*.6
    n=grads(which,v,e)
    a=attrs(which,v,n)
    p0,p1,p2=v[f[0]]; g=np.cross(p1-p0,p2-p0)
    if np.dot(g,n[f[0][0]])<0: f=f[:,::-1]
    return v.astype(np.float32),n.astype(np.float32),a,f.astype(np.uint32)
@njit(parallel=True)
def grads(which,V,e):
    N=np.empty_like(V)
    for i in prange(len(V)):
        x,y,z=V[i]
        g=upper if which==0 else lower
        if which==0:
            a=upper(x+e,y,z)[0]-upper(x-e,y,z)[0];b=upper(x,y+e,z)[0]-upper(x,y-e,z)[0];c=upper(x,y,z+e)[0]-upper(x,y,z-e)[0]
        else:
            a=lower(x+e,y,z)[0]-lower(x-e,y,z)[0];b=lower(x,y+e,z)[0]-lower(x,y-e,z)[0];c=lower(x,y,z+e)[0]-lower(x,y,z-e)[0]
        l=np.sqrt(a*a+b*b+c*c)+1e-9
        N[i,0]=a/l;N[i,1]=b/l;N[i,2]=c/l
    return N
meta={}
with open(OUT+'/head.bin','wb') as fh:
    off=0
    for name,w,lo,hi in (('upper',0,(-.76,-.48,-1.6),(.76,1.24,1.36)),('lower',1,(-.5,-.62,-.62),(.5,.12,1.2))):
        v,n,a,f=mesh(w,lo,hi)
        print(name,len(v),len(f))
        m={'nv':len(v),'nf':len(f)}
        for k,arr in (('pos',v),('nrm',n),('att',a),('idx',f)):
            m[k]=off; b=arr.tobytes(); fh.write(b); off+=len(b)
        meta[name]=m
json.dump(meta,open(OUT+'/head.json','w'))
