// Scene 06 — dark cinematic product stage: rotating hero jersey, top spot with a
// visible haze cone, cool + red rim lights, glossy floor reflection, logo glow.
import * as THREE from 'three';
import { createDust } from './world.js';

const CONE_VERT = /* glsl */ `
  varying float vH; varying vec3 vN; varying vec3 vV;
  void main() {
    vH = uv.y;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const CONE_FRAG = /* glsl */ `
  uniform vec3 color; uniform float strength;
  varying float vH; varying vec3 vN; varying vec3 vV;
  void main() {
    float f = pow(abs(dot(vN, vV)), 2.0);
    float a = f * smoothstep(0.0, 0.35, vH) * (1.0 - smoothstep(0.7, 1.0, vH)) * strength;
    gl_FragColor = vec4(color * a, a);
  }
`;

export class StudioWorld {
  constructor({ jersey, markTex, dotTex }) {
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x010102);
    scene.fog = new THREE.FogExp2(0x030405, 0.07);

    this.pivot = new THREE.Group();
    this.pivot.position.y = 1.3;
    scene.add(this.pivot);
    this.jersey = jersey;
    this.pivot.add(jersey);

    // mirrored copy under a glossy floor = cheap, convincing reflection
    this.mirror = new THREE.Group();
    this.mirror.scale.y = -1;
    this.mirror.position.y = -1.3;
    this.mirrorJersey = jersey.clone(true);
    this.mirror.add(this.mirrorJersey);
    scene.add(this.mirror);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 64),
      new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.22, metalness: 0.35, transparent: true, opacity: 0.86 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // logo glow wall (the SNOVAX mark, very large, behind the product)
    this.logo = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 2.3 * 229 / 557),
      new THREE.MeshBasicMaterial({ map: markTex, transparent: true, opacity: 0, color: 0xc4d2ff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    this.logo.position.set(0, 1.15, -2.2);
    scene.add(this.logo);

    // lights
    this.spot = new THREE.SpotLight(0xfff3e6, 70, 9, 0.42, 0.65, 1.3);
    this.spot.position.set(0.3, 5.2, 1.1);
    this.spot.target = this.pivot;
    this.spot.castShadow = true;
    this.spot.shadow.mapSize.set(2048, 2048);
    this.spot.shadow.bias = -0.0003;
    scene.add(this.spot);
    this.rimL = new THREE.SpotLight(0x9fbcff, 50, 10, 0.5, 0.8, 1.2);
    this.rimL.position.set(-3.2, 2.4, -2.6);
    this.rimL.target = this.pivot;
    this.rimR = new THREE.SpotLight(0xff4a3a, 14, 10, 0.5, 0.8, 1.2);
    this.rimR.position.set(3.3, 1.6, -2.4);
    this.rimR.target = this.pivot;
    this.front = new THREE.PointLight(0xc8d6ff, 2.2, 8, 1.5);
    this.front.position.set(0, 1.4, 3.2);
    scene.add(this.rimL, this.rimR, this.front, new THREE.AmbientLight(0x10141c, 0.6));

    // visible beam
    const coneGeo = new THREE.CylinderGeometry(0.05, 1.5, 5.4, 48, 1, true);
    this.cone = new THREE.Mesh(coneGeo, new THREE.ShaderMaterial({
      vertexShader: CONE_VERT, fragmentShader: CONE_FRAG, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { color: { value: new THREE.Color(0xfff1e0) }, strength: { value: 0.12 } },
    }));
    this.cone.position.set(0.18, 2.55, 0.6);
    this.cone.rotation.x = 0.1;
    this.cone.rotation.z = -0.05;
    scene.add(this.cone);

    this.dust = createDust(dotTex, 260, 0xfff0dc);
    this.dust.material.uniforms.box.value.set(2.4, 3, 3);
    this.dust.material.uniforms.size.value = 10;
    scene.add(this.dust);
  }

  /** rot = jersey yaw, logo = 0..1 glow of the mark, light = master light level */
  update(t, camera, { rot = 0, logo = 0, light = 1, beam = 1 } = {}) {
    this.pivot.rotation.y = rot;
    this.pivot.position.y = 1.3 + Math.sin(t * 1.2) * 0.012;
    this.mirror.rotation.y = rot;
    this.mirrorJersey.position.y = Math.sin(t * 1.2) * 0.012;
    this.logo.material.opacity = logo * 0.6;
    this.spot.intensity = 70 * light;
    this.rimL.intensity = 50 * light;
    this.rimR.intensity = 14 * light;
    this.front.intensity = 2.2 * light;
    this.cone.material.uniforms.strength.value = 0.12 * beam * light;
    this.dust.position.set(0, 1.4, 2.0);
    this.dust.quaternion.identity();
    this.dust.material.uniforms.time.value = t;
  }
}
