import * as T from 'three';
import {U,COMMON,SKY,FRAG_HEAD,v3} from './lib.js';
const VS=`out vec2 uvv;void main(){uvv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;const qs=new T.Scene();qs.add(quad);const qc=new T.OrthographicCamera(-1,1,1,-1,0,1);
function pass(fs,u){return new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:'precision highp float;in vec2 uvv;out vec4 o;'+fs,uniforms:u,depthTest:false,depthWrite:false})}
const sm=u=>({value:u===undefined?null:u});
export class Post{
 constructor(r,W,Hh,msaa=4){this.r=r;const HF={type:T.HalfFloatType,depthBuffer:false};
  const rt=(w,h,o={})=>new T.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{...HF,...o});
  this.main=rt(W,Hh,{depthBuffer:true,samples:msaa});this.main.depthTexture=new T.DepthTexture(W,Hh,T.FloatType);
  this.env=rt(1024,512,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping});
  this.sh=new T.WebGLRenderTarget(2560,2560,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});this.sh.depthTexture=new T.DepthTexture(2560,2560,T.FloatType);this.shc=new T.OrthographicCamera(-1,1,1,-1,1,4000);
  this.a=rt(W,Hh);this.b=rt(W,Hh);this.ao=rt(W/2,Hh/2);this.ao2=rt(W/2,Hh/2);this.vol=rt(W/4,Hh/4);this.vol2=rt(W/4,Hh/4);
  this.bl=[];let w=W/2,h=Hh/2;for(let i=0;i<6;i++){this.bl.push([rt(w,h),rt(w,h)]);w/=2;h/=2}
  this.W=W;this.H=Hh;const P=this.P={iVP:sm(new T.Matrix4()),pVP:sm(new T.Matrix4()),VP:sm(new T.Matrix4()),cam:sm(v3()),near:sm(1),far:sm(1)};
  const DEP=`uniform highp sampler2D tD;uniform mat4 iVP;uniform vec3 cam;uniform float near,far;float lin(float d){float z=d*2.-1.;return 2.*near*far/(far+near-z*(far-near));}vec3 wp(vec2 u){vec4 q=iVP*vec4(vec3(u,texture(tD,u).r)*2.-1.,1.);return q.xyz/q.w;}float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
  const D={tD:sm(this.main.depthTexture),iVP:P.iVP,cam:P.cam,near:P.near,far:P.far};
  const strip=s=>s.replace('precision highp float;precision highp int;','');
  this.envM=pass(strip(COMMON)+SKY+`void main(){float a=(uvv.x-.5)*6.2831853,e=(uvv.y-.5)*3.14159265;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));vec3 c;
   if(d.y>0.)c=sky(d,false);else{c=mix(uHor,uGnd*1.4,smoothstep(0.,-.25,d.y));}
   float k=a*36.;float hh=.012+.05*pow(h11(floor(k)+5.),3.)+.02*vn(vec2(a*6.,1.));if(d.y<hh*step(.35,h11(floor(k)))&&d.y>-.12){vec2 g=vec2(k*4.,d.y*260.);float l=step(.72,h21(floor(g)))*uNight;c=mix(c,uHor*.35+uGnd*.35,.6)+vec3(1.,.65,.3)*l*.8;}
   o=vec4(min(c,vec3(40.)),1.);}`,{...U,uEnv:sm()});
  this.skyM=pass(strip(COMMON)+SKY+`uniform mat4 iVP;uniform vec3 cam;void main(){vec4 q=iVP*vec4(uvv*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-cam);vec3 c=d.y>0.?sky(d,true):skyBase(vec3(d.x,0.,d.z));c=mix(c,mix(uHor,uZen,.18)*uFog.z,smoothstep(.10,-.01,d.y)*min(uFog.x*2600.,1.)*.6);o=vec4(c,1.);}`,{...U,iVP:P.iVP,cam:P.cam});
  this.aoM=pass(DEP+`uniform vec2 px;void main(){float d=texture(tD,uvv).r;if(d>=1.){o=vec4(1);return;}vec3 p=wp(uvv);vec3 dx=wp(uvv+vec2(px.x,0))-p,dx2=p-wp(uvv-vec2(px.x,0));if(dot(dx2,dx2)<dot(dx,dx))dx=dx2;vec3 dy=wp(uvv+vec2(0,px.y))-p,dy2=p-wp(uvv-vec2(0,px.y));if(dot(dy2,dy2)<dot(dy,dy))dy=dy2;vec3 n=normalize(cross(dx,dy));
   float z=lin(d);float R=clamp(z*.022,.5,9.);float sc=R/z*.9;float a=hh(gl_FragCoord.xy)*6.28;float oc=0.;for(int i=0;i<12;i++){float t=(float(i)+.5)/12.;float an=a+float(i)*2.4;vec2 u=uvv+vec2(cos(an)*px.y/px.x*1.0,sin(an))*vec2(px.x/px.y,1.)*vec2(px.x/px.y,1.)*sc*t;vec3 v=wp(u)-p;float l=length(v);oc+=max(dot(v/max(l,1e-3),n)-.08,0.)*smoothstep(R*1.6,R*.3,l);}
   o=vec4(clamp(1.-oc/12.*2.3,0.,1.),z,0,1);}`,{...D,px:sm(new T.Vector2(1/W,1/Hh))});
  this.aoB=pass(`uniform sampler2D t;uniform vec2 dir;void main(){vec2 c=texture(t,uvv).rg;float s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 q=texture(t,uvv+dir*float(i)).rg;float k=exp(-abs(q.g-c.g)/(c.g*.02+.2));s+=q.r*k;w+=k;}o=vec4(s/w,c.g,0,1);}`,{t:sm(),dir:sm(new T.Vector2())});
  this.volM=pass(DEP+`uniform highp sampler2D uShadow;uniform mat4 uShM;uniform vec3 uSun,uSunC;uniform vec4 uVol;uniform float uTime;uniform vec3 uHoloP;
   float nz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=0.;for(int k=0;k<8;k++){vec3 e=vec3(k&1,(k>>1)&1,(k>>2)&1);vec3 w=mix(1.-f,f,e);a+=w.x*w.y*w.z*hh((i+e).xy+(i+e).z*37.);}return a;}
   void main(){vec3 p=wp(uvv);vec3 d=p-cam;float L=min(length(d),uVol.w);d=normalize(d);float j=hh(gl_FragCoord.xy);vec3 s=vec3(0);float g=.62;float mu=dot(d,uSun);float ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.08+.02;
   for(int i=0;i<20;i++){float t=(float(i)+j)/20.;t*=t;float dt=L*2.*sqrt(t)/20.;vec3 q=cam+d*L*t;float den=uVol.x*exp(-max(q.y,0.)*uVol.y)*(.35+1.3*nz(q*.012+vec3(uTime*.12,0,0)));vec4 m=uShM*vec4(q,1.);vec3 c=m.xyz*.5+.5;float sh=1.;if(all(greaterThan(c,vec3(0)))&&all(lessThan(c,vec3(1))))sh=step(c.z-.001,texture(uShadow,c.xy).r);
    s+=uSunC*ph*sh*den*dt;float r=max(length(q.xz)-28.,0.);if(q.y<uHoloP.x)s+=vec3(.02,.42,.62)*uHoloP.y*den*dt*exp(-r*.018)*.9;}
   o=vec4(min(s,vec3(8.)),lin(texture(tD,uvv).r));}`,{...D,uShadow:sm(),uShM:U.uShM,uSun:U.uSun,uSunC:U.uSunC,uVol:sm(new T.Vector4(.0004,.01,0,1500)),uTime:U.uTime,uHoloP:sm(v3())});
  this.volB=pass(`uniform sampler2D t;uniform vec2 dir;void main(){vec4 c=texture(t,uvv);vec3 s=vec3(0);float w=0.;for(int i=-4;i<=4;i++){vec4 q=texture(t,uvv+dir*float(i));float k=exp(-abs(q.a-c.a)/(c.a*.1+1.))*exp(-float(i*i)/9.);s+=q.rgb*k;w+=k;}o=vec4(s/w,c.a);}`,{t:sm(),dir:sm(new T.Vector2())});
  this.comb=pass(DEP+`uniform sampler2D t,tA,tV;void main(){vec3 c=texture(t,uvv).rgb;float z=lin(texture(tD,uvv).r);float a=mix(texture(tA,uvv).r,1.,smoothstep(500.,2200.,z));o=vec4(c*a+texture(tV,uvv).rgb,z);}`,{...D,t:sm(),tA:sm(),tV:sm()});
  this.dof=pass(`uniform sampler2D t;uniform vec2 px;uniform vec3 uF;float coc(float z){return clamp(abs(1./uF.x-1./z)*uF.y,0.,uF.z);}void main(){vec4 c=texture(t,uvv);float r0=coc(c.a);vec3 s=c.rgb;float w=1.;float R=uF.z;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))))*6.28;
   for(int i=1;i<=28;i++){float q=sqrt(float(i)/28.);float a=float(i)*2.39996+j;vec2 of=vec2(cos(a),sin(a))*q*R;vec4 v=texture(t,uvv+of*px);float rc=coc(v.a);if(v.a>c.a)rc=min(rc,r0*2.);float k=smoothstep(q*R-1.,q*R+.5,rc);s+=min(v.rgb,vec3(30.))*k;w+=k;}o=vec4(s/w,c.a);}`,{t:sm(),px:sm(new T.Vector2(1/W,1/Hh)),uF:sm(v3(300,0,0))});
  this.mb=pass(DEP+`uniform sampler2D t;uniform mat4 pVP;uniform float sh;void main(){vec4 q=iVP*vec4(vec3(uvv,texture(tD,uvv).r)*2.-1.,1.);vec4 p=pVP*vec4(q.xyz/q.w,1.);vec2 v=(uvv-(p.xy/p.w*.5+.5))*sh;float l=length(v);if(l>.03)v*=.03/l;float j=hh(gl_FragCoord.xy)-.5;vec3 s=vec3(0);for(int i=0;i<9;i++)s+=min(texture(t,uvv+v*((float(i)+j)/8.-.5)).rgb,vec3(30.));o=vec4(s/9.,1.);}`,{...D,t:sm(),pVP:P.pVP,sh:sm(.5)});
  this.down=pass(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0);float w=0.;for(int i=0;i<13;i++){vec2 k=i==0?vec2(0):i<5?vec2((i&1)*2-1,(i&2)-1):vec2(float((i-5)%3)-1.,float((i-5)/3)-1.)*2.;vec3 c=texture(t,uvv+k*px).rgb;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.7,th*1.8,l);c/=1.+l*.06;}float q=i<5?2.:1.;s+=c*q;w+=q;}o=vec4(s/w,1.);}`,{t:sm(),px:sm(new T.Vector2()),th:sm(0)});
  this.up=pass(`uniform sampler2D t,t2;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(t2,uvv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(texture(t,uvv).rgb+s/16.*k,1.);}`,{t:sm(),t2:sm(),px:sm(new T.Vector2()),k:sm(.8)});
  this.fin=pass(`uniform sampler2D t,tB;uniform vec2 px;uniform float exp_,frame,bloom,fade,sat;uniform vec3 lift,gain;float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   vec3 aces(vec3 c){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(b*c,0.,1.);}
   vec3 S(vec2 u){vec3 c=texture(t,u).rgb;vec3 b=(texture(t,u+vec2(px.x,0)).rgb+texture(t,u-vec2(px.x,0)).rgb+texture(t,u+vec2(0,px.y)).rgb+texture(t,u-vec2(0,px.y)).rgb)*.25;return mix(c,b,.22);}
   void main(){vec2 d=uvv-.5;float r2=dot(d,d);float ca=smoothstep(.12,.5,r2)*.0032;vec3 c=S(uvv);if(ca>0.){c.r=S(uvv-d*ca).r;c.b=S(uvv+d*ca).b;}
   c+=texture(tB,uvv).rgb*bloom;c*=exp_*(1.-r2*.62);c=aces(c*1.25);
   c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=c*gain+lift*(1.-l)*(1.-l);c=mix(c,c*c*(3.-2.*c),.28);
   float g=hh(gl_FragCoord.xy+frame*17.13)+hh(gl_FragCoord.yx*1.7+frame*9.7)-1.;c+=g*.021*(1.-l*.6);o=vec4(c*fade,1.);}`,{t:sm(),tB:sm(),px:sm(new T.Vector2(1/W,1/Hh)),exp_:sm(1),frame:sm(0),bloom:sm(.1),fade:sm(1),sat:sm(1.06),lift:sm(v3()),gain:sm(v3(1,1,1))});
 }
 q(m,t){quad.material=m;this.r.setRenderTarget(t);this.r.render(qs,qc)}
 render(scene,cam,prevVP,s){const r=this.r,P=this.P;cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();cam.updateProjectionMatrix();
  P.VP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);P.iVP.value.copy(P.VP.value).invert();P.pVP.value.copy(prevVP);P.cam.value.copy(cam.position);P.near.value=cam.near;P.far.value=cam.far;
  U.uEnv.value=null;this.q(this.envM,this.env);
  // bayang
  const sc=this.shc,S=s.shSize,c=s.shC;sc.left=sc.bottom=-S;sc.right=sc.top=S;sc.position.copy(c).addScaledVector(U.uSun.value,2000);sc.up.set(0,1,0);sc.lookAt(c);sc.updateProjectionMatrix();sc.updateMatrixWorld();sc.matrixWorldInverse.copy(sc.matrixWorld).invert();U.uShM.value.multiplyMatrices(sc.projectionMatrix,sc.matrixWorldInverse);
  U.uShadow.value=null;const sw=[];scene.traverseVisible(o=>{if(o.isMesh){sw.push([o,o.material,o.visible]);if(o.material.shadowMat&&!o.userData.noSh)o.material=o.material.shadowMat;else o.visible=false}});
  r.setRenderTarget(this.sh);r.clear();if(U.uShOn.value>.5)r.render(scene,sc);for(const[o,m,v]of sw){o.material=m;o.visible=v}
  U.uShadow.value=this.sh.depthTexture;U.uEnv.value=this.env.texture;
  r.setRenderTarget(this.main);r.clear();this.q(this.skyM,this.main);r.setRenderTarget(this.main);r.render(scene,cam);
  this.q(this.aoM,this.ao);const u=this.aoB.uniforms;u.t.value=this.ao.texture;u.dir.value.set(2/this.W,0);this.q(this.aoB,this.ao2);u.t.value=this.ao2.texture;u.dir.value.set(0,2/this.H);this.q(this.aoB,this.ao);
  const vm=this.volM.uniforms;vm.uShadow.value=this.sh.depthTexture;vm.uVol.value.set(...s.vol);vm.uHoloP.value.set(U.uHolo.value,U.uHoloA.value*(s.holoFog??1),0);this.q(this.volM,this.vol);
  const vb=this.volB.uniforms;vb.t.value=this.vol.texture;vb.dir.value.set(4/this.W,0);this.q(this.volB,this.vol2);vb.t.value=this.vol2.texture;vb.dir.value.set(0,4/this.H);this.q(this.volB,this.vol);
  const cu=this.comb.uniforms;cu.t.value=this.main.texture;cu.tA.value=this.ao.texture;cu.tV.value=this.vol.texture;this.q(this.comb,this.a);
  let cur=this.a,oth=this.b;if(s.dof){this.dof.uniforms.t.value=cur.texture;this.dof.uniforms.uF.value.set(s.dof[0],s.dof[1]*Math.min(this.W,this.H)/1080,s.dof[2]*Math.min(this.W,this.H)/1080);this.q(this.dof,oth);[cur,oth]=[oth,cur]}
  this.mb.uniforms.t.value=cur.texture;this.q(this.mb,oth);[cur,oth]=[oth,cur];
  let src=cur.texture;this.bl.forEach(([d],i)=>{const x=this.down.uniforms;x.t.value=src;x.px.value.set(.5/d.width,.5/d.height);x.th.value=i?0:(s.th||1.1);this.q(this.down,d);src=d.texture});
  for(let i=this.bl.length-2;i>=0;i--){const x=this.up.uniforms;x.t.value=this.bl[i][0].texture;x.t2.value=src;x.px.value.set(1/this.bl[i+1][0].width,1/this.bl[i+1][0].height);this.q(this.up,this.bl[i][1]);src=this.bl[i][1].texture}
  const f=this.fin.uniforms;f.t.value=cur.texture;f.tB.value=src;f.exp_.value=s.exp;f.frame.value=s.frame%997;f.bloom.value=s.bloom??.09;f.fade.value=s.fade??1;f.sat.value=s.sat??1.06;f.lift.value.set(...(s.lift||[-.004,.008,.016]));f.gain.value.set(...(s.gain||[1.02,1,.98]));
  this.q(this.fin,null)}
}
