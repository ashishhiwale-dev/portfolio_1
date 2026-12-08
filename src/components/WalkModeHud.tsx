import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Flashlight,
  Keyboard,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';
import {
  AllEquipmentSfcSnapshot,
  EQUIPMENT_SFC_DEFS,
} from '../simulation/serpentineSfc';
import {
  FaultHuntTarget,
  WALK_WAYPOINTS,
  WalkHudSnapshot,
  WalkStation,
} from '../simulation/walkModeConfig';

const WALK_CONTROL_ROWS: ReadonlyArray<{ keys: string; action: string }> = [
  { keys: 'WASD / Arrows', action: 'Walk' },
  { keys: 'Shift', action: 'Sprint' },
  { keys: 'Mouse / Drag', action: 'Look' },
  { keys: 'Z', action: 'Crouch' },
  { keys: 'L', action: 'Flashlight' },
  { keys: 'E', action: 'HMI / E-Stop' },
  { keys: 'R', action: 'Reset / Clear' },
  { keys: '1 – 5', action: 'Teleport' },
  { keys: 'F / Esc', action: 'Exit Walk' },
];

interface WalkModeHudProps {
  hud: WalkHudSnapshot;
  flashlight: boolean;
  crouch: boolean;
  lineFault: boolean;
  safetyTripReason: string | null;
  activeHmiStation: WalkStation | null;
  sfcTelemetry: AllEquipmentSfcSnapshot | null;
  faultHuntActive: boolean;
  faultHuntTargets: FaultHuntTarget[];
  clearedFaultIds: string[];
  onToggleFlashlight: () => void;
  onToggleCrouch: () => void;
  onTeleport: (index: number) => void;
  onOpenStationHmi: (station: WalkStation) => void;
  onCloseStationHmi: () => void;
  onToggleLineFault: () => void;
  onResetSafetyTrip: () => void;
  onStartFaultHunt: () => void;
  onClearStationFault: (faultId: string) => void;
}

export default function WalkModeHud({
  hud,
  flashlight,
  crouch,
  lineFault,
  safetyTripReason,
  activeHmiStation,
  sfcTelemetry,
  faultHuntActive,
  faultHuntTargets,
  clearedFaultIds,
  onToggleFlashlight,
  onToggleCrouch,
  onTeleport,
  onOpenStationHmi,
  onCloseStationHmi,
  onToggleLineFault,
  onResetSafetyTrip,
  onStartFaultHunt,
  onClearStationFault,
}: WalkModeHudProps) {
  const [showControls, setShowControls] = useState(true);
  const remainingFaults = faultHuntTargets.filter(
    (f) => !clearedFaultIds.includes(f.id)
  );
  const clearedCount = faultHuntTargets.length - remainingFaults.length;
  const oeePercent = faultHuntActive
    ? Math.min(100, 64 + clearedCount * 12)
    : lineFault
      ? 0
      : 98;

  const activeStationFault = activeHmiStation
    ? remainingFaults.find((f) => f.stationId === activeHmiStation.id) ?? null
    : null;

  const hmiEquipDef = activeHmiStation
    ? EQUIPMENT_SFC_DEFS[activeHmiStation.equipId]
    : null;
  const hmiEquipRuntime =
    activeHmiStation && sfcTelemetry
      ? sfcTelemetry.equipments[activeHmiStation.equipId]
      : null;

  return (
    <>
      {/* Subtle First-Person Reticle */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center"
      >
        <div
          className={`w-2 h-2 rounded-full border transition-colors ${
            hud.nearestStation || hud.nearestEstop
              ? 'border-[#FFE600] bg-[#FFE600]/80 scale-125'
              : 'border-white/70 bg-white/25'
          }`}
        />
      </div>

      {/* Top-Center Safety Trip & Pedestrian Yield Banner */}
      {(safetyTripReason || hud.yieldWarning) && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[92vw]">
          {safetyTripReason && (
            <div className="bg-[#1B060D]/95 border border-[#FF5733] px-4 py-2.5 shadow-2xl flex flex-wrap items-center gap-3">
              <ShieldAlert className="w-4 h-4 text-[#FF5733] shrink-0" />
              <div className="text-xs">
                <span className="font-mono-tabular font-bold text-[#FF5733] mr-2">
                  SAFETY TRIP
                </span>
                <span className="text-zinc-100">{safetyTripReason}</span>
              </div>
              <button
                type="button"
                onClick={onResetSafetyTrip}
                className="px-2.5 py-1 bg-[#FFE600] hover:bg-[#FFF04D] text-[#11060D] text-[11px] font-bold font-mono-tabular inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset [R]</span>
              </button>
            </div>
          )}

          {hud.yieldWarning && (
            <div className="bg-[#14070F]/95 border border-[#FFE600]/70 px-3.5 py-1.5 shadow-xl flex items-center gap-2 text-xs font-mono-tabular text-[#FFE600]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{hud.yieldWarning}</span>
            </div>
          )}
        </div>
      )}

      {/* Left Floating Zone Telemetry & Shift Fault Hunt Card */}
      <div className="absolute left-4 bottom-24 z-20 w-72 max-w-[calc(100vw-32px)] space-y-2.5 pointer-events-auto">
        {/* Current Zone Telemetry */}
        <div className="bg-[#14070F]/95 backdrop-blur-md border border-white/15 p-3.5 shadow-2xl">
          <div className="flex items-center justify-between text-[10px] font-mono-tabular mb-1">
            <span className="text-[#34D399]">
              {hud.zone ? `${hud.zone.code} · FLOOR ZONE` : 'OPEN WALKWAY'}
            </span>
            <span className="text-zinc-400">
              {hud.onMezzanine ? 'ELEV +3.2m' : 'GROUND'} · ({hud.x.toFixed(1)},{' '}
              {hud.z.toFixed(1)})
            </span>
          </div>
          <div className="text-sm font-display font-bold text-white leading-snug">
            {hud.zone ? hud.zone.name : 'Factory Floor Perimeter'}
          </div>
          {hud.zone && (
            <p className="mt-1 text-[11px] text-zinc-400 leading-relaxed">
              {hud.zone.summary}
            </p>
          )}
        </div>

        {/* Shift Inspection / Fault Hunt Card */}
        <div className="bg-[#14070F]/95 backdrop-blur-md border border-white/15 p-3.5 shadow-2xl">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular font-semibold text-[#FFE600]">
              <Wrench className="w-3.5 h-3.5" />
              <span>SHIFT FAULT HUNT</span>
            </div>
            <span className="text-[11px] font-mono-tabular text-[#34D399]">
              OEE {oeePercent}%
            </span>
          </div>

          {!faultHuntActive ? (
            <div className="space-y-2">
              <p className="text-[11px] text-zinc-300 leading-relaxed">
                Spawn 3 live floor faults, walk to each HMI cabinet, press{' '}
                <span className="text-[#FFE600] font-mono-tabular">[E]</span>, and restore
                100% OEE.
              </p>
              <button
                type="button"
                onClick={onStartFaultHunt}
                className="w-full py-1.5 px-3 bg-[#FF5733] hover:bg-[#FFE600] text-white hover:text-[#11060D] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Start Shift Fault Hunt
              </button>
            </div>
          ) : remainingFaults.length === 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#34D399]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>All 3 floor faults cleared · 100% OEE</span>
              </div>
              <button
                type="button"
                onClick={onStartFaultHunt}
                className="w-full py-1.5 px-3 bg-[#230B19] hover:bg-[#361026] border border-white/15 text-xs font-medium text-zinc-200 cursor-pointer"
              >
                Run New Fault Shift
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-400">
                <span>Cleared: {clearedCount} / 3</span>
                <span className="text-[#FF5733]">
                  {remainingFaults.length} Active Beacon
                  {remainingFaults.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="p-2 bg-[#230B19] border border-[#FF5733]/40 text-[11px] space-y-0.5">
                <div className="font-mono-tabular text-[#FF5733] font-semibold">
                  NEXT: {remainingFaults[0].code} · {remainingFaults[0].stationLabel}
                </div>
                <div className="text-zinc-300 leading-snug">
                  {remainingFaults[0].hint}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Slide-Over Field HMI & PLC Cabinet Drawer (Press [E] near Station) */}
      {activeHmiStation && (
        <aside
          aria-label="Field HMI Station Inspector"
          className="absolute right-4 top-56 z-30 w-80 max-w-[calc(100vw-32px)] max-h-[calc(100vh-16rem)] overflow-y-auto custom-scrollbar bg-[#14070F]/95 backdrop-blur-md border border-[#FFE600]/60 p-4 shadow-2xl pointer-events-auto"
        >
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <div className="text-[10px] font-mono-tabular text-[#34D399]">
                FIELD HMI · {activeHmiStation.code}
              </div>
              <h3 className="text-base font-display font-bold text-white leading-tight mt-0.5">
                {activeHmiStation.label}
              </h3>
            </div>
            <button
              type="button"
              onClick={onCloseStationHmi}
              aria-label="Close Field HMI"
              className="p-1 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Active Shift Fault Hunt Card if this station is faulted */}
          {activeStationFault && (
            <div className="mt-3 p-3 bg-[#FF5733]/15 border border-[#FF5733] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#FF7A5C] font-bold">
                <span>ALARM {activeStationFault.code}</span>
                <span>{activeStationFault.sensorTag}</span>
              </div>
              <p className="text-xs text-zinc-100 leading-relaxed">
                {activeStationFault.symptom}
              </p>
              <button
                type="button"
                onClick={() => onClearStationFault(activeStationFault.id)}
                className="w-full py-1.5 px-3 bg-[#FFE600] hover:bg-[#FFF04D] text-[#11060D] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Acknowledge &amp; Clear Fault
              </button>
            </div>
          )}

          {/* Local PLC Tag Table */}
          <div className="mt-3 space-y-1.5">
            <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-zinc-400">
              Live Station Diagnostics
            </div>
            {activeHmiStation.plcTags.map((t) => (
              <div
                key={t.tag}
                className="px-2.5 py-1.5 bg-[#220B19] border border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono-tabular"
              >
                <div className="truncate">
                  <div className="text-zinc-200 font-medium">{t.tag}</div>
                  <div className="text-[10px] text-zinc-400 truncate">{t.desc}</div>
                </div>
                <span className="text-[#34D399] shrink-0 font-semibold">
                  {lineFault ? 'HOLD' : t.nominal}
                </span>
              </div>
            ))}
          </div>

          {/* Live Equipment SFC Steps */}
          {hmiEquipDef && hmiEquipRuntime && (
            <div className="mt-3 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between text-[10px] font-mono-tabular text-zinc-400 mb-1.5">
                <span className="inline-flex items-center gap-1 text-[#FFE600] truncate">
                  <Cpu className="w-3 h-3 shrink-0" />
                  <span className="truncate">{hmiEquipDef.title}</span>
                </span>
                <span className="shrink-0 ml-2">{hmiEquipRuntime.unitStatusTag}</span>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto custom-scrollbar">
                {hmiEquipDef.steps.map((st, idx) => {
                  const isAct = idx === hmiEquipRuntime.activeStepIndex;
                  return (
                    <div
                      key={st.stepId}
                      className={`px-2 py-1 text-[10px] font-mono-tabular border flex items-center justify-between ${
                        isAct
                          ? 'border-[#FFE600] bg-[#FFE600]/15 text-white font-semibold'
                          : 'border-white/5 bg-[#1B0914] text-zinc-400'
                      }`}
                    >
                      <span className="truncate">
                        {st.stepId} · {st.title}
                      </span>
                      <span className={isAct ? 'text-[#FFE600]' : ''}>
                        {isAct ? 'RUN' : '--'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Local Line Fault / Reset Toggle */}
          <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLineFault}
              className={`flex-1 py-1.5 px-3 text-xs font-semibold cursor-pointer ${
                lineFault
                  ? 'bg-[#34D399] text-[#11060D]'
                  : 'bg-[#FF5733]/20 border border-[#FF5733]/60 text-[#FF7A5C] hover:bg-[#FF5733]/30'
              }`}
            >
              {lineFault ? 'Reset E-Stop / Resume' : 'Latch Line E-Stop'}
            </button>
          </div>
        </aside>
      )}

      {/* Right-Side Compact Walk Controls Card (tucked cleanly beneath Plant Radar) */}
      {!activeHmiStation && (
        <aside
          aria-label="Walk Mode Controls"
          className="hidden sm:block absolute right-4 top-56 z-20 w-[202px] bg-[#14070F]/95 backdrop-blur-md border border-white/15 shadow-2xl pointer-events-auto"
        >
          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-[10px] font-mono-tabular uppercase tracking-wider text-[#FFE600] hover:bg-white/5 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Keyboard className="w-3.5 h-3.5" />
              <span>Walk Controls</span>
            </span>
            {showControls ? (
              <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            )}
          </button>

          {showControls && (
            <div className="px-3 pb-2.5 pt-1 border-t border-white/10 space-y-1.5">
              {WALK_CONTROL_ROWS.map((row) => (
                <div
                  key={row.keys}
                  className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular leading-tight"
                >
                  <kbd className="px-1.5 py-0.5 bg-[#220B19] border border-white/15 text-[#FFE600] whitespace-nowrap">
                    {row.keys}
                  </kbd>
                  <span className="text-zinc-300 truncate">{row.action}</span>
                </div>
              ))}
            </div>
          )}
        </aside>
      )}

      {/* Bottom Interactive Prompt + Waypoint & Tool Strip */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 max-w-[96vw] pointer-events-auto">
        {/* Proximity Action Prompt ([E] Inspect Station or [E] Slam E-Stop) */}
        {(hud.nearestStation || hud.nearestEstop) && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hud.nearestStation && (
              <button
                type="button"
                onClick={() => onOpenStationHmi(hud.nearestStation!)}
                className="px-4 py-2 bg-[#FFE600] hover:bg-[#FFF04D] text-[#11060D] text-xs font-bold font-mono-tabular shadow-2xl inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span className="px-1.5 py-0.5 bg-[#11060D] text-[#FFE600] text-[10px]">
                  E
                </span>
                <span>Inspect {hud.nearestStation.label}</span>
              </button>
            )}
            {hud.nearestEstop && (
              <button
                type="button"
                onClick={onToggleLineFault}
                className={`px-4 py-2 text-xs font-bold font-mono-tabular shadow-2xl inline-flex items-center gap-2 cursor-pointer whitespace-nowrap border ${
                  lineFault
                    ? 'bg-[#34D399] border-[#34D399] text-[#11060D]'
                    : 'bg-[#FF5733] border-[#FFE600] text-white'
                }`}
              >
                <span className="px-1.5 py-0.5 bg-[#11060D] text-[#FFE600] text-[10px]">
                  E
                </span>
                <span>
                  {lineFault
                    ? `Release ${hud.nearestEstop.code}`
                    : `Slam ${hud.nearestEstop.label}`}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Walk Controls, Flashlight, Crouch & 1-5 Quick Teleport Bar */}
        <div className="bg-[#14070F]/95 border border-white/15 px-3 py-2 flex flex-wrap items-center justify-center gap-1.5 shadow-2xl">
          <button
            type="button"
            onClick={onToggleFlashlight}
            className={`px-2.5 py-1 border text-xs font-mono-tabular inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              flashlight
                ? 'bg-[#FFE600] border-[#FFE600] text-[#11060D] font-semibold'
                : 'bg-[#220B19] border-white/15 text-zinc-200 hover:border-[#FFE600]/50'
            }`}
          >
            <Flashlight className="w-3.5 h-3.5" />
            <span>Torch (L)</span>
          </button>

          <button
            type="button"
            onClick={onToggleCrouch}
            className={`px-2.5 py-1 border text-xs font-mono-tabular inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              crouch
                ? 'bg-[#34D399] border-[#34D399] text-[#11060D] font-semibold'
                : 'bg-[#220B19] border-white/15 text-zinc-200 hover:border-[#34D399]/50'
            }`}
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            <span>Crouch (Z)</span>
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-white/15 mx-0.5" />

          <span className="text-[10px] font-mono-tabular text-zinc-400 inline-flex items-center gap-1 mr-0.5">
            <MapPin className="w-3 h-3 text-[#FF5733]" />
            <span>Jump:</span>
          </span>

          {WALK_WAYPOINTS.map((wp, idx) => (
            <button
              key={wp.key}
              type="button"
              onClick={() => onTeleport(idx)}
              className="px-2 py-1 bg-[#220B19] hover:bg-[#351025] border border-white/10 hover:border-[#FFE600]/60 text-[11px] font-mono-tabular text-zinc-200 cursor-pointer whitespace-nowrap"
            >
              [{wp.key}] {wp.label}
            </button>
          ))}

          <span className="hidden lg:inline text-[10px] font-mono-tabular text-zinc-400 ml-1">
            {hud.pointerLocked ? 'FPS Lock On · ESC to release' : 'Click floor for FPS look'}
          </span>
        </div>
      </div>
    </>
  );
}
