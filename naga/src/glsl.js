import * as THREE from 'three';
const tl=new THREE.TextureLoader();
export const tex=(n,srgb=false)=>new Promise(r=>tl.load('/assets/'+n,t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;r(t)}));
// uniforms shared BY REFERENCE between every material
export const G={
 uT:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color(1,1,1)},
 uAmbT:{value:new THREE.Color()},uAmbB:{value:new THREE.Color()},uEnv:{value:null},uEnvI:{value:1},
 uFogC:{value:new THREE.Color()},uFogS:{value:new THREE.Color()},uFog:{value:new THREE.Vector4(.001,.02,0,1)},
 uUnder:{value:0},uDeep:{value:new THREE.Color(.004,.02,.02)},uClarity:{value:.35},uClip:{value:0},
 uNoise:{value:null},uRock:{value:null},uWaterN:{value:null},uScales:{value:null},
 uShadow:{value:null},uShM:{value:new THREE.Matrix4()},uShOn:{value:0},uPass:{value:0},uFol:{value:new THREE.Color(1,1,1)},uFire:{value:new THREE.Vector4(0,0,0,0)},uJit:{value:new THREE.Vector4()},
 uRimC:{value:new THREE.Color(0,0,0)},uRimD:{value:new THREE.Vector3(0,0,-1)},uGlow:{value:0},uWind:{value:1},uSurfY:{value:0}
};
export const COMMON=/*glsl*/`
precision highp float;precision highp sampler2D;
uniform float uPass,uT,uEnvI,uUnder,uClarity,uClip,uShOn,uGlow,uWind,uSurfY;uniform vec3 uSun,uSunC,uAmbT,uAmbB,uFogC,uFogS,uDeep,uRimC,uRimD;uniform vec4 uFog,uJit,uFire;uniform vec3 uFol;
uniform sampler2D uEnv,uNoise,uRock,uWaterN,uScales,uShadow;uniform mat4 uShM;
#define PI 3.14159265
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
export const FRAG=COMMON+/*glsl*/`
layout(location=0) out vec4 oC;
vec2 eq(vec3 d){return vec2(atan(d.z,d.x)/(2.*PI)+.5,asin(clamp(d.y,-1.,1.))/PI+.5);}
vec3 envL(vec3 d,float lod){return textureLod(uEnv,eq(d),lod).rgb*uEnvI;}
float shadow(vec3 wp,vec3 N){
  if(uShOn<.5)return 1.;
  vec4 q=uShM*vec4(wp+N*.12,1.);vec3 p=q.xyz*.5+.5;
  if(p.x<.0||p.y<.0||p.x>1.||p.y>1.||p.z>1.)return 1.;
  float s=0.;float a=uJit.z*6.283+h21(gl_FragCoord.xy)*6.283;
  for(int i=0;i<3;i++){float an=a+float(i)*2.094;vec2 o=vec2(cos(an),sin(an))*(.0008+.0012*float(i)*uJit.w);
   s+=step(p.z-.0016,texture(uShadow,p.xy+o).r);}
  return s/3.;}
float caustic(vec3 p){vec2 q=(p.xz-uSun.xz/max(uSun.y,.2)*(p.y-uSurfY));
  float a=texture(uNoise,q*.035+uT*vec2(.006,.004)).b,b=texture(uNoise,q*.031-uT*vec2(.005,.007)+.3).b;
  return pow(min(a,b)*1.18,7.)*3.2;}
float gSp=1.;
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
// cook-torrance + SH-ish ambient + prefiltered env
vec3 shade(vec3 alb,vec3 N,vec3 V,float rough,vec3 F0,float ao,float trans,vec3 wp){
  if(uPass>.5)return vec3(0);
  vec3 L=uSun,H=normalize(L+V);float nl=dot(N,L),nv=max(dot(N,V),.03),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
  float sh=shadow(wp,N);vec3 sun=uSunC*sh;
  if(uUnder>.5){float dep=max(uSurfY-wp.y,0.);sun*=exp(-dep*vec3(.075,.030,.026))*(.35+2.2*caustic(wp));}
  float ndl=max(nl,0.);
  vec3 F=F0+(1.-F0)*pow(1.-vh,5.);float k=(rough+1.);k=k*k/8.;
  float vis=1./((nv*(1.-k)+k)*(max(ndl,.001)*(1.-k)+k)*4.);
  vec3 c=alb/PI*sun*ndl*(1.-F)+min(F*ggx(nh,rough)*vis,vec3(14.))*sun*ndl*gSp;
  c+=alb*sun*trans*(pow(max(dot(-V,L),0.),4.)*1.2+max(-nl,0.)*.35)*.5;
  vec3 amb=mix(uAmbB,uAmbT,N.y*.5+.5);c+=alb*amb*ao;
  vec3 R=reflect(-V,N);vec3 Fe=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
  c+=envL(R,rough*6.5)*Fe*ao*gSp*mix(1.,clamp(1.+R.y,0.,1.),.5);
  if(uFire.w>0.){vec3 fl=uFire.xyz-wp;float d2=dot(fl,fl);c+=alb*vec3(1.,.40,.11)*uFire.w*max(dot(N,fl)/sqrt(d2)*.85+.15,0.)/(.6+d2)*(.88+.12*sin(uT*11.)*sin(uT*7.3));}
  float rim=pow(1.-nv,3.)*max(dot(N,uRimD),0.);c+=uRimC*(rim*2.2+ .12*max(dot(N,uRimD),0.))*(alb*6.+F0*2.)*ao;
  return c;}
void finish(vec3 col,vec3 wp){
  if(uPass>.5){oC=vec4(0);return;}
  vec3 rd=wp-cameraPosition;float d=length(rd);rd/=d;
  if(uUnder>.5){
    vec3 ext=vec3(.085,.036,.032)*uFog.x;vec3 tr=exp(-d*ext);
    float up=clamp(rd.y*.5+.5,0.,1.);float sd=pow(max(dot(rd,uSun),0.),5.);
    vec3 sc=mix(uFogC*.12,uFogC,up*up*up)*(1.+2.*sd)+uFogS*sd*.8;
    sc*=exp(-max(uSurfY-cameraPosition.y,0.)*.03);
    col=col*tr+sc*(1.-tr);
  }else{
    if(wp.y<-.02&&cameraPosition.y>0.&&uClip<.5){float p=-wp.y*(1.+1./max(-rd.y,.12));col=mix(uDeep*1.25,col*.10,exp(-p*uClarity*vec3(1.4,.8,.9)));}
    float k=uFog.y,y0=cameraPosition.y-uFog.z,dy=rd.y*d;
    float t=abs(k*dy)<1e-3?1.:(1.-exp(-clamp(k*dy,-60.,60.)))/(k*dy);
    float od=uFog.x*exp(-k*max(y0,-10.))*t*d;float f=(1.-exp(-od))*uFog.w;
    float s=max(dot(rd,uSun),0.);vec3 fc=mix(uFogC,uFogS,pow(s,7.)*.85+pow(s,2.)*.15);
    col=mix(col,fc,f);
  }
  oC=vec4(min(col,vec3(60.)),1.);}
vec3 triN(sampler2D t,vec3 p,vec3 N,float amt){ // triplanar normal map (whiteout-ish)
  vec3 w=pow(abs(N),vec3(5.));w/=w.x+w.y+w.z;
  vec2 a=texture(t,p.zy).xy*2.-1.,b=texture(t,p.xz).xy*2.-1.,c=texture(t,p.xy).xy*2.-1.;
  return normalize(N+amt*(w.x*vec3(0,a.y,a.x)+w.y*vec3(b.x,0,b.y)+w.z*vec3(c.x,c.y,0)));}
vec4 tri4(sampler2D t,vec3 p,vec3 N){vec3 w=pow(abs(N),vec3(5.));w/=w.x+w.y+w.z;return texture(t,p.zy)*w.x+texture(t,p.xz)*w.y+texture(t,p.xy)*w.z;}
`;
export const mk=(vs,fs,u={},o={})=>{const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:COMMON+vs,fragmentShader:FRAG+fs,...o});m.uniforms={...G,...u};return m};
export const STDV=/*glsl*/`
out vec3 vP,vN,vO;out vec2 vUv;
void main(){vec4 w=modelMatrix*
#ifdef USE_INSTANCING
 instanceMatrix*
#endif
 vec4(position,1.);vP=w.xyz;vO=position;vUv=uv;mat3 m=mat3(modelMatrix);
#ifdef USE_INSTANCING
 m=m*mat3(instanceMatrix);
#endif
 vN=normalize(m*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const FH=/*glsl*/`in vec3 vP,vN,vO;in vec2 vUv;`;
export const CLIP=`if(uClip>.5&&vP.y<-.02)discard;`;
// deterministic rng + noise on CPU
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hs=(i,j)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295};
export const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10);return((hs(i,j)*(1-u)+hs(i+1,j)*u)*(1-v)+(hs(i,j+1)*(1-u)+hs(i+1,j+1)*u)*v)*2-1};
export const fbm=(x,y,o=5)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*vn(x,y);const t=x*1.62+y*1.18+17.3;y=-x*1.18+y*1.62+9.1;x=t;a*=.5}return s};
export const ss=(a,b,x)=>{x=Math.min(Math.max((x-a)/(b-a),0),1);return x*x*(3-2*x)};
export const lerp=(a,b,t)=>a+(b-a)*t;

// SwiftShader draws every instance as its own (serial) draw call; expanding to one plain mesh lets it batch triangles across cores.
export function flat(m,sort){const g=m.geometry,n=m.isInstancedMesh?m.count:g.instanceCount,h=new THREE.BufferGeometry(),vc=g.attributes.position.count,ix=g.index.array,ic=ix.length;
 const put=(k,src,sz,inst)=>{const o=new Float32Array(n*vc*sz);for(let i=0;i<n;i++)for(let v=0;v<vc;v++){const a=(inst?i:v)*sz,b=(i*vc+v)*sz;for(let c=0;c<sz;c++)o[b+c]=src[a+c]}h.setAttribute(k,new THREE.BufferAttribute(o,sz))};
 for(const k in g.attributes){const a=g.attributes[k];put(k,a.array,a.itemSize,a.isInstancedBufferAttribute)}
 let mat=m.material;if(m.isInstancedMesh){put('iMat',m.instanceMatrix.array,16,true);mat=mat.clone();for(const k in m.material.uniforms)mat.uniforms[k]=m.material.uniforms[k];mat.vertexShader='in mat4 iMat;\n'+mat.vertexShader.replaceAll('instanceMatrix','iMat')}
 const I=new Uint32Array(n*ic);for(let i=0;i<n;i++)for(let c=0;c<ic;c++)I[i*ic+c]=ix[c]+i*vc;h.setIndex(new THREE.BufferAttribute(I,1));
 const q=new THREE.Mesh(h,mat);q.frustumCulled=false;q.renderOrder=m.renderOrder;Object.assign(q.userData,m.userData);if(m.u)q.u=m.u;
 if(sort){const p=g.attributes.aP.array,key=new Float32Array(n),id=new Uint32Array(n);let lx=1e9,lz=1e9,ly=1e9,ld=new THREE.Vector3();const d=new THREE.Vector3();
  q.userData.sort=cam=>{const c=cam.position;d.set(0,0,-1).applyQuaternion(cam.quaternion);if(Math.hypot(c.x-lx,c.y-ly,c.z-lz)<.6&&d.dot(ld)>.9998)return;lx=c.x;ly=c.y;lz=c.z;ld.copy(d);const hl=Math.hypot(d.x,d.z)||1e-6,fx=d.x/hl,fz=d.z/hl;let k=0;const down=hl<.8;
   for(let i=0;i<n;i++){const x=p[i*4]-c.x,z=p[i*4+2]-c.z,D=x*x+z*z;if(!down&&D>2500&&(x*fx+z*fz)<.62*Math.sqrt(D)-40)continue;key[i]=D;id[k++]=i}
   const s=id.subarray(0,k).sort((a,b)=>key[a]-key[b]);const J=h.index.array;let w=0;for(let j=0;j<k;j++){const b=s[j]*vc;for(let c2=0;c2<ic;c2++)J[w++]=ix[c2]+b}h.setDrawRange(0,w);h.index.needsUpdate=true}}
 if(m.isInstancedMesh){const A=h.attributes.iMat;q.setMatrixAt=(i,M)=>{const e=M.elements,a=A.array;for(let v=0;v<vc;v++)a.set(e,(i*vc+v)*16)};q.instanceMatrix={set needsUpdate(v){A.needsUpdate=true}}}
 return q}
