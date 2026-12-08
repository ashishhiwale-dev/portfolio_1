import { useEffect, useReducer, useRef, useState } from 'react';
import { Play, Square, AlertTriangle, RotateCcw, StepForward } from 'lucide-react';
import {
  ConveyorStep,
  INITIAL_CONVEYOR_SIM,
  conveyorSimReducer,
} from '../simulation/plcStateMachine';
import { PlcMode, PlcRunState } from '../types/industrial';

const SEQUENCE_STEPS = [
  { step: ConveyorStep.Idle, label: 'Step 10 · Idle / Ready' },
  { step: ConveyorStep.ConveyIn, label: 'Step 20 · Zone 1 Infeed' },
  { step: ConveyorStep.SensorDetect, label: 'Step 30 · Stop & Centering' },
  { step: ConveyorStep.TransferLift, label: 'Step 40 · Pop-Up Transfer' },
  { step: ConveyorStep.Discharge, label: 'Step 50 · Zone 2 Discharge' },
];

export default function ConveyorSimulator() {
  const [state, dispatch] = useReducer(conveyorSimReducer, INITIAL_CONVEYOR_SIM);
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isInView, setIsInView] = useState(false);

  const isFault = state.runState === PlcRunState.Fault;
  const isRunning = state.runState === PlcRunState.Running;
  const shouldTick = isInView && isRunning && state.mode === PlcMode.Auto;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldTick) return;
    let last = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.08);
      last = now;
      dispatch({ type: 'TICK', dt });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [shouldTick]);

  return (
    <section
      ref={sectionRef}
      id="plc-simulator"
      className="py-20 lg:py-24 px-6 lg:px-10 max-w-7xl mx-auto border-b border-white/10"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs font-mono-tabular text-[#34D399] mb-2">
            (N°004B) · INTERACTIVE PLC VISUALISATION
          </p>
          <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white text-balance">
            Simulated Conveyor{' '}
            <span className="text-[#FFE600]">Transfer Sequence</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-zinc-300 max-w-2xl leading-relaxed">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit — deterministic
            frontend state-machine modeling GRAPH step transitions, photoelectric sensors,
            drive outputs, and fault latching.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular text-zinc-400">
          <span>Cycles Completed: {state.cycleCount}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#FFE600]">Active Step: {state.step}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#34D399]">Simulated Signals Only</span>
        </div>
      </div>

      {/* Main Simulator Workbench */}
      <div className="border border-white/15 bg-[#180812]">
        {/* Top Control Toolbar */}
        <div className="p-4 sm:p-5 border-b border-white/10 bg-[#230B19] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch({ type: 'START' })}
              disabled={isFault}
              className="px-4 py-2 bg-[#FFE600] hover:bg-[#FFF04D] disabled:opacity-40 text-[#11060D] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start</span>
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'STOP' })}
              className="px-4 py-2 bg-[#14070F] hover:bg-[#2E0F21] border border-white/15 text-zinc-100 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop</span>
            </button>

            <div className="inline-flex border border-white/15 bg-[#11060D] p-0.5">
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_MODE', mode: PlcMode.Auto })}
                className={`px-3 py-1.5 text-xs font-mono-tabular transition-colors whitespace-nowrap cursor-pointer ${
                  state.mode === PlcMode.Auto
                    ? 'bg-[#34D399] text-[#11060D] font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                AUTO
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_MODE', mode: PlcMode.Manual })}
                className={`px-3 py-1.5 text-xs font-mono-tabular transition-colors whitespace-nowrap cursor-pointer ${
                  state.mode === PlcMode.Manual
                    ? 'bg-[#FFE600] text-[#11060D] font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                MANUAL
              </button>
            </div>

            {state.mode === PlcMode.Manual && (
              <button
                type="button"
                onClick={() => dispatch({ type: 'MANUAL_STEP' })}
                disabled={isFault}
                className="px-3.5 py-2 bg-[#14070F] hover:bg-[#2E0F21] disabled:opacity-40 border border-[#FFE600]/50 text-[#FFE600] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <StepForward className="w-3.5 h-3.5" />
                <span>Step Forward</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch({ type: 'TOGGLE_SENSOR', sensor: 'PE01' })}
              className={`px-3 py-2 border text-xs font-mono-tabular transition-colors whitespace-nowrap cursor-pointer ${
                state.pe01Active
                  ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#34D399]'
                  : 'border-white/15 bg-[#14070F] text-zinc-300 hover:text-white'
              }`}
            >
              Sensor PE-01: {state.pe01Active ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'TOGGLE_SENSOR', sensor: 'PE02' })}
              className={`px-3 py-2 border text-xs font-mono-tabular transition-colors whitespace-nowrap cursor-pointer ${
                state.pe02Active
                  ? 'border-[#34D399]/60 bg-[#34D399]/15 text-[#34D399]'
                  : 'border-white/15 bg-[#14070F] text-zinc-300 hover:text-white'
              }`}
            >
              Sensor PE-02: {state.pe02Active ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'TRIGGER_FAULT' })}
              className="px-3 py-2 bg-[#FF5733]/15 hover:bg-[#FF5733]/25 border border-[#FF5733]/45 text-[#FF7A5C] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Trigger Fault</span>
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'RESET_FAULT' })}
              className="px-3 py-2 bg-[#14070F] hover:bg-[#2E0F21] border border-white/15 text-zinc-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Fault</span>
            </button>
          </div>
        </div>

        {/* Animated Conveyor Track Visualization */}
        <div className="p-6 sm:p-8 border-b border-white/10 bg-[#11060D]">
          <div className="flex items-center justify-between text-xs font-mono-tabular mb-4">
            <span className="text-zinc-400">ZONE 1 · INFEED (M1)</span>
            <span className="text-[#FFE600]">POP-UP TRANSFER (PU-01)</span>
            <span className="text-zinc-400">ZONE 2 · DISCHARGE (M2)</span>
          </div>

          <div className="relative h-36 border border-white/15 bg-[#1A0914] overflow-hidden px-4 flex items-center">
            {/* Conveyor Zone 1 Bed */}
            <div className="absolute left-4 right-[52%] bottom-7 h-5 border border-white/15 bg-[#2A1020] flex items-center justify-between px-3">
              <span className="text-[10px] font-mono-tabular text-zinc-300">
                M1 {state.motor1Running ? 'RUN' : 'IDLE'}
              </span>
              <div
                className={`w-2 h-2 ${
                  state.motor1Running ? 'bg-[#34D399]' : 'bg-zinc-600'
                }`}
              />
            </div>

            {/* Pop-Up Transfer Mechanism */}
            <div
              className={`absolute left-[48%] -translate-x-1/2 w-24 h-6 border transition-transform duration-200 flex items-center justify-center ${
                state.transferLiftUp
                  ? 'bottom-11 border-[#34D399] bg-[#34D399]/20 text-[#34D399]'
                  : 'bottom-6 border-[#FFE600]/45 bg-[#FFE600]/10 text-[#FFE600]'
              }`}
            >
              <span className="text-[10px] font-mono-tabular font-semibold">
                {state.transferLiftUp ? 'LIFT UP' : 'DOWN'}
              </span>
            </div>

            {/* Conveyor Zone 2 Bed */}
            <div className="absolute left-[52%] right-4 bottom-7 h-5 border border-white/15 bg-[#2A1020] flex items-center justify-between px-3">
              <div
                className={`w-2 h-2 ${
                  state.motor2Running ? 'bg-[#34D399]' : 'bg-zinc-600'
                }`}
              />
              <span className="text-[10px] font-mono-tabular text-zinc-300">
                M2 {state.motor2Running ? 'RUN' : 'IDLE'}
              </span>
            </div>

            {/* Sensor Markers */}
            <div className="absolute left-[23%] top-3 flex flex-col items-center">
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono-tabular border ${
                  state.pe01Active
                    ? 'border-[#34D399] bg-[#34D399]/20 text-[#34D399]'
                    : 'border-white/15 bg-[#14070F] text-zinc-400'
                }`}
              >
                PE-01
              </span>
              <div
                className={`w-px h-14 ${
                  state.pe01Active ? 'bg-[#34D399]' : 'bg-white/10'
                }`}
              />
            </div>

            <div className="absolute left-[50%] -translate-x-1/2 top-3 flex flex-col items-center">
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono-tabular border ${
                  state.pe02Active
                    ? 'border-[#34D399] bg-[#34D399]/20 text-[#34D399]'
                    : 'border-white/15 bg-[#14070F] text-zinc-400'
                }`}
              >
                PE-02
              </span>
              <div
                className={`w-px h-14 ${
                  state.pe02Active ? 'bg-[#34D399]' : 'bg-white/10'
                }`}
              />
            </div>

            <div className="absolute left-[82%] top-3 flex flex-col items-center">
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono-tabular border ${
                  state.pe03Active
                    ? 'border-[#34D399] bg-[#34D399]/20 text-[#34D399]'
                    : 'border-white/15 bg-[#14070F] text-zinc-400'
                }`}
              >
                PE-03
              </span>
              <div
                className={`w-px h-14 ${
                  state.pe03Active ? 'bg-[#34D399]' : 'bg-white/10'
                }`}
              />
            </div>

            {/* Moving Workpiece Skid Box */}
            <div
              style={{
                left: `calc(${state.boxPosition}% - 26px)`,
                bottom: state.transferLiftUp ? '66px' : '48px',
              }}
              className={`absolute w-14 h-9 border flex items-center justify-center font-mono-tabular text-[10px] font-semibold transition-[bottom] duration-150 ${
                isFault
                  ? 'border-[#FF5733] bg-[#FF5733]/25 text-[#FF8C73]'
                  : 'border-[#FFE600] bg-[#FFE600]/20 text-[#FFE600]'
              }`}
            >
              SKID
            </div>
          </div>
        </div>

        {/* Lower Telemetry Grid: PLC Status + Sequence Steps + I/O + Fault Log */}
        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          {/* Column 1: Sequence Steps */}
          <div className="p-5">
            <h3 className="text-xs font-mono-tabular uppercase tracking-wider text-zinc-400 mb-3">
              GRAPH Sequence State Machine
            </h3>
            <div className="space-y-1.5">
              {SEQUENCE_STEPS.map((item) => {
                const active = state.step === item.step;
                return (
                  <div
                    key={item.step}
                    className={`px-3 py-2 border text-xs font-mono-tabular flex items-center justify-between ${
                      active
                        ? 'border-[#FFE600]/65 bg-[#FFE600]/12 text-white font-semibold'
                        : 'border-white/10 bg-[#230B19] text-zinc-400'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className={active ? 'text-[#FFE600]' : ''}>
                      {active ? 'ACTIVE' : '--'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Column 2: I/O Signal Table */}
          <div className="p-5">
            <h3 className="text-xs font-mono-tabular uppercase tracking-wider text-zinc-400 mb-3">
              PLC Process Image (Simulated I/O)
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono-tabular">
              {[
                { addr: 'I0.0', label: 'Start Cmd', val: isRunning },
                { addr: 'Q0.0', label: 'Motor M1', val: state.motor1Running },
                { addr: 'I0.2', label: 'PE-01 Entry', val: state.pe01Active },
                { addr: 'Q0.1', label: 'Motor M2', val: state.motor2Running },
                { addr: 'I0.3', label: 'PE-02 Stop', val: state.pe02Active },
                { addr: 'Q0.2', label: 'Pop-Up Lift', val: state.transferLiftUp },
                { addr: 'I0.4', label: 'PE-03 Exit', val: state.pe03Active },
                { addr: 'Q0.3', label: 'Fault Lamp', val: isFault },
              ].map((sig) => (
                <div
                  key={sig.addr}
                  className="px-2.5 py-2 border border-white/10 bg-[#230B19] flex items-center justify-between gap-2"
                >
                  <span className="text-zinc-200 truncate">
                    {sig.addr} {sig.label}
                  </span>
                  <span
                    className={
                      sig.addr === 'Q0.3' && sig.val
                        ? 'text-[#FF5733] font-semibold'
                        : sig.val
                        ? 'text-[#34D399] font-semibold'
                        : 'text-zinc-500'
                    }
                  >
                    {sig.val ? '1' : '0'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: Fault Banner & Event Log */}
          <div className="p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-xs font-mono-tabular uppercase tracking-wider text-zinc-400 mb-3">
                Diagnostics &amp; Event Log
              </h3>
              {state.faultReason && (
                <div className="mb-3 px-3 py-2 border border-[#FF5733]/50 bg-[#FF5733]/12 text-xs font-mono-tabular text-[#FF8C73]">
                  {state.faultReason}
                </div>
              )}
              <div className="space-y-1.5 max-h-44 overflow-y-auto custom-scrollbar">
                {state.eventLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="text-[11px] font-mono-tabular leading-relaxed border-b border-white/8 pb-1.5"
                  >
                    <span className="text-zinc-500 mr-2">{entry.time}</span>
                    <span
                      className={
                        entry.level === 'fault'
                          ? 'text-[#FF5733]'
                          : entry.level === 'warn'
                          ? 'text-[#FFE600]'
                          : 'text-zinc-200'
                      }
                    >
                      {entry.message}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
