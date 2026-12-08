import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { FactoryTourStop } from '../types/industrial';

interface FactoryTourCardProps {
  stops: FactoryTourStop[];
  activeIndex: number;
  paused: boolean;
  progress: number;
  onSelectIndex: (idx: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onTogglePause: () => void;
  onExit: () => void;
}

export default function FactoryTourCard({
  stops,
  activeIndex,
  paused,
  progress,
  onSelectIndex,
  onPrev,
  onNext,
  onTogglePause,
  onExit,
}: FactoryTourCardProps) {
  const stop = stops[activeIndex] ?? stops[0];
  if (!stop) return null;

  const stepLabel = String(activeIndex + 1).padStart(2, '0');
  const totalLabel = String(stops.length).padStart(2, '0');
  const clampedPct = Math.max(0, Math.min(100, progress * 100));

  return (
    <aside
      aria-label="Guided Automatic Factory Equipment Tour"
      className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(700px,95vw)] bg-[#14070F]/95 border border-white/15 shadow-[0_18px_48px_rgba(0,0,0,0.78)] select-none"
    >
      {/* Top dwell progress track */}
      <div className="h-[3px] w-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-[#FFE600] transition-[width] duration-150 ease-linear"
          style={{ width: `${clampedPct.toFixed(1)}%` }}
        />
      </div>

      <div className="px-4 py-3 space-y-2">
        {/* Top bar: unboxed metadata + playback controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono-tabular text-zinc-400 min-w-0">
            <span
              aria-hidden="true"
              className={`w-2 h-2 shrink-0 ${
                paused ? 'bg-[#FF5733]' : 'bg-[#34D399] animate-pulse'
              }`}
            />
            <span className="text-white font-semibold">
              {stepLabel} / {totalLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#FFE600] font-medium">{stop.code}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{stop.zone}</span>
            {paused && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#FF5733]">Paused</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous equipment"
              className="px-2.5 py-1.5 bg-[#240D1B] hover:bg-[#321225] border border-white/12 text-xs text-zinc-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={paused ? 'Resume auto tour' : 'Pause auto tour'}
              className={`px-3 py-1.5 border text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                paused
                  ? 'bg-[#FFE600] hover:bg-[#FFF04D] border-[#FFE600] text-[#11060D]'
                  : 'bg-[#240D1B] hover:bg-[#321225] border-white/15 text-white'
              }`}
            >
              {paused ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#FFE600]" />
                  <span>Pause</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next equipment"
              className="px-2.5 py-1.5 bg-[#240D1B] hover:bg-[#321225] border border-white/12 text-xs text-zinc-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onExit}
              aria-label="Exit auto tour"
              className="ml-1 px-2.5 py-1.5 bg-[#240D1B] hover:bg-[#FF5733]/25 border border-white/12 hover:border-[#FF5733]/60 text-xs text-zinc-300 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>

        {/* Station Explanation */}
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h2 className="text-sm sm:text-base font-display font-semibold text-white tracking-tight">
              {stop.title}
            </h2>
            <span className="text-[11px] text-zinc-400">{stop.subtitle}</span>
          </div>
          <p className="mt-1 text-xs sm:text-[13px] text-zinc-300 leading-snug">
            {stop.summary}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono-tabular text-zinc-400">
            <span className="text-zinc-200">{stop.processHighlight}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#34D399]">{stop.controlNote}</span>
          </div>
        </div>

        {/* Interactive Station Stepper Bar */}
        <div
          role="tablist"
          aria-label="Jump to factory station"
          className="grid gap-1 pt-0.5"
          style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}
        >
          {stops.map((item, idx) => {
            const isCurrent = idx === activeIndex;
            const isVisited = idx < activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`${idx + 1}. ${item.title}`}
                title={`${String(idx + 1).padStart(2, '0')}. ${item.title}`}
                onClick={() => onSelectIndex(idx)}
                className="py-1.5 group cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FFE600]"
              >
                <span
                  className={`block h-1.5 w-full transition-colors ${
                    isCurrent
                      ? 'bg-[#FFE600]'
                      : isVisited
                        ? 'bg-[#FF5733]/60 group-hover:bg-[#FF5733]'
                        : 'bg-white/15 group-hover:bg-white/35'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
