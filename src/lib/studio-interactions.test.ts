import { describe, expect, it } from "vitest";
import { outline, type Screen } from "./studio";
import {
  canSaveReviewDraft,
  flattenStateRows,
  openReviewDraft,
  resolveStudioKeyAction,
  shouldAutoClearMsg,
  shouldClearSearchOnKey,
  shouldScrollStageIntoView,
  stepStateRow,
  stepVersion,
  syncReviewDraftForView,
  toggleReviewDraft,
} from "./studio-interactions";

const scr = (p: Partial<Screen>): Screen => ({
  id: "s1",
  app: "Prompting",
  name: "Forge",
  device: "desktop",
  width: 1280,
  height: 720,
  source: "agent",
  createdAt: "2026-11-27T10:00:00.000Z",
  ...p,
});

describe("Bug 1 — Review draft isolation & Esc close", () => {
  const s1 = scr({ id: "img-a", review: { comment: "Cũ A", score: 4 } });
  const s2 = scr({ id: "img-b", state: "Đang tải" });

  it("binds a review draft to the opened screen and toggles cleanly", () => {
    const draft = openReviewDraft(s1);
    expect(draft).toEqual({ screenId: "img-a", text: "Cũ A", score: "4" });
    expect(toggleReviewDraft(draft, s1)).toBeNull();
    expect(toggleReviewDraft(draft, s2)).toEqual({ screenId: "img-b", text: "", score: "" });
  });

  it("drops the draft immediately when switching to another image, mode, or tab", () => {
    const draft = { screenId: "img-a", text: "Chữ nháp của A", score: "3" };
    expect(syncReviewDraftForView(draft, { tab: "screens", mode: "saved", shownId: "img-a" })).toBe(draft);
    expect(syncReviewDraftForView(draft, { tab: "screens", mode: "saved", shownId: "img-b" })).toBeNull();
    expect(syncReviewDraftForView(draft, { tab: "screens", mode: "live", shownId: "img-a" })).toBeNull();
    expect(syncReviewDraftForView(draft, { tab: "flows", mode: "saved", shownId: "img-a" })).toBeNull();
    expect(syncReviewDraftForView(draft, { tab: "screens", mode: "saved", shownId: undefined })).toBeNull();
  });

  it("refuses saving when draft screenId does not match the shown screen", () => {
    const draft = { screenId: "img-a", text: "Nhận xét cho A", score: "5" };
    expect(canSaveReviewDraft(draft, "img-a", false)).toBe(true);
    expect(canSaveReviewDraft(draft, "img-b", false)).toBe(false);
    expect(canSaveReviewDraft({ ...draft, text: "   " }, "img-a", false)).toBe(false);
    expect(canSaveReviewDraft(draft, "img-a", true)).toBe(false);
  });

  it("closes the review editor on Escape even while focus is inside textarea, unless a modal is open", () => {
    const base = {
      key: "Escape",
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      shiftKey: false,
      tab: "screens" as const,
      mode: "saved" as const,
      editingReview: true,
      isEditableTarget: true,
      modalOpen: false,
    };
    expect(resolveStudioKeyAction(base)).toBe("close-review");
    expect(resolveStudioKeyAction({ ...base, modalOpen: true })).toBeNull();
    expect(resolveStudioKeyAction({ ...base, key: "ArrowDown" })).toBeNull();
  });
});

describe("Bug 2 — Mobile scroll stage into view", () => {
  it("scrolls when stage sits below or mostly below the viewport (phone)", () => {
    expect(shouldScrollStageIntoView({ top: 945, bottom: 1600 }, 874)).toBe(true);
    expect(shouldScrollStageIntoView({ top: 600, bottom: 1200 }, 874)).toBe(true);
  });

  it("does not scroll when stage is already visible on desktop or iPad", () => {
    expect(shouldScrollStageIntoView({ top: 112, bottom: 800 }, 800)).toBe(false);
    expect(shouldScrollStageIntoView({ top: 115, bottom: 1080 }, 1080)).toBe(false);
    expect(shouldScrollStageIntoView({ top: 100, bottom: 400 }, 0)).toBe(false);
  });
});

describe("Bug 7 — Keyboard arrow navigation for states and versions", () => {
  const sA1 = scr({ id: "a1", name: "Forge", state: undefined, createdAt: "2026-11-27T09:00:00.000Z" });
  const sA2 = scr({ id: "a2", name: "Forge", state: "Đang tải", createdAt: "2026-11-27T09:05:00.000Z" });
  const sB1 = scr({ id: "b1", name: "Xưởng UI", state: undefined, createdAt: "2026-11-27T10:00:00.000Z" });
  const pages = outline([sA1, sA2, sB1]); // Xưởng UI (Mặc định), Forge (Mặc định, Đang tải)

  it("maps arrow keys only on saved Screens view when not typing or inside a modal", () => {
    const base = {
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      shiftKey: false,
      tab: "screens" as const,
      mode: "saved" as const,
      editingReview: false,
      isEditableTarget: false,
      modalOpen: false,
    };
    expect(resolveStudioKeyAction({ ...base, key: "ArrowDown" })).toBe("next-state");
    expect(resolveStudioKeyAction({ ...base, key: "ArrowUp" })).toBe("prev-state");
    expect(resolveStudioKeyAction({ ...base, key: "ArrowLeft" })).toBe("prev-version");
    expect(resolveStudioKeyAction({ ...base, key: "ArrowRight" })).toBe("next-version");
    expect(resolveStudioKeyAction({ ...base, key: "ArrowDown", isEditableTarget: true })).toBeNull();
    expect(resolveStudioKeyAction({ ...base, key: "ArrowDown", modalOpen: true })).toBeNull();
    expect(resolveStudioKeyAction({ ...base, key: "ArrowDown", mode: "live" })).toBeNull();
    expect(resolveStudioKeyAction({ ...base, key: "ArrowDown", tab: "flows" })).toBeNull();
    expect(resolveStudioKeyAction({ ...base, key: "ArrowDown", altKey: true })).toBeNull();
  });

  it("steps across pages and states in sidebar order and clamps at bounds", () => {
    expect(flattenStateRows(pages).map((x) => `${x.pageName}/${x.row.state}`)).toEqual([
      "Xưởng UI/Mặc định",
      "Forge/Mặc định",
      "Forge/Đang tải",
    ]);
    expect(stepStateRow(pages, sB1, -1)).toBeNull();
    expect(stepStateRow(pages, sB1, 1)?.row.latest.id).toBe("a1");
    expect(stepStateRow(pages, sA1, 1)?.row.latest.id).toBe("a2");
    expect(stepStateRow(pages, sA2, 1)).toBeNull();
    expect(stepStateRow(pages, sA2, -1)?.row.latest.id).toBe("a1");
  });

  it("steps between versions and clamps at ends", () => {
    const v1 = scr({ id: "v-new", createdAt: "2026-11-27T11:00:00.000Z" });
    const v2 = scr({ id: "v-mid", createdAt: "2026-11-27T10:00:00.000Z" });
    const v3 = scr({ id: "v-old", createdAt: "2026-11-27T09:00:00.000Z" });
    const versions = [v1, v2, v3];

    expect(stepVersion(versions, "v-new", -1)).toBeNull();
    expect(stepVersion(versions, "v-new", 1)?.id).toBe("v-mid");
    expect(stepVersion(versions, "v-mid", 1)?.id).toBe("v-old");
    expect(stepVersion(versions, "v-old", 1)).toBeNull();
    expect(stepVersion(versions, "v-old", -1)?.id).toBe("v-mid");
    expect(stepVersion([v1], "v-new", 1)).toBeNull();
  });
});

describe("Bug 9 — Transient status message auto-clear", () => {
  it("auto-clears idle status messages like undo confirmation", () => {
    expect(
      shouldAutoClearMsg({ msg: "Đã hoàn tác xoá ảnh.", busy: false, runningFlow: false, retryKind: null }),
    ).toBe(true);
  });

  it("keeps messages while busy, running a flow, or offering a Retry button", () => {
    expect(shouldAutoClearMsg({ msg: "", busy: false, runningFlow: false, retryKind: null })).toBe(false);
    expect(shouldAutoClearMsg({ msg: "Đang chụp…", busy: true, runningFlow: false, retryKind: null })).toBe(false);
    expect(shouldAutoClearMsg({ msg: "Đang chạy…", busy: false, runningFlow: true, retryKind: null })).toBe(false);
    expect(shouldAutoClearMsg({ msg: "Chụp thất bại", busy: false, runningFlow: false, retryKind: "capture" })).toBe(false);
    expect(shouldAutoClearMsg({ msg: "Chạy luồng lỗi", busy: false, runningFlow: false, retryKind: "flow" })).toBe(false);
  });
});

describe("Bug 10 — Escape clears search input", () => {
  it("clears only on Escape when the search box has text", () => {
    expect(shouldClearSearchOnKey("Escape", "đăng nhập")).toBe(true);
    expect(shouldClearSearchOnKey("Escape", "")).toBe(false);
    expect(shouldClearSearchOnKey("Enter", "đăng nhập")).toBe(false);
  });
});
