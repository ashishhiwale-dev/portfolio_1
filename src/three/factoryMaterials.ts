import * as THREE from 'three';

export interface IndustrialHallMaterials {
  floorMat: THREE.MeshStandardMaterial;
  concreteDadoMat: THREE.MeshStandardMaterial;
  claddingWallMat: THREE.MeshStandardMaterial;
  roofDeckMat: THREE.MeshStandardMaterial;
  trussSteelMat: THREE.MeshStandardMaterial;
  galvTrayMat: THREE.MeshStandardMaterial;
  hvacDuctMat: THREE.MeshStandardMaterial;
  sprinklerRedMat: THREE.MeshStandardMaterial;
  airPipeBlueMat: THREE.MeshStandardMaterial;
  clerestoryGlassMat: THREE.MeshStandardMaterial;
  dockDoorMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  hazardChevronMat: THREE.MeshStandardMaterial;
  woodPalletMat: THREE.MeshStandardMaterial;
  stillageBlueMat: THREE.MeshStandardMaterial;
  walkwayGreenMat: THREE.MeshStandardMaterial;
  wireMeshMat: THREE.MeshStandardMaterial;
  forkliftOrangeMat: THREE.MeshPhysicalMaterial;
  toolRedMat: THREE.MeshPhysicalMaterial;
}

function deterministicRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Smooth tileable 2D value noise for organic concrete/paint patina
function createTileableFbm(gridSize: number, octaves: number, seed: number): Float32Array {
  const rand = deterministicRand(seed);
  const out = new Float32Array(gridSize * gridSize);

  for (let oct = 0; oct < octaves; oct++) {
    const freq = 4 << oct;
    const amp = 0.5 / Math.pow(2, oct);
    const coarse = new Float32Array(freq * freq);
    for (let i = 0; i < coarse.length; i++) coarse[i] = rand();

    for (let y = 0; y < gridSize; y++) {
      const fy = (y / gridSize) * freq;
      const y0 = Math.floor(fy) % freq;
      const y1 = (y0 + 1) % freq;
      const ty = fy - Math.floor(fy);
      const sy = ty * ty * (3 - 2 * ty);

      for (let x = 0; x < gridSize; x++) {
        const fx = (x / gridSize) * freq;
        const x0 = Math.floor(fx) % freq;
        const x1 = (x0 + 1) % freq;
        const tx = fx - Math.floor(fx);
        const sx = tx * tx * (3 - 2 * tx);

        const c00 = coarse[y0 * freq + x0];
        const c10 = coarse[y0 * freq + x1];
        const c01 = coarse[y1 * freq + x0];
        const c11 = coarse[y1 * freq + x1];

        const ix0 = c00 + (c10 - c00) * sx;
        const ix1 = c01 + (c11 - c01) * sx;
        out[y * gridSize + x] += (ix0 + (ix1 - ix0) * sy) * amp;
      }
    }
  }
  return out;
}

function heightMapToNormalCanvas(
  heightData: Float32Array,
  size: number,
  strength: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heightData[y * size + xp] - heightData[y * size + xm]) * strength;
      const dy = (heightData[yp * size + x] - heightData[ym * size + x]) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function createEpoxyConcreteFloorMaps(
  maxAnisotropy: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const rand = deterministicRand(90210);
  const fbm = createTileableFbm(size, 5, 31415);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  // Realistic daylight-lit industrial power-troweled concrete / matte-satin epoxy slab
  for (let i = 0; i < size * size; i++) {
    const n = fbm[i]; // ~0..1
    const fine = (rand() - 0.5) * 0.08;
    const base = 78 + (n - 0.5) * 32 + fine * 38;
    const r = Math.max(40, Math.min(130, Math.round(base)));
    const g = Math.max(44, Math.min(135, Math.round(base + 3)));
    const b = Math.max(48, Math.min(142, Math.round(base + 7)));

    const p = i * 4;
    aImg.data[p] = r;
    aImg.data[p + 1] = g;
    aImg.data[p + 2] = b;
    aImg.data[p + 3] = 255;

    // Satin-polished concrete roughness variation (0.28..0.68)
    const roughByte = Math.max(68, Math.min(188, Math.round(115 + (0.5 - n) * 90 + fine * 55)));
    rImg.data[p] = roughByte;
    rImg.data[p + 1] = roughByte;
    rImg.data[p + 2] = roughByte;
    rImg.data[p + 3] = 255;

    height[i] = n * 0.55 + fine * 0.35;
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Realistic forklift/pallet-jack tire wear tracks & subtle slab patina
  for (let i = 0; i < 45; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 90 + rand() * 260;
    aCtx.strokeStyle = 'rgba(28, 32, 38, 0.16)';
    aCtx.lineWidth = 2 + rand() * 3.5;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x + len, y + (rand() - 0.5) * 16);
    aCtx.stroke();

    // Burnished tire lanes slightly glossier
    rCtx.strokeStyle = 'rgba(72, 72, 72, 0.28)';
    rCtx.lineWidth = 7;
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + len, y + (rand() - 0.5) * 16);
    rCtx.stroke();
  }

  // Saw-cut concrete expansion joints every 256px with polyurethane caulk & slight edge chamfer
  for (let i = 0; i <= size; i += 256) {
    aCtx.fillStyle = 'rgba(24, 27, 32, 0.85)';
    aCtx.fillRect(i - 2, 0, 4, size);
    aCtx.fillRect(0, i - 2, size, 4);

    aCtx.fillStyle = 'rgba(170, 180, 192, 0.14)';
    aCtx.fillRect(i + 2, 0, 2, size);
    aCtx.fillRect(0, i + 2, size, 2);

    rCtx.fillStyle = '#c8c8c8';
    rCtx.fillRect(i - 2, 0, 4, size);
    rCtx.fillRect(0, i - 2, size, 4);

    for (let k = 0; k < size; k++) {
      const ix = Math.min(size - 1, i);
      height[k * size + ix] -= 1.05;
      height[ix * size + k] -= 1.05;
      if (ix > 0) {
        height[k * size + ix - 1] -= 0.5;
        height[(ix - 1) * size + k] -= 0.5;
      }
    }
  }

  const normalCanvas = heightMapToNormalCanvas(height, size, 1.45);

  const map = track(new THREE.CanvasTexture(albedoCanvas));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 7);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = track(new THREE.CanvasTexture(roughCanvas));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(7, 7);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  const normalMap = track(new THREE.CanvasTexture(normalCanvas));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(7, 7);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap, normalMap };
}

function createCorrugatedCladdingMaps(
  maxAnisotropy: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const fbm = createTileableFbm(size, 4, 5177);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const height = new Float32Array(size * size);

  // Realistic RAL 9006 / 9002 light industrial coated aluminum siding
  const ribPeriod = 16;
  for (let x = 0; x < size; x++) {
    const phase = (x % ribPeriod) / ribPeriod;
    let profile = 0;
    if (phase < 0.2) profile = phase / 0.2;
    else if (phase < 0.5) profile = 1.0;
    else if (phase < 0.7) profile = 1.0 - (phase - 0.5) / 0.2;
    else profile = 0.0;

    const baseVal = 112 + Math.round(profile * 26);
    aCtx.fillStyle = `rgb(${baseVal}, ${baseVal + 4}, ${baseVal + 10})`;
    aCtx.fillRect(x, 0, 1, size);

    const rVal = 108 + Math.round((1 - profile) * 32);
    rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
    rCtx.fillRect(x, 0, 1, size);

    for (let y = 0; y < size; y++) {
      height[y * size + x] = profile * 1.45 + (fbm[y * size + x] - 0.5) * 0.14;
    }
  }

  // Horizontal structural cladding panel seams & self-tapping fastener screws
  for (let y = 0; y < size; y += 128) {
    aCtx.fillStyle = 'rgba(32, 38, 46, 0.55)';
    aCtx.fillRect(0, y, size, 3);
    for (let x = 8; x < size; x += 32) {
      aCtx.fillStyle = '#5a6370';
      aCtx.fillRect(x, y + 6, 3, 3);
    }
    for (let x = 0; x < size; x++) {
      height[y * size + x] -= 0.75;
    }
  }

  const normalCanvas = heightMapToNormalCanvas(height, size, 2.2);

  const map = track(new THREE.CanvasTexture(albedoCanvas));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(12, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const normalMap = track(new THREE.CanvasTexture(normalCanvas));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(12, 3);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = maxAnisotropy;

  const roughnessMap = track(new THREE.CanvasTexture(roughCanvas));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(12, 3);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, normalMap, roughnessMap };
}

function createArchitecturalConcreteMaps(
  maxAnisotropy: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const size = 512;
  const fbm = createTileableFbm(size, 4, 2048);
  const rand = deterministicRand(1945);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  // Realistic poured concrete plinth/dado (#747c85 top -> #555c64 base scuff)
  for (let y = 0; y < size; y++) {
    const vFactor = y / size;
    const baseL = 114 - vFactor * 28;
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const n = fbm[idx];
      const v = Math.round(baseL + (n - 0.5) * 26 + (rand() - 0.5) * 8);
      const p = idx * 4;
      img.data[p] = v;
      img.data[p + 1] = v + 2;
      img.data[p + 2] = v + 5;
      img.data[p + 3] = 255;
      height[idx] = n * 0.7;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Precast vertical seams & tie-rod cone holes
  for (let x = 0; x < size; x += 256) {
    ctx.fillStyle = 'rgba(28, 32, 38, 0.55)';
    ctx.fillRect(x, 0, 3, size);
    for (const ty of [90, 250, 410]) {
      ctx.fillStyle = 'rgba(30, 34, 40, 0.72)';
      ctx.beginPath();
      ctx.arc(x + 48, ty, 5, 0, Math.PI * 2);
      ctx.arc(x + 208, ty, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const normalCanvas = heightMapToNormalCanvas(height, size, 1.5);

  const map = track(new THREE.CanvasTexture(canvas));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(10, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const normalMap = track(new THREE.CanvasTexture(normalCanvas));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;
  normalMap.repeat.set(10, 1);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = maxAnisotropy;

  return { map, normalMap };
}

function createContactShadowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(10, 12, 16, 0.52)');
  grad.addColorStop(0.55, 'rgba(12, 14, 18, 0.22)');
  grad.addColorStop(1, 'rgba(12, 14, 18, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDockDoorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#535d6b';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = '#606b7a';
    ctx.fillRect(4, y + 3, 504, 58);
    ctx.fillStyle = '#252b34';
    ctx.fillRect(0, y, 512, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(4, y + 4, 504, 2);
  }

  ctx.fillStyle = '#d49b1a';
  ctx.fillRect(4, 451, 504, 58);
  ctx.fillStyle = '#181c22';
  for (let x = -60; x < 580; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 451);
    ctx.lineTo(x + 22, 451);
    ctx.lineTo(x - 10, 509);
    ctx.lineTo(x - 32, 509);
    ctx.closePath();
    ctx.fill();
  }

  for (const wx of [64, 206, 348]) {
    ctx.fillStyle = '#181d25';
    ctx.fillRect(wx - 4, 204, 108, 44);
    ctx.fillStyle = '#8aa4bf';
    ctx.fillRect(wx, 208, 100, 36);
    ctx.fillStyle = 'rgba(235, 245, 255, 0.42)';
    ctx.fillRect(wx + 4, 211, 92, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWeldedWireMeshTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = '#1e242d';
  for (let x = 0; x < size; x += 16) {
    ctx.fillRect(x, 0, 3, size);
  }
  for (let y = 0; y < size; y += 32) {
    ctx.fillRect(0, y, size, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGreenWalkwayTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const rand = deterministicRand(7331);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2f5e41';
  ctx.fillRect(0, 0, size, size);

  // Subtle boot/shoe wear down center + epoxy micro-speckle
  for (let i = 0; i < 4000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = 'rgba(220, 226, 232, 0.85)';
  ctx.fillRect(0, 0, size, 12);
  ctx.fillRect(0, size - 12, size, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(10, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createIndustrialHallMaterials(
  maxAnisotropy: number,
  hazardMat: THREE.MeshStandardMaterial,
  track: <T extends { dispose: () => void }>(item: T) => T
): IndustrialHallMaterials {
  const floorMaps = createEpoxyConcreteFloorMaps(maxAnisotropy, track);
  const claddingMaps = createCorrugatedCladdingMaps(maxAnisotropy, track);
  const concreteMaps = createArchitecturalConcreteMaps(maxAnisotropy, track);
  const contactTex = track(createContactShadowTexture(maxAnisotropy));
  const dockTex = track(createDockDoorTexture(maxAnisotropy));
  const wireMeshTex = track(createWeldedWireMeshTexture(maxAnisotropy));
  const walkwayTex = track(createGreenWalkwayTexture(maxAnisotropy));

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorMaps.map,
      roughnessMap: floorMaps.roughnessMap,
      normalMap: floorMaps.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.84,
      metalness: 0.04,
      envMapIntensity: 0.34,
    })
  );

  const concreteDadoMat = track(
    new THREE.MeshStandardMaterial({
      map: concreteMaps.map,
      normalMap: concreteMaps.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.88,
      metalness: 0.03,
      envMapIntensity: 0.45,
    })
  );

  const claddingWallMat = track(
    new THREE.MeshStandardMaterial({
      map: claddingMaps.map,
      normalMap: claddingMaps.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: claddingMaps.roughnessMap,
      roughness: 0.68,
      metalness: 0.28,
      envMapIntensity: 0.52,
    })
  );

  const roofDeckMat = track(
    new THREE.MeshStandardMaterial({
      map: claddingMaps.map,
      normalMap: claddingMaps.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      color: 0x7b8490,
      roughness: 0.76,
      metalness: 0.26,
      envMapIntensity: 0.48,
    })
  );

  const trussSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x313945,
      roughness: 0.56,
      metalness: 0.54,
      envMapIntensity: 0.55,
    })
  );

  const galvTrayMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa6b0bd,
      roughness: 0.44,
      metalness: 0.72,
      envMapIntensity: 0.55,
    })
  );

  const hvacDuctMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9aa4b2,
      roughness: 0.42,
      metalness: 0.7,
      envMapIntensity: 0.55,
    })
  );

  const sprinklerRedMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xb02424,
      roughness: 0.36,
      metalness: 0.25,
      clearcoat: 0.25,
    })
  );

  const airPipeBlueMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x2462b0,
      roughness: 0.38,
      metalness: 0.32,
      clearcoat: 0.22,
    })
  );

  const clerestoryGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      emissive: 0x93c5fd,
      emissiveIntensity: 0.48,
      roughness: 0.32,
      metalness: 0.06,
    })
  );

  const dockDoorMat = track(
    new THREE.MeshStandardMaterial({
      map: dockTex,
      roughness: 0.44,
      metalness: 0.45,
    })
  );

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const woodPalletMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9c7b53,
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  const stillageBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2b4b75,
      roughness: 0.56,
      metalness: 0.48,
    })
  );

  const walkwayGreenMat = track(
    new THREE.MeshStandardMaterial({
      map: walkwayTex,
      roughness: 0.58,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const wireMeshMat = track(
    new THREE.MeshStandardMaterial({
      map: wireMeshTex,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.5,
      metalness: 0.65,
    })
  );

  const forkliftOrangeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xc94418,
      roughness: 0.38,
      metalness: 0.24,
      clearcoat: 0.18,
      envMapIntensity: 0.55,
    })
  );

  const toolRedMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xa61e22,
      roughness: 0.36,
      metalness: 0.3,
      clearcoat: 0.2,
      envMapIntensity: 0.55,
    })
  );

  return {
    floorMat,
    concreteDadoMat,
    claddingWallMat,
    roofDeckMat,
    trussSteelMat,
    galvTrayMat,
    hvacDuctMat,
    sprinklerRedMat,
    airPipeBlueMat,
    clerestoryGlassMat,
    dockDoorMat,
    contactShadowMat,
    hazardChevronMat: hazardMat,
    woodPalletMat,
    stillageBlueMat,
    walkwayGreenMat,
    wireMeshMat,
    forkliftOrangeMat,
    toolRedMat,
  };
}
