import { useState } from 'react';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { ARCHITECTURE_LAYERS, CASE_STUDY_IMAGE } from '../data/portfolioData';

export default function EngineeringExperience() {
  const [selectedLayerId, setSelectedLayerId] = useState<string>(ARCHITECTURE_LAYERS[1].id);
  const [imgFailed, setImgFailed] = useState(false);

  const selectedLayer =
    ARCHITECTURE_LAYERS.find((l) => l.id === selectedLayerId) ?? ARCHITECTURE_LAYERS[0];

  return (
    <section
      id="experience"
      className="py-20 lg:py-24 px-6 lg:px-10 max-w-7xl mx-auto border-b border-white/10"
    >
      {/* Header & Placeholder Case Study Intro */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch mb-14">
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-mono-tabular text-[#34D399] mb-2">
              (N°002) · CONTROL ARCHITECTURE · LOREM IPSUM
            </p>
            <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white text-balance">
              Material Handling Architecture{' '}
              <span className="text-[#FFE600]">Lorem Ipsum</span>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-zinc-300 leading-relaxed">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod
              tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim
              veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip.
            </p>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-b border-white/10 py-5">
              <div>
                <div className="text-2xl font-bold font-mono-tabular text-[#FFE600]">
                  200+
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  Lorem Conveyor Zones
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono-tabular text-white">
                  S7-1500
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  PLC Logic Placeholder
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono-tabular text-[#FF5733]">
                  5 Layers
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  Interactive Stack Flow
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2.5 text-xs text-zinc-400 bg-[#1B0914] border border-white/10 p-3.5">
            <Info className="w-4 h-4 text-[#FFE600] shrink-0 mt-0.5" />
            <span>
              Placeholder architecture overview. Lorem ipsum dolor sit amet, consectetur
              adipiscing elit — final project details will be added here.
            </span>
          </div>
        </div>

        {/* Visual Frame */}
        <div className="lg:col-span-6 relative border border-white/12 bg-[#1A0813] min-h-[300px] overflow-hidden">
          {!imgFailed ? (
            <img
              src={CASE_STUDY_IMAGE}
              alt="Automated material handling conveyor architecture placeholder visual"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-engineering-grid flex items-center justify-center p-8 text-center">
              <div className="text-sm text-zinc-300">
                Automation Architecture Visualization
              </div>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#11060D]/90 via-[#11060D]/55 to-transparent">
            <div className="text-xs font-mono-tabular text-[#FFE600]">
              Scope: Roller Conveyors · Scissor Lifts · Pop-Up Transfers · Turntables
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 5-Stage Control Architecture Diagram */}
      <div className="border border-white/12 bg-[#180812] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h3 className="text-lg font-display font-semibold text-white">
              Interactive Control Architecture
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Select any layer to inspect placeholder specs and commissioning notes.
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-[#34D399]">
            Sensors → PLC → Motor/VFD → Mechanical → HMI/SCADA
          </span>
        </div>

        {/* 5-Stage Flow Nodes */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-stretch mb-6">
          {ARCHITECTURE_LAYERS.map((layer, index) => {
            const active = layer.id === selectedLayerId;
            return (
              <div key={layer.id} className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`flex-1 text-left p-4 border transition-colors cursor-pointer ${
                    active
                      ? 'border-[#FFE600] bg-[#3A1027]/70'
                      : 'border-white/10 bg-[#12060D] hover:border-[#FF5733]/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono-tabular mb-1.5">
                    <span className={active ? 'text-[#FFE600]' : 'text-zinc-500'}>
                      {layer.step}
                    </span>
                    {index < ARCHITECTURE_LAYERS.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-zinc-600 hidden md:block" />
                    )}
                  </div>
                  <div className="text-sm font-semibold text-white leading-snug">
                    {layer.title}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1 line-clamp-2">
                    {layer.hardware}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Selected Layer Detailed Specification */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-white/10 pt-6">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
              <span className="text-[#FFE600] font-semibold">
                LAYER {selectedLayer.step}
              </span>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span className="text-zinc-300">{selectedLayer.protocol}</span>
            </div>
            <h4 className="text-xl font-semibold text-white">{selectedLayer.title}</h4>
            <p className="text-sm text-zinc-300 leading-relaxed">{selectedLayer.role}</p>
            <p className="text-xs text-zinc-400">
              Typical Hardware: {selectedLayer.hardware}
            </p>
          </div>

          <div className="lg:col-span-5 bg-[#12060D] border border-white/10 p-4">
            <h5 className="text-xs font-medium text-zinc-400 mb-2.5">
              Commissioning &amp; Verification Checklist
            </h5>
            <ul className="space-y-2">
              {selectedLayer.commissioningChecks.map((check, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-zinc-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] mt-0.5 shrink-0" />
                  <span>{check}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
