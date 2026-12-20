import { describe, expect, it } from "vitest";
import {
  FORGE_EDIT_NOTE_MAX,
  buildForgeEditChangeRequest,
  buildForgeEditRequest,
  changesForgePrompt,
  forgeEditDraftKey,
  initialForgeEditDraft,
  readForgeEditResponse,
  trapFocusIndex,
} from "./forge-edit";

const draft = { ...initialForgeEditDraft("Prompting"), note: "  Giữ nút Duyệt luôn thấy được.  " };

describe("forge edit draft", () => {
  it("starts empty with the Forge defaults and the task project", () => {
    expect(initialForgeEditDraft("Desk")).toEqual({
      note: "",
      scope: "file",
      angle: "direct",
      format: "standard",
      context: "Desk",
    });
  });

  it("keys drafts by task and file", () => {
    expect(forgeEditDraftKey("t1", "laptop-01.png")).not.toBe(forgeEditDraftKey("t1", "laptop-02.png"));
  });

  it("drops the prompt only when a field that feeds it changes", () => {
    expect(changesForgePrompt({ scope: "task" })).toBe(false);
    for (const patch of [{ note: "x" }, { angle: "qa" as const }, { format: "short" as const }, { context: "" }]) {
      expect(changesForgePrompt(patch)).toBe(true);
    }
  });
});

describe("forge edit requests", () => {
  it("keeps the /api/forge request shape", () => {
    expect(buildForgeEditRequest(draft)).toEqual({
      rawInput: "Giữ nút Duyệt luôn thấy được.",
      guardrails: ["no-new-deps", "scoped-files"],
      projectContext: "Prompting",
      selectedSpecimens: [],
      format: "standard",
      angle: "direct",
    });
  });

  it("omits a blank project context", () => {
    expect(buildForgeEditRequest({ ...draft, context: "   " }).projectContext).toBeUndefined();
  });

  it("saves the note, with the file name only for file scope", () => {
    expect(buildForgeEditChangeRequest(draft, "laptop-01.png")).toEqual({
      scope: "file",
      fileName: "laptop-01.png",
      text: "Giữ nút Duyệt luôn thấy được.",
    });
    expect(buildForgeEditChangeRequest({ ...draft, scope: "task" }, "laptop-01.png")).toEqual({
      scope: "task",
      fileName: undefined,
      text: "Giữ nút Duyệt luôn thấy được.",
    });
  });

  it("matches the change-request length limit of the store", () => {
    expect(FORGE_EDIT_NOTE_MAX).toBe(2000);
  });
});

describe("readForgeEditResponse", () => {
  it("reads the prompt and flags the offline fallback", () => {
    expect(readForgeEditResponse({ markdown: "## Intent", provider: "groq" })).toEqual({ markdown: "## Intent", offline: false });
    expect(readForgeEditResponse({ markdown: "## Intent", provider: "offline" })).toEqual({ markdown: "## Intent", offline: true });
  });

  it("rejects a reply without a prompt", () => {
    for (const bad of [null, "x", {}, { markdown: "   " }, { markdown: 1 }]) expect(readForgeEditResponse(bad)).toBeNull();
  });
});

describe("trapFocusIndex", () => {
  it("wraps at both ends and leaves the middle to the browser", () => {
    expect(trapFocusIndex(4, 3, false)).toBe(0);
    expect(trapFocusIndex(4, 0, true)).toBe(3);
    expect(trapFocusIndex(4, 1, false)).toBeNull();
    expect(trapFocusIndex(4, 2, true)).toBeNull();
  });

  it("pulls outside focus back in", () => {
    expect(trapFocusIndex(4, -1, false)).toBe(0);
    expect(trapFocusIndex(4, -1, true)).toBe(3);
    expect(trapFocusIndex(0, -1, false)).toBeNull();
  });
});
