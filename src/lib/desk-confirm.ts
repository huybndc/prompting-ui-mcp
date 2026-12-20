import { deskBlock } from "./history";
import type { ForgeAngle } from "./types";

export interface DeskPreviewOptions {
  markdown: string;
  input: string;
  angle: ForgeAngle;
  project?: string;
  at: Date;
}

/** Exact markdown block that POST /api/desk appends to Desk_App/SPEC.md. */
export function buildDeskPreview(opts: DeskPreviewOptions): string {
  return deskBlock(opts);
}

export interface DeskConfirmKeyEvent {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  isComposing?: boolean;
  targetTag?: string;
  isContentEditable?: boolean;
  isConfirmButton?: boolean;
}

const INTERACTIVE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"]);

export type DeskConfirmKeyAction = "confirm" | "close" | "ignore";

/**
 * Decides what a window keydown should do while the Desk preview card is open:
 * - Escape closes the card (unless a send is already in flight).
 * - Plain Enter confirms when focus is outside interactive controls (if the confirm
 *   button itself is focused, the browser's native button activation handles Enter once).
 */
export function deskConfirmKeyAction(
  e: DeskConfirmKeyEvent,
  opts: { open: boolean; sending: boolean },
): DeskConfirmKeyAction {
  if (!opts.open) return "ignore";
  if (e.key === "Escape") return opts.sending ? "ignore" : "close";
  if (e.key !== "Enter") return "ignore";
  if (opts.sending || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return "ignore";
  if (e.isConfirmButton) return "ignore";
  if (e.isContentEditable) return "ignore";
  const tag = (e.targetTag ?? "").toUpperCase();
  if (INTERACTIVE_TAGS.has(tag)) return "ignore";
  return "confirm";
}
