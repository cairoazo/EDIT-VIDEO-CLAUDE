import * as T from 'three';
import {U,v3} from './lib.js';import {buildTower} from './tower.js';import {buildWorld} from './world.js';import {Post} from './post.js';import {apply,camera,sceneAt,FPS} from './timeline.js';import {drawHUD,SUBS} from './hud.js';
const Q=new URLSearchParams(location.search);const W=+(Q.get('w')||1920),Hh=+(Q.get('h')||Math.round(W*9/16));
const cv=document.createElement('canvas');const r=new T.WebGLRenderer({canvas:cv,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(W,Hh,false);r.autoClear=false;r.debug.checkShaderErrors=true;r.info.autoReset=false;U.uRes.value.set(W,Hh);
const out=document.createElement('canvas');out.width=W;out.height=Hh;document.body.append(out);const ctx=out.getContext('2d',{willReadFrequently:false});
const scene=new T.Scene();scene.matrixWorldAutoUpdate=true;const tw=buildTower();scene.add(tw.group);const wd=buildWorld(tw);scene.add(wd.group);const post=new Post(r,W,Hh,+(Q.get('msaa')||4));
const cam=new T.PerspectiveCamera(45,W/Hh,1,16000),pc=cam.clone();
await Promise.all(['700 20px SairaC','600 20px SairaC','600 20px Saira','400 20px Saira'].map(f=>document.fonts.load(f)));
try{const s=await fetch('audio/subs.json');if(s.ok)SUBS.push(...await s.json())}catch(e){}
window.info={panels:tw.panelCount,buildings:wd.count,trees:wd.trees,piles:wd.piles};
window.renderFrame=async(n,hud=true,type='image/jpeg',q=.96)=>{const t=n/FPS,i=sceneAt(t);const s=apply(t,wd,tw);s.frame=n;const hard=[30.5,58.75].some(c=>t>=c&&t-1/FPS<c-1e-6);camera(i,hard?t:t-1/FPS,pc);const pv=new T.Matrix4().multiplyMatrices(pc.projectionMatrix,pc.matrixWorld.clone().invert());camera(i,t,cam);if(window.dbg)window.dbg(U,cam,s,v3);scene.updateMatrixWorld();r.info.reset();if(window.dbg)pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorld.clone().invert());post.render(scene,cam,pv,s);
 ctx.drawImage(cv,0,0);if(hud)drawHUD(ctx,W,Hh,t,(x,y,z)=>{const q=v3(x,y,z).project(cam);return[q.x*.5+.5,.5-q.y*.5]});window.info.tris=r.info.render.triangles;const b=await new Promise(k=>out.toBlob(k,type,q));const a=new Uint8Array(await b.arrayBuffer());let str='';for(let k=0;k<a.length;k+=32768)str+=String.fromCharCode.apply(null,a.subarray(k,k+32768));return btoa(str)};
window.ready=true;
