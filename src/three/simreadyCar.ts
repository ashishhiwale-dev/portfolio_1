import * as THREE from 'three';
import { RoundedBoxGeometry } from './cadPrimitives';

function createTireTreadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#111419';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#08090c';
  for (let x = 0; x < 256; x += 16) {
    ctx.fillRect(x, 0, 6, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface AutomotiveVehicleMaterials {
  paint: THREE.MeshPhysicalMaterial;
  subframe: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  rubber: THREE.MeshStandardMaterial;
  drlFront: THREE.MeshStandardMaterial;
  tailRed: THREE.MeshStandardMaterial;
  skidDark: THREE.MeshStandardMaterial;
  skidYellow: THREE.MeshPhysicalMaterial;
}

export function createAutomotiveVehicleMaterials(
  maxAnisotropy: number,
  paintColorHex: number,
  chrome: THREE.MeshStandardMaterial,
  safetyYellow: THREE.MeshPhysicalMaterial,
  track: <T extends { dispose: () => void }>(item: T) => T
): AutomotiveVehicleMaterials {
  const tireTex = track(createTireTreadTexture(maxAnisotropy));

  const paint = track(
    new THREE.MeshPhysicalMaterial({
      color: paintColorHex,
      roughness: 0.24,
      metalness: 0.8,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.52,
    })
  );

  const subframe = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a1f28,
      roughness: 0.56,
      metalness: 0.55,
    })
  );

  const glass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b121c,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.45,
    })
  );

  const rubber = track(
    new THREE.MeshStandardMaterial({
      map: tireTex,
      color: 0x16191f,
      roughness: 0.85,
      metalness: 0.06,
    })
  );

  const drlFront = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.72,
      roughness: 0.22,
    })
  );

  const tailRed = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.62,
      roughness: 0.28,
    })
  );

  return {
    paint,
    subframe,
    chrome,
    glass,
    rubber,
    drlFront,
    tailRed,
    skidDark: subframe,
    skidYellow: safetyYellow,
  };
}

/**
 * Builds an ultra-detailed multi-part automotive BIW / Fastback chassis assembly
 * mounted cleanly onto a precision conveyor skid carrier.
 */
export function buildDetailedCarOnSkid(
  mats: AutomotiveVehicleMaterials,
  track: <T extends { dispose: () => void }>(item: T) => T,
  includeSkid = true
): THREE.Group {
  const root = new THREE.Group();

  let baseLift = 0;
  if (includeSkid) {
    const skidBase = new THREE.Mesh(
      track(new RoundedBoxGeometry(1.78, 0.075, 1.24, 3, 0.02)),
      mats.skidDark
    );
    skidBase.position.y = 0.038;
    skidBase.castShadow = true;
    root.add(skidBase);

    const railGeo = track(new RoundedBoxGeometry(1.66, 0.065, 0.1, 2, 0.015));
    const coneGeo = track(new THREE.ConeGeometry(0.038, 0.08, 12));
    for (const sz of [-0.48, 0.48]) {
      const rail = new THREE.Mesh(railGeo, mats.skidYellow);
      rail.position.set(0, 0.095, sz);
      root.add(rail);
      for (const cx of [-0.62, 0.62]) {
        const pin = new THREE.Mesh(coneGeo, mats.chrome);
        pin.position.set(cx, 0.15, sz);
        root.add(pin);
      }
    }
    baseLift = 0.11;
  }

  const car = new THREE.Group();
  car.position.y = baseLift;

  const chassisFloor = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.62, 0.08, 0.86, 3, 0.02)),
    mats.subframe
  );
  chassisFloor.position.set(0, 0.14, 0);
  chassisFloor.castShadow = true;
  car.add(chassisFloor);

  const frontSplitter = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.24, 0.04, 0.9, 2, 0.012)),
    mats.subframe
  );
  frontSplitter.position.set(0.76, 0.125, 0);
  const rearDiffuser = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.2, 0.065, 0.88, 2, 0.015)),
    mats.subframe
  );
  rearDiffuser.position.set(-0.76, 0.14, 0);
  car.add(frontSplitter, rearDiffuser);

  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-0.78, 0.15);
  lowerShape.lineTo(0.79, 0.15);
  lowerShape.quadraticCurveTo(0.86, 0.2, 0.84, 0.31);
  lowerShape.bezierCurveTo(0.7, 0.37, 0.5, 0.39, 0.32, 0.41);
  lowerShape.lineTo(-0.56, 0.43);
  lowerShape.quadraticCurveTo(-0.82, 0.43, -0.84, 0.28);
  lowerShape.quadraticCurveTo(-0.84, 0.16, -0.78, 0.15);
  lowerShape.closePath();

  const lowerBodyGeo = track(
    new THREE.ExtrudeGeometry(lowerShape, {
      depth: 0.78,
      bevelEnabled: true,
      bevelThickness: 0.065,
      bevelSize: 0.035,
      bevelSegments: 4,
      curveSegments: 20,
    })
  );
  lowerBodyGeo.translate(0, 0, -0.39);
  lowerBodyGeo.computeVertexNormals();
  const lowerBody = new THREE.Mesh(lowerBodyGeo, mats.paint);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  car.add(lowerBody);

  const archGeo = track(new THREE.TorusGeometry(0.175, 0.045, 10, 20, Math.PI));
  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.43, 0.43]) {
      const arch = new THREE.Mesh(archGeo, mats.paint);
      arch.position.set(wx, 0.18, wz);
      car.add(arch);
    }
  }

  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(0.34, 0.4);
  cabinShape.bezierCurveTo(0.24, 0.51, 0.14, 0.62, -0.02, 0.64);
  cabinShape.bezierCurveTo(-0.18, 0.65, -0.34, 0.63, -0.46, 0.58);
  cabinShape.bezierCurveTo(-0.58, 0.52, -0.66, 0.45, -0.72, 0.41);
  cabinShape.lineTo(0.34, 0.4);
  cabinShape.closePath();

  const cabinGeo = track(
    new THREE.ExtrudeGeometry(cabinShape, {
      depth: 0.66,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.028,
      bevelSegments: 4,
      curveSegments: 20,
    })
  );
  cabinGeo.translate(0, 0, -0.33);
  cabinGeo.computeVertexNormals();
  const cabinMesh = new THREE.Mesh(cabinGeo, mats.glass);
  cabinMesh.castShadow = true;
  car.add(cabinMesh);

  const roofCap = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.56, 0.04, 0.64, 3, 0.018)),
    mats.paint
  );
  roofCap.position.set(-0.18, 0.655, 0);
  car.add(roofCap);

  const mirrorGeo = track(new RoundedBoxGeometry(0.075, 0.045, 0.09, 2, 0.014));
  for (const mz of [-0.47, 0.47]) {
    const mirror = new THREE.Mesh(mirrorGeo, mats.paint);
    mirror.position.set(0.2, 0.44, mz);
    car.add(mirror);
  }

  const grille = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.06, 0.1, 0.58, 2, 0.015)),
    mats.subframe
  );
  grille.position.set(0.84, 0.22, 0);
  car.add(grille);

  const headlampGeo = track(new RoundedBoxGeometry(0.06, 0.036, 0.18, 2, 0.01));
  for (const hz of [-0.28, 0.28]) {
    const lamp = new THREE.Mesh(headlampGeo, mats.drlFront);
    lamp.position.set(0.835, 0.295, hz);
    car.add(lamp);
  }

  const tailBar = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.05, 0.038, 0.72, 2, 0.01)),
    mats.tailRed
  );
  tailBar.position.set(-0.84, 0.34, 0);
  car.add(tailBar);

  const tireGeo = track(new THREE.CylinderGeometry(0.165, 0.165, 0.125, 22));
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = track(new THREE.CylinderGeometry(0.112, 0.112, 0.132, 18));
  rimGeo.rotateX(Math.PI / 2);
  const rotorGeo = track(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16));
  rotorGeo.rotateX(Math.PI / 2);
  const spokeGeo = track(new RoundedBoxGeometry(0.022, 0.19, 0.022, 1, 0.005));

  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.42, 0.42]) {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, 0.165, wz);

      const tire = new THREE.Mesh(tireGeo, mats.rubber);
      tire.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, mats.chrome);
      const rotor = new THREE.Mesh(rotorGeo, mats.subframe);
      wheelGroup.add(tire, rim, rotor);

      const spokeSide = wz > 0 ? 0.062 : -0.062;
      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(spokeGeo, mats.subframe);
        spoke.position.z = spokeSide;
        spoke.rotation.z = (s * Math.PI) / 3;
        wheelGroup.add(spoke);
      }

      car.add(wheelGroup);
    }
  }

  root.add(car);
  return root;
}

export type VehicleBuildStage =
  | 'floorpan'
  | 'biw'
  | 'painted'
  | 'battery'
  | 'cockpit'
  | 'glazed'
  | 'wheeled'
  | 'dyno';

export interface EvolvableCarRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  skidGroup: THREE.Group;
  floorpanGroup: THREE.Group;
  biwSteelGroup: THREE.Group;
  paintedShellGroup: THREE.Group;
  hoodPivot: THREE.Group;
  doorLPivot: THREE.Group;
  doorRPivot: THREE.Group;
  batteryGroup: THREE.Group;
  cockpitGroup: THREE.Group;
  glassGroup: THREE.Group;
  wheelsGroup: THREE.Group;
  wheelHubs: THREE.Group[];
  lightsGroup: THREE.Group;
  beamGroup: THREE.Group;
  dynoBrakeGroup: THREE.Group;
  dynoHazardGroup: THREE.Group;
}

/**
 * Builds a single persistent multi-stage EV chassis rig whose sub-assemblies
 * switch on cleanly as it advances through the serpentine factory flow:
 * Floorpan -> Bare Steel BIW -> Glossy Painted Shell -> HV Battery ->
 * Cockpit Interior -> Windshield/Glazing -> 4 Alloy Wheels -> Active Headlights & Dyno Beams.
 */
export function buildEvolvableSerpentineCar(
  mats: AutomotiveVehicleMaterials,
  matRawSteel: THREE.Material,
  matHvOrange: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): EvolvableCarRig {
  const root = new THREE.Group();

  // 1. Conveyor Skid Frame (flush at local Y=0 on rollers, hidden when on EMS/Dyno tires)
  const skidGroup = new THREE.Group();
  const skidBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.78, 0.075, 1.24, 3, 0.02)),
    mats.skidDark
  );
  skidBase.position.y = 0.038;
  skidBase.castShadow = true;
  skidGroup.add(skidBase);

  const railGeo = track(new RoundedBoxGeometry(1.66, 0.065, 0.1, 2, 0.015));
  const coneGeo = track(new THREE.ConeGeometry(0.038, 0.08, 12));
  for (const sz of [-0.48, 0.48]) {
    const rail = new THREE.Mesh(railGeo, mats.skidYellow);
    rail.position.set(0, 0.095, sz);
    skidGroup.add(rail);
    for (const cx of [-0.62, 0.62]) {
      const pin = new THREE.Mesh(coneGeo, mats.chrome);
      pin.position.set(cx, 0.15, sz);
      skidGroup.add(pin);
    }
  }
  root.add(skidGroup);

  // Body elevation offset: +0.11 when carried on skid, 0 when rolling directly on tires
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.11;
  root.add(bodyPivot);

  // 2. Stamped Underbody Floorpan (visible from Stamping Press exit onward)
  const floorpanGroup = new THREE.Group();
  const floorPan = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.58, 0.055, 0.84, 2, 0.015)),
    matRawSteel
  );
  floorPan.position.set(0, 0.14, 0);
  floorPan.castShadow = true;
  const railUnderGeo = track(new RoundedBoxGeometry(1.5, 0.045, 0.08, 2, 0.01));
  for (const rz of [-0.3, 0.3]) {
    const r = new THREE.Mesh(railUnderGeo, mats.subframe);
    r.position.set(0, 0.125, rz);
    floorpanGroup.add(r);
  }
  floorpanGroup.add(floorPan);
  bodyPivot.add(floorpanGroup);

  // 3. Bare Metal BIW Skeleton (visible in BIW Framing, CMM, E-Coat; hidden after Paint Booth)
  const biwSteelGroup = new THREE.Group();
  const sillGeo = track(new RoundedBoxGeometry(1.54, 0.11, 0.09, 2, 0.015));
  const quarterGeo = track(new RoundedBoxGeometry(0.56, 0.25, 0.08, 2, 0.015));
  const fenderGeo = track(new RoundedBoxGeometry(0.52, 0.21, 0.08, 2, 0.015));
  for (const sz of [-0.39, 0.39]) {
    const sill = new THREE.Mesh(sillGeo, matRawSteel);
    sill.position.set(0, 0.21, sz);
    sill.castShadow = true;
    const q = new THREE.Mesh(quarterGeo, matRawSteel);
    q.position.set(-0.52, 0.31, sz);
    const f = new THREE.Mesh(fenderGeo, matRawSteel);
    f.position.set(0.54, 0.29, sz);
    biwSteelGroup.add(sill, q, f);
  }
  const firewall = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.08, 0.24, 0.78, 2, 0.012)),
    matRawSteel
  );
  firewall.position.set(0.3, 0.28, 0);
  const rearPanel = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.07, 0.24, 0.78, 2, 0.012)),
    matRawSteel
  );
  rearPanel.position.set(-0.78, 0.29, 0);
  biwSteelGroup.add(firewall, rearPanel);

  const aPillarGeo = track(new RoundedBoxGeometry(0.42, 0.038, 0.045, 2, 0.01));
  const bPillarGeo = track(new RoundedBoxGeometry(0.055, 0.28, 0.042, 2, 0.01));
  const cPillarGeo = track(new RoundedBoxGeometry(0.44, 0.04, 0.05, 2, 0.01));
  const cantGeo = track(new RoundedBoxGeometry(0.56, 0.036, 0.048, 2, 0.01));
  for (const pz of [-0.34, 0.34]) {
    const ap = new THREE.Mesh(aPillarGeo, matRawSteel);
    ap.position.set(0.17, 0.52, pz);
    ap.rotation.z = -0.6;
    const bp = new THREE.Mesh(bPillarGeo, mats.chrome);
    bp.position.set(-0.24, 0.5, pz);
    const cp = new THREE.Mesh(cPillarGeo, matRawSteel);
    cp.position.set(-0.52, 0.51, pz);
    cp.rotation.z = 0.56;
    const cant = new THREE.Mesh(cantGeo, matRawSteel);
    cant.position.set(-0.17, 0.64, pz);
    biwSteelGroup.add(ap, bp, cp, cant);
  }
  const bowGeo = track(new RoundedBoxGeometry(0.055, 0.028, 0.68, 2, 0.008));
  for (const bx of [0.02, -0.22, -0.4]) {
    const bow = new THREE.Mesh(bowGeo, matRawSteel);
    bow.position.set(bx, 0.645, 0);
    biwSteelGroup.add(bow);
  }
  bodyPivot.add(biwSteelGroup);

  // 4. Glossy Clearcoat Painted Shell (NO glass and NO wheels yet!)
  const paintedShellGroup = new THREE.Group();
  const frontSplitter = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.24, 0.04, 0.9, 2, 0.012)),
    mats.subframe
  );
  frontSplitter.position.set(0.76, 0.125, 0);
  const rearDiffuser = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.2, 0.065, 0.88, 2, 0.015)),
    mats.subframe
  );
  rearDiffuser.position.set(-0.76, 0.14, 0);
  paintedShellGroup.add(frontSplitter, rearDiffuser);

  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-0.78, 0.15);
  lowerShape.lineTo(0.79, 0.15);
  lowerShape.quadraticCurveTo(0.86, 0.2, 0.84, 0.31);
  lowerShape.bezierCurveTo(0.7, 0.37, 0.5, 0.39, 0.32, 0.41);
  lowerShape.lineTo(-0.56, 0.43);
  lowerShape.quadraticCurveTo(-0.82, 0.43, -0.84, 0.28);
  lowerShape.quadraticCurveTo(-0.84, 0.16, -0.78, 0.15);
  lowerShape.closePath();

  const lowerBodyGeo = track(
    new THREE.ExtrudeGeometry(lowerShape, {
      depth: 0.78,
      bevelEnabled: true,
      bevelThickness: 0.065,
      bevelSize: 0.035,
      bevelSegments: 4,
      curveSegments: 20,
    })
  );
  lowerBodyGeo.translate(0, 0, -0.39);
  lowerBodyGeo.computeVertexNormals();
  const lowerBody = new THREE.Mesh(lowerBodyGeo, mats.paint);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  paintedShellGroup.add(lowerBody);

  const archGeo = track(new THREE.TorusGeometry(0.175, 0.045, 10, 20, Math.PI));
  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.43, 0.43]) {
      const arch = new THREE.Mesh(archGeo, mats.paint);
      arch.position.set(wx, 0.18, wz);
      paintedShellGroup.add(arch);
    }
  }

  // Articulated Front Hood & Side Trim Doors (hinge open during Aisle 2 Marriage / Cockpit Trim)
  const frunkTray = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.32, 0.04, 0.48, 2, 0.01)),
    mats.subframe
  );
  frunkTray.position.set(0.56, 0.37, 0);
  const frunkBus = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.18, 0.03, 0.24, 2, 0.008)),
    matHvOrange
  );
  frunkBus.position.set(0.54, 0.395, 0);
  paintedShellGroup.add(frunkTray, frunkBus);

  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0.34, 0.42, 0);
  const hoodPanel = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.46, 0.028, 0.66, 2, 0.01)),
    mats.paint
  );
  hoodPanel.position.set(0.22, -0.02, 0);
  hoodPanel.rotation.z = -0.14;
  hoodPivot.add(hoodPanel);
  paintedShellGroup.add(hoodPivot);

  const doorPanelGeo = track(new RoundedBoxGeometry(0.56, 0.22, 0.032, 2, 0.01));
  const doorHandleGeo = track(new RoundedBoxGeometry(0.1, 0.018, 0.018, 1, 0.004));
  const buildDoorPivot = (zSide: number) => {
    const dp = new THREE.Group();
    dp.position.set(0.26, 0.31, zSide);
    const panel = new THREE.Mesh(doorPanelGeo, mats.paint);
    panel.position.set(-0.28, 0, 0);
    const handle = new THREE.Mesh(doorHandleGeo, mats.chrome);
    handle.position.set(-0.46, 0.04, zSide > 0 ? 0.016 : -0.016);
    dp.add(panel, handle);
    paintedShellGroup.add(dp);
    return dp;
  };
  const doorLPivot = buildDoorPivot(-0.425);
  const doorRPivot = buildDoorPivot(0.425);

  // Painted Roof Pillars + Roof Header (open window openings until Glazing step!)
  for (const pz of [-0.34, 0.34]) {
    const ap = new THREE.Mesh(aPillarGeo, mats.paint);
    ap.position.set(0.17, 0.52, pz);
    ap.rotation.z = -0.6;
    const cp = new THREE.Mesh(cPillarGeo, mats.paint);
    cp.position.set(-0.52, 0.51, pz);
    cp.rotation.z = 0.56;
    const cant = new THREE.Mesh(cantGeo, mats.paint);
    cant.position.set(-0.17, 0.64, pz);
    paintedShellGroup.add(ap, cp, cant);
  }
  const roofCap = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.56, 0.045, 0.68, 3, 0.018)),
    mats.paint
  );
  roofCap.position.set(-0.18, 0.655, 0);
  paintedShellGroup.add(roofCap);

  const mirrorGeo = track(new RoundedBoxGeometry(0.075, 0.045, 0.09, 2, 0.014));
  for (const mz of [-0.47, 0.47]) {
    const mirror = new THREE.Mesh(mirrorGeo, mats.paint);
    mirror.position.set(0.2, 0.44, mz);
    paintedShellGroup.add(mirror);
  }
  const grille = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.06, 0.1, 0.58, 2, 0.015)),
    mats.subframe
  );
  grille.position.set(0.84, 0.22, 0);
  paintedShellGroup.add(grille);
  bodyPivot.add(paintedShellGroup);

  // 5. EV HV Battery Pack & Rear Drive Unit (bolted at Battery Marriage AGV)
  const batteryGroup = new THREE.Group();
  const battTray = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.18, 0.085, 0.72, 2, 0.015)),
    mats.skidDark
  );
  battTray.position.set(-0.04, 0.095, 0);
  const hvBus = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.88, 0.032, 0.12, 2, 0.008)),
    matHvOrange
  );
  hvBus.position.set(-0.02, 0.065, 0);
  const rearDrive = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.095, 0.42, 12)),
    mats.chrome
  );
  rearDrive.rotation.x = Math.PI / 2;
  rearDrive.position.set(-0.52, 0.13, 0);
  batteryGroup.add(battTray, hvBus, rearDrive);
  bodyPivot.add(batteryGroup);

  // 6. Interior Cockpit, Console & Bucket Seats (installed by Zero-G Decking Arm)
  const cockpitGroup = new THREE.Group();
  const dash = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.24, 0.16, 0.66, 2, 0.02)),
    mats.subframe
  );
  dash.position.set(0.2, 0.44, 0);
  const steering = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.07, 0.014, 8, 16)),
    mats.subframe
  );
  steering.rotation.y = Math.PI / 2;
  steering.rotation.z = -0.25;
  steering.position.set(0.08, 0.49, 0.18);
  const seatGeo = track(new RoundedBoxGeometry(0.2, 0.26, 0.22, 2, 0.02));
  for (const sz of [-0.18, 0.18]) {
    const seat = new THREE.Mesh(seatGeo, mats.subframe);
    seat.position.set(-0.14, 0.42, sz);
    seat.rotation.z = 0.16;
    cockpitGroup.add(seat);
  }
  cockpitGroup.add(dash, steering);
  bodyPivot.add(cockpitGroup);

  // 7. Tinted Cabin Greenhouse & Windshield Glazing (installed at Glazing Arm)
  const glassGroup = new THREE.Group();
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(0.34, 0.4);
  cabinShape.bezierCurveTo(0.24, 0.51, 0.14, 0.62, -0.02, 0.64);
  cabinShape.bezierCurveTo(-0.18, 0.65, -0.34, 0.63, -0.46, 0.58);
  cabinShape.bezierCurveTo(-0.58, 0.52, -0.66, 0.45, -0.72, 0.41);
  cabinShape.lineTo(0.34, 0.4);
  cabinShape.closePath();

  const cabinGeo = track(
    new THREE.ExtrudeGeometry(cabinShape, {
      depth: 0.65,
      bevelEnabled: true,
      bevelThickness: 0.048,
      bevelSize: 0.022,
      bevelSegments: 4,
      curveSegments: 20,
    })
  );
  cabinGeo.translate(0, 0, -0.325);
  cabinGeo.computeVertexNormals();
  const cabinMesh = new THREE.Mesh(cabinGeo, mats.glass);
  cabinMesh.castShadow = true;
  glassGroup.add(cabinMesh);
  bodyPivot.add(glassGroup);

  // 8. Four Multi-Part Alloy Wheels (installed at Twin Nutrunner Wheel Cell)
  const wheelsGroup = new THREE.Group();
  const wheelHubs: THREE.Group[] = [];
  const tireGeo = track(new THREE.CylinderGeometry(0.165, 0.165, 0.125, 22));
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = track(new THREE.CylinderGeometry(0.112, 0.112, 0.132, 18));
  rimGeo.rotateX(Math.PI / 2);
  const rotorGeo = track(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16));
  rotorGeo.rotateX(Math.PI / 2);
  const spokeGeo = track(new RoundedBoxGeometry(0.022, 0.19, 0.022, 1, 0.005));

  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.42, 0.42]) {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, 0.165, wz);

      const tire = new THREE.Mesh(tireGeo, mats.rubber);
      tire.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, mats.chrome);
      const rotor = new THREE.Mesh(rotorGeo, mats.subframe);
      wheelGroup.add(tire, rim, rotor);

      const spokeSide = wz > 0 ? 0.062 : -0.062;
      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(spokeGeo, mats.subframe);
        spoke.position.z = spokeSide;
        spoke.rotation.z = (s * Math.PI) / 3;
        wheelGroup.add(spoke);
      }

      wheelsGroup.add(wheelGroup);
      wheelHubs.push(wheelGroup);
    }
  }
  bodyPivot.add(wheelsGroup);

  // 9. Active LED Headlamps, Rear Taillight Bar & Projected Dyno Beams
  const lightsGroup = new THREE.Group();
  const headlampGeo = track(new RoundedBoxGeometry(0.06, 0.036, 0.18, 2, 0.01));
  for (const hz of [-0.28, 0.28]) {
    const lamp = new THREE.Mesh(headlampGeo, mats.drlFront);
    lamp.position.set(0.835, 0.295, hz);
    lightsGroup.add(lamp);
  }
  const tailBar = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.05, 0.038, 0.72, 2, 0.01)),
    mats.tailRed
  );
  tailBar.position.set(-0.84, 0.34, 0);
  lightsGroup.add(tailBar);
  bodyPivot.add(lightsGroup);

  // Per-car Dyno Brake Boost & Amber Hazard Indicators (isolated so shared materials don't cross-trigger)
  const dynoBrakeGroup = new THREE.Group();
  const dynoBrakeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff2b2b,
      emissive: 0xff1111,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );
  const brakeBar = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.056, 0.048, 0.74, 2, 0.01)),
    dynoBrakeMat
  );
  brakeBar.position.set(-0.844, 0.34, 0);
  const thirdBrake = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.04, 0.025, 0.28, 1, 0.006)),
    dynoBrakeMat
  );
  thirdBrake.position.set(-0.62, 0.52, 0);
  dynoBrakeGroup.add(brakeBar, thirdBrake);
  dynoBrakeGroup.visible = false;
  bodyPivot.add(dynoBrakeGroup);

  const dynoHazardGroup = new THREE.Group();
  const dynoHazardMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    })
  );
  const hazardGeo = track(new RoundedBoxGeometry(0.065, 0.038, 0.085, 1, 0.008));
  for (const hx of [-0.842, 0.842]) {
    for (const hz of [-0.39, 0.39]) {
      const hLamp = new THREE.Mesh(hazardGeo, dynoHazardMat);
      hLamp.position.set(hx, hx > 0 ? 0.295 : 0.34, hz);
      dynoHazardGroup.add(hLamp);
    }
  }
  dynoHazardGroup.visible = false;
  bodyPivot.add(dynoHazardGroup);

  const beamGroup = new THREE.Group();
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const beamGeo = track(new THREE.ConeGeometry(0.32, 1.85, 14, 1, true));
  beamGeo.rotateZ(-Math.PI / 2);
  for (const bz of [-0.28, 0.28]) {
    const cone = new THREE.Mesh(beamGeo, beamMat);
    cone.position.set(1.76, 0.3, bz);
    beamGroup.add(cone);
  }
  bodyPivot.add(beamGroup);

  return {
    root,
    bodyPivot,
    skidGroup,
    floorpanGroup,
    biwSteelGroup,
    paintedShellGroup,
    hoodPivot,
    doorLPivot,
    doorRPivot,
    batteryGroup,
    cockpitGroup,
    glassGroup,
    wheelsGroup,
    wheelHubs,
    lightsGroup,
    beamGroup,
    dynoBrakeGroup,
    dynoHazardGroup,
  };
}

export function setEvolvableCarStage(
  rig: EvolvableCarRig,
  stage: VehicleBuildStage,
  opts: { onSkid: boolean; beamsActive: boolean }
): void {
  const isPainted =
    stage === 'painted' ||
    stage === 'battery' ||
    stage === 'cockpit' ||
    stage === 'glazed' ||
    stage === 'wheeled' ||
    stage === 'dyno';
  const hasBiw = stage === 'biw';
  const hasBattery =
    stage === 'battery' ||
    stage === 'cockpit' ||
    stage === 'glazed' ||
    stage === 'wheeled' ||
    stage === 'dyno';
  const hasCockpit =
    stage === 'cockpit' || stage === 'glazed' || stage === 'wheeled' || stage === 'dyno';
  const hasGlass = stage === 'glazed' || stage === 'wheeled' || stage === 'dyno';
  const hasWheels = stage === 'wheeled' || stage === 'dyno';
  const hasLights = stage === 'dyno';

  rig.skidGroup.visible = opts.onSkid;
  rig.bodyPivot.position.y = opts.onSkid ? 0.11 : 0.0;

  rig.floorpanGroup.visible = !isPainted;
  rig.biwSteelGroup.visible = hasBiw;
  rig.paintedShellGroup.visible = isPainted;
  rig.batteryGroup.visible = hasBattery;
  rig.cockpitGroup.visible = hasCockpit;
  rig.glassGroup.visible = hasGlass;
  rig.wheelsGroup.visible = hasWheels;
  rig.lightsGroup.visible = hasLights;
  rig.beamGroup.visible = opts.beamsActive;
}

export function updateSerpentineCarMicroStates(
  rig: EvolvableCarRig,
  p: number,
  dynoActive: boolean,
  simClock: number,
  reducedMotion: boolean
): void {
  // Open hood & doors smoothly during Aisle 2 Battery Marriage & Cockpit Trim (p in [0.585, 0.742])
  let openAmt = 0;
  if (!reducedMotion && p >= 0.585 && p <= 0.742) {
    const rampIn = Math.min(1, (p - 0.585) / 0.025);
    const rampOut = Math.min(1, (0.742 - p) / 0.025);
    openAmt = Math.min(rampIn, rampOut);
  }
  rig.hoodPivot.rotation.z = openAmt * 0.54;
  rig.doorLPivot.rotation.y = -openAmt * 0.58;
  rig.doorRPivot.rotation.y = openAmt * 0.58;

  // EOL Dyno brake-check pulse & double-blink hazard flashers
  if (dynoActive && !reducedMotion) {
    const cycle = (simClock * 2.2) % 3.0;
    rig.dynoBrakeGroup.visible = cycle < 1.35;
    rig.dynoHazardGroup.visible = Math.sin(simClock * 9.5) > 0.1;
  } else {
    rig.dynoBrakeGroup.visible = false;
    rig.dynoHazardGroup.visible = false;
  }
}
