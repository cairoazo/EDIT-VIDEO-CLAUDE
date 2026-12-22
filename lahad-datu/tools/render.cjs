// guna: node render.cjs OUT.mp4            (penuh, 3 worker)
//       node render.cjs --stills DIR t1 t2 ...
const {chromium}=require('playwright'),{spawn,execFileSync}=require('child_process'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),FPS=30;
(async()=>{const srv=http.createServer((q,s)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(R)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}
 s.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)}).listen(0);
const url=`http://127.0.0.1:${srv.address().port}/index.html`,b=await chromium.launch();
const open=async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.error('ERR',e.message));await p.goto(url);await p.waitForFunction('window.READY',{timeout:60000});const e=await p.evaluate('window.ERR');if(e)console.error('gambar gagal',e);return p};
const a=process.argv.slice(2);
if(a[0]=='--stills'){const p=await open();for(const t of a.slice(2)){await p.evaluate(t=>seek(t),+t);await p.screenshot({path:`${a[1]}/${(+t).toFixed(2).padStart(5,'0')}.jpg`,type:'jpeg',quality:85})}}
else{const out=a[0],N=3,p0=await open(),dur=await p0.evaluate('D.dur');await p0.close();const F=Math.round(dur*FPS),seg=[];
 await Promise.all([...Array(N)].map(async(_,w)=>{const p=await open(),s=Math.floor(F*w/N),e=Math.floor(F*(w+1)/N),f=`${out}.${w}.mp4`;seg[w]=f;
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-r',FPS,'-i','-','-vf','noise=alls=7:allf=t,format=yuv420p','-c:v','libx264','-preset','medium','-b:v','9M','-maxrate','13M','-bufsize','20M','-threads','1',f],{stdio:['pipe','inherit','inherit']});
  for(let i=s;i<e;i++){await p.evaluate(t=>seek(t),i/FPS);const j=await p.screenshot({type:'jpeg',quality:95});if(!ff.stdin.write(j))await new Promise(r=>ff.stdin.once('drain',r))}
  ff.stdin.end();await new Promise(r=>ff.on('close',r))}));
 fs.writeFileSync(out+'.txt',seg.map(f=>`file '${path.resolve(f)}'`).join('\n'));
 execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',out+'.txt','-i',path.join(R,'audio/mix.m4a'),'-map','0:v','-map','1:a','-c','copy','-t',String(dur),'-movflags','+faststart',out]);seg.forEach(f=>fs.unlinkSync(f));fs.unlinkSync(out+'.txt')}
await b.close();srv.close()})();
