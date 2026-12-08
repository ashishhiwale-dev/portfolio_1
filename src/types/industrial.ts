export enum MachineCategory {
  ConveyorSystems = 'Conveyor Systems',
  ScissorLifts = 'Scissor Lifts',
  PopUpTransfers = 'Pop-Up Transfer Units',
  Turntables = 'Turntables',
  IndustrialSensors = 'Industrial Sensors',
  MotorsAndDrives = 'Motors and Drives',
  RoboticWorkstations = 'Robotic Workstations',
  AsrsSystems = 'ASRS Systems',
}

export enum PlcMode {
  Auto = 'AUTO',
  Manual = 'MANUAL',
}

export enum PlcRunState {
  Stopped = 'STOPPED',
  Running = 'RUNNING',
  Fault = 'FAULT',
}

export enum ProjectStatus {
  Completed = 'COMPLETED',
  InProgress = 'IN PROGRESS',
  Planned = 'PLANNED',
}

export enum SkillTier {
  Proficient = 'Production Experience',
  Working = 'Working Exposure',
  Learning = 'Learning',
  Exploring = 'Exploring',
}

export interface SensorSpec {
  tag: string;
  name: string;
  type: string;
  activeWhen?: 'always' | 'running' | 'pallet_zone_a' | 'pallet_lift' | 'pallet_turn' | 'fault_clear' | 'asrs_fork';
}

export interface MachineDefinition {
  id: string;
  code: string;
  name: string;
  category: MachineCategory;
  shortLabel: string;
  functionalDescription: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  position2D: { x: number; y: number; w: number; h: number };
  typicalSensors: SensorSpec[];
  plcRequirements: string[];
  interlocks: string[];
  sequenceOfOperation: string[];
  faultConditions: string[];
}

export interface AsrsRuntimeState {
  phaseName: string;
  occupiedSlots: boolean[]; // 48 rack slots (6 bays x 2 cols x 4 tiers)
  craneCarryingLoad: boolean;
  infeedVisible: boolean;
  infeedZ: number;
  infeedScale: number;
  outfeedVisible: boolean;
  outfeedZ: number;
  outfeedScale: number;
  putTargetIndex: number | null;
  getTargetIndex: number | null;
}

export interface FactorySimState {
  mode: PlcMode;
  runState: PlcRunState;
  motorRunning: boolean;
  sensorActive: boolean;
  palletProgress: number; // 0 to 1 along main path
  processProgress: number; // 0 to 1 across 4-stage middle Trim & Closure assembly ring
  liftElevation: number; // 0 to 1
  popUpRaised: boolean;
  turntableAngle: number; // radians 0 to PI/2
  robotCyclePhase: number; // radians
  asrsCyclePhase: number; // 0 to 1 ASRS put/pick cycle
  asrsCraneX: number; // world X along high-bay rail
  asrsHoistY: number; // world Y elevation
  asrsForkZ: number; // shuttle extension offset
  asrs: AsrsRuntimeState;
  faultCode: string | null;
  activeStep: number;
}

export interface CameraPreset {
  id: string;
  label: string;
  subtitle?: string;
  position: [number, number, number];
  target: [number, number, number];
  hotspot3D?: [number, number, number];
  machineId?: string;
}

export interface FactoryTourStop {
  id: string;
  presetId: string;
  ringKey?: string;
  code: string;
  zone: string;
  title: string;
  subtitle: string;
  summary: string;
  processHighlight: string;
  controlNote: string;
  durationSec: number;
  position: [number, number, number];
  target: [number, number, number];
}

export interface ArchitectureLayer {
  id: string;
  step: string;
  title: string;
  hardware: string;
  protocol: string;
  role: string;
  commissioningChecks: string[];
}

export interface EngineeringProject {
  id: string;
  index: string;
  title: string;
  platform: string;
  language: string;
  status: ProjectStatus;
  summary: string;
  image: string;
  features: string[];
  architectureNotes: string[];
  sampleCodeSnippet: string;
  sampleCodeTitle: string;
}

export interface TechSkill {
  name: string;
  domain: 'Industrial Automation' | 'Industrial Software & Simulation';
  tier: SkillTier;
  context: string;
}

export interface TimelineEntry {
  period: string;
  role: string;
  organization: string;
  location: string;
  summary: string;
  highlights: string[];
}
