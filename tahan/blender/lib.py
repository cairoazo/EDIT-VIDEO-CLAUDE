"""Low-level mesh / material helpers for the Gunung Tahan storyboard."""
import bpy, math, random
import numpy as np
from mathutils import Vector as V, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree
FOG=dict(color=(.75,.85,.8),start=6,end=40,max=.0)
_m={}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear(); _inst.clear()
_inst={}
def hexc(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def mat(name,color=(.8,.8,.8),rough=.6,sss=0,metal=0,bump=0,bscale=60,emit=0,sheen=0,img=None,trans=0,var=0,mud=None,color2=None,nscale=4,alpha=1,transl=0,coat=0):
    if name in _m: return _m[name]
    if isinstance(color,str): color=hexc(color)
    if isinstance(color2,str): color2=hexc(color2)
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear()
    out=N.new('ShaderNodeOutputMaterial'); b=N.new('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.05,.018,.01); b.inputs['Subsurface Scale'].default_value=.6
    b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Transmission Weight'].default_value=trans; b.inputs['Alpha'].default_value=alpha
    b.inputs['Coat Weight'].default_value=coat
    tc=N.new('ShaderNodeTexCoord')
    def rgb(c):
        n=N.new('ShaderNodeRGB'); n.outputs[0].default_value=(*c,1); return n.outputs[0]
    def mix(f,a,c):
        n=N.new('ShaderNodeMix'); n.data_type='RGBA'
        if hasattr(f,'default_value') : L.new(f,n.inputs[0])
        else: n.inputs[0].default_value=f
        L.new(a,n.inputs[6]); L.new(c,n.inputs[7]); return n.outputs[2]
    def nz(s,d=4):
        n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=s; n.inputs['Detail'].default_value=d; L.new(tc.outputs['Object'],n.inputs['Vector']); return n.outputs[0]
    def rng(x,a,c,lo=0,hi=1):
        n=N.new('ShaderNodeMapRange'); L.new(x,n.inputs[0]); 
        for i,v in enumerate((a,c,lo,hi)): n.inputs[i+1].default_value=v
        return n.outputs[0]
    if img:
        t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img,check_existing=True); L.new(tc.outputs['UV'],t.inputs[0]); col=t.outputs[0]
    else: col=rgb(color)
    if color2: col=mix(rng(nz(nscale),.4,.62),col,rgb(color2))
    if var:
        oi=N.new('ShaderNodeObjectInfo'); h=N.new('ShaderNodeHueSaturation'); L.new(col,h.inputs['Color'])
        L.new(rng(oi.outputs['Random'],0,1,.5-.05*var,.5+.03*var),h.inputs['Hue']); L.new(rng(oi.outputs['Random'],0,1,1-.4*var,1+.35*var),h.inputs['Value']); col=h.outputs[0]
    if mud:
        s=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],s.inputs[0])
        a=N.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; L.new(nz(9),a.inputs[0]); a.inputs[1].default_value=.7; L.new(s.outputs[2],a.inputs[2])
        col=mix(rng(a.outputs[0],mud+.28,mud+.38,1,0),col,rgb(hexc('#5a3820')))
    L.new(col,b.inputs['Base Color'])
    if emit: L.new(col,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    if bump:
        bn=N.new('ShaderNodeBump'); bn.inputs['Strength'].default_value=bump; bn.inputs['Distance'].default_value=.02; L.new(nz(bscale,3),bn.inputs['Height']); L.new(bn.outputs[0],b.inputs['Normal'])
    sh=b.outputs[0]
    if transl:
        t=N.new('ShaderNodeBsdfTranslucent'); L.new(col,t.inputs[0]); x=N.new('ShaderNodeMixShader'); x.inputs[0].default_value=transl; L.new(sh,x.inputs[1]); L.new(t.outputs[0],x.inputs[2]); sh=x.outputs[0]
    if FOG['max']>0:
        cd=N.new('ShaderNodeCameraData'); f=rng(cd.outputs['View Distance'],FOG['start'],FOG['end'],0,FOG['max'])
        e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=(*FOG['color'],1); x=N.new('ShaderNodeMixShader'); L.new(f,x.inputs[0]); L.new(sh,x.inputs[1]); L.new(e.outputs[0],x.inputs[2]); sh=x.outputs[0]
    L.new(sh,out.inputs[0]); _m[name]=m; return m
def link(o,parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent=parent
    return o
def mesh(name,v,f,m=None,parent=None,smooth=True,uv=None,sub=0):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v],[],f); me.update()
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if uv is not None:
        l=me.uv_layers.new(); 
        for lp in me.loops: l.data[lp.index].uv=uv[lp.vertex_index]
    o=bpy.data.objects.new(name,me)
    if m: me.materials.append(m)
    link(o,parent)
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def empty(parent=None,loc=(0,0,0),rot=(0,0,0),scale=1):
    e=bpy.data.objects.new('e',None); link(e,parent); e.location=loc; e.rotation_euler=rot; e.scale=(scale,)*3; return e
def crom(P,n):
    P=[V(p) for p in P]; Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; out=[]; seg=len(P)-1
    for i in range(n):
        t=i/(n-1)*seg; k=min(int(t),seg-1); t-=k; a,b,c,d=Q[k:k+4]
        out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out
def tube(P,R,m=None,parent=None,n=None,sides=14,flat=1,up=None,cap=True,name='tube',data=False):
    """Smooth tapered tube through P with radii R. flat<1 squashes along `up`."""
    n=n or max(6,len(P)*5); pts=crom(P,n); xs=np.linspace(0,1,len(R)); rr=np.interp(np.linspace(0,1,n),xs,R)
    v=[];uv=[];f=[]; ref=V(up) if up else None; prev=None
    if cap:
        t0=(pts[0]-pts[1]).normalized(); t1=(pts[-1]-pts[-2]).normalized()
        A=[(pts[0]+t0*rr[0]*s*(flat if flat<1 else 1),rr[0]*c) for s,c in((.95,.3),(.7,.71),(.38,.92))]; B=[(pts[-1]+t1*rr[-1]*s,rr[-1]*c) for s,c in((.38,.92),(.7,.71),(.95,.3))]
        pts=[a[0] for a in A]+pts+[a[0] for a in B]; rr=[a[1] for a in A]+list(rr)+[a[1] for a in B]
    n=len(pts)
    for i,p in enumerate(pts):
        t=(pts[min(i+1,n-1)]-pts[max(i-1,0)]).normalized()
        if ref is not None: s=t.cross(ref)
        else:
            if prev is None: prev=V((0,0,1)) if abs(t.z)<.9 else V((0,1,0))
            s=t.cross(prev)
        if s.length<1e-5: s=t.cross(V((.3,.9,.2)))
        s.normalize(); u=s.cross(t).normalized(); prev=u
        for j in range(sides):
            a=2*math.pi*j/sides; v.append(p+s*math.cos(a)*rr[i]+u*math.sin(a)*rr[i]*flat); uv.append((j/sides,i/(n-1)))
    for i in range(n-1):
        for j in range(sides): k=(j+1)%sides; f.append((i*sides+j,i*sides+k,(i+1)*sides+k,(i+1)*sides+j))
    f.append(tuple(range(sides))[::-1]); f.append(tuple(range((n-1)*sides,n*sides)))
    if data: return v,f
    return mesh(name,v,f,m,parent,uv=uv)
def merge(parts):
    v=[];f=[]
    for a,b in parts:
        k=len(v); v+=list(a); f+=[tuple(i+k for i in q) for q in b]
    return v,f
def ell(c,r,m=None,parent=None,seg=28,rings=18,fn=None,rot=None,data=False):
    v=[];f=[]; c=V(c); r=(r,r,r) if not hasattr(r,'__len__') else r; R=Euler(rot).to_matrix() if rot else None
    for i in range(rings+1):
        th=math.pi*i/rings
        for j in range(seg):
            a=2*math.pi*j/seg; d=V((math.sin(th)*math.cos(a),math.sin(th)*math.sin(a),math.cos(th))); p=V((d.x*r[0],d.y*r[1],d.z*r[2]))
            if fn: p=fn(p,d)
            if R: p=R@p
            v.append(c+p)
    for i in range(rings):
        for j in range(seg): k=(j+1)%seg; f.append((i*seg+j,(i+1)*seg+j,(i+1)*seg+k,i*seg+k))
    if data: return v,f
    return mesh('ell',v,f,m,parent)
def cap(c,r,axis,ang,m,parent=None,rings=10,seg=28):
    c=V(c); ax=V(axis).normalized(); s=ax.cross(V((.01,.3,1)) if abs(ax.z)<.9 else V((1,0,0))).normalized(); u=s.cross(ax); v=[c+ax*r];f=[]
    for i in range(1,rings+1):
        t=ang*i/rings
        for j in range(seg): a=2*math.pi*j/seg; v.append(c+r*(ax*math.cos(t)+(s*math.cos(a)+u*math.sin(a))*math.sin(t)))
    for j in range(seg): f.append((0,1+j,1+(j+1)%seg))
    for i in range(rings-1):
        for j in range(seg): k=(j+1)%seg; f.append((1+i*seg+j,1+(i+1)*seg+j,1+(i+1)*seg+k,1+i*seg+k))
    return mesh('cap',v,f,m,parent)
def lathe(prof,m,parent=None,seg=48,wave=None,uvbox=None,cy=0,name='lathe',data=False):
    """prof: (z,rx,ry[,yoff])"""
    v=[];f=[];uv=[]
    for i,p in enumerate(prof):
        z,rx,ry=p[:3]; yo=p[3] if len(p)>3 else 0
        for j in range(seg):
            a=2*math.pi*j/seg; ca,sa=math.cos(a),math.sin(a); e=.86
            x=rx*math.copysign(abs(ca)**e,ca); y=ry*math.copysign(abs(sa)**e,sa)
            k=1+(wave(a,i/(len(prof)-1)) if wave else 0); v.append((x*k,y*k+cy+yo,z)); 
            if uvbox: x0,x1,z0,z1=uvbox; uv.append(((x-x0)/(x1-x0),(z-z0)/(z1-z0)))
    for i in range(len(prof)-1):
        for j in range(seg): k=(j+1)%seg; f.append((i*seg+j,i*seg+k,(i+1)*seg+k,(i+1)*seg+j))
    f.append(tuple(range(seg))[::-1]); f.append(tuple(range((len(prof)-1)*seg,len(prof)*seg)))
    if data: return v,f
    return mesh(name,v,f,m,parent,uv=uv or None)
def box(c,s,m,parent=None,bev=.02,rot=(0,0,0)):
    v=[(x*s[0]/2,y*s[1]/2,z*s[2]/2) for x in(-1,1) for y in(-1,1) for z in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=mesh('box',v,f,m,parent); o.location=c; o.rotation_euler=rot
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; b.limit_method='NONE'; return o
def ik(S,T,a,b,pole):
    S,T=V(S),V(T); d=T-S; L=d.length; mx=(a+b)*.995
    if L>mx: T=S+d*(mx/L); d=T-S; L=mx
    x=(a*a-b*b+L*L)/(2*L); h=math.sqrt(max(a*a-x*x,0)); n=d.normalized(); p=V(pole); p=(p-n*p.dot(n)).normalized()
    return S+n*x+p*h,T
def inst(key,build,loc,rot=(0,0,0),scale=1):
    """Linked-duplicate a prototype (list of objects)."""
    if key not in _inst: 
        o=build(); o.hide_render=True; o.hide_viewport=True; _inst[key]=o
    p=_inst[key]; o=bpy.data.objects.new(key,p.data); link(o)
    for m in p.modifiers:
        if m.type=='SUBSURF': q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=m.render_levels
    o.location=loc; o.rotation_euler=rot; o.scale=(scale,)*3 if not hasattr(scale,'__len__') else scale; return o
def light(kind,loc,target,energy,color=(1,1,1),size=1,angle=.03):
    d=bpy.data.lights.new('l',kind); d.energy=energy; d.color=color
    if kind=='AREA': d.size=size
    elif kind=='SUN': d.angle=angle
    elif kind=='POINT': d.shadow_soft_size=size
    elif kind=='SPOT': d.shadow_soft_size=size; d.spot_size=angle; d.spot_blend=.6
    o=bpy.data.objects.new('l',d); link(o); o.location=loc; o.rotation_euler=(V(target)-V(loc)).to_track_quat('-Z','Y').to_euler(); return o
def sky(top,hor,strength=1,ground=None,amb=None):
    """Camera sees the gradient; `amb` scales what lights the scene."""
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree; N=nt.nodes; L=nt.links; N.clear()
    tc=N.new('ShaderNodeTexCoord'); s=N.new('ShaderNodeSeparateXYZ'); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    L.new(tc.outputs['Generated'],s.inputs[0]); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-.3; mr.inputs[2].default_value=.7; L.new(s.outputs[2],mr.inputs[0]); L.new(mr.outputs[0],r.inputs[0])
    e[0].position=.3; e[0].color=(*hor,1); r.color_ramp.interpolation='EASE'; e[1].position=1; e[1].color=(*top,1)
    if ground: g=r.color_ramp.elements.new(.15); g.color=(*ground,1)
    b=N.new('ShaderNodeBackground'); L.new(r.outputs[0],b.inputs[0]); o=N.new('ShaderNodeOutputWorld')
    lp=N.new('ShaderNodeLightPath'); m=N.new('ShaderNodeMapRange'); L.new(lp.outputs['Is Camera Ray'],m.inputs[0]); m.inputs[3].default_value=strength if amb is None else amb; m.inputs[4].default_value=strength; L.new(m.outputs[0],b.inputs[1]); L.new(b.outputs[0],o.inputs[0])
def camera(loc,target,lens=35,fstop=None,focus=None,roll=0):
    d=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',d); link(o); o.location=loc; q=(V(target)-V(loc)).to_track_quat('-Z','Y'); o.rotation_euler=(q.to_matrix()@Matrix.Rotation(roll,3,'Z')).to_euler(); d.lens=lens; d.sensor_fit='VERTICAL' ; d.sensor_height=36; d.clip_end=2000
    if fstop: d.dof.use_dof=True; d.dof.aperture_fstop=fstop; d.dof.focus_distance=(V(focus or target)-V(loc)).length
    bpy.context.scene.camera=o; return o
def render(path,w,h,samples=48,exposure=.5):
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=4; c.transparent_max_bounces=8; c.sample_clamp_indirect=4; c.caustics_reflective=c.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.render.image_settings.file_format='PNG'; s.render.filepath=path
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Punchy'; s.view_settings.exposure=exposure
    bpy.ops.render.render(write_still=True)
    from PIL import Image,ImageEnhance
    i=Image.open(path).convert('RGB'); i=ImageEnhance.Color(i).enhance(1.14); ImageEnhance.Brightness(i).enhance(1.05).save(path)
