import * as THREE from 'three';
export const T=[ // [in,out,type,a,b]
 [2.2,8.2,'low','TASIK CHINI, PAHANG','FAKTA  ·  RIZAB BIOSFERA UNESCO SEJAK 2009'],
 [13.5,16.9,'main','MISTERI NAGA','TASIK CHINI'],
 [18.2,24.5,'low','ASAL-USUL TASIK','CERITA LISAN ORANG ASLI JAKUN'],
 [39.6,46.5,'low','DAKWAAN TAHUN 1959','CERITA YANG DILAPORKAN  ·  TIDAK DISAHKAN'],
 [49.4,53.6,'low','KEBANGKITAN','VISUAL REKAAN  ·  DIILHAMKAN DARIPADA LEGENDA'],
 [66.2,74.5,'low','KOTA TENGGELAM','INTERPRETASI ARTISTIK  ·  BUKAN PENEMUAN ARKEOLOGI'],
 [82.0,87.4,'low','MANUSIA DAN TASIK','REKONSTRUKSI VISUAL KEHIDUPAN KAMPUNG'],
 [94.4,99.0,'low','MALAM DI TASIK','DRAMATISASI'],
 [116.6,119.6,'end','ADAKAH NAGA TASIK CHINI SEKADAR LEGENDA...','ATAU ADA SESUATU YANG MASIH BERSEMBUNYI|DI DASAR TASIK INI?']];
export async function titler(P,W,H){for(const[f,u,w]of[['Cinzel','cinzel-latin-400-normal',400],['Cinzel','cinzel-latin-600-normal',600],['Montserrat','montserrat-latin-500-normal',500],['Montserrat','montserrat-latin-600-normal',600]]){const q=new FontFace(f,`url(/assets/${u}.woff2)`,{weight:w});await q.load();document.fonts.add(q)}
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.premultiplyAlpha=true;P.F.uTitle.value=t;const s=H/1080;let last=null;
 const ease=k=>{k=Math.min(Math.max(k,0),1);return k*k*(3-2*k)};
 const txt=(str,X,Y,font,ls,col,al,center)=>{x.font=font;x.letterSpacing=ls+'px';x.fillStyle=col;x.globalAlpha=al;x.textAlign='left';const w=x.measureText(str).width-ls;x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=18*s;x.fillText(str,center?X-w/2:X,Y);x.shadowBlur=0;return w};
 return time=>{const e=T.find(q=>time>=q[0]&&time<=q[1]);if(!e){P.F.uTA.value=0;return}P.F.uTA.value=1;x.clearRect(0,0,W,H);const[a,b,k,A,B]=e;const i=(time-a),o=(b-time);const al=ease(i/.9)*ease(o/.8);const bz='#d9b27a',wh='#f1ece0';
  if(k==='low'){const X=120*s,Y=905*s;x.globalAlpha=al*.40;{x.save();x.translate(X+300*s,Y+20*s);x.scale(1.25,.34);const g=x.createRadialGradient(0,0,0,0,0,640*s);g.addColorStop(0,'rgba(0,8,10,1)');g.addColorStop(.35,'rgba(0,8,10,.68)');g.addColorStop(.7,'rgba(0,8,10,.2)');g.addColorStop(1,'rgba(0,8,10,0)');x.fillStyle=g;x.fillRect(-700*s,-660*s,1400*s,1320*s);x.restore()}x.globalAlpha=al*.95;x.fillStyle=bz;x.fillRect(X,Y-44*s,3*s,82*s*ease(i/.8));txt(A,X+26*s+(1-ease(i/1.2))*-14*s,Y-6*s,`600 ${40*s}px Cinzel`,5*s,wh,al);txt(B,X+27*s,Y+32*s,`600 ${20*s}px Montserrat`,3.2*s,bz,al*ease((i-.35)/.9))}
  else if(k==='main'){const sp=ease(i/3.4),cx=W*.605;x.save();x.globalAlpha=al*.5;x.translate(cx,H*.545);x.scale(1.5,.42);const g=x.createRadialGradient(0,0,0,0,0,560*s);g.addColorStop(0,'rgba(4,14,14,1)');g.addColorStop(.5,'rgba(4,14,14,.55)');g.addColorStop(1,'rgba(4,14,14,0)');x.fillStyle=g;x.fillRect(-560*s,-560*s,1120*s,1120*s);x.restore();txt(A,cx,H*.455,`600 ${72*s}px Cinzel`,(24+6*sp)*s,'#f0cf98',al,1);txt(B,cx,H*.60,`600 ${138*s}px Cinzel`,(16+6*sp)*s,wh,al*ease((i-.25)/.9),1);x.globalAlpha=al*.8;x.fillStyle=bz;const w=430*s*ease(i/1.6);x.fillRect(cx-w/2,H*.65,w,2*s)}
  else{const e2=ease((time-b+.6)/.6);const L=B.split('|');txt(A,W/2,H*.43,`400 ${46*s}px Cinzel`,5*s,wh,ease(i/.7)*ease(o/.5),1);const a2=ease((i-.45)/.7)*ease(o/.5);txt(L[0],W/2,H*.53,`400 ${40*s}px Cinzel`,4*s,bz,a2,1);txt(L[1],W/2,H*.595,`400 ${40*s}px Cinzel`,4*s,bz,a2,1)}
  x.globalAlpha=1;t.needsUpdate=true}}
