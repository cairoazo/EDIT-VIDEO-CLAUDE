// Persekitaran: ombak, langit, air, kabus dalam air. Semua warna shader ditulis terus dalam sRGB.
'use strict';
const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

// [arah x, arah z, amplitud, nombor gelombang, kelajuan]. Kod JS dan shader menggunakan jadual yang sama.
const WAVES = [[.8, .6, .40, 34], [-.45, .89, .24, 21], [.97, -.24, .13, 12], [-.7, -.71, .06, 6.5]]
  .map(([x, z, a, len]) => { const k = Math.PI * 2 / len; return [x, z, a, k, Math.sqrt(9.8 * k) * .75]; });
function waveH(x, z, t) {
  let h = 0;
  for (const w of WAVES) h += w[2] * Math.sin(w[3] * (w[0] * x + w[1] * z) + w[4] * t);
  return h;
}

const U = { uT: { value: 0 }, uSun: { value: new V3(0, 1, 0) }, uDay: { value: 1 }, uDusk: { value: 0 }, uLvl: { value: 0 }, uHaze: { value: new THREE.Color() } };
const f = n => n.toFixed(5);
const GLSL_WAVES = `
float waveH(vec2 p,float t){return ${WAVES.map(w => `${f(w[2])}*sin(${f(w[3])}*dot(p,vec2(${f(w[0])},${f(w[1])}))+${f(w[4])}*t)`).join('+')};}
vec2 waveG(vec2 p,float t){return ${WAVES.map(w => `vec2(${f(w[0] * w[2] * w[3])},${f(w[1] * w[2] * w[3])})*cos(${f(w[3])}*dot(p,vec2(${f(w[0])},${f(w[1])}))+${f(w[4])}*t)`).join('+')};}`;
const GLSL_WATERCOL = `
vec3 waterCol(float depth,float day){
  float k=clamp(depth/48.,0.,1.);
  return mix(mix(vec3(.10,.60,.64),vec3(.02,.31,.42),smoothstep(0.,.45,k)),vec3(.0,.055,.10),smoothstep(.3,1.,k))*mix(.13,1.,day);
}`;
const GLSL_NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.;a*=.5;}return s;}`;
const GLSL_SKY = `
uniform vec3 uSun,uHaze;uniform float uDay,uDusk,uT,uLvl;
vec3 skyCol(vec3 d,float detail){
  float h=max(d.y,0.);
  vec3 zen=mix(vec3(.010,.022,.055),vec3(.07,.36,.62),uDay);
  vec3 c=mix(uHaze,zen,pow(smoothstep(0.,.75,h),.6));
  float s=max(dot(d,uSun),0.);
  c+=vec3(1.,.36,.10)*uDusk*pow(s,5.)*(1.-h)*.75;
  c+=vec3(1.,.9,.7)*uDay*pow(s,40.)*.25;
  float mo=max(dot(d,-uSun),0.);
  c+=vec3(.5,.6,.75)*(1.-uDay)*(pow(mo,60.)*.25+smoothstep(.9992,.9995,mo));
  if(detail>.5&&d.y>.01){
    vec2 q=d.xz/(d.y+.12);
    float n=fbm(q*1.3+uT*.006);
    float cl=smoothstep(.48,.78,n)*smoothstep(.02,.22,d.y);
    float lit=.7+.3*smoothstep(.1,-.15,fbm(q*1.3+uT*.006+uSun.xz*.25)-n);
    vec3 cc=mix(vec3(.05,.07,.12),vec3(1.,.99,.96),uDay)*lit+vec3(.5,.16,.05)*uDusk;
    c=mix(c,cc,cl*.8);
    vec2 g=d.xz/(1.+d.y)*170.;vec2 id=floor(g);
    float st=step(.985,hash(id))*smoothstep(.35,.0,length(fract(g)-.5));
    c+=st*(1.-uDay)*(1.-cl)*smoothstep(.0,.3,d.y);
  }
  c+=vec3(1.,.93,.78)*smoothstep(.9988,.9994,s)*smoothstep(-.06,.02,uSun.y);
  return c;
}`;

// Kabus terbina dalam Three.js diganti: udara dan air mempunyai kabus berbeza, dan dasar laut mendapat cahaya kaustik.
// Fog.near membawa aras air + cahaya siang, Fog.far membawa masa, jadi tiada uniform tambahan diperlukan.
Object.assign(THREE.ShaderChunk, {
  fog_pars_vertex: `#ifdef USE_FOG\nvarying vec3 vFW;\n#endif`,
  fog_vertex: `#ifdef USE_FOG\nvec4 fwp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nfwp=instanceMatrix*fwp;\n#endif\nvFW=(modelMatrix*fwp).xyz;\n#endif`,
  fog_pars_fragment: `#ifdef USE_FOG
uniform vec3 fogColor;uniform float fogNear,fogFar;varying vec3 vFW;${GLSL_WATERCOL}
float caustic(vec2 p,float t){p=mod(p*.55,6.28318)-250.;vec2 i=p;float c=1.;
 for(int n=0;n<3;n++){float q=t*(1.-3.5/float(n+1));i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(p.x/(sin(i.x+q)/.005),p.y/(cos(i.y+q)/.005)));}
 c/=3.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.);}
#endif`,
  fog_fragment: `#ifdef USE_FOG
{ float lvl=floor(fogNear)/100.-10.,day=fract(fogNear)/.98;
  vec3 ray=vFW-cameraPosition;float dist=length(ray);
  float a=cameraPosition.y-lvl,b=vFW.y-lvl;
  float uw=(a<0.&&b<0.)?1.:((a>=0.&&b>=0.)?0.:(a<0.?a/(a-b):b/(b-a)));
  if(b<0.){
    gl_FragColor.rgb*=exp(b*vec3(.040,.010,.006));
    gl_FragColor.rgb*=1.+caustic(vFW.xz+vFW.y*.35,fogFar*.6)*1.1*day*exp(b*.035)*smoothstep(0.,-1.5,b);
  }
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-pow(dist*(1.-uw)*.0026,1.5)));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,waterCol(max(-a,0.)-ray.y/dist*20.,day),1.-exp(-dist*uw*.034));
}
#endif`
});

function makeSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vD;${GLSL_NOISE}${GLSL_SKY}${GLSL_WATERCOL}
void main(){vec3 d=normalize(vD);float a=cameraPosition.y-uLvl;
gl_FragColor=vec4(a<0.?waterCol(-a-d.y*20.,uDay):skyCol(d,1.),1.);}`
  }));
  m.renderOrder = -10; m.frustumCulled = false;
  return m;
}

function makeSea() {
  // Jejaring bulat, padat berhampiran pemain dan jarang di ufuk.
  const R = 110, S = 140, pos = [0, 0, 0], idx = [];
  for (let r = 1; r <= R; r++) for (let s = 0; s < S; s++) {
    const q = r / R, d = 1.2 * r * .35 + 850 * Math.pow(q, 5), a = s / S * Math.PI * 2;
    pos.push(Math.cos(a) * d, 0, Math.sin(a) * d);
  }
  for (let s = 0; s < S; s++) idx.push(0, 1 + (s + 1) % S, 1 + s);
  for (let r = 0; r < R - 1; r++) for (let s = 0; s < S; s++) {
    const a = 1 + r * S + s, b = 1 + r * S + (s + 1) % S;
    idx.push(a, b, a + S, b, b + S, a + S);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: `uniform float uT;varying vec3 vP;${GLSL_WAVES}
void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;float d=length(position.xz);
p.y+=waveH(p.xz,uT)*smoothstep(420.,120.,d);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 vP;${GLSL_NOISE}${GLSL_WAVES}${GLSL_SKY}${GLSL_WATERCOL}
void main(){
  vec3 ray=vP-cameraPosition;float dist=length(ray);vec3 v=ray/dist;
  float near=exp(-dist*.012);
  vec2 p=vP.xz;vec2 g=waveG(p,uT)*mix(.35,1.,near);
  vec2 e=vec2(.12,0.);
  vec2 q=p*.9+vec2(uT*.35,uT*.22),q2=p*2.3-vec2(uT*.5,-uT*.3);
  float n0=noise(q)+.45*noise(q2);
  vec2 dn=vec2(noise(q+e.xy)+.45*noise(q2+e.xy*2.)-n0,noise(q+e.yx)+.45*noise(q2+e.yx*2.)-n0)/e.x;
  g+=dn*.17*(.25+.75*near);
  vec3 n=normalize(vec3(-g.x,1.,-g.y));
  if(cameraPosition.y>uLvl){
    float fr=.02+.98*pow(1.-max(dot(-v,n),0.),5.);
    vec3 r=reflect(v,n);r.y=abs(r.y);
    vec3 refl=skyCol(normalize(r),0.);
    float crest=smoothstep(-.3,.8,vP.y);
    vec3 body=mix(vec3(.0,.20,.28),vec3(.03,.46,.48),crest*.75)*mix(.12,1.,uDay);
    body+=vec3(.05,.28,.22)*uDay*pow(max(dot(v,uSun),0.),3.)*crest;
    vec3 c=mix(body,refl,fr);
    vec3 L=uSun.y>-.05?uSun:-uSun;vec3 lc=uSun.y>-.05?mix(vec3(1.,.5,.2),vec3(1.,.95,.8),uDay):vec3(.45,.55,.7);
    c+=lc*pow(max(dot(normalize(L-v),n),0.),380.)*1.6;
    float foam=smoothstep(.50,.80,vP.y+.35*fbm(p*1.1+uT*.1)-.12)*smoothstep(.42,.7,fbm(p*3.2-uT*.15));
    c=mix(c,vec3(.92,.98,.97)*mix(.2,1.,uDay),foam*.75*near);
    float al=max(mix(.60,1.,smoothstep(.0,.55,fr)),smoothstep(25.,110.,dist));
    c=mix(c,uHaze,1.-exp(-pow(dist*.0026,1.5)));
    gl_FragColor=vec4(c,max(al,foam));
  }else{
    float cs=max(dot(v,n),0.);
    float win=smoothstep(.60,.74,cs);
    vec3 rf=normalize(vec3(v.x*1.33,v.y,v.z*1.33)+vec3(-g.x,0.,-g.y)*.5);
    vec3 up=skyCol(rf,0.)*vec3(.75,1.,1.)*1.05;
    vec3 tir=waterCol(4.,uDay)*(.75+.8*smoothstep(.3,1.,length(dn)*.7));
    vec3 c=mix(tir,up,win);
    c+=vec3(1.,.95,.8)*pow(max(dot(rf,uSun),0.),24.)*uDay*.7;
    c=mix(c,waterCol(uLvl-cameraPosition.y-v.y*20.,uDay),1.-exp(-dist*.034));
    gl_FragColor=vec4(c,1.);
  }
}`
  }));
  m.frustumCulled = false; m.renderOrder = 1;
  return m;
}

// Zarah: percikan, buih dan darah dalam satu kolam.
class Particles {
  constructor(n = 700) {
    this.n = n; this.i = 0;
    this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n);
    this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.kind = new Uint8Array(n); this.a = new Float32Array(n);
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('col', new THREE.BufferAttribute(this.c, 4));
    g.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 col;attribute float size;varying vec4 vC;void main(){vC=col;vec4 m=modelViewMatrix*vec4(position,1.);vC.a*=smoothstep(.25,1.6,-m.z);gl_PointSize=min(size*620./max(-m.z,.3),90.);gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(vC.rgb,vC.a*(1.-d*d));}`
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  // kind 0 percikan (jatuh), 1 buih (naik), 2 darah (terapung)
  emit(kind, x, y, z, count, spread, speed) {
    const col = [[.93, .98, .98, .85], [.75, .95, .97, .55], [.42, .02, .03, .7]][kind];
    const day = .25 + .75 * U.uDay.value;
    for (let k = 0; k < count; k++) {
      const i = this.i = (this.i + 1) % this.n, j = i * 3;
      this.p[j] = x + rand(-spread, spread); this.p[j + 1] = y + rand(-spread, spread) * .5; this.p[j + 2] = z + rand(-spread, spread);
      this.v[j] = rand(-speed, speed); this.v[j + 1] = kind === 0 ? rand(speed * .6, speed * 2) : rand(-speed, speed); this.v[j + 2] = rand(-speed, speed);
      this.max[i] = this.life[i] = kind === 0 ? rand(.5, 1.3) : kind === 1 ? rand(1, 2.6) : rand(2, 4);
      this.kind[i] = kind; this.s[i] = kind === 0 ? rand(.08, .3) : kind === 1 ? rand(.03, .13) : rand(.5, 1.2); this.a[i] = col[3];
      this.c[i * 4] = col[0] * day; this.c[i * 4 + 1] = col[1] * day; this.c[i * 4 + 2] = col[2] * day;
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.c[i * 4 + 3] = 0; continue; }
      this.life[i] -= dt; const j = i * 3, k = this.kind[i];
      if (k === 0) this.v[j + 1] -= 11 * dt;
      else { const d = Math.exp(-2 * dt); this.v[j] *= d; this.v[j + 2] *= d; this.v[j + 1] = k === 1 ? lerp(this.v[j + 1], 1.7, 2 * dt) : this.v[j + 1] * d; }
      for (let a = 0; a < 3; a++) this.p[j + a] += this.v[j + a] * dt;
      if (k === 1 && this.p[j + 1] > waveH(this.p[j], this.p[j + 2], U.uT.value)) this.life[i] = 0;
      if (k === 2) this.s[i] += dt * .5;
      this.c[i * 4 + 3] = this.a[i] * clamp(this.life[i] / this.max[i] * 1.6, 0, 1);
    }
    for (const a of ['position', 'col', 'size']) this.geo.attributes[a].needsUpdate = true;
  }
}

// Zarah halus dan jalur cahaya yang hanya kelihatan di dalam air.
function makeUnderwaterFx() {
  const g = new THREE.BufferGeometry(), N = 500, a = new Float32Array(N * 3).map(() => rand(24));
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const snow = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT;varying float vA;void main(){vec3 p=position+vec3(sin(uT*.2+position.y),-uT*.12,cos(uT*.17+position.x))*.6;
p=mod(p-cameraPosition,24.)-12.;vA=smoothstep(12.,5.,length(p))*smoothstep(.3,1.5,length(p));vec4 m=viewMatrix*vec4(p+cameraPosition,1.);gl_PointSize=clamp(22./-m.z,1.,7.);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform float uDay;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.75,.95,.9)*(.35+.65*uDay),vA*.4*max(0.,1.-d));}`
  }));
  const rp = [], ru = [], rs = [];
  for (let i = 0; i < 16; i++) {
    const an = i / 16 * 6.283 + rand(.3), d = rand(6, 26), x = Math.cos(an) * d, z = Math.sin(an) * d, w = rand(.6, 2.2), tx = -Math.sin(an), tz = Math.cos(an);
    const c = [[-w, 0], [w, 0], [w * 1.8, 1], [-w, 0], [w * 1.8, 1], [-w * 1.8, 1]];
    for (const [o, t] of c) { rp.push(x + tx * o, 0, z + tz * o); ru.push(o / w / (1 + .8 * t), t); rs.push(i); }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); rg.setAttribute('sd', new THREE.Float32BufferAttribute(rs, 1));
  const rays = new THREE.Mesh(rg, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec3 uSun;uniform float uT,uLvl;attribute float sd;varying vec2 vU;varying float vS;void main(){vU=uv;vS=.5+.5*sin(uT*.6+sd*2.4);
vec3 p=position;p.xz+=cameraPosition.xz-uSun.xz*uv.y*14.;p.y=uLvl-uv.y*30.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uDay;varying vec2 vU;varying float vS;void main(){float e=1.-abs(vU.x);gl_FragColor=vec4(vec3(.45,.95,.9)*e*e*vS*uDay*.13*pow(1.-vU.y,1.3),1.);}`
  }));
  rays.renderOrder = 2;
  const grp = new THREE.Group(); grp.add(snow, rays);
  for (const o of grp.children) o.frustumCulled = false;
  return grp;
}
