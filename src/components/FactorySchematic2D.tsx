import { useEffect, useState } from 'react';
import { FACTORY_MACHINES } from '../data/factoryMachines';
import { createAsrsController, stepAsrsController } from '../three/asrsController';
import { SerpentineCarPose, evaluateSerpentinePath } from '../three/serpentinePlant';

interface FactorySchematic2DProps {
  reducedMotion?: boolean;
}

const WORLD_X_MIN = -22.5;
const WORLD_X_SPAN = 45.0;
const WORLD_Z_MIN = -17.5;
const WORLD_Z_SPAN = 39.0;

function toSvgX(wx: number): number {
  return ((wx - WORLD_X_MIN) / WORLD_X_SPAN) * 100;
}

function toSvgY(wz: number): number {
  return ((wz - WORLD_Z_MIN) / WORLD_Z_SPAN) * 100;
}

export default function FactorySchematic2D({
  reducedMotion = false,
}: FactorySchematic2DProps) {
  const [frame, setFrame] = useState(() => {
    const ctrl = createAsrsController();
    const asrs = stepAsrsController(ctrl, 0);
    return {
      lineProgress: 0.04,
      asrsCraneX: ctrl.craneX,
      asrs,
    };
  });

  useEffect(() => {
    if (reducedMotion) return;
    const ctrl = createAsrsController();
    let progress = 0.04;
    let last = performance.now();
    let rafId = 0;
    let accum = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.08);
      last = now;
      progress = (progress + dt / 64.0) % 1;
      const asrs = stepAsrsController(ctrl, dt);
      accum += dt;
      if (accum >= 0.05) {
        accum = 0;
        setFrame({
          lineProgress: progress,
          asrsCraneX: ctrl.craneX,
          asrs,
        });
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  const pose: SerpentineCarPose = {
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
  evaluateSerpentinePath(frame.lineProgress, pose);
  const px = toSvgX(pose.x);
  const py = toSvgY(pose.z);

  const serpentinePoints = [
    `${toSvgX(-15.8).toFixed(1)},${toSvgY(-3.8).toFixed(1)}`,
    `${toSvgX(15.0).toFixed(1)},${toSvgY(-3.8).toFixed(1)}`,
    `${toSvgX(15.0).toFixed(1)},${toSvgY(4.2).toFixed(1)}`,
    `${toSvgX(-15.0).toFixed(1)},${toSvgY(4.2).toFixed(1)}`,
    `${toSvgX(-15.0).toFixed(1)},${toSvgY(12.2).toFixed(1)}`,
    `${toSvgX(17.0).toFixed(1)},${toSvgY(12.2).toFixed(1)}`,
  ].join(' ');

  return (
    <div className="w-full h-full bg-[#0B0D10] bg-engineering-grid flex items-center justify-center p-4 sm:p-10">
      <div className="w-full max-w-5xl aspect-[16/9] border border-white/10 bg-[#11151B] relative overflow-hidden">
        <div className="absolute top-3 left-4 text-xs font-mono-tabular text-zinc-400">
          2D TOP-DOWN SERPENTINE DIGITAL TWIN SCHEMATIC · WEBGL FALLBACK VIEW
        </div>

        <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
          {/* Unified 3-Aisle Serpentine Vehicle Flow Path */}
          <polyline
            points={serpentinePoints}
            fill="none"
            stroke="#76B900"
            strokeWidth="1.15"
            strokeDasharray="2 1.4"
          />

          {/* Machine Zones */}
          {FACTORY_MACHINES.map((m) => (
            <g key={m.id}>
              <rect
                x={m.position2D.x}
                y={m.position2D.y}
                width={m.position2D.w}
                height={m.position2D.h}
                rx="1.0"
                fill="rgba(24,28,36,0.9)"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="0.35"
              />
              <text
                x={m.position2D.x + m.position2D.w / 2}
                y={m.position2D.y + m.position2D.h / 2 - 0.8}
                textAnchor="middle"
                fill="#F2F4F7"
                fontSize="2.2"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="600"
              >
                {m.code}
              </text>
              <text
                x={m.position2D.x + m.position2D.w / 2}
                y={m.position2D.y + m.position2D.h / 2 + 2.5}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="1.7"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {m.shortLabel}
              </text>
            </g>
          ))}

          {/* ASRS Stacker Crane Position in High-Bay Aisle */}
          <g transform={`translate(${toSvgX(frame.asrsCraneX)}, ${toSvgY(-10.1)})`}>
            <rect
              x="-2.0"
              y="-1.8"
              width="4.0"
              height="3.6"
              rx="0.4"
              fill={frame.asrs.craneCarryingLoad ? '#76B900' : '#EAB308'}
              stroke="#0B0D10"
              strokeWidth="0.35"
            />
            <text
              x="0"
              y="0.6"
              textAnchor="middle"
              fill="#0B0D10"
              fontSize="1.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="700"
            >
              S/R
            </text>
          </g>

          {/* Animated Serpentine Lead Vehicle */}
          <g transform={`translate(${px}, ${py})`}>
            <rect
              x="-2.8"
              y="-1.9"
              width="5.6"
              height="3.8"
              rx="0.5"
              fill="#A3E635"
              stroke="#0B0D10"
              strokeWidth="0.4"
            />
            <text
              x="0"
              y="0.65"
              textAnchor="middle"
              fill="#0B0D10"
              fontSize="1.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="700"
            >
              EV-01
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
