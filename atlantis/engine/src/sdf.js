// Signed-distance sculpting -> surface nets. Used for statues, horses, divers, dolphins.
import {n3,M} from './geo.js';
const L=Math.hypot,mx=Math.max,mn=Math.min;
export const smin=(a,b,k)=>{const h=mx(k-Math.abs(a-b),0)/k;return mn(a,b)-h*h*k*.25};
export const smax=(a,b,k)=>-smin(-a,-b,k);
export const sph=(x,y,z,a,b,c,r)=>L(x-a,y-b,z-c)-r;
export const ell=(x,y,z,a,b,c,p,q,r)=>{x-=a;y-=b;z-=c;const k0=L(x/p,y/q,z/r),k1=L(x/(p*p),y/(q*q),z/(r*r));return k1<1e-9?-mn(p,q,r):k0*(k0-1)/k1};
export const cap=(x,y,z,A,B,r0,r1)=>{const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2];const h=mx(0,mn(1,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)));return L(px-bx*h,py-by*h,pz-bz*h)-(r0+(r1-r0)*h)};
export function nets(f,lo,hi,res,matf){const nx=Math.ceil((hi[0]-lo[0])/res)+1,ny=Math.ceil((hi[1]-lo[1])/res)+1,nz=Math.ceil((hi[2]-lo[2])/res)+1;const D=new Float32Array(nx*ny*nz).fill(9);const id=(i,j,k)=>i+nx*(j+ny*k);const P=(i,j,k)=>[lo[0]+i*res,lo[1]+j*res,lo[2]+k*res];
  // coarse block skipping
  const B=4;for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){const c=f(lo[0]+(i+B/2)*res,lo[1]+(j+B/2)*res,lo[2]+(k+B/2)*res);if(Math.abs(c)>res*B*1.7+.06){for(let c2=k;c2<mn(nz,k+B);c2++)for(let b=j;b<mn(ny,j+B);b++)for(let a=i;a<mn(nx,i+B);a++)D[id(a,b,c2)]=c>0?1:-1;continue}for(let c2=k;c2<mn(nz,k+B);c2++)for(let b=j;b<mn(ny,j+B);b++)for(let a=i;a<mn(nx,i+B);a++)D[id(a,b,c2)]=f(lo[0]+a*res,lo[1]+b*res,lo[2]+c2*res)}
  const vi=new Int32Array(nx*ny*nz).fill(-1),p=[],n=[],m=[],q=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let c=0,sx=0,sy=0,sz=0;const v=[];for(let t=0;t<8;t++)v[t]=D[id(i+(t&1),j+((t>>1)&1),k+(t>>2))];let s=0;for(let t=0;t<8;t++)if(v[t]<0)s|=1<<t;if(s===0||s===255)continue;
    for(let t=0;t<8;t++)for(const b of[1,2,4])if(!(t&b)){const u=t|b;if((v[t]<0)!==(v[u]<0)){const h=v[t]/(v[t]-v[u]);sx+=(t&1)+(b===1?h:0);sy+=((t>>1)&1)+(b===2?h:0);sz+=(t>>2)+(b===4?h:0);c++}}
    vi[id(i,j,k)]=p.length/3;const x=lo[0]+(i+sx/c)*res,y=lo[1]+(j+sy/c)*res,z=lo[2]+(k+sz/c)*res;p.push(x,y,z);const e=res*.6;let a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),d=f(x,y,z+e)-f(x,y,z-e);const l=L(a,b,d)||1;n.push(a/l,b/l,d/l);m.push(matf?matf(x,y,z):0)}
  const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?q.push(a,b,c,a,c,d):q.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=D[id(i,j,k)]<0;if(s!==(D[id(i+1,j,k)]<0))quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);if(s!==(D[id(i,j+1,k)]<0))quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);if(s!==(D[id(i,j,k+1)]<0))quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s)}
  return{p,n,i:q,m:matf?m:null}}
// Standing bearded Poseidon, 1.8 units tall, +z front. Right arm raised for trident.
export function poseidon(x,y,z){
  // coarse bound
  let d=ell(x,y,z,0,1.36,-.005,.205,.2,.135);                     // rib cage
  d=smin(d,ell(x,y,z,0,1.1,0,.155,.17,.115),.09);                 // abdomen
  d=smin(d,ell(x,y,z,-.09,1.425,.075,.115,.075,.062),.035);d=smin(d,ell(x,y,z,.09,1.425,.075,.115,.075,.062),.035); // pecs
  for(let r=0;r<3;r++)for(const s of[-1,1])d=smin(d,ell(x,y,z,s*.042,1.27-r*.075,.098-r*.006,.04,.034,.022),.018); // abs
  d=smin(d,sph(x,y,z,-.225,1.5,-.01,.085),.07);d=smin(d,sph(x,y,z,.225,1.47,-.01,.085),.07);
  d=smin(d,cap(x,y,z,[0,1.5,-.015],[0,1.62,.005],.075,.062),.06);   // neck
  d=smin(d,cap(x,y,z,[-.09,1.53,-.03],[.09,1.53,-.03],.055,.055),.07); // traps
  // arms: his right (x-) raised, left (x+) lowered/forward
  d=smin(d,cap(x,y,z,[-.235,1.5,-.01],[-.44,1.62,.05],.07,.055),.05);d=smin(d,cap(x,y,z,[-.44,1.62,.05],[-.47,1.88,.12],.054,.036),.035);d=smin(d,sph(x,y,z,-.47,1.92,.13,.05),.03);
  d=smin(d,cap(x,y,z,[.24,1.47,-.01],[.33,1.19,-.02],.068,.054),.05);d=smin(d,cap(x,y,z,[.33,1.19,-.02],[.36,1.02,.2],.052,.036),.035);d=smin(d,ell(x,y,z,.365,1.01,.25,.036,.03,.065),.03);
  // head
  let h=ell(x,y,z,0,1.715,.02,.078,.105,.095);h=smin(h,ell(x,y,z,0,1.665,.055,.055,.06,.055),.04);
  h=smin(h,cap(x,y,z,[0,1.735,.11],[0,1.69,.132],.011,.018),.02);  // nose
  h=smin(h,cap(x,y,z,[-.05,1.745,.092],[.05,1.745,.092],.014,.014),.02); // brow
  for(const s of[-1,1])h=smax(h,-sph(x,y,z,s*.033,1.722,.123,.018),.014); // eye sockets
  for(const s of[-1,1])h=mn(h,sph(x,y,z,s*.033,1.72,.101,.0135));
  const w=n3(x*34,y*16,z*34)-.5,w2=Math.sin((x*70+y*42)+w*5)*.006;
  let br=smin(ell(x,y,z,0,1.585,.082,.064,.085,.05),cap(x,y,z,[-.055,1.655,.075],[.055,1.655,.075],.03,.03),.03)+w*.022+w2; // beard
  let ha=ell(x,y,z,0,1.735,-.018,.105,.112,.105)+w*.03+w2;ha=smin(ha,cap(x,y,z,[-.085,1.7,-.04],[-.1,1.53,-.05],.045,.04)+w*.03+w2,.04);ha=smin(ha,cap(x,y,z,[.085,1.7,-.04],[.1,1.53,-.05],.045,.04)+w*.03+w2,.04);ha=smax(ha,-ell(x,y,z,0,1.69,.12,.066,.085,.08),.02);
  h=smin(h,mn(br,ha),.012);
  const cr=L(L(x,(z+.01)*.95)-.108,y-1.785)-.012;const ca=Math.atan2(z+.01,x);const sp=mx(Math.abs(L(x,z+.01)-.112)-.007,mx(1.785-y,(y-1.785)-.055*Math.abs(Math.cos(ca*6))));h=mn(h,mn(cr,sp*.7)); // crown
  d=smin(d,h,.02);
  // legs & robe
  const t=mx(0,mn(1,(1.06-y)/1.0)),a=Math.atan2(z,x);const f=Math.sin(a*11+2.5*n3(x*3,y*2.2,z*3)*3)*.018+Math.sin(a*23+y*6)*.006;
  const rx=.175+.1*t,rz=.13+.12*t;let rob=(L(x/rx,(z-.01)/rz)-1)*mn(rx,rz)*.85+f*(.25+t);rob=smin(rob,cap(x,y,z,[.09,.98,.05],[.13,.55,.16],.095,.075)+f*.4,.06);rob=smin(rob,cap(x,y,z,[.13,.55,.16],[.12,.1,.1],.075,.07)+f*.4,.06);rob=smax(rob,mx(y-1.05-.05*x,.035-y),.03);
  // rolled waist drape + shoulder sash
  rob=smin(rob,L(L(x/.185,z/.145)*.16-.16,y-1.03-.12*x-.02*Math.sin(a*5))-.038+f*.6,.03);
  let sa=cap(x,y,z,[-.17,1.02,.09],[.06,1.26,.13],.05,.05);sa=mn(sa,cap(x,y,z,[.06,1.26,.13],[.2,1.52,.05],.05,.055));sa=mn(sa,cap(x,y,z,[.2,1.52,.05],[.23,1.45,-.12],.055,.05));sa=mn(sa,cap(x,y,z,[.23,1.45,-.12],[.27,.75,-.15],.06,.075));sa+=Math.sin((x*.7-y*.7+z*.2)*85+w*4)*.007;
  d=smin(d,mn(rob,sa),.018);
  for(const s of[-1,1])d=smin(d,ell(x,y,z,s*.11,.045,s>0?.2:.12,.05,.045,.115),.02);
  return d}
export function horse(x,y,z){ // rearing hippocamp-style forepart + body, facing +z, ~1.7 tall
  let d=ell(x,y,z,0,1.0,-.15,.24,.27,.5);d=smin(d,ell(x,y,z,0,1.08,.25,.23,.3,.26),.12);d=smin(d,cap(x,y,z,[0,1.2,.35],[0,1.72,.68],.19,.115),.14);
  d=smin(d,cap(x,y,z,[0,1.76,.7],[0,1.5,1.0],.105,.06),.07);d=smin(d,ell(x,y,z,0,1.49,1.02,.056,.06,.075),.04);for(const s of[-1,1]){d=smin(d,cap(x,y,z,[s*.05,1.84,.64],[s*.065,1.97,.65],.03,.008),.025);d=smin(d,sph(x,y,z,s*.075,1.7,.8,.022),.02)}
  const w=Math.sin(y*40+z*30+3*n3(x*9,y*9,z*9))*.012;d=smin(d,mx(Math.abs(x)-.035,cap(x,y,z,[0,1.84,.55],[0,1.28,.12],.12,.15))+w,.03);
  const lg=(s,p)=>{for(let i=0;i<p.length-1;i++)d=smin(d,cap(x,y,z,[s*p[i][0],p[i][1],p[i][2]],[s*p[i+1][0],p[i+1][1],p[i+1][2]],p[i][3],p[i+1][3]),.05)};
  lg(1,[[.13,.95,.32,.11],[.14,.72,.62,.075],[.14,.42,.55,.05],[.14,.3,.42,.055]]);lg(-1,[[.13,.95,.3,.11],[.14,.55,.42,.07],[.14,.12,.45,.045],[.14,.04,.5,.06]]);lg(1,[[.13,.9,-.45,.17],[.15,.55,-.5,.085],[.15,.3,-.66,.055],[.15,.04,-.58,.06]]);lg(-1,[[.13,.9,-.45,.17],[.15,.55,-.4,.085],[.15,.3,-.52,.055],[.15,.04,-.42,.06]]);
  d=smin(d,cap(x,y,z,[0,1.15,-.6],[0,.75,-.88],.07,.09)+w,.06);return d}
export function diver(x,y,z){let d=ell(x,y,z,0,.02,.15,.19,.13,.33);d=smin(d,ell(x,y,z,0,0,-.18,.16,.12,.2),.1);const hd=sph(x,y,z,0,.03,.66,.115);d=smin(d,mn(hd,cap(x,y,z,[0,.03,.5],[0,.03,.62],.065,.065)),.05);
  d=smin(d,cap(x,y,z,[-.19,.0,.4],[-.32,-.2,.52],.065,.055),.05);d=smin(d,cap(x,y,z,[-.32,-.2,.52],[-.2,-.26,.8],.055,.045),.04);d=smin(d,cap(x,y,z,[.19,0,.4],[.27,-.17,.6],.065,.055),.05);d=smin(d,cap(x,y,z,[.27,-.17,.6],[.16,-.2,.92],.055,.045),.04);
  for(const s of[-1,1]){d=smin(d,cap(x,y,z,[s*.1,0,-.3],[s*.12,-.02,-.72],.098,.07),.05);d=smin(d,cap(x,y,z,[s*.12,-.02,-.72],[s*.12,.03,-1.12],.068,.045),.04);d=smin(d,mx(Math.abs(y-.03+(z+1.35)*.12)-.014,ell(x,0,z,s*.125,0,-1.42,.12+.0*(z),.3,.34)),.03)}
  const tk=cap(x,y,z,[0,.21,-.18],[0,.21,.38],.095,.095);d=mn(d,tk);d=smin(d,cap(x,y,z,[0,.21,.44],[0,.2,.5],.035,.03),.02);const bc=ell(x,y,z,0,.06,.2,.215,.12,.27);d=smin(d,bc,.02);
  d=mn(d,cap(x,y,z,[.05,.2,.48],[.15,.06,.68],.016,.016));d=mn(d,cap(x,y,z,[.15,.06,.68],[.03,-.03,.79],.016,.016));d=smin(d,ell(x,y,z,0,-.025,.775,.04,.032,.03),.01);d=smin(d,ell(x,y,z,0,.055,.755,.082,.052,.04),.012);
  d=mn(d,cap(x,y,z,[.16,-.2,.92],[.16,-.19,1.1],.035,.05));return d}
export const diverMat=(x,y,z)=>L(x,y-.21)<.115&&z>-.3&&z<.5&&y>.14?M.yellow:(z>1.07&&y<-.1?M.lamp:(z<-1.16?M.yellow:M.rubber));
export function dolphin(x,y,z){const c=y+.28*z*z-.1;let d=ell(x,c,z,0,0,0,.15,.17,.62);d=smin(d,ell(x,c,z,0,-.03,.62,.04,.035,.16),.06);d=smin(d,mx(Math.abs(x)-.018,cap(x,c,z,[0,.1,.02],[0,.32,-.14],.09,.015)),.04);d=smin(d,mx(Math.abs(c)-.018,cap(Math.abs(x),c,z,[0,0,-.62],[.24,0,-.82],.08,.02)),.04);d=smin(d,cap(Math.abs(x),c,z,[.1,-.05,.2],[.3,-.18,.05],.05,.015),.04);return d}
export const face=(x,y,z)=>poseidon(x,y,z);
