import * as THREE from 'three';
import {G,mk,COMMON,rng,flat} from './glsl.js';import {Tree} from './vendor/ez-tree.es.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// each species: real branching geometry -> multi-view impostor atlas (6 azimuth x 3 elevation, albedo + object normal + crown AO)
const SPEC=[
 {n:'emergent',seed:101,trunk:40,rad:1.25,start:.70,c0:9,ang:62,l1:14,l2:8,l3:4.4,ch1:5,ch2:4,leaf:'ash',ls:2.5,lc:15,tint:[.75,.95,.55],force:.012},
 {n:'canopyA',seed:77,trunk:24,rad:1.0,start:.38,c0:11,ang:58,l1:11,l2:7.5,l3:4.5,ch1:6,ch2:4,leaf:'oak',ls:2.6,lc:17,tint:[.62,.90,.48],force:.006},
 {n:'canopyB',seed:4242,trunk:28,rad:.9,start:.45,c0:10,ang:74,l1:9.5,l2:7,l3:4.6,ch1:6,ch2:4,leaf:'ash',ls:2.3,lc:18,tint:[.80,.95,.45],force:-.018},
 {n:'palm'},{n:'bush',seed:9,trunk:3.2,rad:.25,start:.05,c0:12,ang:52,l1:4.2,l2:2.4,l3:1.5,ch1:5,ch2:3,leaf:'oak',ls:1.5,lc:12,tint:[.65,.95,.45],force:.02},{n:'reed'}];
function ez(s){const t=new Tree(),o=t.options;o.seed=s.seed;o.bark.type='oak';o.branch.levels=3;o.branch.angle={1:s.ang,2:52,3:44};o.branch.children={0:s.c0,1:s.ch1,2:s.ch2};o.branch.length={0:s.trunk,1:s.l1,2:s.l2,3:s.l3};o.branch.radius={0:s.rad,1:.55,2:.6,3:.7};
 o.branch.start={1:s.start,2:.22,3:.15};o.branch.gnarliness={0:.03,1:.14,2:.18,3:.05};o.branch.sections={0:8,1:6,2:4,3:2};o.branch.segments={0:7,1:5,2:3,3:3};o.branch.force={direction:{x:0,y:1,z:0},strength:s.force};o.branch.taper={0:.6,1:.6,2:.7,3:.7};
 o.leaves.type=s.leaf;o.leaves.count=s.lc;o.leaves.size=s.ls;o.leaves.start=.05;o.leaves.angle=48;o.leaves.sizeVariance=.6;t.generate();
 return{wood:t.branchesMesh.geometry,leaf:t.leavesMesh.geometry,map:t.leavesMesh.material.map,tint:s.tint,crownY:s.trunk*(s.start*.5+.5)}}
function strips(list){const P=[],N=[],U=[],I=[];for(const L of list){const b=P.length/3;const n=L.length-1;for(let i=0;i<=n;i++){const q=L[i];for(const s of[-1,1]){P.push(q.p.x+q.w.x*s,q.p.y+q.w.y*s,q.p.z+q.w.z*s);N.push(q.n.x,q.n.y,q.n.z);U.push((s+1)/2,i/n)}}for(let i=0;i<n;i++){const a=b+i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
export function palmGeo(H=13,seed=3,nF=22,len=5.2){const R=rng(seed),LS=[];const top=V(.9,H,.3);
 for(let f=0;f<nF;f++){const a=f*2.399+R()*.3,e0=1.25-1.75*(f/nF)+R()*.15,L=len*(.85+.3*R());let p=top.clone(),e=e0;const n=16;const rib=[];for(let i=0;i<=n;i++){const d=V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));rib.push({p:p.clone(),d});p.addScaledVector(d,L/n);e-=.105+.03*R()}
  const side=V(-Math.sin(a),0,Math.cos(a));
  LS.push(rib.map((r,i)=>({p:r.p,w:side.clone().multiplyScalar(.05*(1-i/n)+.01),n:V(0,1,0)})));
  for(let i=1;i<n;i+=.42){const k=Math.floor(i),r=rib[k];const q=r.p.clone().addScaledVector(r.d,(i-k)*L/n);const ll=L*.30*Math.sin(Math.PI*Math.min(.12+i/n*.88,1))+.15;for(const s of[1,-1]){const d=side.clone().multiplyScalar(s).addScaledVector(r.d,.65).add(V(0,-.35-.3*R(),0)).normalize();const w=r.d.clone().multiplyScalar(.055);const nn=V(0,.8,0).addScaledVector(side,s*.4).normalize();const m=q.clone().addScaledVector(d,ll*.55),t=m.clone().addScaledVector(d,ll*.45).add(V(0,-ll*.22,0));LS.push([{p:q,w,n:nn},{p:m,w:w.clone().multiplyScalar(.9),n:nn},{p:t,w:w.clone().multiplyScalar(.08),n:nn}])}}}
 const tr=new THREE.CylinderGeometry(.14,.24,H,9,10);tr.translate(0,H/2,0);const a=tr.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i)/H;a.setX(i,a.getX(i)+.9*y*y);a.setZ(i,a.getZ(i)+.3*y*y)}
 return{wood:tr,leaf:strips(LS),map:null,tint:[.24,.36,.15],crownY:H*.75}}
export function reedGeo(n=90,h=3.2,seed=5,spread=1.7){const R=rng(seed),LS=[];for(let i=0;i<n;i++){const a=R()*6.28,r=Math.sqrt(R())*spread,b=R()*6.28,H=h*(.6+.5*R()),lean=.25+.5*R();const w=V(Math.cos(b+1.57),0,Math.sin(b+1.57)).multiplyScalar(.045+.03*R());const L=[];let p=V(Math.cos(a)*r,-.3,Math.sin(a)*r),e=1.5;for(let k=0;k<=5;k++){L.push({p:p.clone(),w:w.clone().multiplyScalar(1-k/5.3),n:V(Math.cos(b)*.5,.8,Math.sin(b)*.5).normalize()});p.addScaledVector(V(Math.cos(b)*Math.cos(e),Math.sin(e),Math.sin(b)*Math.cos(e)),H/5);e-=lean*.32}LS.push(L)}
 return{wood:null,leaf:strips(LS),map:null,tint:[.50,.60,.24],crownY:1}}
export const NAZ=6,NEL=3,ELS=[.07,.66,1.31];const TILE=448;
export async function makeForest(P){const r=P.r;const sp=SPEC.map(s=>s.n==='palm'?palmGeo():s.n==='reed'?reedGeo():ez(s));
 await Promise.all(sp.map(s=>s.map&&new Promise(k=>{const i=s.map.image;if(i&&i.complete!==false&&i.width)return k();const t=setInterval(()=>{if(s.map.image?.width){clearInterval(t);k()}},20)})));
 const AW=NAZ*TILE,AH=NEL*sp.length*TILE;const opt={type:THREE.UnsignedByteType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,count:2,depthBuffer:true};
 const at=new THREE.WebGLRenderTarget(AW,AH,opt);r.setRenderTarget(at);r.setClearColor(0x10180a,0);r.clear();
 const bake=(leaf,s,info)=>{const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,vertexShader:`out vec3 n,p;out vec2 v;void main(){n=normal;p=position;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:COMMON+`in vec3 n,p;in vec2 v;layout(location=0) out vec4 a;layout(location=1) out vec4 b;uniform sampler2D map;uniform vec3 tint,cen;uniform float R;
  void main(){vec3 N=normalize(n);vec3 c;vec3 q=(p-cen)/R;${leaf?(s.map?`vec4 t=texture(map,v);if(t.a<.45)discard;c=pow(t.rgb,vec3(2.2))*tint;`:`c=tint*vec3(.16,.17,.15)*(.6+.8*texture(uNoise,p.xz*.3+v.y).r)*(.7+.5*v.y);`)+`N=normalize(mix(N,normalize(q+vec3(0,.35,0)),.62));`:`float k=texture(uNoise,vec2(atan(n.z,n.x)*.5,p.y*.08)).b;c=vec3(.085,.07,.052)*(.4+k);`}
   float ao=clamp(.22+length(q*vec3(1.,1.25,1.))*.75+q.y*.35,.12,1.);a=vec4(sqrt(c*2.),1.);b=vec4(N*.5+.5,ao);}`});m.uniforms={...G,map:{value:s.map},tint:{value:new THREE.Vector3(...s.tint)},cen:{value:info.cen},R:{value:info.cr}};return m};
 const infos=[];const cam=new THREE.OrthographicCamera();
 for(let i=0;i<sp.length;i++){const s=sp[i],g=new THREE.Group();const bb=new THREE.Box3();s.leaf.computeBoundingBox();bb.copy(s.leaf.boundingBox);if(s.wood){s.wood.computeBoundingBox();bb.union(s.wood.boundingBox)}
  const cy=(Math.max(bb.min.y,-1)+bb.max.y)/2,rad=Math.max(bb.max.x,-bb.min.x,bb.max.z,-bb.min.z);const Rr=Math.max((bb.max.y-Math.max(bb.min.y,-1))/2,rad)*1.03;const lb=s.leaf.boundingBox;const info={cy,R:Rr,H:bb.max.y,rad,cen:V(0,(lb.min.y+lb.max.y)/2,0),cr:Math.max(rad,(lb.max.y-lb.min.y)/2)};infos.push(info);
  s.mL=bake(true,s,info);s.mW=bake(false,s,info);if(s.wood)g.add(new THREE.Mesh(s.wood,s.mW));g.add(new THREE.Mesh(s.leaf,s.mL));const sc=new THREE.Scene();sc.add(g);
  cam.left=cam.bottom=-Rr;cam.right=cam.top=Rr;cam.near=.1;cam.far=400;cam.updateProjectionMatrix();r.autoClear=false;
  for(let e=0;e<NEL;e++)for(let a=0;a<NAZ;a++){const az=a/NAZ*6.28318,el=ELS[e];const d=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));cam.position.set(0,cy,0).addScaledVector(d,200);cam.up.set(0,1,0);cam.lookAt(0,cy,0);
   at.viewport.set(a*TILE,(i*NEL+e)*TILE,TILE,TILE);at.scissor.copy(at.viewport);at.scissorTest=true;r.setRenderTarget(at);r.render(sc,cam)}}
 at.scissorTest=false;at.viewport.set(0,0,AW,AH);r.autoClear=true;r.setRenderTarget(null);
 const inf=infos.map(i=>new THREE.Vector4(i.cy,i.R,i.H,i.rad));
 const vs=`in vec4 aP;in vec4 aQ;uniform vec4 uInf[${sp.length}];out vec2 vUv;out vec3 vP;out vec3 vC;flat out vec4 vQ;flat out vec2 vR;
 void main(){int k=int(aQ.y+.5);vec4 f=uInf[k];float s=aP.w;vec3 c=aP.xyz+vec3(0,f.x*s,0);vec3 d=normalize(cameraPosition-c);float el=asin(clamp(d.y,0.,1.)),az=atan(d.x,d.z)-aQ.x;
  float rn=fract(aQ.z*7.31+uJit.x),rm=fract(aQ.z*3.77+uJit.y);float e=el<${ELS[1]}?(el-${ELS[0]})/${(ELS[1]-ELS[0]).toFixed(3)}:1.+(el-${ELS[1]})/${(ELS[2]-ELS[1]).toFixed(3)};float ei=clamp(floor(clamp(e,0.,2.)+rn),0.,2.);
  float ai=mod(floor(az/6.28318*${NAZ}.+rm),${NAZ}.);vec3 R=normalize(cross(vec3(0,1,0),d)),U=cross(d,R);vec2 q=position.xy;
  vec3 w=c+(R*q.x+U*q.y)*f.y*s;float hh=clamp((w.y-aP.y)/(f.z*s),0.,1.);w.xz+=uWind*vec2(sin(uT*.9+aP.x*.05+aP.z*.03),cos(uT*.7+aP.z*.06))*hh*hh*.22;
  vP=w;vC=vec3(aP.y,f.z*s,s);vUv=(vec2(ai,float(k*${NEL})+ei)+(q*.5+.5)*.996+.002)/vec2(${NAZ}.,${NEL*sp.length}.);vQ=aQ;vR=vec2(cos(aQ.x),sin(aQ.x));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
 const fs=`in vec2 vUv;in vec3 vP,vC;flat in vec4 vQ;flat in vec2 vR;uniform sampler2D tA,tN;uniform vec3 uTint;
 void main(){if(vP.y<-.05)discard;vec4 a=texture(tA,vUv);if(a.a<.22+.45*fract(uJit.z*3.+h21(gl_FragCoord.xy)))discard;vec4 b=texture(tN,vUv);vec3 n=b.xyz/max(a.a,.01)*1.-0.;n=n*2.-1.;n=normalize(vec3(n.x*vR.x+n.z*vR.y,n.y,-n.x*vR.y+n.z*vR.x));
  vec3 c=a.rgb/max(a.a,.05);c=c*c*.5;float ao=clamp(b.a/max(a.a,.05),0.,1.);float h=clamp((vP.y-vC.x)/vC.y,0.,1.);ao*=mix(.35,1.,h);float v=vQ.z;
  c*=mix(vec3(.55,.75,.6),vec3(1.15,1.12,.66),v)*uTint*(.75+.5*fract(v*13.7));vec3 Vw=normalize(cameraPosition-vP);
  c*=uFol;gSp=.12;finish(shade(c,n,Vw,.62,vec3(.025),ao,.75*ao,vP)*1.,vP);}`;
 const mat=mk(vs,fs,{uInf:{value:inf},tA:{value:at.textures[0]},tN:{value:at.textures[1]},uTint:{value:new THREE.Vector3(1,1,1)}},{side:THREE.DoubleSide});
 return{infos,mat,sp,plant(list){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const p=new Float32Array(list.length*4),q=p.slice();list.forEach((t,i)=>{p.set([t.x,t.y,t.z,t.s],i*4);q.set([t.r,t.k,t.v,0],i*4)});g.setAttribute('aP',new THREE.InstancedBufferAttribute(p,4));g.setAttribute('aQ',new THREE.InstancedBufferAttribute(q,4));g.instanceCount=list.length;return flat(new THREE.Mesh(g,mat),true)},
  // full geometry for foreground framing
  real(k){const s=sp[k],g=new THREE.Group();const lm=mk(`out vec3 vP,vN;out vec2 vUv;out float vA;void main(){vec4 w=modelMatrix*vec4(position,1.);w.xz+=uWind*vec2(sin(uT*1.1+w.x*.4+w.y*.3),cos(uT*.9+w.z*.5))*.05;vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vUv=uv;gl_Position=projectionMatrix*viewMatrix*w;}`,`in vec3 vP,vN;in vec2 vUv;uniform sampler2D map;uniform vec3 tint;void main(){if(uClip>.5&&vP.y<0.)discard;vec3 c;${s.map?`vec4 t=texture(map,vUv);if(t.a<.45)discard;c=pow(t.rgb,vec3(2.2))*tint;`:`c=tint*.15*(.6+.8*vUv.y);`}vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;finish(shade(c,N,V,.5,vec3(.04),.8,.9,vP),vP);}`,{map:{value:s.map},tint:{value:new THREE.Vector3(...s.tint)}},{side:THREE.DoubleSide});
   if(s.wood)g.add(new THREE.Mesh(s.wood,mk(`out vec3 vP,vN,vO;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vO=position;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,`in vec3 vP,vN,vO;void main(){if(uClip>.5&&vP.y<0.)discard;vec3 N=triN(uRock,vO*vec3(.5,.18,.5),normalize(vN),.8);float r=tri4(uNoise,vO*.3,N).b;finish(shade(vec3(.07,.055,.04)*(.4+r),N,normalize(cameraPosition-vP),.7,vec3(.035),.8,0.,vP),vP);}`)));g.add(new THREE.Mesh(s.leaf,lm));g.traverse(o=>o.frustumCulled=false);return g}}}
