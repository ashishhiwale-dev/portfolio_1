import { ASRS_SLOTS, AsrsController } from '../three/asrsController';
import {
  SERPENTINE_CAR_COUNT,
  SERPENTINE_Y_EMS,
  SERPENTINE_Y_LOW,
  SerpentineCarPose,
  SerpentinePlantHandles,
  evaluateSerpentinePath,
} from '../three/serpentinePlant';
import { VehicleBuildStage } from '../three/simreadyCar';

export type SfcActionQualifier = 'N' | 'S' | 'L' | 'D';

export type EquipmentSfcId =
  | 'conveyor'
  | 'lift'
  | 'turntable'
  | 'ems'
  | 'popup'
  | 'agv'
  | 'asrs';

export interface SfcStepAction {
  qualifier: SfcActionQualifier;
  tag: string;
  hwAddr: string;
  detail: string;
}

export interface EquipmentSfcStep {
  stepId: string;
  isInitial?: boolean;
  zoneTag: string;
  title: string;
  actions: SfcStepAction[];
  transitionId: string;
  transitionCondition: string;
  interlocks: string[];
  sensorLabel: string;
}

export interface EquipmentSfcDefinition {
  id: EquipmentSfcId;
  shortLabel: string;
  fbName: string;
  title: string;
  plcCpu: string;
  hardwareSpec: string;
  loopTargetLabel: string;
  steps: EquipmentSfcStep[];
}

export interface EquipmentSfcRuntimeSnapshot {
  id: EquipmentSfcId;
  activeStepIndex: number;
  stepProgress: number;
  stepElapsedSec: number;
  stepTargetSec: number;
  activeTransitionMet: boolean;
  liveMeasuredValue: string;
  unitStatusTag: string;
  busStatus: string;
}

export interface SpecificSfcSnapshot {
  equipId: EquipmentSfcId;
  unitId: string;
  definition: EquipmentSfcDefinition;
  runtime: EquipmentSfcRuntimeSnapshot;
}

export interface AllEquipmentSfcSnapshot {
  p: number;
  activeForCar: EquipmentSfcId;
  activeUnit: SpecificSfcSnapshot;
  carPose: {
    x: number;
    y: number;
    z: number;
    rotYDeg: number;
    stage: VehicleBuildStage;
    onSkid: boolean;
    beamsActive: boolean;
    wheelSpinRate: number;
  };
  equipments: Record<EquipmentSfcId, EquipmentSfcRuntimeSnapshot>;
}

export const SERPENTINE_CYCLE_SECONDS = 64.0;

export const EQUIPMENT_SFC_ORDER: EquipmentSfcId[] = [
  'conveyor',
  'lift',
  'turntable',
  'ems',
  'agv',
  'popup',
  'asrs',
];

export const EQUIPMENT_SFC_DEFS: Record<EquipmentSfcId, EquipmentSfcDefinition> = {
  conveyor: {
    id: 'conveyor',
    shortLabel: 'CONV',
    fbName: 'FB_CV_ZONE_ZPA',
    title: 'Zero-Pressure Zone Roller Conveyor',
    plcCpu: 'CPU 1516F-3 PN/DP · PROFINET IRT',
    hardwareSpec: 'SEW MOVIGEAR MGF-2 · Grooved Steel Rollers',
    loopTargetLabel: 'WAIT NEXT SKID INFEED (ZPA)',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'ZONE IDLE · READY',
        title: 'Wait Upstream Handshake & Verify Zone Clear',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_MGF_HOLD_BRK',
            hwAddr: 'DO0.0',
            detail: 'Motor brake engaged, photoeye PE_ENTRY = 0, PE_EXIT = 0',
          },
          {
            qualifier: 'S',
            tag: 'ZPA_ZONE_FREE',
            hwAddr: 'PN_BIT0',
            detail: 'Assert ready-to-receive flag to upstream zone PLC',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'PE_UPSTREAM_RDY AND NOT PE_ZONE_OCC AND STO_OK',
        interlocks: ['STO_CH1_OK', 'VFD_RDY', 'E_STOP_CLR'],
        sensorLabel: 'BELT SPEED',
      },
      {
        stepId: 'S01',
        zoneTag: 'INFEED CAPTURE',
        title: 'Upstream Skid Detect & Zero-Pressure Reserve',
        actions: [
          {
            qualifier: 'N',
            tag: 'TON_PE_DEBOUNCE',
            hwAddr: 'I10.0',
            detail: 'Optical diffuse sensor detects leading skid edge (50 ms)',
          },
          {
            qualifier: 'S',
            tag: 'ZPA_ZONE_RSVD',
            hwAddr: 'M20.1',
            detail: 'Lock zone token so trailing carrier holds upstream',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'PE_ENTRY_DB AND DS_ZONE_PERM AND DRV_NO_FLT',
        interlocks: ['ANTI_COLLISION', 'SKID_WIDTH_OK', 'PN_IRT_SYNC'],
        sensorLabel: 'LINE CURRENT',
      },
      {
        stepId: 'S02',
        zoneTag: 'VFD RAMP-UP',
        title: 'SEW MOVIGEAR VFD Soft-Start Acceleration',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_VFD_RUN_FWD',
            hwAddr: 'PQW256',
            detail: 'Release holding brake & ramp 0 -> 50 Hz (1.20 m/s)',
          },
          {
            qualifier: 'L',
            tag: 'T_ACCEL_SUPV',
            hwAddr: 'T202',
            detail: 'Monitor motor torque ripple < 125% rated during launch',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'VFD_AT_NOMINAL_SPD AND ENC_PULSE_VALID',
        interlocks: ['BRK_OPEN_FB', 'THM_OK', 'DRIVE_SLIP_OK'],
        sensorLabel: 'VFD FREQ',
      },
      {
        stepId: 'S03',
        zoneTag: 'ZONE TRANSFER',
        title: 'Synchronized Pitch Travel Across Roller Bed',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_ZONE_CONST_SPD',
            hwAddr: 'G120.PV',
            detail: 'Closed-loop roller velocity control + encoder watch',
          },
          {
            qualifier: 'N',
            tag: 'MES_SKID_TRACK',
            hwAddr: 'RFID_RD',
            detail: 'Read carrier UHF tag & stream live station offset',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'PE_SLOW_APPROACH OR (ZONE_POS >= PITCH_SLOW)',
        interlocks: ['RFID_CRC_OK', 'CURTAIN_MUTE', 'TORQ_NOM'],
        sensorLabel: 'LINE SPEED',
      },
      {
        stepId: 'S04',
        zoneTag: 'CREEP & STOP',
        title: 'Deceleration Ramp & Precision Datum Stop',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_VFD_CREEP_12HZ',
            hwAddr: 'PQW256',
            detail: 'Drop setpoint to 12 Hz creep at PE_SLOW window',
          },
          {
            qualifier: 'S',
            tag: 'Q_BRK_CLAMP_STOP',
            hwAddr: 'DO0.1',
            detail: 'Engage spring-applied brake on PE_STOP rising edge',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'PE_STOP_CTR AND VFD_ZERO_SPD AND DS_FREE',
        interlocks: ['POS_TOL_2MM', 'STOP_PIN_RDY', 'ZPA_DS_CLR'],
        sensorLabel: 'STOP OFFSET',
      },
      {
        stepId: 'S05',
        zoneTag: 'DISCHARGE',
        title: 'Downstream Zone Handshake & Carrier Handoff',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_VFD_DISCHARGE',
            hwAddr: 'DO0.2',
            detail: 'Drive carrier across boundary to downstream unit',
          },
          {
            qualifier: 'S',
            tag: 'RST_ZONE_TOKEN',
            hwAddr: 'M20.1',
            detail: 'Clear zone occupied latch once tail clears PE_EXIT',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE_EXIT AND DS_ACK_RECEIVED',
        interlocks: ['DS_CAPTURED', 'ZONE_EMPTY', 'CYCLE_OK'],
        sensorLabel: 'HANDSHAKE',
      },
    ],
  },

  lift: {
    id: 'lift',
    shortLabel: 'LIFT',
    fbName: 'FB_SL201_SCISSOR',
    title: 'Hydraulic Scissor Lift SL-201 (+0.92 -> +1.92 m)',
    plcCpu: 'CPU 1516F-3 PN/DP · F-Safety Block',
    hardwareSpec: 'Twin HPU Cylinders + Linear Magnetostrictive Enc.',
    loopTargetLabel: 'READY AT BOTTOM DATUM (+0.92 m)',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'HOME BOTTOM +0.92m',
        title: 'Parked at Lower Datum & HPU Standby',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y201_HPU_BYPASS',
            hwAddr: 'DO4.0',
            detail: 'Tank unload valve open, standby manifold @ 28 bar',
          },
          {
            qualifier: 'N',
            tag: 'SQ_BTM_DATUM',
            hwAddr: 'DI4.0',
            detail: 'Confirm lower inductive stop switches active',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'SQ_BTM_OK AND TT1A_UNLOAD_REQ AND NOT PE_LIFT_OCC',
        interlocks: ['SKIRT_EDGE_OK', 'OIL_TEMP_42C', 'E_STOP_SL201'],
        sensorLabel: 'DECK ELEV',
      },
      {
        stepId: 'S01',
        zoneTag: 'LOAD ROLL-IN',
        title: 'Drive Deck Rollers & Capture Vehicle Skid',
        actions: [
          {
            qualifier: 'N',
            tag: 'M201_DECK_ROLL_IN',
            hwAddr: 'G120_SL',
            detail: 'Synchronize deck rollers with Turn 1A discharge speed',
          },
          {
            qualifier: 'S',
            tag: 'PE201_SKID_CTR',
            hwAddr: 'DI4.2',
            detail: 'Stop rollers cleanly when skid centers on deck',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'PE201_SKID_CTR AND NOT PE201_OVERHANG',
        interlocks: ['DECK_STOP_BRK', 'SKID_CENTER_OK', 'TT1A_CLEAR'],
        sensorLabel: 'SKID POS',
      },
      {
        stepId: 'S02',
        zoneTag: 'CHOCK & MUTE',
        title: 'Extend Wheel Chock Pins & Arm Safety Locks',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y202_PIN_LOCK',
            hwAddr: 'DO4.3',
            detail: 'Engage front/rear mechanical skid stop pins',
          },
          {
            qualifier: 'N',
            tag: 'F_LC201_ENABLE',
            hwAddr: 'F_DI10',
            detail: 'Verify vertical travel shaft clear of personnel',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'SQ202_PINS_LOCKED AND F_CURTAIN_HEALTHY',
        interlocks: ['PINS_EXTENDED', 'HOSE_BURST_OK', 'DOOR_INTLK'],
        sensorLabel: 'CHOCK PIN',
      },
      {
        stepId: 'S03',
        zoneTag: 'PROPORTIONAL RAISE',
        title: 'HPU Proportional Valve Elevation (+0.92 -> +1.92 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'AQ201_PROP_UP',
            hwAddr: 'AO2.0',
            detail: 'Ramp proportional flow 4-20 mA, S-curve accel/decel',
          },
          {
            qualifier: 'L',
            tag: 'HPU_PRESS_MON',
            hwAddr: 'PI201',
            detail: 'Regulate lift manifold @ 165 bar across twin rams',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'ABS(ENC_Y - 1.920) <= 0.002 AND SQ_TOP_ZONE',
        interlocks: ['LEVEL_SYNC_OK', 'PRESS_LT_210B', 'SCISSOR_SYNC'],
        sensorLabel: 'HPU PRESS',
      },
      {
        stepId: 'S04',
        zoneTag: 'TOP PAWL LOCK',
        title: 'Engage Upper Mechanical Pawl & Request TT-1B',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y204_TOP_PAWL_IN',
            hwAddr: 'DO4.5',
            detail: 'Lock mechanical rest pawls at +1.92 m EMS datum',
          },
          {
            qualifier: 'S',
            tag: 'SL201_AT_TOP_RDY',
            hwAddr: 'PN_BIT4',
            detail: 'Signal Turn 1B turntable ready for elevated transfer',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'SQ204_PAWL_LOCKED AND TT1B_READY_IN',
        interlocks: ['HEIGHT_1_92M', 'PAWL_SEATED', 'TT1B_AT_NEG90'],
        sensorLabel: 'DATUM ERR',
      },
      {
        stepId: 'S05',
        zoneTag: 'UNLOAD ROLL-OUT',
        title: 'Retract Chocks & Transfer Skid onto Turn 1B',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y202_PIN_RLS',
            hwAddr: 'DO4.4',
            detail: 'Retract deck chock pins & open exit interlock',
          },
          {
            qualifier: 'N',
            tag: 'M201_DECK_ROLL_OUT',
            hwAddr: 'G120_SL',
            detail: 'Drive elevated deck rollers south toward TT-1B',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE201_SKID_CTR AND TT1B_SKID_CAPTURED',
        interlocks: ['EXIT_CLEAR', 'TT1B_LOCKED', 'NO_LOAD_ON_DECK'],
        sensorLabel: 'ROLL OUT',
      },
      {
        stepId: 'S06',
        zoneTag: 'RETURN LOWER',
        title: 'Release Pawls & Proportional Lower to +0.92 m',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y204_PAWL_OUT',
            hwAddr: 'DO4.6',
            detail: 'Retract upper safety pawls on unloaded deck',
          },
          {
            qualifier: 'N',
            tag: 'AQ201_PROP_DN',
            hwAddr: 'AO2.1',
            detail: 'Controlled gravity return via proportional bleed valve',
          },
        ],
        transitionId: 'T06',
        transitionCondition: 'SQ_BTM_DATUM AND ENC_Y <= 0.925',
        interlocks: ['DECK_EMPTY', 'SKIRT_SAFE_OK', 'READY_NEXT'],
        sensorLabel: 'DECK ELEV',
      },
    ],
  },

  turntable: {
    id: 'turntable',
    shortLabel: 'TURN',
    fbName: 'FB_TT_PROFINET_90',
    title: 'PROFINET Servo Rotary Turntable (TT-1A / 1B / 2B)',
    plcCpu: 'CPU 1516F-3 PN/DP · SINAMICS S120',
    hardwareSpec: 'Servo Ring-Gear + Pneumatic Shot-Bolt Index',
    loopTargetLabel: 'HOME INDEX 0° READY',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'HOME 0° LOCKED',
        title: 'Turntable Aligned at Infeed Axis & Shot-Bolt In',
        actions: [
          {
            qualifier: 'N',
            tag: 'SQ_TT_BOLT_0DEG',
            hwAddr: 'DI6.0',
            detail: 'Hardened index shot-bolt seated at 0.0° receiving port',
          },
          {
            qualifier: 'S',
            tag: 'TT_RDY_RECEIVE',
            hwAddr: 'PN_BIT8',
            detail: 'Advertise infeed permission to upstream conveyor',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'SQ_BOLT_IN AND US_DISCHARGE_REQ AND NOT PE_TT_OCC',
        interlocks: ['S120_STO_OK', 'RING_GREASE_OK', 'E_STOP_TT'],
        sensorLabel: 'SLEW ANGLE',
      },
      {
        stepId: 'S01',
        zoneTag: 'SKID LOAD & CENTER',
        title: 'Run Table Rollers & Capture Carrier at Center',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_TT_ROLL_IN',
            hwAddr: 'G120_TT',
            detail: 'Index skid smoothly onto circular turntable bridge',
          },
          {
            qualifier: 'S',
            tag: 'PE_TT_CENTER_LOCK',
            hwAddr: 'DI6.2',
            detail: 'Confirm both front/rear overhang sensors clear',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'PE_TT_CTR AND NOT PE_OVERHANG_F AND NOT PE_OVERHANG_R',
        interlocks: ['OVERSHOOT_CLR', 'BRAKE_HOLD_ON', 'BOLT_LOCKED'],
        sensorLabel: 'CENTER PE',
      },
      {
        stepId: 'S02',
        zoneTag: 'SHOT-BOLT UNLATCH',
        title: 'Retract Pneumatic Index Pin Before Slew',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_TT_BOLT_OUT',
            hwAddr: 'DO6.1',
            detail: 'Vent lock side & pressurize retract cylinder (6 bar)',
          },
          {
            qualifier: 'L',
            tag: 'T_BOLT_WATCH',
            hwAddr: 'T601',
            detail: 'Timeout guard 1.2 s for clean pin extraction',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'SQ_BOLT_RETRACTED AND NOT SQ_BOLT_SEATED',
        interlocks: ['AIR_6BAR_OK', 'ROLLERS_STOPPED', 'PERIM_CLR'],
        sensorLabel: 'AIR PRESS',
      },
      {
        stepId: 'S03',
        zoneTag: 'S120 SERVO SLEW -90°',
        title: 'Closed-Loop SINAMICS S120 90° Rotation',
        actions: [
          {
            qualifier: 'N',
            tag: 'MC_MOVEABS_NEG90',
            hwAddr: 'S120_TEL111',
            detail: 'Execute 90.0° slew profile @ 38.0 deg/s with cam sync',
          },
          {
            qualifier: 'N',
            tag: 'ABS_ENC_VERIFY',
            hwAddr: 'SSI_CH1',
            detail: 'Dual-channel absolute rotary encoder position feedback',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'MC_DONE AND ABS(ACT_DEG - TARGET_DEG) < 0.08',
        interlocks: ['FOLLOW_ERR_OK', 'TORQ_LT_80PCT', 'FENCE_CLOSED'],
        sensorLabel: 'SLEW ANGLE',
      },
      {
        stepId: 'S04',
        zoneTag: 'SHOT-BOLT LOCK -90°',
        title: 'Engage Output Port Shot-Bolt & Hold Position',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_TT_BOLT_IN',
            hwAddr: 'DO6.2',
            detail: 'Fire index bolt into hardened -90° bushing',
          },
          {
            qualifier: 'S',
            tag: 'TT_ALIGNED_OUT',
            hwAddr: 'PN_BIT9',
            detail: 'Signal downstream lift / aisle ready for roll-out',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'SQ_BOLT_SEATED AND DS_ZONE_READY',
        interlocks: ['BOLT_SEATED_90', 'DS_GATE_OPEN', 'ENC_ZERO_VEL'],
        sensorLabel: 'BOLT STATE',
      },
      {
        stepId: 'S05',
        zoneTag: 'UNLOAD & RETURN 0°',
        title: 'Discharge Skid & Slew Empty Table Back to 0°',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_TT_ROLL_OUT',
            hwAddr: 'G120_TT',
            detail: 'Transfer vehicle onto exit conveyor or EMS pickup',
          },
          {
            qualifier: 'N',
            tag: 'MC_MOVEABS_HOME',
            hwAddr: 'S120_TEL111',
            detail: 'Once empty, unlatch and slew empty deck back to 0°',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE_TT_CTR AND SQ_BOLT_0DEG',
        interlocks: ['DECK_EMPTY', 'HOME_LOCKED', 'NEXT_RDY'],
        sensorLabel: 'SLEW ANGLE',
      },
    ],
  },

  ems: {
    id: 'ems',
    shortLabel: 'EMS',
    fbName: 'FB_EMS200_CARRIER',
    title: 'Overhead EMS C-Hook & Telescopic Drop Carrier',
    plcCpu: 'CPU 1516F-3 PN/DP · RCoax Leaky Waveguide',
    hardwareSpec: '400V Busbar Monorail + Telescopic Vertical Mast',
    loopTargetLabel: 'RETURN EMPTY CARRIER TO TURN 1B',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'BLOCK WAIT · TT-1B',
        title: 'Carrier Staged at Turn 1B Block (+15.0 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'EMS_400V_BUS_ON',
            hwAddr: 'BUS_400V',
            detail: 'Collector shoes energized, IR anti-collision gap > 3.2 m',
          },
          {
            qualifier: 'N',
            tag: 'DROP_MAST_HOME',
            hwAddr: 'SQ_MAST_UP',
            detail: 'Telescopic cradle retracted to 1.92 m ceiling datum',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'TT1B_AT_NEG180 AND PE_TT1B_BODY AND IR_FRONT_CLR',
        interlocks: ['BUS_400V_OK', 'IR_ANTI_COLL', 'MAST_UPPER_LIM'],
        sensorLabel: 'CARRIER X',
      },
      {
        stepId: 'S01',
        zoneTag: 'C-HOOK PICKUP',
        title: 'Engage Chassis Sills & Verify Load Cell Weight',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_EMS_ARMS_ENG',
            hwAddr: 'EMS_DO1',
            detail: 'Close underbody C-hook pads beneath painted rocker rails',
          },
          {
            qualifier: 'S',
            tag: 'LC_BODY_WEIGHT',
            hwAddr: 'AI_LC01',
            detail: 'Confirm suspended BIW mass > 380 kg & clear skid',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'LC_MASS_KG >= 380 AND TT1B_RELEASE_OK',
        interlocks: ['CRADLE_SEATED', 'CABLE_TENSION', 'BLOCK_CLR'],
        sensorLabel: 'HOOK LOAD',
      },
      {
        stepId: 'S02',
        zoneTag: 'AISLE 2 CRUISE',
        title: 'Traverse Over 3 Underbody Trim Operators (+15.0 -> +7.4 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'EMS_DRV_CRUISE',
            hwAddr: 'SEW_EMS',
            detail: 'Travel west along yellow I-beam @ 1.92 m hook height',
          },
          {
            qualifier: 'N',
            tag: 'PIT_LED_TASK_ON',
            hwAddr: 'DO8.2',
            detail: 'Illuminate underbody pit LED strip & sync operator zone',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'POS_X <= 7.40 AND TECH_ZONES_SIGNED',
        interlocks: ['IR_GAP_OK', 'SWAY_DAMP_ON', 'PIT_ESTOP_OK'],
        sensorLabel: 'CARRIER X',
      },
      {
        stepId: 'S03',
        zoneTag: 'MARRIAGE HOLD @ +5.2m',
        title: 'Brake Lock Above AGV-210 for EV Battery Marriage',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_EMS_POS_BRAKE',
            hwAddr: 'EMS_DO2',
            detail: 'Hold carrier stationary at X = +5.20 m (±1.0 mm)',
          },
          {
            qualifier: 'S',
            tag: 'EMS_MARRIAGE_RDY',
            hwAddr: 'RCOAX_B2',
            detail: 'Grant permission for AGV-210 hydraulic column raise',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'AGV210_BOLT_DONE AND AGV210_COL_RETRACTED',
        interlocks: ['HOLD_BRK_ON', 'AGV_CLEAR_BELOW', 'HV_PACK_OK'],
        sensorLabel: 'POS X / MASS',
      },
      {
        stepId: 'S04',
        zoneTag: 'ADVANCE TO DROP +2.5m',
        title: 'Index Carrier Over Aisle 2 Roller Conveyor Infeed',
        actions: [
          {
            qualifier: 'N',
            tag: 'EMS_DRV_CREEP_X',
            hwAddr: 'SEW_EMS',
            detail: 'Travel west +5.20 m -> +2.50 m above awaiting skid zone',
          },
          {
            qualifier: 'N',
            tag: 'ZPA_CV2_RESERVE',
            hwAddr: 'PN_BIT12',
            detail: 'Verify Aisle 2 roller zone (+2.50 m) is empty & stopped',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'ABS(POS_X - 2.50) <= 0.02 AND CV2_ZONE_FREE',
        interlocks: ['CV2_ROLL_STOP', 'DROP_ZONE_CLR', 'BRK_ENGAGED'],
        sensorLabel: 'CARRIER X',
      },
      {
        stepId: 'S05',
        zoneTag: 'TELESCOPIC DROP',
        title: 'Extend Vertical Telescopic Mast (+1.92 -> +0.975 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_MAST_LOWER',
            hwAddr: 'EMS_HOIST',
            detail: 'Lower inner chrome shafts & C-cradle onto Aisle 2 rollers',
          },
          {
            qualifier: 'L',
            tag: 'LC_ZERO_TENSION',
            hwAddr: 'AI_LC01',
            detail: 'Detect load transfer onto skid cones (mass < 25 kg)',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'MAST_POS_Y <= 0.985 AND LC_MASS_KG < 25',
        interlocks: ['SLING_SLACK_SW', 'SKID_SEATED_PE', 'MAST_SYNC'],
        sensorLabel: 'CRADLE Y',
      },
      {
        stepId: 'S06',
        zoneTag: 'UNHOOK & HOIST HOME',
        title: 'Retract Telescopic Cradle & Clear Aisle 2 Conveyor',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_MAST_HOIST_UP',
            hwAddr: 'EMS_HOIST',
            detail: 'Raise unloaded C-cradle +0.975 m -> +1.92 m ceiling home',
          },
          {
            qualifier: 'S',
            tag: 'CV2_START_PERM',
            hwAddr: 'PN_BIT13',
            detail: 'Release Aisle 2 conveyor to carry car toward Cockpit cell',
          },
        ],
        transitionId: 'T06',
        transitionCondition: 'SQ_MAST_UP AND CV2_SKID_DEPARTED',
        interlocks: ['HOOK_CLEAR_CAR', 'MAST_HOME_OK', 'LOOP_RETURN'],
        sensorLabel: 'CRADLE Y',
      },
    ],
  },

  agv: {
    id: 'agv',
    shortLabel: 'AGV',
    fbName: 'FB_AGV210_MARRIAGE',
    title: 'EV Battery Marriage Lifting AGV (AGV-210)',
    plcCpu: 'SIMATIC IPC · WLAN IWLAN Safety',
    hardwareSpec: '4-Wheel Drive AGV + Hydraulic Telescopic Column',
    loopTargetLabel: 'PARKED HOME @ X=+5.2m CHARGE PAD',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'HOME DOCK +5.2m',
        title: 'Grounded on Track Pad · HV Battery Pack Ready',
        actions: [
          {
            qualifier: 'N',
            tag: 'AGV_COL_HOME_DN',
            hwAddr: 'DI12.0',
            detail: 'Telescopic hydraulic column retracted to +0.62 m datum',
          },
          {
            qualifier: 'N',
            tag: 'PE_PACK_LOADED',
            hwAddr: 'DI12.1',
            detail: '800V pack + rear drive unit seated on yellow cradle',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'EMS_AT_5_2M_HOLD AND PE_PACK_LOADED AND SOC >= 65%',
        interlocks: ['WHEEL_CHOCK_OK', 'LIDAR_ZONE_OK', 'EMS_BRAKE_ON'],
        sensorLabel: 'CRADLE Y',
      },
      {
        stepId: 'S01',
        zoneTag: 'LIDAR & VISION ALIGN',
        title: 'Verify Underbody Datum & Clear Safety Scanner Field',
        actions: [
          {
            qualifier: 'N',
            tag: 'CAM_DATUM_ALIGN',
            hwAddr: 'PROFINET_V',
            detail: 'Optical fiducial check beneath suspended EV rocker rail',
          },
          {
            qualifier: 'N',
            tag: 'SICK_PLS_FIELD',
            hwAddr: 'F_DI14',
            detail: 'Confirm 360° safety LiDAR protective zone unobstructed',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'ABS(DX_MM) <= 1.2 AND F_LIDAR_OK',
        interlocks: ['ALIGN_TOL_OK', 'FLOOR_PAD_FLAT', 'HV_SHIELD_OK'],
        sensorLabel: 'ALIGN ERR',
      },
      {
        stepId: 'S02',
        zoneTag: 'HYDRAULIC LIFT RAISE',
        title: 'Extend Telescopic Column & Guide Rods (+0.62 -> +1.90 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_AGV_COL_UP',
            hwAddr: 'AO4.0',
            detail: 'Extend center ram + twin chrome guide rods smoothly upward',
          },
          {
            qualifier: 'L',
            tag: 'PI_RAM_PRESS',
            hwAddr: 'AI12.2',
            detail: 'Soft-touch seating force control (< 1.8 kN contact)',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'ENC_COL_Y >= 1.88 AND SQ_PACK_SEATED',
        interlocks: ['GUIDE_ROD_SYNC', 'PACK_LEVEL_OK', 'OVERLOAD_CLR'],
        sensorLabel: 'CRADLE Y',
      },
      {
        stepId: 'S03',
        zoneTag: '12-SPINDLE TORQUE',
        title: 'Bolt HV Battery Perimeter & Verify HVIL Continuity',
        actions: [
          {
            qualifier: 'N',
            tag: 'PF_12X_TORQ_58NM',
            hwAddr: 'PN_ATLAS',
            detail: 'Execute 12 perimeter bolts @ 58.0 Nm + angle check',
          },
          {
            qualifier: 'S',
            tag: 'DB100.HV_BATT_LOCK',
            hwAddr: 'DB100.DBX8',
            detail: 'Confirm HV interlock loop closed & latch battery built',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'ALL_12_SPINDLES_OK AND HVIL_LOOP_CLOSED',
        interlocks: ['TORQ_58NM_OK', 'ANGLE_SPEC_OK', 'HVIL_PASS'],
        sensorLabel: 'BOLT TORQ',
      },
      {
        stepId: 'S04',
        zoneTag: 'COLUMN RETRACT',
        title: 'Unclamp Pack Cradle & Lower Telescopic Column Home',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_AGV_COL_DN',
            hwAddr: 'AO4.1',
            detail: 'Retract telescopic ram +1.90 m -> +0.62 m clear of chassis',
          },
          {
            qualifier: 'S',
            tag: 'AGV_CLEAR_EMS',
            hwAddr: 'RCOAX_B3',
            detail: 'Send clear signal to overhead EMS carrier to advance',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'SQ_COL_HOME_DN AND NOT PE_PACK_ON_CRADLE',
        interlocks: ['CRADLE_EMPTY', 'COL_BOTTOM_OK', 'EMS_RELEASED'],
        sensorLabel: 'CRADLE Y',
      },
    ],
  },

  popup: {
    id: 'popup',
    shortLabel: 'POPUP',
    fbName: 'FB_PU301_CHAIN_XFER',
    title: 'Pop-Up 3-Strand Chain & Rotary Transfer PU-301',
    plcCpu: 'CPU 1516F-3 PN/DP · Pneumatic + Servo',
    hardwareSpec: '3-Strand Lift Carriage + 90° Turntable Deck',
    loopTargetLabel: 'CHAINS RETRACTED HOME (-180°)',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'HOME RETRACTED',
        title: 'Chain Strands Below Rollers · Aligned Aisle 2 (-180°)',
        actions: [
          {
            qualifier: 'N',
            tag: 'SQ_PU_DOWN',
            hwAddr: 'DI14.0',
            detail: 'Pneumatic lift carriage down (-12 mm below roller tangent)',
          },
          {
            qualifier: 'N',
            tag: 'SQ_PU_HOME_180',
            hwAddr: 'DI14.1',
            detail: 'Deck aligned with Aisle 2 wheel-cell discharge rollers',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'SQ_PU_DOWN AND PE_PU_ENTRY_TRIG',
        interlocks: ['AIR_6BAR_OK', 'Z_TRACK_CLR', 'STOP_UP'],
        sensorLabel: 'LIFT STROKE',
      },
      {
        stepId: 'S01',
        zoneTag: 'CENTER PE CAPTURE',
        title: 'Roll Wheeled Chassis onto PU-301 Center Stop',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_PU_ROLLER_IN',
            hwAddr: 'G120_PU',
            detail: 'Convey rolling vehicle cleanly onto pop-up plate',
          },
          {
            qualifier: 'S',
            tag: 'PE_PU_CENTERED',
            hwAddr: 'DI14.3',
            detail: 'Brake drive when skid reaches center datum flag',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'PE_PU_CENTERED AND NOT PE_PU_OVERSHOOT',
        interlocks: ['ROLL_STOPPED', 'WHEEL_CLEAR', 'E_STOP_PU'],
        sensorLabel: 'CENTER PE',
      },
      {
        stepId: 'S02',
        zoneTag: 'PNEUMATIC LIFT +120mm',
        title: 'Raise 3-Strand Chain Carriage Above Rollers',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_PU_AIR_RAISE',
            hwAddr: 'DO14.0',
            detail: 'Pressurize twin lift cylinders (+120 mm stroke)',
          },
          {
            qualifier: 'L',
            tag: 'T_PU_SETTLE',
            hwAddr: 'T140',
            detail: 'Stabilize lifted skid across all 3 yellow chain strands',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'SQ_PU_UP_LIMIT AND PRESS_6BAR_OK',
        interlocks: ['CARRIAGE_UP', 'SKID_LEVEL', 'UNLATCH_RDY'],
        sensorLabel: 'LIFT STROKE',
      },
      {
        stepId: 'S03',
        zoneTag: 'ROTARY SLEW -270°',
        title: 'Index Turntable -180° -> -270° Facing Corner Turn 2',
        actions: [
          {
            qualifier: 'N',
            tag: 'MC_PU_SLEW_90',
            hwAddr: 'S120_PU',
            detail: 'Rotate pop-up deck 90° south toward Z-axis bridge',
          },
          {
            qualifier: 'S',
            tag: 'Z_BRIDGE_SYNC',
            hwAddr: 'PN_BIT18',
            detail: 'Reserve Corner Turn 2 Z-conveyor (+4.2 -> +12.2 m)',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'ABS(PU_DEG + 270) < 0.1 AND Z_BRIDGE_FREE',
        interlocks: ['SLEW_DONE', 'Z_BRIDGE_RDY', 'FENCE_SAFE'],
        sensorLabel: 'DECK ANGLE',
      },
      {
        stepId: 'S04',
        zoneTag: 'CHAIN DISCHARGE',
        title: 'Run 3-Strand Transfer Chains South to Corner Bridge',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_PU_CHAIN_RUN',
            hwAddr: 'DO14.2',
            detail: 'Energize triple chain drive to feed rolling car south',
          },
          {
            qualifier: 'S',
            tag: 'CLR_PU_OCCUPIED',
            hwAddr: 'M140.2',
            detail: 'Confirm tail clear of pop-up exit photoeye',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'NOT PE_PU_CENTERED AND Z_BRIDGE_CAPTURED',
        interlocks: ['CHAIN_SYNC', 'EXIT_CLEAR', 'NO_JAM'],
        sensorLabel: 'CHAIN SPD',
      },
      {
        stepId: 'S05',
        zoneTag: 'RETRACT & HOME',
        title: 'Drop Chains -120 mm & Slew Deck Back to -180°',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_PU_AIR_LOWER',
            hwAddr: 'DO14.1',
            detail: 'Exhaust lift cylinders back below roller level',
          },
          {
            qualifier: 'N',
            tag: 'MC_PU_SLEW_HOME',
            hwAddr: 'S120_PU',
            detail: 'Return empty deck to -180° for next wheel-cell exit',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'SQ_PU_DOWN AND SQ_PU_HOME_180',
        interlocks: ['DECK_EMPTY', 'CYL_DOWN', 'HOME_RDY'],
        sensorLabel: 'DECK ANGLE',
      },
    ],
  },

  asrs: {
    id: 'asrs',
    shortLabel: 'ASRS',
    fbName: 'FB_SR701_ASRS_3AXIS',
    title: 'High-Bay 3-Axis ASRS Stacker Crane SR-701',
    plcCpu: 'CPU 1516F-3 PN/DP · Live Warehouse PLC',
    hardwareSpec: '48-Slot High-Bay · X Travel / Y Hoist / Z Shuttle Fork',
    loopTargetLabel: 'CONTINUOUS PUT-AWAY / RETRIEVAL CYCLE',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'INFEED P&D CONVEY',
        title: 'Index KLT Pallet onto Infeed P&D Pick Position',
        actions: [
          {
            qualifier: 'N',
            tag: 'CV_INFEED_RUN_Z',
            hwAddr: 'Q30.0',
            detail: 'Convey incoming pallet Z: -7.55 m -> -8.75 m pick stop',
          },
          {
            qualifier: 'N',
            tag: 'SR_HOME_X_INFEED',
            hwAddr: 'AX_X',
            detail: 'Pre-position mast at X = -8.50 m, hoist Y = 0.76 m',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'PE_INFEED_PICK AND ABS(CRANE_X + 8.50) < 0.02',
        interlocks: ['PALLET_PROFILE', 'AISLE_GATE_OK', 'LASER_DIST_OK'],
        sensorLabel: 'INFEED Z',
      },
      {
        stepId: 'S01',
        zoneTag: 'FORK PICK @ INFEED',
        title: 'Extend Telescopic Fork, Lift & Retract Pallet',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_FORK_Z_EXT_PD',
            hwAddr: 'AX_Z',
            detail: 'Extend shuttle fork +1.60 m under pallet, hoist +175 mm',
          },
          {
            qualifier: 'S',
            tag: 'SR_LOAD_PRESENT',
            hwAddr: 'DI30.4',
            detail: 'Verify pallet seated on fork & retract shuttle to Z=0',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'SQ_FORK_CENTER_Z0 AND PE_FORK_LOADED',
        interlocks: ['FORK_OVERLOAD_OK', 'RACK_CLR', 'INFEED_CLR'],
        sensorLabel: 'FORK Z / Y',
      },
      {
        stepId: 'S02',
        zoneTag: 'DUAL-AXIS TRAVEL PUT',
        title: 'Simultaneous X-Aisle & Y-Hoist Move to Put Bay',
        actions: [
          {
            qualifier: 'N',
            tag: 'MC_CRANE_XY_PUT',
            hwAddr: 'S120_XY',
            detail: 'Laser-guided aisle travel + hoist S-curve to empty bay',
          },
          {
            qualifier: 'N',
            tag: 'LASER_ALIGN_BEAM',
            hwAddr: 'SICK_DME',
            detail: 'Track X millimeter position via optical laser beam',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'ABS(CRANE_X - PUT_X) < 0.01 AND IN_POS_Y',
        interlocks: ['BAY_EMPTY_CHK', 'SWAY_CTRL_ON', 'OPTICAL_VALID'],
        sensorLabel: 'TARGET BAY',
      },
      {
        stepId: 'S03',
        zoneTag: 'RACK DEPOSIT (PUT)',
        title: 'Extend Fork into Rack Slot, Lower & Update WMS',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_FORK_Z_PUT',
            hwAddr: 'AX_Z',
            detail: 'Extend -1.60 m into bay, lower hoist -165 mm onto wire deck',
          },
          {
            qualifier: 'S',
            tag: 'WMS_SLOT_OCC[PUT]',
            hwAddr: 'DB701_WMS',
            detail: 'Commit occupied slot state & retract empty fork to Z=0',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'SQ_FORK_CENTER_Z0 AND NOT PE_FORK_LOADED',
        interlocks: ['RACK_BEAM_CLR', 'SLOT_LATCHED', 'FORK_EMPTY'],
        sensorLabel: 'FORK Z',
      },
      {
        stepId: 'S04',
        zoneTag: 'DUAL-AXIS TRAVEL GET',
        title: 'Travel Unloaded Crane to Selected Retrieval Bay',
        actions: [
          {
            qualifier: 'N',
            tag: 'MC_CRANE_XY_GET',
            hwAddr: 'S120_XY',
            detail: 'Dual-axis seek to lowest-datum pickup height at GET bay',
          },
          {
            qualifier: 'N',
            tag: 'WMS_FETCH_CMD',
            hwAddr: 'OPC_UA',
            detail: 'Verify target slot occupied before fork extension',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'ABS(CRANE_X - GET_X) < 0.01 AND SLOT_OCC[GET]',
        interlocks: ['WMS_ORDER_OK', 'LASER_LOCKED', 'SPEED_ZERO'],
        sensorLabel: 'GET BAY',
      },
      {
        stepId: 'S05',
        zoneTag: 'RACK RETRIEVE (GET)',
        title: 'Extend Fork, Hoist Pallet Off Beam & Retract',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_FORK_Z_GET',
            hwAddr: 'AX_Z',
            detail: 'Extend fork -1.60 m, lift pallet +165 mm off rack beams',
          },
          {
            qualifier: 'S',
            tag: 'WMS_SLOT_FREE[GET]',
            hwAddr: 'DB701_WMS',
            detail: 'Mark rack slot free & center fork load at Z=0',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'SQ_FORK_CENTER_Z0 AND PE_FORK_LOADED',
        interlocks: ['DOUBLE_CHK_OK', 'LOAD_CENTERED', 'BAY_CLEARED'],
        sensorLabel: 'HOIST Y',
      },
      {
        stepId: 'S06',
        zoneTag: 'TRAVEL & DEPOSIT OUTFEED',
        title: 'Carry Retrieved Pallet to Outfeed P&D (+8.50 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'MC_CRANE_OUTFEED',
            hwAddr: 'S120_XY',
            detail: 'Traverse to East Outfeed spur X = +8.50 m & extend +1.60 m',
          },
          {
            qualifier: 'N',
            tag: 'M_HOIST_DROP_PD',
            hwAddr: 'AX_Y',
            detail: 'Lower pallet cleanly onto Outfeed P&D rollers & retract',
          },
        ],
        transitionId: 'T06',
        transitionCondition: 'PE_OUTFEED_SEATED AND SQ_FORK_CENTER_Z0',
        interlocks: ['OUTFEED_CLR', 'LOAD_HANDED_OFF', 'FORK_HOME'],
        sensorLabel: 'CRANE X',
      },
      {
        stepId: 'S07',
        zoneTag: 'OUTFEED CONVEY',
        title: 'Discharge Pallet to Warehouse Loop & Home Crane',
        actions: [
          {
            qualifier: 'N',
            tag: 'CV_OUTFEED_RUN_Z',
            hwAddr: 'Q30.1',
            detail: 'Convey pallet out to AMR / stretch-wrapper spur',
          },
          {
            qualifier: 'N',
            tag: 'SR_RETURN_INFEED',
            hwAddr: 'S120_XY',
            detail: 'Return empty stacker crane toward X = -8.50 m infeed',
          },
        ],
        transitionId: 'T07',
        transitionCondition: 'NOT PE_OUTFEED_OCC AND AT_INFEED_READY',
        interlocks: ['SPUR_FREE', 'CRANE_HOMED', 'CYCLE_COMPLETE'],
        sensorLabel: 'OUTFEED Z',
      },
    ],
  },
};

export type ConveyorUnitId =
  | 'CV-101'
  | 'CV-102'
  | 'CV-103'
  | 'CV-201'
  | 'CV-202'
  | 'CV-301';

export type TurntableUnitId = 'TT-1A' | 'TT-1B' | 'TT-2B';

export const CONVEYOR_UNIT_DEFS: Record<ConveyorUnitId, EquipmentSfcDefinition> = {
  'CV-101': {
    id: 'conveyor',
    shortLabel: 'CV-101',
    fbName: 'FB_CV101_AISLE1_W',
    title: 'Aisle 1 West Roller Conveyor CV-101 (Stamping -> CMM)',
    plcCpu: 'CPU 1516F-3 PN/DP · PROFINET IRT',
    hardwareSpec: 'SEW MOVIGEAR MGF-2 · ZPA Roller Bed (X: -15.8 -> +2.6 m)',
    loopTargetLabel: 'HANDOFF TO E-COAT CV-102',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'STAMPING INFEED',
        title: 'Capture Floorpan Skid from Press Exit (-15.8 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV101_INFEED_Z1',
            hwAddr: 'DO1.0',
            detail: 'Index stamped floorpan onto CV-101 Zone 1 rollers',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'PE_CV101_Z1 AND PRESS_EXIT_CLR',
        interlocks: ['STO_OK', 'SKID_WIDTH_OK'],
        sensorLabel: 'CV-101 SPD',
      },
      {
        stepId: 'S01',
        zoneTag: 'BIW GATE ENTRY',
        title: 'Advance Skid into BIW Framing Fence (-10.8 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV101_Z2_RUN',
            hwAddr: 'PQW258',
            detail: 'Mute entry light curtain & feed carrier into framing cell',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'PE_BIW_APPROACH AND BIW_CELL_FREE',
        interlocks: ['CURTAIN_MUTE', 'ZONE_FREE'],
        sensorLabel: 'CV-101 POS',
      },
      {
        stepId: 'S02',
        zoneTag: 'BIW SPOT-WELD HOLD',
        title: 'Clamp BIW Datum Pins & Dwell at -6.2 m',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV101_BIW_STOP',
            hwAddr: 'DO1.2',
            detail: 'Engage datum stop & release 4 spot-weld robots',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'BIW_WELD_DONE AND CLAMPS_RETRACTED',
        interlocks: ['DATUM_LOCK', 'WELD_ACK'],
        sensorLabel: 'BIW DWELL',
      },
      {
        stepId: 'S03',
        zoneTag: 'LASER VIN ZONE',
        title: 'Convey Welded Shell Through Laser VIN (-1.2 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV101_Z4_VIN',
            hwAddr: 'PQW260',
            detail: 'Index shell to VIN etch fixture & trigger barcode verify',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'VIN_MARK_OK AND PE_CMM_APPROACH',
        interlocks: ['LASER_SHUTTER', 'VIN_CRC_OK'],
        sensorLabel: 'CV-101 SPD',
      },
      {
        stepId: 'S04',
        zoneTag: '3D CMM SCAN',
        title: 'Blue-Light Metrology Pass Through CMM Portal (+1.4 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV101_Z5_CMM',
            hwAddr: 'PQW262',
            detail: 'Creep travel at constant 0.86 m/s under optical CMM rig',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'CMM_TOL_PASS AND PE_CV101_EXIT',
        interlocks: ['CMM_PASS', 'CV102_FREE'],
        sensorLabel: 'CMM SCAN',
      },
      {
        stepId: 'S05',
        zoneTag: 'DISCHARGE CV-102',
        title: 'Handoff BIW Carrier onto E-Coat Conveyor CV-102',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV101_DISCHARGE',
            hwAddr: 'DO1.5',
            detail: 'Transfer carrier across +2.6 m boundary & clear CV-101 latch',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE_CV101_EXIT AND CV102_CAPTURED',
        interlocks: ['CV102_ACK', 'ZONE_CLR'],
        sensorLabel: 'HANDOFF',
      },
    ],
  },
  'CV-102': {
    id: 'conveyor',
    shortLabel: 'CV-102',
    fbName: 'FB_CV102_ECOAT_DIP',
    title: 'E-Coat Immersion Transfer Conveyor CV-102',
    plcCpu: 'CPU 1516F-3 PN/DP · PROFINET IRT',
    hardwareSpec: 'Overhead Drop-Section Chain Track (X: +2.6 -> +5.8 m)',
    loopTargetLabel: 'HANDOFF TO PAINT CV-103',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'VAT ENTRY GATE',
        title: 'Capture BIW Carrier at E-Coat Entry (+2.6 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV102_LATCH_IN',
            hwAddr: 'DO2.0',
            detail: 'Lock skid onto cathodic dip-rail trolley dogs',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'PE_CV102_IN AND VAT_LEVEL_OK',
        interlocks: ['TANK_LVL_OK', 'RAIL_LOCK'],
        sensorLabel: 'RAIL SPD',
      },
      {
        stepId: 'S01',
        zoneTag: 'DROP SUBMERSION',
        title: 'Descend Drop Rail into E-Coat Immersion Tank',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV102_DIP_DOWN',
            hwAddr: 'PQW266',
            detail: 'Lower body -0.42 m below primer meniscus smoothly',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'DIP_DEPTH_MAX AND RECTIFIER_RDY',
        interlocks: ['HOIST_SYNC', 'EXHAUST_ON'],
        sensorLabel: 'VAT DEPTH',
      },
      {
        stepId: 'S02',
        zoneTag: 'CATHODIC DIP 240V',
        title: 'Electrophoretic Coating Dwell at Vat Center (+4.2 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_ECOAT_240VDC_ON',
            hwAddr: 'DO2.2',
            detail: 'Maintain bath circulation & 240V DC deposition profile',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'DIP_AMPERAGE_OK AND POS_X >= 4.7',
        interlocks: ['TEMP_29C', 'GROUND_OK'],
        sensorLabel: 'BATH AMPS',
      },
      {
        stepId: 'S03',
        zoneTag: 'VAT DRAIN RAMP',
        title: 'Ascend Exit Slope & Drain Excess Primer (+5.2 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV102_CLIMB_OUT',
            hwAddr: 'PQW266',
            detail: 'Raise dipped shell back to +0.975 m datum elevation',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'ENC_Y >= 0.97 AND PE_CV102_OUT',
        interlocks: ['DRIP_TRAY_OK', 'CV103_FREE'],
        sensorLabel: 'RAIL ELEV',
      },
      {
        stepId: 'S04',
        zoneTag: 'DISCHARGE CV-103',
        title: 'Release Carrier onto Paint Booth Conveyor CV-103',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV102_RELEASE',
            hwAddr: 'DO2.4',
            detail: 'Transfer drained shell across +5.8 m into CV-103 airlock',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'NOT PE_CV102_OUT AND CV103_CAPTURED',
        interlocks: ['CV103_ACK', 'AIRLOCK_OK'],
        sensorLabel: 'HANDOFF',
      },
    ],
  },
  'CV-103': {
    id: 'conveyor',
    shortLabel: 'CV-103',
    fbName: 'FB_CV103_PAINT_OVEN',
    title: 'Aisle 1 East Paint & Cure Conveyor CV-103',
    plcCpu: 'CPU 1516F-3 PN/DP · PROFINET IRT',
    hardwareSpec: 'Anti-Static Steel Rollers (X: +5.8 -> +15.0 m)',
    loopTargetLabel: 'DISCHARGE TO TT-1A',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'BOOTH AIRLOCK',
        title: 'Capture Carrier & Ground Skid Entering Paint Booth',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV103_ENTRY_Z1',
            hwAddr: 'DO3.0',
            detail: 'Verify earth-brush continuity before 65 kV spray zone',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'PE_CV103_IN AND GND_LT_1OHM',
        interlocks: ['DOWNDRAFT_OK', 'GND_OK'],
        sensorLabel: 'CV-103 SPD',
      },
      {
        stepId: 'S01',
        zoneTag: 'ATOMIZER COAT',
        title: 'Convey Through 65 kV Electrostatic Spray Zone (+8.2 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV103_SPRAY_SPD',
            hwAddr: 'PQW270',
            detail: 'Hold smooth 0.86 m/s speed under twin rotary bell atomizers',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'CLEARCOAT_DONE AND POS_X >= 9.6',
        interlocks: ['HV_65KV_OK', 'MIST_EXT_ON'],
        sensorLabel: 'BELL RPM',
      },
      {
        stepId: 'S02',
        zoneTag: 'FLASH-OFF ZONE',
        title: 'Transfer Painted Body Across Booth Exit (+10.4 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV103_FLASH_Z3',
            hwAddr: 'PQW272',
            detail: 'Solvent flash-off travel into heated IR curing tunnel',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'PE_OVEN_ENTRY AND IR_ZONE_RDY',
        interlocks: ['AIR_CURTAIN_OK', 'OVEN_RDY'],
        sensorLabel: 'CV-103 POS',
      },
      {
        stepId: 'S03',
        zoneTag: 'IR CURE OVEN',
        title: 'Bake Clearcoat Under 165 °C Infrared Emitters',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV103_OVEN_Z4',
            hwAddr: 'PQW274',
            detail: 'Closed-loop travel through twin thermal IR bank (+12.2 m)',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'CURE_TEMP_OK AND POS_X >= 13.6',
        interlocks: ['IR_165C_OK', 'OVEN_CLR'],
        sensorLabel: 'OVEN TEMP',
      },
      {
        stepId: 'S04',
        zoneTag: 'TT-1A APPROACH',
        title: 'Decelerate to Creep Speed Before Turntable TT-1A',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV103_CREEP_Z5',
            hwAddr: 'DO3.4',
            detail: 'Check TT-1A aligned at 0.0° & shot-bolt seated',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'TT1A_AT_0DEG AND TT1A_FREE',
        interlocks: ['TT1A_BOLT_0', 'ZPA_PERM'],
        sensorLabel: 'CREEP SPD',
      },
      {
        stepId: 'S05',
        zoneTag: 'HANDOFF TT-1A',
        title: 'Discharge Cured Body onto Turntable TT-1A (+15.0 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV103_TO_TT1A',
            hwAddr: 'DO3.5',
            detail: 'Feed carrier onto TT-1A rollers & clear CV-103 exit',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE_CV103_EXIT AND PE_TT1A_CTR',
        interlocks: ['TT1A_CAPTURED', 'CV103_EMPTY'],
        sensorLabel: 'HANDOFF',
      },
    ],
  },
  'CV-201': {
    id: 'conveyor',
    shortLabel: 'CV-201',
    fbName: 'FB_CV201_AISLE2_TRIM',
    title: 'Aisle 2 Final Trim Conveyor CV-201 (EMS -> PU-301)',
    plcCpu: 'CPU 1516F-3 PN/DP · PROFINET IRT',
    hardwareSpec: 'SEW MOVIGEAR MGF-2 · ZPA Roller Bed (X: +2.5 -> -15.0 m)',
    loopTargetLabel: 'DISCHARGE TO PU-301',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'EMS DROP CAPTURE',
        title: 'Receive Skid from EMS-200 Drop Mast (+2.5 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV201_DROP_RCV',
            hwAddr: 'DO9.0',
            detail: 'Confirm EMS cradle unhooked & accelerate west along Aisle 2',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'EMS_MAST_HOME AND PE_CV201_IN',
        interlocks: ['EMS_CLEAR', 'STO_OK'],
        sensorLabel: 'CV-201 SPD',
      },
      {
        stepId: 'S01',
        zoneTag: 'COCKPIT DECKING',
        title: 'Index Body into Zero-G Cockpit Trim Station (-0.5 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV201_Z2_COCKPIT',
            hwAddr: 'PQW280',
            detail: 'Present cabin opening for articulated IP module insertion',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'COCKPIT_SEATED AND ARM_RETRACTED',
        interlocks: ['TRIM_ARM_HOME', 'ZPA_OK'],
        sensorLabel: 'CV-201 POS',
      },
      {
        stepId: 'S02',
        zoneTag: 'VACUUM GLAZING',
        title: 'Convey Through Robotic Windshield Glazing (-4.8 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV201_Z3_GLAZE',
            hwAddr: 'PQW282',
            detail: 'Sync carriage beneath suction-cup windshield manipulator',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'GLASS_BOND_OK AND POS_X <= -7.5',
        interlocks: ['VACUUM_OK', 'GLAZE_HOME'],
        sensorLabel: 'CV-201 SPD',
      },
      {
        stepId: 'S03',
        zoneTag: 'WHEEL CELL STOP',
        title: 'Stop at Twin 5-Spindle Nutrunner Station (-11.0 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV201_WHEEL_HOLD',
            hwAddr: 'DO9.3',
            detail: 'Engage datum stop pin while L/R nutrunners fasten wheels',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'WHL_TORQ_L_OK AND WHL_TORQ_R_OK',
        interlocks: ['TORQ_120NM_OK', 'NUTRUN_HOME'],
        sensorLabel: 'NUTRUNNER',
      },
      {
        stepId: 'S04',
        zoneTag: 'PU-301 APPROACH',
        title: 'Release Stop & Creep Toward Pop-Up PU-301 (-13.7 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV201_CREEP_Z5',
            hwAddr: 'PQW284',
            detail: 'Verify PU-301 chains lowered & deck aligned at -180°',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'PU301_DOWN_180 AND PU301_FREE',
        interlocks: ['PU301_HOME', 'ZPA_PERM'],
        sensorLabel: 'CREEP SPD',
      },
      {
        stepId: 'S05',
        zoneTag: 'DISCHARGE PU-301',
        title: 'Feed Wheeled Vehicle onto Pop-Up Transfer PU-301',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV201_TO_PU301',
            hwAddr: 'DO9.5',
            detail: 'Drive carrier across -15.0 m boundary & clear CV-201 latch',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE_CV201_EXIT AND PE_PU_CENTERED',
        interlocks: ['PU301_CAPTURED', 'CV201_CLR'],
        sensorLabel: 'HANDOFF',
      },
    ],
  },
  'CV-202': {
    id: 'conveyor',
    shortLabel: 'CV-202',
    fbName: 'FB_CV202_CORNER2_Z',
    title: 'Corner Turn 2 West Z-Bridge Conveyor CV-202',
    plcCpu: 'CPU 1516F-3 PN/DP · PROFINET IRT',
    hardwareSpec: 'SEW Z-Axis Roller Bridge (X: -15.0, Z: +4.2 -> +12.2 m)',
    loopTargetLabel: 'DISCHARGE TO TT-2B',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'PU-301 HANDOFF',
        title: 'Receive Skid from Rotated PU-301 Deck (Z = +4.2 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV202_Z_INFEED',
            hwAddr: 'DO15.0',
            detail: 'Sync bridge rollers with PU-301 3-strand chain discharge',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'PE_CV202_ENTRY AND PU301_AT_270',
        interlocks: ['PU301_CHAIN_OK', 'STO_OK'],
        sensorLabel: 'BRIDGE SPD',
      },
      {
        stepId: 'S01',
        zoneTag: 'SOUTHBOUND Z RUN',
        title: 'Convey Vehicle South Along West Z-Bridge (Z +5.5 -> +9.8 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV202_VFD_50HZ',
            hwAddr: 'PQW290',
            detail: 'Maintain 1.20 m/s Z-axis travel between Aisle 2 & Aisle 3',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'POS_Z >= 9.80 AND ENC_VALID',
        interlocks: ['GUIDE_RAIL_OK', 'TORQ_NOM'],
        sensorLabel: 'BRIDGE Z',
      },
      {
        stepId: 'S02',
        zoneTag: 'TT-2B APPROACH',
        title: 'Creep Approach to Turntable TT-2B (Z = +10.9 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV202_CREEP_Z',
            hwAddr: 'PQW290',
            detail: 'Verify TT-2B locked at -270° receiving port & clear',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'TT2B_AT_270 AND TT2B_FREE',
        interlocks: ['TT2B_BOLT_IN', 'ZPA_PERM'],
        sensorLabel: 'CREEP SPD',
      },
      {
        stepId: 'S03',
        zoneTag: 'DISCHARGE TT-2B',
        title: 'Handoff Vehicle onto Turntable TT-2B (Z = +12.2 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV202_TO_TT2B',
            hwAddr: 'DO15.2',
            detail: 'Transfer skid onto TT-2B rollers & reset CV-202 zone lock',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'NOT PE_CV202_EXIT AND PE_TT2B_CTR',
        interlocks: ['TT2B_CAPTURED', 'BRIDGE_CLR'],
        sensorLabel: 'HANDOFF',
      },
    ],
  },
  'CV-301': {
    id: 'conveyor',
    shortLabel: 'CV-301',
    fbName: 'FB_CV301_AISLE3_EOL',
    title: 'Aisle 3 Final & EOL Floor Conveyor CV-301',
    plcCpu: 'CPU 1516F-3 PN/DP · PROFINET IRT',
    hardwareSpec: 'Ramp + Floor Guide Track + EOL Dyno (X: -15.0 -> +17.0 m)',
    loopTargetLabel: 'SHIPPING BAY ROLL-OUT',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'RAMP UNSKID',
        title: 'Exit TT-2B & Descend Steel Ramp to Floor Track (-11.5 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV301_RAMP_RUN',
            hwAddr: 'DO16.0',
            detail: 'Transition wheeled vehicle off carrier skid onto floor guides',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'POS_X >= -9.5 AND NOT ON_SKID',
        interlocks: ['TT2B_RELEASE', 'SKID_STRIP_OK'],
        sensorLabel: 'TRACK SPD',
      },
      {
        stepId: 'S01',
        zoneTag: 'FLUID VACUUM FILL',
        title: 'Index to Coolant & Brake Fluid Fill Boom (-6.0 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV301_FILL_Z2',
            hwAddr: 'PQW294',
            detail: 'Pull vacuum & dispense glycol coolant + DOT4 brake circuit',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'FILL_VOL_OK AND BOOM_RETRACTED',
        interlocks: ['BOOM_HOME', 'PRESS_TEST_OK'],
        sensorLabel: 'FILL FLOW',
      },
      {
        stepId: 'S02',
        zoneTag: 'MONSOON TEST',
        title: 'Drive Through High-Pressure Water Leak Chamber (-2.0 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV301_WATER_Z3',
            hwAddr: 'PQW296',
            detail: 'Energize 4.5-bar rain nozzles & verify cabin dry seal',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'WATER_TEST_PASS AND POS_X >= 0.8',
        interlocks: ['PUMP_4_5BAR', 'DRAIN_OK'],
        sensorLabel: 'NOZZLE BAR',
      },
      {
        stepId: 'S03',
        zoneTag: 'EOL ROLLER DYNO',
        title: 'Run 22 rad/s Dyno Spin, Wheel Align & ADAS Target (+2.8 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV301_DYNO_HOLD',
            hwAddr: 'DO16.3',
            detail: 'Verify EV torque curve, headlamp beams & laser toe alignment',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'DYNO_PASS AND ADAS_ALIGN_OK',
        interlocks: ['SNORKEL_ON', 'CHOCK_OK'],
        sensorLabel: 'DYNO SPD',
      },
      {
        stepId: 'S04',
        zoneTag: 'QUALITY GATE +9.5m',
        title: 'Pass Final Optical Quality Arch & Barcode Release',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV301_QA_GATE',
            hwAddr: 'DO16.4',
            detail: 'Capture 360° final inspection scan & flash green gate arch',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'QA_SIGN_OFF AND POS_X >= 12.5',
        interlocks: ['QA_GATE_GRN', 'VIN_MATCH'],
        sensorLabel: 'GATE SCAN',
      },
      {
        stepId: 'S05',
        zoneTag: 'SHIPPING ROLL-OUT',
        title: 'Discharge Finished EV to Outbound Shipping Spur (+17.0 m)',
        actions: [
          {
            qualifier: 'N',
            tag: 'Q_CV301_SHIP_OUT',
            hwAddr: 'DO16.5',
            detail: 'Roll finished vehicle off Aisle 3 track to outbound staging',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE_CV301_EXIT AND CYCLE_DONE',
        interlocks: ['BAY_CLEAR', 'CYCLE_OK'],
        sensorLabel: 'OUTBOUND',
      },
    ],
  },
};

export const TURNTABLE_UNIT_DEFS: Record<TurntableUnitId, EquipmentSfcDefinition> = {
  'TT-1A': {
    id: 'turntable',
    shortLabel: 'TT-1A',
    fbName: 'FB_TT1A_CORNER1_90',
    title: 'Rotary Turntable TT-1A (Aisle 1 CV-103 -> Lift SL-201)',
    plcCpu: 'CPU 1516F-3 PN/DP · SINAMICS S120',
    hardwareSpec: 'Servo Ring-Gear TT-1A @ (X +15.0, Z -3.8, Y +0.92 m)',
    loopTargetLabel: 'RETURN TT-1A HOME 0.0°',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'TT-1A HOME 0°',
        title: 'TT-1A Aligned 0.0° with Aisle 1 CV-103',
        actions: [
          {
            qualifier: 'N',
            tag: 'SQ_TT1A_BOLT_0',
            hwAddr: 'DI6.0',
            detail: 'TT-1A shot-bolt locked at 0.0° receiving port',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'SQ_TT1A_BOLT_0 AND CV103_UNLOAD_REQ',
        interlocks: ['S120_TT1A_OK', 'E_STOP_TT1A'],
        sensorLabel: 'TT-1A DEG',
      },
      {
        stepId: 'S01',
        zoneTag: 'TT-1A LOAD SKID',
        title: 'Capture Painted Skid onto TT-1A Bridge',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_TT1A_ROLL_IN',
            hwAddr: 'G120_TT1A',
            detail: 'Index carrier from CV-103 onto TT-1A center stop',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'PE_TT1A_CTR AND NOT PE_TT1A_OVERHANG',
        interlocks: ['BOLT_LOCKED', 'BRAKE_ON'],
        sensorLabel: 'TT-1A PE',
      },
      {
        stepId: 'S02',
        zoneTag: 'TT-1A UNLATCH',
        title: 'Retract TT-1A Shot-Bolt Before Corner 1 Slew',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_TT1A_BOLT_OUT',
            hwAddr: 'DO6.1',
            detail: 'Disengage TT-1A pneumatic index pin (6 bar)',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'SQ_TT1A_BOLT_OUT AND NOT SQ_TT1A_BOLT_0',
        interlocks: ['AIR_6BAR_OK', 'ROLL_STOP'],
        sensorLabel: 'TT-1A PIN',
      },
      {
        stepId: 'S03',
        zoneTag: 'TT-1A SLEW -90°',
        title: 'Slew TT-1A 0.0° -> -90.0° Facing Lift SL-201',
        actions: [
          {
            qualifier: 'N',
            tag: 'MC_TT1A_MOVE_NEG90',
            hwAddr: 'S120_TT1A',
            detail: 'Closed-loop servo turn 90° south toward SL-201 shaft',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'ABS(TT1A_DEG + 90.0) < 0.08',
        interlocks: ['ENC_SYNC', 'FENCE_SAFE'],
        sensorLabel: 'TT-1A DEG',
      },
      {
        stepId: 'S04',
        zoneTag: 'TT-1A LOCK -90°',
        title: 'Seat TT-1A Shot-Bolt at -90.0° & Request SL-201',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_TT1A_BOLT_90',
            hwAddr: 'DO6.2',
            detail: 'Lock TT-1A at -90° & verify SL-201 parked at +0.92 m',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'SQ_TT1A_BOLT_90 AND SL201_AT_BTM',
        interlocks: ['SL201_RDY', 'BOLT_90_OK'],
        sensorLabel: 'TT-1A LOCK',
      },
      {
        stepId: 'S05',
        zoneTag: 'UNLOAD TO SL-201',
        title: 'Roll Skid South onto Scissor Lift SL-201',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_TT1A_ROLL_OUT',
            hwAddr: 'G120_TT1A',
            detail: 'Feed vehicle onto SL-201 deck & return TT-1A to 0.0°',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE_TT1A_CTR AND SL201_CAPTURED',
        interlocks: ['SL201_CAPTURED', 'TT1A_CLR'],
        sensorLabel: 'TT-1A DEG',
      },
    ],
  },
  'TT-1B': {
    id: 'turntable',
    shortLabel: 'TT-1B',
    fbName: 'FB_TT1B_ELEV_180',
    title: 'Elevated Turntable TT-1B (Lift SL-201 -> EMS-200)',
    plcCpu: 'CPU 1516F-3 PN/DP · SINAMICS S120',
    hardwareSpec: 'Elevated Ring-Gear TT-1B @ (X +15.0, Z +4.2, Y +1.92 m)',
    loopTargetLabel: 'RETURN TT-1B HOME -90.0°',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'TT-1B HOME -90°',
        title: 'TT-1B Aligned -90.0° at +1.92 m Receiving SL-201',
        actions: [
          {
            qualifier: 'N',
            tag: 'SQ_TT1B_BOLT_90',
            hwAddr: 'DI7.0',
            detail: 'TT-1B shot-bolt seated at -90.0° elevated intake',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'SQ_TT1B_BOLT_90 AND SL201_AT_TOP_RDY',
        interlocks: ['S120_TT1B_OK', 'E_STOP_TT1B'],
        sensorLabel: 'TT-1B DEG',
      },
      {
        stepId: 'S01',
        zoneTag: 'TT-1B LOAD SKID',
        title: 'Capture Elevated Skid from Lift SL-201',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_TT1B_ROLL_IN',
            hwAddr: 'G120_TT1B',
            detail: 'Transfer painted body from SL-201 onto TT-1B deck',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'PE_TT1B_CTR AND NOT PE_TT1B_OVERHANG',
        interlocks: ['SL201_PAWL_ON', 'BOLT_LOCKED'],
        sensorLabel: 'TT-1B PE',
      },
      {
        stepId: 'S02',
        zoneTag: 'TT-1B UNLATCH',
        title: 'Retract TT-1B Shot-Bolt for Aisle 2 Alignment',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_TT1B_BOLT_OUT',
            hwAddr: 'DO7.1',
            detail: 'Unlatch TT-1B index pin prior to -180° slew',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'SQ_TT1B_BOLT_OUT AND NOT SQ_TT1B_BOLT_90',
        interlocks: ['AIR_6BAR_OK', 'ROLL_STOP'],
        sensorLabel: 'TT-1B PIN',
      },
      {
        stepId: 'S03',
        zoneTag: 'TT-1B SLEW -180°',
        title: 'Slew TT-1B -90.0° -> -180.0° Facing Aisle 2 EMS',
        actions: [
          {
            qualifier: 'N',
            tag: 'MC_TT1B_MOVE_180',
            hwAddr: 'S120_TT1B',
            detail: 'Closed-loop servo slew 90° west onto Aisle 2 monorail axis',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'ABS(TT1B_DEG + 180.0) < 0.08',
        interlocks: ['ENC_SYNC', 'EMS_BLOCK_CLR'],
        sensorLabel: 'TT-1B DEG',
      },
      {
        stepId: 'S04',
        zoneTag: 'TT-1B LOCK -180°',
        title: 'Lock TT-1B Shot-Bolt at -180.0° & Call EMS-200',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_TT1B_BOLT_180',
            hwAddr: 'DO7.2',
            detail: 'Engage -180° lock pin & signal EMS-200 C-hook carrier',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'SQ_TT1B_BOLT_180 AND EMS_STAGED_TT1B',
        interlocks: ['EMS_RDY', 'BOLT_180_OK'],
        sensorLabel: 'TT-1B LOCK',
      },
      {
        stepId: 'S05',
        zoneTag: 'EMS C-HOOK PICK',
        title: 'Hand Off Painted Body to Overhead EMS-200 Carrier',
        actions: [
          {
            qualifier: 'N',
            tag: 'EMS_HOOK_TT1B_XFER',
            hwAddr: 'PN_BIT11',
            detail: 'EMS-200 lifts body clear of TT-1B skid & clears deck',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE_TT1B_CTR AND EMS_LOAD_OK',
        interlocks: ['EMS_LIFTED', 'TT1B_CLR'],
        sensorLabel: 'TT-1B DEG',
      },
    ],
  },
  'TT-2B': {
    id: 'turntable',
    shortLabel: 'TT-2B',
    fbName: 'FB_TT2B_CORNER2_360',
    title: 'Rotary Turntable TT-2B (Z-Bridge CV-202 -> Aisle 3 CV-301)',
    plcCpu: 'CPU 1516F-3 PN/DP · SINAMICS S120',
    hardwareSpec: 'Servo Ring-Gear TT-2B @ (X -15.0, Z +12.2, Y +0.92 m)',
    loopTargetLabel: 'RETURN TT-2B HOME -270.0°',
    steps: [
      {
        stepId: 'S00',
        isInitial: true,
        zoneTag: 'TT-2B HOME -270°',
        title: 'TT-2B Aligned -270.0° with West Z-Bridge CV-202',
        actions: [
          {
            qualifier: 'N',
            tag: 'SQ_TT2B_BOLT_270',
            hwAddr: 'DI8.0',
            detail: 'TT-2B index pin locked facing north Z-bridge intake',
          },
        ],
        transitionId: 'T00',
        transitionCondition: 'SQ_TT2B_BOLT_270 AND CV202_UNLOAD_REQ',
        interlocks: ['S120_TT2B_OK', 'E_STOP_TT2B'],
        sensorLabel: 'TT-2B DEG',
      },
      {
        stepId: 'S01',
        zoneTag: 'TT-2B LOAD SKID',
        title: 'Capture Wheeled Skid from Z-Bridge CV-202',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_TT2B_ROLL_IN',
            hwAddr: 'G120_TT2B',
            detail: 'Roll wheeled vehicle from CV-202 onto TT-2B center stop',
          },
        ],
        transitionId: 'T01',
        transitionCondition: 'PE_TT2B_CTR AND NOT PE_TT2B_OVERHANG',
        interlocks: ['BOLT_LOCKED', 'BRAKE_ON'],
        sensorLabel: 'TT-2B PE',
      },
      {
        stepId: 'S02',
        zoneTag: 'TT-2B UNLATCH',
        title: 'Retract TT-2B Shot-Bolt for Aisle 3 Alignment',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_TT2B_BOLT_OUT',
            hwAddr: 'DO8.1',
            detail: 'Disengage TT-2B lock pin before -360° corner slew',
          },
        ],
        transitionId: 'T02',
        transitionCondition: 'SQ_TT2B_BOLT_OUT AND NOT SQ_TT2B_BOLT_270',
        interlocks: ['AIR_6BAR_OK', 'ROLL_STOP'],
        sensorLabel: 'TT-2B PIN',
      },
      {
        stepId: 'S03',
        zoneTag: 'TT-2B SLEW -360°',
        title: 'Slew TT-2B -270.0° -> -360.0° Facing Aisle 3 CV-301',
        actions: [
          {
            qualifier: 'N',
            tag: 'MC_TT2B_MOVE_360',
            hwAddr: 'S120_TT2B',
            detail: 'Closed-loop servo turn 90° east toward Aisle 3 final line',
          },
        ],
        transitionId: 'T03',
        transitionCondition: 'ABS(TT2B_DEG + 360.0) < 0.08',
        interlocks: ['ENC_SYNC', 'FENCE_SAFE'],
        sensorLabel: 'TT-2B DEG',
      },
      {
        stepId: 'S04',
        zoneTag: 'TT-2B LOCK -360°',
        title: 'Lock TT-2B Shot-Bolt at -360.0° & Request CV-301',
        actions: [
          {
            qualifier: 'N',
            tag: 'Y_TT2B_BOLT_360',
            hwAddr: 'DO8.2',
            detail: 'Seat output shot-bolt & verify Aisle 3 ramp CV-301 clear',
          },
        ],
        transitionId: 'T04',
        transitionCondition: 'SQ_TT2B_BOLT_360 AND CV301_ENTRY_FREE',
        interlocks: ['CV301_RDY', 'BOLT_360_OK'],
        sensorLabel: 'TT-2B LOCK',
      },
      {
        stepId: 'S05',
        zoneTag: 'UNLOAD TO CV-301',
        title: 'Discharge Vehicle East onto Aisle 3 Track CV-301',
        actions: [
          {
            qualifier: 'N',
            tag: 'M_TT2B_ROLL_OUT',
            hwAddr: 'G120_TT2B',
            detail: 'Roll carrier east toward unskid ramp & return TT-2B home',
          },
        ],
        transitionId: 'T05',
        transitionCondition: 'NOT PE_TT2B_CTR AND CV301_CAPTURED',
        interlocks: ['CV301_CAPTURED', 'TT2B_CLR'],
        sensorLabel: 'TT-2B DEG',
      },
    ],
  },
};

export function getEquipmentForCarProgress(pRaw: number): EquipmentSfcId {
  const p = ((pRaw % 1) + 1) % 1;
  if ((p >= 0.395 && p < 0.42) || (p >= 0.49 && p < 0.515) || (p >= 0.865 && p < 0.885)) {
    return 'turntable';
  }
  if (p >= 0.42 && p < 0.49) {
    return 'lift';
  }
  if (p >= 0.515 && p < 0.612) {
    return 'ems';
  }
  if (p >= 0.612 && p < 0.642) {
    return 'agv';
  }
  if (p >= 0.642 && p < 0.678) {
    return 'ems';
  }
  if (p >= 0.815 && p < 0.84) {
    return 'popup';
  }
  return 'conveyor';
}

export function getConveyorUnitForProgress(pRaw: number): {
  unitId: ConveyorUnitId;
  u: number;
} {
  const p = ((pRaw % 1) + 1) % 1;
  if (p < 0.215) {
    return { unitId: 'CV-101', u: p / 0.215 };
  }
  if (p < 0.275) {
    return { unitId: 'CV-102', u: (p - 0.215) / 0.06 };
  }
  if (p < 0.395) {
    return { unitId: 'CV-103', u: (p - 0.275) / 0.12 };
  }
  if (p < 0.815) {
    return { unitId: 'CV-201', u: (p - 0.678) / 0.137 };
  }
  if (p < 0.865) {
    return { unitId: 'CV-202', u: (p - 0.84) / 0.025 };
  }
  return { unitId: 'CV-301', u: (p - 0.885) / 0.115 };
}

export function getTurntableUnitForProgress(pRaw: number): {
  unitId: TurntableUnitId;
  u: number;
} {
  const p = ((pRaw % 1) + 1) % 1;
  if (p < 0.45) {
    return { unitId: 'TT-1A', u: Math.max(0, Math.min(1, (p - 0.395) / 0.025)) };
  }
  if (p < 0.7) {
    return { unitId: 'TT-1B', u: Math.max(0, Math.min(1, (p - 0.49) / 0.025)) };
  }
  return { unitId: 'TT-2B', u: Math.max(0, Math.min(1, (p - 0.865) / 0.02)) };
}

const _tmpPose: SerpentineCarPose = {
  x: 0,
  y: 0,
  z: 0,
  rotY: 0,
  scale: 1,
  stage: 'floorpan',
  onSkid: true,
  beamsActive: false,
  wheelSpinRate: 0,
};

function findCarInWindow(
  pBase: number,
  winStart: number,
  winEnd: number
): { found: boolean; p: number; u: number; pose: SerpentineCarPose } {
  // Always test Car #01 first so Car #01 gets priority if it is inside the window
  for (let i = 0; i < SERPENTINE_CAR_COUNT; i++) {
    const p = (pBase + i / SERPENTINE_CAR_COUNT) % 1;
    if (p >= winStart && p < winEnd) {
      evaluateSerpentinePath(p, _tmpPose);
      const u = Math.max(0, Math.min(1, (p - winStart) / Math.max(0.001, winEnd - winStart)));
      return { found: true, p, u, pose: { ..._tmpPose } };
    }
  }
  return { found: false, p: 0, u: 0, pose: { ..._tmpPose } };
}

function evalDefStepFromProgress(
  def: EquipmentSfcDefinition,
  uRaw: number,
  unitStatusTag: string,
  busStatus: string,
  liveMeasuredValue: string,
  stepTargetSec = 1.4
): EquipmentSfcRuntimeSnapshot {
  const n = def.steps.length;
  const u = Math.max(0, Math.min(0.9999, uRaw));
  const scaled = u * n;
  const activeStepIndex = Math.min(n - 1, Math.floor(scaled));
  const stepProgress = scaled - activeStepIndex;
  return {
    id: def.id,
    activeStepIndex,
    stepProgress,
    stepElapsedSec: stepProgress * stepTargetSec,
    stepTargetSec,
    activeTransitionMet: stepProgress >= 0.8,
    liveMeasuredValue,
    unitStatusTag,
    busStatus,
  };
}

function evalStepFromProgress(
  id: EquipmentSfcId,
  uRaw: number,
  unitStatusTag: string,
  busStatus: string,
  liveMeasuredValue: string
): EquipmentSfcRuntimeSnapshot {
  return evalDefStepFromProgress(
    EQUIPMENT_SFC_DEFS[id],
    uRaw,
    unitStatusTag,
    busStatus,
    liveMeasuredValue
  );
}

function evalAsrsSnapshot(asrsCtrl: AsrsController): EquipmentSfcRuntimeSnapshot {
  const stepMap: Record<string, number> = {
    INFEED_CONVEY: 0,
    TRAVEL_TO_INFEED: 0,
    EXTEND_INFEED: 1,
    LIFT_INFEED: 1,
    RETRACT_INFEED: 1,
    TRAVEL_TO_PUT: 2,
    EXTEND_PUT: 3,
    LOWER_PUT: 3,
    RETRACT_PUT: 3,
    TRAVEL_TO_GET: 4,
    EXTEND_GET: 5,
    LIFT_GET: 5,
    RETRACT_GET: 5,
    TRAVEL_TO_OUTFEED: 6,
    EXTEND_OUTFEED: 6,
    LOWER_OUTFEED: 6,
    RETRACT_OUTFEED: 6,
    OUTFEED_CONVEY: 7,
  };
  const activeStepIndex = stepMap[asrsCtrl.step] ?? 0;
  const stepTargetSec = Math.max(0.3, asrsCtrl.stepDuration);
  const stepProgress = Math.max(0, Math.min(1, asrsCtrl.stepTimer / stepTargetSec));

  const putSlot = ASRS_SLOTS[asrsCtrl.putIdx] ?? ASRS_SLOTS[0];
  const getSlot = ASRS_SLOTS[asrsCtrl.getIdx] ?? ASRS_SLOTS[0];
  const putCoord = `B${putSlot.bay + 1}-T${putSlot.tier + 1}`;
  const getCoord = `B${getSlot.bay + 1}-T${getSlot.tier + 1}`;
  let measured = `X ${asrsCtrl.craneX.toFixed(2)}m · Y ${asrsCtrl.hoistY.toFixed(2)}m`;
  if (activeStepIndex === 2 || activeStepIndex === 3) {
    measured = `${putCoord} · Z ${asrsCtrl.forkZ.toFixed(2)}m`;
  } else if (activeStepIndex === 4 || activeStepIndex === 5) {
    measured = `${getCoord} · Z ${asrsCtrl.forkZ.toFixed(2)}m`;
  }

  return {
    id: 'asrs',
    activeStepIndex,
    stepProgress,
    stepElapsedSec: asrsCtrl.stepTimer,
    stepTargetSec,
    activeTransitionMet: stepProgress >= 0.82,
    liveMeasuredValue: measured,
    unitStatusTag: asrsCtrl.craneCarrying ? 'FORK LOADED' : 'CRANE EMPTY',
    busStatus: asrsCtrl.step,
  };
}

export function evaluateAllEquipmentSfcs(
  pRaw: number,
  car0Pose: SerpentineCarPose,
  handles: SerpentinePlantHandles,
  asrsCtrl: AsrsController,
  simClock: number
): AllEquipmentSfcSnapshot {
  const p = ((pRaw % 1) + 1) % 1;
  const activeForCar = getEquipmentForCarProgress(p);
  const rotYDeg = Math.round((((car0Pose.rotY * 180) / Math.PI) % 360 + 360) % 360);

  // 1. CONVEYOR (strictly tracks the specific conveyor Car #01 is currently on)
  const onRollers = activeForCar === 'conveyor';
  const convInfo = onRollers ? getConveyorUnitForProgress(p) : null;
  const convDef = convInfo ? CONVEYOR_UNIT_DEFS[convInfo.unitId] : CONVEYOR_UNIT_DEFS['CV-101'];
  let convSnapshot: EquipmentSfcRuntimeSnapshot;
  if (convInfo) {
    const u = Math.max(0, Math.min(0.9999, convInfo.u));
    const nSteps = convDef.steps.length;
    const stepIdx = Math.min(nSteps - 1, Math.floor(u * nSteps));
    const stepProg = u * nSteps - stepIdx;
    const isCreep = stepIdx === nSteps - 2 && convInfo.unitId !== 'CV-102';
    const isDwell =
      (convInfo.unitId === 'CV-101' && stepIdx === 2) ||
      (convInfo.unitId === 'CV-201' && stepIdx === 3) ||
      (convInfo.unitId === 'CV-301' && stepIdx === 3);
    const convSpeed = isDwell ? 0.0 : isCreep ? 0.55 : 1.2;
    let convMeasured = `${convSpeed.toFixed(2)} m/s`;
    if (convInfo.unitId === 'CV-102' && stepIdx === 1) {
      convMeasured = `${car0Pose.y.toFixed(2)} m`;
    } else if (convInfo.unitId === 'CV-102' && stepIdx === 2) {
      convMeasured = '240 V · 180 A';
    } else if (convInfo.unitId === 'CV-103' && stepIdx === 3) {
      convMeasured = '165 °C · 1.20 m/s';
    } else if (convInfo.unitId === 'CV-301' && stepIdx === 3) {
      convMeasured = '22.0 rad/s';
    }
    convSnapshot = {
      id: 'conveyor',
      activeStepIndex: stepIdx,
      stepProgress: stepProg,
      stepElapsedSec: stepProg * 1.8,
      stepTargetSec: 1.8,
      activeTransitionMet: stepProg >= 0.8,
      liveMeasuredValue: convMeasured,
      unitStatusTag: convInfo.unitId,
      busStatus: `${convInfo.unitId} ACTIVE`,
    };
  } else {
    const idleU = (simClock * 0.16) % 1;
    const idleIdx = Math.min(5, Math.floor(idleU * 6));
    const idleProg = idleU * 6 - idleIdx;
    convSnapshot = {
      id: 'conveyor',
      activeStepIndex: idleIdx,
      stepProgress: idleProg,
      stepElapsedSec: idleProg * 1.65,
      stepTargetSec: 1.65,
      activeTransitionMet: idleProg >= 0.8,
      liveMeasuredValue: `${(idleIdx === 0 || idleIdx === 4 ? 0 : 1.2).toFixed(2)} m/s`,
      unitStatusTag: 'LINE PITCH',
      busStatus: 'LINE PITCH RUN',
    };
  }

  // 2. SCISSOR LIFT SL-201 (Car #01 gets exclusive priority when inside SL-201)
  const liftCar0 = p >= 0.42 && p < 0.49;
  const liftHit = liftCar0
    ? { found: true, p, u: (p - 0.42) / 0.07, pose: car0Pose }
    : findCarInWindow(p, 0.42, 0.495);
  let liftStepIdx = 0;
  let liftStepProg = 0;
  if (liftHit.found) {
    const lp = liftHit.p;
    if (lp < 0.436) {
      liftStepIdx = 1;
      liftStepProg = (lp - 0.42) / 0.016;
    } else if (lp < 0.444) {
      liftStepIdx = 2;
      liftStepProg = (lp - 0.436) / 0.008;
    } else if (lp < 0.468) {
      liftStepIdx = 3;
      liftStepProg = (lp - 0.444) / 0.024;
    } else if (lp < 0.476) {
      liftStepIdx = 4;
      liftStepProg = (lp - 0.468) / 0.008;
    } else if (lp < 0.49) {
      liftStepIdx = 5;
      liftStepProg = (lp - 0.476) / 0.014;
    } else {
      liftStepIdx = 6;
      liftStepProg = (lp - 0.49) / 0.005;
    }
  } else if (handles.liftDeck.position.y > SERPENTINE_Y_LOW + 0.06) {
    liftStepIdx = 6;
    liftStepProg =
      1 -
      Math.max(
        0,
        Math.min(
          1,
          (handles.liftDeck.position.y - SERPENTINE_Y_LOW) / (SERPENTINE_Y_EMS - SERPENTINE_Y_LOW)
        )
      );
  }
  const liftY = handles.liftDeck.position.y;
  const liftSnapshot: EquipmentSfcRuntimeSnapshot = {
    id: 'lift',
    activeStepIndex: liftStepIdx,
    stepProgress: Math.max(0, Math.min(1, liftStepProg)),
    stepElapsedSec: Math.max(0, Math.min(1, liftStepProg)) * 1.1,
    stepTargetSec: 1.1,
    activeTransitionMet: liftStepProg >= 0.8,
    liveMeasuredValue: `+${liftY.toFixed(2)} m · ${liftStepIdx === 3 ? '165' : '28'} bar`,
    unitStatusTag: 'SL-201',
    busStatus: liftHit.found ? 'CAR ELEVATING' : 'STANDBY +0.92m',
  };

  // 3. ROTARY TURNTABLE (strictly tracks ONLY the specific turntable Car #01 is on when on a turntable)
  let activeTtUnit: TurntableUnitId = 'TT-1A';
  let turnDefForCar: EquipmentSfcDefinition = TURNTABLE_UNIT_DEFS['TT-1A'];
  let turnSnapshot: EquipmentSfcRuntimeSnapshot;

  if (activeForCar === 'turntable') {
    const ttInfo = getTurntableUnitForProgress(p);
    activeTtUnit = ttInfo.unitId;
    turnDefForCar = TURNTABLE_UNIT_DEFS[activeTtUnit];

    let worldDeg = 0;
    if (activeTtUnit === 'TT-1A') {
      worldDeg = (handles.turn1ADeck.rotation.y * 180) / Math.PI;
    } else if (activeTtUnit === 'TT-1B') {
      worldDeg = -90 + (handles.turn1BDeck.rotation.y * 180) / Math.PI;
    } else {
      worldDeg = -270 + (handles.turn2BDeck.rotation.y * 180) / Math.PI;
    }
    // Map u in [0, 1) strictly across the 5 active transfer steps S01..S05 (indices 1..5)
    const u = Math.max(0, Math.min(0.9999, ttInfo.u));
    const scaled = 1 + u * 5;
    const stepIdx = Math.min(5, Math.floor(scaled));
    const stepProg = scaled - stepIdx;
    turnSnapshot = {
      id: 'turntable',
      activeStepIndex: stepIdx,
      stepProgress: stepProg,
      stepElapsedSec: stepProg * 0.9,
      stepTargetSec: 0.9,
      activeTransitionMet: stepProg >= 0.8,
      liveMeasuredValue: `${worldDeg.toFixed(1)}°`,
      unitStatusTag: activeTtUnit,
      busStatus: `${activeTtUnit} SLEWING`,
    };
  } else {
    const tt1a = findCarInWindow(p, 0.392, 0.422);
    const tt1b = findCarInWindow(p, 0.488, 0.517);
    const tt2b = findCarInWindow(p, 0.863, 0.887);
    let activeTtHit = tt1a;
    let activeDeckRot = handles.turn1ADeck.rotation.y;
    if (tt1b.found) {
      activeTtUnit = 'TT-1B';
      activeTtHit = tt1b;
      activeDeckRot = handles.turn1BDeck.rotation.y;
    } else if (tt2b.found) {
      activeTtUnit = 'TT-2B';
      activeTtHit = tt2b;
      activeDeckRot = handles.turn2BDeck.rotation.y;
    }
    turnDefForCar = TURNTABLE_UNIT_DEFS[activeTtUnit];
    const ttDeg = ((activeDeckRot * 180) / Math.PI).toFixed(1);
    turnSnapshot = activeTtHit.found
      ? evalDefStepFromProgress(
          turnDefForCar,
          0.18 + activeTtHit.u * 0.81,
          activeTtUnit,
          'S120 INDEXING',
          `${ttDeg}°`
        )
      : evalDefStepFromProgress(turnDefForCar, 0.05, activeTtUnit, 'SHOT-BOLT 0°', `${ttDeg}°`);
  }

  // 4. OVERHEAD EMS C-HOOK CARRIER (Car #01 priority during EMS travel 0.515..0.678)
  const emsCar0 = (p >= 0.515 && p < 0.612) || (p >= 0.642 && p < 0.678);
  const emsHit = emsCar0
    ? { found: true, p, u: (p - 0.515) / 0.163, pose: car0Pose }
    : findCarInWindow(p, 0.506, 0.682);
  let emsStepIdx = 0;
  let emsStepProg = 0.2;
  if (emsHit.found) {
    const ep = emsHit.p;
    if (ep < 0.525) {
      emsStepIdx = 1;
      emsStepProg = (ep - 0.506) / 0.019;
    } else if (ep < 0.598) {
      emsStepIdx = 2;
      emsStepProg = (ep - 0.525) / 0.073;
    } else if (ep < 0.64) {
      emsStepIdx = 3;
      emsStepProg = (ep - 0.598) / 0.042;
    } else if (ep < 0.652) {
      emsStepIdx = 4;
      emsStepProg = (ep - 0.64) / 0.012;
    } else if (ep < 0.676) {
      emsStepIdx = 5;
      emsStepProg = (ep - 0.652) / 0.024;
    } else {
      emsStepIdx = 6;
      emsStepProg = (ep - 0.676) / 0.006;
    }
  }
  const emsSnapshot: EquipmentSfcRuntimeSnapshot = {
    id: 'ems',
    activeStepIndex: emsStepIdx,
    stepProgress: Math.max(0, Math.min(1, emsStepProg)),
    stepElapsedSec: Math.max(0, Math.min(1, emsStepProg)) * 1.4,
    stepTargetSec: 1.4,
    activeTransitionMet: emsStepProg >= 0.8,
    liveMeasuredValue: emsHit.found
      ? `X ${emsHit.pose.x.toFixed(1)}m · Y ${emsHit.pose.y.toFixed(2)}m`
      : 'X +15.0m · Y 1.92m',
    unitStatusTag: 'EMS-200',
    busStatus: emsStepIdx === 5 ? 'DROP MAST ACTIVE' : emsHit.found ? '400V BUS CRUISE' : 'BLOCK STANDBY',
  };

  // 5. EV BATTERY MARRIAGE AGV (Car #01 priority at AGV-210 0.612..0.642)
  const agvCar0 = p >= 0.612 && p < 0.642;
  const agvHit = agvCar0
    ? { found: true, p, u: (p - 0.612) / 0.03, pose: car0Pose }
    : findCarInWindow(p, 0.602, 0.648);
  let agvStepIdx = 0;
  let agvStepProg = 0.1;
  if (agvHit.found) {
    const ap = agvHit.p;
    if (ap < 0.614) {
      agvStepIdx = 1;
      agvStepProg = (ap - 0.602) / 0.012;
    } else if (ap < 0.625) {
      agvStepIdx = 2;
      agvStepProg = (ap - 0.614) / 0.011;
    } else if (ap < 0.637) {
      agvStepIdx = 3;
      agvStepProg = (ap - 0.625) / 0.012;
    } else {
      agvStepIdx = 4;
      agvStepProg = (ap - 0.637) / 0.011;
    }
  } else if (handles.batteryLift.position.y > 0.68) {
    agvStepIdx = 4;
    agvStepProg = 1 - Math.min(1, (handles.batteryLift.position.y - 0.62) / 1.28);
  }
  const agvSnapshot: EquipmentSfcRuntimeSnapshot = {
    id: 'agv',
    activeStepIndex: agvStepIdx,
    stepProgress: Math.max(0, Math.min(1, agvStepProg)),
    stepElapsedSec: Math.max(0, Math.min(1, agvStepProg)) * 1.0,
    stepTargetSec: 1.0,
    activeTransitionMet: agvStepProg >= 0.8,
    liveMeasuredValue: `Y +${handles.batteryLift.position.y.toFixed(2)} m · ${
      agvStepIdx === 3 ? '58.0 Nm' : '48V OK'
    }`,
    unitStatusTag: 'AGV-210',
    busStatus: agvStepIdx === 2 || agvStepIdx === 3 ? 'COLUMN RAISED' : 'GROUNDED DOCK',
  };

  // 6. POP-UP CHAIN TRANSFER PU-301 (Car #01 priority at 0.815..0.840)
  const puCar0 = p >= 0.815 && p < 0.84;
  const puHit = puCar0
    ? { found: true, p, u: (p - 0.815) / 0.025, pose: car0Pose }
    : findCarInWindow(p, 0.812, 0.844);
  const puStrokeMm = Math.round(Math.max(0, handles.popUpCarriage.position.y - 0.02) * 1000);
  const puDeg = Math.round((handles.popUpDeck.rotation.y * 180) / Math.PI);
  const popupSnapshot = puHit.found
    ? evalStepFromProgress(
        'popup',
        0.18 + puHit.u * 0.81,
        'PU-301',
        puStrokeMm > 20 ? 'CHAINS LIFTED' : 'SLEW INDEX',
        `+${puStrokeMm} mm · ${puDeg}°`
      )
    : evalStepFromProgress('popup', 0.05, 'PU-301', 'HOME -180°', `+${puStrokeMm} mm`);

  // 7. HIGH-BAY ASRS STACKER CRANE SR-701
  const asrsSnapshot = evalAsrsSnapshot(asrsCtrl);

  // Build exact SpecificSfcSnapshot for whichever equipment instance Car #01 is currently on
  let activeUnit: SpecificSfcSnapshot;
  if (activeForCar === 'conveyor') {
    activeUnit = {
      equipId: 'conveyor',
      unitId: convInfo!.unitId,
      definition: convDef,
      runtime: convSnapshot,
    };
  } else if (activeForCar === 'turntable') {
    activeUnit = {
      equipId: 'turntable',
      unitId: activeTtUnit,
      definition: turnDefForCar,
      runtime: turnSnapshot,
    };
  } else if (activeForCar === 'lift') {
    activeUnit = {
      equipId: 'lift',
      unitId: 'SL-201',
      definition: EQUIPMENT_SFC_DEFS.lift,
      runtime: liftSnapshot,
    };
  } else if (activeForCar === 'ems') {
    activeUnit = {
      equipId: 'ems',
      unitId: 'EMS-200',
      definition: EQUIPMENT_SFC_DEFS.ems,
      runtime: emsSnapshot,
    };
  } else if (activeForCar === 'agv') {
    activeUnit = {
      equipId: 'agv',
      unitId: 'AGV-210',
      definition: EQUIPMENT_SFC_DEFS.agv,
      runtime: agvSnapshot,
    };
  } else {
    activeUnit = {
      equipId: 'popup',
      unitId: 'PU-301',
      definition: EQUIPMENT_SFC_DEFS.popup,
      runtime: popupSnapshot,
    };
  }

  return {
    p,
    activeForCar,
    activeUnit,
    carPose: {
      x: car0Pose.x,
      y: car0Pose.y,
      z: car0Pose.z,
      rotYDeg,
      stage: car0Pose.stage,
      onSkid: car0Pose.onSkid,
      beamsActive: car0Pose.beamsActive,
      wheelSpinRate: car0Pose.wheelSpinRate,
    },
    equipments: {
      conveyor: convSnapshot,
      lift: liftSnapshot,
      turntable: turnSnapshot,
      ems: emsSnapshot,
      agv: agvSnapshot,
      popup: popupSnapshot,
      asrs: asrsSnapshot,
    },
  };
}
