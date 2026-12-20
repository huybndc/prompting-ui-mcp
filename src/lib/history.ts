import type { ForgeAngle, ForgeFormat, ForgeResponse } from "./types";

export type Outcome = "good" | "bad";

export interface HistoryEntry {
  id: string;
  at: number;
  input: string;
  angle: ForgeAngle;
  format: ForgeFormat;
  project?: string;
  result: ForgeResponse;
  outcome?: Outcome;
}

export const HISTORY_KEY = "prompting-forge-history";
export const HISTORY_MAX = 30;

/** Newest first; re-forging the same input/angle/format replaces the older run instead of duplicating it. */
export function pushHistory(list: HistoryEntry[], entry: HistoryEntry, max = HISTORY_MAX): HistoryEntry[] {
  const same = (e: HistoryEntry) => e.input === entry.input && e.angle === entry.angle && e.format === entry.format;
  return [entry, ...list.filter((e) => !same(e))].slice(0, max);
}

/** Clicking the active outcome again clears it. */
export function rateHistory(list: HistoryEntry[], id: string, outcome: Outcome): HistoryEntry[] {
  return list.map((e) => (e.id === id ? { ...e, outcome: e.outcome === outcome ? undefined : outcome } : e));
}

export function parseHistory(raw: string | null): HistoryEntry[] {
  try {
    const data = JSON.parse(raw ?? "[]") as unknown;
    if (!Array.isArray(data)) return [];
    return data.filter(
      (e): e is HistoryEntry =>
        !!e && typeof e.id === "string" && typeof e.input === "string" && typeof e.at === "number" && typeof e.result?.markdown === "string",
    );
  } catch {
    return [];
  }
}

const ANGLE_LABEL: Record<ForgeAngle, string> = { direct: "Làm luôn", architect: "Lên plan", qa: "Test biên", review: "Audit" };

/** The block Desk's shared SPEC.md receives: a heading agents can find, then the prompt verbatim. */
export function deskBlock(opts: { markdown: string; input: string; angle: ForgeAngle; project?: string; at: Date }): string {
  const stamp = opts.at.toISOString().slice(0, 16).replace("T", " ");
  const meta = [`góc: ${ANGLE_LABEL[opts.angle]}`, opts.project && `dự án: ${opts.project}`].filter(Boolean).join(" · ");
  const ask = opts.input.replace(/\s+/g, " ").trim();
  return [`## Prompting → Desk · ${stamp} UTC`, "", `> ${meta}`, `> Ý gốc: ${ask.length > 200 ? `${ask.slice(0, 200)}…` : ask}`, "", opts.markdown.trim()].join("\n");
}
