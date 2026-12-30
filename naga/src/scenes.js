import * as THREE from 'three';
import {G,ss,lerp,rng,fbm} from './glsl.js';import {bakeSky} from './pipe.js';import {makeNaga} from './naga.js';import {makeForest} from './forest.js';
import * as W from './world.js';import * as U from './under.js';import {titler} from './titles.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),C=(r,g,b)=>new THREE.Color(r,g,b);
const mix=(a,b,t)=>a.clone().lerp(b,t);const path=(pts)=>{const c=new THREE.CatmullRomCurve3(pts,false,'centripetal');return t=>c.getPoint(Math.min(Math.max(t,0),1))};
export const CUTS=[0,17,34.5,49,65,81,93.5,106,120];
const sway=(cam,t,a)=>{cam.position.x+=a*fbm(t*.35,1.3,2);cam.position.y+=a*.7*fbm(t*.31,7.7,2)};
const env=o=>{G.uFol.value.setRGB(...(o.fol||[1,1,1]));G.uSun.value.copy(o.sun).normalize();G.uSunC.value.copy(o.sunC);G.uAmbT.value.copy(o.ambT);G.uAmbB.value.copy(o.ambB);G.uFogC.value.copy(o.fogC);G.uFogS.value.copy(o.fogS);G.uFog.value.set(...o.fog);G.uUnder.value=o.under?1:0;G.uDeep.value.copy(o.deep||C(.004,.02,.02));G.uClarity.value=o.clar??.35;
 G.uRimC.value.copy(o.rimC||C(0,0,0));G.uRimD.value.copy(o.rimD||V(0,0,-1)).normalize();G.uGlow.value=o.glow??0;G.uWind.value=o.wind??1;G.uEnvI.value=o.envI??1;G.uSurfY.value=0};
const vol=(P,o)=>{const u=P.U;u.uVol.value.set(...o.v);u.uVolC.value.copy(o.c);u.uVolS.value.copy(o.s);u.uVolN.value.set(...o.n);u.uShaft.value.set(...(o.sh||[0,.01,0,0]));u.uVolMax.value=o.max||400};
const post=(P,o)=>{const F=P.F;F.uExp.value=o.exp??1;F.uBloom.value=o.bloom??.5;F.uSat.value=o.sat??1;F.uCon.value=o.con??1.08;F.uVig.value=o.vig??.9;F.uLift.value.setRGB(...(o.lift||[-.006,.004,.008]));F.uGain.value.setRGB(...(o.gain||[1.02,1,.97]))};
const person=(g,m,x,y,z,ry,s=1)=>{m.position.set(x,y,z);m.rotation.y=ry;m.scale.setScalar(s);g.add(m);return m};

export async function init(P,r,Q){const title=await titler(P,P.OW,P.OH);let naga,forest,ppl;const getN=async()=>naga??=await makeNaga(),getF=async()=>forest??=await makeForest(P),getP=async()=>ppl??=await W.people();const cache={};
 const cam=()=>new THREE.PerspectiveCamera(35,16/9,.3,9000);
 // -------------------------------------------------------------- shared sets
 const lakeSet=async(sky,o)=>{const F=await getF(),sc=new THREE.Scene();sc.add(sky.mesh);const g=W.terrain(W.LAKE,[[1700,420],[9000,300]],W.terrMat({far:o.far,grass:.7}));sc.add(g);
  const T=W.scatter(W.LAKE,{seed:5,r:o.r,d:8.6,cx:o.cx,cz:o.cz,pick:(x,z,f,a)=>{if(f<.012)return null;if(f<.05)return a<.75?{k:a<.35?5:4,s:a<.35?1.2:1.0}:null;if(f<.09)return{k:a<.3?4:a<.45?3:1,s:a<.3?1.5:.62};if(f<.2)return{k:a<.09?3:a<.55?1:2,s:.72};return{k:a<.045?0:a<.10?3:a<.55?1:2,s:a<.045?1.0:.82}}});
  const RD=W.scatter(W.LAKE,{seed:15,r:o.r*.7,d:4.2,cx:o.cx,cz:o.cz,pick:(x,z,f,a)=>f>-.035&&f<.02&&fbm(x/60,z/60,2)>-.12?{k:5,s:1.0}:null});
  console.log('trees',T.length,RD.length);const m=F.plant(T.concat(RD));m.userData.noShadow=true;sc.add(m);const w=W.water(P,16000);sc.add(w);return{sc,w}};
 const coveSet=async(sky,o={})=>{
  // o.cap: soften bare far peaks above this height
  const CV=o.cap?{f:W.COVE.f,h:(x,z)=>{const y=W.COVE.h(x,z);return y>o.cap?o.cap+(y-o.cap)*.22:y}}:W.COVE;
 const F=await getF(),sc=new THREE.Scene();sc.add(sky.mesh);const g=W.terrain(CV,[[560,420],[6000,220]],W.terrMat({far:520,grass:1}));sc.add(g);
  const clear=o.clear||(()=>false);const T=W.scatter(CV,{seed:8,r:560,d:6.4,cx:0,cz:-190,pick:(x,z,f,a)=>{if(f<.05||clear(x,z))return null;if(f<.35)return a<.5?{k:4,s:.9}:a<.62?{k:3,s:.8}:null;if(f<1.2)return a<.62?{k:a<.10?3:a<.30?4:a<.48?1:2,s:a<.30?1.2:.85}:null;return a<.72?{k:a<.07?0:a<.14?3:a<.42?1:2,s:1.05}:null}});
  const B=W.scatter(CV,{seed:28,r:260,d:2.6,cx:0,cz:-60,pick:(x,z,f,a)=>{if(clear(x,z,1))return null;if(f>-.13&&f<.12)return fbm(x/14,z/14,2)>-.05&&a<.75?{k:5,s:.55+.4*a}:null;if(f>.12&&f<1.6)return a<.42?{k:4,s:.42+.5*a}:null;return null}});
  console.log('trees',T.length,B.length);const m=F.plant(T.concat(B));sc.add(m);const w=W.water(P,9000);sc.add(w);return{sc,w,F}};
 // -------------------------------------------------------------- SCENE 1 / 8 : aerials
 const S1=async()=>{const sun=V(-.42,.235,-.88).normalize();G.uSun.value.copy(sun);
  const sky=bakeSky(P,{zen:C(.10,.17,.22),hor:C(.60,.62,.52),cLit:C(.80,.78,.70),cDrk:C(.10,.135,.155),sunCol:C(1,.80,.50),gnd:C(.02,.04,.03),cov:.40,csc:.85,moon:0,sunI:1.6,seed:3.2,soft:.30});
  const{sc,w}=await lakeSet(sky,{r:1650,cx:-60,cz:-250,far:1500});const c=cam();c.fov=38;const p=path([V(330,300,1080),V(150,215,740),V(30,118,430),V(-30,52,215)]),l=path([V(-160,10,-500),V(-120,0,-420),V(-90,6,-330),V(-70,20,-260)]);
  return{scene:sc,cam:c,water:w,enter(){env({sun,sunC:C(4.7,3.9,2.7),ambT:C(.42,.54,.58),ambB:C(.06,.09,.07),fogC:C(.27,.38,.36),fogS:C(.92,.82,.60),fog:[.00042,.0042,0,1],deep:C(.010,.030,.026),clar:.3,envI:1,fol:[1.25,1.42,1.12]});G.uEnv.value=sky.env;w.u.uW.value.set(.55,.55,.22,1);w.u.uMurk.value=.8;
    vol(P,{v:[.0052,.030,75,0],c:C(.30,.40,.38),s:C(.36,.32,.23),n:[.0042,.44,.30,1.6],sh:[.8,.0011,.3,.00016],max:2600});post(P,{exp:.92,bloom:.55,sat:.90,con:1.12,vig:.8})},
   update(t){const k=t/17.2;const e=k*k*(3-2*k)*.55+k*.45;c.position.copy(p(e));sway(c,t,1.2);c.lookAt(l(e));P.F.uFade.value=ss(0,1.8,t)}}};
 const S8=async()=>{const sun=V(.62,.36,-.60).normalize();G.uSun.value.copy(sun);
  const sky=bakeSky(P,{zen:C(.010,.024,.042),hor:C(.085,.145,.165),cLit:C(.26,.33,.38),cDrk:C(.016,.028,.036),sunCol:C(.9,.97,1),gnd:C(.004,.01,.012),cov:.46,csc:.8,moon:1,sunI:.4,soft:.55,seed:7.7});
  const{sc,w}=await lakeSet(sky,{r:1650,cx:0,cz:-120,far:1500});const N=await getN();sc.add(N.root);const c=cam();c.fov=38;const x0=-40,z0=-20;
  const p=path([V(x0+8,16,z0+74),V(x0+12,42,z0+62),V(x0+16,60,z0+50),V(x0+24,98,z0+72)]),l=path([V(x0-30,24,z0-160),V(x0-8,0,z0-62),V(x0,0,z0-14),V(x0,0,z0-10),V(x0,0,z0-22),V(x0,0,z0-70)]);
  return{scene:sc,cam:c,water:w,enter(){sc.add(N.root);env({sun,sunC:C(1.55,1.95,2.3),ambT:C(.075,.12,.15),ambB:C(.012,.022,.022),fogC:C(.040,.075,.088),fogS:C(.17,.25,.29),fog:[.00050,.0048,0,1],deep:C(.030,.150,.160),clar:.045,envI:1,fol:[.5,.6,.62],glow:0});G.uEnv.value=sky.env;w.u.uW.value.set(.55,.6,.22,1);w.u.uMurk.value=.12;
    vol(P,{v:[.0075,.034,60,0],c:C(.040,.068,.078),s:C(.055,.080,.095),n:[.0050,.50,.30,1.6],max:2200});post(P,{exp:1.5,bloom:.6,sat:.92,con:1.12,vig:.85,lift:[-.008,.004,.014],gain:[.97,1,1.03]})},
   update(t){const T=t-106,k=T/11;const e=Math.pow(Math.min(Math.max(k,0),1),1.35);c.position.copy(p(e));sway(c,t,.8);c.lookAt(l(e));
     const on=ss(3.4,5.2,T)*(1-.35*ss(9.0,10.4,T));N.root.visible=on>.001;if(N.root.visible){const q=(T-4)*6.2;const y=lerp(-9.5,-3.1,on);const at=s=>V(x0+(P.W<P.H?23:31)-q+s,y-ss(40,95,s)*3,z0-20+17*Math.sin((s-q)*.075+1.2)-s*.12);const pts=[];for(let s=9;s<=112;s+=8)pts.push(at(s));const h=at(0),d=at(-3).sub(at(3)).normalize();N.pose({head:h,dir:d,pts,jaw:.05,open:1,eyeI:0,t,roll:.2,dragK:0,drag:V(0,0,0)})}
     P.F.uFade.value=T>10.4?0:ss(0,.5,T)}}};
 // -------------------------------------------------------------- SCENE 2 : old village, mist
 const S2=async()=>{const sun=V(-.55,.36,-.62).normalize();G.uSun.value.copy(sun);const sky=bakeSky(P,{zen:C(.12,.21,.22),hor:C(.40,.52,.47),cLit:C(.55,.63,.58),cDrk:C(.17,.25,.25),sunCol:C(1,.86,.60),gnd:C(.02,.04,.03),cov:.42,csc:.7,moon:0,sunI:.7,seed:1.1});
  const hx=39,hz=-34;const clear=(x,z,s)=>Math.hypot((x-hx-10)*.8,z-hz)<(s?22:27)||Math.hypot(x-13,z-24)<9;
  const{sc,w,F}=await coveSet(sky,{clear});const PP=await getP();const gy=(x,z)=>W.COVE.h(x,z);
  const H=[[34,-24,-1.9,1,{lamp:.8}],[43,-41,-1.45,2,{w:7,l:9.5,lamp:1.0}],[52,-22,-2.3,3,{lamp:.5}],[36,-58,-1.2,4,{lamp:.7}]];for(const[x,z,ry,s,o]of H){const h=W.hut(s,o);h.position.set(x,Math.max(gy(x,z),.1),z);h.rotation.y=ry;sc.add(h)}
  const B=[];for(const[x,z,ry,p]of[[4,-26,1.9,1],[-14,-62,1.2,1],[24,-20,.4,0],[25.5,-33,.15,0]]){const b=W.boat(7);b.position.set(x,-.05,z);b.rotation.y=ry;if(p)person(b,PP('paddler',[.055,.03,.025]),0,.17,-1.7,0);sc.add(b);B.push(b)}
  const tr=F.real(1);tr.position.set(17.5,-1.5,17);tr.rotation.y=2.3;tr.scale.setScalar(.62);sc.add(tr);const pl=F.real(3);pl.position.set(20.5,.1,4);pl.scale.setScalar(.75);sc.add(pl);
  const N=await getN();const c=cam();c.fov=34;
  return{scene:sc,cam:c,water:w,shadow:{c:V(6,6,-25),r:78,far:420},enter(){sc.add(N.root);env({sun,sunC:C(4.0,3.1,1.95),ambT:C(.36,.47,.45),ambB:C(.05,.075,.06),fogC:C(.225,.375,.36),fogS:C(.72,.68,.47),fog:[.0042,.020,0,1],deep:C(.010,.026,.022),clar:.5,envI:1,rimC:C(.5,.6,.5),rimD:sun,glow:0});G.uEnv.value=sky.env;w.u.uW.value.set(.42,1.0,.30,1);w.u.uMurk.value=.5;w.u.uFoam.value.forEach(f=>f.w=0);
    vol(P,{v:[.019,.13,34,0],c:C(.165,.295,.29),s:C(.36,.35,.26),n:[.018,.40,.32,1.2],sh:[0,.01,0,.0011],max:330});post(P,{exp:.95,bloom:.5,sat:.88,con:1.14,vig:1.0,lift:[-.010,.004,.006]})},
   update(t){const T=t-17,k=T/17.5;const e=ss(-.15,1.15,k);c.position.set(lerp(-7,2.5,e),lerp(2.9,2.3,e),lerp(31,17,e));sway(c,t,.35);const a=mix(V(13,5.0,-46),V(3,7.5,-80),ss(.45,.95,k));c.lookAt(a);
     B[0].position.x=4-T*.42;B[0].position.z=-26-T*.14;B[1].position.x=-14+T*.3;B.forEach((b,i)=>{b.position.y=-.06+.03*Math.sin(t*.9+i*2);b.rotation.z=.022*Math.sin(t*.8+i)});
     // the legend surfaces: humps in the far mist
     const r=ss(11.2,16.4,T);N.root.visible=r>.0;if(r>0){const y=lerp(-13,0,r),z=-128;const pts=[V(-27,y-9,z),V(-22.5,y-1,z-1),V(-19.5,y+4.6,z-1.5),V(-14,y+7.0,z-2),V(-8.5,y+4.6,z-2.5),V(-5.5,y-1,z-3),V(0,y-7,z-4),V(5.5,y-1,z-3),V(8,y+2.6,z-2.5),V(12,y+4.2,z-2),V(16,y+2.6,z-1.5),V(18.5,y-1,z-1),V(24,y-8,z),V(34,y-12,z+4)];N.pose({head:V(-40,-22,z+4),dir:V(-1,-.3,.2),pts,t,eyeI:0,roll:.5})}
     w.u.uRip.value.forEach((q,i)=>{const a=(T-10.5-i*.8);q.set([-14,12][i%2],-128,Math.max(a,0)*5,a>0?.9*Math.exp(-a*.25):0)});P.F.uFade.value=ss(0,.7,T)}}};
 // -------------------------------------------------------------- SCENE 3 : beneath
 const underEnv=(P,o={})=>{const sun=o.sun||V(-.25,.86,-.45).normalize();env({under:1,sun,sunC:C(5.2,6.4,5.6).multiplyScalar(o.k||1),ambT:C(.060,.135,.13),ambB:C(.006,.016,.016),fogC:C(.055,.24,.235).multiplyScalar(o.f||1),fogS:C(.10,.26,.23),fog:[o.d||1,0,0,1],rimC:C(.35,1.0,.95).multiplyScalar(o.rim??1),rimD:V(-.2,1,-.35),glow:o.glow??.8,envI:.35});
  vol(P,{v:[o.vd||.011,1,0,0],c:C(.006,.028,.028),s:C(.13,.50,.45),n:[.02,.4,.3,1],sh:[o.sh||1.6,o.sc||.024,0,0],max:o.vm||95});post(P,{exp:o.exp||1.35,bloom:.75,sat:o.sat||.86,con:1.15,vig:1.05,lift:[-.012,.002,.010],gain:[.98,1,1.0]})};
 const uSky=()=>{const s=bakeSky(P,{zen:C(.05,.22,.21),hor:C(.02,.09,.09),cLit:C(.1,.3,.3),cDrk:C(.03,.1,.1),sunCol:C(.6,.9,.8),gnd:C(.002,.008,.008),cov:.5,csc:1,moon:0,sunI:.3});return s};
 const S3=async()=>{const sky=uSky(),sc=new THREE.Scene();const h=U.bedH({y:-24,wall:26,w0:34,w1:58});sc.add(U.backdrop(),U.bed(h),U.surface());sc.add(U.weeds(h,420,3,{w:70,z0:30,d:120,h:6.5}));const M=U.motes(2600,5,34,.022);sc.add(M);const F=U.fishes(26,3);sc.add(F);
  // drowned trees
  const f=await getF();for(const[x,z,s,ry,rz]of[[-15,-24,.62,.4,.18],[17,-40,.8,2,-.12],[-22,-58,.9,4,.05],[25,-16,.55,1,.22]]){const g=f.real(0);g.children.pop();g.position.set(x,h(x,z)-1,z);g.scale.setScalar(s);g.rotation.set(0,ry,rz);sc.add(g)}
  const R=rng(9),sm=U.stone();for(let i=0;i<60;i++){const x=(R()-.5)*64,z=24-R()*100,s=.6+2.6*R()*R();const b=new THREE.Mesh(U.block(s*1.4,s,s*1.2,i,.22*s,.4),sm);b.position.set(x,h(x,z)+s*.2,z);b.rotation.set(R(),R()*6,R());b.frustumCulled=false;sc.add(b)}
  const N=await getN();const c=cam();c.fov=46;c.far=400;
  return{scene:sc,cam:c,enter(){sc.add(N.root);N.root.visible=true;underEnv(P,{d:1.12,vd:.011,sc:.015,sh:.66,exp:1.5,f:.95});G.uEnv.value=sky.env},
   update(t){const T=t-34.5,k=T/14.5;const e=ss(-.1,1.05,k);c.position.set(lerp(2,-1.5,e),lerp(-1.0,-13.2,ss(0,.72,k)),lerp(24,11,e));sway(c,t,.6);const look=mix(mix(V(0,-1,-10),V(0,-9.5,-24),ss(.03,.35,k)),V(-1,-11.6,-24),ss(.45,.9,k));c.lookAt(look);
     F.tick(t,V(-4,-8,4),.7);
     // enters from right far behind the shafts, sweeps past close to lens near the end
     const q=T*7.6-46;const at=s=>{const u=q-s;return V(-u*.92+4,-11.5+3.8*Math.sin(u*.052+.4)+ss(0,60,u)*1.5,-33+19*ss(-30,46,u)+8*Math.sin(u*.045))};const pts=[];for(let s=9;s<=104;s+=6.5)pts.push(at(s));const hd=at(0),d=at(-2).sub(at(4)).normalize();N.pose({head:hd,dir:d,pts,jaw:.10+.05*Math.sin(t*1.2),open:.9,eyeI:3.2,t,roll:.35,drag:d.clone().negate(),dragK:1.6});
     P.F.uFade.value=ss(0,.35,T)}}};
 // -------------------------------------------------------------- SCENE 4 : emergence, moonlight
 const S4=async()=>{const sun=V(.27,.40,-.87).normalize();G.uSun.value.copy(sun);const sky=bakeSky(P,{zen:C(.010,.026,.045),hor:C(.075,.150,.170),cLit:C(.33,.42,.47),cDrk:C(.014,.028,.036),sunCol:C(.92,.98,1),gnd:C(.004,.01,.012),cov:.43,csc:.75,moon:1,sunI:.5,soft:.55,seed:5.3});
  const{sc,w}=await coveSet(sky,{cap:52});const N=await getN();const c=cam();const PP=await getP();
  const b=W.boat(7);person(b,PP('paddler',[.045,.025,.022]),0,.17,-1.7,0);sc.add(b);
  const Z=-38;const R0=[];const burst=W.spray(4200,31,{life:3.2,g:9.8,str:.017,gen:(R)=>{const a=R()*6.283,ra=2.2+2.6*Math.sqrt(R()),v=3+10*R()*R(),up=5+15*R();return{p:[Math.cos(a)*ra,-.2,Math.sin(a)*ra],v:[Math.cos(a)*v*.75,up,Math.sin(a)*v*.75],t:R()*2.0,s:.022+.05*R()*R()}}});
  const mistb=W.spray(240,32,{life:4.2,g:.8,soft:1,al:.8,gen:(R)=>{const a=R()*6.283,ra=2.5+3*R();return{p:[Math.cos(a)*ra,.3,Math.sin(a)*ra],v:[Math.cos(a)*3.4*R(),1+4.5*R(),Math.sin(a)*3.4*R()],t:R()*3,s:1.3+2*R()}}});
  const drip=W.spray(3600,33,{life:2.6,g:9.8,str:.045,loop:2.6,al:.8,gen:(R)=>{const s=R();return{p:[(R()-.5)*3.0,-.6-R()*3.2,(R()-.5)*7.5],v:[(R()-.5)*.8,-.4*R(),(R()-.5)*.8],t:R()*2.6,s:.012+.028*R()}}});
  const fallN=W.spray(3000,34,{life:2.2,g:9.8,str:.045,loop:2.2,al:.7,gen:(R)=>{const a=R()*6.283,y=R()*13;return{p:[Math.cos(a)*2.3,y,Math.sin(a)*2.3],v:[Math.cos(a)*(.4+R()),0,Math.sin(a)*(.4+R())],t:R()*2.2,s:.012+.03*R()}}});
  for(const s of[burst,mistb,drip,fallN])sc.add(s);
  return{scene:sc,cam:c,water:w,shadow:{c:V(2,8,-34),r:46,far:420,each:0},enter(){sc.add(N.root);env({sun,sunC:C(1.9,2.45,2.8),ambT:C(.060,.100,.125),ambB:C(.014,.026,.028),fogC:C(.040,.080,.092),fogS:C(.20,.30,.34),fog:[.0052,.017,0,1],deep:C(.004,.020,.022),clar:.5,envI:1.15,fol:[.34,.42,.46],rimC:C(1.5,2.0,2.3),rimD:V(-.35,.5,-.7),glow:1.0});G.uEnv.value=sky.env;w.u.uMurk.value=.4;
    vol(P,{v:[.030,.16,30,0],c:C(.032,.062,.072),s:C(.050,.076,.088),n:[.020,.40,.34,1.6],sh:[0,.01,0,.0007],max:300});post(P,{exp:1.32,bloom:.75,sat:.95,con:1.12,vig:1.0,lift:[-.010,.003,.014],gain:[.98,1,1.02]})},
   update(t){const T=t-49;const rise=ss(4.2,9.2,T);const br=Math.sin(t*1.05);const roar=ss(11.4,12.3,T)*(1-ss(15.2,16.2,T));
     const hx=2+1.4*Math.sin(t*.42)*rise;const hd=V(hx-roar*.6,lerp(-9,14.8,rise)+.28*br+roar*1.6,Z+lerp(-1,8.0,ss(6.4,9.6,T))+roar*1.2);
     const dir=mix(V(0,.72,.55),V(-.18+.12*Math.sin(t*.42),-.30,1),ss(6.6,9.6,T)).add(V(0,roar*.34,0)).normalize();
     const base=V(4.5,0,Z-7);const top=hd.y;const pts=[V(hx*.7+1,Math.max(top-.9,-14),Z+lerp(-3,-1.8,rise)),V(3.0,top-5.0,Z-5.4),V(4.4,Math.min(top-11,4),Z-6.6),V(4.8,-6,Z-6),V(6,-11,Z-8),V(12,-9,Z-12),V(17,lerp(-9,0,rise),Z-14),V(22,lerp(-9,5.6,rise),Z-15),V(27.5,lerp(-9,1,rise),Z-15),V(31,-7,Z-14),V(38,-10,Z-10),V(46,-12,Z-2),V(60,-14,Z)];
     N.root.visible=T>3.4;N.pose({head:hd,dir,pts,jaw:.04+.03*br+roar*(.62+.02*Math.sin(t*31)),open:T<9.6?ss(8.9,10.3,T)*1:1.0,eyeI:lerp(1.6,3.6,ss(9,10.4,T))+roar*1.2,t:t,roll:.0,dragK:1.1});
     burst.u.uT0.value=49+4.7;burst.u.uOrg.value.set(3.2,0,Z-3.2);mistb.u.uT0.value=49+4.6;mistb.u.uOrg.value.set(3.2,0,Z-3.2);
     drip.visible=T>5.2;drip.u.uAl.value=.85*(1-.65*ss(8,16,T));drip.u.uOrg.value.copy(hd).add(V(0,0,-1.5));fallN.visible=T>5;fallN.u.uAl.value=.8*(1-.7*ss(8,16,T));fallN.u.uOrg.value.set(3.6,Math.max(top-15,-8),Z-4.6);
     const fo=w.u.uFoam.value;const f=ss(2.6,5.0,T);fo[0].set(4.2,Z-5.2,7.5+3.2*ss(4,8,T),f*(1-.42*ss(8,16,T)));fo[1].set(20,Z-14.6,6,ss(5.5,8.5,T)*.8);fo[2].set(28.5,Z-14.6,5,ss(5.5,8.5,T)*.7);
     const rp=w.u.uRip.value;for(let i=0;i<8;i++){const t0=i<3?1.2+i*1.0:4.6+(i-3)*1.15;const a=T-t0;rp[i].set(4,Z-4,Math.max(a,0)*(i<3?5.5:8.5),a>0?(i<3?.75:1.9)*Math.exp(-a*.22)*ss(0,.5,a):0)}
     w.u.uW.value.set(.45+.5*f,1.0,.34,1.2+.6*f);
     b.position.set(-11.5-ss(3,8,T)*1.5,-.04+.05*Math.sin(t*1.1)+.16*f*Math.sin(t*2.1)*(1-.5*ss(8,14,T)),-13+ss(4,9,T)*1.8);b.rotation.set(.05*f*Math.sin(t*1.9),2.55,.03*Math.sin(t*.9)+.10*f*Math.sin(t*1.7));
     // --- coverage
     if(T<9.0){const k=T/9;c.fov=40;c.position.set(lerp(-7.5,-4.5,k),lerp(2.0,1.7,k),lerp(17,10.5,ss(0,1,k)));c.lookAt(mix(V(0,3.2,Z),V(2.2,8.6,Z),ss(4.4,8.2,T)));const s=ss(4.4,5.2,T)*(1-ss(6.5,8.8,T))*.22;c.position.x+=s*fbm(t*7,3,2);c.position.y+=s*fbm(t*8,9,2)}
     else if(T<11.4){const k=(T-9)/2.4;c.fov=24;const e=V(1.17,.83,.83).multiplyScalar(1);const q=N.head;const ey=e.clone().applyMatrix4(q.matrixWorld);c.position.copy(V(3.55-k*.25,.9,2.75-k*.1).applyMatrix4(q.matrixWorld));const l=V(.30,.16,.28).applyMatrix4(q.matrixWorld);c.lookAt(l)}
     else{const k=(T-11.4)/4.6;c.fov=33;c.position.set(lerp(-15.5,-8.6,ss(-.3,1.1,k)),lerp(6.4,8.8,k),lerp(-7.5,-14,ss(-.3,1.1,k)));c.lookAt(V(hd.x+2.2,hd.y-2.6,hd.z-4));const s=roar*.14;c.position.x+=s*fbm(t*11,3,2);c.position.y+=s*fbm(t*12,9,2)}
     P.F.uFade.value=ss(0,.7,T)}}};
 // -------------------------------------------------------------- SCENE 5 : the drowned kingdom (fiction)
 const S5=async()=>{const sky=uSky(),sc=new THREE.Scene();const h0=U.bedH({y:-30,wall:22,w0:52,w1:85});const h=(x,z)=>lerp(-30.2,h0(x,z),ss(6,14,Math.abs(x)));sc.add(U.backdrop(),U.bed(h,280,300),U.surface());sc.add(U.ruins(h));sc.add(U.weeds(h,520,13,{w:84,z0:22,d:120,h:4.2,clear:8}));const M=U.motes(2200,6,34,.020);sc.add(M);const F=U.fishes(34,7),F2=U.fishes(22,8);sc.add(F,F2);const N=await getN();const c=cam();c.fov=48;c.far=400;
  return{scene:sc,cam:c,enter(){sc.add(N.root);N.root.visible=true;underEnv(P,{d:.62,vd:.0085,sh:.95,exp:1.4,f:1.0,k:1.7,sun:V(-.30,.84,-.34).normalize(),rim:1.1});G.uEnv.value=sky.env},
   update(t){const T=t-65,k=T/16;c.position.set(lerp(-6.5,1.5,ss(0,1,k)),lerp(-12.5,-22.6,ss(0,.75,k)),lerp(29,-3,ss(-.12,1.15,k)));sway(c,t,.6);c.lookAt(mix(V(3,-20,-40),V(0,-19.2,-46),ss(.2,.8,k)));
     F.tick(t,V(-7,-18,2),.6);F2.tick(t+9,V(9,-14,-20),.5);
     // weaves behind the colonnade, round the far tower, then through the gate toward lens
     const tr=[V(60,-14,-84),V(40,-16,-80),V(20,-13,-82),V(0,-10,-88),V(-19,-13,-76),V(-21,-17,-58),V(-13,-20,-50.5),V(-4,-20,-51),V(.5,-18.8,-46),V(1.5,-18.3,-36),V(1,-17.8,-26),V(-1,-17,-10)];const cu=S5.cu??=new THREE.CatmullRomCurve3([V(130,-16,-100),V(95,-14,-92),...tr],false,'centripetal');S5.len??=cu.getLength();const L=S5.len;
     const hs=lerp(L*.33,L*.955,ss(-.30,1.04,k));const at=s=>cu.getPointAt(Math.min(Math.max(s/L,0),1));const pts=[];for(let s=9.5;s<=98;s+=5)if(hs-s>0)pts.push(at(hs-s));const hd=at(hs),d=at(hs+1.5).sub(at(hs-4)).normalize();N.pose({head:hd,dir:d,pts,jaw:.06+.32*ss(.80,.97,k),open:1,eyeI:4.2,t,roll:.35,drag:d.clone().negate(),dragK:1.5});
     P.F.uFade.value=ss(0,.8,T)}}};
 // -------------------------------------------------------------- SCENE 6 : people and the lake, golden hour
 const S6=async()=>{const sun=V(-.72,.17,-.55).normalize();G.uSun.value.copy(sun);const sky=bakeSky(P,{zen:C(.13,.19,.24),hor:C(.80,.52,.29),cLit:C(.95,.60,.36),cDrk:C(.17,.16,.17),sunCol:C(1,.62,.28),gnd:C(.03,.03,.02),cov:.43,csc:.8,moon:0,sunI:1.3,seed:9.4});
  let cx=25;while(W.COVE.f(cx,-6)<.13)cx+=.25;console.log('shore',cx,W.COVE.h(cx,-6));const hx=39,hz=-34;const clear=(x,z,s)=>Math.hypot((x-hx-10)*.8,z-hz)<(s?22:27)||Math.hypot(x-cx,z+6)<(s?15:20);
  const{sc,w,F}=await coveSet(sky,{clear});const PP=await getP();const gy=(x,z)=>W.COVE.h(x,z);
  const H=[[34,-24,-1.9,1,{lamp:1.5}],[43,-41,-1.45,2,{w:7,l:9.5,lamp:1.8}],[52,-22,-2.3,3,{lamp:1.2}],[36,-58,-1.2,4,{lamp:1.4}]];for(const[x,z,ry,s,o]of H){const h=W.hut(s,o);h.position.set(x,Math.max(gy(x,z),.1),z);h.rotation.y=ry;sc.add(h)}
  const b=W.boat(7);person(b,PP('paddler',[.075,.04,.028]),0,.17,-1.7,0);person(b,PP('sit',[.05,.06,.055],[.07,.035,.025]),0,.16,1.0,Math.PI,.95);sc.add(b);const b2=W.boat(6.5);b2.position.set(25.5,-.05,-20);b2.rotation.y=.4;sc.add(b2);const b3=W.boat(7);person(b3,PP('paddler',[.03,.05,.05]),0,.17,-1.7,0);sc.add(b3);
  // storytelling circle on the bank
  const cz=-6.0;const at=(x,z)=>gy(x,z);const g=new THREE.Group();sc.add(g);const sit=(n,a,r,c1,c2,s,o)=>{const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;return person(g,PP(n,c1,c2,o),x,at(x,z)-.02,z,Math.atan2(cx-x,cz-z),s)};
  sit('elder',2.7,1.55,[.24,.21,.16],[.045,.04,.035],1,{hair:[5.2,5.1,4.9],skin:[.95,.88,.80]});sit('sit',3.75,1.6,[.13,.028,.022],[.035,.050,.075]);sit('girl',4.95,1.5,[.17,.11,.030],[.030,.035,.05]);sit('kid',.55,1.5,[.035,.075,.085],[.045,.04,.03]);sit('man',1.62,1.65,[.030,.045,.060],[.035,.032,.028]);
  const st=PP('stand',[.075,.085,.055],[.085,.026,.030]);person(g,st,cx-1.7,at(cx-1.7,cz-5),cz-5,-1.2);const ch=PP('child',[.10,.06,.025],[.03,.035,.045]);person(g,ch,cx-3.0,at(cx-3.0,cz-4.6),cz-4.6,-1.5);
  {const R=rng(77),L=[];for(let i=0;i<620;i++){const a=R()*6.283,r=3.1+13*Math.pow(R(),.8),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,f=W.COVE.f(x,z);if(f<.03||fbm(x/3,z/3,3)<-.12)continue;L.push({x,y:at(x,z)-.03,z,s:.10+.13*R(),r:R()*6.28,k:5,v:.2+.5*R()})}sc.add(F.plant(L))}
  const sm=U.stone();for(let i=0;i<9;i++){const a=i/9*6.28;const q=new THREE.Mesh(U.block(.22,.16,.2,i,.03,.1),sm);q.position.set(cx+Math.cos(a)*.42,at(cx,cz)+.05,cz+Math.sin(a)*.42);q.frustumCulled=false;g.add(q)}const wm=W.woodMat();for(let i=0;i<5;i++){const q=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.75,6),wm);q.position.set(cx,at(cx,cz)+.14,cz);q.rotation.set(1.2,i*1.25,0,'YXZ');q.frustumCulled=false;g.add(q)}
  const fm=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{...G},vertexShader:`out vec2 u;void main(){u=uv;vec3 c=(modelMatrix*vec4(0,0,0,1.)).xyz;vec3 d=normalize(vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z));vec3 r=cross(vec3(0,1,0),d);vec3 w=c+r*position.x+vec3(0,position.y,0);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`precision highp float;in vec2 u;out vec4 o;uniform sampler2D uNoise;uniform float uT;void main(){vec2 q=u-vec2(.5,0.);float n=texture(uNoise,vec2(u.x*.35,u.y*.28-uT*.42)).r,m=texture(uNoise,vec2(u.x*.8+.3,u.y*.5-uT*.8)).g;q.x+=(n-.5)*.42*u.y;float w=.30*(1.-u.y)*(.6+.7*sin(min(u.y*4.,1.57)));float f=smoothstep(w,w*.15,abs(q.x))*smoothstep(1.,.25,u.y+(m-.5)*.7);vec3 c=mix(vec3(3.2,.55,.06),vec3(7.,3.6,.9),f*f)*f*(.7+.6*m);o=vec4(c*1.3,1.);}`});
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.25).translate(0,.62,0),fm);fl.position.set(cx,at(cx,cz)+.05,cz);fl.frustumCulled=false;fl.renderOrder=7;fl.userData.noShadow=true;g.add(fl);
  const pl=F.real(3);pl.position.set(cx-3.5,at(cx-3.5,-13)-.1,-13);pl.scale.setScalar(.62);sc.add(pl);const pl2=F.real(3);pl2.position.set(cx+7.5,at(cx+7.5,-16)-.1,-16);pl2.rotation.y=2;pl2.scale.setScalar(.7);sc.add(pl2);
  const sp=W.spray(70,41,{life:2.6,g:-.9,soft:0,str:.0,loop:2.6,al:1.6,gen:R=>({p:[(R()-.5)*.4,.4,(R()-.5)*.4],v:[(R()-.5)*.7,.7+.8*R(),(R()-.5)*.7],t:R()*2.6,s:.008})});sp.u.uOrg.value.set(cx,at(cx,cz)+.2,cz);sc.add(sp);
  const c=cam();c.fov=34;
  return{scene:sc,cam:c,water:w,shadow:{c:V(16,6,-20),r:62,far:420},enter(){G.uFire.value.set(cx,at(cx,cz)+.55,cz,5.5);env({sun,sunC:C(6.4,3.5,1.45),ambT:C(.34,.33,.34),ambB:C(.075,.055,.035),fogC:C(.33,.285,.225),fogS:C(1.35,.72,.30),fog:[.0036,.019,0,1],deep:C(.012,.026,.022),clar:.5,envI:1,rimC:C(.9,.45,.18),rimD:sun,glow:0});G.uEnv.value=sky.env;w.u.uW.value.set(.55,1.0,.30,1);w.u.uMurk.value=.45;w.u.uRip.value.forEach(q=>q.w=0);w.u.uFoam.value.forEach(f=>f.w=0);
    vol(P,{v:[.014,.17,26,0],c:C(.27,.225,.17),s:C(.62,.34,.14),n:[.020,.42,.34,1.2],sh:[0,.01,0,.0010],max:260});post(P,{exp:.88,bloom:.6,sat:.92,con:1.12,vig:.95,lift:[-.004,.003,.006],gain:[1.03,1,.95]})},
   update(t){const T=t-81;b.position.set(lerp(3,9.5,T/6.5),-.05+.025*Math.sin(t),lerp(-13.5,-18,T/6.5));b.rotation.set(0,Math.atan2(6.5,-4.5),.02*Math.sin(t*.9));b3.position.set(-22+T*.5,-.05,-58);b3.rotation.y=1.5;
     if(T<6.4){const k=T/6.4;c.fov=33;c.position.set(lerp(-5.5,-2.5,k),lerp(2.3,2.0,k),lerp(3.5,.5,k));sway(c,t,.2);c.lookAt(mix(V(13,2.7,-26),V(17,2.9,-26),ss(0,1,k)))}
     else{const k=(T-6.4)/6.1;c.fov=30;const gy0=at(cx,cz);{const X=cx+lerp(5.4,4.6,k),Z=cz+lerp(4.2,5.0,k);c.position.set(X,Math.max(at(X,Z)+.95,gy0+1.2),Z)};sway(c,t,.08);c.lookAt(cx-lerp(.9,1.1,k),gy0+.95,cz-.7);
      G.uFire.value.w=5.5;sp.visible=true;if(P.W<P.H&&T>=8.4){ // vertical cut: two portraits by the fire, the teller then a listener
       const e=T<10.5,j=e?(T-8.4)/2.1:(T-10.5)/2;G.uFire.value.w=1.7;sp.visible=false;const X=cx+(e?lerp(.34,.22,j):lerp(1.12,1.0,j)),Z=cz+(e?lerp(-.86,-.76,j):-.02);c.fov=e?43:36;c.position.set(X,gy0+.80,Z);sway(c,t,.03);if(e)c.lookAt(cx-1.36,at(cx-1.4,cz+.66)+.60,cz+.62);else c.lookAt(cx-1.22,at(cx-1.31,cz-.92)+.60,cz-1.03)}}
     P.F.uFade.value=ss(0,.5,T)}}};
 // -------------------------------------------------------------- SCENE 7 : the still night
 const S7=async()=>{const sun=V(.30,.50,-.74).normalize();G.uSun.value.copy(sun);const sky=bakeSky(P,{zen:C(.008,.020,.036),hor:C(.050,.100,.118),cLit:C(.22,.29,.34),cDrk:C(.010,.020,.026),sunCol:C(.9,.97,1),gnd:C(.003,.008,.010),cov:.46,csc:.8,moon:1,sunI:.4,soft:.55,seed:12.3});
  const{sc,w}=await coveSet(sky);const PP=await getP();const N=await getN();const b=W.boat(7.2);person(b,PP('paddler',[.05,.028,.024]),0,.17,-1.6,0);sc.add(b);
  const lm=new THREE.Mesh(new THREE.SphereGeometry(.10,14,10),new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...G},vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`precision highp float;out vec4 o;uniform float uT;void main(){o=vec4(vec3(9.,3.6,.9)*(.9+.12*sin(uT*9.)*sin(uT*5.3)),1.);}`}));lm.position.set(0,.98,2.55);const LW=new THREE.Vector3();lm.userData.noShadow=true;const pole=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,.85,6),W.woodMat());pole.position.set(0,.55,2.62);b.add(lm,pole);
  const c=cam();const bx=0,bz=-22;
  return{scene:sc,cam:c,water:w,shadow:{c:V(0,4,-28),r:40,far:420},enter(){sc.add(N.root);env({sun,sunC:C(1.55,2.0,2.35),ambT:C(.060,.100,.125),ambB:C(.010,.019,.021),fogC:C(.030,.060,.070),fogS:C(.15,.225,.26),fog:[.0062,.018,0,1],deep:C(.012,.066,.070),clar:.055,envI:1,fol:[.34,.42,.46],rimC:C(.7,1.0,1.2),rimD:V(.3,.6,-.7),glow:.12});G.uEnv.value=sky.env;w.u.uW.value.set(.16,1.0,.30,.5);w.u.uMurk.value=.14;w.u.uFoam.value.forEach(f=>f.w=0);
    vol(P,{v:[.036,.42,16,0],c:C(.026,.050,.059),s:C(.070,.105,.122),n:[.026,.36,.36,1.0],sh:[0,.01,0,.0006],max:240});post(P,{exp:1.55,bloom:.85,sat:.93,con:1.12,vig:1.1,lift:[-.010,.002,.013],gain:[.97,1,1.03]})},
   update(t){const T=t-93.5;b.position.set(bx,-.05+.012*Math.sin(t*.8)+.07*ss(8.2,9.4,T)*Math.sin(t*2.4),bz);b.rotation.set(.02*ss(8,9.4,T)*Math.sin(t*2.),.95,.012*Math.sin(t*.7)+.05*ss(8.2,9.6,T)*Math.sin(t*1.9));
     b.updateMatrixWorld();LW.set(0,1.0,2.4).applyMatrix4(b.matrixWorld);G.uFire.value.set(LW.x,LW.y,LW.z,3.);w.u.uW.value.x=.16+.25*ss(8.2,10,T);const rp=w.u.uRip.value;for(let i=0;i<8;i++){const a=T-7.9-i*.55;rp[i].set(bx,bz,Math.max(a,0)*4+1.5,a>0?.40*Math.exp(-a*.3):0)}
     N.root.visible=T>5.2;
     if(T<9.7){ // it slides under the hull
      const q=(T-5.4)*17-26;const y=-4.4;const at=s=>{const u=q-s;return V(bx-u*.86+3,y-.5*Math.sin(u*.05),bz+u*.36+4.5*Math.sin(u*.07)-1)};const pts=[];for(let s=9;s<=106;s+=7)pts.push(at(s));const d=at(-2).sub(at(4)).normalize();N.pose({head:at(0),dir:d,pts,jaw:.05,open:1,eyeI:2.6,t,roll:.4,dragK:0,drag:V(0,0,0)})}
     else{ // a glimpse: one coil rolls through the mist behind the boat
      const k=T-9.7;const y=lerp(-9,0,ss(-.4,1.0,k))-10*ss(1.7,2.9,k);const z=bz-13;const x=lerp(9,-1,k/2.8);const pts=[V(x-20,-13,z+2),V(x-12,y-5,z),V(x-9.6,y,z-.4),V(x-7.6,y+3.6,z-.7),V(x-3.5,y+5.2,z-1),V(x+.6,y+3.6,z-1.3),V(x+2.6,y,z-1.6),V(x+5,y-5,z-2),V(x+13,y-11,z-3),V(x+30,-15,z-3)];N.pose({head:V(x-32,-18,z+4),dir:V(-1,-.3,0),pts,t,eyeI:0,roll:.6});w.u.uFoam.value[0].set(x-9.5,z,4.2,ss(.1,.8,k)*(1-.5*ss(2,2.8,k)));w.u.uFoam.value[1].set(x+3.4,z-1.5,4.2,ss(.1,.8,k)*(1-.5*ss(2,2.8,k)))}
     if(T<4.6){const k=T/4.6;c.fov=36;c.position.set(lerp(-7,-5.6,k),1.5,lerp(-6.5,-8.2,k));c.lookAt(lerp(1,.3,k),1.9,bz-8)}
     else if(T<9.7){const k=(T-4.6)/5.1;c.fov=44;c.position.set(lerp(-3.5,-1,k),lerp(20,16.5,k),lerp(bz+15.5,bz+12,k));c.lookAt(lerp(.8,.2,k),-1,bz-.4)}
     else{const k=(T-9.7)/2.8;c.fov=38;c.position.set(lerp(-3.6,-3.0,k),1.25,lerp(-9.5,-10.3,k));c.lookAt(.4,2.4,bz-6);const s=.05*ss(.2,1,k);c.position.y+=s*fbm(t*6,2,2)}
     sway(c,t,.12);P.F.uFade.value=ss(0,.7,T)*(1-ss(12.2,12.5,T)*.0)}}};
 // vertical framing: [from second of scene, lens widening, yaw, pitch, dolly back]
 const PT=P.W<P.H,PF={0:[[0,1.5,.04,0,0]],1:[[0,1.32,-.035,.02,0]],2:[[0,1.5,0,-.05,0]],3:[[0,1.5,-.07,.03,0],[9,1.95,.035,-.02,.5],[11.4,1.6,-.03,.0,0]],4:[[0,1.5,0,-.05,0]],5:[[0,1.25,.0,-.045,0],[6.4,1.58,.02,-.015,.9],[8.4,1,0,0,0]],6:[[0,1.6,-.12,.02,0],[4.6,1.45,0,0,0],[9.7,1.8,-.07,.03,0]],7:[[0,1.5,0,0,0]]};
 const FR=(e,T,c)=>{const q=PF[e].filter(a=>T>=a[0]).pop();c.fov=2*Math.atan(Math.tan(c.fov*Math.PI/360)*q[1])*180/Math.PI;c.rotateOnWorldAxis(new THREE.Vector3(0,1,0),q[2]+(e===1?.115*ss(5,14,T):0));c.rotateX(q[3]);c.translateZ(q[4])};
 const B=[S1,S2,S3,S4,S5,S6,S7,S8];let cur=-1;
 B.end=t=>{let e=0;while(t>=CUTS[e+1])e++;return e>6?1:1-ss(CUTS[e+1]-.34,CUTS[e+1]-.03,t)};
 return{title,end:B.end,at:async f=>{const t=f/24;let i=0;while(i<7&&t>=CUTS[i+1])i++;if(i!==cur){P.U.uShaft.value.set(0,.01,0,0);if(!cache[i]){cache[i]=await B[i]();if(PT){const q=cache[i],u=q.update.bind(q),i0=i,f0=q.cam.fov;q.update=(t,k)=>{q.cam.fov=f0;u(t,k);FR(i0,t-CUTS[i0],q.cam)}}}cur=i;G.uFire.value.w=0;cache[i].enter()}return cache[i]}}}
