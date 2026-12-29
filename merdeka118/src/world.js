// Kuala Lumpur, tapak, jentera, pokok dan elemen masa depan. Susunan bangunan bandar ialah tafsiran, bukan peta tepat.
import * as T from 'three';
import {v3,mat,B,inst,lerp,rng,clamp,U} from './lib.js';
import {loft} from './tower.js';
const PROP=`float n=fbm3(vP.xy*1.7+vP.z*1.3);if(vC.x>1.5||vC.y>1.5||vC.z>1.5){s.em=(vC-.5)*mix(.5,1.6,uNight);s.alb=vec3(.1);}else{s.alb*=.62+.6*n;s.alb=mix(s.alb,vec3(.28,.17,.10),.35*smoothstep(1.6,.1,vP.y)*n*1.4);s.ro=.5+.3*n;}`;
const KLCC=[760,-2050],KLT=[-330,-1250];
const WARP=`vec2 wd(vec2 g){return 38.*vec2(sin(g.y*.0041+1.),sin(g.x*.0037+2.))+14.*vec2(sin(g.y*.013),cos(g.x*.011));}vec2 unwarp(vec2 p){vec2 g=p;for(int i=0;i<3;i++)g=p-wd(g);return g;}`;
const wd=(x,z)=>[38*Math.sin(z*.0041+1)+14*Math.sin(z*.013),38*Math.sin(x*.0037+2)+14*Math.cos(x*.011)];
const CELL=92;
export function buildWorld(tower){
 const G=new T.Group(),R={group:G};const add=(m,ns)=>{if(ns)m.userData.noSh=1;G.add(m);return m};
 // ---------- tanah
 const LAND=`${WARP}
 float park(vec2 g){return smoothstep(.50,.56,fbm3(floor(g/${CELL}.)*.37+4.));}`;
 const siteD=`float sd=length(max(abs(vW.xz-vec2(10.,0.))-vec2(105.,95.),0.))-38.-uWide;float sn=(fbm3(vW.xz*.05)-.5)*16.;`;
 const gsurf=siteD+`
  vec2 p=vW.xz;vec2 g=unwarp(p);vec2 c=g/${CELL}.;vec2 f=abs(fract(c)-.5)*${CELL}.;float ed=${CELL/2}.-max(f.x,f.y);float dist=length(p-cameraPosition.xz);float far=smoothstep(400.,1600.,dist);
  float n=fbm(p*.11),n2=fbm3(p*1.1),n3=mix(vn(p*5.),.5,smoothstep(20.,90.,dist));
  float gr=park(g);vec3 grass=mix(vec3(.035,.062,.018),vec3(.085,.11,.032),n)*(.7+.6*n2);
  vec3 lot=mix(vec3(.15,.145,.135),vec3(.24,.225,.2),n)*(.8+.4*n2);
  s.alb=mix(lot,grass,max(max(gr,smoothstep(.52,.6,n)*.75),uEra*.82));s.ro=.92;
  float road=smoothstep(7.4,6.6,ed);vec3 asp=vec3(.052,.052,.055)*(.75+.5*n2+.3*n);
  float al=f.x>f.y?g.y:g.x;float mk=(gl((ed)/200.,.0018)+0.)*step(.5,fract(al/8.));mk=max(mk*step(ed,1.),smoothstep(.18,.08,abs(ed-6.2)));
  float curb=smoothstep(.5,.2,abs(ed-8.));s.alb=mix(s.alb,asp,road);s.alb=mix(s.alb,vec3(.5),mk*road*.6*(1.-far));s.alb=mix(s.alb,vec3(.3),curb*.6*(1.-far));s.ro=mix(s.ro,.62,road);
  // lampu jalan & trafik malam
  float side=sign(f.x>f.y?fract(c.x)-.5:fract(c.y)-.5);float lane=ed;float dir=step(3.3,ed);
  float ty=al/13.+uTime*(1.1+.5*h21(floor(c)))*(dir*2.-1.);float cid=h21(vec2(floor(ty),floor(c.x+.5)*7.+floor(c.y+.5)));float car=step(.45,cid)*smoothstep(.30,.0,abs(fract(ty)-.5))*smoothstep(1.3,.2,abs(abs(ed-3.3)-1.7));
  s.em+=road*(mix(vec3(1.,.13,.05),vec3(1.,.8,.55),dir)*car*2.2+vec3(1.,.55,.2)*.10*(.5+.5*sin(al*.21)))*uNight*(1.-.5*uEra)*uCity;
  // ---- tapak
  float site=smoothstep(3.,-3.,sd+sn);
  vec2 q=p;float tr=0.;{float a=atan(q.y,q.x),r=length(q);tr=max(smoothstep(.5,.1,abs(abs(r-78.-9.*sin(a*3.))-1.4)),smoothstep(.5,.1,abs(abs(q.x*.8+q.y*.6-20.-6.*sin(q.y*.03))-1.4)));}
  vec3 lat=mix(vec3(.20,.082,.036),vec3(.36,.18,.085),fbm(p*.07+7.))*(.62+.7*n2)*(.8+.4*n3);
  float peb=smoothstep(.72,.8,vn(p*2.7))*(1.-smoothstep(30.,120.,dist));lat=mix(lat,vec3(.33,.27,.21)*(.6+.6*n3),peb*.7);
  lat*=1.-tr*.35*mix(.6+.4*gl(length(p)*1.8,.4),.76,smoothstep(30.,90.,dist));float wet=smoothstep(.52,.40,fbm(p*.045+2.7)+n2*.05*(1.-smoothstep(40.,140.,dist)));wet=max(wet*.95,tr*smoothstep(.56,.45,n)*.7);
  vec3 la=lat*mix(1.,.45,wet);float lr=mix(.93,.09,smoothstep(.55,.85,wet));
  // taman 1958 : rumput, laluan ; kemudian petak letak kereta
  float pth=min(abs(length(p-vec2(-20.,10.))-46.),min(abs(p.x*.6+p.y*.8-8.),abs(p.x*.7-p.y*.7+30.)));vec3 pk=mix(vec3(.05,.095,.022),vec3(.12,.165,.045),n)*(.72+.55*n2)*(.85+.3*n3);pk=mix(pk,vec3(.36,.24,.15)*(.8+.4*n2),smoothstep(2.4,2.,pth));
  vec2 pc=vec2(p.x/2.6,mod(p.y+200.,17.));float ln=max(gl(pc.x,.055)*step(pc.y,10.6),0.);vec3 cp=vec3(.075,.073,.072)*(.7+.5*n+.4*n2);cp=mix(cp,vec3(.045),smoothstep(.62,.7,fbm(p*.2))*.6);cp=mix(cp,vec3(.55),ln*.75*step(.3,n2));
  float wv=smoothstep(-6.,6.,p.x*.8+p.y*.3-lerpEra+n*20.);vec3 old=mix(cp,pk,wv);
  float e2=uEra;la=mix(la,old,e2);lr=mix(lr,.88,e2);
  vec3 pl=mix(vec3(.30,.29,.28),vec3(.2),max(gl(p.x/6.,.02),gl(p.y/6.,.02)))*(.8+.35*n);la=mix(la,pl,uSite2);lr=mix(lr,.45,uSite2);
  s.alb=mix(s.alb,la,site);s.ro=mix(s.ro,lr,site);s.em*=1.-site;s.f0=mix(.04,.045,site);
  vec2 dn=vec2(vn(p*3.+9.)-vn(p*3.+vec2(9.2,9.)),vn(p*3.+31.)-vn(p*3.+vec2(31.,31.2)));vec2 dl=vec2(fbm3(p*.8)-fbm3(p*.8+vec2(.12,0)),fbm3(p*.8)-fbm3(p*.8+vec2(0,.12)));
  s.n=normalize(s.n+vec3(dn.x,0,dn.y)*.8*site*smoothstep(.3,.8,lr)*(1.-smoothstep(20.,70.,dist))+vec3(dl.x,0.,dl.y)*2.2*site*smoothstep(.3,.8,lr)*(1.-smoothstep(60.,200.,dist)));
  // pantulan hologram pada lopak & cahaya cyan pada tanah
  {vec3 V=normalize(vW-cameraPosition);vec3 r=reflect(V,normalize(s.n+vec3(n2-.5,0,n3-.5)*.02));float tt=max(-dot(vW.xz,r.xz)/max(dot(r.xz,r.xz),1e-4),0.);vec3 h=vW+r*tt;float dd=length(h.xz);float w=mix(33.,4.,smoothstep(500.,560.,h.y));
   float on=smoothstep(w+2.,w-2.,dd)*step(h.y,uHolo)*step(5.,tt)*(.35+.65*gl(h.y/22.,.15));float fr=.06+.94*pow(1.-abs(V.y),5.);s.em+=vec3(.05,.7,1.)*on*uHoloA*fr*(1.-smoothstep(.08,.35,s.ro))*1.5;
   float rr=length(p);s.em+=s.alb*vec3(.05,.75,1.)*uHoloA*min(uHolo/250.,1.)*9.*exp(-max(uCut,0.)*.07)*exp(-max(rr-30.,0.)*.016);}
  // imbasan laser
  if(uScan>-9000.){float x=p.x*.94+p.y*.34;float d=uScan-x;float in_=step(0.,d)*smoothstep(260.,60.,d)*smoothstep(24.,-4.,sd);float hgt=fbm(p*.012+3.)*22.;float ct=gl(hgt,.05);float gd=max(gl(p.x/10.,.018),gl(p.y/10.,.018));
   s.em+=vec3(.04,.75,1.)*(in_*(ct*1.0+gd*.42+.012)+smoothstep(1.6,0.,abs(d))*5.*smoothstep(30.,10.,sd)+exp(-abs(d)*.12)*.25*step(0.,d)*smoothstep(24.,4.,sd));}
 `.replace('lerpEra','uSweep').replace('uSite2','uDone').replace('uSite2','uDone');
 R.sweep={value:-999};R.done={value:0};R.wide={value:0};R.cutR={value:0};
 const gm=mat({clip:`if(uDig>.0&&length(vW.xz)<41.*step(.001,uDig))discard;if(uCutR>.5&&vW.z>0.&&length(vW.xz-vec2(0.,0.))<uCutR)discard;`,surf:gsurf,extra:{uSweep:R.sweep,uDone:R.done,uWide:R.wide,uCutR:R.cutR}});
 for(const k of[gm,gm.shadowMat])k.fragmentShader=k.fragmentShader.replace('void main(){',LAND+'\nvoid main(){');
 const pg=new T.PlaneGeometry(16000,16000,2,2).rotateX(-Math.PI/2);add(new T.Mesh(pg,gm),1);
 // bukit jauh
 {const p=[],n=[],N=720;const hf=(a,o)=>{let s=0,k=1,am=1;for(let i=0;i<7;i++){s+=am*(1-Math.abs(Math.sin(a*Math.round((3+o)*k)+o*11+i*1.7)));k*=2.03;am*=.56}return s/1.5};const r=rng(5);
  for(const[o,rad,hh]of[[0,6200,360],[1,7600,640]])for(let i=0;i<N;i++){const a=i/N*6.2832,b=(i+1)/N*6.2832;const A=hf(a,o)**1.5*hh*(.5+.5*Math.sin(a*2+4)**2),C=i==N-1?hf(0,o)**1.5*hh*(.5+.5*Math.sin(4)**2):hf(b,o)**1.5*hh*(.5+.5*Math.sin(b*2+4)**2);const q=[[a,0],[a,A],[b,C],[a,0],[b,C],[b,0]];for(const[t,h]of q){p.push(Math.cos(t)*rad,h,Math.sin(t)*rad);n.push(-Math.cos(t)*.7,.7,-Math.sin(t)*.7)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));add(new T.Mesh(g,mat({side:T.DoubleSide,surf:`float a=atan(vW.z,vW.x);s.alb=mix(vec3(.02,.04,.015),vec3(.05,.07,.03),fbm(vec2(a*90.,vW.y*.02)));s.n=normalize(vN+vec3(0,fbm3(vec2(a*60.,vW.y*.03))-.5,0));`})),1)}
 // ---------- bangunan bandar
 const r=rng(118);const bl=[[],[],[]],trees=[],fut=[];const reserved=(x,z)=>{const d=(a,b)=>Math.hypot(x-a,z-b);return (Math.abs(x-10)<205&&Math.abs(z)<190)||d(60,300)<165||d(330,130)<105||d(-260,275)<150||d(...KLCC)<130||d(...KLT)<120};
 const NC=46;for(let i=-NC;i<NC;i++)for(let j=-NC;j<NC;j++){const gx=(i+.5)*CELL,gz=(j+.5)*CELL;const[dx,dz]=wd(gx,gz);const cx=gx+dx,cz=gz+dz;const D=Math.hypot(cx,cz);if(D>4000)continue;if(D>2300&&r()>.62)continue;
  const south=clamp((cz-120)/500)*clamp(1.4-Math.abs(cx+200)/1100);const green=r()<.10+.62*south;
  const c1=Math.exp(-((cx-KLCC[0])**2+(cz-KLCC[1])**2)/(2*520**2)),c2=Math.exp(-((cx-200)**2+(cz+900)**2)/(2*520**2)),c3=Math.exp(-((cx+1500)**2+(cz+300)**2)/(2*420**2));const hot=c1*1.1+c2*.75+c3*.6;
  if(green){const k=D<900?15:6;for(let t=0;t<k;t++)trees.push([cx+(r()-.5)*82,cz+(r()-.5)*82,6+r()*8]);continue}
  const n=r()<.35?1:r()<.6?2:4;for(let k=0;k<n;k++){const sx=n==4||n==2?(k&1?1:-1)*19:0,sz=n==4?(k&2?1:-1)*19:0;const w=(n==1?34:n==2?25:23)*(.75+r()*.4),d=(n==1?34:n==2?42:23)*(.75+r()*.4);
   const tw=r()<.07+hot*.62;let h=tw?lerp(34,88,r()*r())+hot*r()*r()*215:6+r()*r()*24;if(D<420)h=Math.min(h,34);const x=cx+sx,z=cz+sz;if(reserved(x,z))continue;const ty=h>60&&r()<.3?2:r()<.6?1:0;
   bl[ty].push({x,z,y:0,ry:-.05*Math.cos(gx*.0037+2),s:[w*(h>120?.95:1),h,d*(h>120?.75:1)],a:[r(),r(),h,r()]})}
  if(D<1500)for(let t=0;t<5;t++){const e=r()<.5;trees.push([cx+(e?(r()<.5?-1:1)*37:(r()-.5)*76),cz+(e?(r()-.5)*76:(r()<.5?-1:1)*37),4+r()*4])}}
 for(let k=0;k<330;k++){const a=r()*6.283,q=118+r()*70;const x=Math.cos(a)*q*1.35+10,z=Math.sin(a)*q*1.15;if((Math.hypot(x-60,z-300)>140))trees.push([x,z,6+r()*6])}
 const cube=new T.BoxGeometry(1,1,1).translate(0,.5,0);
 const b2=new B().box(1,.86,1,0,.43,0,[1,1,1]).box(.82,.1,.82,0,.9,0,[1,1,1]).box(.3,.06,.35,.15,.97,.1,[1,1,1]).box(.16,.05,.2,-.2,.965,-.18,[1,1,1]).box(1.14,.09,1.12,0,.045,0,[1,1,1]).build();b2.deleteAttribute('col');
 const b3=new T.CylinderGeometry(.5,.55,1,8,1).toNonIndexed().translate(0,.5,0);b3.computeVertexNormals();
 const FAC=`float un=vA.x,ty=vA.y;vec3 p=vP*vS;vec3 an=abs(normalize(vN));float u=abs(vN.x)>abs(vN.z)?p.z:p.x;float v=p.y;
  float gls=step(.62,ty)*step(45.,vA.z);float fh=mix(3.3,4.,gls),bw=mix(3.,1.6,gls)*(.8+.7*un);
  vec3 wall=un<.3?vec3(.50,.47,.42):un<.5?vec3(.38,.36,.34):un<.68?vec3(.45,.36,.28):un<.84?vec3(.30,.32,.35):vec3(.52,.51,.50);
  float dt=fbm3(vec2(u*.35+un*50.,v*.045));wall*=.55+.75*dt;
  if(an.y>.7){float q=fbm3(p.xz*.3+un*9.);vec3 rf=vA.z<20.&&un>.55?vec3(.30,.105,.05):vec3(.22,.215,.21);s.alb=rf*(.6+.8*q);s.ro=.9;}
  else{float fu=u/bw,fv=v/fh;vec2 cell=vec2(floor(fu),floor(fv));float fw=max(fwidth(fu),fwidth(fv));float A=1.-smoothstep(.3,.9,fw);
   float hz=smoothstep(.22,.26,fract(fv))*smoothstep(.86,.82,fract(fv));float vt=smoothstep(.12,.17,fract(fu))*smoothstep(.88,.83,fract(fu));float w=mix(mix(hz*vt,hz,step(.45,vA.w)*(1.-gls)),1.-max(gl(fu,.07),gl(fv,.1)),gls);w=mix(mix(.42,.86,gls),w,A);
   float bal=(1.-gls)*step(vA.w,.35)*smoothstep(.3,.24,fract(fv));s.alb=mix(wall*(1.+bal*.25*A),mix(vec3(.025,.035,.042),vec3(.02,.055,.075),un)*(.6+.8*h21(cell)),w);s.ro=mix(.88,mix(.16,.07,gls),w);s.f0=mix(.035,mix(.06,.14,gls),w);
   s.n=normalize(s.n+(h21(cell)-.5)*.012*w*A*vec3(1,1,1));
   float flr=h21(vec2(cell.y,un*31.));float on=step(mix(.80,.80,gls)-.25*step(.8,flr),h21(cell+un*77.))*(.25+1.1*pow(h21(cell*2.1+un),2.));vec3 lc=mix(vec3(1.,.60,.27),vec3(.72,.88,1.),step(.68,h21(vec2(cell.y,un*9.))));float lum=mix(.12+.10*step(.8,flr),on*w,A);s.em=lc*lum*uNight*mix(.80,.42,uFuture)*smoothstep(1.02,.2,uEra);
   float crown=step(vA.z-4.5,v)*step(70.,vA.z);s.em+=mix(vec3(1.,.62,.25),vec3(.2,.8,1.),step(.5,fract(un*7.)))*crown*uNight*1.1;
   if(uFuture>.0){float e=max(smoothstep(.485,.497,abs(vP.x)),smoothstep(.485,.497,abs(vP.z)));float ring=gl(v/42.+un,.012);float grn=step(.6,fract(un*13.))*step(30.,vA.z);s.em+=vec3(.06,.72,.95)*(ring*.8+e*.10)*uFuture*step(.62,fract(un*5.));
    float vg=smoothstep(.47,.6,fbm3(vec2(u*.12,v*.07)+un*40.))*grn*uFuture;s.alb=mix(s.alb,vec3(.045,.115,.03)*(.5+vn(vec2(u,v)*1.8)),vg);s.em*=1.-vg*.7;s.em+=vec3(.05,.16,.05)*vg*.55*(.4+.8*vn(vec2(u,v)*.6));s.ro=mix(s.ro,.9,vg);}}`;
 const bm=mat({ia:true,extra:{uCutR:R.cutR},vert:`float keep=step(iA.w*.999,mix(1.,.24,uEra))*step(uCutR>.5?instanceMatrix[3].z:-9999.,2.);float hs=mix(1.,min(1.,16./A.z*(.6+A.x)),uEra);hs*=1.+uFuture*step(60.,A.z)*(.25+.9*A.y);p.y*=hs*keep;p.xz*=keep;A.z*=hs;`,surf:FAC});
 [cube,b2,b3].forEach((g,i)=>add(inst(g,bm,bl[i],true)));
 R.count=bl.map(b=>b.length);
 // ---------- pokok
 const tg=(seed,k,det)=>{const rr=rng(seed);const b=new B();b.cyl(.03,.055,.5,0,.22,0,[.16,.11,.07],0,0,0,5);for(let i=0;i<k;i++){const g=new T.IcosahedronGeometry((det>1?.21:.29)+rr()*.13,det);const P=g.attributes.position;for(let q=0;q<P.count;q++){const x=P.getX(q),y=P.getY(q),z=P.getZ(q);const w=1+.32*Math.sin(x*21+i*3)*Math.sin(y*19+i)*Math.sin(z*23+i*2);P.setXYZ(q,x*w,y*w*.78,z*w)}g.computeVertexNormals();const a=i*2.4+rr(),q=i?.20+rr()*.24:0;b.add(g,[1,1,1],b.m(Math.cos(a)*q,.50+rr()*.34+(i?0:.1),Math.sin(a)*q))}return b.build()};
 const LEAF=R.leaf=`if(vC.x>.5){float rim=abs(dot(normalize(vN),normalize(cameraPosition-vW)));float ds=length(cameraPosition-vW);float q=vn(vP.xy*46.+vP.z*31.)*.6+vn(vP.zy*23.+vP.x*17.)*.4;if(q>rim*1.5+.22&&ds<900.)discard;}`,TS=`float tk=step(vC.x,.5);float l=vn(vP.xz*17.+vP.y*13.);float l2=vn(vP.zy*41.+vA.x*9.);vec3 gc=mix(vec3(.028,.062,.014),vec3(.095,.135,.03),vA.x*.6+l*.4);s.alb=mix(gc*(.35+.95*l2)*(.45+.75*smoothstep(.3,1.05,vP.y)),vC*(.7+.6*l),tk);s.ro=.85;s.n=normalize(s.n+(vec3(l2,l,vn(vP.xy*37.))-.5)*1.1);s.ao=.45+.55*smoothstep(.35,1.,vP.y);s.f0=.025;s.em+=gc*uGlow*.25*l2;`;
 const tl=trees.filter(([x,z])=>!(Math.abs(x-10)<150&&Math.abs(z)<138)).map(([x,z,h])=>({x,z,y:0,ry:r()*6,s:[h*(.9+r()*.4),h,h*(.9+r()*.4)],a:[r(),0,0,0]})).filter(t=>!(Math.hypot(t.x-60,t.z-300)<125||Math.hypot(t.x-330,t.z-130)<72||Math.hypot(t.x+260,t.z-275)<150));
 const tm=mat({ia:true,col:true,extra:{uCutR:R.cutR},vert:`p*=step(uCutR>.5?instanceMatrix[3].z:-9999.,1.);`,clip:LEAF,surf:TS});const nearT=tl.filter(t=>Math.hypot(t.x,t.z)<520),farT=tl.filter(t=>Math.hypot(t.x,t.z)>=520);add(inst(tg(3,13,2),tm,nearT,true));add(inst(tg(9,5,1),tm,farT,true),1);R.trees=tl.length;
 // ---------- Stadium Merdeka
 const Sx=60,Sz=300;const st=new T.Group();st.position.set(Sx,0,Sz);G.add(st);
 {const prof=[[72,0],[72,2]];for(let i=0;i<14;i++){prof.push([72+i*1.9,2+i*.82],[72+(i+1)*1.9,2+i*.82])}prof.push([99,14.5],[99,16],[100,16],[100,0]);const g=new T.LatheGeometry(prof.map(a=>new T.Vector2(...a)),96).toNonIndexed();g.computeVertexNormals();g.scale(1.1,1,.82);
  st.add(new T.Mesh(g,mat({side:T.DoubleSide,surf:`float a=atan(vP.z/.82,vP.x/1.1);float n=fbm3(vP.xz*.4);s.alb=vec3(.46,.44,.40)*(.6+.7*n);s.alb*=1.-.45*gl(a*5.1,.05);if(vP.y>15.9||abs(vN.y)<.3&&length(vP.xz/vec2(1.1,.82))>98.)s.alb=vec3(.50,.48,.44)*(.65+.6*fbm3(vec2(a*30.,vP.y*.1)))*(1.-.4*gl(a*14.,.12));`})));
  const f=new T.CircleGeometry(72,64).rotateX(-Math.PI/2);f.scale(1.1,1,.82);f.translate(0,.25,0);st.add(new T.Mesh(f,mat({surf:`vec2 q=vP.xz;float r=length(q/vec2(1.1,.82));float n=fbm3(q*.6);vec3 gs=mix(vec3(.06,.12,.025),vec3(.09,.165,.035),step(.5,fract(q.x/11.)))*(.75+.5*n);float trk=smoothstep(61.,61.6,r);s.alb=mix(gs,vec3(.27,.10,.06)*(.8+.4*n)*(1.-.3*gl(r/1.3,.08)),trk);vec2 b=abs(q)-vec2(50.,33.);float ln=smoothstep(.35,.12,abs(max(b.x,b.y)));ln=max(ln,smoothstep(.35,.12,abs(length(q)-9.)));ln=max(ln,smoothstep(.3,.1,abs(q.x))*step(b.y,0.));s.alb=mix(s.alb,vec3(.6),ln*(1.-trk)*.8);s.ro=.9;s.em=s.alb*vec3(1.,1.05,.9)*uNight*.8*(1.-uEra);`})));
  const b=new B();b.box(118,1,22,0,24,-84,[.5,.5,.48],.09);for(let i=0;i<10;i++){b.box(.8,24,.8,-54+i*12,12,-92,[.46,.45,.42]);b.box(.5,1.2,22,-54+i*12,23,-84,[.4,.4,.4],.09)}
  for(const sx of[1,-1])for(const sz of[1,-1]){const x=sx*98,z=sz*76;b.lattice(v3(x,0,z),v3(x,48,z),3,[.52,.53,.55],4,.3);b.box(9,6,1,x,51,z,[.3,.3,.32],-.3*sz*-1,Math.atan2(-x,-z)*0);for(let i=0;i<4;i++)for(let j=0;j<3;j++)b.sph(.7,x-3.3+i*2.2,49.3+j*1.8,z-sz*.9,[2.6,2.5,2.2],6)}
  st.add(new T.Mesh(b.build(),mat({col:true,surf:PROP})))}
 // ---------- Stadium Negara (kubah)
 {const g=new T.SphereGeometry(62,48,10,0,6.2832,0,.95).toNonIndexed();g.computeVertexNormals();g.scale(1,.62,1);g.translate(0,-3,0);const nc={extra:{uSw:R.sweep},clip:`if(uEra>.5&&vW.x*.8+vW.z*.3>uSw)discard;`};const d=new T.Mesh(g,mat({side:T.DoubleSide,...nc,surf:`float a=atan(vP.z,vP.x),q=length(vP.xz);s.alb=vec3(.27,.28,.30)*(.6+.7*fbm3(vP.xz*.2));s.alb*=1.-.35*max(gl(a*7.64,.05),gl(q/5.,.05));s.ro=.42;s.me=.3;`}));const k=new B().cyl(52,49,11,0,8,0,[.56,.46,.36],0,0,0,48).cyl(56,56,1.5,0,14.5,0,[.6,.58,.55],0,0,0,48);for(let i=0;i<24;i++){const a=i/24*6.283;k.bar(v3(Math.cos(a)*62,0,Math.sin(a)*62),v3(Math.cos(a)*53,15,Math.sin(a)*53),1.1,[.55,.54,.52])}const dg=new T.Group();dg.add(d,new T.Mesh(k.build(),mat({col:true,...nc,surf:PROP+`s.em+=vec3(1.,.55,.22)*uNight*.22*smoothstep(14.,2.,vP.y)*(1.-uEra);`})));dg.position.set(330,0,130);G.add(dg);R.negara=dg}
 // ---------- Menara KL & KLCC
 {const b=new B();const c=[.62,.61,.60];b.cyl(6,9,330,0,165,0,c,0,0,0,20).cyl(12,6,14,0,322,0,c,0,0,0,24).cyl(19,12,16,0,337,0,[.34,.36,.4],0,0,0,28).cyl(17,19,9,0,349.5,0,[.5,.5,.5],0,0,0,28).cyl(9,17,8,0,358,0,c,0,0,0,24).cyl(2,4,22,0,372,0,c).cyl(.7,1.6,40,0,402,0,[.6,.2,.15]);
  const m=new T.Mesh(b.build(),mat({col:true,surf:`s.alb*=.8+.3*fbm3(vP.xy*.1);s.em+=vec3(1.,.75,.5)*uNight*(.10+.35*smoothstep(318.,340.,vP.y));`}));m.position.set(KLT[0],0,KLT[1]);G.add(m);R.klt=m;
  const p=[[24,0],[24,240],[22,241],[22,290],[19.5,291],[19.5,325],[15,326],[15,350],[10,351],[10,366],[6,368],[4,385],[1.6,392],[1.2,430],[.2,452]];const sh=new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),16).toNonIndexed();const P=sh.attributes.position;for(let i=0;i<P.count;i++){const a=Math.atan2(P.getZ(i),P.getX(i));const k=1+.09*Math.cos(a*8);P.setX(i,P.getX(i)*k);P.setZ(i,P.getZ(i)*k)}sh.computeVertexNormals();
  const tmk=mat({surf:`float h=vP.y;float w=smoothstep(.3,.4,fract(h/4.2));w=mix(w,.6,smoothstep(.4,1.,fwidth(h/4.2)));s.alb=mix(vec3(.55,.57,.6),vec3(.05,.07,.09),w);s.ro=.25;s.me=.7;s.em=vec3(1.,.93,.78)*uNight*(.28+.45*w*h21(floor(vec2(atan(vP.z,vP.x)*8.,h/4.2)))+.5*smoothstep(290.,380.,h));`});
  R.klcc=new T.Group();for(const k of[-1,1]){const t=new T.Mesh(sh,tmk);t.position.set(KLCC[0]+k*42,0,KLCC[1]+k*14);R.klcc.add(t)}const br=new T.Mesh(new T.BoxGeometry(58,7,6),tmk);br.position.set(KLCC[0],172,KLCC[1]);br.rotation.y=-.32;R.klcc.add(br);G.add(R.klcc)}
 // ---------- podium kristal & menara kediaman (selepas siap)
 {R.podium=new T.Group();const p=[],n=[],u=[];const tri=(a,b,c)=>{const m=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(m.y<-.01){[b,c]=[c,b];m.negate()}for(const q of[a,b,c]){p.push(q.x,q.y,q.z);n.push(m.x,m.y,m.z);u.push(q.x*.7+q.z*.4,q.y+q.z*.6)}};
  const shard=(pts,ap)=>{for(let i=0;i<pts.length;i++){const a=v3(...pts[i]),b=v3(...pts[(i+1)%pts.length]);tri(a,b,v3(...ap));tri(v3(a.x,0,a.z),v3(b.x,0,b.z),a);tri(v3(b.x,0,b.z),b,a)}};
  shard([[44,10,-62],[96,16,-74],[128,8,-30],[118,13,18],[72,18,30],[46,8,8]],[82,31,-18]);shard([[118,13,18],[128,8,-30],[186,14,-52],[204,9,0],[176,15,46]],[160,27,-4]);shard([[72,18,30],[118,13,18],[176,15,46],[150,8,92],[92,12,84]],[122,25,56]);
  shard([[-44,10,-46],[-46,9,14],[-84,17,34],[-116,8,4],[-98,14,-52]],[-78,29,-8]);shard([[-22,5,44],[22,5,44],[34,7,72],[0,12,92],[-34,7,72]],[0,19,58]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
  R.podium.add(new T.Mesh(g,mat({side:T.DoubleSide,surf:`float m=max(gl(vUv.x/3.2,.03),gl(vUv.y/3.2,.03));s.alb=vec3(.50,.51,.53)*(.75+.35*fbm3(vUv*.2))*(1.-.4*m);s.ro=.34;s.me=.45;float w=step(vP.y,7.)*step(abs(vN.y),.3);s.alb=mix(s.alb,vec3(.03),w*.8);s.em=vec3(1.,.68,.36)*uNight*(w*(.4+.6*h21(floor(vUv/3.2)))*.9);`})));
  const rs=[[-150,-70,190,.71,.2],[175,-120,225,.8,.6],[235,-60,165,.75,.9]].map(([x,z,h,a,b])=>({x,z,y:0,s:[34,h,30],a:[.9,a,h,b]}));R.podium.add(inst(b2,bm,rs,true));G.add(R.podium)}
 future(R,G,r);
 // ---------- LRT bertingkat & tren
 {const b=new B();const N=60;R.rail=[];for(let i=0;i<=N;i++){const t=i/N;R.rail.push(v3(lerp(-900,900,t),11,455+90*Math.sin(t*4.2)-60*t))}for(let i=0;i<N;i++){const a=R.rail[i],c=R.rail[i+1];const m=a.clone().add(c).multiplyScalar(.5),L=a.distanceTo(c);const ry=Math.atan2(c.x-a.x,c.z-a.z);b.box(5.4,1.3,L+.4,m.x,m.y-1,m.z,[.45,.44,.42],0,ry);b.box(.25,1,L+.4,m.x+Math.cos(ry)*2.7,m.y,m.z-Math.sin(ry)*2.7,[.5,.49,.46],0,ry);b.box(.25,1,L+.4,m.x-Math.cos(ry)*2.7,m.y,m.z+Math.sin(ry)*2.7,[.5,.49,.46],0,ry);b.cyl(1,1.2,10,a.x,5,a.z,[.42,.41,.39])}
  R.lrt=new T.Mesh(b.build(),mat({col:true,surf:PROP}));G.add(R.lrt);const t=new B();for(let i=0;i<4;i++){t.box(2.8,3.4,17,0,2.2,i*17.6-26,[.62,.64,.68]);t.box(2.86,1.1,15.4,0,2.8,i*17.6-26,[1.9,1.7,1.35]);t.box(2.88,.4,17,0,1.3,i*17.6-26,[.05,.25,.6])}R.train=new T.Mesh(t.build(),mat({col:true,surf:PROP}));G.add(R.train)}
 machines(R,G,rng(77));
 return R}

function future(R,G,r){ // menara taman menegak 2057 (spekulatif)
 const rings=[],N=16,L=34;for(let i=0;i<=L;i++){const h=i/L,a0=h*1.7,w=(1-.38*h*h)*(1+.05*Math.sin(h*9))*(i%5==0?1.0:i%5==4?.86:.97);const q=[];for(let k=0;k<N;k++){const a=-(k/N*6.2832);const sq=1/Math.pow(Math.pow(Math.abs(Math.cos(a)),5)+Math.pow(Math.abs(Math.sin(a)),5),.2);const x=Math.cos(a)*sq*w*.5,z=Math.sin(a)*sq*w*.5;q.push(v3(x*Math.cos(a0)-z*Math.sin(a0),h,x*Math.sin(a0)+z*Math.cos(a0)))}rings.push(q)}
 const m=mat({ia:true,surf:`float v=vP.y*vS.y;float u=vUv.x*vS.x;float b=fract(vP.y*6.8+.02);float gb=smoothstep(.16,.13,b)+smoothstep(.93,.96,b);float n=fbm(vec2(u*.5,v*.35)+vA.x*30.);float leaf=vn(vec2(u,v)*2.6);
  gb=max(gb,smoothstep(.52,.6,fbm3(vec2(u*.10,v*.045)+vA.x*70.))*.95);gb*=smoothstep(.25,.5,leaf*.5+n);
  vec2 c=vec2(floor(u/2.2),floor(v/4.));float w=1.-max(gl(u/2.2,.07),gl(v/4.,.12));s.alb=mix(vec3(.35,.38,.4),vec3(.02,.07,.09),w);s.f0=.3;s.ro=.09;float on=step(.76,h21(c+vA.x*9.))*(.2+h21(c*1.7));s.em=vec3(1.,.72,.42)*on*w*uNight*.5;
  s.alb=mix(s.alb,vec3(.045,.095,.03)*(.4+1.1*leaf),gb);s.ro=mix(s.ro,.9,gb);s.f0=mix(s.f0,.03,gb);s.em=mix(s.em,vec3(.055,.105,.045)*(.2+leaf)*.42,gb);
  s.em+=vec3(.06,.75,.95)*smoothstep(.018,.008,abs(b-.17))*.9;`});
 const P=[[-330,-150,300,58],[-420,130,235,52],[-250,-330,350,62],[330,-300,330,60],[430,-90,260,54],[120,-420,290,56],[-560,-120,270,56],[560,-330,340,64],[-140,-560,380,66],[-420,560,190,46],[330,470,170,44]];
 R.future=new T.Group();R.future.add(inst(loft(rings),m,P.map(([x,z,h,w])=>({x,z,y:0,ry:r()*6,s:[w,h,w],a:[r(),0,h,0]})),true));G.add(R.future)}
function machines(R,G,r){
 const pm=mat({col:true,surf:PROP}),pi=mat({col:true,ia:true,surf:`if(vC.x>.93&&vC.y>.93&&vC.z<.02){vec3 k=vA.x<.35?vec3(.85,.86,.84):vA.x<.6?vec3(.10,.22,.42):vA.x<.8?vec3(.55,.07,.05):vec3(.12,.13,.14);s.alb=k;}`+PROP});const Y=[.72,.40,.03],K=[.045,.045,.05],W=[.62,.62,.6],GR=[.3,.3,.32],PAINT=[1,1,0];R.pm=pm;
 const wheel=(b,x,z,ra=.5)=>b.cyl(ra,ra,.4,x,ra,z,K,0,0,Math.PI/2,12);
 // lori konkrit
 const tr=new B();tr.box(2.4,2.3,2,0,1.9,3.6,PAINT).box(2.2,.9,.1,0,2.4,4.62,[.03,.05,.06]).box(1.1,.5,8.4,0,.95,0,K).cyl(1.25,.75,2,0,2.6,1.2,W,Math.PI/2-.16,0,0,14).cyl(1.3,1.25,2,0,2.45,-.7,[.7,.3,.05],Math.PI/2-.16,0,0,14).cyl(.7,1.28,1.8,0,2.75,-2.5,W,Math.PI/2-.16,0,0,14).box(.5,1.6,.5,0,1.7,-4,GR,.5).box(.35,.25,.1,.85,1.2,4.65,[3,2.7,2.2]).box(.35,.25,.1,-.85,1.2,4.65,[3,2.7,2.2]);for(const z of[3.4,-1.2,-2.6])for(const x of[-1.1,1.1])wheel(tr,x,z);R.truckG=tr.build();
 // kereta
 const cg=new B();cg.box(1.8,.62,4.3,0,.68,0,PAINT).box(1.55,.58,2.2,0,1.24,-.15,[.03,.04,.05]).box(1.4,.06,1.9,0,1.55,-.15,PAINT).box(.4,.16,.08,.6,.75,2.16,[2.4,2.2,1.9]).box(.4,.16,.08,-.6,.75,2.16,[2.4,2.2,1.9]).box(.4,.14,.08,.6,.78,-2.16,[2.2,.1,.05]).box(.4,.14,.08,-.6,.78,-2.16,[2.2,.1,.05]);for(const z of[1.35,-1.35])for(const x of[-.8,.8])wheel(cg,x,z,.33);
 // pekerja
 const wk=(pose)=>{const b=new B();const v=[.95,.36,.02],p=[.04,.06,.14];b.box(.16,.8,.18,-.11,.42,pose*.12,p,-pose*.25).box(.16,.8,.18,.11,.42,-pose*.12,p,pose*.25).box(.46,.62,.26,0,1.12,0,v).box(.47,.06,.27,0,1.05,0,[1.7,1.6,1.1]).box(.47,.06,.27,0,1.25,0,[1.7,1.6,1.1]).box(.12,.58,.14,-.3,1.14,pose*.14,v,-pose*.6).box(.12,.58,.14,.3,1.14,pose*.1,v,-.5-pose*.3).sph(.12,0,1.56,0,[.32,.19,.12]).sph(.155,0,1.63,0,[.8,.62,.05],10);return b.build()};
 // jentera cerucuk
 const rig=new B();for(const x of[-1.7,1.7])rig.box(.9,1.1,5.6,x,.55,0,K);rig.box(3.4,2,5,0,2.2,-.6,Y).box(1.3,1.7,1.6,-1.1,3.4,1.5,[.05,.07,.08]).lattice(v3(0,1.5,3.4),v3(0,27,3.4),1.3,Y,1.6,.16).bar(v3(1,3,-.6),v3(.3,14,3),.3,GR).bar(v3(-1,3,-.6),v3(-.3,14,3),.3,GR).cyl(.24,.24,29,0,14.5,4.6,GR).box(1.8,1.7,1.6,0,6,4.5,[.55,.08,.03]).cyl(1.05,1.05,2.6,0,2.4,4.6,[.2,.12,.08],0,0,0,14).box(1.7,1.4,1.5,0,27.3,3.9,Y).sph(.25,0,28.4,3.9,[4,.4,.1]);
 const rg=rig.build();
 // jengkaut
 const ex=new B();for(const x of[-1.2,1.2])ex.box(.6,.9,4,x,.45,0,K);ex.box(2.7,1.5,3.2,0,1.8,-.4,Y).box(1,1.4,1.4,-.8,2.6,.7,[.05,.07,.08]).bar(v3(.3,2,1),v3(.3,5.6,4.6),.45,Y).bar(v3(.3,5.6,4.6),v3(.3,2.6,7),.35,Y).box(1.2,1,1,.3,2,7,GR);const eg=ex.build();
 // kren rangkak
 const cc=new B();for(const x of[-2.6,2.6])cc.box(1.2,1.5,8,x,.75,0,K);cc.box(4.6,2.6,7.6,0,2.9,-1.4,[.60,.10,.04]).box(4.8,2,2,0,2.6,-5.6,GR).lattice(v3(0,3,2.6),v3(0,52,24),1.9,[.64,.11,.04],2.2,.17).bar(v3(0,52,24),v3(0,14,-5),.09,K).bar(v3(0,4,-4),v3(0,14,-5),.4,GR).bar(v3(0,52,24),v3(0,14,24),.07,K).box(.8,1.4,.8,0,14,24,Y).sph(.3,0,52.6,24.2,[4,.4,.1]);R.cc=cc.build();
 // tapak: susunan jentera (z<8 supaya tidak menghalang keratan)
 R.site=new T.Group();G.add(R.site);const put=(g,l,m=pi)=>{const o=inst(g,m,l.map(q=>({...q,a:[r(),r(),0,0]})),true);R.site.add(o);return o};
 put(rg,[{x:-62,z:-34,ry:.7},{x:58,z:-46,ry:-1.1},{x:-30,z:-62,ry:.2},{x:92,z:-8,ry:-1.4}]);
 put(eg,[{x:-84,z:-14,ry:1},{x:74,z:-22,ry:-2},{x:30,z:-76,ry:2.6},{x:-108,z:-52,ry:.3}]);
 put(R.cc,[{x:-54,z:-14,ry:1.25},{x:64,z:-70,ry:-.8},{x:112,z:-44,ry:-1.6}]);
 const q=[];for(let i=0;i<9;i++)q.push({x:-46-i*11.5,z:-3.5-i*.6,ry:Math.PI/2+.05});for(let i=0;i<8;i++)q.push({x:46+i*12,z:-4-i*.4,ry:-Math.PI/2});for(let i=0;i<6;i++)q.push({x:-20+i*13,z:-54-3*Math.sin(i),ry:Math.PI/2});put(R.truckG,q);
 const ws=[[],[]];for(let i=0;i<120;i++){const a=r()*Math.PI+Math.PI,d=42+r()*r()*60;const wx=Math.cos(a)*d,wz=Math.sin(a)*d*.8-1.5,k=Math.max(1,(42.6+(i%7)*.5)/Math.hypot(wx,wz));ws[i&1].push({x:wx*k,z:wz*k,ry:r()*6.3,s:.97+r()*.1})}put(wk(1),ws[0]);put(wk(0),ws[1]);
 const cab=[];for(let i=0;i<14;i++)cab.push({x:-120+i*2.6*(i<7?1:0)+(i>=7?70+i*7:0),z:-96+(i%3)*.3,y:0,ry:0});const cb=new B().box(6,2.6,2.5,0,1.35,0,[.55,.57,.58]).box(1,.9,.05,1.5,1.6,1.28,[1.8,1.6,1.1]).box(.9,2,.05,-1.2,1.1,1.28,[.12,.2,.3]).box(6,2.6,2.5,0,4,0,[.10,.24,.36]).build();put(cb,Array.from({length:16},(_,i)=>({x:-124+i*6.6+(i>8?90:0),z:-98,ry:0})));
 const pile=new B();for(let i=0;i<14;i++)pile.bar(v3(-6,.2+Math.floor(i/5)*.3,(i%5)*.35),v3(6,.2+Math.floor(i/5)*.3,(i%5)*.35),.16,[.24,.11,.06]);put(pile.build(),Array.from({length:16},(_,i)=>({x:-100+r()*200,z:-60-r()*30,ry:r()*3})));
 const lm=new B();lm.lattice(v3(0,0,0),v3(0,22,0),1.1,GR,1.5,.13).box(4,1.8,.5,0,22.8,0,K);for(let i=0;i<5;i++)for(let j=0;j<2;j++)lm.sph(.36,-1.6+i*.8,22.4+j*.8,.35,[5,4.6,3.8],6);R.lightG=lm.build();put(R.lightG,[{x:-90,z:-26,ry:1.2},{x:96,z:-30,ry:-1.2},{x:-6,z:-84,ry:0},{x:-130,z:-70,ry:.9},{x:132,z:-66,ry:-.9}]);
 // ---- kereta di tempat letak kereta
 const cl=[];for(let row=0;row<11;row++)for(let i=0;i<84;i++){const x=-108+i*2.6+1.3,z=-90+row*17-8.5+(-200%17)+0;if(r()<.7)for(const o of[2.7,7.8])if(r()<.8)cl.push({x,z:Math.floor((z+200)/17)*17-200+o,ry:r()<.5?0:Math.PI,s:.95+r()*.1,a:[r(),x*.8+(Math.floor((z+200)/17)*17-200+o)*.3,0,0]})}
 const cm=mat({col:true,ia:true,vert:`p*=step(A.y,uSw);`,surf:pi.fragmentShader.split('s.ao=1.;')[1].split('\n vec3 oc=shade')[0],extra:{uSw:R.sweep}});R.cars=inst(cg.build(),cm,cl.filter(c=>Math.abs(c.x-10)<128&&Math.abs(c.z)<105),true);G.add(R.cars);
 // ---- taman 1958: pentas cendawan (rekaan semula), bangku, pokok
 R.park=new T.Group();G.add(R.park);{const b=new B();const c=[.78,.76,.70];const pr=[[.9,0],[.8,3],[1,5],[2.6,6.4],[6.5,7.4],[9.5,7.6],[9.7,7.9],[7,8.6],[3,9.2],[0,9.4]];b.add(new T.LatheGeometry(pr.map(a=>new T.Vector2(...a)),28),c,b.m(-20,.9,10));b.cyl(12,12.6,.9,-20,.45,10,[.6,.56,.5],0,0,0,32);for(const[x,z,s]of[[-52,38,.42],[14,-20,.42],[30,42,.36]]){b.add(new T.LatheGeometry(pr.map(a=>new T.Vector2(a[0]*s,a[1]*s)),20),c,b.m(x,0,z))}
  for(let i=0;i<16;i++){const a=i/16*6.283;b.box(2.2,.12,.6,-20+Math.cos(a)*42,.5,10+Math.sin(a)*42,[.35,.22,.12],0,-a+1.57);}for(let i=0;i<20;i++){const a=i/20*6.283;const x=-20+Math.cos(a)*50,z=10+Math.sin(a)*50;b.cyl(.06,.09,4.4,x,2.2,z,[.1,.12,.12]).sph(.3,x,4.6,z,[1.7,1.5,1.2])}
  R.park.add(new T.Mesh(b.build(),mat({col:true,surf:PROP,clip:`if(uSw>vW.x*.8+vW.z*.3)discard;`,extra:{uSw:R.sweep}})));
  const pl=[];for(let i=0;i<110;i++){const x=-20+(r()-.5)*150,z=10+(r()-.5)*130;const c=[[.7,.7,.68],[.5,.12,.1],[.12,.25,.45],[.75,.6,.2]][i&3];pl.push({x,z,ry:r()*6})}const pg=new B().box(.34,.8,.22,0,.4,0,[.12,.12,.14]).box(.42,.62,.24,0,1.1,0,PAINT).sph(.13,0,1.56,0,[.28,.17,.11]);const m2=mat({col:true,ia:true,vert:`p*=step(uSw,(instanceMatrix[3].x*.8+instanceMatrix[3].z*.3));`,surf:cm.fragmentShader.split('s.ao=1.;')[1].split('\n vec3 oc=shade')[0],extra:{uSw:R.sweep}});R.park.add(inst(pg.build(),m2,pl.map(o=>({...o,a:[r(),0,0,0]})),true));
  const tb=[];for(let i=0;i<90;i++){const x=-110+r()*240,z=-95+r()*190;if(Math.hypot(x+20,z-10)<52)continue;const h=6+r()*8;tb.push({x,z,ry:r()*6,s:h,a:[r(),0,0,0]})}
  const g0=G.children.find(o=>o.isInstancedMesh&&o.geometry.attributes.col&&o.count>200);const tgeo=g0.geometry.clone();tgeo.deleteAttribute('iA');const tm=mat({ia:true,col:true,vert:`p*=smoothstep(-4.,4.,(instanceMatrix[3].x*.8+instanceMatrix[3].z*.3)-uSw);`,clip:R.leaf,surf:g0.material.fragmentShader.split('s.ao=1.;')[1].split('\n vec3 oc=shade')[0],extra:{uSw:R.sweep}});R.park.add(inst(tgeo,tm,tb,true))}
 // ---- asas: keratan tanah, dinding cofferdam, rakit, cerucuk
 R.found=new T.Group();G.add(R.found);{
  const soil=new T.PlaneGeometry(3400,900,1,1).translate(0,-450,0);R.found.add(new T.Mesh(soil,mat({side:T.DoubleSide,clip:`if(abs(vP.x)<41.&&vP.y>-29.2)discard;if(length(vW.xz)>uCutR)discard;`,extra:{uCutR:R.cutR},surf:`vec2 q=vP.xy;float w=(fbm(q*vec2(.018,.05))-.5)*16.;float y=-q.y+w;float n=fbm(q*.35),n2=fbm3(q*2.3);
    vec3 a=vec3(.30,.13,.055),b=vec3(.42,.27,.13),c=vec3(.25,.215,.17),d=vec3(.36,.335,.29);vec3 k=mix(a,b,smoothstep(9.,13.,y));k=mix(k,mix(b*.6,c,.5),smoothstep(27.,31.,y));k=mix(k,c,smoothstep(42.,48.,y));k=mix(k,d,smoothstep(62.,70.,y));k=mix(k,vec3(.09,.06,.04),smoothstep(1.,.2,y));
    float bd=gl((y+n*3.)/3.4,.10);float rk=smoothstep(.5,.62,vn(q*.42+w*.1))*smoothstep(38.,60.,y);float st=smoothstep(.66,.74,vn(q*1.1))*smoothstep(4.,12.,y);k*=(.5+.8*n)*(.7+.6*n2);k*=1.-.28*bd;k=mix(k,vec3(.42,.39,.34)*(.4+.9*n2),rk*.55+st*.3);
    float zn=smoothstep(52.,40.,abs(q.x))*smoothstep(-96.,-88.,q.y)*smoothstep(-28.,-30.,q.y)*uDig;k*=mix(.72,.16,zn);s.em+=vec3(.0,.10,.15)*zn*(.35+.4*n);s.alb=k;s.ro=mix(.95,.7,rk);float e=.25;vec2 qq=q*vec2(.5,1.3);float b0=fbm(qq);s.n=normalize(vec3((b0-fbm(qq+vec2(e,0)))*1.5,(b0-fbm(qq+vec2(0,e)))*1.9,1.));k*=.75+.5*vn(q*vec2(1.5,7.));k*=1.-.35*smoothstep(.62,.7,fbm(q*vec2(.05,.9)+3.));s.alb=k;
    float gd=max(gl(q.x/10.,.012),gl(q.y/10.,.012));s.em+=vec3(.03,.6,.85)*gd*.10*uDig;`})));
  const wall=new T.CylinderGeometry(41,41,29,72,1,true,Math.PI/2,Math.PI).translate(0,-14.5,0);R.found.add(new T.Mesh(wall,mat({side:T.DoubleSide,surf:`float a=atan(vP.z,vP.x)*41.;float n=fbm(vec2(a*.3,vP.y*.12));s.alb=vec3(.30,.285,.265)*(.5+.85*n);s.alb*=1.-.45*gl(a/6.,.02);s.alb=mix(s.alb,vec3(.22,.10,.05),smoothstep(.5,.75,fbm3(vec2(a*.6,vP.y*.05)))*.6);s.ro=mix(.9,.35,smoothstep(.6,.7,n));s.n=normalize(s.n+(n-.5)*.3);`})));
  const raft=new T.CylinderGeometry(40.6,40.6,4,64,1,false,Math.PI/2,Math.PI).translate(0,-27,0);const cap=new T.PlaneGeometry(81.2,4).translate(0,-27,0);const rs=`float n=fbm(vW.xz*.25+vW.y);s.alb=vec3(.36,.35,.335)*(.6+.7*n);s.ro=mix(.9,.25,smoothstep(.55,.4,n)*step(.5,vN.y));if(abs(vN.z)>.7){vec2 q=vP.xy;s.alb*=.6+.6*fbm3(q*2.5);vec2 c=vec2(fract(q.x/.9)-.5,fract((q.y+29.)/.5)-.5)*vec2(.9,.5);float dot_=smoothstep(.17,.13,length(c))*step(.5,abs((q.y+27.)/2.));dot_=max(dot_,gl(q.x/2.7,.045));s.alb=mix(s.alb,vec3(.30,.12,.06),dot_);s.em+=vec3(.05,.75,1.)*dot_*.9*step(uDig*90.-45.,1e3)+vec3(.03,.6,.85)*smoothstep(.16,.02,2.-abs(q.y+27.))*1.6;}`;
  const rm=mat({side:T.DoubleSide,surf:rs});R.found.add(new T.Mesh(raft,rm),new T.Mesh(cap,rm));
  const ps=[];let k=0;for(let j=-7;j<=7;j++)for(let i=-8;i<=8;i++){const x=(i+(j&1)*.5)*5.95,z=j*5.95*.866;if(Math.hypot(x,z)<38.2)ps.push([x,z])}R.piles=ps.length;
  const pg=new T.CylinderGeometry(1.1,1.1,60,14).translate(0,-59,0);const half=ps.filter(p=>Math.abs(p[1])<.5),back=ps.filter(p=>p[1]<-.5);
  R.found.add(inst(pg,mat({ia:true,clip:`if(vW.y<-29.-uDig*62.)discard;`,surf:`float n=fbm(vec2(atan(vP.z,vP.x)*2.,vP.y*.35)+vA.x*9.);s.alb=vec3(.40,.385,.36)*(.55+.8*n);s.ro=.85;s.n=normalize(s.n+(n-.5)*.35);s.em+=vec3(.04,.7,1.)*(gl(vP.y/3.,.03)*.5+pow(1.-abs(dot(normalize(cameraPosition-vW),vN)),3.)*.35+smoothstep(4.,0.,vW.y+29.+uDig*62.)*3.);`}),half.map(([x,z])=>({x,y:0,z:.6,a:[r(),0,0,0]})),true));
  const xr=inst(pg,mat({ia:true,add:true,depthTest:false,raw:`if(vW.y<-29.-uDig*62.)discard;float f=pow(1.-abs(dot(normalize(cameraPosition-vW),normalize(vN))),1.5);float pu=smoothstep(5.,0.,abs(fract((vW.y+uTime*26.+vA.x*30.)/62.)*62.-31.));r=vec4(vec3(.03,.55,.85)*(.05+.42*f*f+gl(vP.y/3.,.05)*.16+pu*.16)*(.55+.45*vA.y)*uDig,0.);`}),back.map(([x,z])=>({x,y:0,z,a:[r(),1+z/45,0,0]})),true);xr.renderOrder=6;R.found.add(xr);
  // sangkar tetulang di atas rakit + pekerja
  const rb=new B();for(let i=0;i<60;i++){const x=-34+i*1.16;const l=Math.sqrt(Math.max(0,38*38-x*x));rb.bar(v3(x,-24.6,-.5),v3(x,-24.6,-l),.09,[.27,.12,.07])}for(let i=0;i<30;i++){const z=-.5-i*1.16;const l=Math.sqrt(Math.max(0,38*38-z*z));rb.bar(v3(-l,-24.5,z),v3(l,-24.5,z),.09,[.27,.12,.07])}for(let i=0;i<8;i++){const c=[[13.4,-27],[22,-9],[8,-14],[0,-19]][i%4],sx=i<4?1:-1;for(let k=0;k<14;k++){const a=k/14*6.283;rb.bar(v3(c[0]*sx+Math.cos(a)*1.9,-25,c[1]+Math.sin(a)*1.6),v3(c[0]*sx+Math.cos(a)*1.9,-16-r()*.8,c[1]+Math.sin(a)*1.6),.11,[.30,.13,.07])}for(let k=0;k<6;k++)for(let m=0;m<10;m++){const a=m/10*6.283,b=(m+1)/10*6.283;rb.bar(v3(c[0]*sx+Math.cos(a)*1.95,-24+k*1.3,c[1]+Math.sin(a)*1.65),v3(c[0]*sx+Math.cos(b)*1.95,-24+k*1.3,c[1]+Math.sin(b)*1.65),.07,[.27,.12,.07])}}
  R.found.add(new T.Mesh(rb.build(),pm));R.found.add(inst(wk(1),pi,Array.from({length:46},()=>{const a=Math.PI+r()*Math.PI,d=5+r()*30;return{x:Math.cos(a)*d,y:-24.4,z:Math.sin(a)*d-1,ry:r()*6,a:[r(),0,0,0]}}),true));
  // boom pam konkrit
  const bm=new B();for(const s of[-1,1]){const P=[v3(44*s,3,-14),v3(40*s,24,-15),v3(20*s,27,-17),v3(12*s,8,-18),v3(12*s,-22,-18)];for(let i=0;i<4;i++)bm.bar(P[i],P[i+1],i==3?.22:.5-.08*i,i==3?K:[.72,.12,.05]);bm.box(3,3,9,47*s,1.8,-14,[.7,.7,.68])}R.found.add(new T.Mesh(bm.build(),pm))}
 // ---- kren menara, acuan panjat, paip pam
 R.top=new T.Group();G.add(R.top);{const b=new B();const ring=[[5,-21],[15,-4],[15,4],[5,21],[-5,21],[-15,4],[-15,-4],[-5,-21]];for(let l=0;l<3;l++)for(let i=0;i<8;i++){const a=ring[i],c=ring[(i+1)%8];const k=1.12;const p=v3(a[0]*k,-10+l*5,a[1]*k),q=v3(c[0]*k,-10+l*5,c[1]*k);const m=p.clone().add(q).multiplyScalar(.5),L=p.distanceTo(q),ry=Math.atan2(q.x-p.x,q.z-p.z);b.box(2,.25,L,m.x,m.y,m.z,[.35,.26,.16],0,ry);b.box(.12,4.2,L,m.x*1.055,m.y+2.2,m.z*1.045,l==2?[.60,.33,.03]:[.05,.22,.34],0,ry);b.bar(p.clone().setY(-10+l*5+4.6),q.clone().setY(-10+l*5+4.6),.14,Y)}
   for(let i=0;i<26;i++){const a=r()*6.28;b.bar(v3(Math.cos(a)*11,0,Math.sin(a)*15),v3(Math.cos(a)*11,4.5+r()*2,Math.sin(a)*15),.14,[.3,.13,.07])}for(let i=0;i<8;i++)b.sph(.45,ring[i][0]*1.12,6.4,ring[i][1]*1.12,[4,3.6,2.8],6);
   R.top.add(new T.Mesh(b.build(),pm));const wl=Array.from({length:30},()=>{const a=r()*6.283;return{x:Math.cos(a)*13.5,y:.15,z:Math.sin(a)*18,ry:r()*6,a:[r(),0,0,0]}});R.top.add(inst(wk(1),pi,wl,true));
   R.cranes=[];for(const[x,z,ry,h]of[[-19,-14,.6,34],[19,10,-2.2,46],[-16,18,2.7,26]]){const c=new T.Group();const m=new B();m.lattice(v3(0,-46,0),v3(0,h,0),2.5,[.66,.62,.55],2.8,.2);const j=new B();j.box(3.4,2.6,8,0,1.3,-2,[.62,.10,.05]).box(3.6,2.6,2.4,0,1.4,-6.6,GR).box(1.6,2,1.8,2.3,1.6,1.4,[.05,.07,.09]).lattice(v3(0,2,1),v3(0,40,38),1.7,[.70,.66,.58],2,.15).lattice(v3(0,2,-3),v3(0,13,-6),1.2,[.62,.10,.05],1.8,.14).bar(v3(0,13,-6),v3(0,40,38),.09,K).bar(v3(0,40,38),v3(0,2,38),.08,K).box(1,1.4,1,0,2,38,Y).box(7,.35,1.4,0,.1,38,[.3,.12,.07]).sph(.5,0,40.8,38.6,[7,.5,.15],6);const jm=new T.Mesh(j.build(),pm);jm.position.y=h;c.add(new T.Mesh(m.build(),pm),jm);c.position.set(x,0,z);jm.rotation.y=ry;c.userData={jib:jm,ry};R.top.add(c);R.cranes.push(c)}
   const pp=new T.CylinderGeometry(.28,.28,520,8,1).translate(0,260,0);R.pipe=new T.Mesh(pp,mat({clip:`if(vW.y>uCore)discard;`,surf:`s.alb=vec3(.3,.31,.33);s.me=.7;s.ro=.4;float f=fract((vW.y-uTime*85.)/34.);s.em=vec3(.06,.85,1.)*(smoothstep(.0,.9,f)*smoothstep(1.,.96,f)*7.+.25);`}));R.pipe.scale.set(1.8,1,1.8);R.pipe.position.set(24.6,0,24);G.add(R.pipe)}
 // ---- dron
 const dg=new B();dg.box(1,.34,1.3,0,0,0,[.06,.065,.07]);for(const x of[-1,1])for(const z of[-1,1]){dg.bar(v3(0,0,0),v3(x*1.2,.1,z*1.2),.13,[.08,.08,.09]);dg.add(new T.TorusGeometry(.62,.045,5,18).rotateX(Math.PI/2),[.1,2.4,3.2],dg.m(x*1.2,.2,z*1.2))}dg.sph(.17,0,-.16,.6,[.3,4,5],6);
 R.drones=new T.InstancedMesh(dg.build(),pm,40);R.drones.frustumCulled=false;G.add(R.drones);
 // ---- kenderaan terbang
 const fc=new B();fc.add(new T.SphereGeometry(1,18,10).scale(1.25,.62,3),[.32,.35,.38]).add(new T.SphereGeometry(.8,14,8).scale(1.05,.62,1.7),[.02,.04,.05],fc.m(0,.42,.5)).box(3.8,.09,.9,0,-.05,-1.3,[.25,.27,.3]).box(1.9,.10,.1,0,0,-2.86,[7,.7,.3]).box(1.3,.09,.12,0,.02,2.82,[5,5.5,6]);for(const x of[-1.9,1.9])fc.cyl(.5,.5,.24,x,-.05,-1.3,[.1,2.8,3.8],0,0,0,14);
 R.fly=new T.InstancedMesh(fc.build(),pm,170);R.fly.frustumCulled=false;G.add(R.fly);
 const tg=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,-.5);R.trail=new T.InstancedMesh(tg,mat({add:true,side:T.DoubleSide,raw:`float a=1.-vUv.y;a=vUv.y;float w=pow(1.-abs(vUv.x*2.-1.),2.);r=vec4(vec3(.10,.65,.95)*a*a*w*.9,0.);`}),170);R.trail.frustumCulled=false;R.trail.renderOrder=7;G.add(R.trail);
 // ---- zarah data / debu
 const N=7200;const P=new Float32Array(N*3),A=new Float32Array(N*4);for(let i=0;i<N;i++)A.set([r(),r(),r(),r()],i*4);const g=new T.InstancedBufferGeometry();g.index=new T.PlaneGeometry(1,1).index;g.setAttribute('position',new T.PlaneGeometry(1,1).attributes.position);g.setAttribute('uv',new T.PlaneGeometry(1,1).attributes.uv);g.setAttribute('normal',new T.PlaneGeometry(1,1).attributes.normal);g.setAttribute('iA',new T.InstancedBufferAttribute(A,4));g.instanceCount=N;
 R.pt={value:new T.Vector4(0,300,0,0)};R.pt.type='vec4';R.pcol={value:v3(.05,.7,1)};R.pcol.type='vec3';const pmtl=mat({add:true,ia:true,extra:{uPt:R.pt,uPc:R.pcol},raw:`float d=length(vUv-.5)*2.;r=vec4(uPc*pow(max(1.-d,0.),2.)*uPt.w*(.4+1.6*vA.w)*(.6+.4*sin(uTime*3.+vA.x*60.)),0.);`});
 pmtl.vertexShader=pmtl.vertexShader.replace('vec4 w=modelMatrix*vec4(p,1.);',`float R0=uPt.x;float an=iA.x*6.2831+uTime*(.05+.12*iA.w)*(iA.y>.5?1.:-1.);float hh_=fract(iA.y+uTime*(.02+.03*iA.z))*uPt.y;float rr_=R0*(.35+1.3*iA.z*iA.z);vec4 w=vec4(cos(an)*rr_,hh_+uPt.z,sin(an)*rr_,1.);vec4 vq=viewMatrix*w;float sz=clamp(-vq.z*.0022,.10,1.1)*(.5+iA.w);vq.xy+=position.xy*sz*2.;`).replace(/vW=w\.xyz;.*$/s,'vW=w.xyz;vN=vec3(0,1,0);gl_Position=projectionMatrix*vq;}');
 R.parts=new T.Mesh(g,pmtl);R.parts.frustumCulled=false;R.parts.renderOrder=8;G.add(R.parts);
}
