// Teks dan sari kata: dilukis SELEPAS post effect, terus pada kanvas akhir.
import {clamp,ss,ease} from './lib.js';
export const CARDS=[
 {a:1.0,b:6.6,num:678.9,dec:1,unit:'m',txt:'Lebih setengah kilometer ke langit',src:'Wikipedia; ALCONPAT 2025'},
 {a:8.6,b:13.7,num:1958,dec:0,unit:'',year:1,txt:'Taman Merdeka dibuka di tapak ini',src:'The Vibes; Reclaim Merdeka Park'},
 {a:27.4,b:34.4,num:4,dec:0,unit:'m',year:1,txt:'Tebal rakit konkrit di bawah menara',src:'ALCONPAT 2025; The Edge'},
 {a:43.6,b:54.3,num:500,dec:0,unit:'m',pre:'±',txt:'Konkrit dipam terus dari bumi',src:'ALCONPAT 2025; The Edge'},
 {a:56.2,b:62.2,num:18144,dec:0,unit:'',txt:'Panel kaca bersegi, diilhamkan songket',src:'Wikipedia (angka rancangan); The Builders Report'},
 {a:73.4,b:79.6,num:2057,dec:0,unit:'',year:1,txt:'100 tahun Merdeka',src:'Kiraan dari 31 Ogos 1957'}];
export const SUBS=[]; // diisi selepas VO dirakam: [mula,tamat,teks]
const fmt=(n,d)=>n.toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g,',');
export function drawHUD(c,W,Hh,t,proj,subs=SUBS){const k=Hh/1080;c.save();c.scale(k,k);const w=W/k;c.textBaseline='alphabetic';
 for(const q of CARDS){if(t<q.a||t>q.b)continue;const i=ease((t-q.a)/.7),o=1-ease((t-q.b+.45)/.45);const al=i*o;const X=112,Y=742;c.globalAlpha=al;c.shadowColor='rgba(0,12,20,.75)';c.shadowBlur=22;
  const cnt=q.year?q.num:q.num*ease((t-q.a)/1.3);const s=(q.pre||'')+(q.year?String(q.num):fmt(cnt,q.dec));c.font='700 168px SairaC';c.fillStyle='#fff';c.fillText(s,X-6,Y);const nw=c.measureText(s).width;c.font='600 72px SairaC';c.fillStyle='#5fe3ff';c.fillText(q.unit,X+nw+10,Y);
  c.shadowBlur=14;c.font='600 38px Saira';c.fillStyle='#fff';c.fillText(q.txt,X,Y+60);c.font='400 21px Saira';c.fillStyle='rgba(214,236,243,.86)';c.fillText('Sumber: '+q.src,X,Y+98);
  c.shadowBlur=0;c.fillStyle='#35d6ff';c.fillRect(X-26,Y-122,3,(222)*i)}
 if(t>24.5&&t<30.3){const al=ss(24.5,25.2,t)*(1-ss(29.9,30.3,t));const A=proj(41.4,-25,1),B=proj(41.4,-29,1);c.globalAlpha=al;c.strokeStyle='#5fe3ff';c.lineWidth=3;const x=A[0]*w+14,y0=A[1]*1080,y1=B[1]*1080;c.beginPath();c.moveTo(x-8,y0);c.lineTo(x+8,y0);c.moveTo(x,y0);c.lineTo(x,y1);c.moveTo(x-8,y1);c.lineTo(x+8,y1);c.moveTo(x,(y0+y1)/2);c.lineTo(x+52,(y0+y1)/2);c.stroke();c.shadowColor='rgba(0,12,20,.9)';c.shadowBlur=12;c.font='600 34px Saira';c.fillStyle='#fff';c.fillText('4 m',x+62,(y0+y1)/2+12);c.shadowBlur=0}
 if(t>=67.5){const al=ss(67.8,68.5,t)*(1-ss(84.2,84.9,t));c.globalAlpha=al;c.font='600 26px Saira';const s='Visualisasi masa depan';const m=c.measureText(s).width;c.fillStyle='rgba(2,20,28,.62)';c.fillRect(w-112-m-40,84,m+40,50);c.fillStyle='#ffb067';c.fillRect(w-112-m-40,84,4,50);c.fillStyle='#fff';c.fillText(s,w-112-m-18,118)}
 if(t>80){const i=ease((t-80.1)/.9),al=i*(1-ss(84.3,84.95,t));c.globalAlpha=al;c.textAlign='center';c.shadowColor='rgba(0,12,20,.85)';c.shadowBlur=26;c.font='700 104px SairaC';c.fillStyle='#fff';c.fillText('MACAM MANA MERDEKA 118 DIBANGUN?',w/2,822);c.shadowBlur=14;c.font='600 34px Saira';c.fillStyle='#ffc58a';c.fillText('kini Menara Merdeka Maybank',w/2,880);c.shadowBlur=0;c.fillStyle='#35d6ff';c.fillRect(w/2-300*i,712,600*i,3);c.textAlign='left'}
 for(const[a,b,s]of subs){if(t<a||t>b)continue;c.globalAlpha=Math.min(ss(a,a+.15,t),1-ss(b-.12,b,t));c.font='600 40px Saira';c.textAlign='center';c.lineJoin='round';c.strokeStyle='rgba(0,0,0,.8)';c.lineWidth=8;const L=s.split('\n');L.forEach((l,i)=>{const y=990-(L.length-1-i)*52;c.strokeText(l,w/2,y);c.fillStyle='#fff';c.fillText(l,w/2,y)});c.textAlign='left'}
 c.restore()}
