import { EquipmentSfcId } from './serpentineSfc';

export interface WalkCollider {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

export interface WalkZone {
  id: string;
  code: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  summary: string;
}

export interface WalkStation {
  id: string;
  code: string;
  label: string;
  zone: string;
  equipId: EquipmentSfcId;
  x: number;
  y: number;
  z: number;
  plcTags: Array<{ tag: string; desc: string; nominal: string }>;
}

export interface WalkEstop {
  id: string;
  code: string;
  label: string;
  x: number;
  z: number;
}

export interface WalkSafetyCurtain {
  id: string;
  label: string;
  cx: number;
  cz: number;
  halfWidthX: number;
  halfWidthZ: number;
}

export interface WalkWaypoint {
  key: string;
  label: string;
  pos: [number, number, number];
  yaw: number;
  pitch: number;
}

export interface FaultHuntTarget {
  id: string;
  stationId: string;
  stationLabel: string;
  code: string;
  symptom: string;
  hint: string;
  sensorTag: string;
}

export interface WalkHudSnapshot {
  x: number;
  y: number;
  z: number;
  zone: WalkZone | null;
  nearestStation: WalkStation | null;
  nearestEstop: WalkEstop | null;
  yieldWarning: string | null;
  pointerLocked: boolean;
  onMezzanine: boolean;
}

export const WALK_PLAYER_RADIUS = 0.42;

export const WALK_BOUNDS = {
  minX: -21.0,
  maxX: 21.0,
  minZ: -14.2,
  maxZ: 19.6,
};

/**
 * Ground & Mezzanine solid machinery AABB colliders.
 * Leaves main aisles, central corridor (Z~0.2), north ASRS corridor (Z~-6.2),
 * south EOL walkway (Z~15.5), and mezzanine stair ramp cleanly walkable.
 */
export const WALK_COLLIDERS: WalkCollider[] = [
  // Aisle 1 (Z = -3.8): Stamping, BIW Weld, Paint Shop & IR Oven
  { id: 'c-stamp', label: 'Stamping Press ST-101', minX: -20.5, maxX: -13.6, minZ: -5.0, maxZ: -2.6, maxY: 3.4 },
  { id: 'c-biw', label: 'BIW Weld Cell BW-201', minX: -12.1, maxX: -0.5, minZ: -5.1, maxZ: -2.5, maxY: 3.4 },
  { id: 'c-paint', label: 'Paint & IR Oven PT-301', minX: 1.7, maxX: 13.4, minZ: -5.0, maxZ: -2.6, maxY: 3.4 },

  // Turn 1 East (X = 15.0, Z = -4.9..5.3)
  { id: 'c-turn1', label: 'Turn 1 & Scissor Lift', minX: 13.8, maxX: 16.2, minZ: -4.9, maxZ: 5.3, maxY: 3.4 },

  // Aisle 2 (Z = 4.2): Marriage & Trim/Glazing/Wheels
  { id: 'c-aisle2-e', label: 'EMS & Battery Marriage', minX: 2.3, maxX: 13.4, minZ: 3.0, maxZ: 5.4, maxY: 3.4 },
  { id: 'c-aisle2-w', label: 'Trim, Glazing & Wheels', minX: -13.4, maxX: 1.4, minZ: 3.0, maxZ: 5.4, maxY: 3.4 },

  // Turn 2 West (X = -15.0, Z = 3.1..13.3)
  { id: 'c-turn2', label: 'Turn 2 Pop-Up & Turntable', minX: -16.2, maxX: -13.8, minZ: 3.1, maxZ: 13.3, maxY: 3.4 },

  // Aisle 3 (Z = 12.2): Fluid Fill, Monsoon, EOL Dyno & Alignment
  { id: 'c-aisle3', label: 'Fluid, Water & EOL Dyno Line', minX: -13.4, maxX: 15.8, minZ: 11.0, maxZ: 13.4, maxY: 3.4 },

  // High-Bay ASRS Racking & Crane Aisle
  { id: 'c-asrs-rack', label: 'ASRS SR-701 High-Bay Rack', minX: -8.8, maxX: 8.8, minZ: -13.7, maxZ: -8.3, maxY: 4.5 },

  // Main VFD Cabinet & Commissioning Desk in Central Corridor
  { id: 'c-vfd-cab', label: 'VFD Control Cabinet DR-601', minX: -5.6, maxX: -3.4, minZ: -0.25, maxZ: 0.65, maxY: 3.2 },

  // LV Switchgear & Air Receiver Tank (North-West Corner)
  { id: 'c-switchgear', label: 'LV Switchgear & Air Tank', minX: -20.0, maxX: -13.1, minZ: -14.9, maxZ: -13.6, maxY: 3.2 },

  // Mezzanine Back SCADA Wall / Racks (only collides when up on mezzanine)
  { id: 'c-scada-back', label: 'SCADA Server Racks', minX: -21.2, maxX: -19.4, minZ: -13.2, maxZ: -8.0, minY: 3.0 },
];

export const WALK_ZONES: WalkZone[] = [
  {
    id: 'z-scada',
    code: 'MZ-01',
    name: 'NW Mezzanine SCADA Room',
    minX: -21.2,
    maxX: -16.4,
    minZ: -13.6,
    maxZ: -7.2,
    minY: 3.0,
    summary: 'Elevated WinCC plant overview & supervisory station overlooking all three serpentine aisles.',
  },
  {
    id: 'z-asrs',
    code: 'SR-701',
    name: 'High-Bay ASRS & P&D Spurs',
    minX: -11.5,
    maxX: 11.5,
    minZ: -14.2,
    maxZ: -5.6,
    maxY: 3.0,
    summary: '48-slot 3-axis stacker crane aisle with laser barcode scanning at PD-IN and PD-OUT spurs.',
  },
  {
    id: 'z-stamp',
    code: 'ST-101',
    name: '01 · Stamping Press Line',
    minX: -21.0,
    maxX: -13.0,
    minZ: -5.8,
    maxZ: -0.5,
    summary: 'Hydraulic coil feed press forming bare floorpans onto Aisle 1 roller skids.',
  },
  {
    id: 'z-biw',
    code: 'BW-201',
    name: '02 · BIW Spot-Weld & CMM',
    minX: -13.0,
    maxX: 0.5,
    minZ: -5.8,
    maxZ: -0.5,
    summary: '4-robot framing weld cell, laser VIN etching, and 3D structured-light CMM inspection arch.',
  },
  {
    id: 'z-paint',
    code: 'PT-301',
    name: '03 · Paint Shop & IR Oven',
    minX: 0.5,
    maxX: 13.5,
    minZ: -5.8,
    maxZ: -0.5,
    summary: 'E-Coat dip tank, dual water-wash spray booth, and infrared curing tunnel.',
  },
  {
    id: 'z-turn1',
    code: 'SL-201',
    name: 'Turn 1 · Turntable & Scissor Lift',
    minX: 12.0,
    maxX: 21.0,
    minZ: -5.8,
    maxZ: 6.2,
    summary: '90-degree TT-1A turntable, SL-201 vertical scissor elevator, and EMS overhead transfer.',
  },
  {
    id: 'z-marriage',
    code: 'AGV-04',
    name: '04 · EMS & EV Battery Marriage',
    minX: 1.5,
    maxX: 12.0,
    minZ: 1.4,
    maxZ: 6.8,
    summary: 'Overhead C-hook carrier synchronizing chassis drop onto automated battery pack AGV.',
  },
  {
    id: 'z-trim',
    code: 'TR-501',
    name: '05 · Cockpit, Glazing & Wheels',
    minX: -13.2,
    maxX: 1.5,
    minZ: 1.4,
    maxZ: 6.8,
    summary: 'Robotic cockpit decking, vacuum windshield glazer, and twin servo wheel nutrunners.',
  },
  {
    id: 'z-turn2',
    code: 'PU-301',
    name: 'Turn 2 · Pop-Up Cross Transfer',
    minX: -21.0,
    maxX: -13.2,
    minZ: 1.4,
    maxZ: 14.5,
    summary: 'Pneumatic lift cross-transfer and TT-2B turntable feeding final Aisle 3 inspection.',
  },
  {
    id: 'z-eol',
    code: 'EOL-120',
    name: '06 · Fluid Fill, Monsoon & EOL Dyno',
    minX: -13.2,
    maxX: 16.0,
    minZ: 9.0,
    maxZ: 19.6,
    summary: 'Coolant/brake fill gantry, waterproof monsoon test booth, and ADAS/dyno roll-out.',
  },
  {
    id: 'z-ship',
    code: 'EV-800',
    name: 'Shipping & EV Fast-Charge Bay',
    minX: 16.0,
    maxX: 21.0,
    minZ: 6.2,
    maxZ: 19.6,
    summary: 'Finished vehicle roll-out apron and DC fast-charge verification pedestals.',
  },
  {
    id: 'z-corridor',
    code: 'MC-00',
    name: 'Central Maintenance Corridor',
    minX: -21.0,
    maxX: 21.0,
    minZ: -0.5,
    maxZ: 1.4,
    summary: 'Main operator spine connecting DR-601 VFD control cabinet, HMI pedestals, and safety walkways.',
  },
];

export const WALK_STATIONS: WalkStation[] = [
  {
    id: 'st-vfd',
    code: 'DR-601',
    label: 'VFD Control Cabinet',
    zone: 'Central Maintenance Corridor',
    equipId: 'conveyor',
    x: -4.5,
    y: 1.72,
    z: 0.2,
    plcTags: [
      { tag: 'DB601.DRV_EN', desc: 'PROFINET STO Drive Enable', nominal: 'TRUE' },
      { tag: 'AI_BUS_VDC', desc: 'Common DC Bus Voltage', nominal: '612 VDC' },
      { tag: 'G120_HZ', desc: 'Main Roller VFD Speed Ref', nominal: '42.5 Hz' },
    ],
  },
  {
    id: 'st-biw-hmi',
    code: 'OP20',
    label: 'BIW Cell HMI Pedestal',
    zone: '02 · BIW Spot-Weld & CMM',
    equipId: 'conveyor',
    x: -7.8,
    y: 1.72,
    z: -1.85,
    plcTags: [
      { tag: 'PX_CLAMP_OK', desc: 'Geo-Framing Clamps Locked', nominal: '1 / SAFE' },
      { tag: 'WELD_CTRL', desc: '4-Robot Spot Weld Sync', nominal: 'AUTO' },
      { tag: 'CMM_PASS', desc: 'Structured-Light Gauge Check', nominal: '0.08 mm' },
    ],
  },
  {
    id: 'st-lift-hmi',
    code: 'OP70',
    label: 'Scissor Lift SL-201 HMI',
    zone: 'Turn 1 · Turntable & Scissor Lift',
    equipId: 'lift',
    x: 13.0,
    y: 1.72,
    z: 1.05,
    plcTags: [
      { tag: 'SQ_LIFT_TOP', desc: 'Upper Level Proximity', nominal: 'ACTIVE' },
      { tag: 'HYD_PRESS', desc: 'Hydraulic Cylinder Pressure', nominal: '148 bar' },
      { tag: 'TT_1A_LOCK', desc: 'Turntable Shot-Pin Engaged', nominal: 'LOCKED' },
    ],
  },
  {
    id: 'st-dyno-hmi',
    code: 'OP120',
    label: 'EOL Dyno & ADAS HMI',
    zone: '06 · Fluid Fill, Monsoon & EOL Dyno',
    equipId: 'conveyor',
    x: 1.8,
    y: 1.72,
    z: 14.05,
    plcTags: [
      { tag: 'DYNO_RPM', desc: 'Roller Bed Wheel Sync', nominal: '840 RPM' },
      { tag: 'ADAS_CAL', desc: 'Headlamp & Radar Target', nominal: 'PASS' },
      { tag: 'MONSOON_OK', desc: 'Cabin Leak Sensor Dry', nominal: 'OK' },
    ],
  },
  {
    id: 'st-asrs',
    code: 'OP-ASRS',
    label: 'ASRS P&D Control Desk',
    zone: 'High-Bay ASRS & P&D Spurs',
    equipId: 'asrs',
    x: -4.2,
    y: 1.72,
    z: -6.5,
    plcTags: [
      { tag: 'LAS_X701', desc: 'Aisle Laser Position', nominal: 'CLOSED LOOP' },
      { tag: 'SQ_FORK_HM', desc: 'Shuttle Fork Centered', nominal: 'TRUE' },
      { tag: 'WMS_QUEUE', desc: 'Active Put/Pick Jobs', nominal: '48 SLOTS' },
    ],
  },
  {
    id: 'st-agv',
    code: 'OP80',
    label: 'EV Battery Marriage Dock',
    zone: '04 · EMS & EV Battery Marriage',
    equipId: 'agv',
    x: 5.2,
    y: 1.72,
    z: 2.2,
    plcTags: [
      { tag: 'AGV_ALIGN', desc: 'Laser Docking Tolerance', nominal: '±1.2 mm' },
      { tag: 'TORQ_Z80', desc: 'Underbody Bolt Spindles', nominal: '85 Nm' },
      { tag: 'HV_SAFE', desc: 'HV Interlock Continuity', nominal: 'VERIFIED' },
    ],
  },
  {
    id: 'st-scada',
    code: 'WINCC-01',
    label: 'Mezzanine WinCC SCADA',
    zone: 'NW Mezzanine SCADA Room',
    equipId: 'asrs',
    x: -18.2,
    y: 4.9,
    z: -10.5,
    plcTags: [
      { tag: 'PN_CYCLE', desc: 'PROFINET IRT Cycle Time', nominal: '1.0 ms' },
      { tag: 'FS_F_CPU', desc: 'S7-1516F Safety Checksum', nominal: 'VALID' },
      { tag: 'PLANT_OEE', desc: 'Live Serpentine OEE', nominal: '98.4 %' },
    ],
  },
];

export const WALK_ESTOPS: WalkEstop[] = [
  { id: 'es-corridor', code: 'ES-01', label: 'Central Corridor E-Stop', x: -3.2, z: 1.15 },
  { id: 'es-turn1', code: 'ES-02', label: 'Turn 1 Scissor Lift E-Stop', x: 12.3, z: 0.1 },
  { id: 'es-dyno', code: 'ES-03', label: 'EOL Dyno Walkway E-Stop', x: 3.1, z: 14.3 },
  { id: 'es-mezz', code: 'ES-04', label: 'West Stair Approach E-Stop', x: -16.4, z: -5.4 },
];

export const WALK_SAFETY_CURTAINS: WalkSafetyCurtain[] = [
  { id: 'lc-stamp-in', label: 'ST-101 Stamping Entry Light Curtain', cx: -17.3, cz: -3.8, halfWidthX: 0.72, halfWidthZ: 1.05 },
  { id: 'lc-stamp-out', label: 'ST-101 Stamping Exit Light Curtain', cx: -14.3, cz: -3.8, halfWidthX: 0.72, halfWidthZ: 1.05 },
  { id: 'lc-biw-in', label: 'BW-201 BIW Weld Entry Curtain', cx: -11.4, cz: -3.8, halfWidthX: 0.72, halfWidthZ: 1.05 },
  { id: 'lc-glaze', label: 'TR-501 Glazing Cell Light Curtain', cx: -6.2, cz: 4.2, halfWidthX: 0.72, halfWidthZ: 1.05 },
  { id: 'lc-nut', label: 'TR-501 Wheel Nutrunner Curtain', cx: -9.3, cz: 4.2, halfWidthX: 0.72, halfWidthZ: 1.05 },
];

export const WALK_WAYPOINTS: WalkWaypoint[] = [
  { key: '1', label: 'Main Aisle', pos: [-9.5, 1.72, 0.2], yaw: -Math.PI / 2, pitch: -0.04 },
  { key: '2', label: 'SCADA Mezzanine', pos: [-18.0, 4.9, -10.5], yaw: -Math.PI * 0.68, pitch: -0.14 },
  { key: '3', label: 'ASRS P&D', pos: [-3.8, 1.72, -6.2], yaw: -0.2, pitch: -0.04 },
  { key: '4', label: 'Marriage', pos: [5.2, 1.72, 1.7], yaw: Math.PI, pitch: -0.03 },
  { key: '5', label: 'EOL Dyno', pos: [2.1, 1.72, 15.6], yaw: 0, pitch: -0.03 },
];

export const FAULT_HUNT_POOL: FaultHuntTarget[] = [
  {
    id: 'fh-biw',
    stationId: 'st-biw-hmi',
    stationLabel: 'OP20 · BIW Cell HMI',
    code: 'F204',
    symptom: 'Photo-eye PE-204 debounce mismatch inside BIW framing station.',
    hint: 'Walk to Aisle 1 North Walkway near X = -7.8, Z = -1.85',
    sensorTag: 'I20.4 · PE_BIW_ENTRY',
  },
  {
    id: 'fh-lift',
    stationId: 'st-lift-hmi',
    stationLabel: 'OP70 · Scissor Lift SL-201 HMI',
    code: 'F702',
    symptom: 'Hydraulic proportional valve relief pressure below 135 bar setpoint.',
    hint: 'Walk East along Central Corridor to Turn 1 Lift (X = 13.0, Z = 1.05)',
    sensorTag: 'AI70.2 · HYD_PT_BAR',
  },
  {
    id: 'fh-asrs',
    stationId: 'st-asrs',
    stationLabel: 'ASRS P&D Control Desk',
    code: 'F803',
    symptom: 'Shuttle fork home inductive check missed transition window.',
    hint: 'Walk North to ASRS P&D Spur Corridor (X = -4.2, Z = -6.5)',
    sensorTag: 'I80.1 · SQ_FORK_HM',
  },
  {
    id: 'fh-dyno',
    stationId: 'st-dyno-hmi',
    stationLabel: 'OP120 · EOL Dyno & ADAS HMI',
    code: 'F910',
    symptom: 'Headlamp optical camera calibration handshake timeout.',
    hint: 'Walk South to Aisle 3 EOL Walkway (X = 1.8, Z = 14.05)',
    sensorTag: 'DB120.ADAS_RDY',
  },
  {
    id: 'fh-vfd',
    stationId: 'st-vfd',
    stationLabel: 'VFD Control Cabinet DR-601',
    code: 'F601',
    symptom: 'PROFINET telegram Watchdog warning on Zone 1 conveyor drive.',
    hint: 'Inspect Main VFD Cabinet in Central Corridor (X = -4.5, Z = 0.2)',
    sensorTag: 'IW601 · G120_ZSW1',
  },
];

/**
 * Resolves smooth circle-vs-AABB sliding collision without mutating outer structures.
 * Reuses a module-level tuple to keep per-frame allocations at zero.
 */
const _colResult: [number, number] = [0, 0];

export function resolveWalkCollision(
  nx: number,
  nz: number,
  ny: number,
  radius = WALK_PLAYER_RADIUS
): [number, number] {
  let x = Math.max(WALK_BOUNDS.minX, Math.min(WALK_BOUNDS.maxX, nx));
  let z = Math.max(WALK_BOUNDS.minZ, Math.min(WALK_BOUNDS.maxZ, nz));

  for (let i = 0; i < WALK_COLLIDERS.length; i++) {
    const c = WALK_COLLIDERS[i];
    if (c.minY !== undefined && ny < c.minY) continue;
    if (c.maxY !== undefined && ny > c.maxY) continue;

    const eMinX = c.minX - radius;
    const eMaxX = c.maxX + radius;
    const eMinZ = c.minZ - radius;
    const eMaxZ = c.maxZ + radius;

    if (x > eMinX && x < eMaxX && z > eMinZ && z < eMaxZ) {
      const dLeft = x - eMinX;
      const dRight = eMaxX - x;
      const dTop = z - eMinZ;
      const dBot = eMaxZ - z;
      const m = Math.min(dLeft, dRight, dTop, dBot);

      if (m === dLeft) x = eMinX;
      else if (m === dRight) x = eMaxX;
      else if (m === dTop) z = eMinZ;
      else z = eMaxZ;
    }
  }

  _colResult[0] = x;
  _colResult[1] = z;
  return _colResult;
}

export function findWalkProximity(
  x: number,
  y: number,
  z: number
): {
  zone: WalkZone | null;
  nearestStation: WalkStation | null;
  nearestEstop: WalkEstop | null;
  trippedCurtain: WalkSafetyCurtain | null;
} {
  let zone: WalkZone | null = null;
  for (let i = 0; i < WALK_ZONES.length; i++) {
    const wz = WALK_ZONES[i];
    if (wz.minY !== undefined && y < wz.minY) continue;
    if (wz.maxY !== undefined && y > wz.maxY) continue;
    if (x >= wz.minX && x <= wz.maxX && z >= wz.minZ && z <= wz.maxZ) {
      zone = wz;
      break;
    }
  }

  let nearestStation: WalkStation | null = null;
  let bestStationDistSq = 2.95 * 2.95;
  for (let i = 0; i < WALK_STATIONS.length; i++) {
    const st = WALK_STATIONS[i];
    if (Math.abs(st.y - y) > 2.0) continue;
    const dx = st.x - x;
    const dz = st.z - z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestStationDistSq) {
      bestStationDistSq = dSq;
      nearestStation = st;
    }
  }

  let nearestEstop: WalkEstop | null = null;
  if (y < 2.6) {
    let bestEstopDistSq = 2.15 * 2.15;
    for (let i = 0; i < WALK_ESTOPS.length; i++) {
      const es = WALK_ESTOPS[i];
      const dx = es.x - x;
      const dz = es.z - z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestEstopDistSq) {
        bestEstopDistSq = dSq;
        nearestEstop = es;
      }
    }
  }

  let trippedCurtain: WalkSafetyCurtain | null = null;
  if (y < 2.6) {
    for (let i = 0; i < WALK_SAFETY_CURTAINS.length; i++) {
      const lc = WALK_SAFETY_CURTAINS[i];
      if (
        Math.abs(x - lc.cx) <= lc.halfWidthX &&
        Math.abs(z - lc.cz) <= lc.halfWidthZ
      ) {
        trippedCurtain = lc;
        break;
      }
    }
  }

  return { zone, nearestStation, nearestEstop, trippedCurtain };
}
