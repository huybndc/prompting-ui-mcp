import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM shared with the MCP server
import { compactCoverage, compactQueue, compactScreens } from "../mcp/compact.mjs";

const s = (id: string, name: string, state: string, device: string, at: string, extra = {}) => ({
  id, app: "Desk", name, state, device, by: "Claude", createdAt: at, url: "http://localhost:5180/", note: "x".repeat(300), width: 402, height: 874, ...extra,
});

describe("compactScreens", () => {
  const screens = [
    s("a1", "Đăng nhập", "", "iphone", "2026-11-28T10:00:00Z"),
    s("a2", "Đăng nhập", "", "iphone", "2026-11-29T10:00:00Z", { review: { score: 4, comment: "ok" } }),
    s("b1", "Đăng nhập", "Sai mật khẩu", "desktop", "2026-11-27T10:00:00Z"),
    s("c1", "Cài đặt", "", "ipad", "2026-11-26T10:00:00Z"),
  ];

  it("keeps only the newest version per page × state × device, newest first, without notes or urls", () => {
    const { text, count } = compactScreens(screens);
    expect(count).toBe(3);
    const rows = text.split("\n").slice(2);
    expect(rows[0]).toBe("a2 | Đăng nhập | Mặc định | iphone | Claude | 2026-11-29 10:00 | review 4/5");
    expect(text).not.toContain("a1");
    expect(text).not.toContain("xxxx");
    expect(text).not.toContain("localhost");
  });

  it("all: true keeps every version", () => {
    expect(compactScreens(screens, { all: true }).count).toBe(4);
  });

  it("filters by page or state without diacritics, and names existing pages when nothing matches", () => {
    expect(compactScreens(screens, { name: "sai mat khau" }).count).toBe(1);
    expect(compactScreens(screens, { name: "dang nhap" }).count).toBe(2);
    const miss = compactScreens(screens, { name: "Thanh toán" });
    expect(miss.count).toBe(0);
    expect(miss.text).toContain("Đăng nhập, Cài đặt");
  });

  it("caps with limit and says there is more", () => {
    const { text, count } = compactScreens(screens, { limit: 1 });
    expect(count).toBe(1);
    expect(text).toContain("1/3 màn");
    expect(text).toContain("limit");
  });
});

describe("compactCoverage", () => {
  const cov = {
    app: "Prompting",
    devices: ["iphone", "ipad", "desktop"],
    summary: { totalBranches: 2, completeBranches: 1, branchCoveragePercent: 50, totalPages: 1, totalCapturedScreens: 3 },
    flows: [{ name: "Giọng nói", branches: [
      { num: "01", state: "Chặn mic", status: "complete", missingDevices: [], latestByDevice: { iphone: { id: "zzz-id" } } },
      { num: "02", state: "Chép lời lỗi", status: "missing", missingDevices: ["iphone", "ipad", "desktop"] },
    ] }],
    pages: [{ name: "App Kit", states: [
      { state: "Chọn bộ", capturedDevices: ["desktop"], missingDevices: ["iphone", "ipad"] },
      { state: "", capturedDevices: ["iphone", "ipad", "desktop"], missingDevices: [] },
    ] }],
  };
  it("lists only what is missing, without screen ids", () => {
    const text = compactCoverage(cov);
    expect(text).toContain("1/2 đủ (50%)");
    expect(text).toContain("Giọng nói › 02 Chép lời lỗi: missing, thiếu iphone, ipad, desktop");
    expect(text).toContain("App Kit › Chọn bộ: thiếu iphone, ipad");
    expect(text).not.toContain("Chặn mic");
    expect(text).not.toContain("zzz-id");
  });
});

describe("compactQueue", () => {
  const tasks = [
    { id: "t1", name: "Mochi (29-11)", project: "Assistant", status: "ok", approvedFiles: Array(27).fill("_Selected-x.png"), fileCount: 36, requests: [], answers: [] },
    { id: "t2", name: "Forge (28-11)", project: "Prompting", status: "fix", approvedFiles: [], fileCount: 2, requests: [{ id: "r1", scope: "task", text: "Sửa chữ nút", who: "User", at: "x" }], answers: [{ question: "Màu?", answer: "Xanh" }] },
  ];
  it("one line per task, file names left out, requests and answers kept", () => {
    const text = compactQueue(tasks);
    expect(text).toContain("t1 | Mochi (29-11) | Assistant | ok | duyệt 27/36 file");
    expect(text).not.toContain("_Selected-");
    expect(text).toContain("yêu cầu: Sửa chữ nút");
    expect(text).toContain("đã trả lời: Màu? → Xanh");
  });
  it("filters by project", () => {
    expect(compactQueue(tasks, { project: "prompting" })).not.toContain("Mochi");
    expect(compactQueue(tasks, { project: "Notes" })).toContain("Không có mockup");
  });
});
