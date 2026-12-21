// Procedural athlete rig wearing the jersey print. Built from primitives so the
// film needs no character assets; posed analytically (walk, dress, victory).
import * as THREE from 'three';

const L_UPPER = 0.29, L_FORE = 0.27;

const mats = {};
function mat(key, params) {
  if (!mats[key]) mats[key] = new THREE.MeshStandardMaterial(params);
  return mats[key];
}

function capsule(r, len, m) {
  const g = new THREE.CapsuleGeometry(r, len, 6, 14);
  g.translate(0, -len / 2 - r * 0.4, 0);
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Jersey body profile (r, y) from hem to collar, y relative to the shoulder line.
const JERSEY_PROFILE = [
  [0.172, -0.67], [0.168, -0.55], [0.163, -0.45], [0.176, -0.32], [0.192, -0.2],
  [0.196, -0.1], [0.184, -0.035], [0.15, 0.005], [0.095, 0.03], [0.074, 0.045],
];

function lathe(profile, scaleR, matl, segs = 48) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r * scaleR, y));
  const g = new THREE.LatheGeometry(pts, segs, Math.PI, Math.PI * 2);
  g.scale(1, 1, 0.66);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, matl);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export class Athlete {
  /**
   * @param {object} o  { torsoTex, sleeveTexR, sleeveTexL, knitNormal, pack, skin, cap, tights, accent }
   */
  constructor(o) {
    this.root = new THREE.Group();
    this.root.name = 'Athlete';
    const skin = mat('skin' + o.skin, { color: o.skin, roughness: 0.55 });
    const dark = mat('tights' + o.tights, { color: o.tights, roughness: 0.8 });
    const shoe = mat('shoe', { color: 0x202327, roughness: 0.6 });
    const sole = mat('sole', { color: 0xe9e6e1, roughness: 0.7 });
    const cap = mat('cap' + o.cap, { color: o.cap, roughness: 0.7 });
    const base = mat('base', { color: 0x16181c, roughness: 0.85 });
    const red = mat('red', { color: 0xd8262c, roughness: 0.55 });

    const jerseyMat = new THREE.MeshPhysicalMaterial({
      map: o.torsoTex, roughness: 0.7, sheen: 0.5, sheenRoughness: 0.5, sheenColor: 0x9fb8ff,
      normalMap: o.knitNormal, normalScale: new THREE.Vector2(0.25, 0.25), envMapIntensity: 0.6,
    });
    const collarMat = red;

    this.hips = new THREE.Group();
    this.hips.position.y = 0.96;
    this.root.add(this.hips);

    // shorts
    const shorts = lathe([[0.16, -0.24], [0.17, -0.1], [0.165, 0.04]], 1, dark, 24);
    this.hips.add(shorts);

    this.spine = new THREE.Group();
    this.hips.add(this.spine);
    this.chest = new THREE.Group();
    this.chest.position.y = 0.56; // shoulder line
    this.spine.add(this.chest);

    // base layer (visible while the jersey is being pulled on)
    const baseLayer = lathe(JERSEY_PROFILE, 0.95, base, 28);
    this.chest.add(baseLayer);

    // jersey — anchored at the shoulder line, can be "bunched up" via scale.y
    this.jersey = new THREE.Group();
    this.jerseyMesh = lathe(JERSEY_PROFILE, 1.0, jerseyMat, 64);
    this.jersey.add(this.jerseyMesh);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.012, 8, 32), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1, 0.66, 1);
    collar.position.y = 0.045;
    this.jersey.add(collar);
    this.chest.add(this.jersey);

    // neck + head + cap
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.12, 14), skin);
    neck.position.y = 0.09;
    this.chest.add(neck);
    this.head = new THREE.Group();
    this.head.position.y = 0.15;
    this.chest.add(this.head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), skin);
    skull.scale.set(0.92, 1.1, 1);
    skull.position.y = 0.1;
    skull.castShadow = true;
    this.head.add(skull);
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.104, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cap);
    capTop.position.y = 0.125;
    capTop.scale.set(0.95, 0.9, 1.02);
    capTop.castShadow = true;
    this.head.add(capTop);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.012, 20, 1, false, -Math.PI / 2, Math.PI), cap);
    brim.position.set(0, 0.125, 0.07);
    brim.scale.set(1, 1, 1.2);
    this.head.add(brim);

    // arms
    const mkArm = (side) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(0.205 * side, -0.05, 0);
      this.chest.add(shoulder);
      const upper = new THREE.Group();
      shoulder.add(upper);
      const sleeveTex = side < 0 ? o.sleeveTexR : o.sleeveTexL; // wearer's right is -X
      const sleeveMat = new THREE.MeshStandardMaterial({ map: sleeveTex, roughness: 0.7 });
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.06, 0.2, 24, 1, true), sleeveMat);
      sleeve.material.side = THREE.DoubleSide;
      sleeve.position.y = -0.09;
      // turn the sleeve so its patch faces outward
      sleeve.rotation.y = side < 0 ? (0.75 - 0.22) * Math.PI * 2 : (0.25 - 0.77) * Math.PI * 2;
      sleeve.castShadow = true;
      upper.add(sleeve);
      const cap2 = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), sleeveMat);
      cap2.position.y = 0.01;
      upper.add(cap2);
      upper.add(capsule(0.043, L_UPPER - 0.06, skin));
      const fore = new THREE.Group();
      fore.position.y = -L_UPPER;
      upper.add(fore);
      fore.add(capsule(0.037, L_FORE - 0.06, skin));
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), skin);
      hand.scale.set(0.8, 1.15, 0.6);
      hand.position.y = -L_FORE - 0.02;
      hand.castShadow = true;
      fore.add(hand);
      return { shoulder, upper, fore, hand };
    };
    this.armL = mkArm(1);
    this.armR = mkArm(-1);

    // legs
    const mkLeg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(0.092 * side, -0.05, 0);
      this.hips.add(hip);
      hip.add(capsule(0.07, 0.36, dark));
      const knee = new THREE.Group();
      knee.position.y = -0.44;
      hip.add(knee);
      knee.add(capsule(0.054, 0.34, dark));
      const ankle = new THREE.Group();
      ankle.position.y = -0.44;
      knee.add(ankle);
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.25), shoe);
      s.position.set(0, -0.035, 0.05);
      s.castShadow = true;
      ankle.add(s);
      const so = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.022, 0.26), sole);
      so.position.set(0, -0.075, 0.05);
      ankle.add(so);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.012, 0.12), red);
      stripe.position.set(0, -0.02, 0.02);
      ankle.add(stripe);
      return { hip, knee, ankle };
    };
    this.legL = mkLeg(1);
    this.legR = mkLeg(-1);

    if (o.pack) {
      const packMat = mat('pack' + o.accent, { color: 0x2b2f35, roughness: 0.75 });
      const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.22, 6, 16), packMat);
      pack.scale.set(1.05, 1, 0.55);
      pack.position.set(0, -0.26, -0.19);
      pack.castShadow = true;
      this.chest.add(pack);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.12), mat('acc' + o.accent, { color: o.accent, roughness: 0.6 }));
      lid.position.set(0, -0.08, -0.2);
      this.chest.add(lid);
      for (const sx of [-1, 1]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.02), packMat);
        strap.position.set(0.1 * sx, -0.2, 0.125);
        strap.rotation.x = -0.12;
        this.chest.add(strap);
      }
    }
    this.root.traverse((m) => { if (m.isMesh) { m.castShadow = true; } });
    this._v = new THREE.Vector3();
  }

  rest() {
    this.hips.position.y = 0.96;
    this.hips.rotation.set(0, 0, 0);
    this.spine.rotation.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0);
    this.jersey.scale.y = 1;
    for (const a of [this.armL, this.armR]) { a.upper.rotation.set(0, 0, 0); a.upper.quaternion.identity(); a.fore.rotation.set(0, 0, 0); }
    for (const l of [this.legL, this.legR]) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); l.ankle.rotation.set(0, 0, 0); }
    this.armL.upper.rotation.z = 0.09;
    this.armR.upper.rotation.z = -0.09;
    this.armL.fore.rotation.x = -0.15;
    this.armR.fore.rotation.x = -0.15;
  }

  /** Hiking gait. phase in radians, stride 0..1, lean radians (uphill) */
  walk(phase, stride = 1, lean = 0.12) {
    this.rest();
    const s = Math.sin(phase), c = Math.cos(phase);
    const A = 0.5 * stride;
    this.legL.hip.rotation.x = -s * A - lean * 0.6;
    this.legR.hip.rotation.x = s * A - lean * 0.6;
    this.legL.knee.rotation.x = 0.12 + Math.max(0, Math.sin(phase - 1.3)) * 0.95 * stride + lean * 0.8;
    this.legR.knee.rotation.x = 0.12 + Math.max(0, Math.sin(phase + Math.PI - 1.3)) * 0.95 * stride + lean * 0.8;
    this.legL.ankle.rotation.x = -this.legL.knee.rotation.x * 0.35 + lean * 0.5;
    this.legR.ankle.rotation.x = -this.legR.knee.rotation.x * 0.35 + lean * 0.5;
    this.armL.upper.rotation.x = s * 0.42 * stride;
    this.armR.upper.rotation.x = -s * 0.42 * stride;
    this.armL.fore.rotation.x = -0.45 - Math.max(0, -s) * 0.4 * stride;
    this.armR.fore.rotation.x = -0.45 - Math.max(0, s) * 0.4 * stride;
    this.armL.upper.rotation.z = 0.12;
    this.armR.upper.rotation.z = -0.12;
    this.hips.position.y = 0.94 - 0.03 * lean + 0.022 * Math.abs(c) * stride;
    this.hips.rotation.y = s * 0.07 * stride;
    this.spine.rotation.y = -s * 0.1 * stride;
    this.spine.rotation.x = lean;
    this.head.rotation.x = -lean * 0.6;
  }

  /** Arms up in a V, 0..1 */
  victory(k, breathe = 0) {
    this.rest();
    const e = k * k * (3 - 2 * k);
    this.armL.upper.rotation.z = 0.09 + e * 2.45;
    this.armR.upper.rotation.z = -0.09 - e * 2.45;
    this.armL.upper.rotation.x = -e * 0.25;
    this.armR.upper.rotation.x = -e * 0.25;
    this.armL.fore.rotation.x = -0.15 - e * 0.25;
    this.armR.fore.rotation.x = -0.15 - e * 0.25;
    this.spine.rotation.x = -0.05 * e + breathe * 0.01;
    this.head.rotation.x = -0.28 * e;
    this.chest.scale.setScalar(1 + breathe * 0.006);
  }

  /** Pulling the jersey down: pull 0 (bunched at the chest) .. 1 (on). */
  dress(pull) {
    this.rest();
    const p = Math.min(1, Math.max(0, pull));
    this.jersey.scale.y = 0.42 + 0.58 * p;
    this.root.updateMatrixWorld(true);
    // hem position in chest space
    const hemY = -0.67 * this.jersey.scale.y;
    for (const [arm, side] of [[this.armL, 1], [this.armR, -1]]) {
      const target = new THREE.Vector3(0.15 * side, hemY + 0.03, 0.06);
      this.chest.localToWorld(target);
      this.solveArm(arm, target, new THREE.Vector3(side * 0.6, -0.2, -1));
    }
    this.spine.rotation.x = 0.06 * (1 - p);
    this.head.rotation.x = 0.25 * (1 - p) + 0.12;
  }

  /** Two-bone IK: point the hand at a world-space target, elbow towards pole (chest space). */
  solveArm(arm, targetWorld, pole) {
    const { shoulder, upper, fore } = arm;
    shoulder.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(shoulder.matrixWorld).invert();
    const t = targetWorld.clone().applyMatrix4(inv);
    let dist = t.length();
    dist = Math.min(dist, L_UPPER + L_FORE - 0.02);
    const dHat = t.clone().normalize();
    const cosA = (L_UPPER * L_UPPER + dist * dist - L_FORE * L_FORE) / (2 * L_UPPER * dist);
    const A = Math.acos(Math.min(1, Math.max(-1, cosA)));
    const B = Math.acos(Math.min(1, Math.max(-1, (L_UPPER * L_UPPER + L_FORE * L_FORE - dist * dist) / (2 * L_UPPER * L_FORE))));
    const pp = pole.clone().sub(dHat.clone().multiplyScalar(pole.dot(dHat))).normalize();
    const u = dHat.clone().multiplyScalar(Math.cos(A)).add(pp.clone().multiplyScalar(Math.sin(A))).normalize();
    const yAxis = u.clone().negate();
    const xAxis = new THREE.Vector3().crossVectors(u, pp).normalize();
    const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
    const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
    upper.quaternion.setFromRotationMatrix(m);
    const bend = Math.PI - B;
    let best = 0, bestD = 1e9;
    for (const sgn of [1, -1]) {
      fore.rotation.set(sgn * bend, 0, 0);
      arm.hand.updateMatrixWorld(true);
      const d = arm.hand.getWorldPosition(this._v).distanceTo(targetWorld);
      if (d < bestD) { bestD = d; best = sgn; }
    }
    fore.rotation.set(best * bend, 0, 0);
  }
}
