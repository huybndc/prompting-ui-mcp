import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { afterAll, beforeAll, expect, it } from "vitest";
// @ts-expect-error plain .mjs
import { findBrowser } from "../mcp/design-check.mjs";

const client = new Client({ name: "check-test", version: "1" });
let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "studio-check-"));
  const cli = join(dir, "detect.cjs");
  await writeFile(cli, `
    const route = new URL(process.argv.at(-1)).pathname.slice(1);
    if (route === "clean") console.log("[]");
    else if (route === "phone") console.log(JSON.stringify([
      { antipattern: "low-contrast", severity: "warning", snippet: "contrast" }
    ]));
    else if (route === "design") console.log(JSON.stringify([
      { antipattern: "overused-font", snippet: "Plus Jakarta Sans", severity: "warning" },
      ...Array(20).fill({ antipattern: "tiny-text", severity: "error" })
    ]));
    else if (route === "issues") {
      console.log(JSON.stringify(["error", "warning", "warning"].map(severity => ({ antipattern: "tiny", severity }))));
      process.exitCode = 2;
    } else if (route === "invalid") console.log("{}");
    else { console.error(route); process.exitCode = 1; }
  `);
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: ["mcp/studio.mjs"],
    env: { STUDIO_DIR: dir, STUDIO_AGENT_NAME: "test", IMPECCABLE_CLI: cli, IMPECCABLE_BROWSER: process.execPath },
  }));
});

afterAll(async () => {
  await client.close();
  await rm(dir, { recursive: true, force: true });
});

async function check(route: string) {
  const url = "http://localhost/" + route;
  const response = await client.callTool({ name: "studio_check", arguments: { url } });
  const logs = (await readFile(join(dir, "log.jsonl"), "utf8")).trim().split("\n")
    .map(line => JSON.parse(line)).filter(row => row.url === url);
  expect(logs).toHaveLength(1);
  expect(logs[0]).toMatchObject({ op: "check", by: "test", ms: expect.any(Number), scope: null });
  return { response, log: logs[0] };
}

it("describes mockup naming only on the read-only review queue", async () => {
  const { tools } = await client.listTools();
  const folder = "UI_LAB_DIR/<project>/<feature>/";
  expect(client.getInstructions()).not.toContain(folder);
  const descriptions = tools.filter(tool => tool.description?.includes(folder));
  expect(descriptions.map(tool => tool.name)).toEqual(["studio_review_queue"]);
  for (const term of [".png", ".gif", ".html", "optional", "laptop-01", "ipad-01", "phone-01", "_Selected-"]) {
    expect(descriptions[0].description).toContain(term);
  }
});

it("clarifies the scope in instructions and on a clean scan", async () => {
  const { response, log } = await check("clean");
  expect(client.getInstructions()).toContain("chưa chấm bố cục và mật độ");
  expect(response.content).toEqual([{ type: "text", text: "Không thấy lỗi kỹ thuật trên trang đã quét - chưa chấm bố cục và mật độ\nChưa kiểm được điện thoại\nChưa đo bố cục - Chưa có mốc so app thật" }]);
  expect(log).toMatchObject({ ok: true, findings: 0, total: 0, techErrors: 0, layoutWarnings: 0 });
});

it("logs findings by severity separately from layout warnings", async () => {
  const { log } = await check("issues");
  expect(log).toMatchObject({ ok: true, findings: 3, total: 3, techErrors: 3,
    bySeverity: { error: 1, warning: 2 }, layoutWarnings: 0 });
  expect(log.errorKind).toBeUndefined();
});

it.each(["timeout", "ERR_CONNECTION_REFUSED", "invalid"])("does not count %s as a clean scan", async route => {
  const { response, log } = await check(route);
  expect(response.isError).toBe(true);
  expect(log).toMatchObject({ ok: false, errorKind: "runtime", error: expect.any(String),
    total: null, techErrors: null, layoutWarnings: 0 });
});

it("đọc trạng thái chụp và mốc từ kho, tách lỗi thật với cảnh báo, chỉ nhắc khung một lần", async () => {
  const density = { width: 500, height: 400, blocks: 2, controls: 3, beforePct: 0, fontSizes: 1, accents: 1, issues: [] };
  const base = { id: "base", app: "Prompting", device: "desktop", density };
  const current = { ...base, id: "current", density: { ...density, beforePct: 45, issues: ["button-outside"] } };
  await writeFile(join(dir, "index.json"), JSON.stringify({ screens: [base, current] }));
  const args = { url: "http://localhost/design", app: "Prompting", screenId: "base", capturedId: "current" };
  for (const first of [true, false]) {
    const response = await client.callTool({ name: "studio_check", arguments: args });
    expect(response.isError).toBeFalsy();
    const out = JSON.stringify(response.content);
    expect(out).toContain("Đã bỏ qua 1 lỗi theo design system (Prompting)");
    expect(out.includes("khung mockup")).toBe(first);
    expect(out).toMatch(/45%.*0%/);
    const log = JSON.parse((await readFile(join(dir, "log.jsonl"), "utf8")).trim().split("\n").at(-1)!);
    expect(log).toMatchObject({ ok: true, techErrors: 20, ignored: 1, layoutWarnings: 1, bySeverity: { warning: 0 } });
  }
});

it("không mở URL mốc ngoài danh sách cho phép", async () => {
  const result = await client.callTool({ name: "studio_check", arguments: {
    url: "http://localhost/clean", compareUrl: "https://localhost.invalid/ref",
  } });
  expect(result.isError).toBe(true);
  expect(JSON.stringify(result.content)).toContain("STUDIO_ALLOWED_HOSTS");
});

it("đo điện thoại trên URL thật, gộp lỗi với Impeccable trước khi xếp mức và đếm", async () => {
  const server = createServer((_, res) => {
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
      <style>
        * { margin:0; padding:0; box-sizing:border-box }
        button,input,label { display:block; width:44px; height:44px; font-size:16px }
        #small,button:disabled { width:32px; height:32px }
        #wide { width:532px; height:1px }
        #a,#b { position:absolute; top:300px; left:10px }
        #under,#menu { position:absolute; top:350px; background:white }
      </style>
      <button id="small">A</button><button id="fits">B</button><button disabled>C</button>
      <input id="tiny" style="font-size:15px"><input id="normal">
      <input id="fixed" readonly style="font-size:12px">
      <label><input type="checkbox" style="width:18px;height:18px"></label>
      <div id="wide"></div><span id="a">Alpha</span><span id="b">Bravo</span>
      <div id="under">Back</div><div id="menu">Menu</div>
      <script>if (screen.width === 402 && screen.height === 874) console.error("phone fixture");
        if (screen.width === 390 && screen.height === 844) throw new Error("saved size");</script>`);
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const phone = new Client({ name: "phone-test", version: "1" });
  try {
    await phone.connect(new StdioClientTransport({
      command: process.execPath, args: ["mcp/studio.mjs"],
      env: { STUDIO_DIR: dir, IMPECCABLE_CLI: join(dir, "detect.cjs"), IMPECCABLE_BROWSER: findBrowser() },
    }));
    const url = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/phone";
    const result = await phone.callTool({ name: "studio_check", arguments: { url } });
    const out = (result.content as { text: string }[])[0].text;
    expect.soft(out).toContain("[error] phone-touch (1 chỗ)");
    expect.soft(out).toContain("button#small @0,0 32×32 px");
    expect.soft(out).not.toMatch(/#fits|#normal|#fixed|#menu/);
    expect.soft(out).toMatch(/phone-width[\s\S]*div#wide @0,\d+ 532×1 px - 532 > 402 px/);
    expect.soft(out).toMatch(/phone-font[\s\S]*input#tiny @\d+,\d+ 44×44 px.*15 px/);
    expect.soft(out).toMatch(/phone-overlap \(1 chỗ\)[\s\S]*span#a.*span#b/);
    expect.soft(out).toMatch(/phone-console[\s\S]*402×874 px @\/phone:\d+:\d+ - phone fixture/);
    expect.soft(out).toMatch(/phone-width[\s\S]*\[warning\] low-contrast/);
    const log = JSON.parse((await readFile(join(dir, "log.jsonl"), "utf8")).trim().split("\n").at(-1)!);
    expect(log).toMatchObject({ ok: true, total: 6, techErrors: 6, phoneErrors: 5, bySeverity: { error: 5, warning: 1 } });

    const density = { width: 390, height: 844, blocks: 2, controls: 3, beforePct: 0, fontSizes: 1, accents: 1, issues: [] };
    const shot = { id: "saved", app: "Demo", device: "iphone", density };
    await writeFile(join(dir, "index.json"), JSON.stringify({ screens: [shot] }));
    const saved = await phone.callTool({ name: "studio_check", arguments: { url, capturedId: shot.id } });
    const report = (saved.content as { text: string }[])[0].text;
    expect(report).toMatch(/390×844 px @\/phone:\d+:\d+ - saved size/);
    expect(report).toContain("532 > 390 px");
    expect(report).toContain("Mật độ 390×844 - 2 khối nổi");
  } finally {
    await phone.close();
    server.close();
  }
});

it("cảnh báo lệch tâm theo khổ đang quét, kể cả khi hộp SVG vẫn ở giữa", async () => {
  const server = createServer((_, res) => {
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
      <style>
        body { display:flex; gap:12px; flex-wrap:wrap }
        .box { background:#ddd; display:grid; place-items:center; width:64px; height:64px; font:600 32px Inter }
        .num { width:47px; height:47px; border-radius:50%; font:820 28px/60px Inter; letter-spacing:-1.6px }
        button { width:120px; height:48px; font:18px "Noto Sans"; display:flex; justify-content:center; align-items:center }
        @media(min-width:600px) { .num {line-height:1} #save {padding-right:34px} }
        @media(max-width:599px) { #icon svg {transform:translateY(-9px)} }
      </style>
      ${[1,2,3].map(n => `<div class="box num" id="n${n}">${n}</div>`).join("")}
      <button id="save">Lưu</button>
      <div id="icon" class="box"><svg width="32" height="32"><circle cx="16" cy="16" r="10"/></svg></div>
      <div id="inside" class="box"><svg width="48" height="48" viewBox="0 0 24 24"><rect x="13" y="8" width="8" height="8"/></svg></div>
      <button>Ứng dụng</button><button>gaps</button><div class="box">Ộ</div><div class="box">gp</div>
      <button><svg width="32" height="32"><circle cx="16" cy="16" r="8"/></svg>Gửi</button>
      <div class="box"><svg width="40" height="40"><polygon points="22,5 39,20 22,35"/></svg></div>
      <button style="justify-content:flex-start">Trái</button><button>Hai<br>dòng</button>
      <div style="opacity:0"><span class="box num">1</span></div>`);
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const scan = new Client({ name: "center-test", version: "1" });
  try {
    await scan.connect(new StdioClientTransport({
      command: process.execPath, args: ["mcp/studio.mjs"],
      env: { STUDIO_DIR: dir, IMPECCABLE_CLI: join(dir, "detect.cjs"), IMPECCABLE_BROWSER: findBrowser() },
    }));
    const url = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/clean";
    const response = await scan.callTool({ name: "studio_check", arguments: { url } });
    const out = (response.content as { text: string }[])[0].text;
    expect.soft(out).toContain("[warning] center-text (4 chỗ)");
    expect.soft(out).toContain("[warning] center-icon (3 chỗ)");
    expect.soft(out).toMatch(/#n1.*402×874.*xuống.*px.*%/);
    expect.soft(out).toMatch(/#save.*1280×800.*trái.*px.*%/);
    expect.soft(out).toMatch(/#icon.*402×874.*lên.*px/);
    expect.soft(out).toMatch(/#inside.*phải.*px/);
    const log = JSON.parse((await readFile(join(dir, "log.jsonl"), "utf8")).trim().split("\n").at(-1)!);
    expect(log.centerMs).toBeGreaterThan(0);
    const type = await scan.callTool({ name: "studio_check", arguments: { url, scope: "type" } });
    expect(type.isError).toBeFalsy();
    expect(JSON.stringify(type.content)).not.toContain("center-");
  } finally {
    await scan.close();
    server.close();
  }
});
