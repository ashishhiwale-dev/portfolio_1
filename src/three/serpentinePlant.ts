import * as THREE from 'three';
import {
  RoundedBoxGeometry,
  batchStaticGroup,
  createFinnedMotorGroup,
  createGroovedRollerGeometry,
  createIBeamGeometry,
  createTaperedCastLinkGeometry,
  createTurnedPedestalGeometry,
} from './cadPrimitives';
import { createPressureDialGauge } from './factoryEnvironment';
import { IndustrialHallMaterials } from './factoryMaterials';
import {
  AutomotiveVehicleMaterials,
  EvolvableCarRig,
  VehicleBuildStage,
  buildEvolvableSerpentineCar,
  setEvolvableCarStage,
  updateSerpentineCarMicroStates,
} from './simreadyCar';
import {
  SimReadyConveyorMaterials,
  buildSimReadyConveyorSegment,
} from './simreadyConveyor';

export const SERPENTINE_Y_LOW = 0.92;
export const SERPENTINE_Y_EMS = 1.92;
export const SERPENTINE_SCISSOR_SPAN = 1.95;

export const AISLE_1_Z = -3.8;
export const AISLE_2_Z = 4.2;
export const AISLE_3_Z = 12.2;
export const TURN_EAST_X = 15.0;
export const TURN_WEST_X = -15.0;
export const SERPENTINE_CAR_COUNT = 8;

export interface SerpentineCarPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  stage: VehicleBuildStage;
  onSkid: boolean;
  beamsActive: boolean;
  wheelSpinRate: number;
}

export interface SerpentinePlantHandles {
  group: THREE.Group;
  cars: EvolvableCarRig[];
  carPoses: SerpentineCarPose[];
  rollerTransforms: Array<{ pos: THREE.Vector3; rotY: number }>;
  // Stamping
  pressRam: THREE.Group;
  coilStrip: THREE.Mesh;
  scrapOffcuts: THREE.Mesh[];
  // BIW Framing & Welding
  biwClampL: THREE.Mesh;
  biwClampR: THREE.Mesh;
  biwRobotA: { j1: THREE.Group; j2: THREE.Group; flash: THREE.Mesh };
  biwRobotB: { j1: THREE.Group; j2: THREE.Group; flash: THREE.Mesh };
  invRobotL: { j1: THREE.Group; j2: THREE.Group; flash: THREE.Mesh };
  invRobotR: { j1: THREE.Group; j2: THREE.Group; flash: THREE.Mesh };
  weldFlashMat: THREE.MeshBasicMaterial;
  fumeWisps: THREE.Mesh[];
  // Laser VIN & 3D CMM
  laserSweepFan: THREE.Mesh;
  vinEtchSpark: THREE.Group;
  vinSparkMat: THREE.MeshBasicMaterial;
  cmmScanPlane: THREE.Mesh;
  // Paint Shop & E-Coat
  vatFluidMat: THREE.MeshStandardMaterial;
  ecoatRipple: THREE.Mesh;
  ecoatRippleMat: THREE.MeshBasicMaterial;
  ecoatMist: THREE.Mesh[];
  ecoatMistMat: THREE.MeshBasicMaterial;
  atomizerL: THREE.Group;
  atomizerR: THREE.Group;
  sprayConeMat: THREE.MeshBasicMaterial;
  paintMistClouds: THREE.Mesh[];
  paintMistMat: THREE.MeshBasicMaterial;
  irLampMat: THREE.MeshStandardMaterial;
  irHeatMat: THREE.MeshBasicMaterial;
  // Corner Turn 1: Turntables & Scissor Lift
  turn1ADeck: THREE.Group;
  liftDeck: THREE.Group;
  liftPistons: THREE.Mesh[];
  scissorArmsA: THREE.Mesh[];
  scissorArmsB: THREE.Mesh[];
  turn1BDeck: THREE.Group;
  // EMS Overhead C-Hooks & Techs
  emsHookGroups: THREE.Group[];
  emsDropCradles: THREE.Group[];
  underbodyTechs: Array<{
    root: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    head: THREE.Group;
  }>;
  // EV Battery Marriage, Cockpit, Glazing, Wheel Nutrunners
  batteryLift: THREE.Group;
  marLiftColumn: THREE.Group;
  cockpitArm: THREE.Group;
  cockpitModule: THREE.Group;
  glazingBase: THREE.Group;
  glazingGlass: THREE.Mesh;
  wheelArmL: THREE.Group;
  wheelArmR: THREE.Group;
  wheelSpinnerL: THREE.Mesh;
  wheelSpinnerR: THREE.Mesh;
  wheelTorqueRingMat: THREE.MeshStandardMaterial;
  // Corner Turn 2: Pop-Up Transfer & Turntable
  popUpCarriage: THREE.Group;
  popUpDeck: THREE.Group;
  turn2BDeck: THREE.Group;
  // Aisle 3: Fluid Fill, Monsoon Test, EOL Dyno & Wheel Alignment
  fillBoom: THREE.Group;
  waterMistPlanes: THREE.Mesh[];
  waterMistMat: THREE.MeshBasicMaterial;
  dynoRollers: THREE.Mesh[];
  dynoTargetArm: THREE.Group;
  alignLaserFans: THREE.Mesh[];
  alignLaserMat: THREE.MeshBasicMaterial;
  gateArchMat: THREE.MeshStandardMaterial;
  // Safety light curtains, muting beacons, floor laser scanners & articulated drag chains
  safetyCurtainMats: THREE.MeshBasicMaterial[];
  safetyPortals: Array<{
    cx: number;
    cz: number;
    curtainMat: THREE.MeshBasicMaterial;
    beaconMat: THREE.MeshStandardMaterial;
  }>;
  mutingBeaconMat: THREE.MeshStandardMaterial;
  lidarFanAgvMat: THREE.MeshBasicMaterial;
  lidarFanLiftMat: THREE.MeshBasicMaterial;
  liftDragLinks: THREE.Mesh[];
  agvDragLoop: THREE.Mesh;
  // Addons: Decoiler, Gauge Needle, Sparks, Water/Rain UV, Wheel Drag Chains, Torque Arm, Snorkel, Puffs, Floor Tags
  uncoilerDrum: THREE.Mesh;
  hpuGaugeNeedle: THREE.Object3D;
  paintWaterTex: THREE.CanvasTexture;
  rainStreakTex: THREE.CanvasTexture;
  wheelDragLinksL: THREE.Mesh[];
  wheelDragLinksR: THREE.Mesh[];
  trimTorqueArm: THREE.Group;
  dynoSnorkelPivot: THREE.Group;
  floorStageTags: THREE.Mesh[];
  stageTagMats: Record<VehicleBuildStage, THREE.MeshBasicMaterial>;
  spotSparksInstanced: THREE.InstancedMesh;
  sparkPool: {
    pos: Float32Array;
    vel: Float32Array;
    life: Float32Array;
    cursor: number;
  };
  exhaustPuffs: Array<{
    group: THREE.Group;
    mat: THREE.MeshBasicMaterial;
    age: number;
    prevActive: boolean;
  }>;
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function createHeadlampTargetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  for (let x = 32; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 192);
    ctx.stroke();
  }
  for (let y = 32; y < 192; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#76b900';
  ctx.lineWidth = 3;
  for (const cx of [74, 182]) {
    ctx.beginPath();
    ctx.arc(cx, 102, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 36, 102);
    ctx.lineTo(cx + 36, 102);
    ctx.moveTo(cx, 66);
    ctx.lineTo(cx, 138);
    ctx.stroke();
  }

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('EOL HEADLAMP & ADAS TARGET', 12, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

const _lidarGreenColor = new THREE.Color(0x22c55e);
const _lidarAmberColor = new THREE.Color(0xf59e0b);
const _curtainCyanColor = new THREE.Color(0x38bdf8);
const _sparkDummy = new THREE.Object3D();
const _sparkDir = new THREE.Vector3();

function createWaterCurtainTexture(
  maxAnisotropy: number,
  isRain: boolean
): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  if (isRain) {
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 37) % (w - 8)) + 4;
      const ry = (i * 53) % h;
      const len = 26 + (i % 4) * 14;
      const grad = ctx.createLinearGradient(0, ry, 0, ry + len);
      grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
      grad.addColorStop(0.5, 'rgba(224, 242, 254, 0.85)');
      grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(rx, ry, 2, len);
    }
  } else {
    ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      const rx = i * 5 + 2;
      const ry = (i * 41) % h;
      const grad = ctx.createLinearGradient(0, ry, 0, ry + 72);
      grad.addColorStop(0, 'rgba(125, 211, 252, 0.05)');
      grad.addColorStop(0.5, 'rgba(224, 242, 254, 0.55)');
      grad.addColorStop(1, 'rgba(125, 211, 252, 0.05)');
      ctx.fillStyle = grad;
      ctx.fillRect(rx, ry, 3, 72);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(isRain ? 2 : 3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStageTagTexture(
  label: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(11, 13, 16, 0.82)';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 12, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 62);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 21px monospace';
  ctx.fillText(label, 22, 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTorqueAuditDisplayTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('ATLAS TORQUE AUDIT', 18, 30);
  ctx.fillStyle = '#a3e635';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('118.4 Nm', 18, 76);
  ctx.fillStyle = '#22c55e';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('MASTER OK · ±0.5%', 18, 108);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Evaluates exact vehicle position, orientation, build stage, and skid/wheel state
 * along the single unified serpentine track p ∈ [0, 1).
 */
export function evaluateSerpentinePath(
  pRaw: number,
  out: SerpentineCarPose
): void {
  const p = ((pRaw % 1) + 1) % 1;
  const rollerTopY = SERPENTINE_Y_LOW + 0.055; // 0.975m
  const emsBodyY = SERPENTINE_Y_EMS; // 1.92m

  // Default values
  out.scale = 1;
  out.beamsActive = false;
  out.wheelSpinRate = 0;

  // =========================================================================
  // AISLE 1 (Z = -3.8, moving West -> East X: -15.8 -> +15.0, rotY = 0)
  // =========================================================================
  if (p < 0.075) {
    // Stamping Exit (-15.8 -> -9.5): Bare Floorpan transitioning to BIW Framing
    const t = smoothstep01(0.0, 0.075, p);
    out.x = THREE.MathUtils.lerp(-15.8, -9.5, t);
    out.y = rollerTopY;
    out.z = AISLE_1_Z;
    out.rotY = 0;
    out.scale = p < 0.014 ? smoothstep01(0.0, 0.014, p) : 1;
    out.onSkid = true;
    out.stage = out.x >= -10.8 ? 'biw' : 'floorpan';
    return;
  }

  if (p < 0.145) {
    // BIW Spot-Weld Cell (-9.5 -> -4.5, dwell at -6.2 for robotic weld arcs)
    let x = -6.2;
    if (p < 0.095) {
      x = THREE.MathUtils.lerp(-9.5, -6.2, smoothstep01(0.075, 0.095, p));
    } else if (p > 0.125) {
      x = THREE.MathUtils.lerp(-6.2, -4.5, smoothstep01(0.125, 0.145, p));
    }
    out.x = x;
    out.y = rollerTopY;
    out.z = AISLE_1_Z;
    out.rotY = 0;
    out.onSkid = true;
    out.stage = 'biw';
    return;
  }

  if (p < 0.215) {
    // Laser VIN (-1.2) & 3D CMM Scan (+1.4)
    const t = smoothstep01(0.145, 0.215, p);
    out.x = THREE.MathUtils.lerp(-4.5, 2.6, t);
    out.y = rollerTopY;
    out.z = AISLE_1_Z;
    out.rotY = 0;
    out.onSkid = true;
    out.stage = 'biw';
    return;
  }

  if (p < 0.275) {
    // E-Coat Immersion Dip Tank (X: 2.6 -> 5.8, center 4.2)
    const t = smoothstep01(0.215, 0.275, p);
    const dipArc = Math.sin(t * Math.PI);
    out.x = THREE.MathUtils.lerp(2.6, 5.8, t);
    out.y = rollerTopY - dipArc * 0.42;
    out.z = AISLE_1_Z;
    out.rotY = 0;
    out.onSkid = true;
    out.stage = 'biw';
    return;
  }

  if (p < 0.345) {
    // Enclosed Glass Electrostatic Paint Booth (X: 5.8 -> 10.4, center 8.2)
    const t = smoothstep01(0.275, 0.345, p);
    out.x = THREE.MathUtils.lerp(5.8, 10.4, t);
    out.y = rollerTopY;
    out.z = AISLE_1_Z;
    out.rotY = 0;
    out.onSkid = true;
    out.stage = out.x >= 8.2 ? 'painted' : 'biw';
    return;
  }

  if (p < 0.395) {
    // IR Cure Oven (X: 10.4 -> 15.0) into Corner Turn 1A
    const t = smoothstep01(0.345, 0.395, p);
    out.x = THREE.MathUtils.lerp(10.4, TURN_EAST_X, t);
    out.y = rollerTopY;
    out.z = AISLE_1_Z;
    out.rotY = 0;
    out.onSkid = true;
    out.stage = 'painted';
    return;
  }

  // =========================================================================
  // CORNER TURN 1 (X = +15.0, Z: -3.8 -> +4.2 via Turntable + Scissor Lift)
  // =========================================================================
  if (p < 0.42) {
    // Turn 1A Turntable Slew 0 -> -90 deg
    const t = smoothstep01(0.395, 0.42, p);
    out.x = TURN_EAST_X;
    out.y = rollerTopY;
    out.z = AISLE_1_Z;
    out.rotY = -t * (Math.PI / 2);
    out.onSkid = true;
    out.stage = 'painted';
    return;
  }

  if (p < 0.442) {
    // Transfer onto Scissor Lift SL-201 (Z: -3.8 -> +0.2)
    const t = smoothstep01(0.42, 0.442, p);
    out.x = TURN_EAST_X;
    out.y = rollerTopY;
    out.z = THREE.MathUtils.lerp(AISLE_1_Z, 0.2, t);
    out.rotY = -Math.PI / 2;
    out.onSkid = true;
    out.stage = 'painted';
    return;
  }

  if (p < 0.468) {
    // Scissor Lift SL-201 raises cleanly to EMS carrier elevation
    const t = smoothstep01(0.442, 0.468, p);
    out.x = TURN_EAST_X;
    out.y = THREE.MathUtils.lerp(rollerTopY, emsBodyY, t);
    out.z = 0.2;
    out.rotY = -Math.PI / 2;
    out.onSkid = true;
    out.stage = 'painted';
    return;
  }

  if (p < 0.49) {
    // Exit Scissor Lift to Turn 1B EMS Handoff (Z: +0.2 -> +4.2)
    const t = smoothstep01(0.468, 0.49, p);
    out.x = TURN_EAST_X;
    out.y = emsBodyY;
    out.z = THREE.MathUtils.lerp(0.2, AISLE_2_Z, t);
    out.rotY = -Math.PI / 2;
    out.onSkid = true;
    out.stage = 'painted';
    return;
  }

  if (p < 0.515) {
    // Turn 1B Slew (-90 -> -180 deg) & EMS C-Hook Pickup
    const t = smoothstep01(0.49, 0.515, p);
    out.x = TURN_EAST_X;
    out.y = emsBodyY;
    out.z = AISLE_2_Z;
    out.rotY = -Math.PI / 2 - t * (Math.PI / 2);
    out.onSkid = t < 0.7;
    out.stage = 'painted';
    return;
  }

  // =========================================================================
  // AISLE 2 (Z = +4.2, moving East -> West X: +15.0 -> -15.0, rotY = -PI)
  // =========================================================================
  if (p < 0.595) {
    // Overhead EMS Carrier Section (+15.0 -> +7.4) above Underbody Techs
    const t = smoothstep01(0.515, 0.595, p);
    out.x = THREE.MathUtils.lerp(TURN_EAST_X, 7.4, t);
    out.y = emsBodyY;
    out.z = AISLE_2_Z;
    out.rotY = -Math.PI;
    out.onSkid = false;
    out.stage = 'painted';
    return;
  }

  if (p < 0.65) {
    // EV Battery-Pack Marriage AGV (+7.4 -> +2.5, dwell on EMS hook at X = +5.2, Y = 1.92)
    let x = 5.2;
    if (p < 0.616) {
      x = THREE.MathUtils.lerp(7.4, 5.2, smoothstep01(0.595, 0.616, p));
    } else if (p > 0.638) {
      x = THREE.MathUtils.lerp(5.2, 2.5, smoothstep01(0.638, 0.65, p));
    }
    out.x = x;
    out.y = emsBodyY;
    out.z = AISLE_2_Z;
    out.rotY = -Math.PI;
    out.onSkid = false;
    out.stage = p >= 0.625 ? 'battery' : 'painted';
    return;
  }

  if (p < 0.678) {
    // Vertical EMS C-Hook Telescopic Drop onto Aisle 2 Roller Conveyor (X = +2.5)
    const s = smoothstep01(0.65, 0.678, p);
    const y = THREE.MathUtils.lerp(emsBodyY, rollerTopY, s);
    out.x = 2.5;
    out.y = y;
    out.z = AISLE_2_Z;
    out.rotY = -Math.PI;
    out.onSkid = y <= rollerTopY + 0.14;
    out.stage = 'battery';
    return;
  }

  if (p < 0.745) {
    // Zero-G Cockpit Decking (-0.5) & Windshield Vacuum Glazing (-4.8)
    const t = smoothstep01(0.678, 0.745, p);
    const x = THREE.MathUtils.lerp(2.5, -7.5, t);
    out.x = x;
    out.y = rollerTopY;
    out.z = AISLE_2_Z;
    out.rotY = -Math.PI;
    out.onSkid = true;
    out.stage = x <= -4.8 ? 'glazed' : x <= -0.5 ? 'cockpit' : 'battery';
    return;
  }

  if (p < 0.815) {
    // Twin Nutrunner Wheel Mounting Cell (-7.5 -> -15.0, dwell at -11.0)
    let x = -11.0;
    if (p < 0.768) {
      x = THREE.MathUtils.lerp(-7.5, -11.0, smoothstep01(0.745, 0.768, p));
    } else if (p > 0.79) {
      x = THREE.MathUtils.lerp(-11.0, TURN_WEST_X, smoothstep01(0.79, 0.815, p));
    }
    out.x = x;
    out.y = rollerTopY;
    out.z = AISLE_2_Z;
    out.rotY = -Math.PI;
    out.onSkid = true;
    out.stage = x <= -11.0 ? 'wheeled' : 'glazed';
    return;
  }

  // =========================================================================
  // CORNER TURN 2 (X = -15.0, Z: +4.2 -> +12.2 via Pop-Up & Turntable)
  // =========================================================================
  if (p < 0.84) {
    // Pop-Up Chain Transfer PU-301 Lift & Slew (-180 -> -270 deg facing +Z)
    const t = smoothstep01(0.815, 0.84, p);
    out.x = TURN_WEST_X;
    out.y = rollerTopY + Math.sin(t * Math.PI) * 0.12;
    out.z = AISLE_2_Z;
    out.rotY = -Math.PI - t * (Math.PI / 2);
    out.onSkid = true;
    out.stage = 'wheeled';
    return;
  }

  if (p < 0.865) {
    // Corner Turn 2 Conveyor Track (Z: +4.2 -> +12.2)
    const t = smoothstep01(0.84, 0.865, p);
    out.x = TURN_WEST_X;
    out.y = rollerTopY;
    out.z = THREE.MathUtils.lerp(AISLE_2_Z, AISLE_3_Z, t);
    out.rotY = -1.5 * Math.PI;
    out.onSkid = true;
    out.stage = 'wheeled';
    return;
  }

  if (p < 0.885) {
    // Turn 2B Turntable Slew (-270 -> -360 deg facing +X into Aisle 3)
    const t = smoothstep01(0.865, 0.885, p);
    out.x = TURN_WEST_X;
    out.y = rollerTopY;
    out.z = AISLE_3_Z;
    out.rotY = -1.5 * Math.PI - t * (Math.PI / 2);
    out.onSkid = true;
    out.stage = 'wheeled';
    return;
  }

  // =========================================================================
  // AISLE 3 (Z = +12.2, moving West -> East X: -15.0 -> +17.0, rotY = -2*PI)
  // =========================================================================
  if (p < 0.93) {
    // Ramp off Skid onto Floor-Level Final Track (-15.0 -> -2.0, Fluid Fill at -6.0)
    const t = smoothstep01(0.885, 0.93, p);
    const x = THREE.MathUtils.lerp(TURN_WEST_X, -2.0, t);
    const rampFrac = THREE.MathUtils.clamp((x - -13.6) / 4.2, 0, 1);
    out.x = x;
    out.y = THREE.MathUtils.lerp(rollerTopY, 0.04, rampFrac);
    out.z = AISLE_3_Z;
    out.rotY = -Math.PI * 2;
    out.onSkid = x < -10.8;
    out.stage = x >= -5.5 ? 'dyno' : 'wheeled';
    out.wheelSpinRate = 10.5;
    return;
  }

  if (p < 0.97) {
    // End-of-Line (EOL) Roller Dynamometer (-2.0 -> +7.5, dwell on drums at X = +2.8)
    let x = 2.8;
    let onDrums = true;
    if (p < 0.942) {
      x = THREE.MathUtils.lerp(-2.0, 2.8, smoothstep01(0.93, 0.942, p));
      onDrums = x > 2.4;
    } else if (p > 0.96) {
      x = THREE.MathUtils.lerp(2.8, 7.5, smoothstep01(0.96, 0.97, p));
      onDrums = false;
    }
    out.x = x;
    out.y = onDrums ? 0.075 : 0.04;
    out.z = AISLE_3_Z;
    out.rotY = -Math.PI * 2;
    out.onSkid = false;
    out.stage = 'dyno';
    out.beamsActive = onDrums;
    out.wheelSpinRate = onDrums ? 22.0 : 11.0;
    return;
  }

  // Final Quality Gate (+9.5) & Shipping Roll-Out (+7.5 -> +17.0)
  const tOut = smoothstep01(0.97, 1.0, p);
  out.x = THREE.MathUtils.lerp(7.5, 17.0, tOut);
  out.y = 0.04;
  out.z = AISLE_3_Z;
  out.rotY = -Math.PI * 2;
  out.scale = p > 0.986 ? 1 - smoothstep01(0.986, 1.0, p) : 1;
  out.onSkid = false;
  out.stage = 'dyno';
  out.beamsActive = false;
  out.wheelSpinRate = 12.0;
}

export function buildSerpentinePlant(
  maxAnisotropy: number,
  convMats: SimReadyConveyorMaterials,
  hallMats: IndustrialHallMaterials,
  carMatsSilver: AutomotiveVehicleMaterials,
  carMatsCobalt: AutomotiveVehicleMaterials,
  matDarkFrame: THREE.Material,
  matCastIron: THREE.Material,
  matBrushedSteel: THREE.Material,
  matChrome: THREE.Material,
  matSafetyYellow: THREE.Material,
  matMotorBlue: THREE.Material,
  matRobotBody: THREE.Material,
  matHazard: THREE.Material,
  matBrass: THREE.Material,
  matRubber: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): SerpentinePlantHandles {
  const group = new THREE.Group();
  const rollerTransforms: Array<{ pos: THREE.Vector3; rotY: number }> = [];
  const safetyCurtainMats: THREE.MeshBasicMaterial[] = [];

  const matRawSteel = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xb9c3cf,
      roughness: 0.25,
      metalness: 0.94,
      anisotropy: 0.65,
    })
  );
  const matHvOrange = track(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.4,
      metalness: 0.15,
    })
  );

  const addRollerLineX = (x0: number, x1: number, z: number, y: number, step = 0.24) => {
    for (let x = x0 + 0.18; x <= x1 - 0.18; x += step) {
      rollerTransforms.push({ pos: new THREE.Vector3(x, y, z), rotY: 0 });
    }
  };
  const addRollerLineZ = (x: number, z0: number, z1: number, y: number, step = 0.24) => {
    for (let z = z0 + 0.18; z <= z1 - 0.18; z += step) {
      rollerTransforms.push({ pos: new THREE.Vector3(x, y, z), rotY: Math.PI / 2 });
    }
  };

  // =========================================================================
  // 1. CONNECTED CONVEYOR TRACKS ACROSS ALL 3 AISLES & 2 CORNER TURNS
  // =========================================================================
  // Aisle 1 (Z = -3.8): Stamping Output -> BIW -> CMM -> Gap over E-Coat -> Paint/IR -> Turn 1A
  buildSimReadyConveyorSegment(group, convMats, track, -15.6, 2.75, AISLE_1_Z, SERPENTINE_Y_LOW, 1.66, {
    withLegs: true,
    withElectrical: true,
    withUprightGuides: true,
  });
  addRollerLineX(-15.6, 2.75, AISLE_1_Z, SERPENTINE_Y_LOW, 0.25);

  buildSimReadyConveyorSegment(group, convMats, track, 5.65, 13.7, AISLE_1_Z, SERPENTINE_Y_LOW, 1.66, {
    withLegs: true,
    withElectrical: true,
    withUprightGuides: false,
  });
  addRollerLineX(5.65, 13.7, AISLE_1_Z, SERPENTINE_Y_LOW, 0.25);

  // Corner Turn 1 Z-Track segments (X = +15.0)
  const buildTurnZBridge = (tx: number, z0: number, z1: number, y: number) => {
    const len = z1 - z0;
    const zMid = (z0 + z1) * 0.5;
    const sub = new THREE.Group();
    buildSimReadyConveyorSegment(sub, convMats, track, -len * 0.5, len * 0.5, 0, y, 1.66, {
      withLegs: true,
      withElectrical: false,
      withUprightGuides: false,
    });
    sub.rotation.y = Math.PI / 2;
    sub.position.set(tx, 0, zMid);
    group.add(sub);
    addRollerLineZ(tx, z0, z1, y, 0.25);
  };
  buildTurnZBridge(TURN_EAST_X, -2.5, -1.1, SERPENTINE_Y_LOW);
  buildTurnZBridge(TURN_EAST_X, 1.5, 2.9, SERPENTINE_Y_EMS);

  // Aisle 2 (Z = +4.2): Lower assembly track from EMS Drop (+3.4) -> Wheel cell (-13.7)
  buildSimReadyConveyorSegment(group, convMats, track, -13.7, 3.4, AISLE_2_Z, SERPENTINE_Y_LOW, 1.66, {
    withLegs: true,
    withElectrical: true,
    withUprightGuides: false,
  });
  addRollerLineX(-13.7, 3.4, AISLE_2_Z, SERPENTINE_Y_LOW, 0.25);

  // Corner Turn 2 Z-Track (X = -15.0, Z: 5.5 -> 10.9)
  buildTurnZBridge(TURN_WEST_X, 5.5, 10.9, SERPENTINE_Y_LOW);

  // Aisle 3 (Z = +12.2): Short deck at Turn 2B exit -> inclined ramp down to floor track -> Dyno -> Roll-out
  buildSimReadyConveyorSegment(group, convMats, track, -13.7, -11.5, AISLE_3_Z, SERPENTINE_Y_LOW, 1.66, {
    withLegs: true,
    withElectrical: false,
    withUprightGuides: false,
  });
  addRollerLineX(-13.7, -11.5, AISLE_3_Z, SERPENTINE_Y_LOW, 0.25);

  // Inclined Steel Unload Ramp (-11.5 -> -8.8) down to floor wheel rails
  const rampDeck = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.1, 0.14, 1.68, 2, 0.02)),
    matDarkFrame
  );
  rampDeck.position.set(-10.1, 0.48, AISLE_3_Z);
  rampDeck.rotation.z = -0.295;
  rampDeck.receiveShadow = true;
  group.add(rampDeck);

  // Flush Floor-Level Final Assembly & Shipping Guide Track (-8.8 -> +17.2, Z = 12.2)
  const floorTrackBed = new THREE.Mesh(
    track(new RoundedBoxGeometry(26.2, 0.04, 1.72, 2, 0.008)),
    matCastIron
  );
  floorTrackBed.position.set(4.2, 0.02, AISLE_3_Z);
  floorTrackBed.receiveShadow = true;
  group.add(floorTrackBed);

  const guideRailGeo = track(new RoundedBoxGeometry(26.0, 0.045, 0.08, 2, 0.008));
  for (const rz of [-0.46, 0.46]) {
    const gr = new THREE.Mesh(guideRailGeo, matSafetyYellow);
    gr.position.set(4.2, 0.05, AISLE_3_Z + rz);
    group.add(gr);
  }

  // =========================================================================
  // 2. AISLE 1 STATIONS (Z = -3.8, W -> E)
  // =========================================================================
  // A) Coil Cradle Rack, Uncoiler & 4-Col Tandem Hydraulic Stamping Press (X: -20.5 .. -13.0)
  const stampGrp = new THREE.Group();
  const coilRackBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.8, 0.22, 1.65, 2, 0.02)),
    matCastIron
  );
  coilRackBase.position.set(-19.8, 0.11, AISLE_1_Z);
  stampGrp.add(coilRackBase);

  const coilOuterGeo = track(new THREE.CylinderGeometry(0.66, 0.66, 0.9, 26));
  coilOuterGeo.rotateX(Math.PI / 2);
  const coilArborGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.94, 16));
  coilArborGeo.rotateX(Math.PI / 2);
  const coilBandGeo = track(new THREE.CylinderGeometry(0.675, 0.675, 0.06, 26));
  coilBandGeo.rotateX(Math.PI / 2);
  for (const cx of [-20.4, -19.2]) {
    const c = new THREE.Mesh(coilOuterGeo, matRawSteel);
    c.position.set(cx, 0.86, AISLE_1_Z);
    c.castShadow = true;
    const arbor = new THREE.Mesh(coilArborGeo, matDarkFrame);
    arbor.position.set(cx, 0.86, AISLE_1_Z);
    const band = new THREE.Mesh(coilBandGeo, matSafetyYellow);
    band.position.set(cx, 0.86, AISLE_1_Z);
    stampGrp.add(c, arbor, band);
  }

  const uncoilerStand = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.25, 1.32, 1.25, 2, 0.02)),
    matMotorBlue
  );
  uncoilerStand.position.set(-18.1, 0.66, AISLE_1_Z);
  uncoilerStand.castShadow = true;
  const uncoilerDrum = new THREE.Mesh(coilOuterGeo, matRawSteel);
  uncoilerDrum.scale.setScalar(0.8);
  uncoilerDrum.position.set(-18.1, 1.12, AISLE_1_Z);
  const coilStrip = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.2, 0.025, 0.84)),
    matRawSteel
  );
  coilStrip.position.set(-17.1, 1.1, AISLE_1_Z);
  stampGrp.add(uncoilerStand, uncoilerDrum, coilStrip);

  const pressGrp = new THREE.Group();
  pressGrp.position.set(-16.0, 0, AISLE_1_Z);
  const pressBed = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.45, 0.94, 2.2, 3, 0.04)),
    matCastIron
  );
  pressBed.position.y = 0.47;
  pressBed.castShadow = true;
  const lowerDie = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.55, 0.18, 1.35, 2, 0.02)),
    matBrushedSteel
  );
  lowerDie.position.y = 1.02;
  const pColGeo = track(new RoundedBoxGeometry(0.26, 3.6, 0.26, 2, 0.02));
  for (const [px, pz] of [
    [-1.02, -0.92],
    [1.02, -0.92],
    [-1.02, 0.92],
    [1.02, 0.92],
  ] as Array<[number, number]>) {
    const col = new THREE.Mesh(pColGeo, matSafetyYellow);
    col.position.set(px, 2.4, pz);
    col.castShadow = true;
    pressGrp.add(col);
  }
  const pressCrown = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.58, 0.82, 2.32, 3, 0.05)),
    matMotorBlue
  );
  pressCrown.position.y = 4.0;
  pressCrown.castShadow = true;

  // Hydraulic Crown Piston Accumulator Bottle & Braided Manifold Hoses
  const crownAccum = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.22, 0.22, 0.88, 16)),
    matSafetyYellow
  );
  crownAccum.position.set(0.62, 4.82, -0.58);
  const crownManifold = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.48, 0.26, 0.36, 2, 0.02)),
    matCastIron
  );
  crownManifold.position.set(-0.28, 4.54, -0.58);
  const crownHosePts = [
    new THREE.Vector3(0.42, 4.66, -0.58),
    new THREE.Vector3(0.12, 4.86, -0.58),
    new THREE.Vector3(-0.2, 4.62, -0.58),
  ];
  const crownHose = new THREE.Mesh(
    track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crownHosePts), 12, 0.028, 6, false)),
    matDarkFrame
  );
  pressGrp.add(crownAccum, crownManifold, crownHose);

  const pressRam = new THREE.Group();
  pressRam.position.y = 1.88;
  const ramBlock = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.78, 0.58, 1.46, 3, 0.03)),
    matDarkFrame
  );
  const upperDie = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.48, 0.2, 1.3, 2, 0.02)),
    matBrushedSteel
  );
  upperDie.position.y = -0.38;
  const ramPiston = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.2, 0.2, 1.35, 18)),
    matChrome
  );
  ramPiston.position.y = 0.88;
  pressRam.add(ramBlock, upperDie, ramPiston);
  pressGrp.add(pressBed, lowerDie, pressCrown, pressRam);
  stampGrp.add(pressGrp);

  // Hydraulic Stamping Scrap Compactor & Self-Dumping Tip-Bin (-16.2, 0, AISLE_1_Z + 1.85)
  const scrapHopperGrp = new THREE.Group();
  scrapHopperGrp.position.set(-16.2, 0, AISLE_1_Z + 1.85);
  const scrapBin = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.16, 0.84, 1.08, 2, 0.02)),
    matSafetyYellow
  );
  scrapBin.position.y = 0.44;
  const scrapBaseFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.24, 0.1, 1.16, 2, 0.015)),
    matDarkFrame
  );
  scrapBaseFrame.position.y = 0.05;
  const scrapBale = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.92, 0.22, 0.82, 2, 0.015)),
    matRawSteel
  );
  scrapBale.position.y = 0.78;
  const compactorTower = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.28, 1.48, 0.34, 2, 0.02)),
    matCastIron
  );
  compactorTower.position.set(0.56, 0.74, 0.42);
  const compactorRam = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.065, 0.56, 12)),
    matChrome
  );
  compactorRam.position.set(0.32, 1.12, 0.18);
  compactorRam.rotation.z = 0.55;
  scrapHopperGrp.add(scrapBin, scrapBaseFrame, scrapBale, compactorTower, compactorRam);
  stampGrp.add(scrapHopperGrp);

  // Angled Stamping Scrap Slat Conveyor rising from under pressBed into scrapHopper
  const scrapChute = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.46, 0.09, 1.38, 2, 0.015)),
    hallMats.galvTrayMat
  );
  scrapChute.position.set(-16.2, 0.64, AISLE_1_Z + 1.05);
  scrapChute.rotation.x = -0.58;
  const scrapGuideGeo = track(new RoundedBoxGeometry(0.04, 0.14, 1.36, 1, 0.008));
  for (const gx of [-0.24, 0.24]) {
    const g = new THREE.Mesh(scrapGuideGeo, matSafetyYellow);
    g.position.set(-16.2 + gx, 0.7, AISLE_1_Z + 1.05);
    g.rotation.x = -0.58;
    stampGrp.add(g);
  }
  const scrapChuteLeg = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.08, 0.88, 0.08, 2, 0.01)),
    matDarkFrame
  );
  scrapChuteLeg.position.set(-16.2, 0.44, AISLE_1_Z + 1.35);
  stampGrp.add(scrapChute, scrapChuteLeg);

  const scrapOffcuts: THREE.Mesh[] = [];
  const offcutGeo = track(new RoundedBoxGeometry(0.28, 0.03, 0.22, 1, 0.006));
  for (let s = 0; s < 4; s++) {
    const oc = new THREE.Mesh(offcutGeo, matRawSteel);
    oc.position.set(-16.2, 0.5, AISLE_1_Z + 0.8);
    oc.rotation.x = -0.58;
    stampGrp.add(oc);
    scrapOffcuts.push(oc);
  }

  // SMED Quick-Die-Change Cart + Spare Stamped Steel Die Set beside P-100 (-19.6, 0, -1.55)
  const smedCart = new THREE.Group();
  smedCart.position.set(-19.6, 0, -1.55);
  const smedDeck = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.42, 0.1, 0.92, 2, 0.015)),
    matSafetyYellow
  );
  smedDeck.position.y = 0.62;
  const smedFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.36, 0.44, 0.86, 2, 0.02)),
    matDarkFrame
  );
  smedFrame.position.y = 0.34;
  const smedCasterGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.045, 12));
  smedCasterGeo.rotateX(Math.PI / 2);
  for (const [cx, cz] of [
    [-0.56, -0.34],
    [0.56, -0.34],
    [-0.56, 0.34],
    [0.56, 0.34],
  ] as Array<[number, number]>) {
    const cas = new THREE.Mesh(smedCasterGeo, matCastIron);
    cas.position.set(cx, 0.06, cz);
    smedCart.add(cas);
  }
  const spareLowerDie = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.06, 0.16, 0.72, 2, 0.02)),
    matCastIron
  );
  spareLowerDie.position.y = 0.75;
  const spareUpperDie = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.98, 0.14, 0.64, 2, 0.02)),
    matBrushedSteel
  );
  spareUpperDie.position.y = 0.9;
  const smedHandle = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.06, 0.56, 0.72, 2, 0.01)),
    matSafetyYellow
  );
  smedHandle.position.set(-0.72, 0.9, 0);
  smedCart.add(smedDeck, smedFrame, spareLowerDie, spareUpperDie, smedHandle);
  stampGrp.add(smedCart);

  group.add(stampGrp);

  // B) BIW Framing Clamps, Dual Floor Weld Robots & Twin Ceiling Inverted Robots + Fume Hood (X: -12.5 .. -2.5)
  const clampGeo = track(new RoundedBoxGeometry(1.65, 0.92, 0.16, 2, 0.02));
  const biwClampL = new THREE.Mesh(clampGeo, matSafetyYellow);
  biwClampL.position.set(-9.5, 1.38, AISLE_1_Z - 1.05);
  const biwClampR = new THREE.Mesh(clampGeo, matSafetyYellow);
  biwClampR.position.set(-9.5, 1.38, AISLE_1_Z + 1.05);
  group.add(biwClampL, biwClampR);

  const weldFlashMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const dressLowerGeo = track(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.18, 0.34, -0.06),
        new THREE.Vector3(0.25, 0.82, -0.09),
        new THREE.Vector3(0.16, 1.34, -0.04),
      ]),
      14,
      0.032,
      7,
      false
    )
  );
  const dressForeGeo = track(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.14, 0.04, 0.06),
        new THREE.Vector3(0.18, 0.16, 0.52),
        new THREE.Vector3(0.08, 0.04, 0.96),
      ]),
      14,
      0.028,
      7,
      false
    )
  );
  const dressBandGeo = track(new THREE.CylinderGeometry(0.038, 0.038, 0.045, 10));

  const buildFloorWeldRobot = (rx: number, rz: number, faceSign: 1 | -1) => {
    const rGrp = new THREE.Group();
    rGrp.position.set(rx, 0, rz);
    rGrp.rotation.y = faceSign > 0 ? 0 : Math.PI;
    const ped = new THREE.Mesh(
      track(createTurnedPedestalGeometry(0.45, 0.34, 0.56)),
      matCastIron
    );
    ped.castShadow = true;
    rGrp.add(ped);
    const j1 = new THREE.Group();
    j1.position.y = 0.56;
    const turret = new THREE.Mesh(
      track(createTurnedPedestalGeometry(0.32, 0.26, 0.36)),
      matRobotBody
    );
    const lower = new THREE.Mesh(
      track(createTaperedCastLinkGeometry(1.14, 0.14, 0.1, 0.18)),
      matRobotBody
    );
    lower.position.y = 0.36;
    const dressLower = new THREE.Mesh(dressLowerGeo, matDarkFrame);
    const bandLow = new THREE.Mesh(dressBandGeo, matSafetyYellow);
    bandLow.position.set(0.24, 0.82, -0.09);
    j1.add(turret, lower, dressLower, bandLow);
    const j2 = new THREE.Group();
    j2.position.set(0, 1.46, 0);
    const fore = new THREE.Mesh(
      track(createTaperedCastLinkGeometry(1.06, 0.11, 0.07, 0.14)),
      matRobotBody
    );
    fore.rotation.x = Math.PI / 2;
    const dressFore = new THREE.Mesh(dressForeGeo, matDarkFrame);
    const bandFore = new THREE.Mesh(dressBandGeo, hallMats.airPipeBlueMat);
    bandFore.rotation.x = Math.PI / 2;
    bandFore.position.set(0.18, 0.16, 0.52);
    const gun = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.14, 0.24, 0.26, 2, 0.015)),
      matBrushedSteel
    );
    gun.position.set(0, -0.06, 1.1);
    const flash = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.085, 10, 8)),
      weldFlashMat
    );
    flash.position.set(0, -0.14, 1.2);
    flash.visible = false;
    j2.add(fore, dressFore, bandFore, gun, flash);
    j1.add(j2);
    rGrp.add(j1);
    group.add(rGrp);
    return { j1, j2, flash };
  };
  const biwRobotA = buildFloorWeldRobot(-7.2, AISLE_1_Z - 1.65, 1);
  const biwRobotB = buildFloorWeldRobot(-5.2, AISLE_1_Z + 1.65, -1);

  // Twin Ceiling Inverted Welding Robots & Fume Extraction Canopy centered at X = -6.2, Z = -3.8
  const invGantryGrp = new THREE.Group();
  invGantryGrp.position.set(-6.2, 0, AISLE_1_Z);
  const gPostGeo = track(new RoundedBoxGeometry(0.16, 4.1, 0.16, 2, 0.02));
  for (const gz of [-1.85, 1.85]) {
    const post = new THREE.Mesh(gPostGeo, matCastIron);
    post.position.set(0, 2.05, gz);
    post.castShadow = true;
    invGantryGrp.add(post);
  }
  const gBeam = new THREE.Mesh(
    track(createIBeamGeometry(3.9, 0.28, 0.22)),
    matSafetyYellow
  );
  gBeam.position.set(0, 4.05, 0);
  invGantryGrp.add(gBeam);

  const invUpperGeo = track(createTaperedCastLinkGeometry(1.02, 0.14, 0.1, 0.16));
  invUpperGeo.rotateZ(Math.PI);
  const invForeGeo = track(createTaperedCastLinkGeometry(0.92, 0.1, 0.065, 0.12));
  invForeGeo.rotateZ(Math.PI);
  const invDressUpperGeo = track(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.15, -0.22, 0.06),
        new THREE.Vector3(0.22, -0.68, 0.09),
        new THREE.Vector3(0.14, -1.12, 0.04),
      ]),
      12,
      0.026,
      6,
      false
    )
  );
  const invDressForeGeo = track(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.12, -0.08, 0.04),
        new THREE.Vector3(0.16, -0.52, 0.06),
        new THREE.Vector3(0.06, -0.92, 0.02),
      ]),
      12,
      0.022,
      6,
      false
    )
  );
  const flashGeo = track(new THREE.SphereGeometry(0.065, 10, 8));
  const buildInvRobot = (rz: number) => {
    const j1 = new THREE.Group();
    j1.position.set(0, 3.9, rz);
    const base = new THREE.Mesh(
      track(createTurnedPedestalGeometry(0.28, 0.22, 0.26)),
      matCastIron
    );
    base.rotation.x = Math.PI;
    const upper = new THREE.Mesh(invUpperGeo, matRobotBody);
    upper.position.y = -0.22;
    const dressU = new THREE.Mesh(invDressUpperGeo, matDarkFrame);
    j1.add(base, upper, dressU);
    const j2 = new THREE.Group();
    j2.position.set(0, -1.22, 0);
    const fore = new THREE.Mesh(invForeGeo, matRobotBody);
    const dressF = new THREE.Mesh(invDressForeGeo, matDarkFrame);
    const bandInv = new THREE.Mesh(dressBandGeo, matSafetyYellow);
    bandInv.position.set(0.16, -0.52, 0.06);
    const torch = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.022, 0.014, 0.22, 10)),
      matBrushedSteel
    );
    torch.position.y = -1.02;
    const flash = new THREE.Mesh(flashGeo, weldFlashMat);
    flash.position.y = -1.14;
    flash.visible = false;
    j2.add(fore, dressF, bandInv, torch, flash);
    j1.add(j2);
    invGantryGrp.add(j1);
    return { j1, j2, flash };
  };
  const invRobotL = buildInvRobot(-1.08);
  const invRobotR = buildInvRobot(1.08);

  const hoodCanopy = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.52, 1.82, 0.72, 4)),
    hallMats.galvTrayMat
  );
  hoodCanopy.rotation.y = Math.PI / 4;
  hoodCanopy.position.set(0, 4.9, 0);
  const hoodRim = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.65, 0.12, 2.65, 2, 0.02)),
    matDarkFrame
  );
  hoodRim.position.set(0, 4.54, 0);
  const exhaustStack = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.24, 0.24, 4.8, 16)),
    hallMats.hvacDuctMat
  );
  exhaustStack.position.set(0, 7.6, 0);
  invGantryGrp.add(hoodCanopy, hoodRim, exhaustStack);

  const wispMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })
  );
  const wispGeo = track(new THREE.SphereGeometry(0.18, 10, 8));
  const fumeWisps: THREE.Mesh[] = [];
  for (let w = 0; w < 6; w++) {
    const wisp = new THREE.Mesh(wispGeo, wispMat);
    wisp.position.set(((w % 3) - 1) * 0.35, 2.4 + w * 0.34, 0);
    wisp.scale.set(1.2, 0.65, 1.2);
    invGantryGrp.add(wisp);
    fumeWisps.push(wisp);
  }
  group.add(invGantryGrp);

  // Robotic Weld Torch Tip-Dresser, Shielding Gas Rack & 250kg Weld Wire Drum Pack (-8.5, 0, AISLE_1_Z - 1.75)
  const weldSupGrp = new THREE.Group();
  weldSupGrp.position.set(-8.5, 0, AISLE_1_Z - 1.75);
  const tipPed = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.26, 0.96, 0.26, 2, 0.015)),
    matDarkFrame
  );
  tipPed.position.set(0.55, 0.48, 0);
  const tipHead = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 14)),
    matBrass
  );
  tipHead.position.set(0.55, 1.02, 0);
  const wireDrum = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.26, 0.26, 0.72, 18)),
    matMotorBlue
  );
  wireDrum.position.set(0, 0.36, -0.05);
  const wireCone = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.26, 0.24, 18)),
    matSafetyYellow
  );
  wireCone.position.set(0, 0.84, -0.05);
  const feedTubePts = [
    new THREE.Vector3(0, 0.96, -0.05),
    new THREE.Vector3(0.45, 1.65, 0.05),
    new THREE.Vector3(1.15, 1.48, 0.12),
  ];
  const feedTube = new THREE.Mesh(
    track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(feedTubePts), 14, 0.016, 6, false)),
    matDarkFrame
  );
  const gasRackBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.62, 0.08, 0.36, 2, 0.01)),
    matCastIron
  );
  gasRackBase.position.set(-0.62, 0.04, 0);
  const gasCylGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 1.28, 14));
  const gasDomeGeo = track(new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const argonMat = track(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35, metalness: 0.35 })
  );
  for (const gx of [-0.74, -0.5]) {
    const cyl = new THREE.Mesh(gasCylGeo, argonMat);
    cyl.position.set(gx, 0.72, 0);
    const dome = new THREE.Mesh(gasDomeGeo, matBrushedSteel);
    dome.position.set(gx, 1.36, 0);
    const valve = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8)),
      matBrass
    );
    valve.position.set(gx, 1.49, 0);
    weldSupGrp.add(cyl, dome, valve);
  }
  weldSupGrp.add(tipPed, tipHead, wireDrum, wireCone, feedTube, gasRackBase);
  group.add(weldSupGrp);

  // BIW Cartridge Welding Fume Extractor, Cyclone Hopper & Overhead Ducting (-10.5, 0, -6.2)
  const fumeUnit = new THREE.Group();
  fumeUnit.position.set(-10.5, 0, -6.2);
  const fumeCab = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.38, 2.35, 1.15, 3, 0.03)),
    matMotorBlue
  );
  fumeCab.position.y = 1.52;
  fumeCab.castShadow = true;
  const fumeHopper = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.56, 0.22, 0.72, 4)),
    matDarkFrame
  );
  fumeHopper.rotation.y = Math.PI / 4;
  fumeHopper.position.y = 0.56;
  const dustBin = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.68, 0.42, 0.68, 2, 0.02)),
    matSafetyYellow
  );
  dustBin.position.y = 0.21;
  const canisterGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.85, 14));
  for (const cx of [-0.42, 0, 0.42]) {
    const can = new THREE.Mesh(canisterGeo, hallMats.galvTrayMat);
    can.position.set(cx, 1.68, 0.58);
    fumeUnit.add(can);
  }
  const fumeStackPipe = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.22, 0.22, 1.4, 14)),
    hallMats.hvacDuctMat
  );
  fumeStackPipe.position.set(0, 3.35, 0);
  const ductPts = [
    new THREE.Vector3(0, 2.85, 0),
    new THREE.Vector3(1.6, 4.15, 0.85),
    new THREE.Vector3(4.3, 4.85, 2.4),
  ];
  const ductBranch = new THREE.Mesh(
    track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ductPts), 16, 0.18, 10, false)),
    hallMats.hvacDuctMat
  );
  fumeUnit.add(fumeCab, fumeHopper, dustBin, fumeStackPipe, ductBranch);
  group.add(fumeUnit);

  // Optical Safety Light Curtains & Pulsing Amber Muting Beacons guarding cell portals (per-portal muting sync)
  const mutingBeaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );
  const safetyPortals: SerpentinePlantHandles['safetyPortals'] = [];
  const lcPostGeo = track(new RoundedBoxGeometry(0.065, 1.65, 0.065, 2, 0.01));
  const lcMutGeo = track(new THREE.CylinderGeometry(0.042, 0.042, 0.11, 10));
  const lcBeamGeo = track(new THREE.BoxGeometry(0.014, 0.014, 2.08));

  const buildSafetyLightCurtain = (cx: number, cz: number) => {
    const curtainMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const portalBeaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    safetyCurtainMats.push(curtainMat);
    safetyPortals.push({ cx, cz, curtainMat, beaconMat: portalBeaconMat });
    for (const lz of [-1.08, 1.08]) {
      const lc = new THREE.Mesh(lcPostGeo, matSafetyYellow);
      lc.position.set(cx, 1.15, cz + lz);
      const mut = new THREE.Mesh(lcMutGeo, portalBeaconMat);
      mut.position.set(cx, 2.03, cz + lz);
      group.add(lc, mut);
    }
    for (let b = 0; b < 5; b++) {
      const beam = new THREE.Mesh(lcBeamGeo, curtainMat);
      beam.position.set(cx, 1.05 + b * 0.2, cz);
      group.add(beam);
    }
  };
  buildSafetyLightCurtain(-17.3, AISLE_1_Z); // Stamping P-100 Entry
  buildSafetyLightCurtain(-14.3, AISLE_1_Z); // Stamping P-100 Exit
  buildSafetyLightCurtain(-11.4, AISLE_1_Z); // BIW Weld Cell Entry
  buildSafetyLightCurtain(-6.2, AISLE_2_Z);  // Windshield Glazer Cell
  buildSafetyLightCurtain(-9.3, AISLE_2_Z);  // Twin Nutrunners Cell

  // C) Laser VIN Etching Gantry (X = -1.2) & 3D CMM Scan Arch (X = +1.4)
  const laserGrp = new THREE.Group();
  laserGrp.position.set(-1.2, 0, AISLE_1_Z);
  const lPostGeo = track(new RoundedBoxGeometry(0.08, 2.45, 0.08, 2, 0.01));
  for (const lz of [-0.98, 0.98]) {
    const p = new THREE.Mesh(lPostGeo, matDarkFrame);
    p.position.set(0, 1.225, lz);
    laserGrp.add(p);
  }
  const lBridge = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.24, 0.16, 2.08, 2, 0.02)),
    matCastIron
  );
  lBridge.position.set(0, 2.45, 0);
  const laserEmitter = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.18, 0.12, 0.24, 2, 0.015)),
    matSafetyYellow
  );
  laserEmitter.position.set(0, 2.32, 0);
  const laserSweepFan = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.32, 0.96, 4, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  laserSweepFan.position.set(0, 1.82, 0);
  const vinSparkMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const vinEtchSpark = new THREE.Group();
  vinEtchSpark.position.set(0, 1.38, 0);
  const vinCore = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 10, 8)), vinSparkMat);
  const vinRayGeo = track(new THREE.BoxGeometry(0.24, 0.015, 0.015));
  const vinRayA = new THREE.Mesh(vinRayGeo, vinSparkMat);
  vinRayA.rotation.z = 0.65;
  const vinRayB = new THREE.Mesh(vinRayGeo, vinSparkMat);
  vinRayB.rotation.z = -0.65;
  vinEtchSpark.add(vinCore, vinRayA, vinRayB);
  vinEtchSpark.visible = false;
  laserGrp.add(lBridge, laserEmitter, laserSweepFan, vinEtchSpark);
  group.add(laserGrp);

  const cmmGrp = new THREE.Group();
  cmmGrp.position.set(1.4, 0, AISLE_1_Z);
  const cmmPostGeo = track(new RoundedBoxGeometry(0.14, 2.45, 0.16, 2, 0.015));
  for (const cz of [-1.05, 1.05]) {
    const post = new THREE.Mesh(cmmPostGeo, matCastIron);
    post.position.set(0, 1.225, cz);
    post.castShadow = true;
    cmmGrp.add(post);
  }
  const cmmTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.32, 0.18, 2.28, 2, 0.02)),
    matSafetyYellow
  );
  cmmTop.position.set(0, 2.45, 0);
  const cmmScanPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.75, 1.48)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  cmmScanPlane.rotation.y = Math.PI / 2;
  cmmScanPlane.position.set(0, 1.55, 0);

  cmmGrp.add(cmmTop, cmmScanPlane);
  group.add(cmmGrp);

  // Granite CMM Calibration Surface Plate & Ceramic Probe Reference Sphere (+1.4, 0, AISLE_1_Z - 1.78)
  const cmmCalGrp = new THREE.Group();
  cmmCalGrp.position.set(1.4, 0, AISLE_1_Z - 1.78);
  const calStand = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.95, 0.72, 0.7, 2, 0.015)),
    matDarkFrame
  );
  calStand.position.y = 0.36;
  const graniteMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x1e242c, roughness: 0.2, metalness: 0.08, clearcoat: 0.7 })
  );
  const calGranite = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.04, 0.16, 0.78, 2, 0.01)),
    graniteMat
  );
  calGranite.position.y = 0.84;
  const sphereStem = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.018, 0.025, 0.18, 10)),
    matBrushedSteel
  );
  sphereStem.position.set(-0.22, 1.01, 0);
  const calSphere = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.055, 16, 12)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.08, metalness: 0.05, clearcoat: 0.9 }))
  );
  calSphere.position.set(-0.22, 1.12, 0);
  const artBlock = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.32, 0.1, 0.18, 2, 0.01)),
    matBrushedSteel
  );
  artBlock.position.set(0.24, 0.97, 0);
  cmmCalGrp.add(calStand, calGranite, sphereStem, calSphere, artBlock);
  group.add(cmmCalGrp);

  // D) E-Coat Immersion Tank (X = +4.2), Glass Electrostatic Paint Booth (X = +8.2), IR Cure Oven (X = +12.2)
  const vatOuter = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.85, 0.78, 2.1, 2, 0.03)),
    matDarkFrame
  );
  vatOuter.position.set(4.2, 0.39, AISLE_1_Z);
  vatOuter.castShadow = true;
  const vatFluidMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.16,
      metalness: 0.2,
    })
  );
  const vatFluid = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.58, 1.82)),
    vatFluidMat
  );
  vatFluid.rotation.x = -Math.PI / 2;
  vatFluid.position.set(4.2, 0.8, AISLE_1_Z);

  const ecoatRippleMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const ecoatRipple = new THREE.Mesh(
    track(new THREE.RingGeometry(0.32, 0.44, 24)),
    ecoatRippleMat
  );
  ecoatRipple.rotation.x = -Math.PI / 2;
  ecoatRipple.position.set(4.2, 0.812, AISLE_1_Z);
  ecoatRipple.visible = false;

  const ecoatMistMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const ecoatMist: THREE.Mesh[] = [];
  const ecoatMistGeo = track(new THREE.CircleGeometry(0.28, 12));
  for (let m = 0; m < 3; m++) {
    const mw = new THREE.Mesh(ecoatMistGeo, ecoatMistMat);
    mw.position.set(3.5 + m * 0.7, 1.0, AISLE_1_Z + (m % 2 === 0 ? -0.35 : 0.35));
    mw.rotation.x = -Math.PI / 2;
    group.add(mw);
    ecoatMist.push(mw);
  }

  // Continuous guide rails across E-Coat dip tank
  const dipRailGeo = track(new RoundedBoxGeometry(3.0, 0.08, 0.1, 2, 0.01));
  for (const rz of [-0.75, 0.75]) {
    const dr = new THREE.Mesh(dipRailGeo, convMats.blueSlottedPost);
    dr.position.set(4.2, SERPENTINE_Y_LOW - 0.04, AISLE_1_Z + rz);
    group.add(dr);
  }

  group.add(vatOuter, vatFluid, ecoatRipple);

  // Enclosed Glass Paint Booth (X = +8.2, Z = -3.8)
  const boothGrp = new THREE.Group();
  boothGrp.position.set(8.2, 0, AISLE_1_Z);
  const boothPostGeo = track(new RoundedBoxGeometry(0.11, 2.7, 0.11, 2, 0.015));
  for (const bx of [-1.95, 0, 1.95]) {
    for (const bz of [-1.25, 1.25]) {
      const bp = new THREE.Mesh(boothPostGeo, matBrushedSteel);
      bp.position.set(bx, 1.35, bz);
      boothGrp.add(bp);
    }
  }
  const boothPlenum = new THREE.Mesh(
    track(new RoundedBoxGeometry(4.08, 0.36, 2.65, 2, 0.025)),
    hallMats.galvTrayMat
  );
  boothPlenum.position.set(0, 2.8, 0);
  const boothGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const boothGlassGeo = track(new THREE.PlaneGeometry(3.86, 2.25));
  for (const bz of [-1.25, 1.25]) {
    const glass = new THREE.Mesh(boothGlassGeo, boothGlassMat);
    glass.position.set(0, 1.52, bz);
    boothGrp.add(glass);
  }
  boothGrp.add(boothPlenum);

  // Downdraft Exhaust Grate + Illuminated Plenum Strip inside Paint Booth
  const grateFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.45, 0.03, 1.72, 2, 0.01)),
    matCastIron
  );
  grateFrame.position.set(0, 0.02, 0);
  const grateGlow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.15, 1.4)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      })
    )
  );
  grateGlow.rotation.x = -Math.PI / 2;
  grateGlow.position.set(0, 0.038, 0);
  const grateBarGeo = track(new RoundedBoxGeometry(3.2, 0.02, 0.04, 1, 0.005));
  for (let gz = -0.68; gz <= 0.68; gz += 0.17) {
    const gb = new THREE.Mesh(grateBarGeo, matBrushedSteel);
    gb.position.set(0, 0.045, gz);
    boothGrp.add(gb);
  }
  boothGrp.add(grateFrame, grateGlow);

  // UV-Scrolling Overspray Water-Wash Curtain Walls inside Paint Booth
  const paintWaterTex = track(createWaterCurtainTexture(maxAnisotropy, false));
  const paintWaterMat = track(
    new THREE.MeshBasicMaterial({
      map: paintWaterTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const waterWashGeo = track(new THREE.PlaneGeometry(3.45, 1.85));
  for (const wz of [-1.14, 1.14]) {
    const wall = new THREE.Mesh(waterWashGeo, paintWaterMat);
    wall.position.set(0, 1.4, wz);
    boothGrp.add(wall);
  }

  const sprayConeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const paintMistMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const paintMistClouds: THREE.Mesh[] = [];
  const paintMistGeo = track(new THREE.CircleGeometry(0.46, 14));
  for (let pm = 0; pm < 4; pm++) {
    const cloud = new THREE.Mesh(paintMistGeo, paintMistMat);
    cloud.position.set(-0.9 + pm * 0.6, 1.4, pm % 2 === 0 ? -0.45 : 0.45);
    boothGrp.add(cloud);
    paintMistClouds.push(cloud);
  }
  const buildAtomizer = (az: number) => {
    const aGrp = new THREE.Group();
    aGrp.position.set(0, 1.55, az);
    const arm = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.16, 0.16, 0.55, 2, 0.02)),
      matRobotBody
    );
    const bell = new THREE.Mesh(track(new THREE.ConeGeometry(0.08, 0.14, 14)), matChrome);
    bell.rotation.x = az < 0 ? Math.PI / 2 : -Math.PI / 2;
    bell.position.z = az < 0 ? 0.32 : -0.32;
    const cone = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.28, 0.55, 14, 1, true)),
      sprayConeMat
    );
    cone.rotation.x = az < 0 ? -Math.PI / 2 : Math.PI / 2;
    cone.position.z = az < 0 ? 0.62 : -0.62;
    aGrp.add(arm, bell, cone);
    boothGrp.add(aGrp);
    return aGrp;
  };
  const atomizerL = buildAtomizer(-0.98);
  const atomizerR = buildAtomizer(0.98);
  group.add(boothGrp);

  // Glowing Infrared Cure Oven (X = +12.2, Z = -3.8)
  const ovenGrp = new THREE.Group();
  ovenGrp.position.set(12.2, 0, AISLE_1_Z);
  const ovenWallGeo = track(new RoundedBoxGeometry(2.65, 2.25, 0.14, 2, 0.02));
  for (const oz of [-1.18, 1.18]) {
    const w = new THREE.Mesh(ovenWallGeo, hallMats.galvTrayMat);
    w.position.set(0, 1.55, oz);
    ovenGrp.add(w);
  }
  const ovenRoof = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.68, 0.18, 2.5, 2, 0.02)),
    matDarkFrame
  );
  ovenRoof.position.set(0, 2.68, 0);
  const irLampMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xf97316,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    })
  );
  const irHeatMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const irHeatGeo = track(new THREE.PlaneGeometry(2.3, 1.35));
  for (const oz of [-0.78, 0.78]) {
    const h = new THREE.Mesh(irHeatGeo, irHeatMat);
    h.position.set(0, 1.68, oz);
    ovenGrp.add(h);
  }
  const irTubeGeo = track(new THREE.CylinderGeometry(0.035, 0.035, 2.25, 10));
  irTubeGeo.rotateZ(Math.PI / 2);
  for (const oz of [-0.95, 0.95]) {
    for (const oy of [1.28, 1.68, 2.08]) {
      const lamp = new THREE.Mesh(irTubeGeo, irLampMat);
      lamp.position.set(0, oy, oz);
      ovenGrp.add(lamp);
    }
  }
  ovenGrp.add(ovenRoof);
  group.add(ovenGrp);

  // =========================================================================
  // 3. CORNER TURN 1: TURNTABLES (TT-1A, TT-1B) & SCISSOR LIFT (SL-201)
  // =========================================================================
  const buildTurntable = (tx: number, tz: number, deckY: number) => {
    const ttGrp = new THREE.Group();
    ttGrp.position.set(tx, 0, tz);
    const ped = new THREE.Mesh(
      track(createTurnedPedestalGeometry(1.2, 0.96, Math.max(0.42, deckY - 0.22))),
      matCastIron
    );
    ped.castShadow = true;
    ttGrp.add(ped);

    const slew = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.12, 1.12, 0.11, 32)),
      matBrushedSteel
    );
    slew.position.y = deckY - 0.17;
    ttGrp.add(slew);

    const deck = new THREE.Group();
    deck.position.y = deckY - 0.07;
    const plate = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.22, 1.22, 0.1, 36)),
      matDarkFrame
    );
    deck.add(plate);
    const sideGeo = track(new RoundedBoxGeometry(2.14, 0.18, 0.09, 3, 0.02));
    for (const sz of [-0.8, 0.8]) {
      const s = new THREE.Mesh(sideGeo, convMats.blueSlottedPost);
      s.position.set(0, 0.06, sz);
      deck.add(s);
    }
    const rGeo = track(createGroovedRollerGeometry(0.05, 1.44));
    for (let rx = -0.84; rx <= 0.84; rx += 0.24) {
      const r = new THREE.Mesh(rGeo, matBrushedSteel);
      r.position.set(rx, 0.07, 0);
      deck.add(r);
    }
    ttGrp.add(deck);
    group.add(ttGrp);
    return deck;
  };

  const turn1ADeck = buildTurntable(TURN_EAST_X, AISLE_1_Z, SERPENTINE_Y_LOW);
  const turn1BDeck = buildTurntable(TURN_EAST_X, AISLE_2_Z, SERPENTINE_Y_EMS);

  // Scissor Lift SL-201 at Corner Turn 1 (X = +15.0, Z = +0.2, rotated along Z)
  const liftGrp = new THREE.Group();
  liftGrp.position.set(TURN_EAST_X, 0, 0.2);
  liftGrp.rotation.y = Math.PI / 2;

  const liftBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.45, 0.14, 1.78, 3, 0.025)),
    matCastIron
  );
  liftBase.position.y = 0.07;
  liftGrp.add(liftBase);

  const hpuTank = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.58, 0.45, 0.42, 3, 0.03)),
    matMotorBlue
  );
  hpuTank.position.set(-0.85, 0.225, -1.38);
  const hpuMotor = createFinnedMotorGroup(matMotorBlue, matCastIron, matChrome, track);
  hpuMotor.scale.setScalar(0.52);
  hpuMotor.position.set(-0.85, 0.58, -1.38);
  liftGrp.add(hpuTank, hpuMotor);

  const hpuGauge = createPressureDialGauge(
    'HYD BAR',
    maxAnisotropy,
    matDarkFrame,
    matBrushedSteel,
    0xf59e0b,
    track
  );
  hpuGauge.group.position.set(-0.85, 0.3, -1.16);
  liftGrp.add(hpuGauge.group);

  const cylBarrelGeo = track(new THREE.CylinderGeometry(0.08, 0.088, 0.86, 16));
  const pistonRodGeo = track(new THREE.CylinderGeometry(0.046, 0.046, 0.98, 16));
  const liftPistons: THREE.Mesh[] = [];
  for (const sz of [-0.4, 0.4]) {
    const barrel = new THREE.Mesh(cylBarrelGeo, matSafetyYellow);
    barrel.position.set(-0.32, 0.52, sz);
    barrel.rotation.z = -0.6;
    const rod = new THREE.Mesh(pistonRodGeo, matChrome);
    rod.position.set(0.05, 1.02, sz);
    rod.rotation.z = -0.6;
    liftPistons.push(rod);
    liftGrp.add(barrel, rod);
  }

  const armLinkGeo = track(createTaperedCastLinkGeometry(SERPENTINE_SCISSOR_SPAN, 0.075, 0.075, 0.055));
  armLinkGeo.translate(0, -SERPENTINE_SCISSOR_SPAN / 2, 0);
  armLinkGeo.rotateZ(Math.PI / 2);
  const scissorArmsA: THREE.Mesh[] = [];
  const scissorArmsB: THREE.Mesh[] = [];
  for (const sz of [-0.64, 0.64]) {
    const armA = new THREE.Mesh(armLinkGeo, matSafetyYellow);
    armA.position.set(0, 0.9, sz);
    const armB = new THREE.Mesh(armLinkGeo, convMats.blueSlottedPost);
    armB.position.set(0, 0.9, sz * 0.84);
    liftGrp.add(armA, armB);
    scissorArmsA.push(armA);
    scissorArmsB.push(armB);
  }
  const pivotAxle = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.04, 0.04, 1.38, 12)),
    matBrass
  );
  pivotAxle.rotation.x = Math.PI / 2;
  pivotAxle.position.set(0, 0, 0.64);
  scissorArmsA[0].add(pivotAxle);

  const liftDeck = new THREE.Group();
  liftDeck.position.y = SERPENTINE_Y_LOW;
  buildSimReadyConveyorSegment(liftDeck, convMats, track, -1.16, 1.16, 0, 0, 1.66, {
    withLegs: false,
    withElectrical: false,
    withUprightGuides: false,
  });
  const deckFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.34, 0.14, 1.62, 3, 0.025)),
    matDarkFrame
  );
  deckFrame.position.y = -0.1;
  const deckSkirt = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.38, 0.07, 1.7, 2, 0.015)),
    matHazard
  );
  deckSkirt.position.y = -0.17;
  const liftRollerGeo = track(createGroovedRollerGeometry(0.052, 1.46));
  for (let rx = -0.96; rx <= 0.96; rx += 0.24) {
    const r = new THREE.Mesh(liftRollerGeo, matBrushedSteel);
    r.position.set(rx, 0, 0);
    liftDeck.add(r);
  }
  liftDeck.add(deckFrame, deckSkirt);
  liftGrp.add(liftDeck);

  // Articulated Igus-Style Energy Drag Chain along Scissor Lift SL-201 stroke
  const liftDragLinks: THREE.Mesh[] = [];
  const dragLinkGeo = track(new RoundedBoxGeometry(0.075, 0.06, 0.16, 2, 0.008));
  for (let dl = 0; dl < 7; dl++) {
    const link = new THREE.Mesh(dragLinkGeo, matDarkFrame);
    link.position.set(0.85, 0.25 + dl * 0.12, 0.72);
    liftGrp.add(link);
    liftDragLinks.push(link);
  }

  // 270° Floor Safety Laser Area Scanner guarding Corner Turn 1 Scissor Lift
  const lidarFanLiftMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const liftLidarBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.14, 0.18, 0.14, 2, 0.02)),
    matSafetyYellow
  );
  liftLidarBody.position.set(0, 0.12, 1.25);
  const liftLidarFan = new THREE.Mesh(
    track(new THREE.RingGeometry(0.12, 1.48, 24, 1, Math.PI * 0.75, Math.PI * 1.5)),
    lidarFanLiftMat
  );
  liftLidarFan.rotation.x = -Math.PI / 2;
  liftLidarFan.position.set(0, 0.022, 1.25);
  liftGrp.add(liftLidarBody, liftLidarFan);

  group.add(liftGrp);

  // =========================================================================
  // 4. AISLE 2 STATIONS (Z = +4.2, moving East -> West X: +15.0 -> -15.0)
  // =========================================================================
  // A) Overhead EMS Carrier Section (X: +15.0 -> +4.2, Rail Y = 4.65) & 3 Underbody Technicians
  const EMS_RAIL_Y = 4.65;
  const emsFloorZone = new THREE.Mesh(
    track(new THREE.PlaneGeometry(9.6, 2.35)),
    hallMats.walkwayGreenMat
  );
  emsFloorZone.rotation.x = -Math.PI / 2;
  emsFloorZone.position.set(9.8, 0.014, AISLE_2_Z);
  group.add(emsFloorZone);

  const pitLedStrip = new THREE.Mesh(
    track(new RoundedBoxGeometry(8.6, 0.03, 0.22, 2, 0.008)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0xbae6fd,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    )
  );
  pitLedStrip.position.set(9.8, 0.022, AISLE_2_Z);
  group.add(pitLedStrip);

  const emsColGeo = track(new RoundedBoxGeometry(0.18, EMS_RAIL_Y + 0.15, 0.18, 2, 0.02));
  const emsCrossGeo = track(new RoundedBoxGeometry(0.2, 0.22, 2.9, 2, 0.02));
  for (const px of [1.8, 5.8, 10.2, 15.6]) {
    for (const pz of [AISLE_2_Z - 1.35, AISLE_2_Z + 1.35]) {
      const col = new THREE.Mesh(emsColGeo, matDarkFrame);
      col.position.set(px, (EMS_RAIL_Y + 0.15) * 0.5, pz);
      col.castShadow = true;
      group.add(col);
    }
    const cross = new THREE.Mesh(emsCrossGeo, matDarkFrame);
    cross.position.set(px, EMS_RAIL_Y + 0.18, AISLE_2_Z);
    group.add(cross);
  }
  const emsRailGeo = track(createIBeamGeometry(14.6, 0.24, 0.18));
  emsRailGeo.rotateY(Math.PI / 2);
  const emsRail = new THREE.Mesh(emsRailGeo, matSafetyYellow);
  emsRail.position.set(8.8, EMS_RAIL_Y, AISLE_2_Z);
  group.add(emsRail);

  // Synced EMS Overhead C-Hooks with Telescopic Drop Cradle (tracks cars from Turn 1B +15.0 through Drop onto Aisle 2 conveyor at +2.5)
  const emsHookGroups: THREE.Group[] = [];
  const emsDropCradles: THREE.Group[] = [];
  const outerSleeveGeo = track(new RoundedBoxGeometry(0.14, 1.08, 0.14, 2, 0.015));
  const innerShaftGeo = track(new THREE.CylinderGeometry(0.042, 0.042, 1.35, 12));
  const dropStrutGeo = track(new RoundedBoxGeometry(0.11, 1.56, 0.11, 2, 0.015));
  const cradleArmGeo = track(new RoundedBoxGeometry(0.12, 0.1, 1.38, 2, 0.015));
  const skidShoeGeo = track(new RoundedBoxGeometry(1.75, 0.08, 0.1, 2, 0.015));
  for (let h = 0; h < 3; h++) {
    const trolley = new THREE.Group();
    trolley.position.set(11.0, EMS_RAIL_Y, AISLE_2_Z);
    const driveUnit = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.92, 0.24, 0.38, 3, 0.03)),
      hallMats.stillageBlueMat
    );
    driveUnit.position.y = -0.14;
    trolley.add(driveUnit);

    // Fixed telescopic guide sleeves hanging under drive carriage
    for (const sx of [-0.62, 0.62]) {
      const sleeve = new THREE.Mesh(outerSleeveGeo, matDarkFrame);
      sleeve.position.set(sx, -0.7, -1.0);
      trolley.add(sleeve);
    }

    // Animated Telescopic Drop Cradle (lowers car vertically onto Aisle 2 conveyor at X = +2.5)
    const dropCradle = new THREE.Group();
    const yokeBar = new THREE.Mesh(
      track(new RoundedBoxGeometry(1.38, 0.1, 0.14, 2, 0.015)),
      matSafetyYellow
    );
    yokeBar.position.set(0, -1.16, -1.0);
    dropCradle.add(yokeBar);

    for (const sx of [-0.62, 0.62]) {
      const shaft = new THREE.Mesh(innerShaftGeo, matChrome);
      shaft.position.set(sx, -0.52, -1.0);
      const topArm = new THREE.Mesh(cradleArmGeo, matSafetyYellow);
      topArm.position.set(sx, -1.16, -0.35);
      const drop = new THREE.Mesh(dropStrutGeo, matSafetyYellow);
      drop.position.set(sx, -1.89, -1.0);
      const botArm = new THREE.Mesh(cradleArmGeo, matSafetyYellow);
      botArm.position.set(sx, -2.62, -0.35);
      dropCradle.add(shaft, topArm, drop, botArm);
    }
    for (const sz of [-0.42, 0.42]) {
      const shoe = new THREE.Mesh(skidShoeGeo, matCastIron);
      shoe.position.set(0, -2.65, sz);
      dropCradle.add(shoe);
    }

    trolley.add(dropCradle);
    trolley.visible = false;
    group.add(trolley);
    emsHookGroups.push(trolley);
    emsDropCradles.push(dropCradle);
  }

  // 3 Underbody Technicians standing beneath suspended EMS cars (X = 12.2, 10.0, 7.8)
  const underbodyTechs: SerpentinePlantHandles['underbodyTechs'] = [];
  const pantsMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.04 })
  );
  const jacketMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7, metalness: 0.06 })
  );
  const bumpCapMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.28, clearcoat: 0.45 })
  );
  const tBootGeo = track(new RoundedBoxGeometry(0.11, 0.085, 0.22, 2, 0.02));
  const tLegGeo = track(new THREE.CapsuleGeometry(0.06, 0.62, 6, 10));
  const tArmGeo = track(new THREE.CapsuleGeometry(0.042, 0.44, 6, 10));
  [
    [12.2, 0xc68e6b],
    [10.0, 0xb67b58],
    [7.8, 0xd19c7b],
  ].forEach(([tx, skin], idx) => {
    const tRoot = new THREE.Group();
    const skinMat = track(
      new THREE.MeshStandardMaterial({ color: skin, roughness: 0.65, metalness: 0.02 })
    );
    for (const lx of [-0.105, 0.105]) {
      const boot = new THREE.Mesh(tBootGeo, matDarkFrame);
      boot.position.set(lx, 0.042, 0.03);
      const leg = new THREE.Mesh(tLegGeo, pantsMat);
      leg.position.set(lx, 0.46, 0);
      tRoot.add(boot, leg);
    }
    const torso = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.36, 0.48, 0.21, 3, 0.04)),
      jacketMat
    );
    torso.position.y = 1.1;
    const head = new THREE.Group();
    head.position.set(0, 1.4, 0.02);
    head.rotation.x = -0.38;
    const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.098, 12, 10)), skinMat);
    skull.position.y = 0.12;
    const bump = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.108, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      bumpCapMat
    );
    bump.position.y = 0.15;
    head.add(skull, bump);
    const leftArm = new THREE.Group();
    leftArm.position.set(0.22, 1.32, 0);
    const lMesh = new THREE.Mesh(tArmGeo, jacketMat);
    lMesh.position.y = 0.22;
    leftArm.add(lMesh);
    const rightArm = new THREE.Group();
    rightArm.position.set(-0.22, 1.32, 0);
    const rMesh = new THREE.Mesh(tArmGeo, jacketMat);
    rMesh.position.y = 0.22;
    const nutGun = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.05, 0.18, 0.09, 2, 0.01)),
      matBrushedSteel
    );
    nutGun.position.set(0, 0.5, 0.02);
    rightArm.add(rMesh, nutGun);
    tRoot.add(torso, head, leftArm, rightArm);
    tRoot.position.set(tx, 0, AISLE_2_Z + (idx % 2 === 0 ? 0.14 : -0.14));
    tRoot.rotation.y = idx % 2 === 0 ? Math.PI * 0.15 : -Math.PI * 0.85;
    group.add(tRoot);
    underbodyTechs.push({ root: tRoot, leftArm, rightArm, head });
  });

  // B) EV Battery-Pack Marriage AGV Cell (X = +5.2, Z = +4.2) with grounded wheels & telescopic hydraulic lift column
  const marGrp = new THREE.Group();
  marGrp.position.set(5.2, 0, AISLE_2_Z);

  const marTrackPad = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.4, 0.024, 1.5, 2, 0.008)),
    matCastIron
  );
  marTrackPad.position.y = 0.012;
  marTrackPad.receiveShadow = true;
  marGrp.add(marTrackPad);

  const agvWheelGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 16));
  agvWheelGeo.rotateX(Math.PI / 2);
  const agvHubGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.11, 12));
  agvHubGeo.rotateX(Math.PI / 2);
  for (const wx of [-0.62, 0.62]) {
    for (const wz of [-0.48, 0.48]) {
      const w = new THREE.Mesh(agvWheelGeo, matRubber);
      w.position.set(wx, 0.11, wz);
      const hub = new THREE.Mesh(agvHubGeo, matBrushedSteel);
      hub.position.set(wx, 0.11, wz);
      marGrp.add(w, hub);
    }
  }
  const marAxleFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.52, 0.08, 1.06, 2, 0.015)),
    matDarkFrame
  );
  marAxleFrame.position.y = 0.14;
  marGrp.add(marAxleFrame);

  const marAgv = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.75, 0.22, 1.15, 3, 0.04)),
    hallMats.forkliftOrangeMat
  );
  marAgv.position.set(0, 0.27, 0);
  marAgv.castShadow = true;

  const marHydBarrel = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.16, 0.18, 0.24, 18)),
    matDarkFrame
  );
  marHydBarrel.position.set(0, 0.46, 0);
  marGrp.add(marAgv, marHydBarrel);

  // Animated Telescopic Hydraulic Column + Twin Chrome Guide Rods (spans seamlessly between AGV chassis and lift cradle)
  const marLiftColumn = new THREE.Group();
  marLiftColumn.position.set(0, 0.38, 0);
  const marCenterRam = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.12, 1.0, 16)),
    matChrome
  );
  marCenterRam.position.y = 0.5;
  const marGuideRodGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 1.0, 10));
  for (const gx of [-0.46, 0.46]) {
    const rod = new THREE.Mesh(marGuideRodGeo, matChrome);
    rod.position.set(gx, 0.5, 0);
    marLiftColumn.add(rod);
  }
  marLiftColumn.add(marCenterRam);
  marLiftColumn.scale.y = 0.18;
  marGrp.add(marLiftColumn);

  const batteryLift = new THREE.Group();
  batteryLift.position.set(0, 0.62, 0);
  const battCradleBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.44, 0.07, 0.88, 2, 0.015)),
    matSafetyYellow
  );
  battCradleBase.position.y = -0.055;
  const battTray = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.36, 0.14, 0.78, 2, 0.02)),
    matCastIron
  );
  const hvBus = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.05, 0.05, 0.14, 2, 0.01)),
    matHvOrange
  );
  hvBus.position.y = 0.085;
  const motorPod = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 14)),
    matBrushedSteel
  );
  motorPod.rotation.x = Math.PI / 2;
  motorPod.position.set(0.45, 0.08, 0);

  batteryLift.add(battCradleBase, battTray, hvBus, motorPod);
  marGrp.add(batteryLift);

  // Articulated Energy Cable Loop beside Marriage AGV lift column + 270° Safety Laser Area Scanner
  const agvDragLoop = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.24, 0.028, 8, 18, Math.PI)),
    matDarkFrame
  );
  agvDragLoop.rotation.z = -Math.PI / 2;
  agvDragLoop.position.set(-0.62, 0.56, 0.18);
  marGrp.add(agvDragLoop);

  const lidarFanAgvMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const agvLidarHead = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.14, 0.18, 0.14, 2, 0.02)),
    matSafetyYellow
  );
  agvLidarHead.position.set(-1.35, 0.12, -1.05);
  const agvLidarFan = new THREE.Mesh(
    track(new THREE.RingGeometry(0.12, 1.55, 24, 1, -Math.PI * 0.25, Math.PI * 1.5)),
    lidarFanAgvMat
  );
  agvLidarFan.rotation.x = -Math.PI / 2;
  agvLidarFan.position.set(-1.35, 0.022, -1.05);
  marGrp.add(agvLidarHead, agvLidarFan);

  group.add(marGrp);

  // C) Zero-G Cockpit Decking Arm (X = -0.5, Z = +4.2) & Robotic Vacuum Windshield Glazer (X = -4.8, Z = +4.2)
  const cockGrp = new THREE.Group();
  cockGrp.position.set(-0.5, 0, AISLE_2_Z);
  const cockCol = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.14, 2.75, 16)),
    matSafetyYellow
  );
  cockCol.position.set(-0.6, 1.375, -1.65);
  const cockCart = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.05, 0.65, 0.78, 2, 0.02)),
    hallMats.stillageBlueMat
  );
  cockCart.position.set(0.45, 0.325, -1.75);
  const cockpitArm = new THREE.Group();
  cockpitArm.position.set(-0.6, 2.68, -1.65);
  const cBoom = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.14, 0.14, 1.85, 2, 0.015)),
    matDarkFrame
  );
  cBoom.position.set(0, 0, 0.85);
  const cDrop = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.03, 0.03, 0.92, 10)),
    matBrushedSteel
  );
  cDrop.position.set(0, -0.45, 1.65);
  const cockpitModule = new THREE.Group();
  cockpitModule.position.set(0, -0.96, 1.65);
  const dashBeam = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.26, 0.2, 0.68, 2, 0.02)),
    matCastIron
  );
  const seatGeo = track(new RoundedBoxGeometry(0.22, 0.28, 0.2, 2, 0.02));
  const seatL = new THREE.Mesh(seatGeo, matDarkFrame);
  seatL.position.set(-0.22, -0.05, -0.16);
  const seatR = new THREE.Mesh(seatGeo, matDarkFrame);
  seatR.position.set(-0.22, -0.05, 0.16);
  cockpitModule.add(dashBeam, seatL, seatR);
  cockpitArm.add(cBoom, cDrop, cockpitModule);
  cockGrp.add(cockCol, cockCart, cockpitArm);
  group.add(cockGrp);

  const glazingGrp = new THREE.Group();
  glazingGrp.position.set(-4.8, 0, AISLE_2_Z + 1.55);
  const glassRack = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.95, 0.12, 0.65, 2, 0.015)),
    hallMats.stillageBlueMat
  );
  glassRack.position.set(-0.95, 0.06, 0);
  const spareGlass = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.42, 0.64, 0.018, 2, 0.008)),
    carMatsSilver.glass
  );
  spareGlass.position.set(-0.95, 0.45, 0);
  spareGlass.rotation.x = 0.18;
  const glazingPed = new THREE.Mesh(
    track(createTurnedPedestalGeometry(0.38, 0.28, 0.72)),
    matCastIron
  );
  const glazingBase = new THREE.Group();
  glazingBase.position.y = 0.72;
  const gBoom = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.12, 0.12, 1.55, 2, 0.015)),
    matSafetyYellow
  );
  gBoom.position.set(0, 1.05, -0.68);
  const gDrop = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 10)),
    matBrushedSteel
  );
  gDrop.position.set(0, 0.84, -1.35);
  const gFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.38, 0.04, 0.52, 2, 0.01)),
    hallMats.airPipeBlueMat
  );
  gFrame.position.set(0, 0.62, -1.35);
  const glazingGlass = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.42, 0.018, 0.62, 2, 0.008)),
    carMatsSilver.glass
  );
  glazingGlass.position.set(0, 0.58, -1.35);
  glazingBase.add(gBoom, gDrop, gFrame, glazingGlass);
  glazingGrp.add(glassRack, spareGlass, glazingPed, glazingBase);

  // Heated Urethane Structural Adhesive Drum Supply & Pneumatic Follower-Plate Pump (-3.2, 0, AISLE_2_Z + 1.85)
  const urethaneGrp = new THREE.Group();
  urethaneGrp.position.set(1.6, 0, 0.32);
  const uPallet = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.86, 0.08, 0.86, 2, 0.01)),
    matCastIron
  );
  uPallet.position.y = 0.04;
  const redDrumMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.25 })
  );
  const uDrum = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.28, 0.28, 0.86, 18)),
    redDrumMat
  );
  uDrum.position.y = 0.51;
  const uPostGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 1.48, 8));
  for (const px of [-0.32, 0.32]) {
    const p = new THREE.Mesh(uPostGeo, matBrushedSteel);
    p.position.set(px, 0.82, 0);
    urethaneGrp.add(p);
  }
  const uPumpTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.76, 0.14, 0.24, 2, 0.015)),
    matSafetyYellow
  );
  uPumpTop.position.set(0, 1.56, 0);
  const uHosePts = [
    new THREE.Vector3(0, 1.62, 0),
    new THREE.Vector3(-0.78, 1.88, -0.15),
    new THREE.Vector3(-1.55, 0.72, -0.32),
  ];
  const uHose = new THREE.Mesh(
    track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(uHosePts), 14, 0.022, 6, false)),
    matDarkFrame
  );
  urethaneGrp.add(uPallet, uDrum, uPumpTop, uHose);
  glazingGrp.add(urethaneGrp);

  group.add(glazingGrp);

  // D) Twin Nutrunner Wheel Mounting Cell + Gravity Chutes (X = -11.0, Z = +4.2)
  const wheelCellGrp = new THREE.Group();
  wheelCellGrp.position.set(-11.0, 0, AISLE_2_Z);
  const chuteRackGeo = track(new RoundedBoxGeometry(1.1, 2.25, 0.48, 2, 0.02));
  const spareTireGeo = track(new THREE.CylinderGeometry(0.165, 0.165, 0.125, 18));
  spareTireGeo.rotateX(Math.PI / 2);
  for (const wz of [-1.48, 1.48]) {
    const rack = new THREE.Mesh(chuteRackGeo, matCastIron);
    rack.position.set(0, 1.125, wz);
    rack.castShadow = true;
    wheelCellGrp.add(rack);
    for (let t = 0; t < 4; t++) {
      const tire = new THREE.Mesh(spareTireGeo, carMatsSilver.rubber);
      tire.position.set(-0.24 + t * 0.16, 1.85 - t * 0.16, wz);
      wheelCellGrp.add(tire);
    }
  }
  const wheelTorqueRingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.15,
      roughness: 0.25,
    })
  );
  const torqueRingGeo = track(new THREE.TorusGeometry(0.145, 0.02, 10, 20));
  const buildNutrunner = (sideSign: 1 | -1) => {
    const armGrp = new THREE.Group();
    armGrp.position.set(0, 1.24, sideSign * 1.14);
    const housing = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.55, 0.34, 0.36, 3, 0.03)),
      matSafetyYellow
    );
    const spinner = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 16)),
      matBrushedSteel
    );
    spinner.rotation.x = Math.PI / 2;
    spinner.position.z = -sideSign * 0.24;
    const torqueRing = new THREE.Mesh(torqueRingGeo, wheelTorqueRingMat);
    torqueRing.position.z = -sideSign * 0.22;
    armGrp.add(housing, spinner, torqueRing);
    wheelCellGrp.add(armGrp);
    return { armGrp, spinner };
  };
  const wheelL = buildNutrunner(-1);
  const wheelR = buildNutrunner(1);

  // Articulated Drag Chains behind Twin Nutrunner Arms
  const wheelDragLinksL: THREE.Mesh[] = [];
  const wheelDragLinksR: THREE.Mesh[] = [];
  const nutDragGeo = track(new RoundedBoxGeometry(0.08, 0.055, 0.12, 1, 0.008));
  for (let dl = 0; dl < 4; dl++) {
    const linkL = new THREE.Mesh(nutDragGeo, matDarkFrame);
    linkL.position.set(0.26, 1.24, -1.48 + dl * 0.09);
    const linkR = new THREE.Mesh(nutDragGeo, matDarkFrame);
    linkR.position.set(0.26, 1.24, 1.48 - dl * 0.09);
    wheelCellGrp.add(linkL, linkR);
    wheelDragLinksL.push(linkL);
    wheelDragLinksR.push(linkR);
  }

  // Zero-Gravity Torque Pantograph Arm near Aisle 2 Trim (-7.8, Z = AISLE_2_Z - 1.55)
  const trimTorquePed = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.085, 2.35, 12)),
    matSafetyYellow
  );
  trimTorquePed.position.set(3.2, 1.175, -1.55);
  const trimTorqueArm = new THREE.Group();
  trimTorqueArm.position.set(3.2, 2.32, -1.55);
  const pantoBoom = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.09, 0.09, 1.25, 2, 0.012)),
    matDarkFrame
  );
  pantoBoom.position.set(0, 0, 0.58);
  const pantoDrop = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.018, 0.018, 0.65, 8)),
    matChrome
  );
  pantoDrop.position.set(0, -0.32, 1.15);
  const pantoTool = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.08, 0.16, 0.12, 1, 0.01)),
    matMotorBlue
  );
  pantoTool.position.set(0, -0.68, 1.15);
  trimTorqueArm.add(pantoBoom, pantoDrop, pantoTool);
  wheelCellGrp.add(trimTorquePed, trimTorqueArm);

  // Digital Torque-Audit Master Cart beside Nutrunner Cell Exit (-12.6, 0, AISLE_2_Z + 1.75)
  const auditCart = new THREE.Group();
  auditCart.position.set(-1.6, 0, 1.75);
  const acBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.76, 0.84, 0.52, 2, 0.02)),
    matMotorBlue
  );
  acBody.position.y = 0.48;
  const acTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.8, 0.05, 0.56, 2, 0.01)),
    matDarkFrame
  );
  acTop.position.y = 0.92;
  const acTransducer = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.08, 0.14, 14)),
    matBrushedSteel
  );
  acTransducer.position.set(-0.2, 1.02, 0);
  const acScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.36, 0.18)),
    track(new THREE.MeshBasicMaterial({ map: track(createTorqueAuditDisplayTexture(maxAnisotropy)) }))
  );
  acScreen.rotation.y = Math.PI;
  acScreen.position.set(0.18, 1.12, -0.18);
  const acTower = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 10)),
    wheelTorqueRingMat
  );
  acTower.position.set(0.32, 1.05, 0.18);
  auditCart.add(acBody, acTop, acTransducer, acScreen, acTower);
  wheelCellGrp.add(auditCart);

  group.add(wheelCellGrp);

  // =========================================================================
  // 5. CORNER TURN 2: POP-UP TRANSFER & TURNTABLE (X = -15.0, Z: 4.2 -> 12.2)
  // =========================================================================
  const popUpGrp = new THREE.Group();
  popUpGrp.position.set(TURN_WEST_X, 0, AISLE_2_Z);
  const puPed = new THREE.Mesh(
    track(createTurnedPedestalGeometry(1.18, 0.94, 0.68)),
    matCastIron
  );
  popUpGrp.add(puPed);
  const popUpDeck = new THREE.Group();
  popUpDeck.position.y = 0.84;
  const puPlate = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.2, 1.2, 0.1, 36)),
    matDarkFrame
  );
  popUpDeck.add(puPlate);
  const puSideGeo = track(new RoundedBoxGeometry(2.1, 0.18, 0.09, 3, 0.02));
  for (const sz of [-0.8, 0.8]) {
    const s = new THREE.Mesh(puSideGeo, convMats.blueSlottedPost);
    s.position.set(0, 0.06, sz);
    popUpDeck.add(s);
  }
  const popUpCarriage = new THREE.Group();
  popUpCarriage.position.y = 0.02;
  const strandGeo = track(new RoundedBoxGeometry(0.11, 0.09, 1.65, 3, 0.02));
  for (const sx of [-0.62, 0, 0.62]) {
    const st = new THREE.Mesh(strandGeo, matSafetyYellow);
    st.position.set(sx, 0, 0);
    popUpCarriage.add(st);
  }
  popUpDeck.add(popUpCarriage);
  popUpGrp.add(popUpDeck);
  group.add(popUpGrp);

  const turn2BDeck = buildTurntable(TURN_WEST_X, AISLE_3_Z, SERPENTINE_Y_LOW);

  // =========================================================================
  // 6. AISLE 3 STATIONS (Z = +12.2, moving West -> East X: -15.0 -> +17.0)
  // =========================================================================
  // A) Automated Fluid Fill Boom (X = -6.0, Z = +12.2)
  const fillGrp = new THREE.Group();
  fillGrp.position.set(-6.0, 0, AISLE_3_Z);
  const fillPost = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.16, 2.45, 0.16, 2, 0.015)),
    matMotorBlue
  );
  fillPost.position.set(0, 1.225, -1.25);
  const fillBoom = new THREE.Group();
  fillBoom.position.set(0, 2.35, -1.25);
  const fArm = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.14, 0.14, 1.45, 2, 0.015)),
    matSafetyYellow
  );
  fArm.position.set(0, 0, 0.65);
  const fHead = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.26, 0.42, 0.26, 2, 0.02)),
    matCastIron
  );
  fHead.position.set(0, -0.35, 1.25);
  fillBoom.add(fArm, fHead);
  fillGrp.add(fillPost, fillBoom);
  group.add(fillGrp);

  // A2) Monsoon Water-Leak Test Arch (X = -1.6, Z = +12.2)
  const waterGrp = new THREE.Group();
  waterGrp.position.set(-1.6, 0, AISLE_3_Z);
  const wColGeo = track(new RoundedBoxGeometry(0.14, 2.45, 0.18, 2, 0.015));
  for (const wz of [-1.08, 1.08]) {
    const col = new THREE.Mesh(wColGeo, matBrushedSteel);
    col.position.set(0, 1.225, wz);
    col.castShadow = true;
    const pipe = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.032, 0.032, 2.1, 10)),
      hallMats.airPipeBlueMat
    );
    pipe.position.set(0, 1.15, wz * 0.88);
    waterGrp.add(col, pipe);
  }
  const wArchTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.32, 0.16, 2.34, 2, 0.02)),
    matBrushedSteel
  );
  wArchTop.position.set(0, 2.45, 0);
  const wPan = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.75, 0.04, 2.2, 2, 0.01)),
    matCastIron
  );
  wPan.position.set(0, 0.02, 0);
  const rainStreakTex = track(createWaterCurtainTexture(maxAnisotropy, true));
  const waterMistMat = track(
    new THREE.MeshBasicMaterial({
      map: rainStreakTex,
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const waterMistPlanes: THREE.Mesh[] = [];
  const waterCurtainGeo = track(new THREE.PlaneGeometry(1.42, 1.72));
  for (const wz of [-0.72, 0.72]) {
    const wc = new THREE.Mesh(waterCurtainGeo, waterMistMat);
    wc.position.set(0, 1.12, wz);
    waterGrp.add(wc);
    waterMistPlanes.push(wc);
  }
  const topSpray = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.42, 1.65)),
    waterMistMat
  );
  topSpray.rotation.x = Math.PI / 2;
  topSpray.position.set(0, 2.22, 0);

  // Recessed Stainless Floor Trench Grate & Wet Exit Floor Sheen
  const trenchGrateGeo = track(new RoundedBoxGeometry(1.62, 0.015, 0.05, 1, 0.004));
  for (let tz = -0.82; tz <= 0.82; tz += 0.2) {
    const tg = new THREE.Mesh(trenchGrateGeo, matBrushedSteel);
    tg.position.set(0, 0.045, tz);
    waterGrp.add(tg);
  }
  const wetExitSheen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.3, 1.46)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        roughness: 0.18,
        metalness: 0.1,
        clearcoat: 0.45,
        clearcoatRoughness: 0.18,
        envMapIntensity: 0.38,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      })
    )
  );
  wetExitSheen.rotation.x = -Math.PI / 2;
  wetExitSheen.position.set(1.85, 0.042, 0);
  waterGrp.add(wArchTop, wPan, topSpray, wetExitSheen);
  waterMistPlanes.push(topSpray);
  group.add(waterGrp);

  // B) End-of-Line (EOL) Roller Dynamometer & Retractable Headlamp Target Board (X = +2.8, Z = +12.2)
  const dynoGrp = new THREE.Group();
  dynoGrp.position.set(2.8, 0, AISLE_3_Z);
  const dynoBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.65, 0.1, 1.65, 2, 0.02)),
    matCastIron
  );
  dynoBase.position.y = 0.05;
  dynoGrp.add(dynoBase);

  const dynoRollers: THREE.Mesh[] = [];
  const dynoRollerGeo = track(new THREE.CylinderGeometry(0.095, 0.095, 1.28, 18));
  dynoRollerGeo.rotateX(Math.PI / 2);
  for (const rx of [-0.66, -0.38, 0.38, 0.66]) {
    const dr = new THREE.Mesh(dynoRollerGeo, matChrome);
    dr.position.set(rx, 0.08, 0);
    dynoGrp.add(dr);
    dynoRollers.push(dr);
  }

  // Twin 3D Laser Wheel-Alignment Sensor Pods flanking the Dyno (Z = ±1.32)
  const alignLaserMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const alignLaserFans: THREE.Mesh[] = [];
  const alignPodGeo = track(new RoundedBoxGeometry(0.36, 0.92, 0.28, 2, 0.02));
  const alignFanGeo = track(new THREE.PlaneGeometry(1.55, 0.42));
  for (const az of [-1.32, 1.32]) {
    const pod = new THREE.Mesh(alignPodGeo, matDarkFrame);
    pod.position.set(0, 0.46, az);
    const visor = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.28, 0.16, 0.06, 2, 0.01)),
      matSafetyYellow
    );
    visor.position.set(0, 0.72, az > 0 ? az - 0.14 : az + 0.14);
    const laserFan = new THREE.Mesh(alignFanGeo, alignLaserMat);
    laserFan.position.set(0, 0.44, az * 0.52);
    dynoGrp.add(pod, visor, laserFan);
    alignLaserFans.push(laserFan);
  }

  // Retractable Overhead Portal Carrying the Calibrated Headlamp Alignment Screen (X = +5.4)
  const dynoPortalPostGeo = track(new RoundedBoxGeometry(0.14, 2.8, 0.14, 2, 0.015));
  for (const pz of [-1.25, 1.25]) {
    const p = new THREE.Mesh(dynoPortalPostGeo, matDarkFrame);
    p.position.set(2.55, 1.4, pz);
    dynoGrp.add(p);
  }
  const dynoPortalCross = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.2, 0.16, 2.68, 2, 0.02)),
    matSafetyYellow
  );
  dynoPortalCross.position.set(2.55, 2.75, 0);
  dynoGrp.add(dynoPortalCross);

  const dynoTargetArm = new THREE.Group();
  dynoTargetArm.position.set(2.55, 2.65, 0);
  const targetTex = track(createHeadlampTargetTexture(maxAnisotropy));
  const targetFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.12, 1.15, 1.65, 2, 0.02)),
    matDarkFrame
  );
  targetFrame.position.set(0, -1.75, 0);
  const targetFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.52, 1.02)),
    track(new THREE.MeshBasicMaterial({ map: targetTex }))
  );
  targetFace.rotation.y = -Math.PI / 2;
  targetFace.position.set(-0.07, -1.75, 0);
  dynoTargetArm.add(targetFrame, targetFace);

  // Overhead Flexible Exhaust/Vent Extraction Snorkel Boom at Dyno
  const dynoSnorkelPivot = new THREE.Group();
  dynoSnorkelPivot.position.set(-1.35, 2.55, -0.95);
  const snorkelTube = new THREE.Mesh(
    track(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.28, -0.82, 0.35),
          new THREE.Vector3(0.55, -1.65, 0.68),
        ]),
        14,
        0.06,
        8,
        false
      )
    ),
    matDarkFrame
  );
  const snorkelNozzle = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.065, 0.22, 12)),
    matBrushedSteel
  );
  snorkelNozzle.position.set(0.58, -1.75, 0.72);
  snorkelNozzle.rotation.z = -0.38;
  dynoSnorkelPivot.add(snorkelTube, snorkelNozzle);

  dynoGrp.add(dynoTargetArm, dynoSnorkelPivot);

  group.add(dynoGrp);

  // C) Final Quality Gate Inspection Light Arch (X = +9.5, Z = +12.2) & Shipping Bay Markings (X = +12..+17)
  const gateGrp = new THREE.Group();
  gateGrp.position.set(9.5, 0, AISLE_3_Z);
  const gColGeo = track(new RoundedBoxGeometry(0.16, 2.5, 0.16, 2, 0.02));
  for (const gz of [-1.25, 1.25]) {
    const col = new THREE.Mesh(gColGeo, matDarkFrame);
    col.position.set(0, 1.25, gz);
    gateGrp.add(col);
  }
  const gRoof = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.45, 0.18, 2.68, 2, 0.02)),
    matCastIron
  );
  gRoof.position.set(0, 2.55, 0);
  const gateArchMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xecfccb,
      emissive: 0x76b900,
      emissiveIntensity: 0.72,
      roughness: 0.25,
    })
  );
  const gLed = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.08, 0.06, 2.35, 2, 0.01)),
    gateArchMat
  );
  gLed.position.set(0, 2.42, 0);

  gateGrp.add(gRoof, gLed);
  group.add(gateGrp);

  // Shipping Staging Bay Stripes (X = +11.5 .. +17.5, Z = +12.2)
  const bayMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x76b900,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const bayQuad = new THREE.Mesh(track(new THREE.PlaneGeometry(5.6, 2.4)), bayMat);
  bayQuad.rotation.x = -Math.PI / 2;
  bayQuad.position.set(14.5, 0.016, AISLE_3_Z);
  group.add(bayQuad);

  // Guard Bollards along Corner Turns & Shipping Bay
  const bolGeo = track(new THREE.CapsuleGeometry(0.08, 0.82, 8, 12));
  for (const [bx, bz] of [
    [-16.4, AISLE_1_Z - 1.4],
    [16.4, AISLE_1_Z - 1.4],
    [16.4, AISLE_2_Z + 1.4],
    [-16.4, AISLE_2_Z - 1.4],
    [-16.4, AISLE_3_Z + 1.4],
    [11.8, AISLE_3_Z - 1.4],
    [11.8, AISLE_3_Z + 1.4],
  ] as Array<[number, number]>) {
    const b = new THREE.Mesh(bolGeo, matSafetyYellow);
    b.position.set(bx, 0.48, bz);
    group.add(b);
  }

  // Batch static plant frames, gantries, oven/booth enclosures, and tracks before adding dynamic cars
  const dynamicExclude = new Set<THREE.Object3D>([
    uncoilerDrum,
    pressRam,
    coilStrip,
    biwClampL,
    biwClampR,
    biwRobotA.j1,
    biwRobotB.j1,
    invRobotL.j1,
    invRobotR.j1,
    laserSweepFan,
    vinEtchSpark,
    cmmScanPlane,
    vatFluid,
    ecoatRipple,
    atomizerL,
    atomizerR,
    turn1ADeck,
    turn1BDeck,
    liftDeck,
    hpuGauge.group,
    batteryLift,
    marLiftColumn,
    cockpitArm,
    glazingBase,
    wheelL.armGrp,
    wheelR.armGrp,
    trimTorqueArm,
    popUpDeck,
    turn2BDeck,
    fillBoom,
    dynoTargetArm,
    dynoSnorkelPivot,
    ...ecoatMist,
    ...paintMistClouds,
    ...waterMistPlanes,
    ...alignLaserFans,
    ...fumeWisps,
    ...scrapOffcuts,
    ...liftPistons,
    ...scissorArmsA,
    ...scissorArmsB,
    ...emsHookGroups,
    ...underbodyTechs.map((t) => t.root),
    ...dynoRollers,
    ...liftDragLinks,
    ...wheelDragLinksL,
    ...wheelDragLinksR,
    agvDragLoop,
  ]);
  batchStaticGroup(group, track, dynamicExclude);

  // =========================================================================
  // 7. EIGHT PERSISTENT EVOLVING VEHICLES ALONG THE SERPENTINE TRACK
  // =========================================================================
  const cars: EvolvableCarRig[] = [];
  const carPoses: SerpentineCarPose[] = [];
  for (let i = 0; i < SERPENTINE_CAR_COUNT; i++) {
    const rig = buildEvolvableSerpentineCar(
      i % 2 === 0 ? carMatsSilver : carMatsCobalt,
      matRawSteel,
      matHvOrange,
      track
    );
    group.add(rig.root);
    cars.push(rig);
    carPoses.push({
      x: 0,
      y: 0,
      z: 0,
      rotY: 0,
      scale: 1,
      stage: 'floorpan',
      onSkid: true,
      beamsActive: false,
      wheelSpinRate: 0,
    });
  }

  // Addon #1: Instanced Ballistic Spot-Weld Sparks (1 Draw Call, 64 pooled instances)
  const SPARK_COUNT = 64;
  const sparkGeo = track(new THREE.BoxGeometry(0.014, 0.014, 0.09));
  const sparkMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const spotSparksInstanced = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  spotSparksInstanced.frustumCulled = false;
  spotSparksInstanced.castShadow = false;
  _sparkDummy.scale.set(0, 0, 0);
  _sparkDummy.updateMatrix();
  for (let s = 0; s < SPARK_COUNT; s++) {
    spotSparksInstanced.setMatrixAt(s, _sparkDummy.matrix);
  }
  spotSparksInstanced.instanceMatrix.needsUpdate = true;
  group.add(spotSparksInstanced);
  const sparkPool = {
    pos: new Float32Array(SPARK_COUNT * 3),
    vel: new Float32Array(SPARK_COUNT * 3),
    life: new Float32Array(SPARK_COUNT),
    cursor: 0,
  };

  // Addon #14: Pooled Pneumatic Exhaust Puffs (BIW Clamp, Marriage Lift, Pop-Up Transfer)
  const exhaustPuffs: SerpentinePlantHandles['exhaustPuffs'] = [];
  const puffGeo = track(new THREE.CircleGeometry(0.22, 12));
  const puffSpecs: Array<[number, number, number, number]> = [
    [-9.5, 1.48, AISLE_1_Z - 0.85, -0.3],
    [5.2, 0.56, AISLE_2_Z + 0.55, 0.3],
    [TURN_WEST_X, 0.92, AISLE_2_Z + 0.65, 0.3],
  ];
  for (const [px, py, pz, zSpread] of puffSpecs) {
    const pMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const pGrp = new THREE.Group();
    pGrp.position.set(px, py, pz);
    const pA = new THREE.Mesh(puffGeo, pMat);
    const pB = new THREE.Mesh(puffGeo, pMat);
    pB.rotation.y = Math.PI / 2;
    pB.position.z = zSpread;
    pGrp.add(pA, pB);
    pGrp.visible = false;
    group.add(pGrp);
    exhaustPuffs.push({ group: pGrp, mat: pMat, age: 99, prevActive: false });
  }

  // Addon #18: Pre-Baked Projected Floor VIN & Stage Tags (8 quads, 0 per-frame canvas redraws)
  const stageMeta: Array<[VehicleBuildStage, string, string]> = [
    ['floorpan', 'UNIT · STAMP', '#94a3b8'],
    ['biw', 'UNIT · BIW WELD', '#f59e0b'],
    ['painted', 'UNIT · PAINT/IR', '#38bdf8'],
    ['battery', 'UNIT · MARRIAGE', '#fb923c'],
    ['cockpit', 'UNIT · TRIM', '#a78bfa'],
    ['glazed', 'UNIT · GLAZE', '#60a5fa'],
    ['wheeled', 'UNIT · WHEELS', '#34d399'],
    ['dyno', 'UNIT · EOL PASS', '#76b900'],
  ];
  const stageTagMats = {} as Record<VehicleBuildStage, THREE.MeshBasicMaterial>;
  for (const [stg, label, accent] of stageMeta) {
    const tex = track(createStageTagTexture(label, accent, maxAnisotropy));
    stageTagMats[stg] = track(
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
  }
  const tagGeo = track(new THREE.PlaneGeometry(1.12, 0.26));
  const floorStageTags: THREE.Mesh[] = [];
  for (let i = 0; i < SERPENTINE_CAR_COUNT; i++) {
    const tag = new THREE.Mesh(tagGeo, stageTagMats.floorpan);
    tag.rotation.x = -Math.PI / 2;
    tag.visible = false;
    group.add(tag);
    floorStageTags.push(tag);
  }

  return {
    group,
    cars,
    carPoses,
    rollerTransforms,
    pressRam,
    coilStrip,
    scrapOffcuts,
    biwClampL,
    biwClampR,
    biwRobotA,
    biwRobotB,
    invRobotL,
    invRobotR,
    weldFlashMat,
    fumeWisps,
    laserSweepFan,
    vinEtchSpark,
    vinSparkMat,
    cmmScanPlane,
    vatFluidMat,
    ecoatRipple,
    ecoatRippleMat,
    ecoatMist,
    ecoatMistMat,
    atomizerL,
    atomizerR,
    sprayConeMat,
    paintMistClouds,
    paintMistMat,
    irLampMat,
    irHeatMat,
    turn1ADeck,
    liftDeck,
    liftPistons,
    scissorArmsA,
    scissorArmsB,
    turn1BDeck,
    emsHookGroups,
    emsDropCradles,
    underbodyTechs,
    batteryLift,
    marLiftColumn,
    cockpitArm,
    cockpitModule,
    glazingBase,
    glazingGlass,
    wheelArmL: wheelL.armGrp,
    wheelArmR: wheelR.armGrp,
    wheelSpinnerL: wheelL.spinner,
    wheelSpinnerR: wheelR.spinner,
    wheelTorqueRingMat,
    popUpCarriage,
    popUpDeck,
    turn2BDeck,
    fillBoom,
    waterMistPlanes,
    waterMistMat,
    dynoRollers,
    dynoTargetArm,
    alignLaserFans,
    alignLaserMat,
    gateArchMat,
    safetyCurtainMats,
    safetyPortals,
    mutingBeaconMat,
    lidarFanAgvMat,
    lidarFanLiftMat,
    liftDragLinks,
    agvDragLoop,
    uncoilerDrum,
    hpuGaugeNeedle: hpuGauge.needle,
    paintWaterTex,
    rainStreakTex,
    wheelDragLinksL,
    wheelDragLinksR,
    trimTorqueArm,
    dynoSnorkelPivot,
    floorStageTags,
    stageTagMats,
    spotSparksInstanced,
    sparkPool,
    exhaustPuffs,
  };
}

export function updateSerpentinePlant(
  handles: SerpentinePlantHandles,
  lineProgress: number,
  simClock: number,
  dt: number,
  reducedMotion: boolean
): void {
  const carCount = handles.cars.length;

  // Track active station flags from whichever car is currently passing each cell
  let biwWeldingActive = false;
  let biwClamping = false;
  let vinEtchActive = false;
  let ecoatActive = false;
  let paintActive = false;
  let ovenActive = false;
  let turn1AAngle = 0;
  let turn1BAngle = 0;
  let liftDeckTargetY = SERPENTINE_Y_LOW;
  let marriageRaise = 0;
  let cockpitSwingActive = 0;
  let glazingActive = 0;
  let wheelBoltActive = 0;
  let wheelTorqueOk = false;
  let popUpAngle = 0;
  let popUpRaise = 0;
  let turn2BAngle = 0;
  let fillActive = 0;
  let waterTestActive = false;
  let dynoActive = false;
  let emsUsed = 0;

  for (let i = 0; i < handles.emsHookGroups.length; i++) {
    handles.emsHookGroups[i].visible = false;
  }

  for (let i = 0; i < carCount; i++) {
    const p = (lineProgress + i / carCount) % 1;
    const pose = handles.carPoses[i];
    evaluateSerpentinePath(p, pose);

    const car = handles.cars[i];
    car.root.position.set(pose.x, pose.y, pose.z);
    car.root.rotation.y = pose.rotY;
    car.root.scale.setScalar(Math.max(0.01, pose.scale));
    car.root.visible = pose.scale > 0.02;

    setEvolvableCarStage(car, pose.stage, {
      onSkid: pose.onSkid,
      beamsActive: pose.beamsActive,
    });
    updateSerpentineCarMicroStates(
      car,
      p,
      p >= 0.938 && p <= 0.962,
      simClock,
      reducedMotion
    );

    const tag = handles.floorStageTags[i];
    if (pose.scale > 0.45) {
      tag.visible = true;
      tag.material = handles.stageTagMats[pose.stage];
      tag.position.set(
        pose.x,
        0.024,
        pose.z + (pose.z > 0 ? 1.16 : -1.16)
      );
    } else {
      tag.visible = false;
    }

    if (pose.wheelSpinRate > 0 && !reducedMotion) {
      for (let w = 0; w < car.wheelHubs.length; w++) {
        car.wheelHubs[w].rotation.z -= dt * pose.wheelSpinRate;
      }
    }

    // Check proximity to each synchronized workstation
    if (p >= 0.06 && p <= 0.125) {
      biwClamping = true;
    }
    if (p >= 0.09 && p <= 0.13) {
      biwWeldingActive = true;
    }
    if (p >= 0.165 && p <= 0.195) {
      vinEtchActive = true;
    }
    if (p >= 0.215 && p <= 0.275) {
      ecoatActive = true;
    }
    if (p >= 0.275 && p <= 0.335) {
      paintActive = true;
    }
    if (p >= 0.335 && p <= 0.388) {
      ovenActive = true;
    }
    if (p >= 0.395 && p < 0.425) {
      turn1AAngle = pose.rotY;
    }
    if (p >= 0.44 && p <= 0.475) {
      liftDeckTargetY = pose.y - 0.055;
    } else if (p > 0.475 && p < 0.505) {
      liftDeckTargetY = SERPENTINE_Y_EMS;
    }
    if (p >= 0.49 && p <= 0.52) {
      turn1BAngle = pose.rotY + Math.PI / 2;
    }
    if (p >= 0.506 && p <= 0.68 && emsUsed < handles.emsHookGroups.length) {
      const idx = emsUsed++;
      const hook = handles.emsHookGroups[idx];
      const cradle = handles.emsDropCradles[idx];
      hook.visible = true;
      hook.position.set(pose.x, 4.65, AISLE_2_Z);
      hook.rotation.y = pose.rotY + Math.PI;
      cradle.position.y = pose.y - SERPENTINE_Y_EMS;
    }
    if (p >= 0.602 && p <= 0.648) {
      const dist = Math.abs(pose.x - 5.2);
      marriageRaise = Math.max(marriageRaise, Math.max(0, 1 - dist / 1.9));
    }
    if (p >= 0.675 && p <= 0.715) {
      const dist = Math.abs(pose.x - -0.5);
      cockpitSwingActive = Math.max(cockpitSwingActive, Math.max(0, 1 - dist / 2.1));
    }
    if (p >= 0.705 && p <= 0.745) {
      const dist = Math.abs(pose.x - -4.8);
      glazingActive = Math.max(glazingActive, Math.max(0, 1 - dist / 2.1));
    }
    if (p >= 0.76 && p <= 0.798) {
      const dist = Math.abs(pose.x - -11.0);
      wheelBoltActive = Math.max(wheelBoltActive, Math.max(0, 1 - dist / 1.4));
    }
    if (p >= 0.778 && p <= 0.798) {
      wheelTorqueOk = true;
    }
    if (p >= 0.815 && p < 0.845) {
      popUpAngle = pose.rotY + Math.PI;
      popUpRaise = Math.sin(smoothstep01(0.815, 0.84, p) * Math.PI);
    }
    if (p >= 0.865 && p < 0.89) {
      turn2BAngle = pose.rotY + 1.5 * Math.PI;
    }
    if (p >= 0.895 && p <= 0.922) {
      const dist = Math.abs(pose.x - -6.0);
      fillActive = Math.max(fillActive, Math.max(0, 1 - dist / 1.8));
    }
    if (p >= 0.918 && p <= 0.938) {
      waterTestActive = true;
    }
    if (p >= 0.938 && p <= 0.962) {
      dynoActive = true;
    }
  }

  if (reducedMotion) return;

  // 1. Stamping Press Ram, Uncoiler Reel, Coil Feed & Scrap Conveyor
  const stroke = Math.pow(0.5 + 0.5 * Math.sin(simClock * 2.4), 2);
  handles.pressRam.position.y = 1.88 - stroke * 0.44;
  handles.uncoilerDrum.rotation.z -= dt * 0.85;
  handles.coilStrip.position.x = -17.1 + ((simClock * 0.6) % 0.35);
  for (let i = 0; i < handles.scrapOffcuts.length; i++) {
    const t = (simClock * 0.34 + i / handles.scrapOffcuts.length) % 1;
    const oc = handles.scrapOffcuts[i];
    const zStart = AISLE_1_Z + 0.55;
    const zEnd = AISLE_1_Z + 1.68;
    const yBase = 0.36 + t * 0.68;
    const dropDip = t > 0.85 ? (t - 0.85) * 2.2 : 0;
    oc.position.z = zStart + t * (zEnd - zStart);
    oc.position.y = yBase - dropDip;
    oc.rotation.x = t > 0.85 ? -0.95 : -0.58;
  }

  // 2. BIW Framing Clamps & Welding Robots + Arc Flash + Ballistic Spot-Weld Sparks
  const clampTarget = biwClamping ? 0.32 : 0;
  handles.biwClampL.position.z = THREE.MathUtils.damp(
    handles.biwClampL.position.z,
    AISLE_1_Z - 1.05 + clampTarget,
    10,
    dt
  );
  handles.biwClampR.position.z = THREE.MathUtils.damp(
    handles.biwClampR.position.z,
    AISLE_1_Z + 1.05 - clampTarget,
    10,
    dt
  );

  const wOsc = Math.sin(simClock * 2.4);
  handles.biwRobotA.j1.rotation.y = biwWeldingActive ? wOsc * 0.38 : 0.1;
  handles.biwRobotA.j2.rotation.x = biwWeldingActive ? 0.34 + Math.cos(simClock * 3.8) * 0.16 : 0.12;
  handles.biwRobotB.j1.rotation.y = biwWeldingActive ? -wOsc * 0.38 : -0.1;
  handles.biwRobotB.j2.rotation.x = biwWeldingActive ? 0.34 - Math.cos(simClock * 3.8) * 0.16 : 0.12;
  handles.invRobotL.j1.rotation.x = biwWeldingActive ? -0.32 + wOsc * 0.18 : -0.1;
  handles.invRobotL.j2.rotation.x = biwWeldingActive ? 0.38 + Math.cos(simClock * 3.2) * 0.16 : 0.12;
  handles.invRobotR.j1.rotation.x = biwWeldingActive ? 0.32 - wOsc * 0.18 : 0.1;
  handles.invRobotR.j2.rotation.x = biwWeldingActive ? -0.38 - Math.cos(simClock * 3.2) * 0.16 : -0.12;

  const arc = biwWeldingActive
    ? Math.pow(Math.max(0, Math.sin(simClock * 24.0) * Math.sin(simClock * 4.8)), 2)
    : 0;
  const arcOn = arc > 0.12;
  handles.biwRobotA.flash.visible = arcOn;
  handles.biwRobotB.flash.visible = arcOn;
  handles.invRobotL.flash.visible = arcOn;
  handles.invRobotR.flash.visible = arcOn;
  handles.weldFlashMat.opacity = arc * 0.95;

  // Update Ballistic Spot-Weld Spark InstancedMesh (1 draw call, zero-GC ring buffer)
  const sp = handles.sparkPool;
  const sparkTotal = sp.life.length;
  if (arcOn) {
    for (let emit = 0; emit < 3; emit++) {
      const idx = sp.cursor;
      sp.cursor = (sp.cursor + 1) % sparkTotal;
      const i3 = idx * 3;
      const tipIdx = (idx + emit) & 3;
      const ox = tipIdx === 0 ? -6.85 : tipIdx === 1 ? -5.55 : -6.2;
      const oy = tipIdx < 2 ? 1.38 : 1.56;
      const oz = AISLE_1_Z + (tipIdx === 0 ? -0.4 : tipIdx === 1 ? 0.4 : tipIdx === 2 ? -0.3 : 0.3);
      sp.pos[i3] = ox + (Math.random() - 0.5) * 0.14;
      sp.pos[i3 + 1] = oy;
      sp.pos[i3 + 2] = oz + (Math.random() - 0.5) * 0.14;
      sp.vel[i3] = (Math.random() - 0.5) * 3.4;
      sp.vel[i3 + 1] = 1.2 + Math.random() * 2.2;
      sp.vel[i3 + 2] = (Math.random() - 0.5) * 3.4;
      sp.life[idx] = 0.45 + Math.random() * 0.35;
    }
  }
  let anySparkAlive = false;
  for (let s = 0; s < sparkTotal; s++) {
    if (sp.life[s] > 0) {
      anySparkAlive = true;
      sp.life[s] -= dt;
      const i3 = s * 3;
      sp.vel[i3 + 1] -= 9.8 * dt;
      sp.pos[i3] += sp.vel[i3] * dt;
      sp.pos[i3 + 1] += sp.vel[i3 + 1] * dt;
      sp.pos[i3 + 2] += sp.vel[i3 + 2] * dt;
      if (sp.pos[i3 + 1] < 0.03) {
        sp.pos[i3 + 1] = 0.03;
        sp.vel[i3 + 1] = Math.abs(sp.vel[i3 + 1]) * 0.38;
        sp.vel[i3] *= 0.68;
        sp.vel[i3 + 2] *= 0.68;
      }
      if (sp.life[s] > 0) {
        const sc = Math.min(1, sp.life[s] * 2.4);
        _sparkDummy.position.set(sp.pos[i3], sp.pos[i3 + 1], sp.pos[i3 + 2]);
        _sparkDir.set(sp.vel[i3], sp.vel[i3 + 1], sp.vel[i3 + 2]);
        if (_sparkDir.lengthSq() > 0.001) {
          _sparkDir.add(_sparkDummy.position);
          _sparkDummy.lookAt(_sparkDir);
        }
        _sparkDummy.scale.set(sc, sc, sc * 1.4);
      } else {
        _sparkDummy.scale.set(0, 0, 0);
      }
      _sparkDummy.updateMatrix();
      handles.spotSparksInstanced.setMatrixAt(s, _sparkDummy.matrix);
    }
  }
  if (anySparkAlive || arcOn) {
    handles.spotSparksInstanced.instanceMatrix.needsUpdate = true;
  }

  for (let i = 0; i < handles.fumeWisps.length; i++) {
    const w = handles.fumeWisps[i];
    const t = (simClock * 0.45 + i / handles.fumeWisps.length) % 1;
    w.position.y = 2.3 + t * 2.1;
    w.position.x = Math.sin(simClock * 1.4 + i) * 0.32;
    w.scale.setScalar(0.55 + t * 0.85);
  }

  // 3. Laser VIN Etch Spark, E-Coat Bath Ripple & Mist, 3D CMM Arch, Paint Booth UV Water-Wash & IR Glow
  handles.laserSweepFan.rotation.z = Math.sin(simClock * 4.8) * 0.38;
  const vinPulse = vinEtchActive ? 0.5 + 0.5 * Math.sin(simClock * 34.0) : 0;
  handles.vinEtchSpark.visible = vinEtchActive && vinPulse > 0.2;
  handles.vinEtchSpark.position.x = Math.sin(simClock * 9.0) * 0.18;
  handles.vinEtchSpark.rotation.y = simClock * 6.0;
  handles.vinSparkMat.opacity = 0.45 + vinPulse * 0.55;

  handles.vatFluidMat.emissiveIntensity = ecoatActive
    ? 0.72 + 0.22 * Math.sin(simClock * 6.0)
    : 0.48 + 0.08 * Math.sin(simClock * 1.8);
  const rippleT = (simClock * 0.75) % 1;
  handles.ecoatRipple.visible = ecoatActive;
  handles.ecoatRipple.scale.setScalar(0.65 + rippleT * 2.1);
  handles.ecoatRippleMat.opacity = ecoatActive ? (1 - rippleT) * 0.42 : 0;
  handles.ecoatMistMat.opacity = ecoatActive ? 0.18 : 0.06;
  for (let i = 0; i < handles.ecoatMist.length; i++) {
    const mt = (simClock * 0.38 + i / handles.ecoatMist.length) % 1;
    handles.ecoatMist[i].position.y = 0.86 + mt * 0.78;
    handles.ecoatMist[i].scale.setScalar(0.75 + mt * 0.9);
  }

  handles.cmmScanPlane.position.x = Math.sin(simClock * 1.9) * 0.72;

  handles.atomizerL.position.y = 1.48 + Math.sin(simClock * 2.6) * 0.34;
  handles.atomizerL.position.x = Math.cos(simClock * 1.3) * 0.75;
  handles.atomizerR.position.y = 1.48 + Math.cos(simClock * 2.6) * 0.34;
  handles.atomizerR.position.x = Math.cos(simClock * 1.3) * 0.75;
  handles.paintWaterTex.offset.y = (handles.paintWaterTex.offset.y + dt * 0.85) % 1;
  handles.sprayConeMat.opacity = paintActive ? 0.28 : 0.1;
  handles.paintMistMat.opacity = paintActive ? 0.16 : 0.04;
  for (let i = 0; i < handles.paintMistClouds.length; i++) {
    const pt = (simClock * 0.55 + i / handles.paintMistClouds.length) % 1;
    handles.paintMistClouds[i].position.y = 1.55 - pt * 0.85;
    handles.paintMistClouds[i].scale.setScalar(0.7 + pt * 0.65);
  }
  handles.irLampMat.emissiveIntensity = ovenActive
    ? 1.05 + Math.sin(simClock * 3.0) * 0.18
    : 0.65 + Math.sin(simClock * 2.0) * 0.12;
  handles.irHeatMat.opacity = ovenActive
    ? 0.12 + 0.04 * Math.sin(simClock * 4.0)
    : 0.05;

  // 4. Corner Turn 1 Turntables, Scissor Lift Linkages & HPU Pressure Gauge Pulse
  handles.turn1ADeck.rotation.y = THREE.MathUtils.damp(handles.turn1ADeck.rotation.y, turn1AAngle, 12, dt);
  handles.turn1BDeck.rotation.y = THREE.MathUtils.damp(handles.turn1BDeck.rotation.y, turn1BAngle, 12, dt);
  handles.liftDeck.position.y = THREE.MathUtils.damp(handles.liftDeck.position.y, liftDeckTargetY, 12, dt);

  const baseTopY = 0.14;
  const deckBottomY = handles.liftDeck.position.y - 0.16;
  const spanH = THREE.MathUtils.clamp(deckBottomY - baseTopY, 0.32, SERPENTINE_SCISSOR_SPAN * 0.96);
  const armAngle = Math.asin(spanH / SERPENTINE_SCISSOR_SPAN);
  const armMidY = (baseTopY + deckBottomY) * 0.5;
  for (let i = 0; i < handles.scissorArmsA.length; i++) {
    handles.scissorArmsA[i].position.y = armMidY;
    handles.scissorArmsA[i].rotation.z = armAngle;
  }
  for (let i = 0; i < handles.scissorArmsB.length; i++) {
    handles.scissorArmsB[i].position.y = armMidY;
    handles.scissorArmsB[i].rotation.z = -armAngle;
  }
  const liftRatio = THREE.MathUtils.clamp(
    (handles.liftDeck.position.y - SERPENTINE_Y_LOW) / (SERPENTINE_Y_EMS - SERPENTINE_Y_LOW),
    0,
    1
  );
  handles.hpuGaugeNeedle.rotation.z = -0.75 + liftRatio * 0.95 + Math.sin(simClock * 3.1) * 0.12;
  for (let i = 0; i < handles.liftPistons.length; i++) {
    handles.liftPistons[i].position.y = 0.68 + liftRatio * 0.48;
  }
  for (let i = 0; i < handles.liftDragLinks.length; i++) {
    const f = (i + 0.5) / handles.liftDragLinks.length;
    const dl = handles.liftDragLinks[i];
    dl.position.y = THREE.MathUtils.lerp(0.24, handles.liftDeck.position.y - 0.16, f);
    dl.position.x = 0.85 + Math.sin(f * Math.PI) * (0.28 - liftRatio * 0.16);
    dl.rotation.z = Math.cos(f * Math.PI) * 0.42;
  }
  handles.lidarFanLiftMat.color.copy(liftRatio > 0.12 ? _lidarAmberColor : _lidarGreenColor);
  handles.lidarFanLiftMat.opacity = liftRatio > 0.12 ? 0.28 + 0.08 * Math.sin(simClock * 9.0) : 0.18;

  // 5. Underbody Techs, Battery Marriage AGV, Cockpit Balancer, Windshield Glazer, Nutrunners & Drag Chains
  for (let i = 0; i < handles.underbodyTechs.length; i++) {
    const tech = handles.underbodyTechs[i];
    const phase = simClock * 3.4 + i * 1.9;
    tech.leftArm.rotation.x = -0.18 + Math.sin(phase) * 0.14;
    tech.rightArm.rotation.x = 0.12 + Math.cos(phase * 1.6) * 0.18;
    tech.head.rotation.y = Math.sin(simClock * 0.9 + i) * 0.25;
  }

  handles.batteryLift.position.y = THREE.MathUtils.damp(
    handles.batteryLift.position.y,
    0.62 + marriageRaise * 1.28,
    9,
    dt
  );
  // Telescopic column stretches continuously between AGV top deck (y = 0.38) and battery cradle base
  const liftSpan = Math.max(0.14, handles.batteryLift.position.y - 0.055 - 0.38);
  handles.marLiftColumn.scale.y = liftSpan;
  handles.agvDragLoop.scale.y = 0.65 + liftSpan * 0.65;
  handles.agvDragLoop.position.y = 0.42 + liftSpan * 0.48;
  handles.lidarFanAgvMat.color.copy(marriageRaise > 0.1 ? _lidarAmberColor : _lidarGreenColor);
  handles.lidarFanAgvMat.opacity = marriageRaise > 0.1 ? 0.28 + 0.08 * Math.sin(simClock * 9.0) : 0.18;
  handles.mutingBeaconMat.emissiveIntensity = 0.5 + 0.4 * Math.sin(simClock * 7.5);

  // Per-portal Safety Light Curtain Muting Sync (Cyan <-> Amber when a vehicle crosses portal)
  for (let spIdx = 0; spIdx < handles.safetyPortals.length; spIdx++) {
    const portal = handles.safetyPortals[spIdx];
    let muted = false;
    for (let c = 0; c < handles.carPoses.length; c++) {
      const cp = handles.carPoses[c];
      if (Math.abs(cp.x - portal.cx) < 1.15 && Math.abs(cp.z - portal.cz) < 1.15) {
        muted = true;
        break;
      }
    }
    portal.curtainMat.color.copy(muted ? _lidarAmberColor : _curtainCyanColor);
    portal.curtainMat.opacity = muted ? 0.32 : 0.2;
    portal.beaconMat.emissiveIntensity = muted
      ? 1.05 + 0.35 * Math.sin(simClock * 12.0)
      : 0.3;
  }

  handles.cockpitArm.rotation.y = THREE.MathUtils.damp(
    handles.cockpitArm.rotation.y,
    cockpitSwingActive > 0.25 ? 0.05 : -0.85,
    7,
    dt
  );
  handles.cockpitModule.visible = cockpitSwingActive > 0.18;

  handles.glazingBase.rotation.y = THREE.MathUtils.damp(
    handles.glazingBase.rotation.y,
    glazingActive > 0.25 ? 0.0 : 1.15,
    7,
    dt
  );
  handles.glazingGlass.visible = glazingActive > 0.18;

  const nutStroke = wheelBoltActive * 0.42;
  handles.wheelArmL.position.z = THREE.MathUtils.damp(handles.wheelArmL.position.z, -1.14 + nutStroke, 10, dt);
  handles.wheelArmR.position.z = THREE.MathUtils.damp(handles.wheelArmR.position.z, 1.14 - nutStroke, 10, dt);
  for (let dl = 0; dl < handles.wheelDragLinksL.length; dl++) {
    const f = (dl + 1) / (handles.wheelDragLinksL.length + 1);
    const linkL = handles.wheelDragLinksL[dl];
    const linkR = handles.wheelDragLinksR[dl];
    linkL.position.z = THREE.MathUtils.lerp(-1.48, handles.wheelArmL.position.z, f);
    linkL.position.y = 1.24 + Math.sin(f * Math.PI) * 0.06;
    linkR.position.z = THREE.MathUtils.lerp(1.48, handles.wheelArmR.position.z, f);
    linkR.position.y = 1.24 + Math.sin(f * Math.PI) * 0.06;
  }
  handles.trimTorqueArm.rotation.y = THREE.MathUtils.damp(
    handles.trimTorqueArm.rotation.y,
    glazingActive > 0.15 ? Math.sin(simClock * 2.2) * 0.28 : -0.55,
    6,
    dt
  );
  if (wheelBoltActive > 0.15) {
    handles.wheelSpinnerL.rotation.y += dt * 16.0;
    handles.wheelSpinnerR.rotation.y -= dt * 16.0;
  }
  handles.wheelTorqueRingMat.emissiveIntensity = wheelTorqueOk
    ? 1.05 + Math.sin(simClock * 24.0) * 0.45
    : wheelBoltActive > 0.15
    ? 0.4
    : 0.1;

  // 6. Corner Turn 2 Pop-Up Transfer & Turntable + Pooled Pneumatic Exhaust Puffs
  handles.popUpDeck.rotation.y = THREE.MathUtils.damp(handles.popUpDeck.rotation.y, popUpAngle, 12, dt);
  handles.popUpCarriage.position.y = THREE.MathUtils.damp(
    handles.popUpCarriage.position.y,
    0.02 + popUpRaise * 0.12,
    12,
    dt
  );
  handles.turn2BDeck.rotation.y = THREE.MathUtils.damp(handles.turn2BDeck.rotation.y, turn2BAngle, 12, dt);

  for (let ep = 0; ep < handles.exhaustPuffs.length; ep++) {
    const puff = handles.exhaustPuffs[ep];
    const trigger = ep === 0 ? biwClamping : ep === 1 ? marriageRaise > 0.25 : popUpRaise > 0.25;
    if (trigger && !puff.prevActive) {
      puff.age = 0;
    }
    puff.prevActive = trigger;
    if (puff.age < 0.45) {
      puff.age += dt;
      const frac = THREE.MathUtils.clamp(puff.age / 0.45, 0, 1);
      puff.group.visible = true;
      puff.group.scale.setScalar(0.45 + frac * 1.4);
      puff.mat.opacity = (1 - frac) * 0.45;
    } else {
      puff.group.visible = false;
    }
  }

  // 7. Fluid Fill Boom, Monsoon UV Rain Streaks, EOL Roller Dyno, Heat Glow, Airflow, Snorkel & Quality Gate
  handles.fillBoom.rotation.x = THREE.MathUtils.damp(
    handles.fillBoom.rotation.x,
    fillActive > 0.2 ? 0.18 : 0,
    8,
    dt
  );
  handles.rainStreakTex.offset.y = (handles.rainStreakTex.offset.y + dt * 2.8) % 1;
  handles.waterMistMat.opacity = waterTestActive ? 0.42 + 0.08 * Math.sin(simClock * 14.0) : 0.12;
  for (let i = 0; i < handles.waterMistPlanes.length; i++) {
    handles.waterMistPlanes[i].position.y =
      (i < 2 ? 1.12 : 2.18) + Math.sin(simClock * 9.0 + i) * 0.05;
  }

  for (let i = 0; i < handles.dynoRollers.length; i++) {
    handles.dynoRollers[i].rotation.z -= dynoActive ? dt * 18.0 : dt * 2.5;
  }
  handles.alignLaserMat.opacity = dynoActive
    ? 0.36 + 0.14 * Math.sin(simClock * 8.0)
    : 0.08;
  for (let i = 0; i < handles.alignLaserFans.length; i++) {
    handles.alignLaserFans[i].position.y = 0.42 + Math.sin(simClock * 2.8 + i) * 0.12;
  }
  // Drop Headlamp Target & Extraction Snorkel toward car during Dyno dwell
  const targetArmAngle = dynoActive ? 0 : Math.PI * 0.46;
  handles.dynoTargetArm.rotation.z = THREE.MathUtils.damp(
    handles.dynoTargetArm.rotation.z,
    targetArmAngle,
    8,
    dt
  );
  handles.dynoSnorkelPivot.rotation.x = THREE.MathUtils.damp(
    handles.dynoSnorkelPivot.rotation.x,
    dynoActive ? 0.18 : -0.48,
    7,
    dt
  );
  handles.gateArchMat.emissiveIntensity = 0.68 + Math.sin(simClock * 3.0) * 0.12;
}
