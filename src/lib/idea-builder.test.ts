import { describe, expect, it } from "vitest";
import { DESIGN_TEMPLATES } from "@/data/templates";
import { buildIdeaPrompt, DEFAULT_IDEA_DRAFT } from "./idea-builder";

describe("DESIGN_TEMPLATES & buildIdeaPrompt", () => {
  it("contains 14-16 curated templates with unique ids", () => {
    expect(DESIGN_TEMPLATES.length).toBeGreaterThanOrEqual(14);
    expect(DESIGN_TEMPLATES.length).toBeLessThanOrEqual(16);
    const ids = new Set(DESIGN_TEMPLATES.map((t) => t.id));
    expect(ids.size).toBe(DESIGN_TEMPLATES.length);
  });

  it("builds a structured 0->1 planning prompt with template tokens and specimens", () => {
    const { text, specimenIds } = buildIdeaPrompt({
      ...DEFAULT_IDEA_DRAFT,
      productType: "Công cụ dev / AI",
      audience: "Lập trình viên",
      device: "Desktop trước",
      templateId: "linear",
      coreProblem: "Theo dõi nhiều phiên agent cùng lúc",
    });

    expect(text).toContain("công cụ dev / ai");
    expect(text).toContain("Theo dõi nhiều phiên agent cùng lúc");
    expect(text).toContain("Lập trình viên");
    expect(text).toContain("Desktop trước");
    expect(text).toContain("Linear");
    expect(specimenIds).toContain("command-palette");
  });

  it("handles empty problem and unknown template gracefully", () => {
    const { text, specimenIds } = buildIdeaPrompt({
      ...DEFAULT_IDEA_DRAFT,
      templateId: "nonexistent",
      coreProblem: "   ",
    });

    expect(text).toContain("Vấn đề cốt lõi");
    expect(specimenIds).toEqual([]);
  });
});
