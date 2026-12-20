import { describe, expect, it } from "vitest";
import { deskConfirmKeyAction, buildDeskPreview } from "./desk-confirm";
import { deskBlock } from "./history";

describe("buildDeskPreview", () => {
  it("matches deskBlock verbatim so the preview equals what /api/desk appends", () => {
    const opts = {
      markdown: "## 1. Intent\nKeep sticky header",
      input: "Bảng dài kéo xuống mất tiêu đề cột",
      angle: "direct" as const,
      project: "Prompting",
      at: new Date("2026-11-27T03:18:00Z"),
    };
    expect(buildDeskPreview(opts)).toBe(deskBlock(opts));
  });
});

describe("deskConfirmKeyAction", () => {
  it("closes on Escape when open and idle, ignores when closed or sending", () => {
    expect(deskConfirmKeyAction({ key: "Escape" }, { open: true, sending: false })).toBe("close");
    expect(deskConfirmKeyAction({ key: "Escape" }, { open: false, sending: false })).toBe("ignore");
    expect(deskConfirmKeyAction({ key: "Escape" }, { open: true, sending: true })).toBe("ignore");
  });

  it("confirms on plain Enter from neutral surfaces like the preview card or body", () => {
    expect(deskConfirmKeyAction({ key: "Enter", targetTag: "PRE" }, { open: true, sending: false })).toBe("confirm");
    expect(deskConfirmKeyAction({ key: "Enter", targetTag: "BODY" }, { open: true, sending: false })).toBe("confirm");
    expect(deskConfirmKeyAction({ key: "Enter", targetTag: "DIV" }, { open: true, sending: false })).toBe("confirm");
  });

  it("ignores Enter when focus is inside inputs, other buttons, or the confirm button itself", () => {
    expect(deskConfirmKeyAction({ key: "Enter", targetTag: "TEXTAREA" }, { open: true, sending: false })).toBe("ignore");
    expect(deskConfirmKeyAction({ key: "Enter", targetTag: "INPUT" }, { open: true, sending: false })).toBe("ignore");
    expect(deskConfirmKeyAction({ key: "Enter", targetTag: "BUTTON" }, { open: true, sending: false })).toBe("ignore");
    expect(deskConfirmKeyAction({ key: "Enter", targetTag: "BUTTON", isConfirmButton: true }, { open: true, sending: false })).toBe("ignore");
    expect(deskConfirmKeyAction({ key: "Enter", targetTag: "DIV", isContentEditable: true }, { open: true, sending: false })).toBe("ignore");
  });

  it("ignores Enter with modifiers, IME composition, or while sending", () => {
    expect(deskConfirmKeyAction({ key: "Enter", shiftKey: true, targetTag: "BODY" }, { open: true, sending: false })).toBe("ignore");
    expect(deskConfirmKeyAction({ key: "Enter", ctrlKey: true, targetTag: "BODY" }, { open: true, sending: false })).toBe("ignore");
    expect(deskConfirmKeyAction({ key: "Enter", metaKey: true, targetTag: "BODY" }, { open: true, sending: false })).toBe("ignore");
    expect(deskConfirmKeyAction({ key: "Enter", isComposing: true, targetTag: "BODY" }, { open: true, sending: false })).toBe("ignore");
    expect(deskConfirmKeyAction({ key: "Enter", targetTag: "BODY" }, { open: true, sending: true })).toBe("ignore");
  });
});
