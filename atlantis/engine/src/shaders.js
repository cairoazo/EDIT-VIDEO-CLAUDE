export const COMMON=/*glsl*/`precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
vec2 dirUV(vec3 d){return vec2(atan(d.z,d.x)/(2.*PI)+.5,sqrt(sat(d.y)));}
float ign(vec2 p,float f){p+=5.588238*f;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
export const FSV=`precision highp float;in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
// ---- tileable noise: r fbm, g cell-edge (cracks), b fine grain, a low fbm
export const NOISEF=COMMON+/*glsl*/`in vec2 uv;out vec4 o;
float ph(vec2 i,float P,float s){return h2(mod(i,P)+s);}
float pn(vec2 p,float P,float s){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(ph(i,P,s),ph(i+vec2(1,0),P,s),f.x),mix(ph(i+vec2(0,1),P,s),ph(i+1.,P,s),f.x),f.y);}
float pf(vec2 u,float P,float s,int n){float v=0.,a=.5;for(int i=0;i<n;i++){v+=a*pn(u*P,P,s+float(i)*17.);P*=2.;a*=.5;}return v/(1.-a*2.+.5);}
float cell(vec2 u,float P,float s){vec2 p=u*P,i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 r=g+vec2(ph(i+g,P,s),ph(i+g,P,s+7.))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
void main(){vec2 w=uv+.02*vec2(pf(uv,8.,3.,4),pf(uv,8.,9.,4));o=vec4(pf(uv,6.,1.,8),min(cell(w,7.,2.),cell(w,17.,5.)*1.7+.05),pf(uv,96.,4.,4),pf(uv,3.,11.,5));}`;
// ---- tileable ocean spectrum: rg slope, b height
export const WAVEF=COMMON+/*glsl*/`in vec2 uv;out vec4 o;void main(){vec2 g=vec2(0);float h=0.;for(int i=0;i<110;i++){float f=float(i);float a=(h1(f+.3)-.5)*2.6+.5;float m=2.+38.*pow(h1(f+9.1),1.8);vec2 k=floor(vec2(cos(a),sin(a))*m+.5);float l=max(length(k),1.);float A=.9*pow(l,-1.55);float p=dot(k,uv)*2.*PI+h1(f+5.7)*6.283;float s=sin(p);float c=cos(p);h+=A*s;g+=A*c*k*2.*PI*.11;}o=vec4(g,h,1.);}`;
// ---- sky + raymarched clouds into panorama (u=azimuth, v=sqrt(elev))
export const SKYF=COMMON+/*glsl*/`in vec2 uv;out vec4 o;
uniform vec3 uSun,uZen,uHor,uSunC,uCloudLit,uCloudDark;uniform float uCover,uDens,uCBase,uCTop,uHaze,uStorm,uCScale;
float cf(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.13+vec3(3.1,1.7,9.2);a*=.5;}return s;}
float den(vec3 p){float h=(p.y-uCBase)/(uCTop-uCBase);if(h<0.||h>1.)return 0.;vec3 q=p*uCScale;float b=vn(q*.23+7.)*.55+vn(q*.09+2.)*.45;float c=cf(q);float cov=mix(.72,.18,sat(uCover*.62+(b-.5)*1.3));float d=c*1.03-cov-h*h*.32*(1.-uStorm*.7)-.12*smoothstep(.12,0.,h);return sat(d*3.6)*uDens;}
void main(){float az=(uv.x-.5)*2.*PI;float y=uv.y*uv.y;float r=sqrt(1.-y*y);vec3 d=vec3(cos(az)*r,y,sin(az)*r);
 float mu=dot(d,uSun);vec3 c=mix(uHor,uZen,pow(sat(y*1.25),.42));float hz=exp(-y*9.);c=mix(c,uHor*1.12,hz*uHaze);
 c+=uSunC*(.022*pow(sat(mu),6.)+.07*pow(sat(mu),48.)*(1.-uStorm)+hz*.03*pow(sat(mu*.5+.5),4.));c+=uSunC*smoothstep(.99985,.99994,mu)*22.*(1.-uStorm);
 float T=1.;vec3 L=vec3(0);if(y>.012){float t0=uCBase/y,t1=min(uCTop/y,t0+uCScale*0.+26000.);const int NS=72;float dt=(t1-t0)/float(NS);float t=t0+dt*h2(uv*vec2(6144.,1536.));float ph=mix(.75+.25*mu*mu,1.6*pow(sat(mu),9.)+.65,.55);
  for(int i=0;i<NS;i++){vec3 p=d*t;float k=den(p);if(k>.003){float s=0.;vec3 q=p;for(int j=0;j<5;j++){q+=uSun*(uCTop-uCBase)*.085;s+=den(q);}float hh=(p.y-uCBase)/(uCTop-uCBase);float be=exp(-s*1.25)*.85+.15*exp(-s*.3);float pw=1.-exp(-k*5.);vec3 l=uCloudLit*be*ph*mix(.6,1.,pw)+mix(uCloudDark,uZen*1.6+uHor*.35,hh*(1.-uStorm*.6))*(.55+.45*hh);if(uStorm>.5){float q1=vn(p*uCScale*.9+3.)*.6+vn(p*uCScale*2.7)*.4;l*=.25+2.6*q1*q1*q1*1.9;}float a=1.-exp(-k*dt*.0042);float fog=exp(-t*.000028*(1.+uHaze));l=mix(c,l,fog);L+=T*a*l;T*=1.-a;if(T<.012)break;}t+=dt;}
  float cir=0.;vec2 q=d.xz/(y+.12);cir=smoothstep(.5,.85,cf(vec3(q*vec2(.9,2.6),3.)))*.28*(1.-uStorm)*smoothstep(.03,.25,y);c=mix(c,uCloudLit*.85+uHor*.2,cir);}
 o=vec4(c*T+L,1.);}`;
// =============== GEOMETRY ===============
export const GV=/*glsl*/`precision highp float;precision highp int;
in vec3 position,normal;in float aMat;in vec4 aPart,iPos,iScl,iTint,iAnim;
uniform mat4 uVP;uniform float uT,uGrav,uQuake,uSink,uDoor,uSea;
out vec3 vW,vM,vN,vL,vP;out vec4 vC;flat out float vMat;out float vS;
float hh(float n){return fract(sin(n*91.7)*4375.85);}
mat3 rot(vec3 a,float t){float s=sin(t),c=cos(t),k=1.-c;return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k);}
vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
void main(){vec3 p=position*iScl.xyz,n=normalize(normal/max(abs(iScl.xyz),1e-4)*sign(iScl.xyz)),pc=aPart.xyz*iScl.xyz;int k=int(iAnim.x+.5);
 vM=p;vL=n;vP=pc;vS=iScl.w+aPart.w*.37;vMat=aMat;vC=vec4(iTint.rgb,1.);vec3 o=iPos.xyz;float a=iPos.w;float sd=iScl.w*61.;
 if(uQuake>0.&&k<2){p.xz+=vec2(sin(uT*41.+sd),cos(uT*37.+sd*1.3))*.0022*uQuake*max(p.y,0.);}
 if(iTint.w<1e5){float d0=uT-iTint.w;float dt=d0-aPart.w*.75-(1.-hh(aPart.w))*.35-length(pc.xz-vec2(-12.,24.))*.034;if(dt>0.){float g=9.8*uGrav,H=max(pc.y-.6,0.);float tf=sqrt(2.*H/g);float tt=min(dt,tf);vec3 ax=normalize(vec3(hh(aPart.w+1.),hh(aPart.w+2.)*.3,hh(aPart.w+3.))-vec3(.5,.0,.5)+.001);float w=(hh(aPart.w+4.)*1.6+.35)*uGrav;mat3 R=rot(ax,tt*w);p=R*(p-pc)+pc;n=R*n;p.y-=.5*g*tt*tt;p.xz+=(vec2(hh(aPart.w+5.),hh(aPart.w+6.))-.5)*7.*tt*uGrav;}
  if(d0>0.){float s=smoothstep(0.,9.,d0)*uSink;p.y-=s;float tl=smoothstep(0.,7.,d0)*.16*(hh(sd)-.3);p.x+=p.y*tl;}}
 vec3 W;
 if(k==1){float R=iAnim.y,th=a-p.x/R,r=R+p.z,c=cos(th),s=sin(th);W=o+vec3(r*c,p.y,r*s);n=n.x*vec3(s,0,-c)+vec3(0,n.y,0)+n.z*vec3(c,0,s);vM.x+=iAnim.z;}
 else if(k==2){float th=a+uT*iAnim.z,r=iAnim.y;float dir=th+(iAnim.z>0.?0.:PI_);float hd=-dir-(iAnim.w>.5?1.5707963:0.);if(iAnim.w>.5){float ro=.035*sin(uT*.9+sd);p=rot(vec3(1,0,0),ro)*p;n=rot(vec3(1,0,0),ro)*n;p.y+=.12*sin(uT*.7+sd);}else{p.y+=abs(sin(uT*7.+sd))*.05*step(1e-5,abs(iAnim.z));p.x+=0.;}
   p=ry(p,hd);n=ry(n,hd);W=o+p+vec3(r*cos(th),0.,r*sin(th));}
 else if(k==4){float R=iAnim.y,ph=uT*iAnim.z/R+sd;p.z+=sin(p.x*7./iScl.x-uT*11.+sd)*.09*iScl.x*(.55-p.x/iScl.x);vec3 q=vec3(cos(ph)*R,sin(ph*1.7+sd)*iAnim.w,sin(ph)*R*.8);p=ry(p,-ph-1.5707963);n=ry(n,-ph-1.5707963);W=o+q+p;}
 else if(k==5){float sg=position.x>0.?1.:-1.;float lg=smoothstep(-.25,-.6,position.z);float an=.09*sin(uT*2.6+sg*1.57+sd)*lg;vec3 h=vec3(p.x,0,-.3*iScl.z);mat3 R=rot(vec3(1,0,0),an+.08*sin(uT*2.6+sg*1.57+sd-1.)*smoothstep(-.7,-1.5,position.z));p=mix(p,R*(p-h)+h,step(.01,lg));n=R*n;float pt=iAnim.w;p=rot(vec3(1,0,0),pt)*p;n=rot(vec3(1,0,0),pt)*n;p=ry(p,a);n=ry(n,a);vec3 f=ry(rot(vec3(1,0,0),pt)*vec3(0,0,1),a);W=o+p+f*iAnim.y*uT+vec3(0,.08*sin(uT*.8+sd),0);}
 else{
  if(k==3||k==6){float ro=iAnim.z*(1.+uSea)*sin(uT*.8+sd),pi2=iAnim.z*(.7+uSea)*sin(uT*.63+sd*1.7);mat3 R=rot(vec3(1,0,0),ro)*rot(vec3(0,0,1),pi2);p=R*p;n=R*n;p.y+=(.12+uSea*1.4)*sin(uT*.6+sd)*step(1e-4,iAnim.z);}
  if(k==7){p.x+=sin(uT*1.1+sd+o.x*.3)*.16*p.y*p.y/iScl.y;p.z+=cos(uT*.8+sd)*.07*p.y*p.y/iScl.y;}
  if(k==8)a+=uDoor*iAnim.y;
  p=ry(p,a);n=ry(n,a);W=o+p;if(k==3||k==6)W+=ry(vec3(1,0,0),a)*iAnim.y*uT;}
 vW=W;vN=n;gl_Position=uVP*vec4(W,1.);}`.replace('PI_','3.14159265');
export const GF_DEPTH=`precision highp float;out vec4 o;void main(){o=vec4(1.);}`;
export const GF=COMMON+/*glsl*/`
in vec3 vW,vM,vN,vL,vP;in vec4 vC;flat in float vMat;in float vS;
layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;
uniform sampler2D uN,uGly;uniform vec3 uCam;uniform float uT,uGrowth,uCrack,uWet,uSnowSand,uCity,uOrn;
#define N(u) texture(uN,u)
vec2 suv(vec3 m,vec3 n){vec3 a=abs(n);return a.y>.68?m.xz:(a.x>a.z?m.zy:m.xy);}
float fw;
float blk(vec2 u,vec2 s,out float id){float r=floor(u.y/s.y);u.x+=mod(r,2.)*.5*s.x+h1(r)*s.x*.3;vec2 c=floor(u/s),f=fract(u/s)*s;id=h2(c+.5);float d=min(min(f.x,s.x-f.x),min(f.y,s.y-f.y));float w=.022+fw;return mix(1.,mix(.35,1.,smoothstep(0.,w,d)),sat(1.4-fw*5./s.y));}
void main(){int m=int(vMat+.5);vec3 n=normalize(vN),l=normalize(vL);{vec3 q=cross(dFdx(vW),dFdy(vW));if(dot(q,vW-uCam)>0.)q=-q;if(dot(q,n)<0.)n=-n;}fw=length(fwidth(vM))*.6;vec2 u=suv(vM+vS*7.,l);vec4 a=N(u*.07),b=N(u*.61+.3);vec4 lo=N(u*.013+.1);
 vec3 c=vec3(.6);float ro=.7,me=0.,h=0.,em=0.,tr=0.,ao=1.,id=0.;bool stone=false;float grime=sat(a.r*1.6-.35);
 float str=N(vec2(u.x*.21,u.y*.018)).r;bool side=abs(l.y)<.5;
 if(m==0||m==23||m==16||m==31||m==24||m==17&&false){ // marble family
  float v=1.-smoothstep(.0,.13,abs(a.r-.5+.18*(b.r-.5)));c=mix(vec3(.70,.65,.565),vec3(.47,.43,.38),v*.45);c*=.86+.26*b.r;c=mix(c,vec3(.52,.40,.27),sat(lo.r*1.5-.55)*.42);ro=.46+.3*b.r;h=b.r*.012+b.b*.004;stone=true;
  if(side)c*=mix(1.,.62,smoothstep(.48,.72,str)*.75);
  if(m==0){float k=blk(u,vec2(2.6,1.1),id);c*=mix(.55,1.,k)*(.9+.18*id);h+=k*.02;}
  if(m==23){vec2 q=vM.xz-vP.xz;float an=atan(q.y,q.x);float fl=abs(fract(an*20./(2.*PI))-.5)*2.;float fd=sat(1.3-fw*9.);h+=-pow(fl,3.)*.055*fd*max(1.,length(q)*.9);c*=mix(1.,.74+.26*(1.-fl*fl*fl),fd);}
  if(m==16||m==31){vec2 q=side?u:u;float S=m==16?1.9:3.4;vec2 g=q/S;vec2 gi=floor(g),gf=fract(g);float gl=0.;if(uOrn>0.){vec2 cell=vec2(mod(floor(h2(gi)*16.),4.),floor(h2(gi+3.7)*4.));gl=texture(uGly,(cell+clamp(gf,.03,.97))/vec2(4.,8.)+vec2(0.,m==16?0.:.5)).r;}float fd=sat(1.5-fw*3.);h+=gl*.09*fd;c=mix(c,mix(c*.6,vec3(.95,.66,.25),gl*.9),.75*fd+.18);me=gl*.75*fd;ro=mix(ro,.33,gl);c*=.8+.3*gl;}
  if(m==24){float S=3.2;vec2 q=vW.xz/S;vec2 f=abs(fract(q)-.5);float ch=mod(floor(q.x)+floor(q.y),2.);c=mix(vec3(.72,.67,.58),vec3(.07,.10,.13),ch)*(.75+.5*a.r)+(1.-ch)*-v*.12;c=mix(c,vec3(.85,.6,.25),smoothstep(.475,.482,max(f.x,f.y)));ro=.1+.14*b.r;h*=.15;stone=false;}
 }else if(m==1){c=mix(vec3(.72,.64,.52),vec3(.66,.46,.32),h1(floor(vS*37.)))*vC.rgb;c*=.8+.32*b.r;c=mix(c,c*vec3(.62,.53,.43),smoothstep(.45,.75,str)*.6);h=b.r*.02;ro=.9;
  if(side){vec2 cs=vec2(2.7,3.1);vec2 q=vec2(u.x,vM.y-.1);vec2 ci=floor(q/cs),f=(fract(q/cs)-vec2(.5,.52))*cs;float r=h2(ci+floor(vS*91.));vec2 hw=vec2(.42,.68);vec2 d2=abs(f)-hw;float d=max(d2.x,d2.y);float w=fw+.015;if(r>.26){float fr=smoothstep(.17+w,.17-w,d)*smoothstep(-w,w,d);c=mix(c,vec3(.80,.74,.63),fr*.85);h+=fr*.05;float in_=smoothstep(w,-w,d);vec3 wi=r>.72?vec3(.16,.23,.24)*(.7+.3*step(.5,fract(f.y*7.))):vec3(.035,.028,.024);wi*=mix(1.,.35,smoothstep(.1,.6,f.y));c=mix(c,wi,in_);h-=in_*.12;}
   c*=mix(.6,1.,smoothstep(0.,1.1,vM.y));}
 }else if(m==2){vec2 q=u;float an=abs(l.x)>abs(l.z)?vM.z:vM.x;float up=vM.y*3.4;float rr=fract(an/.42);float fd=sat(1.5-fw*4.);float row=fract(up/1.35);float idt=h2(vec2(floor(an/.42),floor(up/1.35)));h=(sin(rr*PI)*.07+row*.035)*fd;c=mix(vec3(.52,.21,.11),vec3(.68,.36,.19),mix(.5,idt,fd))*vC.rgb;c*=.72+.45*a.r;c*=mix(1.,.55+.45*sin(rr*PI),fd);c=mix(c,vec3(.27,.25,.19),sat(lo.r*2.-.95)*.6);ro=.85;
 }else if(m==3||m==11){me=1.;c=m==3?vec3(1.,.70,.28):vec3(.98,.40,.17);float pat=smoothstep(.45,.75,a.r+.2*b.r);c*=mix(1.,.62,pat*.7);ro=.2+.22*b.r+.18*pat;vec2 q=vM.y>-1e3?vec2(atan(vM.z-vP.z,vM.x-vP.x)*12./(2.*PI)*2.,vM.y*.55):u;float rb=length(vM.xz-vP.xz)>2.5?1.:0.;float sm=smoothstep(.47,.5,abs(fract(q.x)-.5))*rb;h=b.r*.006-sm*.04;c*=1.-.45*sm;
  if(m==11){float k=blk(u,vec2(2.2,1.6),id);h+=k*.03;c*=mix(.5,1.,k)*(.8+.35*id);}
 }else if(m==4||m==18){me=.92;float pt=sat((a.r-.45)*3.2+(str-.5)*1.2);c=mix(vec3(.72,.43,.2),vec3(.20,.36,.30),pt*.6);me*=1.-pt*.5;ro=.32+.3*pt+.12*b.r;h=b.r*.008;
  if(m==18){vec2 S=vec2(2.4,2.4);vec2 g=fract(u/S),gi=floor(u/S);vec2 e=min(g,1.-g);float fr=smoothstep(.09,.07,min(e.x,e.y));vec2 cell=vec2(mod(gi.x+gi.y*3.+16.,4.),mod(gi.y+gi.x*2.+16.,4.));float gl=texture(uGly,(cell+clamp((g-.12)/.76,.02,.98))/vec2(4.,8.)+vec2(0.,.5)).r*(1.-fr);float fd=sat(1.4-fw*2.);h+=(gl*.1+fr*.07)*fd;c*=.62+.6*max(gl,fr);c=mix(c,vec3(1.,.67,.27),.55*max(gl*.8,fr*.6));}
 }else if(m==5){float k=blk(u,vec2(2.1,.95),id);c=mix(vec3(.54,.44,.32),vec3(.72,.62,.47),id*.7+a.r*.3)*(.62+.62*b.r)*vC.rgb;c*=mix(.45,1.,k);h=k*.035+b.r*.03+a.r*.03;c=mix(c,vec3(.33,.27,.2),smoothstep(.42,.74,str)*.55);ro=.88;stone=true;
 }else if(m==6){vec3 q=vW;vec4 r1=N(q.xz*.016),r2=N(vec2(q.x+q.z,q.y*1.8)*.03),r3=N(vec2(q.x-q.z*.7,q.y)*.17);float s=mix(r2.r,r1.r,sat(n.y));c=mix(vec3(.21,.18,.15),vec3(.52,.43,.33),s*.9+r3.r*.35-.1);h=(r2.r*.9+r3.r*.32+r3.b*.06)*1.1;c*=.6+.7*r3.r;c*=mix(1.,.55,smoothstep(.12,.0,r2.g));float vg=smoothstep(.55,.8,n.y+(r1.r-.5)*.9)*smoothstep(2.5,7.,vW.y)*(1.-uGrowth);c=mix(c,mix(vec3(.10,.13,.045),vec3(.24,.23,.09),r3.r),vg);ro=.93;stone=true;
 }else if(m==29){vec4 r1=N(vW.xz*.0006),r2=N(vW.xz*.0041),r3=N(vW.xz*.023);float s=sat(r2.r*.6+r3.r*.55);vec3 gr=mix(vec3(.085,.095,.040),vec3(.27,.235,.115),s);vec4 gv=N(vW.xz*.0125);float grv=smoothstep(.50,.60,r2.a+.35*(gv.r-.5))*smoothstep(.45,.6,gv.r+.25*(r3.b-.5)+.08);gr=mix(gr,vec3(.035,.052,.02)*(.7+.8*r3.b),grv*.85);float fld=N(floor(vW.xz/90.)*.137).b;gr*=.82+.36*fld*smoothstep(3600.,1800.,length(vW.xz));vec3 rk=mix(vec3(.24,.20,.165),vec3(.50,.43,.35),s);float k=smoothstep(.62,.82,n.y+(r2.r-.5)*.5-.0002*vW.y);c=mix(rk,gr,k);c=mix(c,vec3(.62,.55,.42),smoothstep(9.,2.,vW.y));h=(r2.r*14.+r3.r*4.);ro=.95;
 }else if(m==7){float r=h1(vS*13.7);vec4 q=N(vW.xz*.31+vW.y*.17),q2=N(vec2(vW.x+vW.y,vW.z-vW.y)*1.3);c=mix(vec3(.05,.095,.028),vec3(.17,.19,.06),r*.6+q.r*.5)*vC.rgb;c*=.45+1.*q2.r;h=(q.r*.35+q2.r*.3)*sat(1.3-fw*.5);ao=mix(.55,1.,sat(q2.r*1.6-.2));ro=.8;tr=.35;
 }else if(m==8){float R=length(vW.xz),A=atan(vW.z,vW.x)*R;vec2 g=vec2(R,A);if(uCity<.5)g=vW.xz;vec4 gr=N(vW.xz*.045);float st=1.;if(uCity>.5){float rr=abs(fract((R-uCity)/27.)-.5)*27.;float aa=abs(fract(atan(vW.z,vW.x)*24./(2.*PI)+.5)-.5)*2.*PI*R/24.;st=max(smoothstep(4.4,3.8,rr),smoothstep(6.4,5.8,aa));if(abs(l.y)<.5||(R>1123.&&R<1141.)||(R>857.&&R<874.)||(R>624.&&R<638.)||(R>441.&&R<458.)||(R>290.&&R<301.))st=1.;}
   float k=blk(vW.xz,vec2(1.5,1.1),id);vec3 pv=mix(vec3(.55,.48,.38),vec3(.69,.62,.51),id)*(.7+.5*b.r)*mix(.55,1.,k);vec3 gd=mix(mix(vec3(.42,.34,.22),vec3(.13,.17,.055),smoothstep(.35,.62,gr.r)),vec3(.3,.27,.13),b.r*.4);c=mix(gd,pv,st);h=mix(gr.r*.1+b.r*.1,k*.025,st);ro=.9;stone=uCity<.5;
 }else if(m==9){float g=N(vec2(u.x*.09,u.y*1.7)).r;float pl=fract(u.y/.32);c=mix(vec3(.17,.10,.055),vec3(.40,.27,.155),g)*vC.rgb;float sm=smoothstep(.0,.07+fw,min(pl,1.-pl));c*=mix(1.,mix(.4,1.,sm),sat(1.3-fw*5.));h=g*.012+sm*.01;ro=.75;
 }else if(m==33){float s=h1(floor(vS*313.));c=mix(vec3(.025,.018,.014),vec3(.16,.09,.045),s*s);h=N(vec2(vM.x*4.,vM.y*.8)).r*.02;ro=.6;
 }else if(m==32){float g=N(vec2((u.x+u.y)*.9,(u.x-u.y)*.12)).r;c=mix(vec3(.15,.095,.055),vec3(.36,.25,.155),g)*(.6+.7*b.r);h=g*.02;ro=.85;
 }else if(m==10){float s=h1(floor(vS*53.));vec3 dy=s<.3?vec3(.52,.10,.07):(s<.55?vec3(.10,.22,.36):vec3(.62,.50,.27));c=vec3(.80,.72,.57);float st=step(.5,fract(vM.z/3.4+.25));c=mix(c,dy,st*step(.2,s)*.9);c*=.75+.35*b.r;h=a.r*.12;ro=.9;tr=.55;
 }else if(m==12){float k=blk(u,vec2(.7,.5),id);c=mix(vec3(.02,.12,.36),vec3(.05,.30,.52),id)*(.7+.6*a.r);c=mix(c,vec3(.9,.65,.3),.5*(1.-k));ro=.2;h=k*.01;
 }else if(m==13){float s=h1(floor(vS*977.));c=s<.35?vec3(.62,.56,.46):(s<.5?vec3(.36,.105,.07):(s<.65?vec3(.12,.21,.34):(s<.8?vec3(.58,.41,.16):vec3(.32,.22,.14))));c*=.75+.4*b.r;h=b.r*.012+b.b*.004;c=mix(c,mix(vec3(.55,.1,.06),vec3(.75,.55,.2),h1(floor(vS*77.))),step(.5,h1(floor(vS*51.)))*smoothstep(.02,.012,min(abs(vM.y-.60),abs(vM.y-.15))));ro=.92;tr=.1;
 }else if(m==14){c=mix(vec3(.50,.30,.19),vec3(.27,.145,.085),h1(floor(vS*131.)))*(.85+.3*b.r);ro=.55;
 }else if(m==15){vec4 r1=N(vW.xz*.021),r2=N(vW.xz*.13);float rp=sin(vW.x*2.4+vW.z*1.1+r1.r*13.)*.5+.5;c=mix(vec3(.50,.45,.33),vec3(.70,.63,.48),r2.r)*(.75+.4*r1.r);h=rp*.05+r2.r*.1+r1.r*.4;ro=.95;
 }else if(m==17){me=1.;c=vec3(.95,.42,.19);vec2 q=vM.xz-vP.xz;float an=atan(q.y,q.x)/(2.*PI)*28.;vec2 g=vec2(an,vM.y*3.6);vec2 gi=floor(g);vec2 cell=vec2(floor(h2(gi)*4.),floor(h2(gi+9.1)*4.));float gl=texture(uGly,(cell+clamp((fract(g)-.1)/.8,.03,.97))/vec2(4.,8.)).r*step(.12,h2(gi+4.));float ln=smoothstep(.05,.02,abs(fract(g.y)-.02));h=-gl*.05-ln*.02;c*=mix(1.,.16,max(gl*.92,ln*.6));ro=.24+.2*b.r+gl*.3;em=0.;
 }else if(m==19){c=vec3(.018,.02,.024)*(1.+b.r);ro=.42;h=b.r*.004;if(vM.z>.7&&vM.y>-.02){c=vec3(.05,.12,.15);ro=.06;}
 }else if(m==20){c=vec3(.86,.56,.05)*(.7+.4*b.r);ro=.35;
 }else if(m==21){c=vec3(1.,.38,.09);em=.22*(.75+.25*sin(uT*17.+vS*40.));
 }else if(m==28){c=vec3(.85,.95,1.);em=1.;
 }else if(m==22){me=1.;c=vec3(.76,.77,.76)*(.7+.4*a.r);ro=.3+.2*b.r;float k=blk(u,vec2(2.2,1.4),id);c*=mix(.55,1.,k);h=k*.02;
 }else if(m==25){vec2 S=vec2(3.);vec2 g=abs(fract(vW.xz/S)-.5);float q=max(g.x,g.y);float f1=smoothstep(.40,.42,q),f2=smoothstep(.27,.29,q);c=mix(vec3(.05,.12,.24),vec3(.80,.74,.62),f2);c=mix(c,vec3(1.,.69,.3),f1);me=f1;ro=.35;h=f1*.25+f2*.12;float st=smoothstep(.12,.08,length(fract(vW.xz/S)-.5));c=mix(c,vec3(1.,.75,.35),st);me=max(me,st);
 }else if(m==26){float s=sat(vL.y*.5+.5);c=mix(vec3(.62,.70,.72),vec3(.06,.14,.19),s*s)*vC.rgb;c=mix(c,vec3(.8,.6,.12),smoothstep(.06,.0,abs(vM.y/.17-.12))*.35);ro=.25;me=.3;
 }else if(m==27){c=mix(vec3(.05,.08,.03),vec3(.16,.22,.06),sat(vM.y*.5))*vC.rgb;ro=.8;tr=.4;
 }else if(m==30){float s=h1(floor(vS*31.));c=s<.3?vec3(.42,.13,.10):(s<.55?vec3(.46,.29,.13):(s<.8?vec3(.36,.22,.2):vec3(.5,.45,.33)));c*=.6+.7*b.r;h=b.r*.05;ro=.9;}
 if(m==0||m==1||m==5||m==16||m==23||m==31){vec4 w1=N(u*.031+vS),w2=N(u*.19+.7);float dk=smoothstep(.46,.68,w1.r*.65+w2.r*.4);c*=mix(1.,.60,dk*.8);c=mix(c,c*vec3(1.05,.93,.76),smoothstep(.42,.6,w1.a));c*=mix(vec3(.62,.58,.5),vec3(1.),smoothstep(-.2,2.6,vM.y+w2.r*1.6-.8));h+=w2.r*.02;}
 if(stone&&uCrack>0.){vec4 ck=N(u*.055+vS);float w=.012+.05*uCrack;float k=smoothstep(w,w*.25,ck.g)*smoothstep(1.-uCrack,1.-uCrack+.18,ck.a*.9+.25);c*=1.-.9*k;h-=k*.12;ro=mix(ro,1.,k);}
 if(uGrowth>0.&&m!=15&&m!=19&&m!=20&&m!=26&&m!=28&&m!=30&&m!=27){vec4 g1=N(vW.xz*.05+vW.y*.031),g2=N(vec2(vW.x+vW.z,vW.y-vW.z*.3)*.33);float k=sat((g1.r+g2.r*.6-.62)*3.+.35)*uGrowth;vec3 al=mix(vec3(.07,.085,.05),vec3(.22,.21,.13),g2.r);al=mix(al,vec3(.27,.13,.10),smoothstep(.6,.72,g1.a)*.6);c=mix(c*vec3(.74,.78,.70),al,k*.82);me*=1.-k*.85;ro=mix(max(ro,.5),.95,k);h+=k*g2.r*.12+g2.b*.02;float sd=smoothstep(.45,.85,n.y+(g2.r-.5)*.5);c=mix(c,vec3(.52,.48,.37)*(.7+.5*g2.r),sd*.75*uGrowth);me*=1.-sd*.8;}
 if(uWet>-90.){float w=smoothstep(uWet+2.4,uWet+.2,vW.y+a.r);if(m!=3&&m!=7){c*=mix(1.,.42,w);ro=mix(ro,.22,w*.8);c=mix(c,vec3(.07,.09,.04),w*smoothstep(uWet+1.,uWet-.3,vW.y)*.6);}}
 vec3 dx=dFdx(vW),dy=dFdy(vW);vec3 r1=cross(dy,n),r2=cross(n,dx);float dt=dot(dx,r1);float bh=1.;vec3 nn=normalize(abs(dt)*n-sign(dt)*(dFdx(h)*r1+dFdy(h)*r2)*bh+1e-9*n);nn=normalize(mix(nn,n,sat(fw*.9-.25)));
 o0=vec4(max(c,0.),me);o1=vec4(nn,clamp(ro,.05,1.));o2=vec4(em,tr,ao,1.);}`;
// =============== LIGHTING ===============
export const LIB=/*glsl*/`
uniform sampler2D uSky,uSh0,uSh1,uSh2,uN,uWv;uniform mat4 uSM0,uSM1,uSM2;uniform vec3 uSun,uSunC,uCam,uAmb,uGndC,uFogC,uFogS;uniform float uFrame,uT,uUnder,uSurf,uIndoor,uSkyRot,uSkyI,uFlash,uFogD,uFogH,uCloudSh;uniform vec3 uAbs;uniform vec4 uSB;
vec3 sky(vec3 d,float lod){float c=cos(uSkyRot),s=sin(uSkyRot);vec3 q=vec3(c*d.x+s*d.z,d.y,-s*d.x+c*d.z);vec3 k=textureLod(uSky,dirUV(q),lod).rgb*uSkyI;return k+uFlash*vec3(.55,.65,.9)*(.35+.65*sat(k.b*4.));}
float shs(sampler2D S,mat4 M,vec3 W,float bias,float rad,float r){vec4 q=M*vec4(W,1.);vec3 p=q.xyz*.5+.5;if(any(lessThan(p.xy,vec2(.004)))||any(greaterThan(p.xy,vec2(.996)))||p.z>1.)return -1.;float s=0.;float a=r*6.283;for(int i=0;i<6;i++){float f=(float(i)+.5)/6.;float t=a+float(i)*2.4;vec2 o=vec2(cos(t),sin(t))*sqrt(f)*rad;s+=step(p.z-bias,textureLod(S,p.xy+o,0.).r);}return s/6.;}
float shadow(vec3 W,float r){float s=shs(uSh0,uSM0,W,uSB.x,.0007,r);if(s<0.)s=shs(uSh1,uSM1,W,uSB.y,.0006,r);if(s<0.)s=shs(uSh2,uSM2,W,uSB.z,.0005,r);return s<0.?1.:s;}
float sh1(vec3 W){vec4 q=uSM0*vec4(W,1.);vec3 p=q.xyz*.5+.5;if(all(greaterThan(p.xy,vec2(0)))&&all(lessThan(p.xy,vec2(1))))return step(p.z-uSB.x,textureLod(uSh0,p.xy,0.).r);q=uSM1*vec4(W,1.);p=q.xyz*.5+.5;if(all(greaterThan(p.xy,vec2(0)))&&all(lessThan(p.xy,vec2(1))))return step(p.z-uSB.y,textureLod(uSh1,p.xy,0.).r);q=uSM2*vec4(W,1.);p=q.xyz*.5+.5;if(all(greaterThan(p.xy,vec2(0)))&&all(lessThan(p.xy,vec2(1))))return step(p.z-uSB.z,textureLod(uSh2,p.xy,0.).r);return 1.;}
float cloudSh(vec3 W){if(uCloudSh<=0.)return 1.;vec2 q=(W.xz-uSun.xz/max(uSun.y,.1)*W.y)*.00023+uT*.0009;float k=smoothstep(.44,.62,textureLod(uN,q,0.).a);return 1.-uCloudSh*k;}
float caus(vec2 p){vec2 w=vec2(textureLod(uN,p*.031+uT*.006,1.).r,textureLod(uN,p*.031+.5-uT*.007,1.).r)*2.2;float a=textureLod(uN,(p*.071+w*.07)+uT*.004,0.).g,b=textureLod(uN,(p*.061-w*.07)*1.31-uT*.005,0.).g;return pow(sat(1.-min(a,b)*2.),4.)*1.05+.62;}
float beam(vec3 p){vec2 q=p.xz-uSun.xz/max(uSun.y,.2)*(p.y-uSurf);float a=textureLod(uN,q*.0115+uT*.0011,1.5).r,b=textureLod(uN,q*.027-uT*.0017,1.5).r;return smoothstep(.40,.72,a*.62+b*.45)*1.9+.12;}
vec3 fogUn(vec3 c,vec3 rd,float t){vec3 T=exp(-uAbs*t);float up=sat(rd.y*.5+.5);vec3 s=uFogC*mix(.32,1.9,up*up);return c*T+s*(1.-T);}
`;
export const LIGHTF=COMMON+LIB+/*glsl*/`in vec2 uv;layout(location=0)out vec4 o;layout(location=1)out vec4 od;
uniform sampler2D g0,g1,g2,gd;uniform mat4 uIVP,uVPm;uniform vec2 uRes;uniform float uAOr,uAOi;
uniform int uNL;uniform vec4 uLP[10];uniform vec4 uLC[10];uniform int uNS;uniform vec4 uSP[3];uniform vec4 uSD[3];
vec3 pos(vec2 q,float d){vec4 p=uIVP*vec4(vec3(q,d)*2.-1.,1.);return p.xyz/p.w;}
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d+1e-6);}
float vis(float nl,float nv,float r){float k=(r+1.)*(r+1.)/8.;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 fr(vec3 f,float c){return f+(1.-f)*pow(1.-c,5.);}
vec3 envB(vec3 f,float r,float nv){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 q=r*c0+c1;float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a+q.zw;return f*ab.x+ab.y;}
void main(){float d=textureLod(gd,uv,0.).r;vec3 W=pos(uv,d);vec3 rd=normalize(W-uCam);float r=ign(gl_FragCoord.xy,mod(uFrame,64.));
 if(d>=1.){ if(uUnder>.5){float t=rd.y>.02?(uSurf-uCam.y)/rd.y:900.;t=min(t,900.);vec3 c=uFogC*.4;if(rd.y>.02){vec2 p=(uCam+rd*t).xz;vec2 g=textureLod(uWv,p*.021+uT*.012,0.).rg+textureLod(uWv,p*.057-uT*.017,0.).rg*.6;vec3 nn=normalize(vec3(g.x*.35,-1.,g.y*.35));float ct=sat(dot(-rd,nn));float win=smoothstep(.62,.80,ct);vec3 rf=normalize(refract(rd,nn,1.33)+1e-4);float sg=pow(sat(dot(rf,uSun)),14.)*3.+pow(sat(dot(rf,uSun)),260.)*60.;c=mix(uFogC*.55,vec3(.55,.95,1.)*1.25+uSunC*sg*.11,win);}o=vec4(c,1);od=vec4(t,0,0,1);return;}
  if(rd.y<0.&&uIndoor<.5){rd.y=.002;rd=normalize(rd);}o=vec4(uIndoor>.5?vec3(0):sky(rd,0.),1.);od=vec4(60000.,0,0,1);return;}
 vec4 a=textureLod(g0,uv,0.),b=textureLod(g1,uv,0.),e=textureLod(g2,uv,0.);vec3 al=pow(a.rgb,vec3(1.12)),n=normalize(b.xyz);float me=a.a,ro=b.a;float t=length(W-uCam);vec3 v=-rd;if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);float nv=max(dot(n,v),.03);
 // SSAO
 float ao=0.;float R=max(uAOr,t*.012);vec3 T=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),Bt=cross(n,T);for(int i=0;i<10;i++){float f=(float(i)+r)/10.;float an=float(i)*2.4+r*6.283;float z=sqrt(1.-f*.96);float s=sqrt(f*.96);vec3 D=T*cos(an)*s+Bt*sin(an)*s+n*z;vec3 P=W+n*t*.0012+D*R*(.15+.85*fract(f*7.3+r));vec4 q=uVPm*vec4(P,1.);vec2 su=q.xy/q.w*.5+.5;if(any(lessThan(su,vec2(0)))||any(greaterThan(su,vec2(1))))continue;vec3 S=pos(su,textureLod(gd,su,0.).r);float ds=length(S-uCam),dp=length(P-uCam);float df=dp-ds;ao+=step(R*.012,df)*smoothstep(R*2.2,R*.6,df);}
 ao=1.-ao/10.*uAOi;ao*=e.b;ao=mix(ao*ao,ao,.35);
 float sh=shadow(W+n*(.05+t*.0006),r);float cs=cloudSh(W);vec3 sun=uSunC*sh*cs;if(uUnder>.5){float dp=max(uSurf-W.y,0.);vec2 q=W.xz-uSun.xz/max(uSun.y,.2)*(W.y-uSurf);sun*=exp(-uAbs*dp*.55)*caus(q)*(.35+beam(W)*.75);}
 vec3 f0=mix(vec3(.04),al,me),df=al*(1.-me);float nl=dot(n,uSun);vec3 c=vec3(0);float wrap=e.g*.5;float dl=sat((nl+wrap)/(1.+wrap));
 vec3 h=normalize(v+uSun);c+=sun*(df/PI*dl+ggx(sat(dot(n,h)),ro)*vis(max(nl,.01),nv,ro)*fr(f0,sat(dot(h,v)))*sat(nl));c+=sun*df*e.g*.22*pow(sat(dot(-uSun,v)*-1.*-1.),2.)*sat(-nl*.7+.3);
 vec3 irr;vec3 rf=reflect(-v,n);vec3 env;
 if(uIndoor>.5||uUnder>.5){float up=n.y*.5+.5;irr=uAmb*mix(.35,1.,up);env=uAmb*mix(.25,1.3,sat(rf.y*.5+.5))*1.1;}
 else{vec3 up=sky(normalize(n+vec3(0,.55,0)),7.5);vec3 sk=mix(sky(vec3(0,1,0),8.),up,.7);float u=n.y*.5+.5;irr=mix(uGndC*(.35+.65*cs),sk,smoothstep(.0,.85,u))*1.05+uGndC*.12;env=mix(uGndC*.9,sky(normalize(vec3(rf.x,max(rf.y,.01),rf.z)),1.+ro*7.),smoothstep(-.18,.12,rf.y));}
 c+=(irr*df)*ao;c+=env*envB(f0,ro,nv)*mix(ao,1.,.15);
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-W;float dd=dot(L,L);float dist=sqrt(dd);L/=dist;float at=1./(dd+1.)*pow(sat(1.-pow(dist/uLP[i].w,4.)),2.);float k=sat(dot(n,L));vec3 hh=normalize(v+L);c+=uLC[i].rgb*uLC[i].a*at*(df/PI*k*mix(ao,1.,.4)+ggx(sat(dot(n,hh)),max(ro,.12))*vis(max(k,.01),nv,ro)*fr(f0,sat(dot(hh,v)))*k);}
 for(int i=0;i<uNS;i++){vec3 L=uSP[i].xyz-W;float dist=length(L);L/=dist;float cn=smoothstep(uSD[i].w,mix(uSD[i].w,1.,.45),dot(-L,uSD[i].xyz));float at=cn/(dist*dist*.12+1.);vec3 T2=exp(-uAbs*dist);float k=sat(dot(n,L));vec3 hh=normalize(v+L);c+=vec3(1.,.97,.88)*uSP[i].w*at*T2*(df/PI*k+ggx(sat(dot(n,hh)),max(ro,.2))*.05*k);}
 c+=al*e.r*14.;
 o=vec4(c,1.);od=vec4(t,0,0,1);}`;
// =============== WATER ===============
export const WVIEW=/*glsl*/`
uniform vec3 uTs;uniform vec4 uTsP; // uTs: H, width, active ; uTsP: zcrest, level, dirz, xspread
uniform float uWA,uT,uCityR,uLevel;
vec3 gw(vec2 p,vec2 d,float L,float A,float s,inout float cr){float k=6.2831853/L;float f=k*dot(d,p)-sqrt(9.8*k)*uT*s;float c=cos(f),q=sin(f);cr+=A*q;return vec3(d.x*A*c*.8,A*q,d.y*A*c*.8);}
vec3 waves(vec2 p,out float cr){cr=0.;vec3 o=vec3(0);float A=uWA;o+=gw(p,normalize(vec2(.3,-1.)),97.,A*1.1,1.,cr);o+=gw(p,normalize(vec2(-.5,-.9)),61.,A*.75,1.,cr);o+=gw(p,normalize(vec2(.8,-.5)),37.,A*.45,1.,cr);o+=gw(p,normalize(vec2(-.2,-1.)),23.,A*.28,1.,cr);o+=gw(p,normalize(vec2(.9,.2)),13.,A*.15,1.,cr);o+=gw(p,normalize(vec2(-.7,-.6)),7.7,A*.08,1.,cr);return o;}
// tsunami: crest line at z=zc moving toward -z
vec3 tsu(vec2 p,out float f){f=0.;if(uTs.z<.5)return vec3(0);float zc=uTsP.x+uTsP.w*(p.x*p.x)+14.*sin(p.x*.011+1.)+6.*sin(p.x*.037);float s=(p.y-zc)/uTs.y;float hv=1.+.16*sin(p.x*.017+.6)+.08*sin(p.x*.051+uT*.4)+.035*sin(p.x*.19+uT*1.7)*sin(p.x*.071)+.02*sin(p.x*.43-uT*2.3);float fr=exp(-pow(max(-s,0.)*3.6,1.35)),bk=mix(uTsP.y,1.,exp(-max(s,0.)*max(s,0.)*.55));float h=s<0.?fr:bk;float H=uTs.x*hv;f=(s<0.?fr:exp(-s*s*3.));float curl=pow(sat_(h),3.)*smoothstep(1.2,0.,abs(s))*uTs.y*.25;return vec3(0,h*H,-curl);}
`.replace('sat_(h)','clamp(h,0.,1.)');
export const WATV=`precision highp float;in vec3 position;uniform mat4 uVP;uniform vec3 uCam;uniform float uYaw;uniform float uGr0;`+WVIEW+/*glsl*/`
out vec3 vW;out vec2 vQ;out float vF,vCr;void main(){float a=uYaw+position.x;vec2 p=uCam.xz+vec2(cos(a),sin(a))*position.y*uGr0;vQ=p;float f,cr;float R=length(p);float in_=smoothstep(uCityR,uCityR+90.,R);float dF=exp(-position.y*uGr0*.0006);vec3 w=waves(p,cr)*mix(.12,1.,in_)*dF;cr*=mix(.12,1.,in_)*dF;vec3 t=tsu(p,f);vec3 W=vec3(p.x,uLevel,p.y)+w+t;vF=f;vCr=cr/max(uWA,.01);vW=W;gl_Position=uVP*vec4(W,1.);}`;
export const WATF=COMMON+LIB+WVIEW.replace('uWA,uT,','uWA,')+/*glsl*/`in vec3 vW;in vec2 vQ;in float vF,vCr;layout(location=0)out vec4 o;layout(location=1)out vec4 od;
uniform sampler2D tC,tD;uniform vec2 uRes;uniform mat4 uVPm;uniform vec3 uDeep,uScat;uniform float uFoam,uStormW,uSSR;
void main(){vec2 s=gl_FragCoord.xy/uRes;float sd=textureLod(tD,s,0.).r;float t=length(vW-uCam);if(sd<t)discard;vec3 rd=(vW-uCam)/t;float r=ign(gl_FragCoord.xy,mod(uFrame,64.));
 float R=length(vQ);float in_=mix(.35,1.,smoothstep(uCityR-10.,uCityR+90.,R));
 vec3 dx=dFdx(vW),dy=dFdy(vW);vec3 gn=normalize(cross(dy,dx));if(gn.y<0.)gn=-gn;if(uTs.z<.5&&t>400.)gn=normalize(mix(gn,vec3(0,1,0),sat((t-400.)/1200.)));
 vec2 q=vQ+vec2(0.,vW.y*.8);vec2 g=vec2(0);float ht=0.;float far=sat((t-250.)/2600.);vec4 lf=texture(uN,q*.00037+uT*.0004);float gust=mix(.55,1.35,smoothstep(.35,.65,lf.r));
 #define RW(A,sc,sp,w) {float ca=cos(A),sa=sin(A);vec2 z=mat2(ca,sa,-sa,ca)*q*sc+sp*uT;vec4 a=texture(uWv,z);g+=(vec2(a.r*ca+a.g*sa,-a.r*sa+a.g*ca))*(w);ht+=a.b*(w);}
 RW(.37,.00113,vec2(.0009,.0013),.42) RW(-.61,.0043,vec2(.0021,.0027),.6*(1.-far*.35)) RW(1.13,.0137,vec2(-.006,.0043),.75*(1.-far*.7)) RW(-.23,.047,vec2(.017,-.013),.75*exp(-t*.0012)) RW(2.1,.19,vec2(.05,.04),.55*exp(-t*.007))
 g*=gust;ht*=.8;
 float amp=(.17+uStormW*.2)*in_;vec3 n=normalize(gn+vec3(-g.x,0,-g.y)*amp);if(dot(n,-rd)<.02)n=normalize(n-rd*(.02+max(0.,-dot(n,-rd)))*1.5);
 float nv=max(dot(n,-rd),.0);float F=.02+.98*pow(1.-nv,5.);F*=mix(1.,.72,sat(t/3000.));
 // refraction
 vec2 ru=s+n.xz*vec2(1.,-1.)*.035*sat(12./t+.12);float d2=textureLod(tD,ru,0.).r;if(d2<t)ru=s,d2=sd;float th=min(d2-t,400.);vec3 Tm=exp(-uDeep*th*1.6);vec3 bed=textureLod(tC,ru,0.).rgb;float cs=cloudSh(vW);float ssh=sh1(vW+vec3(0,.6,0));vec3 sc=uScat*(uSunC*.028*max(uSun.y,.15)*(.45+.55*cs*ssh)+sky(vec3(0,1,0),8.)*.36);
 // sub-surface glow through crests / tsunami face
 float th2=sat(vF*.9+max(vCr,0.)*.24*uStormW);sc+=vec3(.03,.32,.30)*uSunC*.05*th2*pow(sat(dot(rd,normalize(uSun*vec3(1,.2,1)))*.5+.5),2.)+uScat*sky(vec3(0,1,0),8.)*th2*.5;if(uTs.z>.5){float N3=texture(uN,vec2(vQ.x*.021,vW.y*.0045-uT*.05)).r;sc+=vec3(.006,.038,.040)*uSunC*(.45+1.1*N3)*vF*(.35+.65*sat(dot(n,uSun)));}
 vec3 c=bed*Tm+sc*(1.-Tm);
 vec3 rf=reflect(rd,n);rf.y=abs(rf.y)+.004;rf=normalize(rf);float lod=1.5+sat(t/900.)*2.5+uStormW;vec3 re=sky(rf,lod);
 if(uSSR>.5){float hit=0.;vec3 hc=vec3(0);float st=1.2+t*.012;vec3 p=vW+rf*st*(r+.2);for(int i=0;i<22;i++){vec4 k=uVPm*vec4(p,1.);if(k.w<=0.)break;vec2 u2=k.xy/k.w*.5+.5;if(u2.x<0.||u2.x>1.||u2.y>1.||u2.y<0.)break;float dd=textureLod(tD,u2,0.).r,pd=length(p-uCam);if(dd<pd&&pd-dd<st*3.+4.){hit=smoothstep(1.,.86,u2.y)*smoothstep(0.,.06,min(u2.x,1.-u2.x));hc=textureLod(tC,u2,0.).rgb;break;}p+=rf*st;st*=1.19;}re=mix(re,min(hc,vec3(6.)),hit*.92);}
 c=mix(c,re,F);
 vec3 h=normalize(uSun-rd);float ro=.09+.16*sat(t/2500.);float a2=ro*ro*ro*ro,nh=sat(dot(n,h));float D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)+1e-7);c+=uSunC*min(D,900.)*.25*(.02+.98*pow(1.-sat(dot(h,uSun)),5.))*sat(dot(n,uSun))*cs*ssh;
 // foam
 vec4 f1=texture(uN,vQ*.045+uT*vec2(.004,.006)+g*.01),f2=texture(uN,vQ*.21-uT*.01);float fp=sat(1.-f1.g*2.1)*.6+f2.r*.6;float sho=sat(1.-(sd-t)*abs(rd.y)/(1.1+uWA*1.7));if(uTs.z>.5)sho*=1.-smoothstep(.02,.2,vF);float fo=smoothstep(.62,1.05,sho*1.05+fp*.55*step(.01,sho)-.12)*uFoam;
 float wc=smoothstep(.95,1.9,vCr*.62+ht*.14+fp*.62)*sat(uWA*.6-.12)*in_;fo*=mix(.18,1.,smoothstep(uCityR-10.,uCityR+90.,R));fo=max(fo,wc);
 if(uTs.z>.5){vec2 sq=vec2(vQ.x*.022,vW.y*.0065+vQ.y*.004-uT*.045);vec4 k1=texture(uN,sq),k2=texture(uN,sq*vec2(4.1,2.3));float str=smoothstep(.40,.68,k1.r*.62+k2.r*.42);float cr=smoothstep(.72,.97,vF);fo=max(fo,sat(cr*1.25*(.55+k2.r)+str*smoothstep(.03,.55,vF)*.62));}
 vec3 fc=vec3(.86,.92,.93)*(uSunC*.27*max(uSun.y,.1)*mix(.35,1.,ssh)*cs+sky(vec3(0,1,0),8.)*.95)*(.65+.5*f2.r);if(uTs.z>.5){float q1=texture(uN,vec2(vQ.x*.05,vW.y*.02-uT*.09)).r,q2=texture(uN,vec2(vQ.x*.17,vW.y*.09-uT*.2)).r;fc*=mix(1.,.34+1.15*smoothstep(.25,.75,q1*.6+q2*.45),smoothstep(.1,.5,vF));}c=mix(c,fc,sat(fo)*.93);
 o=vec4(c,1.);od=vec4(t,1.,0,1);}`;
// =============== VOLUMETRICS (half res) + FOG ===============
export const VOLF=COMMON+LIB+/*glsl*/`in vec2 uv;out vec4 o;uniform sampler2D tD;uniform mat4 uIVP;uniform float uVol,uVolMax,uDust;uniform int uNS;uniform vec4 uSP[3];uniform vec4 uSD[3];uniform int uNL;uniform vec4 uLP[10];uniform vec4 uLC[10];
void main(){vec4 p=uIVP*vec4(uv*2.-1.,1.,1.);vec3 rd=normalize(p.xyz/p.w-uCam);float t=min(textureLod(tD,uv,0.).r,uVolMax);float r=ign(gl_FragCoord.xy,mod(uFrame,64.));const int NS=20;float dt=t/float(NS);float mu=dot(rd,uSun);float ph=.35+.9*pow(sat(mu*.5+.5),5.);vec3 L=vec3(0);
 for(int i=0;i<NS;i++){float s=(float(i)+r)*dt;vec3 P=uCam+rd*s;vec3 a=vec3(1);float k;if(uUnder>.5){k=beam(P)*sh1(P);a=exp(-uAbs*(s+max(uSurf-P.y,0.)*.55));k*=smoothstep(0.,18.,s);}else{k=sh1(P)*cloudSh(P);float dn=exp(-max(P.y,0.)*uFogH);if(uDust>0.)dn*=.55+.9*textureLod(uN,P.xz*.02+P.y*.013+uT*.006,1.).r;k*=dn;}
  L+=a*uSunC*k*ph*dt*uVol;
  for(int j=0;j<uNS;j++){vec3 q=P-uSP[j].xyz;float d=length(q);q/=d;float cn=smoothstep(uSD[j].w,mix(uSD[j].w,1.,.6),dot(q,uSD[j].xyz));L+=vec3(.72,.95,1.)*uSP[j].w*cn/(1.+d*d*.22)*exp(-uAbs*(s+d))*dt*.0085;}
  if(uIndoor>.5)for(int j=0;j<uNL;j++){vec3 q=P-uLP[j].xyz;float d=dot(q,q);L+=uLC[j].rgb*uLC[j].a/(d+3.)*dt*.0011;}}
 o=vec4(L,1.);}`;
export const FOGF=COMMON+LIB+/*glsl*/`in vec2 uv;out vec4 o;uniform sampler2D tC,tD,tV;uniform mat4 uIVP;uniform vec2 uRes;
void main(){vec4 p=uIVP*vec4(uv*2.-1.,1.,1.);vec3 rd=normalize(p.xyz/p.w-uCam);vec4 D=textureLod(tD,uv,0.);float t=D.r;vec3 c=textureLod(tC,uv,0.).rgb;
 if(uUnder>.5)c=fogUn(c,rd,t);else if(uIndoor>.5)c=mix(uFogC,c,exp(-t*uFogD));else if(t<50000.){float H=uFogH;float y0=max(uCam.y,0.);float ky=abs(rd.y)<1e-4?1e-4:rd.y;float od_=uFogD*exp(-y0*H)*(1.-exp(-clamp(t*ky*H,-40.,40.)))/(ky*H);float f=1.-exp(-max(od_,0.));float mu=sat(dot(rd,uSun)*.5+.5);vec3 hz=sky(normalize(vec3(rd.x,.03,rd.z)),6.)*uFogS.x+uFogC;c=mix(c,hz+uSunC*uFogS.y*pow(mu,8.),f);}
 // joint 4-tap volumetric upsample
 vec2 px=1.5/uRes;vec3 v=vec3(0);float w=0.;for(int i=0;i<4;i++){vec2 q=uv+vec2(i&1,i>>1)*px*2.-px;float dd=textureLod(tD,q,0.).r;float k=1./(.02+abs(dd-t)/t);v+=textureLod(tV,q,0.).rgb*k;w+=k;}c+=v/w;
 o=vec4(c,1.);}`;
// =============== PARTICLES ===============
export const PV=/*glsl*/`precision highp float;in vec3 position;in vec4 pA,pB,pC;uniform mat4 uVP;uniform vec3 uCam,uR,uU;uniform float uT;out vec2 q;out float vA,vT,vSd;out vec3 vW;
// pA: pos,size  pB: vel,life  pC: type,seed,t0,growth
void main(){float life=pB.w;float a=(uT-pC.z)/life+pC.y;bool loop=pC.x<2.5||pC.x>5.5;if(loop)a=fract(a);else a=(uT-pC.z-pC.y*pC.w*0.-0.)/life;q=position.xy;vT=pC.x;vSd=pC.y;vec3 P=pA.xyz;float s=pA.w;float al=1.;
 if(a<0.||a>1.){gl_Position=vec4(2,2,2,1);vA=0.;vW=P;return;}
 float t=a*life;P+=pB.xyz*t;
 if(pC.x<.5){P.x+=sin(uT*.3+pC.y*40.)*.5;P.y+=sin(uT*.23+pC.y*70.)*.4;al=sin(a*3.1416);}
 else if(pC.x<1.5){P.xz+=vec2(sin(t*3.+pC.y*50.),cos(t*2.3+pC.y*31.))*.12*(1.+a);s*=.7+a*.9;al=min(1.,a*12.)*(1.-smoothstep(.85,1.,a));}
 else if(pC.x<2.5){P.xz+=vec2(sin(t*2.+pC.y*9.),cos(t*1.7+pC.y*7.))*.3*a;al=1.-a;s*=1.-.6*a;}
 else if(pC.x<3.5){P-=pB.xyz*t*.55*a;s*=1.+a*pC.w;al=min(1.,a*8.)*pow(1.-a,1.3);}
 else if(pC.x<4.5){P.y-=4.9*t*t;s*=1.+a*pC.w;al=min(1.,a*14.)*pow(1.-a,1.1);}
 else if(pC.x>5.5){P.xz+=vec2(sin(t*1.3+pC.y*9.),cos(t*1.1+pC.y*7.))*.25;s*=1.+a*pC.w;al=sin(a*3.1416);}
 vA=al;vW=P;float r=pC.y*44.+t*.15*(pC.y-.5)*4.;vec2 k=vec2(cos(r)*q.x-sin(r)*q.y,sin(r)*q.x+cos(r)*q.y);if(pC.x<2.5)k=q;gl_Position=uVP*vec4(P+(uR*k.x+uU*k.y)*s,1.);}`;
export const PF=COMMON+LIB+/*glsl*/`in vec2 q;in float vA,vT,vSd;in vec3 vW;out vec4 o;uniform sampler2D tD;uniform vec2 uRes;uniform vec3 uDustC;uniform float uPA;
void main(){float d=length(q);if(d>1.||vA<=0.)discard;float t=length(vW-uCam);float sd=textureLod(tD,gl_FragCoord.xy/uRes,0.).r;if(sd<t)discard;vec3 rd=(vW-uCam)/t;float a;vec3 c;
 if(vT<.5){a=pow(1.-d,2.)*.5;c=vec3(.7,.9,.95)*(uUnder>.5?(uFogC*1.7+uSunC*.022*beam(vW)*exp(-uAbs*max(uSurf-vW.y,0.)*.5)):uAmb+uSunC*.12*sh1(vW));for(int i=0;i<1;i++);}
 else if(vT<1.5){float rim=smoothstep(.6,.98,d)*smoothstep(1.,.96,d);float sp=smoothstep(.3,.0,length(q-vec2(-.35,.4)));a=rim*.55+sp*.8+.06;c=vec3(.75,.95,1.)*(uFogC*3.+vec3(.12));}
 else if(vT<2.5){a=pow(1.-d,1.5);c=mix(vec3(1.,.25,.04),vec3(1.,.62,.2),vA)*9.;o=vec4(c*a*vA*uPA,0.);return;}
 else{vec4 n=textureLod(uN,q*.13+vSd*7.,0.),n2=textureLod(uN,q*.31+vSd*3.+uT*.01,0.);float k=n.r*.7+n2.r*.5;a=smoothstep(.18,.95,(1.-d*d)*1.15*k+.08*(1.-d));float lt=.45+.55*sat(dot(normalize(q.x*vec3(1,0,0)+q.y*vec3(0,1,0)+vec3(0,0,.5)),uSun))+.25*(k-.5);
  vec3 am=uIndoor>.5?uAmb*1.2:sky(vec3(0,1,0),8.);c=(vT<3.5||vT>5.5?uDustC:vec3(.86,.92,.94))*(am*.95+uSunC*.2*lt*mix(.4,1.,sh1(vW)));a*=.8;}
 a*=vA*uPA*sat((sd-t)/(vT>2.5?3.:.15));if(uUnder>.5)c=vT<.5?c*exp(-uAbs*t):fogUn(c,rd,t);a*=smoothstep(.15,.9,t);o=vec4(c*a,a);}`;
// =============== TEMPORAL UPSCALE ===============
export const TAAF=COMMON+/*glsl*/`in vec2 uv;out vec4 o;uniform sampler2D tC,tD,tH;uniform mat4 uIVP,uPVP;uniform vec2 uIn,uJ,uOut;uniform vec3 uCam;uniform float uReset,uMix;
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.002);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r*.5-c.b*.5,-c.r*.25+c.g*.5-c.b*.25);}vec3 cy(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec4 cr(sampler2D s,vec2 u,vec2 R){vec2 p=u*R,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);vec2 w12=w1+w2,t0=(c-1.)/R,t3=(c+2.)/R,t12=(c+w2/w12)/R;vec4 r=textureLod(s,vec2(t12.x,t0.y),0.)*w12.x*w0.y+textureLod(s,vec2(t0.x,t12.y),0.)*w0.x*w12.y+textureLod(s,t12,0.)*w12.x*w12.y+textureLod(s,vec2(t3.x,t12.y),0.)*w3.x*w12.y+textureLod(s,vec2(t12.x,t3.y),0.)*w12.x*w3.y;return r/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y);}
void main(){vec2 p=uv*uIn;vec2 c=floor(p+uJ*0.)+.5;vec3 m=vec3(0),m2=vec3(0),s=vec3(0);float w=0.,bw=0.,dm=1e9;vec3 mn=vec3(9),mx=vec3(-9);float sc=uOut.x/uIn.x;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=c+vec2(x,y);vec3 k=yc(tm(max(texelFetch(tC,ivec2(clamp(q,vec2(0),uIn-1.)),0).rgb,0.)));float d=texelFetch(tD,ivec2(clamp(q,vec2(0),uIn-1.)),0).r;dm=min(dm,d);vec2 e=(q-uJ-p)*sc;float g=exp(-dot(e,e)*.62);s+=k*g;w+=g;bw=max(bw,g);vec2 e2=q-uJ-p;float gg=exp(-dot(e2,e2)*.9);m+=k*gg;m2+=k*k*gg;}
 float W0=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e2=c+vec2(x,y)-uJ-p;W0+=exp(-dot(e2,e2)*.9);}m/=W0;m2/=W0;vec3 sg=sqrt(max(m2-m*m,0.));vec3 cur=w>.02?s/w:m;
 vec4 P=uIVP*vec4(uv*2.-1.,1.,1.);vec3 rd=normalize(P.xyz/P.w-uCam);vec3 Wp=uCam+rd*min(dm,40000.);vec4 h=uPVP*vec4(Wp,1.);vec2 hu=h.xy/h.w*.5+.5;
 if(uReset>.5||any(lessThan(hu,vec2(0)))||any(greaterThan(hu,vec2(1)))){vec3 f=mix(m,cur,sat(bw));o=vec4(it(cy(f)),1.);return;}
 vec3 H=yc(tm(max(cr(tH,hu,uOut).rgb,0.)));vec3 lo=m-sg*1.35,hi=m+sg*1.35;H=clamp(H,lo,hi);float al=uMix*sat(bw*1.1+.06);o=vec4(max(it(cy(mix(H,cur,al))),0.),1.);}`;
// =============== POST ===============
export const DOWNF=COMMON+/*glsl*/`in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 k=textureLod(t,uv+vec2(x,y)*px,0.).rgb;k=min(k,vec3(40.));if(th>0.){float l=max(k.r,max(k.g,k.b));k*=smoothstep(th*.5,th*1.6,l);k/=1.+l*.06;}c+=k;}o=vec4(c/9.,1.);}`;
export const UPF=COMMON+/*glsl*/`in vec2 uv;out vec4 o;uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float g=(2.-abs(float(x)))*(2.-abs(float(y)));c+=textureLod(t,uv+vec2(x,y)*px,0.).rgb*g;w+=g;}o=vec4(textureLod(b,uv,0.).rgb+c/w*k,1.);}`;
export const FINF=COMMON+/*glsl*/`in vec2 uv;out vec4 o;uniform sampler2D tC,tB,tD;uniform mat4 uIVP,uPVP;uniform vec2 uOut,uIn;uniform vec3 uCam,uLift,uGain,uTintS,uTintH;uniform float uExp,uBloom,uFrame,uCA,uVig,uSat,uCon,uGrain,uFade,uMB,uFocus,uDof,uUnderW,uT;uniform vec3 uFlare;
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b);}
vec3 smp(vec2 u){vec2 d=(u-.5);float r=dot(d,d);vec2 k=d*r*uCA;return vec3(textureLod(tC,u+k,0.).r,textureLod(tC,u,0.).g,textureLod(tC,u-k,0.).b);}
void main(){vec2 u=uv;vec3 c;float dp=textureLod(tD,u,0.).r;vec4 P=uIVP*vec4(uv*2.-1.,1.,1.);vec3 rd=normalize(P.xyz/P.w-uCam);vec4 h=uPVP*vec4(uCam+rd*min(dp,40000.),1.);vec2 vl=clamp((h.xy/h.w*.5+.5-u)*uMB,vec2(-.02),vec2(.02));float r=ign(gl_FragCoord.xy,mod(uFrame,64.));
 float coc=uDof>0.?clamp(abs(1./max(dp,.1)-1./uFocus)*uDof,0.,.006):0.;
 if(coc>.00035){vec3 s=vec3(0);float w=0.;for(int i=0;i<22;i++){float f=(float(i)+r)/22.;float a=float(i)*2.39996+r*6.28;vec2 q=u+vec2(cos(a),sin(a)*uOut.x/uOut.y)*sqrt(f)*coc;float d2=textureLod(tD,q,0.).r;float c2=clamp(abs(1./max(d2,.1)-1./uFocus)*uDof,0.,.006);float g=d2<dp?step(sqrt(f)*coc*.7,c2)+.02:1.;s+=min(textureLod(tC,q,0.).rgb,vec3(30.))*g;w+=g;}c=s/w;}
 else if(length(vl*uOut)>1.2){vec3 s=vec3(0);for(int i=0;i<8;i++)s+=smp(u+vl*((float(i)+r)/8.-.5));c=s/8.;}else{c=smp(u);vec2 px=1./uOut;vec3 bl=(textureLod(tC,u+vec2(px.x,0),0.).rgb+textureLod(tC,u-vec2(px.x,0),0.).rgb+textureLod(tC,u+vec2(0,px.y),0.).rgb+textureLod(tC,u-vec2(0,px.y),0.).rgb)*.25;vec3 k=c/(1.+c),kb=bl/(1.+bl);k=clamp(k+(k-kb)*.55,0.,.995);c=k/(1.-k);}
 c+=textureLod(tB,u,0.).rgb*uBloom;
 if(uFlare.z>0.){vec2 a=(u-uFlare.xy)*vec2(uOut.x/uOut.y,1.);float st=exp(-abs(a.y)*90.)*exp(-abs(a.x)*2.4);c+=vec3(1.,.72,.42)*st*uFlare.z*.35;vec2 g=u-.5;vec2 fp=.5-uFlare.xy;for(int i=1;i<4;i++){float d=length((g-fp*(float(i)*.45))*vec2(uOut.x/uOut.y,1.));c+=vec3(.5,.7,1.)*smoothstep(.07*float(i),.05*float(i),d)*.006*uFlare.z;}}
 c*=uExp;vec2 v=(uv-.5)*vec2(1.,.86);c*=mix(1.,pow(sat(1.-dot(v,v)*1.55),1.6),uVig);
 c=aces(c*1.35);c=sat(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,uSat);c=sat((c-.5)*uCon+.5);c=c*uGain+uLift*(1.-c);c=mix(c,c*uTintS*1.9,.32*(1.-smoothstep(0.,.55,l)));c=mix(c,c*uTintH,.4*smoothstep(.4,1.,l));
 float g=(h2(gl_FragCoord.xy*.5+floor(uFrame)*17.3)+h2(floor(gl_FragCoord.xy*.5)+floor(uFrame)*9.1)-1.);c+=g*uGrain*(1.-.6*l);o=vec4(sat(c*uFade),1.);}`;

// =============== PLANET ===============
export const PLANF=COMMON+/*glsl*/`in vec2 uv;out vec4 o;uniform sampler2D tG,tR,uN;uniform vec3 pX,pY,pZ,pR,pU,pF,pS;uniform float pH,pTan,uT,uFrame,pAsp;
#define RE 6371.
const mat3 FR=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fb(vec3 p,int n){float s=.25*((vn(p)+vn(FR*p*1.13+17.)-1.)*1.35+1.),a=.26;for(int i=1;i<n;i++){p=FR*p*2.07+vec3(1.7,9.2,3.1);s+=a*vn(p);a*=.52;}return s;}
float cloud(vec3 q,float lodk){vec3 w=vec3(fb(q*5.,3),fb(q*5.+7.,3),fb(q*5.+13.,3))-.45;float band=.5+.5*sin(asin(q.y)*7.+.6);vec3 c=q*9.+w*3.4;float a=fb(c,4);float b=fb(q*62.+w*9.,4);float d=0.;if(lodk>0.)d=fb(q*620.+w*30.,4)*lodk;float cov=smoothstep(.55-.07*lodk,.80-.05*lodk,a*.80+b*.30+d*.10-.05*lodk+.05*band);return cov*smoothstep(.2,.62,b+d*.2*lodk+.10);}
void main(){vec2 s=(uv*2.-1.)*vec2(pAsp,1.)*pTan;vec3 rd=normalize(pF+pR*s.x+pU*s.y);float r0=RE+pH;vec3 ro=pZ*r0;float b=dot(ro,rd),c=pH*(2.*RE+pH);float D=b*b-c;vec3 col=vec3(0);
 // stars
 vec3 sd=floor(rd*420.);float st=h3(sd);col+=vec3(.8,.9,1.)*smoothstep(.9985,1.,st)*.5*smoothstep(.5,.1,length(fract(rd*420.)-.5));
 float ha=70.;float cA=(r0*r0-(RE+ha)*(RE+ha)),DA=b*b-cA;
 if(D>0.&&b<0.){float t=c/(-b+sqrt(D));vec3 P=ro+rd*t,n=normalize(P);vec3 q=vec3(dot(n,vec3(1,0,0)),n.y,n.z);float lat=asin(q.y),lon=atan(q.x,q.z);vec2 g=vec2(lon/(2.*PI)+.5,lat/PI+.5);float L=textureLod(tG,g,0.).r,Lb=textureLod(tG,g,4.).r;vec2 rg=vec2((lon*57.29578+30.)/45.,(lat*57.29578-20.)/30.);if(all(greaterThan(rg,vec2(.004)))&&all(lessThan(rg,vec2(.996)))){float lod=clamp(log2(t*pTan*2./1080.*8192./5000.),0.,6.);L=textureLod(tR,rg,lod).r;Lb=textureLod(tR,rg,6.5).r;}
  float near=1.-smoothstep(500.,3500.,pH);float nl=dot(n,pS);float dl=sat(nl);float e1=fb(q*70.,5),e2=fb(q*500.,4);
  float dry=smoothstep(.66,.48,abs(lat)+e1*.12)*smoothstep(.12,.3,abs(lat));vec3 land=mix(vec3(.055,.075,.030),vec3(.34,.24,.13),dry*.8+e1*.25-.05);land*=.55+.9*mix(e1,e2,.5);land=mix(land,vec3(.2,.16,.11),smoothstep(.52,.7,e1)*.5);
  float shelf=smoothstep(.0,.55,Lb);vec3 sea=mix(vec3(.003,.018,.041),vec3(.008,.07,.095),shelf*.75);sea*=.75+.5*fb(q*28.,4);
  vec3 h=normalize(pS-rd);vec3 wn=normalize(n+ (vec3(fb(q*900.,2),fb(q*900.+9.,2),fb(q*900.+5.,2))-.38)*.04*near);float gl=pow(sat(dot(wn,h)),190.)*.42+pow(sat(dot(wn,h)),26.)*.05;
  vec3 sc=vec3(12.,9.8,7.4)*mix(vec3(1.,.45,.22),vec3(1.),smoothstep(0.,.35,nl));vec3 k=mix(sea,land,L)*(sc*dl/PI+vec3(.02,.05,.1)*smoothstep(-.1,.3,nl))*1.5+sc*gl*(1.-L)*.36*dl;
  float cs=cloud(normalize(q+pS*.0022),near);k*=1.-.55*cs;float cl=cloud(q,near);vec3 cc=(sc*(dl*.86+.06)/PI*.95+vec3(.03,.06,.11)*smoothstep(-.1,.3,nl))*(.75+.5*fb(q*180.,3));k=mix(k,cc,cl*.94);
  float mu=sat(1.-dot(-rd,n));float at=1.-exp(-(.13+1.5*pow(mu,3.2))*smoothstep(0.,60.,t));k=k*exp(-vec3(.1,.22,.5)*(.25+2.*pow(mu,3.)))+vec3(.10,.27,.68)*at*1.5*smoothstep(-.15,.4,nl);col=k;
 }else if(DA>0.&&b<0.){float hp=sqrt(max(r0*r0-b*b,0.))-RE;vec3 P=normalize(ro-rd*b);float nl=dot(P,pS);float d=exp(-hp/11.)*1.5+exp(-hp/30.)*.25;col+=mix(vec3(.12,.36,1.),vec3(.55,.75,1.),exp(-hp/7.))*d*smoothstep(-.18,.35,nl)*2.;}
 o=vec4(col,1.);}`;
