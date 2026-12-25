"""Parametric 3D-cartoon hikers. Local space: faces -Y, feet at z=0, about 1.72 tall."""
from lib import *
import os
T=os.path.join(os.path.dirname(os.path.abspath(__file__)),'tex')
rad=math.radians
CAST={
 'arif': dict(skin='#d2976c',hair='fringe',hc='#0d0b0c',brow=1.15,eye='#3a2014',stache=1,goatee=1,wide=1.06,top='jersey',topc='#14213f',pants='#33363d',boot='#5b4030',pack='#2b3140',pack2='#c8a02c',rain='#d8342b',puff='#c8372d',beanie=None,h=1.0),
 'mei': dict(skin='#eebd98',hair='bob',hc='#3a231a',brow=.8,eye='#4a2a16',glasses='#c79a4a',lips='#c9574b',lash=1,top='tee',topc='#efe6d6',pants='#5a4334',boot='#8a5a34',pack='#3f6b4a',pack2='#e08a2c',rain='#f0b429',puff='#e58a27',beanie='#3f6b4a',h=.93,earring=1),
 'ravi': dict(skin='#8a5636',hair='curly',hc='#1c1210',brow=1.2,eye='#2a160d',beard=1,top='long',topc='#59683f',pants='#3a4a66',boot='#b8322a',pack='#7a4a2a',pack2='#d9b25a',rain='#2f8f6b',puff='#5d7140',beanie='#d9b25a',h=1.07),
 'siti': dict(skin='#dda67c',hair='hijab',hc='#d9708a',brow=.8,eye='#4a2a16',lips='#c4585a',lash=1,top='long',topc='#f0c9c4',pants='#4a4f63',boot='#7a5a6a',pack='#7b4f8f',pack2='#f0c9c4',rain='#8a5cc0',puff='#7b4f8f',beanie=None,h=.92),
 'jai': dict(skin='#e2a77c',hair='spiky',hc='#15161b',brow=1.05,eye='#27465e',top='tee',topc='#5a3226',pants='#d8cdb8',boot='#e9e4da',pack='#c4512d',pack2='#2b2b2f',rain='#2f78c4',puff='#2f6fb0',beanie=None,h=1.02),
 'pakman': dict(skin='#a86a43',hair='hat',hc='#b9b4ac',brow=1.2,eye='#2a160d',stache=2,wrinkle=1,top='long',topc='#8c7a52',pants='#4b4a3a',boot='#3a2c22',pack='#5c6240',pack2='#a89a68',rain='#7a8a3a',puff='#6a6248',beanie=None,h=.97),
}
def headfn(wide):
    def fn(p,d):
        t=max(0,-d.z); x=p.x*wide*(1-.20*t**1.6); y=p.y*(1-.10*t**2)
        ch=math.exp(-((d.z+.32)**2)/.07)*max(0,-d.y)**1.2*min(1,abs(d.x)*2.2); x*=1+.07*ch; y-=.012*ch
        y-=.02*math.exp(-((d.z+.86)**2)/.03)*max(0,-d.y+.4)
        return V((x,y,p.z))
    return fn
def build(who,loc=(0,0,0),rot=0,outfit='trail',lh=(.27,-.05,.62),rh=(-.27,-.05,.62),lf=(.1,0,0),rf=(-.1,0,0),hip=.62,lean=0,side=0,head=(0,0,0),gaze=(0,0),mouth='smile',lid=1,brow=0,mud=None,pack=True,pole_l=(.6,.7,-.2),pole_r=(-.6,.7,-.2),lfr=0,rfr=0,lfp=0,rfp=0,knee=(0,-1,.1),scale=1,lamp=False,poles=()):
    """head=(pitch,yaw,roll) deg; hands/feet are targets in character space."""
    c=CAST[who]; rnd=random.Random(who); k=who+outfit+str(mud)
    root=empty(loc=loc,rot=(0,0,rad(rot)),scale=c['h']*scale)
    skin=mat('skin'+who,c['skin'],.48,sss=.22,bump=.03,bscale=120); dk=mat('dark','#17110f',.4); white=mat('eyew','#f4f1ec',.12,coat=1,emit=.06)
    hairm=mat('hair'+who,c['hc'],.38 if c['hair']!='hijab' else .8,sheen=.3 if c['hair']=='hijab' else 0,bump=.12 if c['hair']!='hijab' else .1,bscale=40)
    pants=mat('pants'+k,c['pants'],.85,sheen=.2,bump=.25,bscale=140,mud=mud); boot=mat('boot'+k,c['boot'],.6,bump=.15,bscale=50,mud=(mud+.05) if mud else None); sole=mat('sole','#26211e',.8)
    rain=outfit=='rain'; puff=outfit=='summit'
    if rain: topm=mat('rain'+who,c['rain'],.22,coat=.5,bump=.15,bscale=9)
    elif puff: topm=mat('puff'+who,c['puff'],.42,sheen=.1,bump=.12,bscale=14)
    elif c['top']=='jersey': topm=mat('jersey',img=T+'/jersey.png',rough=.6,sheen=.15,bump=.1,bscale=150)
    else: topm=mat('top'+who,c['topc'],.85,sheen=.3,bump=.25,bscale=130)
    B=empty(root,loc=(0,0,hip),rot=(rad(lean),rad(side),0)); BM=Matrix.Translation((0,0,hip))@Euler((rad(lean),rad(side),0)).to_matrix().to_4x4()
    sh=1.02-.62  # chest-space shoulder height
    # torso (chest space, z=0 at hip)
    pr=[(-.135,.196,.166),(-.13,.200,.170),(-.04,.186,.154),(.06,.171,.137),(.16,.162,.13),(.27,.172,.13),(.36,.178,.122),(.42,.165,.108),(.465,.115,.088),(.49,.075,.072),(.52,.066,.066)]
    if puff:
        q=[]; 
        for i in range(56):
            t=i/55; z=-.13+.62*t; rx=np.interp(z,[p[0] for p in pr],[p[1] for p in pr]); ry=np.interp(z,[p[0] for p in pr],[p[2] for p in pr]); b=.016+.017*abs(math.sin(t*math.pi*7)); q.append((z,rx+b,ry+b))
        lathe(q,topm,B); lathe([(.44,.10,.095),(.50,.105,.10),(.535,.10,.097),(.54,.085,.08)],topm,B)
        tube([(0,-.158,-.1),(0,-.166,.1),(0,-.166,.28),(0,-.14,.42)],[.007]*3,mat('zip','#e8e2d4',.4),B)
    elif not rain:
        lathe(pr,topm,B,uvbox=(-.18,.18,-.10,.46)); 
        tube([(.078*math.cos(a),-.004+.078*math.sin(a),.478+.012*math.sin(a)) for a in np.linspace(0,2*math.pi,14)],[.012,.012],mat('col'+who,c['pack2'] if c['top']=='jersey' else c['topc'],.8),B)
        if who=='jai':
            tube([(0,-.128,-.06),(0,-.138,.1),(0,-.136,.3),(0,-.095,.44)],[.012,.012],topm,B,flat=.3,up=(0,1,0))
            for z in(-.02,.08,.18,.28): ell((0,-.143,z),(.010,.006,.010),mat('btn','#efe8da',.4),B,seg=10,rings=6)
    if rain:
        w=lambda a,t:(.045*math.sin(a*7)+.03*math.sin(a*11+1))*t**1.3
        P=[(.50,.07,.07,0),(.46,.125,.11,.01),(.40,.2,.17,.04),(.28,.235,.235,.07),(.1,.27,.285,.07),(-.06,.305,.325,.06),(-.15,.325,.35,.05)]
        lathe(P,topm,B,wave=w,seg=90)
    ell((0,0,-.01),(.150,.118,.12),pants,B)
    # legs
    for s,ft,yaw,pit in((1,lf,lfr,lfp),(-1,rf,rfr,rfp)):
        ft=V(ft); hipj=BM@V((s*.085,0,-.02)); ank=ft+V((0,0,.11)); kn,ank=ik(hipj,ank,.27,.27,knee)
        rr=.088 if puff or rain else .084
        tube([hipj,hipj.lerp(kn,.5),kn,kn.lerp(ank,.55),ank+V((0,0,.0))],[rr-.006,rr,.072,.066,.064],pants,root,n=22,sides=20)
        tube([ank+V((.068*math.cos(a),.068*math.sin(a),.012)) for a in np.linspace(0,2*math.pi,14)],[.013,.013],pants,root)
        F=empty(root,loc=ank-V((0,0,.11)),rot=(rad(pit),0,rad(yaw+s*8)))
        ell((0,-.05,.055),(.062,.125,.06),boot,F,fn=lambda p,d:V((p.x*(1+.1*max(0,-d.y)),p.y,p.z*(1 if d.z>0 else .5))))
        tube([(0,.02,.05),(0,.015,.15)],[.062,.066],boot,F); lathe([(0,.066,.132),(.012,.07,.136),(.032,.066,.131)],sole,F,cy=-.05,seg=30)
        for i in range(3): tube([(-.03,-.075+.022*i,.1+.014*i),(0,-.083+.022*i,.112+.014*i),(.03,-.075+.022*i,.1+.014*i)],[.006,.006],mat('lace'+who,c['pack2'],.7),F,n=6,sides=6)
    # arms
    for s,hd,pole in((1,lh,pole_l),(-1,rh,pole_r)):
        S=BM@V((s*.165,0,sh)); el,H=ik(S,hd,.225,.215,pole); d=(H-el).normalized()
        long=puff or rain or c['top']=='long'
        am=mat('sleeve',img=T+'/sleeve.png',rough=.6,sheen=.15) if (topm.name.startswith('jersey')) else topm
        if puff:
            n=40; pts=crom([S,S.lerp(el,.5),el,el.lerp(H,.5),H-d*.03],n); R=[.066-.014*i/n+.011*abs(math.sin(i/n*math.pi*7)) for i in range(n)]; tube(pts,R,am,root,n=n,sides=18)
        elif long: tube([S,S.lerp(el,.5),el,el.lerp(H,.5),H-d*.035],[.07,.06,.055,.05,.046],am,root,n=24,sides=18)
        else:
            tube([S,el,H],[.05,.042,.034],skin,root,n=22,sides=18); e2=S.lerp(el,.78); tube([S,S.lerp(e2,.5),e2],[.07,.068,.07],am,root,n=14,sides=18)
        # hand: palm + curled fingers
        up=V(pole)*-1; sd=d.cross(up).normalized(); nn=sd.cross(d).normalized(); parts=[]
        parts.append(ell(H+d*.03,(.036,.036,.036),seg=14,rings=10,data=True)); parts.append(ell(H-d*.01,(.03,.03,.03),seg=14,rings=10,data=True))
        for j in range(4):
            o=(j-1.5)*.0165; b0=H+d*.048+sd*o; parts.append(tube([b0,b0+d*.026+nn*.006,b0+d*.030+nn*.028,b0+d*.010+nn*.036],[.0115,.011,.0105,.0095],n=8,sides=8,data=True))
        t0=H+d*.02+sd*-.03*s; parts.append(tube([t0,t0+d*.03-sd*.012*s+nn*.012,t0+d*.045+nn*.028],[.0125,.012,.010],n=7,sides=8,data=True))
        v,f=merge(parts); o=mesh('hand',v,f,skin,root); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.0045; r.use_smooth_shade=True; q=o.modifiers.new('s','SMOOTH'); q.iterations=3
        if s in poles or ('L' if s>0 else 'R') in poles:
            pm=mat('pole','#3b3f46',.3,metal=.8); tube([H+V((0,0,.1)),H+V((0,-.03,-H.z+.02))],[.009,.007],pm,root,n=4,sides=8); tube([H+V((0,0,.11)),H+V((0,0,-.05))],[.017,.015],mat('grip','#1c1c1e',.8),root,n=4,sides=10)
    if who in('arif','jai','ravi') and not(rain or puff) and c['top']!='long':
        pass
    # backpack
    if pack and not rain:
        pm=mat('pack'+who,c['pack'],.75,sheen=.2,bump=.3,bscale=110); p2=mat('packb'+who,c['pack2'],.7,bump=.2,bscale=110); y=.03 if puff else 0
        def pb(cn,s,m,b=.05): return box(cn,s,m,B,bev=b)
        pb((0,.235+y,.18),(.32,.2,.46),pm,.075); pb((0,.225+y,.43),(.29,.2,.1),p2,.045); pb((0,.345+y,.1),(.22,.08,.22),p2,.035)
        for s in(1,-1): pb((s*.17,.235+y,.06),(.07,.12,.2),pm,.03); tube([(s*.09,.345+y,.0),(s*.09,.352+y,.22),(s*.09,.33+y,.4)],[.011,.011],mat('web','#1d1f24',.8),B,flat=.4,up=(0,1,0))
        tube([(-.19,.23+y,.525),(.19,.23+y,.525)],[.062,.062],mat('mat'+who,c['rain'],.85),B,n=6,sides=20)
        ell((.215,.23+y,.1),(.03,.03,.085),mat('bottle','#5fa8c8',.15,trans=.3),B)
        sm=mat('strap'+who,c['pack'],.8,bump=.2,bscale=140); e=.032 if puff else 0
        for s in(1,-1): tube([(s*.10,.13+y,.44),(s*.105,.04,.492+e*.6),(s*.108,-.07-e,.445+e*.5),(s*.112,-.137-e,.33),(s*.122,-.146-e,.2),(s*.155+s*e*.5,-.10-e,.09),(s*.185+s*e*.5,.05,.04)],[.027,.03,.031,.031,.026,.018,.016],sm,B,n=34,sides=12,flat=.4,up=(0,-1,.35))
        tube([(-.115,-.153-e,.27),(0,-.158-e,.268),(.115,-.153-e,.27)],[.009,.009],mat('web','#1d1f24',.8),B,flat=.4,up=(0,1,0))
    # ---- head ----
    tube([BM@V((0,.0,.45)),BM@V((0,-.005,.60))],[.062,.06],skin,root,sides=20)
    Hd=empty(B,loc=(0,-.012,.585),rot=(rad(head[0]-lean*.7),rad(head[2]-side*.7),rad(head[1]))); hc=V((0,-.005,.185)); hs=(.225,.222,.25); fn=headfn(c.get('wide',1))
    hv,hf=ell(hc,hs,seg=64,rings=48,fn=fn,data=True); bvh=BVHTree.FromPolygons(hv,hf)
    def surf(x,z,o=0):
        h=bvh.ray_cast(V((x,-1,hc.z+z)),V((0,1,0)))
        return (h[0]+h[1]*o) if h[0] else V((x,-.05,hc.z+z))
    def sp(az,el,kk=1):  # az 0 = front, + = character's left
        a,e=rad(az),rad(el); d=V((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); p=fn(V((d.x*hs[0],d.y*hs[1],d.z*hs[2])),d); return hc+p*kk
    nose=surf(0,-.045); nw=1.25 if who in('arif','ravi','pakman') else .95
    parts=[(hv,hf),ell(nose+V((0,-.012,0)),(.028*nw,.03,.024),data=True),tube([surf(0,.03,-.012),surf(0,-.01,-.004),nose+V((0,-.012,.004))],[.012,.015,.02],data=True)]
    for s in(1,-1):
        parts.append(ell(nose+V((s*.022*nw,.004,-.004)),(.015,.018,.014),data=True))
        parts.append(ell(hc+V((s*.222*c.get('wide',1),.015,-.03)),(.022,.04,.052),rot=(0,s*.15,s*.45),data=True))
    v,f=merge(parts); o=mesh('head',v,f,skin,Hd); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.0055; r.use_smooth_shade=True; q=o.modifiers.new('s','SMOOTH'); q.iterations=9; q.factor=.5
    blush=mat('blush'+who,c['skin'],.5,sss=.3)
    ir=mat('iris'+c['eye'],c['eye'],.15,coat=1); pu=mat('pupil','#050404',.08,coat=1); hl=mat('hl','#ffffff',.2,emit=2.2)
    ex,ez,er=.083,.018,.064
    for s in(1,-1):
        f0=surf(s*ex,ez); e=V((s*ex,f0.y+.040,hc.z+ez)); ell(e,er,white,Hd)
        g=V((math.sin(rad(gaze[0]))-s*.05,-1,math.sin(rad(gaze[1])))).normalized()
        cap(e,er+.0012,g,rad(37),ir,Hd); cap(e,er+.0022,g,rad(20),pu,Hd); cap(e,er+.0032,(g+V((.24,0,.27))).normalized(),rad(8),hl,Hd,rings=4,seg=14)
        cap(e,er+.0055,(s*.05,.30-.5*(1-lid),1),rad(68+34*(1-lid)),skin,Hd,rings=16)
        cap(e,er+.004,(0,.42,-1),rad(62),skin,Hd,rings=14)
        ax=V((s*.05,.30-.5*(1-lid),1)).normalized(); an=rad(68+34*(1-lid)); sx=ax.cross(V((0,-1,0))).normalized(); fr=sx.cross(ax)*-1
        if fr.y>0: fr=-fr
        lp=[e+(er+.006)*(ax*math.cos(an)+(sx*math.sin(a)+fr*math.cos(a))*math.sin(an)) for a in np.linspace(-.95,.95,9)]
        tube(lp,[.002,.0045 if c.get('lash') else .0032,.002],dk,Hd,n=16,sides=8)
        if c.get('lash'):
            j=0 if (lp[0].x*s>lp[-1].x*s) else -1; q=lp[j]; tube([q,q+V((s*.012,-.004,.006)),q+V((s*.02,-.002,.016))],[.0038,.003,.0008],dk,Hd,n=6,sides=6)
        bz=ez+.083+brow*.012; b=c['brow']
        tube([surf(s*.040,bz+.001-brow*.002+(.014 if mouth=='worry' else 0),.004),surf(s*.085,bz+.010,.006),surf(s*.130,bz-.010-(.012 if mouth=='worry' else 0),.003)],[.009*b,.0105*b,.003],mat('brow'+who,c['hc'] if c['hair']!='hijab' else '#3a231a',.6),Hd,n=14,sides=8,flat=.6,up=(0,-1,0))
        ell(nose+V((s*.012*nw,-.012,-.0205)),(.0062,.007,.004),mat('nostril','#4a2318',.8),Hd,seg=10,rings=6)
    # mouth
    mz=-.108; lipm=mat('lip'+who,c.get('lips') or tuple(x*y for x,y in zip(hexc(c['skin']),(.72,.42,.40))),.4,sss=.1); mm=mat('mouthin','#4a1214',.5); tm=mat('teeth','#f6f1e8',.25)
    def patch(w,top,bot,off,m,n=22,r=8):
        v=[];f=[]
        for i in range(n+1):
            u=-1+2*i/n
            for j in range(r+1): t=j/r; v.append(surf(u*w,mz+top(u)*(1-t)+bot(u)*t,off))
        for i in range(n):
            for j in range(r): a=i*(r+1)+j; f.append((a,a+1,a+r+2,a+r+1))
        mesh('patch',v,f,m,Hd)
    if mouth in('open','laugh','worry','strain'):
        w,dp,cu={'open':(.058,.045,.018),'laugh':(.074,.062,.026),'worry':(.040,.030,-.012),'strain':(.052,.022,-.004)}[mouth]
        top=lambda u:cu*u*u-.004*(1-u*u); bot=lambda u:cu*u*u-dp*(1-u*u)**.8
        patch(w,top,bot,.0025,mm); patch(w*.86,lambda u:top(u*.86)-.001,lambda u:top(u*.86)-(.013 if mouth!='strain' else .018)*(1-u**4),.0045,tm)
        if mouth in('open','laugh'): patch(w*.55,lambda u:bot(u*.55)+.018*(1-u*u),lambda u:bot(u*.55)+.002,.0042,mat('tongue','#c8504e',.4))
        ring=[surf(u*w,mz+top(u),.003) for u in np.linspace(-1,1,9)]+[surf(u*w,mz+bot(u),.003) for u in np.linspace(1,-1,9)[1:]]
        tube(ring,[.0045,.0045],lipm,Hd,n=44,sides=8)
    else:
        w=.052; pt=lambda x:surf(x*w,mz+.016*x*x+.003*x,.0005); tube([pt(x) for x in np.linspace(-1,1,7)],[.0018,.0035,.0018],mm,Hd,n=20,sides=8)
        tube([surf(x*.036,mz-.012+.012*x*x,-.001) for x in np.linspace(-1,1,5)],[.002,.009,.002],lipm,Hd,n=14,sides=10); tube([surf(x*.042,mz+.007+.014*x*x,-.002) for x in np.linspace(-1,1,5)],[.002,.007,.002],lipm,Hd,n=14,sides=10)
    def tuft(P,r,m=hairm,fl=.6,n=9): tube(P,r,m,Hd,n=n,sides=8,flat=fl,cap=False)
    if c.get('stache'):
        st=c['stache']; wd=.060 if st==1 else .068; k2=.55 if st==1 else 1.2
        up=.014 if mouth in('laugh','open') else 0
        for s in(1,-1):
            for i in range(13 if st==1 else 16):
                t=i/12; x=.004+wd*.8*t; z=mz+.031-.012*t+rnd.uniform(-.002,.002)
                tuft([surf(s*x,z+.004,.001),surf(s*(x+.010),z-.004,.005),surf(s*(x+.018+.006*t),z-.013-.008*t+up*t,.003)],[.0022*k2,.0042*k2,.0006],n=7)
    if c.get('goatee'):
        for i in range(16):
            x=rnd.uniform(-.02,.02); z=mz-.058+rnd.uniform(-.018,.006); 
            if mouth in('laugh','open'): z-=.022
            tuft([surf(x,z,.0005),surf(x*1.05,z-.012,.003)],[.0022,.0006],n=5)
    if c.get('beard'):
        for i in range(420):
            az=rnd.uniform(-88,88); lo=-62; hi=-20-28*math.cos(rad(az*1.0)); el=rnd.uniform(lo,hi)
            p=sp(az,el,1.0); q=sp(az*1.02,el-7,1.045)
            tuft([p,q],[.010,.002],n=4)
    if c.get('wrinkle'):
        wm=mat('wr'+who,tuple(x*.72 for x in hexc(c['skin'])),.6)
        for s in(1,-1):
            tube([surf(s*.045,-.055,0),surf(s*.064,-.085,.0005),surf(s*.072,-.115,0)],[.0008,.0022,.0008],wm,Hd,n=8,sides=6)
            for a in(-.012,.004): tube([surf(s*.150,a+.01,0),surf(s*.168,a*1.8+.01,0)],[.0018,.0006],wm,Hd,n=5,sides=6)
    if c.get('glasses'):
        gm=mat('glass'+who,c['glasses'],.25,metal=.9)
        for s in(1,-1):
            ce=V((s*ex,surf(s*ex,ez).y-.040,hc.z+ez-.004)); tube([ce+V((.066*math.cos(a),.010*abs(math.cos(a))*(1 if math.cos(a)*s>0 else .2),.060*math.sin(a))) for a in np.linspace(0,2*math.pi,25)],[.0036,.0036],gm,Hd,n=50,sides=8)
            tube([ce+V((s*.066,.010,.006)),hc+V((s*.215,-.10,.02)),hc+V((s*.232,.0,.01))],[.0036,.0036],gm,Hd)
        tube([V((-.019,ce.y,hc.z+ez+.004)),V((0,ce.y-.004,hc.z+ez+.012)),V((.019,ce.y,hc.z+ez+.004))],[.0036]*2,gm,Hd,n=8)
    if c.get('earring') and not rain:
        for s in(1,-1): tube([hc+V((s*.236,.0+.022*math.sin(a),-.100+.026*math.cos(a))) for a in np.linspace(0,2*math.pi,16)],[.0034]*2,mat('gold','#d8a63c',.2,metal=1),Hd,sides=8)
    # hair / headwear
    hood=rain; bean=c['beanie'] if puff else None
    def shell(kk,hl,m,seg=72,rings=40,thick=.008):
        v=[];f=[];ok=[]
        for i in range(rings+1):
            for j in range(seg):
                az=-180+360*j/seg; lo=hl(az); el=90-(90-lo)*i/rings; v.append(sp(az,el,kk(az,el) if callable(kk) else kk))
        for i in range(rings):
            for j in range(seg): q=(j+1)%seg; f.append((i*seg+j,(i+1)*seg+j,(i+1)*seg+q,i*seg+q))
        o=mesh('shell',v,f,m,Hd); s=o.modifiers.new('so','SOLIDIFY'); s.thickness=thick; s.offset=1; return o
    st=c['hair']; hl=lambda az: np.interp(abs(az),[0,30,55,75,95,120,180],[44,42,30,2,2,-28,-38])
    if st!='hijab':
        shell(1.03,hl,hairm)
        hidden=hood or bean or st=='hat'
        def lock(a0,e0,a1,e1,r=.03,lift=.09,end=1.07,curl=0,fl=.55):
            P=[]
            for t in(0,.3,.6,.85,1):
                P.append(sp(a0+(a1-a0)*t+curl*t*t,e0+(e1-e0)*t**1.25,1.03+lift*math.sin(math.pi*min(1,t*.9+.1))+(end-1.03)*t))
            tube(P,[r*.6,r,r*.95,r*.6,.002],hairm,Hd,n=15,sides=10,flat=fl,up=(0,-.2,1) if abs(a1)<60 else None,cap=False)
        if st=='fringe' and not bean:
            if not hidden:
                for i in range(46): 
                    a=rnd.uniform(75,285); lock(a+rnd.uniform(-15,15),rnd.uniform(60,84),a,hl((a+180)%360-180)+rnd.uniform(-4,8),.032,.07,1.06)
                for a in np.linspace(-150,150,20): lock(a,86,a+18,rnd.uniform(38,52),.036,.10,1.10)
            for i,a in enumerate(np.linspace(-68,72,17)): lock(a*.35-28,66 if not hidden else 50,a+8+rnd.uniform(-4,4),np.interp(a,[-68,-30,20,72],[6,30,33,8])+rnd.uniform(-4,4),.032,.12 if not hidden else .04,1.09 if not hidden else 1.03,curl=14)
        elif st=='bob':
            for i in range(60 if not hidden else 30):
                a=rnd.uniform(52,308); az=(a+180)%360-180; e1=rnd.uniform(-52,-40); 
                P=[sp(az*.8,82 if not hidden else 30,1.05),sp(az,45 if not hidden else 20,1.15 if not hidden else 1.05),sp(az,5,1.17 if not hidden else 1.08),sp(az,-25,1.20 if not hidden else 1.1),sp(az,e1,1.24 if not hidden else 1.12)+V((0,0,-.03)),sp(az*.94,e1-6,1.12)+V((0,0,-.04))]
                tube(P,[.02,.036,.036,.034,.022,.002],hairm,Hd,n=22,sides=10,flat=.55,cap=False)
            if not hidden:
                for a in np.linspace(-72,60,15): lock(34+a*.1,74,a*1.05-6 if a<10 else a*1.2,np.interp(a,[-72,-20,34,60],[-12,40,46,2]),.034,.15,1.12,curl=-10)
        elif st=='curly':
            for i in range(230):
                az=rnd.uniform(-180,180); e=rnd.uniform(max(hl(az)+4,-30),88)
                if hidden and (e>10 or (hood and abs(az)>60)): continue
                p=sp(az,e,rnd.uniform(1.05,1.15) if not hidden else 1.04); r=rnd.uniform(.017,.026); ph=rnd.uniform(0,6); ax=(p-hc).normalized(); u=ax.cross(V((.2,.4,1))).normalized(); w=ax.cross(u)
                tube([p+ax*(.012*t)+(u*math.cos(ph+t*1.5)+w*math.sin(ph+t*1.5))*r for t in range(7)],[.006,.014,.015,.012,.003],hairm,Hd,n=20,sides=7,cap=False)
        elif st=='spiky':
            for i in range(95 if not hidden else 0):
                az=rnd.uniform(-180,180); e=rnd.uniform(max(hl(az)+6,-25),88); p=sp(az,e,1.03); ax=(p-hc).normalized(); ln=rnd.uniform(.07,.12)*(1 if e>10 else .45); sw=V((.35,-.35,.35))
                tube([p-ax*.01,p+(ax+sw*.3).normalized()*ln*.5,p+(ax+sw).normalized()*ln],[.034,.026,.001],hairm,Hd,n=9,sides=8,flat=.6,cap=False)
            for a in np.linspace(-62,62,13): lock(a*.5,68 if not hidden else 48,a+rnd.uniform(-9,9),np.interp(abs(a),[0,62],[31,10])+rnd.uniform(-6,5),.03,.11 if not hidden else .03,1.12 if not hidden else 1.03,curl=rnd.uniform(-12,12))
        elif st=='hat':
            for i in range(36): a=rnd.uniform(72,288); lock(a,20,a,hl((a+180)%360-180)-3,.02,.03,1.03)
    else:
        hj=mat('hijab'+who,c['hc'],.8,sheen=.5,bump=.1,bscale=16)
        op=lambda az: np.interp(abs(az),[0,30,50,66,72],[50,46,34,8,-60]); 
        v=[];f=[];seg=80;R=40
        def edge(az):
            # face opening: ellipse in (az, el)
            t=abs(az)/64; return None if t>=1 else (6+46*math.sqrt(1-t*t),6-62*math.sqrt(1-t*t))
        shell(lambda a,e:1.09+.03*math.sin(rad(e)*2),lambda az: edge(az)[0] if edge(az) else -58,hj,seg=140,rings=44)
        ring=[]
        for t in np.linspace(0,2*math.pi,41): ring.append(sp(64*math.sin(t),6+(46 if math.cos(t)>0 else 62)*math.cos(t),1.10))
        tube(ring,[.017,.017],hj,Hd,n=110,sides=10)
        w=lambda a,t:.05*math.sin(a*5+3*t)*t+.03*math.sin(a*9)*t
        lathe([(.60,.165,.165,.0),(.545,.135,.14,0),(.50,.13,.135,0),(.45,.175,.155,0),(.38,.215,.175,-.005),(.29,.225,.18,-.01),(.22,.2,.172,-.01)] if not rain else [(.60,.165,.165),(.545,.135,.14),(.48,.13,.12)],hj,B,wave=w,seg=80)
    if st=='hat' and not hood:
        hm=mat('hat'+who,'#7d7448',.9,sheen=.2,bump=.3,bscale=120); v=lambda a,t:.02*math.sin(a*3)*t
        o=lathe([(.445,.09,.09),(.45,.15,.15),(.425,.205,.205),(.33,.235,.237),(.30,.245,.247),(.275,.34,.345),(.262,.345,.35),(.285,.25,.252)],hm,Hd,wave=v,seg=60); o.rotation_euler=(rad(-8),0,0); o.location=(0,.0,.02)
        o=lathe([(.305,.250,.252),(.335,.241,.243)],mat('band','#4a3524',.8),Hd); o.rotation_euler=(rad(-8),0,0); o.location=(0,0,.02)
    if bean:
        bm=mat('bean'+who,bean,.95,sheen=.4,bump=.5,bscale=45); shell(lambda a,e:1.13+.05*math.sin(rad(max(e,0)))+.006*math.cos(rad(a*30)),lambda az:np.interp(abs(az),[0,60,90,180],[36,28,8,-8]),bm,seg=240,thick=.012)
        tube([sp(az,np.interp(abs(az),[0,60,90,180],[40,32,13,-3]),1.16) for az in np.linspace(-180,180,37)],[.026,.026],bm,Hd,n=110,sides=10,flat=.7); ell(sp(0,90,1.24),.05,mat('pom'+who,c['pack2'],.95,bump=.9,bscale=60),Hd)
    if hood:
        def edge(az): t=abs(az)/72; return (8+58*math.sqrt(1-t*t)) if t<1 else -56
        shell(lambda a,e:1.20+.06*math.sin(rad(max(e,0)))+.05*max(0,-math.cos(rad(a))),edge,topm,seg=140,rings=40,thick=.01)
        ring=[sp(72*math.sin(t),8+(58 if math.cos(t)>0 else 64)*math.cos(t),1.21) for t in np.linspace(0,2*math.pi,41)]; tube(ring,[.013,.013],topm,Hd,n=110,sides=10)
    if lamp:
        kk=1.18 if hood else 1.13
        tube([sp(a,np.interp(abs(a),[0,90,180],[47,28,12]),kk) for a in np.linspace(-180,180,31)],[.013,.013],mat('lband','#23262b',.8),Hd,n=80,sides=8,flat=.4); q=sp(0,47,kk+.05); ell(q,(.032,.026,.024),mat('lampb','#e08a2c',.4),Hd); ell(q+V((0,-.018,-.002)),(.02,.014,.017),mat('lampe','#fff3d0',.3,emit=14),Hd)
    return root,Hd,B
