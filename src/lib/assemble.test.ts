import { describe, expect, it } from "vitest";
import {
  INITIAL_ASSEMBLE,
  assembleFromTemplate,
  buildDesignBrief,
  buildTokenExport,
  lookName,
  resolveColors,
} from "@/components/studio/AssembleTab";
import { DESIGN_TEMPLATES } from "@/data/templates";
import { readableOn } from "./assemble-theme";

describe("template → Lắp ráp", () => {
  it.each(DESIGN_TEMPLATES.map((t) => [t.id, t] as const))("%s keeps its own tokens", (_id, t) => {
    const st = assembleFromTemplate(t);
    const c = resolveColors(st);
    expect([c.bg, c.card, c.fg, c.mut, c.line]).toEqual([
      t.tokens.bg,
      t.tokens.surface,
      t.tokens.ink,
      t.tokens.muted,
      t.tokens.border,
    ]);
    expect(lookName(st)).toBe(t.name);
    for (const text of [buildTokenExport("App", st), buildDesignBrief("App", st)]) {
      expect(text).toContain(t.tokens.bg);
      expect(text).toContain(t.tokens.surface);
      expect(text).toContain(t.tokens.ink);
      expect(text).toContain(t.name);
    }
  });

  it("falls back to the combo palette without a template", () => {
    expect(resolveColors(INITIAL_ASSEMBLE).bg).toBe("#f4f5f7");
    expect(lookName(INITIAL_ASSEMBLE)).toBe("Cool Silver");
  });
});

describe("readableOn", () => {
  it("uses dark text on pale accents and white on the signal colours", () => {
    expect(readableOn("#ffffff")).toBe("#111318");
    expect(readableOn("#3ecf8e")).toBe("#111318");
    expect(readableOn("#ff5500")).toBe("#ffffff");
    expect(readableOn("#111318")).toBe("#ffffff");
  });
});
