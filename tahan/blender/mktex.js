// Renders cloth, sign and flag textures with Chromium.
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const out=path.join(__dirname,'tex');fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();const shot=async(n,w,h,html)=>{const p=await b.newPage({viewport:{width:w,height:h}});await p.setContent('<style>*{margin:0}body{overflow:hidden}</style>'+html);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);await p.screenshot({path:path.join(out,n)});await p.close()};
let r='';let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.abs(x-7.5)/7.5,k=(y/16);if(R()<Math.max(0,k*1.25-.35)*(.35+d))r+=`<rect x="${x*50+4}" y="${y*50+4}" width="42" height="42" rx="5" fill="${R()<.8?'#e2ae2a':'#e8e9ec'}"/>`}
await shot('jersey.png',800,800,`<svg width=800 height=800><rect width=800 height=800 fill="#14213f"/>${r}</svg>`);
let z='';[['#e2ae2a',330],['#c92a2f',400],['#14213f',440],['#c92a2f',480],['#e2ae2a',560]].forEach(([c,y])=>{let p='';for(let x=0;x<=8;x++)p+=`${x?'L':'M'}${x*100} ${y+(x%2?45:0)}`;z+=`<path d="${p}" stroke="${c}" stroke-width="30" fill="none"/>`});
await shot('sleeve.png',800,800,`<svg width=800 height=800><rect width=800 height=800 fill="#14213f"/>${z}</svg>`);
// Jalur Gemilang, 2:1. 14 stripes; canton 8 stripes deep, half the length; 14-point star.
const H=1400,W=2800,u=H/14;let st='';for(let i=0;i<14;i++)st+=`<rect y="${i*u}" width="${W}" height="${u+.5}" fill="${i%2?'#fff':'#cc0000'}"/>`;
const cx=820,cy=400;let sp='';for(let i=0;i<28;i++){const a=-Math.PI/2+i*Math.PI/14,q=i%2?135:250;sp+=`${i?'L':'M'}${cx+q*Math.cos(a)} ${cy+q*Math.sin(a)}`}
await shot('flag.png',1400,700,`<svg width=1400 height=700 viewBox="0 0 ${W} ${H}">${st}<rect width="${W/2}" height="${8*u}" fill="#000066"/><mask id=m><rect width="${W}" height="${H}" fill="#fff"/><circle cx="672" cy="400" r="262" fill="#000"/></mask><circle cx="590" cy="400" r="300" fill="#ffcc00" mask="url(#m)"/><path d="${sp}Z" fill="#ffcc00"/></svg>`);
const f=f=>fs.readFileSync(f).toString('base64');
const ar=process.env.ARFONT?`@font-face{font-family:ar;src:url(data:font/woff2;base64,${f(process.env.ARFONT)})}`:'';const mo=`@font-face{font-family:mo;src:url(data:font/woff2;base64,${f(path.join(__dirname,'../../project/assets/fonts/montserrat-latin-800-normal.woff2'))})}`;
const bd='background:repeating-linear-gradient(2deg,#5a3329 0 9px,#55302670 9px 17px,#613a2f 17px 24px),#5a3329;color:#eec24a;font-family:mo;text-align:center;text-shadow:3px 4px 0 #2b150f';
await shot('sign1.png',1600,300,`<style>${ar}${mo}</style><div style="${bd};height:300px"><div style="font-size:122px;line-height:170px;letter-spacing:12px">GUNUNG TAHAN</div><div style="font:100px/110px ar;direction:rtl">ݢونوڠ تاهن</div></div>`);
await shot('sign2.png',1600,240,`<style>${mo}</style><div style="${bd};height:240px;letter-spacing:7px"><div style="font-size:80px;line-height:120px;padding-top:6px">TAMAN NEGARA PAHANG</div><div style="font-size:74px;line-height:90px">2187M / 7175FT</div></div>`);
await b.close()})();
// Route map prop: contour lines and a dashed trail to the summit.
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:600}});let c='';for(const [x,y,k] of [[680,210,9],[260,400,6]])for(let i=1;i<=k;i++)c+=`<ellipse cx="${x}" cy="${y}" rx="${i*30}" ry="${i*20}" transform="rotate(${i*5} ${x} ${y})" fill="none" stroke="#a8743a" stroke-width="3"/>`;
await p.setContent(`<style>*{margin:0}</style><svg width=1000 height=600><rect width=1000 height=600 fill="#ecd9a4"/><path d="M0 470Q200 330 420 480T1000 430V600H0Z" fill="#a9c07a"/>${c}<path d="M0 330Q250 260 420 360T800 420T1000 340" stroke="#4d93b8" stroke-width="12" fill="none"/><path d="M90 540Q240 470 330 350T560 300T680 210" stroke="#c23a2a" stroke-width="9" stroke-dasharray="24 14" fill="none"/><path d="M680 150l45 75h-90z" fill="#c23a2a"/>${[200,400,600,800].map(x=>`<path d="M${x} 0V600" stroke="#c9ae70" stroke-width="3"/>`).join('')}</svg>`);await p.screenshot({path:path.join(out,'map.png')});await b.close()})();
