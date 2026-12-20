// Kiểm xem các tính năng prompting trong docs/prompting-features.md có được dùng
// trong code và có tài liệu không. Chạy: npm run check:prompting [-- --root <dir>]
// Chỉ ghi vào <root>/reports/. Không đọc file .env* và không in nội dung file nào.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const FEATURES_FILE = "docs/prompting-features.md";
const SCAN_DIRS = [".agents", ".claude", ".studio", "mcp", "src/app", "src/components"];
const DOC_DIRS = ["docs"];
const DOC_FILES = ["AGENTS.md", "src/data/glossary.ts"];
const TEXT_EXT = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".jsonl", ".md", ".css", ".txt", ".yml", ".yaml"]);
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "img"]);
const MAX_BYTES = 1_000_000;

type Feature = { id: string; description: string; patterns: string[]; docKeywords: string[] };
type Result = Feature & { usedIn: string[]; docIn: string[] };
type Problem = "missing" | "undocumented";

class FatalError extends Error {}

function toPosix(p: string): string {
  return p.split(sep).join("/");
}

function readText(path: string, label: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code ?? "lỗi đọc";
    throw new FatalError(`không đọc được ${label} (${code})`);
  }
}

function isSecretFile(name: string): boolean {
  return name.startsWith(".env");
}

function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i).toLowerCase();
}

/** Liệt kê file văn bản trong dir, đã sắp xếp để kết quả ổn định. Thư mục không tồn tại thì bỏ qua. */
function listFiles(root: string, dir: string): string[] {
  const abs = join(root, dir);
  let entries: import("node:fs").Dirent[];
  try {
    entries = readdirSync(abs, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return [];
    throw new FatalError(`không đọc được thư mục ${toPosix(dir)} (${code ?? "lỗi đọc"})`);
  }
  const out: string[] = [];
  for (const e of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (isSecretFile(e.name)) continue;
    const rel = join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) out.push(...listFiles(root, rel));
    } else if (e.isFile() && TEXT_EXT.has(extOf(e.name)) && !/\.test\.[cm]?[jt]sx?$/.test(e.name)) {
      if (statSync(join(root, rel)).size <= MAX_BYTES) out.push(toPosix(rel));
    }
  }
  return out;
}

function cellValues(cell: string): string[] {
  return [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()).filter(Boolean);
}

export function parseFeatures(text: string): Feature[] {
  const features: Feature[] = [];
  const seen = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    if (cells.length < 4) continue;
    const [idCell, description, patternCell, docCell] = cells;
    const id = cellValues(idCell)[0];
    if (!id) continue; // dòng tiêu đề hoặc dòng kẻ
    if (seen.has(id)) throw new FatalError(`${FEATURES_FILE}: ID trùng "${id}"`);
    seen.add(id);
    const patterns = cellValues(patternCell);
    if (patterns.length === 0) throw new FatalError(`${FEATURES_FILE}: "${id}" chưa có dấu hiệu trong code`);
    const docKeywords = cellValues(docCell);
    features.push({ id, description, patterns, docKeywords: docKeywords.length ? docKeywords : [id] });
  }
  if (features.length === 0) throw new FatalError(`${FEATURES_FILE} không có dòng tính năng nào trong bảng`);
  return features.sort((a, b) => (a.id < b.id ? -1 : 1));
}

function statusOf(r: Result): string {
  const used = r.usedIn.length > 0;
  const doc = r.docIn.length > 0;
  if (used && doc) return "Used, Documented";
  if (used) return "Used";
  if (doc) return "Documented (Missing in code)";
  return "Missing";
}

function problemOf(r: Result): Problem | null {
  if (r.usedIn.length === 0) return "missing";
  if (r.docIn.length === 0) return "undocumented";
  return null;
}

function isGui(file: string): boolean {
  return file.endsWith(".tsx") && (file.startsWith("src/app/") || file.startsWith("src/components/"));
}

function renderReport(results: Result[], scanned: number, docFiles: number): string {
  const used = results.filter((r) => r.usedIn.length > 0).length;
  const documented = results.filter((r) => r.docIn.length > 0).length;
  const missing = results.filter((r) => problemOf(r) === "missing");
  const undocumented = results.filter((r) => problemOf(r) === "undocumented");
  const L: string[] = [];

  L.push("# Prompting audit", "", "File tự sinh bởi `npm run check:prompting`. Đừng sửa tay.", "");
  L.push("## Overview", "");
  L.push(`- Danh sách gốc: \`${FEATURES_FILE}\` (${results.length} tính năng).`);
  L.push(`- Đã quét ${scanned} file trong ${SCAN_DIRS.map((d) => `\`${d}\``).join(", ")}.`);
  L.push(`- Đã quét ${docFiles} file tài liệu trong \`docs/\`, ${DOC_FILES.map((f) => `\`${f}\``).join(", ")}.`);
  L.push(`- Dùng trong code: ${used}/${results.length}. Có tài liệu: ${documented}/${results.length}.`);
  L.push(`- Thiếu trong code: ${missing.length}. Có code nhưng thiếu tài liệu: ${undocumented.length}.`, "");

  L.push("## Feature Coverage Table", "");
  L.push("| Feature | Mô tả | Used | Documented | Status | Dùng ở (tối đa 3) |", "| --- | --- | --- | --- | --- | --- |");
  for (const r of results) {
    const where = r.usedIn.slice(0, 3).map((f) => `\`${f}\``).join(", ") || "—";
    L.push(`| \`${r.id}\` | ${r.description} | ${r.usedIn.length ? `có (${r.usedIn.length})` : "không"} | ${r.docIn.length ? `có (${r.docIn.length})` : "không"} | ${statusOf(r)} | ${where} |`);
  }
  L.push("");

  L.push("## Documentation Gaps", "");
  const gaps = results.filter((r) => r.docIn.length === 0);
  if (gaps.length === 0) L.push("Không có. Mọi tính năng đều được nhắc trong `docs/`, `AGENTS.md` hoặc glossary.");
  for (const r of gaps) L.push(`- \`${r.id}\`: không thấy từ khoá ${r.docKeywords.map((k) => `\`${k}\``).join(", ")} trong tài liệu.`);
  L.push("");

  L.push("## GUI Evaluation Summary", "");
  L.push("Đếm file giao diện (`.tsx` trong `src/app`, `src/components`) dùng trực tiếp tính năng. Chỉ khớp chuỗi, không chạy app.", "");
  L.push("| Feature | File giao diện | Ví dụ |", "| --- | --- | --- |");
  for (const r of results) {
    const gui = r.usedIn.filter(isGui);
    L.push(`| \`${r.id}\` | ${gui.length || "không có"} | ${gui[0] ? `\`${gui[0]}\`` : "—"} |`);
  }
  L.push("");

  L.push("## Recommendations", "");
  const recs: string[] = [];
  for (const r of missing) {
    recs.push(r.docIn.length
      ? `- \`${r.id}\`: tài liệu còn nhắc nhưng code không còn. Gỡ khỏi tài liệu và \`${FEATURES_FILE}\`, hoặc làm lại tính năng.`
      : `- \`${r.id}\`: không thấy trong code lẫn tài liệu. Kiểm lại dấu hiệu trong \`${FEATURES_FILE}\` hoặc gỡ dòng này.`);
  }
  for (const r of undocumented) recs.push(`- \`${r.id}\`: có trong code nhưng chưa có tài liệu. Thêm mô tả vào \`docs/\`.`);
  for (const r of results.filter((x) => x.usedIn.length > 0 && !x.usedIn.some(isGui))) {
    recs.push(`- \`${r.id}\`: chỉ dùng ngoài giao diện (API/cấu hình). Không cần làm gì nếu đúng thiết kế.`);
  }
  L.push(...(recs.length ? recs : ["Không có đề xuất."]), "");
  return L.join("\n");
}

export function runAudit(root: string): { report: string; missing: { id: string; description: string; problem: Problem }[] } {
  const featureText = (() => {
    try {
      return readFileSync(join(root, FEATURES_FILE), "utf8");
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "ENOENT") throw new FatalError(`thiếu file ${FEATURES_FILE}. Tạo file này với bảng | ID | Mô tả | Dấu hiệu trong code | Từ khoá tài liệu |`);
      throw new FatalError(`không đọc được ${FEATURES_FILE} (${code ?? "lỗi đọc"})`);
    }
  })();
  const features = parseFeatures(featureText);

  const codeFiles = SCAN_DIRS.flatMap((d) => listFiles(root, d));
  const docFiles = [
    ...DOC_DIRS.flatMap((d) => listFiles(root, d)).filter((f) => f !== FEATURES_FILE && f.endsWith(".md")),
    ...DOC_FILES.filter((f) => {
      try {
        return statSync(join(root, f)).isFile();
      } catch {
        return false;
      }
    }),
  ];
  const code = codeFiles.map((f) => ({ f, text: readText(join(root, f), f) }));
  const docs = docFiles.map((f) => ({ f, text: readText(join(root, f), f).toLowerCase() }));

  const results: Result[] = features.map((ft) => ({
    ...ft,
    usedIn: code.filter(({ text }) => ft.patterns.some((p) => text.includes(p))).map(({ f }) => f),
    docIn: docs.filter(({ text }) => ft.docKeywords.some((k) => text.includes(k.toLowerCase()))).map(({ f }) => f),
  }));

  const missing = results.flatMap((r) => {
    const problem = problemOf(r);
    return problem ? [{ id: r.id, description: r.description, problem }] : [];
  });
  return { report: renderReport(results, codeFiles.length, docFiles.length), missing };
}

function main(argv: string[]): number {
  const i = argv.indexOf("--root");
  const root = i >= 0 && argv[i + 1] ? argv[i + 1] : process.cwd();
  try {
    const { report, missing } = runAudit(root);
    const outDir = join(root, "reports");
    try {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, "prompting-audit.md"), report);
      writeFileSync(join(outDir, "missing-prompting-features.json"), JSON.stringify(missing, null, 2) + "\n");
    } catch (err) {
      throw new FatalError(`không ghi được vào reports/ (${(err as NodeJS.ErrnoException).code ?? "lỗi ghi"})`);
    }
    const rel = toPosix(relative(process.cwd(), outDir)) || ".";
    console.log(`check:prompting: xong, ${missing.length} tính năng cần xem. Báo cáo: ${rel}/prompting-audit.md`);
    return 0;
  } catch (err) {
    const msg = err instanceof FatalError ? err.message : `lỗi không mong đợi (${(err as Error).name})`;
    console.error(`check:prompting: ${msg}`);
    return err instanceof FatalError ? 2 : 1;
  }
}

if (process.argv[1] && /checkPrompting\.ts$/.test(process.argv[1])) {
  process.exitCode = main(process.argv.slice(2));
}
