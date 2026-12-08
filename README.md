# Ashish Hiwale — Industrial Automation & Digital Twin Portfolio

Interactive industrial engineering portfolio showcasing material-handling PLC automation, an interactive 3D automotive factory digital twin, a client-side PLC conveyor sequence simulator, and technical project specifications.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **3D Visualization:** Three.js (`WebGLRenderer`, `OrbitControls`, `RoomEnvironment` IBL, `InstancedMesh`, procedural PBR geometries)
- **Icons:** Lucide React
- **Simulation:** Deterministic TypeScript state machines for factory line & conveyor transfer sequencing

## Installation & Development

```bash
npm install
npm run dev
```

The development server starts on `http://localhost:3000`.

### Production Build & Type Check

```bash
npm run lint
npm run build
npm run preview
```

## Architecture Overview

- `src/three/proceduralAssets.ts` — Procedural factory floor/hazard textures and composite multi-part PBR assemblies for all 7 industrial machine categories (Conveyor Systems, Scissor Lifts, Pop-Up Transfers, Turntables, Industrial Sensors, Motors & VFD Cabinet, 6-Axis Robot Cell) with instanced structural columns and conveyor rollers.
- `src/components/FactoryScene.tsx` — WebGL viewport with `isSoftwareGl` pacing, `RoomEnvironment` reflections, `OrbitControls` with smooth damped camera transitions, proxy raycasting, and `webglcontextlost` recovery.
- `src/components/FactorySchematic2D.tsx` — Interactive 2D top-down SVG digital twin fallback for unsupported devices or reduced-motion preferences.
- `src/components/MachineInspector.tsx` — Equipment telemetry, simulated live I/O sensors, PLC requirements, interlocks, sequence steps, and fault conditions.
- `src/simulation/plcStateMachine.ts` & `src/components/ConveyorSimulator.tsx` — Standalone interactive PLC state machine (`AUTO` / `MANUAL`, `START` / `STOP`, sensor forcing, fault latching/reset).
- `src/components/EngineeringExperience.tsx` — Large-scale automotive material-handling case study with an interactive 5-layer architecture diagram (`Sensors → PLC → Motor/VFD → Mechanical → HMI/SCADA`).
- `src/components/ProjectShowcase.tsx`, `src/components/TechnologyStack.tsx`, `src/components/AboutTimelineContact.tsx` — Engineering roadmap (`IN PROGRESS` / `PLANNED` honesty), competency matrix, career timeline, and downloadable CV.

## Asset Attribution & Licences

- **3D Machine Assemblies & Textures:** 100% procedural Three.js PBR geometries and HTML5 Canvas textures authored directly in `src/three/proceduralAssets.ts` (zero external `.glb`/`.usd` runtime fetches, ensuring deterministic loading with no broken asset URLs).
- **OpenUSD / NVIDIA SimReady Pipeline Note:** For external desktop/cloud Omniverse or Isaac Sim deployments, NVIDIA SimReady assets (licensed under NVIDIA OpenUSD/SimReady terms) can be inspected and exported to compressed `.glb` (Draco/Meshopt) via Isaac Sim / Omniverse USD-to-glTF converters and loaded through `GLTFLoader` + `DRACOLoader`.
- **Studio Technical Renders:** Generated image assets stored locally under `src/assets/images/` and bundled into `dist/src/assets/` during production builds.

## Deployment

Build static assets with `npm run build` and deploy the `dist/` output to Vercel, GitHub Pages, or any static/Node host.
