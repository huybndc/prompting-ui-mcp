/** Pure logic behind the "Sửa bằng Forge" drawer in the Duyệt mockup tab. */
import { DEFAULT_GUARDRAILS } from "@/data/guardrails";
import type { ForgeAngle, ForgeFormat, ForgeRequest } from "@/lib/types";

/** `addMockupChangeRequest` cuts the saved text here, so the field stops at the same length. */
export const FORGE_EDIT_NOTE_MAX = 2000;
/** `/api/forge` cuts the project context here. */
export const FORGE_EDIT_CONTEXT_MAX = 1500;

export interface ForgeEditDraft {
  note: string;
  scope: "file" | "task";
  angle: ForgeAngle;
  format: ForgeFormat;
  context: string;
}

export function initialForgeEditDraft(project: string): ForgeEditDraft {
  return { note: "", scope: "file", angle: "direct", format: "standard", context: project };
}

export function forgeEditDraftKey(taskId: string, fileName: string): string {
  return `${taskId}|${fileName}`;
}

/** Scope only decides where the note is saved; every other field changes the prompt. */
export function changesForgePrompt(patch: Partial<ForgeEditDraft>): boolean {
  return Object.keys(patch).some((k) => k !== "scope");
}

export function buildForgeEditRequest(draft: ForgeEditDraft): ForgeRequest {
  return {
    rawInput: draft.note.trim(),
    guardrails: DEFAULT_GUARDRAILS,
    projectContext: draft.context.trim() || undefined,
    selectedSpecimens: [],
    format: draft.format,
    angle: draft.angle,
  };
}

export function buildForgeEditChangeRequest(draft: ForgeEditDraft, fileName: string) {
  return {
    scope: draft.scope,
    fileName: draft.scope === "file" ? fileName : undefined,
    text: draft.note.trim(),
  };
}

export function readForgeEditResponse(data: unknown): { markdown: string; offline: boolean } | null {
  if (!data || typeof data !== "object") return null;
  const { markdown, provider } = data as { markdown?: unknown; provider?: unknown };
  if (typeof markdown !== "string" || !markdown.trim()) return null;
  return { markdown, offline: provider === "offline" };
}

/** Index to focus so Tab stays inside the dialog, or null to let the browser move focus. */
export function trapFocusIndex(count: number, current: number, shift: boolean): number | null {
  if (count <= 0) return null;
  if (current < 0) return shift ? count - 1 : 0;
  if (shift && current === 0) return count - 1;
  if (!shift && current === count - 1) return 0;
  return null;
}
