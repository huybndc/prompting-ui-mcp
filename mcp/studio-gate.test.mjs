import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { analyzeFindings } from "./design-check.mjs";
import { evaluateGate, parseGateArgs } from "./studio-gate.mjs";

const execFileAsync = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));

test("analyzeFindings ranks top 3 fixes by severity then count", () => {
  const rows = [
    { antipattern: "tiny-tap", name: "Vùng bấm nhỏ", severity: "error", description: "Tăng vùng bấm tối thiểu 44px.", snippet: "<button>A</button>" },
    { antipattern: "tiny-tap", name: "Vùng bấm nhỏ", severity: "error", description: "Tăng vùng bấm tối thiểu 44px.", snippet: "<button>B</button>" },
    { antipattern: "overflow-x", name: "Tràn ngang", severity: "error", description: "Bỏ chiều rộng cố định.", snippet: "<div>wide</div>" },
    { antipattern: "low-contrast", name: "Tương phản yếu", severity: "warning", description: "Đậm màu chữ hơn.", snippet: "<span>muted</span>" },
    { antipattern: "extra-hint", name: "Gợi ý nhẹ", severity: "info", description: "Cân nhắc gọn hơn.", snippet: "<p>hi</p>" },
  ];
  const res = analyzeFindings(rows, { url: "http://localhost:3000/studio", firstScan: false });
  assert.equal(res.topFixes.length, 3);
  assert.deepEqual(res.topFixes.map((f) => f.id), ["tiny-tap", "overflow-x", "low-contrast"]);
  assert.match(res.summary, /3 việc cần sửa trước:/);
  assert.match(res.summary, /1\. \[error\] tiny-tap \(2 chỗ\) - Vùng bấm nhỏ/);
  assert.match(res.summary, /2\. \[error\] overflow-x \(1 chỗ\) - Tràn ngang/);
  assert.match(res.summary, /3\. \[warning\] low-contrast \(1 chỗ\) - Tương phản yếu/);
});

test("parseGateArgs parses flags and rejects invalid values", () => {
  const opts = parseGateArgs(["--url", "http://localhost:3000/a", "--url", "http://localhost:3000/b", "--app", "Prompting", "--fail-on", "warning", "--json"]);
  assert.deepEqual(opts.urls, ["http://localhost:3000/a", "http://localhost:3000/b"]);
  assert.equal(opts.app, "Prompting");
  assert.equal(opts.failOn, "warning");
  assert.equal(opts.json, true);

  assert.throws(() => parseGateArgs(["--fail-on", "info"]), /--fail-on/);
  assert.throws(() => parseGateArgs(["--scope", "color"]), /--scope/);
  assert.throws(() => parseGateArgs(["--unknown"]), /không hợp lệ/);
});

test("evaluateGate respects failOn threshold", () => {
  const results = [
    {
      url: "http://localhost:3000/studio",
      findings: [{ antipattern: "low-contrast", name: "Tương phản yếu", severity: "warning" }],
      topFixes: [{ id: "low-contrast", name: "Tương phản yếu", severity: "warning", count: 1, fix: "Đậm hơn" }],
    },
  ];
  const passOnError = evaluateGate(results, { failOn: "error" });
  assert.equal(passOnError.ok, true);
  assert.equal(passOnError.blockingCount, 0);

  const failOnWarning = evaluateGate(results, { failOn: "warning" });
  assert.equal(failOnWarning.ok, false);
  assert.equal(failOnWarning.blockingCount, 1);
  assert.equal(failOnWarning.topFixes.length, 1);
});

test("studio-gate CLI works when invoked via symlink and fails on HTTP 404", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "gate-symlink-"));
  const link = path.join(dir, "studio-gate-link.mjs");
  symlinkSync(path.join(HERE, "studio-gate.mjs"), link);
  const srv = http.createServer((_req, res) => {
    res.writeHead(404);
    res.end("not found");
  });
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const port = srv.address().port;
  try {
    const { stdout: helpOut } = await execFileAsync(process.execPath, [link, "--help"], { encoding: "utf8" });
    assert.match(helpOut, /Cách dùng:/);

    let exitCode = 0;
    let out = "";
    try {
      const r = await execFileAsync(process.execPath, [link, "--url", `http://127.0.0.1:${port}/missing`], { encoding: "utf8" });
      out = r.stdout;
    } catch (err) {
      exitCode = err.code;
      out = String(err.stdout || "");
    }
    assert.equal(exitCode, 1);
    assert.match(out, /HTTP 404/);
    assert.match(out, /GATE CHẶN/);
  } finally {
    srv.closeAllConnections?.();
    srv.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
