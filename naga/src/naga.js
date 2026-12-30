import * as THREE from 'three';
import {mk,FH,CLIP,rng,ss,lerp,flat} from './glsl.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const S=3.9; // head unit -> metres
const SKIN=/*glsl*/`
vec3 irid(float t){return .5+.5*cos(6.283*(vec3(.95,.62,.45)+t*vec3(.55,.75,.95)));}
void skin(vec4 sc,float nv,float big,out vec3 alb,out vec3 F0,out float rough){
  float id=sc.a,ao=sc.b;
  alb=mix(vec3(.004,.017,.013),vec3(.009,.046,.032),id*.55+.35*big);
  float br=smoothstep(.52,.74,big+.22*(id-.5));
  alb=mix(alb,vec3(.095,.058,.022)*(.5+.7*id),br*.8);
  alb=mix(alb,vec3(.003,.008,.012),smoothstep(.42,.24,big+.18*(id-.5))*.8);
  alb*=ao*ao*.9+.1;
  vec3 ir=irid(.25+(1.-nv)*.75+id*.22+big*.2);
  F0=mix(vec3(.045),ir*vec3(.10,.19,.175)+vec3(.02,.025,.025),.75)*ao;F0=mix(F0,vec3(.30,.185,.08)*ao,br*.7);
  rough=mix(.30,.48,fract(id*7.3));}
`;
const bodyV=/*glsl*/`in vec3 aT;in vec4 aS;out vec3 vP,vN,vTg;out vec4 vS;
void main(){vP=position;vN=normal;vTg=aT;vS=aS;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const bodyF=SKIN+/*glsl*/`in vec3 vP,vN,vTg;in vec4 vS; // s, theta(-pi..pi, 0=dorsal), radius, s/L
void main(){${CLIP}
  vec3 N=normalize(vN),T=normalize(vTg-N*dot(vTg,N)),B=cross(T,N);vec3 Vw=normalize(cameraPosition-vP);
  float th=vS.y,s=vS.x;float circ=6.2832*2.0;
  vec2 uv=vec2(th/6.2832*4.,-s/3.0);
  vec4 sc=texture(uScales,uv);vec2 n=sc.xy*2.-1.;
  vec4 nz=texture(uNoise,vec2(th*.35,s*.045));float big=nz.a;
  vec3 alb,F0;float rough;vec3 Nn=normalize(N+(B*n.x-T*n.y)*1.15*vec3(1.));
  float nv=max(dot(Nn,Vw),0.);skin(sc,nv,big,alb,F0,rough);float ao=mix(.55,1.,sc.b);
  // belly plates
  float bel=smoothstep(2.28,2.48,abs(th)+.05*sin(s*7.));
  if(bel>.01){float q=fract(s/.62);float pl=smoothstep(0.,.1,q)*(1.-.45*q);
    vec3 bn=normalize(N+T*(q<.12?1.4:-.28)+ (B*(nz.g-.5)+T*(texture(uNoise,vec2(th*1.4,s*.5)).g-.5))*.35);
    vec3 ba=mix(vec3(.035,.032,.022),vec3(.105,.08,.045),nz.r*.6+.4*pl)*(.25+.75*pl);
    Nn=normalize(mix(Nn,bn,bel));alb=mix(alb,ba,bel);F0=mix(F0,vec3(.07,.06,.045)*pl,bel);rough=mix(rough,.42,bel);ao*=mix(1.,.35+.65*pl,bel);}
  // algae / silt staining + lateral bioluminescent line
  float sil=smoothstep(.55,.85,texture(uNoise,vec2(th*.8,s*.11)).r);alb=mix(alb,vec3(.022,.032,.012),sil*.5);rough+=sil*.18;
  vec3 c=shade(alb,Nn,Vw,rough,F0,ao,.0,vP);
  float lat=exp(-pow((abs(th)-1.72)/.10,2.));float pul=.55+.45*sin(s*.55-uT*1.6);
  c+=uGlow*vec3(.02,.55,.45)*lat*pul*(1.-sc.b*.55)*smoothstep(.35,.8,sc.a)*.9;
  finish(c,vP);}`;
const headV=/*glsl*/`in vec3 att;out vec3 vP,vN,vO,vA;out vec3 vX,vZ;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vO=position;vA=att;mat3 m=mat3(modelMatrix);vN=normal;vX=m[0]/length(m[0]);vZ=m[2]/length(m[2]);gl_Position=projectionMatrix*viewMatrix*w;}`;
const headF=SKIN+/*glsl*/`in vec3 vP,vN,vO,vA,vX,vZ;
void main(){${CLIP}
  vec3 No=normalize(vN);vec3 X=normalize(vX),Z=normalize(vZ),Y=cross(Z,X);mat3 M=mat3(X,Y,Z);
  vec3 Vw=normalize(cameraPosition-vP);float m=vA.y,ao=vA.x,cv=vA.z;
  vec3 alb,F0;float rough;vec3 N;float tr=0.;vec3 em=vec3(0);
  if(m<.5){ // skin : scales flow backwards along -z
    float f=mix(.95,1.55,smoothstep(-.3,1.,vO.z));
    vec3 w=pow(abs(No),vec3(4.));w/=w.x+w.y+w.z;
    vec4 a=texture(uScales,vec2(vO.y,vO.z*.85)*f),b=texture(uScales,vec2(vO.x,vO.z*.85)*f+.31),c=texture(uScales,vec2(vO.x,-vO.y)*1.5+.6);
    vec4 sc=a*w.x+b*w.y+c*w.z;sc.a=w.x>w.y?(w.x>w.z?a.a:c.a):(w.y>w.z?b.a:c.a);
    vec2 na=a.xy*2.-1.,nb=b.xy*2.-1.,nc=c.xy*2.-1.;
    float amt=mix(.85,.35,smoothstep(.95,1.25,vO.z));
    vec3 n=No+amt*(w.x*vec3(0,na.x,na.y)+w.y*vec3(nb.x,0,nb.y)+w.z*vec3(nc.x,-nc.y,0)*.6);
    vec2 mc=tri4(uRock,vO*2.6,No).xy*2.-1.;n+=vec3(mc,-mc.x)*.22;
    N=normalize(M*n);float nv=max(dot(N,Vw),0.);float big=tri4(uNoise,vO*.35,No).a;
    skin(sc,nv,big,alb,F0,rough);
    alb*=mix(.35,1.35,smoothstep(.25,.75,cv));F0*=mix(.3,1.25,smoothstep(.3,.7,cv));
    float und=smoothstep(-.10,-.28,vO.y)*smoothstep(.3,-.3,No.y);alb=mix(alb,vec3(.12,.085,.042)*(.4+.6*sc.b),und*.75);
    alb=mix(alb,vec3(.12,.07,.028),smoothstep(.62,.9,cv)*.5); // bronze on ridges
    float gl=smoothstep(.42,.2,cv)*smoothstep(.0,-.5,vO.z);em=uGlow*vec3(.02,.5,.42)*gl*.35;
    ao*=mix(.6,1.,sc.b);
  }else if(m<1.5){float r=tri4(uNoise,vO*vec3(1.5,1.5,1.5),No).g;float tip=smoothstep(.45,1.2,vO.y);
    alb=mix(vec3(.035,.028,.02),vec3(.17,.125,.075),tip)*(.4+.8*r)*mix(.4,1.2,cv);N=normalize(M*triN(uRock,vO*3.,No,.45));F0=vec3(.055);rough=.42;
  }else if(m<2.5){float r=tri4(uNoise,vO*3.,No).r;alb=mix(vec3(.30,.22,.12),vec3(.58,.52,.40),r);N=normalize(M*No);F0=vec3(.05);rough=.26;tr=.3;
  }else{float r=tri4(uNoise,vO*2.2,No).r;alb=mix(vec3(.05,.010,.010),vec3(.17,.035,.032),r);N=normalize(M*triN(uRock,vO*3.5,No,.55));F0=vec3(.05);rough=.2;ao*=ao;}
  finish(shade(alb,N,Vw,rough,F0,ao,tr,vP)+em,vP);}`;
const eyeF=FH+/*glsl*/`uniform float uOpen;uniform vec3 uEyeC;uniform float uEyeI;
void main(){${CLIP}
  vec3 n=normalize(vO);vec3 N=normalize(vN),Vw=normalize(cameraPosition-vP);
  float lid=uOpen*1.05;float el=n.y+.12*n.x; // lids close over the slit
  float ox=(n.x*sign(vO.z)+.05);if(abs(el-.05)>lid*.50*max(1.-ox*ox*1.35,0.)+.012){vec4 s=texture(uScales,vec2(atan(n.x,n.z)*.35,n.y*.5));vec3 a=mix(vec3(.006,.022,.017),vec3(.02,.06,.045),s.a)*s.b;finish(shade(a,N,Vw,.35,vec3(.07,.09,.08),.8,0.,vP),vP);return;}
  float r=length(n.xy);float an=atan(n.y,n.x);
  float iris=smoothstep(.80,.74,r);float pup=smoothstep(.0,.05,abs(n.x)-.105*sqrt(max(1.-pow(n.y/.66,2.),0.)));
  float fib=texture(uNoise,vec2(an*.95,r*.22)).b*.7+texture(uNoise,vec2(an*2.1,r*.1)).g*.5;
  vec3 ic=mix(vec3(1.,.72,.12),vec3(.85,.22,.02),smoothstep(.2,.75,r))*(.35+fib);ic=mix(ic,vec3(.25,.9,.45),smoothstep(.28,.16,r)*.35);
  vec3 a=mix(vec3(.02,.014,.008),ic*pup,iris);
  vec3 c=shade(a*.4,N,Vw,.08,vec3(.05),1.,0.,vP);
  c+=a*uEyeC*uEyeI*(iris*pup);
  finish(c,vP);}`;
const bladeV=/*glsl*/`in vec4 aI;out vec3 vP,vN,vO;out vec2 vUv;out float vR;
void main(){vec3 p=position;float t=p.y;p.z+= (sin(uT*1.1+aI.x*6.28)*.05+sin(uT*2.3+aI.x*17.)*.02)*t*t*aI.y;p.x+=sin(uT*1.4+aI.x*12.)*.04*t*t*aI.y;
 vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vP=w.xyz;vO=position;vUv=uv;vR=aI.x;mat3 m=mat3(modelMatrix)*mat3(instanceMatrix);vN=normalize(m*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const bladeF=/*glsl*/`in vec3 vP,vN,vO;in vec2 vUv;in float vR;
void main(){${CLIP}
  vec3 Vw=normalize(cameraPosition-vP);vec3 N=normalize(vN);if(dot(N,Vw)<0.)N=-N;
  float t=vO.y;float st=texture(uNoise,vec2(vUv.x*.35+vR,t*.09+vR*3.)).g;
  N=normalize(N+(st-.5)*.7*normalize(cross(N,vec3(.3,1.,.2))));
  vec3 a=mix(vec3(.004,.014,.012),vec3(.008,.045,.038),smoothstep(.1,.6,t)*vR);a=mix(a,vec3(.11,.066,.026),smoothstep(.5,1.,t)*(.3+.6*vR));a*=.35+1.1*st;
  vec3 F0=mix(vec3(.04,.10,.10),vec3(.24,.15,.07),smoothstep(.5,1.,t));
  finish(shade(a,N,Vw,.36,F0,.35+.65*smoothstep(0.,.35,t),.5,vP),vP);}`;
function bladeGeo(){ // curved tapering lens-section spine, bends toward -z
  const n=12,P=[],N=[],U=[],I=[];const sec=[[-.5,0],[0,.5],[.5,0],[0,-.5]];
  for(let i=0;i<=n;i++){const t=i/n,w=.30*Math.pow(1-t,.8)*(1+.5*Math.sin(t*3)),h=.10*(1-t)+.004;const z=-.55*t*t;
    for(let k=0;k<=4;k++){const s=sec[k%4];P.push(s[1]*h*1.0,t,z+s[0]*w);const nx=[-.0,1,0,-1,-.0][k],nz=[-1,0,1,0,-1][k];const l=Math.hypot(nx,nz*.5,.15);N.push(nx/l,.15/l,nz*.5/l);U.push(k/4,t)}}
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*5+k,b=a+1,c=a+5,d=c+1;I.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
const blades=(list)=>{const g=bladeGeo();const m=new THREE.InstancedMesh(g,mk(bladeV,bladeF,{},{side:THREE.DoubleSide}),list.length);const a=new Float32Array(list.length*4);
  list.forEach((l,i)=>{if(l.m)m.setMatrixAt(i,l.m);a[i*4]=l.r;a[i*4+1]=l.w??1});g.setAttribute('aI',new THREE.InstancedBufferAttribute(a,4));const q=flat(m);return q};
function basis(pos,dir,side,sc,wide){ // blade: local y->dir, local z-> plane
  const y=dir.clone().normalize();let x=side.clone().sub(y.clone().multiplyScalar(side.dot(y))).normalize();const z=new THREE.Vector3().crossVectors(x,y);
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(sc*wide),y.multiplyScalar(sc),z.multiplyScalar(sc*wide)).setPosition(pos)}
export async function makeNaga(L=96){
  const meta=await (await fetch('/assets/head.json')).json(),buf=await (await fetch('/assets/head.bin')).arrayBuffer();
  const geo=m=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(buf,m.pos,m.nv*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(buf,m.nrm,m.nv*3),3));g.setAttribute('att',new THREE.BufferAttribute(new Float32Array(buf,m.att,m.nv*3),3));g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf,m.idx,m.nf*3),1));return g};
  const root=new THREE.Group(),head=new THREE.Group();head.scale.setScalar(S);root.add(head);
  const hm=mk(headV,headF,{},{side:THREE.DoubleSide});const up=new THREE.Mesh(geo(meta.upper),hm);head.add(up);
  const jaw=new THREE.Group();jaw.position.set(0,-.14,-.36);const lo=new THREE.Mesh(geo(meta.lower),hm);lo.position.set(0,.14,.36);jaw.add(lo);head.add(jaw);
  const eu={uOpen:{value:1},uEyeC:{value:new THREE.Color(1,.75,.25)},uEyeI:{value:2}};
  const STD=`out vec3 vP,vN,vO;out vec2 vUv;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vO=normalize(position);vUv=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
  for(const s of[1,-1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.108,48,32),mk(STD,eyeF,eu));e.position.set(.300*s,.212,.212);e.rotation.set(-.10,s*1.02,0,'YXZ');e.scale.x=1;head.add(e)}
  // --- mane : layered swept-back spines around the occiput
  const R=rng(11),ML=[];
  for(let ring=0;ring<8;ring++){const z=-.40-ring*.15,n=17+ring*2;for(let i=0;i<n;i++){const u=(i+.5*(ring%2)+R()*.35)/n*2-1;const a=u*2.25;const top=Math.cos(a);
    const rx=.40+ring*.012,ry=.40;const p=V(Math.sin(a)*rx,.02+Math.cos(a)*ry*(top>0?1:.95),z);
    const rad=V(Math.sin(a),Math.cos(a),0);const d=rad.clone().multiplyScalar(.72+.35*Math.max(top,0)).add(V(0,0,-1.0-.25*R())).add(V((R()-.5)*.25,(R()-.5)*.25,0));
    const sz=(.52+.50*Math.max(top,0)+.22*R())*(ring<1?.7:1.05)*(1-.04*ring);
    ML.push({m:basis(p,d,V(Math.cos(a),-Math.sin(a),0),sz,.62),r:R(),w:1})}}
  // jaw-line & cheek frill, nose/brow spines
  for(const s of[1,-1]){for(let i=0;i<9;i++){const t=i/8;ML.push({m:basis(V(s*(.36+.05*t),-.05-.16*t,-.18-.5*t),V(s*(.75),-.32-.2*R(),-1),V(0,1,0),.22+.20*t+.05*R(),.6),r:R()})}
    for(let i=0;i<5;i++)ML.push({m:basis(V(s*(.24+.05*i),.40-.005*i*i,.22-.11*i),V(s*.35,.8,-.8),V(1,0,0),.13+.035*i,.6),r:R()})}
  for(let i=0;i<7;i++)ML.push({m:basis(V(0,.255+.026*i,.88-.16*i),V(0,.75,-1),V(1,0,0),.07+.022*i,.8),r:R()});
  const mane=blades(ML);head.add(mane);
  // --- body tube
  const NR=560,NT=40,pos=new Float32Array((NR+1)*(NT+1)*3),nor=pos.slice(),tan=pos.slice(),aS=new Float32Array((NR+1)*(NT+1)*4),idx=[];
  for(let i=0;i<NR;i++)for(let j=0;j<NT;j++){const a=i*(NT+1)+j,b=a+1,c=a+NT+1,d=c+1;idx.push(a,b,c,b,d,c)}
  const bg=new THREE.BufferGeometry();for(const[n,a,k]of[['position',pos,3],['normal',nor,3],['aT',tan,3],['aS',aS,4]])bg.setAttribute(n,new THREE.BufferAttribute(a,k).setUsage(THREE.DynamicDrawUsage));bg.setIndex(idx);
  const body=new THREE.Mesh(bg,mk(bodyV,bodyF,{},{side:THREE.DoubleSide}));body.frustumCulled=false;root.add(body);
  // dorsal spines (2 rows) + lateral
  const ds=[];for(let s=.2;s<L*.97;s+=lerp(.55,.95,Math.min(s/20,1)))ds.push({s,k:0,r:R()});
  for(let s=.4;s<L*.7;s+=1.15)for(const k of[1,-1])ds.push({s,k,r:R()});
  const dors=blades(ds.map(d=>({r:d.r,w:.35})));root.add(dors);
  // whiskers + beard strands
  const wh=[];const WM=mk(bodyV,/*glsl*/`in vec3 vP,vN,vTg;in vec4 vS;void main(){${CLIP}vec3 Vw=normalize(cameraPosition-vP);vec3 a=mix(vec3(.02,.05,.04),vec3(.16,.095,.04),vS.w);finish(shade(a,normalize(vN),Vw,.5,vec3(.06,.055,.04),.9,.3,vP),vP);}`);
  const mkW=(p,d,len,r,ph)=>{const n=36,m=6,g=new THREE.BufferGeometry(),P=new Float32Array((n+1)*(m+1)*3),I=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j;I.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}
    const w={p,d:d.normalize(),len,r,ph,n,m,P,N:P.slice(),T:P.slice(),S:new Float32Array((n+1)*(m+1)*4)};for(const[k,a,c]of[['position',P,3],['normal',w.N,3],['aT',w.T,3],['aS',w.S,4]])g.setAttribute(k,new THREE.BufferAttribute(a,c));g.setIndex(I);w.g=g;const me=new THREE.Mesh(g,WM);me.frustumCulled=false;root.add(me);wh.push(w)};
  for(const s of[1,-1]){mkW(V(s*.17,.03,1.14),V(s*1,.25,.35),7.5,.125,s*2);mkW(V(s*.2,-.06,.92),V(s*.8,-.45,.1),4.2,.085,s*3+1);
    for(let i=0;i<5;i++)mkW(V(s*(.05+.055*i),-.40+.012*i,.86-.24*i),V(s*.3,-1,-.25-.1*i),1.9+.6*R(),.07,i+s)}
  const N={root,head,jaw,eye:eu,L,pts:[],
   radius(s){const L=N.L;return lerp(1.36,2.25,ss(0,20,s))*Math.pow(Math.max(1-Math.pow(Math.max((s-L*.45)/(L*.55),0),1.6),0),.9)+.03},
   // o:{head:V3,dir:V3,up:V3,pts:[V3...],jaw,open,eyeI,t}
   pose(o){const t=o.t,dir=o.dir.clone().normalize();let u=(o.up||V(0,1,0)).clone();u.sub(dir.clone().multiplyScalar(u.dot(dir))).normalize();const x=new THREE.Vector3().crossVectors(u,dir);
    head.matrixAutoUpdate=true;head.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,u,dir));head.position.copy(o.head);
    jaw.rotation.x=(o.jaw||0);eu.uOpen.value=o.open??1;eu.uEyeI.value=o.eyeI??2;
    const p0=o.head.clone().addScaledVector(dir,-1.12*S).addScaledVector(u,-.03*S);
    const cp=[p0,p0.clone().addScaledVector(dir,-2.6),...o.pts];const cu=new THREE.CatmullRomCurve3(cp,false,'centripetal');cu.arcLengthDivisions=500;
    const len=Math.min(cu.getLength(),N.L);const full=cu.getLength();N.len=len;
    let U=u.clone(),pT=null;const Pc=[],fr=[];
    for(let i=0;i<=NR;i++){const s=len*i/NR;const q=cu.getPointAt(Math.min(s/full,1));Pc.push(q)}
    for(let i=0;i<=NR;i++){const a=Pc[Math.max(i-1,0)],b=Pc[Math.min(i+1,NR)];const T=a.clone().sub(b).normalize(); // toward head
      U.sub(T.clone().multiplyScalar(U.dot(T))).normalize();
      if(o.roll){const w=o.roll;const g=V(0,1,0);g.sub(T.clone().multiplyScalar(g.dot(T)));const gl=g.length();U.addScaledVector(g,w*gl*ss(6,30,len*i/NR)).normalize();U.sub(T.clone().multiplyScalar(U.dot(T))).normalize()}
      const X=new THREE.Vector3().crossVectors(U,T);const s=len*i/NR;const scl=N.L/len;const r=N.radius(s*scl);fr.push({p:Pc[i],T,U:U.clone(),X,r,s});
      for(let j=0;j<=NT;j++){const th=(j/NT)*2*Math.PI-Math.PI,c=Math.cos(th),sn=Math.sin(th);const ry=c>0?1.10:.92,k=i*(NT+1)+j;
        const px=X.x*sn*r+U.x*c*r*ry,py=X.y*sn*r+U.y*c*r*ry,pz=X.z*sn*r+U.z*c*r*ry;
        pos[k*3]=Pc[i].x+px;pos[k*3+1]=Pc[i].y+py;pos[k*3+2]=Pc[i].z+pz;
        const nl=Math.hypot(sn,c/ry);nor[k*3]=(X.x*sn+U.x*c/ry)/nl;nor[k*3+1]=(X.y*sn+U.y*c/ry)/nl;nor[k*3+2]=(X.z*sn+U.z*c/ry)/nl;
        tan[k*3]=T.x;tan[k*3+1]=T.y;tan[k*3+2]=T.z;aS[k*4]=s;aS[k*4+1]=th;aS[k*4+2]=r;aS[k*4+3]=s/len}}
    for(const n of['position','normal','aT','aS'])bg.attributes[n].needsUpdate=true;
    ds.forEach((d,i)=>{const s=d.s*len/N.L,f=fr[Math.min(Math.round(s/len*NR),NR)];const g=ss(0,6,d.s)*.35+.65;let m;
      if(d.k===0){const sz=f.r*(.75+.5*d.r)*g+.05;m=basis(f.p.clone().addScaledVector(f.U,f.r*1.02),f.U.clone().addScaledVector(f.T,-.75),f.X,sz,.85)}
      else{const a=.42*d.k;const n=f.U.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.X,Math.sin(a));m=basis(f.p.clone().addScaledVector(n,f.r*1.02),n.clone().addScaledVector(f.T,-1.1),new THREE.Vector3().crossVectors(n,f.T),f.r*(.26+.2*d.r)*g+.02,.8)}
      dors.setMatrixAt(i,m)});dors.instanceMatrix.needsUpdate=true;
    head.updateMatrixWorld(true);const hq=head.quaternion;const drag=o.drag||V(0,-1,0),dg=o.dragK??1;
    for(const w of wh){let isJ=w.p.y<-.3;const q=(isJ?w.p.clone().sub(jaw.position):w.p.clone()).applyMatrix4(isJ?jaw.matrixWorld:head.matrixWorld);const d=w.d.clone().applyQuaternion(hq);const st=w.len/w.n;
      const sx=V(1,0,0).applyQuaternion(hq);
      for(let i=0;i<=w.n;i++){const a=i/w.n;const k=i*(w.m+1);const wv=Math.sin(t*1.25-a*4.2+w.ph)*.16+Math.sin(t*.7-a*7+w.ph*2.1)*.07;
        d.addScaledVector(drag,.050*dg*(w.len>3?.55+.6*a:1.2)).addScaledVector(sx,wv*.22).addScaledVector(u,Math.cos(t*1.0-a*5+w.ph)*.022).normalize();
        const A=new THREE.Vector3().crossVectors(d,V(.3,.2,1)).normalize(),B=new THREE.Vector3().crossVectors(d,A),r=w.r*(1-a*.93);
        for(let j=0;j<=w.m;j++){const h=j/w.m*6.2832,c=Math.cos(h),s=Math.sin(h),z=(k+j)*3;const nx=A.x*c+B.x*s,ny=A.y*c+B.y*s,nz=A.z*c+B.z*s;w.P[z]=q.x+nx*r;w.P[z+1]=q.y+ny*r;w.P[z+2]=q.z+nz*r;w.N[z]=nx;w.N[z+1]=ny;w.N[z+2]=nz;w.S[(k+j)*4+3]=a}
        q.addScaledVector(d,st)}
      for(const n of['position','normal','aS'])w.g.attributes[n].needsUpdate=true}
    N.frames=fr;}
  };return N}
