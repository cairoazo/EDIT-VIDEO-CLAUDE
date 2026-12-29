// Geometri Merdeka 118. Ukuran daripada lukisan keratan/pelan (docs/references.md). Utara = -z, timur = +x.
import * as T from 'three';
import {v3,mat,B,inst,lerp,rng,U} from './lib.js';
export const H={belt:[165,319,481],roof:518,tip:678.9};
const LV=[0,82,165,242,319,400,481];
const EN=[0,.5,1,.5,0,.5,1], ES=[1,.5,0,.5,1,.5,0];       // sayap utara/selatan bergilir pada setiap nod
const seamN=[1,.5,0,.5,1,.5,0], seamS=[0,.5,1,.5,0,.5,1]; // 0 = puncak di tengah, 1 = di kedua-dua hujung
const PS=[0,7,0,7,0,8,14];                                  // lekukan fasad selatan antara nod
function P(kind,sx,i,u){ // u 0..1 dari tepi U/S ke sayap
  const e=(kind?ES:EN)[i];let a,b;
  if(!kind){a=[8,-39];b=[lerp(25,33.5,e),lerp(-7,8.5,e)]}
  else{const p=PS[i];a=[8+p*.5,39-p];b=[lerp(25,33.5,e)-p*.12,lerp(8,-7.5,e)]}
  const x=lerp(a[0],b[0],u),z=lerp(a[1],b[1],u);return[x*sx,z]}
export function sheets(){ // helaian fasad: segi tiga + garisan lipatan
  const tris=[],lines=[];
  for(const kind of[0,1])for(const sx of[1,-1]){
    const nn=v3(.875*sx,0,kind?.485:-.485);const grid=LV.map((h,i)=>{const s=(kind?seamS:seamN)[i];const bump=lerp(6.5,0,s);
      return[0,.5-.5*s,.5+.5*s,1].map((u,c)=>{const[x,z]=P(kind,sx,i,u);const p=v3(x,h,z);if(c==1||c==2)p.addScaledVector(nn,bump);return p})});
    if(!kind){const g=[0,.5,.5,1].map((u)=>{const[x,z]=P(0,sx,6,u);return v3(x*(1-.02*(1-u)),lerp(537,493,u),z)});grid.push(g)}
    else grid.push([0,.5,.5,1].map(u=>{const[x,z]=P(1,sx,6,u);return v3(x,495,z)}));
    const push=(a,b,c)=>{const n=b.clone().sub(a).cross(c.clone().sub(a));if(n.length()<1e-3)return;n.normalize();if(n.dot(nn)<0){[b,c]=[c,b];n.negate()}tris.push({p:[a,b,c],n,kind,sx})};
    for(let i=0;i<grid.length-1;i++)for(let c=0;c<3;c++){const a=grid[i][c],b=grid[i][c+1],d=grid[i+1][c],e=grid[i+1][c+1];push(a,b,e);push(a,e,d)}
    for(let i=0;i<grid.length-1;i++)for(let c=0;c<4;c++){if(i==6&&(c==1||c==2))continue;lines.push([grid[i][c],grid[i+1][c],nn,c==0||c==3])}
    for(const i of[2,4,6,7])for(let c=0;c<3;c++)if(grid[i][c].distanceTo(grid[i][c+1])>.1)lines.push([grid[i][c],grid[i][c+1],nn,i==7])}
  return{tris,lines}}
const du=(t)=>[-.485*t.sx*(t.kind?1:-1),.875]; // arah mendatar helaian (x,z)
function triGeo(tris){const p=[],n=[],uv=[];for(const t of tris){const d=du(t);for(const q of t.p){p.push(q.x,q.y,q.z);n.push(t.n.x,t.n.y,t.n.z);uv.push(q.x*d[0]+q.z*d[1]+(t.kind*2+(t.sx>0?1:0))*400,q.y)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g}
export function loft(rings){const p=[],n=[],uv=[];const tri=(a,b,c,ua,ub,uc)=>{const m=b.clone().sub(a).cross(c.clone().sub(a)).normalize();for(const[q,u]of[[a,ua],[b,ub],[c,uc]]){p.push(q.x,q.y,q.z);n.push(m.x,m.y,m.z);uv.push(u,q.y)}};
  for(let i=0;i<rings.length-1;i++){const A=rings[i],C=rings[i+1],N=A.length;let u=0;for(let k=0;k<N;k++){const j=(k+1)%N,L=Math.max(A[k].distanceTo(A[j]),C[k].distanceTo(C[j]));tri(A[k],C[k],C[j],u,u,u+L);tri(A[k],C[j],A[j],u,u+L,u+L);u+=L}}
  const R=rings[rings.length-1];for(let k=1;k<R.length-1;k++)tri(R[0],R[k+1],R[k],0,0,0);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g}
const body=(h,i,ins=1.5)=>{const p=PS[i]||0,S=[[8,-39+ins],[25-ins,-7],[25-ins,8],[8+p*.5-ins*.3,39-p-ins]];return[...S,...S.slice().reverse().map(([x,z])=>[-x,z])].map(([x,z])=>v3(x,h,z))};
const PANEL=`
float pcol(){return floor(vUv.x/1.5);}float prow(){return floor(vUv.y/4.39);}
float prand(){return h21(vec2(pcol(),prow()));}
float pdone(float row,float r){return (uGlass-(row*4.39+r*34.))/26.;}
`;
const GLASS=`
 float fx=vUv.x/1.5,fy=vUv.y/4.39;float r=prand();
 float mv=gl(fx,.055),mh=gl(fy,.03),sp=gl(fy-.27,.018);
 bool belt=false;float lou=0.;for(int i=0;i<3;i++){float hb=i==0?165.:i==1?319.:481.;float d=vUv.y-hb;if(d<-1.&&d>-6.5)lou=1.;}
 float r2=h21(vec2(pcol()+7.,prow()*3.));vec3 t=normalize(cross(vec3(0,1,0),s.n));float fa=1.-smoothstep(.25,1.2,fwidth(fx));
 s.n=normalize(s.n+(t*(r-.5)*.012+vec3(0,1,0)*(r2-.5)*.012)*mix(.45,1.,fa));
 s.alb=mix(vec3(.02,.075,.12),vec3(.035,.10,.155),r2);s.ro=.04+.05*r*fa;s.f0=.42;s.me=.62;s.alb=mix(vec3(.26,.50,.80),vec3(.34,.59,.88),r2);
 float dirt=fbm3(vec2(vUv.x*.6,vUv.y*.07));s.ro+=dirt*.05;s.alb+=dirt*.012;
 vec2 room=vec2(floor(fx/2.),prow());float fl=h21(vec2(prow(),floor(vUv.x/400.)+2.));float lit=step(h21(room+3.3),.10+.34*fl*fl)*step(.24,fract(fy))*(.15+1.1*pow(h21(room*1.7),2.));lit=mix(lit,.10+.10*fl,smoothstep(.5,1.3,fwidth(fy)*2.));
 vec3 lc=mix(vec3(1.,.62,.3),vec3(.75,.88,1.),step(.62,h21(room+9.)));
 s.em+=lc*lit*uNight*.42*(1.-mv)*mix(.55,1.,vn(vec2(fx*3.,fy*7.)));
 float m=max(max(mv,mh),sp*.6);s.alb=mix(s.alb,vec3(.42,.46,.5),m*.85);s.ro=mix(s.ro,.34,m);s.me=mix(s.me,.8,m);
 if(lou>0.){float b=gl(vUv.x/.75,.55);s.alb=mix(s.alb,vec3(.012),b);s.ro=mix(s.ro,.7,b);s.f0=mix(s.f0,.03,b);s.me*=1.-b;s.em*=1.-b;}
`;
export function buildTower(){
  const G=new T.Group(),R={group:G};const{tris,lines}=sheets();const sg=triGeo(tris);
  // kaca luar
  const edge=`float dn=pdone(prow(),prand());if(dn<1.)discard;`;
  const glass=mat({side:T.DoubleSide,vert:'',clip:edge,surf:GLASS+`
   float g=smoothstep(1.9,1.,dn);s.em+=vec3(.1,.85,1.)*g*(max(mv,mh)*2.5+.12);
   if(!gl_FrontFacing){s.alb=vec3(.03);s.f0=.04;s.me=0.;s.ro=.6;s.em*=.3;}`,extra:{}});
  patch(glass,PANEL);const gm=new T.Mesh(sg,glass);G.add(gm);R.glass=gm;
  // badan dalam (kaca gelap di celah)
  const br=LV.map((h,i)=>body(h,i));br.push(body(505,6),body(518,6).map(p=>v3(p.x,518,p.z)));
  const bodyM=mat({clip:`if(vUv.y>uGlass-61.)discard;`,surf:GLASS+`s.alb*=.6;s.em*=.45;if(vP.y>517.9&&vN.y>.5){vec2 q=vP.xz/2.2;s.alb=mix(vec3(.02,.03,.05),vec3(.4),max(gl(q.x,.06),gl(q.y,.06)));s.ro=.3;s.em=vec3(0);}`});patch(bodyM,PANEL);
  G.add(new T.Mesh(loft(br),bodyM));
  // rusuk logam, juga jalur LED
  const rb=new B(),hb=new B();for(const[a,b,n,e]of lines){const o=n.clone().multiplyScalar(.15);rb.bar(a.clone().add(o),b.clone().add(o),e?.6:.4,e?[1,1,1]:[.6,.6,.6]);hb.bar(a,b,e?1.1:.6,e?[1,1,1]:[.45,.45,.45])}
  for(const sx of[1,-1])for(const u of[0,1]){const z=u?39:-39;}
  const rib=mat({col:true,clip:`if(vP.y>uGlass-61.)discard;`,surf:`float w=vC.x;s.alb=vec3(.55,.58,.6);s.ro=.3;s.me=.85;s.em=vec3(.82,.9,1.)*uLed*w*w*w*2.6;`});
  G.add(new T.Mesh(rb.build(),rib));
  // teras konkrit
  const cr=[0,130,260,390,549].map((h,i)=>{const k=1-i*.03;const S=[[5,-21*k],[15,-4],[15,4],[5,21*k]];return[...S,...S.slice().reverse().map(([x,z])=>[-x,z])].map(([x,z])=>v3(x,h-25,z))});
  const conc=`float l=vP.y/4.39;float n=fbm(vUv*vec2(.35,.5)+3.);float st=fbm3(vec2(vUv.x*1.3,vUv.y*.06));
   float age=smoothstep(0.,60.,uCore-vP.y);s.alb=mix(vec3(.19,.195,.2),vec3(.40,.385,.36),age)*(.72+.5*n)*(.78+.4*st);
   s.alb*=1.-.45*gl(l,.05);s.alb*=1.-.22*gl(vUv.x/2.4,.03);float th=gl(vUv.x/1.2,.09)*gl(l*3.+.5,.09);s.alb*=1.-.5*th;s.ro=.86;s.f0=.03;
   float nh=smoothstep(7.,0.,uCore-vP.y);s.em+=vec3(.05,.75,1.)*nh*(.05+.6*gl(vP.y/1.4,.1));`;
  G.add(new T.Mesh(loft(cr),mat({side:T.DoubleSide,clip:`if(vP.y>uCore)discard;`,surf:conc})));
  // lantai
  const sh=new T.Shape(body(0,0,3).map(p=>new T.Vector2(p.x,p.z)));const sgx=new T.ExtrudeGeometry(sh,{depth:.55,bevelEnabled:false});sgx.rotateX(Math.PI/2);
  const slabs=[];for(let i=1;i<118;i++){const h=i*4.39;let k=0;while(k<LV.length-2&&h>LV[k+1])k++;const p=lerp(PS[k],PS[k+1],Math.min(1,(h-LV[k])/(LV[k+1]-LV[k])));slabs.push({x:0,y:h,z:-p*.5,s:[1-p*.004,1,1-p/78],a:[h,Math.sin(i*91.7)*.5+.5,0,0]})}
  const slab=mat({ia:true,clip:`if(vA.x>uFloor||vA.x<uGlass-60.)discard;`,surf:`float n=fbm3(vW.xz*.3+vA.x);s.alb=vec3(.36,.35,.33)*(.6+.7*n);s.ro=.9;
    if(abs(vN.y)<.5){s.alb*=.85;float nw=step(uFloor-vA.x,48.);s.alb=mix(s.alb,vec3(.75,.22,.03),nw*.55*step(.35,h21(vec2(vA.x,floor((vW.x+vW.z)*.25)))));}
    else if(vN.y<-.5){float lx=smoothstep(1.3,0.,length(fract(vW.xz/9.)*9.-4.5));s.em+=vec3(1.,.72,.42)*(lx*11.+.5*h21(floor(vW.xz/9.)+vA.x))*uNight*step(.3,vA.y);}
    s.em+=vec3(.05,.7,1.)*smoothstep(10.,0.,uFloor-vA.x)*.6*step(abs(vN.y),.5);`});
  G.add(inst(sgx,slab,slabs,true));
  // tiang mega, belt truss, outrigger
  const st=new B();const cp=[[13.4,-27],[22,-9],[22,9],[13.6,25]];const cols=[];for(const sx of[1,-1])for(const[x,z]of cp){cols.push([x*sx,z]);for(let h=-25;h<515;h+=30){const k=lerp(1,.62,Math.max(0,h)/515);st.box(3.2*k,30,4.4*k,x*sx*lerp(1,.93,h/515),h+15,z*lerp(1,.9,h/515),[.33,.32,.31])}}
  const ord=[0,1,2,3,7,6,5,4];const steel=[.36,.12,.07];
  for(const hb0 of H.belt){const lo=hb0-13,hi=hb0-1;for(let i=0;i<8;i++){const a=cols[ord[i]],b=cols[ord[(i+1)%8]];const n=3;for(const y of[lo,hi])st.bar(v3(a[0],y,a[1]),v3(b[0],y,b[1]),1.1,steel);for(let k=0;k<n;k++){const p=q=>v3(lerp(a[0],b[0],q),0,lerp(a[1],b[1],q));const A=p(k/n),M=p((k+.5)/n),C=p((k+1)/n);A.y=C.y=lo;M.y=hi;st.bar(A,M,.8,steel);st.bar(M,C,.8,steel)}}
    for(const[x,z]of cols){const c=v3(Math.sign(x)*Math.min(14,Math.abs(x)*.6),0,z*.45);st.bar(v3(x,lo,z),v3(c.x,hi,c.z),1,steel);st.bar(v3(x,hi,z),v3(c.x,hi,c.z),1,steel);st.bar(v3(x,lo,z),v3(c.x,lo,c.z),1,steel)}}
  G.add(new T.Mesh(st.build(),mat({col:true,clip:`if(vP.y>uFloor+9.)discard;`,surf:`float n=fbm(vP.xy*.4+vP.z);s.alb*=.6+.8*n;s.ro=vC.x>vC.y*1.6?.5:.85;s.me=vC.x>vC.y*1.6?.35:0.;`})));
  // spire
  const sr=[];const SP=[[500,6.6,0],[545,6.0,.35],[566,4.6,.1],[600,4.4,.6],[628,3.0,.25],[655,2.2,.7],[678.9,.55,.4]];for(const[h,r,a]of SP){const q=[];for(let k=0;k<6;k++){const t=-(k/6*6.283+a*.55);q.push(v3(Math.cos(t)*r,h,Math.sin(t)*r-29))}sr.push(q)}
  const spm=mat({vert:`p.y-=(1.-uSpire)*170.;`,clip:`if(vP.y<517.||uGlass<480.&&vP.y<560.&&uSpire<.01)discard;`,surf:`float f=vUv.y/3.;float r=h21(vec2(floor(vUv.x/1.2),floor(f)));s.alb=vec3(.02,.05,.08);s.f0=.2;s.ro=.09+.05*r;float m=max(gl(f,.06),gl(vUv.x/1.2,.07));s.alb=mix(s.alb,vec3(.35,.38,.42),m);s.me=m*.8;s.ro=mix(s.ro,.35,m);s.em=vec3(.82,.9,1.)*uLed*(.62+.6*gl(vUv.y/8.,.16)*(1.-smoothstep(500.,1100.,distance(cameraPosition,vW))*.6));`});
  G.add(new T.Mesh(loft(sr),spm));
  // hologram
  const HO=`float h=vW.y;if(h>uHolo||h<uCut)discard;vec3 V=normalize(cameraPosition-vW);float fr=pow(1.-abs(dot(V,normalize(vN))),2.);
   float sc=.75+.25*sin(h*2.6-uTime*9.);float ln=gl(h/4.39,.12);float pu=smoothstep(14.,0.,abs(fract((h-uTime*230.)/700.)*700.-350.));
   float top=smoothstep(26.,0.,uHolo-h);float fl=.92+.08*h11(floor(uTime*30.));vec3 c=vec3(.03,.62,.95);`;
  R.holo=new T.Group();
  const hs=mat({add:true,side:T.DoubleSide,raw:HO+`float mv=gl(vUv.x/4.5,.07);r=vec4(c*(.05+fr*.20+ln*.16+mv*.10+pu*.6+top*1.6)*sc*fl*uHoloA,0.);`});
  const hl=mat({add:true,col:true,raw:HO+`r=vec4((c*.62+.02)*(1.+pu*2.5+top*4.)*vC.x*fl*uHoloA,0.);`});
  R.holo.add(new T.Mesh(sg,hs),new T.Mesh(hb.build(),hl));
  const sb=new B();for(let i=0;i<sr.length-1;i++)for(let k=0;k<6;k++){if(i==0)continue;sb.bar(sr[i][k],sr[i+1][k],.5,[1,1,1]);sb.bar(sr[i][k],sr[i][(k+1)%6],.4,[1,1,1]);sb.bar(sr[i][k],sr[i+1][(k+1)%6],.25,[.5,.5,.5])}
  R.holo.add(new T.Mesh(loft(sr.slice(1)),hs),new T.Mesh(sb.build(),hl));
  R.holo.renderOrder=5;R.holo.children.forEach(m=>{m.renderOrder=5;m.frustumCulled=false});G.add(R.holo);
  // panel kaca terbang: satu bagi setiap sel fasad
  const L=[];const M=new T.Matrix4();for(const t of tris){const d=du(t),off=(t.kind*2+(t.sx>0?1:0))*400;const U2=t.p.map(q=>[q.x*d[0]+q.z*d[1]+off,q.y]);const[a,b,c]=U2;const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-3)continue;
    const mn=[0,1].map(k=>Math.min(a[k],b[k],c[k])),mx=[0,1].map(k=>Math.max(a[k],b[k],c[k]));
    for(let i=Math.floor(mn[0]/1.5);i<=mx[0]/1.5;i++)for(let j=Math.floor(mn[1]/4.39);j<=mx[1]/4.39;j++){const u=(i+.5)*1.5,v=(j+.5)*4.39;const l1=((b[1]-c[1])*(u-c[0])+(c[0]-b[0])*(v-c[1]))/den,l2=((c[1]-a[1])*(u-c[0])+(a[0]-c[0])*(v-c[1]))/den,l3=1-l1-l2;if(l1<0||l2<0||l3<0)continue;
      const p=v3().addScaledVector(t.p[0],l1).addScaledVector(t.p[1],l2).addScaledVector(t.p[2],l3);L.push({x:p.x,y:p.y,z:p.z,ry:Math.atan2(t.n.x,t.n.z),a:[i,j,0,0]})}}
  R.panelCount=L.length;
  const pm=mat({ia:true,vert:`float rr=h21(iA.xy);float dn=(uGlass-(iA.y*4.39+rr*34.))/26.;float f=1.-clamp(dn,0.,1.);f=f*f*(3.-2.*f);float a1=f*(rr*5.-2.5),a2=f*(h11(rr*91.)*4.-2.);
     p.yz=mat2(cos(a1),sin(a1),-sin(a1),cos(a1))*p.yz;p.xz=mat2(cos(a2),sin(a2),-sin(a2),cos(a2))*p.xz;n.yz=mat2(cos(a1),sin(a1),-sin(a1),cos(a1))*n.yz;n.xz=mat2(cos(a2),sin(a2),-sin(a2),cos(a2))*n.xz;
     p.z+=f*f*(38.+rr*45.);p.y-=f*(18.*h11(rr*37.)+4.);p.x+=f*(h11(rr*17.)-.5)*34.;if(dn<=0.||dn>=1.02)p*=0.;`,
     surf:`s.alb=vec3(.03,.08,.12);s.f0=.25;s.ro=.05;float e=max(step(.45,abs(vP.x)*.0),0.);s.em=vec3(.05,.55,.8)*.10;if(abs(vN.y)>.9){s.alb=vec3(.5);s.me=.8;s.em+=vec3(.1,.8,1.)*.5;}`});
  R.panels=inst(new T.BoxGeometry(1.42,4.2,.1),pm,L,true);G.add(R.panels);
  R.lines=lines;return R}
function patch(m,code){for(const k of[m,m.shadowMat])k.fragmentShader=k.fragmentShader.replace('void main(){',code+'\nvoid main(){')}
