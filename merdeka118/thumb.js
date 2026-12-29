// node thumb.js latar.jpg output/thumbnail.png
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const [,,I,O]=process.argv;
const f=(p)=>'data:font/woff2;base64,'+fs.readFileSync(path.join(__dirname,'node_modules/@fontsource/saira-condensed/files',p)).toString('base64');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.setContent(`<style>@font-face{font-family:S;font-weight:700;src:url(${f('saira-condensed-latin-700-normal.woff2')})}
body{margin:0;width:1080px;height:1920px;background:url(data:image/jpeg;base64,${fs.readFileSync(I).toString('base64')}) center/cover;font:700 100px S;color:#fff;position:relative}
.g{position:absolute;inset:0;background:linear-gradient(180deg,rgba(2,10,16,0) 48%,rgba(2,10,16,.82) 78%)}
.t{position:absolute;left:70px;right:70px;bottom:390px;line-height:.93;text-shadow:0 6px 40px rgba(0,10,18,.9)}
.a{font-size:150px}.b{font-size:205px;white-space:nowrap;color:#ffc27a;letter-spacing:-3px}.c{font-size:205px}</style>
<div class=g></div><div class=t><div class=a>MACAM MANA</div><div class=b>MERDEKA 118</div><div class=c>DIBANGUN?</div></div>`);
await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:O,type:'png'});await b.close()})();
