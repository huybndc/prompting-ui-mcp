import { describe, expect, it } from "vitest";
import { cleanTranscript } from "./voice";

describe("cleanTranscript", () => {
  it("normalizes whitespace and strips control chars", () => {
    expect(cleanTranscript("  Sửa lỗi\n\t nút   bấm  ")).toBe("Sửa lỗi nút bấm");
    expect(cleanTranscript("")).toBe("");
    expect(cleanTranscript(null)).toBe("");
  });

  it("caps overly long transcripts at 4000 chars", () => {
    expect(cleanTranscript("a".repeat(5000)).length).toBe(4000);
  });
});
