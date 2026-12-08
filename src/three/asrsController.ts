import { AsrsRuntimeState } from '../types/industrial';

export interface AsrsSlotCoord {
  index: number;
  bay: number;
  col: number;
  tier: number;
  x: number;
  beamY: number;
  palletTopY: number; // exact Y where pallet base sits on wire decking
  z: number;
}

export const ASRS_CRANE_Z = -10.35;
export const ASRS_RACK_Z = -11.95;
export const ASRS_PD_PICK_Z = -8.75;
export const ASRS_PD_EDGE_Z = -7.55;
export const ASRS_INFEED_X = -8.5;
export const ASRS_OUTFEED_X = 8.5;
export const ASRS_FORK_RACK_Z = -1.6;
export const ASRS_FORK_PD_Z = 1.6;
export const ASRS_PD_ROLLER_TOP_Y = 0.972;
export const ASRS_FORK_THICKNESS_TOP = 0.16;

const BAY_XS = [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5];
const SLOT_OFFSETS = [-0.96, 0.96];
const TIER_YS = [0.85, 2.35, 3.85, 5.35];

export const ASRS_SLOTS: AsrsSlotCoord[] = (() => {
  const slots: AsrsSlotCoord[] = [];
  let idx = 0;
  for (let b = 0; b < BAY_XS.length; b++) {
    for (let t = 0; t < TIER_YS.length; t++) {
      for (let c = 0; c < SLOT_OFFSETS.length; c++) {
        slots.push({
          index: idx++,
          bay: b,
          col: c,
          tier: t,
          x: BAY_XS[b] + SLOT_OFFSETS[c],
          beamY: TIER_YS[t],
          palletTopY: TIER_YS[t] + 0.055,
          z: ASRS_RACK_Z,
        });
      }
    }
  }
  return slots;
})();

export function createInitialOccupiedSlots(): boolean[] {
  // ~56% initial occupancy (27 filled, 21 visibly empty bays across all 4 tiers)
  return ASRS_SLOTS.map((slot) => {
    const hash = (slot.bay * 7 + slot.tier * 5 + slot.col * 3) % 11;
    return hash < 6;
  });
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function pickRandomIndex(occupied: boolean[], wantOccupied: boolean, avoidIndex?: number | null): number {
  const candidates: number[] = [];
  for (let i = 0; i < occupied.length; i++) {
    if (occupied[i] === wantOccupied && i !== avoidIndex) {
      candidates.push(i);
    }
  }
  if (candidates.length === 0) {
    for (let i = 0; i < occupied.length; i++) {
      if (occupied[i] === wantOccupied) candidates.push(i);
    }
  }
  if (candidates.length === 0) return 0;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export type AsrsStepId =
  | 'INFEED_CONVEY'
  | 'TRAVEL_TO_INFEED'
  | 'EXTEND_INFEED'
  | 'LIFT_INFEED'
  | 'RETRACT_INFEED'
  | 'TRAVEL_TO_PUT'
  | 'EXTEND_PUT'
  | 'LOWER_PUT'
  | 'RETRACT_PUT'
  | 'TRAVEL_TO_GET'
  | 'EXTEND_GET'
  | 'LIFT_GET'
  | 'RETRACT_GET'
  | 'TRAVEL_TO_OUTFEED'
  | 'EXTEND_OUTFEED'
  | 'LOWER_OUTFEED'
  | 'RETRACT_OUTFEED'
  | 'OUTFEED_CONVEY';

export interface AsrsController {
  step: AsrsStepId;
  stepTimer: number;
  stepDuration: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  craneX: number;
  hoistY: number;
  forkZ: number;
  occupied: boolean[];
  putIdx: number;
  getIdx: number;
  craneCarrying: boolean;
  infeedVisible: boolean;
  infeedZ: number;
  infeedScale: number;
  outfeedVisible: boolean;
  outfeedZ: number;
  outfeedScale: number;
}

export function createAsrsController(): AsrsController {
  const occupied = createInitialOccupiedSlots();
  const putIdx = pickRandomIndex(occupied, false);
  const getIdx = pickRandomIndex(occupied, true);
  return {
    step: 'INFEED_CONVEY',
    stepTimer: 0,
    stepDuration: 0.9,
    startX: ASRS_INFEED_X,
    startY: ASRS_PD_ROLLER_TOP_Y - ASRS_FORK_THICKNESS_TOP - 0.055,
    targetX: ASRS_INFEED_X,
    targetY: ASRS_PD_ROLLER_TOP_Y - ASRS_FORK_THICKNESS_TOP - 0.055,
    craneX: ASRS_INFEED_X,
    hoistY: ASRS_PD_ROLLER_TOP_Y - ASRS_FORK_THICKNESS_TOP - 0.055,
    forkZ: 0,
    occupied,
    putIdx,
    getIdx,
    craneCarrying: false,
    infeedVisible: true,
    infeedZ: ASRS_PD_EDGE_Z,
    infeedScale: 0,
    outfeedVisible: false,
    outfeedZ: ASRS_PD_PICK_Z,
    outfeedScale: 1,
  };
}

export function stepAsrsController(ctrl: AsrsController, dt: number): AsrsRuntimeState {
  const pdLowY = ASRS_PD_ROLLER_TOP_Y - ASRS_FORK_THICKNESS_TOP - 0.055; // 0.757
  const pdContactY = ASRS_PD_ROLLER_TOP_Y - ASRS_FORK_THICKNESS_TOP; // 0.812
  const pdHighY = ASRS_PD_ROLLER_TOP_Y - ASRS_FORK_THICKNESS_TOP + 0.12; // 0.932

  const enterStep = (next: AsrsStepId, duration: number) => {
    ctrl.step = next;
    ctrl.stepTimer = 0;
    ctrl.stepDuration = Math.max(0.25, duration);
    ctrl.startX = ctrl.craneX;
    ctrl.startY = ctrl.hoistY;
  };

  ctrl.stepTimer += dt;
  const rawU = Math.min(1, ctrl.stepTimer / ctrl.stepDuration);
  const u = smoothstep(rawU);

  switch (ctrl.step) {
    case 'INFEED_CONVEY': {
      ctrl.infeedVisible = true;
      ctrl.infeedZ = ASRS_PD_EDGE_Z + (ASRS_PD_PICK_Z - ASRS_PD_EDGE_Z) * u;
      ctrl.infeedScale = Math.min(1, rawU * 4);
      ctrl.craneX = ctrl.startX + (ASRS_INFEED_X - ctrl.startX) * u;
      ctrl.hoistY = ctrl.startY + (pdLowY - ctrl.startY) * u;
      ctrl.forkZ = 0;
      if (rawU >= 1) {
        ctrl.infeedZ = ASRS_PD_PICK_Z;
        ctrl.infeedScale = 1;
        enterStep('EXTEND_INFEED', 0.55);
      }
      break;
    }

    case 'TRAVEL_TO_INFEED': {
      ctrl.craneX = ctrl.startX + (ASRS_INFEED_X - ctrl.startX) * u;
      ctrl.hoistY = ctrl.startY + (pdLowY - ctrl.startY) * u;
      if (rawU >= 1) enterStep('EXTEND_INFEED', 0.55);
      break;
    }

    case 'EXTEND_INFEED': {
      ctrl.forkZ = ASRS_FORK_PD_Z * u;
      if (rawU >= 1) {
        ctrl.forkZ = ASRS_FORK_PD_Z;
        enterStep('LIFT_INFEED', 0.45);
      }
      break;
    }

    case 'LIFT_INFEED': {
      ctrl.hoistY = pdLowY + (pdHighY - pdLowY) * u;
      // Seamless mechanical handover exact at roller-fork contact height
      if (ctrl.hoistY >= pdContactY && ctrl.infeedVisible) {
        ctrl.infeedVisible = false;
        ctrl.craneCarrying = true;
      }
      if (rawU >= 1) {
        ctrl.hoistY = pdHighY;
        enterStep('RETRACT_INFEED', 0.55);
      }
      break;
    }

    case 'RETRACT_INFEED': {
      ctrl.forkZ = ASRS_FORK_PD_Z * (1 - u);
      if (rawU >= 1) {
        ctrl.forkZ = 0;
        const putSlot = ASRS_SLOTS[ctrl.putIdx];
        const putHighY = putSlot.palletTopY - ASRS_FORK_THICKNESS_TOP + 0.11;
        ctrl.targetX = putSlot.x;
        ctrl.targetY = putHighY;
        const distT = Math.max(
          0.95,
          Math.abs(putSlot.x - ctrl.craneX) / 5.2,
          Math.abs(putHighY - ctrl.hoistY) / 2.4
        );
        enterStep('TRAVEL_TO_PUT', distT);
      }
      break;
    }

    case 'TRAVEL_TO_PUT': {
      ctrl.craneX = ctrl.startX + (ctrl.targetX - ctrl.startX) * u;
      ctrl.hoistY = ctrl.startY + (ctrl.targetY - ctrl.startY) * u;
      if (rawU >= 1) {
        ctrl.craneX = ctrl.targetX;
        ctrl.hoistY = ctrl.targetY;
        enterStep('EXTEND_PUT', 0.55);
      }
      break;
    }

    case 'EXTEND_PUT': {
      ctrl.forkZ = ASRS_FORK_RACK_Z * u;
      if (rawU >= 1) {
        ctrl.forkZ = ASRS_FORK_RACK_Z;
        enterStep('LOWER_PUT', 0.45);
      }
      break;
    }

    case 'LOWER_PUT': {
      const putSlot = ASRS_SLOTS[ctrl.putIdx];
      const putHighY = putSlot.palletTopY - ASRS_FORK_THICKNESS_TOP + 0.11;
      const putContactY = putSlot.palletTopY - ASRS_FORK_THICKNESS_TOP;
      const putLowY = putContactY - 0.055;
      ctrl.hoistY = putHighY + (putLowY - putHighY) * u;
      if (ctrl.hoistY <= putContactY && ctrl.craneCarrying) {
        ctrl.craneCarrying = false;
        ctrl.occupied[ctrl.putIdx] = true;
      }
      if (rawU >= 1) {
        ctrl.hoistY = putLowY;
        enterStep('RETRACT_PUT', 0.5);
      }
      break;
    }

    case 'RETRACT_PUT': {
      ctrl.forkZ = ASRS_FORK_RACK_Z * (1 - u);
      if (rawU >= 1) {
        ctrl.forkZ = 0;
        ctrl.getIdx = pickRandomIndex(ctrl.occupied, true, ctrl.putIdx);
        const getSlot = ASRS_SLOTS[ctrl.getIdx];
        const getLowY = getSlot.palletTopY - ASRS_FORK_THICKNESS_TOP - 0.055;
        ctrl.targetX = getSlot.x;
        ctrl.targetY = getLowY;
        const distT = Math.max(
          0.95,
          Math.abs(getSlot.x - ctrl.craneX) / 5.2,
          Math.abs(getLowY - ctrl.hoistY) / 2.4
        );
        enterStep('TRAVEL_TO_GET', distT);
      }
      break;
    }

    case 'TRAVEL_TO_GET': {
      ctrl.craneX = ctrl.startX + (ctrl.targetX - ctrl.startX) * u;
      ctrl.hoistY = ctrl.startY + (ctrl.targetY - ctrl.startY) * u;
      if (rawU >= 1) {
        ctrl.craneX = ctrl.targetX;
        ctrl.hoistY = ctrl.targetY;
        enterStep('EXTEND_GET', 0.55);
      }
      break;
    }

    case 'EXTEND_GET': {
      ctrl.forkZ = ASRS_FORK_RACK_Z * u;
      if (rawU >= 1) {
        ctrl.forkZ = ASRS_FORK_RACK_Z;
        enterStep('LIFT_GET', 0.45);
      }
      break;
    }

    case 'LIFT_GET': {
      const getSlot = ASRS_SLOTS[ctrl.getIdx];
      const getContactY = getSlot.palletTopY - ASRS_FORK_THICKNESS_TOP;
      const getLowY = getContactY - 0.055;
      const getHighY = getContactY + 0.11;
      ctrl.hoistY = getLowY + (getHighY - getLowY) * u;
      if (ctrl.hoistY >= getContactY && !ctrl.craneCarrying) {
        ctrl.occupied[ctrl.getIdx] = false;
        ctrl.craneCarrying = true;
      }
      if (rawU >= 1) {
        ctrl.hoistY = getHighY;
        enterStep('RETRACT_GET', 0.55);
      }
      break;
    }

    case 'RETRACT_GET': {
      ctrl.forkZ = ASRS_FORK_RACK_Z * (1 - u);
      if (rawU >= 1) {
        ctrl.forkZ = 0;
        ctrl.targetX = ASRS_OUTFEED_X;
        ctrl.targetY = pdHighY;
        const distT = Math.max(
          0.95,
          Math.abs(ASRS_OUTFEED_X - ctrl.craneX) / 5.2,
          Math.abs(pdHighY - ctrl.hoistY) / 2.4
        );
        enterStep('TRAVEL_TO_OUTFEED', distT);
      }
      break;
    }

    case 'TRAVEL_TO_OUTFEED': {
      ctrl.craneX = ctrl.startX + (ctrl.targetX - ctrl.startX) * u;
      ctrl.hoistY = ctrl.startY + (ctrl.targetY - ctrl.startY) * u;
      if (rawU >= 1) {
        ctrl.craneX = ASRS_OUTFEED_X;
        ctrl.hoistY = pdHighY;
        enterStep('EXTEND_OUTFEED', 0.55);
      }
      break;
    }

    case 'EXTEND_OUTFEED': {
      ctrl.forkZ = ASRS_FORK_PD_Z * u;
      if (rawU >= 1) {
        ctrl.forkZ = ASRS_FORK_PD_Z;
        enterStep('LOWER_OUTFEED', 0.45);
      }
      break;
    }

    case 'LOWER_OUTFEED': {
      ctrl.hoistY = pdHighY + (pdLowY - pdHighY) * u;
      if (ctrl.hoistY <= pdContactY && ctrl.craneCarrying) {
        ctrl.craneCarrying = false;
        ctrl.outfeedVisible = true;
        ctrl.outfeedZ = ASRS_PD_PICK_Z;
        ctrl.outfeedScale = 1;
      }
      if (rawU >= 1) {
        ctrl.hoistY = pdLowY;
        enterStep('RETRACT_OUTFEED', 0.45);
      }
      break;
    }

    case 'RETRACT_OUTFEED': {
      ctrl.forkZ = ASRS_FORK_PD_Z * (1 - u);
      if (rawU >= 1) {
        ctrl.forkZ = 0;
        enterStep('OUTFEED_CONVEY', 0.95);
      }
      break;
    }

    case 'OUTFEED_CONVEY': {
      ctrl.outfeedVisible = true;
      ctrl.outfeedZ = ASRS_PD_PICK_Z + (ASRS_PD_EDGE_Z - ASRS_PD_PICK_Z) * u;
      ctrl.outfeedScale = rawU > 0.72 ? 1 - smoothstep((rawU - 0.72) / 0.28) : 1;

      // Return crane back toward INFEED while next pallet feeds in
      ctrl.craneX = ctrl.startX + (ASRS_INFEED_X - ctrl.startX) * u;
      ctrl.hoistY = ctrl.startY + (pdLowY - ctrl.startY) * u;

      if (rawU >= 1) {
        ctrl.outfeedVisible = false;
        ctrl.putIdx = pickRandomIndex(ctrl.occupied, false);
        ctrl.infeedVisible = true;
        ctrl.infeedZ = ASRS_PD_EDGE_Z;
        ctrl.infeedScale = 0;
        enterStep('INFEED_CONVEY', 0.9);
      }
      break;
    }
  }

  return {
    phaseName: ctrl.step,
    occupiedSlots: [...ctrl.occupied],
    craneCarryingLoad: ctrl.craneCarrying,
    infeedVisible: ctrl.infeedVisible,
    infeedZ: ctrl.infeedZ,
    infeedScale: ctrl.infeedScale,
    outfeedVisible: ctrl.outfeedVisible,
    outfeedZ: ctrl.outfeedZ,
    outfeedScale: ctrl.outfeedScale,
    putTargetIndex: ctrl.putIdx,
    getTargetIndex: ctrl.getIdx,
  };
}
