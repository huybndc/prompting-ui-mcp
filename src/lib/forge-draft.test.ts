import { describe, expect, it } from "vitest";
import {
  applyIncomingBrief,
  clearDraftKeepingSettings,
  hasForgeDraft,
  parseForgeDraft,
  serializeForgeDraft,
  type ForgeDraft,
} from "./forge-draft";
import type { ForgeResponse } from "./types";

const sampleResult: ForgeResponse = {
  intent: "Keep Save button visible",
  motionSpecs: "Use inner scroll",
  guardrails: "No extra libs",
  verification: "Scroll 50 items",
  markdown: "## 1. Intent\nKeep Save button visible.",
  markdownVi: "## 1. Mục tiêu\nGiữ nút Lưu luôn hiện.",
  upgradedTerms: [],
  suggestedSpecimenIds: ["inner-scroll"],
  nudges: [],
  angle: "architect",
  latencyMs: 320,
  provider: "groq",
};

const sampleDraft: ForgeDraft = {
  input: "Danh sách dài đẩy nút Lưu ra khỏi màn hình",
  lastInput: "Danh sách dài đẩy nút Lưu ra khỏi màn hình",
  result: sampleResult,
  language: "VI",
  angle: "architect",
  format: "criteria",
  guardrails: ["keep-api", "minimal-diff"],
  historyId: "hist-1",
};

describe("hasForgeDraft", () => {
  it("is false only when both input is blank and result is null", () => {
    expect(hasForgeDraft({ input: "", result: null })).toBe(false);
    expect(hasForgeDraft({ input: "   \n\t ", result: null })).toBe(false);
    expect(hasForgeDraft({ input: "sửa nút", result: null })).toBe(true);
    expect(hasForgeDraft({ input: "", result: sampleResult })).toBe(true);
  });
});

describe("parseForgeDraft / serializeForgeDraft", () => {
  it("round-trips a full draft cleanly", () => {
    const parsed = parseForgeDraft(serializeForgeDraft(sampleDraft), ["minimal-diff"]);
    expect(parsed).toEqual(sampleDraft);
  });

  it("handles malformed JSON, null, and invalid enum values safely", () => {
    expect(parseForgeDraft(null, ["a"])).toBeNull();
    expect(parseForgeDraft("{broken", ["a"])).toBeNull();
    expect(parseForgeDraft("[]", ["a"])).toBeNull();

    const parsed = parseForgeDraft(
      JSON.stringify({
        input: "abc",
        angle: "unknown",
        format: "bad",
        language: "KR",
        result: { bad: true },
      }),
      ["minimal-diff"],
    );
    expect(parsed).toEqual({
      input: "abc",
      lastInput: "abc",
      result: null,
      language: "EN",
      angle: "direct",
      format: "standard",
      guardrails: ["minimal-diff"],
      historyId: null,
    });
  });
});

describe("clearDraftKeepingSettings", () => {
  it("clears input, result, and historyId while keeping angle, format, and guardrails", () => {
    const cleared = clearDraftKeepingSettings(sampleDraft);
    expect(cleared).toEqual({
      input: "",
      lastInput: "",
      result: null,
      language: "EN",
      angle: "architect",
      format: "criteria",
      guardrails: ["keep-api", "minimal-diff"],
      historyId: null,
    });
    expect(hasForgeDraft(cleared)).toBe(false);
  });
});

describe("applyIncomingBrief", () => {
  it("replaces input and hides the previous result while keeping settings", () => {
    const next = applyIncomingBrief(sampleDraft, "  Brief từ Xưởng UI  ");
    expect(next.input).toBe("Brief từ Xưởng UI");
    expect(next.lastInput).toBe("");
    expect(next.result).toBeNull();
    expect(next.historyId).toBeNull();
    expect(next.language).toBe("EN");
    expect(next.angle).toBe("architect");
    expect(next.format).toBe("criteria");
    expect(next.guardrails).toEqual(["keep-api", "minimal-diff"]);
  });
});
