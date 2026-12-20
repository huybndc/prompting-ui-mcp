import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs without type declarations
import { IMPECCABLE_VERSION, checkTargetUrl, findImpeccableCli, summarizeFindings } from "../mcp/design-check.mjs";

const finding = (antipattern: string, severity: string, snippet: string) => ({
  antipattern,
  name: `Name ${antipattern}`,
  description: `Câu đầu của ${antipattern}. Câu thứ hai dài không cần hiện.`,
  severity,
  snippet,
});

describe("checkTargetUrl", () => {
  it("cho quét localhost, chặn host lạ và giao thức lạ", () => {
    expect(checkTargetUrl("http://localhost:3000/studio").ok).toBe(true);
    expect(checkTargetUrl("http://127.0.0.1:5173/").ok).toBe(true);
    expect(checkTargetUrl("http://localhost.evil.com/").ok).toBe(false);
    expect(checkTargetUrl("https://example.com/").ok).toBe(false);
    expect(checkTargetUrl("file:///etc/passwd").ok).toBe(false);
    expect(checkTargetUrl("không phải url").ok).toBe(false);
  });

  it("cho host khai trong STUDIO_ALLOWED_HOSTS", () => {
    expect(checkTargetUrl("http://dev.example.com:3000/", ["dev.example.com"]).ok).toBe(true);
  });
});

describe("summarizeFindings", () => {
  it("nêu giới hạn khi không có lỗi kỹ thuật", () => {
    expect(summarizeFindings([], { url: "u" })).toBe("Không thấy lỗi kỹ thuật trên trang đã quét - chưa chấm bố cục và mật độ");
  });

  it("gom theo loại, lỗi nặng trước, nhiều chỗ trước, chỉ giữ câu đầu", () => {
    const out = summarizeFindings(
      [
        finding("low-contrast", "warning", "a"),
        finding("tiny-text", "warning", "b1"),
        finding("tiny-text", "warning", "b2"),
        finding("broken-thing", "error", "c"),
      ],
      { url: "http://localhost:3000/" },
    );
    expect(out).toContain("4 lỗi, 3 loại");
    const order = ["broken-thing", "tiny-text", "low-contrast"].map((id) => out.indexOf(`] ${id} `));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order[0]).toBeGreaterThan(0);
    expect(out).toContain("[warning] tiny-text (2 chỗ)");
    expect(out).toContain("Câu đầu của tiny-text.");
    expect(out).not.toContain("Câu thứ hai");
  });

  it("giới hạn số ví dụ theo limit và mỗi loại tối đa 3", () => {
    const many = Array.from({ length: 6 }, (_, i) => finding("tiny-text", "warning", `s${i}`));
    const out = summarizeFindings(many, { url: "u", limit: 20 });
    expect(out).toContain("- s2");
    expect(out).not.toContain("- s3");
    expect(out).toContain("… và 3 chỗ khác");
    expect(summarizeFindings(many, { url: "u", limit: 1 })).not.toContain("- s1");
  });
});

describe("findImpeccableCli", () => {
  let home: string;
  afterEach(() => rmSync(home, { recursive: true, force: true }));

  const fakePkg = (dir: string, version: string) => {
    const pkg = join(home, ".npm", "_npx", dir, "node_modules", "impeccable");
    mkdirSync(join(pkg, "cli", "bin"), { recursive: true });
    writeFileSync(join(pkg, "package.json"), JSON.stringify({ version }));
    writeFileSync(join(pkg, "cli", "bin", "cli.js"), "");
    return join(pkg, "cli", "bin", "cli.js");
  };

  it("chỉ lấy đúng bản đã ghim, không có thì trả null", () => {
    home = mkdtempSync(join(tmpdir(), "impeccable-home-"));
    expect(findImpeccableCli({}, home)).toBeNull();
    fakePkg("aaa", "9.9.9");
    expect(findImpeccableCli({}, home)).toBeNull();
    const right = fakePkg("bbb", IMPECCABLE_VERSION);
    expect(findImpeccableCli({}, home)).toBe(right);
  });
});

describe("design system theo app", () => {
  it.each([
    ["Assistant", "Be Vietnam Pro", "#d97706"],
    ["Desk", "Geist Variable", "#0078d4"],
    ["Notes", "SF Pro Text", "#2f586e"],
    ["Prompting", "Plus Jakarta Sans", "#ff4a00"],
  ])("chỉ gộp đúng rule và đúng giá trị của %s", (app, font, color) => {
    const rows = [
      finding("overused-font", "warning", font),
      finding("design-system-color", "warning", color.toUpperCase()),
      finding("low-contrast", "error", color),
      finding("overused-font", "warning", font + " Extra"),
      finding("design-system-color", "warning", color + "80"),
      finding("overused-font", "warning", "Wrong, " + font),
    ];
    const out = summarizeFindings(rows, { app: app.toLowerCase() });
    expect(out).toContain("4 lỗi, 3 loại");
    expect(out.split("\n")).toContain("Đã bỏ qua 2 lỗi theo design system (" + app + ")");
    expect(out).toContain("low-contrast");
    expect(summarizeFindings(rows)).toContain("6 lỗi");
    expect(summarizeFindings(rows, { app: "unknown" })).toContain("6 lỗi");
  });

  it("chỉ nhắc khung ở lượt đầu có ít nhất 20 lỗi cùng loại sau lọc", () => {
    const hint = "nhiều khả năng do khung mockup dùng chung, sửa ở khung";
    const many = Array(20).fill(finding("tiny-text", "warning", "x"));
    expect(summarizeFindings(many)).toContain(hint);
    expect(summarizeFindings(many, { firstScan: false })).not.toContain(hint);
    expect(summarizeFindings([...many.slice(1), finding("padding", "warning", "y")])).not.toContain(hint);
    expect(summarizeFindings(Array(20).fill(finding("overused-font", "warning", "Newsreader")), { app: "Prompting" })).not.toContain(hint);
  });
});

it("đọc snippet impeccable 4.1, không lấy font trong mô tả chung", () => {
  const rows = [
    finding("overused-font", "warning", "Primary font: plus jakarta sans (70% of text)"),
    finding("design-system-font", "warning", "body uses Newsreader; not declared in DESIGN.md typography"),
    finding("design-system-color", "warning", "Undocumented color #ff4a00 is outside DESIGN.md colors"),
    finding("design-system-color", "warning", "background-color rgb(255, 74, 0) on button is outside DESIGN.md colors"),
    finding("design-system-color", "warning", "var(--signal)"),
    { ...finding("overused-font", "warning", "Primary font: Inter (74% of text)"), description: "Inter, Plus Jakarta Sans" },
    finding("overused-font", "warning", "Primary font: Plus Jakarta Sans Extra (75% of text)"),
    finding("design-system-font-size", "warning", "Plus Jakarta Sans"),
  ];
  const out = summarizeFindings(rows, { app: "Prompting" });
  expect(out).toContain("Đã bỏ qua 5 lỗi");
  expect(out).toContain("3 lỗi, 2 loại");
  expect(out).toContain("Primary font: Inter");
});
