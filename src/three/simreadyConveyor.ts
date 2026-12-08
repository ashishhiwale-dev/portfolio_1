import * as THREE from 'three';
import {
  RoundedBoxGeometry,
  batchStaticGroup,
  createCChannelGeometry,
  createTurnedPedestalGeometry,
} from './cadPrimitives';

export interface SimReadyConveyorMaterials {
  blueFrame: THREE.MeshPhysicalMaterial;
  blueSlottedPost: THREE.MeshPhysicalMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshPhysicalMaterial;
  galvanizedPipe: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshPhysicalMaterial;
  orangeStrip: THREE.MeshStandardMaterial;
  blackPlastic: THREE.MeshStandardMaterial;
  wireYellow: THREE.MeshStandardMaterial;
  wireBlue: THREE.MeshStandardMaterial;
  wireBlack: THREE.MeshStandardMaterial;
  decalMat: THREE.MeshStandardMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  beaconBlue: THREE.MeshStandardMaterial;
}

function createSlottedSteelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1844a8';
  ctx.fillRect(0, 0, w, h);

  // Subtle powder-coat stipple
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Punched SimReady-style square mounting & bolt holes along top & bottom flanges
  for (let x = 16; x < w; x += 32) {
    for (const y of [20, 108]) {
      ctx.fillStyle = '#07122c';
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAnsiSafetyDecalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 96);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(6, 6, 244, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('DANGER · PINCH POINT', 42, 23);

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(32, 38);
  ctx.lineTo(54, 82);
  ctx.lineTo(10, 82);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('!', 29, 77);

  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('DO NOT REACH INTO MOVING', 66, 52);
  ctx.fillText('ROLLERS · LOCKOUT POWER', 66, 68);
  ctx.fillText('ISO 13857 / ANSI Z535', 66, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSimReadyConveyorMaterials(
  maxAnisotropy: number,
  brushedSteel: THREE.MeshPhysicalMaterial,
  safetyYellow: THREE.MeshPhysicalMaterial,
  darkMetal: THREE.MeshStandardMaterial,
  track: <T extends { dispose: () => void }>(item: T) => T
): SimReadyConveyorMaterials {
  const slottedTex = track(createSlottedSteelTexture(maxAnisotropy));
  const decalTex = track(createAnsiSafetyDecalTexture(maxAnisotropy));

  const blueFrame = track(
    new THREE.MeshPhysicalMaterial({
      map: slottedTex,
      color: 0x1e47a8,
      roughness: 0.36,
      metalness: 0.45,
      clearcoat: 0.38,
      clearcoatRoughness: 0.28,
    })
  );

  const blueSlottedPost = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x193c94,
      roughness: 0.38,
      metalness: 0.5,
      clearcoat: 0.3,
    })
  );

  const galvanizedPipe = track(
    new THREE.MeshStandardMaterial({
      color: 0xc2cbd6,
      roughness: 0.28,
      metalness: 0.85,
    })
  );

  const orangeStrip = track(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.35,
      metalness: 0.15,
    })
  );

  const blackPlastic = track(
    new THREE.MeshStandardMaterial({
      color: 0x12151c,
      roughness: 0.62,
      metalness: 0.18,
    })
  );

  const wireYellow = track(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42, metalness: 0.1 })
  );
  const wireBlue = track(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.42, metalness: 0.1 })
  );
  const wireBlack = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.1 })
  );

  const decalMat = track(
    new THREE.MeshStandardMaterial({
      map: decalTex,
      roughness: 0.35,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const beaconRed = track(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35,
      roughness: 0.22,
    })
  );

  const beaconBlue = track(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.25,
      roughness: 0.22,
    })
  );

  return {
    blueFrame,
    blueSlottedPost,
    darkMetal,
    brushedSteel,
    galvanizedPipe,
    safetyYellow,
    orangeStrip,
    blackPlastic,
    wireYellow,
    wireBlue,
    wireBlack,
    decalMat,
    beaconRed,
    beaconBlue,
  };
}

/**
 * Builds a high-detail SimReady-style conveyor segment matching nvidia/simready-assets
 * `sm_conveyor_belt_a08_01.usd`: cobalt-blue slotted C-channel frame, punched H-leg
 * stanchions with black end caps & bolted floor anchor baseplates, diagonal braces,
 * ANSI warning decals, pull-cord emergency stop switch + steel pull wire, under-bed
 * electrical control enclosure with flying M12 wire harnesses, twin galvanized conduit
 * runs with junction boxes, and orange photo-sensor / belt timing strip.
 */
export function buildSimReadyConveyorSegment(
  target: THREE.Group,
  mats: SimReadyConveyorMaterials,
  track: <T extends { dispose: () => void }>(item: T) => T,
  xStart: number,
  xEnd: number,
  zCenter: number,
  yTop: number,
  width = 1.72,
  options: { withLegs?: boolean; withElectrical?: boolean; withUprightGuides?: boolean } = {}
): void {
  const { withLegs = true, withElectrical = true, withUprightGuides = true } = options;
  const length = Math.abs(xEnd - xStart);
  const midX = (xStart + xEnd) / 2;
  const segGrp = new THREE.Group();

  // 1. Twin Cobalt-Blue Slotted C-Channel Side Rails
  const railGeo = track(createCChannelGeometry(length, 0.26, 0.1, 0.025));
  const railFront = new THREE.Mesh(railGeo, mats.blueFrame);
  railFront.position.set(midX, yTop - 0.1, zCenter + width / 2);
  railFront.castShadow = true;
  railFront.receiveShadow = true;

  const railBack = new THREE.Mesh(railGeo, mats.blueFrame);
  railBack.rotation.y = Math.PI;
  railBack.position.set(midX, yTop - 0.1, zCenter - width / 2);
  railBack.castShadow = true;
  railBack.receiveShadow = true;
  segGrp.add(railFront, railBack);

  // Orange timing / optical zone indicator strip recessed near right side
  if (length > 1.8) {
    const strip = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.055, 0.03, width - 0.18, 2, 0.008)),
      mats.orangeStrip
    );
    strip.position.set(xEnd - 0.55, yTop - 0.04, zCenter);
    segGrp.add(strip);
  }

  // 2. ANSI Safety Decals along front blue frame
  if (length >= 1.8) {
    const decalGeo = track(new THREE.PlaneGeometry(0.32, 0.12));
    const decalPositions = length > 4.0 ? [xStart + 0.85, midX, xEnd - 0.85] : [midX];
    for (const dx of decalPositions) {
      const decal = new THREE.Mesh(decalGeo, mats.decalMat);
      decal.position.set(dx, yTop - 0.1, zCenter + width / 2 + 0.056);
      segGrp.add(decal);
    }
  }

  // 3. Pull-Cord Emergency Stop Switch + Tensioned Steel Cable + Eye-Bolts
  if (length >= 2.0) {
    const swX = midX - length * 0.15;
    const swZ = zCenter + width / 2 + 0.075;
    const swBox = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.24, 0.13, 0.09, 3, 0.018)),
      mats.safetyYellow
    );
    swBox.position.set(swX, yTop - 0.1, swZ);

    const redStop = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.034, 0.03, 0.05, 16)),
      mats.beaconRed
    );
    redStop.rotation.x = Math.PI / 2;
    redStop.position.set(swX + 0.05, yTop - 0.1, swZ + 0.055);

    const blueReset = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.02, 0.02, 0.035, 14)),
      mats.beaconBlue
    );
    blueReset.rotation.x = Math.PI / 2;
    blueReset.position.set(swX - 0.045, yTop - 0.1, swZ + 0.045);

    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xStart + 0.25, yTop - 0.1, swZ + 0.02),
      new THREE.Vector3(swX, yTop - 0.1, swZ + 0.02),
      new THREE.Vector3(xEnd - 0.25, yTop - 0.1, swZ + 0.02),
    ]);
    const pullWire = new THREE.Mesh(
      track(new THREE.TubeGeometry(cableCurve, 18, 0.008, 6, false)),
      mats.galvanizedPipe
    );
    segGrp.add(swBox, redStop, blueReset, pullWire);
  }

  // 4. Swept Safety-Yellow Side Guide Rails with Curved Lead-Ins
  for (const side of [-1, 1]) {
    const gz = zCenter + side * (width / 2 + 0.025);
    const guidePath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xStart + 0.08, yTop + 0.13, gz + side * 0.065),
      new THREE.Vector3(xStart + 0.24, yTop + 0.13, gz),
      new THREE.Vector3(xEnd - 0.24, yTop + 0.13, gz),
      new THREE.Vector3(xEnd - 0.08, yTop + 0.13, gz + side * 0.065),
    ]);
    const guideTube = new THREE.Mesh(
      track(new THREE.TubeGeometry(guidePath, 16, 0.022, 8, false)),
      mats.safetyYellow
    );
    segGrp.add(guideTube);
  }

  // 5. Cobalt-Blue Vertical Slotted H-Stand Uprights + Black Caps + Diagonal Braces + Bolted Baseplates
  if (withLegs) {
    const postCount = Math.max(2, Math.round(length / 2.2) + 1);
    const uprightExtend = withUprightGuides ? 0.42 : 0.0;
    const postHeight = yTop + uprightExtend;
    const postGeo = track(new RoundedBoxGeometry(0.11, postHeight, 0.11, 2, 0.012));
    const capGeo = track(new RoundedBoxGeometry(0.125, 0.04, 0.125, 2, 0.008));
    const basePlateGeo = track(new RoundedBoxGeometry(0.26, 0.028, 0.26, 2, 0.006));
    const boltGeo = track(new THREE.CylinderGeometry(0.015, 0.015, 0.024, 6));
    const crossBraceGeo = track(new RoundedBoxGeometry(0.065, 0.075, width, 2, 0.01));

    for (let i = 0; i < postCount; i++) {
      const lx = xStart + 0.32 + (i / (postCount - 1)) * (length - 0.64);
      for (const side of [-1, 1]) {
        const lz = zCenter + side * (width / 2 + 0.055);
        const post = new THREE.Mesh(postGeo, mats.blueSlottedPost);
        post.position.set(lx, postHeight / 2, lz);
        post.castShadow = true;
        segGrp.add(post);

        // Molded black plastic top end cap (exact sm_conveyor_belt_a08 detail)
        const cap = new THREE.Mesh(capGeo, mats.blackPlastic);
        cap.position.set(lx, postHeight + 0.015, lz);
        segGrp.add(cap);

        // Bolted anchor baseplate with 4 hex anchor bolts
        const plate = new THREE.Mesh(basePlateGeo, mats.blueSlottedPost);
        plate.position.set(lx, 0.014, lz);
        plate.receiveShadow = true;
        segGrp.add(plate);

        for (const bx of [-0.085, 0.085]) {
          for (const bz of [-0.085, 0.085]) {
            const bolt = new THREE.Mesh(boltGeo, mats.brushedSteel);
            bolt.position.set(lx + bx, 0.032, lz + bz);
            segGrp.add(bolt);
          }
        }
      }

      // Cross-tie beam between legs
      const cross = new THREE.Mesh(crossBraceGeo, mats.blueSlottedPost);
      cross.position.set(lx, Math.max(0.32, yTop * 0.28), zCenter);
      segGrp.add(cross);

      // Diagonal gusset brace between adjacent posts
      if (i < postCount - 1) {
        const nextLx = xStart + 0.32 + ((i + 1) / (postCount - 1)) * (length - 0.64);
        const dx = nextLx - lx;
        const dy = yTop * 0.56;
        const diagLen = Math.hypot(dx, dy);
        const diagGeo = track(new RoundedBoxGeometry(diagLen, 0.06, 0.045, 2, 0.008));
        const diag = new THREE.Mesh(diagGeo, mats.blueSlottedPost);
        diag.position.set((lx + nextLx) / 2, yTop * 0.45, zCenter + width / 2 + 0.055);
        diag.rotation.z = Math.atan2(dy, dx) * (i % 2 === 0 ? 1 : -1);
        segGrp.add(diag);
      }
    }
  }

  // 6. Underslung Black Control Box + Multi-Colored Harnesses + Twin Galvanized Conduit Pipes
  if (withElectrical && length >= 2.2) {
    const boxX = xStart + 0.95;
    const boxY = yTop - 0.46;
    const boxZ = zCenter + width / 2 - 0.14;

    const ctrlBox = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.56, 0.34, 0.24, 3, 0.028)),
      mats.blackPlastic
    );
    ctrlBox.position.set(boxX, boxY, boxZ);
    segGrp.add(ctrlBox);

    // Silver DIN/data label & side gland block
    const label = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.16, 0.08)),
      mats.brushedSteel
    );
    label.position.set(boxX - 0.14, boxY + 0.08, boxZ + 0.122);
    segGrp.add(label);

    // Multi-colored M12 flying wire loops (yellow, blue, black)
    const wireSpecs: Array<{ pts: THREE.Vector3[]; mat: THREE.MeshStandardMaterial }> = [
      {
        pts: [
          new THREE.Vector3(boxX + 0.26, boxY + 0.04, boxZ + 0.05),
          new THREE.Vector3(boxX + 0.42, boxY - 0.12, boxZ + 0.14),
          new THREE.Vector3(boxX + 0.56, yTop - 0.18, zCenter + width / 2 - 0.04),
        ],
        mat: mats.wireYellow,
      },
      {
        pts: [
          new THREE.Vector3(boxX + 0.26, boxY - 0.02, boxZ + 0.02),
          new THREE.Vector3(boxX + 0.38, boxY - 0.18, boxZ + 0.1),
          new THREE.Vector3(boxX + 0.48, yTop - 0.2, zCenter + width / 2 - 0.02),
        ],
        mat: mats.wireBlue,
      },
      {
        pts: [
          new THREE.Vector3(boxX - 0.24, boxY - 0.08, boxZ + 0.08),
          new THREE.Vector3(boxX - 0.35, boxY - 0.25, boxZ + 0.16),
          new THREE.Vector3(boxX - 0.05, boxY - 0.28, boxZ + 0.05),
          new THREE.Vector3(boxX + 0.12, boxY - 0.16, boxZ),
        ],
        mat: mats.wireBlack,
      },
    ];
    for (const ws of wireSpecs) {
      const curve = new THREE.CatmullRomCurve3(ws.pts);
      const wireMesh = new THREE.Mesh(
        track(new THREE.TubeGeometry(curve, 16, 0.011, 6, false)),
        ws.mat
      );
      segGrp.add(wireMesh);
    }

    // Twin Galvanized Conduit Pipes running beneath the conveyor deck into junction boxes
    const pipeY = yTop - 0.42;
    for (const pzOff of [-0.14, 0.08]) {
      const conduitPath = new THREE.CatmullRomCurve3([
        new THREE.Vector3(boxX + 0.26, boxY - 0.12, boxZ),
        new THREE.Vector3(midX - length * 0.12, pipeY, zCenter + pzOff),
        new THREE.Vector3(xEnd - 0.48, pipeY, zCenter + pzOff),
      ]);
      const pipeMesh = new THREE.Mesh(
        track(new THREE.TubeGeometry(conduitPath, 22, 0.024, 10, false)),
        mats.galvanizedPipe
      );
      segGrp.add(pipeMesh);
    }

    // Die-cast Junction Condulet Box under deck + Right-end Motor/Switch Box
    const condulet = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.18, 0.11, 0.18, 2, 0.015)),
      mats.galvanizedPipe
    );
    condulet.position.set(midX - length * 0.08, pipeY, zCenter - 0.03);

    const endSwitchBox = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.28, 0.18, 0.18, 3, 0.02)),
      mats.darkMetal
    );
    endSwitchBox.position.set(xEnd - 0.58, yTop - 0.34, zCenter + width / 2 - 0.18);
    segGrp.add(condulet, endSwitchBox);

    // Turned mounting collar foot at conveyor base
    const centerAnchor = new THREE.Mesh(
      track(createTurnedPedestalGeometry(0.08, 0.04, 0.06)),
      mats.galvanizedPipe
    );
    centerAnchor.position.set(midX, 0, zCenter);
    segGrp.add(centerAnchor);
  }

  batchStaticGroup(segGrp, track);
  target.add(segGrp);
}
