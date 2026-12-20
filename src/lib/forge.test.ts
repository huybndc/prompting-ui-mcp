import { describe, expect, it } from "vitest";
import { offlineForge, offlineMarkdownVi, offlineNudges, sanitizeNudges } from "./forge";
import type { ForgeAngle } from "./types";

const req = (rawInput: string, angle?: ForgeAngle) => ({ rawInput, angle, guardrails: [], selectedSpecimens: [] });
const IMPLEMENT = "Implement the change described";

describe("offlineForge angles", () => {
  it("direct asks to implement", () => {
    expect(offlineForge(req("them nut xoa")).intent).toContain(IMPLEMENT);
  });

  it.each(["architect", "review"] as const)("%s does not ask to implement or build", (angle) => {
    const s = offlineForge(req("them nut xoa", angle));
    expect(s.intent).not.toContain(IMPLEMENT);
    expect(s.verification).not.toContain("npm run build");
  });

  it("review intent starts with the audit line", () => {
    expect(offlineForge(req("them nut xoa", "review")).intent.split("\n")[0]).toMatch(/^Audit/);
  });

  it("Vietnamese text skips the implement line for review", () => {
    const vi = offlineMarkdownVi(req("them nut xoa", "review"), offlineForge(req("them nut xoa", "review")));
    expect(vi).not.toContain("Triển khai yêu cầu sau");
  });
});

describe("offlineNudges", () => {
  it("asks where to store data", () => {
    expect(offlineNudges("Lưu lịch sử prompt").map((n) => n.question)).toContain("Lưu dữ liệu ở đâu?");
  });

  it("skips a question the user already answered", () => {
    expect(offlineNudges("Lưu lịch sử vào localStorage").map((n) => n.question)).not.toContain("Lưu dữ liệu ở đâu?");
  });

  it("returns at most 2 nudges", () => {
    expect(offlineNudges("sửa lỗi nút tìm kiếm trên giao diện lưu dữ liệu").length).toBeLessThanOrEqual(2);
  });
});

describe("sanitizeNudges", () => {
  it("drops bad items, trims, and caps counts", () => {
    const out = sanitizeNudges([
      null,
      "x",
      { question: " Q1 ", options: [" a ", "", 3, "b", "c", "d"] },
      { question: "Q2", options: ["only one"] },
      { question: "Q3", options: ["a", "b"] },
      { question: "Q4", options: ["a", "b"] },
    ]);
    expect(out).toEqual([
      { question: "Q1", options: ["a", "b", "c"] },
      { question: "Q3", options: ["a", "b"] },
    ]);
  });

  it("returns [] for non-arrays", () => {
    expect(sanitizeNudges({ question: "Q" })).toEqual([]);
  });
});

describe("offlineForge UI reference libraries", () => {
  it.each([
    ["làm hiệu ứng cuộn kiểu parallax cho trang chủ", "magicui.design", "pinned section"],
    ["dựng landing page cho MVP có bảng giá", "hyperui.dev", "hero section"],
    ["thêm nền shader mesh gradient chuyển động", "@paper-design/shaders-react", "mesh gradient"],
    ["làm lại thanh điều hướng có mega menu", "navbar.gallery", "mega menu"],
  ])("%s → %s", (input, url, term) => {
    const s = offlineForge(req(input));
    expect(s.motionSpecs).toContain(url);
    expect(s.upgradedTerms.map((t) => t.term)).toContain(term);
    expect(s.upgradedTerms.find((t) => t.term === term)?.ipa).toBeTruthy();
    expect(offlineMarkdownVi(req(input), s)).toContain(url);
  });

  it("scroll effects do not trigger the missing-button layout fix", () => {
    expect(offlineForge(req("hiệu ứng cuộn kiểu parallax")).intent).not.toMatch(/buttons never disappear/);
    expect(offlineForge(req("cuộn thì mất nút lưu")).intent).toMatch(/buttons never disappear/);
  });

  it("libraries carry their licence duty", () => {
    expect(offlineForge(req("nền shader webgl")).motionSpecs).toContain("Apache-2.0");
    expect(offlineForge(req("làm lại thanh điều hướng")).motionSpecs).toContain("build your own markup");
  });

  it("non-UI requests cite no library", () => {
    const s = offlineForge(req("sửa lỗi F5 mất dữ liệu"));
    expect(s.motionSpecs).not.toMatch(/Visual reference|Source:/);
  });
});
