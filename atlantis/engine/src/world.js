// Scene assembly: city of concentric rings, temple interior, drowned avenue. Metres. South = +z.
import * as THREE from 'three';
import {M,rng,B,n3,fbm,ridged,column,temple,tholos,house,palace,tower,gate,bridge,wallSeg,quaySeg,arcadeSeg,colonSeg,podSeg,tree,cypress,blob,rockGeo,smoothN,person,ship,amphora,crate,jetty,crane,scaffold,brazier,fish,weed,coral} from './geo.js';
const PI=Math.PI,TAU=PI*2,cos=Math.cos,sin=Math.sin,lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const R={isl:208,w1:291,l1:457,w2:624,l2:873,w3:1123,out:1290},H0=5;
export class World{
  constructor(baked){this.t={};this.i=[];this.bk=baked;this.r=rng(4242)}
  tpl(name,fns,dist=[]){if(!this.t[name])this.t[name]={fns:Array.isArray(fns)?fns:[fns],geo:[],dist};return name}
  add(name,x,y,z,yaw=0,o={}){const s=o.s||1,S=Array.isArray(s)?s:[s,s,s];this.i.push({n:name,p:[x,y,z,yaw],s:[...S,o.seed??this.r()],c:[...(o.tint||[1,1,1]),o.t0??1e9],a:o.anim||[0,0,0,0],cx:o.cx??x,cy:o.cy??y,cz:o.cz??z,rad:o.rad||0,far:o.far||1e9,sh:o.sh!==false,cam:o.cam!==false});return this}
  geo(n,l){const t=this.t[n];if(!t.geo[l]){const g=t.fns[l]();t.geo[l]=g.build?g.build():g;if(!t.geo[l].boundingSphere)t.geo[l].computeBoundingSphere()}return t.geo[l]}
  bakedGeo(k,mat){const h=this.bk[k];return()=>{const b=new B();b.use(mat).pt(0,1,0);b.mesh({p:h.p,n:h.n,i:h.i,m:h.m.length?h.m:null},mat);return b}}
  // cull and select LOD against a sampled camera path; returns GPU groups
  compile(views,{cascades=[],lodBias=1,pad=0,asp=16/9}={}){const fr=views.map(v=>{const c=new THREE.PerspectiveCamera(v.fov*1.06,asp,.1,60000);c.position.set(...v.p);if(v.up)c.up.set(...v.up);c.lookAt(...v.l);c.updateMatrixWorld();c.updateProjectionMatrix();return{f:new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)),p:c.position,k:Math.tan(v.fov*PI/360)/.36}});
    const G={};const TR={tr0:1,tr1:1,cy:1};if(this.cut)this.i=this.i.filter(o=>!this.cut(o));const sp=new THREE.Sphere();for(const o of this.i){const g0=this.t[o.n].geo[0]||this.geo(o.n,0);const bs=g0.boundingSphere;const mx=Math.max(...o.s.slice(0,3).map(Math.abs));const rad=o.rad||(bs.radius+bs.center.length())*mx;sp.center.set(o.cx,o.cy,o.cz);sp.radius=rad+pad;let vis=false,dm=1e9;for(const f of fr){const d=Math.max(0,sp.center.distanceTo(f.p)-sp.radius)*f.k;if(d<dm)dm=d;if(!vis&&f.f.intersectsSphere(sp))vis=true}
      let sh=false;if(o.sh)for(const c of cascades){if(Math.hypot(o.cx-c.c[0],o.cy-c.c[1],o.cz-c.c[2])<c.r*1.5+rad){if(rad>c.r*.004){sh=true;break}}}
      if(TR[o.n]&&fr.some(f=>Math.hypot(o.cx-f.p.x,o.cz-f.p.z)<(this.clear||9)))continue;if(!o.cam||dm>o.far)vis=false;if(!vis&&!sh)continue;const t=this.t[o.n];let l=0;while(l<t.fns.length-1&&dm>(t.dist[l]||1e9)*lodBias*(mx<1?mx:1))l++;const ls=vis?l:t.fns.length-1;const key=o.n+'|'+ls+'|'+(vis?1:0)+(sh?1:0);(G[key]=G[key]||{n:o.n,l:ls,vis,sh,a:[]}).a.push(...o.p,...o.s,...o.c,...o.a)}
    return Object.values(G).map(g=>({geo:this.geo(g.n,g.l),inst:new Float32Array(g.a),n:g.a.length/16,shadow:g.sh,cam:g.vis,name:g.n+g.l}))}
}
// ------- terrain helpers -------
function polarMesh(r0,r1,nr,na,yf,mat,{a0=0,a1=TAU,pow=1}={}){return()=>{const b=new B();b.use(mat).pt(0,0,0);const id=[];for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){const r=r0+(r1-r0)*Math.pow(j/nr,pow),a=a0+(a1-a0)*i/na,x=r*cos(a),z=r*sin(a);const e=Math.max(.6,(r1-r0)/nr*.4*(pow>1?.3+j/nr*2:1));const y=yf(x,z,r,a),nx=yf(x-e,z,Math.hypot(x-e,z),a)-yf(x+e,z,Math.hypot(x+e,z),a),nz=yf(x,z-e,Math.hypot(x,z-e),a)-yf(x,z+e,Math.hypot(x,z+e),a);id.push(b.v([x,y,z],(()=>{const l=Math.hypot(nx,2*e,nz);return[nx/l,2*e/l,nz/l]})()))}for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const p=j*(na+1)+i;b.i.push(p,p+na+1,p+na+2,p,p+na+2,p+1)}return b}}
export function gridMesh(x0,z0,x1,z1,nx,nz,yf,mat){return()=>{const b=new B();b.use(mat).pt(0,0,0);const dx=(x1-x0)/nx,dz=(z1-z0)/nz;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+i*dx,z=z0+j*dz;const a=yf(x-dx*.5,z)-yf(x+dx*.5,z),c=yf(x,z-dz*.5)-yf(x,z+dz*.5);const l=Math.hypot(a/dx,1,c/dz);b.v([x,yf(x,z),z],[a/dx/l,1/l,c/dz/l])}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const p=j*(nx+1)+i;b.i.push(p,p+nx+1,p+nx+2,p,p+nx+2,p+1)}return b}}
const angD=(a,b)=>{let d=(a-b)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d};
// height of the wider island: harbour city in the south, mountains to the north
export function island(x,z){const r=Math.hypot(x,z),a=Math.atan2(z,x);const south=sin(a);const wob=fbm(cos(a)*2.3+5,sin(a)*2.3+3,1,5)-.5;const coast=lerp(9500,1405,ss(-.55,.42,south))+wob*lerp(3200,150,ss(-.4,.4,south));const d=coast-r;let y;const n1=fbm(x*.006,z*.006,2,5);
  const cl_=ss(-60,30,d);y=lerp(-34,7+n1*13+ridged(x*.011,z*.011,4,4)*16*ss(60,-10,Math.abs(d-14)*1.4),cl_);if(d<0)y-=Math.min(26,-d*.12)*(1-0);
  const inl=ss(1500,5200,r)*ss(.32,-.45,south);if(d>0){const m=ridged(x*.00023+3,z*.00023+7,1,7);const hills=fbm(x*.0011,z*.0011,3,5);y+=inl*(m*m*1500*ss(3600,9500,r)*ss(0,1500,d)+hills*260)}
  // flatten towards the city
  y=lerp(H0+.2,y,ss(R.out+4,R.out+52,r)*.999);return y}
export function city({t0f=null,people=1,seed=1,harbour=true,dens=1,quakeSink=false}={},bk={}){const w=new World(bk),rr=rng(seed*91+3);const T0=(x,z,k=0)=>t0f?t0f(x,z,k):1e9;const tint=()=>{const a=.66+rr()*.4,b=rr();return[a,a*(.90+b*.1),a*(.80+b*.2)]};
  const cw=.028; // half-angle of the sea canal
  const S=PI/2,inCanal=(a,r,m=0)=>r>R.w3-5&&Math.abs(angD(a,S))<(34+m)/r;
  const land=(n,r0,r1,y,c)=>{w.tpl(n,polarMesh(r0,r1,Math.max(2,Math.round((r1-r0)/24)),320,(x,z)=>y,M.ground,c));w.add(n,0,0,0,0,{rad:r1+10,sh:false})};
  land('l1',R.w1-1,R.l1+1,H0);land('l2',R.w2-1,R.l2+1,H0);land('l3',R.w3-1,R.out+3,H0,{a0:S+.0285,a1:S+TAU-.0285});
  w.tpl('coast',polarMesh(R.out,2100,60,1100,(x,z,r)=>{const y=island(x,z);const a=Math.atan2(z,x);const q=Math.abs(angD(a,S))*r;return q<46?Math.min(y,lerp(-9,y,ss(33,46,q))):y},M.rock,{pow:1.5}));w.add('coast',0,0,0,0,{rad:2200});
  w.tpl('far',polarMesh(2090,14500,190,900,(x,z)=>island(x,z),M.far,{pow:1.6}));w.add('far',0,0,0,0,{rad:15000,sh:false});
  w.tpl('bed',polarMesh(150,R.w3+260,20,120,()=>-9,M.sand));w.add('bed',0,0,0,0,{rad:1500,sh:false});
  // ring edge structures -------------------------------------------------
  const ring=(name,fn,r,L,face,y,o={})=>{w.tpl(name,fn,o.dist||[]);const n=Math.round(TAU*r/L),da=TAU/n;for(let i=0;i<n;i++){const a=i*da;if(o.skip&&o.skip(a,r))continue;const x=r*cos(a),z=r*sin(a);w.add(name,0,y,0,a,{s:[(TAU*r/n)/L*1.004,o.h||1,face],anim:[1,r,(i*3.7)%40,0],cx:x,cz:z,cy:y+8,rad:o.rad||L*1.2+8,far:o.far,t0:T0(x,z,2),tint:[1,1,1]})}};
  const arc=()=>arcadeSeg(12,H0),qu=()=>quaySeg(12,H0);
  ring('arc',arc,R.l1+1.5,12,1,0);ring('arc',arc,R.w2-1.5,12,-1,0);ring('arc',arc,R.l2+1.5,12,1,0);ring('arc',arc,R.w1-1.5,12,-1,0);ring('qu',qu,R.w3-1,12,-1,0,{skip:(a,r)=>inCanal(a,r)});
  const br=[];for(let k=0;k<8;k++)br.push(k*PI/4);const nearB=(a,r,m)=>br.some(b=>Math.abs(angD(a,b))*r<m);
  const wl=(n,h,mat,band)=>w.tpl(n,[()=>wallSeg(16,h,mat,band,0),()=>wallSeg(16,h,mat,band,1)],[420]);
  wl('wO',17,M.ashlar,M.bronze);wl('wT',8,M.ashlar,M.tin);wl('wI',7,M.ashlar,M.orichalc);
  ring('wO',null||w.t.wO.fns,R.out+4,16,1,0,{dist:[420],skip:(a,r)=>inCanal(a,r,6)||nearB(a,r,3)&&Math.abs(angD(a,S))>.1,rad:26});
  ring('wT',w.t.wT.fns,R.l2-5,16,1,H0,{dist:[420],skip:(a,r)=>nearB(a,r,18),rad:20});ring('wI',w.t.wI.fns,R.l1-5,16,1,H0,{dist:[420],skip:(a,r)=>nearB(a,r,18),rad:20});
  w.tpl('tw',[()=>tower({h:25,w:11}),()=>tower({h:25,w:11,lod:1})],[380]);w.tpl('twb',[()=>tower({h:34,w:14}),()=>tower({h:34,w:14,lod:1})],[450]);
  const tw=(n,r,N,y,off=.5,s=1)=>{for(let i=0;i<N;i++){const a=(i+off)/N*TAU;if(nearB(a,r,14)||inCanal(a,r,12))continue;const x=r*cos(a),z=r*sin(a);w.add(n,x,y,z,-a+PI/2,{s,t0:T0(x,z,1)})}};
  tw('twb',R.out+3,40,3,.5);tw('tw',R.l2-5,40,H0,.5,.72);tw('tw',R.l1-5,24,H0,.5,.66);tw('tw',R.w3+8,32,H0,.5,.7);
  for(const s of[-1,1]){w.add('twb',s*52,2,R.out+6,0,{s:1.35,t0:T0(s*52,R.out,1)});w.add('twb',s*47,4,R.w3+14,0,{s:1.0,t0:T0(s*47,R.w3,1)})}
  // sea canal walls
  w.tpl('qs',()=>quaySeg(12,H0));for(let z=R.w3+4;z<R.out+130;z+=12)for(const s of[-1,1])w.add('qs',s*36,0,z,-s*PI/2,{t0:T0(s*36,z,2)});
  // bridges + gates
  w.tpl('b1',()=>bridge(R.w1-R.isl+6,4,13,9));w.tpl('b2',()=>bridge(R.w2-R.l1+6,7,14,9.5));w.tpl('b3',()=>bridge(R.w3-R.l2+6,10,15,10));w.tpl('gt',[()=>gate({w:30,h:21,d:12}),()=>gate({w:30,h:21,d:12,lod:1})],[420]);
  w.tpl('ramp',()=>{const b=new B();b.use(M.ground).pt(0,0,0);b.quad([-7.5,5,0],[-7.5,0,42],[7.5,0,42],[7.5,5,0]);b.use(M.ashlar);b.quad([7.5,-1,42],[7.5,-1,0],[7.5,5.8,0],[7.5,.8,42]);b.quad([-7.5,-1,0],[-7.5,-1,42],[-7.5,.8,42],[-7.5,5.8,0]);return b});
  for(const a of br){const c=cos(a),s=sin(a);const P=(r)=>[r*c,r*s];const mid=(r0,r1)=>P((r0+r1)/2);for(const[n,r0,r1]of[['b1',R.isl,R.w1],['b2',R.l1,R.w2],['b3',R.l2,R.w3]]){if(n==='b3'&&Math.abs(angD(a,S))<.1)continue;const[x,z]=mid(r0,r1);w.add(n,x,0,z,-a,{t0:T0(x,z,2)});for(const[rr_,f]of[[r0,1],[r1,-1]]){if(rr_===R.isl)continue;const[u,v]=P(rr_-f*3);w.add('ramp',u,H0-.2,v,-a+PI/2+(f>0?PI:0),{s:[1,.92,1]});}}
    for(const rg of[R.l1-9,R.w2+9,R.l2-9]){if(rg===R.l2-9&&Math.abs(angD(a,S))<.1)continue;const[x,z]=P(rg);w.add('gt',x,H0+4,z,-a+PI/2,{s:rg===R.l2-9?1.05:.86,t0:T0(x,z,1)})}}
  // housing blocks ---------------------------------------------------------
  const NH=14;for(let k=0;k<NH;k++)w.tpl('h'+k,[()=>house(k,0),()=>house(k,1)],[170]);for(let k=0;k<6;k++)w.tpl('p'+k,[()=>palace(k,0),()=>palace(k,1)],[260]);
  w.tpl('tr0',[()=>tree(0),()=>{const b=new B();b.use(M.veg).pt(0,0,0);blob(b,0,3.4,0,2.3,1.9,2.3,7,5,.4,2);b.use(M.wood).cyl(0,0,0,.25,.2,2,4,false);return b}],[130]);w.tpl('tr1',[()=>tree(1),()=>{const b=new B();b.use(M.veg).pt(0,0,0);blob(b,0,3.1,0,2.6,1.7,2.4,7,5,.5,5);return b}],[130]);w.tpl('cy',cypress);
  w.tpl('te0',[()=>temple({lod:0}),()=>temple({lod:1}),()=>temple({lod:2})],[150,500]);w.tpl('te1',[()=>temple({w:24,d:46,h:13,nx:8,nz:14,roof:M.gold,rich:1}),()=>temple({w:24,d:46,h:13,nx:8,nz:14,roof:M.gold,rich:1,lod:1}),()=>temple({w:24,d:46,h:13,nx:8,nz:14,roof:M.gold,rich:1,lod:2})],[200,600]);w.tpl('th0',[()=>tholos({}),()=>tholos({lod:1}),()=>tholos({lod:2})],[150,500]);w.tpl('th1',[()=>tholos({R:15,h:12,n:20}),()=>tholos({R:15,h:12,n:20,lod:1}),()=>tholos({R:15,h:12,n:20,lod:2})],[200,600]);
  const special=[];const free=(x,z,q)=>special.every(s=>Math.hypot(s[0]-x,s[1]-z)>s[2]+q);
  const mon=(n,r,a,q,y,s=1,f=0)=>{const x=r*cos(a),z=r*sin(a);special.push([x,z,q]);w.add(n,x,y,z,-a+PI/2+f,{s,t0:T0(x,z,1),seed:rr()})};
  for(let i=0;i<8;i++){const a=(i+.5)*PI/4;mon('te0',375,a,24,H0,1);mon('te1',750,a+.13,34,H0,1);mon('th1',745,a-.13,24,H0,1);mon('th0',398,a+.19,16,H0,.95);mon('th0',385,a-.2,16,H0,.9);mon('te0',690,a+.02,26,H0,1.05,PI);mon('te1',1205,a+.05,36,H0,1);mon('th0',1195,a-.08,18,H0,1.15);mon('te0',820,a-.02,24,H0,1)}
  const rows=(r0,r1)=>{for(let r=r0+13.5;r<r1-10;r+=27)for(let q=0;q<2;q++){const rm=r+(q?20:7)-0;}};
  const fill=(r0,r1)=>{for(let c=r0;c+13.5<r1-6;c+=27){const r=c+0;const rc=c; // block centre is at street+13.5 → c
      const r_=c;if(r_<r0+9||r_>r1-9)continue;const n=Math.floor(TAU*r_/14.4);for(let i=0;i<n;i++){const a=(i+rr()*.25)/n*TAU;const sa=Math.abs(((a*24/TAU+.5)%1)-.5)*TAU*r_/24;if(sa<13)continue;if(rr()>.84*dens)continue;const x=r_*cos(a),z=r_*sin(a);if(!free(x,z,8)||inCanal(a,r_,14))continue;const f=rr()<.5?0:PI;if(rr()<.10){if(rr()<.8)w.add('p'+Math.floor(rr()*6),x,H0,z,-a+PI/2+f,{s:.62,t0:T0(x,z),tint:tint()});i++}else w.add('h'+Math.floor(rr()*NH),x,H0,z,-a+PI/2+f+(rr()-.5)*.06,{s:.92+rr()*.16,t0:T0(x,z),tint:tint()})}}};
  fill(R.w1,R.l1);fill(R.w2,R.l2);fill(R.w3,R.out);
  const trees=(r0,r1,n)=>{for(let i=0;i<n;i++){const r=Math.sqrt(lerp(r0*r0,r1*r1,rr())),a=rr()*TAU;const b=(r-(r<R.l1?R.w1:r<R.l2?R.w2:R.w3))/27;const bc=Math.abs(b-Math.round(b))*27;const sa=Math.abs(((a*24/TAU+.5)%1)-.5)*TAU*r/24;if(!(bc>7.2&&bc<9.6)&&sa>8.5&&rr()>.30)continue;if(sa<6.5||bc>9.6)continue;const x=r*cos(a),z=r*sin(a);if(!free(x,z,-3)||inCanal(a,r,3))continue;const k=rr();w.add(k<.25?'cy':(k<.62?'tr0':'tr1'),x,H0-.1,z,rr()*6,{s:.85+rr()*1.05,tint:[.7+rr()*.6,.8+rr()*.4,.7+rr()*.4],far:6000})}};
  trees(R.w1+6,R.l1-10,3400);trees(R.w2+6,R.l2-10,8200);trees(R.w3+8,R.out-8,8000);
  // wild trees on the coast and slopes
  for(let i=0;i<5200;i++){const r=lerp(R.out+26,2600,Math.pow(rr(),1.8)),a=rr()*TAU;const x=r*cos(a),z=r*sin(a);if(inCanal(a,r,20))continue;const y=island(x,z);if(y<8.5)continue;w.add(rr()<.3?'cy':'tr1',x,y-.4,z,rr()*6,{s:.6+rr()*.9,tint:[.7+rr()*.5,.8+rr()*.3,.7],far:3000})}
  // citadel -----------------------------------------------------------------
  const isl=(n,r,y)=>{w.tpl(n,()=>{const b=new B();b.use(M.ground).pt(0,0,0).disc(0,y,0,r,96);return b});w.add(n,0,0,0,0,{rad:r+5,sh:false})};
  isl('d0',R.isl,H0);isl('d1',167,24);isl('d2',131,42);isl('d3',101,62);isl('d4',73,84);
  ring('arc',arc,R.isl+1.5,12,1,0);
  w.tpl('cs',[()=>colonSeg(8,13,0),()=>colonSeg(8,13,1)],[330]);w.tpl('po',()=>podSeg(12,12));
  const pod=(r,y0,y1)=>ring('po',()=>podSeg(12,12),r,12,1,y0,{h:(y1-y0)/12,rad:26});const col=(r,y,h)=>ring('cs',w.t.cs.fns,r,8,1,y,{h:h/13,dist:[330],rad:20});
  pod(165,H0,24);pod(130,24,42);pod(100,42,62);pod(72,62,84);col(118,42,13);col(89,62,14);col(60,84,14.5);col(148,24,11);
  w.tpl('wC',[()=>wallSeg(16,8,M.ashlar,M.orichalc,0),()=>wallSeg(16,8,M.ashlar,M.orichalc,1)],[420]);ring('wC',w.t.wC.fns,R.isl-4,16,1,H0,{dist:[420],skip:(a,r)=>nearB(a,r,10),rad:20});
  w.tpl('roofs',()=>{const b=new B();for(const[r,rI,y]of[[153,130,38.4],[123,100,59.2],[94,72,80.3],[65,40,102.8]]){b.use(M.ground).pt(0,y,0).lathe([[r,0],[rI,.02]],96,0,y,0)}return b});w.add('roofs',0,0,0,0,{rad:170});
  // stairs on the axes
  w.tpl('stair',()=>{const b=new B();b.use(M.marble).pt(0,0,0);const N=24;for(let i=0;i<N;i++)b.box(-9,0,-30+i*30/N*0,9,(i+1)/N,30-i*30/N);for(const s of[-1,1]){b.use(M.ashlar).box(s*9-1.2*(s<0?1:0),0,-30,s*9+1.2*(s>0?1:0),1.06,3);b.use(M.gold)}return b});
  for(let k=0;k<4;k++){const a=k*PI/2;for(const[r,y0,y1]of[[165,H0,24],[130,24,42],[100,42,62],[72,62,84]]){w.add('stair',(r+3)*cos(a),y0,(r+3)*sin(a),-a+PI/2,{s:[k===1?1.1:.7,y1-y0,.95]})}}
  for(let i=0;i<16;i++){const a=(i+.5)/16*TAU;const far=Math.abs(((a/(PI/2)+.5)%1)-.5)*4;mon(i%2?'th0':'te0',182,a,0,H0,i%2?.78:.72);mon('th0',138.5,a,0,24+14.6,i%2?.5:.42);if(i%2)mon('th0',108,a,0,59.3,.52);else mon('te0',109,a,0,59.3,.45);mon('th0',79.5,a,0,80.4,.36)}
  for(const[r,y,n]of[[160,24,110],[126.5,42,90],[97,62,70],[70,84,52],[188,H0,150],[199,H0,130]])for(let i=0;i<n;i++){const a=(i+rr()*.8)/n*TAU;if([0,1,2,3].some(k=>Math.abs(angD(a,k*PI/2))*r<13)||r>180&&nearB(a,r,10))continue;w.add(rr()<.35?'cy':(rr()<.5?'tr0':'tr1'),r*cos(a),y-.1,r*sin(a),rr()*6,{s:(r>180?1:.62)*(.75+rr()*.5),tint:[.7+rr()*.5,.8+rr()*.4,.7],far:4000})}
  // crowning rotunda
  w.tpl('crown',[0,1].map(l=>()=>{const b=new B(),S=l?48:96;const y=102.8;b.use(M.marble).pt(0,y,0).lathe([[44,0],[44,2],[42.5,2],[42.5,4],[41,4]],S,0,y,0,{sharp:true});b.disc(0,y+4,0,41,S);for(let i=0;i<32;i++){const a=(i+.5)/32*TAU;column(b,cos(a)*38,y+4,sin(a)*38,17,1.25,{seg:l?7:14,lod:l,drums:l?1:4})}b.use(M.ashlar).lathe([[31,0],[31,17]],S,0,y+4,0);b.use(M.gold).lathe([[31.1,0],[31.1,1.6]],S,0,y+15,0);const e=y+21;b.use(M.marble).lathe([[34,0],[40,0],[40,1.6]],S,0,e,0,{sharp:true});b.use(M.frieze).lathe([[39.8,0],[39.8,2.1]],S,0,e+1.6,0);b.use(M.gold).lathe([[40,0],[41.6,.4],[41.6,1.1],[33,1.6]],S,0,e+3.7,0,{sharp:true});b.use(M.marble).lathe([[33,0],[33,7],[34.4,7.4],[34.4,8.4],[32,8.8]],S,0,e+5.3,0,{sharp:true});for(let i=0;i<32;i++){const a=(i+.5)/32*TAU;b.use(M.orichalc).cyl(cos(a)*33.1,e+5.6,sin(a)*33.1,.8,.8,6.2,8)}const y3=e+14;b.use(M.gold);const pr=[];for(let k=0;k<=28;k++){const a=k/28*PI/2;pr.push([Math.max(.4,32*cos(a)),31*sin(a)])}b.lathe(pr,S,0,y3,0);for(let i=0;i<24;i++){const a=i/24*TAU;let p=null;for(let k=0;k<=10;k++){const q=k/10*PI/2*.93,n=[32.3*cos(q)*cos(a),y3+31.3*sin(q),32.3*cos(q)*sin(a)];if(p)b.tube(p,n,.42,.38,5);p=n}}b.lathe([[6,0],[5.4,1],[4.4,2],[4.4,6],[5.4,6.4],[4,9],[1.2,11.4],[1.8,13],[.5,14.4],[.12,21]],24,0,y3+30.4,0);return b}),[600]);w.add('crown',0,0,0,0,{rad:140,cy:110,t0:T0(0,0,3)});
  // sculpture
  if(bk.poseidon){w.tpl('po_g',[w.bakedGeo('poseidon',M.gold),w.bakedGeo('poseidonLo',M.gold)],[160]);w.tpl('po_b',[w.bakedGeo('poseidon',M.bronze),w.bakedGeo('poseidonLo',M.bronze)],[120]);w.tpl('tri',trident(M.gold));w.tpl('plinth',()=>{const b=new B();b.use(M.ashlar).pt(0,0,0).taper(0,0,0,1.4,.9,1.4,.9);b.use(M.gold).cbox(0,.78,0,1.32,.08,1.32,true);return b});
    for(const s of[-1,1]){w.add('plinth',s*31,H0,R.out+138,0,{s:[11,15,11]});w.add('po_g',s*31,H0+13.5,R.out+138,0,{s:[-s*15,15,15],t0:1e9});w.add('tri',s*31+s*-.47*-15*1,H0+13.5,R.out+140,0,{s:15})}
    for(let k=0;k<8;k++){const a=(k+.5)*PI/4+.32,r=R.l1-26;}}
  // harbour life --------------------------------------------------------------
  w.tpl('sh0',[()=>ship(0),()=>ship(0,1)],[260]);w.tpl('sh1',[()=>ship(1),()=>ship(1,1)],[260]);w.tpl('sh2',[()=>ship(2),()=>ship(2,1)],[260]);w.tpl('am',amphora);w.tpl('cr',crate);w.tpl('je',()=>jetty(36));w.tpl('cn',crane);w.tpl('sc',()=>scaffold(22,16,3));for(let k=0;k<5;k++)w.tpl('pe'+k,[w.bakedGeo('hu'+k,M.robe),w.bakedGeo('hl'+k,M.robe),()=>person(k)],[24,95]);
  if(harbour){for(let i=0;i<48;i++){const a=(i+.5)/48*TAU;if(nearB(a,R.w3,34))continue;const r=R.w3-1.5;const x=r*cos(a),z=r*sin(a);w.add('je',x,1.6,z,-a-PI/2,{t0:T0(x,z,2)});for(const s of[-1,1])if(rr()<.75){const rq=r-22,b=a+s*6.6/rq;const X=rq*cos(b),Z=rq*sin(b);w.add('sh'+(rr()<.6?1:0),X,.1,Z,-b+(rr()<.5?0:PI),{s:.85+rr()*.2,anim:[6,0,.02,0]})}}
    const sail=(r,n,sp,s0=.8)=>{for(let i=0;i<n;i++){const a=(i+rr()*.7)/n*TAU,d=i%2?1:-1;const q=r+d*14;w.add('sh'+[0,0,2,1][i%4],0,0,0,a,{s:s0+rr()*.3,anim:[2,q,d*sp/q,1],cx:q*cos(a),cz:q*sin(a),rad:75,seed:rr()})}};sail(998,34,3.2);sail(540,20,2.4,.7);sail(249,8,1.4,.5);
    for(let i=0;i<26;i++){const z=R.out+180+i*95+rr()*60,x=(rr()-.5)*(140+i*46);w.add('sh'+[0,2,0][i%3],x,0,z,i%3?PI/2:-PI/2,{s:.95+rr()*.3,anim:[3,3,.03,0],rad:50})}}
  // crowds: walkers on the ring streets, idlers on quays and bridges
  const np=Math.round(8200*people);const lanes=[];for(let r=R.w1+13.5;r<R.l1-6;r+=27)lanes.push(r);for(let r=R.w2+13.5;r<R.l2-6;r+=27)lanes.push(r);for(let r=R.w3+13.5;r<R.out-8;r+=27)lanes.push(r);lanes.push(R.w1+4,R.l1-10,R.w2+5,R.w2+7,R.l2-10,R.w3+4,R.w3+6,R.w3+5);
  for(let i=0;i<np;i++){const r=lanes[Math.floor(rr()*lanes.length)]+(rr()-.5)*5.5,a=rr()*TAU,k=Math.floor(rr()*5);if(inCanal(a,r,3))continue;const wk=rr()<.7;const x=r*cos(a),z=r*sin(a);w.add('pe'+k,0,H0,0,a,{s:.94+rr()*.14,anim:[2,r,wk?(rr()<.5?-1:1)*(1+rr()*.5)/r:1e-9*(rr()<.5?1:-1),0],cx:x,cz:z,cy:H0+1,rad:9,far:750,seed:rr(),tint:[1,1,1]})}
  for(const a of br)for(const[r0,r1]of[[R.isl,R.w1],[R.l1,R.w2],[R.l2,R.w3]])for(let i=0;i<34*people;i++){const r=lerp(r0,r1,rr()),o=(rr()-.5)*10;const x=r*cos(a)-o*sin(a),z=r*sin(a)+o*cos(a);w.add('pe'+Math.floor(rr()*5),x,9.6,z,rr()*TAU,{s:.95+rr()*.12,far:750})}
  w.trees=trees;w.rr=rr;return w}
export function trident(m){return()=>{const b=new B();b.use(m).pt(0,1,0);b.tube([-.47,-.02,.13],[-.47,2.45,.13],.018,.018,10);b.tube([-.68,2.42,.13],[-.26,2.42,.13],.02,.02,8);for(const x of[-.68,-.47,-.26]){b.tube([x,2.42,.13],[x,2.78,.13],.02,.014,8);b.tube([x,2.76,.13],[x,2.95,.13],.045,.001,8)}b.lathe([[.02,0],[.045,.03],[.02,.06]],10,-.47,2.33,.13);return b}}
// ---------------------------------------------------------------- temple interior
export function interior(bk){const w=new World(bk),rr=rng(77);const L=96,W=40,Hh=26; // hall runs -z from the doors at z=0
  w.tpl('shell',()=>{const b=new B();b.use(M.floor).pt(0,0,0).quad([-W/2,0,30],[W/2,0,30],[W/2,0,-L],[-W/2,0,-L]);b.use(M.ashlar);b.quad([-W/2,0,2],[-W/2,0,-L],[-W/2,Hh,-L],[-W/2,Hh,2]);b.quad([W/2,0,-L],[W/2,0,2],[W/2,Hh,2],[W/2,Hh,-L]);b.quad([-W/2,0,-L],[W/2,0,-L],[W/2,Hh,-L],[-W/2,Hh,-L]);
    // coffered ceiling with oculus slot over the statue
    b.use(M.ceiling);const ox=5,z0=-L+14,z1=-L+24;b.quad([-W/2,Hh,2],[W/2,Hh,2],[W/2,Hh,z1],[-W/2,Hh,z1],[0,-1,0]);b.quad([-W/2,Hh,z0],[W/2,Hh,z0],[W/2,Hh,-L],[-W/2,Hh,-L],[0,-1,0]);b.quad([-W/2,Hh,z1],[-ox,Hh,z1],[-ox,Hh,z0],[-W/2,Hh,z0],[0,-1,0]);b.quad([ox,Hh,z1],[W/2,Hh,z1],[W/2,Hh,z0],[ox,Hh,z0],[0,-1,0]);
    b.use(M.gold);for(const[x0,x1,a,c]of[[-ox-.7,-ox,z0-.7,z1+.7],[ox,ox+.7,z0-.7,z1+.7]])b.box(x0,Hh-.5,a,x1,Hh+1.5,c,true);b.box(-ox,Hh-.5,z0-.7,ox,Hh+1.5,z0,true);b.box(-ox,Hh-.5,z1,ox,Hh+1.5,z1+.7,true);
    // side friezes, orichalcum dado
    for(const s of[-1,1]){b.use(M.orichalc).box(s*(W/2)-.25,0,-L,s*(W/2)+.25,3.2,2);b.use(M.relief).box(s*(W/2)-.2,14,-L,s*(W/2)+.2,17.4,2);b.use(M.gold).box(s*(W/2)-.4,13.6,-L,s*(W/2)+.4,14,2,true);b.box(s*(W/2)-.4,17.4,-L,s*(W/2)+.4,17.8,2,true)}
    b.use(M.relief).box(-W/2,10,-L,W/2,20,-L+.3);b.use(M.gold).box(-W/2,9.5,-L,W/2,10,-L+.6,true);b.box(-W/2,20,-L,W/2,20.5,-L+.6,true);
    // door wall with opening 11 x 18
    b.use(M.marble).box(-W/2,0,0,-5.6,Hh+6,2.4);b.box(5.6,0,0,W/2,Hh+6,2.4);b.box(-5.6,18.2,0,5.6,Hh+6,2.4,true);b.use(M.gold).box(-6.4,0,2.2,-5.6,19,2.9);b.box(5.6,0,2.2,6.4,19,2.9);b.box(-6.4,18.2,2.2,6.4,19.2,2.9,true);b.box(-6.4,0,-.3,-5.6,19,.1);b.box(5.6,0,-.3,6.4,19,.1);b.box(-6.4,18.2,-.3,6.4,19.2,.1,true);
    b.use(M.inscr);b.use(M.frieze).box(-9,19.6,2.3,9,22.8,2.8,true);b.use(M.marble).ped(0,24,2.8,24,5.5,1);b.use(M.gold).box(-13,23.4,2.3,13,24,3.6,true);
    // porch: floor steps, roof slab
    b.use(M.ashlar).box(-W/2,Hh+2,2,W/2,Hh+6,22,true);b.use(M.ashlar).box(-W/2-30,0,1,-W/2,Hh+6,3);b.box(W/2,0,1,W/2+30,Hh+6,3);return b});w.add('shell',0,0,0);
  w.tpl('col',()=>{const b=new B();column(b,0,0,0,22,1.25,{seg:40,drums:5});return b});for(let i=0;i<9;i++)for(const s of[-1,1]){w.add('col',s*10.6,0,-7-i*9.4,0);}for(const x of[-15,-9,9,15])w.add('col',x,0,17,0,{s:[1.1,1.24,1.1]});
  w.tpl('arch',()=>{const b=new B();for(const s of[-1,1]){b.use(M.marble).pt(0,0,0).box(s*10.6-1.5,22,-L,s*10.6+1.5,23.4,0,true);b.use(M.frieze).box(s*10.6-1.4,23.4,-L,s*10.6+1.4,25,0);b.use(M.gold).box(s*10.6-1.7,25,-L,s*10.6+1.7,26,0,true)}return b});w.add('arch',0,0,0);
  w.tpl('doorL',()=>{const b=new B();b.use(M.door).pt(0,0,0).box(0,0,-.35,5.55,18.1,.35);b.use(M.gold);for(let y=1.2;y<18;y+=2.4)for(let x=.5;x<5.3;x+=2.4)for(const z of[.36,-.36])b.at(x,y,z,0,1,z>0?PI/2:-PI/2,0).lathe([[.17,0],[.14,.1],[.02,.16]],10).id();for(const z of[.55,-.55]){b.at(4.6,8,z,0,1,PI/2,0).lathe([[.62,-.1],[.75,0],[.62,.1],[.5,0],[.62,-.1]],20).id()}return b});
  w.add('doorL',-5.55,0,1.2,0,{anim:[8,1,0,0]});w.add('doorL',5.55,0,1.2,0,{s:[-1,1,1],anim:[8,-1,0,0]});
  w.tpl('pos',w.bakedGeo('poseidon',M.gold));w.tpl('tri',trident(M.orichalc));w.tpl('horse',w.bakedGeo('horse',M.gold));w.tpl('dol',w.bakedGeo('dolphin',M.bronze));const pz=-L+17;
  w.tpl('base',()=>{const b=new B();b.use(M.lapis).pt(0,0,0).cbox(0,0,0,19,1.1,14);b.use(M.marble).cbox(0,1.1,0,17,1.1,12);b.use(M.orichalc).taper(0,2.2,-1,10,3.2,8,.9);b.use(M.gold).cbox(0,5.4,-1,9.6,.5,7.8,true);return b});w.add('base',0,0,pz);w.add('pos',0,5.9,pz-1,0,{s:8.6});w.add('tri',0,5.9,pz-1,0,{s:8.6});for(const s of[-1,1]){w.add('horse',s*6.2,2.2,pz+2.4,s*.35,{s:2.3});w.add('horse',s*3.2,2.2,pz+4,s*.12,{s:2.1})}
  // law pillar + king statues
  w.tpl('pil',()=>{const b=new B();b.use(M.marble).pt(0,0,0).lathe([[2,0],[2,.5],[1.6,.5],[1.6,1]],8,0,0,0,{sharp:true});b.use(M.inscr).lathe([[1.0,0],[.94,7.4]],64,0,1,0);b.use(M.gold).lathe([[1.02,0],[1.2,.15],[1.05,.35],[1.35,.8],[1.4,1.0],[.2,1.02]],48,0,8.4,0);b.lathe([[.6,0],[.75,.5],[.5,1.1],[.05,1.5]],24,0,9.4,0);return b});w.add('pil',-4.4,0,-50,0);
  w.tpl('king',w.bakedGeo('poseidonLo',M.marble));w.tpl('plk',()=>{const b=new B();b.use(M.ashlar).pt(0,0,0).cbox(0,0,0,2.6,1.8,2.6);b.use(M.gold).cbox(0,1.8,0,2.8,.2,2.8,true);return b});for(let i=0;i<8;i++)for(const s of[-1,1]){const z=-11.7-i*9.4;w.add('plk',s*16.6,0,z);w.add('king',s*16.6,2,z,-s*PI/2,{s:3.3})}
  w.tpl('bra',brazier);w.br=[];for(const z of[-16,-35,-54,-70])for(const s of[-1,1]){w.add('bra',s*7.4,0,z,0,{s:1.25});w.br.push([s*7.4,3.7,z])}for(const s of[-1,1]){w.add('bra',s*7.6,0,8,0,{s:1.3});w.br.push([s*7.6,3.9,8])}
  for(let k=0;k<5;k++)w.tpl('pe'+k,[w.bakedGeo('hu'+k,M.robe),w.bakedGeo('hl'+k,M.robe),()=>person(k)],[24,95]);for(const[x,z,y]of[[-1.2,-66,PI],[.8,-65,PI],[2.2,-67,PI],[-6,-49,1.2],[-2.2,-47.5,-2.6],[5.4,-30,2],[1.6,-22,PI]])w.add('pe'+(Math.floor(rr()*5)),x,0,z,y);
  w.rr=rr;return w}
// ---------------------------------------------------------------- drowned avenue
export function ruins(bk,{divers=false}={}){const w=new World(bk),r=rng(313);const G=(x,z)=>{const av=ss(9,26,Math.abs(x));return fbm(x*.03,z*.03,1,4)*3.2*av+fbm(x*.17,z*.17,5,3)*.4-.95-av*.6+ss(70,150,Math.abs(x))*fbm(x*.012,z*.012,9,5)*46+ss(-190,-270,z)*0};w.G=G;
  w.tpl('sand',gridMesh(-190,-330,190,70,300,300,G,M.sand));w.add('sand',0,0,0,0,{rad:420});
  const broken=(k,o)=>()=>{const b=new B(),q=rng(k*17+3);const W=o.w,D=o.d,H=o.h,rad=H*.07,st=2.6;for(let s=0;s<4;s++){b.use(M.ashlar).pt(0,0,0).cbox(0,s*st/4-1,0,W+5-s*1.5,st/4+1*(s==0),D+5-s*1.5)}b.use(M.ashlar).box(-W/2-.5,-3,-D/2-.5,W/2+.5,st,D/2+.5);
    const nx=o.nx,nz=o.nz;const px=i=>-W/2+1.4+i*(W-2.8)/(nx-1),pz=j=>-D/2+1.4+j*(D-2.8)/(nz-1);const up={};for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){if(!(i===0||j===0||i===nx-1||j===nz-1))continue;const v=n3(i*.8+k*3,j*.5+k,2);const wh=v>.36||(j===nz-1&&v>.25);up[i+','+j]=wh;if(wh)column(b,px(i),st,pz(j),H,rad,{seg:20,drums:5});else if(q()<.85)column(b,px(i),st,pz(j),H,rad,{seg:20,drums:5,broken:.15+q()*.6})}
    const beam=(x0,z0,x1,z1)=>{const cx=(x0+x1)/2,cz=(z0+z1)/2;b.pt(cx,st+H,cz);const sx=Math.abs(x1-x0)/2+rad*1.1,sz=Math.abs(z1-z0)/2+rad*1.1;b.use(M.marble).box(cx-sx,st+H,cz-sz,cx+sx,st+H+H*.085,cz+sz,true);if(q()<.75)b.use(M.frieze).box(cx-sx,st+H*1.085,cz-sz,cx+sx,st+H*1.18,cz+sz);};
    for(let j=0;j<nz-1;j++)for(const i of[0,nx-1])if(up[i+','+j]&&up[i+','+(j+1)])beam(px(i),pz(j),px(i),pz(j+1));for(let i=0;i<nx-1;i++)for(const j of[0,nz-1])if(up[i+','+j]&&up[(i+1)+','+j])beam(px(i),pz(j),px(i+1),pz(j));
    // cella walls crumbling
    for(const s of[-1,1])for(let y=0;y<Math.floor(H/1.05);y++)for(let j=0;j<30;j++){const top=H*(.12+.8*n3(j*.17+k*5,s,4)+.14*n3(j*.9,k,2));if(y*1.05>top)continue;const o=(y%2)*.5,z0=-D*.34+(j+o)*D*.0227,e=(q()-.5)*.12;b.use(M.ashlar).box(s*W*.27-.5+e,st+y*1.05,z0,s*W*.27+.5+e,st+(y+1)*1.05,z0+D*.0227)}
    if(o.ped){const e=st+H*1.18;b.use(M.marble).box(-W/2-.4,e,D/2-2.6,W/2+.4,e+.7,D/2+.4,true);b.use(M.relief).ped(0,e+.7,D/2-.2,W*.97,W*.2,1);b.use(M.ashlar).ped(0,e+.7,D/2-2,W*.97,W*.2,-1);const Lh=Math.hypot(W/2,W*.2);for(const s of[-1,1]){b.use(M.marble);b.at(s*W*.25,e+.7+W*.1,D/2-1.1,0,1,0,-s*Math.atan2(W*.2,W/2)).cbox(0,0,0,Lh,.7,2.8,true).id()}}
    return b};
  w.tpl('r0',broken(1,{w:24,d:40,h:14,nx:6,nz:9,ped:1}));w.tpl('r1',broken(2,{w:20,d:34,h:12,nx:6,nz:8,ped:0}));w.tpl('r2',broken(5,{w:28,d:44,h:17,nx:8,nz:11,ped:1}));w.tpl('r3',broken(9,{w:18,d:30,h:11,nx:5,nz:8,ped:0}));
  const site=[[-31,-22,'r1',PI/2-.04],[31,-30,'r0',-PI/2+.05],[-34,-72,'r0',PI/2+.03],[34,-84,'r2',-PI/2],[-34,-124,'r2',PI/2],[33,-138,'r1',-PI/2-.06],[-32,-176,'r3',PI/2],[34,-188,'r0',-PI/2],[-78,-50,'r3',.4],[80,-64,'r1',-.3],[-84,-128,'r1',.2],[86,-140,'r3',.5]];
  for(const[x,z,n,y]of site)w.add(n,x,G(x,z)*.3-.4+1,z,y,{});
  w.tpl('dome',()=>{const b=new B();const y=0;b.use(M.ashlar).pt(0,0,0);for(let k=0;k<5;k++)b.lathe([[34-k*2,0],[34-k*2,1.5],[32-k*2,1.5]],64,0,y+k*1.5-1.5,0,{sharp:true});b.disc(0,6,0,26,64);for(let i=0;i<20;i++){const a=(i+.5)/20*TAU;const v=n3(i*.7,3,1);column(b,cos(a)*22,6,sin(a)*22,18,1.35,{seg:18,drums:5,broken:v>.42?0:.3+v})}b.use(M.marble).lathe([[20,0],[24,0],[24,1.6],[23.4,1.8],[23.4,3.6],[24.6,4],[24.6,4.8],[19,5]],64,0,24,0,{sharp:true,a0:.9,a1:TAU-.5});b.use(M.ashlar).lathe([[15,0],[15,18]],48,0,6,0,{a0:2.4,a1:TAU+.4});b.use(M.gold);const pr=[];for(let k=0;k<=14;k++){const a=k/14*PI/2;pr.push([Math.max(.3,19*cos(a)),19*sin(a)])}b.lathe(pr,56,0,29,0,{a0:1.9,a1:TAU+.7});b.use(M.marble);return b});w.add('dome',0,.4,-262,0,{s:1.35});
  // paved avenue
  w.tpl('slab',()=>{const b=new B();b.use(M.ashlar).pt(0,0,0).cbox(0,-.5,0,2.2,.62,1.5);return b});for(let z=30;z>-228;z-=1.62)for(let i=-4;i<4;i++){if(r()<.2)continue;const x=(i+.5+(Math.round(z/1.62)%2)*.25)*2.28;w.add('slab',x,-.55+r()*.12,z,(r()-.5)*.05,{far:130})}
  // rubble: drums, blocks, capitals
  w.tpl('drum',()=>{const b=new B();b.use(M.column).pt(0,0,0);b.at(0,0,0,0,1,PI/2,0).cyl(0,-1.2,0,.95,.9,2.4,22).disc(0,-1.2,0,.95,22,-1).id();return b});w.tpl('blk',()=>{const b=new B();b.use(M.ashlar).pt(0,0,0).cbox(0,-.6,0,2.4,1.2,1.4,true);return b});for(let k=0;k<4;k++)w.tpl('rk'+k,()=>rockGeo(k));w.tpl('fcol',()=>{const b=new B();b.use(M.column).pt(0,0,0);b.at(0,0,0,0,1,0,-PI/2);let y=0;for(let k=0;k<5;k++){b.cyl(k*.05,y,(k%2)*.12,.95-.03*k,.92-.03*k,2.5,22).disc(k*.05,y,(k%2)*.12,.95-.03*k,22,-1);y+=2.62+k*.12}b.use(M.marble).cbox(0,y+.4,0,2.8,.5,2.8,true);b.id();return b});
  for(let i=0;i<560;i++){const s=r()<.5?-1:1,x=s*(9+Math.pow(r(),1.4)*70),z=26-r()*250;const k=r();const n=k<.18?'drum':(k<.6?'blk':'rk'+Math.floor(r()*4));const sc=n[0]==='r'?.4+r()*1.3:.6+r()*.7;w.add(n,x,G(x,z)+.25*sc,z,r()*TAU,{s:n==='blk'?[sc,sc*(.7+r()*.5),sc]:sc,far:150})}
  for(const[x,z,y]of[[5.5,-13,.5],[-7,-44,2.7],[9.5,-57,.2],[-8,-94,-.4],[7,-109,2.2]])w.add('fcol',x,.55,z,y,{s:.95});
  // statues lining the way
  w.tpl('st',[w.bakedGeo('poseidon',M.marble),w.bakedGeo('poseidonLo',M.marble)],[45]);w.tpl('stt',trident(M.bronze));w.tpl('pl',()=>{const b=new B();b.use(M.ashlar).pt(0,0,0).cbox(0,-1,0,3.2,3.4,3.2);b.use(M.marble).cbox(0,2.4,0,3.6,.5,3.6,true);return b});w.tpl('ho',w.bakedGeo('horse',M.marble));
  for(const[x,z,y,t]of[[-13,-34,PI/2-.4,0],[13,-50,-PI/2+.3,.05],[-13,-98,PI/2-.2,-.04],[13,-114,-PI/2,.06]]){w.add('pl',x,0,z,y);w.add('st',x,2.85,z,y,{s:4.4});if(t===0)w.add('stt',x,2.85,z,y,{s:4.4})}
  // colossal fallen head-and-torso half buried
  w.tpl('fallen',()=>{const h=bk.poseidon;const b=new B();b.use(M.marble).pt(0,0,0);b.at(0,0,0,0,1,-1.25,.35);b.mesh({p:h.p,n:h.n,i:h.i,m:null},M.marble);b.id();return b});w.add('fallen',-6.5,-.6,-64,1.0,{s:6.2});
  // life
  w.tpl('wd',weed);for(let k=0;k<6;k++)w.tpl('co'+k,()=>coral(k));for(let i=0;i<900;i++){const x=(r()-.5)*70,z=24-r()*150;if(Math.abs(x)<7&&r()<.8)continue;const y=G(x,z);if(r()<.62)w.add('wd',x,y,z,r()*6,{s:.5+r()*1.1,anim:[7,0,0,0],far:75,tint:[.7+r()*.6,.8+r()*.5,.7+r()*.3]});else w.add('co'+Math.floor(r()*6),x,y,z,r()*6,{s:.5+r()*.9,far:85})}
  w.tpl('fi',fish);const school=(cx,cy,cz,n,R0,sz,sp)=>{for(let i=0;i<n;i++){const s=sz*(.8+r()*.5);w.add('fi',cx+(r()-.5)*5,cy+(r()-.5)*3.5,cz+(r()-.5)*5,0,{s,anim:[4,R0*(.75+r()*.5),sp*(.85+r()*.3),.5],rad:R0*1.6+4,seed:.3+r()*.045,tint:[1,1,1]})}};
  school(5,9,-40,170,9,.42,1.7);school(-9,13,-70,240,13,.4,2);school(4,10.5,-46,60,8,.34,1.3);school(12,17,-100,200,16,.45,2.2);school(-14,6,-16,26,6,.6,1.2);
  w.rr=r;return w}
