import bpy,math,numpy as np,os
from mathutils import Vector as V,Matrix as M,Euler
from mathutils.bvhtree import BVHTree
S='/tmp/gaji/'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
D=np.load(S+'meshes.npz')
def link(o,par=None):
    col.objects.link(o)
    if par: o.parent=par
    return o
def empty(n,par=None): return link(bpy.data.objects.new(n,None),par)
def mat(n,c,r=.6,sss=0,emit=0,coat=0,sheen=0,bump=None,metal=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=metal
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(1,.35,.2); b.inputs['Subsurface Scale'].default_value=.04
    if emit: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emit
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.05; b.inputs['Sheen Weight'].default_value=sheen
    if bump:
        sx,st,scl=bump; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scl
        no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=sx; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=st; bu.inputs['Distance'].default_value=.02
        nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],no.inputs['Vector']); nt.links.new(no.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
    return m
def imgmat(n,path,strength=1,alpha=False,rough=.3,lit=False):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(path)
    b.inputs['Roughness'].default_value=rough
    if lit: nt.links.new(t.outputs[0],b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value=(0,0,0,1); ga=nt.nodes.new('ShaderNodeGamma'); ga.inputs[1].default_value=1.7; nt.links.new(t.outputs[0],ga.inputs[0]); nt.links.new(ga.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=strength
    if alpha: nt.links.new(t.outputs[1],b.inputs['Alpha'])
    return m
def meshobj(n,v,f,m,par=None,smooth=True,uv=None):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(map(float,a)) for a in v],[],[tuple(map(int,a)) for a in f]); me.materials.append(m)
    if smooth: me.shade_smooth()
    if uv is not None:
        l=me.uv_layers.new(); 
        for lp in me.loops: l.data[lp.index].uv=uv[lp.vertex_index]
    return link(bpy.data.objects.new(n,me),par)
def G(k,m,par=None): return meshobj(k,D[k+'_v'],D[k+'_f'],m,par)
def sphere(n,r,m,par=None,loc=(0,0,0),scale=(1,1,1),seg=48,keep=None):
    vs=[];fs=[];R=seg//2
    for i in range(R+1):
        for j in range(seg):
            a=math.pi*i/R;b=2*math.pi*j/seg; vs.append((r*math.sin(a)*math.cos(b),r*math.sin(a)*math.sin(b),r*math.cos(a)))
    for i in range(R):
        for j in range(seg):
            q=(i*seg+j,(i+1)*seg+j,(i+1)*seg+(j+1)%seg,i*seg+(j+1)%seg)
            if keep is None or all(keep(vs[k]) for k in q): fs.append(q)
    o=meshobj(n,vs,fs,m,par); o.location=loc; o.scale=scale; return o
def rbox(n,size,loc,m,r=.04,par=None,seg=4,rot=(0,0,0)):
    x,y,z=[a/2 for a in size]; v=[(a*x,b*y,c*z) for a in(-1,1) for b in(-1,1) for c in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=meshobj(n,v,f,m,par); b=o.modifiers.new('b','BEVEL'); b.width=r; b.segments=seg; b.limit_method='NONE'
    o.location=loc; o.rotation_euler=rot; o.modifiers.new('w','WEIGHTED_NORMAL'); return o
def cyl(n,r0,r1,h,loc,m,par=None,seg=48,rot=(0,0,0)):
    v=[(r*math.cos(2*math.pi*j/seg),r*math.sin(2*math.pi*j/seg),z) for r,z in((r0,0),(r1,h)) for j in range(seg)]
    f=[(j,(j+1)%seg,seg+(j+1)%seg,seg+j) for j in range(seg)]+[tuple(range(seg))[::-1],tuple(range(seg,2*seg))]
    o=meshobj(n,v,f,m,par,smooth=False); o.location=loc; o.rotation_euler=rot; 
    for p in o.data.polygons[:seg]: p.use_smooth=True
    return o
def tube(n,m,par=None,k=3,bev=1.0,typ='BEZIER',res=16):
    c=bpy.data.curves.new(n,'CURVE'); c.dimensions='3D'; c.bevel_depth=bev; c.bevel_resolution=8; c.resolution_u=res; c.use_fill_caps=True
    s=c.splines.new('BEZIER'); s.bezier_points.add(k-1)
    for p in s.bezier_points: p.handle_left_type=p.handle_right_type='AUTO'
    c.materials.append(m); return link(bpy.data.objects.new(n,c),par)
def settube(o,P,R):
    for p,a,r in zip(o.data.splines[0].bezier_points,P,R): p.co=a; p.radius=r
    o.data.update_tag()
# ---------- materials
SK=(.70,.385,.235)
hoodieC=mat('hoodie',(.025,.13,.60),.85,sheen=.5,bump=(9,.35,(1,1,.6))); hoodD=mat('rib',(.015,.075,.38),.9,sheen=.4)
shirtM=mat('shirt',(.86,.86,.84),.85,bump=(8,.2,(1,1,.5))); jean=mat('jean',(.022,.045,.13),.85,bump=(10,.4,(1,1,.7)))
hairM=mat('hair',(.010,.007,.006),.50,coat=0,bump=(26,.5,(1,1,.12))); shoeM=mat('shoe',(.75,.08,.05),.5); soleM=mat('sole',(.9,.9,.88),.5)
skin=mat('skin',SK,.48,sss=.22); white=mat('white',(.9,.9,.9),.4); black=mat('lash',(.012,.007,.005),.5); cord=mat('cord',(.9,.9,.9),.7)
# head skin with mouth
hs=mat('headskin',SK,.46,sss=.22); nt=hs.node_tree; N=nt.nodes; Lk=nt.links.new; MV={}
def val(n,v): a=N.new('ShaderNodeValue'); a.outputs[0].default_value=v; MV[n]=a.outputs[0]; return a.outputs[0]
def ma(op,a,b=0,c=0):
    n=N.new('ShaderNodeMath'); n.operation=op
    for i,x in enumerate((a,b,c)):
        if isinstance(x,(int,float)): n.inputs[i].default_value=x
        else: Lk(x,n.inputs[i])
    return n.outputs[0]
tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); Lk(tc.outputs['Object'],sp.inputs[0]); X,Y,Z=sp.outputs
for n,v in dict(w=.11,hu=.01,hd=.01,c=1.5,z=-.215,x=0,blush=.35).items(): val(n,v)
xx=ma('SUBTRACT',X,MV['x']); u=ma('DIVIDE',xx,MV['w']); q=ma('MAXIMUM',ma('SUBTRACT',1,ma('MULTIPLY',u,u)),0); prof=ma('POWER',q,.62)
zc=ma('ADD',MV['z'],ma('MULTIPLY',MV['c'],ma('MULTIPLY',xx,xx)))
top=ma('ADD',zc,ma('MULTIPLY',MV['hu'],prof)); bot=ma('SUBTRACT',zc,ma('MULTIPLY',MV['hd'],prof))
dist=ma('MINIMUM',ma('SUBTRACT',top,Z),ma('SUBTRACT',Z,bot)); front=ma('LESS_THAN',Y,-.15)
inside=ma('MULTIPLY',ma('MULTIPLY',ma('GREATER_THAN',dist,0),front),ma('LESS_THAN',ma('ABSOLUTE',u),1))
lip=ma('MULTIPLY',ma('MULTIPLY',ma('SMOOTH_MIN',ma('MAXIMUM',ma('ADD',ma('MULTIPLY',dist,55),1),0),1,.1),front),ma('LESS_THAN',ma('ABSOLUTE',u),1))
def bl(cx,cy,cz,r):
    d=ma('SQRT',ma('ADD',ma('ADD',ma('POWER',ma('SUBTRACT',ma('ABSOLUTE',X),cx),2),ma('POWER',ma('SUBTRACT',Y,cy),2)),ma('POWER',ma('SUBTRACT',Z,cz),2)))
    return ma('POWER',ma('MAXIMUM',ma('SUBTRACT',1,ma('DIVIDE',d,r)),0),1.3)
blush=ma('MULTIPLY',ma('ADD',bl(.25,-.32,-.12,.16),ma('MULTIPLY',bl(0,-.45,-.085,.08),.6)),MV['blush'])
def mix(f,a,b):
    n=N.new('ShaderNodeMix'); n.data_type='RGBA'; Lk(f,n.inputs[0])
    for i,x in((6,a),(7,b)):
        if isinstance(x,tuple): n.inputs[i].default_value=(*x,1)
        else: Lk(x,n.inputs[i])
    return n.outputs[2]
c1=mix(blush,SK,(.80,.13,.09)); c2=mix(ma('MULTIPLY',lip,.75),c1,(.42,.10,.07))
bs=next(x for x in N if x.type=='BSDF_PRINCIPLED'); Lk(c2,bs.inputs['Base Color'])
tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); Lk(inside,mx.inputs[0]); Lk(bs.outputs[0],mx.inputs[1]); Lk(tr.outputs[0],mx.inputs[2])
Lk(mx.outputs[0],next(x for x in N if x.type=='OUTPUT_MATERIAL').inputs[0])
# eye
em=mat('eye',(.9,.9,.9),.08,coat=1); en=em.node_tree; N=en.nodes; Lk=en.links.new
tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); vn=N.new('ShaderNodeVectorMath'); vn.operation='NORMALIZE'; Lk(tc.outputs['Object'],vn.inputs[0]); Lk(vn.outputs[0],sp.inputs[0])
ang=ma('ARCCOSINE',ma('MULTIPLY',sp.outputs[1],-.9999)); r=N.new('ShaderNodeValToRGB'); Lk(ma('DIVIDE',ang,1.1),r.inputs[0])
cr=r.color_ramp; E=[(0,(.004,.003,.003)),(.29,(.004,.003,.003)),(.32,(.11,.035,.01)),(.50,(.36,.14,.035)),(.62,(.10,.03,.01)),(.66,(.02,.008,.005)),(.70,(.88,.88,.88))]
while len(cr.elements)<len(E): cr.elements.new(.5)
for e,(p,c) in zip(cr.elements,E): e.position=p; e.color=(*c,1)
eb=next(x for x in N if x.type=='BSDF_PRINCIPLED'); Lk(r.outputs[0],eb.inputs['Base Color']); Lk(r.outputs[0],eb.inputs['Emission Color']); eb.inputs['Emission Strength'].default_value=.12
glint=mat('glint',(1,1,1),emit=2.2); mouthM=mat('cav',(.16,.012,.012),.6,emit=.12); toothM=mat('tooth',(.95,.94,.9),.25,emit=.30); tongueM=mat('tongue',(.75,.16,.15),.4,emit=.18)
# ---------- character rig
root=empty('root'); hips=empty('hips',root); tors=empty('torso',hips); headE=empty('headE',tors); headE.location=(0,0,.47)
head=G('head',hs,headE); head.location=(0,0,.42); hv=D['head_v'].copy()
bvh=BVHTree.FromPolygons([tuple(map(float,a)) for a in D['head_v']],[tuple(map(int,a)) for a in D['head_f']])
head.shape_key_add(name='B'); k=head.shape_key_add(name='jaw'); ss=lambda a:np.clip(a,0,1)**2*(3-2*np.clip(a,0,1))
wj=ss((-.17-hv[:,2])/.16)*ss((.15-hv[:,1])/.3); jj=hv.copy(); jj[:,2]-=.085*wj; jj[:,1]+=.012*wj; k.data.foreach_set('co',jj.astype('f').ravel())
k=head.shape_key_add(name='cheek'); wc=np.zeros(len(hv))
for s in(1,-1): wc+=np.exp(-((hv[:,0]-s*.23)**2+(hv[:,1]+.3)**2+(hv[:,2]+.14)**2)/.009)
cc=hv.copy(); cc[:,2]+=.022*wc; cc[:,1]-=.022*wc; cc[:,0]+=np.sign(hv[:,0])*.012*wc; k.data.foreach_set('co',cc.astype('f').ravel())
jawK,cheekK=[head.data.shape_keys.key_blocks[a] for a in('jaw','cheek')]
hair=G('hair',hairM,head)
cav=sphere('cav',1,mouthM,head,(0,-.2,-.235),(.17,.15,.105),keep=lambda p:p[1]>-.35)
tv=[];tf=[];n=24
for i in range(n+1):
    a=(i/n-.5)*1.5
    for z in(0,-.045): tv.append((math.sin(a)*.21,-.335+(1-math.cos(a))*.30,z))
for i in range(n): tf.append((2*i,2*i+1,2*i+3,2*i+2))
teeth=meshobj('teeth',tv,tf,toothM,head); m_=teeth.modifiers.new('s','SOLIDIFY'); m_.thickness=.012
teeth2=meshobj('teeth2',tv,tf,toothM,head); teeth2.scale=(.9,.98,.7)
tongue=sphere('tongue',1,tongueM,head,(0,-.25,-.3),(.085,.085,.035))
eyes=[]
for s in(-1,1):
    e=empty('eye',head); e.location=(s*.155,-.312,.035); e.scale=(.115,.104,.140); e.rotation_euler=(0,0,s*.16)
    ball=sphere('ball',1,em,e); 
    up=sphere('lidU',1.075,skin,e,keep=lambda p:p[2]>-.01); lo=sphere('lidL',1.06,skin,e,keep=lambda p:p[2]<.01)
    for l in(up,lo): l.modifiers.new('s','SOLIDIFY').thickness=.05
    la=tube('lash',black,up,9,.05,res=6); settube(la,[(1.10*math.cos(t),1.10*math.sin(t),0) for t in np.linspace(-math.pi*1.0,0,9)],[.4,.9,1.1,1.2,1.2,1.2,1.1,.9,.4])
    g1=sphere('g1',.17,glint,e,(-.30,-1.03,.36),(1,.25,1),16); g2=sphere('g2',.08,glint,e,(.26,-1.06,-.22),(1,.25,1),16)
    br=tube('brow',hairM,head,5,.019,res=8); eyes.append((s,e,ball,up,lo,br,g1,g2))
sweat=mat('sweat',(.55,.82,1),.05,coat=1,emit=.35); drop=sphere('drop',1,sweat,head,seg=24)
for v in drop.data.vertices:
    if v.co.z>0: f=(1-v.co.z)**.7; v.co.x*=.35+.65*f; v.co.y*=.35+.65*f; v.co.z*=1.7
shirt=G('shirt',shirtM,tors); G('hoodie',hoodieC,tors); G('hem',hoodD,tors); G('hood',hoodieC,tors); G('pelvis',jean,hips)
cyl('neck',.088,.088,.22,(0,.0,.36),skin,tors)
for s in(-1,1):
    c=tube('cord',cord,tors,4,.0085); settube(c,[(s*.095,-.165,.40),(s*.10,-.215,.34),(s*.098,-.235,.25),(s*.103,-.235,.17)],[1,1,1,1.3])
    sphere('tip',.014,cord,tors,(s*.103,-.236,.16),seg=16)
ARM=[]
for s in(-1,1):
    sl=tube('sleeve',hoodieC,tors,4,.078); cu=cyl('cuff',.058,.066,.05,(0,0,0),hoodD,tors); hE=empty('hand',tors)
    hands={k:G('hand_'+k,skin,hE) for k in('open','hold','point','fist')}; ARM.append((s,sl,cu,hE,hands))
    sphere('shoulder',.105,hoodieC,tors,(s*.17,0,.345),(1,1,1))
LEG=[]
for s in(-1,1):
    t=tube('leg',jean,hips,4,.098); f=empty('foot',hips); G('shoe',shoeM,f); G('sole',soleM,f); LEG.append((s,t,f))
# ---------- phone + tex
phone=empty('phone'); PW,PH=.17,.35
case=rbox('case',(PW+.014,.022,PH+.014),(0,.0125,0),mat('case',(.03,.03,.04),.3,coat=.5),.0105,phone); 
rbox('cam',(.05,.012,.07),(-.045,.026,.12),mat('cam',(.01,.01,.012),.2,coat=1),.006,phone)
def quad(n,w,h,m,par=None,nx=1): 
    v=[];uv=[];f=[]
    for i in range(nx+1):
        for z in(0,1): v.append(((i/nx-.5)*w,0,(z-.5)*h)); uv.append((i/nx,z))
    for i in range(nx): f.append((2*i,2*i+2,2*i+3,2*i+1))
    return meshobj(n,v,f,m,par,uv=uv)
SCR={k:imgmat('scr_'+k,S+f'tex/scr_{k}.png',1.7) for k in('idle','gaji','baki','pay_elektrik','pay_air','pay_internet','done_elektrik','done_air','done_internet')}
scr=quad('scr',PW-.004,PH-.006,SCR['idle'],phone); scr.location=(0,-.0002,0)
pl=bpy.data.lights.new('pl','AREA'); pl.size=.15; pl.color=(.5,.75,1); plo=link(bpy.data.objects.new('pl',pl),phone); plo.location=(0,-.03,0); plo.rotation_euler=(-math.pi/2,0,0)
CARD={k:quad('card_'+k,.60,.20,imgmat('c_'+k,S+f'tex/card_{k}.png',1.7,alpha=True)) for k in('rumah','kereta','loan','elektrik','air','internet','dapur')}
noteM=imgmat('note',S+'tex/note.png',lit=True,rough=.7); NOTES=[]; nt=noteM.node_tree; uvn=nt.nodes.new('ShaderNodeTexCoord'); mpn=nt.nodes.new('ShaderNodeVectorMath'); mpn.operation='MULTIPLY'; mpn.inputs[1].default_value=(-1,1,1); ge=nt.nodes.new('ShaderNodeNewGeometry'); mxn=nt.nodes.new('ShaderNodeMix'); mxn.data_type='VECTOR'; nt.links.new(uvn.outputs['UV'],mpn.inputs[0]); nt.links.new(ge.outputs['Backfacing'],mxn.inputs[0]); nt.links.new(uvn.outputs['UV'],mxn.inputs[4]); nt.links.new(mpn.outputs[0],mxn.inputs[5]); nt.links.new(mxn.outputs[1],next(x for x in nt.nodes if x.type=='TEX_IMAGE').inputs[0])
for i in range(26):
    o=quad(f'note{i}',.30,.14,noteM,nx=8)
    ph=i*1.3
    for v in o.data.vertices: v.co.y=.022*math.sin(v.co.x*18+ph)
    NOTES.append(o)
# ---------- room
wall=mat('wall',(.72,.47,.30),.9); floor=mat('floor',(.32,.15,.065),.45,bump=(5,.15,(1,12,1))); trim=mat('trim',(.85,.80,.72),.6)
rbox('floor',(9,7,.1),(0,-.8,-.05),floor,.001); rbox('wall',(9,.1,5),(0,1.45,2.5),wall,.001); rbox('skirt',(9,.05,.16),(0,1.39,.08),trim,.01)
sofa=mat('sofa',(.78,.36,.055),.9,sheen=.6,bump=(14,.25,(1,1,1))); sofd=mat('sofd',(.62,.26,.04),.9,sheen=.5)
rbox('s1',(2.3,.95,.30),(0,.55,.24),sofd,.07); rbox('sL',(1.0,.84,.20),(-.51,.47,.42),sofa,.085,seg=6); rbox('sR',(1.0,.84,.20),(.51,.47,.42),sofa,.085,seg=6)
rbox('bL',(1.02,.30,.78),(-.51,.93,.80),sofa,.13,rot=(-.14,0,0),seg=6); rbox('bR',(1.02,.30,.78),(.51,.93,.80),sofa,.13,rot=(-.14,0,0),seg=6)
for s in(-1,1): rbox('arm',(.27,1.0,.66),(s*1.16,.53,.36),sofa,.12,seg=6); 
for x in(-1.1,1.1): cyl('sl',.03,.04,.1,(x,.12,0),mat('wd',(.15,.06,.02),.5))
rbox('cush1',(.44,.16,.44),(-.80,.66,.72),mat('cu1',(.03,.33,.33),.9,sheen=.5),.075,rot=(-.3,.25,.2),seg=6); rbox('cush2',(.44,.16,.44),(.80,.66,.72),mat('cu2',(.80,.72,.6),.9,sheen=.5),.075,rot=(-.3,-.2,-.2),seg=6)
cyl('rug',1.5,1.5,.02,(0,-.75,0),mat('rug',(.50,.16,.12),1,sheen=.6,bump=(60,.5,(1,1,1))),seg=96); cyl('rug2',1.25,1.25,.022,(0,-.75,0),mat('rug2',(.80,.66,.5),1,sheen=.6,bump=(60,.5,(1,1,1))),seg=96)
fr=mat('frame',(.16,.07,.03),.5)
for x,z,w,h,c in((-.38,2.13,.52,.40,(.05,.30,.36)),(.20,2.22,.40,.55,(.78,.30,.12)),(.72,2.10,.42,.34,(.30,.42,.12))):
    rbox('fr',(w,.04,h),(x,1.38,z),fr,.012); rbox('mat',(w-.07,.042,h-.07),(x,1.376,z),trim,.004); rbox('pic',(w-.18,.044,h-.18),(x,1.372,z),mat('pic',c,.7),.004)
    sphere('sun',.05,mat('ps',(.95,.75,.25),.7),None,(x+.03,1.35,z+.03),(1,.1,1),24)
# window (left)
sky=mat('sky',(.45,.75,1.0),emit=1.6); rbox('sky',(1.0,.02,1.35),(-1.45,1.385,1.75),sky,.002)
for x in(-1.98,-1.45,-.92): rbox('wf',(.06,.07,1.45),(x,1.37,1.75),trim,.012)
for z in(1.05,1.75,2.45): rbox('wf',(1.12,.07,.06),(-1.45,1.37,z),trim,.012)
cur=mat('cur',(.85,.80,.70),.95,sheen=.3)
for x0,x1 in((-2.3,-1.85),(-1.05,-.72)):
    v=[];f=[];n=60
    for i in range(n+1):
        x=x0+(x1-x0)*i/n; y=1.29+.03*math.sin(i*.9)
        v+=[(x,y,.35),(x,y,2.62)]
    for i in range(n): f.append((2*i,2*i+1,2*i+3,2*i+2))
    meshobj('cur',v,f,cur)
cyl('rod',.018,.018,1.8,(-2.4,1.28,2.62),fr,rot=(0,math.pi/2,0))
# lamp + plant right
cyl('st',.26,.26,.04,(1.62,.85,.62),fr); cyl('stl',.03,.03,.62,(1.62,.85,0),fr); cyl('lb',.07,.03,.22,(1.62,.85,.66),mat('lb',(.03,.33,.33),.3,coat=.5)); 
sh=cyl('shade',.23,.15,.28,(1.62,.85,.90),mat('shade',(1,.72,.38),.8,emit=1.5))
pot=cyl('pot',.13,.18,.30,(1.55,1.12,0),trim); leaf=mat('leaf',(.05,.26,.07),.45,coat=.2); rng=np.random.default_rng(3)
for i in range(16):
    a=i*2.4; L=.55+.35*rng.random(); t=tube('lf',leaf,None,4,.075); t.data.bevel_resolution=3; d=V((math.cos(a),math.sin(a)*.45,0)); b=V((1.45,1.15,1.15 if i%2 else 1.0))
    t.scale=(1,1,1); settube(t,[(1.55,1.12,.3),b+d*.06+V((.05,0,0)),b+d*L*.35+V((0,0,.25)),b+d*L*.6+V((0,0,.12+.2*rng.random()))],[.12,.12,.9,.05])
# table + wallet (scene 4)
table=empty('table'); wd=mat('table',(.42,.19,.075),.4,coat=.2,bump=(4,.12,(1,14,1))); rbox('tt',(1.5,.62,.05),(0,0,0),wd,.02,table)
for x in(-.65,.65):
    for y in(-.22,.22): cyl('tl',.025,.035,.58,(x,y,-.6),wd,table)
lea=mat('leather',(.20,.075,.03),.45,coat=.15,bump=(40,.3,(1,1,1))); lin=mat('lin',(.36,.17,.08),.7); wal=empty('wallet',table); wal.location=(0,-.10,.03); wal.scale=(.72,)*3
wal.location=(0,-.06,.055); wal.scale=(.95,)*3; tiltE=empty('tilt',wal); tiltE.rotation_euler=(-.85,0,0)
lea.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.30,.10,.035,1)
stit=mat('stit',(.85,.62,.35),.7); lin2=mat('lin2',(.50,.24,.10),.55)
for q in(-1,1):
    h=empty('half',tiltE); h.rotation_euler=(0,0,q*.30); h.scale=(q,1,1)
    rbox('pan',(.20,.018,.20),(.102,0,.10),lea,.009,h)
    for i in range(3): rbox('slot',(.165,.006,.145-.04*i),(.104,-.012-.005*i,.022+(.145-.04*i)/2),lin2 if i%2==0 else lea,.0028,h); rbox('st',(.150,.002,.0035),(.104,-.0165-.005*i,.022+.145-.04*i-.010),stit,.0008,h)
rbox('spine',(.03,.022,.20),(0,.004,.10),lea,.010,tiltE)
moth=empty('moth',table); mo=mat('moth',(.55,.45,.33),.9); sphere('mb',.012,mat('mbd',(.12,.08,.05),.9),moth,(0,0,0),(.8,.8,2),16); wings=[]
for q in(-1,1):
    e=empty('wing',moth); wings.append(e); sphere('w1',.034,mo,e,(q*.032,0,.012),(1,.08,.85),16); sphere('w2',.022,mo,e,(q*.022,0,-.02),(1,.08,.9),16)
coin=mat('coin',(.75,.62,.32),.25,metal=1)
for x,y in((-.34,-.12),(-.40,-.06),(.36,-.14)): cyl('coin',.032,.032,.007,(x,y,.026),coin,table)
# ---------- lights
def area(n,loc,tgt,size,pw,c):
    l=bpy.data.lights.new(n,'AREA'); l.size=size; l.energy=pw; l.color=c; o=link(bpy.data.objects.new(n,l)); o.location=loc; o.rotation_euler=(V(tgt)-V(loc)).to_track_quat('-Z','Y').to_euler(); return o
key=area('key',(-1.7,-2.4,2.9),(0,.2,1.1),1.3,95,(1,.90,.78)); fill=area('fill',(2.3,-2.2,1.6),(0,.2,1),2.0,28,(.75,.85,1)); rim=area('rim',(1.5,1.2,2.9),(0,.2,1.2),.7,75,(1,.80,.58)); win=area('win',(-1.45,1.2,1.9),(0,-.3,.8),1.0,30,(.7,.85,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; wb_=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND'); wb_.inputs[0].default_value=(1,.88,.76,1); wb_.inputs[1].default_value=.35
BASE={o:(o.data.energy,tuple(o.data.color)) for o in(key,fill,rim,win)}
cam=bpy.data.cameras.new('cam'); camo=link(bpy.data.objects.new('cam',cam)); sc.camera=camo; cam.sensor_fit='VERTICAL'; cam.sensor_height=36; cam.dof.use_dof=True
# ---------- pose
DEF=dict(root=(0,.30,.62),rz=0,lean=-.12,twist=0,roll=0,sq=1,head=(.10,0,0),gaze=(0,0),lid=42,low=-48,browh=0,browt=0,mouth=(.10,.004,.004,1.6),mx=0,jaw=0,cheek=0,blush=.35,
 L=dict(p=(.30,-.16,.02),d=(.1,-1,0),n=(0,0,-1),k='open',e=(.6,.3,-.3)),R=dict(p=(-.30,-.16,.02),d=(-.1,-1,0),n=(0,0,-1),k='open',e=(-.6,.3,-.3)),
 legs=(((-.13,-.42,.03),(-.14,-.47,-.51)),((.13,-.42,.03),(.14,-.47,-.51))),toe=0,phone=None,scr='idle',plight=.6,sweat=None,cards={},notes=[],table=None,mood=0,hide=False,
 cam=((0,-2.6,1.3),(0,.2,1.2)),lens=50,fstop=2.8,focus=None,shake=(0,0))
def basis(f,n):
    z=V(f).normalized(); y=-V(n); y=(y-z*y.dot(z)).normalized(); x=y.cross(z); return M((x,y,z)).transposed()
def apply(kw):
    p={**DEF,**kw}
    root.location=p['root']; root.rotation_euler=(0,0,p['rz']); q=p['sq']; root.scale=(1/math.sqrt(q),1/math.sqrt(q),q)
    tors.rotation_euler=(p['lean'],p['roll'],p['twist']); a,b,c=p['head']; headE.rotation_euler=Euler((a-p['lean'],c,b),'XYZ')
    for o,vis in((root,not p['hide']),):
        for ch in o.children_recursive: ch.hide_render=not vis
    gx,gz=p['gaze']
    for s,e,ball,up,lo,br,g1,g2 in eyes:
        ball.rotation_euler=(-gz,0,gx-s*.10); up.rotation_euler=(-math.radians(p['lid']),0,0); lo.rotation_euler=(-math.radians(p['low']),0,0)
        for g in(g1,g2): g.hide_render=p['hide'] or p['lid']<12
        P=[];h=p['browh'];t=p['browt']
        for i,f in enumerate((0,.25,.5,.75,1)):
            x=.065+.185*f; z=.212+h*.055+.03*math.sin(math.pi*(f*.8+.1))+t*(.5-f)*.085
            hit=bvh.ray_cast(V((s*x,-1,z)),V((0,1,0))); y=(hit[0].y if hit[0] else -.3)-.012; P.append((s*x,y,z))
        settube(br,P,(.9,1.2,1.15,.85,.30))
    w_,hu,hd,cv=p['mouth']; zm=-.215
    for k,v in dict(w=max(w_,.02),hu=max(hu,.0035),hd=max(hd,.0035),c=cv,z=zm,x=p['mx'],blush=p['blush']).items(): MV[k].default_value=v
    for v,(x0,y0,z0) in zip(teeth.data.vertices,tv): v.co.z=z0+cv*(x0*x0)-hu*min(1,(x0/max(w_,.05))**2)
    teeth.data.update()
    jawK.value=p['jaw']; cheekK.value=p['cheek']
    teeth.location=(p['mx'],0,zm+hu+.012); teeth2.location=(p['mx'],.004,zm-hd+.012-.004); tongue.location=(p['mx'],-.255,zm-hd+.004)
    teeth2.hide_render=True; cav.location=(p['mx'],-.2,-.225-.03*p['jaw']); teeth.hide_render=p['hide'] or hu+hd<.022; tongue.hide_render=p['hide'] or hu+hd<.03; cav.scale=(.17,.15,.085+.05*p['jaw'])
    if p['sweat'] is None: drop.hide_render=True
    else:
        sx,z=p['sweat']; hit=bvh.ray_cast(V((sx,-1,z)),V((0,1,0))); drop.hide_render=p['hide']; drop.location=(sx,(hit[0].y if hit[0] else -.3)-.012,z); drop.scale=(.026,.018,.028)
    HM={}
    for s,sl,cu,hE,hands in ARM:
        a=p['L' if s>0 else 'R']; sh=V((s*.185,0,.345)); w=V(a['p']); d=w-sh; L=.255
        if d.length>2*L*.99: w=sh+d.normalized()*2*L*.99; d=w-sh
        mid=sh+d/2; pol=V(a['e'])-sh; pol=pol-d.normalized()*pol.dot(d.normalized()); el=mid+pol.normalized()*math.sqrt(max(L*L-d.length_squared/4,0))
        fa=(w-el).normalized(); settube(sl,[sh-V((s*.03,0,0)),sh.lerp(el,.55)+(el-mid)*.05,el,w-fa*.03],[1.18,1.08,.97,.80])
        B=basis(a['d'],a['n']); cu.matrix_local=M.Translation(w-fa*.045)@fa.to_track_quat('Z','Y').to_matrix().to_4x4()
        m=M.Translation(w)@B.to_4x4(); 
        if s>0: m=m@M.Scale(-1,4,(1,0,0))
        hE.matrix_local=m@M.Scale(1.18,4); HM[s]=M.Translation(w)@B.to_4x4()
        for k,o in hands.items(): o.hide_render=p['hide'] or k!=a['k']
    for (s,t,f),(kn,ft) in zip(LEG,p['legs']):
        h=V((s*.105,0,-.04)); kn=V(kn); ft=V(ft); settube(t,[h,h.lerp(kn,.6)+V((0,0,.01)),kn,ft+V((0,0,.0))],[1.12,1.05,.92,.78]); f.location=ft; f.rotation_euler=(p['toe'],0,s*.18)
    bpy.context.view_layer.update()
    vis=p['phone'] is not None
    for o in phone.children: o.hide_render=not vis
    if vis:
        k=p['phone']
        if k[0]=='world': phone.matrix_world=k[1]
        else: # in hand s, offset; phone back rests on palm, screen toward face
            s,rot=k[1],k[2]; phone.matrix_world=tors.matrix_world@HM[s]@M.Translation((0,-.062,.19))@Euler(rot).to_matrix().to_4x4()
        scr.data.materials[0]=SCR[p['scr']]; pl.energy=p['plight']
    for k,o in CARD.items():
        c=p['cards'].get(k); o.hide_render=c is None
        if c: o.location=c[0]; o.scale=(c[1],)*3; o.rotation_euler=c[2]
    for i,o in enumerate(NOTES):
        o.hide_render=i>=len(p['notes'])
        if not o.hide_render: l,r,k=p['notes'][i]; o.location=l; o.rotation_euler=r; o.scale=(k,)*3
    for o in table.children_recursive: o.hide_render=p['table'] is None
    if p['table']: table.location=p['table']
    m=p['mood']
    for o,(e,c) in BASE.items(): o.data.energy=e*(1-m*(.55 if o in(key,rim) else .1)); o.data.color=[a*(1-.55*m)+b*.55*m for a,b in zip(c,(.45,.62,1))]
    wb_.inputs[1].default_value=.35*(1-.45*m); wb_.inputs[0].default_value=(1-.4*m,.88-.12*m,.76+.24*m,1)
    loc,tgt=map(V,p['cam']); camo.location=loc; qd=(tgt-loc); camo.rotation_euler=(qd.to_track_quat('-Z','Y')@Euler((p['shake'][0],0,p['shake'][1])).to_quaternion()).to_euler()
    cam.lens=p['lens']; cam.dof.aperture_fstop=p['fstop']
    if p['focus']: fp=V(p['focus'])
    else: fp=head.matrix_world@V((0,-.40,.03))
    cam.dof.focus_distance=max(.05,(fp-loc).dot(qd.normalized()))
def setup(w=720,h=1280,spp=10):
    sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=False; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=2; c.transparent_max_bounces=6; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=3
    sc.render.use_persistent_data=True; sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.fps=24
    sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.35
def render(path): sc.render.filepath=path; bpy.ops.render.render(write_still=True)
