import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { RoundedBoxGeometry };

/**
 * Creates a structural steel C-channel rail using beveled ExtrudeGeometry
 * (extruded along X axis, centered at origin).
 */
export function createCChannelGeometry(
  length: number,
  height = 0.22,
  flange = 0.08,
  thickness = 0.022
): THREE.ExtrudeGeometry {
  const hw = flange / 2;
  const hh = height / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, -hh + thickness);
  s.lineTo(-hw + thickness, -hh + thickness);
  s.lineTo(-hw + thickness, hh - thickness);
  s.lineTo(hw, hh - thickness);
  s.lineTo(hw, hh);
  s.lineTo(-hw, hh);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  // Extrude is along +Z; rotate so length runs along X, centered at origin
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates an architectural I-beam profile extruded along Z (centered).
 */
export function createIBeamGeometry(
  length: number,
  height = 0.42,
  flangeWidth = 0.24,
  webThick = 0.036,
  flangeThick = 0.038
): THREE.ExtrudeGeometry {
  const hw = flangeWidth / 2;
  const hh = height / 2;
  const hwt = webThick / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, -hh + flangeThick);
  s.lineTo(hwt, -hh + flangeThick);
  s.lineTo(hwt, hh - flangeThick);
  s.lineTo(hw, hh - flangeThick);
  s.lineTo(hw, hh);
  s.lineTo(-hw, hh);
  s.lineTo(-hw, hh - flangeThick);
  s.lineTo(-hwt, hh - flangeThick);
  s.lineTo(-hwt, -hh + flangeThick);
  s.lineTo(-hw, -hh + flangeThick);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -length / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a smooth cast-alloy tapered robotic / linkage arm with rounded circular
 * bearing bosses at both ends (Y=0 to Y=span) and 3-segment bevels.
 */
export function createTaperedCastLinkGeometry(
  span: number,
  rBottom: number,
  rTop: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.absarc(0, 0, rBottom, Math.PI, 0, false);
  s.lineTo(rTop, span);
  s.absarc(0, span, rTop, 0, Math.PI, false);
  s.lineTo(-rBottom, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 20,
  });
  geo.translate(0, 0, -thickness / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a precision turned conveyor roller with chamfered shoulders & bearing journals
 * aligned along Z axis (centered at origin).
 */
export function createGroovedRollerGeometry(
  radius = 0.056,
  length = 1.5
): THREE.LatheGeometry {
  const hl = length / 2;
  const rShaft = radius * 0.42;
  const rShoulder = radius * 0.84;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, -hl - 0.04),
    new THREE.Vector2(rShaft, -hl - 0.04),
    new THREE.Vector2(rShaft, -hl),
    new THREE.Vector2(rShoulder, -hl),
    new THREE.Vector2(radius, -hl + 0.03),
    new THREE.Vector2(radius, -hl + 0.14),
    new THREE.Vector2(radius * 0.9, -hl + 0.155),
    new THREE.Vector2(radius, -hl + 0.17),
    new THREE.Vector2(radius, hl - 0.03),
    new THREE.Vector2(rShoulder, hl),
    new THREE.Vector2(rShaft, hl),
    new THREE.Vector2(rShaft, hl + 0.04),
    new THREE.Vector2(0, hl + 0.04),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.rotateX(Math.PI / 2); // align along Z
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a turned stepped pedestal (Y = 0 to height) with flared bolt flange.
 */
export function createTurnedPedestalGeometry(
  rBase: number,
  rTop: number,
  height: number
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(rBase, 0),
    new THREE.Vector2(rBase, height * 0.12),
    new THREE.Vector2(rBase * 0.84, height * 0.18),
    new THREE.Vector2(rTop * 1.06, height * 0.82),
    new THREE.Vector2(rTop * 1.12, height * 0.9),
    new THREE.Vector2(rTop * 1.12, height),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a smooth curved automotive Body-In-White (BIW) unibody chassis frame
 * using cubic Bezier splines and deep chamfered bevels.
 */
export function createSculptedCarBodyGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.74, 0.08);
  // Front overhang & lower bumper
  s.lineTo(0.75, 0.08);
  s.quadraticCurveTo(0.81, 0.12, 0.79, 0.24);
  // Curved hood
  s.bezierCurveTo(0.68, 0.31, 0.48, 0.33, 0.31, 0.35);
  // Smooth raked windshield (A-pillar)
  s.bezierCurveTo(0.22, 0.45, 0.14, 0.56, 0.03, 0.59);
  // Roof arc
  s.bezierCurveTo(-0.12, 0.61, -0.28, 0.6, -0.4, 0.57);
  // Fastback C-pillar
  s.bezierCurveTo(-0.52, 0.51, -0.62, 0.4, -0.71, 0.35);
  // Rear deck & bumper
  s.quadraticCurveTo(-0.79, 0.31, -0.78, 0.16);
  s.quadraticCurveTo(-0.77, 0.09, -0.74, 0.08);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.04,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geo.translate(0, 0, -0.36);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a realistic finned three-phase industrial induction motor assembly.
 */
export function createFinnedMotorGroup(
  matBody: THREE.Material,
  matDark: THREE.Material,
  matChrome: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): THREE.Group {
  const g = new THREE.Group();

  // Turned fan cowl + stator housing (Lathe along Y, then rotated along Z)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, -0.26),
    new THREE.Vector2(0.14, -0.26),
    new THREE.Vector2(0.185, -0.21),
    new THREE.Vector2(0.185, -0.05),
    new THREE.Vector2(0.175, -0.04),
    new THREE.Vector2(0.175, 0.2),
    new THREE.Vector2(0.14, 0.24),
    new THREE.Vector2(0, 0.24),
  ];
  const latheGeo = track(new THREE.LatheGeometry(pts, 24));
  latheGeo.rotateX(Math.PI / 2);
  const stator = new THREE.Mesh(latheGeo, matBody);
  stator.castShadow = true;
  g.add(stator);

  // Cooling fin rings around motor barrel
  const finGeo = track(new THREE.CylinderGeometry(0.198, 0.198, 0.012, 24));
  finGeo.rotateX(Math.PI / 2);
  for (let fz = -0.02; fz <= 0.17; fz += 0.024) {
    const fin = new THREE.Mesh(finGeo, matBody);
    fin.position.z = fz;
    g.add(fin);
  }

  // Output shaft + flange
  const shaftGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 16));
  shaftGeo.rotateX(Math.PI / 2);
  const shaft = new THREE.Mesh(shaftGeo, matChrome);
  shaft.position.z = 0.3;
  g.add(shaft);

  // Cast terminal box with chamfered lid
  const termBox = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.15, 0.11, 0.15, 3, 0.018)),
    matDark
  );
  termBox.position.set(0, 0.22, 0.04);
  g.add(termBox);

  return g;
}

/**
 * Generates a subtle procedural normal/bump map for realistic metallic & epoxy grain.
 */
export function createMicroGrainBumpMap(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = 112 + Math.floor(Math.random() * 32);
    imgData.data[i] = v;
    imgData.data[i + 1] = v;
    imgData.data[i + 2] = v;
    imgData.data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Merges static THREE.Mesh children inside `group` by `(material, castShadow, receiveShadow, renderOrder)`
 * to slash draw calls while keeping animated/excluded subtrees intact.
 */
export function batchStaticGroup(
  group: THREE.Group,
  track: <T extends { dispose: () => void }>(item: T) => T,
  exclude?: Set<THREE.Object3D>
): void {
  group.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const relMat = new THREE.Matrix4();

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    renderOrder: number;
    meshes: Array<{ mesh: THREE.Mesh; matrix: THREE.Matrix4 }>;
  }

  const buckets = new Map<string, Bucket>();

  const collect = (obj: THREE.Object3D) => {
    if (exclude && exclude.has(obj)) return;
    if (obj instanceof THREE.Mesh && !(obj instanceof THREE.InstancedMesh)) {
      const mat = obj.material;
      if (
        obj.visible &&
        !Array.isArray(mat) &&
        mat &&
        Object.keys(obj.userData).length === 0 &&
        obj.geometry &&
        obj.geometry.attributes.position
      ) {
        const key = `${mat.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${obj.renderOrder}`;
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = {
            material: mat,
            castShadow: obj.castShadow,
            receiveShadow: obj.receiveShadow,
            renderOrder: obj.renderOrder,
            meshes: [],
          };
          buckets.set(key, bucket);
        }
        relMat.multiplyMatrices(invRoot, obj.matrixWorld);
        bucket.meshes.push({ mesh: obj, matrix: relMat.clone() });
      }
    }
    for (let i = 0; i < obj.children.length; i++) {
      collect(obj.children[i]);
    }
  };

  for (let i = 0; i < group.children.length; i++) {
    collect(group.children[i]);
  }

  buckets.forEach((bucket) => {
    if (bucket.meshes.length < 2) return;

    let allHaveUv = true;
    for (let i = 0; i < bucket.meshes.length; i++) {
      if (!bucket.meshes[i].mesh.geometry.attributes.uv) {
        allHaveUv = false;
        break;
      }
    }

    const prepared: THREE.BufferGeometry[] = [];
    for (let i = 0; i < bucket.meshes.length; i++) {
      const { mesh, matrix } = bucket.meshes[i];
      const src = mesh.geometry;
      const g = src.index ? src.toNonIndexed() : src.clone();
      g.applyMatrix4(matrix);
      if (!g.attributes.normal) {
        g.computeVertexNormals();
      }
      g.morphAttributes = {};
      g.groups = [];
      const attrNames = Object.keys(g.attributes);
      for (let a = 0; a < attrNames.length; a++) {
        const name = attrNames[a];
        if (name !== 'position' && name !== 'normal' && !(allHaveUv && name === 'uv')) {
          g.deleteAttribute(name);
        }
      }
      prepared.push(g);
    }

    const merged = mergeGeometries(prepared, false);
    for (let i = 0; i < prepared.length; i++) {
      prepared[i].dispose();
    }
    if (!merged) return;

    merged.computeBoundingSphere();
    for (let i = 0; i < bucket.meshes.length; i++) {
      const m = bucket.meshes[i].mesh;
      m.parent?.remove(m);
    }

    const batchedMesh = new THREE.Mesh(track(merged), bucket.material);
    batchedMesh.castShadow = bucket.castShadow;
    batchedMesh.receiveShadow = bucket.receiveShadow;
    batchedMesh.renderOrder = bucket.renderOrder;
    group.add(batchedMesh);
  });
}
