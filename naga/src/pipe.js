import * as THREE from 'three';
import {G,COMMON,rng} from './glsl.js';
const HF=THREE.HalfFloatType;
const VS=`out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Pipe{
 constructor(r,W,H,OW,OH){Object.assign(this,{r,W,H,OW,OH});
  const rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:HF,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o});
  this.hdr=rt(W,H,{depthBuffer:true});this.hdr.depthTexture=new THREE.DepthTexture(W,H,THREE.FloatType);
  this.refl=rt(W>>1,H>>1,{depthBuffer:true});
  this.vol=rt(W>>2,H>>2);this.acc=rt(this.OW,this.OH);this.b1=rt(W>>2,H>>2);this.b2=rt(W>>2,H>>2);this.b3=rt(W>>4,H>>4);this.b4=rt(W>>4,H>>4);
  this.sh=rt(2048,2048,{depthBuffer:true,type:THREE.UnsignedByteType});this.sh.depthTexture=new THREE.DepthTexture(2048,2048,THREE.FloatType);this.sh.depthTexture.minFilter=this.sh.depthTexture.magFilter=THREE.NearestFilter;
  this.shCam=new THREE.OrthographicCamera(-1,1,1,-1,1,400);
  this.qs=new THREE.Scene();this.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.qs.add(this.q);
  const M=(fs,u,o={})=>{const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:COMMON+'in vec2 u;out vec4 o;\n'+fs,depthTest:false,depthWrite:false,...o});m.uniforms={...G,...u};return m};
  this.U={uVol:{value:new THREE.Vector4(0,1,0,60)},uVolC:{value:new THREE.Color()},uVolS:{value:new THREE.Color()},uVolN:{value:new THREE.Vector4(.02,.5,.4,1)},uShaft:{value:new THREE.Vector4(0,.01,.5,0)},uVolMax:{value:300}};
  this.IP={value:new THREE.Matrix4()};this.CP={value:new THREE.Vector3()};
  const D={tD:{value:this.hdr.depthTexture},uIP:this.IP,uCP:this.CP};
  // --- volumetrics: height mist with 3D noise, sun shafts (shadow map or projected pattern), underwater god rays
  this.mVol=M(`precision highp sampler3D;uniform sampler2D tD;uniform sampler3D uMist;uniform mat4 uIP;uniform vec3 uCP;uniform vec4 uVol,uVolN,uShaft;uniform vec3 uVolC,uVolS;uniform float uVolMax;
  void main(){vec4 q=uIP*vec4(u*2.-1.,texture(tD,u+.5/vec2(textureSize(tD,0))).r*2.-1.,1.);vec3 wp=q.xyz/q.w,rd=wp-uCP;float d=length(rd);rd/=d;d=min(d,uVolMax);
   // just below the surface the water above mirrors the lit water (total internal reflection) ; the shafts keep their slant there, since true mirrored ones read as a kink; fades out with depth
   float dS=1e9,wS=0.;if(uUnder>.5&&rd.y>0.&&wp.y>uSurfY-.4){wS=(1.-smoothstep(3.5,8.5,uSurfY-uCP.y))*(1.-smoothstep(.35,.75,rd.y));if(wS>0.){dS=d;d=uVolMax;}}
   float t0=0.;if(uUnder<.5&&uCP.y>uVol.z&&rd.y<0.)t0=max(0.,(uVol.z-uCP.y)/rd.y); if(uUnder<.5&&uCP.y>uVol.z&&rd.y>=0.){o=vec4(0,0,0,1);if(uShaft.x<=0.)return;}
   t0=min(t0,d);const int N=22;float pre=0.;if(uShaft.w>0.&&t0>0.){pre=t0;t0=0.;}float j=fract(52.98*fract(dot(gl_FragCoord.xy+floor(uJit.xy*97.),vec2(.0671,.00584)))+uJit.z);
   vec3 L=vec3(0);float T=1.;float sd=max(dot(rd,uSun),0.);float ph=.25+1.6*pow(sd,6.)+3.*pow(sd,40.);
   float span=d-t0;
   for(int i=0;i<N;i++){float a=(float(i)+j)/float(N);float a2=a*a;float t=t0+span*a2;float dt=span*2.*a/float(N);if(pre>0.){if(i<6){a=(float(i)+j)/6.;t=pre*a;dt=pre/6.;}else{a=(float(i-6)+j)/16.;t=pre+(d-pre)*a*a;dt=(d-pre)*2.*a/16.;}}vec3 p=uCP+rd*t;float y0=p.y;if(t>dS)p.y=2.*uSurfY-p.y;
    float den,lit=1.;
    if(uUnder>.5){float dep=max(uSurfY-p.y,0.);vec2 s=p.xz-uSun.xz/max(uSun.y,.15)*(y0-uSurfY);
      float n=textureLod(uNoise,s*uShaft.y+uT*vec2(.0035,.002),2.2).r*textureLod(uNoise,s*uShaft.y*2.1-uT*vec2(.003,.0045),2.2).g;lit=pow(n*3.05,6.);lit*=uShaft.x*exp(-dep*.05);
      den=uVol.x*(.6+.8*textureLod(uMist,p*.03+uT*.004,0.).r);if(t>dS)den*=wS;
    }else{
      float n=textureLod(uMist,p*vec3(uVolN.x,uVolN.x*2.2,uVolN.x)+uT*vec3(.006,.001,.003)*uVolN.w,0.).r;n+=.5*(textureLod(uMist,p*uVolN.x*3.1+uT*.012*uVolN.w,0.).r-.5);
      den=uVol.x*exp(-max(p.y,0.)*uVol.y)*smoothstep(uVolN.y,uVolN.y+uVolN.z,n)*step(p.y,uVol.z)+uShaft.w;
      if(uShOn>.5){vec4 s=uShM*vec4(p,1.);vec3 k=s.xyz*.5+.5;if(all(greaterThan(k,vec3(0)))&&all(lessThan(k,vec3(1))))lit=step(k.z-.002,texture(uShadow,k.xy).r);}
      if(uShaft.x>0.){vec2 s=p.xz-uSun.xz/max(uSun.y,.1)*p.y;float c=textureLod(uNoise,s*uShaft.y+uShaft.z,1.).a;lit*=mix(1.,smoothstep(.45,.75,c)*2.,uShaft.x);}
    }
    float e=exp(-den*dt);L+=T*(1.-e)*(uVolC+uVolS*ph*lit);T*=e;}
   o=vec4(L,T);}`,{...D,...this.U,uMist:{value:null}});
  // --- accumulate one jittered sub-frame into the output-resolution buffer
  this.uA={value:1};this.uOff={value:new THREE.Vector2()};
  this.cmp=rt(W,H);
  this.mCmp=M(`uniform sampler2D tH,tV,tD;uniform vec2 uNF,uPx;float lz(vec2 q){float z=texture(tD,q).r;return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
   void main(){vec3 c=texture(tH,u).rgb;float z0=lz(u),W=0.;vec4 v=vec4(0);vec2 vs=1./(uPx*4.),b=floor(u*vs)+.5;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 q=(b+vec2(i,j))/vs;vec2 e=(u-q)*vs;float w=exp(-dot(e,e)*.7)*(2e-4+exp(-abs(lz(q+uPx*.5)-z0)/(z0*.05)*2.));v+=texture(tV,q)*w;W+=w;}v/=W;
    o=vec4(min(c*v.a+v.rgb,vec3(24.)),1.);}`,{tH:{value:this.hdr.texture},tV:{value:this.vol.texture},tD:{value:this.hdr.depthTexture},uNF:this.NF={value:new THREE.Vector2(.3,9000)},uPx:{value:new THREE.Vector2(1/W,1/H)}});
  this.mAcc=M(`uniform sampler2D tH;uniform float uA;uniform vec2 uOff;void main(){o=vec4(texture(tH,u+uOff).rgb*uA,uA);}`,{tH:{value:this.cmp.texture},uA:this.uA,uOff:this.uOff},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation,transparent:true});
  this.mDown=M(`uniform sampler2D tI;uniform vec2 uD;uniform float uTh;void main(){vec3 s=vec3(0);for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec3 c=texture(tI,u+(vec2(i,j)-1.5)*uD).rgb;s+=max(c-uTh,0.)/(1.+max(c.r,max(c.g,c.b))*.12);}o=vec4(s/16.,1.);}`,{tI:{value:null},uD:{value:new THREE.Vector2()},uTh:{value:.7}});
  this.mBlur=M(`uniform sampler2D tI;uniform vec2 uD;void main(){vec3 s=texture(tI,u).rgb*.16;float w=.16;for(int i=1;i<8;i++){float g=.16*exp(-float(i*i)/22.);s+=g*(texture(tI,u+uD*float(i)).rgb+texture(tI,u-uD*float(i)).rgb);w+=2.*g;}o=vec4(s/w,1.);}`,{tI:{value:null},uD:{value:new THREE.Vector2()}});
  this.F={uExp:{value:1},uFade:{value:1},uSeed:{value:0},uBloom:{value:.5},uLift:{value:new THREE.Color(0,0,0)},uGain:{value:new THREE.Color(1,1,1)},uSat:{value:1},uCon:{value:1.08},uTitle:{value:null},uTA:{value:0},uVig:{value:.9},uDirt:{value:0}};
  this.mFin=M(`uniform sampler2D tI,tB,tC,uTitle;uniform float uExp,uFade,uSeed,uBloom,uSat,uCon,uTA,uVig,uDirt;uniform vec3 uLift,uGain;uniform vec2 uPx;
   vec3 tm(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec2 q=u-.5;vec3 c=texture(tI,u).rgb;vec3 b=texture(tI,u+vec2(uPx.x,0)).rgb+texture(tI,u-vec2(uPx.x,0)).rgb+texture(tI,u+vec2(0,uPx.y)).rgb+texture(tI,u-vec2(0,uPx.y)).rgb;
    c=max(c+(c-b*.25)*.45,min(c,b*.25)*.8);
    c+=(texture(tB,u).rgb*.55+texture(tC,u).rgb*.8)*uBloom;
    c*=uExp*(1.-uVig*pow(dot(q*vec2(1.,.8),q*vec2(1.,.8))*2.,1.2));
    c=tm(c*.85);c=pow(c,vec3(1./2.2));
    float l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,uSat);c=c*uGain+uLift*(1.-l)*(1.-l);c=clamp((c-.42)*uCon+.42-.012,0.,1.);
    vec2 g=floor(gl_FragCoord.xy/1.6);float n=h21(g*.37+uSeed)+h21(g*.71+uSeed*1.7+3.)-1.;c+=n*.022*(1.-l*.7);
    c*=uFade;vec4 T=texture(uTitle,u);c=mix(c,T.rgb/max(T.a,1e-3),T.a*uTA);
    o=vec4(c,1.);}`,{tI:{value:this.acc.texture},tB:{value:this.b1.texture},tC:{value:this.b3.texture},uPx:{value:new THREE.Vector2(1/W,1/H)},...this.F});
  this.depthMat=new THREE.MeshBasicMaterial({color:0});this.vc=new THREE.PerspectiveCamera();this.uRef={value:this.refl.texture};this.uRM={value:new THREE.Matrix4()};
 }
 draw(m,t,clear=true){this.q.material=m;this.r.setRenderTarget(t);this.r.autoClear=clear;this.r.render(this.qs,this.qc);this.r.autoClear=true}
 // S:{scene,cam,update(t,k),water:bool,shadow:{c,r,objs}|null}
 sync(k){if(!this.tm)return;const F=k!=='fin'&&k!=='upd'&&k!=='refl'||(k==='refl'&&0)||false;this.r.getContext().readPixels(0,0,1,1,6408,F?5126:5121,F?new Float32Array(4):new Uint8Array(4));const n=performance.now();this.tm[k]=(this.tm[k]||0)+n-this.t_;this.t_=n}
 frame(f,S,N,fps=24,shutter=.5){this.t_=performance.now();const r=this.r,R=rng(f*7919+13);const H=(i,b)=>{let x=0,k=1/b;while(i>0){x+=k*(i%b);i=Math.floor(i/b);k/=b}return x};
  this.uA.value=1/N;r.setRenderTarget(this.acc);r.setClearColor(0,0);r.clear();const cam=S.cam;
  for(let k=0;k<N;k++){const t=(f+(k+.5)/N*shutter)/fps;G.uT.value=t;const jx=H(k+1,2)-.5,jy=H(k+1,3)-.5;G.uJit.value.set(R(),R(),(k+R()*.5)/N+R()*.0,1);
   S.update(t,k);S.scene.traverse(o=>{if(o.userData.sort&&o.visible)o.userData.sort(cam)});cam.aspect=this.W/this.H;cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();
   if(S.shadow&&(k===0||S.shadow.each)){this.shadow(S)}
   G.uShOn.value=S.shadow?1:0;
   this.sync('upd');if(S.water){const v=this.vc,p=cam.position;const tg=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion).add(p);const up=new THREE.Vector3(0,1,0).applyQuaternion(cam.quaternion);
     v.position.set(p.x,-p.y,p.z);v.up.set(up.x,-up.y,up.z).negate();v.up.set(-up.x*0+up.x,-up.y,up.z);v.up.negate();v.lookAt(tg.x,-tg.y,tg.z);v.projectionMatrix.copy(cam.projectionMatrix);v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);v.far=cam.far;v.near=cam.near;v.updateMatrixWorld();
     this.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
     G.uClip.value=1;S.water.visible=false;r.setRenderTarget(this.refl);r.setClearColor(0,1);r.render(S.scene,v);S.water.visible=true;G.uClip.value=0;this.sync('refl')}
   cam.setViewOffset(this.W,this.H,jx,jy,this.W,this.H);cam.updateProjectionMatrix();
   r.setRenderTarget(this.hdr);r.setClearColor(0,1);r.render(S.scene,cam);this.sync('main');
   this.IP.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);this.CP.value.copy(cam.position);this.NF.value.set(cam.near,cam.far);
   this.draw(this.mVol,this.vol);this.sync('vol');this.draw(this.mCmp,this.cmp);this.sync('cmp');
   this.uOff.value.set(-jx/this.W,jy/this.H);this.draw(this.mAcc,this.acc,false);this.sync('acc');}
  const D=(src,dst,w,h,th)=>{this.mDown.uniforms.tI.value=src.texture;this.mDown.uniforms.uD.value.set(1/w/4,1/h/4);this.mDown.uniforms.uTh.value=th;this.draw(this.mDown,dst)};
  const B=(a,b,w,h)=>{const u=this.mBlur.uniforms;u.tI.value=a.texture;u.uD.value.set(1/w,0);this.draw(this.mBlur,b);u.tI.value=b.texture;u.uD.value.set(0,1/h);this.draw(this.mBlur,a)};
  D(this.acc,this.b1,this.W>>2,this.H>>2,.75);D(this.b1,this.b3,this.W>>4,this.H>>4,0);B(this.b1,this.b2,this.W>>2,this.H>>2);B(this.b3,this.b4,this.W>>4,this.H>>4);
  this.F.uFade.value*=this.fo??1;this.F.uSeed.value=(f%997)*.731;this.draw(this.mFin,null);this.sync('fin')}
 shadow(S){const s=S.shadow,c=this.shCam,r=this.r;c.left=-s.r;c.right=s.r;c.top=s.r;c.bottom=-s.r;c.near=1;c.far=s.far||400;c.position.copy(s.c).addScaledVector(G.uSun.value,(s.far||400)*.5);c.up.set(0,1,.01);c.lookAt(s.c);c.updateProjectionMatrix();c.updateMatrixWorld();
  G.uShM.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse);const vis=[];S.scene.traverse(o=>{if(o.userData.noShadow&&o.visible){vis.push(o);o.visible=false}});
  G.uShOn.value=0;G.uShadow.value=null;G.uPass.value=1;r.setRenderTarget(this.sh);r.setClearColor(0,1);r.render(S.scene,c);G.uPass.value=0;vis.forEach(o=>o.visible=true);G.uShadow.value=this.sh.depthTexture}
}
// ---- sky : baked once per scene to an upper-hemisphere panorama + a small mip-mapped env
export function bakeSky(P,p){const r=P.r;const fs=`uniform vec3 zen,hor,cLit,cDrk,sunCol,gnd;uniform float cov,csc,moon,uFull,seed,sunI,soft;
  float n(vec2 p){return texture(uNoise,p).r;}
  void main(){float az=(u.x-.5)*2.*PI,el=uFull>.5?(u.y-.5)*PI:u.y*u.y*PI*.5;vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
   float e=max(d.y,0.);vec3 c=mix(hor,zen,1.-exp(-e*3.2));float sd=max(dot(d,uSun),0.);
   c+=sunCol*(pow(sd,8.)*.10+pow(sd,60.)*.22+pow(sd,600.)*.6)*sunI;
   if(moon>.5){float md=acos(min(dot(d,uSun),1.));float mr=.016;float m=smoothstep(mr,mr*.93,md);vec3 x=normalize(cross(uSun,vec3(0,1,0))),y=cross(x,uSun);vec2 q=vec2(dot(d,x),dot(d,y))/mr;c=mix(c,sunCol*(3.2-1.5*smoothstep(.45,.75,texture(uNoise,q*.11+.2).r)),m);
     vec2 sg=vec2(az,el)*90.;vec2 id=floor(sg);float h=h21(id);vec2 o2=vec2(h21(id+7.),h21(id+13.));c+=step(.965,h)*smoothstep(.09,.0,length(fract(sg)-.2-.6*o2))*vec3(.6,.75,1.)*h21(id+3.)*.8*smoothstep(0.,.3,e);}
   vec2 q=d.xz/(e+.13)*csc+seed;vec2 w=vec2(n(q*.11),n(q*.11+.4))*.22;float a=n(q*.10+w)*.62+n(q*.29+w*1.6)*.27+n(q*.93+w)*.13;
   vec2 sdir=normalize(uSun.xz+1e-4)*.05;float b=n((q+sdir*3.)*.10+w)*.62+n((q+sdir*2.)*.29+w*1.6)*.27+.065;
   float k=smoothstep(cov,cov+soft,a);float lit=clamp(.5+(a-b)*1.7,0.,1.);float th=smoothstep(cov+soft*.3,cov+soft*2.2,a);
   vec3 cc=mix(cDrk,cLit,lit*(1.-.35*th));cc+=sunCol*sunI*(pow(sd,5.)*.35+pow(sd,40.)*1.2)*(1.-th)*(.4+.6*(1.-k));
   c=mix(c,cc,k*smoothstep(0.,.10,e));c=mix(c,hor,exp(-e*14.)*.85);
   if(uFull>.5&&d.y<0.)c=mix(hor*.5,gnd,smoothstep(0.,-.15,d.y));
   o=vec4(c,1.);}`;
 const u={};for(const k in p)u[k]={value:p[k]};u.uFull={value:0};u.seed??={value:0};u.soft??={value:.28};
 const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:COMMON+'in vec2 u;out vec4 o;\n'+fs,depthTest:false});m.uniforms={...G,...u};
 const a=new THREE.WebGLRenderTarget(4096,1024,{type:HF,depthBuffer:false,wrapS:THREE.RepeatWrapping,minFilter:THREE.LinearFilter});P.draw(m,a);
 const e=new THREE.WebGLRenderTarget(512,256,{type:HF,depthBuffer:false,wrapS:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});u.uFull.value=1;P.draw(m,e);
 const sm=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.BackSide,depthWrite:false,vertexShader:`out vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}`,fragmentShader:COMMON+`in vec3 d;out vec4 o;uniform sampler2D tS;uniform float uSk;void main(){vec3 n=normalize(d);float e=asin(clamp(n.y,0.,1.))/(PI*.5);o=vec4(textureLod(tS,vec2(atan(n.z,n.x)/(2.*PI)+.5,sqrt(e)),0.).rgb*uSk,1.);}`});sm.uniforms={...G,tS:{value:a.texture},uSk:{value:1}};
 const s=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),sm);s.frustumCulled=false;s.renderOrder=4;s.userData.noShadow=true;return{mesh:s,env:e.texture}}
