import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT = resolve(__dirname, "../scripts/checkPrompting.ts");

const FEATURES = `# Prompting features

| ID | Mô tả | Dấu hiệu trong code | Từ khoá tài liệu |
| --- | --- | --- | --- |
| \`dummy-feature\` | Tính năng giả để test | \`dummyFeatureCall\` | \`dummy feature\` |
| \`absent-feature\` | Không có trong code | \`neverUsedAnywhere\` | \`absent feature\` |
`;

function write(root: string, rel: string, text: string) {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

function run(root: string) {
  return spawnSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", SCRIPT, "--root", root], { encoding: "utf8" });
}

describe("checkPrompting", () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "check-prompting-"));
    write(root, "docs/prompting-features.md", FEATURES);
    write(root, "src/app/dummy/page.tsx", "export default function P() { dummyFeatureCall(); return null; }\n");
    write(root, "docs/notes.md", "The dummy feature is explained here.\n");
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("không báo thiếu tính năng có dùng trong code, báo thiếu tính năng vắng mặt", () => {
    const r = run(root);
    expect(r.status, r.stderr).toBe(0);

    const missing = JSON.parse(readFileSync(join(root, "reports/missing-prompting-features.json"), "utf8"));
    const ids = missing.map((m: { id: string }) => m.id);
    expect(ids).toEqual(["absent-feature"]);
    expect(missing).toContainEqual(expect.objectContaining({ id: "absent-feature", problem: "missing" }));

    const report = readFileSync(join(root, "reports/prompting-audit.md"), "utf8");
    for (const h of ["Overview", "Feature Coverage Table", "Documentation Gaps", "GUI Evaluation Summary", "Recommendations"]) {
      expect(report).toContain(`## ${h}`);
    }
    expect(report).toMatch(/\|\s*`dummy-feature`\s*\|.*Used/);
    expect(report).toMatch(/\|\s*`absent-feature`\s*\|.*Missing/);
  });

  it("báo tính năng có dùng nhưng chưa có tài liệu là undocumented", () => {
    rmSync(join(root, "docs/notes.md"));
    expect(run(root).status).toBe(0);
    const missing = JSON.parse(readFileSync(join(root, "reports/missing-prompting-features.json"), "utf8"));
    expect(missing).toContainEqual(expect.objectContaining({ id: "dummy-feature", problem: "undocumented" }));
  });

  it("không tính file test là chỗ dùng tính năng", () => {
    write(root, "src/app/absent.test.ts", "neverUsedAnywhere();\n");
    expect(run(root).status).toBe(0);
    const missing = JSON.parse(readFileSync(join(root, "reports/missing-prompting-features.json"), "utf8"));
    expect(missing).toContainEqual(expect.objectContaining({ id: "absent-feature", problem: "missing" }));
  });

  it("tính công cụ MCP trong mcp/ là có dùng và AGENTS.md là tài liệu", () => {
    rmSync(join(root, "src/app/dummy/page.tsx"));
    rmSync(join(root, "docs/notes.md"));
    write(root, "mcp/server.mjs", 'server.registerTool("x", () => dummyFeatureCall());\n');
    write(root, "AGENTS.md", "- dummy feature: gọi qua MCP\n");
    expect(run(root).status).toBe(0);
    const ids = JSON.parse(readFileSync(join(root, "reports/missing-prompting-features.json"), "utf8")).map((m: { id: string }) => m.id);
    expect(ids).toEqual(["absent-feature"]);
  });

  it("chạy hai lần cho ra cùng một kết quả", () => {
    expect(run(root).status).toBe(0);
    const a = readFileSync(join(root, "reports/prompting-audit.md"), "utf8");
    const aj = readFileSync(join(root, "reports/missing-prompting-features.json"), "utf8");
    expect(run(root).status).toBe(0);
    expect(readFileSync(join(root, "reports/prompting-audit.md"), "utf8")).toBe(a);
    expect(readFileSync(join(root, "reports/missing-prompting-features.json"), "utf8")).toBe(aj);
  });

  it("thoát mã khác 0 và báo rõ khi thiếu docs/prompting-features.md", () => {
    rmSync(join(root, "docs/prompting-features.md"));
    const r = run(root);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("docs/prompting-features.md");
    expect(existsSync(join(root, "reports/prompting-audit.md"))).toBe(false);
  });

  it("không quét file .env và không in nội dung của nó", () => {
    write(root, "src/app/.env.production.json","SECRET=neverUsedAnywhere-sk-123\n");
    const r = run(root);
    expect(r.status).toBe(0);
    const missing = JSON.parse(readFileSync(join(root, "reports/missing-prompting-features.json"), "utf8"));
    expect(missing).toContainEqual(expect.objectContaining({ id: "absent-feature", problem: "missing" }));
    expect(r.stdout + r.stderr + readFileSync(join(root, "reports/prompting-audit.md"), "utf8")).not.toContain("sk-123");
  });
});
