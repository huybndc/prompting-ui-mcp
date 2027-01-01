import { chromium } from "playwright-core";
import { expect, it } from "vitest";
// @ts-expect-error plain .mjs
import { findBrowser } from "../mcp/design-check.mjs";
// @ts-expect-error plain .mjs
import { inspectCenters, centerFindings } from "../mcp/center-check.mjs";
// @ts-expect-error plain .mjs
import { evaluateGate } from "../mcp/studio-gate.mjs";

it("chỉ nhắc khi đủ cả số px và tỷ lệ theo từng trục, không chặn gate mặc định", () => {
  const base = { detail: "button", kind: "text", x: 0, y: 0, viewport: "800×600", width: 120, height: 40 };
  const rows = centerFindings([
    { ...base, dx: 8.99, dy: -2.99 },
    { ...base, dx: 9, dy: -3 },
    { ...base, width: 20, height: 20, dx: 2.99, dy: -2.99 },
    { ...base, kind: "icon", dx: -9, dy: 3 },
  ]);
  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({ severity: "warning", snippet: expect.stringMatching(/phải 9 px .*7.5%.*lên 3 px/) });
  expect(rows[1]).toMatchObject({ severity: "warning", snippet: expect.stringMatching(/trái 9 px .*xuống 3 px/) });
  expect(evaluateGate([{ findings: rows }]).ok).toBe(true);
  expect(centerFindings()).toEqual([]);
});

it("đo cả nhãn đúng, bỏ qua nội dung ghép, nhiều dòng, ẩn, căn trái và nút phát", async () => {
  const browser = await chromium.launch({ executablePath: findBrowser() });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><style>
      body {display:flex;gap:10px;flex-wrap:wrap}
      .box {width:140px;height:52px;display:flex;align-items:center;justify-content:center;
        border:1px solid black;font:700 26px Inter}
      .noto {font-family:"Noto Sans"}
      .shift {transform:translateY(10px)}
      .hidden {opacity:0}
      .pseudo::before {content:"+"}
      </style>
      <div class="box" id="inter">Ứng dụng</div>
      <div class="box noto" id="noto"><span>gặp</span></div>
      <div class="box" id="desc">gp</div>
      <div class="box noto" id="marks">ẤN</div>
      <div class="box" id="ink"><span class="shift">gặp</span></div>
      <div class="box"><svg></svg>Gửi</div>
      <div class="box pseudo">Lưu</div>
      <div class="box" style="justify-content:start">Trái</div>
      <div class="box" style="display:block;text-align:left;line-height:52px">Trái</div>
      <div class="box">Hai<br>dòng</div>
      <div class="box" style="width:64px">Hai dòng</div>
      <div class="box hidden">Ẩn</div>
      <div class="box"><span class="hidden">Ẩn</span></div>
      <div class="box"><svg width="40" height="40"><path d="M20 5L38 20L20 35Z"/></svg></div>
      <div class="box" style="border:none">Trống</div>
      <div class="box" style="overflow:hidden"><span style="transform:translateX(180px)">Ẩn</span></div>
      <div class="box"><svg width="40" height="40"><path d="M20 5L38 20L20 35Z" fill="none" stroke="black"/></svg></div>`);
    const samples = await page.evaluate(inspectCenters) as { detail: string }[];
    expect(samples.map(s => s.detail)).toEqual(["div#inter", "div#noto", "div#desc", "div#marks", "div#ink"]);
    const findings = centerFindings(samples);
    expect(findings).toHaveLength(1);
    expect(findings[0].snippet).toMatch(/#ink.*xuống/);
  } finally {
    await browser.close();
  }
});

it("hạ sàn riêng cho số trong vòng tròn nhỏ, vẫn giữ tỷ lệ 7,5% và mức warning", async () => {
  const browser = await chromium.launch({ executablePath: findBrowser() });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><style>
      body{display:flex;gap:8px}
      b{display:grid;place-items:center;background:#eee;border-radius:50%;
        width:var(--d,24px);height:var(--d,24px);font:700 12px/1 Inter}
      </style>
      <b id="min" style="--d:20px">1</b><b id="pair" style="border-radius:999px"><span>12</span></b>
      <b id="max" style="--d:32px">2</b>
      <b id="large" style="--d:33px">3</b><b id="tiny" style="--d:19px">1</b>
      <b id="letter">A</b><b id="square" style="border-radius:4px">3</b>
      <b id="corner" style="border-radius:50% 0 0 0">3</b>
      <b id="oval" style="width:28px">1</b>
      <b id="icon"><svg width="14" height="14"><circle cx="7" cy="7" r="5"/></svg></b>`);
    const samples = await page.evaluate(inspectCenters) as { detail: string; dy: number }[];
    expect(samples).toHaveLength(10);
    expect(centerFindings(samples)).toEqual([]);
    // Cố định độ lệch để kiểm hai ngưỡng độc lập với cách làm tròn của phông.
    const at = (d: number) => centerFindings(samples.map(s => ({ ...s, dx: 0, dy: d })));
    expect(at(1.99)).toEqual([]);
    expect(at(2).map((f: { snippet: string }) => f.snippet.split(" ")[0])).toEqual(["b#min", "b#pair"]);
    expect(at(2.39)).toHaveLength(2);
    expect(at(2.5)).toHaveLength(3);
    expect(at(2.5)[2]).toMatchObject({ severity: "warning", snippet: expect.stringMatching(/#max .*xuống 2.5 px/) });
    // Đặt tâm mực thật ở +2,5 px, không giả định phông khởi đầu đúng 0 px.
    const pair = samples[1];
    await page.locator("#pair span").evaluate((el, dy) => {
      (el as HTMLElement).style.transform = `translateY(${dy}px)`;
    }, 2.5 - pair.dy);
    const shifted = centerFindings(await page.evaluate(inspectCenters));
    expect(shifted).toHaveLength(1);
    expect(shifted[0].snippet).toMatch(/#pair .*xuống 2.5 px/);
  } finally {
    await browser.close();
  }
});
