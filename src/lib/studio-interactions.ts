import { stateOf, type PageRow, type Screen, type StateRow } from "./studio";
import type { StudioTab } from "./studio-link";

export type ReviewDraft = {
  screenId: string;
  text: string;
  score: string;
};

/** Build an editable review draft bound to a specific screen ID. */
export function openReviewDraft(screen: Pick<Screen, "id" | "review">): ReviewDraft {
  return {
    screenId: screen.id,
    text: screen.review?.comment ?? "",
    score: screen.review?.score ? String(screen.review.score) : "",
  };
}

/** Toggle the review editor for `screen`: close if already open for the same screen, else open fresh for `screen`. */
export function toggleReviewDraft(
  current: ReviewDraft | null,
  screen: Pick<Screen, "id" | "review">,
): ReviewDraft | null {
  if (current && current.screenId === screen.id) return null;
  return openReviewDraft(screen);
}

/** Drop the draft immediately if the user switched screens, mode, or tab so a review can never save onto another image. */
export function syncReviewDraftForView(
  current: ReviewDraft | null,
  view: { tab: StudioTab; mode: "saved" | "live"; shownId: string | undefined },
): ReviewDraft | null {
  if (!current) return null;
  if (view.tab !== "screens" || view.mode !== "saved" || !view.shownId) return null;
  if (current.screenId !== view.shownId) return null;
  return current;
}

/** Only allow saving when the draft matches the currently shown screen, is non-empty, and no request is in flight. */
export function canSaveReviewDraft(
  draft: ReviewDraft | null,
  shownId: string | undefined,
  busy: boolean,
): boolean {
  return Boolean(!busy && draft && shownId && draft.screenId === shownId && draft.text.trim().length > 0);
}

/** Scroll the stage into view after picking a state when the stage sits mostly below the viewport (stacked mobile layout). */
export function shouldScrollStageIntoView(
  rect: { top: number; bottom: number },
  viewportHeight: number,
): boolean {
  if (viewportHeight <= 0) return false;
  return rect.top >= viewportHeight * 0.65;
}

export type StudioKeyAction =
  | "close-review"
  | "prev-state"
  | "next-state"
  | "prev-version"
  | "next-version";

export type StudioKeyInput = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  tab: StudioTab;
  mode: "saved" | "live";
  editingReview: boolean;
  isEditableTarget: boolean;
  modalOpen: boolean;
};

/** Resolve keyboard shortcuts for the Studio Screens stage without stealing keys from modals or text inputs. */
export function resolveStudioKeyAction(input: StudioKeyInput): StudioKeyAction | null {
  if (input.modalOpen) return null;
  const hasModifier = input.ctrlKey || input.metaKey || input.altKey || input.shiftKey;
  if (input.editingReview) {
    if (input.key === "Escape" && !hasModifier) return "close-review";
    return null;
  }
  if (input.tab !== "screens" || input.mode !== "saved") return null;
  if (hasModifier || input.isEditableTarget) return null;
  if (input.key === "ArrowUp") return "prev-state";
  if (input.key === "ArrowDown") return "next-state";
  if (input.key === "ArrowLeft") return "prev-version";
  if (input.key === "ArrowRight") return "next-version";
  return null;
}

export type FlatStateItem = { pageName: string; row: StateRow };

/** Flatten visible pages and states in sidebar display order. */
export function flattenStateRows(pages: PageRow[]): FlatStateItem[] {
  const out: FlatStateItem[] = [];
  for (const p of pages) {
    for (const row of p.states) {
      out.push({ pageName: p.name, row });
    }
  }
  return out;
}

/** Step to the previous (-1) or next (+1) state in the visible sidebar list; clamps at list bounds. */
export function stepStateRow(
  pages: PageRow[],
  current: Pick<Screen, "name" | "state"> | null | undefined,
  delta: -1 | 1,
): FlatStateItem | null {
  const items = flattenStateRows(pages);
  if (items.length === 0) return null;
  if (!current) return delta === 1 ? items[0] : items[items.length - 1];
  const curState = stateOf(current);
  const idx = items.findIndex((it) => it.pageName === current.name && it.row.state === curState);
  if (idx === -1) return delta === 1 ? items[0] : items[items.length - 1];
  const nextIdx = idx + delta;
  if (nextIdx < 0 || nextIdx >= items.length) return null;
  return items[nextIdx];
}

/** Step to the previous (-1) or next (+1) version in the stage version strip; clamps at list bounds. */
export function stepVersion(
  versions: Screen[],
  currentId: string | undefined,
  delta: -1 | 1,
): Screen | null {
  if (versions.length < 2 || !currentId) return null;
  const idx = versions.findIndex((v) => v.id === currentId);
  if (idx === -1) return null;
  const nextIdx = idx + delta;
  if (nextIdx < 0 || nextIdx >= versions.length) return null;
  return versions[nextIdx];
}

export const MSG_AUTO_CLEAR_MS = 4000;

/** Auto-clear status messages once idle, unless an actionable retry button is attached. */
export function shouldAutoClearMsg(state: {
  msg: string;
  busy: boolean;
  runningFlow: boolean;
  retryKind: "capture" | "flow" | null;
}): boolean {
  return state.msg.length > 0 && !state.busy && !state.runningFlow && state.retryKind === null;
}

/** Pressing Escape inside the screen search input clears non-empty search text. */
export function shouldClearSearchOnKey(key: string, value: string): boolean {
  return key === "Escape" && value.length > 0;
}
