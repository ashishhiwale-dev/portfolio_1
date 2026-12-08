import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { INTERACTIVE_ROLES, InteractiveRoleItem } from '../data/portfolioData';

interface InteractiveRoleStripProps {
  compact?: boolean;
}

export default function InteractiveRoleStrip({ compact = false }: InteractiveRoleStripProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  return (
    <div
      aria-label="Interactive engineering disciplines — hover or tap to reveal stacked skills"
      className={`grid gap-2.5 ${compact ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 md:grid-cols-3 gap-4'}`}
    >
      {INTERACTIVE_ROLES.map((role: InteractiveRoleItem) => {
        const revealed = activeId === role.id;
        return (
          <div
            key={role.id}
            role="button"
            tabIndex={0}
            aria-expanded={revealed}
            onMouseEnter={() => setActiveId(role.id)}
            onMouseLeave={() => setActiveId((prev) => (prev === role.id ? null : prev))}
            onFocus={() => setActiveId(role.id)}
            onBlur={() => setActiveId((prev) => (prev === role.id ? null : prev))}
            onClick={() => setActiveId((prev) => (prev === role.id ? null : role.id))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveId((prev) => (prev === role.id ? null : role.id));
              }
            }}
            className={`group relative overflow-hidden border transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE600] ${
              compact ? 'p-3' : 'p-5'
            } ${
              revealed
                ? 'bg-[#2C0B1E]/95 border-[#FFE600] shadow-[0_12px_32px_rgba(255,230,0,0.12)]'
                : 'bg-[#190812]/90 border-white/15 hover:border-[#FF5733]/70'
            }`}
          >
            {/* Subtle animated mint waveform backdrop on reveal */}
            <svg
              aria-hidden="true"
              viewBox="0 0 200 48"
              preserveAspectRatio="none"
              className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full transition-opacity duration-300 ${
                revealed ? 'opacity-30' : 'opacity-0'
              }`}
            >
              <path
                d="M0 32 Q 25 12, 50 28 T 100 24 T 150 30 T 200 16"
                fill="none"
                stroke="#34D399"
                strokeWidth="1.5"
              />
              <path
                d="M0 38 Q 30 20, 60 34 T 120 30 T 180 35 T 200 26"
                fill="none"
                stroke="#FFE600"
                strokeWidth="1"
              />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2 text-[10px] font-mono-tabular mb-1.5">
              <span className={revealed ? 'text-[#34D399] font-semibold' : 'text-zinc-400'}>
                ({role.index}) · {role.tagNote}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 transition-transform duration-300 ${
                  revealed ? 'text-[#FFE600] translate-x-0.5 -translate-y-0.5' : 'text-zinc-500'
                }`}
              >
                <span>{revealed ? 'REVEALED' : 'HOVER'}</span>
                <ArrowUpRight className="w-3 h-3" />
              </span>
            </div>

            <div className="relative z-10 min-h-[2.6rem] flex flex-col justify-center">
              <div
                className={`font-display font-bold tracking-tight transition-all duration-300 ${
                  compact ? 'text-sm' : 'text-lg'
                } ${revealed ? 'text-zinc-400 text-[11px] font-mono-tabular uppercase' : 'text-white'}`}
              >
                {role.primaryRole}
              </div>

              {revealed ? (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs sm:text-sm font-display font-bold text-[#FFE600]">
                  {role.revealedRoles.map((sub, i) => (
                    <span key={sub} className="inline-flex items-center gap-1.5">
                      <span>{sub}</span>
                      {i < role.revealedRoles.length - 1 && (
                        <span aria-hidden="true" className="text-[#34D399] text-xs">
                          +
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="mt-0.5 text-[11px] text-zinc-400 truncate">
                  Hover to reveal hidden stack
                </div>
              )}
            </div>

            {!compact && (
              <p className="relative z-10 mt-2 text-xs text-zinc-400 leading-relaxed">
                {role.summary}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
