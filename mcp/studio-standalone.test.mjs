import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { isConnectError } from "./studio-standalone.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
// Minimal valid 1x1 transparent PNG
const TINY_PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

test("studio-standalone runs upload, list, image, review, coverage, and delete without Next.js server", async () => {
  const prevDir = process.env.STUDIO_DIR;
  const prevCwd = process.cwd();
  const tempStudio = mkdtempSync(path.join(tmpdir(), "prompting-standalone-"));
  process.env.STUDIO_DIR = tempStudio;
  try {
    process.chdir(tmpdir());
    const { callLocalRoute } = await import(`./studio-standalone.mjs?t=${Date.now()}`);

    // 1. Upload PNG
    const upRes = await callLocalRoute("/api/studio/screens", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        app: "StandaloneTest",
        name: "Trang chủ",
        device: "desktop",
        png: TINY_PNG_B64,
        by: "test",
      }),
    });
    assert.equal(upRes.status, 200);
    const upData = await upRes.json();
    assert.ok(upData.screen?.id);
    const id = upData.screen.id;

    // 2. List apps & screens
    const listRes = await callLocalRoute("/api/studio?app=StandaloneTest");
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.equal(listData.screens.length, 1);
    assert.equal(listData.screens[0].id, id);

    // 3. Read image (original & scaled)
    const imgRes = await callLocalRoute(`/api/studio/image/${encodeURIComponent(id)}`);
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers.get("content-type"), "image/png");
    const imgBuf = Buffer.from(await imgRes.arrayBuffer());
    assert.ok(imgBuf.length > 20);

    const scaledRes = await callLocalRoute(`/api/studio/image/${encodeURIComponent(id)}?scale=0.5`);
    assert.equal(scaledRes.status, 200);

    // 4. Patch review
    const revRes = await callLocalRoute(`/api/studio/screens/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ review: { comment: "Rõ ràng", score: 5 }, by: "test" }),
    });
    assert.equal(revRes.status, 200);
    const revData = await revRes.json();
    assert.equal(revData.screen.review.comment, "Rõ ràng");

    // 5. Coverage works regardless of process.cwd()
    const covRes = await callLocalRoute("/api/studio/coverage?app=StandaloneTest");
    assert.equal(covRes.status, 200);
    const covData = await covRes.json();
    assert.equal(covData.app, "StandaloneTest");

    // 6. Delete screen
    const delRes = await callLocalRoute("/api/studio/screens", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, by: "test" }),
    });
    assert.equal(delRes.status, 200);
    const delData = await delRes.json();
    assert.equal(delData.deleted, 1);
  } finally {
    process.chdir(prevCwd);
    if (prevDir === undefined) delete process.env.STUDIO_DIR;
    else process.env.STUDIO_DIR = prevDir;
    rmSync(tempStudio, { recursive: true, force: true });
  }
});

test("prompting-studio MCP auto-falls back to standalone when PROMPTING_URL is unreachable", async () => {
  const tempStudio = mkdtempSync(path.join(tmpdir(), "prompting-mcp-stdio-"));
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(ROOT, "mcp", "studio.mjs")],
    cwd: tmpdir(),
    env: {
      ...process.env,
      STUDIO_DIR: tempStudio,
      PROMPTING_URL: "http://127.0.0.1:19999",
    },
  });
  const client = new Client({ name: "standalone-test", version: "0.1.0" });
  try {
    await client.connect(transport);
    const apps = await client.callTool({ name: "studio_list_apps", arguments: {} });
    assert.equal(apps.isError, undefined);
    assert.equal(apps.content[0].text, "[]");

    const cov = await client.callTool({ name: "studio_coverage", arguments: { app: "Prompting" } });
    assert.equal(cov.isError, undefined);
    assert.ok(cov.content[0].text.length > 0);
  } finally {
    await client.close().catch(() => {});
    rmSync(tempStudio, { recursive: true, force: true });
  }
});

test("isConnectError distinguishes connection refused from mid-request socket drop", () => {
  const refused = Object.assign(new Error("fetch failed"), {
    cause: Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }),
  });
  const agg = Object.assign(new Error("fetch failed"), {
    cause: new AggregateError([Object.assign(new Error("refused"), { code: "ECONNREFUSED" })], "agg"),
  });
  const reset = Object.assign(new Error("fetch failed"), {
    cause: Object.assign(new Error("socket hang up"), { code: "ECONNRESET" }),
  });
  const undiciClosed = Object.assign(new Error("fetch failed"), {
    cause: Object.assign(new Error("other side closed"), { code: "UND_ERR_SOCKET" }),
  });
  assert.equal(isConnectError(refused), true);
  assert.equal(isConnectError(agg), true);
  assert.equal(isConnectError(reset), false);
  assert.equal(isConnectError(undiciClosed), false);
});

test("multi-process standalone uploads keep every entry in index.json via cross-process lock", async () => {
  const tempStudio = mkdtempSync(path.join(tmpdir(), "prompting-lock-"));
  const workerScript = `
    import { callLocalRoute } from ${JSON.stringify(path.join(ROOT, "mcp", "studio-standalone.mjs"))};
    const tag = process.env.WORKER_TAG;
    for (let i = 0; i < 15; i++) {
      const r = await callLocalRoute("/api/studio/screens", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ app: "LockTest", name: tag + "-" + i, device: "desktop", png: ${JSON.stringify(TINY_PNG_B64)}, by: tag }),
      });
      if (r.status !== 200) throw new Error("upload failed: " + r.status);
    }
  `;
  const runWorker = (tag) =>
    new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ["--input-type=module", "-e", workerScript], {
        env: { ...process.env, STUDIO_DIR: tempStudio, WORKER_TAG: tag },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let err = "";
      child.stderr.on("data", (d) => { err += d; });
      child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`worker ${tag} exit ${code}: ${err}`))));
    });
  try {
    await Promise.all([runWorker("A"), runWorker("B")]);
    const index = JSON.parse(readFileSync(path.join(tempStudio, "index.json"), "utf8"));
    assert.equal(index.screens.length, 30);
  } finally {
    rmSync(tempStudio, { recursive: true, force: true });
  }
});
