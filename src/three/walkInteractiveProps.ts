import * as THREE from 'three';
import { RoundedBoxGeometry } from './cadPrimitives';
import { WALK_ESTOPS, WALK_STATIONS } from '../simulation/walkModeConfig';

export interface WalkInteractivePropsHandles {
  root: THREE.Group;
  estopCapMats: THREE.MeshStandardMaterial[];
  faultBeacons: Array<{
    stationId: string;
    group: THREE.Group;
    diamondMat: THREE.MeshBasicMaterial;
    ringMat: THREE.MeshBasicMaterial;
  }>;
  flashlight: THREE.SpotLight;
  flashlightTarget: THREE.Object3D;
  dispose: () => void;
}

export function buildWalkInteractiveProps(scene: THREE.Scene): WalkInteractivePropsHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();

  // Shared industrial pedestal materials
  const basePlateMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.25 })
  );
  const postMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.65 })
  );

  const baseGeo = track(new RoundedBoxGeometry(0.32, 0.05, 0.32, 2, 0.01));
  const postGeo = track(new THREE.CylinderGeometry(0.042, 0.048, 0.98, 12));
  const collarGeo = track(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16));
  const capGeo = track(new THREE.CylinderGeometry(0.055, 0.045, 0.045, 16));

  const estopCapMats: THREE.MeshStandardMaterial[] = [];

  WALK_ESTOPS.forEach((es) => {
    const grp = new THREE.Group();
    grp.position.set(es.x, 0, es.z);

    const base = new THREE.Mesh(baseGeo, basePlateMat);
    base.position.y = 0.025;
    base.receiveShadow = true;

    const post = new THREE.Mesh(postGeo, postMat);
    post.position.y = 0.51;
    post.castShadow = true;

    const collar = new THREE.Mesh(collarGeo, basePlateMat);
    collar.position.y = 1.01;

    const capMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0x991b1b,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.15,
      })
    );
    estopCapMats.push(capMat);

    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 1.055;

    grp.add(base, post, collar, cap);
    root.add(grp);
  });

  // Shift Fault Hunt floating warning beacons positioned cleanly above each inspectable station
  const diamondGeo = track(new THREE.OctahedronGeometry(0.24, 0));
  const ringGeo = track(new THREE.RingGeometry(0.34, 0.44, 24));
  ringGeo.rotateX(-Math.PI / 2);

  const faultBeacons: WalkInteractivePropsHandles['faultBeacons'] = WALK_STATIONS.map((st) => {
    const group = new THREE.Group();
    group.position.set(st.x, st.y + 0.9, st.z);
    group.visible = false;

    const diamondMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xff5733,
        wireframe: true,
        transparent: true,
        opacity: 0.9,
      })
    );
    const diamond = new THREE.Mesh(diamondGeo, diamondMat);

    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffe600,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = -0.35;

    group.add(diamond, ring);
    root.add(group);
    return { stationId: st.id, group, diamondMat, ringMat };
  });

  // Walk Mode Inspector Flashlight (SpotLight without shadow cost for locked 60fps)
  const flashlight = new THREE.SpotLight(0xfff4dc, 0, 22, Math.PI / 5.5, 0.48, 1.15);
  const flashlightTarget = new THREE.Object3D();
  scene.add(flashlight);
  scene.add(flashlightTarget);
  flashlight.target = flashlightTarget;

  scene.add(root);

  return {
    root,
    estopCapMats,
    faultBeacons,
    flashlight,
    flashlightTarget,
    dispose: () => {
      scene.remove(root);
      scene.remove(flashlight);
      scene.remove(flashlightTarget);
      flashlight.dispose();
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
    },
  };
}

export function updateWalkInteractiveProps(
  handles: WalkInteractivePropsHandles,
  simClock: number,
  dt: number,
  lineFault: boolean,
  activeFaultStationIds: string[],
  walkMode: boolean,
  flashlightOn: boolean
): void {
  // Pulse E-Stop mushroom heads faster during fault/trip
  const capPulse = lineFault
    ? 0.55 + 1.15 * Math.max(0, Math.sin(simClock * 9.0))
    : 0.35;
  for (let i = 0; i < handles.estopCapMats.length; i++) {
    handles.estopCapMats[i].emissiveIntensity = capPulse;
  }

  // Toggle & animate Fault Hunt beacons
  for (let i = 0; i < handles.faultBeacons.length; i++) {
    const b = handles.faultBeacons[i];
    const active = activeFaultStationIds.includes(b.stationId);
    b.group.visible = active;
    if (active) {
      b.group.rotation.y += dt * 1.8;
      const pulse = 0.55 + 0.4 * Math.sin(simClock * 5.2 + i);
      b.diamondMat.opacity = pulse;
      b.ringMat.opacity = 0.4 + 0.45 * Math.cos(simClock * 5.2 + i);
    }
  }

  // Smoothly damp inspector flashlight intensity
  const targetIntensity = walkMode && flashlightOn ? 4.4 : 0;
  handles.flashlight.intensity = THREE.MathUtils.damp(
    handles.flashlight.intensity,
    targetIntensity,
    12,
    dt
  );
  handles.flashlight.visible = handles.flashlight.intensity > 0.04;
}
