import * as THREE from 'three';
import {
  ASRS_CRANE_Z,
  ASRS_FORK_THICKNESS_TOP,
  ASRS_INFEED_X,
  ASRS_OUTFEED_X,
  ASRS_PD_EDGE_Z,
  ASRS_PD_PICK_Z,
  ASRS_PD_ROLLER_TOP_Y,
  ASRS_RACK_Z,
  ASRS_SLOTS,
} from './asrsController';
import {
  RoundedBoxGeometry,
  batchStaticGroup,
  createCChannelGeometry,
  createFinnedMotorGroup,
  createGroovedRollerGeometry,
  createIBeamGeometry,
} from './cadPrimitives';
import {
  SimReadyConveyorMaterials,
  buildSimReadyConveyorSegment,
} from './simreadyConveyor';

export interface AsrsHandles {
  group: THREE.Group;
  asrsCraneGroup: THREE.Group;
  asrsHoistGroup: THREE.Group;
  asrsShuttleGroup: THREE.Group;
  asrsLaserBeam: THREE.Group;
  pdInScanFan: THREE.Mesh;
  pdOutScanFan: THREE.Mesh;
  slotMeshes: THREE.Group[];
  infeedPallet: THREE.Group;
  outfeedPallet: THREE.Group;
  carriableLoad: THREE.Group;
}

type AsrsLoadVariant =
  | 'klt_totes'
  | 'kraft_cartons'
  | 'wire_crate'
  | 'oem_crate'
  | 'wrapped_pallet';

function createBarcodeLabelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('MES-BIN #408B', 10, 16);
  for (let x = 10; x < 118; x += 5) {
    ctx.fillRect(x, 22, x % 10 === 0 ? 3 : 1.5, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPdSignTexture(
  code: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 18, 96);
  ctx.fillRect(0, 0, 256, 8);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(code, 32, 46);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 18px monospace';
  ctx.fillText(subtitle, 32, 76);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Builds a SimReady-grade High-Bay ASRS System (`SR-701`):
 * - 6-Bay, 4-Tier (48-slot) Slotted Blue High-Bay Racking centered at Z = -11.95
 * - Varied real-world industrial loads (Euro-KLT totes, strapped kraft cartons, wire crates, OEM boxes)
 * - Floor S49 I-Rail, End-of-Aisle Hydraulic Buffers, Overhead Guide Channel & Optical Laser Positioning
 * - Dual SimReady Cobalt-Blue P&D Spur Roller Conveyors (`PD-IN` & `PD-OUT`)
 * - 3-Axis Stacker Crane with symmetrical ±1.60m telescopic shuttle fork reach
 */
export function buildSimReadyAsrsSystem(
  maxAnisotropy: number,
  convMats: SimReadyConveyorMaterials,
  matMotorBlue: THREE.Material,
  matCastIron: THREE.Material,
  matChrome: THREE.Material,
  matChassis: THREE.Material,
  stackLightGreen: THREE.Material,
  stackLightAmber: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): AsrsHandles {
  const group = new THREE.Group();

  const barcodeTex = track(createBarcodeLabelTexture(maxAnisotropy));
  const matBarcode = track(
    new THREE.MeshStandardMaterial({ map: barcodeTex, roughness: 0.4, metalness: 0.05 })
  );
  const matRackOrange = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xc84e14,
      roughness: 0.38,
      metalness: 0.28,
      clearcoat: 0.28,
    })
  );
  const matEuroWood = track(
    new THREE.MeshStandardMaterial({
      color: 0x9a7b52,
      roughness: 0.85,
      metalness: 0.04,
    })
  );
  const matToteGray = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x475569,
      roughness: 0.42,
      metalness: 0.2,
      clearcoat: 0.2,
    })
  );
  const matToteLid = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.15,
    })
  );
  const matKltBlue = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      roughness: 0.38,
      metalness: 0.12,
      clearcoat: 0.28,
    })
  );
  const matKraftBox = track(
    new THREE.MeshStandardMaterial({
      color: 0xb68d5c,
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  const matKraftTape = track(
    new THREE.MeshStandardMaterial({
      color: 0xd6b588,
      roughness: 0.52,
      metalness: 0.04,
    })
  );
  const matWireMeshGray = track(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.45,
      metalness: 0.65,
    })
  );
  const matInnerAmber = track(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.5,
      metalness: 0.18,
    })
  );

  const matStretchWrap = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.25,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    })
  );
  const matCornerGuard = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.52,
      metalness: 0.04,
    })
  );
  const matConductorOrange = track(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.36,
      metalness: 0.24,
    })
  );
  const matCopperBar = track(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.22,
      metalness: 0.92,
    })
  );

  // Shared Geometries across all 48 rack positions + P&D pallets (minimal draw calls/VRAM)
  const epalDeckGeo = track(new RoundedBoxGeometry(1.24, 0.032, 1.06, 2, 0.008));
  const epalBlockGeo = track(new RoundedBoxGeometry(0.14, 0.075, 0.14, 2, 0.008));
  const barcodeGeo = track(new THREE.PlaneGeometry(0.24, 0.12));

  // Variant 1: Stacked Blue Euro-KLT Parts Totes (2x2 footprint x 2 high)
  const kltBoxGeo = track(new RoundedBoxGeometry(0.52, 0.25, 0.44, 3, 0.02));
  const kltRimGeo = track(new RoundedBoxGeometry(0.54, 0.03, 0.46, 2, 0.008));

  // Variant 2: Strapped Corrugated Kraft Shipping Cartons
  const cartonMainGeo = track(new RoundedBoxGeometry(0.54, 0.46, 0.46, 2, 0.015));
  const cartonTopGeo = track(new RoundedBoxGeometry(1.06, 0.28, 0.86, 2, 0.015));
  const strapBandGeo = track(new RoundedBoxGeometry(1.12, 0.78, 0.03, 2, 0.004));
  const tapeGeo = track(new THREE.PlaneGeometry(0.46, 0.06));

  // Variant 3: Industrial Wire / Steel Stillage Crate
  const crateFramePostGeo = track(new THREE.BoxGeometry(0.05, 0.56, 0.05));
  const cratePanelGeo = track(new RoundedBoxGeometry(1.08, 0.44, 0.9, 2, 0.015));
  const crateRailGeo = track(new RoundedBoxGeometry(1.14, 0.045, 0.96, 2, 0.01));

  // Variant 4: OEM Sealed Equipment Crate
  const toteBodyGeo = track(new RoundedBoxGeometry(1.08, 0.52, 0.94, 4, 0.045));
  const toteLidGeo = track(new RoundedBoxGeometry(1.13, 0.07, 0.99, 3, 0.02));

  // Variant 5: Stretch-Wrapped Pallet with Corner Protectors
  const wrapShellGeo = track(new RoundedBoxGeometry(1.16, 0.72, 0.98, 3, 0.03));
  const cornerGuardGeo = track(new THREE.BoxGeometry(0.06, 0.7, 0.06));

  const buildEuroPalletBase = (unit: THREE.Group) => {
    const topDeck = new THREE.Mesh(epalDeckGeo, matEuroWood);
    topDeck.position.set(0, 0.094, 0);
    const botDeck = new THREE.Mesh(epalDeckGeo, matEuroWood);
    botDeck.position.set(0, 0.016, 0);
    unit.add(topDeck, botDeck);
    for (const bx of [-0.52, 0, 0.52]) {
      for (const bz of [-0.42, 0.42]) {
        const blk = new THREE.Mesh(epalBlockGeo, matEuroWood);
        blk.position.set(bx, 0.055, bz);
        unit.add(blk);
      }
    }
  };

  const createLoadUnit = (variant: AsrsLoadVariant): THREE.Group => {
    const unit = new THREE.Group();
    buildEuroPalletBase(unit);

    if (variant === 'klt_totes') {
      for (const layerY of [0.235, 0.495]) {
        for (const kx of [-0.28, 0.28]) {
          for (const kz of [-0.24, 0.24]) {
            const box = new THREE.Mesh(kltBoxGeo, matKltBlue);
            box.position.set(kx, layerY, kz);
            const rim = new THREE.Mesh(kltRimGeo, matToteLid);
            rim.position.set(kx, layerY + 0.11, kz);
            unit.add(box, rim);
          }
        }
      }
      const tag = new THREE.Mesh(barcodeGeo, matBarcode);
      tag.position.set(0.28, 0.5, 0.47);
      unit.add(tag);
    } else if (variant === 'kraft_cartons') {
      for (const cx of [-0.28, 0.28]) {
        for (const cz of [-0.24, 0.24]) {
          const box = new THREE.Mesh(cartonMainGeo, matKraftBox);
          box.position.set(cx, 0.34, cz);
          unit.add(box);
        }
      }
      const topBox = new THREE.Mesh(cartonTopGeo, matKraftBox);
      topBox.position.set(0, 0.71, 0);
      const topTape = new THREE.Mesh(tapeGeo, matKraftTape);
      topTape.rotation.x = -Math.PI / 2;
      topTape.position.set(0, 0.852, 0);
      unit.add(topBox, topTape);
      for (const sz of [-0.24, 0.24]) {
        const strap = new THREE.Mesh(strapBandGeo, matToteLid);
        strap.position.set(0, 0.48, sz);
        unit.add(strap);
      }
      const tag = new THREE.Mesh(barcodeGeo, matBarcode);
      tag.position.set(0.25, 0.71, 0.435);
      unit.add(tag);
    } else if (variant === 'wire_crate') {
      const innerLoad = new THREE.Mesh(cratePanelGeo, matInnerAmber);
      innerLoad.position.set(0, 0.36, 0);
      unit.add(innerLoad);
      for (const px of [-0.54, 0.54]) {
        for (const pz of [-0.45, 0.45]) {
          const post = new THREE.Mesh(crateFramePostGeo, matWireMeshGray);
          post.position.set(px, 0.39, pz);
          unit.add(post);
        }
      }
      for (const ry of [0.22, 0.42, 0.64]) {
        const rail = new THREE.Mesh(crateRailGeo, matWireMeshGray);
        rail.position.set(0, ry, 0);
        unit.add(rail);
      }
      const tag = new THREE.Mesh(barcodeGeo, matBarcode);
      tag.position.set(-0.2, 0.42, 0.485);
      unit.add(tag);
    } else if (variant === 'wrapped_pallet') {
      for (const layerY of [0.235, 0.495]) {
        for (const kx of [-0.28, 0.28]) {
          for (const kz of [-0.24, 0.24]) {
            const box = new THREE.Mesh(
              kltBoxGeo,
              layerY > 0.35 ? matKraftBox : matKltBlue
            );
            box.position.set(kx, layerY, kz);
            unit.add(box);
          }
        }
      }
      for (const cx of [-0.54, 0.54]) {
        for (const cz of [-0.45, 0.45]) {
          const guard = new THREE.Mesh(cornerGuardGeo, matCornerGuard);
          guard.position.set(cx, 0.46, cz);
          unit.add(guard);
        }
      }
      const wrapShell = new THREE.Mesh(wrapShellGeo, matStretchWrap);
      wrapShell.position.set(0, 0.46, 0);
      unit.add(wrapShell);
      const tag = new THREE.Mesh(barcodeGeo, matBarcode);
      tag.position.set(0.24, 0.5, 0.495);
      unit.add(tag);
    } else {
      const tote = new THREE.Mesh(toteBodyGeo, matChassis);
      tote.position.set(0, 0.37, 0);
      const lid = new THREE.Mesh(toteLidGeo, convMats.safetyYellow);
      lid.position.set(0, 0.665, 0);
      const tagFront = new THREE.Mesh(barcodeGeo, matBarcode);
      tagFront.position.set(0.22, 0.39, 0.475);
      unit.add(tote, lid, tagFront);
    }

    batchStaticGroup(unit, track);
    return unit;
  };

  // 1. Floor Travel I-Rail + Machined Upper Guide C-Channel + End-of-Aisle Hydraulic Buffers
  const floorRail = new THREE.Mesh(
    track(createIBeamGeometry(23.6, 0.16, 0.24)),
    convMats.brushedSteel
  );
  floorRail.rotation.y = Math.PI / 2;
  floorRail.position.set(0, 0.08, ASRS_CRANE_Z);

  const topRail = new THREE.Mesh(
    track(createCChannelGeometry(23.6, 0.2, 0.24, 0.032)),
    matCastIron
  );
  topRail.position.set(0, 6.82, ASRS_CRANE_Z);
  group.add(floorRail, topRail);

  // Shrouded Insulated Copper Conductor Busbar Rail along AS/RS Crane Aisle
  const busbarShroud = new THREE.Mesh(
    track(new RoundedBoxGeometry(23.2, 0.09, 0.055, 2, 0.01)),
    matConductorOrange
  );
  busbarShroud.position.set(0, 0.46, ASRS_CRANE_Z - 0.52);
  const copperStrip = new THREE.Mesh(
    track(new THREE.BoxGeometry(23.1, 0.025, 0.018)),
    matCopperBar
  );
  copperStrip.position.set(0, 0.46, ASRS_CRANE_Z - 0.49);
  group.add(busbarShroud, copperStrip);
  for (let bx = -10.5; bx <= 10.5; bx += 3.5) {
    const bracket = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.06, 0.46, 0.06)),
      matCastIron
    );
    bracket.position.set(bx, 0.23, ASRS_CRANE_Z - 0.54);
    group.add(bracket);
  }

  const bufBodyGeo = track(new RoundedBoxGeometry(0.36, 0.44, 0.42, 3, 0.04));
  const bufRodGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 14));
  bufRodGeo.rotateZ(Math.PI / 2);
  for (const bx of [-11.55, 11.55]) {
    const buf = new THREE.Mesh(bufBodyGeo, convMats.safetyYellow);
    buf.position.set(bx, 0.22, ASRS_CRANE_Z);
    const rod = new THREE.Mesh(bufRodGeo, matChrome);
    rod.position.set(bx + (bx < 0 ? 0.24 : -0.24), 0.25, ASRS_CRANE_Z);
    group.add(buf, rod);
  }

  // Optical Laser Distance Positioning Post + Live Scaling Laser Beam along Aisle
  const laserPost = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.14, 0.56, 0.14, 2, 0.02)),
    matCastIron
  );
  laserPost.position.set(-11.35, 0.28, ASRS_CRANE_Z + 0.38);
  const laserEmitter = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.1, 0.1, 0.1, 2, 0.01)),
    stackLightGreen
  );
  laserEmitter.position.set(-11.27, 0.42, ASRS_CRANE_Z + 0.38);
  group.add(laserPost, laserEmitter);

  const asrsLaserBeam = new THREE.Group();
  asrsLaserBeam.position.set(-11.25, 0.42, ASRS_CRANE_Z + 0.38);
  const laserCylGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 1.0, 6));
  laserCylGeo.rotateZ(Math.PI / 2);
  laserCylGeo.translate(0.5, 0, 0);
  const laserBeamMesh = new THREE.Mesh(
    laserCylGeo,
    track(
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.72,
      })
    )
  );
  asrsLaserBeam.add(laserBeamMesh);
  group.add(asrsLaserBeam);

  // 2. 6-Bay, 4-Tier Slotted Blue High-Bay Racking centered at ASRS_RACK_Z (-11.95)
  const rackPostGeo = track(new RoundedBoxGeometry(0.13, 6.6, 0.13, 2, 0.015));
  const basePlateGeo = track(new RoundedBoxGeometry(0.24, 0.025, 0.24, 2, 0.005));
  const rackDiagGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 1.56, 8));
  const rackBeamGeo = track(createCChannelGeometry(3.8, 0.12, 0.085, 0.022));
  const wireDeckGeo = track(new RoundedBoxGeometry(3.52, 0.025, 1.24, 2, 0.006));
  const guardGeo = track(new RoundedBoxGeometry(0.18, 0.45, 1.52, 3, 0.03));

  for (let rx = -9.5; rx <= 9.5; rx += 3.8) {
    for (const pxOff of [-1.85, 1.85]) {
      for (const pzOff of [-0.68, 0.68]) {
        const post = new THREE.Mesh(rackPostGeo, convMats.blueSlottedPost);
        post.position.set(rx + pxOff, 3.3, ASRS_RACK_Z + pzOff);
        post.castShadow = true;
        const foot = new THREE.Mesh(basePlateGeo, convMats.brushedSteel);
        foot.position.set(rx + pxOff, 0.012, ASRS_RACK_Z + pzOff);
        group.add(post, foot);
      }
      for (let by = 1.1; by <= 5.6; by += 1.5) {
        const diag = new THREE.Mesh(rackDiagGeo, convMats.galvanizedPipe);
        diag.position.set(rx + pxOff, by, ASRS_RACK_Z);
        diag.rotation.x = ((Math.round(by) % 2 === 0 ? 1 : -1) * Math.PI) / 4;
        group.add(diag);
      }
      const guard = new THREE.Mesh(guardGeo, convMats.safetyYellow);
      guard.position.set(rx + pxOff, 0.225, ASRS_RACK_Z);
      group.add(guard);
    }

    for (const sy of [0.85, 2.35, 3.85, 5.35]) {
      for (const bzOff of [-0.56, 0.56]) {
        const beam = new THREE.Mesh(rackBeamGeo, matRackOrange);
        beam.position.set(rx, sy, ASRS_RACK_Z + bzOff);
        group.add(beam);
      }
      const deck = new THREE.Mesh(wireDeckGeo, convMats.galvanizedPipe);
      deck.position.set(rx, sy + 0.04, ASRS_RACK_Z);
      group.add(deck);
    }
  }

  // Pre-allocate all 48 toggleable varied rack slot pallet+load meshes at exact ASRS_SLOTS coordinates
  const variants: AsrsLoadVariant[] = [
    'klt_totes',
    'kraft_cartons',
    'wire_crate',
    'oem_crate',
    'wrapped_pallet',
  ];
  const slotMeshes: THREE.Group[] = ASRS_SLOTS.map((slot, idx) => {
    const v = variants[(idx * 3 + slot.bay + slot.tier) % variants.length];
    const unit = createLoadUnit(v);
    unit.position.set(slot.x, slot.palletTopY, slot.z);
    group.add(unit);
    return unit;
  });

  // 3. Dual SimReady Cobalt-Blue P&D Spurs (INFEED on left X=-8.5, OUTFEED on right X=+8.5)
  const pdRollerGeo = track(createGroovedRollerGeometry(0.052, 1.38));
  const pdCenterZ = -8.25; // runs z = -9.15 .. -7.35 (ASRS_PD_PICK_Z = -8.75, ASRS_PD_EDGE_Z = -7.55)
  const signPlaneGeo = track(new THREE.PlaneGeometry(0.95, 0.35));
  const scannerFanGeo = track(new THREE.PlaneGeometry(1.18, 0.42));

  const buildPdSpur = (
    xPos: number,
    code: string,
    subtitle: string,
    accentHex: string,
    beaconMat: THREE.Material
  ): THREE.Mesh => {
    const spur = new THREE.Group();
    spur.position.set(xPos, 0, pdCenterZ);
    spur.rotation.y = Math.PI / 2;

    buildSimReadyConveyorSegment(spur, convMats, track, -0.9, 0.9, 0, 0.92, 1.56, {
      withLegs: true,
      withElectrical: false,
      withUprightGuides: false,
    });
    for (let lx = -0.72; lx <= 0.72; lx += 0.24) {
      const r = new THREE.Mesh(pdRollerGeo, convMats.brushedSteel);
      r.position.set(lx, 0.92, 0);
      spur.add(r);
    }
    group.add(spur);

    // Beacon + Front-facing Signage Plate (at z = -7.35 facing camera)
    const sideDir = xPos < 0 ? -0.9 : 0.9;
    const post = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 10)),
      matCastIron
    );
    post.position.set(xPos + sideDir, 1.05, -7.45);
    const beacon = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 14)),
      beaconMat
    );
    beacon.position.set(xPos + sideDir, 1.28, -7.45);

    // Optical Barcode Scanner Gate Post + Laser Fan Sweep
    const scanPost = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8)),
      matCastIron
    );
    scanPost.position.set(xPos + (xPos < 0 ? 0.92 : -0.92), 1.24, -8.05);
    const scanHead = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.12, 0.12, 0.16, 2, 0.015)),
      convMats.safetyYellow
    );
    scanHead.position.set(xPos + (xPos < 0 ? 0.88 : -0.88), 1.54, -8.05);
    group.add(scanPost, scanHead);

    const fanMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const scanFan = new THREE.Mesh(scannerFanGeo, fanMat);
    scanFan.position.set(xPos, 1.46, -8.05);
    scanFan.rotation.x = 0.25;
    scanFan.visible = false;
    group.add(scanFan);

    const signTex = track(createPdSignTexture(code, subtitle, accentHex, maxAnisotropy));
    const signMat = track(
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4, metalness: 0.1 })
    );
    const signBoard = new THREE.Mesh(
      track(new RoundedBoxGeometry(1.02, 0.4, 0.04, 2, 0.01)),
      matCastIron
    );
    signBoard.position.set(xPos, 0.56, -7.32);
    const signFace = new THREE.Mesh(signPlaneGeo, signMat);
    signFace.position.set(xPos, 0.56, -7.298);

    group.add(post, beacon, signBoard, signFace);
    return scanFan;
  };

  const pdInScanFan = buildPdSpur(ASRS_INFEED_X, 'PD-IN', 'INFEED ->', '#76b900', stackLightGreen);
  const pdOutScanFan = buildPdSpur(ASRS_OUTFEED_X, 'PD-OUT', '<- OUTFEED', '#f59e0b', stackLightAmber);

  // Pre-allocate INFEED & OUTFEED Roller Pallets (sitting flush on roller top Y = 0.972)
  const infeedPallet = createLoadUnit('wrapped_pallet');
  infeedPallet.position.set(ASRS_INFEED_X, ASRS_PD_ROLLER_TOP_Y, ASRS_PD_EDGE_Z);
  group.add(infeedPallet);

  const outfeedPallet = createLoadUnit('klt_totes');
  outfeedPallet.position.set(ASRS_OUTFEED_X, ASRS_PD_ROLLER_TOP_Y, ASRS_PD_PICK_Z);
  outfeedPallet.visible = false;
  group.add(outfeedPallet);

  // Batch all static rack uprights, beams, decks, rails, buffers, and P&D spurs cleanly
  // while keeping dynamic slotMeshes, laser beam, scan fans, P&D pallets, and crane separate.
  const staticExclude = new Set<THREE.Object3D>([
    asrsLaserBeam,
    pdInScanFan,
    pdOutScanFan,
    infeedPallet,
    outfeedPallet,
    ...slotMeshes,
  ]);
  batchStaticGroup(group, track, staticExclude);

  // 4. Moving 3-Axis Rail-Guided ASRS Stacker Crane (`asrsCraneGroup`)
  const asrsCraneGroup = new THREE.Group();
  asrsCraneGroup.position.set(ASRS_INFEED_X, 0, ASRS_CRANE_Z);

  const bogie = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.98, 0.34, 0.92, 4, 0.045)),
    matCastIron
  );
  bogie.position.y = 0.29;
  bogie.castShadow = true;
  asrsCraneGroup.add(bogie);

  // Reflector Prism Target mounted on crane bogie at exact laser emitter height
  const laserReflector = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.06, 0.12, 0.12, 2, 0.01)),
    stackLightGreen
  );
  laserReflector.position.set(-0.98, 0.42, 0.38);
  asrsCraneGroup.add(laserReflector);

  const wheelGeo = track(new THREE.CylinderGeometry(0.145, 0.145, 0.12, 20));
  wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-0.72, 0.72]) {
    const w = new THREE.Mesh(wheelGeo, convMats.brushedSteel);
    w.position.set(wx, 0.155, 0);
    asrsCraneGroup.add(w);
  }

  for (const mx of [-0.36, 0.36]) {
    const col = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.13, 6.32, 0.2, 2, 0.02)),
      convMats.safetyYellow
    );
    col.position.set(mx, 3.56, 0);
    col.castShadow = true;
    asrsCraneGroup.add(col);
  }
  const mastBraceGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 0.88, 10));
  for (let by = 0.95; by <= 6.0; by += 0.72) {
    const brace = new THREE.Mesh(mastBraceGeo, matCastIron);
    brace.position.set(0, by, 0);
    brace.rotation.z = ((Math.round(by * 10) % 2 === 0 ? 1 : -1) * Math.PI) / 4;
    asrsCraneGroup.add(brace);
  }

  const catCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.45, 0.65, 0.18),
    new THREE.Vector3(0.62, 2.2, 0.24),
    new THREE.Vector3(0.48, 3.8, 0.18),
  ]);
  const catCable = new THREE.Mesh(
    track(new THREE.TubeGeometry(catCurve, 18, 0.02, 8, false)),
    convMats.blackPlastic
  );
  asrsCraneGroup.add(catCable);

  const topHead = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.24, 0.26, 0.44, 3, 0.04)),
    matCastIron
  );
  topHead.position.set(0, 6.66, 0);
  const mastBeacon = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.075, 16, 12)),
    stackLightAmber
  );
  mastBeacon.position.set(0, 6.86, 0);
  asrsCraneGroup.add(topHead, mastBeacon);

  const hoistMotor = createFinnedMotorGroup(matMotorBlue, matCastIron, matChrome, track);
  hoistMotor.scale.setScalar(0.82);
  hoistMotor.rotation.y = Math.PI / 2;
  hoistMotor.position.set(0.68, 0.64, 0.26);
  asrsCraneGroup.add(hoistMotor);

  // 5. Elevating Carriage + Side Guards (clear of ±Z fork stroke!) + Telescopic Shuttle Fork
  const asrsHoistGroup = new THREE.Group();
  asrsHoistGroup.position.set(0, 0.76, 0);

  const carriageBase = new THREE.Mesh(
    track(new RoundedBoxGeometry(1.36, 0.16, 1.14, 4, 0.03)),
    matCastIron
  );
  carriageBase.position.y = 0.02;
  carriageBase.castShadow = true;
  asrsHoistGroup.add(carriageBase);

  const sideGuardGeo = track(new RoundedBoxGeometry(0.05, 0.48, 1.06, 2, 0.01));
  for (const gx of [-0.68, 0.68]) {
    const sideGuard = new THREE.Mesh(sideGuardGeo, convMats.safetyYellow);
    sideGuard.position.set(gx, 0.3, 0);
    asrsHoistGroup.add(sideGuard);
  }

  const asrsShuttleGroup = new THREE.Group();
  const forkGeo = track(new RoundedBoxGeometry(0.14, 0.055, 1.38, 2, 0.015));
  for (const fx of [-0.34, 0.34]) {
    const fork = new THREE.Mesh(forkGeo, convMats.brushedSteel);
    fork.position.set(fx, ASRS_FORK_THICKNESS_TOP - 0.0275, 0);
    asrsShuttleGroup.add(fork);
  }

  // Carried load resting flush on top of forks at local y = ASRS_FORK_THICKNESS_TOP (0.16m)
  const carriableLoad = createLoadUnit('klt_totes');
  carriableLoad.position.set(0, ASRS_FORK_THICKNESS_TOP, 0);
  carriableLoad.visible = false;
  asrsShuttleGroup.add(carriableLoad);

  // Collector Shoe riding on the insulated copper conductor busbar rail
  const collectorArm = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.18, 0.14, 0.18, 2, 0.015)),
    matCastIron
  );
  collectorArm.position.set(0.55, 0.44, -0.45);
  const collectorShoe = new THREE.Mesh(
    track(new RoundedBoxGeometry(0.14, 0.08, 0.06, 1, 0.01)),
    matCopperBar
  );
  collectorShoe.position.set(0.55, 0.46, -0.51);
  asrsCraneGroup.add(collectorArm, collectorShoe);

  asrsHoistGroup.add(asrsShuttleGroup);
  asrsCraneGroup.add(asrsHoistGroup);
  group.add(asrsCraneGroup);

  return {
    group,
    asrsCraneGroup,
    asrsHoistGroup,
    asrsShuttleGroup,
    asrsLaserBeam,
    pdInScanFan,
    pdOutScanFan,
    slotMeshes,
    infeedPallet,
    outfeedPallet,
    carriableLoad,
  };
}
