// node render.js --stills | --frames a b | --at 3.5,12 ; bingkai siap dilangkau, jadi render boleh disambung.
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const A=process.argv.slice(2),opt=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:A[i+1]};
const W=+opt('w',1080),H=+opt('h',Math.round(W*16/9)),FPS=30,CUTS=[0,7.5,20,35,55,67.5,85],STILL=[4.2,12.2,28.8,45.9,65.2,77.5];
const types={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.json':'application/json'};
const srv=http.createServer((q,s)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});s.end(d)})});
srv.listen(0,'127.0.0.1',async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();let bad=0;
 p.on('console',m=>{const t=m.text();if(m.type()=='error'&&!t.includes('404')||t.includes('THREE.WebGLProgram')){bad++;if(bad<9)console.log((t.match(/ERROR:.*/g)||[]).slice(0,4).join('\n')+'\n'+(t.match(/^> .*/m)||[t.slice(0,300)])[0].slice(0,400))}});p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,900)));
 await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?w=${W}&h=${H}`);await p.waitForFunction('window.ready',null,{timeout:120000});
 let jobs=[];if(A.includes('--stills')||A.includes('--at')){const at=opt('at')?opt('at').split(',').map(Number):STILL;const dir=opt('out','stills');fs.mkdirSync(dir,{recursive:true});jobs=at.map(t=>[Math.round(t*FPS),`${dir}/t${t.toFixed(2).padStart(5,'0')}.jpg`,1])}
 else{const i=A.indexOf('--frames'),a=+A[i+1],z=+A[i+2],st=+opt('step',1);for(let n=a;n<z;n+=st){let s=0;while(s<5&&n/FPS>=CUTS[s+1])s++;const d=`${opt('out','frames')}/babak${s+1}`;fs.mkdirSync(d,{recursive:true});const f=`${d}/f${String(n).padStart(5,'0')}.jpg`;if(!fs.existsSync(f))jobs.push([n,f,0])}}
 for(const[n,f]of jobs){const t0=Date.now();const s=await p.evaluate(([n,h])=>window.renderFrame(n,h),[n,!A.includes('--nohud')]);fs.writeFileSync(f+'.tmp',Buffer.from(s,'base64'));fs.renameSync(f+'.tmp',f);console.log(f,((Date.now()-t0)/1000).toFixed(1)+'s')}
 console.log(JSON.stringify(await p.evaluate('window.info')));await b.close();srv.close()});
