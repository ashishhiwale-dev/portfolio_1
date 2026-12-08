import * as THREE from 'three';
import {
  AllEquipmentSfcSnapshot,
  EQUIPMENT_SFC_DEFS,
  EquipmentSfcId,
} from '../simulation/serpentineSfc';
import {
  RoundedBoxGeometry,
  batchStaticGroup,
  createIBeamGeometry,
} from './cadPrimitives';
import { IndustrialHallMaterials } from './factoryMaterials';
import {
  AutomotiveVehicleMaterials,
  buildDetailedCarOnSkid,
} from './simreadyCar';

export interface CellHmiHandle {
  id: 'biw' | 'lift' | 'dyno';
  label: string;
  equipId: EquipmentSfcId;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  lastKey: string;
}

export interface PlantDetailsHandles {
  jibCranes: Array<{
    boom: THREE.Group;
    baseYaw: number;
    amp: number;
    speed: number;
  }>;
  cellHmis: CellHmiHandle[];
  scrubberBot: THREE.Group;
  scrubberDiscs: THREE.Mesh[];
  wetTrailMesh: THREE.Mesh;
  wetTrailMat: THREE.MeshPhysicalMaterial;
  kittingAssoc: {
    root: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
  };
  scadaLedMat: THREE.MeshStandardMaterial;
  dryCoolerFans: THREE.Group[];
  evChargerSocMat: THREE.MeshStandardMaterial;
}

function drawCellHmiCanvas(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  label: string,
  fbName: string,
  stepId: string,
  stepTitle: string,
  sensorLabel: string,
  measuredValue: string,
  busStatus: string,
  progressPct: number,
  isFault = false
): void {
  ctx.fillStyle = isFault ? '#18090d' : '#090d14';
  ctx.fillRect(0, 0, 512, 320);

  // Header bar
  ctx.fillStyle = isFault ? '#2a1017' : '#121a26';
  ctx.fillRect(0, 0, 512, 50);
  ctx.fillStyle = isFault ? '#ef4444' : '#76b900';
  ctx.fillRect(0, 48, 512, 4);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(label, 18, 32);

  ctx.fillStyle = isFault ? '#fca5a5' : '#a3e635';
  ctx.font = 'bold 17px monospace';
  ctx.fillText(isFault ? 'E-STOP ACTIVE' : fbName, 265, 32);

  // Active SFC Step Card
  ctx.fillStyle = isFault ? 'rgba(239, 68, 68, 0.2)' : 'rgba(118, 185, 0, 0.16)';
  ctx.fillRect(18, 70, 476, 118);
  ctx.strokeStyle = isFault ? '#ef4444' : '#a3e635';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 70, 476, 118);

  // Step Badge
  ctx.fillStyle = isFault ? '#ef4444' : '#a3e635';
  ctx.fillRect(32, 86, 78, 38);
  ctx.fillStyle = '#090d14';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(isFault ? 'FLT' : stepId, 47, 113);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText((isFault ? 'LINE STOP · INTERLOCK HOLD' : stepTitle).slice(0, 32), 124, 112);

  ctx.fillStyle = isFault ? '#fca5a5' : '#94a3b8';
  ctx.font = '15px monospace';
  ctx.fillText(`STATE: ${isFault ? 'FAULT · STO TRIPPED' : busStatus}`, 32, 152);

  // Progress bar inside step card
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(32, 165, 448, 10);
  ctx.fillStyle = isFault ? '#ef4444' : '#a3e635';
  ctx.fillRect(32, 165, Math.round(4.48 * Math.max(0, Math.min(100, progressPct))), 10);

  // Live Telemetry Footer Strip
  ctx.fillStyle = '#111824';
  ctx.fillRect(18, 206, 476, 94);
  ctx.strokeStyle = isFault ? '#7f1d1d' : '#273244';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 206, 476, 94);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(sensorLabel, 34, 236);
  ctx.fillStyle = isFault ? '#ef4444' : '#fbbf24';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(isFault ? 'JAM / HOLD' : measuredValue, 34, 278);

  ctx.fillStyle = isFault ? '#ef4444' : '#22c55e';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(isFault ? 'STO: 0V  PN: HOLD' : 'STO: OK  PN: 1ms', 322, 274);

  tex.needsUpdate = true;
}

function createCellHmiCanvas(
  id: 'biw' | 'lift' | 'dyno',
  label: string,
  equipId: EquipmentSfcId,
  maxAnisotropy: number
): CellHmiHandle {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  const def = EQUIPMENT_SFC_DEFS[equipId];
  const step0 = def.steps[0];
  drawCellHmiCanvas(
    ctx,
    tex,
    label,
    def.fbName,
    step0.stepId,
    step0.title,
    step0.sensorLabel,
    'AUTO READY',
    'PROFINET RUN',
    50
  );

  return { id, label, equipId, ctx, tex, lastKey: '' };
}

function createSubstationSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('DANGER 11 kV', 28, 52);
  ctx.font = 'bold 20px monospace';
  ctx.fillText('SUB-400V TX', 44, 92);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createQaBayStencilTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(118, 185, 0, 0.82)';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = 'rgba(163, 230, 53, 0.88)';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('QA-PASS', 48, 76);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createScadaMonitorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#111a28';
  ctx.fillRect(0, 0, 512, 38);
  ctx.fillStyle = '#76b900';
  ctx.fillRect(0, 36, 512, 3);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('WINCC SCADA · PLANT OVERVIEW', 14, 24);
  ctx.fillStyle = '#22c55e';
  ctx.fillText('ONLINE', 432, 24);

  // Serpentine schematic mimic
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(40, 78);
  ctx.lineTo(440, 78);
  ctx.lineTo(440, 128);
  ctx.lineTo(72, 128);
  ctx.lineTo(72, 178);
  ctx.lineTo(462, 178);
  ctx.stroke();

  // Active car markers
  ctx.fillStyle = '#a3e635';
  for (const [cx, cy] of [
    [110, 78],
    [290, 78],
    [350, 128],
    [160, 128],
    [230, 178],
    [400, 178],
  ]) {
    ctx.fillRect(cx - 10, cy - 8, 20, 16);
  }

  // Footer KPI strip
  ctx.fillStyle = '#111824';
  ctx.fillRect(14, 204, 484, 38);
  ctx.fillStyle = '#a3e635';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('OEE: 94.6%   CYCLE: 14.2s   PN: 1ms   STO: OK', 26, 229);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGembaBoardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillStyle = '#76b900';
  ctx.fillRect(0, 44, 512, 5);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('DAILY GEMBA · SHIFT A HUDDLE', 18, 30);

  // Safety Cross (green days)
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SAFETY CROSS', 36, 76);
  const sSize = 20;
  const sx0 = 56;
  const sy0 = 92;
  const crossCells: Array<[number, number]> = [
    [1, 0], [2, 0],
    [1, 1], [2, 1],
    [0, 2], [1, 2], [2, 2], [3, 2],
    [0, 3], [1, 3], [2, 3], [3, 3],
    [1, 4], [2, 4],
    [1, 5], [2, 5],
  ];
  for (const [cx, cy] of crossCells) {
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(sx0 + cx * (sSize + 2), sy0 + cy * (sSize + 2), sSize, sSize);
  }
  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('184 DAYS SAFE', 36, 250);

  // KPI cards on right half
  const cards: Array<[string, string, number, string]> = [
    ['LINE OEE', '94.6%', 68, '#0284c7'],
    ['FIRST PASS QA', '99.4%', 148, '#16a34a'],
    ['TACT / CAR', '14.2s', 228, '#d97706'],
  ];
  for (const [label, val, cy, color] of cards) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(210, cy, 276, 66);
    ctx.fillStyle = color;
    ctx.fillRect(210, cy, 8, 66);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(label, 232, cy + 24);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(val, 232, cy + 54);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCoiledHoseGeometry(
  radius: number,
  height: number,
  turns: number,
  tubeRadius: number
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const segs = turns * 10;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = t * turns * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        Math.cos(angle) * radius,
        -t * height,
        Math.sin(angle) * radius
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segs, tubeRadius, 6, false);
}

function createWayfindingBannerTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0d131d';
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 18, 160);
  ctx.fillRect(494, 0, 18, 160);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 156);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 68);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 22px monospace';
  ctx.fillText(subtitle, 256, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFiducialQrTexture(
  tagId: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 112);

  // Deterministic AprilTag-style grid
  const bits = [
    [1, 1, 0, 1],
    [1, 0, 1, 0],
    [0, 1, 1, 1],
    [1, 0, 0, 1],
  ];
  ctx.fillStyle = '#0f172a';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (bits[r][c]) {
        ctx.fillRect(24 + c * 20, 22 + r * 18, 18, 16);
      }
    }
  }
  ctx.fillStyle = '#0284c7';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(tagId, 64, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createExitSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#052e16';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#86efac';
  ctx.font = 'bold 48px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', 128, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createEgressArrowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(74, 222, 128, 0.85)';
  ctx.beginPath();
  ctx.moveTo(64, 14);
  ctx.lineTo(114, 68);
  ctx.lineTo(84, 68);
  ctx.lineTo(84, 114);
  ctx.lineTo(44, 114);
  ctx.lineTo(44, 68);
  ctx.lineTo(14, 68);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createZebraCrosswalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
  ctx.fillRect(8, 0, 14, 512);
  ctx.fillRect(234, 0, 14, 512);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
  for (let y = 24; y < 488; y += 64) {
    ctx.fillRect(36, y, 184, 34);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHazmatPlacardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);
  ctx.save();
  ctx.translate(64, 64);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-38, -38, 38, 38);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, -38, 38, 38);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(-38, 0, 38, 38);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 38, 38);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(-38, -38, 76, 76);
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildPlantEnvironmentDetails(
  root: THREE.Group,
  maxAnisotropy: number,
  hallMats: IndustrialHallMaterials,
  carMatsSilver: AutomotiveVehicleMaterials,
  carMatsCobalt: AutomotiveVehicleMaterials,
  matDarkFrame: THREE.Material,
  matCastIron: THREE.Material,
  matBrushedSteel: THREE.Material,
  matSafetyYellow: THREE.Material,
  matMotorBlue: THREE.Material,
  matCabinetSteel: THREE.Material,
  stackLightGreen: THREE.Material,
  stackLightRed: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): PlantDetailsHandles {
  const details = new THREE.Group();
  const jibCranes: PlantDetailsHandles['jibCranes'] = [];
  const cellHmis: CellHmiHandle[] = [];

  const matOrange = hallMats.forkliftOrangeMat;
  const matSafetyGreen = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x15803d,
      roughness: 0.35,
      metalness: 0.15,
      clearcoat: 0.35,
    })
  );
  const matFireRed = hallMats.sprinklerRedMat;
  const matKltBlue = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      roughness: 0.42,
      metalness: 0.12,
      clearcoat: 0.25,
    })
  );
  const matKltGrey = track(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.5,
      metalness: 0.18,
    })
  );
  const matGranite = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e242c,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.65,
    })
  );
  const matMirror = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.06,
      metalness: 0.98,
      clearcoat: 1.0,
    })
  );
  const matBoothGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.36,
      clearcoat: 1.0,
    })
  );
  const matHvCeramic = track(
    new THREE.MeshStandardMaterial({
      color: 0x7c2d12,
      roughness: 0.3,
      metalness: 0.15,
    })
  );
  const matHvOrange = track(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.38,
      metalness: 0.15,
    })
  );

  // =========================================================================
  // 1. LINE-SIDE KANBAN PARTS SUPERMARKETS & EV BATTERY BUFFER (Z = +6.95)
  //    Cleanly positioned between Aisle 2 guardrail (Z=6.4) and South Walkway (Z=7.64)
  // =========================================================================
  const buildKanbanRack = (
    rx: number,
    rz: number,
    w: number,
    h: number,
    d: number,
    populate: (rackGrp: THREE.Group) => void
  ) => {
    const rack = new THREE.Group();
    rack.position.set(rx, 0, rz);
    const postGeo = track(new RoundedBoxGeometry(0.07, h, 0.07, 2, 0.01));
    for (const px of [-w * 0.46, w * 0.46]) {
      for (const pz of [-d * 0.44, d * 0.44]) {
        const p = new THREE.Mesh(postGeo, matMotorBlue);
        p.position.set(px, h * 0.5, pz);
        rack.add(p);
      }
    }
    const beamGeo = track(new RoundedBoxGeometry(w, 0.06, 0.05, 2, 0.008));
    const shelfGeo = track(new RoundedBoxGeometry(w - 0.1, 0.03, d - 0.06, 2, 0.008));
    for (const sy of [0.35, 0.98, 1.62]) {
      for (const bz of [-d * 0.44, d * 0.44]) {
        const b = new THREE.Mesh(beamGeo, matOrange);
        b.position.set(0, sy, bz);
        rack.add(b);
      }
      const s = new THREE.Mesh(shelfGeo, hallMats.galvTrayMat);
      s.position.set(0, sy + 0.02, 0);
      s.rotation.x = 0.09; // Gravity flow tilt toward Aisle 2 (-Z)
      rack.add(s);
    }
    populate(rack);
    details.add(rack);
  };

  // A) EV Battery Buffer Rack (+5.4, +6.95)
  buildKanbanRack(5.4, 6.95, 2.5, 1.95, 0.95, (rack) => {
    const packGeo = track(new RoundedBoxGeometry(1.06, 0.13, 0.72, 2, 0.02));
    const busGeo = track(new RoundedBoxGeometry(0.84, 0.04, 0.12, 2, 0.008));
    for (const sy of [0.46, 1.09]) {
      for (const px of [-0.58, 0.58]) {
        const pack = new THREE.Mesh(packGeo, matCastIron);
        pack.position.set(px, sy, 0);
        const bus = new THREE.Mesh(busGeo, matHvOrange);
        bus.position.set(px, sy + 0.075, 0);
        rack.add(pack, bus);
      }
    }
  });

  // B) Cockpit / IP Sub-Assembly Kanban Flow Rack (-0.5, +6.95)
  const kltGeo = track(new RoundedBoxGeometry(0.46, 0.24, 0.38, 2, 0.015));
  buildKanbanRack(-0.5, 6.95, 2.6, 1.9, 0.9, (rack) => {
    for (let tier = 0; tier < 3; tier++) {
      const sy = 0.5 + tier * 0.63;
      for (let col = 0; col < 4; col++) {
        const kx = -0.9 + col * 0.6;
        const bin = new THREE.Mesh(kltGeo, (tier + col) % 2 === 0 ? matKltBlue : matKltGrey);
        bin.position.set(kx, sy, -0.04);
        rack.add(bin);
      }
    }
  });

  // C) Windshield Glazing A-Frame Stillage (-4.8, +6.95)
  const aFrame = new THREE.Group();
  aFrame.position.set(-4.8, 0, 6.95);
  const aBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.1, 0.12, 0.92, 2, 0.015)),
    matMotorBlue
  );
  aBase.position.y = 0.06;
  const aPost = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.9, 1.35, 0.14, 2, 0.02)),
    matSafetyYellow
  );
  aPost.position.y = 0.74;
  aFrame.add(aBase, aPost);
  const paneGeo = track(new RoundedBoxGeometry(0.54, 0.96, 0.02, 2, 0.008));
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      const pane = new THREE.Mesh(paneGeo, carMatsSilver.glass);
      pane.position.set(-0.6 + i * 0.6, 0.68, side * 0.22);
      pane.rotation.x = side * 0.16;
      aFrame.add(pane);
    }
  }
  details.add(aFrame);

  // D) Alloy Wheel & Tire Flow Rack (-10.8, +6.95)
  buildKanbanRack(-10.8, 6.95, 2.6, 1.9, 0.9, (rack) => {
    const tireGeo = track(new THREE.CylinderGeometry(0.165, 0.165, 0.13, 16));
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = track(new THREE.CylinderGeometry(0.105, 0.105, 0.14, 12));
    rimGeo.rotateZ(Math.PI / 2);
    for (const sy of [0.56, 1.2]) {
      for (let c = 0; c < 6; c++) {
        const tx = -0.95 + c * 0.38;
        const tire = new THREE.Mesh(tireGeo, carMatsSilver.rubber);
        tire.position.set(tx, sy, -0.08);
        const rim = new THREE.Mesh(rimGeo, matBrushedSteel);
        rim.position.set(tx, sy, -0.08);
        rack.add(tire, rim);
      }
    }
    for (let c = 0; c < 4; c++) {
      const tray = new THREE.Mesh(kltGeo, matKltBlue);
      tray.position.set(-0.9 + c * 0.6, 1.78, 0);
      rack.add(tray);
    }
  });

  // =========================================================================
  // 2. FLOOR-MOUNTED ARTICULATED SLEWING JIB CRANES (2 UNITS)
  // =========================================================================
  const buildJibCrane = (jx: number, jz: number, baseYaw: number, reach: number, amp: number) => {
    const basePlate = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.68, 0.08, 0.68, 2, 0.015)),
      matCastIron
    );
    basePlate.position.set(jx, 0.04, jz);
    const mast = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.13, 0.15, 2.95, 16)),
      matOrange
    );
    mast.position.set(jx, 1.52, jz);
    mast.castShadow = true;
    details.add(basePlate, mast);

    const boom = new THREE.Group();
    boom.position.set(jx, 2.95, jz);
    boom.rotation.y = baseYaw;

    const beamGeo = track(createIBeamGeometry(reach, 0.18, 0.12));
    beamGeo.rotateY(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, matSafetyYellow);
    beam.position.set(reach * 0.5 - 0.1, 0, 0);
    const gusset = new THREE.Mesh(
      track(new RoundedBoxGeometry(reach * 0.55, 0.06, 0.06, 2, 0.01)),
      matDarkFrame
    );
    gusset.position.set(reach * 0.25, -0.26, 0);
    gusset.rotation.z = 0.42;

    const hoist = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.32, 0.24, 0.24, 2, 0.02)),
      matMotorBlue
    );
    hoist.position.set(reach * 0.72, -0.18, 0);
    const chain = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 6)),
      matBrushedSteel
    );
    chain.position.set(reach * 0.72, -0.62, 0);
    const hook = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.12, 0.14, 0.08, 2, 0.015)),
      hallMats.hazardChevronMat
    );
    hook.position.set(reach * 0.72, -1.0, 0);

    boom.add(beam, gusset, hoist, chain, hook);
    details.add(boom);
    jibCranes.push({ boom, baseYaw, amp, speed: 0.35 });
  };

  buildJibCrane(-17.8, -1.7, -0.55, 2.15, 0.28);  // Die service jib at Stamping P-100
  buildJibCrane(-12.8, 6.05, 1.35, 1.95, 0.24);   // Tire & Pop-Up service jib

  // =========================================================================
  // 3. COLUMN LOTO / FIRE / EYEWASH STATIONS, E-STOP PEDESTALS & MIRRORS
  // =========================================================================
  // Column-mounted Fire Extinguisher + Emergency Eyewash + LOTO Board
  const buildColumnSafetyKit = (cx: number, cz: number, faceSignZ: 1 | -1) => {
    const kit = new THREE.Group();
    kit.position.set(cx, 0, cz);
    const offZ = faceSignZ * 0.26;

    // Red Fire Extinguisher Cabinet & CO2 Bottle
    const cab = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.34, 0.64, 0.18, 2, 0.015)),
      matFireRed
    );
    cab.position.set(-0.34, 1.28, offZ);
    const bottle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.075, 0.075, 0.48, 12)),
      matFireRed
    );
    bottle.position.set(-0.34, 1.24, offZ + faceSignZ * 0.04);

    // Yellow LOTO Shadow Board
    const loto = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.42, 0.56, 0.05, 2, 0.01)),
      matSafetyYellow
    );
    loto.position.set(0.36, 1.38, offZ);
    for (let l = 0; l < 3; l++) {
      const lock = new THREE.Mesh(
        track(new RoundedBoxGeometry(0.05, 0.08, 0.03, 1, 0.005)),
        matFireRed
      );
      lock.position.set(0.24 + l * 0.12, 1.36, offZ + faceSignZ * 0.035);
      kit.add(lock);
    }

    // Green Emergency Eyewash & Drench Shower Post
    const ewPost = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.035, 0.04, 2.25, 10)),
      matSafetyGreen
    );
    ewPost.position.set(0.86, 1.125, offZ);
    const ewBowl = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.08, 0.08, 14)),
      matSafetyGreen
    );
    ewBowl.position.set(0.86, 1.05, offZ + faceSignZ * 0.14);
    const ewCone = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.14, 0.16, 14)),
      matSafetyGreen
    );
    ewCone.position.set(0.86, 2.2, offZ + faceSignZ * 0.2);

    kit.add(cab, bottle, loto, ewPost, ewBowl, ewCone);
    details.add(kit);
  };

  buildColumnSafetyKit(-14.4, 20.8, -1);
  buildColumnSafetyKit(0, 20.8, -1);
  buildColumnSafetyKit(14.4, 20.8, -1);
  buildColumnSafetyKit(-7.2, -14.8, 1);
  buildColumnSafetyKit(7.2, -14.8, 1);

  // Cell E-Stop & Two-Hand Reset Pedestals
  const pedBaseGeo = track(new RoundedBoxGeometry(0.26, 0.04, 0.26, 2, 0.008));
  const pedPostGeo = track(new RoundedBoxGeometry(0.09, 1.04, 0.09, 2, 0.01));
  const pedHeadGeo = track(new RoundedBoxGeometry(0.24, 0.14, 0.2, 2, 0.015));
  const pedBtnGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 12));
  for (const [px, pz] of [
    [-13.8, -2.2],
    [13.2, 0.2],
    [-13.1, 5.75],
    [1.0, 14.05],
  ] as Array<[number, number]>) {
    const ped = new THREE.Group();
    ped.position.set(px, 0, pz);
    const b = new THREE.Mesh(pedBaseGeo, matDarkFrame);
    b.position.y = 0.02;
    const p = new THREE.Mesh(pedPostGeo, matSafetyYellow);
    p.position.y = 0.54;
    const h = new THREE.Mesh(pedHeadGeo, matDarkFrame);
    h.position.y = 1.08;
    h.rotation.x = 0.3;
    const estop = new THREE.Mesh(pedBtnGeo, matFireRed);
    estop.position.set(-0.05, 1.16, 0.02);
    const resetBtn = new THREE.Mesh(pedBtnGeo, stackLightGreen);
    resetBtn.position.set(0.05, 1.15, 0.04);
    ped.add(b, p, h, estop, resetBtn);
    details.add(ped);
  }

  // Convex Blind-Spot Traffic Mirrors at Corner Intersections
  const mirPostGeo = track(new THREE.CylinderGeometry(0.04, 0.045, 3.15, 10));
  const mirRimGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 20));
  mirRimGeo.rotateX(Math.PI / 2);
  const mirDomeGeo = track(new THREE.SphereGeometry(0.29, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42));
  mirDomeGeo.rotateX(Math.PI / 2);
  for (const [mx, mz, ry] of [
    [16.4, -1.4, -Math.PI * 0.75],
    [-16.4, -5.8, Math.PI * 0.25],
    [17.5, 14.2, -Math.PI * 0.25],
  ] as Array<[number, number, number]>) {
    const m = new THREE.Group();
    m.position.set(mx, 0, mz);
    const post = new THREE.Mesh(mirPostGeo, matDarkFrame);
    post.position.y = 1.575;
    const head = new THREE.Group();
    head.position.y = 3.05;
    head.rotation.y = ry;
    const rim = new THREE.Mesh(mirRimGeo, matOrange);
    const dome = new THREE.Mesh(mirDomeGeo, matMirror);
    dome.position.z = -0.02;
    head.add(rim, dome);
    m.add(post, head);
    details.add(m);
  }

  // High-Speed Orange Rapid-Roll PVC Shutter Headers + Radar Motion Sensors at Bay Doors
  for (const [dx, dz, ry] of [
    [-22.05, 1.5, Math.PI / 2],
    [22.05, -2.5, -Math.PI / 2],
    [22.05, 12.2, -Math.PI / 2],
    [16.8, -14.95, 0],
  ] as Array<[number, number, number]>) {
    const hd = new THREE.Group();
    hd.position.set(dx, 4.12, dz);
    hd.rotation.y = ry;
    const hood = new THREE.Mesh(
      track(new RoundedBoxGeometry(3.85, 0.34, 0.26, 2, 0.02)),
      matOrange
    );
    const radar = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.28, 0.14, 0.16, 2, 0.015)),
      matDarkFrame
    );
    radar.position.set(0, 0.26, 0.12);
    const statusLed = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.18, 0.04, 0.04, 1, 0.005)),
      stackLightGreen
    );
    statusLed.position.set(0, 0.24, 0.2);
    hd.add(hood, radar, statusLed);
    details.add(hd);
  }

  // =========================================================================
  // 4. UTILITIES: HV TRANSFORMER SUBSTATION CAGE, PAINT-MIX CHILLER & TOOL BENCH
  //    Cleanly positioned along South Wall (Z = +18.6)
  // =========================================================================
  // A) 11 kV / 400 V Oil-Cooled Step-Down Transformer Substation Cage (-18.8, +18.6)
  const subGrp = new THREE.Group();
  subGrp.position.set(-18.8, 0, 18.6);
  const txPlinth = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.4, 0.12, 2.5, 2, 0.02)),
    matCastIron
  );
  txPlinth.position.y = 0.06;
  const txTank = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.55, 1.65, 1.15, 3, 0.03)),
    matCabinetSteel
  );
  txTank.position.set(0, 0.94, 0);
  txTank.castShadow = true;
  subGrp.add(txPlinth, txTank);

  // Transformer cooling radiator fin banks
  const finGeo = track(new RoundedBoxGeometry(0.05, 1.32, 0.38, 1, 0.008));
  for (let fx = -0.58; fx <= 0.58; fx += 0.14) {
    const fin = new THREE.Mesh(finGeo, matDarkFrame);
    fin.position.set(fx, 0.94, -0.74);
    subGrp.add(fin);
  }
  // Porcelain HV Bushings
  const bushGeo = track(new THREE.CylinderGeometry(0.065, 0.085, 0.48, 12));
  for (const bx of [-0.42, 0, 0.42]) {
    const b = new THREE.Mesh(bushGeo, matHvCeramic);
    b.position.set(bx, 1.98, 0.22);
    subGrp.add(b);
  }
  const riser = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.32, 5.4, 0.24, 2, 0.015)),
    hallMats.galvTrayMat
  );
  riser.position.set(-0.95, 4.4, 0.6);
  subGrp.add(riser);

  // Substation Safety Wire-Mesh Perimeter Cage
  const fencePostGeo = track(new RoundedBoxGeometry(0.08, 2.15, 0.08, 2, 0.01));
  for (const [fx, fz] of [
    [-1.75, -1.25],
    [0, -1.25],
    [1.75, -1.25],
    [-1.75, 1.25],
    [1.75, 1.25],
  ] as Array<[number, number]>) {
    const fp = new THREE.Mesh(fencePostGeo, matSafetyYellow);
    fp.position.set(fx, 1.075, fz);
    subGrp.add(fp);
  }
  const frontMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(3.5, 1.95)), hallMats.wireMeshMat);
  frontMesh.position.set(0, 1.1, -1.25);
  const sideMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(2.5, 1.95)), hallMats.wireMeshMat);
  sideMesh.rotation.y = Math.PI / 2;
  sideMesh.position.set(1.75, 1.1, 0);
  const subSignTex = track(createSubstationSignTexture(maxAnisotropy));
  const subSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.78, 0.39)),
    track(new THREE.MeshBasicMaterial({ map: subSignTex }))
  );
  subSign.rotation.y = Math.PI;
  subSign.position.set(0, 1.45, -1.27);
  subGrp.add(frontMesh, sideMesh, subSign);
  details.add(subGrp);

  // B) Paint-Mix Room & Glycol Process Chiller Skid (-11.4, +18.6)
  const mixGrp = new THREE.Group();
  mixGrp.position.set(-11.4, 0, 18.6);
  const mixSkid = new THREE.Mesh(
    track(new RoundedBoxGeometry(4.6, 0.14, 2.1, 2, 0.02)),
    matDarkFrame
  );
  mixSkid.position.y = 0.07;
  const chillerBox = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.75, 1.85, 1.45, 3, 0.03)),
    matMotorBlue
  );
  chillerBox.position.set(-1.25, 1.06, 0);
  chillerBox.castShadow = true;
  mixGrp.add(mixSkid, chillerBox);

  // 4 Stainless Agitated Clearcoat Mixing Drums + Piping Header
  const drumGeo = track(new THREE.CylinderGeometry(0.28, 0.28, 0.96, 18));
  const motorTopGeo = track(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 12));
  for (let d = 0; d < 4; d++) {
    const dx = 0.2 + (d % 2) * 0.85;
    const dz = d < 2 ? -0.45 : 0.45;
    const drum = new THREE.Mesh(drumGeo, matBrushedSteel);
    drum.position.set(dx, 0.62, dz);
    const agi = new THREE.Mesh(motorTopGeo, matSafetyYellow);
    agi.position.set(dx, 1.22, dz);
    mixGrp.add(drum, agi);
  }
  const hdrPipe = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.055, 3.8, 12)),
    hallMats.airPipeBlueMat
  );
  hdrPipe.rotation.z = Math.PI / 2;
  hdrPipe.position.set(0, 1.58, -0.5);
  mixGrp.add(hdrPipe);
  details.add(mixGrp);

  // C) Die & Weld-Gun Maintenance Bench (-4.2, +18.6)
  const benchGrp = new THREE.Group();
  benchGrp.position.set(-4.2, 0, 18.6);
  const bTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.4, 0.09, 1.05, 2, 0.015)),
    matDarkFrame
  );
  bTop.position.y = 0.92;
  const graniteSlab = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.85, 0.14, 0.65, 2, 0.01)),
    matGranite
  );
  graniteSlab.position.set(-0.55, 1.03, 0);
  const bLegGeo = track(new RoundedBoxGeometry(0.09, 0.88, 0.09, 2, 0.01));
  for (const lx of [-1.05, 1.05]) {
    for (const lz of [-0.42, 0.42]) {
      const l = new THREE.Mesh(bLegGeo, matMotorBlue);
      l.position.set(lx, 0.44, lz);
      benchGrp.add(l);
    }
  }
  // Spare Spot-Weld Gun Mounted on Stand
  const spareGun = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.45, 0.55, 0.24, 2, 0.02)),
    matOrange
  );
  spareGun.position.set(0.65, 1.25, 0);
  benchGrp.add(bTop, graniteSlab, spareGun);
  details.add(benchGrp);

  // =========================================================================
  // 5. FINISHED VEHICLE OUTBOUND QA PARKING LANES & INSPECTION BOOTH
  //    South-East Staging Yard (X = +4.6..+15.4, Z = +17.9)
  // =========================================================================
  const qaStencilTex = track(createQaBayStencilTexture(maxAnisotropy));
  const qaStencilMat = track(
    new THREE.MeshBasicMaterial({
      map: qaStencilTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const wheelStopGeo = track(new RoundedBoxGeometry(0.14, 0.11, 1.45, 2, 0.02));
  const qaBayXs = [4.6, 8.2, 11.8];
  qaBayXs.forEach((bx, idx) => {
    const stencil = new THREE.Mesh(track(new THREE.PlaneGeometry(1.9, 0.95)), qaStencilMat);
    stencil.rotation.x = -Math.PI / 2;
    stencil.position.set(bx, 0.016, 16.0);
    const stop = new THREE.Mesh(wheelStopGeo, matSafetyYellow);
    stop.position.set(bx, 0.055, 19.35);
    stop.rotation.y = Math.PI / 2;
    details.add(stencil, stop);

    const parkedCar = buildDetailedCarOnSkid(
      idx % 2 === 0 ? carMatsCobalt : carMatsSilver,
      track,
      false
    );
    parkedCar.position.set(bx, 0.02, 17.85);
    parkedCar.rotation.y = -Math.PI / 2;
    details.add(parkedCar);
  });

  // Glass-Windowed Final Quality Sign-Off Booth (X = +15.2, Z = +18.2)
  const booth = new THREE.Group();
  booth.position.set(15.2, 0, 18.2);
  const bBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.4, 1.05, 2.2, 2, 0.025)),
    matCabinetSteel
  );
  bBase.position.y = 0.525;
  bBase.castShadow = true;
  const bRoof = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.58, 0.18, 2.38, 2, 0.025)),
    matDarkFrame
  );
  bRoof.position.y = 2.42;
  const bGlass = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.22, 1.28, 2.02, 2, 0.02)),
    matBoothGlass
  );
  bGlass.position.y = 1.68;
  const bBeacon = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12)),
    stackLightGreen
  );
  bBeacon.position.set(0, 2.58, 0);
  const bDesk = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.5, 0.06, 0.6, 2, 0.01)),
    matBrushedSteel
  );
  bDesk.position.set(0, 1.12, -0.45);
  booth.add(bBase, bRoof, bGlass, bBeacon, bDesk);
  details.add(booth);

  // =========================================================================
  // 6. THREE LIVE LINE-SIDE SIEMENS COMFORT HMI PEDESTALS
  // =========================================================================
  const hmiDefs: Array<{
    id: 'biw' | 'lift' | 'dyno';
    label: string;
    equipId: EquipmentSfcId;
    x: number;
    z: number;
    ry: number;
  }> = [
    { id: 'biw', label: 'OP20 · BIW CELL HMI', equipId: 'conveyor', x: -7.8, z: -1.85, ry: 0 },
    { id: 'lift', label: 'OP70 · SL-201 LIFT HMI', equipId: 'lift', x: 13.0, z: 1.05, ry: -Math.PI / 2 },
    { id: 'dyno', label: 'OP120 · EOL DYNO HMI', equipId: 'conveyor', x: 1.8, z: 14.05, ry: 0 },
  ];

  hmiDefs.forEach((cfg) => {
    const hmiHandle = createCellHmiCanvas(cfg.id, cfg.label, cfg.equipId, maxAnisotropy);
    track(hmiHandle.tex);
    cellHmis.push(hmiHandle);

    const ped = new THREE.Group();
    ped.position.set(cfg.x, 0, cfg.z);
    ped.rotation.y = cfg.ry;

    const foot = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.38, 0.05, 0.38, 2, 0.01)),
      matCastIron
    );
    foot.position.y = 0.025;
    const stem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.045, 0.05, 1.28, 12)),
      matBrushedSteel
    );
    stem.position.y = 0.66;

    const panelWrap = new THREE.Group();
    panelWrap.position.y = 1.34;
    panelWrap.rotation.x = -0.35;
    const bezel = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.68, 0.46, 0.07, 3, 0.015)),
      matDarkFrame
    );
    const face = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.58, 0.36)),
      track(new THREE.MeshBasicMaterial({ map: hmiHandle.tex }))
    );
    face.position.z = 0.038;
    const estop = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 12)),
      stackLightRed
    );
    estop.rotation.x = Math.PI / 2;
    estop.position.set(0.28, -0.26, 0.03);
    panelWrap.add(bezel, face, estop);

    ped.add(foot, stem, panelWrap);
    details.add(ped);
  });

  // =========================================================================
  // 7. GLASS-WALLED MEZZANINE SCADA CONTROL ROOM (NW Mezzanine X=-19.08, Y=3.18, Z=-10.9)
  // =========================================================================
  const scadaRoom = new THREE.Group();
  scadaRoom.position.set(-19.08, 3.18, -10.9);
  const cabinW = 1.32;
  const cabinH = 2.24;
  const cabinD = 3.1;

  // Floor threshold & insulated roof deck
  const cabinFloor = new THREE.Mesh(
    track(new RoundedBoxGeometry(cabinW, 0.05, cabinD, 2, 0.01)),
    matDarkFrame
  );
  cabinFloor.position.y = 0.025;
  const cabinRoof = new THREE.Mesh(
    track(new RoundedBoxGeometry(cabinW + 0.14, 0.12, cabinD + 0.14, 2, 0.02)),
    matCabinetSteel
  );
  cabinRoof.position.y = cabinH + 0.04;
  cabinRoof.castShadow = true;
  scadaRoom.add(cabinFloor, cabinRoof);

  // Back (West) wall, North & South insulated end walls
  const backWall = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.08, cabinH, cabinD, 2, 0.01)),
    matCabinetSteel
  );
  backWall.position.set(-cabinW * 0.5 + 0.04, cabinH * 0.5, 0);
  const endWallGeo = track(new RoundedBoxGeometry(cabinW, cabinH, 0.08, 2, 0.01));
  const northWall = new THREE.Mesh(endWallGeo, matCabinetSteel);
  northWall.position.set(0, cabinH * 0.5, -cabinD * 0.5 + 0.04);
  const southWall = new THREE.Mesh(endWallGeo, matCabinetSteel);
  southWall.position.set(0, cabinH * 0.5, cabinD * 0.5 - 0.04);
  scadaRoom.add(backWall, northWall, southWall);

  // East-facing safety glass window wall + aluminum mullions + knee wall
  const kneeWall = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.08, 0.82, cabinD - 0.82, 2, 0.01)),
    matCabinetSteel
  );
  kneeWall.position.set(cabinW * 0.5 - 0.04, 0.41, -0.38);
  const mullionGeo = track(new RoundedBoxGeometry(0.08, cabinH, 0.07, 2, 0.01));
  for (const mz of [-1.51, -0.45, 0.65, 1.51]) {
    const m = new THREE.Mesh(mullionGeo, matDarkFrame);
    m.position.set(cabinW * 0.5 - 0.04, cabinH * 0.5, mz);
    scadaRoom.add(m);
  }
  const winGlass = new THREE.Mesh(
    track(new THREE.PlaneGeometry(cabinD - 0.92, 1.32)),
    matBoothGlass
  );
  winGlass.rotation.y = Math.PI / 2;
  winGlass.position.set(cabinW * 0.5 - 0.04, 1.5, -0.42);
  const doorGlass = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.76, 1.98)),
    matBoothGlass
  );
  doorGlass.rotation.y = Math.PI / 2;
  doorGlass.position.set(cabinW * 0.5 - 0.03, 1.04, 1.08);
  scadaRoom.add(kneeWall, winGlass, doorGlass);

  // Warm/cool interior ceiling LED fixture + exterior HVAC mini-split unit on south wall
  const ceilingLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    })
  );
  const ceilingLed = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.45, 0.04, 1.85, 2, 0.01)),
    ceilingLightMat
  );
  ceilingLed.position.set(0, cabinH - 0.04, 0);
  const acUnit = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.62, 0.46, 0.26, 2, 0.02)),
    hallMats.galvTrayMat
  );
  acUnit.position.set(0, 1.48, cabinD * 0.5 + 0.14);
  const acFan = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 14)),
    matDarkFrame
  );
  acFan.rotation.x = Math.PI / 2;
  acFan.position.set(-0.1, 1.48, cabinD * 0.5 + 0.26);
  scadaRoom.add(ceilingLed, acUnit, acFan);

  // Interior Operator Desk, Dual WinCC Monitors, Chair & Twin Siemens S7-1500/ET200MP Racks
  const deskTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.56, 0.05, 1.45, 2, 0.01)),
    matBrushedSteel
  );
  deskTop.position.set(0.24, 0.78, -0.42);
  const scadaTex = track(createScadaMonitorTexture(maxAnisotropy));
  const scadaScreenMat = track(new THREE.MeshBasicMaterial({ map: scadaTex }));
  for (const [mz, ry] of [
    [-0.78, Math.PI * 0.5 - 0.2],
    [-0.08, Math.PI * 0.5 + 0.2],
  ] as Array<[number, number]>) {
    const mon = new THREE.Group();
    mon.position.set(0.32, 1.06, mz);
    mon.rotation.y = ry;
    const bezel = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.58, 0.34, 0.04, 2, 0.01)),
      matDarkFrame
    );
    const face = new THREE.Mesh(track(new THREE.PlaneGeometry(0.52, 0.28)), scadaScreenMat);
    face.position.z = -0.022;
    face.rotation.y = Math.PI;
    mon.add(bezel, face);
    scadaRoom.add(mon);
  }

  const chairSeat = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.4, 0.07, 0.4, 2, 0.02)),
    matDarkFrame
  );
  chairSeat.position.set(-0.22, 0.5, -0.42);
  const chairBack = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.07, 0.48, 0.36, 2, 0.02)),
    matDarkFrame
  );
  chairBack.position.set(-0.38, 0.78, -0.42);
  scadaRoom.add(deskTop, chairSeat, chairBack);

  const scadaLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.78,
      roughness: 0.25,
    })
  );
  const plcRackGeo = track(new RoundedBoxGeometry(0.42, 1.85, 0.56, 2, 0.02));
  const rackLedGeo = track(new RoundedBoxGeometry(0.03, 0.03, 0.18, 1, 0.005));
  for (const rz of [-1.18, 0.32]) {
    const rack = new THREE.Mesh(plcRackGeo, matDarkFrame);
    rack.position.set(-0.34, 0.95, rz);
    scadaRoom.add(rack);
    for (let ly = 0; ly < 4; ly++) {
      const led = new THREE.Mesh(rackLedGeo, scadaLedMat);
      led.position.set(-0.12, 0.65 + ly * 0.32, rz);
      scadaRoom.add(led);
    }
  }
  details.add(scadaRoom);

  // =========================================================================
  // 8. SHOP-FLOOR FIELDBUS (ET200SP), FESTO FRL VALVE ISLANDS & TOOL BALANCERS
  // =========================================================================
  const coiledHoseGeo = track(createCoiledHoseGeometry(0.048, 0.42, 6, 0.01));
  const frlBowlGeo = track(new THREE.CylinderGeometry(0.032, 0.028, 0.12, 10));
  const buildFieldbusIsland = (fx: number, fz: number, ry: number) => {
    const isl = new THREE.Group();
    isl.position.set(fx, 0, fz);
    isl.rotation.y = ry;
    const post = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.07, 1.38, 0.07, 2, 0.01)),
      matDarkFrame
    );
    post.position.y = 0.69;
    const plate = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.56, 0.44, 0.04, 2, 0.01)),
      matBrushedSteel
    );
    plate.position.set(0, 1.15, 0.04);
    // ET200SP Distributed I/O Strip
    const ioRack = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.28, 0.16, 0.1, 2, 0.01)),
      matCabinetSteel
    );
    ioRack.position.set(-0.11, 1.24, 0.1);
    const pnLed = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.18, 0.022, 0.02, 1, 0.004)),
      stackLightGreen
    );
    pnLed.position.set(-0.11, 1.28, 0.155);
    // Festo Pneumatic Valve Manifold + Twin FRL Bowls + Coiled Airline
    const manifold = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.24, 0.11, 0.09, 2, 0.01)),
      matMotorBlue
    );
    manifold.position.set(0.14, 1.22, 0.1);
    for (const bx of [0.07, 0.16]) {
      const bowl = new THREE.Mesh(frlBowlGeo, matBoothGlass);
      bowl.position.set(bx, 1.08, 0.11);
      isl.add(bowl);
    }
    const hose = new THREE.Mesh(coiledHoseGeo, hallMats.airPipeBlueMat);
    hose.position.set(0.18, 1.12, 0.11);
    isl.add(post, plate, ioRack, pnLed, manifold, hose);
    details.add(isl);
  };

  for (const [fx, fz, ry] of [
    [-8.4, -2.55, 0],
    [13.8, -2.55, 0],
    [13.3, 0.2, -Math.PI / 2],
    [-13.3, 4.95, Math.PI],
    [-13.6, 8.2, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    buildFieldbusIsland(fx, fz, ry);
  }

  // Overhead Spring-Retractor Tool Balancers & Coiled Drop Hoses (EMS Pit + Nutrunner Cell)
  const balDrumGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14));
  balDrumGeo.rotateZ(Math.PI / 2);
  const balCableGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 1.85, 6));
  const dropHoseGeo = track(createCoiledHoseGeometry(0.055, 1.75, 11, 0.012));

  // EMS Overhead Balancer Track at Z = 4.2 + 0.72, Y = 4.52
  const emsBalRail = new THREE.Mesh(
    track(new RoundedBoxGeometry(7.2, 0.07, 0.08, 2, 0.01)),
    matDarkFrame
  );
  emsBalRail.position.set(9.8, 4.52, 4.92);
  details.add(emsBalRail);
  for (const bx of [12.2, 10.0, 7.8]) {
    const drum = new THREE.Mesh(balDrumGeo, matSafetyYellow);
    drum.position.set(bx, 4.34, 4.92);
    const cable = new THREE.Mesh(balCableGeo, matBrushedSteel);
    cable.position.set(bx, 3.38, 4.92);
    const hose = new THREE.Mesh(dropHoseGeo, hallMats.airPipeBlueMat);
    hose.position.set(bx + 0.08, 4.28, 4.86);
    details.add(drum, cable, hose);
  }

  // Twin Nutrunner Cell Overhead Balancer Bridge (X = -11.0, Z = 4.2 ± 1.25)
  const nutPortalTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.14, 0.14, 2.75, 2, 0.015)),
    matDarkFrame
  );
  nutPortalTop.position.set(-11.0, 3.15, 4.2);
  details.add(nutPortalTop);
  for (const nz of [4.2 - 1.15, 4.2 + 1.15]) {
    const drum = new THREE.Mesh(balDrumGeo, matSafetyYellow);
    drum.position.set(-11.0, 2.98, nz);
    const drop = new THREE.Mesh(
      track(createCoiledHoseGeometry(0.048, 1.15, 8, 0.011)),
      hallMats.airPipeBlueMat
    );
    drop.position.set(-11.0, 2.9, nz);
    details.add(drum, drop);
  }

  // =========================================================================
  // 9. DAILY SHIFT GEMBA HUDDLE KIOSK (+2.0, -0.95) & FLOOR SCRUBBER BOT (Z = +8.2)
  // =========================================================================
  const gembaGrp = new THREE.Group();
  gembaGrp.position.set(2.0, 0, -0.95);
  const gPostGeo = track(new RoundedBoxGeometry(0.06, 2.12, 0.06, 2, 0.01));
  for (const gx of [-0.92, 0.92]) {
    const gp = new THREE.Mesh(gPostGeo, matBrushedSteel);
    gp.position.set(gx, 1.06, 0);
    gembaGrp.add(gp);
  }
  const gHeader = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.94, 0.22, 0.1, 2, 0.015)),
    matSafetyGreen
  );
  gHeader.position.set(0, 2.02, 0);
  const gembaTex = track(createGembaBoardTexture(maxAnisotropy));
  const gBoard = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.76, 1.12, 0.06, 2, 0.01)),
    matDarkFrame
  );
  gBoard.position.set(0, 1.32, 0);
  const gFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.68, 1.04)),
    track(new THREE.MeshBasicMaterial({ map: gembaTex }))
  );
  gFace.position.set(0, 1.32, 0.035);
  // PPE Hard-Hat Side Rack + Water Cooler
  const ppeShelf = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.54, 0.05, 0.28, 2, 0.01)),
    matDarkFrame
  );
  ppeShelf.position.set(-1.24, 1.25, 0);
  const hatGeo = track(new THREE.SphereGeometry(0.105, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
  for (const [hx, mat] of [
    [-1.4, matSafetyYellow],
    [-1.24, hallMats.forkliftOrangeMat],
    [-1.08, matMotorBlue],
  ] as Array<[number, THREE.Material]>) {
    const hat = new THREE.Mesh(hatGeo, mat);
    hat.position.set(hx, 1.28, 0);
    gembaGrp.add(hat);
  }
  const coolerBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.36, 1.02, 0.36, 2, 0.02)),
    matBrushedSteel
  );
  coolerBody.position.set(1.26, 0.51, 0);
  const coolerJug = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 14)),
    matBoothGlass
  );
  coolerJug.position.set(1.26, 1.23, 0);
  gembaGrp.add(gHeader, gBoard, gFace, ppeShelf, coolerBody, coolerJug);
  details.add(gembaGrp);

  // Autonomous Industrial Floor Scrubber Bot (patrols South Walkway Z = +8.2)
  const scrubberBot = new THREE.Group();
  scrubberBot.position.set(-4.0, 0, 8.2);
  const scrubBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.08, 0.72, 0.72, 3, 0.06)),
    matSafetyYellow
  );
  scrubBody.position.set(0, 0.44, 0);
  scrubBody.castShadow = true;
  const scrubTank = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.74, 0.36, 0.62, 3, 0.04)),
    matCabinetSteel
  );
  scrubTank.position.set(-0.08, 0.88, 0);
  const scrubSkirt = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.16, 0.12, 0.78, 2, 0.03)),
    matDarkFrame
  );
  scrubSkirt.position.set(0, 0.08, 0);
  const scrubLidar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.065, 0.1, 14)),
    matDarkFrame
  );
  scrubLidar.position.set(0.46, 0.84, 0);
  const scrubStrobe = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 12)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.78,
      })
    )
  );
  scrubStrobe.position.set(-0.34, 1.12, 0);
  const scrubSqueegee = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.14, 0.08, 0.88, 2, 0.02)),
    matDarkFrame
  );
  scrubSqueegee.position.set(-0.58, 0.04, 0);

  const scrubberDiscs: THREE.Mesh[] = [];
  const discGeo = track(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16));
  for (const dz of [-0.18, 0.18]) {
    const disc = new THREE.Mesh(discGeo, matMotorBlue);
    disc.position.set(0.32, 0.03, dz);
    scrubberBot.add(disc);
    scrubberDiscs.push(disc);
  }
  const spotCone = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.32, 20)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  spotCone.rotation.x = -Math.PI / 2;
  spotCone.position.set(1.25, 0.015, 0);
  scrubberBot.add(
    scrubBody,
    scrubTank,
    scrubSkirt,
    scrubLidar,
    scrubStrobe,
    scrubSqueegee,
    spotCone
  );
  details.add(scrubberBot);

  // Glossy Wet Floor Sheen Trail directly behind Scrubber Bot along Z = +8.2
  const wetTrailMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.38,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const wetTrailGeo = track(new THREE.PlaneGeometry(2.8, 0.78));
  wetTrailGeo.rotateX(-Math.PI / 2);
  const wetTrailMesh = new THREE.Mesh(wetTrailGeo, wetTrailMat);
  wetTrailMesh.position.set(-5.8, 0.017, 8.2);
  details.add(wetTrailMesh);

  // Line-Side Kitting Trolley & Associate Micro-Loop along South-Center Trim Corridor (Z = +5.85, X: -1.8 .. +2.8)
  const kittingRoot = new THREE.Group();
  kittingRoot.position.set(-1.8, 0, 5.85);

  const assocVestMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65, metalness: 0.05 })
  );
  const assocPantsMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.84, metalness: 0.04 })
  );
  const assocSkinMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc28a64, roughness: 0.65, metalness: 0.02 })
  );
  const assocCapMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.08 })
  );

  const assocLegGeo = track(new THREE.CapsuleGeometry(0.052, 0.58, 5, 8));
  const assocBootGeo = track(new RoundedBoxGeometry(0.1, 0.075, 0.2, 2, 0.015));
  const assocLeftLeg = new THREE.Group();
  assocLeftLeg.position.set(-0.09, 0.78, 0);
  const assocRightLeg = new THREE.Group();
  assocRightLeg.position.set(0.09, 0.78, 0);
  for (const lg of [assocLeftLeg, assocRightLeg]) {
    const lm = new THREE.Mesh(assocLegGeo, assocPantsMat);
    lm.position.y = -0.35;
    lm.castShadow = true;
    const bm = new THREE.Mesh(assocBootGeo, matDarkFrame);
    bm.position.set(0, -0.73, 0.02);
    lg.add(lm, bm);
  }
  const assocTorso = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.34, 0.48, 0.2, 3, 0.04)),
    assocVestMat
  );
  assocTorso.position.y = 1.05;
  assocTorso.castShadow = true;
  const assocHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 12, 10)), assocSkinMat);
  assocHead.position.set(0, 1.44, 0);
  const assocCap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.098, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    assocCapMat
  );
  assocCap.position.set(0, 1.46, 0);

  const assocArmGeo = track(new THREE.CapsuleGeometry(0.038, 0.4, 5, 8));
  const assocLeftArm = new THREE.Group();
  assocLeftArm.position.set(-0.21, 1.24, 0);
  const alm = new THREE.Mesh(assocArmGeo, assocVestMat);
  alm.position.y = -0.2;
  assocLeftArm.add(alm);
  assocLeftArm.rotation.x = -0.78;

  const assocRightArm = new THREE.Group();
  assocRightArm.position.set(0.21, 1.24, 0);
  const armMesh = new THREE.Mesh(assocArmGeo, assocVestMat);
  armMesh.position.y = -0.2;
  assocRightArm.add(armMesh);
  assocRightArm.rotation.x = -0.78;

  // Compact Tubular Steel Kitting Cart directly in front (+Z local)
  const trolleyGrp = new THREE.Group();
  trolleyGrp.position.set(0, 0, 0.62);
  const trDeckGeo = track(new RoundedBoxGeometry(0.68, 0.04, 0.56, 2, 0.01));
  for (const dy of [0.16, 0.56, 0.94]) {
    const dk = new THREE.Mesh(trDeckGeo, matCabinetSteel);
    dk.position.y = dy;
    trolleyGrp.add(dk);
  }
  const trPostGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 0.96, 8));
  for (const [px, pz] of [
    [-0.31, -0.25],
    [0.31, -0.25],
    [-0.31, 0.25],
    [0.31, 0.25],
  ] as Array<[number, number]>) {
    const p = new THREE.Mesh(trPostGeo, matBrushedSteel);
    p.position.set(px, 0.52, pz);
    trolleyGrp.add(p);
  }
  const pushHandle = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.018, 0.018, 0.64, 8)),
    matSafetyYellow
  );
  pushHandle.rotation.z = Math.PI / 2;
  pushHandle.position.set(0, 0.98, -0.28);
  trolleyGrp.add(pushHandle);

  const miniKltGeo = track(new RoundedBoxGeometry(0.26, 0.16, 0.34, 2, 0.01));
  for (const [bx, by, bm] of [
    [-0.16, 0.66, matKltBlue],
    [0.16, 0.66, matKltGrey],
    [-0.16, 1.04, matKltGrey],
    [0.16, 1.04, matKltBlue],
  ] as Array<[number, number, THREE.Material]>) {
    const bin = new THREE.Mesh(miniKltGeo, bm);
    bin.position.set(bx, by, 0.02);
    trolleyGrp.add(bin);
  }
  const trWheelGeo2 = track(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 10));
  trWheelGeo2.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.28, -0.22],
    [0.28, -0.22],
    [-0.28, 0.22],
    [0.28, 0.22],
  ] as Array<[number, number]>) {
    const cw = new THREE.Mesh(trWheelGeo2, matDarkFrame);
    cw.position.set(wx, 0.06, wz);
    trolleyGrp.add(cw);
  }

  kittingRoot.add(
    assocLeftLeg,
    assocRightLeg,
    assocTorso,
    assocHead,
    assocCap,
    assocLeftArm,
    assocRightArm,
    trolleyGrp
  );
  details.add(kittingRoot);

  // =========================================================================
  // 10. EXTERIOR SHIPPING YARD BEYOND OPEN NORTH DOCK (Z = -16.2 .. -28.5)
  // =========================================================================
  const yardGrp = new THREE.Group();
  const extApron = new THREE.Mesh(
    track(new THREE.PlaneGeometry(50, 15.5)),
    track(new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.92, metalness: 0.04 }))
  );
  extApron.rotation.x = -Math.PI / 2;
  extApron.position.set(2.0, -0.025, -23.2);
  extApron.receiveShadow = true;
  yardGrp.add(extApron);

  // Security perimeter fence along Z = -28.5
  const secPostGeo = track(new RoundedBoxGeometry(0.1, 2.45, 0.1, 2, 0.01));
  for (let fx = -21; fx <= 25; fx += 4.6) {
    const fp = new THREE.Mesh(secPostGeo, hallMats.galvTrayMat);
    fp.position.set(fx, 1.225, -28.5);
    yardGrp.add(fp);
  }
  const secMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(46, 2.2)),
    hallMats.wireMeshMat
  );
  secMesh.position.set(2.0, 1.15, -28.5);
  yardGrp.add(secMesh);

  // 3 Exterior Yard Floodlight Poles
  const poleGeo = track(new THREE.CylinderGeometry(0.08, 0.12, 8.2, 12));
  const lampHeadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      emissive: 0xfde68a,
      emissiveIntensity: 0.68,
    })
  );
  for (const px of [-10.0, 4.0, 21.0]) {
    const pole = new THREE.Mesh(poleGeo, hallMats.galvTrayMat);
    pole.position.set(px, 4.1, -26.8);
    const arm = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.14, 0.12, 0.95, 2, 0.015)),
      matDarkFrame
    );
    arm.position.set(px, 8.15, -26.35);
    const lamp = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.55, 0.08, 0.28, 2, 0.01)),
      lampHeadMat
    );
    lamp.position.set(px, 8.05, -25.95);
    yardGrp.add(pole, arm, lamp);
  }

  // Second Parked 53-ft Semi-Trailer on Landing Legs (X = +9.2, Z = -21.5)
  const parkedTrailer = new THREE.Group();
  parkedTrailer.position.set(9.2, 0, -21.5);
  const trWallMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.22 })
  );
  const trBox = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.58, 2.92, 8.2, 2, 0.03)),
    trWallMat
  );
  trBox.position.set(0, 2.28, 0);
  trBox.castShadow = true;
  const trFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.3, 0.26, 7.9, 2, 0.02)),
    matDarkFrame
  );
  trFrame.position.set(0, 0.72, 0);
  const legGeo = track(new RoundedBoxGeometry(0.12, 0.72, 0.12, 2, 0.01));
  for (const lx of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(legGeo, matCastIron);
    leg.position.set(lx, 0.36, -2.35);
    parkedTrailer.add(leg);
  }
  const trWheelGeo = track(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 18));
  trWheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [2.15, 3.25]) {
    for (const wx of [-1.1, 1.1]) {
      const w = new THREE.Mesh(trWheelGeo, matDarkFrame);
      w.position.set(wx, 0.45, wz);
      parkedTrailer.add(w);
    }
  }
  parkedTrailer.add(trBox, trFrame);
  yardGrp.add(parkedTrailer);

  // Dual Vertical Nitrogen (N2) & Process Coolant Storage Silos + Pipe Bridge (X = -12.5, Z = -19.5)
  const siloGrp = new THREE.Group();
  siloGrp.position.set(-12.5, 0, -19.5);
  const siloPad = new THREE.Mesh(
    track(new RoundedBoxGeometry(4.8, 0.18, 2.6, 2, 0.02)),
    matCastIron
  );
  siloPad.position.y = 0.09;
  siloGrp.add(siloPad);
  const siloCylGeo = track(new THREE.CylinderGeometry(0.88, 0.88, 5.4, 24));
  const siloDomeGeo = track(new THREE.SphereGeometry(0.88, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (const [sx, sMat] of [
    [-1.15, matBrushedSteel],
    [1.15, matCabinetSteel],
  ] as Array<[number, THREE.Material]>) {
    const body = new THREE.Mesh(siloCylGeo, sMat);
    body.position.set(sx, 2.95, 0);
    body.castShadow = true;
    const dome = new THREE.Mesh(siloDomeGeo, sMat);
    dome.position.set(sx, 5.65, 0);
    const band = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.9, 0.9, 0.18, 24)),
      matMotorBlue
    );
    band.position.set(sx, 4.6, 0);
    siloGrp.add(body, dome, band);
  }
  // Caged ladder & insulated overhead stainless pipe bridge into North factory wall
  const ladderRailGeo = track(new RoundedBoxGeometry(0.05, 5.6, 0.05, 1, 0.005));
  for (const lx of [-0.18, 0.18]) {
    const r = new THREE.Mesh(ladderRailGeo, matSafetyYellow);
    r.position.set(lx, 2.95, 0.98);
    siloGrp.add(r);
  }
  const pipeBridge = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.11, 4.6, 12)),
    matBrushedSteel
  );
  pipeBridge.rotation.x = Math.PI / 2;
  pipeBridge.position.set(0, 4.35, 2.25);
  siloGrp.add(pipeBridge);
  yardGrp.add(siloGrp);

  // Exterior Perimeter Asphalt Road, Security Gatehouse & Distant Industrial Campus Silhouettes (Single-Batched, Zero Shadow Cost)
  const asphaltRoadMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1d222a, roughness: 0.94, metalness: 0.04 })
  );
  const northRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(88, 7.2)), asphaltRoadMat);
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.position.set(4.0, -0.032, -33.2);
  const eastSpurRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 56)), asphaltRoadMat);
  eastSpurRoad.rotation.x = -Math.PI / 2;
  eastSpurRoad.position.set(36.8, -0.03, -8.5);
  yardGrp.add(northRoad, eastSpurRoad);

  const roadDashMat = track(
    new THREE.MeshBasicMaterial({ color: 0xd9a426, transparent: true, opacity: 0.7, depthWrite: false })
  );
  const roadDashGeo = track(new THREE.PlaneGeometry(2.4, 0.14));
  roadDashGeo.rotateX(-Math.PI / 2);
  for (let rx = -34; rx <= 34; rx += 5.2) {
    const d = new THREE.Mesh(roadDashGeo, roadDashMat);
    d.position.set(rx, -0.022, -33.2);
    yardGrp.add(d);
  }

  // Security Gatehouse Cabin & Striped Barrier Arm (-22.0, -30.2)
  const gateCabin = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.8, 2.55, 2.2, 2, 0.03)),
    matCabinetSteel
  );
  gateCabin.position.set(-22.0, 1.275, -29.6);
  const gateRoof = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.2, 0.16, 2.6, 2, 0.02)),
    matDarkFrame
  );
  gateRoof.position.set(-22.0, 2.62, -29.6);
  const gateWin = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.75, 0.85)),
    track(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }))
  );
  gateWin.position.set(-22.0, 1.65, -30.72);
  gateWin.rotation.y = Math.PI;
  const gatePost = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.28, 1.05, 0.28, 2, 0.02)),
    hallMats.forkliftOrangeMat
  );
  gatePost.position.set(-19.8, 0.525, -30.5);
  const barrierArm = new THREE.Mesh(
    track(new RoundedBoxGeometry(4.2, 0.08, 0.06, 1, 0.01)),
    hallMats.hazardChevronMat
  );
  barrierArm.position.set(-17.7, 0.88, -30.5);
  yardGrp.add(gateCabin, gateRoof, gateWin, gatePost, barrierArm);

  // Distant Low-Detail Industrial Campus Horizon Silhouettes (muted slate, zero shadow cost)
  const horizonMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1a212c, roughness: 0.9, metalness: 0.15 })
  );
  for (const [hx, hy, hz, hw, hh, hd] of [
    [-28, 4.5, -52, 24, 9.0, 14],
    [6, 5.2, -55, 30, 10.4, 15],
    [34, 3.8, -48, 18, 7.6, 14],
    [52, 4.8, -14, 14, 9.6, 24],
    [54, 4.0, 16, 14, 8.0, 22],
  ] as Array<[number, number, number, number, number, number]>) {
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), horizonMat);
    bldg.position.set(hx, hy - 0.05, hz);
    bldg.castShadow = false;
    bldg.receiveShadow = false;
    yardGrp.add(bldg);
  }

  details.add(yardGrp);

  // =========================================================================
  // 11. OVERHEAD SUSPENDED ZONE & AISLE WAYFINDING BANNERS (CRANE-CLEAR)
  // =========================================================================
  const bannerSpecs: Array<{
    x: number;
    y: number;
    z: number;
    ry: number;
    title: string;
    subtitle: string;
    accent: string;
    dropH: number;
  }> = [
    {
      x: -15.5,
      y: 6.2,
      z: -3.8,
      ry: 0,
      title: 'AISLE 1 · BIW & PAINT',
      subtitle: 'STAMP -> SPOT-WELD -> E-COAT -> IR',
      accent: '#38bdf8',
      dropH: 4.1,
    },
    {
      x: 15.0,
      y: 6.2,
      z: 0.2,
      ry: Math.PI / 2,
      title: 'TURN 1 · SL-201 LIFT',
      subtitle: 'AISLE 1 TO +1.92m EMS TRANSFER',
      accent: '#f59e0b',
      dropH: 4.1,
    },
    {
      x: 0.0,
      y: 6.2,
      z: 14.0,
      ry: 0,
      title: 'AISLE 3 · EOL & QA',
      subtitle: 'FLUID FILL -> WATER TEST -> DYNO',
      accent: '#76b900',
      dropH: 4.1,
    },
    {
      x: 16.8,
      y: 5.5,
      z: -14.1,
      ry: 0,
      title: 'NORTH DOCK 01',
      subtitle: 'INBOUND PALLETS & ASRS RECEIVING',
      accent: '#22c55e',
      dropH: 4.8,
    },
  ];
  const signRodGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 1, 8));
  for (const b of bannerSpecs) {
    const bGrp = new THREE.Group();
    bGrp.position.set(b.x, b.y, b.z);
    bGrp.rotation.y = b.ry;

    const tex = track(createWayfindingBannerTexture(b.title, b.subtitle, b.accent, maxAnisotropy));
    const faceMat = track(new THREE.MeshBasicMaterial({ map: tex }));
    const board = new THREE.Mesh(
      track(new RoundedBoxGeometry(3.25, 0.98, 0.08, 2, 0.015)),
      matDarkFrame
    );
    const front = new THREE.Mesh(track(new THREE.PlaneGeometry(3.12, 0.88)), faceMat);
    front.position.z = 0.045;
    const back = new THREE.Mesh(track(new THREE.PlaneGeometry(3.12, 0.88)), faceMat);
    back.rotation.y = Math.PI;
    back.position.z = -0.045;

    for (const rx of [-1.2, 1.2]) {
      const rod = new THREE.Mesh(signRodGeo, matBrushedSteel);
      rod.scale.y = b.dropH;
      rod.position.set(rx, 0.48 + b.dropH * 0.5, 0);
      bGrp.add(rod);
    }
    bGrp.add(board, front, back);
    details.add(bGrp);
  }

  // =========================================================================
  // 12. EAST SHIPPING YARD ASPHALT APRON & AUTO-CARRIER CAR HAULER (29.2, +12.2)
  // =========================================================================
  const eastYard = new THREE.Group();
  const eastApron = new THREE.Mesh(
    track(new THREE.PlaneGeometry(14.5, 14.5)),
    track(new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.92, metalness: 0.04 }))
  );
  eastApron.rotation.x = -Math.PI / 2;
  eastApron.position.set(29.5, 0.006, 12.2);
  eastApron.receiveShadow = true;
  eastYard.add(eastApron);

  // Loading bay lane guide stripes leading straight out East door onto carrier ramps
  for (const sz of [-1.15, 1.15]) {
    const lane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(6.5, 0.12)),
      hallMats.hazardChevronMat
    );
    lane.rotation.x = -Math.PI / 2;
    lane.position.set(25.2, 0.012, 12.2 + sz);
    eastYard.add(lane);
  }

  const hauler = new THREE.Group();
  hauler.position.set(29.8, 0, 12.2);

  // Hauler Semi Tractor Cab facing East (+X)
  const hCabChassis = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.4, 0.34, 2.2, 2, 0.03)),
    matDarkFrame
  );
  hCabChassis.position.set(2.4, 0.44, 0);
  const hCabMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x0f4c81, roughness: 0.28, metalness: 0.45, clearcoat: 0.7 })
  );
  const hCabBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.1, 2.25, 2.42, 4, 0.08)),
    hCabMat
  );
  hCabBody.position.set(2.1, 1.72, 0);
  hCabBody.castShadow = true;
  const hCabHood = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.18, 1.02, 2.34, 3, 0.08)),
    hCabMat
  );
  hCabHood.position.set(3.65, 1.14, 0);

  // Multi-deck open steel car-carrier trailer extending West (-X) toward the open shipping bay
  const trChassis = new THREE.Mesh(
    track(new RoundedBoxGeometry(7.2, 0.26, 2.34, 2, 0.02)),
    matDarkFrame
  );
  trChassis.position.set(-2.3, 0.62, 0);
  const lowerDeck = new THREE.Mesh(
    track(new RoundedBoxGeometry(6.8, 0.1, 2.38, 2, 0.015)),
    hallMats.galvTrayMat
  );
  lowerDeck.position.set(-2.3, 0.82, 0);
  const upperDeck = new THREE.Mesh(
    track(new RoundedBoxGeometry(6.5, 0.1, 2.38, 2, 0.015)),
    matMotorBlue
  );
  upperDeck.position.set(-2.2, 2.48, 0);
  upperDeck.rotation.z = -0.04;

  // Vertical Carrier Frame Uprights
  const hPostGeo = track(new RoundedBoxGeometry(0.14, 2.55, 0.14, 2, 0.015));
  for (const hx of [-5.2, -2.2, 0.6]) {
    for (const hz of [-1.14, 1.14]) {
      const hp = new THREE.Mesh(hPostGeo, matSafetyYellow);
      hp.position.set(hx, 1.65, hz);
      hauler.add(hp);
    }
  }

  // Twin Sloped Rear Loading Ramps bridging slab to lower carrier deck
  const rampGeo = track(new RoundedBoxGeometry(2.2, 0.08, 0.52, 2, 0.01));
  for (const rz of [-0.62, 0.62]) {
    const r = new THREE.Mesh(rampGeo, matSafetyYellow);
    r.position.set(-6.5, 0.42, rz);
    r.rotation.z = 0.34;
    hauler.add(r);
  }

  // Tandem Hauler Wheels
  const hWheelGeo = track(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 18));
  hWheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-4.6, -3.5, 1.8, 3.6]) {
    for (const wz of [-1.12, 1.12]) {
      const hw = new THREE.Mesh(hWheelGeo, matDarkFrame);
      hw.position.set(wx, 0.45, wz);
      hauler.add(hw);
    }
  }

  // Two Finished EVs Loaded Aboard Lower & Upper Carrier Decks
  const loadedLow = buildDetailedCarOnSkid(carMatsCobalt, track, false);
  loadedLow.position.set(-2.4, 0.88, 0);
  const loadedTop = buildDetailedCarOnSkid(carMatsSilver, track, false);
  loadedTop.position.set(-2.2, 2.54, 0);
  loadedTop.rotation.z = -0.04;

  hauler.add(hCabChassis, hCabBody, hCabHood, trChassis, lowerDeck, upperDeck, loadedLow, loadedTop);
  eastYard.add(hauler);
  details.add(eastYard);

  // =========================================================================
  // 13. SIX FLOOR AMR FIDUCIAL QR NAVIGATION TARGETS (NORTH LOGISTICS LOOP)
  // =========================================================================
  const fidGeo = track(new THREE.PlaneGeometry(0.44, 0.44));
  fidGeo.rotateX(-Math.PI / 2);
  const fidTags: Array<[number, number, string]> = [
    [-8.0, -7.25, 'QR-01'],
    [0.0, -7.25, 'QR-02'],
    [9.5, -7.25, 'QR-03'],
    [14.2, -7.25, 'QR-04'],
    [14.2, -10.8, 'QR-05'],
    [7.5, -13.8, 'QR-06'],
  ];
  for (const [qx, qz, code] of fidTags) {
    const qTex = track(createFiducialQrTexture(code, maxAnisotropy));
    const qMesh = new THREE.Mesh(
      fidGeo,
      track(
        new THREE.MeshBasicMaterial({
          map: qTex,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      )
    );
    qMesh.position.set(qx, 0.017, qz);
    details.add(qMesh);
  }

  // =========================================================================
  // 14. PEDESTRIAN ZEBRA CROSSWALKS & PROTECTIVE CURB BOLLARDS
  // =========================================================================
  const zebraTex = track(createZebraCrosswalkTexture(maxAnisotropy));
  const zebraMat = track(
    new THREE.MeshBasicMaterial({
      map: zebraTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const zebraGeo = track(new THREE.PlaneGeometry(1.75, 3.2));
  const curbBolGeo = track(new THREE.CylinderGeometry(0.065, 0.075, 0.85, 12));
  for (const [zx, zz] of [
    [0.0, 0.2],
    [6.5, 8.2],
  ] as Array<[number, number]>) {
    const zw = new THREE.Mesh(zebraGeo, zebraMat);
    zw.rotation.x = -Math.PI / 2;
    zw.position.set(zx, 0.018, zz);
    details.add(zw);
    for (const bx of [-1.05, 1.05]) {
      for (const bz of [-1.45, 1.45]) {
        const bol = new THREE.Mesh(curbBolGeo, matSafetyYellow);
        bol.position.set(zx + bx, 0.425, zz + bz);
        details.add(bol);
      }
    }
  }

  // =========================================================================
  // 15. ILLUMINATED EMERGENCY EXIT PORTALS & PHOTOLUMINESCENT EGRESS ARROWS
  // =========================================================================
  const exitTex = track(createExitSignTexture(maxAnisotropy));
  const exitSignMat = track(new THREE.MeshBasicMaterial({ map: exitTex }));
  const egressArrowTex = track(createEgressArrowTexture(maxAnisotropy));
  const egressArrowMat = track(
    new THREE.MeshBasicMaterial({
      map: egressArrowTex,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const exitDoorGeo = track(new RoundedBoxGeometry(1.05, 2.25, 0.08, 2, 0.01));
  const exitSignGeo = track(new THREE.PlaneGeometry(0.64, 0.24));
  const egressFloorGeo = track(new THREE.PlaneGeometry(0.75, 0.75));
  for (const [ex, ez, ry, ax, az, ary] of [
    [0.2, 21.25, Math.PI, 0.2, 18.8, Math.PI],
    [-22.15, -6.8, Math.PI / 2, -20.2, -6.8, Math.PI / 2],
    [22.15, 6.2, -Math.PI / 2, 20.1, 6.2, -Math.PI / 2],
  ] as Array<[number, number, number, number, number, number]>) {
    const doorGrp = new THREE.Group();
    doorGrp.position.set(ex, 0, ez);
    doorGrp.rotation.y = ry;
    const dMesh = new THREE.Mesh(exitDoorGeo, matSafetyGreen);
    dMesh.position.y = 1.125;
    const bar = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.74, 0.06, 0.08, 1, 0.008)),
      matBrushedSteel
    );
    bar.position.set(0, 1.04, 0.06);
    const signBox = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.68, 0.28, 0.08, 2, 0.01)),
      matDarkFrame
    );
    signBox.position.set(0, 2.52, 0.06);
    const signFace = new THREE.Mesh(exitSignGeo, exitSignMat);
    signFace.position.set(0, 2.52, 0.105);
    doorGrp.add(dMesh, bar, signBox, signFace);
    details.add(doorGrp);

    const arrow = new THREE.Mesh(egressFloorGeo, egressArrowMat);
    arrow.rotation.x = -Math.PI / 2;
    arrow.rotation.z = ary;
    arrow.position.set(ax, 0.019, az);
    details.add(arrow);
  }

  // =========================================================================
  // 16. SEQUENCED WINDSHIELD GLASS DELIVERY DOLLY (-3.5, 5.75) & EMPTY KLT BUFFER (17.1, -10.5)
  // =========================================================================
  const glassDolly = new THREE.Group();
  glassDolly.position.set(-3.5, 0, 5.75);
  const gdBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.15, 0.1, 0.78, 2, 0.015)),
    hallMats.stillageBlueMat
  );
  gdBase.position.y = 0.12;
  const gdFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.05, 0.85, 0.12, 2, 0.015)),
    matSafetyYellow
  );
  gdFrame.position.set(0, 0.58, 0);
  glassDolly.add(gdBase, gdFrame);
  const seqPaneGeo = track(new RoundedBoxGeometry(0.46, 0.72, 0.018, 2, 0.006));
  for (let p = 0; p < 5; p++) {
    const pane = new THREE.Mesh(seqPaneGeo, carMatsSilver.glass);
    pane.position.set(-0.36 + p * 0.18, 0.54, -0.2);
    pane.rotation.x = -0.14;
    glassDolly.add(pane);
  }
  details.add(glassDolly);

  // Empty-Returnable KLT Tote Staging Buffer in North-East Logistics Margin (+17.1, -10.5)
  buildKanbanRack(17.1, -10.5, 1.55, 1.85, 0.88, (rack) => {
    for (let tier = 0; tier < 3; tier++) {
      const sy = 0.5 + tier * 0.63;
      for (let col = 0; col < 2; col++) {
        const bin = new THREE.Mesh(kltGeo, (tier + col) % 2 === 0 ? matKltGrey : matKltBlue);
        bin.position.set(-0.34 + col * 0.68, sy, 0);
        rack.add(bin);
      }
    }
  });

  // =========================================================================
  // 17. VERTICAL ASME COMPRESSED-AIR RECEIVER & DRYER SKID (-7.8, +18.6)
  // =========================================================================
  const airSkid = new THREE.Group();
  airSkid.position.set(-7.8, 0, 18.6);
  const asmeBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.35, 0.12, 1.45, 2, 0.02)),
    matDarkFrame
  );
  asmeBase.position.y = 0.06;
  const asmeBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.46, 0.46, 2.35, 20)),
    hallMats.airPipeBlueMat
  );
  asmeBody.position.set(-0.58, 1.45, 0);
  asmeBody.castShadow = true;
  const asmeDomeGeo = track(new THREE.SphereGeometry(0.46, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const asmeTop = new THREE.Mesh(asmeDomeGeo, hallMats.airPipeBlueMat);
  asmeTop.position.set(-0.58, 2.62, 0);
  const dryerCab = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.92, 1.55, 0.92, 2, 0.025)),
    matCabinetSteel
  );
  dryerCab.position.set(0.54, 0.89, 0);
  const reliefValve = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 10)),
    hallMats.forkliftOrangeMat
  );
  reliefValve.position.set(-0.58, 3.12, 0);
  const airHeaderRiser = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.055, 3.2, 10)),
    hallMats.airPipeBlueMat
  );
  airHeaderRiser.position.set(0.54, 3.2, -0.2);
  airSkid.add(asmeBase, asmeBody, asmeTop, dryerCab, reliefValve, airHeaderRiser);
  details.add(airSkid);

  // =========================================================================
  // 18. HV EV BATTERY THERMAL-QUARANTINE SANDBOX BAY (+8.2, 0, +6.95)
  // =========================================================================
  const quarGrp = new THREE.Group();
  quarGrp.position.set(8.2, 0, 6.95);
  const qBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.75, 0.62, 1.18, 2, 0.02)),
    matHvOrange
  );
  qBase.position.y = 0.31;
  const qSandBed = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.55, 0.08, 0.98, 2, 0.01)),
    track(new THREE.MeshStandardMaterial({ color: 0xd6b888, roughness: 0.92, metalness: 0.02 }))
  );
  qSandBed.position.y = 0.64;
  const qPost = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.09, 2.35, 0.09, 2, 0.01)),
    matDarkFrame
  );
  qPost.position.set(0.75, 1.175, 0.48);
  const qCam = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.18, 0.14, 0.26, 2, 0.01)),
    matCastIron
  );
  qCam.position.set(0.65, 2.28, 0.34);
  qCam.rotation.x = 0.55;
  const qDeluge = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 10)),
    matFireRed
  );
  qDeluge.position.set(0, 2.15, 0.45);
  const rescueHookShaft = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.018, 0.018, 1.55, 8)),
    matSafetyYellow
  );
  rescueHookShaft.rotation.z = Math.PI / 2;
  rescueHookShaft.position.set(0, 0.5, -0.64);
  quarGrp.add(qBase, qSandBed, qPost, qCam, qDeluge, rescueHookShaft);
  details.add(quarGrp);

  // =========================================================================
  // 19. EXTERIOR EAST YARD 800V DC FAST-CHARGE COMMISSIONING CANOPY (27.5, +5.4)
  // =========================================================================
  const evBay = new THREE.Group();
  evBay.position.set(27.5, 0, 5.4);
  const bayApron = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.2, 6.2)),
    track(new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.9, metalness: 0.04 }))
  );
  bayApron.rotation.x = -Math.PI / 2;
  bayApron.position.y = 0.008;
  evBay.add(bayApron);

  const canPostGeo = track(new RoundedBoxGeometry(0.16, 3.1, 0.16, 2, 0.015));
  for (const [cx, cz] of [
    [-2.4, -2.2],
    [2.4, -2.2],
    [-2.4, 2.2],
    [2.4, 2.2],
  ] as Array<[number, number]>) {
    const cp = new THREE.Mesh(canPostGeo, matDarkFrame);
    cp.position.set(cx, 1.55, cz);
    evBay.add(cp);
  }
  const canRoof = new THREE.Mesh(
    track(new RoundedBoxGeometry(5.6, 0.14, 5.2, 2, 0.02)),
    hallMats.galvTrayMat
  );
  canRoof.position.y = 3.15;
  canRoof.rotation.z = -0.06;
  const solarMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f2544,
      roughness: 0.28,
      metalness: 0.45,
      clearcoat: 0.4,
      envMapIntensity: 0.5,
    })
  );
  const solarPanelGeo = track(new RoundedBoxGeometry(1.55, 0.04, 2.15, 1, 0.005));
  for (const sx of [-1.7, 0, 1.7]) {
    for (const sz of [-1.15, 1.15]) {
      const sp = new THREE.Mesh(solarPanelGeo, solarMat);
      sp.position.set(sx, 3.24 - sx * 0.06, sz);
      sp.rotation.z = -0.06;
      evBay.add(sp);
    }
  }
  const chPed = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.42, 1.65, 0.34, 2, 0.02)),
    matCabinetSteel
  );
  chPed.position.set(-1.95, 0.825, -0.45);
  const evChargerSocMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.72,
      roughness: 0.28,
    })
  );
  const socStrip = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.08, 1.15, 0.36, 1, 0.006)),
    evChargerSocMat
  );
  socStrip.position.set(-1.95, 0.92, -0.45);
  const chargeEv = buildDetailedCarOnSkid(carMatsCobalt, track, false);
  chargeEv.position.set(0.35, 0.02, -0.15);
  chargeEv.rotation.y = Math.PI;
  const chargeCablePts = [
    new THREE.Vector3(-1.75, 1.35, -0.45),
    new THREE.Vector3(-1.1, 0.32, -0.55),
    new THREE.Vector3(-0.35, 0.72, -0.52),
  ];
  const chargeCable = new THREE.Mesh(
    track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chargeCablePts), 14, 0.024, 6, false)),
    matDarkFrame
  );
  evBay.add(canRoof, chPed, socStrip, chargeEv, chargeCable);
  details.add(evBay);

  // =========================================================================
  // 20. EXTERIOR GLYCOL DRY-COOLER CONDENSER BANK (+2.8, 0, -16.8)
  // =========================================================================
  const dryCooler = new THREE.Group();
  dryCooler.position.set(2.8, 0, -16.8);
  const dcLegGeo = track(new RoundedBoxGeometry(0.14, 1.1, 0.14, 2, 0.01));
  for (const lx of [-2.1, 0, 2.1]) {
    for (const lz of [-0.65, 0.65]) {
      const l = new THREE.Mesh(dcLegGeo, matDarkFrame);
      l.position.set(lx, 0.55, lz);
      dryCooler.add(l);
    }
  }
  const dcFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(4.8, 0.78, 1.65, 2, 0.025)),
    hallMats.galvTrayMat
  );
  dcFrame.position.y = 1.48;
  dcFrame.castShadow = true;
  dryCooler.add(dcFrame);

  const dryCoolerFans: THREE.Group[] = [];
  const dcShroudGeo = track(new THREE.CylinderGeometry(0.56, 0.56, 0.24, 18, 1, true));
  const dcBladeGeo = track(new THREE.BoxGeometry(0.88, 0.02, 0.14));
  for (const fx of [-1.48, 0, 1.48]) {
    const shroud = new THREE.Mesh(dcShroudGeo, matDarkFrame);
    shroud.position.set(fx, 1.98, 0);
    dryCooler.add(shroud);
    const rotor = new THREE.Group();
    rotor.position.set(fx, 1.98, 0);
    for (let b = 0; b < 2; b++) {
      const bl = new THREE.Mesh(dcBladeGeo, matBrushedSteel);
      bl.rotation.y = (b * Math.PI) / 2;
      bl.rotation.x = 0.28;
      rotor.add(bl);
    }
    dryCooler.add(rotor);
    dryCoolerFans.push(rotor);
  }
  for (const px of [-0.65, 0.65]) {
    const pipe = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.08, 0.08, 1.85, 10)),
      hallMats.airPipeBlueMat
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(px, 1.35, 1.25);
    dryCooler.add(pipe);
  }
  details.add(dryCooler);

  // =========================================================================
  // 21. HAZMAT PAINT-SLUDGE & COOLANT SPILL-CONTAINMENT SUMP PAD (24.3, +0.4)
  // =========================================================================
  const hazGrp = new THREE.Group();
  hazGrp.position.set(24.3, 0, 0.4);
  const sumpTray = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.05, 0.22, 2.35, 2, 0.015)),
    matSafetyYellow
  );
  sumpTray.position.y = 0.11;
  const sumpGrate = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.9, 0.04, 2.2, 1, 0.005)),
    matCastIron
  );
  sumpGrate.position.y = 0.23;
  const shedRoof = new THREE.Mesh(
    track(new RoundedBoxGeometry(2.25, 0.1, 2.55, 2, 0.02)),
    hallMats.galvTrayMat
  );
  shedRoof.position.y = 2.22;
  const shedPostGeo = track(new RoundedBoxGeometry(0.08, 2.15, 0.08, 1, 0.008));
  for (const [px, pz] of [
    [-0.95, -1.08],
    [0.95, -1.08],
    [-0.95, 1.08],
    [0.95, 1.08],
  ] as Array<[number, number]>) {
    const sp = new THREE.Mesh(shedPostGeo, matDarkFrame);
    sp.position.set(px, 1.075, pz);
    hazGrp.add(sp);
  }
  const hDrumGeo = track(new THREE.CylinderGeometry(0.26, 0.26, 0.88, 16));
  for (const [dx, dz, dMat] of [
    [-0.45, -0.55, matFireRed],
    [0.45, -0.55, matMotorBlue],
    [-0.45, 0.55, matSafetyYellow],
    [0.45, 0.55, matBrushedSteel],
  ] as Array<[number, number, THREE.Material]>) {
    const hd = new THREE.Mesh(hDrumGeo, dMat);
    hd.position.set(dx, 0.68, dz);
    hazGrp.add(hd);
  }
  const placard = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.48, 0.48)),
    track(new THREE.MeshBasicMaterial({ map: track(createHazmatPlacardTexture(maxAnisotropy)) }))
  );
  placard.rotation.y = Math.PI / 2;
  placard.position.set(1.06, 1.45, 0);
  hazGrp.add(sumpTray, sumpGrate, shedRoof, placard);
  details.add(hazGrp);

  // Batch static sub-assemblies while keeping articulated jib booms, scrubber, wet trail, kitting associate & cooler fans separate
  const dynamicExclude = new Set<THREE.Object3D>([
    ...jibCranes.map((j) => j.boom),
    scrubberBot,
    wetTrailMesh,
    kittingRoot,
    ...dryCoolerFans,
  ]);
  batchStaticGroup(details, track, dynamicExclude);
  root.add(details);

  return {
    jibCranes,
    cellHmis,
    scrubberBot,
    scrubberDiscs,
    wetTrailMesh,
    wetTrailMat,
    kittingAssoc: {
      root: kittingRoot,
      leftLeg: assocLeftLeg,
      rightLeg: assocRightLeg,
      leftArm: assocLeftArm,
      rightArm: assocRightArm,
    },
    scadaLedMat,
    dryCoolerFans,
    evChargerSocMat,
  };
}

export function updatePlantEnvironmentDetails(
  handles: PlantDetailsHandles,
  sfcSnapshot: AllEquipmentSfcSnapshot | null,
  simClock: number,
  reducedMotion: boolean,
  lineFault = false
): void {
  if (!reducedMotion) {
    for (let i = 0; i < handles.jibCranes.length; i++) {
      const jib = handles.jibCranes[i];
      if (!lineFault) {
        jib.boom.rotation.y = jib.baseYaw + Math.sin(simClock * jib.speed + i * 1.4) * jib.amp;
      }
    }

    // Patrol autonomous floor scrubber bot back and forth along South Walkway (Z = +8.2, X: -10.5 .. +13.5)
    const phase = (simClock * 0.045) % 2;
    const goingEast = phase < 1;
    const u = goingEast ? phase : 2 - phase;
    const eased = u * u * (3 - 2 * u);
    const botX = -10.5 + eased * 24.0;
    handles.scrubberBot.position.x = botX;
    handles.scrubberBot.rotation.y = goingEast ? 0 : Math.PI;
    for (let i = 0; i < handles.scrubberDiscs.length; i++) {
      handles.scrubberDiscs[i].rotation.y += (i === 0 ? 1 : -1) * 0.25;
    }

    // Wet sheen trail directly behind scrubber squeegee
    const speedGlow = Math.sin(u * Math.PI);
    handles.wetTrailMesh.position.x = botX + (goingEast ? -1.85 : 1.85);
    handles.wetTrailMesh.scale.x = 0.4 + 0.6 * speedGlow;
    handles.wetTrailMat.opacity = 0.14 + 0.24 * speedGlow;

    // Kitting Trolley & Associate Micro-Loop along South-Center Trim Corridor (Z = +5.85, X: -1.8 .. +2.8)
    if (!lineFault) {
      const kp = (simClock * 0.075) % 2;
      const kEast = kp < 1;
      const ku = kEast ? kp : 2 - kp;
      const ks = ku * ku * (3 - 2 * ku);
      handles.kittingAssoc.root.position.x = -1.8 + ks * 4.6;
      handles.kittingAssoc.root.rotation.y = kEast ? Math.PI / 2 : -Math.PI / 2;
      const walkBlend = Math.sin(ks * Math.PI);
      const stride = Math.sin(simClock * 5.0) * 0.36 * walkBlend;
      handles.kittingAssoc.leftLeg.rotation.x = stride;
      handles.kittingAssoc.rightLeg.rotation.x = -stride;
      handles.kittingAssoc.leftArm.rotation.x = -0.78 - stride * 0.12;
      handles.kittingAssoc.rightArm.rotation.x = -0.78 + stride * 0.12;
    } else {
      handles.kittingAssoc.leftLeg.rotation.x = 0;
      handles.kittingAssoc.rightLeg.rotation.x = 0;
    }

    // Spin exterior glycol dry-cooler condenser fans & pulse EV 800V charger SoC bar
    for (let i = 0; i < handles.dryCoolerFans.length; i++) {
      handles.dryCoolerFans[i].rotation.y += 0.22;
    }
    handles.evChargerSocMat.emissiveIntensity = 0.55 + 0.32 * Math.sin(simClock * 2.8);

    // Pulse SCADA rack status LEDs
    handles.scadaLedMat.emissiveIntensity =
      0.65 + 0.28 * Math.sin(simClock * 5.2);
  }

  if (!sfcSnapshot) return;

  for (let i = 0; i < handles.cellHmis.length; i++) {
    const hmi = handles.cellHmis[i];
    const eq = sfcSnapshot.equipments[hmi.equipId];
    const def = EQUIPMENT_SFC_DEFS[hmi.equipId];
    const step = def.steps[eq.activeStepIndex] ?? def.steps[0];
    const pct = Math.round(eq.stepProgress * 100);
    const key = `${step.stepId}|${eq.liveMeasuredValue}|${eq.busStatus}|${Math.floor(pct / 10)}|${lineFault ? 1 : 0}`;
    if (key === hmi.lastKey) continue;
    hmi.lastKey = key;
    drawCellHmiCanvas(
      hmi.ctx,
      hmi.tex,
      hmi.label,
      def.fbName,
      step.stepId,
      step.title,
      step.sensorLabel,
      eq.liveMeasuredValue,
      eq.busStatus,
      pct,
      lineFault
    );
  }
}
