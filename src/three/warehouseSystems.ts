import * as THREE from 'three';
import { ASRS_PD_ROLLER_TOP_Y } from './asrsController';
import { RoundedBoxGeometry, batchStaticGroup, createGroovedRollerGeometry } from './cadPrimitives';
import { IndustrialHallMaterials } from './factoryMaterials';
import {
  SimReadyConveyorMaterials,
  buildSimReadyConveyorSegment,
} from './simreadyConveyor';

export interface WarehouseAnimHandles {
  amrGroup: THREE.Group;
  amrPallet: THREE.Group;
  amrLidarGlow: THREE.Mesh;
  amr2Group: THREE.Group;
  amr2ChargeGlowMat: THREE.MeshBasicMaterial;
  amr2BatteryBars: THREE.MeshStandardMaterial[];
  rfidTuggerStrobeMat: THREE.MeshStandardMaterial;
  rfidAmrStrobeMat: THREE.MeshStandardMaterial;
  wrapperTurntable: THREE.Group;
  wrapperCarriage: THREE.Mesh;
  destackerLift: THREE.Group;
  strappingHead: THREE.Mesh;
  chuteTotes: THREE.Mesh[];
  chuteCurve: THREE.CatmullRomCurve3;
  tuggerUnits: THREE.Group[];
  infeedSpurPallet: THREE.Group;
  outfeedSpurPallet: THREE.Group;
  spurRollers: THREE.Mesh[];
  dockLockGreenMat: THREE.MeshStandardMaterial;
  dockLockRedMat: THREE.MeshStandardMaterial;
}

interface Waypoint {
  x: number;
  z: number;
}

const AMR_LOOP: Waypoint[] = [
  { x: 12.2, z: -6.85 },  // 0: ASRS Outfeed Spur Transfer
  { x: 12.2, z: -5.75 },  // 1: North Parts Delivery Boulevard (East)
  { x: -6.8, z: -5.75 },  // 2: Stamping & BIW Kitting Drop
  { x: -6.8, z: -7.35 },  // 3: North Return Turn
  { x: 6.8, z: -7.35 },   // 4: ASRS Front Aisle Return
  { x: 14.0, z: -6.75 },  // 5: East Bay Approach
  { x: 14.0, z: -11.8 },  // 6: Loading Dock Bay Pickup
  { x: 14.8, z: -11.8 },  // 7: Dock Staging Loop
  { x: 14.8, z: -6.85 },  // 8: Return to ASRS Outfeed
];

const AMR_SEGMENTS: Array<{
  a: Waypoint;
  b: Waypoint;
  len: number;
  cumStart: number;
  cumEnd: number;
}> = [];

let totalLoopLen = 0;
for (let i = 0; i < AMR_LOOP.length; i++) {
  const a = AMR_LOOP[i];
  const b = AMR_LOOP[(i + 1) % AMR_LOOP.length];
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  AMR_SEGMENTS.push({
    a,
    b,
    len,
    cumStart: totalLoopLen,
    cumEnd: totalLoopLen + len,
  });
  totalLoopLen += len;
}

const TUGGER_LOOP: Waypoint[] = [
  { x: 18.6, z: -9.2 },
  { x: 18.6, z: 16.5 },
  { x: 20.8, z: 16.5 },
  { x: 20.8, z: -9.2 },
];

const TUGGER_SEGMENTS: Array<{
  a: Waypoint;
  b: Waypoint;
  len: number;
  cumStart: number;
  cumEnd: number;
}> = [];

let totalTuggerLen = 0;
for (let i = 0; i < TUGGER_LOOP.length; i++) {
  const a = TUGGER_LOOP[i];
  const b = TUGGER_LOOP[(i + 1) % TUGGER_LOOP.length];
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  TUGGER_SEGMENTS.push({
    a,
    b,
    len,
    cumStart: totalTuggerLen,
    cumEnd: totalTuggerLen + len,
  });
  totalTuggerLen += len;
}

const _tugPos = new THREE.Vector3();

function buildCompactEuroPallet(
  matWood: THREE.Material,
  matBox: THREE.Material,
  matAccent: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): THREE.Group {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.16, 0.11, 0.96, 2, 0.01)),
    matWood
  );
  base.position.y = 0.055;

  const boxGeo = track(new RoundedBoxGeometry(0.48, 0.34, 0.4, 2, 0.015));
  for (const bx of [-0.26, 0.26]) {
    for (const bz of [-0.22, 0.22]) {
      const b = new THREE.Mesh(boxGeo, matBox);
      b.position.set(bx, 0.28, bz);
      grp.add(b);
    }
  }
  const strap = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.04, 0.035, 0.86, 2, 0.008)),
    matAccent
  );
  strap.position.y = 0.46;
  grp.add(base, strap);
  batchStaticGroup(grp, track);
  return grp;
}

/**
 * Builds connected warehouse logistics infrastructure:
 * 1. ASRS Infeed Stretch-Wrapper & Barcode Scanner Spur (`X = -13.6 .. -9.2, Z = -8.25`)
 * 2. ASRS Outfeed Accumulation Spur + Barcode Arch + Pneumatic Diverter (`X = +9.2 .. +12.4, Z = -8.25`)
 * 3. Open Loading Dock Bay (`X = 16.8, Z = -15.2`) with Semi-Trailer, Hydraulic Dock Leveler & Staged Freight
 * 4. Autonomous Floor AMR Loop with Guide Stripes & Safety LiDAR Scanner Cone
 */
export function buildWarehouseSystems(
  root: THREE.Group,
  hallMats: IndustrialHallMaterials,
  convMats: SimReadyConveyorMaterials,
  matDarkFrame: THREE.Material,
  matCastIron: THREE.Material,
  matBrushedSteel: THREE.Material,
  matSafetyYellow: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): WarehouseAnimHandles {
  const wh = new THREE.Group();
  const spurRollers: THREE.Mesh[] = [];
  const rollerGeo = track(createGroovedRollerGeometry(0.052, 1.38));

  const matTrailerWall = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbe2ea,
      roughness: 0.42,
      metalness: 0.28,
      clearcoat: 0.25,
    })
  );
  const matTrailerDeck = track(
    new THREE.MeshStandardMaterial({
      color: 0x6b5338,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const matKltBlue = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      roughness: 0.38,
      metalness: 0.14,
      clearcoat: 0.28,
    })
  );
  const matAmrOrange = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xea580c,
      roughness: 0.32,
      metalness: 0.18,
      clearcoat: 0.55,
    })
  );
  const matLaserCyan = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const matScanBeam = track(
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const matFilmWrap = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.36,
    })
  );

  // =========================================================
  // 1. ASRS INFEED EXTENSION SPUR + STRETCH WRAPPER + BARCODE ARCH (Z = -8.25)
  // =========================================================
  buildSimReadyConveyorSegment(wh, convMats, track, -13.6, -9.35, -8.25, 0.92, 1.56, {
    withLegs: true,
    withElectrical: true,
    withUprightGuides: false,
  });
  for (let rx = -13.3; rx <= -9.5; rx += 0.24) {
    const r = new THREE.Mesh(rollerGeo, convMats.brushedSteel);
    r.rotation.y = Math.PI / 2;
    r.position.set(rx, 0.92, -8.25);
    wh.add(r);
    spurRollers.push(r);
  }

  // Automated Turntable Pallet Stretch-Wrapper at X = -13.1, Z = -8.25
  const wrapperTurntable = new THREE.Group();
  wrapperTurntable.position.set(-13.0, 0.96, -8.25);
  const wrapRing = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.76, 0.78, 0.04, 24)),
    matCastIron
  );
  wrapperTurntable.add(wrapRing);
  wh.add(wrapperTurntable);

  const wrapperMast = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.24, 2.55, 0.26, 2, 0.02)),
    matSafetyYellow
  );
  wrapperMast.position.set(-13.0, 1.275, -9.22);
  wrapperMast.castShadow = true;
  const wrapperArm = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.2, 0.14, 0.55, 2, 0.015)),
    matCastIron
  );
  wrapperArm.position.set(-13.0, 2.48, -8.98);
  const wrapperCarriage = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.18, 0.52, 0.22, 2, 0.02)),
    matDarkFrame
  );
  wrapperCarriage.position.set(-13.0, 1.45, -9.05);
  const filmRoll = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.065, 0.44, 14)),
    matFilmWrap
  );
  filmRoll.position.set(0.12, 0, 0.04);
  wrapperCarriage.add(filmRoll);
  wh.add(wrapperMast, wrapperArm, wrapperCarriage);

  // Overhead Barcode / RFID Scanner Gantry at X = -10.8, Z = -8.25 & X = +10.5, Z = -8.25
  const buildScannerGantry = (gx: number) => {
    const gGrp = new THREE.Group();
    gGrp.position.set(gx, 0, -8.25);
    const postGeo = track(new RoundedBoxGeometry(0.08, 2.25, 0.08, 2, 0.01));
    for (const pz of [-0.88, 0.88]) {
      const post = new THREE.Mesh(postGeo, matDarkFrame);
      post.position.set(0, 1.125, pz);
      gGrp.add(post);
    }
    const header = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.16, 0.14, 1.86, 2, 0.02)),
      matCastIron
    );
    header.position.set(0, 2.26, 0);
    const scannerHead = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.18, 0.1, 0.26, 2, 0.015)),
      matSafetyYellow
    );
    scannerHead.position.set(0, 2.15, 0);
    const scanFan = new THREE.Mesh(track(new THREE.PlaneGeometry(0.04, 1.05)), matScanBeam);
    scanFan.position.set(0, 1.62, 0);
    scanFan.rotation.y = Math.PI / 2;
    gGrp.add(header, scannerHead, scanFan);
    wh.add(gGrp);
  };
  buildScannerGantry(-10.8);
  buildScannerGantry(10.5);

  // Empty-Pallet Magazine & Destacker at X = -14.25, Z = -8.25
  const destackGrp = new THREE.Group();
  destackGrp.position.set(-14.25, 0, -8.25);
  const dPostGeo = track(new RoundedBoxGeometry(0.1, 2.65, 0.1, 2, 0.01));
  for (const [dx, dz] of [
    [-0.65, -0.58],
    [0.65, -0.58],
    [-0.65, 0.58],
    [0.65, 0.58],
  ] as Array<[number, number]>) {
    const p = new THREE.Mesh(dPostGeo, matSafetyYellow);
    p.position.set(dx, 1.325, dz);
    p.castShadow = true;
    destackGrp.add(p);
  }
  const destackerLift = new THREE.Group();
  for (let s = 0; s < 4; s++) {
    const pal = new THREE.Mesh(
      track(new RoundedBoxGeometry(1.14, 0.12, 0.94, 2, 0.01)),
      hallMats.woodPalletMat
    );
    pal.position.y = 1.05 + s * 0.16;
    destackerLift.add(pal);
  }
  destackGrp.add(destackerLift);
  wh.add(destackGrp);

  // Automated Pallet Strapping Arch at X = -11.8, Z = -8.25
  const strapArchGrp = new THREE.Group();
  strapArchGrp.position.set(-11.8, 0, -8.25);
  const sPostGeo = track(new RoundedBoxGeometry(0.11, 2.35, 0.14, 2, 0.015));
  for (const sz of [-0.88, 0.88]) {
    const p = new THREE.Mesh(sPostGeo, hallMats.stillageBlueMat);
    p.position.set(0, 1.175, sz);
    strapArchGrp.add(p);
  }
  const sTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.28, 0.16, 1.9, 2, 0.02)),
    matDarkFrame
  );
  sTop.position.set(0, 2.38, 0);
  const strappingHead = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.22, 0.18, 0.85, 2, 0.015)),
    matSafetyYellow
  );
  strappingHead.position.set(0, 2.05, 0);
  strapArchGrp.add(sTop, strappingHead);
  wh.add(strapArchGrp);

  // Spiral Gravity Tote Chute beside North Mezzanine (X = -15.6, Z = -9.8, Y = 3.18 -> 0.45)
  const chuteCenter = new THREE.Vector3(-15.6, 0, -9.8);
  const chutePts: THREE.Vector3[] = [];
  const turns = 1.65;
  const chuteSteps = 32;
  for (let i = 0; i <= chuteSteps; i++) {
    const f = i / chuteSteps;
    const ang = f * Math.PI * 2 * turns;
    chutePts.push(
      new THREE.Vector3(
        chuteCenter.x + Math.cos(ang) * 0.62,
        THREE.MathUtils.lerp(3.15, 0.45, f),
        chuteCenter.z + Math.sin(ang) * 0.62
      )
    );
  }
  const chuteCurve = new THREE.CatmullRomCurve3(chutePts);
  const chuteTrack = new THREE.Mesh(
    track(new THREE.TubeGeometry(chuteCurve, 48, 0.14, 10, false)),
    convMats.blueSlottedPost
  );
  const chutePole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.14, 3.25, 14)),
    matCastIron
  );
  chutePole.position.set(chuteCenter.x, 1.625, chuteCenter.z);
  wh.add(chuteTrack, chutePole);

  const chuteTotes: THREE.Mesh[] = [];
  const toteGeo = track(new RoundedBoxGeometry(0.32, 0.2, 0.24, 2, 0.015));
  for (let i = 0; i < 3; i++) {
    const tote = new THREE.Mesh(toteGeo, matKltBlue);
    wh.add(tote);
    chuteTotes.push(tote);
  }

  // =========================================================
  // 2. ASRS OUTFEED EXTENSION SPUR + DIVERTER + AMR BUFFER (Z = -8.25)
  // =========================================================
  buildSimReadyConveyorSegment(wh, convMats, track, 9.35, 12.45, -8.25, 0.92, 1.56, {
    withLegs: true,
    withElectrical: true,
    withUprightGuides: false,
  });
  for (let rx = 9.5; rx <= 12.25; rx += 0.24) {
    const r = new THREE.Mesh(rollerGeo, convMats.brushedSteel);
    r.rotation.y = Math.PI / 2;
    r.position.set(rx, 0.92, -8.25);
    wh.add(r);
    spurRollers.push(r);
  }
  const endStopBar = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.1, 0.22, 1.54, 2, 0.015)),
    matSafetyYellow
  );
  endStopBar.position.set(12.44, 1.04, -8.25);
  const diverterCylinder = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.45, 0.16, 0.18, 2, 0.02)),
    matCastIron
  );
  diverterCylinder.position.set(11.4, 1.05, -9.12);
  wh.add(endStopBar, diverterCylinder);

  const infeedSpurPallet = buildCompactEuroPallet(
    hallMats.woodPalletMat,
    matKltBlue,
    matSafetyYellow,
    track
  );
  infeedSpurPallet.position.set(-12.6, ASRS_PD_ROLLER_TOP_Y, -8.25);
  wh.add(infeedSpurPallet);

  const outfeedSpurPallet = buildCompactEuroPallet(
    hallMats.woodPalletMat,
    matKltBlue,
    matSafetyYellow,
    track
  );
  outfeedSpurPallet.position.set(10.0, ASRS_PD_ROLLER_TOP_Y, -8.25);
  wh.add(outfeedSpurPallet);

  // =========================================================
  // 3. OPEN LOADING DOCK BAY (X = 16.8, Z = -15.2) + DOCKED SEMI-TRAILER
  // =========================================================
  const dockGrp = new THREE.Group();
  dockGrp.position.set(16.8, 0, -15.35);

  // Dock seal cushions & rubber bumper blocks
  const bumperGeo = track(new RoundedBoxGeometry(0.32, 0.45, 0.24, 2, 0.03));
  for (const bx of [-1.45, 1.45]) {
    const b = new THREE.Mesh(bumperGeo, matDarkFrame);
    b.position.set(bx, 0.28, 0.25);
    dockGrp.add(b);
  }
  const sealGeo = track(new RoundedBoxGeometry(0.24, 3.9, 0.26, 2, 0.03));
  for (const sx of [-1.96, 1.96]) {
    const seal = new THREE.Mesh(sealGeo, matDarkFrame);
    seal.position.set(sx, 1.98, 0.08);
    dockGrp.add(seal);
  }

  // Hydraulic Steel Dock Leveler Plate bridging concrete slab into trailer bed
  const levelerPlate = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.15, 0.045, 1.75, 2, 0.01)),
    matBrushedSteel
  );
  levelerPlate.position.set(0, 0.06, 0.65);
  levelerPlate.rotation.x = -0.04;
  dockGrp.add(levelerPlate);

  const levelerTrimGeo = track(new RoundedBoxGeometry(0.08, 0.06, 1.75, 2, 0.005));
  for (const tx of [-1.1, 1.1]) {
    const trim = new THREE.Mesh(levelerTrimGeo, matSafetyYellow);
    trim.position.set(tx, 0.065, 0.65);
    dockGrp.add(trim);
  }

  // Backed-In Semi-Trailer Box Interior & Exterior Shell (extending north -Z outside bay)
  const trailerDeck = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.54, 0.14, 6.8, 2, 0.01)),
    matTrailerDeck
  );
  trailerDeck.position.set(0, 0.08, -3.55);
  trailerDeck.receiveShadow = true;

  const trailerRoof = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.6, 0.1, 6.85, 2, 0.015)),
    matTrailerWall
  );
  trailerRoof.position.set(0, 3.05, -3.55);

  const trailerSideGeo = track(new RoundedBoxGeometry(0.08, 2.95, 6.85, 2, 0.01));
  for (const tx of [-1.27, 1.27]) {
    const side = new THREE.Mesh(trailerSideGeo, matTrailerWall);
    side.position.set(tx, 1.56, -3.55);
    dockGrp.add(side);
  }
  const trailerFront = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.58, 2.95, 0.1, 2, 0.01)),
    matTrailerWall
  );
  trailerFront.position.set(0, 1.56, -6.95);
  dockGrp.add(trailerDeck, trailerRoof, trailerFront);

  // Exterior Asphalt Shipping Yard Apron & Semi-Truck Tractor Cab + Wheel Chocks + Dock-Lock Signals
  const yardApron = new THREE.Mesh(
    track(new THREE.PlaneGeometry(18, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.9, metalness: 0.04 }))
  );
  yardApron.rotation.x = -Math.PI / 2;
  yardApron.position.set(0, -0.02, -9.2);
  yardApron.receiveShadow = true;
  dockGrp.add(yardApron);

  const cabGrp = new THREE.Group();
  cabGrp.position.set(0, 0, -7.2);
  const cabChassis = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.2, 0.36, 3.6, 2, 0.03)),
    matDarkFrame
  );
  cabChassis.position.set(0, 0.45, -1.65);
  const cabBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.46, 2.35, 2.2, 4, 0.08)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, roughness: 0.28, metalness: 0.45, clearcoat: 0.7 }))
  );
  cabBody.position.set(0, 1.8, -1.85);
  cabBody.castShadow = true;
  const cabHood = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.38, 1.05, 1.25, 3, 0.08)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, roughness: 0.28, metalness: 0.45, clearcoat: 0.7 }))
  );
  cabHood.position.set(0, 1.18, -3.5);
  const cabWindshield = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.24, 0.75, 0.12, 2, 0.02)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x0b121c, roughness: 0.08, clearcoat: 1.0 }))
  );
  cabWindshield.position.set(0, 2.15, -2.95);
  cabWindshield.rotation.x = -0.14;
  const exhaustGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 2.4, 12));
  for (const ex of [-1.26, 1.26]) {
    const stack = new THREE.Mesh(exhaustGeo, matBrushedSteel);
    stack.position.set(ex, 1.95, -0.9);
    cabGrp.add(stack);
  }
  const truckWheelGeo = track(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 20));
  truckWheelGeo.rotateZ(Math.PI / 2);
  const chockGeo = track(new RoundedBoxGeometry(0.24, 0.18, 0.28, 2, 0.02));
  for (const wz of [-0.55, -3.45]) {
    for (const wx of [-1.12, 1.12]) {
      const tw = new THREE.Mesh(truckWheelGeo, matDarkFrame);
      tw.position.set(wx, 0.46, wz);
      cabGrp.add(tw);
      if (wz === -0.55) {
        const chock = new THREE.Mesh(chockGeo, matSafetyYellow);
        chock.position.set(wx, 0.09, wz + 0.48);
        cabGrp.add(chock);
      }
    }
  }
  cabGrp.add(cabChassis, cabBody, cabHood, cabWindshield);
  dockGrp.add(cabGrp);

  // Red / Green Dock-Lock Safety Interlock Signal on Bay Frame + Interior Strobe
  const lockBox = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.16, 0.42, 0.14, 2, 0.015)),
    matCastIron
  );
  lockBox.position.set(2.2, 2.4, 0.26);
  const dockLockGreenMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.0 })
  );
  const lockGreen = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.055, 12, 10)),
    dockLockGreenMat
  );
  lockGreen.position.set(2.2, 2.5, 0.34);
  const dockLockRedMat = track(
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xef4444, emissiveIntensity: 0.15 })
  );
  const lockRed = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.055, 12, 10)),
    dockLockRedMat
  );
  lockRed.position.set(2.2, 2.3, 0.34);
  dockGrp.add(lockBox, lockGreen, lockRed);

  // Outbound Euro-Pallets loaded inside the semi-trailer + 2 staged inside bay
  for (const [px, pz] of [
    [-0.58, -1.85],
    [0.58, -1.85],
    [-0.58, -3.25],
    [0.58, -3.25],
    [-0.58, -4.65],
    [0.58, -4.65],
  ] as Array<[number, number]>) {
    const tp = buildCompactEuroPallet(
      hallMats.woodPalletMat,
      matKltBlue,
      matSafetyYellow,
      track
    );
    tp.position.set(px, 0.15, pz);
    dockGrp.add(tp);
  }

  for (const [sx, sz] of [
    [-1.2, 2.25],
    [1.15, 2.45],
  ] as Array<[number, number]>) {
    const sp = buildCompactEuroPallet(
      hallMats.woodPalletMat,
      matKltBlue,
      matSafetyYellow,
      track
    );
    sp.position.set(sx, 0, sz);
    dockGrp.add(sp);
  }

  // Yellow Hand Pallet Jack parked beside Dock Staging
  const pjGrp = new THREE.Group();
  pjGrp.position.set(-1.2, 0, 3.5);
  pjGrp.rotation.y = 0.25;
  const pjForkGeo = track(new RoundedBoxGeometry(0.14, 0.055, 1.12, 2, 0.01));
  for (const fx of [-0.22, 0.22]) {
    const f = new THREE.Mesh(pjForkGeo, matSafetyYellow);
    f.position.set(fx, 0.05, -0.35);
    pjGrp.add(f);
  }
  const pjHead = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.42, 0.42, 0.22, 2, 0.02)),
    matSafetyYellow
  );
  pjHead.position.set(0, 0.24, 0.24);
  const pjHandle = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.022, 0.022, 0.92, 10)),
    matDarkFrame
  );
  pjHandle.position.set(0, 0.72, 0.34);
  pjHandle.rotation.x = 0.26;
  pjGrp.add(pjHead, pjHandle);
  dockGrp.add(pjGrp);

  wh.add(dockGrp);

  // =========================================================
  // 4. FLOOR AMR GUIDE STRIPES + AUTONOMOUS MOBILE ROBOT (AMR-01)
  // =========================================================
  const amrStripeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  for (let i = 0; i < AMR_SEGMENTS.length; i++) {
    const seg = AMR_SEGMENTS[i];
    const line = new THREE.Mesh(
      track(new THREE.PlaneGeometry(seg.len, 0.08)),
      amrStripeMat
    );
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = Math.atan2(seg.b.z - seg.a.z, seg.b.x - seg.a.x);
    line.position.set((seg.a.x + seg.b.x) * 0.5, 0.016, (seg.a.z + seg.b.z) * 0.5);
    wh.add(line);
  }

  // Detailed Low-Profile Industrial AMR Unit
  const amrGroup = new THREE.Group();
  amrGroup.position.set(AMR_LOOP[0].x, 0, AMR_LOOP[0].z);

  const amrShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.75, 1.4)),
    hallMats.contactShadowMat
  );
  amrShadow.rotation.x = -Math.PI / 2;
  amrShadow.position.y = 0.018;

  const amrBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.36, 0.28, 0.96, 4, 0.05)),
    matDarkFrame
  );
  amrBody.position.y = 0.19;
  amrBody.castShadow = true;

  const amrBumper = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.42, 0.09, 1.02, 3, 0.025)),
    matAmrOrange
  );
  amrBumper.position.y = 0.14;

  const amrDeck = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.24, 0.05, 0.88, 2, 0.012)),
    matCastIron
  );
  amrDeck.position.y = 0.355;

  const lidarPuck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.06, 0.075, 16)),
    matSafetyYellow
  );
  lidarPuck.position.set(0.64, 0.24, 0.38);

  const amrLidarGlow = new THREE.Mesh(
    track(new THREE.CircleGeometry(1.45, 24, -Math.PI / 3, (2 * Math.PI) / 3)),
    matLaserCyan
  );
  amrLidarGlow.rotation.x = -Math.PI / 2;
  amrLidarGlow.position.set(0.68, 0.022, 0);

  const amrPallet = buildCompactEuroPallet(
    hallMats.woodPalletMat,
    matKltBlue,
    matSafetyYellow,
    track
  );
  amrPallet.position.y = 0.38;

  amrGroup.add(amrShadow, amrBody, amrBumper, amrDeck, lidarPuck, amrLidarGlow, amrPallet);
  wh.add(amrGroup);

  // Standby AMR-02 & Inductive Wireless Charging Pad (East Bay X = 15.8, Z = -8.25)
  const chargePadGrp = new THREE.Group();
  chargePadGrp.position.set(15.8, 0, -8.25);
  const amr2ChargeGlowMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    })
  );
  const chargePlate = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.75, 0.03, 1.35, 2, 0.01)),
    matCastIron
  );
  chargePlate.position.y = 0.015;
  const chargeGlowRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.55, 0.72, 28)),
    amr2ChargeGlowMat
  );
  chargeGlowRing.rotation.x = -Math.PI / 2;
  chargeGlowRing.position.y = 0.035;
  const chargeCoilInner = new THREE.Mesh(
    track(new THREE.RingGeometry(0.28, 0.36, 22)),
    amr2ChargeGlowMat
  );
  chargeCoilInner.rotation.x = -Math.PI / 2;
  chargeCoilInner.position.y = 0.036;
  const chargeStanchion = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.32, 1.35, 0.28, 2, 0.02)),
    matDarkFrame
  );
  chargeStanchion.position.set(1.12, 0.675, 0);
  const chargeWallbox = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.24, 0.52, 0.36, 2, 0.015)),
    hallMats.stillageBlueMat
  );
  chargeWallbox.position.set(0.96, 1.02, 0);
  const chargeLedBar = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.08, 0.45, 0.14, 2, 0.01)),
    amr2ChargeGlowMat
  );
  chargeLedBar.position.set(0.84, 1.02, 0);
  const chargeBeacon = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 10)),
    amr2ChargeGlowMat
  );
  chargeBeacon.position.set(1.12, 1.41, 0);
  chargePadGrp.add(
    chargePlate,
    chargeGlowRing,
    chargeCoilInner,
    chargeStanchion,
    chargeWallbox,
    chargeLedBar,
    chargeBeacon
  );

  const amr2Group = new THREE.Group();
  amr2Group.position.set(15.8, 0, -8.25);
  const amr2Body = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.36, 0.28, 0.96, 4, 0.05)),
    matDarkFrame
  );
  amr2Body.position.y = 0.19;
  amr2Body.castShadow = true;
  const amr2Bumper = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.42, 0.09, 1.02, 3, 0.025)),
    matAmrOrange
  );
  amr2Bumper.position.y = 0.14;
  const amr2TopPlate = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.06, 0.04, 0.72, 2, 0.01)),
    matBrushedSteel
  );
  amr2TopPlate.position.y = 0.35;
  const amr2BatteryBars: THREE.MeshStandardMaterial[] = [];
  const barGeo = track(new RoundedBoxGeometry(0.16, 0.035, 0.04, 1, 0.005));
  for (let b = 0; b < 4; b++) {
    const bMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      })
    );
    amr2BatteryBars.push(bMat);
    const bar = new THREE.Mesh(barGeo, bMat);
    bar.position.set(-0.3 + b * 0.2, 0.24, 0.49);
    amr2Group.add(bar);
  }
  amr2Group.add(amr2Body, amr2Bumper, amr2TopPlate);
  wh.add(chargePadGrp, amr2Group);

  // =========================================================
  // 4B. UHF RFID LOGISTICS VERIFICATION GATE PORTALS (TUGGER & AMR)
  // =========================================================
  const rfidTuggerStrobeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    })
  );
  const rfidAmrStrobeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    })
  );
  const buildRfidPortal = (
    px: number,
    pz: number,
    ry: number,
    spanW: number,
    clearH: number,
    strobeMat: THREE.MeshStandardMaterial
  ) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, 0, pz);
    pGrp.rotation.y = ry;
    const postGeo = track(new RoundedBoxGeometry(0.11, clearH, 0.11, 2, 0.015));
    const antGeo = track(new RoundedBoxGeometry(0.06, 0.44, 0.34, 2, 0.015));
    for (const sx of [-spanW * 0.5, spanW * 0.5]) {
      const post = new THREE.Mesh(postGeo, matSafetyYellow);
      post.position.set(sx, clearH * 0.5, 0);
      const ant = new THREE.Mesh(antGeo, matDarkFrame);
      ant.position.set(sx - Math.sign(sx) * 0.07, clearH * 0.62, 0);
      pGrp.add(post, ant);
    }
    const header = new THREE.Mesh(
      track(new RoundedBoxGeometry(spanW + 0.18, 0.16, 0.2, 2, 0.015)),
      matDarkFrame
    );
    header.position.set(0, clearH + 0.04, 0);
    const readerTop = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.46, 0.08, 0.26, 2, 0.01)),
      hallMats.stillageBlueMat
    );
    readerTop.position.set(0, clearH - 0.06, 0);
    const strobe = new THREE.Mesh(
      track(new RoundedBoxGeometry(spanW * 0.55, 0.055, 0.24, 2, 0.01)),
      strobeMat
    );
    strobe.position.set(0, clearH + 0.14, 0);
    pGrp.add(header, readerTop, strobe);
    wh.add(pGrp);
  };
  buildRfidPortal(18.6, -2.0, 0, 2.05, 2.45, rfidTuggerStrobeMat);
  buildRfidPortal(4.0, -5.75, Math.PI / 2, 1.65, 2.05, rfidAmrStrobeMat);

  // =========================================================
  // 5. ELECTRIC TUGGER TRAIN WITH 3 KITTING CARTS (East Logistics Loop)
  // =========================================================
  const tuggerUnits: THREE.Group[] = [];
  // Tractor (index 0)
  const tractor = new THREE.Group();
  const trChassis = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.75, 0.48, 0.96, 3, 0.04)),
    matSafetyYellow
  );
  trChassis.position.y = 0.36;
  trChassis.castShadow = true;
  const trCab = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.92, 1.15, 0.88, 3, 0.04)),
    matDarkFrame
  );
  trCab.position.set(0.15, 1.08, 0);
  const trBeacon = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10)),
    track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.5 }))
  );
  trBeacon.position.set(0.15, 1.72, 0);
  tractor.add(trChassis, trCab, trBeacon);
  wh.add(tractor);
  tuggerUnits.push(tractor);

  // 3 Chained Kitting Carts (indices 1..3)
  const cartFrameGeo = track(new RoundedBoxGeometry(1.38, 0.16, 0.92, 2, 0.02));
  const cartToteGeo = track(new RoundedBoxGeometry(0.52, 0.36, 0.76, 2, 0.02));
  const cartWheelGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14));
  cartWheelGeo.rotateX(Math.PI / 2);
  for (let c = 0; c < 3; c++) {
    const cart = new THREE.Group();
    const frame = new THREE.Mesh(cartFrameGeo, matCastIron);
    frame.position.y = 0.24;
    frame.castShadow = true;
    const binA = new THREE.Mesh(cartToteGeo, matKltBlue);
    binA.position.set(-0.32, 0.5, 0);
    const binB = new THREE.Mesh(cartToteGeo, hallMats.stillageBlueMat);
    binB.position.set(0.32, 0.5, 0);
    for (const [wx, wz] of [
      [-0.48, -0.4],
      [0.48, -0.4],
      [-0.48, 0.4],
      [0.48, 0.4],
    ] as Array<[number, number]>) {
      const w = new THREE.Mesh(cartWheelGeo, matDarkFrame);
      w.position.set(wx, 0.14, wz);
      cart.add(w);
    }
    cart.add(frame, binA, binB);
    wh.add(cart);
    tuggerUnits.push(cart);
  }

  const dynamicExclude = new Set<THREE.Object3D>([
    amrGroup,
    amr2Group,
    wrapperTurntable,
    wrapperCarriage,
    destackerLift,
    strappingHead,
    infeedSpurPallet,
    outfeedSpurPallet,
    ...spurRollers,
    ...chuteTotes,
    ...tuggerUnits,
  ]);
  batchStaticGroup(wh, track, dynamicExclude);

  root.add(wh);

  return {
    amrGroup,
    amrPallet,
    amrLidarGlow,
    amr2Group,
    amr2ChargeGlowMat,
    amr2BatteryBars,
    rfidTuggerStrobeMat,
    rfidAmrStrobeMat,
    wrapperTurntable,
    wrapperCarriage,
    destackerLift,
    strappingHead,
    chuteTotes,
    chuteCurve,
    tuggerUnits,
    infeedSpurPallet,
    outfeedSpurPallet,
    spurRollers,
    dockLockGreenMat,
    dockLockRedMat,
  };
}

/**
 * Zero-GC per-frame update for AMR loop, stretch-wrapper, and spur rollers.
 */
export function updateWarehouseSystems(
  handles: WarehouseAnimHandles,
  simClock: number,
  motorRunning: boolean,
  dt: number,
  amrClockOverride?: number,
  tuggerClockOverride?: number,
  amrYielding = false
): void {
  // 1. Rotate spur conveyor rollers & stretch-wrapper
  if (motorRunning) {
    const spinDelta = dt * 4.2;
    for (let i = 0; i < handles.spurRollers.length; i++) {
      handles.spurRollers[i].rotation.z -= spinDelta;
    }
    handles.wrapperTurntable.rotation.y += dt * 1.4;
    handles.wrapperCarriage.position.y = 1.48 + Math.sin(simClock * 1.6) * 0.28;
  }

  // 2. Inbound & Outbound Conveyor Spur Pallets (continuous smooth flow into PD-IN / out of PD-OUT)
  const inCycle = (simClock * 0.16) % 1;
  handles.infeedSpurPallet.position.x = THREE.MathUtils.lerp(-13.1, -9.55, inCycle);
  const inScale = inCycle < 0.08 ? inCycle / 0.08 : inCycle > 0.92 ? (1 - inCycle) / 0.08 : 1;
  handles.infeedSpurPallet.scale.setScalar(Math.max(0.01, inScale));
  handles.infeedSpurPallet.visible = inScale > 0.02;

  const outCycle = (simClock * 0.14 + 0.35) % 1;
  handles.outfeedSpurPallet.position.x = THREE.MathUtils.lerp(9.55, 12.05, outCycle);
  const outScale =
    outCycle < 0.08 ? outCycle / 0.08 : outCycle > 0.9 ? (1 - outCycle) / 0.1 : 1;
  handles.outfeedSpurPallet.scale.setScalar(Math.max(0.01, outScale));
  handles.outfeedSpurPallet.visible = outScale > 0.02;

  // 3. Autonomous AMR Loop along Floor Guide Path
  const speed = 2.4; // m/s smooth industrial AMR cruise speed
  const amrClock = amrClockOverride ?? simClock;
  const dist = (amrClock * speed) % totalLoopLen;

  let activeSeg = AMR_SEGMENTS[0];
  for (let i = 0; i < AMR_SEGMENTS.length; i++) {
    if (dist <= AMR_SEGMENTS[i].cumEnd) {
      activeSeg = AMR_SEGMENTS[i];
      break;
    }
  }
  const localT = THREE.MathUtils.clamp(
    (dist - activeSeg.cumStart) / Math.max(0.001, activeSeg.len),
    0,
    1
  );
  handles.amrGroup.position.x = THREE.MathUtils.lerp(activeSeg.a.x, activeSeg.b.x, localT);
  handles.amrGroup.position.z = THREE.MathUtils.lerp(activeSeg.a.z, activeSeg.b.z, localT);

  const targetYaw = -Math.atan2(activeSeg.b.z - activeSeg.a.z, activeSeg.b.x - activeSeg.a.x);
  // Smooth shortest-angle yaw interpolation
  let diff = targetYaw - handles.amrGroup.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  handles.amrGroup.rotation.y += diff * Math.min(1, dt * 8.5);

  // Carry pallet from ASRS Outfeed (segment 0..2) until West Staging Drop-off (segment 3)
  const loopFrac = dist / totalLoopLen;
  handles.amrPallet.visible = loopFrac < 0.46 || loopFrac > 0.94;
  const lidarMat = handles.amrLidarGlow.material as THREE.MeshBasicMaterial;
  if (amrYielding) {
    lidarMat.color.setHex(0xf59e0b);
    lidarMat.opacity = 0.28 + 0.25 * Math.max(0, Math.sin(simClock * 12.0));
  } else {
    lidarMat.color.setHex(0x38bdf8);
    lidarMat.opacity = 0.16 + Math.sin(simClock * 6.0) * 0.06;
  }

  // 4. Standby AMR-02 Inductive Charging Pulse + Progressive Battery Bars
  handles.amr2ChargeGlowMat.opacity = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(simClock * 3.8));
  const chargePhase = Math.floor((simClock * 2.2) % 5);
  for (let b = 0; b < handles.amr2BatteryBars.length; b++) {
    handles.amr2BatteryBars[b].emissiveIntensity = b < chargePhase ? 2.1 : 0.2;
  }
  const amrNearRfid =
    Math.abs(handles.amrGroup.position.x - 4.0) < 1.35 &&
    Math.abs(handles.amrGroup.position.z + 5.75) < 0.8;
  handles.rfidAmrStrobeMat.emissiveIntensity = amrNearRfid
    ? 2.4 + Math.sin(simClock * 18.0) * 0.8
    : 0.25;

  // 5. Empty-Pallet Destacker & Automated Strapping Arch Motions
  const inSub = (simClock * 0.16) % 1;
  handles.destackerLift.position.y = -Math.sin(Math.min(1, inSub * 2.2) * Math.PI) * 0.22;
  handles.strappingHead.position.y =
    inSub > 0.28 && inSub < 0.56
      ? 2.05 - Math.sin(((inSub - 0.28) / 0.28) * Math.PI) * 0.58
      : 2.05;

  // 6. Spiral Gravity Tote Chute Descending KLT Bins
  for (let i = 0; i < handles.chuteTotes.length; i++) {
    const t = (simClock * 0.12 + i / handles.chuteTotes.length) % 1;
    handles.chuteCurve.getPointAt(t, _tugPos);
    handles.chuteTotes[i].position.copy(_tugPos);
    handles.chuteTotes[i].position.y += 0.12;
  }

  // 7. Electric Tugger Train + 3 Chained Kitting Carts Along East Logistics Loop
  const tugClock = tuggerClockOverride ?? simClock;
  const tugDist = (tugClock * 1.9) % totalTuggerLen;
  let tuggerThroughRfid = false;
  for (let u = 0; u < handles.tuggerUnits.length; u++) {
    const unitDist = (tugDist - u * 1.95 + totalTuggerLen) % totalTuggerLen;
    let seg = TUGGER_SEGMENTS[0];
    for (let s = 0; s < TUGGER_SEGMENTS.length; s++) {
      if (unitDist <= TUGGER_SEGMENTS[s].cumEnd) {
        seg = TUGGER_SEGMENTS[s];
        break;
      }
    }
    const lt = THREE.MathUtils.clamp(
      (unitDist - seg.cumStart) / Math.max(0.001, seg.len),
      0,
      1
    );
    const unit = handles.tuggerUnits[u];
    unit.position.x = THREE.MathUtils.lerp(seg.a.x, seg.b.x, lt);
    unit.position.z = THREE.MathUtils.lerp(seg.a.z, seg.b.z, lt);
    if (Math.abs(unit.position.x - 18.6) < 0.7 && Math.abs(unit.position.z + 2.0) < 1.2) {
      tuggerThroughRfid = true;
    }
    const tyaw = -Math.atan2(seg.b.z - seg.a.z, seg.b.x - seg.a.x);
    let tdiff = tyaw - unit.rotation.y;
    while (tdiff > Math.PI) tdiff -= Math.PI * 2;
    while (tdiff < -Math.PI) tdiff += Math.PI * 2;
    unit.rotation.y += tdiff * Math.min(1, dt * 8.0);
  }
  handles.rfidTuggerStrobeMat.emissiveIntensity = tuggerThroughRfid
    ? 2.4 + Math.sin(simClock * 18.0) * 0.8
    : 0.25;

  // 8. Loading Dock Safety Interlock Strobe
  handles.dockLockGreenMat.emissiveIntensity = 1.65 + 0.55 * Math.sin(simClock * 3.4);
  handles.dockLockRedMat.emissiveIntensity = 0.12;
}
