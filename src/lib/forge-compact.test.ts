import { describe, expect, it } from "vitest";
import { assembleMarkdown, offlineForge, offlineMarkdownVi } from "./forge";
import type { ForgeAngle } from "./types";

const req = (rawInput: string, angle?: ForgeAngle, guardrails: string[] = []) => ({ rawInput, angle, guardrails, selectedSpecimens: [] });
const items = (s: string) => s.split("\n").filter((l) => l.trim().startsWith("-"));
// Checks every agent already runs from its own CLAUDE.md/AGENTS.md: repeating them makes agents over-verify.
const BOILERPLATE = /(npm run build|type-?check|console warning|all (new and existing )?tests pass|existing test suite|zero regressions|list the files you plan)/i;

describe("Forge compact prompt", () => {
  it.each([
    ["cuộn thì mất nút lưu", "direct"],
    ["sửa lỗi F5 mất dữ liệu", "direct"],
    ["thêm nút xoá", "qa"],
    ["thêm nút xoá", "review"],
    ["thêm nút xoá", "architect"],
  ] as const)("%s (%s): at most 2 done-when checks, no boilerplate", (input, angle) => {
    const s = offlineForge(req(input, angle));
    expect(items(s.verification).length).toBeLessThanOrEqual(2);
    expect(s.verification).not.toMatch(BOILERPLATE);
    expect(s.guardrails).not.toMatch(BOILERPLATE);
  });

  it("keeps every guardrail the user picked, adds at most 2 more", () => {
    const picked = ["no-new-deps", "scoped-files", "keep-api"];
    const s = offlineForge(req("thêm nút xoá", "architect", picked));
    expect(s.guardrails).toContain("Do not add new dependencies.");
    expect(s.guardrails).toContain("Do not change public APIs");
    expect(items(s.guardrails).length).toBeLessThanOrEqual(picked.length + 2);
  });

  it("at most 4 detail lines", () => {
    expect(items(offlineForge(req("cuộn thì mất nút lưu")).motionSpecs).length).toBeLessThanOrEqual(4);
  });

  it("no generic design/motion filler when the request is not UI", () => {
    expect(offlineForge(req("sửa lỗi F5 mất dữ liệu")).motionSpecs).not.toMatch(/design system|spring-based|loading, empty, and error/);
  });

  it("standard markdown uses Goal / Scope / Done when and drops empty Details", () => {
    const s = offlineForge(req("sửa lỗi F5 mất dữ liệu", "direct", ["scoped-files"]));
    const md = assembleMarkdown({ ...s, motionSpecs: "" });
    expect(md).toMatch(/^## Goal\n/);
    expect(md).toContain("## Scope");
    expect(md).toContain("## Done when");
    expect(md).not.toContain("## Details");
    expect(md).not.toMatch(/## \d\./);
  });

  it("Vietnamese mirror has the same compact headings and no boilerplate", () => {
    const r = req("cuộn thì mất nút lưu");
    const vi = offlineMarkdownVi(r, offlineForge(r));
    expect(vi).toMatch(/^## Mục tiêu\n/);
    expect(vi).toContain("## Xong khi");
    expect(vi).not.toMatch(/npm run build|Liệt kê tệp sẽ sửa/);
  });
});
