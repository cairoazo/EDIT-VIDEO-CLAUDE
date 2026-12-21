// Scene 02 — extreme macro of the jersey fabric: displaced athletic mesh knit,
// a ribbed collar band and a double row of cover stitches under raking light.
import * as THREE from 'three';
import { createDust } from './world.js';
import { mulberry32 } from './noise.js';

export class MacroWorld {
  constructor({ frontTex, knit, dotTex }) {
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x020304);
    scene.fog = new THREE.Fog(0x020304, 0.5, 1.6);

    // printed fabric: a crop around the chest print, mapped with the real artwork
    const map = frontTex.clone();
    map.repeat.set(0.36, 0.36);
    map.offset.set(0.23, 0.21);
    map.needsUpdate = true;
    const rep = new THREE.Vector2(120, 147);
    const disp = knit.height.clone(); disp.repeat.copy(rep); disp.needsUpdate = true;
    const nrm = knit.normal.clone(); nrm.repeat.copy(rep); nrm.needsUpdate = true;
    const geo = new THREE.PlaneGeometry(0.62, 0.76, 300, 360);
    // gentle body curvature
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -0.35 * x * x - 0.12 * y * y); }
    geo.computeVertexNormals();
    this.fabric = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
      map, displacementMap: disp, displacementScale: 0.0024, displacementBias: -0.0012,
      normalMap: nrm, normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.62, sheen: 0.8, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xb8ccff),
    }));
    this.fabric.receiveShadow = true;
    this.fabric.castShadow = true;
    scene.add(this.fabric);

    // ribbed red collar band along the top edge
    const arc = new THREE.CatmullRomCurve3([-0.34, -0.17, 0, 0.17, 0.34].map((x) => new THREE.Vector3(x, 0.24 - x * x * 0.9, -0.35 * x * x - 0.007 + 0.012)));
    const ribN = knit.normal.clone(); ribN.repeat.set(120, 3); ribN.needsUpdate = true;
    const band = new THREE.Mesh(
      new THREE.TubeGeometry(arc, 200, 0.018, 24, false),
      new THREE.MeshPhysicalMaterial({ color: 0xd3141c, roughness: 0.5, sheen: 0.6, sheenColor: 0xff8080, normalMap: ribN, normalScale: new THREE.Vector2(1.2, 1.2) })
    );
    band.scale.set(1, 1, 0.45);
    band.castShadow = band.receiveShadow = true;
    scene.add(band);

    // cover stitches: two rows of small yarn loops just under the band
    const st = [];
    for (const off of [-0.026, -0.031]) {
      for (let i = 0; i <= 520; i++) {
        const u = i / 520;
        const pt = arc.getPoint(u), tg = arc.getTangent(u);
        st.push({ pt: pt.clone().add(new THREE.Vector3(0, off, 0.004)), ang: Math.atan2(tg.y, tg.x) });
      }
    }
    const sg = new THREE.CapsuleGeometry(0.0004, 0.0011, 3, 6);
    sg.rotateZ(Math.PI / 2);
    const stitches = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x1d2f6b, roughness: 0.5 }), st.length);
    const o = new THREE.Object3D();
    const rnd = mulberry32(5);
    st.forEach((s, i) => {
      o.position.copy(s.pt);
      o.position.z = -0.35 * s.pt.x * s.pt.x - 0.12 * s.pt.y * s.pt.y + 0.0016;
      o.rotation.set(0, 0, s.ang + (rnd() - 0.5) * 0.12);
      o.updateMatrix();
      stitches.setMatrixAt(i, o.matrix);
    });
    stitches.castShadow = true;
    scene.add(stitches);

    // lights: warm raking key, cool rim, low fill
    this.key = new THREE.SpotLight(0xffe2c4, 9, 3, 0.5, 0.7, 1.4);
    this.key.position.set(-0.9, 0.25, 0.22);
    this.key.target.position.set(0, 0, 0);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.bias = -0.0002;
    this.key.shadow.camera.near = 0.2;
    scene.add(this.key, this.key.target);
    this.rim = new THREE.DirectionalLight(0x6f9bff, 1.3);
    this.rim.position.set(0.8, 0.6, -0.1);
    scene.add(this.rim);
    scene.add(new THREE.AmbientLight(0x1a2233, 0.7));

    this.dust = createDust(dotTex, 220, 0xffe0c0);
    this.dust.material.uniforms.box.value.set(0.12, 0.08, 0.2);
    this.dust.material.uniforms.size.value = 1.6;
    scene.add(this.dust);
  }

  update(t, camera) {
    this.dust.position.copy(camera.position);
    this.dust.quaternion.copy(camera.quaternion);
    this.dust.material.uniforms.time.value = t * 0.08;
    // the key light slowly travels, so the knit relief "breathes"
    this.key.position.x = -0.9 + Math.sin(t * 0.6) * 0.12;
  }
}
