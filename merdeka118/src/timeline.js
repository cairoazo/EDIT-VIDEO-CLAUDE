// Semua keadaan ialah fungsi masa sahaja: bingkai yang sama sentiasa menghasilkan gambar yang sama.
import * as T from 'three';
import {U,v3,lerp,clamp,ss,ease,rng} from './lib.js';
export const FPS=30,DUR=85,CUTS=[0,7.5,20,35,55,67.5,85];
export const sceneAt=t=>{let i=0;while(i<5&&t>=CUTS[i+1])i++;return i};
const M={
 dawn:{c:[2.2,1.0,.42],z:[.012,.040,.085],h:[.115,.125,.15],g:[.85,.29,.09],d:[.03,.026,.025],n:.6,e:1.45,cl:.46},
 day:{c:[9.5,8.6,7.2],z:[.11,.25,.55],h:[.58,.70,.82],g:[.5,.45,.35],d:[.16,.14,.11],n:0,e:.62,cl:.5},
 gold:{c:[9.5,5.6,2.7],z:[.12,.22,.40],h:[.66,.48,.35],g:[1.5,.70,.27],d:[.13,.09,.06],n:.12,e:.74,cl:.52},
 dusk:{c:[4.2,1.5,.5],z:[.035,.10,.21],h:[.30,.21,.21],g:[1.5,.46,.15],d:[.045,.04,.045],n:.8,e:1.15,cl:.55},
 night:{c:[.14,.2,.3],z:[.010,.020,.042],h:[.04,.058,.078],g:[.02,.03,.04],d:[.014,.015,.018],n:1,e:1.7,cl:.45},
 blue:{c:[.14,.13,.18],z:[.012,.045,.085],h:[.07,.115,.145],g:[.75,.26,.10],d:[.022,.026,.032],n:1,e:1.45,cl:.5}};
const mixM=(a,b,k)=>{const o={};for(const q in a)o[q]=Array.isArray(a[q])?a[q].map((v,i)=>lerp(v,b[q][i],k)):lerp(a[q],b[q],k);return o};
const dir=(az,el)=>{az*=Math.PI/180;el*=Math.PI/180;return v3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el))}; // az 0=utara 90=timur
function mood(m,sun,t){U.uSunC.value.set(...m.c);U.uZen.value.set(...m.z);U.uHor.value.set(...m.h);U.uGlow.value.set(...m.g);U.uGnd.value.set(...m.d);U.uNight.value=m.n;U.uSun.value.copy(sun);U.uGlowD.value.copy(sun);U.uCloud.value.set(m.cl,t*.012+3.1,t*.005+1.7);return m.e}
const mv=u=>lerp(u,ease(u),.62); // tidak pernah berhenti mengejut
const cut=(a,b,u)=>v3(lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u));
export function camera(i,t,cam){let p,q,f=45;const u=(t-CUTS[i])/(CUTS[i+1]-CUTS[i]);
 if(i==0){const k=mv(u);p=cut([-306,2.1,322],[-292,9,306],k);q=cut([-40,196,20],[-30,238,16],k);f=66}
 if(i==1){const k=mv(u),a=lerp(-2.62,-1.98,k),r=lerp(330,300,k);p=v3(Math.cos(a)*r+20,lerp(128,98,k),Math.sin(a)*r+30);q=v3(18,4,46);f=44}
 if(i==2){if(t<30.5){const k=mv((t-20)/10.5);p=cut([95,62,150],[6,-36,112],k);q=cut([0,2,-10],[0,-38,0],k);f=lerp(46,52,k)}else{const k=mv((t-30.5)/4.5);p=cut([24,-19.2,9],[13,-20.6,4],k);q=cut([4,-22,-14],[-2,-22.4,-14],k);f=42}}
 if(i==3){const h=core(t);const k=mv(u),a=lerp(.75,3.55,k),r=lerp(150,300,ss(0,.8,u));p=v3(Math.cos(a)*r,lerp(14,h-52,ss(0,.55,u)),Math.sin(a)*r);q=v3(0,h-lerp(2,30,ss(0,.6,u)),0);f=lerp(56,46,u)}
 if(i==4){if(t<58.75){const k=mv((t-55)/3.75);p=cut([76,292,52],[92,312,30],k);q=cut([20,300,14],[18,322,8],k);f=40}else{const k=mv((t-58.75)/8.75);p=cut([330,330,380],[392,62,432],k);q=cut([0,455,0],[-6,336,0],k);f=lerp(44,58,k)}}
 if(i==5){const k=mv(u);const c=new T.CatmullRomCurve3([v3(-760,150,820),v3(-430,235,600),v3(-120,330,560),v3(260,300,760),v3(420,250,960)],false,'centripetal');p=c.getPoint(clamp(k));q=cut([-60,250,0],[0,344,0],k);f=lerp(54,50,k)}
 if(cam.aspect<1){ // bingkai menegak 9:16: sudut lebih luas, subjek di dua pertiga atas, ruang teks di bawah
  if(i==0){const k=mv(u);q=cut([-22,176,20],[-14,206,16],k);f=76}
  if(i==1){const k=mv(u);const o=lerp(62,14,k);q=v3(24-.56*o,lerp(-34,-26,k),60+.83*o);f=66}
  if(i==2){if(t<30.5){const k=mv((t-20)/10.5);p=cut([100,74,176],[5,-34,136],k);q=cut([4,-14,-10],[0,-56,0],k);f=lerp(62,68,k)}else{const k=mv((t-30.5)/4.5);q=cut([3,-23.6,-14],[-2,-24,-14],k);f=62}}
  if(i==3){const h=core(t);q.y=h-lerp(16,64,ss(0,.6,u));f=lerp(70,62,u)}
  if(i==4){if(t<58.75){q.y-=8;f=62}else{const k=mv((t-58.75)/8.75);q=cut([0,410,0],[-4,252,0],k);f=lerp(56,70,k)}}
  if(i==5){const k=mv(u);q=cut([-10,250,0],[0,262,0],k);f=lerp(64,62,k)+8*Math.sin(Math.PI*clamp(k))}}
 cam.position.copy(p);cam.up.set(0,1,0);cam.fov=f;cam.near=i==2&&t>=30.5?.3:1.5;cam.far=16000;cam.lookAt(q);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);cam.userData={p,q}}
const core=t=>lerp(26,518,Math.pow(clamp((t-35.4)/18.2),.92));
export function apply(t,W,tw){const i=sceneAt(t),l=t-CUTS[i],s={i,shC:v3(0,60,0),shSize:420,vol:[.0006,.012,0,1400],exp:1,fade:1};
 U.uTime.value=t;Object.assign(W.site,{visible:i==2||i==3});W.found.visible=i==2;W.park.visible=i==1;W.cars.visible=i==1;W.top.visible=i==3;W.pipe.visible=i==3;W.podium.visible=i>=4;W.future.visible=i==5;W.fly.visible=W.trail.visible=i==5;W.drones.visible=i==2||i==3||i==4;W.lrt.visible=W.train.visible=i>=2;W.klt.visible=W.klcc.visible=i!=1;W.parts.visible=true;
 U.uCity.value=1;U.uEra.value=i==1?1:0;U.uFuture.value=i==5?1:0;U.uDig.value=0;U.uScan.value=-9999;W.sweep.value=-999;W.done.value=i>=4?1:0;W.wide.value=i==0?330:0;W.cutR.value=0;
 U.uCore.value=-90;U.uFloor.value=-90;U.uGlass.value=0;U.uHolo.value=0;U.uHoloA.value=0;U.uCut.value=-10;U.uLed.value=0;U.uSpire.value=0;for(let k=0;k<4;k++)U.uPLC.value[k].set(0,0,0);
 W.pcol.value.set(.05,.7,1);W.pt.value.set(80,300,0,0);
 const pl=(k,p,c,m)=>{U.uPL.value[k].set(...p);U.uPLC.value[k].set(...c).multiplyScalar(m)};
 if(i==0){s.exp=mood(M.dawn,dir(48,3.2),t);U.uFog.value.set(.00062,.010,.95,0);s.vol=[.0011,.014,0,1500];const on=ss(.35,2.7,t);U.uHolo.value=on*720;const off=t>6.35?1-ss(6.35,6.75,t):1;const fl=t>6.3&&t<6.8?(Math.floor(t*30)%2?.45:1):1;U.uHoloA.value=ss(.3,.6,t)*off*fl*1.35;W.pt.value.set(70,620,0,.9*on*off);s.shSize=500;s.shC=v3(-100,20,100)}
 if(i==1){s.exp=mood(mixM(M.gold,M.day,.55),dir(262,27),t);s.exp*=1.45;U.uFog.value.set(.00026,.004,1,0);s.vol=[.00022,.009,0,1400];const sw=lerp(-190,420,ss(13.4,19.6,t));W.sweep.value=t<13.4?-400:sw;if(t>=13.4&&t<19.9)U.uScan.value=sw/.851;s.shSize=330;s.shC=v3(20,0,80);s.sat=lerp(.97,1.06,ss(14,18,t))}
 if(i==2){s.exp=mood(mixM(M.gold,M.day,.35),dir(205,42),t)*1.1;U.uFog.value.set(.00026,.004,.9,0);s.vol=[.00035,.010,0,900];W.cutR.value=1700;U.uDig.value=Math.max(.002,ss(23,28.5,t));s.shSize=170;s.shC=v3(0,-10,-20);W.pt.value.set(34,62,-92,.55*U.uDig.value);if(t>=30.5){s.dof=[19,150,9];W.pt.value.w=.0}}
 if(i==3){const h=core(t);U.uCore.value=h;U.uFloor.value=Math.max(0,h-42);U.uGlass.value=Math.max(0,Math.min(h-130,ss(40,54,t)*250));U.uCut.value=h+1;U.uHolo.value=720;U.uHoloA.value=.42;W.top.position.y=h;
  const ph=l/20*2+.42,a=(ph%1)*Math.PI*2,se=Math.sin(a);let m=se>.45?M.day:se>.12?mixM(M.gold,M.day,(se-.12)/.33):se>-.12?mixM(M.dusk,M.gold,(se+.12)/.24):se>-.42?mixM(M.night,M.dusk,(se+.42)/.3):M.night;m={...m};const el=se*52;const sd=el>1.2?dir(100+(a/Math.PI)*170,Math.max(el,1.2)):dir(150,48);const k=el>1.2?ss(1.2,7,el):1;if(el<=1.2)m.c=M.night.c.map(v=>v*ss(1.2,-12,el));else m.c=m.c.map(v=>v*k);s.exp=mood(m,sd,t*4)*1.15;U.uGlowD.value.copy(dir(se>0?100+(a/Math.PI)*170:a<4.712?270:100,Math.max(el,.6)));U.uFog.value.set(.00052,.0042,1,0);s.vol=[.00024,.005,0,1100];s.shC=v3(0,h-60,0);s.shSize=260;const n=U.uNight.value;pl(0,[-34,h+26,20],[1,.86,.66],15000*n);pl(1,[34,h+24,-22],[1,.86,.66],15000*n);pl(2,[-70,h-60,40],[1,.80,.58],20000*n);pl(3,[60,h-70,-50],[1,.80,.58],20000*n);W.pt.value.set(46,150,h-60,.5);
  W.cranes.forEach((c,q)=>{c.userData.jib.rotation.y=c.userData.ry+Math.sin(t*.55+q*2.1)*1.1})}
 if(i==4){const k=ss(58.75,63.5,t);s.exp=mood(t<58.75?mixM(M.gold,M.dusk,.15):mixM(M.gold,M.dusk,ss(58.75,64,t)),t<58.75?dir(150,20):dir(258,lerp(10,3.4,k)),t);if(t>=58.75){U.uNight.value*=.72}U.uFog.value.set(.00034,.0036,1,0);s.vol=[.00020,.005,0,1600];U.uCore.value=512;U.uFloor.value=520;U.uSpire.value=t<58.75?0:ease((t-58.9)/3.5);U.uGlass.value=t<58.75?lerp(300,372,(t-55)/3.75):lerp(330,640,ss(58.75,62.2,t));
  U.uLed.value=t>=62.5?.36*(ss(62.5,62.75,t))*(1+1.6*Math.exp(-(t-62.5)*2.6)):0;s.shSize=t<58.75?130:420;s.shC=t<58.75?v3(20,310,10):v3(0,260,0);if(t<58.75){s.dof=[66,190,8];U.uFloor.value=519}W.pt.value.set(60,560,0,.35)}
 if(i==5){s.exp=mood(mixM(M.blue,M.dusk,.18),dir(282,2),t);U.uSunC.value.multiplyScalar(.4);U.uFog.value.set(.00040,.0040,1,0);s.vol=[.00022,.005,0,1600];U.uCore.value=512;U.uFloor.value=520;U.uSpire.value=1;U.uGlass.value=640;U.uLed.value=.62;U.uHolo.value=720;U.uHoloA.value=.07;s.holoFog=2;W.pt.value.set(200,560,0,.16);s.fade=1-ss(84.3,85,t);s.bloom=.10}
 if(i<5){const d=CUTS[i+1]-t;s.fade*=ss(-.02,.12,d)}s.fade*=i==0?ss(-.05,.12,t):ss(-.03,.1,l);
 // tren, dron, kenderaan terbang
 {const n=W.rail.length-1,x=((t*.022+.12)%1)*n,a=W.rail[Math.floor(x)],b=W.rail[Math.min(n,Math.floor(x)+1)];W.train.position.lerpVectors(a,b,x%1);W.train.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)}
 const m4=new T.Matrix4(),qt=new T.Quaternion(),E=new T.Euler();const rr=rng(31);const base=i==3?U.uCore.value:i==2?14:310;
 if(W.drones.visible)for(let k=0;k<40;k++){const a=rr()*6.283+t*(.12+.2*rr())*(k&1?1:-1),r=i==4?48+rr()*40:44+rr()*70,h=base+(i==2?rr()*34:-70+rr()*110),bob=Math.sin(t*1.7+k)*.9;const sc=k<(i==2?12:40)?1.5:0;E.set(.08*(k&1?1:-1),-a,.06);m4.compose(v3(Math.cos(a)*r,h+bob,i==2?-Math.abs(Math.sin(a)*r)-4:Math.sin(a)*r),qt.setFromEuler(E),v3(sc,sc,sc));W.drones.setMatrixAt(k,m4)}W.drones.instanceMatrix.needsUpdate=true;
 if(i==5){for(let k=0;k<170;k++){const L=k%7,R0=[150,215,300,390,520,690,900][L],h0=[250,140,330,205,275,170,360][L]+(rr()-.5)*14,s1=L&1?1:-1,sp=(34+rr()*8)/R0;const a=rr()*6.283+t*sp*s1;const r=R0*(1+.16*Math.sin(a*2+L))+(rr()-.5)*9;const at=q=>{const r2=R0*(1+.16*Math.sin(q*2+L))+(r-R0*(1+.16*Math.sin(a*2+L)));return v3(Math.cos(q)*r2,h0+12*Math.sin(q*3+L),Math.sin(q)*r2)};const p=at(a),p2=at(a+.004*s1);const ry=Math.atan2(p2.x-p.x,p2.z-p.z);E.set(0,ry,-.18*s1,'YXZ');qt.setFromEuler(E);m4.compose(p,qt,v3(1.5,1.5,1.5));W.fly.setMatrixAt(k,m4);m4.compose(p.clone().sub(p2.clone().sub(p).normalize().multiplyScalar(4)),qt,v3(2.4,1,62));W.trail.setMatrixAt(k,m4)}W.fly.instanceMatrix.needsUpdate=W.trail.instanceMatrix.needsUpdate=true}
 return s}
