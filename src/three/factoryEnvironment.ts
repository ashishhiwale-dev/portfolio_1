import * as THREE from 'three';
import {
  RoundedBoxGeometry,
  batchStaticGroup,
  createIBeamGeometry,
} from './cadPrimitives';
import { IndustrialHallMaterials } from './factoryMaterials';

/**
 * Builds a realistic procedural Industrial Manufacturing Hall light-probe scene
 * for PMREMGenerator so metallic machinery, car clearcoats, chrome rods, and
 * epoxy concrete floors reflect authentic overhead high-bay LED banks and cool
 * northern clerestory daylight rather than flat white studio boxes.
 */
export function createIndustrialHallEnvScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x3b4450);

  // Bright daylight concrete floor bounce
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 48),
    new THREE.MeshBasicMaterial({ color: 0x4e555f })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4;
  envScene.add(floor);

  // Corrugated steel roof deck bounce
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 48),
    new THREE.MeshBasicMaterial({ color: 0x5a6370 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 12;
  envScene.add(ceiling);

  // Light-grey insulated cladding perimeter walls
  const wallMat = new THREE.MeshBasicMaterial({ color: 0x7d8692, side: THREE.DoubleSide });
  for (const [x, z, ry] of [
    [0, -18, 0],
    [0, 18, 0],
    [-22, 0, Math.PI / 2],
    [22, 0, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(44, 16), wallMat);
    w.position.set(x, 4, z);
    w.rotation.y = ry;
    envScene.add(w);
  }

  // Overcast northern clerestory daylight bands along upper perimeter walls
  const skylightMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.65, 0.72, 0.84),
    side: THREE.DoubleSide,
  });
  for (const [x, z, ry] of [
    [0, -17.5, 0],
    [0, 17.5, 0],
    [-21.5, 0, Math.PI / 2],
    [21.5, 0, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.4), skylightMat);
    band.position.set(x, 8.8, z);
    band.rotation.y = ry;
    envScene.add(band);
  }

  // Translucent polycarbonate roof skylight strips + calm high-bay LED luminaire banks
  // (replaces live RectAreaLights at zero per-pixel shader cost)
  const roofSkyMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.72, 0.8, 0.92) });
  for (const sz of [-10, -3.5, 3.0, 9.5]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(36, 1.5), roofSkyMat);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(0, 11.7, sz);
    envScene.add(strip);
  }

  const bayLedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.92, 0.86) });
  for (const z of [-10.0, -3.8, 4.2, 12.2]) {
    for (const x of [-12, -4, 4, 12]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.1), bayLedMat);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(x, 10.6, z);
      envScene.add(strip);
    }
  }

  // Soft warm ambient bounce from sunlit floor bay
  const warmBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 3.2),
    new THREE.MeshBasicMaterial({ color: 0x8c7356, side: THREE.DoubleSide })
  );
  warmBounce.position.set(16, 2, 10);
  warmBounce.rotation.y = -Math.PI / 3;
  envScene.add(warmBounce);

  return envScene;
}

function createCrosswalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);

  ctx.fillStyle = 'rgba(218, 178, 38, 0.78)';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(242, 0, 14, 512);

  ctx.fillStyle = 'rgba(236, 240, 245, 0.72)';
  for (let y = 18; y < 492; y += 52) {
    ctx.fillRect(32, y, 192, 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFloorLaneStencilTexture(
  label: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(224, 176, 36, 0.78)';
  ctx.font = 'bold 44px monospace';
  ctx.fillText(label, 20, 82);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSwitchgearDoorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#6c7684';
  ctx.fillRect(0, 0, 512, 256);

  for (let bx = 0; bx < 512; bx += 128) {
    ctx.strokeStyle = '#242931';
    ctx.lineWidth = 4;
    ctx.strokeRect(bx + 3, 6, 122, 244);

    // Louver vents at top & bottom
    ctx.fillStyle = '#20262f';
    for (let vy = 22; vy < 52; vy += 6) {
      ctx.fillRect(bx + 22, vy, 84, 2.5);
      ctx.fillRect(bx + 22, vy + 185, 84, 2.5);
    }

    // Rotary disconnect handle & warning triangle
    ctx.fillStyle = '#181c23';
    ctx.fillRect(bx + 14, 108, 12, 34);
    ctx.fillStyle = '#d49b1a';
    ctx.beginPath();
    ctx.moveTo(bx + 64, 86);
    ctx.lineTo(bx + 76, 108);
    ctx.lineTo(bx + 52, 108);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function drawAndonBoard(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  actualCount: number,
  cycleSec: string,
  oeeStr: string,
  lineFault = false
): void {
  ctx.fillStyle = lineFault ? '#180c10' : '#0e1116';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = lineFault ? '#ef4444' : '#2b3340';
  ctx.lineWidth = lineFault ? 10 : 8;
  ctx.strokeRect(8, 8, 1008, 240);

  ctx.fillStyle = lineFault ? '#fca5a5' : '#8fa0b5';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('LINE 01 · BIW TRANSFER CELL', 34, 60);

  ctx.fillStyle = lineFault ? '#ef4444' : '#76b900';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(lineFault ? 'E-STOP FAULT' : 'AUTO RUN', lineFault ? 700 : 770, 62);

  ctx.fillStyle = lineFault ? '#7f1d1d' : '#1d242e';
  ctx.fillRect(28, 84, 968, 4);

  const metrics: Array<[string, string, number, string]> = lineFault
    ? [
        ['ACTUAL', String(actualCount), 42, '#f87171'],
        ['STATION', 'BIW-02', 300, '#ef4444'],
        ['CYCLE', 'HOLD', 560, '#f59e0b'],
        ['SAFETY', 'STO-0', 810, '#ef4444'],
      ]
    : [
        ['ACTUAL', String(actualCount), 42, '#22c55e'],
        ['TARGET', '450', 300, '#e2e8f0'],
        ['CYCLE', cycleSec, 560, '#f59e0b'],
        ['OEE', oeeStr, 810, '#38bdf8'],
      ];
  metrics.forEach(([lbl, val, mx, color]) => {
    ctx.fillStyle = lineFault ? '#fda4af' : '#6e7c8f';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(lbl, mx, 130);
    ctx.fillStyle = color;
    ctx.font = 'bold 64px monospace';
    ctx.fillText(val, mx, 208);
  });

  tex.needsUpdate = true;
}

function createAndonBoardTexture(maxAnisotropy: number): {
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  drawAndonBoard(ctx, tex, 412, '14.2s', '94.6%', false);
  return { ctx, tex };
}

export function updateAndonBoardTexture(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  simClock: number,
  lineFault = false
): void {
  const sec = Math.floor(simClock);
  const actualCount = 412 + Math.floor(sec / 14);
  const cycleVal = (14.1 + Math.sin(sec * 0.25) * 0.2).toFixed(1);
  const oeeVal = (94.5 + Math.cos(sec * 0.12) * 0.3).toFixed(1);
  drawAndonBoard(ctx, tex, actualCount, `${cycleVal}s`, `${oeeVal}%`, lineFault);
}

function createLaptopScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18202c';
  ctx.fillRect(0, 0, 512, 320);
  // TIA Portal style top bar & project tree
  ctx.fillStyle = '#233247';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#dce7f5';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('S7-1500 · FB_SICAR_Conveyor [Online]', 14, 22);

  ctx.fillStyle = '#121822';
  ctx.fillRect(8, 42, 128, 268);
  ctx.fillStyle = '#82a0c2';
  ctx.font = '13px monospace';
  ctx.fillText('PLC_1 [CPU1516F]', 14, 64);
  ctx.fillText('├─ OB1 Main', 14, 88);
  ctx.fillText('├─ FB101_Conv', 14, 110);
  ctx.fillText('├─ FB201_Lift', 14, 132);
  ctx.fillText('└─ DB_Interlock', 14, 154);

  // Ladder logic rungs with live green active power rails
  ctx.strokeStyle = '#76b900';
  ctx.lineWidth = 3;
  for (const ry of [82, 148, 214]) {
    ctx.beginPath();
    ctx.moveTo(156, ry);
    ctx.lineTo(488, ry);
    ctx.stroke();
    ctx.fillStyle = '#76b900';
    ctx.fillRect(210, ry - 12, 24, 24);
    ctx.fillRect(300, ry - 12, 24, 24);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(430, ry, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSunbeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const gradV = ctx.createLinearGradient(0, 0, 0, 256);
  gradV.addColorStop(0.0, 'rgba(255, 248, 224, 0.36)');
  gradV.addColorStop(0.45, 'rgba(240, 248, 255, 0.14)');
  gradV.addColorStop(1.0, 'rgba(240, 248, 255, 0.0)');
  ctx.fillStyle = gradV;
  ctx.fillRect(0, 0, 128, 256);

  // Soft lateral vignette so side edges dissolve smoothly
  ctx.globalCompositeOperation = 'destination-in';
  const gradH = ctx.createLinearGradient(0, 0, 128, 0);
  gradH.addColorStop(0.0, 'rgba(0,0,0,0)');
  gradH.addColorStop(0.18, 'rgba(0,0,0,1)');
  gradH.addColorStop(0.82, 'rgba(0,0,0,1)');
  gradH.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradH;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNightLightPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255, 248, 224, 0.72)');
  grad.addColorStop(0.42, 'rgba(224, 240, 255, 0.28)');
  grad.addColorStop(1.0, 'rgba(224, 240, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTireScuffTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(15, 18, 24, 0.55)';
  ctx.lineCap = 'round';
  for (const offset of [-18, 18]) {
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(64, 124, 72 + offset, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(15, 18, 24, 0.22)';
  for (let i = 0; i < 18; i++) {
    ctx.fillRect(14 + (i * 19) % 96, 18 + (i * 23) % 88, 14, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGoboTexture(
  title: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 160);
  ctx.fillStyle = 'rgba(8, 12, 18, 0.32)';
  ctx.fillRect(16, 16, 480, 128);

  // Corner LED projection brackets
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  const b = 34;
  ctx.beginPath();
  ctx.moveTo(16, 16 + b); ctx.lineTo(16, 16); ctx.lineTo(16 + b, 16);
  ctx.moveTo(496 - b, 16); ctx.lineTo(496, 16); ctx.lineTo(496, 16 + b);
  ctx.moveTo(16, 144 - b); ctx.lineTo(16, 144); ctx.lineTo(16 + b, 144);
  ctx.moveTo(496 - b, 144); ctx.lineTo(496, 144); ctx.lineTo(496, 144 - b);
  ctx.stroke();

  // Hazard diamond icon
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.moveTo(64, 48);
  ctx.lineTo(94, 102);
  ctx.lineTo(34, 102);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#090d14';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 64, 96);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 27px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(title, 114, 76);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('LED FLOOR PROJECTION · ACTIVE', 114, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDialGaugeTexture(
  label: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  // Green operating arc & red high-pressure arc
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(128, 128, 92, Math.PI * 0.75, Math.PI * 1.85);
  ctx.stroke();
  ctx.strokeStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(128, 128, 92, Math.PI * 1.85, Math.PI * 2.25);
  ctx.stroke();

  // Radial scale ticks
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 76, 128 + Math.sin(a) * 76);
    ctx.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, 128, 184);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPressureDialGauge(
  label: string,
  maxAnisotropy: number,
  matDarkFrame: THREE.Material,
  matBrushedSteel: THREE.Material,
  sightColorHex: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): { group: THREE.Group; needle: THREE.Object3D } {
  const g = new THREE.Group();

  const bezel = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.115, 0.115, 0.055, 22)),
    matBrushedSteel
  );
  bezel.rotation.x = Math.PI / 2;
  g.add(bezel);

  const dialTex = track(createDialGaugeTexture(label, maxAnisotropy));
  const dialFace = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.098, 22)),
    track(new THREE.MeshBasicMaterial({ map: dialTex }))
  );
  dialFace.position.z = 0.029;
  g.add(dialFace);

  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0, 0.034);
  const needleBlade = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.012, 0.072, 0.006)),
    track(new THREE.MeshBasicMaterial({ color: 0xdc2626 }))
  );
  needleBlade.position.y = 0.028;
  const cap = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 10)),
    matDarkFrame
  );
  cap.rotation.x = Math.PI / 2;
  needlePivot.add(needleBlade, cap);
  g.add(needlePivot);

  // Illuminated fluid/pressure level sight-glass tube right beside dial
  const sightFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.048, 0.28, 0.04, 2, 0.008)),
    matDarkFrame
  );
  sightFrame.position.set(0.16, -0.02, 0);
  const sightFluidMat = track(
    new THREE.MeshStandardMaterial({
      color: sightColorHex,
      emissive: sightColorHex,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );
  const sightFluid = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.013, 0.013, 0.22, 10)),
    sightFluidMat
  );
  sightFluid.position.set(0.16, -0.02, 0.014);
  g.add(sightFrame, sightFluid);

  return { group: g, needle: needlePivot };
}

interface ForkliftBuildResult {
  group: THREE.Group;
  carriage: THREE.Group;
  load: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
}

function buildIndustrialForklift(
  mats: IndustrialHallMaterials,
  matDarkFrame: THREE.Material,
  matCastIron: THREE.Material,
  matBrushedSteel: THREE.Material,
  matSafetyYellow: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): ForkliftBuildResult {
  const fl = new THREE.Group();
  const matTire = track(
    new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.88, metalness: 0.06 })
  );
  const matHeadlight = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xfff5de,
      emissiveIntensity: 0.65,
      roughness: 0.28,
    })
  );
  const matAmberStrobe = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72,
      roughness: 0.25,
    })
  );

  // Lower chassis & heavy rear cast counterweight
  const chassis = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.16, 0.44, 2.08, 3, 0.04)),
    mats.forkliftOrangeMat
  );
  chassis.position.set(0, 0.48, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  fl.add(chassis);

  const counterweight = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.14, 0.66, 0.68, 4, 0.08)),
    matCastIron
  );
  counterweight.position.set(0, 0.68, -0.82);
  counterweight.castShadow = true;
  fl.add(counterweight);

  // Operator seat, dash & steering column
  const seat = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.46, 0.14, 0.44, 2, 0.02)),
    matDarkFrame
  );
  seat.position.set(0, 1.05, -0.15);
  const seatBack = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.44, 0.48, 0.12, 2, 0.02)),
    matDarkFrame
  );
  seatBack.position.set(0, 1.28, -0.34);
  const steerCol = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.035, 0.045, 0.52, 10)),
    matDarkFrame
  );
  steerCol.rotation.x = -0.35;
  steerCol.position.set(0, 1.18, 0.45);
  const steerWheel = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.14, 0.02, 8, 18)),
    matDarkFrame
  );
  steerWheel.rotation.x = Math.PI / 2 - 0.35;
  steerWheel.position.set(0, 1.4, 0.36);
  fl.add(seat, seatBack, steerCol, steerWheel);

  // Seated Forklift Operator
  const opVestMat = track(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.68, metalness: 0.04 })
  );
  const opPantsMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1c2533, roughness: 0.86, metalness: 0.04 })
  );
  const opSkinMat = track(
    new THREE.MeshStandardMaterial({ color: 0xbf845e, roughness: 0.65, metalness: 0.02 })
  );
  const opHelmetMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.05, clearcoat: 0.5 })
  );
  const driverGrp = new THREE.Group();
  driverGrp.position.set(0, 1.14, -0.14);
  const drvTorso = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.36, 0.44, 0.22, 3, 0.04)),
    opVestMat
  );
  drvTorso.position.set(0, 0.22, 0);
  drvTorso.rotation.x = 0.08;
  drvTorso.castShadow = true;
  const drvLegs = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.32, 0.14, 0.42, 2, 0.03)),
    opPantsMat
  );
  drvLegs.position.set(0, 0.02, 0.18);
  const drvArmGeo = track(new THREE.CapsuleGeometry(0.042, 0.34, 6, 10));
  for (const ax of [-0.19, 0.19]) {
    const arm = new THREE.Mesh(drvArmGeo, opVestMat);
    arm.position.set(ax * 0.85, 0.34, 0.22);
    arm.rotation.x = 1.05;
    arm.rotation.z = ax > 0 ? 0.18 : -0.18;
    driverGrp.add(arm);
  }
  const drvHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.095, 14, 12)), opSkinMat);
  drvHead.position.set(0, 0.54, 0.04);
  const drvHat = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.108, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    opHelmetMat
  );
  drvHat.position.set(0, 0.56, 0.04);
  driverGrp.add(drvTorso, drvLegs, drvHead, drvHat);
  fl.add(driverGrp);

  // ROPS Overhead Guard Cage
  const pillarGeo = track(new THREE.BoxGeometry(0.06, 1.38, 0.06));
  for (const [px, pz] of [
    [-0.48, 0.64],
    [0.48, 0.64],
    [-0.48, -0.58],
    [0.48, -0.58],
  ] as Array<[number, number]>) {
    const p = new THREE.Mesh(pillarGeo, matDarkFrame);
    p.position.set(px, 1.48, pz);
    fl.add(p);
  }
  const roofFrame = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.04, 0.06, 1.34, 2, 0.01)),
    matDarkFrame
  );
  roofFrame.position.set(0, 2.18, 0.03);
  const strobe = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.045, 0.055, 0.12, 12)),
    matAmberStrobe
  );
  strobe.position.set(0, 2.27, -0.45);
  fl.add(roofFrame, strobe);

  // Dual Mast Channels + Hydraulic Lift Cylinder + Animatable Fork Carriage
  const mastGeo = track(new THREE.BoxGeometry(0.11, 2.45, 0.14));
  for (const mx of [-0.36, 0.36]) {
    const m = new THREE.Mesh(mastGeo, matCastIron);
    m.position.set(mx, 1.45, 1.15);
    m.castShadow = true;
    fl.add(m);
  }
  const mastCyl = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 12)),
    matBrushedSteel
  );
  mastCyl.position.set(0, 1.15, 1.14);
  fl.add(mastCyl);

  const forkCarriage = new THREE.Group();
  const carriage = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.96, 0.42, 0.08, 2, 0.015)),
    matDarkFrame
  );
  carriage.position.set(0, 0.68, 1.24);
  forkCarriage.add(carriage);

  const forkBladeGeo = track(new THREE.BoxGeometry(0.11, 0.045, 1.12));
  const forkShankGeo = track(new THREE.BoxGeometry(0.11, 0.45, 0.045));
  for (const fx of [-0.28, 0.28]) {
    const blade = new THREE.Mesh(forkBladeGeo, matCastIron);
    blade.position.set(fx, 0.46, 1.82);
    const shank = new THREE.Mesh(forkShankGeo, matCastIron);
    shank.position.set(fx, 0.68, 1.28);
    forkCarriage.add(blade, shank);
  }

  // Headlights mounted on front ROPS uprights
  const lampGeo = track(new RoundedBoxGeometry(0.09, 0.07, 0.06, 2, 0.01));
  for (const lx of [-0.48, 0.48]) {
    const l = new THREE.Mesh(lampGeo, matHeadlight);
    l.position.set(lx, 1.85, 0.68);
    fl.add(l);
  }

  // Four Heavy Industrial Rubber Wheels
  const frontTireGeo = track(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 24));
  frontTireGeo.rotateZ(Math.PI / 2);
  const rearTireGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 22));
  rearTireGeo.rotateZ(Math.PI / 2);
  const hubGeo = track(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 16));
  hubGeo.rotateZ(Math.PI / 2);

  for (const [wx, wy, wz, isFront] of [
    [-0.56, 0.3, 0.72, true],
    [0.56, 0.3, 0.72, true],
    [-0.5, 0.24, -0.78, false],
    [0.5, 0.24, -0.78, false],
  ] as Array<[number, number, number, boolean]>) {
    const tire = new THREE.Mesh(isFront ? frontTireGeo : rearTireGeo, matTire);
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, matSafetyYellow);
    hub.position.set(wx, wy, wz);
    fl.add(tire, hub);
  }

  // Carried Timber Pallet + Strapped Blue Stillage Crate resting on Forks
  const forkLoad = new THREE.Group();
  const pallet = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.16, 0.14, 1.0, 2, 0.015)),
    mats.woodPalletMat
  );
  pallet.position.set(0, 0.56, 1.84);
  pallet.castShadow = true;
  const crate = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.08, 0.68, 0.92, 2, 0.02)),
    mats.stillageBlueMat
  );
  crate.position.set(0, 0.97, 1.84);
  crate.castShadow = true;
  forkLoad.add(pallet, crate);
  forkCarriage.add(forkLoad);
  fl.add(forkCarriage);

  // Soft contact shadow directly underneath + Projected LED Safety Halo Ring
  const flShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.2, 3.8)),
    mats.contactShadowMat
  );
  flShadow.rotation.x = -Math.PI / 2;
  flShadow.position.set(0, 0.015, 0.55);
  fl.add(flShadow);

  const haloMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const flHalo = new THREE.Mesh(track(new THREE.RingGeometry(1.18, 1.38, 36)), haloMat);
  flHalo.rotation.x = -Math.PI / 2;
  flHalo.position.set(0, 0.024, 0.35);
  fl.add(flHalo);

  return {
    group: fl,
    carriage: forkCarriage,
    load: forkLoad,
    beaconMat: matAmberStrobe,
  };
}

export interface PlcEngineerHandles {
  torsoPivot: THREE.Group;
  headGroup: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
}

export interface MezzSupervisorHandles {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
}

export interface HallDynamicHandles {
  plcEngineer: PlcEngineerHandles;
  forklift: THREE.Group;
  forkliftCarriage: THREE.Group;
  forkliftLoad: THREE.Group;
  forkliftBeaconMat: THREE.MeshStandardMaterial;
  supervisor: MezzSupervisorHandles;
  andonCtx: CanvasRenderingContext2D;
  andonTex: THREE.CanvasTexture;
  roofFanRotors: THREE.Group[];
  gaugeNeedles: THREE.Object3D[];
  sunbeamMat: THREE.MeshBasicMaterial;
  nightBeamMat: THREE.MeshBasicMaterial;
  nightPoolMat: THREE.MeshBasicMaterial;
  clerestoryGlassMat: THREE.MeshStandardMaterial;
}

export function buildFactoryHallEnvironment(
  root: THREE.Group,
  maxAnisotropy: number,
  mats: IndustrialHallMaterials,
  matDarkFrame: THREE.Material,
  matCastIron: THREE.Material,
  matBrushedSteel: THREE.Material,
  matSafetyYellow: THREE.Material,
  matCabinetSteel: THREE.Material,
  matLedStrip: THREE.Material,
  stackLightRed: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): HallDynamicHandles {
  const hall = new THREE.Group();
  const dummy = new THREE.Object3D();

  // =========================================================
  // 1. EPOXY CONCRETE FLOOR SLAB & ARCHITECTURAL ENCLOSURE
  // =========================================================
  const floorGeo = track(new THREE.PlaneGeometry(66, 56));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, mats.floorMat);
  floorMesh.receiveShadow = true;
  hall.add(floorMesh);

  // Open-pavilion layout: perimeter enclosure walls removed for unobstructed 360° 3D camera rotation.

  // Roof Deck + Translucent Polycarbonate Daylight Skylight Panels + Structural Purlins (y = 11.82m)
  const roofPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(45.2, 37.4)), mats.roofDeckMat);
  roofPlane.rotation.x = Math.PI / 2;
  roofPlane.position.set(0, 11.82, 3.05);
  hall.add(roofPlane);

  const skyPanelGeo = track(new THREE.PlaneGeometry(38, 1.45));
  skyPanelGeo.rotateX(Math.PI / 2);
  const sunbeamTex = track(createSunbeamTexture());
  const sunbeamMat = track(
    new THREE.MeshBasicMaterial({
      map: sunbeamTex,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const sunbeamGeo = track(new THREE.PlaneGeometry(32, 11.8));
  for (const sz of [-10.0, -3.5, 3.0, 9.5]) {
    const skyPanel = new THREE.Mesh(skyPanelGeo, mats.clerestoryGlassMat);
    skyPanel.position.set(0, 11.78, sz);
    hall.add(skyPanel);

    const beam = new THREE.Mesh(sunbeamGeo, sunbeamMat);
    beam.position.set(0, 6.0, sz + 1.05);
    beam.rotation.x = 0.18;
    hall.add(beam);
  }

  // Spinning High-Bay Roof Exhaust Fans
  const roofFanRotors: THREE.Group[] = [];
  const fanShroudGeo = track(new THREE.CylinderGeometry(0.92, 0.92, 0.36, 24, 1, true));
  const fanBladeGeo = track(new THREE.BoxGeometry(0.78, 0.025, 0.22));
  const fanHubGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 12));
  for (const [fx, fz] of [
    [-7.2, -6.5],
    [7.2, -6.5],
    [-7.2, 3.0],
    [7.2, 3.0],
  ] as Array<[number, number]>) {
    const fanUnit = new THREE.Group();
    fanUnit.position.set(fx, 11.45, fz);
    const shroud = new THREE.Mesh(fanShroudGeo, matDarkFrame);
    fanUnit.add(shroud);

    const rotor = new THREE.Group();
    const hub = new THREE.Mesh(fanHubGeo, matCastIron);
    rotor.add(hub);
    for (let b = 0; b < 4; b++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.y = (b * Math.PI) / 2;
      const blade = new THREE.Mesh(fanBladeGeo, matBrushedSteel);
      blade.position.x = 0.45;
      blade.rotation.x = 0.34;
      bladeWrap.add(blade);
      rotor.add(bladeWrap);
    }
    fanUnit.add(rotor);
    roofFanRotors.push(rotor);
    hall.add(fanUnit);
  }

  const purlinGeo = track(createIBeamGeometry(44.8, 0.2, 0.12));
  purlinGeo.rotateY(Math.PI / 2);
  for (let pz = -13.5; pz <= 19.5; pz += 3.6) {
    const purlin = new THREE.Mesh(purlinGeo, mats.trussSteelMat);
    purlin.position.set(0, 11.68, pz);
    hall.add(purlin);
  }

  // =========================================================
  // 2. STRUCTURAL I-BEAM PORTAL COLUMNS + CONCRETE PLINTHS + PRATT TRUSSES
  // =========================================================
  const colPositions: Array<[number, number]> = [];
  for (let x = -21.6; x <= 21.6; x += 7.2) {
    colPositions.push([x, -14.8], [x, 20.8]);
  }
  const colGeo = track(createIBeamGeometry(11.6, 0.44, 0.3));
  colGeo.rotateX(Math.PI / 2);
  const colInst = new THREE.InstancedMesh(colGeo, matCastIron, colPositions.length);
  const plinthGeo = track(new RoundedBoxGeometry(0.68, 0.48, 0.62, 2, 0.02));
  const plinthInst = new THREE.InstancedMesh(plinthGeo, mats.concreteDadoMat, colPositions.length);
  const colGuardGeo = track(new RoundedBoxGeometry(0.56, 0.22, 0.5, 2, 0.015));
  const colGuardInst = new THREE.InstancedMesh(colGuardGeo, mats.hazardChevronMat, colPositions.length);

  colPositions.forEach(([cx, cz], i) => {
    dummy.position.set(cx, 5.8, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, 0.24, cz);
    dummy.updateMatrix();
    plinthInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, 0.58, cz);
    dummy.updateMatrix();
    colGuardInst.setMatrixAt(i, dummy.matrix);
  });
  [colInst, plinthInst, colGuardInst].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    hall.add(im);
  });

  // Pratt Roof Trusses (top chord, bottom chord, vertical & diagonal web members)
  const chordGeo = track(createIBeamGeometry(36.2, 0.28, 0.22));
  const webVertGeo = track(new THREE.BoxGeometry(0.1, 0.96, 0.1));
  const webDiagGeo = track(new THREE.BoxGeometry(0.085, 1.85, 0.085));
  for (let tx = -21.6; tx <= 21.6; tx += 7.2) {
    const trussGrp = new THREE.Group();
    trussGrp.position.set(tx, 10.9, 3.05);

    const topChord = new THREE.Mesh(chordGeo, mats.trussSteelMat);
    topChord.position.y = 0.48;
    const botChord = new THREE.Mesh(chordGeo, mats.trussSteelMat);
    botChord.position.y = -0.48;
    trussGrp.add(topChord, botChord);

    for (let wz = -15.0; wz <= 15.0; wz += 3.0) {
      const v = new THREE.Mesh(webVertGeo, mats.trussSteelMat);
      v.position.set(0, 0, wz);
      trussGrp.add(v);
      if (wz < 15.0) {
        const d = new THREE.Mesh(webDiagGeo, mats.trussSteelMat);
        d.position.set(0, 0, wz + 1.5);
        d.rotation.x = (wz % 6 === 0 ? 1 : -1) * 1.12;
        trussGrp.add(d);
      }
    }
    hall.add(trussGrp);
  }

  // =========================================================
  // 3. OVERHEAD MEP: CABLE TRAYS, HVAC SPIRAL DUCTS, SPRINKLER PIPE & HIGH-BAY LUMINAIRES
  // =========================================================
  const hvacMainGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 43.2, 20));
  hvacMainGeo.rotateZ(Math.PI / 2);
  const hvacFlangeGeo = track(new THREE.TorusGeometry(0.335, 0.02, 8, 22));
  hvacFlangeGeo.rotateY(Math.PI / 2);

  for (const hz of [-7.5, 4.2]) {
    const duct = new THREE.Mesh(hvacMainGeo, mats.hvacDuctMat);
    duct.position.set(0, 9.75, hz);
    hall.add(duct);
    for (let fx = -18; fx <= 18; fx += 3.6) {
      const ring = new THREE.Mesh(hvacFlangeGeo, matDarkFrame);
      ring.position.set(fx, 9.75, hz);
      hall.add(ring);
    }
  }

  // Galvanized Cable Ladder Trays + Vertical Conduit Drops to VFD Cabinet
  const traySideGeo = track(new THREE.BoxGeometry(42.8, 0.11, 0.035));
  const trayRungGeo = track(new THREE.BoxGeometry(0.04, 0.025, 0.56));
  const cableBundleGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 42.8, 10));
  cableBundleGeo.rotateZ(Math.PI / 2);

  for (const [ty, tz] of [
    [7.4, -14.2],
    [9.45, -3.1],
  ] as Array<[number, number]>) {
    const trayGrp = new THREE.Group();
    trayGrp.position.set(0, ty, tz);
    for (const s of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(traySideGeo, mats.galvTrayMat);
      rail.position.z = s;
      trayGrp.add(rail);
    }
    const bundle = new THREE.Mesh(cableBundleGeo, matCastIron);
    bundle.position.set(0, 0.03, -0.08);
    trayGrp.add(bundle);

    const rungCount = 46;
    const rungInst = new THREE.InstancedMesh(trayRungGeo, mats.galvTrayMat, rungCount);
    for (let i = 0; i < rungCount; i++) {
      dummy.position.set(-20.5 + i * 0.9, -0.035, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      rungInst.setMatrixAt(i, dummy.matrix);
    }
    rungInst.instanceMatrix.needsUpdate = true;
    rungInst.computeBoundingSphere();
    trayGrp.add(rungInst);
    hall.add(trayGrp);
  }

  const dropPipe = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.055, 7.2, 12)),
    mats.galvTrayMat
  );
  dropPipe.position.set(-4.5, 5.85, -3.1);
  hall.add(dropPipe);

  // Red Fire-Protection Sprinkler Header & Blue Compressed-Air Ring Main
  const pipeXGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 43.2, 12));
  pipeXGeo.rotateZ(Math.PI / 2);
  const sprinklerPipe = new THREE.Mesh(pipeXGeo, mats.sprinklerRedMat);
  sprinklerPipe.position.set(0, 9.55, -13.6);
  const airPipe = new THREE.Mesh(pipeXGeo, mats.airPipeBlueMat);
  airPipe.position.set(0, 3.2, -14.95);
  hall.add(sprinklerPipe, airPipe);

  // Realistic High-Bay Industrial LED Luminaires + Baked Night-Shift Volumetric Cones & Floor Pools
  const lumBodyGeo = track(new RoundedBoxGeometry(2.6, 0.11, 0.52, 3, 0.025));
  const lumLensGeo = track(new RoundedBoxGeometry(2.42, 0.035, 0.38, 2, 0.01));
  const suspRodGeo = track(new THREE.CylinderGeometry(0.014, 0.014, 1.9, 6));

  const nightPoolTex = track(createNightLightPoolTexture());
  const nightBeamMat = track(
    new THREE.MeshBasicMaterial({
      map: sunbeamTex,
      color: 0xeef5ff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const nightPoolMat = track(
    new THREE.MeshBasicMaterial({
      map: nightPoolTex,
      color: 0xfff6e0,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const nightConeGeo = track(new THREE.ConeGeometry(3.2, 8.7, 14, 1, true));
  const nightPoolGeo = track(new THREE.CircleGeometry(3.15, 20));
  nightPoolGeo.rotateX(-Math.PI / 2);

  for (const lz of [-7.8, -1.6, 4.8]) {
    for (const lx of [-11.5, -3.8, 3.8, 11.5]) {
      const fix = new THREE.Group();
      fix.position.set(lx, 9.9, lz);
      const body = new THREE.Mesh(lumBodyGeo, matCastIron);
      const lens = new THREE.Mesh(lumLensGeo, matLedStrip);
      lens.position.y = -0.055;
      fix.add(body, lens);
      for (const rx of [-0.95, 0.95]) {
        const rod = new THREE.Mesh(suspRodGeo, mats.galvTrayMat);
        rod.position.set(rx, 0.95, 0);
        fix.add(rod);
      }
      hall.add(fix);

      const cone = new THREE.Mesh(nightConeGeo, nightBeamMat);
      cone.position.set(lx, 5.45, lz);
      cone.castShadow = false;
      cone.receiveShadow = false;
      hall.add(cone);

      const pool = new THREE.Mesh(nightPoolGeo, nightPoolMat);
      pool.position.set(lx, 0.016, lz);
      hall.add(pool);
    }
  }
  for (const [px, pz] of [
    [12.2, -3.8],
    [4.2, -3.8],
    [9.5, 12.2],
  ] as Array<[number, number]>) {
    const accentPool = new THREE.Mesh(nightPoolGeo, nightPoolMat);
    accentPool.position.set(px, 0.016, pz);
    hall.add(accentPool);
  }

  // Overhead Dual-Sided Andon Production Status Board suspended from roof truss
  const { ctx: andonCtx, tex: andonTex } = createAndonBoardTexture(maxAnisotropy);
  track(andonTex);
  const andonFaceMat = track(
    new THREE.MeshBasicMaterial({ map: andonTex })
  );
  const andonGrp = new THREE.Group();
  andonGrp.position.set(0, 7.65, -4.1);
  const andonBox = new THREE.Mesh(
    track(new RoundedBoxGeometry(4.4, 1.15, 0.24, 3, 0.025)),
    matDarkFrame
  );
  const andonFront = new THREE.Mesh(track(new THREE.PlaneGeometry(4.2, 0.98)), andonFaceMat);
  andonFront.position.z = 0.125;
  const andonBack = new THREE.Mesh(track(new THREE.PlaneGeometry(4.2, 0.98)), andonFaceMat);
  andonBack.rotation.y = Math.PI;
  andonBack.position.z = -0.125;
  const andonRodGeo = track(new THREE.CylinderGeometry(0.02, 0.02, 2.8, 8));
  for (const rx of [-1.8, 1.8]) {
    const r = new THREE.Mesh(andonRodGeo, mats.galvTrayMat);
    r.position.set(rx, 1.95, 0);
    andonGrp.add(r);
  }
  andonGrp.add(andonBox, andonFront, andonBack);
  hall.add(andonGrp);

  // =========================================================
  // 4. SECTIONAL ROLL-UP DOCK DOORS, SWITCHGEAR & COMPRESSED AIR SKID
  // =========================================================
  const buildRollUpDoor = (dx: number, dz: number, ry: number, isOpen = false) => {
    const doorGrp = new THREE.Group();
    doorGrp.position.set(dx, 0, dz);
    doorGrp.rotation.y = ry;

    const frameTop = new THREE.Mesh(
      track(new RoundedBoxGeometry(4.4, 0.32, 0.36, 2, 0.02)),
      matDarkFrame
    );
    frameTop.position.set(0, 4.35, 0.05);
    if (isOpen) {
      const raisedShutter = new THREE.Mesh(
        track(new THREE.BoxGeometry(4.0, 0.42, 0.24)),
        mats.dockDoorMat
      );
      raisedShutter.position.set(0, 3.98, 0.06);
      doorGrp.add(frameTop, raisedShutter);
    } else {
      const doorPanel = new THREE.Mesh(
        track(new THREE.BoxGeometry(4.0, 4.2, 0.12)),
        mats.dockDoorMat
      );
      doorPanel.position.set(0, 2.1, 0.04);
      doorGrp.add(frameTop, doorPanel);
    }

    const trackGeo = track(new THREE.BoxGeometry(0.14, 4.4, 0.22));
    const bolGeo = track(new THREE.CylinderGeometry(0.09, 0.09, 1.05, 14));
    for (const sx of [-2.1, 2.1]) {
      const tr = new THREE.Mesh(trackGeo, mats.galvTrayMat);
      tr.position.set(sx, 2.2, 0.08);
      const bollard = new THREE.Mesh(bolGeo, matSafetyYellow);
      bollard.position.set(sx * 1.08, 0.525, 0.42);
      doorGrp.add(tr, bollard);
    }
    hall.add(doorGrp);
  };

  buildRollUpDoor(16.8, -15.15, 0, true);

  // Wall-mounted Main LV Switchgear & Air Receiver Tank along Back-Left Wall
  const swTex = track(createSwitchgearDoorTexture(maxAnisotropy));
  const swFaceMat = track(
    new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.42, metalness: 0.45 })
  );
  const swBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(4.6, 2.28, 0.88, 3, 0.03)),
    matCabinetSteel
  );
  swBody.position.set(-17.4, 1.24, -14.45);
  swBody.castShadow = true;
  const swFront = new THREE.Mesh(track(new THREE.PlaneGeometry(4.48, 2.16)), swFaceMat);
  swFront.position.set(-17.4, 1.24, -14.0);
  const swPlinth = new THREE.Mesh(
    track(new RoundedBoxGeometry(4.68, 0.14, 0.94, 2, 0.02)),
    matCastIron
  );
  swPlinth.position.set(-17.4, 0.07, -14.45);
  hall.add(swBody, swFront, swPlinth);

  const tankCyl = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.46, 0.46, 2.1, 22)),
    mats.airPipeBlueMat
  );
  tankCyl.position.set(-13.8, 1.25, -14.45);
  tankCyl.castShadow = true;
  const tankCap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.46, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    mats.airPipeBlueMat
  );
  tankCap.position.set(-13.8, 2.3, -14.45);
  const fireBox = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.75, 0.92, 0.24, 2, 0.02)),
    mats.sprinklerRedMat
  );
  fireBox.position.set(-14.4, 1.45, -14.45);
  hall.add(tankCyl, tankCap, fireBox);

  const gaugeNeedles: THREE.Object3D[] = [];
  const airGauge = createPressureDialGauge(
    'AIR BAR',
    maxAnisotropy,
    matDarkFrame,
    matBrushedSteel,
    0x38bdf8,
    track
  );
  airGauge.group.position.set(-13.8, 1.52, -13.96);
  hall.add(airGauge.group);
  gaugeNeedles.push(airGauge.needle);

  // =========================================================
  // 5. ELEVATED MEZZANINE OBSERVATION WALKWAY & STAIRS (NORTH-WEST BAY)
  // =========================================================
  const mezzGrp = new THREE.Group();
  mezzGrp.position.set(-18.4, 0, -10.4);

  const mezzDeck = new THREE.Mesh(
    track(new RoundedBoxGeometry(3.0, 0.16, 5.2, 2, 0.02)),
    matCastIron
  );
  mezzDeck.position.y = 3.1;
  mezzDeck.castShadow = true;
  mezzDeck.receiveShadow = true;
  mezzGrp.add(mezzDeck);

  const mColGeo = track(new RoundedBoxGeometry(0.16, 3.05, 0.16, 2, 0.015));
  const mRailPostGeo = track(new THREE.CylinderGeometry(0.026, 0.026, 1.08, 8));
  for (const mz of [-2.4, 0, 2.4]) {
    for (const mx of [-1.35, 1.35]) {
      const mc = new THREE.Mesh(mColGeo, matDarkFrame);
      mc.position.set(mx, 1.525, mz);
      mezzGrp.add(mc);
    }
    const rp = new THREE.Mesh(mRailPostGeo, matSafetyYellow);
    rp.position.set(1.42, 3.68, mz);
    mezzGrp.add(rp);
  }
  const topRail = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.03, 0.03, 4.9, 10)),
    matSafetyYellow
  );
  topRail.rotation.x = Math.PI / 2;
  topRail.position.set(1.42, 4.2, 0);
  const midRail = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.024, 0.024, 4.9, 10)),
    matSafetyYellow
  );
  midRail.rotation.x = Math.PI / 2;
  midRail.position.set(1.42, 3.72, 0);
  mezzGrp.add(topRail, midRail);

  const stairTreadGeo = track(new RoundedBoxGeometry(1.05, 0.045, 0.24, 2, 0.01));
  for (let s = 0; s < 10; s++) {
    const tread = new THREE.Mesh(stairTreadGeo, mats.galvTrayMat);
    tread.position.set(0.75, 0.28 + s * 0.28, 4.65 - s * 0.22);
    mezzGrp.add(tread);
  }

  // Walking Plant Shift Supervisor on Mezzanine Deck (local y = 3.18)
  const supRoot = new THREE.Group();
  supRoot.position.set(0.72, 3.18, 0);
  supRoot.rotation.y = Math.PI / 2;

  const supVestMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.62, metalness: 0.06 })
  );
  const supPantsMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.84, metalness: 0.04 })
  );
  const supShirtMat = track(
    new THREE.MeshStandardMaterial({ color: 0x263547, roughness: 0.72, metalness: 0.06 })
  );
  const supSkinMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc28a64, roughness: 0.65, metalness: 0.02 })
  );
  const supHatMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.24, metalness: 0.08, clearcoat: 0.55 })
  );

  const supLegGeo = track(new THREE.CapsuleGeometry(0.058, 0.64, 6, 10));
  const supBootGeo = track(new RoundedBoxGeometry(0.11, 0.08, 0.22, 2, 0.02));
  const supLeftLeg = new THREE.Group();
  supLeftLeg.position.set(-0.1, 0.84, 0);
  const supRightLeg = new THREE.Group();
  supRightLeg.position.set(0.1, 0.84, 0);
  for (const legGrp of [supLeftLeg, supRightLeg]) {
    const legMesh = new THREE.Mesh(supLegGeo, supPantsMat);
    legMesh.position.y = -0.38;
    legMesh.castShadow = true;
    const bootMesh = new THREE.Mesh(supBootGeo, matDarkFrame);
    bootMesh.position.set(0, -0.78, 0.03);
    bootMesh.castShadow = true;
    legGrp.add(legMesh, bootMesh);
  }
  supRoot.add(supLeftLeg, supRightLeg);

  const supTorso = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.36, 0.5, 0.21, 3, 0.04)),
    supVestMat
  );
  supTorso.position.y = 1.12;
  supTorso.castShadow = true;
  const supStripe = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.37, 0.045, 0.22, 2, 0.008)),
    matBrushedSteel
  );
  supStripe.position.y = 1.04;
  supRoot.add(supTorso, supStripe);

  const supHeadGrp = new THREE.Group();
  supHeadGrp.position.set(0, 1.42, 0);
  const supHeadMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.098, 14, 12)), supSkinMat);
  supHeadMesh.position.y = 0.12;
  supHeadMesh.castShadow = true;
  const supHatCrown = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54)),
    supHatMat
  );
  supHatCrown.position.y = 0.15;
  const supHatBrim = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.17, 0.014, 0.1, 2, 0.005)),
    supHatMat
  );
  supHatBrim.position.set(0, 0.16, 0.085);
  supHeadGrp.add(supHeadMesh, supHatCrown, supHatBrim);
  supRoot.add(supHeadGrp);

  const supArmGeo = track(new THREE.CapsuleGeometry(0.04, 0.42, 6, 10));
  const supLeftArm = new THREE.Group();
  supLeftArm.position.set(-0.22, 1.34, 0);
  const supLeftArmMesh = new THREE.Mesh(supArmGeo, supShirtMat);
  supLeftArmMesh.position.y = -0.22;
  supLeftArm.add(supLeftArmMesh);
  const tablet = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.18, 0.018, 0.24, 2, 0.004)),
    matCastIron
  );
  tablet.position.set(0.06, -0.42, 0.14);
  tablet.rotation.x = -0.35;
  supLeftArm.add(tablet);

  const supRightArm = new THREE.Group();
  supRightArm.position.set(0.22, 1.34, 0);
  const supRightArmMesh = new THREE.Mesh(supArmGeo, supShirtMat);
  supRightArmMesh.position.y = -0.22;
  supRightArm.add(supRightArmMesh);

  supRoot.add(supLeftArm, supRightArm);
  mezzGrp.add(supRoot);
  hall.add(mezzGrp);

  // =========================================================
  // 6. REAL-WORLD WORKSHOP INFRASTRUCTURE:
  //    COMMISSIONING DESK, RED TOOL CHEST, FORKLIFT, TRENCHES & MESH FENCING
  // =========================================================
  // A) Controls Engineer Commissioning Cart + Open Rugged Laptop + Red 6-Drawer Tool Chest in Center Corridor
  const deskGrp = new THREE.Group();
  deskGrp.position.set(-2.55, 0, 0.2);

  const deskTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.24, 0.055, 0.68, 2, 0.015)),
    mats.woodPalletMat
  );
  deskTop.position.y = 0.94;
  deskTop.castShadow = true;
  const deskShelf = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.18, 0.035, 0.62, 2, 0.01)),
    matCastIron
  );
  deskShelf.position.y = 0.34;
  const deskLegGeo = track(new THREE.BoxGeometry(0.05, 0.9, 0.05));
  for (const [lx, lz] of [
    [-0.56, -0.28],
    [0.56, -0.28],
    [-0.56, 0.28],
    [0.56, 0.28],
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(deskLegGeo, matDarkFrame);
    leg.position.set(lx, 0.48, lz);
    deskGrp.add(leg);
  }
  const laptopBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.38, 0.025, 0.26, 2, 0.008)),
    matCastIron
  );
  laptopBase.position.set(-0.2, 0.98, 0.04);
  const laptopLid = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.38, 0.25, 0.016, 2, 0.006)),
    matCastIron
  );
  laptopLid.position.set(-0.2, 1.1, -0.09);
  laptopLid.rotation.x = -0.26;
  const lapTex = track(createLaptopScreenTexture(maxAnisotropy));
  const lapScreenMat = track(
    new THREE.MeshBasicMaterial({ map: lapTex })
  );
  const laptopScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.35, 0.21)), lapScreenMat);
  laptopScreen.position.set(-0.2, 1.1, -0.08);
  laptopScreen.rotation.x = -0.26;

  // Schematic Binder + Yellow Multimeter on commissioning bench
  const binder = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.28, 0.045, 0.22, 2, 0.008)),
    mats.airPipeBlueMat
  );
  binder.position.set(0.28, 0.99, 0.02);
  binder.rotation.y = -0.18;
  const meter = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.11, 0.035, 0.18, 2, 0.008)),
    matSafetyYellow
  );
  meter.position.set(0.32, 0.99, 0.21);
  meter.rotation.y = 0.24;

  deskGrp.add(
    deskTop,
    deskShelf,
    laptopBase,
    laptopLid,
    laptopScreen,
    binder,
    meter
  );
  hall.add(deskGrp);

  // Articulated PLC Commissioning Engineer programming at the TIA Portal laptop
  const engGrp = new THREE.Group();
  engGrp.position.set(-2.75, 0, 0.8);
  engGrp.rotation.y = Math.PI;

  const engShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.92, 0.92)),
    mats.contactShadowMat
  );
  engShadow.rotation.x = -Math.PI / 2;
  engShadow.position.y = 0.015;
  engGrp.add(engShadow);

  const engTrouserMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.85, metalness: 0.05 })
  );
  const engJacketMat = track(
    new THREE.MeshStandardMaterial({ color: 0x243447, roughness: 0.72, metalness: 0.08 })
  );
  const engGreenTrimMat = track(
    new THREE.MeshStandardMaterial({ color: 0x76b900, roughness: 0.48, metalness: 0.12 })
  );
  const engSkinMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb07652, roughness: 0.65, metalness: 0.02 })
  );
  const engHairMat = track(
    new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.88, metalness: 0.02 })
  );
  const engWhiteHatMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.24,
      metalness: 0.08,
      clearcoat: 0.6,
    })
  );

  const engBootGeo = track(new RoundedBoxGeometry(0.11, 0.09, 0.23, 2, 0.025));
  const engLegGeo = track(new THREE.CapsuleGeometry(0.064, 0.62, 6, 12));
  for (const lx of [-0.105, 0.105]) {
    const boot = new THREE.Mesh(engBootGeo, matDarkFrame);
    boot.position.set(lx, 0.045, 0.03);
    boot.castShadow = true;
    const leg = new THREE.Mesh(engLegGeo, engTrouserMat);
    leg.position.set(lx, 0.47, 0);
    leg.castShadow = true;
    engGrp.add(boot, leg);
  }

  const engTorsoPivot = new THREE.Group();
  engTorsoPivot.position.set(0, 0.88, 0);
  engTorsoPivot.rotation.x = 0.09; // Natural slight lean toward laptop screen
  engGrp.add(engTorsoPivot);

  const engTorso = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.37, 0.49, 0.22, 3, 0.05)),
    engJacketMat
  );
  engTorso.position.y = 0.28;
  engTorso.castShadow = true;
  const engCollarTrim = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.38, 0.032, 0.23, 2, 0.01)),
    engGreenTrimMat
  );
  engCollarTrim.position.y = 0.46;
  const engIdBadge = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.065, 0.09, 0.008, 2, 0.002)),
    engWhiteHatMat
  );
  engIdBadge.position.set(0.09, 0.34, 0.115);
  engTorsoPivot.add(engTorso, engCollarTrim, engIdBadge);

  const engHeadGrp = new THREE.Group();
  engHeadGrp.position.set(0, 0.56, 0.01);
  engHeadGrp.rotation.x = 0.24; // Looking down at TIA Portal screen
  engTorsoPivot.add(engHeadGrp);

  const engNeck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 10)),
    engSkinMat
  );
  engNeck.position.y = 0.03;
  const engHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.102, 16, 14)), engSkinMat);
  engHead.scale.set(0.88, 1.05, 0.96);
  engHead.position.y = 0.14;
  engHead.castShadow = true;
  const engHair = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.104, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    engHairMat
  );
  engHair.scale.set(0.9, 1.02, 0.98);
  engHair.position.set(0, 0.15, -0.01);
  const engGlasses = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.15, 0.03, 0.038, 2, 0.008)),
    matDarkFrame
  );
  engGlasses.position.set(0, 0.15, 0.088);
  const engHatCrown = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54)),
    engWhiteHatMat
  );
  engHatCrown.scale.set(0.95, 0.95, 1.05);
  engHatCrown.position.y = 0.17;
  engHatCrown.castShadow = true;
  const engHatBrim = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.18, 0.014, 0.11, 2, 0.006)),
    engWhiteHatMat
  );
  engHatBrim.position.set(0, 0.182, 0.09);
  engHeadGrp.add(engNeck, engHead, engHair, engGlasses, engHatCrown, engHatBrim);

  const engUpperArmGeo = track(new THREE.CapsuleGeometry(0.044, 0.21, 6, 10));
  const engForearmGeo = track(new THREE.CapsuleGeometry(0.036, 0.20, 6, 10));
  const engHandGeo = track(new THREE.SphereGeometry(0.038, 10, 10));
  const engElbows: THREE.Group[] = [];
  for (const [sx, inward] of [
    [-0.22, -0.18],
    [0.22, 0.18],
  ] as Array<[number, number]>) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx, 0.47, 0);
    shoulder.rotation.set(-0.56, 0, inward * 0.4);
    const upper = new THREE.Mesh(engUpperArmGeo, engJacketMat);
    upper.position.y = -0.13;
    upper.castShadow = true;

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.25, 0);
    elbow.rotation.set(-0.76, inward, 0);
    const forearm = new THREE.Mesh(engForearmGeo, engJacketMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    const hand = new THREE.Mesh(engHandGeo, engSkinMat);
    hand.position.y = -0.23;
    elbow.add(forearm, hand);
    shoulder.add(upper, elbow);
    engTorsoPivot.add(shoulder);
    engElbows.push(elbow);
  }

  hall.add(engGrp);

  // Red 6-Drawer Rolling Mechanic Tool Cabinet
  const chestGrp = new THREE.Group();
  chestGrp.position.set(-1.35, 0, 0.18);
  const chestBody = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.88, 0.92, 0.54, 3, 0.02)),
    mats.toolRedMat
  );
  chestBody.position.y = 0.56;
  chestBody.castShadow = true;
  const chestTop = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.9, 0.04, 0.56, 2, 0.01)),
    matDarkFrame
  );
  chestTop.position.y = 1.04;
  const pullGeo = track(new RoundedBoxGeometry(0.74, 0.022, 0.02, 2, 0.005));
  for (let dy = 0.22; dy <= 0.88; dy += 0.13) {
    const pull = new THREE.Mesh(pullGeo, matBrushedSteel);
    pull.position.set(0, dy, 0.275);
    chestGrp.add(pull);
  }
  const casterGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12));
  casterGeo.rotateZ(Math.PI / 2);
  for (const [cx, cz] of [
    [-0.36, -0.2],
    [0.36, -0.2],
    [-0.36, 0.2],
    [0.36, 0.2],
  ] as Array<[number, number]>) {
    const cas = new THREE.Mesh(casterGeo, matDarkFrame);
    cas.position.set(cx, 0.05, cz);
    chestGrp.add(cas);
  }
  chestGrp.add(chestBody, chestTop);
  hall.add(chestGrp);

  // B) Galvanized Diamond-Plate Floor Cable Trenches connecting DR-601 to Serpentine Aisles
  const addFloorTrench = (x0: number, z0: number, x1: number, z1: number) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const trench = new THREE.Mesh(
      track(new RoundedBoxGeometry(len, 0.035, 0.24, 2, 0.008)),
      mats.galvTrayMat
    );
    trench.position.set((x0 + x1) * 0.5, 0.018, (z0 + z1) * 0.5);
    trench.rotation.y = -Math.atan2(dz, dx);
    trench.receiveShadow = true;
    hall.add(trench);
  };
  addFloorTrench(-4.5, -0.2, -4.5, -2.5);   // Trunk to Aisle 1 BIW
  addFloorTrench(-4.5, 0.6, -4.5, 2.9);     // Trunk to Aisle 2 Trim
  addFloorTrench(-4.5, -1.5, 13.5, -1.5);   // Longitudinal East trunk along Aisle 1
  addFloorTrench(13.5, -1.5, 13.5, 0.2);    // Spur toward Corner Turn 1

  // C) Counterbalance Forklift Operating in North-West Logistics Aisle
  const forkliftResult = buildIndustrialForklift(
    mats,
    matDarkFrame,
    matCastIron,
    matBrushedSteel,
    matSafetyYellow,
    track
  );
  const forklift = forkliftResult.group;
  forklift.position.set(-15.2, 0, -7.2);
  forklift.rotation.y = Math.PI;
  hall.add(forklift);

  // D) Troax-Style Welded Wire-Mesh Safety Fencing around ASRS Aisle Ends
  const meshPostGeo = track(new THREE.BoxGeometry(0.08, 2.15, 0.08));
  const meshRailGeo = track(new THREE.BoxGeometry(0.05, 0.05, 3.8));
  const meshPanelGeo = track(new THREE.PlaneGeometry(3.8, 1.95));
  for (const fx of [-11.95, 11.95]) {
    const fGrp = new THREE.Group();
    fGrp.position.set(fx, 0, -10.85);
    for (const fz of [-1.9, 0, 1.9]) {
      const post = new THREE.Mesh(meshPostGeo, matSafetyYellow);
      post.position.set(0, 1.075, fz);
      fGrp.add(post);
    }
    for (const ry of [0.14, 2.08]) {
      const rail = new THREE.Mesh(meshRailGeo, matDarkFrame);
      rail.position.set(0, ry, 0);
      fGrp.add(rail);
    }
    const panel = new THREE.Mesh(meshPanelGeo, mats.wireMeshMat);
    panel.rotation.y = Math.PI / 2;
    panel.position.set(0, 1.11, 0);
    fGrp.add(panel);
    hall.add(fGrp);
  }

  // E) Painted Green Anti-Slip Pedestrian Walkways along Serpentine Maintenance Corridors
  const walkwayCenter = new THREE.Mesh(
    track(new THREE.PlaneGeometry(24.0, 1.12)),
    mats.walkwayGreenMat
  );
  walkwayCenter.rotation.x = -Math.PI / 2;
  walkwayCenter.position.set(-1.5, 0.015, 0.2);

  const walkwaySouth = new THREE.Mesh(
    track(new THREE.PlaneGeometry(24.0, 1.12)),
    mats.walkwayGreenMat
  );
  walkwaySouth.rotation.x = -Math.PI / 2;
  walkwaySouth.position.set(0.0, 0.015, 8.2);
  hall.add(walkwayCenter, walkwaySouth);

  const buildPedGuardrail = (gx0: number, gx1: number, gz: number) => {
    const len = gx1 - gx0;
    const gr = new THREE.Group();
    const postGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 1.02, 10));
    const railGeo = track(new THREE.CylinderGeometry(0.026, 0.026, len, 10));
    railGeo.rotateZ(Math.PI / 2);

    const step = len / Math.max(2, Math.round(len / 2.2));
    for (let px = gx0; px <= gx1 + 0.01; px += step) {
      const p = new THREE.Mesh(postGeo, matSafetyYellow);
      p.position.set(px, 0.51, gz);
      gr.add(p);
    }
    for (const ry of [0.52, 0.98]) {
      const rail = new THREE.Mesh(railGeo, matSafetyYellow);
      rail.position.set((gx0 + gx1) * 0.5, ry, gz);
      gr.add(rail);
    }
    hall.add(gr);
  };
  buildPedGuardrail(2.0, 11.5, -1.65);
  buildPedGuardrail(-10.5, -5.8, -1.65);
  buildPedGuardrail(-8.5, 4.5, 6.4);

  // =========================================================
  // 7. PERIPHERAL STAGING ZONE: PALLETS, WIRE STILLAGES & SAFETY MARKINGS
  // =========================================================
  const buildStillageStack = (sx: number, sz: number) => {
    const stGrp = new THREE.Group();
    stGrp.position.set(sx, 0, sz);

    const pallet = new THREE.Mesh(
      track(new RoundedBoxGeometry(1.24, 0.14, 1.04, 2, 0.015)),
      mats.woodPalletMat
    );
    pallet.position.y = 0.07;
    const bin = new THREE.Mesh(
      track(new RoundedBoxGeometry(1.18, 0.82, 0.98, 2, 0.02)),
      mats.stillageBlueMat
    );
    bin.position.y = 0.55;
    const shadowQuad = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.9, 1.65)),
      mats.contactShadowMat
    );
    shadowQuad.rotation.x = -Math.PI / 2;
    shadowQuad.position.y = 0.012;
    stGrp.add(pallet, bin, shadowQuad);
    hall.add(stGrp);
  };

  buildStillageStack(-19.2, 6.2);
  buildStillageStack(-19.2, 7.8);
  buildStillageStack(-19.2, 9.4);
  buildStillageStack(17.2, -6.2);
  buildStillageStack(17.2, -4.6);

  // Grounding Contact Shadow Quads beneath major floor equipment
  const addContactShadow = (cx: number, cz: number, w: number, d: number) => {
    const sq = new THREE.Mesh(track(new THREE.PlaneGeometry(w, d)), mats.contactShadowMat);
    sq.rotation.x = -Math.PI / 2;
    sq.position.set(cx, 0.014, cz);
    hall.add(sq);
  };

  addContactShadow(-4.5, 0.2, 3.1, 1.8);      // VFD Cabinet DR-601
  addContactShadow(-2.0, 0.2, 2.8, 1.4);      // Commissioning Desk + Tool Chest
  addContactShadow(-16.0, -3.8, 3.6, 3.2);    // Stamping Press
  addContactShadow(15.0, -3.8, 3.2, 3.2);     // Corner Turn 1A
  addContactShadow(15.0, 0.2, 3.0, 3.4);      // Corner Turn 1 Scissor Lift
  addContactShadow(15.0, 4.2, 3.2, 3.2);      // Corner Turn 1B
  addContactShadow(-15.0, 4.2, 3.2, 3.2);     // Corner Turn 2A Pop-Up
  addContactShadow(-15.0, 12.2, 3.2, 3.2);    // Corner Turn 2B
  addContactShadow(2.8, 12.2, 4.2, 2.8);      // EOL Dyno
  addContactShadow(-8.5, -8.25, 2.6, 2.8);    // PD-IN Stand
  addContactShadow(8.5, -8.25, 2.6, 2.8);     // PD-OUT Stand
  addContactShadow(-17.4, -14.45, 5.6, 2.0);  // Main Switchgear

  // Realistic Painted Industrial Floor Markings (Crosswalk + Bay Stencils + Yellow Lines)
  const cwTex = track(createCrosswalkTexture(maxAnisotropy));
  const cwMat = track(
    new THREE.MeshBasicMaterial({
      map: cwTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const crosswalk = new THREE.Mesh(track(new THREE.PlaneGeometry(2.1, 4.4)), cwMat);
  crosswalk.rotation.x = -Math.PI / 2;
  crosswalk.position.set(-12.5, 0.017, 0.2);
  hall.add(crosswalk);

  const lineStripeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xd49d1e,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  for (const [lx, lz, lw, ld] of [
    [-1.5, -5.2, 33.5, 0.11],
    [0, -7.1, 24.5, 0.11],
    [0, 6.2, 28.0, 0.11],
    [0, 10.2, 28.0, 0.11],
  ] as Array<[number, number, number, number]>) {
    const stripe = new THREE.Mesh(track(new THREE.PlaneGeometry(lw, ld)), lineStripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(lx, 0.015, lz);
    hall.add(stripe);
  }

  for (const [label, sx, sz] of [
    ['AISLE 1 · BIW & PAINT', -4.2, -1.1],
    ['ASRS AISLE SR-701', 0.0, -7.42],
    ['AISLE 3 · EOL & SHIPPING', 2.8, 10.0],
  ] as Array<[string, number, number]>) {
    const stTex = track(createFloorLaneStencilTexture(label, maxAnisotropy));
    const stMat = track(
      new THREE.MeshBasicMaterial({
        map: stTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const stMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(3.4, 0.85)), stMat);
    stMesh.rotation.x = -Math.PI / 2;
    stMesh.position.set(sx, 0.017, sz);
    hall.add(stMesh);
  }

  // Projected LED Floor Safety Signage Gobos (additive floor projections)
  const goboGeo = track(new THREE.PlaneGeometry(2.65, 0.82));
  for (const [gTitle, gAccent, gx, gz] of [
    ['KEEP CLEAR · BIW CELL', '#38bdf8', -6.2, -1.85],
    ['EMS UNDERBODY TRIM ZONE', '#76b900', 9.8, 2.25],
    ['EOL ROLLER DYNO BAY', '#facc15', 2.8, 14.35],
  ] as Array<[string, string, number, number]>) {
    const gTex = track(createFloorGoboTexture(gTitle, gAccent, maxAnisotropy));
    const gMat = track(
      new THREE.MeshBasicMaterial({
        map: gTex,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const gMesh = new THREE.Mesh(goboGeo, gMat);
    gMesh.rotation.x = -Math.PI / 2;
    gMesh.position.set(gx, 0.023, gz);
    hall.add(gMesh);
  }

  // Static Rubber Tire-Turn & Pallet Skid Wear Decals at High-Traffic Logistics Corners
  const scuffTex = track(createTireScuffTexture());
  const scuffMat = track(
    new THREE.MeshBasicMaterial({
      map: scuffTex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const scuffGeo = track(new THREE.PlaneGeometry(2.2, 2.2));
  scuffGeo.rotateX(-Math.PI / 2);
  for (const [sx, sz, sry, scale] of [
    [-15.0, -7.2, 0.35, 1.0],
    [14.2, -7.25, -Math.PI / 4, 0.95],
    [14.2, -13.8, Math.PI / 4, 0.95],
    [-18.8, 4.2, 0.25, 0.85],
    [-8.5, -7.1, 0.0, 0.72],
    [8.5, -7.1, 0.0, 0.72],
  ] as Array<[number, number, number, number]>) {
    const sm = new THREE.Mesh(scuffGeo, scuffMat);
    sm.position.set(sx, 0.015, sz);
    sm.rotation.y = sry;
    sm.scale.setScalar(scale);
    hall.add(sm);
  }

  // Clean Red Warning Beacons at Dock Door Bays
  const doorBeaconGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 12));
  for (const [bx, by, bz] of [
    [14.5, 4.35, -14.9],
    [-21.9, 4.35, 3.8],
  ] as Array<[number, number, number]>) {
    const b = new THREE.Mesh(doorBeaconGeo, stackLightRed);
    b.position.set(bx, by, bz);
    hall.add(b);
  }

  const dynamicExclude = new Set<THREE.Object3D>([
    engGrp,
    forklift,
    supRoot,
    andonGrp,
    airGauge.group,
    ...roofFanRotors,
  ]);
  batchStaticGroup(hall, track, dynamicExclude);

  root.add(hall);

  return {
    plcEngineer: {
      torsoPivot: engTorsoPivot,
      headGroup: engHeadGrp,
      leftElbow: engElbows[0],
      rightElbow: engElbows[1],
    },
    forklift,
    forkliftCarriage: forkliftResult.carriage,
    forkliftLoad: forkliftResult.load,
    forkliftBeaconMat: forkliftResult.beaconMat,
    supervisor: {
      root: supRoot,
      leftLeg: supLeftLeg,
      rightLeg: supRightLeg,
      leftArm: supLeftArm,
      rightArm: supRightArm,
      head: supHeadGrp,
    },
    andonCtx,
    andonTex,
    roofFanRotors,
    gaugeNeedles,
    sunbeamMat,
    nightBeamMat,
    nightPoolMat,
    clerestoryGlassMat: mats.clerestoryGlassMat,
  };
}

function lerpShortestAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function smoothstepHall(e0: number, e1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function updateHallDynamicActors(
  hall: HallDynamicHandles,
  simClock: number,
  reducedMotion: boolean,
  lineFault = false,
  forkliftYielding = false,
  forkliftClockOverride?: number
): void {
  if (reducedMotion) return;

  // 1. PLC Commissioning Engineer typing & glancing between TIA Portal and line (or inspecting BIW fault)
  if (lineFault) {
    hall.plcEngineer.torsoPivot.rotation.x = 0.04;
    hall.plcEngineer.headGroup.rotation.x = 0.02;
    hall.plcEngineer.headGroup.rotation.y = -0.35;
    hall.plcEngineer.leftElbow.rotation.x = -0.58;
    hall.plcEngineer.rightElbow.rotation.x = -0.58;
  } else {
    hall.plcEngineer.torsoPivot.rotation.x = 0.09 + Math.sin(simClock * 1.4) * 0.015;
    const glance = Math.max(0, Math.sin(simClock * 0.55));
    hall.plcEngineer.headGroup.rotation.x = 0.24 - glance * 0.26;
    hall.plcEngineer.headGroup.rotation.y = Math.sin(simClock * 0.55) * 0.22;
    hall.plcEngineer.leftElbow.rotation.x = -0.76 + Math.sin(simClock * 11.0) * 0.045;
    hall.plcEngineer.rightElbow.rotation.x = -0.76 + Math.cos(simClock * 12.5) * 0.045;
  }

  // 2. Animated Counterbalance Forklift operating cleanly in North-West Logistics Zone (-15.2, Z: -6.2 .. -8.6)
  if (!lineFault) {
    const fc = ((forkliftClockOverride ?? simClock) * 0.055) % 1;
    let fx = -15.2;
    let fz = -6.2;
    let fry = Math.PI;
    let forkY = 0.04;
    let hasLoad = true;

    if (fc < 0.28) {
      const s = smoothstepHall(0.0, 0.28, fc);
      fx = -15.2;
      fz = THREE.MathUtils.lerp(-6.0, -8.2, s);
      fry = Math.PI;
      forkY = 0.24;
      hasLoad = true;
    } else if (fc < 0.52) {
      const s = smoothstepHall(0.28, 0.52, fc);
      const app = smoothstepHall(0.28, 0.38, fc);
      fx = THREE.MathUtils.lerp(-15.2, -14.7, app);
      fz = -8.2;
      fry = lerpShortestAngle(Math.PI, Math.PI * 0.5, app);
      forkY = 0.24 + Math.sin(s * Math.PI) * 0.34;
      hasLoad = fc < 0.44;
    } else if (fc < 0.85) {
      const s = smoothstepHall(0.52, 0.85, fc);
      fx = THREE.MathUtils.lerp(-14.7, -15.2, Math.min(1, s * 2.5));
      fz = THREE.MathUtils.lerp(-8.2, -6.0, s);
      fry = lerpShortestAngle(Math.PI * 0.5, 0, Math.min(1, s * 2.5));
      forkY = 0.08;
      hasLoad = false;
    } else {
      const s = smoothstepHall(0.85, 1.0, fc);
      fx = -15.2;
      fz = -6.0;
      fry = lerpShortestAngle(0, Math.PI, s);
      forkY = 0.06;
      hasLoad = fc > 0.94;
    }

    hall.forklift.position.set(fx, 0, fz);
    hall.forklift.rotation.y = fry;
    hall.forkliftCarriage.position.y = forkY;
    hall.forkliftLoad.visible = hasLoad;
  }
  const strobeRate = lineFault || forkliftYielding ? 12.0 : 6.5;
  hall.forkliftBeaconMat.emissiveIntensity =
    0.25 + 0.65 * Math.pow(Math.max(0, Math.sin(simClock * strobeRate)), 2);

  // 3. Mezzanine Shift Supervisor walking & pausing to inspect plant floor (or looking at BIW fault)
  if (lineFault) {
    hall.supervisor.root.rotation.y = Math.PI * 0.5;
    hall.supervisor.leftLeg.rotation.x = 0;
    hall.supervisor.rightLeg.rotation.x = 0;
    hall.supervisor.leftArm.rotation.x = -0.48;
    hall.supervisor.rightArm.rotation.x = 0;
    hall.supervisor.head.rotation.y = -0.55;
  } else {
    const supPhase = (simClock * 0.06) % 1;
    let sz = 0;
    let sry = Math.PI / 2;
    let walkBlend = 0;

    if (supPhase < 0.32) {
      const s = smoothstepHall(0.0, 0.32, supPhase);
      sz = THREE.MathUtils.lerp(-1.9, 1.9, s);
      sry = 0; // Walking south (+Z)
      walkBlend = Math.sin(s * Math.PI);
    } else if (supPhase < 0.5) {
      const s = smoothstepHall(0.32, 0.5, supPhase);
      sz = 1.9;
      sry = lerpShortestAngle(0, Math.PI / 2, Math.min(1, s * 2.5));
      walkBlend = 0;
    } else if (supPhase < 0.82) {
      const s = smoothstepHall(0.5, 0.82, supPhase);
      sz = THREE.MathUtils.lerp(1.9, -1.9, s);
      sry = Math.PI; // Walking north (-Z)
      walkBlend = Math.sin(s * Math.PI);
    } else {
      const s = smoothstepHall(0.82, 1.0, supPhase);
      sz = -1.9;
      sry = lerpShortestAngle(Math.PI, Math.PI / 2, Math.min(1, s * 2.5));
      walkBlend = 0;
    }

    const stride = Math.sin(simClock * 5.2) * 0.42 * walkBlend;
    hall.supervisor.root.position.z = sz;
    hall.supervisor.root.rotation.y = sry;
    hall.supervisor.leftLeg.rotation.x = stride;
    hall.supervisor.rightLeg.rotation.x = -stride;
    hall.supervisor.leftArm.rotation.x = -0.48 - stride * 0.25;
    hall.supervisor.rightArm.rotation.x = stride * 0.55;
    hall.supervisor.head.rotation.y = walkBlend < 0.15 ? Math.sin(simClock * 1.1) * 0.24 : 0;
  }

  // 4. Spinning High-Bay Roof Exhaust Fans
  for (let i = 0; i < hall.roofFanRotors.length; i++) {
    hall.roofFanRotors[i].rotation.y = simClock * 7.5 + i * 0.85;
  }

  // 5. Live Pneumatic & Hydraulic Dial Gauge Needles
  for (let i = 0; i < hall.gaugeNeedles.length; i++) {
    hall.gaugeNeedles[i].rotation.z = lineFault
      ? -1.1
      : -0.62 + Math.sin(simClock * 2.1 + i * 1.5) * 0.24;
  }
}
