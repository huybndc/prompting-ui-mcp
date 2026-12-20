export type ForgeFormat = "standard" | "short" | "criteria";

/** Engineering angle: what the coding agent should do with the request. */
export type ForgeAngle = "direct" | "architect" | "qa" | "review";

export interface ForgeRequest {
  rawInput: string;
  guardrails: string[];
  projectContext?: string;
  selectedSpecimens: string[];
  format?: ForgeFormat;
  angle?: ForgeAngle;
  /** When true, eagerly translate the forged markdown into Vietnamese in the same request. */
  includeVi?: boolean;
}

/** A missing key decision, answered with one click. */
export interface Nudge {
  question: string;
  options: string[];
}

export interface ProjectScanResponse {
  name: string;
  path: string;
  context: string;
  files: string[];
  provider: "groq" | "groq-backup" | "offline";
}

export interface DiscoveredProject {
  name: string;
  dirName: string;
  path: string;
  relPath: string;
  hasDocs: boolean;
  stack?: string;
}

export interface ProjectListResponse {
  root: string;
  projects: DiscoveredProject[];
}

export interface UpgradedTerm {
  from: string;
  term: string;
  specimenId?: string;
  ipa: string;
  meaning: string;
}

export interface ForgeResponse {
  intent: string;
  motionSpecs: string;
  guardrails: string;
  verification: string;
  markdown: string;
  markdownVi: string;
  upgradedTerms: UpgradedTerm[];
  suggestedSpecimenIds: string[];
  nudges: Nudge[];
  angle: ForgeAngle;
  latencyMs: number;
  provider: "groq" | "groq-backup" | "offline";
}

export interface DecodedTerm {
  term: string;
  ipa: string;
  meaning: string;
  hayDocNham: string;
  specimenId?: string;
}

export interface DecodeResponse {
  terms: DecodedTerm[];
  latencyMs: number;
  provider: "groq" | "groq-backup" | "offline";
}

export interface PronounceResponse {
  word: string;
  audioUrl: string | null;
  ipa: string | null;
  /** For multi-word terms without a single recording: per-word US MP3s played in sequence. */
  parts?: { word: string; audioUrl: string }[];
}
