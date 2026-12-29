// Sistem bahan: satu model pencahayaan PBR (GGX + langit HDR prosedural + bayang) dengan "cangkuk" permukaan.
import * as T from 'three';
export const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const ease=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)};

export const U={ // uniform dikongsi semua bahan
  uTime:{value:0},uSun:{value:v3(0,1,0)},uGlowD:{value:v3(0,0,1)},uSunC:{value:v3()},uZen:{value:v3()},uHor:{value:v3()},uGlow:{value:v3()},uGnd:{value:v3()},
  uCloud:{value:v3(.5,0,0)},uNight:{value:0},uFog:{value:new T.Vector4(.00025,.004,1,0)},uEnv:{value:null},uShadow:{value:null},uShM:{value:new T.Matrix4()},uShOn:{value:1},
  uCore:{value:0},uFloor:{value:0},uGlass:{value:0},uHolo:{value:0},uHoloA:{value:0},uLed:{value:0},uSpire:{value:1},
  uEra:{value:0},uDig:{value:0},uScan:{value:-9999},uCity:{value:1},uFuture:{value:0},uSite:{value:1},
  uPL:{value:[v3(),v3(),v3(),v3()]},uPLC:{value:[v3(),v3(),v3(),v3()]},uRes:{value:new T.Vector2(1920,1080)},uCut:{value:0}
};
export const NOISE=`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 q){q=fract(q*.1031);q+=dot(q,q.zyx+31.32);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float fbm3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
// garisan ditapis: x dalam sel, w = lebar garisan sebagai pecahan sel
float gl(float x,float w){float f=max(fwidth(x),1e-4);float d=abs(fract(x-.5)-.5);float l=1.-smoothstep(w*.5-f*.6,w*.5+f*.6,d);return mix(l,w,smoothstep(.35,1.1,f));}
`;
export const COMMON=`
precision highp float;precision highp int;
uniform float uTime,uNight,uShOn,uCore,uFloor,uGlass,uHolo,uHoloA,uLed,uSpire,uEra,uDig,uScan,uCity,uFuture,uSite,uCut;
uniform vec3 uGlowD,uSun,uSunC,uZen,uHor,uGlow,uGnd,uCloud;uniform vec4 uFog;uniform sampler2D uEnv;uniform highp sampler2D uShadow;uniform mat4 uShM;
uniform vec3 uPL[4],uPLC[4];uniform vec2 uRes;
`+NOISE;
export const SKY=`
vec3 skyBase(vec3 d){float y=max(d.y,0.);float m=pow(1.-y,3.2);vec3 c=mix(uZen,uHor,m);
 float s=max(dot(d,uGlowD),0.);float low=pow(1.-y,5.);
 c+=uGlow*(pow(s,5.)*.35*low+pow(s,40.)*.6+pow(s,2.)*.16*low);return c;}
vec3 sky(vec3 d,bool disc){vec3 c=skyBase(d);
 if(d.y>.005){vec2 p=d.xz/(d.y+.11);vec2 q=p*.9+uCloud.yz;float n=fbm(q+fbm3(q*1.7)*.55);
  float cov=uCloud.x;float k=smoothstep(1.-cov,1.32-cov*.75,n);
  float n2=fbm3(q*1.0+uGlowD.xz*.16);float lit=clamp(.55+(n-n2)*2.2,0.,1.);
  float s=max(dot(d,uGlowD),0.);
  float wm=pow(s*.5+.5,3.5);vec3 cc=mix(uZen*.6+uHor*.22,mix(uZen*1.5+uHor*.45,uHor*.95+uSunC*.085+uGlow*(.12+.7*pow(s,6.)),wm),lit);
  c=mix(c,cc,k*smoothstep(.005,.12,d.y)*.88);}
 if(disc){float s=dot(d,uSun);c+=uSunC*2.5*smoothstep(.99988,.99996,s);
  if(uNight>.4){vec2 g=vec2(atan(d.z,d.x)*170.,d.y*170.);vec2 i=floor(g);float h=h21(i);c+=vec3(.55,.65,.8)*step(.993,h)*smoothstep(.35,.0,length(fract(g)-.5))*(uNight-.4)*.25*smoothstep(.15,.5,d.y);}}
 return c;}
`;
export const FRAG_HEAD=COMMON+`
in vec3 vW,vN,vP,vC,vS;in vec2 vUv;in vec4 vA;out vec4 oC;
struct S{vec3 alb;float ro;float me;vec3 em;vec3 n;float al;float f0;float ao;};
vec3 env(vec3 d,float r){return textureLod(uEnv,vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5),r).rgb;}
float shadow(vec3 w,vec3 n){if(uShOn<.5)return 1.;vec4 q=uShM*vec4(w+n*.9,1.);vec3 p=q.xyz*.5+.5;if(any(lessThan(p,vec3(0)))||any(greaterThan(p,vec3(1))))return 1.;
 float ang=h21(gl_FragCoord.xy)*6.28;mat2 R=mat2(cos(ang),sin(ang),-sin(ang),cos(ang));float s=0.;vec2 px=1.35/vec2(textureSize(uShadow,0));
 const vec2 K[6]=vec2[6](vec2(-.33,.8),vec2(.75,.4),vec2(.4,-.7),vec2(-.8,-.35),vec2(.1,.15),vec2(-.2,-.1));
 for(int i=0;i<6;i++)s+=step(p.z-.0006,texture(uShadow,p.xy+R*K[i]*px).r);
 float e=smoothstep(.5,.44,max(abs(p.x-.5),abs(p.y-.5)));return mix(1.,s/6.,e);}
vec3 fog(vec3 c,vec3 w){vec3 d=w-cameraPosition;float L=length(d);d/=L;
 float b=uFog.y;float dy=d.y*L*b;float f=uFog.x*exp(-max(cameraPosition.y,0.)*b)*(abs(dy)>1e-3?(1.-exp(-dy))/dy:1.)*L;f=1.-exp(-f);
 float s=max(dot(d,uGlowD),0.);vec3 fc=mix(uHor,uZen,.18)*uFog.z+uGlow*(pow(s,6.)*.4+pow(s,2.)*.1);return mix(c,fc,clamp(f,0.,1.));}
float D(float nh,float a){float a2=a*a;float d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
vec3 shade(S s){vec3 V=normalize(cameraPosition-vW);vec3 n=s.n;float nv=max(dot(n,V),.02);
 vec3 F0=mix(vec3(s.f0),s.alb,s.me);vec3 dif=s.alb*(1.-s.me);float a=max(s.ro*s.ro,.002);
 float nl=dot(n,uSun);vec3 c=vec3(0);
 if(nl>0.){float sh=shadow(vW,vN);vec3 h=normalize(V+uSun);float nh=max(dot(n,h),0.),vh=max(dot(V,h),0.);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
  float k=a*.5;float G=1./((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.);c+=(dif/3.14159*(1.-F)+min(D(nh,a)*G,60.)*F)*uSunC*nl*sh;}
 vec3 am=mix(uGnd,mix(uZen,uHor,.45),n.y*.5+.5);am+=uGlow*.12*max(dot(n,normalize(vec3(uGlowD.x,.15,uGlowD.z))),0.);
 c+=dif*am*s.ao;
 vec3 R=reflect(-V,n);vec3 F=F0+(max(vec3(1.-s.ro),F0)-F0)*pow(1.-nv,5.);
 c+=F*env(R,s.ro*7.)*mix(1.,s.ao,.6);
 for(int i=0;i<4;i++){if(uPLC[i].x+uPLC[i].y+uPLC[i].z<=0.)continue;vec3 L=uPL[i]-vW;float d2=dot(L,L);L/=sqrt(d2);float q=max(dot(n,L),0.);vec3 h=normalize(V+L);
  c+=(dif/3.14159+min(D(max(dot(n,h),0.),max(a,.03)),20.)*F0*.25)*uPLC[i]*q/(d2+30.);}
 return c+s.em;}
`;
const VERT=(vdef,ia)=>COMMON.replace(/float gl\(.*\n/,'')+`
out vec3 vW,vN,vP,vC,vS;out vec2 vUv;out vec4 vA;
${ia?'in vec4 iA;':''}
#ifdef HASC
in vec3 col;
#endif
void main(){vec3 p=position,n=normal;vec4 A=${ia?'iA':'vec4(0)'};
#ifdef HASC
vC=col;
#else
vC=vec3(1);
#endif
vS=vec3(1);
#ifdef USE_INSTANCING
vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
#endif
${vdef}
vP=p;vUv=uv;vA=A;
#ifdef USE_INSTANCING
p=(instanceMatrix*vec4(p,1.)).xyz;n=mat3(instanceMatrix)*(n/(vS*vS));
#endif
vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
// surf: kod GLSL yang mengubah s ; clip: kod yang boleh discard
export function mat({surf='',clip='',vert='',ia=false,col=false,add=false,raw=null,side=T.FrontSide,extra={},depthWrite=true,depthTest=true,fogOn=true}){
  const uniforms=Object.assign({},U,extra);const defines=col?{HASC:1}:{};
  const decl=Object.keys(extra).map(k=>`uniform ${extra[k].type||'float'} ${k};`).join('');
  const f=raw?FRAG_HEAD+decl+`void main(){${clip}\n vec4 r=vec4(0);${raw}\n oC=r;}`:
  FRAG_HEAD+decl+`void main(){${clip}\n S s;s.alb=vC;s.ro=.8;s.me=0.;s.em=vec3(0);s.n=normalize(vN)*(gl_FrontFacing?1.:-1.);s.al=1.;s.f0=.04;s.ao=1.;${surf}\n vec3 oc=shade(s);${fogOn?'oc=fog(oc,vW);':''}oC=vec4(oc,1.);}`;
  const o={glslVersion:T.GLSL3,uniforms,defines,side,vertexShader:VERT(vert,ia),fragmentShader:f};
  if(decl)o.vertexShader=o.vertexShader.replace('void main(){',decl+'\nvoid main(){');
  if(add)Object.assign(o,{transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthWrite:false});else o.depthWrite=depthWrite;
  o.depthTest=depthTest;
  const m=new T.ShaderMaterial(o);
  if(!add&&!raw)m.shadowMat=new T.ShaderMaterial({...o,side:T.DoubleSide,fragmentShader:FRAG_HEAD+decl+`void main(){${clip}\noC=vec4(1);}`});
  return m;}
// Pembina geometri bercantum dengan warna per-bucu
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export class B{constructor(){this.g=[]}
  add(g,c,m){if(g.index)g=g.toNonIndexed();if(m)g.applyMatrix4(m);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('col',new T.BufferAttribute(a,3));if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));for(const k in g.attributes)if(!['position','normal','uv','col'].includes(k))g.deleteAttribute(k);this.g.push(g);return this}
  m(x,y,z,rx=0,ry=0,rz=0){return new T.Matrix4().compose(v3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),v3(1,1,1))}
  box(w,h,d,x,y,z,c,rx,ry,rz){return this.add(new T.BoxGeometry(w,h,d),c,this.m(x,y,z,rx,ry,rz))}
  cyl(r1,r2,h,x,y,z,c,rx,ry,rz,s=10){return this.add(new T.CylinderGeometry(r1,r2,h,s),c,this.m(x,y,z,rx,ry,rz))}
  sph(r,x,y,z,c,s=8){return this.add(new T.SphereGeometry(r,s,Math.max(4,s*.7|0)),c,this.m(x,y,z))}
  bar(a,b,w,c){const d=b.clone().sub(a),L=d.length();const g=new T.BoxGeometry(w,L,w);const q=new T.Quaternion().setFromUnitVectors(v3(0,1,0),d.normalize());return this.add(g,c,new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,v3(1,1,1)))}
  lattice(a,b,w,c,step=w*1.2,t=w*.09){const d=b.clone().sub(a),L=d.length(),q=new T.Quaternion().setFromUnitVectors(v3(0,1,0),d.clone().normalize());const P=(i,k)=>{const o=[[-1,-1],[1,-1],[1,1],[-1,1]][i%4];return v3(o[0]*w/2,k,o[1]*w/2).applyQuaternion(q).add(a)};
    for(let i=0;i<4;i++)this.bar(P(i,0),P(i,L),t*1.6,c);const n=Math.max(1,Math.round(L/step));for(let k=0;k<n;k++)for(let i=0;i<4;i++)this.bar(P(i+(k&1),L*k/n),P(i+1-(k&1),L*(k+1)/n),t,c);return this}
  build(){return mergeGeometries(this.g)}}
export function inst(geo,m,list,ia){const g=geo.clone();const I=new T.InstancedMesh(g,m,list.length);const M=new T.Matrix4(),q=new T.Quaternion(),E=new T.Euler();const A=new Float32Array(list.length*4);
  list.forEach((o,i)=>{E.set(o.rx||0,o.ry||0,o.rz||0);q.setFromEuler(E);const s=o.s===undefined?1:o.s;M.compose(v3(o.x,o.y||0,o.z),q,Array.isArray(s)?v3(...s):v3(s,s,s));I.setMatrixAt(i,M);if(o.a)A.set(o.a,i*4)});
  if(ia)g.setAttribute('iA',new T.InstancedBufferAttribute(A,4));I.frustumCulled=false;return I}
