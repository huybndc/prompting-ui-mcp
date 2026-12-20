// Bộ đề "agent gõ gì thì ra mẫu đúng": mỗi câu phải có ít nhất một id đúng trong top 5 của ui_search (mọi loại).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs without type declarations
import { searchAll } from "../mcp/search.mjs";

const CATALOG = JSON.parse(readFileSync(join(__dirname, "../mcp/catalog.json"), "utf8"));

// [câu agent gõ, các id chấp nhận được]
const CASES: [string, string[]][] = [
  ["login page", ["saas", "landing-saas"]],
  ["sign in form", ["saas", "landing-saas"]],
  ["pricing page", ["landing-saas", "game"]],
  ["paywall upgrade to pro", ["game"]],
  ["dashboard with charts", ["saas", "crm"]],
  ["analytics dashboard", ["saas", "crm"]],
  ["settings page", ["saas", "game"]],
  ["onboarding flow", ["game", "coachmark-tour"]],
  ["kanban board", ["tasks"]],
  ["calendar", ["tasks", "booking"]],
  ["checkout", ["shop", "shopm"]],
  ["shopping cart", ["shop", "shopm"]],
  ["profile page", ["social", "shopm", "saas", "game"]],
  ["chat interface", ["chat"]],
  ["music player", ["media"]],
  ["map tracking", ["delivery"]],
  ["data table", ["saas", "crm"]],
  ["landing page hero", ["landing", "landing-saas"]],
  ["flashcard quiz", ["study"]],
  ["booking appointment", ["booking"]],
  ["transaction history", ["bank"]],
  ["note editor", ["notes"]],
  ["empty state", ["empty-state"]],
  ["loading skeleton", ["shimmer-skeleton"]],
  ["toast notification", ["toast-notification"]],
  ["modal", ["modal-dialog"]],
  ["command palette", ["command-palette"]],
  ["bottom sheet", ["bottom-sheet"]],
  ["file upload", ["file-dropzone"]],
  ["error state", ["error-state-retry"]],
  ["trang đăng nhập", ["saas", "landing-saas"]],
  ["bảng điều khiển", ["saas", "crm", "agent"]],
  ["giỏ hàng", ["shop", "shopm"]],
  ["nút bấm nảy", ["tactile-press", "spring-transition"]],
  ["thông báo lỗi", ["error-state-retry", "toast-notification"]],
];

describe("ui_search bao phủ yêu cầu thường gặp của agent", () => {
  it.each(CASES)("%s", (query, accepted) => {
    const top = searchAll(query, CATALOG, { limit: 5 }).map((r: { item: { id: string } }) => r.item.id);
    expect(top.some((id: string) => accepted.includes(id)), `${query} → ${top.join(", ")}`).toBe(true);
  });

  // Câu từng ra 0 kết quả trong .studio/log.jsonl (30/11) dù đã có kit: kit đúng phải đứng đầu.
  const PHONE_KITS = CATALOG.kits.filter((k: { platform: string }) => k.platform === "phone").map((k: { id: string }) => k.id);
  it.each([
    ["live transcript subtitles", ["transcript"]],
    ["start screen record button dropzone", ["transcript"]],
    ["study review weekly list course", ["study"]],
    ["dashboard dark professional tool", ["agent"]],
    ["reader document tabs dropdown menu", ["docs"]],
    ["iphone app tab bar", PHONE_KITS],
    ["notification settings quiet hours", ["base-web", "base-phone"]],
    ["forgot password screen", ["base-web", "base-phone"]],
    ["travel itinerary", ["travel"]],
    ["ví vé boarding pass", ["travel"]],
    ["voice recording training step progress", ["voice"]],
    ["voice assistant wake word", ["voice"]],
    ["messenger direct message chat", ["messenger"]],
    ["event calendar week view", ["calendar"]],
    ["email inbox compose", ["mail"]],
    ["file manager upload folders", ["files"]],
    ["flight booking app", ["travel"]],
  ] as [string, string[]][])("tìm theo màn/loại app: %s → kit đứng đầu", (query, accepted) => {
    const first = searchAll(query, CATALOG, { limit: 5 })[0];
    expect(first?.kind, query).toBe("kit");
    expect(accepted, `${query} → ${first?.item.id}`).toContain(first?.item.id);
  });

  it("mọi kit có 6–12 tên gọi khác và một câu khi nào dùng", () => {
    for (const k of CATALOG.kits) {
      expect(k.aliases.length, k.id).toBeGreaterThanOrEqual(6);
      expect(k.aliases.length, k.id).toBeLessThanOrEqual(12);
      expect(k.useWhen.length, k.id).toBeGreaterThan(10);
    }
  });

  it("không trả mẫu sai nghĩa chỉ vì trùng tiền tố", () => {
    const first = (q: string) => searchAll(q, CATALOG, { limit: 1 })[0]?.item.id;
    expect(first("checkout")).not.toBe("checkbox-draw");
    expect(first("pricing page")).not.toBe("pagination-pill");
  });

  it("mọi mẫu lõi đều tìm ra bằng tên của nó (top 5); mẫu tầng kho chỉ lấy qua ui_get", () => {
    const top5 = (q: string) => searchAll(q, CATALOG, { limit: 5 }).map((r: { item: { id: string } }) => r.item.id);
    const misses: string[] = [];
    const need = (q: string, id: string) => { if (q && !top5(q).includes(id)) misses.push(`${id} ← ${q}`); };
    for (const s of CATALOG.specimens.filter((x: { tier: string }) => x.tier !== "archive")) { need(s.name, s.id); need(s.nameVi, s.id); }
    for (const k of CATALOG.kits) { need(k.name, k.id); for (const sc of k.screens) need(sc.name, k.id); }
    for (const r of CATALOG.uiResources) need(r.name, r.id);
    expect(misses).toEqual([]);
  });

  it("chữ vô nghĩa kèm từ đệm tiếng Việt thì không ra gì", () => {
    for (const q of ["xyzqq không có", "qwrt là có được", "zzkk của và cho"]) {
      expect(searchAll(q, CATALOG, { limit: 5 }).map((r: { item: { id: string } }) => r.item.id), q).toEqual([]);
    }
  });

  it("lọc theo kind vẫn chỉ trả đúng loại", () => {
    const rows = searchAll("dashboard", CATALOG, { kind: "kit", limit: 8 });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r: { kind: string }) => r.kind === "kit")).toBe(true);
  });
});

// 4-12: mockup Desk phải tự dựng sơ đồ tư duy vì ui_search không có mẫu; nay `mind-map` phải đứng đầu.
describe("ui_search tìm được sơ đồ tư duy", () => {
  it.each(["mindmap", "mind map", "sơ đồ tư duy", "node graph", "sơ đồ toả", "so do tu duy", "radial tree left to right"])("%s", (query) => {
    const top = searchAll(query, CATALOG, { limit: 5 }).map((r: { item: { id: string } }) => r.item.id);
    expect(top[0], `${query} → ${top.join(", ")}`).toBe("mind-map");
  });
});

describe("ui_search tìm được bảng nhóm theo đầu não", () => {
  it.each(["swimlane", "grouped board", "bảng nhóm theo đầu não", "kanban lanes", "việc lẻ chờ bạn"])("%s", (query) => {
    const top = searchAll(query, CATALOG, { limit: 5 }).map((r: { item: { id: string } }) => r.item.id);
    expect(top[0], `${query} → ${top.join(", ")}`).toBe("grouped-board");
  });
});
