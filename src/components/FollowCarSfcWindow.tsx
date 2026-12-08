import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Cpu, X } from 'lucide-react';
import {
  AllEquipmentSfcSnapshot,
  EQUIPMENT_SFC_DEFS,
  EQUIPMENT_SFC_ORDER,
  EquipmentSfcId,
} from '../simulation/serpentineSfc';
import { VehicleBuildStage } from '../three/simreadyCar';

interface FollowCarSfcWindowProps {
  snapshot: AllEquipmentSfcSnapshot | null;
  inspectedEquip?: { id: EquipmentSfcId; seq: number } | null;
  onCloseFollowCar: () => void;
}

const STAGE_LABELS: Record<VehicleBuildStage, string> = {
  floorpan: 'FLOORPAN',
  biw: 'BIW SHELL',
  painted: 'CLEARCOAT',
  battery: 'HV BATTERY',
  cockpit: 'COCKPIT',
  glazed: 'GLAZED',
  wheeled: 'WHEELED',
  dyno: 'EOL DYNO',
};

export default function FollowCarSfcWindow({
  snapshot,
  inspectedEquip = null,
  onCloseFollowCar,
}: FollowCarSfcWindowProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [autoFollowEquip, setAutoFollowEquip] = useState(true);
  const [manualEquipId, setManualEquipId] = useState<EquipmentSfcId>('conveyor');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (!inspectedEquip) return;
    setAutoFollowEquip(false);
    setManualEquipId(inspectedEquip.id);
  }, [inspectedEquip]);

  const activeEquipId: EquipmentSfcId = snapshot
    ? autoFollowEquip
      ? snapshot.activeForCar
      : manualEquipId
    : 'conveyor';

  const activeUnitId = snapshot
    ? autoFollowEquip
      ? snapshot.activeUnit.unitId
      : snapshot.equipments[manualEquipId].unitStatusTag || EQUIPMENT_SFC_DEFS[manualEquipId].shortLabel
    : 'CV-101';

  const hasSnapshot = snapshot !== null;
  const activeStepIdx = snapshot
    ? autoFollowEquip
      ? snapshot.activeUnit.runtime.activeStepIndex
      : snapshot.equipments[manualEquipId].activeStepIndex
    : 0;

  // Scroll ONLY inside the SFC list container (never scrolls outer window or shifts layout)
  useEffect(() => {
    if (collapsed || !hasSnapshot) return;
    const container = scrollContainerRef.current;
    const el = stepRefs.current[activeStepIdx];
    if (!container || !el) return;
    const targetTop =
      el.offsetTop - Math.max(0, (container.clientHeight - el.clientHeight) * 0.45);
    container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [activeUnitId, activeStepIdx, collapsed, hasSnapshot]);

  if (!snapshot) return null;

  const def = autoFollowEquip
    ? snapshot.activeUnit.definition
    : EQUIPMENT_SFC_DEFS[manualEquipId];
  const eqSnap = autoFollowEquip
    ? snapshot.activeUnit.runtime
    : snapshot.equipments[manualEquipId];
  const activeStep = def.steps[eqSnap.activeStepIndex] ?? def.steps[0];
  const cyclePct = (snapshot.p * 100).toFixed(0);
  stepRefs.current.length = def.steps.length;

  return (
    <aside
      aria-label="Live Equipment S7-GRAPH Sequential Function Chart"
      className={`hidden md:flex flex-col absolute top-24 xl:top-16 left-4 z-20 w-[311px] lg:w-[333px] bg-[#0A0E14]/95 border border-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.72)] select-none ${
        collapsed ? 'h-auto' : 'h-[339px]'
      }`}
    >
      {/* Window Title Bar */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#121822] border-b border-white/12 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Cpu className="w-3.5 h-3.5 text-[#A3E635] shrink-0" />
          <div className="text-[10.5px] font-mono font-bold tracking-wide text-white truncate">
            {def.fbName}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="px-1 py-0.5 bg-white/8 border border-white/15 text-[8.5px] font-mono text-zinc-300 whitespace-nowrap">
            0.80×
          </span>
          <span className="px-1.5 py-0.5 bg-[#76B900]/20 border border-[#76B900]/60 text-[8.5px] font-mono font-bold text-[#A3E635] whitespace-nowrap">
            {STAGE_LABELS[snapshot.carPose.stage]}
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'Expand Equipment SFC' : 'Collapse Equipment SFC'}
            className="p-0.5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onCloseFollowCar}
            title="Exit Follow Car (C)"
            className="p-0.5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Equipment SFC Selector Tabs */}
      <div className="px-2 py-1 bg-[#0D1219] border-b border-white/10 flex items-center gap-1 overflow-x-auto shrink-0">
        <button
          type="button"
          onClick={() => setAutoFollowEquip((v) => !v)}
          title="Auto-switch SFC to whichever specific equipment Car #01 is inside"
          className={`px-1.5 py-0.5 text-[8.5px] font-mono font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            autoFollowEquip
              ? 'bg-[#76B900]/25 border-[#A3E635] text-[#ECFCCB]'
              : 'bg-[#141A24] border-white/15 text-zinc-400 hover:text-white'
          }`}
        >
          AUTO
        </button>
        {EQUIPMENT_SFC_ORDER.map((eqId) => {
          const itemDef = EQUIPMENT_SFC_DEFS[eqId];
          const isSelected = eqId === activeEquipId;
          const isCarInside = eqId === snapshot.activeForCar;
          return (
            <button
              key={eqId}
              type="button"
              onClick={() => {
                setAutoFollowEquip(false);
                setManualEquipId(eqId);
              }}
              className={`px-1.5 py-0.5 text-[8.5px] font-mono font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isSelected
                  ? 'bg-[#76B900] border-[#A3E635] text-[#090D12]'
                  : isCarInside
                    ? 'bg-[#18221A] border-[#76B900]/55 text-[#A3E635] hover:bg-[#1E2A21]'
                    : 'bg-[#141A24] border-white/12 text-zinc-300 hover:text-white hover:border-white/30'
              }`}
            >
              {isCarInside && autoFollowEquip ? def.shortLabel : itemDef.shortLabel}
              {isCarInside && !isSelected ? '*' : ''}
            </button>
          );
        })}
      </div>

      {/* Compact 3-Cell Live Telemetry Strip */}
      <div className="px-2.5 py-1.5 bg-[#0E131B] border-b border-white/10 grid grid-cols-3 gap-1.5 text-[9.5px] font-mono shrink-0">
        <div className="bg-[#090C11] border border-white/8 px-1.5 py-1">
          <div className="text-[7.5px] text-zinc-500">STEP</div>
          <div className="text-[#A3E635] font-bold truncate">
            {activeStep.stepId} · {activeUnitId}
          </div>
        </div>
        <div className="bg-[#090C11] border border-white/8 px-1.5 py-1">
          <div className="text-[7.5px] text-zinc-500 truncate">{activeStep.sensorLabel}</div>
          <div className="text-amber-300 font-semibold truncate">{eqSnap.liveMeasuredValue}</div>
        </div>
        <div className="bg-[#090C11] border border-white/8 px-1.5 py-1">
          <div className="text-[7.5px] text-zinc-500">CYCLE</div>
          <div className="text-sky-300 font-bold">{cyclePct}%</div>
        </div>
      </div>

      {/* Self-Contained Scrollable SFC Sequence */}
      {!collapsed && (
        <div
          ref={scrollContainerRef}
          className="relative overflow-y-auto custom-scrollbar px-2.5 py-2 space-y-0 flex-1 min-h-0"
        >
          {def.steps.map((step, idx) => {
            const isActive = idx === eqSnap.activeStepIndex;
            const isCompleted = idx < eqSnap.activeStepIndex;
            const transArmed = isActive && eqSnap.activeTransitionMet;

            return (
              <div
                key={`${activeUnitId}-${step.stepId}`}
                ref={(el) => {
                  stepRefs.current[idx] = el;
                }}
              >
                {/* SFC Step Box */}
                <div
                  className={`border transition-colors duration-200 ${
                    isActive
                      ? 'bg-[#76B900]/14 border-[#A3E635] shadow-[0_0_16px_rgba(118,185,0,0.35)]'
                      : isCompleted
                        ? 'bg-[#0F1714]/80 border-emerald-500/30 opacity-85'
                        : 'bg-[#0E131B]/85 border-white/10 opacity-75'
                  }`}
                >
                  {/* Step Header */}
                  <div
                    className={`flex items-center justify-between gap-2 px-2 py-1 ${
                      isActive
                        ? 'bg-[#76B900]/22 border-b border-[#A3E635]/35'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div
                        className={`px-1 py-0.5 text-[9px] font-mono font-bold shrink-0 border ${
                          step.isInitial ? 'ring-1 ring-inset ring-current/60' : ''
                        } ${
                          isActive
                            ? 'bg-[#A3E635] border-[#ECFCCB] text-[#0A0E14]'
                            : isCompleted
                              ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-300'
                              : 'bg-[#18202C] border-white/20 text-zinc-300'
                        }`}
                      >
                        {step.stepId}
                      </div>
                      <div
                        className={`text-[10.5px] font-medium leading-tight truncate ${
                          isActive ? 'text-white font-semibold' : 'text-zinc-300'
                        }`}
                      >
                        {step.title}
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono text-[8.5px]">
                      {isActive ? (
                        <span className="text-[#A3E635] font-bold">
                          {eqSnap.stepElapsedSec.toFixed(1)}s
                        </span>
                      ) : isCompleted ? (
                        <span className="text-emerald-400 font-semibold">DONE</span>
                      ) : (
                        <span className="text-zinc-500">WAIT</span>
                      )}
                    </div>
                  </div>

                  {/* Expanded Actions & Progress ONLY on the Active Step */}
                  {isActive && (
                    <div className="px-2 py-1.5 space-y-1">
                      {step.actions.map((act) => (
                        <div
                          key={act.tag}
                          className="flex items-start gap-1.5 text-[9px] font-mono border-l-2 border-[#A3E635] bg-[#0B1016]/70 pl-1.5 py-0.5"
                        >
                          <span className="px-1 text-[8px] font-bold shrink-0 border bg-[#76B900]/30 border-[#A3E635]/60 text-[#ECFCCB]">
                            {act.qualifier}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-[#BEF264] truncate">
                              {act.tag}
                            </div>
                            <div className="text-[8.5px] font-sans text-zinc-300 leading-tight truncate">
                              {act.detail}
                            </div>
                          </div>
                        </div>
                      ))}

                      <div className="w-full h-1 bg-[#090D12] overflow-hidden mt-1">
                        <div
                          className="h-full bg-[#A3E635] transition-all duration-100"
                          style={{ width: `${Math.round(eqSnap.stepProgress * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Compact IEC 61131-3 Transition Connector */}
                <div className="flex items-center gap-1.5 px-2 py-0.5">
                  <div className="flex flex-col items-center w-5 shrink-0">
                    <div
                      className={`w-0.5 h-1.5 ${
                        isActive
                          ? 'bg-[#A3E635]'
                          : isCompleted
                            ? 'bg-emerald-500/60'
                            : 'bg-white/20'
                      }`}
                    />
                    <div
                      className={`w-3.5 h-0.5 ${
                        transArmed
                          ? 'bg-[#A3E635]'
                          : isCompleted
                            ? 'bg-emerald-400/70'
                            : 'bg-zinc-500/70'
                      }`}
                    />
                    <div
                      className={`w-0.5 h-1.5 ${
                        transArmed
                          ? 'bg-[#A3E635]'
                          : isCompleted
                            ? 'bg-emerald-500/60'
                            : 'bg-white/20'
                      }`}
                    />
                  </div>
                  <div
                    className={`text-[8px] font-mono truncate flex-1 ${
                      transArmed
                        ? 'text-[#A3E635] font-bold'
                        : isActive
                          ? 'text-amber-300'
                          : isCompleted
                            ? 'text-emerald-400/75'
                            : 'text-zinc-500'
                    }`}
                  >
                    <span className="font-bold mr-1">{step.transitionId}:</span>
                    <span>{step.transitionCondition}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
