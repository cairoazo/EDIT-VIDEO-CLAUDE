// Cinematic compositor
//  pass 1  composite : two shots (A,B) each with depth-based rack focus, mixed by
//                      crossfade or directional mask, plus flash frames
//  pass 2  glow      : quarter-res bloom + screen-space sun rays
//  pass 3  grade     : directional motion blur, ACES tone map, split-tone grade,
//                      vignette, chromatic fringe, film grain → screen
import * as THREE from 'three';

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const COMPOSITE = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tA, dA, tB, dB;
  uniform vec4 camA, camB;       // near, far, focus, aperture
  uniform float hasB, mixAmt, mode, soft, flash, maxCoc;
  uniform vec2 wipeDir, res;

  float linZ(float d, float n, float f) { float z = d * 2.0 - 1.0; return 2.0 * n * f / (f + n - z * (f - n)); }
  float cocAt(float z, vec4 c) { return clamp(c.w * abs(z - c.z) / max(z, 1e-3), 0.0, 1.0) * maxCoc; }

  vec3 shot(sampler2D t, sampler2D dt, vec4 c, vec2 uv) {
    vec3 base = texture2D(t, uv).rgb;
    if (c.w <= 0.0) return base;
    float z = linZ(texture2D(dt, uv).r, c.x, c.y);
    float coc = cocAt(z, c);
    if (coc < 0.75) return base;
    vec3 acc = base; float wsum = 1.0;
    for (int i = 0; i < 24; i++) {
      float fi = float(i);
      float r = sqrt((fi + 0.5) / 24.0);
      float a = fi * 2.39996;
      vec2 o = vec2(cos(a), sin(a)) * r * coc / res;
      vec2 suv = clamp(uv + o, vec2(0.001), vec2(0.999));
      float sz = linZ(texture2D(dt, suv).r, c.x, c.y);
      float sc = cocAt(sz, c);
      float w = smoothstep(r * coc - 1.5, r * coc + 1.5, sc);
      // highlights bloom into bokeh discs
      vec3 s = texture2D(t, suv).rgb;
      float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
      w *= 1.0 + smoothstep(1.0, 4.0, l) * 2.0;
      acc += s * w; wsum += w;
    }
    return acc / wsum;
  }

  void main() {
    vec3 a = shot(tA, dA, camA, vUv);
    vec3 col = a;
    if (hasB > 0.5) {
      vec3 b = shot(tB, dB, camB, vUv);
      float m = mixAmt;
      if (mode > 0.5) {
        // directional mask reveal with a feathered, slightly organic edge
        float d = dot(vUv - 0.5, normalize(wipeDir)) / (abs(normalize(wipeDir).x) * 0.5 + abs(normalize(wipeDir).y) * 0.5) * 0.5 + 0.5;
        float edge = mixAmt * (1.0 + 2.0 * soft) - soft;
        m = 1.0 - smoothstep(edge - soft, edge + soft, d + sin(vUv.y * 40.0 + vUv.x * 13.0) * 0.004);
        // light leak on the wipe edge
        float glow = exp(-pow((d - edge) / (soft * 1.6 + 1e-3), 2.0)) * smoothstep(0.0, 0.15, mixAmt) * smoothstep(1.0, 0.85, mixAmt);
        col = mix(a, b, m) + vec3(1.4, 1.0, 0.7) * glow * 0.12;
      } else {
        col = mix(a, b, m);
      }
    }
    col = mix(col, vec3(3.2, 3.1, 2.95), flash);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const GLOW = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tC;
  uniform vec2 res, sun;
  uniform float thresh, rays, sunVis;
  vec3 bright(vec2 uv) {
    vec3 c = texture2D(tC, uv).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    return c * smoothstep(thresh, thresh + 1.2, l);
  }
  void main() {
    vec3 b = vec3(0.0);
    float tot = 0.0;
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float r = sqrt((fi + 0.5) / 16.0) * 10.0;
      float a = fi * 2.39996;
      vec2 o = vec2(cos(a), sin(a)) * r / res;
      float w = 1.0 - r / 11.0;
      b += bright(vUv + o) * w; tot += w;
    }
    b /= tot;
    vec3 g = vec3(0.0);
    if (rays > 0.0 && sunVis > 0.0) {
      vec2 delta = (vUv - sun) / 36.0;
      vec2 uv = vUv; float decay = 1.0;
      for (int i = 0; i < 36; i++) {
        uv -= delta;
        g += bright(uv) * decay;
        decay *= 0.955;
      }
      g *= rays * sunVis / 36.0;
    }
    gl_FragColor = vec4(b + g, 1.0);
  }
`;

const GRADE = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tC, tG;
  uniform vec2 res;
  uniform float exposure, bloom, blurLen, blurAng, vignette, grain, frame, fade, sat, contrast, fringe;
  uniform vec3 shadowTint, highTint;

  float acesL(float x) {
    const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }
  // filmic curve on luminance, so saturated blues keep their hue
  vec3 aces(vec3 x) {
    float L = dot(x, vec3(0.2126, 0.7152, 0.0722));
    float T = acesL(L);
    vec3 c = x * (T / max(L, 1e-5));
    float over = max(max(c.r, c.g), c.b);
    c = mix(c, vec3(T), smoothstep(0.85, 1.6, over) * 0.7);
    return clamp(c, 0.0, 1.0);
  }
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

  vec3 src(vec2 uv) {
    if (blurLen <= 0.0005) {
      if (fringe <= 0.0) return texture2D(tC, uv).rgb;
    }
    vec2 dir = vec2(cos(blurAng), sin(blurAng)) * blurLen;
    vec3 acc = vec3(0.0);
    float n = blurLen > 0.0005 ? 14.0 : 1.0;
    for (int i = 0; i < 14; i++) {
      float fi = float(i);
      if (fi >= n) break;
      float k = n > 1.0 ? (fi / (n - 1.0) - 0.5) : 0.0;
      vec2 o = dir * k;
      vec2 f = (uv - 0.5) * fringe;
      acc += vec3(texture2D(tC, uv + o + f).r, texture2D(tC, uv + o).g, texture2D(tC, uv + o - f).b);
    }
    return acc / n;
  }

  void main() {
    vec3 c = src(vUv) + texture2D(tG, vUv).rgb * bloom;
    c *= exposure;
    c = aces(c);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // split tone: cool mountain shadows, warm sunrise highlights
    c *= mix(shadowTint, highTint, smoothstep(0.05, 0.75, l));
    c = mix(vec3(l), c, sat);
    c = toSRGB(clamp(c, 0.0, 1.0));
    // gentle S-curve that keeps shadow detail
    c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
    vec2 q = (vUv - 0.5) * vec2(1.0, 1.25);
    c *= mix(1.0, smoothstep(0.95, 0.25, length(q)), vignette);
    float g = hash(vUv * res + frame * 1.7) - 0.5;
    c += g * grain * (0.6 + 0.4 * (1.0 - l));
    c *= fade;
    gl_FragColor = vec4(c, 1.0);
  }
`;

export class Compositor {
  constructor(renderer) {
    this.r = renderer;
    const gl = renderer.getContext();
    this.float = renderer.capabilities.isWebGL2 && !!gl.getExtension('EXT_color_buffer_float');
    this.type = this.float ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.samples = 4;
    this.w = this.h = 0;
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quad);

    const u = (v) => ({ value: v });
    this.compMat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: COMPOSITE, depthTest: false, depthWrite: false,
      uniforms: {
        tA: u(null), dA: u(null), tB: u(null), dB: u(null),
        camA: u(new THREE.Vector4()), camB: u(new THREE.Vector4()),
        hasB: u(0), mixAmt: u(0), mode: u(0), soft: u(0.08), flash: u(0), maxCoc: u(14),
        wipeDir: u(new THREE.Vector2(1, 0)), res: u(new THREE.Vector2(1, 1)),
      },
    });
    this.glowMat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: GLOW, depthTest: false, depthWrite: false,
      uniforms: { tC: u(null), res: u(new THREE.Vector2(1, 1)), sun: u(new THREE.Vector2(0.5, 0.8)), thresh: u(1.3), rays: u(0), sunVis: u(0) },
    });
    this.gradeMat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: GRADE, depthTest: false, depthWrite: false,
      uniforms: {
        tC: u(null), tG: u(null), res: u(new THREE.Vector2(1, 1)),
        exposure: u(1), bloom: u(0.6), blurLen: u(0), blurAng: u(0), vignette: u(0.55), grain: u(0.045),
        frame: u(0), fade: u(1), sat: u(1.04), contrast: u(0.18), fringe: u(0.0012),
        shadowTint: u(new THREE.Vector3(0.94, 0.99, 1.07)), highTint: u(new THREE.Vector3(1.04, 1.0, 0.95)),
      },
    });
  }

  _rt(w, h, depth) {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: this.type, samples: depth ? this.samples : 0,
      depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    });
    if (depth) {
      rt.depthTexture = new THREE.DepthTexture(w, h);
      rt.depthTexture.type = THREE.UnsignedIntType;
    }
    return rt;
  }

  setSize(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    [this.rtA, this.rtB, this.rtC, this.rtG].forEach((t) => t && t.dispose());
    this.rtA = this._rt(w, h, true);
    this.rtB = this._rt(w, h, true);
    this.rtC = this._rt(w, h, false);
    this.rtG = this._rt(Math.max(2, w >> 2), Math.max(2, h >> 2), false);
    this.compMat.uniforms.res.value.set(w, h);
    this.glowMat.uniforms.res.value.set(w >> 2, h >> 2);
    this.gradeMat.uniforms.res.value.set(w, h);
    this.compMat.uniforms.maxCoc.value = 14 * (h / 1920) * 1.6;
  }

  _pass(mat, target) {
    this.quad.material = mat;
    this.r.setRenderTarget(target);
    this.r.render(this.quadScene, this.quadCam);
  }

  /**
   * a, b: { scene, camera, focus, aperture } (b optional)
   * fx: post parameters for this frame
   */
  render(a, b, fx) {
    const r = this.r;
    r.setRenderTarget(this.rtA);
    r.clear();
    a.prepare && a.prepare();
    r.render(a.scene, a.camera);
    if (b) {
      r.setRenderTarget(this.rtB);
      r.clear();
      b.prepare && b.prepare();
      r.render(b.scene, b.camera);
    }
    const cu = this.compMat.uniforms;
    cu.tA.value = this.rtA.texture; cu.dA.value = this.rtA.depthTexture;
    cu.camA.value.set(a.camera.near, a.camera.far, a.focus, a.aperture);
    cu.hasB.value = b ? 1 : 0;
    if (b) {
      cu.tB.value = this.rtB.texture; cu.dB.value = this.rtB.depthTexture;
      cu.camB.value.set(b.camera.near, b.camera.far, b.focus, b.aperture);
    }
    cu.mixAmt.value = fx.mix; cu.mode.value = fx.mode; cu.soft.value = fx.soft;
    cu.flash.value = fx.flash;
    cu.wipeDir.value.set(Math.cos(fx.wipeAng), Math.sin(fx.wipeAng));
    this._pass(this.compMat, this.rtC);

    const gu = this.glowMat.uniforms;
    gu.tC.value = this.rtC.texture;
    gu.sun.value.set(fx.sunX, fx.sunY);
    gu.sunVis.value = fx.sunVis; gu.rays.value = fx.rays; gu.thresh.value = fx.thresh;
    this._pass(this.glowMat, this.rtG);

    const g = this.gradeMat.uniforms;
    g.tC.value = this.rtC.texture; g.tG.value = this.rtG.texture;
    g.exposure.value = fx.exposure; g.bloom.value = fx.bloom;
    g.blurLen.value = fx.blurLen; g.blurAng.value = fx.blurAng;
    g.vignette.value = fx.vignette; g.grain.value = fx.grain; g.frame.value = fx.frame;
    g.fade.value = fx.fade; g.fringe.value = fx.fringe; g.sat.value = fx.sat;
    this._pass(this.gradeMat, null);
  }
}
