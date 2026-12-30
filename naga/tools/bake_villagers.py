"""Realistic villagers from MakeHuman data (posed exports; MakeHuman exports are CC0).
usage: bake_villagers.py <makehuman-data/public/data> <target-list.json> <assets out> [names]
Everyday clothes only (T-shirt, plain trousers, checked kain); no ceremonial costume is invented."""
import json,sys,numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
D,TL,OUT=sys.argv[1:4];ONLY=sys.argv[4].split(',') if len(sys.argv)>4 else None
names=sorted(json.load(open(TL))['targets'].keys());TB=np.memmap(D+'/targets/targets.bin','<i2','r').reshape(1258,-1,3)
def tgt(n):
    i=names.index('data/targets/'+n+'.target');return TB[i].astype(np.float32)*1e-3
def loadj(p):
    d=json.load(open(p));V=np.array(d['vertices'],np.float32).reshape(-1,3);U=np.array(d['uvs'][0],np.float32).reshape(-1,2);f=d['faces'];i=0;F=[]
    while i<len(f):
        t=f[i];i+=1;q=4 if t&1 else 3;v=f[i:i+q];i+=q;m=0
        if t&2:m=f[i];i+=1
        if t&4:i+=1
        u=[0]*q
        if t&8:u=f[i:i+q];i+=q
        if t&16:i+=1
        if t&32:i+=q
        if t&64:i+=1
        if t&128:i+=q
        for a in ([0,1,2],[0,2,3])[:q-2]:F.append([v[k] for k in a]+[u[k] for k in a]+[m])
    k=d['influencesPerVertex'];return dict(V=V,U=U,F=np.array(F),si=np.array(d['skinIndices']).reshape(-1,k),sw=np.array(d['skinWeights'],np.float32).reshape(-1,k),d=d)
B=loadj(D+'/models/human_full_size.json');bones=[b['name'] for b in B['d']['bones']];par=[b['parent'] for b in B['d']['bones']]
BN=[b[:-8] if b.endswith('____head') else b for b in bones];uniq=list(dict.fromkeys(BN));bi={n:i for i,n in enumerate(uniq)}
UP=[-1]*len(uniq)
for i,n in enumerate(BN):
    p=par[i]
    if p>=0 and BN[p]!=n: UP[bi[n]]=bi[BN[p]]
MAT=[m.get('DbgName') for m in B['d']['materials']];JI=B['d']['metadata']['joint_pos_idxs'];b2u=np.array([bi[n] for n in BN])
def sub(b):
    s=[b];r=[]
    while s: x=s.pop();r.append(x);s+=[i for i,p in enumerate(UP) if p==x]
    return r
def unit(v): return v/(np.linalg.norm(v)+1e-9)
def rot(ax,an):
    ax=unit(np.array(ax,float));K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(an)*K+(1-np.cos(an))*K@K
def between(a,b):
    a,b=unit(a),unit(b);c=np.cross(a,b);s=np.linalg.norm(c);return np.eye(3) if s<1e-7 else rot(c,np.arctan2(s,a@b))
class Rig:
    def __init__(s,V):
        s.J0=np.array([V[JI[n+'____head']].mean(0) for n in uniq]);s.J=s.J0.copy();s.R=np.tile(np.eye(3),(len(uniq),1,1))
    def r(s,b,Q):
        i=bi[b];o=s.J[i].copy()
        for k in sub(i): s.J[k]=Q@(s.J[k]-o)+o;s.R[k]=Q@s.R[k]
    def p(s,b): return s.J[bi[b]]
    def ik(s,a,b,c,T,pole):
        A,Bp,Cp=s.p(a).copy(),s.p(b).copy(),s.p(c).copy();l1,l2=np.linalg.norm(Bp-A),np.linalg.norm(Cp-Bp);d=np.array(T,float)-A;L=min(np.linalg.norm(d),(l1+l2)*.995);d=unit(d)
        x=(l1*l1-l2*l2+L*L)/(2*L);h=np.sqrt(max(l1*l1-x*x,0));q=np.array(pole,float)-A;q=unit(q-d*(q@d));K=A+d*x+q*h
        s.r(a,between(s.p(b)-A,K-A));s.r(b,between(s.p(c)-s.p(b),A+d*L-s.p(b)))
    def skin(s,V,N,si,sw):
        u=b2u[si];Vo=np.zeros_like(V,dtype=float);No=np.zeros_like(V,dtype=float)
        for k in range(si.shape[1]):
            R=s.R[u[:,k]];w=sw[:,k:k+1];Vo+=w*(np.einsum('nij,nj->ni',R,V-s.J0[u[:,k]])+s.J[u[:,k]])
        W=sw.sum(1,keepdims=True);return Vo/np.maximum(W,1e-6)
def normals(V,F):
    n=np.zeros_like(V,dtype=float);f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],f)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
def smooth(V,F,it=3,l=.5,mask=None):
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);c=np.bincount(e[:,0],minlength=len(V))[:,None]
    for _ in range(it):
        a=np.zeros_like(V,dtype=float);np.add.at(a,e[:,0],V[e[:,1]]);q=np.where(c>0,a/np.maximum(c,1),V);k=l if mask is None else l*mask[:,None];V=V*(1-k)+q*k
    return V
def weld(X,F,fn):
    _,ix,inv=np.unique(np.round(X,4),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();return fn(X[ix],inv[F])[inv]
def macro(sex,age,mus='averagemuscle',wt='averageweight',asian=1.):
    a='young' if age=='mid' else age;V=B['V'].copy();old=.5 if age=='mid' else 0
    def m(t,w):
        nonlocal V
        V=V+w*tgt('macrodetails/'+t)
    for ag,w in ((a,1-old),('old',old)):
        if w: m(f'asian-{sex}-{ag}',w);m(f'universal-{sex}-{ag}-{mus}-{wt}',w)
    return V
def cap(P,a,b,ra,rb):
    ba=b-a;h=np.clip(((P-a)@ba)/(ba@ba),0,1);return np.linalg.norm(P-a-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
AT={} # atlas slots: x,y,w,h in a 4096x2048 sheet
class Part: pass
def compact(P,F,UV,uvF):
    key=F.astype(np.int64)*1000003+uvF;u,ix,inv=np.unique(key.ravel(),return_index=True,return_inverse=True);v=F.ravel()[ix];t=uvF.ravel()[ix];return v,UV[t],inv.reshape(-1,3)
def slot(uv,s):
    x,y,w,h=s;uv=np.clip(uv,0,1);return np.stack([(x+uv[:,0]*w)/4096,(y+(1-uv[:,1])*h)/2048],1)
SK={'mid_m':(0,0,1024,1024),'old_m':(1024,0,1024,1024),'mid_f':(2048,0,1024,1024),'yng_f':(3072,0,1024,1024)}
TX={'shirt4':(0,1024,1024,1024),'shirt6':(1024,1024,1024,1024),'short04':(2048,1024,512,512),'short01':(2560,1024,512,512),'ponytail01':(2048,1536,512,512),'bob01':(2560,1536,512,512),'brow':(3072,1024,512,256)}
def atlas():
    A=Image.new('RGBA',(4096,2048),(40,30,25,255));sk=D+'/skins/textures/';import glob
    def sf(n): return Image.open(glob.glob(D+f'/skins/**/{n}',recursive=True)[0]).convert('RGB').resize((1024,1024),Image.LANCZOS)
    for k,(a,b) in {'mid_m':('middleage','male'),'old_m':('old','male'),'mid_f':('middleage','female'),'yng_f':('young','female')}.items():
        im=Image.blend(sf(f'{a}_lightskinned_{b}_diffuse.png'),sf(f'{a}_darkskinned_{b}_diffuse.png'),.52);A.paste(im,SK[k][:2])
    P=D+'/proxies/'
    for k,f in {'shirt4':'clothes/male_casualsuit04/textures/male_casualsuit04_diffuse.png','shirt6':'clothes/male_casualsuit06/textures/male_casualsuit06_diffuse.png','short04':'hair/short04/textures/short04_diffuse.png','short01':'hair/short01/textures/short01_diffuse.png','ponytail01':'hair/ponytail01/textures/ponytail01_diffuse.png','bob01':'hair/bob01/textures/bob01_diffuse.png','brow':'eyebrows/eyebrow001/textures/eyebrow001.png'}.items():
        x,y,w,h=TX[k];im=Image.open(P+f).convert('RGBA').resize((w,h),Image.LANCZOS)
        if k.startswith('shirt'):
            ao=Image.open(P+f.replace('_diffuse','_ao')).convert('L').resize((w,h)) if k=='shirt4' else None
            g=np.asarray(im.convert('L')).astype(float);from scipy.ndimage import gaussian_filter as gf,median_filter
            g=median_filter(g[::2,::2],9);g=np.kron(g,np.ones((2,2)));g=g/ (gf(g,60)+1);g=np.full_like(g,190.)
            if ao is not None: g=g*np.asarray(ao)/255.
            im=Image.fromarray(np.stack([g]*3+[g*0+255],-1).astype('u1'),'RGBA')
        A.paste(im,(x,y))
    A.save(OUT+'/villagers.png',optimize=True)
def pose(V,c,P):
    """returns rig posed; P: dict of targets (metres, y up, facing +z)"""
    r=Rig(V);s=.1;J=r
    hip=np.array(P['hip'])/s;d=hip-r.p('spine05');J.J=J.J+d # move
    r.r('root',rot([1,0,0],P.get('tilt',0)));
    d=hip-r.p('spine05');J.J=J.J+d
    ln=P.get('lean',0)
    for b in ('spine04','spine03','spine02','spine01'): r.r(b,rot([1,0,0],ln/4)@rot([0,1,0],P.get('twist',0)/4)@rot([0,0,1],P.get('side',0)/4))
    hy,hp=P.get('look',(0,0))
    for b in ('neck01','neck02','head'): r.r(b,rot([0,1,0],hy/3)@rot([1,0,0],hp/3))
    for S,sg in (('L',1),('R',-1)):
        r.ik('upperleg01.'+S,'lowerleg01.'+S,'foot.'+S,np.array(P['foot'+S])/s,np.array(P['knee'+S])/s)
        if 'toe'+S in P: r.r('foot.'+S,between(r.p('toe2-1.'+S)-r.p('foot.'+S),np.array(P['toe'+S],float)))
        r.ik('upperarm01.'+S,'lowerarm01.'+S,'wrist.'+S,np.array(P['hand'+S])/s,np.array(P['elbow'+S])/s)
        if 'palm'+S in P: # finger direction
            r.r('wrist.'+S,between(r.p('finger3-1.'+S)-r.p('wrist.'+S),np.array(P['palm'+S],float)))
        if 'pn'+S in P: # roll the hand about its axis so the palm normal faces pn
            ax=unit(r.p('finger3-1.'+S)-r.p('wrist.'+S));k=r.p('finger2-1.'+S)-r.p('finger5-1.'+S);n=np.cross(ax,k)*(1 if S=='L' else -1);n=unit(n-ax*(n@ax));w=np.array(P['pn'+S],float);w=unit(w-ax*(w@ax));r.r('wrist.'+S,rot(ax,np.arctan2(np.cross(n,w)@ax,n@w)))
        cu=P.get('curl'+S,.25)
        for f in range(2,6):
            ax=unit(r.p('finger2-1.'+S)-r.p('finger5-1.'+S))*(1 if S=='L' else -1)
            for q in (1,2,3): r.r(f'finger{f}-{q}.{S}',rot(ax,cu*(-1)))
        ax=unit(r.p('finger2-1.'+S)-r.p('finger5-1.'+S))
    return r
def build(name,c):
    V=macro(c['sex'],c['age'],**c.get('m',{}))
    for t,w in c.get('t',[]): V=V+w*tgt(t)
    for t,w in EXPR: V=V+w*tgt('expression/units/asian/'+t)
    k=c['h']/((V[:13380,1].max()-V[:13380,1].min())*.1);V=V*k
    F=B['F'];body=F[F[:,6]==MAT.index('body')];eye=F[np.isin(F[:,6],[MAT.index('helper-l-eye'),MAT.index('helper-r-eye')])];ti=F[F[:,6]==MAT.index('helper-tights')]
    top=json_cache(c['shirt'][0]);dele=np.zeros(len(V),bool);dv=np.array(top['d']['metadata']['deleteVerts']).astype(bool);dele[:len(dv)]|=dv[:len(V)]
    waist=V[JI['spine04____head']].mean(0)[1];ank=V[JI['foot.L____head']].mean(0)[1]
    leg=(V[:,1]<waist)&(V[:,1]>ank+.75*k)&(np.abs(V[:,0])<3.0*k);dele|=leg
    if c.get('bare'): dele=leg
    parts=[] # rest verts, si, sw, faces, uv(atlas), mat
    def add(Vr,si,sw,Fv,uv,mat,ex=None): parts.append((Vr,si,sw,Fv,uv,mat,ex))
    q=body[~dele[body[:,:3]].any(1)];v,uv,f=compact(V,q[:,:3],B['U'],q[:,3:6]);add(V[v],B['si'][v],B['sw'][v],f,slot(uv,SK[c['skin']]),0)
    # eyes: iris from angle to forward axis
    for nm in ('helper-l-eye','helper-r-eye'):
        q=F[F[:,6]==MAT.index(nm)];v=np.unique(q[:,:3]);inv=np.full(len(V),-1);inv[v]=np.arange(len(v));e=V[v];cn=(e.max(0)+e.min(0))/2;R=(e.max(0)-e.min(0)).max()/2;d=(e-cn)/R;add(e,B['si'][v],B['sw'][v],inv[q[:,:3]],d[:,:2]*.5+.5,1)
    def prox(P,m,sl,keep=None,off=0.):
        md=P['d'];ref=np.array(md['ref_vIdxs']);w=np.array(md['weights'],np.float32);o=np.array(md['offsets'],np.float32)*k
        X=(V[ref]*w[...,None]).sum(1)+o
        if off: X=X+weld(X,P['F'][:,:3],normals)*off
        q=P['F'] if keep is None else P['F'][keep(X)[P['F'][:,:3]].all(1)];v,uv,f=compact(X,q[:,:3],P['U'],q[:,3:6]);add(X[v],P['si'][v],P['sw'][v],f,slot(uv,sl),m)
    if not c.get('bare'): prox(top,2,TX[c['shirt'][1]],lambda X:X[:,1]>waist-1.15*k,.06*k)
    prox(json_cache('hair/'+c['hair']),4,TX[c['hair']]);prox(json_cache('eyebrows/eyebrow001'),4,TX['brow'],off=.02)
    if c['lower']=='trousers':
        q=ti;ok=(V[:,1]<waist+.1*k)&(V[:,1]>ank+.12*k);q=q[ok[q[:,:3]].all(1)];v=np.unique(q[:,:3]);inv=np.full(len(V),-1);inv[v]=np.arange(len(v));f=inv[q[:,:3]];X=smooth(V[v],f,4);n=normals(X,f);dn=np.clip((waist-X[:,1])/(waist-ank),0,1);X=X+n*(.16+.38*dn)[:,None]*k
        X=X+n*(.09*np.sin(X[:,1]*4.2+X[:,0]*2.5)*np.sin(X[:,2]*3+X[:,1]*1.3)*dn)[:,None]*k;add(X,B['si'][v],B['sw'][v],f,np.stack([np.arctan2(X[:,2],X[:,0]-np.sign(X[:,0])*1.1*k)/6.283+.5,X[:,1]*.1],1),3)
    poses=[pose(V,c,p) for p in c['P']];out=[]
    for r in poses:
        Vs=[];Ns=[]
        for (X,si,sw,f,uv,m,ex) in parts:
            _,ix,inv=np.unique(np.round(X,4),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();fw=inv[f];Y=r.skin(X[ix],None,si[ix],sw[ix])
            if m==3: Y=smooth(Y,fw,6,.5)
            if m==2: Y=smooth(Y,fw,3,.4)
            Vs.append(Y[inv]*.1);Ns.append(normals(Y,fw)[inv])
        out.append((Vs,Ns))
    M=[np.full(len(p[0]),p[5]) for p in parts];UVs=[p[4] for p in parts];Fs=[p[3] for p in parts]
    if c['lower']=='kain': # wrapped cloth over the posed legs (static across poses)
        r=poses[0];g=lambda b:r.p(b)*.1;hipc=(g('upperleg01.L')+g('upperleg01.R'))/2;w0=g('spine04');kk=k
        def f(P):
            d=cap(P,w0,hipc,.112*kk,.142*kk);u=2.2 if c.get('up') else 1.
            for S in 'LR':
                a,b_,e=g('upperleg01.'+S),g('lowerleg01.'+S),g('foot.'+S);ee=e+(b_-e)*.10;d=smin(d,cap(P,a,b_,.088*kk,.062*kk),.07*kk*u);d=smin(d,cap(P,b_,ee,.062*kk,.058*kk),.07*kk*u)
            mk=(g('lowerleg01.L')+g('lowerleg01.R'))/2;me=(g('foot.L')+g('foot.R'))/2;d=smin(d,cap(P,mk,me+(mk-me)*.12,.055*kk*(1.5 if u>1 else 1),.05*kk*(1.7 if u>1 else 1)),.09*kk*u);
            if u>1: d=smin(d,cap(P,hipc,mk,.12*kk,.10*kk),.15*kk)
            a=np.arctan2(P[...,0]-hipc[0],P[...,2]-hipc[2]);t=np.clip((w0[1]-P[...,1])/.7,0,1);d=d-.0075*np.sin(a*8+P[...,1]*5+2*np.sin(P[...,1]*8))*(.25+t)-.003*np.sin(a*19+P[...,1]*13)-.0035*np.sin(P[...,0]*40+P[...,2]*34+P[...,1]*25)
            return np.maximum(d,P[...,1]-(w0[1]+.02)) if c.get('up') else np.maximum(d,(P-w0)@unit(w0-hipc)-.03)
        ps=np.array([g(b) for b in ('spine04','lowerleg01.L','lowerleg01.R','foot.L','foot.R')]);lo=ps.min(0)-.22;hi=ps.max(0)+.22;H=.0095
        G=np.stack(np.meshgrid(*[np.arange(lo[i],hi[i],H) for i in range(3)],indexing='ij'),-1);v,t,_,_=marching_cubes(np.concatenate([f(q) for q in np.array_split(G,6)]),0,spacing=(H,)*3);v=v+lo
        if c.get('up'): pass
        n=np.stack([f(v+d)-f(v-d) for d in np.eye(3)*.004],-1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;p=v[t[0]]
        if np.cross(p[1]-p[0],p[2]-p[0])@n[t[0][0]]<0:t=t[:,::-1]
        for o in out:o[0].append(v);o[1].append(n)
        M.append(np.full(len(v),3));a=np.arctan2(v[:,0]-hipc[0],v[:,2]-hipc[2]);UVs.append(np.stack([a/6.283+.5,v[:,1]+v[:,2]*.6],1));Fs.append(t)
    if 'paddle' in c:
        from math import pi
        def pad(a,b):
            a,b=np.array(a),np.array(b);ax=unit(b-a);L=np.linalg.norm(b-a);sx=unit(np.cross(ax,[0,0,1.]));sy=np.cross(ax,sx);v=[];n=[];K=40;S_=14
            for i in range(K+1):
                t=i/K;s=t*(L+.5);bl=np.clip((s-L+.05)/.1,0,1)*(1-np.clip((s-L-.38)/.12,0,1)**2*.75);w=.017*(1-bl)+.085*bl;h=.017*(1-bl)+.010*bl
                for j in range(S_): q=2*pi*j/S_;v.append(a+ax*s+sx*np.cos(q)*w+sy*np.sin(q)*h);n.append(unit(sx*np.cos(q)/w+sy*np.sin(q)/h))
            f=[]
            for i in range(K):
                for j in range(S_): p=i*S_+j;q=i*S_+(j+1)%S_;f+=[[p,q,p+S_],[q,q+S_,p+S_]]
            return np.array(v),np.array(n),np.array(f)
        for o,(a,b) in zip(out,c['paddle']): v,n,f=pad(a,b);o[0].append(v);o[1].append(n)
        M.append(np.full(len(v),5));UVs.append(np.stack([np.linspace(0,1,len(v)),v[:,1]],1));Fs.append(f)
    # merge + AO (disk occlusion from all vertices)
    off=0;I=[]
    for f,m in zip(Fs,M): I.append(f+off);off+=len(m)
    I=np.concatenate(I);M=np.concatenate(M).astype('f4');UV=np.concatenate(UVs);PA,NA=[np.concatenate(x) for x in out[0]];PB,NB=[np.concatenate(x) for x in out[-1]]
    ar=np.zeros(len(PA));fa=np.linalg.norm(np.cross(PA[I[:,1]]-PA[I[:,0]],PA[I[:,2]]-PA[I[:,0]]),axis=1)/6
    for q in range(3): np.add.at(ar,I[:,q],fa)
    t=cKDTree(PA);dd,ii=t.query(PA+NA*.006,k=700,distance_upper_bound=.30,workers=4);ok=np.isfinite(dd);ii=np.where(ok,ii,0);dv=PA[ii]-PA[:,None];r2=(dv**2).sum(-1)+1e-6;cs=np.clip((dv*NA[:,None]).sum(-1)/np.sqrt(r2)-.12,0,1);cb=np.clip(-(dv*NA[ii]).sum(-1)/np.sqrt(r2),0,1)*.7+.3
    occ=(ok*cs*cb*np.minimum(ar[ii]/(np.pi*r2+ar[ii]*1.5),.5)).sum(1);ao=np.clip(1-1.25*occ,.12,1)
    print(name,'verts',len(PA),'tris',len(I),'h',round(PA[:,1].max()-PA[:,1].min(),2),'y',PA[:,1].min().round(2),PA[:,1].max().round(2),'ao',ao.mean().round(2))
    return PA,NA,PB,NB,UV,np.stack([ao,M,np.zeros_like(ao)],1),I
_J={}
def json_cache(n):
    if n not in _J: _J[n]=loadj(D+f'/proxies/{n}/{n.split("/")[-1]}.json')
    return _J[n]
S4=('clothes/male_casualsuit04/male_casualsuit04'.rsplit('/',1)[0],'shirt4');S6=S4
EXPR=[('mouth-corner-puller',.45),('eyebrows-left-inner-up',.35),('eyebrows-right-inner-up',.35)]
XL=dict(hip=[0,.135,-.06],kneeL=[.75,.10,.5],kneeR=[-.75,.10,.5],footL=[-.10,.085,.27],footR=[.12,.085,.36],toeL=[-.8,-.35,.3],toeR=[.8,-.35,.3],tilt=-.10)
KN=dict(hip=[0,.20,-.05],kneeL=[.5,.25,.9],kneeR=[-.1,.2,.9],footL=[-.20,.08,.02],footR=[-.32,.08,.10],toeL=[-.7,-.2,-.5],toeR=[-.8,-.2,-.4])
BO=dict(hip=[0,.20,-.05],kneeL=[.16,.75,.5],kneeR=[-.16,.75,.5],footL=[.13,.09,.55],footR=[-.13,.09,.58],toeL=[0,-.45,1],toeR=[0,-.45,1])
def P(b,**k): return {**b,**k}
C={
'paddler':dict(sex='male',age='mid',h=1.66,skin='mid_m',shirt=S4,hair='short04',lower='trousers',m=dict(mus='averagemuscle',wt='averageweight'),
  paddle=[([.02,.98,.36],[-.52,.02,.62]),([-.02,.92,.30],[-.56,.06,.10])],
  P=[P(BO,lean=.30,twist=.10,look=(.05,-.12),handL=[.03,.93,.33],elbowL=[.6,.7,.2],handR=[-.30,.46,.45],elbowR=[-.6,.2,.0],curlL=.75,curlR=.75,palmL=[-.5,-.6,.3],palmR=[-.2,-.6,.4]),
     P(BO,lean=.12,twist=-.20,look=(.12,-.02),handL=[.0,.88,.27],elbowL=[.6,.6,.0],handR=[-.32,.45,.18],elbowR=[-.6,.2,-.4],curlL=.75,curlR=.75,palmL=[-.5,-.6,.3],palmR=[-.2,-.6,.4])]),
'elder':dict(sex='male',age='old',h=1.60,skin='old_m',shirt=S6,hair='short04',lower='trousers',m=dict(mus='averagemuscle',wt='minweight'),
  P=[P(XL,lean=.22,look=(.10,.05),handR=[-.24,.52,.36],elbowR=[-.6,.2,.1],handL=[.27,.22,.28],elbowL=[.6,.3,-.1],palmR=[.15,.55,.8],pnR=[.4,.5,-.6],palmL=[-.1,-.3,.9],pnL=[0,-1,0],curlR=.16,curlL=.2),
     P(XL,lean=.27,twist=-.10,look=(-.18,.0),handR=[-.36,.44,.42],elbowR=[-.6,.2,.0],handL=[.27,.22,.28],elbowL=[.6,.3,-.1],palmR=[-.35,.25,.9],pnR=[.2,.9,-.2],palmL=[-.1,-.3,.9],pnL=[0,-1,0],curlR=.10,curlL=.2)]),
'man':dict(sex='male',age='mid',h=1.65,skin='mid_m',shirt=S4,hair='short04',lower='trousers',
  P=[P(XL,lean=.30,look=(-.15,.08),handR=[-.20,.24,.34],elbowR=[-.6,.3,.0],handL=[.22,.24,.34],elbowL=[.6,.3,.0],palmR=[.4,-.35,.7],palmL=[-.4,-.35,.7],curlR=.4,curlL=.4),
     P(XL,lean=.36,look=(.12,.02),handR=[-.18,.25,.35],elbowR=[-.6,.3,.0],handL=[.22,.24,.34],elbowL=[.6,.3,.0],palmR=[.4,-.35,.7],palmL=[-.4,-.35,.7],curlR=.4,curlL=.4)]),
'sit':dict(sex='female',age='mid',h=1.54,skin='mid_f',shirt=S4,hair='ponytail01',lower='kain',
  P=[P(KN,lean=.16,look=(.10,.12),handR=[-.12,.30,.24],elbowR=[-.5,.3,.0],handL=[.12,.30,.28],elbowL=[.5,.3,.0],palmR=[.7,-.3,.6],palmL=[-.7,-.3,.5],curlR=.35,curlL=.35),
     P(KN,lean=.20,look=(-.22,.02),handR=[-.12,.31,.24],elbowR=[-.5,.3,.0],handL=[.12,.31,.28],elbowL=[.5,.3,.0],palmR=[.7,-.3,.6],palmL=[-.7,-.3,.5],curlR=.35,curlL=.35)]),
'kid':dict(sex='male',age='child',h=1.12,skin='yng_f',shirt=S6,hair='short04',lower='trousers',
  P=[P(XL,hip=[0,.10,-.05],footL=[-.07,.06,.19],footR=[.09,.06,.25],lean=.22,look=(.05,-.12),handR=[-.13,.16,.22],elbowR=[-.5,.2,.0],handL=[.13,.16,.22],elbowL=[.5,.2,.0],palmR=[.4,-.5,.6],palmL=[-.4,-.5,.6]),
     P(XL,hip=[0,.10,-.05],footL=[-.07,.06,.19],footR=[.09,.06,.25],lean=.32,look=(.22,-.05),handR=[-.13,.16,.23],elbowR=[-.5,.2,.0],handL=[.13,.16,.23],elbowL=[.5,.2,.0],palmR=[.4,-.5,.6],palmL=[-.4,-.5,.6])]),
'girl':dict(sex='female',age='child',h=1.16,skin='yng_f',shirt=S4,hair='bob01',lower='trousers',
  P=[P(XL,hip=[0,.10,-.05],footL=[-.07,.06,.19],footR=[.09,.06,.25],lean=.15,look=(-.1,-.10),handR=[-.17,.17,.20],elbowR=[-.5,.2,.0],handL=[.06,.18,.24],elbowL=[.5,.2,.0],palmR=[.2,-.4,.8],palmL=[-.6,-.3,.6]),
     P(XL,hip=[0,.10,-.05],footL=[-.07,.06,.19],footR=[.09,.06,.25],lean=.20,look=(.2,-.08),handR=[-.17,.17,.20],elbowR=[-.5,.2,.0],handL=[.06,.18,.24],elbowL=[.5,.2,.0],palmR=[.2,-.4,.8],palmL=[-.6,-.3,.6])]),
'stand':dict(sex='female',age='mid',h=1.55,skin='mid_f',shirt=S6,hair='ponytail01',lower='kain',up=1,
  P=[dict(hip=[0,.84,0],footL=[.09,.075,.0],footR=[-.10,.075,.05],kneeL=[.1,.5,1],kneeR=[-.1,.5,1],lean=.04,look=(.1,.08),handL=[.14,.98,.20],elbowL=[.6,.9,-.3],handR=[-.10,.96,.21],elbowR=[-.6,.9,-.3],palmL=[-.8,-.1,.4],palmR=[.8,-.1,.4],curlL=.35,curlR=.35),
     dict(hip=[0,.84,0],footL=[.09,.075,.0],footR=[-.10,.075,.05],kneeL=[.1,.5,1],kneeR=[-.1,.5,1],lean=.06,side=.05,look=(-.2,.06),handL=[.14,.98,.20],elbowL=[.6,.9,-.3],handR=[-.10,.96,.21],elbowR=[-.6,.9,-.3],palmL=[-.8,-.1,.4],palmR=[.8,-.1,.4],curlL=.35,curlR=.35)]),
'child':dict(sex='male',age='child',h=1.22,skin='yng_f',shirt=S6,hair='short04',lower='trousers',
  P=[dict(hip=[0,.62,0],footL=[.08,.06,-.05],footR=[-.08,.06,.08],kneeL=[.1,.4,1],kneeR=[-.1,.4,1],lean=.05,look=(.1,.0),handL=[.20,.55,.06],elbowL=[.4,.6,-.4],handR=[-.22,1.02,.24],elbowR=[-.5,.7,.0],palmR=[-.1,.8,.5],pnR=[0,-.2,1],curlR=.05),
     dict(hip=[0,.62,0],footL=[.08,.06,-.05],footR=[-.08,.06,.08],kneeL=[.1,.4,1],kneeR=[-.1,.4,1],lean=.03,look=(-.1,.05),handL=[.20,.55,.06],elbowL=[.4,.6,-.4],handR=[-.32,1.03,.20],elbowR=[-.5,.7,.0],palmR=[-.5,.8,.4],pnR=[0,-.2,1],curlR=.05)]),
}
if __name__=='__main__':
    meta={};off=0
    if not ONLY: atlas()
    with open(OUT+'/villagers.bin','wb') as fh:
        for n,c in C.items():
            if ONLY and n not in ONLY: continue
            PA,NA,PB,NB,UV,A,I=build(n,c);m={'nv':len(PA),'nf':len(I)}
            for q,r in (('pos',PA.astype('f4')),('nrm',NA.astype('f4')),('posB',PB.astype('f4')),('nrmB',NB.astype('f4')),('uv',UV.astype('f4')),('att',A.astype('f4')),('idx',I.astype('u4'))): m[q]=off;b=r.tobytes();fh.write(b);off+=len(b)
            meta[n]=m
    json.dump(meta,open(OUT+'/villagers.json','w'))
