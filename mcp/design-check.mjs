// studio_check: chạy bộ quét xác định của impeccable (cùng bản với design-check.mjs) trên một trang đang chạy.
// Không LLM, không API key, không tải gói mới: chỉ dùng bản impeccable đã có trong cache npx.
import { execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const IMPECCABLE_VERSION = "4.1.0"; // khớp VERSION trong design-check.mjs của impeccable

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/** Chỉ cho quét trang trên máy này (hoặc host khai trong STUDIO_ALLOWED_HOSTS), giống studio_capture. */
export function checkTargetUrl(raw, allowedHosts = []) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, error: `URL không hợp lệ: ${raw}` };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { ok: false, error: "Chỉ quét được http/https." };
  const allowed = LOOPBACK.has(u.hostname) || allowedHosts.includes(u.hostname) || allowedHosts.includes(u.host);
  if (!allowed) return { ok: false, error: `Chỉ quét trang trên máy này (localhost). ${u.host} không nằm trong STUDIO_ALLOWED_HOSTS.` };
  return { ok: true, url: u.toString() };
}

function newestDir(parent, prefix) {
  try {
    return readdirSync(parent)
      .filter((d) => d.startsWith(prefix))
      .sort((a, b) => Number(b.split("-").pop()) - Number(a.split("-").pop()))
      .map((d) => join(parent, d));
  } catch {
    return [];
  }
}

/** Tìm cli.js của impeccable đúng bản: IMPECCABLE_CLI, rồi cache npx. Không tải mới. */
export function findImpeccableCli(env = process.env, home = homedir()) {
  if (env.IMPECCABLE_CLI) return existsSync(env.IMPECCABLE_CLI) ? env.IMPECCABLE_CLI : null;
  const npx = join(home, ".npm", "_npx");
  let dirs = [];
  try {
    dirs = readdirSync(npx).sort();
  } catch {
    return null;
  }
  for (const d of dirs) {
    const pkg = join(npx, d, "node_modules", "impeccable");
    try {
      const meta = JSON.parse(readFileSync(join(pkg, "package.json"), "utf8"));
      const cli = join(pkg, "cli", "bin", "cli.js");
      if (meta.version === IMPECCABLE_VERSION && existsSync(cli)) return cli;
    } catch {
      // bỏ qua cache hỏng
    }
  }
  return null;
}

/** Trình duyệt cho impeccable: IMPECCABLE_BROWSER, STUDIO_CHROMIUM, rồi headless shell mới nhất của Playwright. */
export function findBrowser(env = process.env, home = homedir()) {
  for (const p of [env.IMPECCABLE_BROWSER, env.STUDIO_CHROMIUM]) if (p && existsSync(p)) return p;
  for (const dir of newestDir(join(home, ".cache", "ms-playwright"), "chromium_headless_shell-")) {
    for (const rel of ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux/headless_shell"]) {
      if (existsSync(join(dir, rel))) return join(dir, rel);
    }
  }
  return null;
}

const SEVERITY_ORDER = { error: 0, warning: 1, info: 2 };

/** Câu đầu của mô tả, đủ để agent biết sửa gì mà không tốn token. */
function firstSentence(text = "") {
  const m = text.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : text).trim().slice(0, 200);
}

const systems = JSON.parse(readFileSync(new URL("./design-allow.json", import.meta.url), "utf8"));
// Đợt 2: chỉ nhắc khi cùng một rule lặp 20 lần, không cộng dồn các loại.
const REPEATED_RULE = 20;

function normalizeColor(value) {
  return value.toLowerCase().replace(/^#([\da-f])([\da-f])([\da-f])$/, "#$1$1$2$2$3$3")
    .replace(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/, (_, ...rgb) =>
      "#" + rgb.slice(0, 3).map(n => Number(n).toString(16).padStart(2, "0")).join(""));
}

function permitted(finding, system) {
  const kind = system.rules[finding.antipattern];
  if (!Object.hasOwn(system.rules, finding.antipattern)) return false;
  // Lấy giá trị vi phạm, không tìm chuỗi con trong mô tả chung hoặc các font dự phòng.
  const raw = finding.value ?? finding.snippet;
  if (typeof raw !== "string") return false;
  const value = raw.trim().replace(/;$/, "");
  // Dạng snippet của impeccable 4.1 trên URL và CSS tĩnh.
  const token = value
    .replace(/^Primary font: (.+) \(\d+(?:\.\d+)?% of text\)$/i, "$1")
    .replace(/^(?:Google Fonts: |.*? uses )(.+?)(?:; not| is not) declared in DESIGN\.md typography$/, "$1")
    .replace(/^(?:Undocumented color |(?:background(?:-color)?|border-color|color) )?([#\w(),. -]+?)(?: on .+?)? is outside DESIGN\.md colors$/, "$1")
    .replace(/^border-radius (\d+(?:\.\d+)?px) on .+ is outside the DESIGN\.md rounded scale$/, "$1");
  if (kind === "fonts") {
    const font = token.replace(/^font-family:\s*/i, "").split(",")[0].trim().replace(/^["']|["']$/g, "");
    return system.fonts.some(name => name.toLowerCase() === font.toLowerCase());
  }
  if (kind === "colors") {
    const color = token.replace(/^(?:background(?:-color)?|border-color|color):\s*/i, "");
    const variable = color.match(/^var\((--[\w-]+)\)$/)?.[1];
    if (variable) return Object.hasOwn(system.colors, variable);
    return Object.values(system.colors).flat().some(hex => normalizeColor(hex) === normalizeColor(color));
  }
  return kind === "radii" && system.radii.includes(token);
}

export function analyzeFindings(rows, { url, app, limit = 20, firstScan = true, measured = false } = {}) {
  const name = Object.keys(systems).find(key => key.toLowerCase() === app?.trim().toLowerCase());
  const findings = name ? rows.filter(f => !permitted(f, systems[name])) : rows;
  const ignored = rows.length - findings.length;
  const groups = new Map();
  for (const f of findings) {
    const g = groups.get(f.antipattern) ?? { id: f.antipattern, name: f.name, severity: f.severity ?? "info", fix: firstSentence(f.description), snippets: [] };
    if (f.snippet && !g.snippets.includes(f.snippet)) g.snippets.push(f.snippet);
    g.count = (g.count ?? 0) + 1;
    groups.set(f.antipattern, g);
  }
  const sorted = [...groups.values()].sort(
    (a, b) => (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3) || b.count - a.count || (a.id < b.id ? -1 : 1),
  );
  const clean = "Không thấy lỗi kỹ thuật trên trang đã quét";
  const lines = [findings.length ? `${findings.length} lỗi, ${sorted.length} loại trên ${url}:`
    : measured ? clean : clean + " - chưa chấm bố cục và mật độ"];
  if (ignored) lines.push(`Đã bỏ qua ${ignored} lỗi theo design system (${name})`);
  const repeated = sorted.filter(g => g.count >= REPEATED_RULE);
  if (firstScan && repeated.length) {
    lines.push(`${repeated.map(g => g.id).join(", ")} - nhiều khả năng do khung mockup dùng chung, sửa ở khung`);
  }
  const topFixes = sorted.slice(0, 3).map(g => ({
    id: g.id, name: g.name, severity: g.severity, count: g.count, fix: g.fix,
  }));
  if (topFixes.length) {
    lines.push("", `${topFixes.length} việc cần sửa trước:`);
    topFixes.forEach((g, idx) => {
      lines.push(`${idx + 1}. [${g.severity}] ${g.id} (${g.count} chỗ) - ${g.name}`);
    });
  }
  let shown = 0;
  for (const g of sorted) {
    lines.push("", `[${g.severity}] ${g.id} (${g.count} chỗ): ${g.name}`, `  Vì sao: ${g.fix}`);
    for (const s of g.snippets.slice(0, 3)) {
      if (shown >= limit) break;
      lines.push(`  - ${s}`);
      shown++;
    }
    if (g.snippets.length > 3) lines.push(`  - … và ${g.snippets.length - 3} chỗ khác`);
  }
  return { findings, ignored, topFixes, summary: lines.join("\n") };
}

export function summarizeFindings(rows, options) {
  return analyzeFindings(rows, options).summary;
}

/** Chạy impeccable detect --json trên url. exit 0 = sạch, exit 2 = có phát hiện, khác = lỗi. */
export function runDetect({ cli, browser, url, scope, timeoutMs = 90_000 }) {
  const args = [cli, "detect", "--json", ...(scope ? ["--scope", scope] : []), url];
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      args,
      { env: { ...process.env, IMPECCABLE_BROWSER: browser }, timeout: timeoutMs, maxBuffer: 20 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err && err.code !== 2) return reject(new Error(`impeccable lỗi: ${(stderr || err.message).trim().slice(0, 300)}`));
        try {
          const findings = JSON.parse(stdout);
          if (!Array.isArray(findings)) throw new TypeError();
          resolve(findings);
        } catch {
          reject(new Error("impeccable trả kết quả không đọc được."));
        }
      },
    );
  });
}
