import { chromium, type Browser } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs
import { findBrowser } from "../mcp/design-check.mjs";
// @ts-expect-error plain .mjs
import { inspectMarks, marksFindings } from "../mcp/marks-check.mjs";

type Row = { detail: string; px: number };
let browser: Browser;
beforeAll(async () => { browser = await chromium.launch({ executablePath: findBrowser() }); });
afterAll(async () => { await browser?.close(); });

async function measure(css: string, body: string): Promise<{ touches: Row[]; clips: Row[] }> {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  try {
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>*{margin:0} body{padding:120px 40px;font-family:sans-serif} h1{font-size:90px;font-weight:600} ${css}</style>${body}`);
    return await page.evaluate(inspectMarks);
  } finally {
    await page.close();
  }
}

describe("dấu tiếng Việt chạm dòng khác", () => {
  it("bắt chữ hoa, chữ thường và tiêu đề tách thành nhiều span", async () => {
    const [upper, lower, spans] = await Promise.all([
      measure("h1{line-height:.8}", "<h1>GẶP LẠI<br>Ổ ĐĨA MỖI NGÀY</h1>"),
      measure("h1{line-height:.8}", "<h1>gọn gàng<br>mỗi buổi sáng</h1>"),
      measure("h1 span{display:block;line-height:.8}", "<h1><span>GẶP LẠI</span><span>Ổ ĐĨA MỖI NGÀY</span></h1>"),
    ]);
    for (const r of [upper, lower, spans]) expect(r.touches).toHaveLength(1);
  });

  it("không báo khi dòng thoáng, khi chữ không dấu, hay khi chữ xoay", async () => {
    const pages = await Promise.all([
      measure("h1{line-height:1.3}", "<h1>GẶP LẠI<br>Ổ ĐĨA MỖI NGÀY</h1>"),
      measure("h1{line-height:.8}", "<h1>GO LAKE<br>HELLO MOON</h1>"),
      measure("h1{line-height:.8;transform:rotate(12deg)}", "<h1>GẶP LẠI<br>Ổ ĐĨA MỖI NGÀY</h1>"),
    ]);
    for (const r of pages) expect(r.touches).toEqual([]);
  });

  it("bỏ qua chữ đã ẩn sau dấu ba chấm", async () => {
    const row = "p{font-size:40px;line-height:.75;width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}";
    const { touches } = await measure(row, "<div><p>aaaaaaaaaa gặp lại</p><p>aaaaaaaaaa ổ đĩa mỗi</p></div>");
    expect(touches).toEqual([]);
  });
});

describe("dấu tiếng Việt bị khung cắt", () => {
  it("bắt dấu bị cắt trên và dưới", async () => {
    const { clips } = await measure("h1{line-height:.8;overflow:hidden}", "<h1>Ổ ĐĨA</h1>");
    expect(clips).toHaveLength(1);
  });

  it("không báo khi khung đủ cao, khi dòng bị cuộn khỏi khung, hay khi phần thu gọn che dòng sau", async () => {
    const pages = await Promise.all([
      measure("h1{line-height:1.4;overflow:hidden}", "<h1>Ổ ĐĨA</h1>"),
      measure("div{height:100px;overflow:hidden;font-size:30px;line-height:1.5}", "<div>" + "<p>Ổ đĩa gặp lại</p>".repeat(9) + "</div>"),
    ]);
    for (const r of pages) expect(r.clips).toEqual([]);
  });
});

it("ra cảnh báo, bỏ qua khi chỉ xét layout, và chịu được trang không đo được", () => {
  const marks = { touches: [{ detail: "h1 @1,2", px: 9 }], clips: [{ detail: "p @3,4", px: 5 }] };
  const rows = marksFindings(marks);
  expect(rows.map((r: { antipattern: string }) => r.antipattern)).toEqual(["vi-marks-touch", "vi-marks-clip"]);
  expect(rows.every((r: { severity: string }) => r.severity === "warning")).toBe(true);
  expect(rows[0].snippet).toBe("h1 @1,2 - chạm 9 px");
  expect(marksFindings(marks, "layout")).toEqual([]);
  expect(marksFindings(undefined)).toEqual([]);
});
