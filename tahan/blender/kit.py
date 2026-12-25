"""Rainforest, river, ridge and summit set pieces."""
from char import *
def leafdata(L=1,W=.35,curl=.35,n=8,fold=.12):
    v=[];f=[]
    for i in range(n+1):
        t=i/n; w=W*math.sin(math.pi*min(1,t*.93+.05))**.8*(1-.35*t); x=L*t; z=-curl*L*t*t+.12*L*t
        for s in(-1,-.5,0,.5,1): v.append(V((s*w/2,x,z+abs(s)*fold*W)))
    for i in range(n):
        for j in range(4): a=i*5+j; f.append((a,a+1,a+6,a+5))
    return v,f
def xf(d,loc,rot,s=1):
    M=Matrix.Translation(loc)@Euler(rot).to_matrix().to_4x4()@Matrix.Scale(s,4); return [M@p for p in d[0]],d[1]
G=['#2f7a2c','#4c9a35','#1f6636','#7db53c','#2a6e4a']
def lm(i): return mat('leaf%d'%i,G[i],.42,transl=.35,var=1,coat=.15)
def fern(i):
    def b():
        r=random.Random(i); P=[]
        for k in range(9):
            a=k*2.4+r.random(); L=r.uniform(.7,1.1); tilt=r.uniform(.5,1.0); last=None
            for q in range(3,19):
                t=q/18; out=L*(t*math.cos(tilt)+.25*t*t); z=L*(t*math.sin(tilt)*1.25-.85*t*t); p=V((math.sin(a)*out,math.cos(a)*out,z)); w=.26*L*math.sin(math.pi*min(1,t*.95+.04))**.8
                for s in(1,-1): P.append(xf(leafdata(w,.055*L,.35,3,.05),p,(-.15-.5*t,0,-a-s*1.25)))
            P.append(tube([V((math.sin(a)*(L*(t*math.cos(tilt)+.25*t*t)),math.cos(a)*(L*(t*math.cos(tilt)+.25*t*t)),L*(t*math.sin(tilt)*1.25-.85*t*t))) for t in np.linspace(0,1,6)],[.012,.003],n=10,sides=5,data=True))
        return mesh('fern',*merge(P),lm([1,3,0][i%3]))
    return b
def broad(i):
    def b():
        r=random.Random(i+50); P=[]
        for k in range(8):
            a=k*2.4+r.random(); h=r.uniform(.3,.8); t=r.uniform(.1,.35); e=V((math.sin(a)*t,math.cos(a)*t,h)); P.append(tube([(0,0,0),e*.5+V((0,0,.05)),e],[.02,.012],n=6,sides=6,data=True)); P.append(xf(leafdata(r.uniform(.6,.95),.36,.6,9,.18),e,(r.uniform(.2,.7),0,-a)))
        return mesh('broad',*merge(P),lm([3,1,4,0][i%4]))
    return b
def bush(i):
    def b():
        r=random.Random(i+90); P=[]
        for k in range(230):
            a=r.uniform(0,6.28); e=math.asin(r.uniform(-.3,1)); R=r.uniform(.55,1); p=V((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e)))*R; P.append(xf(leafdata(r.uniform(.22,.38),.13,.4,4),p,(e*.6+r.uniform(-.5,.4),r.uniform(-.5,.5),-a+r.uniform(-.6,.6))))
        return mesh('bush',*merge(P),lm(i%5))
    return b
def trunk(i):
    def b():
        r=random.Random(i+7); pts=[(r.uniform(-.12,.12)*k,r.uniform(-.12,.12)*k,k*1.6-.2) for k in range(8)]; P=[tube(pts,[.34,.24,.2,.19,.18,.17],n=40,sides=16,data=True)]
        for k in range(6): a=k*1.05+r.random()*.5; P.append(tube([(math.cos(a)*.1,math.sin(a)*.1,.75),(math.cos(a)*.32,math.sin(a)*.32,.2),(math.cos(a)*.75,math.sin(a)*.75,-.02),(math.cos(a)*1.15,math.sin(a)*1.15,-.12)],[.12,.12,.08,.03],n=14,sides=9,data=True))
        return mesh('trunk',*merge(P),mat('bark%d'%(i%2),['#6a5240','#4d4436'][i%2],.9,bump=.9,bscale=14,color2=['#53603a','#6d6a50'][i%2],nscale=3))
    return b
def vine(P): tube(P,[.018,.014],mat('vine','#4a5a2c',.8,bump=.4),n=30,sides=7)
def rockm(): return mat('rock','#8f8f88',.75,bump=.6,bscale=9,color2='#6f7a55',nscale=2.2)
def rock(i):
    def b():
        o=ell((0,0,0),(1,.8,.62),seg=40,rings=26,m=rockm(),fn=lambda p,d:p*(1+.22*noise.noise(d*1.4+V((i*7,0,0)))+.07*noise.noise(d*4+V((i,3,0))))); return o
    return b
def ground(h,m,x=(-14,14),y=(-8,26),n=150):
    v=[];f=[]
    for i in range(n+1):
        for j in range(n+1): a=x[0]+(x[1]-x[0])*i/n; b=y[0]+(y[1]-y[0])*j/n; v.append((a,b,h(a,b)))
    for i in range(n):
        for j in range(n): k=i*(n+1)+j; f.append((k,k+n+1,k+n+2,k+1))
    return mesh('ground',v,f,m)
def N(x,y,s=1,k=0): return noise.noise(V((x*s,y*s,k)))
def litter(h,r,n=500,x=(-3,3),y=(-4,8)):
    def b(c):
        def q(): return mesh('lit',*leafdata(.16,.075,.25,4),mat('lit'+c,c,.75,var=1))
        return q
    for i in range(n):
        a=r.uniform(*x); c=r.uniform(*y); k=r.choice(['#8a5a2e','#6a4426','#a8763a','#5a6a2c']); inst('lit'+k,b(k),(a,c,h(a,c)+.015),(r.uniform(-.3,.3),r.uniform(-.4,.4),r.uniform(0,6.3)),r.uniform(.7,1.5))
def jungle(h,r,path,near=2.0,y=(-3,22),dens=1,trees=26,canopy=True):
    """Plant everything outside the path half-width; path(y)->centre x."""
    for i in range(int(150*dens)):
        s=r.choice((-1,1)); c=r.uniform(*y); d=near+abs(r.gauss(0,1))*3.2; a=path(c)+s*d; k=r.random(); z=h(a,c)-.03
        if k<.42: j=r.randrange(3); inst('fern%d'%j,fern(j),(a,c,z),(0,0,r.uniform(0,6)),r.uniform(.7,1.25))
        elif k<.68: j=r.randrange(4); inst('broad%d'%j,broad(j),(a,c,z),(0,0,r.uniform(0,6)),r.uniform(.7,1.3))
        else: j=r.randrange(5); inst('bush%d'%j,bush(j),(a,c,z+.1),(0,0,r.uniform(0,6)),r.uniform(.6,1.3))
    for i in range(trees):
        s=r.choice((-1,1)); c=r.uniform(y[0]+2,y[1]); a=path(c)+s*(near+.7+abs(r.gauss(0,1))*4); j=r.randrange(3); inst('trunk%d'%j,trunk(j),(a,c,h(a,c)),(r.uniform(-.06,.06),r.uniform(-.06,.06),r.uniform(0,6)),r.uniform(.7,1.4))
    for i in range(46): # back wall
        a=r.uniform(-14,14); c=y[1]+r.uniform(-1,4); j=r.randrange(5); inst('bush%d'%j,bush(j),(a,c,r.uniform(0,9)),(0,0,r.uniform(0,6)),r.uniform(1.6,3))
    if canopy:
        for i in range(60): a=r.uniform(-9,9); c=r.uniform(3,y[1]); j=r.randrange(5); inst('bush%d'%j,bush(j),(a,c,r.uniform(5.2,8.5)+c*.12),(r.uniform(0,3),0,r.uniform(0,6)),r.uniform(1,2))
def rays(n,r,src=(-5,14,13),tgt=(0,5,0),spread=3,st=.10):
    m=bpy.data.materials.new('ray'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); t=nt.nodes.new('ShaderNodeBsdfTransparent'); e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(1,.93,.7,1); x=nt.nodes.new('ShaderNodeMixShader'); lw=nt.nodes.new('ShaderNodeLayerWeight'); mr=nt.nodes.new('ShaderNodeMapRange')
    lw.inputs[0].default_value=.5; nt.links.new(lw.outputs['Facing'],mr.inputs[0]); mr.inputs[1].default_value=.95; mr.inputs[2].default_value=.1; mr.inputs[4].default_value=st; nt.links.new(mr.outputs[0],x.inputs[0]); nt.links.new(t.outputs[0],x.inputs[1]); nt.links.new(e.outputs[0],x.inputs[2]); nt.links.new(x.outputs[0],o.inputs[0])
    for i in range(n):
        q=V((r.uniform(-spread,spread),r.uniform(-spread,spread),0)); a=V(src)+q*.5; b=V(tgt)+q; w=r.uniform(.12,.4); ob=tube([a,b],[w*.6,w],m,n=3,sides=24,cap=False); ob.visible_shadow=False; ob.visible_diffuse=False; ob.visible_glossy=False
def rainfx(r,cam,tgt,n=420,near=1.2,far=9,wind=.12):
    m=mat('rainm','#dfeaf2',.2,emit=.5,alpha=.42); c=V(cam); f=(V(tgt)-c).normalized(); s=f.cross(V((0,0,1))).normalized(); u=s.cross(f); P=[]
    for i in range(n):
        d=r.uniform(near,far); p=c+f*d+s*r.uniform(-.42,.42)*d+u*r.uniform(-.65,.65)*d; L=r.uniform(.12,.3); w=.0011*d+.0006; P.append(tube([p,p+V((wind*L,0,-L))],[w*.4,w],n=2,sides=5,data=True,cap=False))
    o=mesh('rain',*merge(P),m); o.visible_shadow=False
def cloud(i):
    def b():
        r=random.Random(i+300); P=[]
        for k in range(15): a=r.uniform(0,6.28); q=r.uniform(0,1)**.6; P.append(ell((math.cos(a)*q*1.5,math.sin(a)*q*1.0,r.uniform(-.1,.45)*(1-q*.6)),r.uniform(.38,.72)*(1-.3*q),seg=24,rings=14,data=True,fn=lambda p,d:p*(1+.12*noise.noise(d*2.6+V((k,i,0))))))
        o=mesh('cloud',*merge(P),mat('cloud','#ffffff',1,sss=0,emit=.42)); return o
    return b
def clouds(r,n,x,y,z,s=(3,6),flat=.55):
    for i in range(n): j=r.randrange(5); k=r.uniform(*s); inst('cloud%d'%j,cloud(j),(r.uniform(*x),r.uniform(*y),r.uniform(*z)),(0,0,r.uniform(0,6)),(k,k,k*flat))
def mountain(cx,cy,R,H,m,seed=0,base=-20,n=90):
    def h(a,b):
        d=math.hypot((a-cx)/R,(b-cy)/R); q=max(0,1-d); rg=1-abs(noise.fractal(V((a/R*2.2,b/R*2.2,seed)),1,2,5)); return base+H*(math.sin(q*math.pi/2)**1.35)*(.62+.42*rg)+H*.04*noise.fractal(V((a/R*9,b/R*9,seed)),1,2,4)
    return ground(h,m,(cx-R*1.05,cx+R*1.05),(cy-R*1.05,cy+R*1.05),n)
def flag(pole,top,L=1.35,parent=None,ph=0,droop=.12):
    """pole/top are points; flag flies toward +x."""
    pole,top=V(pole),V(top); d=(top-pole).normalized(); tube([pole,top],[.017,.014],mat('fpole','#d9dadc',.25,metal=.8),parent,n=4,sides=12); ell(top+d*.02,.032,mat('gold','#d8a63c',.2,metal=1),parent,seg=14,rings=8)
    H=L/2;v=[];uv=[];f=[];nx,nz=60,24
    for i in range(nx+1):
        for j in range(nz+1): u=i/nx; w=j/nz; y=.10*u**.7*math.sin(u*8.5+ph+w*.9); v.append(top-d*(.03+(1-w)*H)+V((u*L*.95,y,-droop*u*u+.035*math.sin(u*7+ph)*u))); uv.append((u,w))
    for i in range(nx):
        for j in range(nz): a=i*(nz+1)+j; f.append((a,a+nz+1,a+nz+2,a+1))
    mesh('flag',v,f,mat('flag',img=T+'/flag.png',rough=.6,sheen=.2,transl=.2),parent,uv=uv)
def sign(loc,rot=0,s=1):
    e=empty(loc=loc,rot=(0,0,rad(rot)),scale=s); w=mat('wood','#5a3329',.7,bump=.4,bscale=20)
    for x in(-.86,.86): box((x,0,.95),(.16,.14,2.1),w,e,.015); box((x,0,.02),(.42,.42,.1),mat('conc','#9c9a90',.9,bump=.4),e,.03)
    box((0,-.03,1.62),(2.5,.1,.42),w,e,.015); box((0,-.03,1.08),(2.4,.1,.38),w,e,.015)
    for z,h,t in((1.62,.40,'sign1'),(1.08,.345,'sign2')): mesh('face',[(-1.02,-.083,z-h/2),(1.02,-.083,z-h/2),(1.02,-.083,z+h/2),(-1.02,-.083,z+h/2)],[(0,1,2,3)],mat(t,img=T+'/%s.png'%t,rough=.55),e,uv=[(0,0),(1,0),(1,1),(0,1)])
    pk=[(-.95,1.82),(-.62,1.93),(-.4,2.0),(-.2,2.12),(0,2.2),(.16,2.12),(.3,2.1),(.55,1.97),(.75,1.93),(.95,1.82)]; v=[(x,y,z) for y in(-.07,.03) for x,z in pk]; k=len(pk); f=[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)]
    mesh('peak',v,f,w,e,smooth=False); tube([(x,-.03,z+.01) for x,z in pk],[.022,.022],mat('gtrim','#2f9a4a',.5),e,n=50,sides=8)
def tent(loc,rot,c,glow=0):
    e=empty(loc=loc,rot=(0,0,rad(rot))); m=mat('tent'+c,c,.6,sheen=.2,bump=.15,bscale=12,transl=.3,emit=glow); v=[];f=[];n=26
    for i in range(n+1):
        for j in range(n+1):
            y=-1+2*i/n; a=math.pi*j/n; k=(1-abs(y)**2.6)**.5 if abs(y)<1 else 0; v.append((math.cos(a)*.95*(.55+.45*k),y*1.15,abs(math.sin(a))**.8*.95*(.15+.85*k)*(1+.02*math.sin(a*6))))
    for i in range(n):
        for j in range(n): a=i*(n+1)+j; f.append((a,a+1,a+n+2,a+n+1))
    mesh('tent',v,f,m,e); dm=mat('tdoor'+c,'#ffcf7a' if glow else '#2b2a28',.8,emit=glow*2.2)
    mesh('door',[(-.36,-1.13,.0),(.36,-1.13,.0),(.27,-.98,.42),(0,-.86,.60),(-.27,-.98,.42)],[(0,1,2,3,4)],dm,e)
    for q in(-1,1): tube([(q*.99*math.cos(a),q*0+.0,.96*abs(math.sin(a))**.8+.012) for a in np.linspace(0,math.pi/2,10)],[.012,.012],mat('tp','#e8e4da',.5),e)
