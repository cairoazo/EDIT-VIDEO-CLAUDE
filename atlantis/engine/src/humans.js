// Bronze-Age townspeople as SDF sculptures, 1.72 m, +z front. Returns {f,m} (distance, material).
import {n3,M} from './geo.js';import {smin,smax,sph,ell,cap} from './sdf.js';const mn=Math.min,mx=Math.max,L=Math.hypot,cl=x=>mx(0,mn(1,x));
// pose: arms = [[elbow],[hand]] for x- and x+ ; long = robe to ankle ; prop
export const POSES=[
 {A:[[-.27,1.13,-.03],[-.27,.90,.07]],B:[[.27,1.13,-.03],[.26,.90,.08]],step:.09},
 {A:[[-.33,1.33,.10],[-.24,1.60,.10]],B:[[.29,1.14,-.05],[.33,.91,.02]],step:.14,prop:'amph'},
 {A:[[-.27,1.13,-.02],[-.20,.95,.17]],B:[[.34,1.52,.03],[.21,1.76,.03]],long:1,fem:1,step:.03,prop:'bask'},
 {A:[[-.26,1.12,.02],[-.10,1.12,.22]],B:[[.30,1.17,.08],[.40,1.24,.33]],long:1,him:1,step:.05},
 {A:[[-.25,1.16,.12],[-.17,1.06,.36]],B:[[.25,1.16,.12],[.17,1.06,.36]],step:.12,prop:'load'}];
export function human(k){const P=POSES[k],fe=P.fem?1:0,st=P.step;const sh=.185-.02*fe,ly=P.long?.07:.52;
 const parts=(x,y,z)=>{
  let s=cap(x,y,z,[-.09,.86,0],[-.095,.47,st*.6+.02],.082,.056);s=mn(s,cap(x,y,z,[-.095,.47,st*.6+.02],[-.1,.09,st],.054,.034));s=mn(s,cap(x,y,z,[.09,.86,0],[.095,.47,-st*.3+.02],.082,.056));s=mn(s,cap(x,y,z,[.095,.47,-st*.3+.02],[.1,.09,-st],.054,.034));
  s=smin(s,ell(x,y,z,-.105,.04,st+.055,.042,.036,.115),.04);s=smin(s,ell(x,y,z,.105,.04,-st+.055,.042,.036,.115),.04);
  s=mn(s,cap(x,y,z,[0,1.38,-.01],[0,1.52,.01],.052,.047));
  let h=ell(x,y,z,0,1.625,.012,.071,.098,.088);h=smin(h,ell(x,y,z,0,1.575,.042,.05,.052,.05),.04);h=smin(h,cap(x,y,z,[0,1.635,.095],[0,1.605,.112],.009,.015),.018);h=smin(h,cap(x,y,z,[-.04,1.65,.082],[.04,1.65,.082],.012,.012),.018);for(const q of[-1,1])h=smax(h,-sph(x,y,z,q*.029,1.632,.107,.014),.012);for(const q of[-1,1])h=smin(h,ell(x,y,z,q*.074,1.615,.0,.012,.028,.018),.01);s=smin(s,h,.02);
  for(const[S,A]of[[-1,P.A],[1,P.B]]){s=mn(s,cap(x,y,z,[S*sh,1.395,-.01],A[0],.056,.043));s=mn(s,cap(x,y,z,A[0],A[1],.042,.029));const d=[A[1][0]-A[0][0],A[1][1]-A[0][1],A[1][2]-A[0][2]],l=L(...d);s=smin(s,cap(x,y,z,A[1],[A[1][0]+d[0]/l*.09,A[1][1]+d[1]/l*.09,A[1][2]+d[2]/l*.09],.034,.022),.02)}
  // hair
  const w=(n3(x*40,y*22,z*40)-.5)*.022;let H=ell(x,y,z,0,1.648,-.018,.09,.098,.094)+w;if(fe){H=smin(H,sph(x,y,z,0,1.63,-.125,.055)+w,.04)}else if(k!==4)H=mn(H,ell(x,y,z,0,1.545,.055,.052,.05,.045)+w);H=smax(H,-ell(x,y,z,0,1.60,.115,.062,.075,.075),.015);
  // garment
  const a=Math.atan2(z,x),t=cl((1.02-y)/(1.02-ly));const f=(Math.sin(a*9+3*n3(x*4,y*3,z*4)*2+k)*.013+Math.sin(a*19+y*5)*.005);const rx=.150-.015*fe+(P.long?.075:.055)*t,rz=.112+(P.long?.10:.075)*t;
  let g=(L(x/rx,z/rz)-1)*mn(rx,rz)*.85+f*(.25+t);g=smax(g,mx(y-1.03,ly+.012*Math.sin(a*6)-y),.02);let tor=ell(x,y,z,0,1.24,0,.172-.012*fe,.24,.122+.018*fe)+f*.35;tor=smin(tor,cap(x,y,z,[-sh+.03,1.395,-.01],[sh-.03,1.395,-.01],.062,.062)+f*.3,.05);if(fe)tor=smin(tor,cap(x,y,z,[-.07,1.265,.09],[.07,1.265,.09],.055,.055),.05);for(const S of[-1,1])tor=smin(tor,cap(x,y,z,[S*(sh-.01),1.39,-.01],[S*(sh+.055),1.25,-.012],.066,.062)+f*.3,.03);tor=smax(tor,-ell(x,y,z,0,1.475,.05,.075,.06,.09),.02);g=smin(g,tor,.05);
  g=mn(g,L(L(x/.158,z/.12)*.14-.14,y-1.035-.004*Math.sin(a*4))-.017); // belt
  if(P.him){const u=x*.72+y*.7;let hm=smax(smin(ell(x,y,z,.02,1.18,0,.205,.29,.155),ell(x,y,z,.01,.72,0,.21,.5,.17),.08)+f*1.3+Math.sin((x*.8+y*1.1)*42+z*9)*.007,(x*-.75+(y-1.30)*.72)-.05,.02);g=mn(g,hm)}
  let p=9;if(P.prop==='amph'){const yy=y-1.60,xx=x+.17,zz=z-.0;const c=L(xx,yy*.97),R=(q=>q<-.3?.03:q<.18?.15*Math.sqrt(mx(0,1-Math.pow((q+.02)/.3,2)))+.012:.045)(zz);p=(c-R)*.7;p=mx(p,Math.abs(zz)-.34);p=mn(p,mx(L(xx,yy)-.062,Math.abs(zz-.32)-.02))}
  if(P.prop==='bask'){const q=y-1.80;p=smax(L(x,z)-(.17+q*.28),mx(-q-.03,q-.13),.015)+Math.sin(Math.atan2(z,x)*26)*Math.sin(y*150)*.004;p=mn(p,ell(x,y,z,0,1.915,0,.17,.06,.17)+(n3(x*22,y*22,z*22)-.5)*.05)}
  if(P.prop==='load')p=mx(mx(Math.abs(x)-.23,Math.abs(y-1.10)-.13),Math.abs(z-.43)-.15);
  return[s,H,g,p]};
 return{f:(x,y,z)=>mn(...parts(x,y,z)),m:(x,y,z)=>{const q=parts(x,y,z);const i=q.indexOf(mn(...q));return[M.skin,M.hair,M.robe,P.prop==='amph'?M.tile:M.pole][i]}}}
