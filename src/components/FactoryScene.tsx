import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CAMERA_PRESETS } from '../data/factoryMachines';
import {
  AllEquipmentSfcSnapshot,
  EquipmentSfcId,
  evaluateAllEquipmentSfcs,
} from '../simulation/serpentineSfc';
import {
  findWalkProximity,
  resolveWalkCollision,
  WALK_WAYPOINTS,
  WalkHudSnapshot,
} from '../simulation/walkModeConfig';
import { createAsrsController, stepAsrsController } from '../three/asrsController';
import {
  createIndustrialHallEnvScene,
  updateAndonBoardTexture,
  updateHallDynamicActors,
} from '../three/factoryEnvironment';
import {
  buildIndustrialFactory,
  FactoryRigHandles,
} from '../three/proceduralAssets';
import { updatePlantEnvironmentDetails } from '../three/plantDetails';
import {
  SERPENTINE_CAR_COUNT,
  updateSerpentinePlant,
} from '../three/serpentinePlant';
import {
  buildWalkInteractiveProps,
  updateWalkInteractiveProps,
} from '../three/walkInteractiveProps';
import { updateWarehouseSystems } from '../three/warehouseSystems';
import { CameraPreset } from '../types/industrial';

interface FactorySceneProps {
  activePreset: CameraPreset | null;
  explorerMode: boolean;
  walkMode: boolean;
  walkFlashlight?: boolean;
  walkCrouch?: boolean;
  walkTeleport?: { index: number; seq: number } | null;
  activeFaultStationIds?: string[];
  hmiOpen?: boolean;
  followCar: boolean;
  tourMode?: boolean;
  tourPaused?: boolean;
  activeRingKey?: string;
  nightShift: boolean;
  showHotspots: boolean;
  showNetworkOverlay: boolean;
  lineFault: boolean;
  onSelectPreset: (preset: CameraPreset) => void;
  onTourUserInterrupt?: () => void;
  onSelectEquipSfc?: (equipId: EquipmentSfcId) => void;
  onSfcTelemetry?: (snapshot: AllEquipmentSfcSnapshot) => void;
  onWalkHudUpdate?: (snapshot: WalkHudSnapshot) => void;
  onWalkSafetyTrip?: (curtainLabel: string) => void;
  onWebGLUnsupported: () => void;
  onSceneReady: () => void;
  reducedMotion: boolean;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _prevCamPos = new THREE.Vector3();
const _prevTargetPos = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _walkFwd = new THREE.Vector3();
const _walkRight = new THREE.Vector3();
const _followOffset = new THREE.Vector3();
const _followCamPos = new THREE.Vector3();
const _followLookPos = new THREE.Vector3();
const _tourOffset = new THREE.Vector3();
const _dayBgColor = new THREE.Color(0x232933);
const _nightBgColor = new THREE.Color(0x0b1018);
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

const RADAR_W = 184;
const RADAR_H = 148;
const RADAR_X_MIN = -22.5;
const RADAR_X_SPAN = 45.0;
const RADAR_Z_MIN = -17.5;
const RADAR_Z_SPAN = 39.0;

function getWalkEyeHeight(wx: number, wz: number): number {
  if (wx >= -20.1 && wx <= -16.7 && wz >= -13.2 && wz <= -7.8) {
    return 4.9;
  }
  if (wx >= -19.15 && wx <= -17.65 && wz >= -7.8 && wz <= -5.5) {
    const t = THREE.MathUtils.clamp((-5.5 - wz) / 2.3, 0, 1);
    return 1.72 + t * (4.9 - 1.72);
  }
  return 1.72;
}

function setRadarMarkerPos(
  el: HTMLElement | null,
  wx: number,
  wz: number,
  rotDeg?: number
): void {
  if (!el) return;
  const px = THREE.MathUtils.clamp((wx - RADAR_X_MIN) / RADAR_X_SPAN, 0.02, 0.98) * RADAR_W;
  const py = THREE.MathUtils.clamp((wz - RADAR_Z_MIN) / RADAR_Z_SPAN, 0.02, 0.98) * RADAR_H;
  el.style.transform =
    rotDeg === undefined
      ? `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) translate(-50%,-50%)`
      : `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) translate(-50%,-50%) rotate(${rotDeg.toFixed(0)}deg)`;
}

const HOTSPOT_PRESETS = CAMERA_PRESETS.filter(
  (p): p is CameraPreset & { hotspot3D: [number, number, number] } =>
    Array.isArray(p.hotspot3D)
);

const AO_RESOLUTION_SCALE = 0.65;

export default function FactoryScene({
  activePreset,
  explorerMode,
  walkMode,
  walkFlashlight = false,
  walkCrouch = false,
  walkTeleport = null,
  activeFaultStationIds = [],
  hmiOpen = false,
  followCar,
  tourMode = false,
  tourPaused = false,
  activeRingKey = '',
  nightShift,
  showHotspots,
  showNetworkOverlay,
  lineFault,
  onSelectPreset,
  onTourUserInterrupt,
  onSelectEquipSfc,
  onSfcTelemetry,
  onWalkHudUpdate,
  onWalkSafetyTrip,
  onWebGLUnsupported,
  onSceneReady,
  reducedMotion,
}: FactorySceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hoverBadgeRef = useRef<HTMLDivElement | null>(null);
  const hotspotElsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const radarCarRefs = useRef<Array<HTMLDivElement | null>>([]);
  const radarAsrsRef = useRef<HTMLDivElement | null>(null);
  const radarAmrRef = useRef<HTMLDivElement | null>(null);
  const radarForkliftRef = useRef<HTMLDivElement | null>(null);
  const radarTuggerRef = useRef<HTMLDivElement | null>(null);
  const radarCamRef = useRef<HTMLDivElement | null>(null);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const walkPoseRef = useRef({ yaw: -Math.PI / 2, pitch: -0.04 });
  const keysRef = useRef<Record<string, boolean>>({});

  const onUnsupportedRef = useRef(onWebGLUnsupported);
  const onReadyRef = useRef(onSceneReady);
  const onSelectPresetRef = useRef(onSelectPreset);
  const onTourUserInterruptRef = useRef(onTourUserInterrupt);
  const onSelectEquipSfcRef = useRef(onSelectEquipSfc);
  const onSfcTelemetryRef = useRef(onSfcTelemetry);
  const onWalkHudUpdateRef = useRef(onWalkHudUpdate);
  const onWalkSafetyTripRef = useRef(onWalkSafetyTrip);
  const explorerModeRef = useRef(explorerMode);
  const walkModeRef = useRef(walkMode);
  const walkFlashlightRef = useRef(walkFlashlight);
  const walkCrouchRef = useRef(walkCrouch);
  const activeFaultStationIdsRef = useRef(activeFaultStationIds);
  const hmiOpenRef = useRef(hmiOpen);
  const followCarRef = useRef(followCar);
  const tourModeRef = useRef(tourMode);
  const tourPausedRef = useRef(tourPaused);
  const activeRingKeyRef = useRef(activeRingKey);
  const nightShiftRef = useRef(nightShift);
  const showHotspotsRef = useRef(showHotspots);
  const showNetworkOverlayRef = useRef(showNetworkOverlay);
  const lineFaultRef = useRef(lineFault);
  const activePresetIdRef = useRef(activePreset?.id ?? '');
  const reducedMotionRef = useRef(reducedMotion);
  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(15.8, 9.6, 18.6),
    target: new THREE.Vector3(-0.8, 1.35, 1.8),
  });

  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    onUnsupportedRef.current = onWebGLUnsupported;
    onReadyRef.current = onSceneReady;
    onSelectPresetRef.current = onSelectPreset;
    onTourUserInterruptRef.current = onTourUserInterrupt;
    onSelectEquipSfcRef.current = onSelectEquipSfc;
    onSfcTelemetryRef.current = onSfcTelemetry;
    onWalkHudUpdateRef.current = onWalkHudUpdate;
    onWalkSafetyTripRef.current = onWalkSafetyTrip;
    explorerModeRef.current = explorerMode;
    walkModeRef.current = walkMode;
    walkFlashlightRef.current = walkFlashlight;
    walkCrouchRef.current = walkCrouch;
    activeFaultStationIdsRef.current = activeFaultStationIds;
    hmiOpenRef.current = hmiOpen;
    followCarRef.current = followCar;
    tourModeRef.current = tourMode;
    tourPausedRef.current = tourPaused;
    activeRingKeyRef.current = activeRingKey;
    nightShiftRef.current = nightShift;
    showHotspotsRef.current = showHotspots;
    showNetworkOverlayRef.current = showNetworkOverlay;
    lineFaultRef.current = lineFault;
    activePresetIdRef.current = activePreset?.id ?? '';
    reducedMotionRef.current = reducedMotion;
  }, [
    onWebGLUnsupported,
    onSceneReady,
    onSelectPreset,
    onTourUserInterrupt,
    onSelectEquipSfc,
    onSfcTelemetry,
    onWalkHudUpdate,
    onWalkSafetyTrip,
    explorerMode,
    walkMode,
    walkFlashlight,
    walkCrouch,
    activeFaultStationIds,
    hmiOpen,
    followCar,
    tourMode,
    tourPaused,
    activeRingKey,
    nightShift,
    showHotspots,
    showNetworkOverlay,
    lineFault,
    activePreset,
    reducedMotion,
  ]);

  // Toggle First-Person "Walk the Plant" Mode & keyboard listeners cleanly
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    keysRef.current = {};

    if (!cam || !ctrl) return;

    if (walkMode) {
      cameraGoalRef.current.active = false;
      ctrl.enabled = false;
      cam.position.set(-9.5, 1.72, 0.2);
      walkPoseRef.current = { yaw: -Math.PI / 2, pitch: -0.04 };
      cam.rotation.order = 'YXZ';
      cam.rotation.set(walkPoseRef.current.pitch, walkPoseRef.current.yaw, 0);
    } else {
      try {
        if (document.pointerLockElement) {
          document.exitPointerLock?.();
        }
      } catch {
        // Ignore pointer lock exit errors in sandboxed iframes
      }
      cam.getWorldDirection(_walkFwd);
      ctrl.target.set(
        THREE.MathUtils.clamp(cam.position.x + _walkFwd.x * 5.0, -20, 20),
        THREE.MathUtils.clamp(cam.position.y + _walkFwd.y * 5.0, 0.5, 6),
        THREE.MathUtils.clamp(cam.position.z + _walkFwd.z * 5.0, -14, 20)
      );
      cam.rotation.order = 'XYZ';
      ctrl.enabled = true;
      ctrl.update();
    }

    if (!walkMode) return;

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [walkMode]);

  useEffect(() => {
    if (!walkTeleport || !walkModeRef.current || !cameraRef.current) return;
    const wp = WALK_WAYPOINTS[walkTeleport.index];
    if (!wp) return;
    cameraRef.current.position.set(wp.pos[0], wp.pos[1], wp.pos[2]);
    walkPoseRef.current.yaw = wp.yaw;
    walkPoseRef.current.pitch = wp.pitch;
  }, [walkTeleport]);

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (ctrl) {
      ctrl.enableZoom = explorerMode;
    }
  }, [explorerMode]);

  useEffect(() => {
    if (followCar) {
      cameraGoalRef.current.active = false;
    }
  }, [followCar]);

  useEffect(() => {
    if (!activePreset) return;
    cameraGoalRef.current.pos.set(...activePreset.position);
    cameraGoalRef.current.target.set(...activePreset.target);
    cameraGoalRef.current.active = true;
  }, [activePreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!probeGl) {
      onUnsupportedRef.current();
      return;
    }
    const debugExt = probeGl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      probeGl.getParameter(debugExt ? debugExt.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER)
    );
    probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      onUnsupportedRef.current();
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x232933);
    scene.fog = new THREE.FogExp2(0x232933, 0.0075);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const hallEnvScene = createIndustrialHallEnvScene();
    const envTarget = pmremGenerator.fromScene(hallEnvScene, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.52;
    hallEnvScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 140);
    camera.position.set(15.8, 9.6, 18.6);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.enableZoom = explorerModeRef.current;
    controls.panSpeed = 0.85;
    controls.target.set(-0.8, 1.35, 1.8);
    controls.minDistance = 2.2;
    controls.maxDistance = 28.5;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;

    let isOrbitDragging = false;
    const handleOrbitStart = () => {
      cameraGoalRef.current.active = false;
      isOrbitDragging = true;
      if (tourModeRef.current && !tourPausedRef.current) {
        onTourUserInterruptRef.current?.();
      }
    };
    const handleOrbitEnd = () => {
      isOrbitDragging = false;
    };
    controls.addEventListener('start', handleOrbitStart);
    controls.addEventListener('end', handleOrbitEnd);

    // Calibrated Daylight-Balanced European Industrial Hall Lighting
    // (Overhead area sheen now baked into HDR PMREM luminaire panels for zero shader cost)
    const hemiLight = new THREE.HemisphereLight(0xdceaff, 0x3b424c, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6ea, 2.15);
    keyLight.position.set(13, 18, 11);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(isSoftwareGl ? 512 : 1536, isSoftwareGl ? 512 : 1536);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 52;
    const d = 22;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.radius = 2.0;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.024;
    scene.add(keyLight);

    const skylightRim = new THREE.DirectionalLight(0xc8def8, 0.58);
    skylightRim.position.set(-16, 9, -12);
    scene.add(skylightRim);

    const fillLight = new THREE.DirectionalLight(0xd4dce6, 0.54);
    fillLight.position.set(-11, 7, 13);
    scene.add(fillLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rig: FactoryRigHandles = buildIndustrialFactory(maxAniso);
    rig.highlightRings.forEach((ring) => {
      ring.visible = false;
    });
    scene.add(rig.root);

    const walkProps = buildWalkInteractiveProps(scene);

    // Steady green status on the cell stack light (Running simulation)
    rig.stackLightGreen.emissiveIntensity = 0.95;
    rig.stackLightAmber.emissiveIntensity = 0.1;
    rig.stackLightRed.emissiveIntensity = 0.05;

    let composer: EffectComposer | null = null;
    let composerTarget: THREE.WebGLRenderTarget | null = null;
    let gtaoPass: GTAOPass | null = null;
    let bloomPass: UnrealBloomPass | null = null;

    if (!isSoftwareGl) {
      const dpr = renderer.getPixelRatio();
      composerTarget = new THREE.WebGLRenderTarget(
        Math.max(1, Math.floor(width * dpr)),
        Math.max(1, Math.floor(height * dpr)),
        { samples: 4, type: THREE.HalfFloatType }
      );
      composer = new EffectComposer(renderer, composerTarget);
      composer.setPixelRatio(dpr);
      composer.setSize(width, height);
      composer.addPass(new RenderPass(scene, camera));

      // Ground-Truth Ambient Occlusion (excludes transparent & alphaTest meshes so floor decals/mesh fences don't block AO)
      const nonAoMeshes: Array<{ mesh: THREE.Mesh; prevVisible: boolean }> = [];
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const mat = obj.material;
          const isOverlayOrCutout = Array.isArray(mat)
            ? mat.some((m) => m.transparent || m.alphaTest > 0)
            : Boolean(mat && (mat.transparent || mat.alphaTest > 0));
          if (isOverlayOrCutout) {
            nonAoMeshes.push({ mesh: obj, prevVisible: obj.visible });
          }
        }
      });

      const aoW = Math.max(1, Math.floor(width * dpr * AO_RESOLUTION_SCALE));
      const aoH = Math.max(1, Math.floor(height * dpr * AO_RESOLUTION_SCALE));
      gtaoPass = new GTAOPass(scene, camera, aoW, aoH);
      gtaoPass.output = GTAOPass.OUTPUT.Default;
      gtaoPass.blendIntensity = 0.62;
      gtaoPass.updateGtaoMaterial({
        samples: 8,
        radius: 0.42,
        distanceExponent: 1.4,
        thickness: 0.65,
        scale: 1.0,
      });
      gtaoPass.updatePdMaterial({
        samples: 8,
        rings: 2,
      });
      const origGtaoRender = gtaoPass.render.bind(gtaoPass);
      gtaoPass.render = (r, writeBuf, readBuf, deltaTime, maskActive) => {
        for (let i = 0; i < nonAoMeshes.length; i++) {
          const item = nonAoMeshes[i];
          item.prevVisible = item.mesh.visible;
          item.mesh.visible = false;
        }
        origGtaoRender(r, writeBuf, readBuf, deltaTime, maskActive);
        for (let i = 0; i < nonAoMeshes.length; i++) {
          const item = nonAoMeshes[i];
          item.mesh.visible = item.prevVisible;
        }
      };
      composer.addPass(gtaoPass);
      // Re-apply scaled AO buffer dimensions after composer.addPass resets pass size
      gtaoPass.setSize(aoW, aoH);

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.045,
        0.24,
        1.12
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      renderer.compile(scene, camera);
    }

    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let isPointerDown = false;
    let lastHoverCheck = 0;

    let hoveredRingKey = '';

    const resolvePresetFromHit = (
      obj: THREE.Object3D
    ): {
      preset: CameraPreset;
      equipSfcId?: EquipmentSfcId;
      hoverLabel?: string;
      ringKey?: string;
    } | undefined => {
      const data = obj.userData as {
        presetId?: string;
        machineId?: string;
        equipSfcId?: EquipmentSfcId;
        hoverLabel?: string;
      };
      if (data.presetId) {
        const preset = CAMERA_PRESETS.find((p) => p.id === data.presetId);
        if (preset) {
          return {
            preset,
            equipSfcId: data.equipSfcId,
            hoverLabel: data.hoverLabel ?? preset.subtitle ?? preset.label,
            ringKey: preset.id,
          };
        }
      }
      if (data.machineId === 'drv-vfd-01') {
        const preset = CAMERA_PRESETS.find((p) => p.id === 'biw-weld');
        if (preset) {
          return {
            preset,
            equipSfcId: 'conveyor',
            hoverLabel: 'DR-601 PROFINET VFD Cabinet',
            ringKey: 'drv-vfd-01',
          };
        }
      }
      if (data.machineId) {
        const preset = CAMERA_PRESETS.find((p) => p.machineId === data.machineId);
        if (preset) {
          return {
            preset,
            equipSfcId: data.machineId === 'asrs-sr-01' ? 'asrs' : data.equipSfcId,
            hoverLabel:
              data.machineId === 'asrs-sr-01'
                ? 'SR-701 High-Bay ASRS'
                : preset.subtitle ?? preset.label,
            ringKey: data.machineId,
          };
        }
      }
      return undefined;
    };

    const handlePointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (walkModeRef.current && isPointerDown) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        walkPoseRef.current.yaw -= dx * 0.0036;
        walkPoseRef.current.pitch = THREE.MathUtils.clamp(
          walkPoseRef.current.pitch - dy * 0.0036,
          -1.05,
          0.9
        );
        return;
      }
      if (isPointerDown || !explorerModeRef.current) return;
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(rig.hitProxies, false);
      const resolved = hits.length > 0 ? resolvePresetFromHit(hits[0].object) : undefined;
      hoveredRingKey = resolved?.ringKey ?? '';
      renderer.domElement.style.cursor = resolved ? 'pointer' : 'grab';
      const badge = hoverBadgeRef.current;
      if (badge) {
        if (resolved && !walkModeRef.current) {
          badge.textContent = `Inspect: ${resolved.hoverLabel}`;
          badge.style.opacity = '1';
        } else {
          badge.style.opacity = '0';
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      isPointerDown = false;
      renderer.domElement.style.cursor = 'grab';
      if (walkModeRef.current && moved <= 5 && !hmiOpenRef.current) {
        try {
          if (document.pointerLockElement !== renderer.domElement) {
            renderer.domElement.requestPointerLock?.();
          }
        } catch {
          // Pointer lock unsupported in sandbox; drag-to-look remains active
        }
        return;
      }
      if (!explorerModeRef.current || moved > 5) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(rig.hitProxies, false);
      if (hits.length > 0) {
        const resolved = resolvePresetFromHit(hits[0].object);
        if (resolved) {
          if (resolved.equipSfcId) {
            onSelectEquipSfcRef.current?.(resolved.equipSfcId);
          }
          if (!followCarRef.current) {
            onSelectPresetRef.current(resolved.preset);
          }
        }
      }
    };

    const handleLockedMouseMove = (e: MouseEvent) => {
      if (!walkModeRef.current || document.pointerLockElement !== renderer.domElement) return;
      walkPoseRef.current.yaw -= e.movementX * 0.0024;
      walkPoseRef.current.pitch = THREE.MathUtils.clamp(
        walkPoseRef.current.pitch - e.movementY * 0.0024,
        -1.05,
        0.9
      );
    };

    const handlePointerLeaveOrCancel = () => {
      isPointerDown = false;
      hoveredRingKey = '';
      renderer.domElement.style.cursor = 'grab';
      if (hoverBadgeRef.current) {
        hoverBadgeRef.current.style.opacity = '0';
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeaveOrCancel);
    renderer.domElement.addEventListener('pointercancel', handlePointerLeaveOrCancel);
    document.addEventListener('mousemove', handleLockedMouseMove);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      viewWidth = w;
      viewHeight = h;
      renderer.setSize(w, h);
      if (composer) {
        const dpr = renderer.getPixelRatio();
        composer.setSize(w, h);
        if (gtaoPass) {
          gtaoPass.setSize(
            Math.max(1, Math.floor(w * dpr * AO_RESOLUTION_SCALE)),
            Math.max(1, Math.floor(h * dpr * AO_RESOLUTION_SCALE))
          );
        }
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Self-contained high-precision simulation state synchronized directly to rAF
    const asrsCtrl = createAsrsController();
    let asrsNext = stepAsrsController(asrsCtrl, 0);
    let serpentineProgress = 0.04;
    let prevCar0Progress = serpentineProgress;
    let simClock = 0;
    let craneClock = 0;
    let amrClock = 0;
    let tuggerClock = 0;
    let forkliftClock = 0;
    let walkBobPhase = 0;
    let walkBobAmp = 0;
    let lastWalkHudEmitMs = 0;
    let lastWalkZoneId = '';
    let lastWalkStationId = '';
    let lastWalkEstopId = '';
    let lastWalkYield = '';
    let lastWalkPointerLock = false;
    let curtainTrippedId = '';
    let lineSpeedFactor = 1.0;
    let lastFaultRendered = false;
    let craneSwayAngleZ = 0;
    let craneSwayVelZ = 0;
    let craneSwayAngleX = 0;
    let craneSwayVelX = 0;
    let prevCraneBridgeX = rig.craneBridgeGroup.position.x;
    let prevCraneTrolleyZ = rig.craneTrolleyGroup.position.z;
    let lastAndonSec = -1;
    let lastSfcEmitMs = 0;
    let lastSfcStepIdx = -1;
    let lastSfcEquipId = '';
    let lastSfcUnitId = '';
    let wasFollowCar = false;
    let camIdleSec = 0.25;
    _prevCamPos.copy(camera.position);
    _prevTargetPos.copy(controls.target);
    let viewWidth = width;
    let viewHeight = height;

    let frameId = 0;
    let disposed = false;
    let isInView = true;
    let isDocVisible = !document.hidden;
    let loopScheduled = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || !isInView || !isDocVisible) {
          loopScheduled = false;
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const scheduleNext = () => {
      if (disposed || !isInView || !isDocVisible || loopScheduled) return;
      loopScheduled = true;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      loopScheduled = false;
      if (disposed || !isInView || !isDocVisible) return;

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const faultActive = lineFaultRef.current;
      const followRate = followCarRef.current ? 0.8 : 1.0;
      lineSpeedFactor = THREE.MathUtils.damp(
        lineSpeedFactor,
        faultActive ? 0 : followRate,
        6.5,
        dt
      );
      const lineDt = dt * lineSpeedFactor;

      // Advance unified serpentine assembly plant & ASRS crane (zero React churn)
      if (!reducedMotionRef.current) {
        prevCar0Progress = serpentineProgress;
        serpentineProgress = (serpentineProgress + lineDt / 64.0) % 1;
        asrsNext = stepAsrsController(asrsCtrl, lineDt);
        simClock += dt * followRate;
        craneClock += lineDt;
      }

      updateSerpentinePlant(
        rig.serpentinePlant,
        serpentineProgress,
        simClock,
        dt,
        reducedMotionRef.current
      );

      let amrYielding = false;
      let tuggerYielding = false;
      let forkliftYielding = false;

      if (walkModeRef.current) {
        const keys = keysRef.current;
        const speed = keys.ShiftLeft || keys.ShiftRight ? 6.8 : walkCrouchRef.current ? 2.3 : 3.9;
        const yaw = walkPoseRef.current.yaw;
        _walkFwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        _walkRight.set(Math.cos(yaw), 0, -Math.sin(yaw));

        const fwdInput =
          (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
        const sideInput =
          (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);

        const isMoving = fwdInput !== 0 || sideInput !== 0;
        if (isMoving) {
          const nextX =
            camera.position.x + (_walkFwd.x * fwdInput + _walkRight.x * sideInput) * speed * dt;
          const nextZ =
            camera.position.z + (_walkFwd.z * fwdInput + _walkRight.z * sideInput) * speed * dt;
          const resolvedPos = resolveWalkCollision(nextX, nextZ, camera.position.y);
          camera.position.x = resolvedPos[0];
          camera.position.z = resolvedPos[1];
          if (!reducedMotionRef.current) {
            walkBobPhase += dt * (keys.ShiftLeft || keys.ShiftRight ? 12.5 : 8.5);
            walkBobAmp = THREE.MathUtils.damp(walkBobAmp, 0.032, 10, dt);
          }
        } else {
          walkBobAmp = THREE.MathUtils.damp(walkBobAmp, 0, 10, dt);
        }

        const baseEyeY = getWalkEyeHeight(camera.position.x, camera.position.z);
        const crouchOffset = walkCrouchRef.current ? -0.66 : 0;
        const targetEyeY = baseEyeY + crouchOffset + Math.sin(walkBobPhase) * walkBobAmp;
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetEyeY, 10, dt);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(walkPoseRef.current.pitch, yaw, 0);

        // Aim Inspector Flashlight along first-person gaze
        const cosPitch = Math.cos(walkPoseRef.current.pitch);
        const sinPitch = Math.sin(walkPoseRef.current.pitch);
        walkProps.flashlight.position.set(
          camera.position.x + _walkRight.x * 0.16,
          camera.position.y - 0.12,
          camera.position.z + _walkRight.z * 0.16
        );
        walkProps.flashlightTarget.position.set(
          camera.position.x + _walkFwd.x * cosPitch * 6.5,
          camera.position.y + sinPitch * 6.5,
          camera.position.z + _walkFwd.z * cosPitch * 6.5
        );

        // Check proximity to zones, Field HMI stations, E-Stops, and Safety Curtains
        const prox = findWalkProximity(camera.position.x, camera.position.y, camera.position.z);

        if (prox.trippedCurtain) {
          if (!faultActive && curtainTrippedId !== prox.trippedCurtain.id) {
            curtainTrippedId = prox.trippedCurtain.id;
            onWalkSafetyTripRef.current?.(prox.trippedCurtain.label);
          }
        } else {
          curtainTrippedId = '';
        }

        // Pedestrian Yield check vs AMR-01, Tugger Train, and NW Forklift (ground floor only)
        let yieldWarning: string | null = null;
        if (camera.position.y < 2.6) {
          const amrDx = rig.warehouse.amrGroup.position.x - camera.position.x;
          const amrDz = rig.warehouse.amrGroup.position.z - camera.position.z;
          if (amrDx * amrDx + amrDz * amrDz < 2.35 * 2.35) {
            amrYielding = true;
            yieldWarning = 'AMR-01 Lidar Stop · Yielding for pedestrian';
          }
          const fkDx = rig.hallDynamic.forklift.position.x - camera.position.x;
          const fkDz = rig.hallDynamic.forklift.position.z - camera.position.z;
          if (fkDx * fkDx + fkDz * fkDz < 2.45 * 2.45) {
            forkliftYielding = true;
            yieldWarning = yieldWarning ?? 'NW Forklift Halted · Pedestrian proximity';
          }
          const tugLead = rig.warehouse.tuggerUnits[0];
          if (tugLead) {
            const tgDx = tugLead.position.x - camera.position.x;
            const tgDz = tugLead.position.z - camera.position.z;
            if (tgDx * tgDx + tgDz * tgDz < 2.35 * 2.35) {
              tuggerYielding = true;
              yieldWarning = yieldWarning ?? 'East Tugger Train Yielding · Walkway clear';
            }
          }
        }

        const isPointerLocked = document.pointerLockElement === renderer.domElement;
        const zoneId = prox.zone?.id ?? '';
        const stationId = prox.nearestStation?.id ?? '';
        const estopId = prox.nearestEstop?.id ?? '';
        const yieldKey = yieldWarning ?? '';

        if (
          zoneId !== lastWalkZoneId ||
          stationId !== lastWalkStationId ||
          estopId !== lastWalkEstopId ||
          yieldKey !== lastWalkYield ||
          isPointerLocked !== lastWalkPointerLock ||
          now - lastWalkHudEmitMs >= 180
        ) {
          lastWalkZoneId = zoneId;
          lastWalkStationId = stationId;
          lastWalkEstopId = estopId;
          lastWalkYield = yieldKey;
          lastWalkPointerLock = isPointerLocked;
          lastWalkHudEmitMs = now;
          onWalkHudUpdateRef.current?.({
            x: camera.position.x,
            y: camera.position.y,
            z: camera.position.z,
            zone: prox.zone,
            nearestStation: prox.nearestStation,
            nearestEstop: prox.nearestEstop,
            yieldWarning,
            pointerLocked: isPointerLocked,
            onMezzanine: camera.position.y > 3.0,
          });
        }
      } else if (followCarRef.current && rig.serpentinePlant.cars[0]) {
        const leadCar = rig.serpentinePlant.cars[0].root;
        _followOffset
          .set(-3.9, 2.25, 1.55)
          .applyAxisAngle(THREE.Object3D.DEFAULT_UP, leadCar.rotation.y);
        _followCamPos.copy(leadCar.position).add(_followOffset);
        _followCamPos.x = THREE.MathUtils.clamp(_followCamPos.x, -21.2, 21.2);
        _followCamPos.y = Math.max(1.25, _followCamPos.y);
        _followCamPos.z = THREE.MathUtils.clamp(_followCamPos.z, -14.4, 20.4);
        _followLookPos.set(leadCar.position.x, leadCar.position.y + 0.52, leadCar.position.z);

        const wrappedNewCycle = prevCar0Progress > 0.9 && serpentineProgress < 0.1;
        if (wrappedNewCycle) {
          camera.position.copy(_followCamPos);
          controls.target.copy(_followLookPos);
        } else {
          const chaseSpeed = reducedMotionRef.current ? 40 : 5.4;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _followCamPos.x, chaseSpeed, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _followCamPos.y, chaseSpeed, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _followCamPos.z, chaseSpeed, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _followLookPos.x, chaseSpeed * 1.3, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _followLookPos.y, chaseSpeed * 1.3, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _followLookPos.z, chaseSpeed * 1.3, dt);
        }
        controls.update();
      } else {
        if (cameraGoalRef.current.active) {
          _targetPos.copy(cameraGoalRef.current.pos);
          _targetLook.copy(cameraGoalRef.current.target);
          const speed = reducedMotionRef.current ? 40 : tourModeRef.current ? 3.2 : 5.2;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, speed, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, speed, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, speed, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, speed, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, speed, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, speed, dt);

          if (camera.position.distanceTo(_targetPos) < 0.1) {
            cameraGoalRef.current.active = false;
          }
        } else if (
          tourModeRef.current &&
          !tourPausedRef.current &&
          !isOrbitDragging &&
          !reducedMotionRef.current
        ) {
          _tourOffset.subVectors(camera.position, controls.target);
          _tourOffset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, dt * 0.055);
          camera.position.x = THREE.MathUtils.clamp(controls.target.x + _tourOffset.x, -21.2, 21.2);
          camera.position.y = controls.target.y + _tourOffset.y;
          camera.position.z = THREE.MathUtils.clamp(controls.target.z + _tourOffset.z, -14.2, 19.8);
        }
        controls.update();
      }

      // Smoothly transition between Daylight and Night Shift high-bay lighting
      const shiftT = THREE.MathUtils.damp(
        typeof hemiLight.userData.shiftBlend === 'number' ? hemiLight.userData.shiftBlend : 0,
        nightShiftRef.current ? 1 : 0,
        4.5,
        dt
      );
      hemiLight.userData.shiftBlend = shiftT;
      hemiLight.intensity = THREE.MathUtils.lerp(0.9, 0.32, shiftT);
      keyLight.intensity = THREE.MathUtils.lerp(2.15, 0.62, shiftT);
      skylightRim.intensity = THREE.MathUtils.lerp(0.58, 0.14, shiftT);
      fillLight.intensity = THREE.MathUtils.lerp(0.54, 0.18, shiftT);
      rig.hallDynamic.sunbeamMat.opacity = THREE.MathUtils.lerp(0.07, 0.01, shiftT);
      rig.hallDynamic.nightBeamMat.opacity = shiftT * 0.045;
      rig.hallDynamic.nightPoolMat.opacity = shiftT * 0.075;
      rig.hallDynamic.clerestoryGlassMat.emissiveIntensity = THREE.MathUtils.lerp(0.48, 0.1, shiftT);
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_dayBgColor).lerp(_nightBgColor, shiftT);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_dayBgColor).lerp(_nightBgColor, shiftT);
      }

      // Scroll grooved roller UV texture instead of updating 200+ matrices every frame (zero JS CPU cost)
      if (!reducedMotionRef.current) {
        rig.rollerSpinTex.offset.x = (rig.rollerSpinTex.offset.x - lineDt * 1.6) % 1;
      }

      // Toggleable PROFINET / PROFIsafe Network X-Ray Overlay
      rig.networkOverlayGroup.visible = showNetworkOverlayRef.current;
      if (showNetworkOverlayRef.current && !reducedMotionRef.current) {
        rig.netProfinetTex.offset.x = (rig.netProfinetTex.offset.x - dt * 1.45) % 1;
        rig.netProfisafeTex.offset.x = (rig.netProfisafeTex.offset.x - dt * 0.95) % 1;
      }

      // Stack light state (Red E-Stop flash on Line Fault vs steady Green Auto Run)
      if (faultActive) {
        rig.stackLightGreen.emissiveIntensity = 0.06;
        rig.stackLightAmber.emissiveIntensity = 0.15;
        rig.stackLightRed.emissiveIntensity = 0.35 + 1.15 * Math.max(0, Math.sin(simClock * 8.0));
      } else {
        rig.stackLightGreen.emissiveIntensity = 0.95;
        rig.stackLightAmber.emissiveIntensity = 0.1;
        rig.stackLightRed.emissiveIntensity = 0.05;
      }

      // Advance independent logistics vehicle clocks (allows clean pedestrian yielding)
      if (!reducedMotionRef.current && !faultActive) {
        if (!amrYielding) amrClock += dt * followRate;
        if (!tuggerYielding) tuggerClock += dt * followRate;
        if (!forkliftYielding) forkliftClock += dt * followRate;
      }

      // Throttled live equipment SFC telemetry (~11 Hz in Follow Car or Field HMI, 1 Hz otherwise)
      let latestSfcSnap: AllEquipmentSfcSnapshot | null = null;
      if (rig.serpentinePlant.carPoses[0]) {
        const curSec = Math.floor(simClock);
        if (followCarRef.current || (walkModeRef.current && hmiOpenRef.current)) {
          latestSfcSnap = evaluateAllEquipmentSfcs(
            serpentineProgress,
            rig.serpentinePlant.carPoses[0],
            rig.serpentinePlant,
            asrsCtrl,
            simClock
          );
          const curStepIdx = latestSfcSnap.activeUnit.runtime.activeStepIndex;
          if (
            !wasFollowCar ||
            latestSfcSnap.activeForCar !== lastSfcEquipId ||
            latestSfcSnap.activeUnit.unitId !== lastSfcUnitId ||
            curStepIdx !== lastSfcStepIdx ||
            now - lastSfcEmitMs >= 95
          ) {
            wasFollowCar = true;
            lastSfcEquipId = latestSfcSnap.activeForCar;
            lastSfcUnitId = latestSfcSnap.activeUnit.unitId;
            lastSfcStepIdx = curStepIdx;
            lastSfcEmitMs = now;
            onSfcTelemetryRef.current?.(latestSfcSnap);
          }
        } else {
          wasFollowCar = false;
          if (curSec !== lastAndonSec) {
            latestSfcSnap = evaluateAllEquipmentSfcs(
              serpentineProgress,
              rig.serpentinePlant.carPoses[0],
              rig.serpentinePlant,
              asrsCtrl,
              simClock
            );
          }
        }
      } else {
        wasFollowCar = false;
      }

      // ASRS 3-axis Stacker Crane kinematics + exact slot/P&D handover + optical laser alignment
      rig.asrsCraneGroup.position.x = asrsCtrl.craneX;
      rig.asrsHoistGroup.position.y = asrsCtrl.hoistY;
      rig.asrsShuttleGroup.position.z = asrsCtrl.forkZ;
      rig.asrsLaserBeam.scale.x = Math.max(0.1, asrsCtrl.craneX - -11.25 - 0.98);

      rig.asrsCarryPallet.visible = asrsNext.craneCarryingLoad;

      rig.asrsInfeedPallet.visible = asrsNext.infeedVisible && asrsNext.infeedScale > 0.02;
      rig.asrsInfeedPallet.position.z = asrsNext.infeedZ;
      rig.asrsInfeedPallet.scale.setScalar(Math.max(0.01, asrsNext.infeedScale));

      rig.asrsOutfeedPallet.visible = asrsNext.outfeedVisible && asrsNext.outfeedScale > 0.02;
      rig.asrsOutfeedPallet.position.z = asrsNext.outfeedZ;
      rig.asrsOutfeedPallet.scale.setScalar(Math.max(0.01, asrsNext.outfeedScale));

      for (let i = 0; i < rig.asrsSlotMeshes.length; i++) {
        rig.asrsSlotMeshes[i].visible = Boolean(asrsNext.occupiedSlots[i]);
      }

      // ASRS PD-IN / PD-OUT overhead barcode laser scan fans
      const inScanning =
        !faultActive &&
        asrsNext.infeedVisible &&
        asrsNext.infeedZ >= -8.5 &&
        asrsNext.infeedZ <= -7.6;
      rig.pdInScanFan.visible = inScanning;
      if (inScanning) {
        (rig.pdInScanFan.material as THREE.MeshBasicMaterial).opacity =
          0.35 + 0.35 * Math.sin(simClock * 24.0);
      }

      const outScanning =
        !faultActive &&
        asrsNext.outfeedVisible &&
        asrsNext.outfeedZ >= -8.5 &&
        asrsNext.outfeedZ <= -7.6;
      rig.pdOutScanFan.visible = outScanning;
      if (outScanning) {
        (rig.pdOutScanFan.material as THREE.MeshBasicMaterial).opacity =
          0.35 + 0.35 * Math.sin(simClock * 24.0 + 1.2);
      }

      // Update connected warehouse AMR loop, stretch-wrapper, tugger train & Infeed/Outfeed spurs
      updateWarehouseSystems(
        rig.warehouse,
        simClock,
        !reducedMotionRef.current && !faultActive,
        lineDt,
        amrClock,
        tuggerClock,
        amrYielding
      );

      // Update Walk Mode 3D E-Stops, Fault Hunt beacons & Inspector Flashlight
      updateWalkInteractiveProps(
        walkProps,
        simClock,
        dt,
        faultActive,
        activeFaultStationIdsRef.current,
        walkModeRef.current,
        walkFlashlightRef.current
      );

      // Update jib cranes, wet scrubber trail, kitting associate & live 3D cell HMI screens
      updatePlantEnvironmentDetails(
        rig.plantDetails,
        latestSfcSnap,
        simClock,
        reducedMotionRef.current,
        faultActive
      );

      // Smoothly traverse Overhead EOT Bridge Crane with spring-damped load sway + Festoon + Hall Actors
      if (!reducedMotionRef.current) {
        const bridgeX = Math.sin(craneClock * 0.14) * 9.2;
        const trolleyZ = 2.8 + Math.sin(craneClock * 0.24) * 1.4;
        rig.craneBridgeGroup.position.x = bridgeX;
        rig.craneTrolleyGroup.position.z = trolleyZ;

        const safeDt = Math.max(dt, 1e-4);
        const vx = (bridgeX - prevCraneBridgeX) / safeDt;
        const vz = (trolleyZ - prevCraneTrolleyZ) / safeDt;
        prevCraneBridgeX = bridgeX;
        prevCraneTrolleyZ = trolleyZ;

        const targetSwayZ = THREE.MathUtils.clamp(-vx * 0.045, -0.14, 0.14);
        const targetSwayX = THREE.MathUtils.clamp(vz * 0.045, -0.14, 0.14);
        craneSwayVelZ += (18.0 * (targetSwayZ - craneSwayAngleZ) - 3.6 * craneSwayVelZ) * dt;
        craneSwayAngleZ += craneSwayVelZ * dt;
        craneSwayVelX += (18.0 * (targetSwayX - craneSwayAngleX) - 3.6 * craneSwayVelX) * dt;
        craneSwayAngleX += craneSwayVelX * dt;
        rig.craneLoadPivot.rotation.z = craneSwayAngleZ;
        rig.craneLoadPivot.rotation.x = craneSwayAngleX;

        const festoonCount = rig.craneFestoonLoops.length;
        const festoonAnchorZ = -13.2;
        for (let f = 0; f < festoonCount; f++) {
          const frac = (f + 1) / (festoonCount + 1);
          rig.craneFestoonLoops[f].position.z =
            festoonAnchorZ + frac * (trolleyZ - 0.65 - festoonAnchorZ);
        }

        updateHallDynamicActors(
          rig.hallDynamic,
          simClock,
          false,
          faultActive,
          forkliftYielding,
          forkliftClock
        );

        const curSec = Math.floor(simClock);
        if (curSec !== lastAndonSec || faultActive !== lastFaultRendered) {
          lastAndonSec = curSec;
          lastFaultRendered = faultActive;
          updateAndonBoardTexture(
            rig.hallDynamic.andonCtx,
            rig.hallDynamic.andonTex,
            simClock,
            faultActive
          );
        }
      }

      // Pulse Optical Safety Light Curtains (BIW Entry)
      const curtainPulse = faultActive
        ? 0.45 + 0.35 * Math.sin(simClock * 9.0)
        : 0.24 + 0.18 * (0.5 + 0.5 * Math.sin(simClock * 3.6));
      for (let i = 0; i < rig.safetyCurtainMats.length; i++) {
        rig.safetyCurtainMats[i].opacity = curtainPulse;
      }

      // Animated CAD Selection Reticles (hover & active zone ring fade + spin)
      const selectedRingKey =
        tourModeRef.current && activeRingKeyRef.current
          ? activeRingKeyRef.current
          : activePresetIdRef.current;
      rig.highlightRings.forEach((ring, key) => {
        const isSelected = explorerModeRef.current && selectedRingKey === key;
        const isHovered = explorerModeRef.current && hoveredRingKey === key;
        const targetOp = isSelected
          ? 0.48 + 0.14 * Math.sin(simClock * 3.2)
          : isHovered
            ? 0.42
            : 0;
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 10, dt);
        ring.visible = mat.opacity > 0.01;
        if (ring.visible && !reducedMotionRef.current) {
          ring.rotation.y += dt * (isSelected ? 0.35 : 0.65);
          ring.scale.setScalar(1 + (isSelected ? 0.028 * Math.sin(simClock * 3.2) : 0));
        }
      });

      // Project clickable 3D area hotspots directly onto DOM overlay (zero React re-renders)
      if (explorerModeRef.current && showHotspotsRef.current) {
        for (let i = 0; i < HOTSPOT_PRESETS.length; i++) {
          const el = hotspotElsRef.current[i];
          if (!el) continue;
          const pt = HOTSPOT_PRESETS[i].hotspot3D;
          _projVec.set(pt[0], pt[1], pt[2]).project(camera);
          if (
            _projVec.z >= 1 ||
            _projVec.z < -1 ||
            Math.abs(_projVec.x) > 1.04 ||
            Math.abs(_projVec.y) > 1.04
          ) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          } else {
            const sx = (_projVec.x * 0.5 + 0.5) * viewWidth;
            const sy = (-_projVec.y * 0.5 + 0.5) * viewHeight;
            el.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) translate(-50%,-50%)`;
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
          }
        }
      }

      // Live Top-Down Minimap Radar Dots (zero React re-renders)
      if (explorerModeRef.current) {
        for (let i = 0; i < SERPENTINE_CAR_COUNT; i++) {
          const pose = rig.serpentinePlant.carPoses[i];
          if (pose) {
            setRadarMarkerPos(radarCarRefs.current[i], pose.x, pose.z);
          }
        }
        setRadarMarkerPos(radarAsrsRef.current, rig.asrsCraneGroup.position.x, -10.1);
        setRadarMarkerPos(radarAmrRef.current, rig.warehouse.amrGroup.position.x, rig.warehouse.amrGroup.position.z);
        setRadarMarkerPos(radarForkliftRef.current, rig.hallDynamic.forklift.position.x, rig.hallDynamic.forklift.position.z);
        if (rig.warehouse.tuggerUnits[0]) {
          setRadarMarkerPos(
            radarTuggerRef.current,
            rig.warehouse.tuggerUnits[0].position.x,
            rig.warehouse.tuggerUnits[0].position.z
          );
        }
        camera.getWorldDirection(_walkFwd);
        const camDeg = (Math.atan2(_walkFwd.x, -_walkFwd.z) * 180) / Math.PI;
        setRadarMarkerPos(radarCamRef.current, camera.position.x, camera.position.z, camDeg);
      }

      // Adaptive GTAO: disable AO pass during active camera motion (orbit, fly, walk, or follow-car)
      // and re-enable cleanly once the view settles (~120 ms idle)
      if (gtaoPass) {
        const camMoved =
          camera.position.distanceToSquared(_prevCamPos) > 1e-6 ||
          controls.target.distanceToSquared(_prevTargetPos) > 1e-6;
        if (camMoved || isOrbitDragging || cameraGoalRef.current.active) {
          camIdleSec = 0;
        } else {
          camIdleSec = Math.min(1, camIdleSec + dt);
        }
        gtaoPass.enabled = camIdleSec > 0.12;
        _prevCamPos.copy(camera.position);
        _prevTargetPos.copy(controls.target);
      }

      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      scheduleNext();
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry && entry.isIntersecting && entry.intersectionRatio >= 0.02);
        if (visible !== isInView) {
          isInView = visible;
          if (isInView && isDocVisible) {
            lastTime = performance.now();
            scheduleNext();
          }
        }
      },
      { threshold: [0, 0.02, 0.1] }
    );
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      isDocVisible = !document.hidden;
      if (isDocVisible && isInView) {
        lastTime = performance.now();
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    onReadyRef.current();

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      scheduleNext();
    } else {
      scheduleNext();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleOrbitStart);
      controls.removeEventListener('end', handleOrbitEnd);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeaveOrCancel);
      renderer.domElement.removeEventListener('pointercancel', handlePointerLeaveOrCancel);
      document.removeEventListener('mousemove', handleLockedMouseMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      walkProps.dispose();
      rig.disposables.forEach((d) => d.dispose());
      gtaoPass?.dispose();
      bloomPass?.dispose();
      composer?.dispose();
      composerTarget?.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />

      {/* Subtle 3D Hover Inspection Pill (Zero React Re-renders) */}
      <div
        ref={hoverBadgeRef}
        style={{ opacity: 0 }}
        className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 z-20 px-3 py-1 bg-[#0E131B]/95 border border-[#76B900]/60 text-[11px] font-mono text-[#ECFCCB] shadow-lg transition-opacity duration-150"
      />

      {/* Projected Clickable 3D Area Hotspots (Zero-GC DOM Transform Overlay) */}
      {explorerMode && showHotspots && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {HOTSPOT_PRESETS.map((preset, idx) => {
            const isActive = activePreset?.id === preset.id;
            return (
              <button
                key={preset.id}
                ref={(el) => {
                  hotspotElsRef.current[idx] = el;
                }}
                type="button"
                onClick={() => onSelectPreset(preset)}
                style={{ opacity: 0, pointerEvents: 'none' }}
                className={`group absolute top-0 left-0 px-2.5 py-1 border text-left transition-colors cursor-pointer shadow-lg ${
                  isActive
                    ? 'bg-[#76B900] border-[#A3E635] text-[#0B0D10]'
                    : 'bg-[#0E131B]/90 hover:bg-[#18202C] border-white/20 text-zinc-100 hover:border-[#76B900]'
                }`}
              >
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className={`w-2 h-2 inline-block shrink-0 ${
                      isActive ? 'bg-[#0B0D10]' : 'bg-[#76B900]'
                    }`}
                  />
                  <span className="text-[11px] font-semibold tracking-tight leading-none">
                    {preset.label}
                  </span>
                </div>
                {preset.subtitle && (
                  <div
                    className={`text-[9px] leading-tight mt-0.5 whitespace-nowrap ${
                      isActive ? 'text-[#0B0D10]/85' : 'text-zinc-400'
                    }`}
                  >
                    {preset.subtitle}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive Top-Down Minimap Radar (Top-Right in Explorer Mode) */}
      {explorerMode && (
        <div className="hidden sm:block absolute top-4 right-4 z-20 bg-[#0D1117]/95 border border-white/15 p-2 shadow-2xl select-none">
          <div className="flex items-center justify-between text-[9px] font-mono text-zinc-400 mb-1.5 tracking-wider">
            <span className="text-[#A3E635] font-semibold">PLANT RADAR</span>
            <span>CLICK TO JUMP</span>
          </div>
          <div
            role="button"
            tabIndex={0}
            aria-label="Interactive plant top-down radar map. Click anywhere to move camera."
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const u = THREE.MathUtils.clamp((e.clientX - rect.left) / rect.width, 0, 1);
              const v = THREE.MathUtils.clamp((e.clientY - rect.top) / rect.height, 0, 1);
              const wx = RADAR_X_MIN + u * RADAR_X_SPAN;
              const wz = RADAR_Z_MIN + v * RADAR_Z_SPAN;
              if (walkModeRef.current && cameraRef.current) {
                const tx = THREE.MathUtils.clamp(wx, -20.8, 20.8);
                const tz = THREE.MathUtils.clamp(wz, -14.2, 19.6);
                cameraRef.current.position.set(tx, getWalkEyeHeight(tx, tz), tz);
              } else {
                cameraGoalRef.current.pos.set(
                  THREE.MathUtils.clamp(wx - 4.4, -20.5, 20.5),
                  4.5,
                  THREE.MathUtils.clamp(wz + 5.2, -14.5, 20.5)
                );
                cameraGoalRef.current.target.set(wx, 1.35, wz);
                cameraGoalRef.current.active = true;
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                cameraGoalRef.current.pos.set(15.8, 9.6, 18.6);
                cameraGoalRef.current.target.set(-0.8, 1.35, 1.8);
                cameraGoalRef.current.active = true;
              }
            }}
            style={{ width: `${RADAR_W}px`, height: `${RADAR_H}px` }}
            className="relative bg-[#080B10] border border-white/10 overflow-hidden cursor-crosshair"
          >
            {/* Static Plant Zones (ASRS North + 3-Aisle Serpentine Layout) */}
            <div
              className="absolute border border-sky-400/35 bg-sky-500/10"
              style={{ left: '25.5%', top: '11.5%', width: '49%', height: '14%' }}
              title="ASRS SR-701"
            />
            <div
              className="absolute border border-slate-400/35 bg-slate-400/10"
              style={{ left: '5.8%', top: '11.5%', width: '6.7%', height: '13.3%' }}
              title="Mezzanine"
            />
            <div
              className="absolute border border-zinc-400/40 bg-zinc-400/10"
              style={{ left: '82%', top: '1%', width: '10.5%', height: '13.8%' }}
              title="Loading Dock"
            />
            <div
              className="absolute border border-orange-400/45 bg-orange-500/12"
              style={{ left: '3.8%', top: '31.5%', width: '16.2%', height: '7.2%' }}
              title="01 Stamping"
            />
            <div
              className="absolute border border-cyan-400/45 bg-cyan-500/12"
              style={{ left: '21.1%', top: '31.5%', width: '34.4%', height: '7.2%' }}
              title="02 BIW Weld & CMM"
            />
            <div
              className="absolute border border-rose-400/45 bg-rose-500/12"
              style={{ left: '56.2%', top: '31.5%', width: '28.9%', height: '7.2%' }}
              title="03 Paint & IR"
            />
            <div
              className="absolute border border-amber-400/40 bg-amber-500/10"
              style={{ left: '81.1%', top: '38.7%', width: '4.5%', height: '19.5%' }}
              title="Turn 1 & Scissor Lift"
            />
            <div
              className="absolute border border-lime-400/40 bg-lime-500/10"
              style={{ left: '54.4%', top: '52%', width: '27.8%', height: '7.2%' }}
              title="04 EMS & Marriage"
            />
            <div
              className="absolute border border-emerald-400/40 bg-emerald-500/10"
              style={{ left: '14.9%', top: '52%', width: '39.1%', height: '7.2%' }}
              title="05 Trim, Glass & Wheels"
            />
            <div
              className="absolute border border-amber-400/40 bg-amber-500/10"
              style={{ left: '14.4%', top: '59.2%', width: '4.5%', height: '19.5%' }}
              title="Turn 2 Pop-Up Transfer"
            />
            <div
              className="absolute border border-violet-400/45 bg-violet-500/12"
              style={{ left: '18.9%', top: '72.5%', width: '70.6%', height: '7.2%' }}
              title="06 Fluid Fill, EOL Dyno & Roll-Out"
            />

            {/* Live Moving Asset Dots */}
            {Array.from({ length: SERPENTINE_CAR_COUNT }).map((_, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  radarCarRefs.current[idx] = el;
                }}
                className={`absolute top-0 left-0 w-2 h-1.5 border border-black/60 pointer-events-none ${
                  idx === 0
                    ? 'bg-[#A3E635] ring-1 ring-[#A3E635]'
                    : idx % 2 === 0
                      ? 'bg-zinc-200'
                      : 'bg-blue-400'
                }`}
              />
            ))}
            <div
              ref={radarAsrsRef}
              className="absolute top-0 left-0 w-2 h-2 bg-amber-400 pointer-events-none"
            />
            <div
              ref={radarAmrRef}
              className="absolute top-0 left-0 w-2 h-2 rounded-full bg-cyan-400 pointer-events-none"
            />
            <div
              ref={radarForkliftRef}
              className="absolute top-0 left-0 w-2 h-2 bg-orange-500 pointer-events-none"
            />
            <div
              ref={radarTuggerRef}
              className="absolute top-0 left-0 w-2 h-2 bg-yellow-400 pointer-events-none"
            />

            {/* Camera Position + Heading Arrow */}
            <div
              ref={radarCamRef}
              className="absolute top-0 left-0 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[10px] border-b-[#A3E635] pointer-events-none drop-shadow"
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[8px] font-mono text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-cyan-400 inline-block rounded-full" />
              AMR
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-orange-500 inline-block" />
              FL
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-yellow-400 inline-block" />
              TUG
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-[#A3E635] inline-block" />
              CAM
            </span>
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D10]/90 text-center p-6">
          <p className="text-sm text-zinc-300">
            WebGL context paused — restoring 3D factory viewport.
          </p>
        </div>
      )}
    </div>
  );
}
