import { chromium, type Browser, type Page } from "playwright-core";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
// @ts-expect-error plain .mjs
import { findBrowser } from "../mcp/design-check.mjs";

let browser: Browser;
let page: Page;
beforeAll(async () => { browser = await chromium.launch({ executablePath: findBrowser() }); });
afterAll(async () => { await browser?.close(); });
beforeEach(async () => {
  page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  await page.setContent(`<!doctype html><style>
    * { margin:0; padding:0; box-sizing:border-box; font:16px sans-serif }
    .card { position:absolute; top:0; width:250px; height:80px; background:#f00 }
    textarea { position:absolute; top:160px; width:300px; height:60px }
    button { font-size:12px; color:blue; width:60px; height:24px }
    </style><main><form><textarea data-primary></textarea>
    <button type="submit" style="position:absolute;top:250px">Gửi</button></form></main>`);
});
afterEach(async () => { await page?.close(); });

it("gộp diện tích chồng nhau, đếm cả khối đúng 2%, bỏ phần ẩn và điều khiển lồng", async () => {
  const { measureDensity } = await import("../mcp/density.mjs");
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", `
    <div class="card">A</div><div class="card" style="left:125px">B</div>
    <div style="position:absolute;top:90px;width:100px;height:40px;border:1px solid">C</div>
    <div style="position:absolute;top:130px;width:100px;height:30px;box-shadow:1px 1px">D</div>
    <div class="card" style="top:401px">E</div>
    <div style="opacity:0"><button style="color:green">H</button></div>
    <div style="position:absolute;top:300px" role="button"><a style="color:blue" href="#">F</a></div>`));
  expect(await measureDensity(page)).toMatchObject({
    blocks: 4, beforePct: 17, controls: 3, fontSizes: 2, accents: 2, issues: [],
  });
});

it("so với mốc, chỉ nhắc khi vùng phụ tăng và thao tác bị đẩy hoặc che", async () => {
  const { measureDensity, densityReport } = await import("../mcp/density.mjs");
  const base = await measureDensity(page);
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<div class="card">A</div>'));
  expect(densityReport(await measureDensity(page), base).warnings).toEqual([]);
  await page.evaluate(() => {
    document.querySelector("textarea")!.style.top = "380px";
    document.body.insertAdjacentHTML("beforeend", '<div style="position:absolute;top:250px;background:white;width:40px;height:24px"></div>');
  });
  const current = await measureDensity(page);
  if (!current || !base) throw new Error("Thiếu số đo");
  expect(current.issues).toEqual(["input-outside", "button-covered"]);
  const report = densityReport(current, base);
  expect(report.text).toMatch(/10%.*0%/);
  expect(report.warnings).toHaveLength(1);
  expect(densityReport(current, current).warnings).toEqual([]);
  expect(densityReport(current).text).toContain("Chưa có mốc so app thật");
  expect(densityReport(current, { ...base, width: 400 }).text).toContain("Chưa có mốc so app thật");
});

it("không thấy vùng chính thì để trống tỷ lệ, lỗi đo không làm hỏng chụp", async () => {
  const { measureDensity, densityReport } = await import("../mcp/density.mjs");
  await page.setContent("<div>Only text</div>");
  expect((await measureDensity(page))?.beforePct).toBeNull();
  await page.close();
  expect(await measureDensity(page)).toBeNull();
  expect(densityReport(null).text).toContain("Chưa đo bố cục");
});

it("chụp sau bước expect, lưu số đo ngay cả khi không có mốc và ghi log đơn/lô", async () => {
  const { createServer } = await import("node:http");
  const { mkdtemp, readFile, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { vi } = await import("vitest");
  const dir = await mkdtemp(join(tmpdir(), "capture-density-"));
  vi.stubEnv("STUDIO_DIR", dir);
  const server = createServer((_, res) => {
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(`<!doctype html><style>*{margin:0}</style>
      <button style="display:block;height:36px" onclick="document.querySelector('section').hidden=false">Show</button>
      <section hidden style="background:red;height:100vh">Open</section>
      <textarea data-primary></textarea>`);
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const { POST } = await import("../src/app/api/studio/capture/route");
    const port = (server.address() as import("node:net").AddressInfo).port;
    const url = "http://127.0.0.1:" + port;
    const request = (extra: object) => POST(new Request(url, { method: "POST", body: JSON.stringify({
      url, app: "Assistant", name: "Panel", devices: ["desktop"], waitMs: 1, ...extra,
    }) }));
    const base = (await (await request({})).json()).screens[0];
    expect(base.density).toMatchObject({ beforePct: 0 });
    const response = await request({ screenId: base.id, states: [{ state: "Open", steps: [{ click: "Show" }, { expect: "Open" }] }] });
    expect(response.ok).toBe(true);
    const screen = (await response.json()).screens[0];
    expect(screen.density).toMatchObject({ beforePct: 95, width: 1280, height: 720 });
    const saved = JSON.parse(await readFile(join(dir, "index.json"), "utf8"));
    expect(saved.screens.find((s: { id: string }) => s.id === screen.id).density).toEqual(screen.density);
    await vi.waitFor(async () => {
      const logs = (await readFile(join(dir, "log.jsonl"), "utf8")).trim().split("\n").map(line => JSON.parse(line));
      expect(logs).toMatchObject([{ op: "capture", layoutWarnings: 0 }, { op: "capture-batch", layoutWarnings: 1 }]);
    });
  } finally {
    server.close();
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  }
});

it("đo hai URL cùng viewport, mốc hỏng vẫn trả kỹ thuật và mật độ hiện tại", async () => {
  const { createServer } = await import("node:http");
  // @ts-expect-error plain .mjs
  const { detectWithDensity } = await import("../mcp/density-check.mjs");
  const server = createServer((req, res) => {
    if (req.url === "/missing") res.statusCode = 404;
    res.setHeader("content-type", "text/html");
    res.end(`<!doctype html><body style="margin:0">
      ${req.url === "/current" ? '<section style="background:red;height:100vh"></section>' : ""}
      <main><textarea></textarea><button type="submit">Send</button></main>`);
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const root = "http://127.0.0.1:" + (server.address() as import("node:net").AddressInfo).port;
    const check = (path: string) => detectWithDensity(Promise.resolve(["issue"]), {
      url: root + "/current", compareUrl: root + path, browser: findBrowser(), allowed: [],
    });
    const result = await check("/app");
    expect(result.rows).toEqual(["issue"]);
    expect(result.layout.text).toMatch(/1280×800.*100%.*0%/);
    expect(result.layout.warnings).toHaveLength(1);
    const missing = await check("/missing");
    expect(missing.layout.text).toMatch(/100%[\s\S]*Chưa có mốc so app thật/);
    expect(missing.layout.warnings).toEqual([]);
  } finally {
    server.close();
  }
});

it("không đếm nội dung bị cắt trong vùng cuộn và nhận diện nút chính trong data-primary", async () => {
  const { measureDensity } = await import("../mcp/density.mjs");
  await page.setContent(`<!doctype html><body style="margin:0">
    <div style="overflow:hidden;height:30px">
      <div style="height:30px"></div><div style="background:blue;height:100px">Hidden</div>
    </div>
    <main data-primary>
      <textarea></textarea><button data-primary style="position:absolute;top:390px">Save</button>
    </main>`);
  expect(await measureDensity(page)).toMatchObject({ beforePct: 0, accents: 0, issues: ["button-outside"] });
});
