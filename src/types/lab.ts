export type ExperimentId =
  | 'tools-handling'
  | 'home-appliances'
  | 'bicycle-assembly'
  | 'welding-safety'
  | 'gmaw-power-source'
  | 'joint-groove-prep'
  | 'mmaw-carbon-steel'
  | 'solid-modelling'
  | '3d-printing-fdm'
  | 'wood-cnc-router';

export type NavSection =
  | 'dashboard'
  | 'experiment'
  | 'history'
  | 'observations'
  | 'reports'
  | 'resources'
  | 'about';

export type ControlType = 'slider' | 'select';

export interface ExperimentControl {
  id: string;
  label: string;
  symbol: string;
  unit: string;
  type: ControlType;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  defaultValue: number | string;
  description: string;
}

export interface EquationSpec {
  id: string;
  title: string;
  formula: string;
  variables: { symbol: string; meaning: string; unit: string }[];
  assumption?: string;
}

export interface ApparatusItem {
  id: string;
  name: string;
  specification: string;
  functionRole: string;
  safetyNote?: string;
}

export interface VivaQuestion {
  id: string;
  category: 'Theory' | 'Apparatus' | 'Safety' | 'Calculations' | 'Application';
  question: string;
  answer: string;
}

export interface TableColumn {
  key: string;
  label: string;
  unit: string;
  kind: 'measured' | 'calculated';
  precision?: number;
}

export interface GraphConfig {
  id: string;
  title: string;
  xKey: string;
  xLabel: string;
  xUnit: string;
  ySeries: {
    key: string;
    label: string;
    unit: string;
    color: string;
  }[];
  chartType: 'line' | 'bar' | 'area';
  description: string;
}

export interface ExperimentSpec {
  id: ExperimentId;
  number: string;
  title: string;
  shortTitle: string;
  category: string;
  visualizationMode: '2D' | '3D' | 'Hybrid';
  estimatedMinutes: number;
  coverImage?: string;
  introduction: {
    background: string;
    practicalRelevance: string;
    significance: string;
  };
  objectives: string[];
  theory: {
    overview: string;
    physicalInterpretation: string;
    assumptions: string[];
    equations: EquationSpec[];
  };
  apparatus: ApparatusItem[];
  procedure: string[];
  simulationLimitation: string;
  controls: ExperimentControl[];
  columns: TableColumn[];
  graphs: GraphConfig[];
  sampleTrials: Record<string, number | string>[];
  vivaQuestions: VivaQuestion[];
  troubleshootingTips: { issue: string; cause: string; remedy: string }[];
  safetyRules: string[];
}

export type SimParams = Record<string, number | string>;

export interface CalculationStep {
  label: string;
  equation: string;
  substitution: string;
  result: string;
  unit: string;
}

export interface CalculationOutput {
  values: Record<string, number | string>;
  steps: CalculationStep[];
  statusLabel: string;
  statusTone: 'nominal' | 'warning' | 'critical';
  summaryNote: string;
}

export interface ObservationRow {
  id: string;
  trialNo: number;
  timestamp: string;
  isSample?: boolean;
  data: Record<string, number | string>;
}

export interface ExperimentRecord {
  experimentId: ExperimentId;
  openedAt: string | null;
  lastUpdatedAt: string | null;
  completed: boolean;
  observations: ObservationRow[];
  conclusion: string;
  revealedVivaIds: string[];
}

export interface StudentProfile {
  name: string;
  rollNumber: string;
  department: string;
  institution: string;
  course: string;
  semester: string;
}
