import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CATALOG_PATH = path.join(ROOT, "mcp", "catalog.json");

const sha256 = (text) => createHash("sha256").update(text, "utf8").digest("hex");

test("mcp/catalog.json preserves 1-space indent, accurate counts, and non-empty codePath", () => {
  const raw = readFileSync(CATALOG_PATH, "utf8");
  const parsed = JSON.parse(raw);

  // Guard against accidental reformatting (e.g. 2-space indent creating huge fake diffs).
  assert.equal(raw, `${JSON.stringify(parsed, null, 1)}\n`, "mcp/catalog.json must keep 1-space JSON indentation");

  assert.deepEqual(parsed.meta.counts, {
    layouts: parsed.layouts.length,
    specimens: parsed.specimens.length,
    kits: parsed.kits.length,
    templates: parsed.templates.length,
    uiResources: parsed.uiResources.length,
  });

  const missingCodePath = parsed.specimens.filter((s) => !s.codePath).map((s) => s.id);
  assert.deepEqual(missingCodePath, [], `Specimens missing codePath: ${missingCodePath.join(", ")}`);
});

test("scripts/build-catalog.mjs is deterministic and matches committed mcp/catalog.json hash", () => {
  const beforeHash = sha256(readFileSync(CATALOG_PATH, "utf8"));
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "build-catalog.mjs")], { cwd: ROOT, stdio: "pipe" });
  const afterHash = sha256(readFileSync(CATALOG_PATH, "utf8"));
  assert.equal(afterHash, beforeHash, "mcp/catalog.json drifted from scripts/build-catalog.mjs output");
});
