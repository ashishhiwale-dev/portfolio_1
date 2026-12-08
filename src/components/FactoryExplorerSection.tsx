import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CarFront,
  Compass,
  Footprints,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Network,
  Play,
  Sun,
} from 'lucide-react';
import { CAMERA_PRESETS, FACTORY_TOUR_STOPS } from '../data/factoryMachines';
import { AllEquipmentSfcSnapshot, EquipmentSfcId } from '../simulation/serpentineSfc';
import {
  FAULT_HUNT_POOL,
  FaultHuntTarget,
  WalkHudSnapshot,
  WalkStation,
} from '../simulation/walkModeConfig';
import { CameraPreset, FactoryTourStop } from '../types/industrial';
import FactorySchematic2D from './FactorySchematic2D';
import FactoryTourCard from './FactoryTourCard';
import FollowCarSfcWindow from './FollowCarSfcWindow';
import InteractiveRoleStrip from './InteractiveRoleStrip';
import WalkModeHud from './WalkModeHud';

const LazyFactoryScene = lazy(() => import('./FactoryScene'));

const INITIAL_WALK_HUD: WalkHudSnapshot = {
  x: -9.5,
  y: 1.72,
  z: 0.2,
  zone: null,
  nearestStation: null,
  nearestEstop: null,
  yieldWarning: null,
  pointerLocked: false,
  onMezzanine: false,
};

export default function FactoryExplorerSection() {
  const [explorerMode, setExplorerMode] = useState(false);
  const [walkMode, setWalkMode] = useState(false);
  const [walkFlashlight, setWalkFlashlight] = useState(false);
  const [walkCrouch, setWalkCrouch] = useState(false);
  const [walkTeleport, setWalkTeleport] = useState<{ index: number; seq: number } | null>(null);
  const [walkHud, setWalkHud] = useState<WalkHudSnapshot>(INITIAL_WALK_HUD);
  const [activeHmiStation, setActiveHmiStation] = useState<WalkStation | null>(null);
  const [safetyTripReason, setSafetyTripReason] = useState<string | null>(null);
  const [faultHuntActive, setFaultHuntActive] = useState(false);
  const [faultHuntTargets, setFaultHuntTargets] = useState<FaultHuntTarget[]>([]);
  const [clearedFaultIds, setClearedFaultIds] = useState<string[]>([]);
  const [followCar, setFollowCar] = useState(false);
  const [tourMode, setTourMode] = useState(false);
  const [tourPaused, setTourPaused] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [tourElapsedMs, setTourElapsedMs] = useState(0);
  const tourElapsedRef = useRef(0);
  const [nightShift, setNightShift] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [showNetworkOverlay, setShowNetworkOverlay] = useState(false);
  const [lineFault, setLineFault] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [use2DFallback, setUse2DFallback] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset | null>(CAMERA_PRESETS[0]);
  const [sfcTelemetry, setSfcTelemetry] = useState<AllEquipmentSfcSnapshot | null>(null);
  const [inspectedEquip, setInspectedEquip] = useState<{
    id: EquipmentSfcId;
    seq: number;
  } | null>(null);

  const stopToCameraPreset = useCallback(
    (stop: FactoryTourStop): CameraPreset => ({
      id: stop.presetId,
      label: stop.title,
      subtitle: stop.subtitle,
      position: stop.position,
      target: stop.target,
    }),
    []
  );

  const jumpToTourStop = useCallback(
    (nextIndex: number) => {
      const len = FACTORY_TOUR_STOPS.length;
      const wrapped = ((nextIndex % len) + len) % len;
      const stop = FACTORY_TOUR_STOPS[wrapped];
      tourElapsedRef.current = 0;
      setTourIndex(wrapped);
      setTourElapsedMs(0);
      setActivePreset(stopToCameraPreset(stop));
    },
    [stopToCameraPreset]
  );

  const startAutoTour = useCallback(
    (startIndex = 0) => {
      setExplorerMode(true);
      setWalkMode(false);
      setFollowCar(false);
      setTourMode(true);
      setTourPaused(false);
      jumpToTourStop(startIndex);
    },
    [jumpToTourStop]
  );

  useEffect(() => {
    if (!followCar && !activeHmiStation) {
      setSfcTelemetry(null);
      setInspectedEquip(null);
    }
  }, [followCar, activeHmiStation]);

  useEffect(() => {
    if (!walkMode) {
      setActiveHmiStation(null);
      setWalkCrouch(false);
      setWalkFlashlight(false);
    }
  }, [walkMode]);

  const handleStartFaultHunt = useCallback(() => {
    const shuffled = [...FAULT_HUNT_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    setFaultHuntTargets(shuffled);
    setClearedFaultIds([]);
    setFaultHuntActive(true);
  }, []);

  const handleClearStationFault = useCallback((faultId: string) => {
    setClearedFaultIds((prev) => (prev.includes(faultId) ? prev : [...prev, faultId]));
  }, []);

  const handleResetSafetyTrip = useCallback(() => {
    setSafetyTripReason(null);
    setLineFault(false);
  }, []);

  const handleOpenStationHmi = useCallback((station: WalkStation) => {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore pointer lock exit issues
    }
    setActiveHmiStation(station);
  }, []);

  const handleWalkTeleport = useCallback((index: number) => {
    setWalkTeleport((prev) => ({ index, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  // Automatic sequential factory tour progression
  useEffect(() => {
    if (!explorerMode || !tourMode || tourPaused || use2DFallback) return;
    const stop = FACTORY_TOUR_STOPS[tourIndex] ?? FACTORY_TOUR_STOPS[0];
    const durationMs = stop.durationSec * 1000;
    let lastTick = performance.now();

    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.min(250, Math.max(0, now - lastTick));
      lastTick = now;
      tourElapsedRef.current += delta;
      if (tourElapsedRef.current >= durationMs) {
        jumpToTourStop(tourIndex + 1);
      } else {
        setTourElapsedMs(tourElapsedRef.current);
      }
    }, 100);

    return () => window.clearInterval(id);
  }, [explorerMode, tourMode, tourPaused, tourIndex, use2DFallback, jumpToTourStop]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Escape exits Walk HMI / Walk / Follow / Tour Mode first, then expanded viewport; plus Walk & Explorer hotkeys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'Escape') {
        if (walkMode && activeHmiStation) {
          setActiveHmiStation(null);
          return;
        }
        if (walkMode) {
          setWalkMode(false);
          return;
        }
        if (followCar) {
          setFollowCar(false);
          return;
        }
        if (tourMode) {
          setTourMode(false);
          setTourPaused(false);
          return;
        }
        if (isExpanded) {
          setIsExpanded(false);
        }
        return;
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (!explorerMode || use2DFallback) return;

      if (walkMode) {
        if (e.key === 'l' || e.key === 'L') {
          setWalkFlashlight((v) => !v);
          return;
        }
        if (e.key === 'z' || e.key === 'Z') {
          setWalkCrouch((v) => !v);
          return;
        }
        if (e.key === 'e' || e.key === 'E') {
          if (activeHmiStation) {
            setActiveHmiStation(null);
          } else if (walkHud.nearestStation) {
            handleOpenStationHmi(walkHud.nearestStation);
          } else if (walkHud.nearestEstop) {
            setLineFault((v) => {
              const next = !v;
              if (!next) setSafetyTripReason(null);
              return next;
            });
          }
          return;
        }
        if (e.key === 'r' || e.key === 'R') {
          if (safetyTripReason || lineFault) {
            handleResetSafetyTrip();
          } else if (activeHmiStation && faultHuntActive) {
            const match = faultHuntTargets.find(
              (f) => f.stationId === activeHmiStation.id && !clearedFaultIds.includes(f.id)
            );
            if (match) handleClearStationFault(match.id);
          }
          return;
        }
        if (e.key >= '1' && e.key <= '5') {
          handleWalkTeleport(Number(e.key) - 1);
          return;
        }
      }

      if (tourMode && !walkMode && !followCar) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          jumpToTourStop(tourIndex + 1);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          jumpToTourStop(tourIndex - 1);
          return;
        }
        if (e.code === 'Space') {
          e.preventDefault();
          setTourPaused((p) => !p);
          return;
        }
      }

      if (e.key === 'f' || e.key === 'F') {
        setWalkMode((v) => {
          const next = !v;
          if (next) {
            setFollowCar(false);
            setTourMode(false);
          }
          return next;
        });
      } else if (e.key === 'c' || e.key === 'C') {
        setFollowCar((v) => {
          const next = !v;
          if (next) {
            setWalkMode(false);
            setTourMode(false);
          }
          return next;
        });
      } else if (e.key === 't' || e.key === 'T') {
        if (tourMode) {
          setTourMode(false);
          setTourPaused(false);
        } else {
          startAutoTour(0);
        }
      } else if (e.key === 'n' || e.key === 'N') {
        setNightShift((v) => !v);
      } else if (e.key === 'x' || e.key === 'X') {
        setShowNetworkOverlay((v) => !v);
      } else if (e.key === 'j' || e.key === 'J') {
        setLineFault((v) => {
          const next = !v;
          if (!next) setSafetyTripReason(null);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isExpanded,
    walkMode,
    activeHmiStation,
    walkHud,
    safetyTripReason,
    lineFault,
    faultHuntActive,
    faultHuntTargets,
    clearedFaultIds,
    followCar,
    tourMode,
    tourIndex,
    explorerMode,
    use2DFallback,
    jumpToTourStop,
    startAutoTour,
    handleOpenStationHmi,
    handleResetSafetyTrip,
    handleClearStationFault,
    handleWalkTeleport,
  ]);

  const handleSelectPreset = (preset: CameraPreset) => {
    setExplorerMode(true);
    setWalkMode(false);
    setFollowCar(false);
    setTourMode(false);
    setTourPaused(false);
    setActivePreset({ ...preset });
  };

  const activeTourStop = FACTORY_TOUR_STOPS[tourIndex] ?? FACTORY_TOUR_STOPS[0];
  const tourProgress = activeTourStop
    ? Math.min(1, tourElapsedMs / (activeTourStop.durationSec * 1000))
    : 0;

  return (
    <section
      id="factory"
      aria-label="Interactive 3D Automotive Factory Digital Twin"
      className={
        isExpanded
          ? 'fixed inset-0 z-50 w-screen h-screen bg-[#11060D] overflow-hidden'
          : 'relative w-full min-h-[720px] lg:h-[calc(100vh-64px)] bg-[#11060D] overflow-hidden border-b border-white/10'
      }
    >
      {/* 3D WebGL Viewport OR 2D Schematic Fallback */}
      <div className="absolute inset-0">
        {use2DFallback ? (
          <FactorySchematic2D reducedMotion={reducedMotion} />
        ) : (
          <Suspense
            fallback={
              <div className="w-full h-full bg-[#11060D] bg-engineering-grid flex items-center justify-center">
                <div className="text-center space-y-2">
                  <div className="text-sm font-medium text-white">
                    Initializing Industrial Digital Twin
                  </div>
                  <div className="text-xs text-zinc-400">
                    Preparing procedural PBR conveyors, lifts, and robotics...
                  </div>
                </div>
              </div>
            }
          >
            <LazyFactoryScene
              activePreset={activePreset}
              explorerMode={explorerMode}
              walkMode={walkMode}
              walkFlashlight={walkFlashlight}
              walkCrouch={walkCrouch}
              walkTeleport={walkTeleport}
              activeFaultStationIds={
                faultHuntActive
                  ? faultHuntTargets
                      .filter((f) => !clearedFaultIds.includes(f.id))
                      .map((f) => f.stationId)
                  : []
              }
              hmiOpen={Boolean(activeHmiStation)}
              followCar={followCar}
              tourMode={tourMode}
              tourPaused={tourPaused}
              activeRingKey={activeTourStop?.ringKey ?? ''}
              nightShift={nightShift}
              showHotspots={showHotspots}
              showNetworkOverlay={showNetworkOverlay}
              lineFault={lineFault}
              onSelectPreset={handleSelectPreset}
              onTourUserInterrupt={() => setTourPaused(true)}
              onSelectEquipSfc={(id) =>
                setInspectedEquip((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }))
              }
              onSfcTelemetry={setSfcTelemetry}
              onWalkHudUpdate={setWalkHud}
              onWalkSafetyTrip={(curtainLabel) => {
                setSafetyTripReason(`${curtainLabel} broken — Step clear to reset`);
                setLineFault(true);
              }}
              onWebGLUnsupported={() => setUse2DFallback(true)}
              onSceneReady={() => setSceneReady(true)}
              reducedMotion={reducedMotion}
            />
          </Suspense>
        )}
      </div>

      {/* Lightweight non-blocking loading indicator while WebGL compiles */}
      {!use2DFallback && !sceneReady && (
        <div className="absolute top-4 left-4 z-20 px-3 py-1.5 bg-[#190812]/90 border border-white/15 text-xs text-zinc-300">
          Compiling 3D factory scene...
        </div>
      )}

      {/* Balanced Editorial Overlay over Live Interactive 3D Factory (hidden in Explorer Mode) */}
      {!explorerMode && (
        <>
          {/* Measured edge scrims for text legibility while leaving the 3D factory vivid & draggable */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#12050C]/85 via-[#180710]/32 to-[#3A0C24]/35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#12050C]/75 via-[#12050C]/25 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#11060D]/90 via-[#11060D]/35 to-transparent"
          />

          <div className="relative z-10 h-full max-w-7xl mx-auto px-6 lg:px-10 py-6 lg:py-7 flex flex-col justify-between gap-4 pointer-events-none">
            {/* Upper Editorial Framing (Only specific card/buttons catch pointer events; rest passes through to 3D orbit) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pointer-events-none">
              {/* Left: Chamfered Plum Card + Circular Arrow + Viewport Triggers */}
              <div className="lg:col-span-4 flex flex-col items-start pointer-events-none">
                <div className="relative w-full max-w-[305px] pointer-events-auto">
                  <div className="clip-chamfer-card bg-[#481231]/86 backdrop-blur-md border border-[#A62D68]/55 p-5 pb-8 shadow-2xl">
                    <div className="text-[11px] font-mono-tabular text-zinc-300/80 mb-2">
                      (N°001)
                    </div>
                    <h1 className="text-2xl sm:text-[27px] font-display font-bold tracking-tight leading-[1.06] text-white text-balance">
                      Logic that drives{' '}
                      <span className="text-[#FFE600]">precision &amp; motion.</span>
                    </h1>
                    <p className="mt-3 text-xs text-zinc-200/85 leading-relaxed max-w-[215px]">
                      Lorem ipsum dolor sit amet, consectetur adipiscing elit.
                    </p>
                  </div>

                  {/* Tucked Circular Coral CTA with Electric Yellow Ring */}
                  <button
                    type="button"
                    aria-label="Enter Interactive 3D Factory"
                    onClick={() => {
                      setExplorerMode(true);
                      setTourMode(false);
                      setActivePreset({ ...CAMERA_PRESETS[0] });
                    }}
                    className="absolute bottom-1 right-1 w-12 h-12 rounded-full bg-[#FF5733] hover:bg-[#FFE600] text-white hover:text-[#11060D] border-[3px] border-[#FFE600] shadow-[0_10px_28px_rgba(255,87,51,0.45)] flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Primary Viewport Triggers */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setExplorerMode(true);
                      setTourMode(false);
                      setActivePreset({ ...CAMERA_PRESETS[0] });
                    }}
                    className="px-4 py-2.5 bg-[#FFE600] hover:bg-[#FFF04D] text-[#11060D] text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Explore 3D</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startAutoTour(0)}
                    className="px-4 py-2.5 bg-[#1B0914]/90 hover:bg-[#2A0E1F] border border-[#FF5733]/70 text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-[#FF5733]" />
                    <span>Auto Tour</span>
                  </button>
                </div>
              </div>

              {/* Center-Right: Clean Reference Composition (Headline, Index, Hairline & Wave Contour — all non-blocking for 3D drag) */}
              <div className="lg:col-span-8 flex flex-col gap-4 pointer-events-none">
                <div className="flex items-start justify-between gap-4">
                  <a
                    href="#profile"
                    className="pointer-events-auto rounded-full px-4 py-1 border border-white/40 hover:border-[#FFE600] text-[10px] font-mono-tabular tracking-[0.2em] text-zinc-200 hover:text-[#FFE600] uppercase transition-colors"
                  >
                    ABOUT
                  </a>

                  {/* Top-Right Geometric Coral Pixel Mark */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 36 36"
                    className="w-8 h-8 shrink-0 text-[#FF5733]"
                    fill="currentColor"
                  >
                    <rect x="4" y="4" width="8" height="8" />
                    <rect x="24" y="4" width="8" height="8" />
                    <rect x="14" y="10" width="8" height="8" />
                    <rect x="4" y="24" width="8" height="8" />
                    <rect x="24" y="24" width="8" height="8" />
                    <rect x="14" y="18" width="8" height="8" opacity="0.7" />
                  </svg>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-8">
                    <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-display font-bold tracking-tight leading-[1.08] text-white text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
                      Engineering industrial systems{' '}
                      <span className="text-[#FFE600]">
                        from PLC logic to 3D motion.
                      </span>
                    </h2>
                  </div>

                  <div className="md:col-span-4 space-y-1.5 md:text-right">
                    <div className="text-sm font-mono-tabular font-semibold tracking-widest text-[#34D399]">
                      (001)
                    </div>
                    <div className="text-[11px] font-mono-tabular text-zinc-200/90">
                      Drag 3D scene to rotate
                    </div>
                  </div>
                </div>

                {/* Signature Reference Hairline Rule with Diamond Cap + Compact Harmonic Wave Contour */}
                <div className="hidden sm:flex items-center gap-4">
                  <div className="flex-1 flex items-center">
                    <span className="w-2 h-2 rotate-45 bg-white shrink-0" />
                    <span className="h-px flex-1 bg-white/45" />
                  </div>
                  <div className="w-48 h-12 border border-white/25 bg-[#0E070C]/65 overflow-hidden shrink-0">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 240 60"
                      preserveAspectRatio="none"
                      className="w-full h-full"
                    >
                      {Array.from({ length: 8 }).map((_, idx) => {
                        const yBase = 8 + idx * 6;
                        return (
                          <path
                            key={idx}
                            d={`M0 ${yBase} C 60 ${yBase - 12}, 120 ${yBase + 14}, 180 ${yBase - 6} T 240 ${yBase}`}
                            fill="none"
                            stroke="#34D399"
                            strokeOpacity={0.38 + idx * 0.05}
                            strokeWidth="0.9"
                          />
                        );
                      })}
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Anchor: Giant ASHISH H Gradient Wordmark + Interactive Hover Role Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-5 pt-2 pointer-events-none">
              <div className="lg:col-span-5 flex items-start leading-none">
                <span className="font-poster text-[3.3rem] sm:text-[4.6rem] lg:text-[5.8rem] tracking-tight uppercase leading-[0.86] text-transparent bg-clip-text bg-gradient-to-b from-[#FF8AA8] via-[#F43F5E] to-[#9F1239]">
                  ASHISH H
                </span>
                <span className="ml-1.5 mt-1 text-xs sm:text-sm font-mono-tabular font-bold text-[#FFE600]">
                  TM
                </span>
              </div>

              <div className="lg:col-span-7 pointer-events-auto">
                <InteractiveRoleStrip compact />
              </div>
            </div>
          </div>
        </>
      )}

      {/* Minimal Top-Left Navigation Bar in Explorer Mode */}
      {explorerMode && (
        <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 max-w-[calc(100vw-240px)]">
          <button
            type="button"
            onClick={() => {
              setExplorerMode(false);
              setWalkMode(false);
              setFollowCar(false);
              setTourMode(false);
              setTourPaused(false);
              setShowNetworkOverlay(false);
              setLineFault(false);
              setIsExpanded(false);
            }}
            className="px-3.5 py-2 bg-[#14070F]/95 hover:bg-[#230B19] border border-white/15 text-xs font-medium text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Back to Intro
          </button>
          <button
            type="button"
            onClick={() => {
              if (tourMode) {
                setTourMode(false);
                setTourPaused(false);
              } else {
                startAutoTour(0);
              }
            }}
            className={`px-3.5 py-2 border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tourMode
                ? 'bg-[#FFE600] border-[#FFE600] text-[#11060D] font-semibold'
                : 'bg-[#14070F]/95 hover:bg-[#230B19] border-white/15 text-zinc-200'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>{tourMode ? 'Exit Tour (T)' : 'Auto Tour (T)'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setWalkMode((v) => {
                const next = !v;
                if (next) {
                  setFollowCar(false);
                  setTourMode(false);
                }
                return next;
              });
            }}
            className={`px-3.5 py-2 border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              walkMode
                ? 'bg-[#FFE600] border-[#FFE600] text-[#11060D] font-semibold'
                : 'bg-[#14070F]/95 hover:bg-[#230B19] border-white/15 text-zinc-200'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>{walkMode ? 'Exit Walk (F)' : 'Walk the Plant (F)'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFollowCar((v) => {
                const next = !v;
                if (next) {
                  setWalkMode(false);
                  setTourMode(false);
                }
                return next;
              });
            }}
            className={`px-3.5 py-2 border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              followCar
                ? 'bg-[#FFE600] border-[#FFE600] text-[#11060D] font-semibold'
                : 'bg-[#14070F]/95 hover:bg-[#230B19] border-white/15 text-zinc-200'
            }`}
          >
            <CarFront className="w-3.5 h-3.5" />
            <span>{followCar ? 'Exit Ride (C)' : 'Follow Car (C)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setNightShift((v) => !v)}
            className={`px-3.5 py-2 border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              nightShift
                ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                : 'bg-[#14070F]/95 hover:bg-[#230B19] border-white/15 text-zinc-200'
            }`}
          >
            {nightShift ? (
              <Moon className="w-3.5 h-3.5 text-sky-300" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#FFE600]" />
            )}
            <span>{nightShift ? 'Night Shift (N)' : 'Day Shift (N)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className={`px-3.5 py-2 border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              showHotspots
                ? 'bg-[#34D399]/15 border-[#34D399]/60 text-[#34D399]'
                : 'bg-[#14070F]/95 hover:bg-[#230B19] border-white/15 text-zinc-300'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{showHotspots ? '3D Pins: On' : '3D Pins: Off'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNetworkOverlay((v) => !v)}
            className={`px-3.5 py-2 border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              showNetworkOverlay
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                : 'bg-[#14070F]/95 hover:bg-[#230B19] border-white/15 text-zinc-200'
            }`}
          >
            <Network className="w-3.5 h-3.5 text-cyan-300" />
            <span>{showNetworkOverlay ? 'Net X-Ray: On (X)' : 'Net X-Ray (X)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setLineFault((v) => !v)}
            className={`px-3.5 py-2 border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              lineFault
                ? 'bg-red-500/20 border-red-400/70 text-red-200 font-semibold'
                : 'bg-[#14070F]/95 hover:bg-[#230B19] border-white/15 text-zinc-200'
            }`}
          >
            <AlertTriangle className={`w-3.5 h-3.5 ${lineFault ? 'text-red-400' : 'text-[#FF5733]'}`} />
            <span>{lineFault ? 'Clear Fault (J)' : 'Line Fault (J)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="px-3.5 py-2 bg-[#14070F]/95 hover:bg-[#230B19] border border-white/15 text-xs font-medium text-zinc-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {isExpanded ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-[#FFE600]" />
                <span>Exit Full Viewport</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-[#FFE600]" />
                <span>Full Viewport</span>
              </>
            )}
          </button>
          <span className="hidden xl:inline text-xs text-zinc-300 bg-[#14070F]/85 px-3 py-2 border border-white/10">
            {walkMode
              ? 'WASD walk · Shift sprint · Z crouch · L torch · E inspect · 1-5 jump'
              : followCar
                ? 'Chase camera locked to live car carrier · Press C or pick a view to exit'
                : tourMode
                  ? tourPaused
                    ? 'Tour paused · Drag to inspect · Space to resume · ←/→ to step'
                    : 'Auto tour active · Drag anytime to pause & inspect · ←/→ to step'
                  : 'Drag to orbit · Right-drag to pan · Click radar, pin, or station to fly there'}
          </span>
        </div>
      )}

      {/* Interactive Walk Mode HUD (Zone Telemetry, Fault Hunt, Safety Trips, Field HMI, 1-5 Waypoints) */}
      {explorerMode && walkMode && !use2DFallback && (
        <WalkModeHud
          hud={walkHud}
          flashlight={walkFlashlight}
          crouch={walkCrouch}
          lineFault={lineFault}
          safetyTripReason={safetyTripReason}
          activeHmiStation={activeHmiStation}
          sfcTelemetry={sfcTelemetry}
          faultHuntActive={faultHuntActive}
          faultHuntTargets={faultHuntTargets}
          clearedFaultIds={clearedFaultIds}
          onToggleFlashlight={() => setWalkFlashlight((v) => !v)}
          onToggleCrouch={() => setWalkCrouch((v) => !v)}
          onTeleport={handleWalkTeleport}
          onOpenStationHmi={handleOpenStationHmi}
          onCloseStationHmi={() => setActiveHmiStation(null)}
          onToggleLineFault={() =>
            setLineFault((v) => {
              const next = !v;
              if (!next) setSafetyTripReason(null);
              return next;
            })
          }
          onResetSafetyTrip={handleResetSafetyTrip}
          onStartFaultHunt={handleStartFaultHunt}
          onClearStationFault={handleClearStationFault}
        />
      )}

      {/* Live Glowing S7-GRAPH Sequential Function Chart (SFC) Window during Follow Car (C) */}
      {explorerMode && followCar && !use2DFallback && (
        <FollowCarSfcWindow
          snapshot={sfcTelemetry}
          inspectedEquip={inspectedEquip}
          onCloseFollowCar={() => setFollowCar(false)}
        />
      )}

      {/* Guided Automatic Factory Tour Card OR Minimal Camera Views Strip in Explorer Mode */}
      {explorerMode && tourMode && !use2DFallback && (
        <FactoryTourCard
          stops={FACTORY_TOUR_STOPS}
          activeIndex={tourIndex}
          paused={tourPaused}
          progress={tourProgress}
          onSelectIndex={(idx) => jumpToTourStop(idx)}
          onPrev={() => jumpToTourStop(tourIndex - 1)}
          onNext={() => jumpToTourStop(tourIndex + 1)}
          onTogglePause={() => setTourPaused((p) => !p)}
          onExit={() => {
            setTourMode(false);
            setTourPaused(false);
          }}
        />
      )}

      {explorerMode && !tourMode && !walkMode && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[95vw]">
          <div className="bg-[#14070F]/95 border border-white/15 px-3 py-2 flex flex-wrap items-center justify-center gap-1.5 shadow-2xl">
            <span className="text-[11px] text-zinc-400 mr-1 inline-flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-[#FFE600]" />
              <span>Views</span>
            </span>
            {CAMERA_PRESETS.map((preset) => {
              const isActive = activePreset?.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#FFE600] text-[#11060D] font-semibold'
                      : 'bg-[#220B19] text-zinc-300 hover:text-white border border-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
