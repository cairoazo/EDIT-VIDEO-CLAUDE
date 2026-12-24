import sys; sys.path.insert(0,'/tmp/gaji')
from scene import *; import json
FPS=24; LIP=np.load(S+'lip.npz')  # open,wide per frame (720)
PI=math.pi; sin=math.sin
def cl(x,a=0,b=1): return max(a,min(b,x))
def sm(t,a,b): x=cl((t-a)/(b-a)); return x*x*(3-2*x)
def back(t,a,b,o=1.9): x=cl((t-a)/(b-a))-1; return 1+(o+1)*x**3+o*x*x
def mix(a,b,x):
    if isinstance(a,(tuple,list)): return tuple(mix(p,q,x) for p,q in zip(a,b))
    return a+(b-a)*x
def kf(t,*k): # smooth keys (time,value)
    if t<=k[0][0]: return k[0][1]
    for (a,u),(b,v) in zip(k,k[1:]):
        if t<=b: return mix(u,v,sm(t,a,b))
    return k[-1][1]
def H(p,d,n,k,e): return dict(p=p,d=d,n=n,k=k,e=e)
def mixH(a,b,x): 
    r={q:mix(a[q],b[q],x) for q in('p','d','n','e')}; r['k']=b['k'] if x>.5 else a['k']; return r
def blink(t,times,lid): 
    for b in times:
        d=abs(t-b)
        if d<.10: lid=mix(-14,lid,d/.10)
    return lid
BL=[.5,3.9,5.25,7.7,10.9,12.55,16.2,19.5,21.0,22.7,24.5,26.3,27.6,29.2]
def talk(f,rest,style):
    """style: w,c multipliers. returns mouth,jaw"""
    o=float(LIP['open'][f]); wd=float(LIP['wide'][f]); w0,c0=rest; big=style.get('big',1)
    w=mix(w0,style.get('w',.10)*(.72+.5*wd),min(1,o*3)); h=o*.115*big; c=mix(c0,style.get('c',1.2),min(1,o*2))
    return (w,.004+h*.28,.004+h*.72,c),cl(o*.95*big)
REST_L=H((.33,-.12,.0),(.1,-1,-.1),(0,0,-1),'open',(.7,.3,-.2)); REST_R=H((-.33,-.12,.0),(-.1,-1,-.1),(0,0,-1),'open',(-.7,.3,-.2))
HOLD_R=H((-.12,-.38,.12),(.18,-.3,1),(0,1,.3),'hold',(-.6,.1,-.3))
TAP_L=H((.13,-.40,.17),(-.35,.1,.9),(0,1,0),'point',(.6,.1,-.3))
SIT=DEF['legs']; STAND=(((-.12,-.05,-.27),(-.13,.0,-.52)),((.12,-.05,-.27),(.13,.0,-.52)))
def phonecam(t,scrn,dx=0,rot=(0,0,0),hand=True,push=0):
    """insert: big phone near camera with hand behind"""
    m=M.Translation((dx,-1.05,1.30))@Euler(rot).to_matrix().to_4x4()
    d=dict(phone=('world',m),scr=scrn,plight=.15,cam=((0,-1.72+push,1.31),(0,0,1.29)),lens=50,fstop=1.6,focus=(dx,-1.05,1.3),root=(0,.35,.62))
    return d
def flynote(i,t,t0,src,spread=1,up=1.6,dirn=None):
    a=t-t0
    if a<0 or a>1.7: return None
    rg=np.random.default_rng(100+i); r=rg.random(6)*2-1
    vx,vy,vz=(.45+.9*abs(r[0]))*(1 if i%2 else -1)*spread,-.35-.35*abs(r[1]),up*(1+.25*r[2])
    e=(1-math.exp(-2.2*a))/2.2
    l=(src[0]+(.24 if i%2 else -.24)*(spread==1.0)+vx*e+.05*sin(a*7+i),src[1]+vy*e,src[2]+vz*e-.38*a*a)
    return (l,(1.2*r[3]+a*4*r[4],a*3*r[5],r[0]*2+a*3*r[3]),cl(a*7)*.8)
def lattice(ns): return [n for n in ns if n]
def frame(f):
    t=f/FPS; br=.006*sin(t*2.4); lid=lambda v:blink(t,BL,v); shot=None
    if t<1.55:   # 1a relaxing
        m,j=talk(f,(.10,1.9),{}); bz=sm(t,.62,.68)-sm(t,1.0,1.1); b=bz*.012*sin(t*95)
        up=sm(t,.72,1.05)
        L=mixH(H((.30,.12,.62),(-.55,.45,.6),(0,-1,.2),'open',(.72,.1,.55)),H((.31,-.05,.10),(.1,-1,.2),(0,0,-1),'open',(.7,.2,0)),up)
        R=mixH(H((-.20,-.33,.02),(.1,-.75,.55),(0,.6,1),'hold',(-.7,.1,-.3)),HOLD_R,up); R['p']=(R['p'][0]+b,R['p'][1],R['p'][2]+b)
        return dict(lean=mix(-.32,-.12,up)+br,head=(mix(-.12,.24,up),mix(.05*sin(t*2),-.10,up),mix(.12,0,up)),lid=lid(mix(20,50,up)),low=mix(-38,-52,up),gaze=(mix(.1,-.10,up),mix(0,-.30,up)),
          mouth=mix((.11,.004,.004,2.4),(.05,.012,.018,.5),up),cheek=mix(.7,.1,up),browh=mix(.0,.8,up),L=L,R=R,phone=('hand',-1,(0,0,0)),scr='idle' if t<.66 else 'gaji',
          legs=(((-.13,-.42,.05),(-.12,-.50,-.50)),((.10,-.43,.10),(-.02,-.66,-.30+.02*sin(t*5)))),cam=((.42-.05*t,-2.75+.12*t,1.52),(0,.1,1.14)),shake=(0,0))
    if t<2.35:   # 1b phone insert
        a=t-1.55; return {**phonecam(t,'gaji',.0,(0,.04*sin(a*60)*math.exp(-a*7),.10*(1-a)),push=.05+.16*sm(a,0,.8)),'lid':60,'mouth':(.13,.02,.09,2.2),'jaw':.7,'browh':1,'R':H((.0,-.2,.2),(0,-1,.2),(0,0,-1),'open',(-.7,.3,0))}
    if t<5:      # 1c jump
        a=t-2.35; m,j=talk(f,(.13,2.3),dict(w=.14,c=2.3,big=1.15))
        per=.62; ph=(a%per)/per; amp=kf(a,(0,1),(1.24,1),(1.9,.35),(2.65,.12)); hop=4*ph*(1-ph)*amp; ld=max(0,1-min(ph,1-ph)*7)*amp
        arm=sin(a*2*PI/per)*.05; tw=.10*sin(a*PI/per)*amp
        L=H((.40,-.06,.68+arm+.05*hop),(.35,0,1),(0,-1,0),'fist',(.75,-.05,.35)); R=H((-.40,-.06,.68-arm+.05*hop),(-.35,0,1),(0,-1,0),'hold',(-.75,-.05,.35))
        k=.16*hop; legs=(((-.15,-.12-.18*hop,-.27+k*.6),(-.18,.08+.10*hop,-.52+k*.8)),((.15,-.12-.10*hop,-.27+k*.6),(.18,.08+.14*hop,-.52+k*.7)))
        z=sm(a,.9,2.35); hz=.62+.40*hop
        return dict(root=(0,-.25,hz),sq=1-.09*ld+.05*hop,lean=-.06,twist=tw,roll=.05*tw,head=(-.10+.04*hop,-tw*.4,.09*sin(a*PI/per)*amp),lid=lid(50),low=-34-8*(1-j),gaze=(0,.05),mouth=m if m[1]>.008 else (.14,.012,.06,2.3),jaw=max(j,.45),cheek=1,browh=.9,
          L=L,R=R,phone=('hand',-1,(0,0,0)),scr='gaji',plight=.1,legs=legs,toe=.35*hop,cam=(mix((0,-4.2,1.30),(.0,-2.25,1.72),z),mix((0,0,1.22),(0,0,1.60),z)),blush=.55)
    if t<8.0:    # 2a cards pop
        a=t-5; m,j=talk(f,(kf(a,(0,.13),(.35,.13),(.9,.06)),kf(a,(0,2.2),(.4,2.2),(1,-1.0))),dict(w=.085,c=0)); s=sm(a,.35,.75)
        C={}
        for k,t0,p,rz in(('rumah',CT[0],(-.17,-.62,2.09),.10),('kereta',CT[1],(.17,-.66,1.88),-.10),('loan',CT[2],(-.15,-.74,.98),.08)):
            if t>t0: q=back(t,t0,t0+.28); C[k]=((p[0],p[1],p[2]+.012*sin(t*3+p[0]*9)),max(.01,  .64*q),(0,-rz+.02*sin(t*4),-p[0]*.4))
        hit=sum(math.exp(-((t-c-.05)/.09)**2) for c in CT)
        gz=(0,-.25); 
        gx=kf(t,(CT[0],(0,-.28)),(CT[0]+.12,(-.38,.30)),(CT[1],(-.38,.30)),(CT[1]+.12,(.42,.18)),(CT[2],(.42,.18)),(CT[2]+.12,(-.32,-.30)),(9,(-.32,-.30)))
        return dict(lean=-.10-.05*hit+br,head=(kf(a,(0,.18),(.5,.05))-.06*hit,gx[0]*.45*s,0.03*sin(t*3)),lid=lid(mix(38,56,s)),low=mix(-36,-58,s),gaze=gx,mouth=m,jaw=j,cheek=mix(1,0,s),browh=mix(.3,1.0,s),browt=mix(0,.5,s),
          R=HOLD_R,L=mixH(REST_L,H((.30,-.22,.30),(.3,-.2,1),(0,-1,0),'open',(.7,.1,-.1)),s),phone=('hand',-1,(0,0,0)),scr='idle',cards=C,sweat=None if t<CT[2] else (.27,.20-.05*(t-CT[2])),cam=((0,-2.86+.06*a,1.54),(0,0,1.47)),shake=(.006*hit,.006*hit))
    if t<10:     # 2b crash zoom
        a=t-8.0; m,j=talk(f,(.05,-1),dict(w=.095,c=.2,big=1.25)); z=sm(a,.05,.38); ov=.05*math.exp(-max(0,a-.38)*9)*sin(max(0,a-.38)*38); tr=.006*sin(a*70)*sm(a,.4,.6)
        L=H((.255,-.20,.66),(-.35,-.05,1),(.55,.5,0),'open',(.6,-.25,.3)); R=H((-.255,-.20,.66),(.35,-.05,1),(-.55,.5,0),'open',(-.6,-.25,.3))
        return dict(lean=-.08,head=(-.02+tr,tr,0),lid=66,low=-64,gaze=(tr*2,.0),mouth=m if j>.12 else (.045,.018,.03,-.5),jaw=max(j,.25),browh=1.35,browt=.6,L=L,R=R,sweat=(-.24,.17-.06*a),blush=.15,
          cam=((0,mix(-2.7,-1.62,z)+ov,mix(1.52,1.60,z)),(0,0,mix(1.45,1.565,z))),lens=mix(50,58,z),shake=(tr*.3,0),plight=0)
    if t<17:     # scene 3 fast cuts
        E=[x for x in S3 if x[0]<=t][-1]; t0,kind,arg=E; a=t-t0
        if kind=='pay':
            press=sm(a,.16,.26)-sm(a,.36,.5); th=.26
            d=phonecam(t,('pay_' if a<th else 'done_')+arg,0,(-.10*0,.02*sin(a*30)*(a>th)*math.exp(-(a-th)*8),0),push=.12*a)
            d['notes']=lattice([flynote(i+len(arg),t,t0+th+i*.05,(.0,-1.10,1.38),.75,1.3) for i in range(12)])
            d['finger']=(.055+.02*(1-press),-1.11-.045*(1-press),1.262-.03*(1-press)); return d
        m,j=talk(f,(.06,-1.5),dict(w=.10,c=-.4,big=1.2))
        shk=.03*sin(t*38)
        if kind=='face':
            sd=arg; R=dict(HOLD_R); tp=.03*sin(t*30); L=dict(TAP_L); L['p']=(L['p'][0],L['p'][1]+tp,L['p'][2]-tp*.4)
            return dict(lean=.02+br,rz=sd*.12,head=(.06+.3*shk,shk,sd*.08),lid=62,low=-58,gaze=(sd*-.05,-.12),mouth=m if j>.1 else (.075,.012,.02,-2.2),jaw=max(j,.12),browh=1.0,browt=1.0,L=L,R=R,phone=('hand',-1,(0,0,0)),scr='idle',sweat=(.25,.19-.05*a),
              notes=lattice([flynote(i,t,t0-.4+i*.13,(-.05,-.35,1.25),1.0,1.5) for i in range(16)]),cam=((sd*.45,-2.05+.22*a,1.62),(0,0,1.50)),shake=(shk*.10,0),blush=.5)
        # wide: money everywhere, grabbing
        g=sin(t*9); L=H((.40+.04*g,-.28,.62+.12*g),(.3,-.35,1),(0,-1,.2),'open',(.75,0,.2)); R=H((-.40+.04*g,-.28,.62-.12*g),(-.3,-.35,1),(0,-1,.2),'open',(-.75,0,.2))
        N=[]
        for i in range(26):
            r=np.random.default_rng(i).random(6); w=(a*.62+r[0])%1; an=r[1]*6.28+t*1.6; rad=.35+.55*r[2]
            N.append(((math.cos(an)*rad*.95,-.25+sin(an)*rad*.55-.25,.75+1.85*w),(t*3*(r[3]-.5)+r[4]*6,t*2*(r[4]-.5),t*4*(r[5]-.5)+r[0]*6),.8*min(1,w*8,(1-w)*8)*sm(a,0,.25)))
        gx=.45*sin(t*5)
        C={}
        if t>DAP: q=back(t,DAP,DAP+.25); C['dapur']=((.0,-.95,1.0),max(.01,.72*q),(0,.05,0))
        return dict(root=(0,.05,.62),legs=STAND,lean=-.05,twist=.12*g,head=(-.08,gx*.5,.06*g),lid=62,low=-58,gaze=(gx,.12),mouth=m if j>.1 else (.09,.014,.04,-1.5),jaw=max(j,.25),browh=1.2,browt=1.0,L=L,R=R,notes=N,cards=C,sweat=(-.25,.17),cam=((0,-3.75+.25*a,1.45),(0,0,1.33)),shake=(.004*sin(t*31),.004*sin(t*27)))
    if t<18.9:   # 4a balance
        a=t-17; d=phonecam(t,'baki',0,(0,0,.06*sin(a*1.2)),push=.0+.13*sm(a,0,1.9)); d['mood']=.75; return d
    if t<24:     # 4b sad
        a=t-18.9; m,j=talk(f,(.075,-3.2),dict(w=.085,c=-1.0,big=.85)); z=sm(a,0,5.1); sg=sm(a,3.7,4.2)-sm(a,4.4,5.0)
        L=H((.150,-.27,.41-.02*sg),(-.12,-.28,1),(-.25,1,0),'fist',(.55,-.5,-.3)); R=H((-.150,-.27,.41-.02*sg),(.12,-.28,1),(.25,1,0),'fist',(-.55,-.5,-.3))
        gz=kf(a,(0,(0,-.42)),(2.6,(0,-.42)),(2.85,(0,.02)),(4.0,(0,.02)),(4.3,(0,-.35)))
        return dict(mood=.9,table=(0,-.72,.86),lean=.10+br-.03*sg,head=(.12+.05*sg,0,.10+.03*sin(a*.9)),lid=lid(27-8*sg),low=-52,gaze=gz,mouth=m,jaw=j*.8,browh=.55,browt=1.35,L=L,R=R,blush=.3,
          cam=(mix((0,-3.05,1.86),(0,-2.45,1.84),z),mix((0,-.2,1.27),(0,-.15,1.33),z)))
    # scene 5
    a=t-24; m,j=talk(f,(kf(a,(0,.07),(3.2,.08),(3.7,.12)),kf(a,(0,-1.5),(2.6,-.6),(3.5,2.0))),dict(w=.095,c=.8)); s=back(a,.45,.80,1.2)-sm(a,2.6,3.1); 
    s=max(-.1,s); sig=sm(a,2.55,2.95)-sm(a,3.05,3.4)
    L=mixH(REST_L,H((.46,-.24,.30),(.65,-.55,.55),(0,-.25,1),'open',(.55,.1,-.25)),s); R=mixH(REST_R,H((-.46,-.24,.30),(-.65,-.55,.55),(0,-.25,1),'open',(-.55,.1,-.25)),s)
    wink=sm(a,3.75,3.85)-sm(a,4.2,4.32)
    return dict(mood=mix(.45,0,sm(a,.0,2.6)),lean=-.08+br+.05*sig,sq=1+.02*s-.02*sig,head=(.03+.05*sig,0,.16*s*(1 if a<2.6 else 1)+.07*sm(a,3.2,3.8)),lid=lid(mix(34,40,sm(a,3,3.6))),low=mix(-48,-36,sm(a,3,3.6)),gaze=(0,.0),
       mouth=m,jaw=j,browh=.35+.8*max(0,s),browt=mix(.8,0,sm(a,2.6,3.4)),cheek=mix(0,.9,sm(a,3,3.6)),L=L,R=R,cam=((0,-2.95+.10*a,1.50),(0,.1,1.30)))
TM=json.load(open(S+'timing.json')); CT=TM['cards']; S3=[tuple(x) for x in TM['s3']]; DAP=TM['dapur']
def do(f):
    d=frame(f); t=f/FPS
    if d.get('table'):
        a=t-18.9; moth.location=(.02+.16*sin(a*1.7)*sm(a,.7,1.6)+.02*sin(a*9)+.18*sm(a,2.2,4.2),-.20,.13+.27*sm(a,.7,4.4)+.025*sin(a*11)); moth.rotation_euler=(.5,.3*sin(a*3),.4*sin(a*2)); k=.35+.8*abs(sin(t*30)) if a>.6 else .3
        for q,w in zip((-1,1),wings): w.rotation_euler=(0,q*k,0)
        moth.scale=(cl((a-.5)*4,.001,1),)*3
    fg=d.pop('finger',None); apply(d); 
    FE.hide_render=True
    for o in FE.children: o.hide_render=fg is None
    if fg: FE.location=fg
def fast(w=720,h=1280,spp=4):
    setup(w,h,spp); c=sc.cycles; c.denoising_quality='BALANCED'; c.denoising_prefilter='FAST'; c.use_light_tree=False; c.max_bounces=3; c.diffuse_bounces=1; c.glossy_bounces=1
# pointing hand for inserts: index tip at origin
FE=empty('finger'); fh=G('hand_point',skin,FE); B=basis((-.55,.62,.55),(-.3,.5,-.8)); tip=V((-.042,-.004,.177))
fh.matrix_local=B.to_4x4()@M.Scale(.95,4)@M.Translation(-tip)
fs=tube('fs',hoodieC,FE,3,.07); w0=B@(-tip*.95); d0=(B@V((0,0,-1))); settube(fs,[w0+d0*.0,w0+d0*.25,w0+d0*.6],[.75,1,1.15])
if __name__=='__main__':
    mode=sys.argv[1]
    if mode=='stills':
        fast(360,640,4)
        for f in map(int,sys.argv[2].split(',')): do(f); render(S+f'stl/{f:04d}.png')
    else:
        fast(); a,b,st=map(int,sys.argv[2:5])
        import time
        for f in range(a,b,st):
            o=S+f'fr/{f:04d}.png'
            if os.path.exists(o): continue
            do(f); render(o); print(f,time.time(),flush=True)
