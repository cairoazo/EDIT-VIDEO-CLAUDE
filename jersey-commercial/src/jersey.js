// The hero product. By default a "ghost mannequin" jersey is built from the two
// supplied product photographs (front + back shells, inflated like a worn
// jersey, cut to the traced outline). A real GLB/GLTF can replace it.
import * as THREE from 'three';
import { JERSEY } from './config.js';
import { makeOutlineMask, makeInflation } from './textures.js';

const WAVE_GLSL = /* glsl */ `
  vec3 transformed = vec3( position );
  {
    float hem = clamp( ( uHalfH - position.y ) / ( 2.0 * uHalfH ), 0.0, 1.0 );
    float w1 = sin( position.x * 7.0 + uTime * 2.4 ) * 0.5 + sin( position.y * 11.0 - uTime * 3.3 + position.x * 4.0 ) * 0.5;
    float amp = uWind * ( 0.002 + 0.018 * hem * hem );
    transformed.z += amp * w1;
    transformed.x += uWind * 0.004 * sin( uTime * 1.9 + position.y * 6.0 ) * hem;
    transformed.y += uWind * 0.003 * sin( uTime * 2.7 + position.x * 9.0 ) * hem;
  }
`;

function shellMaterial(map, alphaMap, knit, uniforms, halfH) {
  const m = new THREE.MeshPhysicalMaterial({
    map,
    alphaMap,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0,
    sheen: 0.55,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0x9fb8ff),
    normalMap: knit.normal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    envMapIntensity: 0.6,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.uniforms.uWind = uniforms.uWind;
    sh.uniforms.uHalfH = { value: halfH };
    sh.vertexShader = 'uniform float uTime;\nuniform float uWind;\nuniform float uHalfH;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', WAVE_GLSL);
  };
  m.customProgramCacheKey = () => 'jersey-shell';
  return m;
}

function shellGeometry(outline, w, h, k, depth) {
  const W = w * k, H = h * k;
  const g = new THREE.PlaneGeometry(W, H, 96, 122);
  const inflate = makeInflation(outline, w, h);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const f = inflate(uv.getX(i), uv.getY(i));
    pos.setZ(i, depth * Math.pow(f, 0.6));
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Build the placeholder jersey.
 * @returns {{ group: THREE.Group, uniforms: object, height: number, materials: THREE.Material[] }}
 */
export function buildJerseyShell(frontTex, backTex, knit) {
  const [w, h] = JERSEY.textureSize;
  const k = JERSEY.pixelToMetre;
  const uniforms = { uTime: { value: 0 }, uWind: { value: 0.4 } };
  const group = new THREE.Group();
  group.name = 'JerseyShell';
  const knitN = knit.normal.clone();
  knitN.repeat.set(28, 36);
  knitN.needsUpdate = true;
  const kn = { normal: knitN };

  const make = (tex, outline, back) => {
    const maskC = makeOutlineMask(outline, w, h, 1);
    const alpha = new THREE.CanvasTexture(maskC);
    const geo = shellGeometry(outline, w, h, k, 0.085);
    const mat = shellMaterial(tex, alpha, kn, uniforms, (h * k) / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking, alphaMap: alpha, alphaTest: 0.5,
    });
    if (back) mesh.rotation.y = Math.PI;
    mesh.name = back ? 'JerseyBack' : 'JerseyFront';
    return mesh;
  };
  const front = make(frontTex, JERSEY.frontOutline, false);
  const back = make(backTex, JERSEY.backOutline, true);
  group.add(front, back);
  return { group, uniforms, height: h * k, materials: [front.material, back.material] };
}

/**
 * Optional: load a real jersey model (GLB/GLTF) and normalise it.
 * Resolves to null if no model is configured or loading fails.
 */
export async function loadJerseyModel(frontTex) {
  if (!JERSEY.modelUrl) return null;
  try {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(JERSEY.modelUrl);
    const root = gltf.scene;
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const s = JERSEY.modelHeight / size.y;
    const holder = new THREE.Group();
    root.position.sub(centre);
    holder.add(root);
    holder.scale.setScalar(s);
    holder.rotation.y = JERSEY.modelRotationY;
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      if (JERSEY.applyTexturesToModel) {
        o.material = new THREE.MeshPhysicalMaterial({ map: frontTex, roughness: 0.72, sheen: 0.5, sheenColor: 0x9fb8ff });
      }
    });
    const wrapper = new THREE.Group();
    wrapper.name = 'JerseyModel';
    wrapper.add(holder);
    return wrapper;
  } catch (e) {
    console.warn('[jersey] GLB failed to load, keeping the placeholder:', e);
    return null;
  }
}
