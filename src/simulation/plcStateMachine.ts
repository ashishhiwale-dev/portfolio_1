import { PlcMode, PlcRunState } from '../types/industrial';

export enum ConveyorStep {
  Idle = 10,
  ConveyIn = 20,
  SensorDetect = 30,
  TransferLift = 40,
  Discharge = 50,
  FaultLatch = 90,
}

export interface ConveyorSimState {
  mode: PlcMode;
  runState: PlcRunState;
  step: ConveyorStep;
  boxPosition: number; // 0 to 100 (% along line)
  pe01Active: boolean; // Entry sensor (around 22%)
  pe02Active: boolean; // Transfer stop sensor (around 50%)
  pe03Active: boolean; // Discharge sensor (around 82%)
  manualPe01Override: boolean | null;
  manualPe02Override: boolean | null;
  motor1Running: boolean;
  motor2Running: boolean;
  transferLiftUp: boolean;
  faultReason: string | null;
  cycleCount: number;
  stepTimerSec: number;
  eventLog: Array<{ id: number; time: string; message: string; level: 'info' | 'warn' | 'fault' }>;
}

export const INITIAL_CONVEYOR_SIM: ConveyorSimState = {
  mode: PlcMode.Auto,
  runState: PlcRunState.Stopped,
  step: ConveyorStep.Idle,
  boxPosition: 8,
  pe01Active: false,
  pe02Active: false,
  pe03Active: false,
  manualPe01Override: null,
  manualPe02Override: null,
  motor1Running: false,
  motor2Running: false,
  transferLiftUp: false,
  faultReason: null,
  cycleCount: 0,
  stepTimerSec: 0,
  eventLog: [
    {
      id: 1,
      time: '00:00:00',
      message: 'PLC initialized in STOP state. Press Start to run simulated sequence.',
      level: 'info',
    },
  ],
};

let logCounter = 2;

function timestamp(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

function appendLog(
  log: ConveyorSimState['eventLog'],
  message: string,
  level: 'info' | 'warn' | 'fault' = 'info'
): ConveyorSimState['eventLog'] {
  const next = [{ id: logCounter++, time: timestamp(), message, level }, ...log];
  return next.slice(0, 8);
}

export type ConveyorSimAction =
  | { type: 'START' }
  | { type: 'STOP' }
  | { type: 'SET_MODE'; mode: PlcMode }
  | { type: 'TRIGGER_FAULT'; reason?: string }
  | { type: 'RESET_FAULT' }
  | { type: 'TOGGLE_SENSOR'; sensor: 'PE01' | 'PE02' }
  | { type: 'MANUAL_STEP' }
  | { type: 'TICK'; dt: number };

export function conveyorSimReducer(state: ConveyorSimState, action: ConveyorSimAction): ConveyorSimState {
  switch (action.type) {
    case 'START': {
      if (state.runState === PlcRunState.Fault) {
        return {
          ...state,
          eventLog: appendLog(state.eventLog, 'Start inhibited: active fault latch must be reset first.', 'warn'),
        };
      }
      const nextStep = state.step === ConveyorStep.Idle ? ConveyorStep.ConveyIn : state.step;
      return {
        ...state,
        runState: PlcRunState.Running,
        step: nextStep,
        eventLog: appendLog(
          state.eventLog,
          `PLC entered RUN (${state.mode} mode) at Step ${nextStep}.`,
          'info'
        ),
      };
    }

    case 'STOP': {
      return {
        ...state,
        runState: PlcRunState.Stopped,
        motor1Running: false,
        motor2Running: false,
        eventLog: appendLog(state.eventLog, 'Controlled STOP commanded — motors de-energized.', 'warn'),
      };
    }

    case 'SET_MODE': {
      return {
        ...state,
        mode: action.mode,
        eventLog: appendLog(state.eventLog, `Operating mode switched to ${action.mode}.`, 'info'),
      };
    }

    case 'TRIGGER_FAULT': {
      const reason = action.reason ?? 'F101: Motor M1 thermal overload / transfer jam simulated';
      return {
        ...state,
        runState: PlcRunState.Fault,
        step: ConveyorStep.FaultLatch,
        motor1Running: false,
        motor2Running: false,
        faultReason: reason,
        eventLog: appendLog(state.eventLog, reason, 'fault'),
      };
    }

    case 'RESET_FAULT': {
      return {
        ...state,
        runState: PlcRunState.Stopped,
        step: ConveyorStep.Idle,
        transferLiftUp: false,
        manualPe01Override: null,
        manualPe02Override: null,
        faultReason: null,
        stepTimerSec: 0,
        eventLog: appendLog(state.eventLog, 'Fault latch cleared. System ready in STOPPED / Step 10.', 'info'),
      };
    }

    case 'TOGGLE_SENSOR': {
      if (action.sensor === 'PE01') {
        const nextOverride = state.manualPe01Override === null ? !state.pe01Active : !state.manualPe01Override;
        return {
          ...state,
          manualPe01Override: nextOverride,
          pe01Active: nextOverride,
          eventLog: appendLog(
            state.eventLog,
            `Sensor I0.2 (PE-01 Entry) manually forced ${nextOverride ? 'TRUE' : 'FALSE'}.`,
            'info'
          ),
        };
      }
      const nextOverride = state.manualPe02Override === null ? !state.pe02Active : !state.manualPe02Override;
      return {
        ...state,
        manualPe02Override: nextOverride,
        pe02Active: nextOverride,
        eventLog: appendLog(
          state.eventLog,
          `Sensor I0.3 (PE-02 Transfer) manually forced ${nextOverride ? 'TRUE' : 'FALSE'}.`,
          'info'
        ),
      };
    }

    case 'MANUAL_STEP': {
      if (state.runState === PlcRunState.Fault) return state;
      if (state.mode !== PlcMode.Manual) return state;
      let nextStep = state.step;
      let nextBox = state.boxPosition;
      let nextLift = state.transferLiftUp;
      let nextCycles = state.cycleCount;

      if (state.step === ConveyorStep.Idle || state.step === ConveyorStep.ConveyIn) {
        nextStep = ConveyorStep.SensorDetect;
        nextBox = 48;
        nextLift = false;
      } else if (state.step === ConveyorStep.SensorDetect) {
        nextStep = ConveyorStep.TransferLift;
        nextBox = 50;
        nextLift = true;
      } else if (state.step === ConveyorStep.TransferLift) {
        nextStep = ConveyorStep.Discharge;
        nextBox = 72;
        nextLift = false;
      } else {
        nextStep = ConveyorStep.ConveyIn;
        nextBox = 10;
        nextLift = false;
        nextCycles += 1;
      }

      return {
        ...state,
        runState: PlcRunState.Running,
        step: nextStep,
        boxPosition: nextBox,
        transferLiftUp: nextLift,
        cycleCount: nextCycles,
        pe01Active: nextBox >= 18 && nextBox <= 28,
        pe02Active: nextBox >= 46 && nextBox <= 54,
        pe03Active: nextBox >= 78 && nextBox <= 88,
        motor1Running: nextStep === ConveyorStep.ConveyIn,
        motor2Running: nextStep === ConveyorStep.Discharge,
        eventLog: appendLog(state.eventLog, `MANUAL step executed -> Step ${nextStep}.`, 'info'),
      };
    }

    case 'TICK': {
      if (state.runState !== PlcRunState.Running || state.mode !== PlcMode.Auto) {
        return state;
      }

      const dt = Math.min(action.dt, 0.1);
      let box = state.boxPosition;
      let step = state.step;
      let m1 = false;
      let m2 = false;
      let lift = state.transferLiftUp;
      let timer = state.stepTimerSec + dt;
      let cycles = state.cycleCount;
      let log = state.eventLog;

      const autoPe01 = box >= 18 && box <= 28;
      const autoPe02 = box >= 46 && box <= 54;
      const autoPe03 = box >= 78 && box <= 88;

      const pe01 = state.manualPe01Override !== null ? state.manualPe01Override : autoPe01;
      const pe02 = state.manualPe02Override !== null ? state.manualPe02Override : autoPe02;
      const pe03 = autoPe03;

      if (step === ConveyorStep.Idle) {
        step = ConveyorStep.ConveyIn;
        timer = 0;
      } else if (step === ConveyorStep.ConveyIn) {
        m1 = true;
        lift = false;
        box += dt * 16;
        if (pe02 || box >= 49) {
          box = 50;
          m1 = false;
          step = ConveyorStep.SensorDetect;
          timer = 0;
          log = appendLog(log, 'PE-02 Transfer sensor active -> braking M1, preparing Pop-Up.', 'info');
        }
      } else if (step === ConveyorStep.SensorDetect) {
        m1 = false;
        if (timer >= 0.65) {
          step = ConveyorStep.TransferLift;
          lift = true;
          timer = 0;
          log = appendLog(log, 'Step 40: Pop-Up Transfer raised (Q0.2 = TRUE).', 'info');
        }
      } else if (step === ConveyorStep.TransferLift) {
        lift = true;
        if (timer >= 0.85) {
          step = ConveyorStep.Discharge;
          lift = false;
          timer = 0;
          log = appendLog(log, 'Step 50: Discharging pallet onto Zone 2 (Motor M2 ON).', 'info');
        }
      } else if (step === ConveyorStep.Discharge) {
        m2 = true;
        lift = false;
        box += dt * 18;
        if (box >= 94) {
          box = 8;
          m2 = false;
          cycles += 1;
          step = ConveyorStep.ConveyIn;
          timer = 0;
          log = appendLog(log, `Cycle #${cycles} complete. Returning to Step 20 (Infeed).`, 'info');
        }
      }

      return {
        ...state,
        step,
        boxPosition: box,
        pe01Active: pe01,
        pe02Active: pe02,
        pe03Active: pe03,
        motor1Running: m1,
        motor2Running: m2,
        transferLiftUp: lift,
        stepTimerSec: timer,
        cycleCount: cycles,
        eventLog: log,
      };
    }

    default:
      return state;
  }
}
