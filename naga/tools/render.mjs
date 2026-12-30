// node render.mjs --frames a-b[:step] | --stills f1,f2 ; --size WxH --out OWxOH --n subframes --o file.mp4|dir
import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';import {createRequire} from 'module';
const {chromium}=createRequire('/')('playwright');
const A={};process.argv.slice(2).forEach((a,i,v)=>{if(a.startsWith('--'))A[a.slice(2)]=v[i+1]});
const root=path.resolve(import.meta.dirname,'..');const [W,H]=(A.size||'960x540').split('x').map(Number),[OW,OH]=(A.out||A.size||'960x540').split('x').map(Number);const N=+(A.n||4);
let fr=[];if(A.stills)fr=A.stills.split(',').map(Number);else{const m=A.frames.match(/(\d+)-(\d+)(?::(\d+))?/);for(let f=+m[1];f<=+m[2];f+=+(m[3]||1))fr.push(f)}
const T={'.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png'};let sink=null;const FB=Buffer.alloc(OW*OH*4); // one reused frame buffer: keeping each 33 MB frame alive exhausted memory
const srv=http.createServer((q,s)=>{if(q.method==='POST'){let n=0;q.on('data',d=>{d.copy(FB,n);n+=d.length});q.on('end',async()=>{await sink(vid?FB:Buffer.from(FB));s.end('ok');global.gc?.()});return}
 const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(root,u.startsWith('/assets')?u:'/src'+u);fs.readFile(f,(e,d)=>{if(e){s.statusCode=404;return s.end()}s.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');s.end(d)})});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;
const ff=(args)=>spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${OW}x${OH}`,'-r','24','-thread_queue_size','1','-i','-','-filter_threads','1','-vf','vflip',...args],{stdio:['pipe','inherit','inherit']});
let enc=null,ends=[];const vid=A.o.endsWith('.mp4');
if(vid){enc=ff(['-c:v','libx264','-preset',A.preset||'veryfast','-crf',A.crf||'14','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-threads','2','-x264-params','rc-lookahead=6:sync-lookahead=0',A.o]);ends.push(new Promise(r=>enc.on('close',r)))}else fs.mkdirSync(A.o,{recursive:true});
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-frame-rate-limit']});
const p=await b.newPage();p.on('console',m=>{const t=m.text();if(!t.includes('GPU stall'))console.log('[pg]',t.slice(0,1500))});p.on('pageerror',e=>console.log('[err]',e.stack));
await p.goto(`http://127.0.0.1:${port}/index.html?w=${W}&h=${H}&ow=${OW}&oh=${OH}${A.dbg?'&dbg=1':''}${A.q?'&'+A.q:''}`);await p.waitForFunction('window.ready',null,{timeout:300000});
let cur=0;sink=async buf=>{if(vid){await new Promise((r,j)=>enc.stdin.write(buf,e=>e?j(e):r()))}else{const e=ff(['-frames:v','1',path.join(A.o,String(cur).padStart(5,'0')+'.'+(A.ext||'jpg'))]);ends.push(new Promise(r=>e.on('close',r)));e.stdin.end(buf)}};
const t0=Date.now();for(const f of fr){cur=f;const ms=await p.evaluate(([f,N])=>window.render(f,N,'/frame'),[f,N]);if(!vid||f%24===0)console.log(`f${f} ${Math.round(ms)}ms  elapsed ${Math.round((Date.now()-t0)/1000)}s`)}
if(vid)enc.stdin.end();await Promise.all(ends);await b.close();srv.close();console.log('done',A.o);
