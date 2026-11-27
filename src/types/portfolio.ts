export type ChapterId =
  | 'identity'
  | 'about'
  | 'work'
  | 'experience'
  | 'research'
  | 'toolkit'
  | 'education'
  | 'contact';

export type ProjectCategory = 'security' | 'research' | 'fullstack';

export interface ProjectScreenshot {
  src: string;
  alt: string;
  caption: string;
}

export interface ProjectMetric {
  label: string;
  value: string;
  context?: string;
}

export interface SceneTheme {
  id: string;
  accentLight: string;
  accentDark: string;
  washLight: string;
  washDark: string;
  label: string;
  motif: 'lattice' | 'matrix' | 'route' | 'vision';
}

export interface ProjectEntry {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
  category: ProjectCategory[];
  tier: 'featured' | 'archive';
  period: string;
  problem: string;
  objective: string;
  summary: string;
  implementation: string[];
  contribution: string;
  verifiedMetrics?: ProjectMetric[];
  challenges?: string[];
  limitations?: string[];
  stack: string[];
  links?: {
    github?: string;
    doi?: string;
    doiUrl?: string;
  };
  screenshots?: ProjectScreenshot[];
  interactiveModule?: 'pqc-inspector' | 'ntru-explorer' | 'tracefusion-schematic';
  sceneTheme: SceneTheme;
}

export interface NtruClientRow {
  clients: 3 | 5 | 10 | 20;
  plainAcc: number;
  plainF1: number;
  ntruAcc: number;
  ntruF1: number;
  fastEncMs: number;
  fastDecMs: number;
  fastTotalMs: number;
  sympyTotalMs: number;
  plainPayloadKb: number;
  ntruPayloadKb: number;
}

export interface NtruExperimentDataset {
  id: 'wdbc' | 'pneumoniamnist';
  label: string;
  shortLabel: string;
  modelName: string;
  architecture: string;
  paramsCount: number;
  ntruBlocks: number;
  dataModality: string;
  samplesSummary: string;
  keyFinding: string;
  rows: NtruClientRow[];
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  location: string;
  period: string;
  supervisor?: string;
  summary: string;
  highlights: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  university?: string;
  period?: string;
  score: string;
  highlights?: string[];
}

export interface ResearchItem {
  id: string;
  type: 'Research Work' | 'IEEE Conference Paper';
  title: string;
  venueOrOrg: string;
  period: string;
  supervisorOrAuthors: string;
  summary: string;
  highlights: string[];
  doi?: string;
  doiUrl?: string;
}

export interface CertificationItem {
  title: string;
  provider: string;
  date?: string;
}

export interface SkillGroup {
  domain: string;
  summary: string;
  skills: string[];
  isModelGroup?: boolean;
}

export interface CreativeEntry {
  id: string;
  title: string;
  category: string;
  caption: string;
  src: string;
}

export interface CreativeConfig {
  enabled: boolean;
  items: CreativeEntry[];
}
