"""Storyboard shots. usage: shots.py <1-10> out.png w h samples"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def fog(c,a,b,m): FOG.update(color=tuple(x*(1.0 if i==1 else .86) for i,x in enumerate(hexc(c))) if m<.86 and c[1]!="1" and c[1]!="6" else hexc(c),start=a*1.2,end=b*1.25,max=m)
def soil(n='soil',a='#6b4426',b='#3f3a22'): return mat(n,a,.9,bump=.8,bscale=7,color2=b,nscale=1.6)
WALK=dict(lf=(.09,-.24,.0),rf=(-.09,.26,.05),rfp=28,lfp=-8,hip=.585,lean=7)
WALK2=dict(rf=(-.09,-.24,.0),lf=(.09,.26,.05),lfp=28,rfp=-8,hip=.585,lean=7)
PH=dict(rh=(-.12,-.21,.98),lh=(.12,-.21,.98))
def w2l(who,x,y,z,ro,*pts):
    q=Matrix.Rotation(-rad(ro),3,'Z'); return [tuple(q@(V(p)-V((x,y,z)))/CAST[who]['h']) for p in pts]
def s1(r): # Day 1, trailhead, map
    fog('#cfe3b0',5,26,.8); sky(hexc('#dff0c8'),hexc('#cfe3b0'),1,amb=.55); path=lambda y:.25*math.sin(y*.4); h=lambda x,y:.10*N(x,y,.6)+max(0,abs(x-path(y))-1.6)*.16
    ground(h,soil()); litter(h,r); jungle(h,r,path,2.1); rays(9,r)
    light('SUN',(-4,9,10),(0,0,0),5.5,(1,.88,.62),angle=.05); light('AREA',(2.5,-5,3.5),(0,0,1.2),330,(1,.92,.8),2.5)
    M=empty(loc=(-.02,-.62,.93),rot=(rad(-38),0,0)); v=[];uv=[];n=24
    for i in range(n+1):
        for j in range(9): v.append((-.36+.72*i/n,(j/8-.5)*.02,(j/8-.5)*.42+0)); v[-1]=(v[-1][0],.028*abs(math.sin(i/n*math.pi*3))-.01,v[-1][2]); uv.append((i/n,j/8))
    f=[(i*9+j,(i+1)*9+j,(i+1)*9+j+1,i*9+j+1) for i in range(n) for j in range(8)]
    mesh('map',v,f,mat('map',img=T+'/map.png',rough=.8,transl=.15),M,uv=uv)
    build('arif',(-.25,-.12,0),6,lh=(.36,-.48,.95),rh=(-.10,-.52,.93),head=(-12,14,-4),gaze=(14,10),mouth='open',brow=1)
    build('mei',(.42,-.05,0),-10,lh=(.2,-.3,.9),rh=(-.08,-.46,.98),head=(-10,-6,7),gaze=(-4,14),mouth='open',brow=1)
    build('ravi',(-.92,.55,0),16,**PH,head=(-6,4,0),gaze=(10,10),mouth='laugh'); build('siti',(.02,.75,.1),0,**PH,head=(-8,6,4),gaze=(4,12),mouth='smile'); build('jai',(1.0,.6,0),-14,lh=(.25,0,.64),rh=(-.25,-.25,1.35),head=(-10,-4,0),gaze=(0,14),mouth='open',brow=1)
    camera((.05,-3.85,1.25),(0.03,0,1.2),39,3.2,(0,-.3,1.3))
def s2(r): # trail, line of hikers
    fog('#bcd9ae',5,24,.85); sky(hexc('#dff0c8'),hexc('#bcd9ae'),1,amb=.5); path=lambda y:0; h=lambda x,y:.09*N(x,y,.7)+max(0,abs(x-path(y))-1.8)*.22+max(0,y)*.07
    ground(h,soil()); litter(h,r,700); jungle(h,r,lambda y:0,2.0,dens=1.25); rays(11,r,spread=3.5,st=.12)
    for i in range(9): a=r.uniform(-1,3); tube([(-1.3,a+i*.9-1,h(-1.3,a+i*.9-1)-.02),(0,a+i*.9-.8,h(0,a+i*.9-.8)+.02),(1.4,a+i*.9-1.2,h(1.4,a+i*.9-1.2)-.03)],[.05,.04,.05],mat('root','#5b4330',.9,bump=.7,bscale=16),n=16)
    light('SUN',(-3,9,9),(0,0,0),6,(1,.88,.6),angle=.05); light('AREA',(2,-4.5,3),(0,1,1),240,(1,.93,.82),2.5)
    for k,x,y,w,a in(('pakman',-.46,-.35,WALK,dict(lh=(.36,-.2,.88),rh=(-.27,.12,.72),poles=('L',),mouth='smile')),('arif',.52,.7,WALK2,dict(**PH,mouth='open',head=(-5,-8,0))),('siti',-.06,2.0,WALK,dict(**PH,mouth='smile',head=(0,14,0))),('ravi',1.55,3.2,WALK2,dict(lh=(.27,.12,.74),rh=(-.36,-.2,.92),poles=('R',),mouth='laugh')),('mei',-1.75,3.2,WALK,dict(**PH,mouth='open')),('jai',.28,4.6,WALK2,dict(**PH,mouth='open'))):
        build(k,(x,y,h(x,y)),-x*9,**w,**a)
    camera((0,-3.4,1.0),(.0,.8,1.25),31,3.5,(-.4,-.3,1.3))
def s3(r): # river crossing
    fog('#c9dfb8',6,26,.8); sky(hexc('#e4f2d2'),hexc('#c9dfb8'),1,amb=.6); h=lambda x,y:-.75+.1*N(x,y,.7)+max(0,abs(x+.0)-2.4)*.5+max(0,y-7)*.25
    ground(h,soil('bed','#6b4a28','#8a7a4a')); jungle(h,r,lambda y:0,3.1,dens=1.1); rays(8,r,st=.12)
    W=lambda x,y:.022*N(x*1.0,y*.55,2.2)+.03*N(x,y*.5,1); n=lambda:0
    w=mat('water','#3f4a22',.06,color2='#6e5a26',nscale=.9,bump=.35,bscale=5,coat=1); ground(W,w,(-5,5),(-5,14),150)
    fm=mat('foam','#ffffff',.6,emit=.15)
    R=[(-1.5,-1.6,.55),(1.55,-1.0,.7),(-1.2,3.0,.7),(1.7,2.2,.6),(.9,4.2,.7),(-.9,5.4,.8),(1.9,.5,.4),(-2.2,-.2,.5),(.2,6.8,1.1),(-1.0,-2.6,.35)]
    for i,(x,y,s) in enumerate(R):
        inst('rock%d'%(i%4),rock(i%4),(x,y,-.05),(0,0,i),s)
        for k in range(60): a=r.uniform(0,6.28); q=s*r.uniform(.88,1.15); t=r.uniform(.008,.035); ell((x+math.cos(a)*q,y+math.sin(a)*q*.85,.005),(t*1.6,t,t*.35),fm,seg=10,rings=6)
    rp=mat('rope','#d8c79a',.9,bump=.6,bscale=90); y0=.0
    tube([(-3.2,1.2,1.2),(-1.2,.26,.76),(0,-.40,.67),(1.2,.28,.72),(3.4,1.6,1.25)],[.016,.016],rp,n=60,sides=8)
    for k,x,y,a in(('arif',.0,-.1,dict(lh=(.25,-.30,1.06),rh=(-.23,-.30,1.07),mouth='strain',lean=6,side=-4,head=(2,-8,4),gaze=(-8,-6),brow=-.4)),('siti',-.86,.55,dict(lh=(.2,-.36,1.17),rh=(-.2,-.34,1.22),mouth='worry',brow=1,head=(8,10,0),gaze=(6,-14))),('jai',.92,.62,dict(lh=(.2,-.36,1.08),rh=(-.2,-.38,1.07),mouth='open',brow=1,head=(0,-12,-5)))):
        build(k,(x,y,-.40),0,'trail',**a)
        for i in range(90): t=r.uniform(0,6.28); q=.2+abs(r.gauss(0,.1)); e=r.uniform(.006,.026); ell((x+math.cos(t)*q,y+math.sin(t)*q*.85,.006),(e*1.6,e,e*.45),fm,seg=10,rings=6)
        for i in range(12): t=r.uniform(3.5,6); q=r.uniform(.25,.5); ell((x+math.cos(t)*q,y+math.sin(t)*q,r.uniform(.06,.3)),r.uniform(.006,.016),mat('drop','#eaf6f8',.05,emit=.2),seg=8,rings=6)
    build('ravi',(-1.12,2.9,-.05),14,lh=(.24,-.1,.7),rh=(-.36,-.1,1.7),mouth='laugh')
    light('SUN',(-3,8,10),(0,0,0),6,(1,.9,.66),angle=.05); light('AREA',(2,-5,3.2),(0,0,1),260,(1,.95,.86),2.5)
    camera((.1,-3.6,1.12),(0,0,.80),36,3.2,(0,-.2,.9))
def s4(r): # ladder, seen from above
    fog('#bcd3ac',4,17,.85); sky(hexc('#cfe0bd'),hexc('#bcd3ac'),1,amb=.7); sl=1.35
    h=lambda x,y:y*sl+.16*N(x,y,.8)+max(0,abs(x)-1)*.35
    ground(h,soil('cliff','#6e4224','#4a4a26'),(-11,11),(-12,6),180); 
    for i in range(700):
        a=r.uniform(-4,4); c=r.uniform(-6,2); k=r.choice(['#8a5a2e','#6a4426','#a8763a']); inst('lit'+k,lambda k=k:mesh('lit',*leafdata(.16,.075,.25,4),mat('lit'+k,k,.75,var=1)),(a,c,h(a,c)+.02),(.8+r.uniform(-.3,.3),r.uniform(-.4,.4),r.uniform(-.8,.8)),r.uniform(.7,1.5))
    for i in range(130):
        s=r.choice((-1,1)); a=s*(1.05+abs(r.gauss(0,1))*1.4); c=r.uniform(-7,1.6); k=r.random(); j=r.randrange(3); q=r.uniform(.45,.85)
        if k<.5: inst('fern%d'%j,fern(j),(a,c,h(a,c)),(.3,0,r.uniform(0,6)),q)
        elif k<.75: inst('broad%d'%j,broad(j),(a,c,h(a,c)),(.3,0,r.uniform(0,6)),q)
        else: inst('bush%d'%j,bush(j),(a,c,h(a,c)),(0,0,r.uniform(0,6)),q)
    for i in range(120): a=r.uniform(-7,7); c=r.uniform(-9,-3.2); j=r.randrange(5); inst('bush%d'%j,bush(j),(a+(1.4 if a>0 else -1.4),c,h(a,c)),(0,0,r.uniform(0,6)),r.uniform(.7,1.5))
    for i in range(34): a=r.uniform(-8,8); c=r.uniform(-9,-5); j=r.randrange(3); inst('trunk%d'%j,trunk(j),(a+(1.8 if a>0 else -1.8),c,h(a,c)-.3),(r.uniform(-.08,.08),r.uniform(-.08,.08),i),r.uniform(1,1.8)); j=r.randrange(5); inst('bush%d'%j,bush(j),(a+(1.8 if a>0 else -1.8),c,h(a,c)+r.uniform(7,13)),(0,0,i),r.uniform(1.5,2.6))
    al=mat('alu','#c9ced2',.32,metal=.85,bump=.25,bscale=60); d=V((0,1,sl)).normalized(); nr=V((0,-sl,1)).normalized(); O=V((0,0,.05))+nr*.26
    for s in(-1,1): 
        a=O+d*-5.5+V((s*.27,0,0)); b=O+d*1.35+V((s*.27,0,0)); o=box((a+b)/2,(.05,.09,(b-a).length),al,bev=.012); o.rotation_euler=(-math.atan2(1,sl),0,0)
    for i in range(24): p=O+d*(-5.4+i*.29); o=box(p,(.52,.10,.035),al,bev=.008); o.rotation_euler=(0,0,0)
    rp=mat('rope','#4f8f8a',.9,bump=.6,bscale=90)
    for s in(-1,1): tube([O+d*1.0+V((s*.27,0,0)),V((s*.8,.95,h(s*.8,.95)+.25)),V((s*1.7,1.3,h(s*1.7,1.3)+.1))],[.018,.018],rp,n=16,sides=8)
    # climbers face the slope (+Y): rot 180
    def climb(k,t,**a):
        p=O+d*t; ft=p+nr*.05; z=ft.z; build(k,(0,ft.y-.12,z),180,lf=(.12,-.10,.0),rf=(-.12,-.24,.36),hip=.60,lean=16,lh=(.19,-.46,1.06),rh=(-.19,-.62,1.36),knee=(.0,-1,.4),pole_l=(.8,.5,-.4),pole_r=(-.8,.5,-.4),**a)
    climb('arif',-1.55,head=(-52,0,0),gaze=(0,14),mouth='strain',brow=.3); climb('mei',-3.55,head=(-50,8,0),gaze=(0,14),mouth='worry',brow=1); climb('ravi',-5.5,head=(-48,-6,0),gaze=(0,12),mouth='open',brow=1)
    light('SUN',(-4,3,10),(0,-1,0),4.5,(1,.92,.75),angle=.06); light('AREA',(1.6,3.2,4.6),(0,-.8,-.4),330,(1,.94,.84),2.5)
    camera((.75,-.70,2.95),(-.02,-1.95,-.35),27,4,(0,-1.3,.6),roll=.06)
def s5(r): # storm
    fog('#6f8790',3,17,.9); sky(hexc('#7d949c'),hexc('#6f8790'),1,amb=.75); path=lambda y:.3*math.sin(y*.5); h=lambda x,y:.09*N(x,y,.7)+max(0,abs(x-path(y))-.9)*.22
    m=mat('wet','#4a3322',.25,bump=.7,bscale=6,color2='#2f2a1e',nscale=1.4,coat=.6); ground(h,m); jungle(h,r,path,1.7,dens=1.1)
    for i in range(7): x=r.uniform(-1.1,1.1); y=r.uniform(-2.2,3); ell((x,y,h(x,y)-.0),(r.uniform(.25,.5),r.uniform(.15,.3),.03),mat('pud','#71858c',.04,coat=1))
    build('siti',(-.42,-.1,0),10,'rain',**WALK,lh=(.24,-.34,1.0),rh=(-.13,-.42,1.42),mouth='worry',brow=1,head=(12,8,-6),lid=.72); build('arif',(.36,.05,0),-8,'rain',**WALK2,lh=(.12,-.42,1.5),rh=(-.3,-.36,1.08),mouth='strain',brow=-.4,head=(10,-6,4),lid=.75)
    build('mei',(-.98,1.25,0),6,'rain',**WALK2,lh=(.2,-.3,.95),rh=(-.2,-.3,.95),mouth='worry',brow=1,head=(8,0,0),lid=.8); build('pakman',(1.0,1.35,0),-8,'rain',**WALK,lh=(.3,-.25,.95),rh=(-.2,-.3,.95),poles=('L',),mouth='smile',head=(6,0,0)); build('jai',(.05,2.1,0),0,'rain',**WALK,lh=(.2,-.3,1),rh=(-.2,-.3,1),mouth='worry',head=(6,0,0))
    light('AREA',(-3,4,6),(0,0,.8),620,(.78,.9,1),3); light('AREA',(2.5,-4,3.5),(0,0,1.1),300,(.9,.95,1),2.5); c=(.0,-3.7,.95); t=(0,0,1.05); rainfx(r,c,t,460,1.3,wind=.35)
    camera(c,t,36,3.5,(0,-.2,1.2),roll=-.06)
def s6(r): # mud
    fog('#cddcb0',5,24,.8); sky(hexc('#e2eecb'),hexc('#cddcb0'),1,amb=.6); path=lambda y:0; h=lambda x,y:.07*N(x,y,1.1)+.05*N(x,y,3)+max(0,abs(x)-1.5)*.2-.05
    m=mat('mud','#5e3b20',.22,bump=.9,bscale=5,color2='#7b5230',nscale=1.8,coat=.5); ground(h,m,n=230); jungle(h,r,path,2.0); rays(7,r)
    for i in range(6): x=r.uniform(-1.3,1.3); y=r.uniform(-1.6,2); ell((x,y,h(x,y)),(r.uniform(.2,.45),r.uniform(.12,.25),.025),mat('mpud','#6e5a3a',.05,coat=1))
    build('jai',(.27,-.05,-.17),-24,mud=.50,lf=(.13,-.22,-.12),rf=(-.12,.18,-.10),hip=.46,lean=14,lh=(.42,-.2,.95),rh=w2l('jai',.27,-.05,-.17,-24,(.0,-.40,.80))[0],mouth='worry',brow=1.2,head=(-4,-22,6),gaze=(-14,0)); build('arif',(-.39,.05,0),32,mud=.34,lf=(.12,-.3,-.03),rf=(-.13,.26,-.02),hip=.55,lean=-14,lh=w2l('arif',-.39,.05,0,32,(-.06,-.40,.83))[0],rh=w2l('arif',-.39,.05,0,32,(-.10,-.45,.74))[0],mouth='laugh',head=(6,14,-6),gaze=(12,-4))
    build('ravi',(-.95,1.3,-.05),14,mud=.36,**PH,mouth='laugh',lid=.7); build('siti',(.1,1.6,-.05),0,mud=.3,lh=(.2,-.2,.9),rh=(-.05,-.27,1.27),mouth='laugh',lid=.7); build('mei',(1.05,1.45,-.05),-12,mud=.3,lh=(.2,-.3,1.25),rh=(-.2,-.3,1.25),mouth='open',brow=1)
    mm=mat('blob','#5a3820',.3,coat=.4)
    for i in range(46): a=r.uniform(0,6.28); q=r.uniform(.2,.75); ell((.42+math.cos(a)*q,-.15+math.sin(a)*q*.6,r.uniform(0,.45)*(1-q*.7)),r.uniform(.008,.032),mm,seg=10,rings=7)
    light('SUN',(-3,8,9),(0,0,0),5.5,(1,.88,.62),angle=.05); light('AREA',(2.5,-5,3.2),(0,0,1),320,(1,.93,.82),2.5)
    camera((.05,-3.4,1.0),(-.03,0,.92),36,3.2,(0,-.2,1))
def s7(r): # camp
    fog('#1d3350',5,22,.8); sky(hexc('#0b1734'),hexc('#1f3a5c'),1,amb=.35); path=lambda y:0; h=lambda x,y:.06*N(x,y,.8)+max(0,abs(x)-2.4)*.2
    ground(h,soil()); litter(h,r,300); jungle(h,r,path,2.7,y=(1,16),dens=.8,trees=22,canopy=False); tent((-1.35,2.2,0),32,'#e08a2c',.5); tent((1.4,2.5,0),-34,'#3f9a8a',.35)
    sm=mat('star','#ffffff',.5,emit=9)
    for i in range(190): a=r.uniform(-9,9); ell((a,19.5,r.uniform(3.5,15)),r.uniform(.008,.026),mat('star2','#ffffff',.5,emit=9) ,seg=6,rings=4)
    FOG['max']=0; mn=mat('moon','#fff6d8',.8,emit=2.6); ell((1.9,14,7.9),.5,mn); FOG['max']=.8
    lg=mat('log','#5d4028',.9,bump=.8,bscale=14); F=V((0,-.55,.05))
    for i in range(6): a=i*1.047; tube([F+V((math.cos(a)*.27,math.sin(a)*.27,0)),F+V((0,0,.22))],[.035,.028],lg,n=4,sides=9)
    for i in range(11): a=i*.571; inst('rock%d'%(i%4),rock(i%4),F+V((math.cos(a)*.38,math.sin(a)*.38,0)),(0,0,i),.085)
    FOG['max']=0
    for i in range(9): x=r.uniform(-.1,.1); y=r.uniform(-.1,.1); q=r.uniform(.25,.5)*(1-3*abs(x)); tube([F+V((x,y,.05)),F+V((x*1.3+.02,y,.05+q*.5)),F+V((x*.4,y*.4,.08+q))],[.05,.065,.002],mat('fl%d'%(i%3),['#ff7a18','#ffb52e','#ffe08a'][i%3],.5,emit=[1.6,2.2,2.6][i%3]),n=12)
    for i in range(16): ell(F+V((r.uniform(-.4,.4),r.uniform(-.3,.3),r.uniform(.5,1.9))),r.uniform(.004,.009),mat('ember','#ff9a3a',.5,emit=12),seg=6,rings=4)
    FOG['max']=.8
    sit=dict(hip=.30,lf=(.12,-.42,0),rf=(-.12,-.42,0),knee=(0,-.4,1),pack=False); mug=mat('mug','#d9dde0',.3,metal=.7)
    def cup(p): lathe([(p[2]-.045,.032,.032),(p[2]+.045,.036,.036)],mug,None,seg=20,cy=0).location=(p[0],p[1],0)
    for k,x,y,ro,a in(('arif',-.72,.02,28,dict(lh=(.08,-.32,.62),rh=(-.08,-.34,.62),mouth='laugh',lid=.8,head=(0,10,0),gaze=(6,-6))),('siti',-.22,.62,8,dict(lh=(.09,-.3,.6),rh=(-.09,-.3,.6),mouth='smile',head=(2,-6,5),gaze=(0,-8))),('ravi',.42,.64,-10,dict(lh=(.33,-.3,.95),rh=(-.1,-.36,.55),mouth='laugh',lid=.75)),('mei',.92,.05,-34,dict(lh=(.08,-.32,.6),rh=(-.08,-.32,.6),mouth='open',head=(0,-8,-5)))):
        build(k,(x,y,.02),ro,'trail',**sit,**a); q=Matrix.Rotation(rad(ro),3,'Z')@V((0,.02,0)); tube([(x+q.x-.32*math.cos(rad(ro)),y+q.y-.32*math.sin(rad(ro)),.10),(x+q.x+.32*math.cos(rad(ro)),y+q.y+.32*math.sin(rad(ro)),.10)],[.11,.11],lg,n=6,sides=16)
    light('POINT',F+V((0,-.02,.5)),(0,0,0),62,(1,.55,.22),.16); light('AREA',(3,3,7),(0,0,0),190,(.5,.68,1),3); light('AREA',(-.5,-4,2.2),(0,0,.7),50,(1,.75,.5),2)
    camera((0,-3.75,1.05),(0,0,.98),33,3.2,(0,0,.8))
def ridge(h,r,x=(-6,6),y=(-4,8),n=320,clear=.6,path=lambda y:0):
    for i in range(n):
        a=r.uniform(*x); c=r.uniform(*y); 
        if abs(a-path(c))<clear: continue
        j=r.randrange(5)
        def gb(): 
            q=random.Random(1); return mesh('tuft',*merge([xf(leafdata(q.uniform(.2,.4),.022,.5,4,.02),(q.uniform(-.06,.06),q.uniform(-.06,.06),0),(q.uniform(.7,1.4),0,q.uniform(0,6.28))) for _ in range(26)]),mat('grass','#a08a3c',.7,var=1,transl=.3))
        if r.random()<.68: inst('tuft',gb,(a,c,h(a,c)-.02),(0,0,r.uniform(0,6)),r.uniform(.7,1.3))
        else: inst('hb%d'%(j%2),lambda j=j:mesh('hb',*merge([xf(leafdata(.3,.14,.4,4),V((math.sin(k*2.4)*.6,math.cos(k*2.4)*.6,.1+.7*((k*7)%50)/50))*random.Random(k).uniform(.4,1),(.5,0,-k*2.4)) for k in range(150)]),mat('hbm%d'%(j%2),['#5f7a34','#8a7a34'][j%2],.5,var=1,transl=.3)),(a,c,h(a,c)-.05),(0,0,r.uniform(0,6)),r.uniform(.35,.6))
def s8(r): # ridge, peak revealed
    fog('#bcd4ea',14,190,.86); sky(hexc('#2f84dc'),hexc('#cfe6f6'),1.35,amb=.8); path=lambda y:.28+.55*math.sin(y*.42); h=lambda x,y:-.006*y*y*(y>0)-.05*max(0,abs(x-path(y))-1)**2+.12*N(x,y,.5)
    ground(h,mat('heath','#7a5a34',.95,bump=.8,bscale=10,color2='#6a6a32',nscale=1.3),(-14,14),(-6,16),170); ridge(h,r,(-6,6),(-3,10),560,.55,path)
    v=[];f=[]
    for i in range(41): y=-5+i*.4; v+=[(path(y)-.24-.16*N(y,1,2),y,h(path(y)-.3,y)+.03),(path(y)+.24+.16*N(y,5,2),y,h(path(y)+.3,y)+.03)]
    mesh('path',v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(40)],mat('sand','#a88a66',.95,bump=.9,bscale=9,color2='#c4ab88',nscale=2.5))
    mm=mat('mtn','#3f6b3a',.95,color2='#6a7a3c',nscale=.06,bump=.6,bscale=.6); mountain(6,130,120,66,mm,14,-34,190); mountain(-62,150,60,52,mm,8,-32); mountain(75,170,70,50,mm,5,-32); mountain(-25,75,38,30,mm,11,-34)
    clouds(r,60,(-70,70),(38,100),(-22,-9),(8,15)); clouds(r,7,(-46,-22),(85,100),(6,18),(5,9),.5); clouds(r,6,(26,52),(85,100),(0,14),(5,9),.5); clouds(r,12,(-120,120),(190,230),(40,95),(9,18),.45)
    for k,y,ro,a in(('arif',.0,172,dict(**WALK,rh=(-.42,-.42,1.42),lh=(.27,.1,.74))),('siti',1.25,186,dict(**WALK2,lh=(.2,-.25,.9),rh=(-.2,-.25,.9))),('ravi',2.6,178,dict(**WALK,lh=(.42,-.1,1.72),rh=(-.42,-.1,1.72))),('jai',4.0,184,dict(**WALK2,**PH))): x=path(y); build(k,(x+(.12 if k=='arif' else 0),y,h(x,y)+.02),ro,'summit',**a)
    build('mei',(-.60,-.1,h(-.60,-.1)),28,'summit',lh=(.30,-.24,1.28),rh=(-.22,-.05,.66),mouth='laugh',head=(-2,8,5),gaze=(6,0),brow=1)
    light('SUN',(-6,-3,8),(0,0,0),4.6,(1,.92,.78),angle=.02); light('AREA',(2,-5,3),(0,0,1),120,(1,.95,.88),3)
    camera((.15,-3.3,1.75),(.05,4,1.72),31,8,(0,0,1.2))
def summit(r,sea=True):
    h=lambda x,y:.07*N(x,y,.8)-.03*max(0,math.hypot(x,y-.5)-3)**1.7
    ground(h,mat('top','#cdb394',.95,bump=.9,bscale=9,color2='#a98a68',nscale=1.2),(-12,12),(-6,14),150); ridge(h,r,(-7,7),(1.7,7),330,-1); ridge(h,r,(-6,6),(-2.6,1.8),110,1.9)
    for i in range(16): a=r.uniform(-4,4); c=r.uniform(-2,3); q=r.uniform(.05,.2); inst('rock%d'%(i%4),rock(i%4),(a,c,h(a,c)),(0,0,i),q) if abs(a)>1.2 else None
    mm=mat('mtn','#3f6b4a',.95,color2='#5f7a44',nscale=.06,bump=.6,bscale=.6)
    mountain(-48,120,50,42,mm,3,-42); mountain(50,140,60,46,mm,8,-42); mountain(5,190,80,46,mm,5,-42); clouds(r,95,(-90,90),(26,150),(-24,-15),(9,17))
    return h
def s9(r): # flag at the peak
    fog('#f2dcc0',14,220,.85); sky(hexc('#2f7fd8'),hexc('#ffe6c4'),1.55,amb=.8); h=summit(r); sign((.50,1.7,.12),-5,1.27)
    build('arif',(-.42,-.35,h(-.42,-.35)),14,'summit',lf=(.16,-.24,.02),rf=(-.15,.2,0),hip=.57,lean=4,rh=w2l('arif',-.42,-.35,0,14,(-.735,-.56,1.12))[0],lh=(.36,-.12,1.74),pole_r=(-1,.1,-.4),mouth='laugh',brow=1.2,head=(-13,10,-5),gaze=(12,14))
    b=V((-.76,-.60,.0)); flag(b,V((-.71,-.54,3.12)),1.5,ph=.6)
    build('ravi',(1.18,.65,h(1.18,.65)),-14,'summit',lh=(.40,-.1,1.80),rh=(-.36,-.12,1.74),mouth='laugh',lid=.7,brow=1); build('mei',(.42,.55,h(.42,.55)),-6,'summit',lh=(.12,-.24,1.15),rh=(-.10,-.24,1.15),mouth='open',brow=1.3,head=(-10,-10,4),gaze=(-10,14)); build('siti',(-1.08,.75,h(-1.08,.75)),14,'summit',lh=(.34,-.1,1.66),rh=(-.34,-.1,1.62),mouth='laugh',lid=.75,brow=1)
    light('SUN',(-6,-4,6),(0,0,1),4.8,(1,.86,.64),angle=.02); light('AREA',(3,-5,3),(0,0,1.2),170,(1,.95,.88),3); light('AREA',(3,4,4),(0,0,1.5),260,(1,.8,.55),2)
    camera((-.02,-4.6,1.35),(.05,0,1.62),32,5,(-.3,-.4,1.4))
def s10(r): # group photo, sea of cloud
    fog('#f7cfa0',14,230,.88); sky(hexc('#3f86d8'),hexc('#ffd596'),1.55,amb=.8); h=summit(r); sign((0,1.55,.10),0,1.27)
    ys=[('siti',-1.12,.1,14,dict(rh=(-.34,-.1,1.66),lh=(.22,-.18,.95),mouth='laugh',lid=.8)),('jai',-.66,.75,8,dict(rh=(-.4,-.1,1.72),lh=(.3,-.1,1.2),mouth='open',brow=1)),('mei',.92,.08,-8,dict(lh=(.30,-.24,1.28),rh=(-.22,-.1,.95),mouth='laugh',lid=.85)),('ravi',1.42,.7,-14,dict(lh=(.42,-.08,1.74),rh=(-.28,-.14,1.2),mouth='laugh',lid=.75)),('pakman',.44,.75,-2,dict(lh=(.27,-.05,.62),rh=(-.2,-.32,1.22),mouth='smile'))]
    ell((0,1.25,-.15),(2.6,1.0,.38),mat('top'),seg=60,rings=30)
    for k,x,y,ro,a in ys: build(k,(x,y,h(x,y) if y<.5 else .15),ro,'summit',**a)
    build('arif',(-.10,-.15,h(-.1,-.15)),4,'summit',rh=(-.27,-.2,1.12),lh=(.36,-.1,1.72),mouth='laugh',brow=1,head=(-3,0,-4)); flag((-.40,-.38,0),(-.42,-.32,3.15),1.45,ph=1.5)
    light('SUN',(-7,-4,4.5),(0,0,1),4.8,(1,.78,.5),angle=.03); light('AREA',(3,-5,3),(0,0,1.2),230,(1,.92,.82),3); light('AREA',(3,5,4),(0,0,1.5),320,(1,.72,.45),2)
    camera((.0,-5.4,1.6),(0,0,1.85),32,8,(0,0,1.3))
if __name__=='__main__':
    n,out,w,h,s=sys.argv[1:6]; reset(); globals()['s'+n](random.Random(int(n)*17+1)); render(out,int(w),int(h),int(s))
