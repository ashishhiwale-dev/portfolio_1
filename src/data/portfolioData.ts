import {
  ArchitectureLayer,
  EngineeringProject,
  ProjectStatus,
  SkillTier,
  TechSkill,
  TimelineEntry,
} from '../types/industrial';

export const CASE_STUDY_IMAGE = '/src/assets/images/case_study_automotive_conveyor_1796383728372.jpg';

export interface InteractiveRoleItem {
  id: string;
  index: string;
  primaryRole: string;
  revealedRoles: string[];
  tagNote: string;
  summary: string;
}

export const INTERACTIVE_ROLES: InteractiveRoleItem[] = [
  {
    id: 'plc-programmer',
    index: '01',
    primaryRole: 'PLC Programmer',
    revealedRoles: ['TIA Openness', 'C++ Developer', 'SCL Architect'],
    tagNote: 'LAD · GRAPH · OOP',
    summary:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.',
  },
  {
    id: 'controls-systems',
    index: '02',
    primaryRole: 'Controls Engineer',
    revealedRoles: ['PROFINET IRT', 'Safety F-PLC', 'Commissioning'],
    tagNote: 'S7-1500 · ET200SP',
    summary:
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo.',
  },
  {
    id: 'digital-twin',
    index: '03',
    primaryRole: 'Digital Twin Builder',
    revealedRoles: ['Three.js / WebGL', 'OpenUSD', 'Virtual Commissioning'],
    tagNote: '3D KINEMATICS · SIM',
    summary:
      'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  },
];

export const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    id: 'sensors',
    step: '01',
    title: 'Field Sensors & Safety',
    hardware: 'Photoelectric, Proximity, Limit Switches, Light Curtains',
    protocol: '24V DC Discrete I/O · IO-Link · Fail-Safe F-DI',
    role: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    commissioningChecks: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Sed do eiusmod tempor incididunt ut labore et dolore magna.',
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco.',
    ],
  },
  {
    id: 'plc',
    step: '02',
    title: 'PLC Logic & Sequencing',
    hardware: 'Industrial PLC CPU · Distributed Field I/O',
    protocol: 'TIA Portal · LAD · GRAPH · Standardized Blocks',
    role: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
    commissioningChecks: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Duis aute irure dolor in reprehenderit in voluptate velit.',
      'Excepteur sint occaecat cupidatat non proident, sunt in culpa.',
    ],
  },
  {
    id: 'vfd',
    step: '03',
    title: 'Motors & Variable Frequency Drives',
    hardware: 'Geared Motors · Fieldbus VFDs · Hydraulic / Pneumatic Valves',
    protocol: 'PROFINET IO · Drive Telegram · Safe Torque Off',
    role: 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
    commissioningChecks: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Quis autem vel eum iure reprehenderit qui in ea voluptate.',
      'Neque porro quisquam est, qui dolorem ipsum quia dolor sit.',
    ],
  },
  {
    id: 'mechanical',
    step: '04',
    title: 'Mechanical Material Handling',
    hardware: 'Roller Conveyors · Scissor Lifts · Pop-Up Transfers · Turntables',
    protocol: 'Electromechanical & Electro-Hydraulic Actuation',
    role: 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
    commissioningChecks: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Sed ut perspiciatis unde omnis iste natus error sit voluptatem.',
      'At vero eos et accusamus et iusto odio dignissimos ducimus.',
    ],
  },
  {
    id: 'hmi',
    step: '05',
    title: 'HMI / SCADA & Diagnostics',
    hardware: 'Industrial HMI Panels · Supervisory Interface',
    protocol: 'Symbolic Tags · Alarm Buffers · Diagnostic Texts',
    role: 'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium totam rem aperiam.',
    commissioningChecks: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Nam libero tempore, cum soluta nobis est eligendi optio.',
      'Temporibus autem quibusdam et aut officiis debitis aut rerum.',
    ],
  },
];

export const ENGINEERING_PROJECTS: EngineeringProject[] = [
  {
    id: 'project-lorem-01',
    index: '01',
    title: 'Project 01 — Lorem Conveyor Control Library',
    platform: 'PLC / Structured Language',
    language: 'SCL / IEC 61131-3',
    status: ProjectStatus.InProgress,
    summary:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam.',
    image: '/src/assets/images/project_conveyor_library_1796383729153.jpg',
    features: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.',
      'Duis aute irure dolor in reprehenderit in voluptate velit esse.',
    ],
    architectureNotes: [
      'Placeholder Note: Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
      'Architecture details and repository references will be populated in the next content update.',
    ],
    sampleCodeTitle: 'FB_ZoneTemplate.scl (Placeholder)',
    sampleCodeSnippet: `// Placeholder Modular Block Architecture
IF NOT #i_SafetyOk THEN
  #s_State := #STATE_FAULT;
  #q_RunCmd := FALSE;
ELSIF #i_AutoMode THEN
  CASE #s_Step OF
    10: // Lorem Ready State
      IF #i_UpstreamReq THEN #s_Step := 20; END_IF;
    20: // Lorem Transport Active
      #q_RunCmd := TRUE;
      IF #i_ExitSensor THEN #s_Step := 30; END_IF;
  END_CASE;
END_IF;`,
  },
  {
    id: 'project-lorem-02',
    index: '02',
    title: 'Project 02 — Lorem Engineering Automation',
    platform: 'Openness API / C# / C++',
    language: 'C# / C++',
    status: ProjectStatus.Planned,
    summary:
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor.',
    image: '/src/assets/images/project_tia_automation_1796383729415.jpg',
    features: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Automated block generation placeholder from structured manifest.',
      'C++ & Openness integration workflow prototype.',
      'Standardized tag table and alarm matrix export.',
    ],
    architectureNotes: [
      'Placeholder Note: Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
    ],
    sampleCodeTitle: 'OpennessWorkflow.cs (Placeholder)',
    sampleCodeSnippet: `// Placeholder Generator Pipeline
// 1. Parse structured equipment manifest (Zone ID, Drive IP, I/O)
// 2. Connect to engineering workspace API
// 3. Instantiate standardized function blocks & data structures
// 4. Export verification logs`,
  },
  {
    id: 'project-lorem-03',
    index: '03',
    title: 'Project 03 — Lorem 3D Digital Twin Lab',
    platform: 'Three.js / OpenUSD / Simulation',
    language: 'TypeScript / Python',
    status: ProjectStatus.InProgress,
    summary:
      'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat.',
    image: '/src/assets/images/project_digital_twin_1796383729440.jpg',
    features: [
      'Live interactive 3D factory viewport running in this portfolio.',
      'Deterministic state-machine synchronization & auto equipment tour.',
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Sed do eiusmod tempor incididunt ut labore et dolore.',
    ],
    architectureNotes: [
      'Placeholder Note: Live Three.js digital twin prototype active above; additional simulation benchmarks to be added later.',
    ],
    sampleCodeTitle: 'KinematicSync.ts (Placeholder)',
    sampleCodeSnippet: `// Frame-independent state sync placeholder
function updateTwinStep(dt: number, active: boolean) {
  const rate = active ? 1.0 : 0.0;
  conveyorBeltOffset = (conveyorBeltOffset + dt * rate) % 1;
}`,
  },
  {
    id: 'project-lorem-04',
    index: '04',
    title: 'Project 04 — Lorem Machine Telemetry',
    platform: 'OPC UA / C++ / Python',
    language: 'C++ / Python',
    status: ProjectStatus.Planned,
    summary:
      'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum sed ut perspiciatis.',
    image: '/src/assets/images/project_opcua_monitoring_1796383729612.jpg',
    features: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Real-time state telemetry subscription placeholder.',
      'Timestamped fault log and cycle-time diagnostics.',
    ],
    architectureNotes: [
      'Placeholder Note: Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.',
    ],
    sampleCodeTitle: 'TelemetryClient.cpp (Placeholder)',
    sampleCodeSnippet: `// Placeholder Telemetry Subscription
// Subscribe to node endpoints -> stream machine state transitions
// Log fault codes and takt deltas cleanly`,
  },
];

export const TECH_STACK: TechSkill[] = [
  {
    name: 'PLC Programming (LAD / GRAPH)',
    domain: 'Industrial Automation',
    tier: SkillTier.Proficient,
    context: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.',
  },
  {
    name: 'Structured Control (SCL)',
    domain: 'Industrial Automation',
    tier: SkillTier.Learning,
    context: 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip.',
  },
  {
    name: 'Fieldbus & Motion Drives',
    domain: 'Industrial Automation',
    tier: SkillTier.Working,
    context: 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.',
  },
  {
    name: 'Safety Interlocks & Diagnostics',
    domain: 'Industrial Automation',
    tier: SkillTier.Proficient,
    context: 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia.',
  },
  {
    name: 'Engineering Automation (Openness)',
    domain: 'Industrial Software & Simulation',
    tier: SkillTier.Learning,
    context: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.',
  },
  {
    name: 'C++ Systems Development',
    domain: 'Industrial Software & Simulation',
    tier: SkillTier.Learning,
    context: 'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium.',
  },
  {
    name: 'C# / .NET Tooling',
    domain: 'Industrial Software & Simulation',
    tier: SkillTier.Learning,
    context: 'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit.',
  },
  {
    name: '3D Digital Twins (Three.js / USD)',
    domain: 'Industrial Software & Simulation',
    tier: SkillTier.Exploring,
    context: 'Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur.',
  },
  {
    name: 'OPC UA & Telemetry',
    domain: 'Industrial Software & Simulation',
    tier: SkillTier.Exploring,
    context: 'Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam.',
  },
];

export const ENGINEERING_TIMELINE: TimelineEntry[] = [
  {
    period: '20XX – Present',
    role: 'Controls & Automation Role (Placeholder)',
    organization: 'Organization Lorem',
    location: 'Location TBD',
    summary:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    highlights: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco.',
      'Duis aute irure dolor in reprehenderit in voluptate velit.',
    ],
  },
  {
    period: 'R&D Track',
    role: 'Software & Digital Twin Track (Placeholder)',
    organization: 'Independent Lab',
    location: 'Remote / Studio',
    summary:
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
    highlights: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      'Excepteur sint occaecat cupidatat non proident, sunt in culpa.',
    ],
  },
  {
    period: 'Education 01',
    role: 'Engineering Degree (Placeholder)',
    organization: 'University Lorem',
    location: 'City TBD',
    summary:
      'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.',
    highlights: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    ],
  },
  {
    period: 'Education 02',
    role: 'Technical Diploma (Placeholder)',
    organization: 'Institute Lorem',
    location: 'City TBD',
    summary:
      'At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum.',
    highlights: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    ],
  },
];

export function generatePlainTextCV(): string {
  return `====================================================================
ASHISH H — PLACEHOLDER PORTFOLIO DOCUMENT
====================================================================
Contact:  contact@example.com
Focus:    PLC Programming · Openness · C++ · Digital Twins

ABOUT (LOREM IPSUM)
--------------------------------------------------------------------
Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim
ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut
aliquip ex ea commodo consequat.

EXPERIENCE (PLACEHOLDER)
--------------------------------------------------------------------
Role Title Lorem — Organization Lorem (20XX – Present)
• Lorem ipsum dolor sit amet, consectetur adipiscing elit.
• Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
• Ut enim ad minim veniam, quis nostrud exercitation ullamco.

PROJECTS (PLACEHOLDER)
--------------------------------------------------------------------
1. Project 01 — Lorem Conveyor Control Library
2. Project 02 — Lorem Engineering Automation (Openness / C++)
3. Project 03 — Lorem 3D Digital Twin Lab
4. Project 04 — Lorem Machine Telemetry (OPC UA)
`;
}
