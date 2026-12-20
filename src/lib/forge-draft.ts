import type { ForgeAngle, ForgeFormat, ForgeResponse } from "./types";

export const FORGE_DRAFT_KEY = "prompting-forge-draft-v1";

export type ForgeLanguage = "EN" | "VI";

export interface ForgeDraft {
  input: string;
  lastInput: string;
  result: ForgeResponse | null;
  language: ForgeLanguage;
  angle: ForgeAngle;
  format: ForgeFormat;
  guardrails: string[];
  historyId: string | null;
}

const ANGLES: ReadonlySet<string> = new Set(["direct", "architect", "qa", "review"]);
const FORMATS: ReadonlySet<string> = new Set(["standard", "short", "criteria"]);

function parseResult(raw: unknown): ForgeResponse | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.markdown !== "string" || !r.markdown.trim()) return null;
  const angle: ForgeAngle = typeof r.angle === "string" && ANGLES.has(r.angle) ? (r.angle as ForgeAngle) : "direct";
  const provider =
    r.provider === "groq" || r.provider === "groq-backup" || r.provider === "offline" ? r.provider : "offline";
  return {
    intent: typeof r.intent === "string" ? r.intent : "",
    motionSpecs: typeof r.motionSpecs === "string" ? r.motionSpecs : "",
    guardrails: typeof r.guardrails === "string" ? r.guardrails : "",
    verification: typeof r.verification === "string" ? r.verification : "",
    markdown: r.markdown,
    markdownVi: typeof r.markdownVi === "string" && r.markdownVi.trim() ? r.markdownVi : r.markdown,
    upgradedTerms: Array.isArray(r.upgradedTerms) ? (r.upgradedTerms as ForgeResponse["upgradedTerms"]) : [],
    suggestedSpecimenIds: Array.isArray(r.suggestedSpecimenIds)
      ? r.suggestedSpecimenIds.filter((x): x is string => typeof x === "string")
      : [],
    nudges: Array.isArray(r.nudges) ? (r.nudges as ForgeResponse["nudges"]) : [],
    angle,
    latencyMs: typeof r.latencyMs === "number" && Number.isFinite(r.latencyMs) ? r.latencyMs : 0,
    provider,
  };
}

/** True when Forge currently holds draft content worth showing the status bar and clear button for. */
export function hasForgeDraft(draft: Pick<ForgeDraft, "input" | "result">): boolean {
  return draft.input.trim().length > 0 || draft.result !== null;
}

export function parseForgeDraft(raw: string | null, defaultGuardrails: string[]): ForgeDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const d = parsed as Record<string, unknown>;
    const input = typeof d.input === "string" ? d.input : "";
    const lastInput = typeof d.lastInput === "string" ? d.lastInput : input;
    const result = parseResult(d.result);
    const language: ForgeLanguage = d.language === "VI" ? "VI" : "EN";
    const angle: ForgeAngle = typeof d.angle === "string" && ANGLES.has(d.angle) ? (d.angle as ForgeAngle) : "direct";
    const format: ForgeFormat =
      typeof d.format === "string" && FORMATS.has(d.format) ? (d.format as ForgeFormat) : "standard";
    const guardrails = Array.isArray(d.guardrails)
      ? d.guardrails.filter((x): x is string => typeof x === "string")
      : [...defaultGuardrails];
    const historyId = typeof d.historyId === "string" && d.historyId ? d.historyId : null;
    return { input, lastInput, result, language, angle, format, guardrails, historyId };
  } catch {
    return null;
  }
}

export function serializeForgeDraft(draft: ForgeDraft): string {
  return JSON.stringify(draft);
}

/** Clears input and result while preserving user's chosen angle, format, and guardrails. */
export function clearDraftKeepingSettings(draft: ForgeDraft): ForgeDraft {
  return {
    ...draft,
    input: "",
    lastInput: "",
    result: null,
    language: "EN",
    historyId: null,
  };
}

/** Incoming brief from Voice or Studio overwrites input and hides the previous result (kept in History). */
export function applyIncomingBrief(draft: ForgeDraft, text: string): ForgeDraft {
  return {
    ...draft,
    input: text.trim(),
    lastInput: "",
    result: null,
    language: "EN",
    historyId: null,
  };
}
