import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// studio_list_screens is the biggest MCP answer (~8k tokens for Prompting), so each call is logged
// with its size before deciding whether a `name` filter is worth adding.
const screen = (i: number) => ({ id: `id-${i}`, app: "Demo", name: "Trang chủ", state: "", device: "desktop", width: 1280, height: 720, by: "x", url: "http://localhost:1/", note: "", createdAt: "2026-11-29T00:00:00.000Z" });

describe("prompting-studio MCP logs studio_list_screens", () => {
  let fake: Server;
  let client: Client;
  let studioDir: string;

  beforeAll(async () => {
    fake = createServer((_req, res) => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ screens: [screen(1), screen(2), screen(3)] }));
    });
    await new Promise<void>((r) => fake.listen(0, "127.0.0.1", () => r()));
    const port = (fake.address() as { port: number }).port;
    studioDir = mkdtempSync(path.join(tmpdir(), "studio-mcp-"));
    client = new Client({ name: "studio-log-test", version: "1.0.0" });
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [path.join(process.cwd(), "mcp", "studio.mjs")],
        env: { ...process.env, PROMPTING_URL: `http://127.0.0.1:${port}`, STUDIO_DIR: studioDir, STUDIO_AGENT_NAME: "vitest" } as Record<string, string>,
      }),
    );
  });

  afterAll(async () => {
    await client?.close();
    fake?.close();
    rmSync(studioDir, { recursive: true, force: true });
  });

  const lastRow = () => {
    const rows = readFileSync(path.join(studioDir, "log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    return rows.filter((x) => x.tool === "studio_list_screens").at(-1);
  };

  it("writes {op, tool, app, count, bytes, ms, by, ok} for each call", async () => {
    const r = await client.callTool({ name: "studio_list_screens", arguments: { app: "Demo", all: true } });
    const text = (r as { content: { text: string }[] }).content[0].text;
    const row = lastRow();
    expect(row).toMatchObject({ op: "list", app: "Demo", count: 3, bytes: Buffer.byteLength(text, "utf8"), by: "vitest", ok: true });
    expect(typeof row.ms).toBe("number");
  });

  it("by default keeps only the newest version of the same page × state × device", async () => {
    await client.callTool({ name: "studio_list_screens", arguments: { app: "Demo" } });
    expect(lastRow()).toMatchObject({ count: 1 });
  });
});
