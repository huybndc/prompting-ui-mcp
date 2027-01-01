#!/usr/bin/env node
// Lightweight CLI gate for studio_check: checks one or more localhost URLs and exits non-zero on blocking findings.
// Usage: node mcp/studio-gate.mjs --url http://localhost:3000/studio [--url ...] [--app Prompting] [--scope type|layout] [--fail-on error|warning] [--json]
import { realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeFindings, checkTargetUrl, findBrowser, findImpeccableCli, IMPECCABLE_VERSION, runDetect } from "./design-check.mjs";
import { detectWithDensity } from "./density-check.mjs";
import { marksFindings } from "./marks-check.mjs";
import { phoneFindings } from "./phone-check.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const STUDIO_DIR = process.env.STUDIO_DIR || join(HERE, "..", ".studio");

export function parseGateArgs(argv) {
  const opts = { urls: [], app: undefined, scope: undefined, failOn: "error", json: false, limit: 20 };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--url" && argv[i + 1]) {
      opts.urls.push(argv[++i]);
    } else if (arg === "--app" && argv[i + 1]) {
      opts.app = argv[++i];
    } else if (arg === "--scope" && argv[i + 1]) {
      opts.scope = argv[++i];
    } else if (arg === "--fail-on" && argv[i + 1]) {
      opts.failOn = argv[++i];
    } else if (arg === "--limit" && argv[i + 1]) {
      opts.limit = Math.max(1, Math.min(100, Number(argv[++i]) || 20));
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (!arg.startsWith("-")) {
      opts.urls.push(arg);
    } else {
      throw new Error(`Tham số không hợp lệ: ${arg}`);
    }
  }
  if (!["error", "warning"].includes(opts.failOn)) {
    throw new Error(`--fail-on chỉ nhận error hoặc warning (nhận: ${opts.failOn})`);
  }
  if (opts.scope !== undefined && !["type", "layout"].includes(opts.scope)) {
    throw new Error(`--scope chỉ nhận type hoặc layout (nhận: ${opts.scope})`);
  }
  return opts;
}

export function evaluateGate(results, { failOn = "error" } = {}) {
  const blockingSeverities = failOn === "warning" ? new Set(["error", "warning"]) : new Set(["error"]);
  const blocking = [];
  for (const r of results) {
    for (const f of r.findings || []) {
      const sev = f.severity === "error" || f.severity === "warning" ? f.severity : "info";
      if (blockingSeverities.has(sev)) {
        blocking.push({ url: r.url, severity: sev, id: f.antipattern, name: f.name });
      }
    }
  }
  return {
    ok: blocking.length === 0,
    failOn,
    checkedUrls: results.length,
    blockingCount: blocking.length,
    blocking,
    topFixes: results.flatMap((r) => (r.topFixes || []).map((t) => ({ url: r.url, ...t }))).slice(0, 3),
  };
}

async function runCli(argv) {
  let opts;
  try {
    opts = parseGateArgs(argv);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 2;
  }
  if (opts.help || opts.urls.length === 0) {
    console.log("Cách dùng: node mcp/studio-gate.mjs --url <http://localhost:PORT/path> [--app <App>] [--scope type|layout] [--fail-on error|warning] [--json]");
    return opts.help ? 0 : 2;
  }
  const allowed = (process.env.STUDIO_ALLOWED_HOSTS || "").split(",").map((h) => h.trim()).filter(Boolean);
  const targets = [];
  for (const rawUrl of opts.urls) {
    const check = checkTargetUrl(rawUrl, allowed);
    if (!check.ok) {
      console.error(check.error);
      return 2;
    }
    targets.push(check.url);
  }
  const cli = findImpeccableCli();
  const browser = findBrowser();
  if (!cli || !browser) {
    console.error(
      !cli
        ? `Chưa có impeccable@${IMPECCABLE_VERSION} trên máy.`
        : "Không tìm thấy Chromium. Đặt IMPECCABLE_BROWSER hoặc STUDIO_CHROMIUM.",
    );
    return 2;
  }

  const results = [];
  const httpErrors = [];
  for (const url of targets) {
    try {
      const probe = await fetch(url, { redirect: "follow" });
      if (probe.status >= 400) {
        httpErrors.push({ url, status: probe.status });
        continue;
      }
    } catch (err) {
      httpErrors.push({ url, status: 0, error: err instanceof Error ? err.message : String(err) });
      continue;
    }
    const { rows, layout, phone, marks, centerMs } = await detectWithDensity(runDetect({ cli, browser, url, scope: opts.scope }), {
      url, app: opts.app, dir: STUDIO_DIR, browser, allowed, scope: opts.scope,
    });
    const mobile = phone ? [...phoneFindings(phone, opts.scope), ...marksFindings(marks, opts.scope)] : [];
    const analysis = analyzeFindings([...rows, ...mobile], {
      url, app: opts.app, limit: opts.limit, firstScan: true, measured: layout.measured,
    });
    results.push({ url, ...analysis, centerMs, phoneChecked: Boolean(phone), layoutWarnings: layout.warnings.length });
  }

  const gate = evaluateGate(results, { failOn: opts.failOn });
  const ok = gate.ok && httpErrors.length === 0;
  if (opts.json) {
    console.log(JSON.stringify({
      ...gate,
      ok,
      checkedUrls: targets.length,
      httpErrors,
      results: results.map((r) => ({
        url: r.url, total: r.findings.length, ignored: r.ignored, phoneChecked: r.phoneChecked, centerMs: r.centerMs, topFixes: r.topFixes, layoutWarnings: r.layoutWarnings,
      })),
    }, null, 2));
  } else {
    for (const e of httpErrors) {
      console.log(`Lỗi HTTP trên ${e.url}: ${e.status ? `HTTP ${e.status}` : e.error}`);
    }
    for (const r of results) {
      console.log(r.summary);
      if (!r.phoneChecked) console.log("Chưa kiểm được điện thoại");
      console.log("");
    }
    if (httpErrors.length) {
      console.log(`GATE CHẶN: ${httpErrors.length} URL lỗi HTTP/không tải được`);
    } else {
      console.log(ok ? `GATE ĐẠT (${targets.length} URL, fail-on=${gate.failOn})` : `GATE CHẶN: ${gate.blockingCount} lỗi mức ${gate.failOn} trở lên trên ${targets.length} URL`);
    }
  }
  return ok ? 0 : 1;
}

const isEntry = (() => {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return fileURLToPath(import.meta.url) === process.argv[1];
  }
})();

if (isEntry) {
  runCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }).catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 2;
  });
}
