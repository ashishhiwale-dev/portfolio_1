import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MachineCategory } from '../types/industrial';
import {
  RoundedBoxGeometry,
  createFinnedMotorGroup,
  createGroovedRollerGeometry,
  createIBeamGeometry,
  createMicroGrainBumpMap,
} from './cadPrimitives';
import {
  HallDynamicHandles,
  buildFactoryHallEnvironment,
} from './factoryEnvironment';
import { createIndustrialHallMaterials } from './factoryMaterials';
import {
  PlantDetailsHandles,
  buildPlantEnvironmentDetails,
} from './plantDetails';
import {
  SERPENTINE_Y_LOW,
  SerpentinePlantHandles,
  buildSerpentinePlant,
} from './serpentinePlant';
import { buildSimReadyAsrsSystem } from './simreadyAsrs';
import { createAutomotiveVehicleMaterials } from './simreadyCar';
import { createSimReadyConveyorMaterials } from './simreadyConveyor';
import {
  WarehouseAnimHandles,
  buildWarehouseSystems,
} from './warehouseSystems';

export interface FactoryRigHandles {
  root: THREE.Group;
  hitProxies: THREE.Mesh[];
  machineGroups: Map<string, THREE.Group>;
  highlightRings: Map<string, THREE.Mesh>;
  rollersInstanced: THREE.InstancedMesh;
  rollerSpinTex: THREE.CanvasTexture;
  rollerTransforms: Array<{ pos: THREE.Vector3; rotY: number }>;
  asrsCraneGroup: THREE.Group;
  asrsHoistGroup: THREE.Group;
  asrsShuttleGroup: THREE.Group;
  asrsLaserBeam: THREE.Group;
  asrsSlotMeshes: THREE.Group[];
  asrsInfeedPallet: THREE.Group;
  asrsOutfeedPallet: THREE.Group;
  asrsCarryPallet: THREE.Group;
  pdInScanFan: THREE.Mesh;
  pdOutScanFan: THREE.Mesh;
  craneBridgeGroup: THREE.Group;
  craneTrolleyGroup: THREE.Group;
  craneLoadPivot: THREE.Group;
  craneFestoonLoops: THREE.Group[];
  networkOverlayGroup: THREE.Group;
  netProfinetTex: THREE.CanvasTexture;
  netProfisafeTex: THREE.CanvasTexture;
  hallDynamic: HallDynamicHandles;
  warehouse: WarehouseAnimHandles;
  serpentinePlant: SerpentinePlantHandles;
  plantDetails: PlantDetailsHandles;
  safetyCurtainMats: THREE.MeshBasicMaterial[];
  stackLightGreen: THREE.MeshStandardMaterial;
  stackLightAmber: THREE.MeshStandardMaterial;
  stackLightRed: THREE.MeshStandardMaterial;
  disposables: Array<{ dispose: () => void }>;
}

function createBrushedMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#a4aebc';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const v = 148 + Math.floor((Math.random() - 0.5) * 28);
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Procedural circumferential brushed-steel + axial flute stripe texture for conveyor rollers.
 * Scrolling `tex.offset.x` visibly rotates all rollers around their shaft at zero JS matrix CPU cost.
 */
function createRollerSpinTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b4becb';
  ctx.fillRect(0, 0, w, h);

  // Subtle brushed metal bands around circumference (X = U around LatheGeometry)
  for (let y = 0; y < h; y++) {
    const v = 166 + Math.floor((Math.random() - 0.5) * 24);
    ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    ctx.fillRect(0, y, w, 1);
  }

  // 6 longitudinal machined flutes/seams so rotation is immediately readable
  const stripes = 6;
  for (let i = 0; i < stripes; i++) {
    const sx = Math.round((i / stripes) * w);
    ctx.fillStyle = 'rgba(28, 36, 48, 0.34)';
    ctx.fillRect(sx, 0, 5, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(sx + 5, 0, 3, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHazardStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d99b08';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#15181e';
  for (let i = -256; i < 512; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 24, 0);
    ctx.lineTo(i + 24 + 256, 256);
    ctx.lineTo(i + 256, 256);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHmiScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1118';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#182230';
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = '#76b900';
  ctx.fillRect(0, 40, 512, 3);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('SIMATIC HMI · SERPENTINE LINE 01', 18, 27);

  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 5;
  ctx.strokeRect(32, 95, 130, 52);
  ctx.strokeStyle = '#76b900';
  ctx.strokeRect(182, 95, 95, 52);
  ctx.strokeRect(298, 95, 95, 52);
  ctx.strokeStyle = '#eab308';
  ctx.strokeRect(412, 95, 70, 70);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px monospace';
  ctx.fillText('A1 BIW/PAINT', 38, 126);
  ctx.fillText('SL-201 +1.9', 188, 126);
  ctx.fillText('A2 TRIM', 316, 126);
  ctx.fillText('A3 EOL', 420, 134);

  ctx.fillStyle = '#141b26';
  ctx.fillRect(32, 195, 450, 92);
  ctx.fillStyle = '#8ed600';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('PROFINET IO: OK  |  STO: HEALTHY  |  AUTO', 50, 232);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '14px monospace';
  ctx.fillText('STAMP -> BIW -> PAINT -> EMS -> EOL DYNO', 50, 264);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCadReticleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = 128;
  const cy = 128;

  // Crisp outer segmented reticle ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) {
    const start = i * (Math.PI / 2) + 0.16;
    const end = (i + 1) * (Math.PI / 2) - 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, start, end);
    ctx.stroke();
  }

  // Inner subtle dashed calibration ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 12]);
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4 radial CAD tick notches
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
    ctx.lineTo(cx + Math.cos(a) * 124, cy + Math.sin(a) * 124);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPacketPulseTexture(
  colorHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 32);

  // Faint continuous bus backbone + bright traveling telemetry packet
  ctx.fillStyle = colorHex;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(0, 6, 128, 20);

  const grad = ctx.createLinearGradient(16, 0, 88, 0);
  grad.addColorStop(0.0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.35, colorHex);
  grad.addColorStop(0.75, '#ffffff');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 1.0;
  ctx.fillStyle = grad;
  ctx.fillRect(16, 2, 72, 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(14, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildIndustrialFactory(maxAnisotropy: number): FactoryRigHandles {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const hitProxies: THREE.Mesh[] = [];
  const machineGroups = new Map<string, THREE.Group>();
  const highlightRings = new Map<string, THREE.Mesh>();

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Textures & Calibrated PBR Materials
  const brushedTex = track(createBrushedMetalTexture(maxAnisotropy));
  const rollerSpinTex = track(createRollerSpinTexture(maxAnisotropy));
  const hazardTex = track(createHazardStripeTexture(maxAnisotropy));
  const hmiTex = track(createHmiScreenTexture(maxAnisotropy));
  const reticleTex = track(createCadReticleTexture(maxAnisotropy));
  const microBump = track(createMicroGrainBumpMap(maxAnisotropy));

  const matDarkFrame = track(
    new THREE.MeshStandardMaterial({
      color: 0x222833,
      bumpMap: microBump,
      bumpScale: 0.008,
      roughness: 0.46,
      metalness: 0.62,
    })
  );
  const matBrushedSteel = track(
    new THREE.MeshPhysicalMaterial({
      map: brushedTex,
      color: 0xc2ccd8,
      roughness: 0.21,
      metalness: 0.92,
      anisotropy: 0.78,
    })
  );
  const matRollerSteel = track(
    new THREE.MeshPhysicalMaterial({
      map: rollerSpinTex,
      color: 0xc8d2de,
      roughness: 0.22,
      metalness: 0.9,
      anisotropy: 0.7,
    })
  );
  const matChrome = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6ecf4,
      roughness: 0.1,
      metalness: 0.96,
    })
  );
  const matCabinetSteel = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x576372,
      bumpMap: microBump,
      bumpScale: 0.005,
      roughness: 0.38,
      metalness: 0.62,
      clearcoat: 0.2,
      clearcoatRoughness: 0.35,
    })
  );
  const matSafetyYellow = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd49b1a,
      bumpMap: microBump,
      bumpScale: 0.005,
      roughness: 0.36,
      metalness: 0.22,
      clearcoat: 0.28,
      clearcoatRoughness: 0.26,
    })
  );
  const matHazard = track(
    new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.48,
      metalness: 0.14,
    })
  );
  const matRobotBody = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xc95b12,
      bumpMap: microBump,
      bumpScale: 0.004,
      roughness: 0.26,
      metalness: 0.26,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
    })
  );
  const matCastIron = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a1e26,
      bumpMap: microBump,
      bumpScale: 0.014,
      roughness: 0.58,
      metalness: 0.56,
    })
  );
  const matRubber = track(
    new THREE.MeshStandardMaterial({
      color: 0x101216,
      roughness: 0.88,
      metalness: 0.05,
    })
  );
  const matMotorBlue = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x334458,
      bumpMap: microBump,
      bumpScale: 0.006,
      roughness: 0.36,
      metalness: 0.68,
      clearcoat: 0.22,
    })
  );
  const matChassis = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd8e0ea,
      roughness: 0.16,
      metalness: 0.88,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    })
  );
  const matLedStrip = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.52,
      roughness: 0.35,
    })
  );
  const matHmiScreen = track(
    new THREE.MeshBasicMaterial({
      map: hmiTex,
    })
  );
  const matBrass = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a448,
      roughness: 0.25,
      metalness: 0.88,
    })
  );

  // Stack Light Materials
  const stackLightGreen = track(
    new THREE.MeshStandardMaterial({
      color: 0x166534,
      emissive: 0x76b900,
      emissiveIntensity: 0.2,
      roughness: 0.18,
    })
  );
  const stackLightAmber = track(
    new THREE.MeshStandardMaterial({
      color: 0x92400e,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.18,
    })
  );
  const stackLightRed = track(
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xef4444,
      emissiveIntensity: 0.1,
      roughness: 0.18,
    })
  );

  // SimReady Conveyor Materials + Car Materials
  const convMats = createSimReadyConveyorMaterials(
    maxAnisotropy,
    matBrushedSteel,
    matSafetyYellow,
    matDarkFrame,
    track
  );
  const carMatsSilver = createAutomotiveVehicleMaterials(
    maxAnisotropy,
    0xd3dce8,
    matChrome,
    matSafetyYellow,
    track
  );
  const carMatsCobalt = createAutomotiveVehicleMaterials(
    maxAnisotropy,
    0x274c77,
    matChrome,
    matSafetyYellow,
    track
  );

  const registerInteractable = (
    machineId: string,
    category: MachineCategory,
    group: THREE.Group,
    boxSize: [number, number, number],
    boxCenter: [number, number, number],
    ringRadius: number
  ) => {
    machineGroups.set(machineId, group);
    root.add(group);

    const proxyGeo = track(new THREE.BoxGeometry(boxSize[0], boxSize[1], boxSize[2]));
    const proxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.set(boxCenter[0], boxCenter[1], boxCenter[2]);
    proxy.userData = { machineId, category };
    hitProxies.push(proxy);
    root.add(proxy);

    const ringGeo = track(new THREE.PlaneGeometry(ringRadius * 2.15, ringRadius * 2.15));
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        map: reticleTex,
        color: 0xa3e635,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(boxCenter[0], 0.028, boxCenter[2]);
    highlightRings.set(machineId, ring);
    root.add(ring);
  };

  // =========================================================
  // 0. PHOTOREALISTIC ARCHITECTURAL HALL, MEP INFRASTRUCTURE & EPOXY FLOOR
  // =========================================================
  const hallMats = createIndustrialHallMaterials(maxAnisotropy, matHazard, track);
  const hallDynamic = buildFactoryHallEnvironment(
    root,
    maxAnisotropy,
    hallMats,
    matDarkFrame,
    matCastIron,
    matBrushedSteel,
    matSafetyYellow,
    matCabinetSteel,
    matLedStrip,
    stackLightRed,
    track
  );

  // Zone Hit Proxies for Direct 3D Click-to-Zoom Navigation + Equipment SFC Linking
  const addZoneHitProxy = (
    presetId: string,
    size: [number, number, number],
    center: [number, number, number],
    equipSfcId?: string,
    hoverLabel?: string
  ) => {
    const proxy = new THREE.Mesh(
      track(new THREE.BoxGeometry(size[0], size[1], size[2])),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    proxy.position.set(center[0], center[1], center[2]);
    proxy.userData = { presetId, equipSfcId, hoverLabel };
    hitProxies.push(proxy);
    root.add(proxy);
  };
  addZoneHitProxy('stamping', [7.6, 4.6, 4.2], [-17.2, 2.3, -3.8], 'conveyor', '01 Stamping Press P-100');
  addZoneHitProxy('biw-weld', [14.5, 4.6, 4.6], [-5.2, 2.3, -3.8], 'conveyor', '02 BIW Robots & CMM');
  addZoneHitProxy('paint-cure', [13.5, 3.6, 4.0], [9.0, 1.8, -3.8], 'conveyor', '03 E-Coat, Paint & IR');
  addZoneHitProxy('marriage', [3.2, 3.8, 3.2], [15.0, 1.9, -3.8], 'turntable', 'Turn 1A Turntable TT-1A');
  addZoneHitProxy('marriage', [3.2, 4.4, 4.4], [15.0, 2.2, 0.2], 'lift', 'Scissor Lift SL-201');
  addZoneHitProxy('marriage', [3.2, 3.8, 3.2], [15.0, 1.9, 4.2], 'turntable', 'Turn 1B Turntable TT-1B');
  addZoneHitProxy('marriage', [6.2, 4.6, 4.0], [9.8, 2.3, 4.2], 'ems', '04 EMS Underbody Carrier');
  addZoneHitProxy('marriage', [4.2, 3.6, 4.0], [5.2, 1.8, 4.2], 'agv', 'EV Battery Marriage AGV');
  addZoneHitProxy('trim-wheels', [13.2, 3.4, 4.4], [-5.2, 1.7, 4.2], 'conveyor', '05 Cockpit, Glazing & Wheels');
  addZoneHitProxy('trim-wheels', [3.4, 3.4, 4.2], [-15.0, 1.7, 4.2], 'popup', 'Turn 2 Pop-Up PU-301');
  addZoneHitProxy('trim-wheels', [3.4, 3.4, 3.6], [-15.0, 1.7, 12.2], 'turntable', 'Turn 2B Turntable TT-2B');
  addZoneHitProxy('eol-out', [28.0, 3.4, 4.2], [2.5, 1.7, 12.2], 'conveyor', '06 Fluid, Water Test & EOL Dyno');
  addZoneHitProxy('asrs', [4.2, 3.4, 4.2], [-19.1, 4.2, -10.9], 'asrs', 'Mezzanine WinCC SCADA Room');

  // Zone CAD Selection Reticles keyed by camera preset ID
  const addZoneReticle = (presetId: string, cx: number, cz: number, radius: number) => {
    const rGeo = track(new THREE.PlaneGeometry(radius * 2.15, radius * 2.15));
    rGeo.rotateX(-Math.PI / 2);
    const rMat = track(
      new THREE.MeshBasicMaterial({
        map: reticleTex,
        color: 0xa3e635,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const rMesh = new THREE.Mesh(rGeo, rMat);
    rMesh.position.set(cx, 0.03, cz);
    highlightRings.set(presetId, rMesh);
    root.add(rMesh);
  };
  addZoneReticle('asrs', 0, -10.1, 3.8);
  addZoneReticle('loading-dock', 16.4, -13.0, 3.1);
  addZoneReticle('stamping', -16.8, -3.8, 3.1);
  addZoneReticle('biw-weld', -4.4, -3.8, 3.8);
  addZoneReticle('paint-cure', 8.2, -3.8, 3.5);
  addZoneReticle('turn-1', 15.0, 0.2, 2.8);
  addZoneReticle('marriage', 7.8, 4.2, 3.4);
  addZoneReticle('trim-wheels', -6.8, 4.2, 3.6);
  addZoneReticle('turn-2', -15.0, 8.2, 2.8);
  addZoneReticle('eol-out', 3.8, 12.2, 3.8);
  addZoneReticle('shipping-ev', 16.5, 13.6, 3.2);
  addZoneReticle('scada-room', -18.8, -10.9, 2.6);
  addZoneReticle('utilities-south', -12.2, 18.6, 3.4);

  const dummy = new THREE.Object3D();

  // Overhead Yellow Bridge Crane (Runway Rails anchored to wall columns + End-Trucks + Hook Block)
  const craneRailGeo = track(createIBeamGeometry(44.2, 0.34, 0.22));
  craneRailGeo.rotateY(Math.PI / 2);
  const craneRailBack = new THREE.Mesh(craneRailGeo, matDarkFrame);
  craneRailBack.position.set(0, 8.6, -13.9);
  const craneRailFront = new THREE.Mesh(craneRailGeo, matDarkFrame);
  craneRailFront.position.set(0, 8.6, 12.9);
  root.add(craneRailBack, craneRailFront);

  // Wall Runway Corbel Columns & Gussets supporting Front & Back Crane Rails
  const runwayColGeo = track(createIBeamGeometry(8.5, 0.36, 0.24));
  runwayColGeo.rotateX(Math.PI / 2);
  const corbelGeo = track(new RoundedBoxGeometry(0.28, 0.36, 1.15, 2, 0.02));
  for (const wx of [-21.9, 21.9]) {
    const rCol = new THREE.Mesh(runwayColGeo, matCastIron);
    rCol.position.set(wx, 4.25, 12.9);
    root.add(rCol);
  }
  for (let cx = -21.6; cx <= 21.6; cx += 7.2) {
    const backCorbel = new THREE.Mesh(corbelGeo, matDarkFrame);
    backCorbel.position.set(cx, 8.28, -14.25);
    root.add(backCorbel);
  }

  const craneBridgeGroup = new THREE.Group();
  craneBridgeGroup.position.set(-2.5, 8.85, 0);
  const bridgeGirderGeo = track(createIBeamGeometry(27.2, 0.62, 0.28));
  const girderL = new THREE.Mesh(bridgeGirderGeo, matSafetyYellow);
  girderL.position.set(-0.55, 0, -0.5);
  const girderR = new THREE.Mesh(bridgeGirderGeo, matSafetyYellow);
  girderR.position.set(0.55, 0, -0.5);
  const endTruckGeo = track(new RoundedBoxGeometry(2.15, 0.32, 0.42, 3, 0.03));
  for (const ez of [-13.9, 12.9]) {
    const truck = new THREE.Mesh(endTruckGeo, matCastIron);
    truck.position.set(0, -0.1, ez);
    craneBridgeGroup.add(truck);
  }

  const craneTrolleyGroup = new THREE.Group();
  craneTrolleyGroup.position.set(0, 0, 2.8);

  const trolley = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.42, 0.44, 1.32, 4, 0.06)),
    matCastIron
  );
  trolley.position.set(0, 0.26, 0);
  const hoistDrum = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 20)),
    matBrushedSteel
  );
  hoistDrum.rotation.z = Math.PI / 2;
  hoistDrum.position.set(0, 0.02, 0);
  // Spring-Damped Suspended Load Pivot mounted at trolley hoist drum
  const craneLoadPivot = new THREE.Group();
  craneLoadPivot.position.set(0, 0, 0);

  const hookWire = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.015, 0.015, 1.32, 8)),
    matBrushedSteel
  );
  hookWire.position.set(0, -0.66, 0);
  const hookBlock = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.28, 0.3, 0.16, 2, 0.025)),
    matHazard
  );
  hookBlock.position.set(0, -1.34, 0);

  // Suspended Spreader Beam & Automotive Body Sub-Frame Cradle (y = 8.85 - 1.75 = 7.10m clear of floor/ASRS)
  const spreaderBeam = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.1, 0.14, 0.24, 2, 0.02)),
    matSafetyYellow
  );
  spreaderBeam.position.set(0, -1.56, 0);
  const slingGeo = track(new THREE.CylinderGeometry(0.014, 0.014, 0.45, 6));
  for (const sx of [-0.9, 0.9]) {
    const sling = new THREE.Mesh(slingGeo, matBrushedSteel);
    sling.position.set(sx, -1.8, 0);
    craneLoadPivot.add(sling);
  }
  const carriedSubframe = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.2, 0.26, 1.05, 3, 0.04)),
    matChassis
  );
  carriedSubframe.position.set(0, -2.05, 0);
  carriedSubframe.castShadow = true;

  craneLoadPivot.add(
    hookWire,
    hookBlock,
    spreaderBeam,
    carriedSubframe
  );
  craneTrolleyGroup.add(
    trolley,
    hoistDrum,
    craneLoadPivot
  );

  // Overhead Festoon C-Track Rail + 5 Moving Power Cable Loops along Bridge Girder
  const festoonTrack = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.08, 0.08, 26.8, 2, 0.01)),
    matBrushedSteel
  );
  festoonTrack.position.set(0.84, 0.24, -0.5);
  craneBridgeGroup.add(festoonTrack);

  const craneFestoonLoops: THREE.Group[] = [];
  const festoonCarGeo = track(new RoundedBoxGeometry(0.11, 0.1, 0.16, 2, 0.01));
  const festoonCablePts = [
    new THREE.Vector3(0, 0, -0.75),
    new THREE.Vector3(0, -0.46, -0.36),
    new THREE.Vector3(0, -0.66, 0),
    new THREE.Vector3(0, -0.46, 0.36),
    new THREE.Vector3(0, 0, 0.75),
  ];
  const festoonCableGeo = track(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(festoonCablePts), 16, 0.024, 6, false)
  );
  for (let f = 0; f < 5; f++) {
    const fLoop = new THREE.Group();
    fLoop.position.set(0.84, 0.18, -11.5 + f * 2.8);
    const carMesh = new THREE.Mesh(festoonCarGeo, matSafetyYellow);
    const cableMesh = new THREE.Mesh(festoonCableGeo, matDarkFrame);
    fLoop.add(carMesh, cableMesh);
    craneBridgeGroup.add(fLoop);
    craneFestoonLoops.push(fLoop);
  }

  craneBridgeGroup.add(girderL, girderR, craneTrolleyGroup);
  root.add(craneBridgeGroup);

  // =========================================================
  // 0B. SIMREADY HIGH-BAY ASRS RACKING & STACKER CRANE (asrs-sr-01)
  // =========================================================
  const asrsHandles = buildSimReadyAsrsSystem(
    maxAnisotropy,
    convMats,
    matMotorBlue,
    matCastIron,
    matChrome,
    matChassis,
    stackLightGreen,
    stackLightAmber,
    track
  );
  registerInteractable(
    'asrs-sr-01',
    MachineCategory.AsrsSystems,
    asrsHandles.group,
    [22.4, 6.9, 5.6],
    [0, 3.45, -10.1],
    3.8
  );

  // =========================================================
  // 0C. CONNECTED WAREHOUSE SPURS, OPEN DOCK TRAILER, AMR LOOP & TUGGER TRAIN
  // =========================================================
  const warehouse = buildWarehouseSystems(
    root,
    hallMats,
    convMats,
    matDarkFrame,
    matCastIron,
    matBrushedSteel,
    matSafetyYellow,
    track
  );

  // =========================================================
  // 0D. UNIFIED SERPENTINE CAR FLOW (3 MAIN AISLES + 2 CORNER TURNS)
  // =========================================================
  const serpentinePlant = buildSerpentinePlant(
    maxAnisotropy,
    convMats,
    hallMats,
    carMatsSilver,
    carMatsCobalt,
    matDarkFrame,
    matCastIron,
    matBrushedSteel,
    matChrome,
    matSafetyYellow,
    matMotorBlue,
    matRobotBody,
    matHazard,
    matBrass,
    matRubber,
    track
  );
  root.add(serpentinePlant.group);

  // =========================================================
  // 0E. LINE-SIDE KANBAN, JIB CRANES, SAFETY, UTILITIES & QA YARD
  // =========================================================
  const plantDetails = buildPlantEnvironmentDetails(
    root,
    maxAnisotropy,
    hallMats,
    carMatsSilver,
    carMatsCobalt,
    matDarkFrame,
    matCastIron,
    matBrushedSteel,
    matSafetyYellow,
    matMotorBlue,
    matCabinetSteel,
    stackLightGreen,
    stackLightRed,
    track
  );

  // Instanced Turned Grooved Lathe Rollers spanning all connected Serpentine tracks
  const rollerTransforms = serpentinePlant.rollerTransforms;
  const rollerGeo = track(createGroovedRollerGeometry(0.055, 1.46));
  const rollersInstanced = new THREE.InstancedMesh(
    rollerGeo,
    matRollerSteel,
    Math.max(1, rollerTransforms.length)
  );
  rollersInstanced.castShadow = false;
  rollersInstanced.receiveShadow = true;
  rollerTransforms.forEach((rt, idx) => {
    dummy.position.copy(rt.pos);
    dummy.rotation.set(0, rt.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rollersInstanced.setMatrixAt(idx, dummy.matrix);
  });
  rollersInstanced.instanceMatrix.needsUpdate = true;
  rollersInstanced.computeBoundingSphere();
  root.add(rollersInstanced);

  // =========================================================
  // 1. MOTORS & RITTAL-STYLE VFD CONTROL CABINET (drv-vfd-01)
  //    Located in the Central Maintenance Corridor (X = -4.5, Z = +0.2) beside Commissioning Desk
  // =========================================================
  const driveGroup = new THREE.Group();
  const cabPos = new THREE.Vector3(-4.5, 0, 0.2);

  const cabPlinth = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.94, 0.16, 0.78, 3, 0.025)),
    matCastIron
  );
  cabPlinth.position.set(cabPos.x, 0.08, cabPos.z);
  driveGroup.add(cabPlinth);

  const cabBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.88, 2.08, 0.7, 4, 0.045)),
    matCabinetSteel
  );
  cabBody.position.set(cabPos.x, 1.18, cabPos.z);
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  driveGroup.add(cabBody);

  const doorSeam = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.02, 1.92, 0.02)),
    matCastIron
  );
  doorSeam.position.set(cabPos.x, 1.18, cabPos.z + 0.35);
  driveGroup.add(doorSeam);

  for (const hx of [-0.08, 0.08]) {
    const latch = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.035, 0.16, 0.03, 2, 0.008)),
      matCastIron
    );
    latch.position.set(cabPos.x + hx, 1.15, cabPos.z + 0.36);
    driveGroup.add(latch);
  }

  const cooler = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.24, 0.78, 0.5, 3, 0.035)),
    matDarkFrame
  );
  cooler.position.set(cabPos.x - 1.04, 1.35, cabPos.z);
  driveGroup.add(cooler);

  const hmiBezel = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.64, 0.44, 0.05, 3, 0.015)),
    matCastIron
  );
  hmiBezel.position.set(cabPos.x - 0.44, 1.52, cabPos.z + 0.35);
  const hmiScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.54, 0.34)),
    matHmiScreen
  );
  hmiScreen.position.set(cabPos.x - 0.44, 1.52, cabPos.z + 0.378);
  driveGroup.add(hmiBezel, hmiScreen);

  const discSwitch = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.12, 0.12, 0.05, 2, 0.015)),
    matSafetyYellow
  );
  discSwitch.position.set(cabPos.x + 0.56, 1.35, cabPos.z + 0.355);
  driveGroup.add(discSwitch);

  const stackPole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.022, 0.026, 0.28, 12)),
    matBrushedSteel
  );
  stackPole.position.set(cabPos.x + 0.65, 2.35, cabPos.z);
  driveGroup.add(stackPole);

  const lampGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.11, 18));
  const lampRed = new THREE.Mesh(lampGeo, stackLightRed);
  lampRed.position.set(cabPos.x + 0.65, 2.72, cabPos.z);
  const lampAmber = new THREE.Mesh(lampGeo, stackLightAmber);
  lampAmber.position.set(cabPos.x + 0.65, 2.6, cabPos.z);
  const lampGreen = new THREE.Mesh(lampGeo, stackLightGreen);
  lampGreen.position.set(cabPos.x + 0.65, 2.48, cabPos.z);
  const lampDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.06, 16, 10)),
    stackLightRed
  );
  lampDome.position.set(cabPos.x + 0.65, 2.775, cabPos.z);
  driveGroup.add(lampRed, lampAmber, lampGreen, lampDome);

  // Finned Induction Motor + Helical Gearbox mounted to Aisle 1 Conveyor Channel
  const motorUnit = createFinnedMotorGroup(matMotorBlue, matCastIron, matChrome, track);
  motorUnit.position.set(-3.4, SERPENTINE_Y_LOW - 0.2, -4.96);
  const gearbox = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.28, 0.28, 0.28, 3, 0.035)),
    matCastIron
  );
  gearbox.position.set(-3.4, SERPENTINE_Y_LOW - 0.2, -4.66);
  driveGroup.add(motorUnit, gearbox);

  registerInteractable(
    'drv-vfd-01',
    MachineCategory.MotorsAndDrives,
    driveGroup,
    [2.2, 2.7, 1.5],
    [-4.5, 1.3, 0.2],
    1.6
  );

  // =========================================================
  // 2. TOGGLEABLE PROFINET (CYAN) / PROFISAFE (YELLOW) NETWORK X-RAY OVERLAY
  // =========================================================
  const networkOverlayGroup = new THREE.Group();
  networkOverlayGroup.visible = false;

  const netProfinetTex = track(createPacketPulseTexture('#38bdf8', maxAnisotropy));
  const netProfisafeTex = track(createPacketPulseTexture('#facc15', maxAnisotropy));

  const buildMergedBusMesh = (
    paths: Array<Array<[number, number, number]>>,
    radius: number,
    tex: THREE.CanvasTexture,
    tint: number
  ) => {
    const parts: THREE.BufferGeometry[] = [];
    for (const pts of paths) {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const raw = new THREE.TubeGeometry(curve, 24, radius, 6, false);
      const nonIdx = raw.index ? raw.toNonIndexed() : raw.clone();
      raw.dispose();
      parts.push(nonIdx);
    }
    const merged = track(mergeGeometries(parts, false));
    parts.forEach((p) => p.dispose());
    const mat = track(
      new THREE.MeshBasicMaterial({
        map: tex,
        color: tint,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return mesh;
  };

  const profinetMesh = buildMergedBusMesh(
    [
      [[-19.1, 3.6, -10.9], [-19.1, 7.4, -14.2], [-4.5, 7.4, -14.2], [-4.5, 2.2, 0.2]],
      [[-4.5, 0.16, 0.2], [-4.5, 0.14, -1.5], [-8.4, 0.14, -1.5], [-8.4, 1.0, -2.55]],
      [[-4.5, 0.14, -1.5], [13.5, 0.14, -1.5], [13.5, 0.14, 0.2], [13.3, 1.0, 0.2]],
      [[-4.5, 0.16, 0.2], [-4.5, 0.14, 2.9], [-13.3, 0.14, 4.95], [-13.3, 1.0, 4.95]],
      [[-18.4, 3.6, -10.9], [-11.5, 4.5, -10.35], [0.0, 4.5, -10.35]],
      [[-4.5, 0.16, 0.2], [2.8, 0.14, 9.6], [2.8, 1.0, 12.2]],
    ],
    0.052,
    netProfinetTex,
    0x7dd3fc
  );

  const profisafeMesh = buildMergedBusMesh(
    [
      [[-4.5, 1.8, 0.2], [-8.4, 2.0, -1.6], [-12.2, 2.1, -3.8]],
      [[-4.5, 1.8, 0.2], [12.6, 2.1, -3.8], [15.0, 2.0, 0.2]],
      [[-4.5, 1.8, 0.2], [-12.8, 1.8, 4.2], [9.5, 2.1, 12.2]],
    ],
    0.044,
    netProfisafeTex,
    0xfde047
  );

  const nodeGeo = track(new THREE.SphereGeometry(0.16, 12, 10));
  const nodeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const netNodes: Array<[number, number, number]> = [
    [-19.1, 3.6, -10.9],
    [-4.5, 1.9, 0.2],
    [-8.4, 1.0, -2.55],
    [13.3, 1.0, 0.2],
    [-13.3, 1.0, 4.95],
    [0.0, 4.5, -10.35],
    [2.8, 1.0, 12.2],
  ];
  const nodeInst = new THREE.InstancedMesh(nodeGeo, nodeMat, netNodes.length);
  netNodes.forEach(([nx, ny, nz], idx) => {
    dummy.position.set(nx, ny, nz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    nodeInst.setMatrixAt(idx, dummy.matrix);
  });
  nodeInst.instanceMatrix.needsUpdate = true;
  networkOverlayGroup.add(profinetMesh, profisafeMesh, nodeInst);
  root.add(networkOverlayGroup);

  return {
    root,
    hitProxies,
    machineGroups,
    highlightRings,
    rollersInstanced,
    rollerSpinTex,
    rollerTransforms,
    asrsCraneGroup: asrsHandles.asrsCraneGroup,
    asrsHoistGroup: asrsHandles.asrsHoistGroup,
    asrsShuttleGroup: asrsHandles.asrsShuttleGroup,
    asrsLaserBeam: asrsHandles.asrsLaserBeam,
    asrsSlotMeshes: asrsHandles.slotMeshes,
    asrsInfeedPallet: asrsHandles.infeedPallet,
    asrsOutfeedPallet: asrsHandles.outfeedPallet,
    asrsCarryPallet: asrsHandles.carriableLoad,
    pdInScanFan: asrsHandles.pdInScanFan,
    pdOutScanFan: asrsHandles.pdOutScanFan,
    craneBridgeGroup,
    craneTrolleyGroup,
    craneLoadPivot,
    craneFestoonLoops,
    networkOverlayGroup,
    netProfinetTex,
    netProfisafeTex,
    hallDynamic,
    warehouse,
    serpentinePlant,
    plantDetails,
    safetyCurtainMats: serpentinePlant.safetyCurtainMats,
    stackLightGreen,
    stackLightAmber,
    stackLightRed,
    disposables,
  };
}
