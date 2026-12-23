// Pembaca penyata bank: CSV, Excel dan PDF. Semuanya berjalan dalam pelayar; tiada fail dihantar ke mana-mana.
// Hasil setiap baris: {date:'YYYY-MM-DD', desc, amt (sen), type:'in'|'out', bal, ragu, cat, abai}
(()=>{
const CDN=self.LIB_PENYATA||'https://cdn.jsdelivr.net/npm/',LIB={
xlsx:['@e965/xlsx@0.20.3/dist/xlsx.full.min.js','sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT'],
pdf:['pdfjs-dist@3.11.174/legacy/build/pdf.min.js','sha384-OemFRmhjDZwhIKuUld0HJozkF2YErsgDaCL41trxGQZt4/WgnopJQqQl2DvDZ07Z'],
kerja:['pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js','sha384-sS8B4COeBqzQV9DaPpp5cbpF+xz2jPcFbN3L8FL3/dx0RMC6WLUwTUOFm0iFb1lw']};
const siap={};
const muat=n=>siap[n]||(siap[n]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=CDN+LIB[n][0];s.integrity=LIB[n][1];s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{delete siap[n];s.remove();no(ralat('Pembaca fail tidak dapat dimuatkan. Semak sambungan internet dan cuba lagi.'))};document.head.append(s)}));
const ralat=(t,kod)=>Object.assign(new Error(t),{kod,mesra:true});
const pad=n=>String(n).padStart(2,'0');

// ---------- tarikh dan jumlah ----------
const BL={jan:1,feb:2,mar:3,mac:3,apr:4,may:5,mei:5,jun:6,jul:7,aug:8,ogo:8,ogos:8,sep:9,sept:9,oct:10,okt:10,nov:11,dec:12,dis:12};
const sah=(y,m,d)=>{const t=new Date(y,m-1,d);return y>1990&&y<2100&&t.getMonth()===m-1&&t.getDate()===d?`${y}-${pad(m)}-${pad(d)}`:null};
const thn=y=>y==null?null:+y<100?2000+ +y:+y;
// pulangkan {y,m,d,n:panjang teks} pada permulaan teks; y null jika tiada tahun
function awalTarikh(s,md){let r;
 if(r=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/.exec(s))return{y:+r[1],m:+r[2],d:+r[3],n:r[0].length};
 if(r=/^(\d{4})(\d\d)(\d\d)(?!\d)/.exec(s)){if(sah(+r[1],+r[2],+r[3]))return{y:+r[1],m:+r[2],d:+r[3],n:8}}
 if(r=/^(\d{1,2})([-\/.])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/.exec(s))return{y:thn(r[4]),m:+r[md?1:3],d:+r[md?3:1],n:r[0].length};
 if(r=/^(\d{1,2})[-\/](\d{1,2})(?![\d\/-])/.exec(s))return{y:null,m:+r[md?1:2],d:+r[md?2:1],n:r[0].length};
 if(r=/^(\d{1,2})([-\/ ]?)([a-z]{3,9})\b\.?(?:[-\/ ,]*(\d{4})(?!\d)|[-\/](\d{2})(?!\d))?/i.exec(s)){const m=BL[r[3].toLowerCase()]||(/^(january|february|march|april|june|july|august|september|october|november|december|januari|februari|julai|oktober|disember)$/i.test(r[3])?BL[r[3].slice(0,3).toLowerCase()]:0);if(m)return{y:thn(r[4]||r[5]),m,d:+r[1],n:r[0].length}}
 return null}
const elok=t=>t&&t.m>=1&&t.m<=12&&t.d>=1&&t.d<=31?t:null;
function wang(v){ // nombor atau teks ke sen bertanda; null jika bukan jumlah
 if(typeof v==='number')return isFinite(v)?Math.round(v*100):null;
 let t=String(v??'').trim();if(!t)return null;
 const neg=/^\(.*\)$/.test(t)||/^[-−]|[-−]$|\bD[RB]$/i.test(t);
 t=t.replace(/rm|myr|cr$|dr$|db$|[\s,()+−-]/gi,'');
 if(!/^\d*\.?\d+$|^\d+\.$/.test(t))return null;
 const n=Math.round(parseFloat(t)*100);return neg&&n?-n:n}
const tanda=v=>typeof v==='number'?(v<0?'-':''):/\bCR$|\+$|^\+/i.test(String(v).trim())?'+':/^\(.*\)$|^[-−]|[-−]$|\bD[RB]$/i.test(String(v).trim())?'-':'';
const kemas=s=>String(s??'').replace(/\s+/g,' ').replace(/^['\s*|:-]+|[\s*|:-]+$/g,'').slice(0,80);

// ---------- semakan baki: baki sebelum + jumlah = baki selepas ----------
function semakBaki(R,mula){
 const uji=(L,b0)=>{const T=[];let b=b0,ok=0,n=0,kum=0,sel=0;
  L.forEach((r,i)=>{T[i]=r.type;kum++;
   if(r.bal==null){sel+=r.type==='in'?r.amt:-r.amt;return}
   if(b!=null){n+=kum;const d=r.bal-b;
    if(kum===1&&Math.abs(d)===r.amt){T[i]=d>0?'in':'out';ok++}
    else if(d===sel+(r.type==='in'?r.amt:-r.amt))ok+=kum}
   b=r.bal;kum=0;sel=0});
  return{ok,n,T}};
 if(!R.some(r=>r.bal!=null))return null;
 const a=uji(R,mula),z=[...R].reverse(),c=uji(z,null),balik=c.ok>a.ok;
 const p=balik?c:a,L=balik?z:R;
 if(p.n&&p.ok/p.n>=.5)L.forEach((r,i)=>{if(r.type!==p.T[i])r.type=p.T[i];if(p.ok===p.n)r.ragu=false});
 return{ok:p.ok,n:p.n}}

// ---------- jadual (CSV / Excel) ----------
function csv(t){
 const kira=c=>t.split(/\r?\n/).slice(0,30).reduce((s,l)=>s+l.split(c).length-1,0);
 const p=[',',';','\t','|'].sort((a,b)=>kira(b)-kira(a))[0],R=[];let r=[],f='',k=false;
 for(let i=0;i<t.length;i++){const c=t[i];
  if(k){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else k=false}else f+=c}
  else if(c==='"'&&!f.trim()){k=true;f=''}else if(c===p){r.push(f);f=''}
  else if(c==='\n'){r.push(f);R.push(r);r=[];f=''}else if(c!=='\r')f+=c}
 if(f||r.length){r.push(f);R.push(r)}
 return R.filter(r=>r.some(c=>c.trim()))}
const KEPALA={
 date:/^(tarikh|date|tran.*date|posting date|value date|trans.*tarikh|entry date|completed date|started date|tarikh.*)/i,
 debit:/debit|withdraw|pengeluaran|keluar|money out|paid out/i,credit:/credit(?! card)|kredit|deposit|masuk|money in|paid in/i,
 bal:/balance|baki/i,amt:/amount|jumlah|amaun|nilai/i,
 type:/^(jenis|type|dr\/cr|cr\/dr|d\/c|debit\/credit)/i,cat:/^(kategori|category)/i,
 desc:/desc|keterangan|butiran|particular|detail|narrat|merchant|transaction|transaksi|rujukan|reference|payee|name/i};
function teka(J){ // cari baris tajuk dan peranan setiap lajur
 let best=null;
 J.slice(0,40).forEach((r,i)=>{const m={};
  r.forEach((c,j)=>{const t=String(c??'').trim();if(!t||t.length>45)return;for(const k of ['type','date','bal','debit','credit','cat','amt','desc'])if(m[k]==null&&KEPALA[k].test(t)){m[k]=j;break}});
  const n=Object.keys(m).length,ok=m.date!=null&&(m.amt!=null||m.debit!=null||m.credit!=null);
  if(ok&&(!best||n>best.n))best={n,m,i}});
 if(best){const d=J[best.i].map((c,j)=>[j,String(c??'')]).filter(([j,c])=>/desc|keterangan|butiran|particular|detail|merchant/i.test(c)&&!Object.entries(best.m).some(([k,v])=>v===j&&k!=='desc'));if(d.length)best.m.desc=d[0][0];
  return{kepala:best.i,...best.m}}
 // tiada tajuk: teka daripada kandungan
 const n=Math.max(...J.map(r=>r.length)),S=J.slice(0,60),kad=j=>f=>S.filter(r=>f(r[j])).length/S.length,m={kepala:-1};
 for(let j=0;j<n;j++){const p=kad(j);if(m.date==null&&p(c=>typeof c==='string'&&elok(awalTarikh(c.trim())))>.6)m.date=j;
  else if(p(c=>c!==''&&wang(c)!=null)>.6){if(m.amt==null)m.amt=j;else if(m.bal==null)m.bal=j}
  else if(m.desc==null&&p(c=>/[a-z]{3}/i.test(String(c??'')))>.5)m.desc=j}
 return m}
function drJadual(J,m,o={}){
 const isi=J.slice((m.kepala??-1)+1),sel=(r,k)=>m[k]==null||m[k]===''?'':r[m[k]]??'';
 const T=isi.map(r=>String(sel(r,'date')).trim());
 const X=T.map(t=>/^(\d{1,2})[\/.-](\d{1,2})[\/.-]/.exec(t)).filter(Boolean),md=X.some(x=>+x[2]>12)&&!X.some(x=>+x[1]>12);
 const th=+(/20\d\d/.exec(J.slice(0,40).flat().join(' '))||[new Date().getFullYear()])[0];
 const R=[];let lepas=0,awal=null;
 isi.forEach((r,i)=>{
  const c=sel(r,'date');let d=null;
  if(typeof c==='number'&&c>20000&&c<80000){const t=new Date(Date.UTC(1899,11,30)+Math.floor(c)*864e5);d=sah(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate())}
  else{const t=elok(awalTarikh(T[i],md));d=t&&sah(t.y||th,t.m,t.d)}
  const bal=wang(sel(r,'bal')),desc=kemas(sel(r,'desc'));
  if(LANGKAU.test(desc)){if(AWAL.test(desc)&&bal!=null&&!R.length)awal=bal;return}
  if(!d){if(r.some(x=>wang(x)))lepas++;return}
  let amt,type,ragu=false;const db=wang(sel(r,'debit')),kr=wang(sel(r,'credit')),am=sel(r,'amt'),a=wang(am);
  if(db||kr){type=db?'out':'in';amt=Math.abs(db||kr)}
  else if(a){amt=Math.abs(a);const j=String(sel(r,'type')),s=tanda(am);
   if(/^(d|dr|db|debit|belanja|keluar|out|withdraw.*)$/i.test(j.trim()))type='out';else if(/^(c|cr|credit|kredit|pendapatan|masuk|in|deposit)$/i.test(j.trim()))type='in';
   else if(s==='-')type='out';else if(s==='+')type='in';else{type=null}}
  else{if(bal==null)lepas++;return}
  R.push({date:d,desc:desc||'Tanpa keterangan',amt,type,bal,ragu,asal:kemas(sel(r,'cat'))})});
 // jumlah tanpa tanda: jika fail ada nombor negatif, positif bermaksud masuk
 const ada=R.some(r=>r.type==='out')&&m.type==null,L=R.filter(r=>!r.type);
 L.forEach(r=>{r.type=o.positif||(ada?'in':'out');r.ragu=!o.positif&&!ada});
 return{R,lepas,awal}}

// ---------- PDF ----------
const LANGKAU=/^\W*(balance|baki|opening|closing|beginning|ending|ledger|previous balance|brought|carried|total|jumlah|sub-?total|b\/f|c\/f)\b(?!\s*(energ|health|sport))/i;
const AWAL=/opening|beginning|previous|brought|b\/f|awal|permulaan|bawa (ke )?(hadapan|depan)|lepas/i;
const WANG=/(?<![\d.,\/])([-+(])?(?:RM ?)?(\d{1,3}(?:,\d{3})+|\d*)\.(\d{2})(?![\d.,%\/])(?: ?(CR|DR|DB)\b|( ?[-+)])(?![\d.]))?/gi;
const KAKI=/(statement|penyata|page|halaman|muka ?surat|protected by pidm|dilindungi oleh pidm|www\.|https?:|customer service|perhatian|note:|nota:|\bsdn\.? ?bhd.*registration|end of statement|tamat penyata)/i;
function barisPdf(items){ // kumpul cebisan teks ikut baris, simpan kedudukan x setiap aksara
 const L=[];
 for(const it of items){if(!it.str||!it.str.trim())continue;const x=it.transform[4],y=it.transform[5],h=Math.abs(it.transform[3])||it.height||9;
  let l=L.find(l=>Math.abs(l.y-y)<Math.max(2,h*.3));if(!l)L.push(l={y,h,c:[]});l.c.push({x,w:it.width,s:it.str})}
 return L.sort((a,b)=>b.y-a.y).map(l=>{l.c.sort((a,b)=>a.x-b.x);let t='',X=[],e=null;
  for(const c of l.c){const u=c.w/c.s.length;if(e!=null&&c.x-e>u*.35&&!t.endsWith(' ')){t+=' ';X.push(e)}for(let i=0;i<c.s.length;i++){t+=c.s[i];X.push(c.x+u*i)}e=c.x+c.w}
  return{t,X,y:l.y,h:l.h,akhir:e}})}
function drHalaman(H){
 const semua=H.flat().map(l=>l.t).join('\n');
 const TR=[];semua.replace(/\d{1,2}[-\/ .](?:\d{1,2}|[a-z]{3,9})[-\/ .,]+\d{2,4}/gi,s=>{const t=elok(awalTarikh(s));if(t&&t.y&&sah(t.y,t.m,t.d)&&t.y<=new Date().getFullYear()+1&&t.y>2000)TR.push(t.y*100+t.m)});
 const kira={};TR.forEach(x=>kira[x]=(kira[x]||0)+1);const tamat=TR.length?Math.max(...TR):null;
 const thKosong=+(/\b20\d\d\b/.exec(semua)||[new Date().getFullYear()])[0];
 const tahun=m=>tamat?(m>tamat%100?Math.floor(tamat/100)-1:Math.floor(tamat/100)):thKosong;
 const R=[];let K=null,awal=null,adaBaki=/balance|baki/i.test(semua),lepas=0;
 for(const h of H){let kini=null,tarikh=null,tunggu=null;
  for(const l of h){
   const t=l.t,p=k=>{const r=k.exec(t);return r?{a:l.X[r.index],b:l.X[Math.min(l.X.length-1,r.index+r[0].length-1)]+4}:null};
   // baris tajuk lajur
   const db=p(/debit|withdrawals?|pengeluaran|money out|keluar/i),kr=p(/credit|deposits?|kredit|money in|masuk/i);
   if(db&&kr&&!/\d\.\d\d/.test(t)&&t.length<160){const b=p(/balance|baki/i);K={out:db,in:kr,...(b?{bal:b}:{})};kini=tunggu=null;continue}
   const W=[...t.matchAll(WANG)].map(r=>({i:r.index,e:r.index+r[0].length,v:Math.round(parseFloat((r[2].replace(/,/g,'')||'0')+'.'+r[3])*100),s:r[4]?(/cr/i.test(r[4])?'+':'-'):(r[1]==='('||(r[5]||r[1]||'').includes('-'))?'-':(r[5]||r[1]||'').includes('+')?'+':'',x:l.X[Math.min(l.X.length-1,r.index+r[0].length-1)]+4,x0:l.X[r.index]}));
   // hanya jumlah di hujung baris; yang di tengah ialah sebahagian keterangan
   const Z=[];for(let i=W.length-1,e=t.length;i>=0;i--){if(t.slice(W[i].e,e).trim())break;Z.unshift(W[i]);e=W[i].i}
   const L0=t.replace(/^\s+/,''),off=t.length-L0.length;let g=elok(awalTarikh(L0)),n=0;
   if(g&&!(g.y?sah(g.y,g.m,g.d):sah(2024,g.m,g.d)))g=null;
   if(g){n=off+g.n;const s=t.slice(n),q=s.length-s.trimStart().length,g2=elok(awalTarikh(s.trimStart()));if(g2&&(q||0)>0)n+=q+g2.n}
   const badan=kemas(t.slice(n,Z.length?Z[0].i:t.length));
   if(LANGKAU.test(badan)){if(AWAL.test(badan)&&Z.length&&!R.length&&awal==null){const z=Z.at(-1);awal=z.s==='-'?-z.v:z.v}kini=tunggu=null;continue}
   if(g){const y=g.y||tahun(g.m);tarikh=sah(y,g.m,g.d);kini=null}
   if(Z.length&&tarikh&&(g||tunggu||K)){
    let A=null,b=null,type=null,ragu=false;
    if(K){const jr=z=>Object.entries(K).map(([k,c])=>[k,Math.min(Math.abs(z.x-c.b),Math.abs(z.x0-c.a),Math.abs((z.x+z.x0)/2-(c.a+c.b)/2))]).sort((a,b)=>a[1]-b[1])[0];
     for(const z of Z){const [k,d]=jr(z);if(!g&&!tunggu&&d>30)continue;if(k==='bal')b=z.s==='-'?-z.v:z.v;else if(z.v){A=z;type=k}}}
    else{let S=Z;if(adaBaki&&Z.length>1){const z=Z.at(-1);b=z.s==='-'?-z.v:z.v;S=Z.slice(0,-1)}
     A=S.filter(z=>z.v).at(-1);if(A){type=A.s==='+'?'in':A.s==='-'?'out':null;if(!type){type='out';ragu=adaBaki||!/credit card|kad kredit/i.test(semua)}}}
    if(A){const d=kemas([tunggu,badan].filter(Boolean).join(' '));kini={date:tarikh,desc:d||'Tanpa keterangan',amt:A.v,type,bal:b,ragu,y:l.y,h:l.h,k:0};R.push(kini);tunggu=null;continue}
    if(g&&b!=null&&!R.length&&awal==null)awal=b}
   if(g&&!Z.length){tunggu=badan;continue}
   if(g)lepas++;
   // baris sambungan keterangan
   if(kini&&!Z.length&&kini.k<3&&kini.y-l.y<l.h*3.2&&!KAKI.test(t)&&/[a-z]{2}/i.test(t)){if(kini.desc==='Tanpa keterangan')kini.desc='';kini.desc=kemas(kini.desc+' '+t);kini.k++;kini.y=l.y}
   else if(tunggu&&!Z.length&&!KAKI.test(t))tunggu+=' '+t.trim();
   else if(!Z.length)kini=null}}
 return{R:R.map(({y,h,k,...r})=>r),awal,lepas}}

async function bacaPdf(buf,kata){
 await muat('pdf');await muat('kerja'); // kerja dimuat terus supaya tiada Worker luar diperlukan
 let d;try{d=await pdfjsLib.getDocument({data:buf,password:kata||undefined,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,verbosity:0}).promise}
 catch(e){if(e.name==='PasswordException')throw ralat(e.code===2?'Kata laluan tidak betul. Cuba lagi.':'PDF ini dikunci.','kunci');throw ralat('PDF ini tidak dapat dibaca. Fail mungkin rosak.')}
 const H=[];let ada=0;for(let i=1;i<=Math.min(d.numPages,200);i++){const p=await d.getPage(i),c=await p.getTextContent();ada+=c.items.length;H.push(barisPdf(c.items))}
 d.destroy();if(ada<10)throw ralat('PDF ini ialah gambar imbasan, jadi tiada teks untuk dibaca. Muat turun penyata asal daripada laman web bank.');
 return drHalaman(H)}

async function baca(file,kata){
 if(file.size>20*1024*1024)throw ralat('Fail melebihi 20 MB.');
 const n=file.name.toLowerCase(),buf=await file.arrayBuffer(),u=new Uint8Array(buf);
 let o={nama:file.name},J=null;
 if(u[0]===37&&u[1]===80&&u[2]===68&&u[3]===70||n.endsWith('.pdf'))Object.assign(o,await bacaPdf(u,kata));
 else if(/\.(xlsx|xls|xlsm|ods)$/.test(n)||u[0]===80&&u[1]===75||u[0]===0xD0&&u[1]===0xCF){await muat('xlsx');let w;try{w=XLSX.read(u,{type:'array',raw:true})}catch(e){throw ralat(/password|encrypt/i.test(e.message)?'Fail Excel ini dikunci. Buka dalam Excel, buang kata laluan, kemudian import semula.':'Fail Excel ini tidak dapat dibaca.')}
  const S=w.SheetNames.map(s=>XLSX.utils.sheet_to_json(w.Sheets[s],{header:1,raw:true,defval:''})).filter(s=>s.length);
  J=S.sort((a,b)=>(teka(b).date!=null)-(teka(a).date!=null)||b.length-a.length)[0]}
 else if(/\.(csv|txt|tsv)$/.test(n)){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch{t=new TextDecoder(u[0]===0xFF||u[0]===0xFE?'utf-16':'windows-1252').decode(u)}J=csv(t.replace(/^\uFEFF/,''))}
 else throw ralat('Jenis fail ini tidak disokong. Guna PDF, CSV atau Excel.');
 if(J){if(!J.length)throw ralat('Fail ini kosong.');o.jadual=J.slice(0,10001).map(r=>Array.from(r,c=>c??''));o.peta=teka(o.jadual);Object.assign(o,drJadual(o.jadual,o.peta))}
 o.semak=semakBaki(o.R,o.awal);return o}
function semula(o,peta,positif){o.peta=peta;o.positif=positif;Object.assign(o,drJadual(o.jadual,peta,{positif}));o.semak=semakBaki(o.R,o.awal);return o}

// ---------- kategori ----------
const RUL=[['langgan',/netflix|spotify|youtube|google ?(one|play|storage)|apple\.com|itunes|icloud|openai|chatgpt|claude|anthropic|adobe|canva|disney|microsoft|viu\b|iqiyi/],
['makan',/grab ?food|food ?panda|shopee ?food|restoran|restaurant|kopi|coffee|cafe|kafe|starbucks|zus|tealive|mc ?donald|kfc|pizza|burger|mamak|nasi|bakery|makan|sushi|lotus|tesco|\baeon\b(?! credit)|mydin|jaya grocer|village grocer|speedmart|econsave|giant|pasar|grocer|nsk/],
['angkut',/petronas|petron\b|\bshell\b|\bbhp\b|caltex|petrol|minyak|\brfid\b|parking|parkir|\bgrab\b|rapid|\bktm\b|\bmrt\b|\blrt\b|\btoll?\b|plus ?miles|air ?asia|batik air|bengkel|tyre|tayar/],
['bil',/\btnb\b|tenaga nasional|air selangor|syabas|\bsaj\b|indah water|\biwk\b|unifi|telekom|maxis|celcom|\bdigi\b|celcomdigi|u ?mobile|time dotcom|astro|yes 4g|hotlink|takaful|insurance|insurans|prudential|\baia\b/],
['sihat',/klinik|clinic|hospital|farmasi|pharmacy|guardian|watsons|caring|dental|pergigian|\bgym\b|fitness|optik/],
['rumah',/\bsewa\b|\brent(al)?\b|housing loan|pinjaman perumahan|home loan|mortgage|maintenance fee|ikea/],
['beli',/shopee|lazada|tiktok|shein|zalora|uniqlo|mr\.? ?d\.?i\.?y|\bh&m\b|padini|decathlon|popular|machines|senheng|harvey/]];
const kunci=s=>s.toLowerCase().replace(/[^a-z ]+/g,' ').replace(/\b\w\b/g,' ').replace(/\s+/g,' ').trim();
function kategori(r,belajar,KAT,MASUK){const M=r.type==='in'?MASUK:KAT,s=r.desc.toLowerCase(),b=belajar.get(r.type+kunci(r.desc));
 if(b&&M[b])return b;
 const a=Object.keys(M).find(k=>r.asal&&M[k].toLowerCase()===r.asal.toLowerCase());if(a)return a;
 if(r.type==='in')return /gaji|salary|payroll|salari/.test(s)?'gaji':'masukLain';
 return(RUL.find(([,x])=>x.test(s))||['lain'])[0]}
const bayarKad=r=>r.type==='in'&&/payment.*(thank|received)|bayaran.*(terima kasih|diterima)/i.test(r.desc);
const cincang=s=>{let a=0x811c9dc5,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}return(a>>>0).toString(36)+(b>>>0).toString(36)};
self.Penyata={baca,semula,kategori,kunci,bayarKad,cincang,_:{csv,teka,drJadual,semakBaki,wang,awalTarikh}};
})();
