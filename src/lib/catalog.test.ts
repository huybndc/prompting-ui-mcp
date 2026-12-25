import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SPECIMENS, searchSpecimens as appSearch } from "@/data/specimens";
import { KITS } from "@/lib/appkit";
// @ts-expect-error plain .mjs without type declarations
import { PEER_GROUPS, kitWithBase, parseUsageCounts, searchAll, searchSpecimens } from "../../mcp/search.mjs";
import { ARCHIVE_IDS, BLOCK_SPECIMENS, specimenKits } from "@/data/specimen-tiers";
import { countUiGets } from "@/lib/specimen-usage";

const ROOT = process.cwd();
const CATALOG_JSON = path.join(ROOT, "mcp", "catalog.json");
const CATALOG_MCP = path.join(ROOT, "mcp", "catalog.mjs");

type Specimen = { id: string; name: string; nameVi: string; keywords: string[]; spec: string; codePath: string | null; tier: string };
const search = searchSpecimens as <T extends Pick<Specimen, "id" | "name" | "nameVi" | "keywords" | "spec">>(q: string, list: T[]) => T[];

function loadCatalog() {
  return JSON.parse(readFileSync(CATALOG_JSON, "utf8")) as {
    specimens: Specimen[];
    layouts: { id: string; name: string; nameVi: string }[];
    kits: { id: string; screens: { name: string; blocks: { type: string }[] }[]; brief: string }[];
    templates: { id: string; brief: string }[];
    meta: { counts: Record<string, number> };
  };
}

describe("mcp/catalog.json", () => {
  it("has every specimen and kit, with briefs and meta", () => {
    const c = loadCatalog();
    expect(c.specimens.length).toBe(SPECIMENS.length);
    expect(c.kits.length).toBe(KITS.length);
    expect(c.meta.counts.specimens).toBe(SPECIMENS.length);
    // No build timestamp: the same sources must give the same file, so public exports are reproducible.
    expect(Object.keys(c.meta)).toEqual(["counts"]);
    expect(c.kits.every((k) => k.brief.length > 0 && k.screens.length > 0)).toBe(true);
    expect(c.templates.every((t) => t.brief.length > 0)).toBe(true);
  });

  it("points codePath at real files for at least 90% of specimens", () => {
    const c = loadCatalog();
    const withPath = c.specimens.filter((s) => s.codePath !== null);
    for (const s of withPath) expect(existsSync(path.join(ROOT, s.codePath!)), `${s.id} → ${s.codePath}`).toBe(true);
    expect(withPath.length / c.specimens.length).toBeGreaterThanOrEqual(0.9);
  });
});

describe("shared specimen search (mcp/search.mjs)", () => {
  it('"nảy" puts a spring-* specimen first', () => {
    expect(search("nảy", SPECIMENS)[0]?.id).toMatch(/^spring/);
  });

  it('"trượt dưới" finds the bottom sheet', () => {
    expect(search("trượt dưới", SPECIMENS).map((s) => s.id)).toContain("bottom-sheet");
  });

  it("returns the same order as the app's searchSpecimens", () => {
    for (const q of ["nảy", "trượt dưới", "kính mờ", "skeleton", "giữ nguyên trên cùng", "toast", "kéo thả", "checkout", "pricing page", "card hover", "cards", "loading", "mobile settings", "điện thoại cài đặt"]) {
      expect(search(q, SPECIMENS).map((s) => s.id), q).toEqual(appSearch(q).map((s) => s.id));
    }
  });
});

describe("layout search", () => {
  it.each([
    ["gọn", "layout-task"], ["tối giản", "layout-chat"], ["ít chữ", "layout-chat"],
    ["gom gợi ý", "layout-chat"], ["khung nhập gọn", "layout-task"],
    ["minimal", "layout-task"], ["dashboard", "layout-dashboard"],
    ["gọn gàng tối giản ít chữ", "layout-chat"], ["bo cuc gon", "layout-task"],
    ["dashboard tối giản", "layout-dashboard"], ["màn chat gọn", "layout-chat"],
    ["danh sách + chi tiết", "layout-list-detail"], ["thanh bên gập", "layout-sidebar"],
    ["widget nổi", "layout-widget"], ["duyệt trên điện thoại", "layout-mobile-review"],
    ["màn duyệt so sánh", "layout-compare"],
  ])("ui_search top 3 for %s includes %s", (query, id) => {
    const results = searchAll(query, loadCatalog(), { limit: 3 });
    expect(results).toContainEqual(expect.objectContaining({ kind: "layout", item: expect.objectContaining({ id }) }));
  });
});

async function connectCatalog(studioDir: string) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [CATALOG_MCP],
    env: { ...process.env, PROMPTING_URL: "http://127.0.0.1:1", STUDIO_DIR: studioDir, STUDIO_AGENT_NAME: "vitest" } as Record<string, string>,
  });
  const client = new Client({ name: "catalog-test", version: "1.0.0" });
  await client.connect(transport);
  return client;
}

describe("prompting-catalog MCP without the dev server", () => {
  let client: Client;
  let studioDir: string;

  beforeAll(async () => {
    studioDir = mkdtempSync(path.join(tmpdir(), "catalog-mcp-"));
    client = await connectCatalog(studioDir);
  });

  afterAll(async () => {
    await client?.close();
    rmSync(studioDir, { recursive: true, force: true });
  });

  const textOf = (r: unknown) => ((r as { content: { text: string }[] }).content ?? []).map((c) => c.text).join("\n");

  it("ui_search answers `id | name | nameVi | kind`, 8 lines by default", async () => {
    const out = textOf(await client.callTool({ name: "ui_search", arguments: { query: "trượt dưới" } }));
    const lines = out.split("\n");
    expect(lines.length).toBeLessThanOrEqual(8);
    for (const l of lines) expect(l).toMatch(/^[\w-]+ \| .+ \| .+ \| (specimen|kit|resource)$/);
    expect(out).toMatch(/^bottom-sheet \| /m);
  });

  const lookup = async (id: string) => JSON.parse(textOf(await client.callTool({
    name: "ui_get", arguments: { id },
  })).split("\n\n")[0]);

  it("asks for a screen name only on broad layout searches, within the result limit", async () => {
    const find = async (query: string, kind?: string) => textOf(await client.callTool({
      name: "ui_search", arguments: { query, kind, limit: 1 },
    }));
    expect(client.getInstructions()).toMatch(/layout.*ngân sách mật độ.*khối lẻ/i);
    for (const q of ["gọn gàng tối giản ít chữ", "minimal", "bố cục"]) {
      expect(await find(q, "layout")).toMatch(/^[\w-]+ \| .+ \| .+thêm tên màn.+ \| layout$/i);
    }
    expect(await find("gọn")).toContain("thêm tên màn");
    expect(await find("khung nhập gọn")).not.toContain("thêm tên màn");
    expect(await find("dashboard", "kit")).toMatch(/ \| kit$/);
    expect(await find("xyzqq không có")).toMatch(/^Không thấy/);
    expect(await find("xyzqq không có", "layout")).toMatch(/^Không thấy/);
  });

  it("ui_get specifies each layout's first screen budget, menu and visible action", async () => {
    const catalog = loadCatalog();
    const { layouts, meta } = catalog;
    expect(layouts?.length).toBe(8 + KITS.length);
    expect(new Set(layouts.map(l => l.id)).size).toBe(meta.counts.layouts);
    expect(meta.counts.layouts).toBe(layouts.length);
    for (const k of KITS) {
      expect(layouts.some(l => l.id === `layout-kit-${k.id}`), k.id).toBe(true);
    }
    for (const { id, name, nameVi } of layouts) {
      for (const query of [name, nameVi]) {
        expect(searchAll(query, catalog, { kind: "layout", limit: 1 })[0]?.item.id, query).toBe(id);
      }
      const item = await lookup(id);
      expect(item).toMatchObject({ kind: "layout", id });
      expect(item.densityBudget.scope).toMatch(/trước khi cuộn/);
      if (item.source) {
        expect(item.source.variant).toMatch(/^_Selected-/);
      } else {
        expect(!id.startsWith("layout-kit-") || KITS.some(k => k.id === item.kitId), id).toBe(true);
      }
      const { maxSecondaryBlocks, secondaryBlocks, secondaryMenu } = item.densityBudget;
      expect(maxSecondaryBlocks).toBe(secondaryBlocks.length);
      expect(maxSecondaryBlocks).toBeGreaterThanOrEqual(0);
      expect(secondaryMenu).toMatch(/menu|nhóm gập|trang con/i);
      expect(item.collapse.when).toMatch(/\S/);
      expect(item.collapse.keepVisible).toMatch(/\S/);
    }
  });

  it.each(["accordion", "popover", "chat"])("ui_get includes collapse guidance for %s", async id => {
    const item = await lookup(id);
    expect(item.kind).toBe(id === "chat" ? "kit" : "specimen");
    expect(item.collapse?.when).toMatch(/\S/);
    expect(item.collapse.keepVisible).toMatch(id === "chat" ? /lỗi gửi.*thử lại/i : /\S/);
  });

  it("ui_search lists only rich gu (kind gu), ui_get still answers plain template ids", async () => {
    const found = textOf(await client.callTool({ name: "ui_search", arguments: { query: "Braun Cool Silver", limit: 50 } }));
    expect(found).not.toMatch(/\| template$/m);
    expect(found).toMatch(/^braun-silver \|.*\| gu$/m);
    const stripe = textOf(await client.callTool({ name: "ui_search", arguments: { query: "Stripe", limit: 50 } }));
    expect(stripe).not.toMatch(/^stripe \|/m);
    const plain = textOf(await client.callTool({ name: "ui_get", arguments: { id: "stripe" } }));
    expect(JSON.parse(plain)).toMatchObject({ kind: "template", id: "stripe" });
  });

  it.each([
    ["bảng điều phối agent nhiều ô", "vscode-desk"],
    ["ghi chú bài giảng", "notion"],
    ["dieter rams", "braun-silver"],
  ])("ui_search kind gu '%s' -> %s", async (query, id) => {
    const found = textOf(await client.callTool({ name: "ui_search", arguments: { query, kind: "gu" } }));
    expect(found.split("\n")[0]).toMatch(new RegExp(`^${id} \\|`));
  });

  it("ui_get on a rich gu returns kind gu, the 5-line contract and the mix rule", async () => {
    const got = textOf(await client.callTool({ name: "ui_get", arguments: { id: "vscode-desk" } }));
    const [body, hint] = got.split("\n\n");
    const item = JSON.parse(body);
    expect(item).toMatchObject({ kind: "gu", id: "vscode-desk", taste: { status: "trial" } });
    expect(item.brief).toMatch(/Hợp đồng gu[\s\S]*Luật cứng:/);
    expect(hint).toMatch(/specimen chỉ góp đúng phần ghi ở gives/);
  });

  it("ui_get returns codePath and the hint", async () => {
    const out = textOf(await client.callTool({ name: "ui_get", arguments: { id: "bottom-sheet" } }));
    expect(out).toContain("src/components/specimens/overlays.tsx");
    expect(out).toContain("Đọc codePath để chép cách làm; dán promptSnippet vào spec");
  });

  it("ui_get with an unknown id answers in Vietnamese", async () => {
    const r = await client.callTool({ name: "ui_get", arguments: { id: "khong-co" } });
    expect((r as { isError?: boolean }).isError).toBe(true);
    expect(textOf(r)).toContain("Không có mẫu id khong-co. Gọi ui_search trước.");
  });

  it("ui_kit returns screens, blocks and brief", async () => {
    const kit = KITS[0];
    const out = JSON.parse(textOf(await client.callTool({ name: "ui_kit", arguments: { id: kit.id } })));
    expect(out.screens.slice(0, kit.screens.length).map((s: { name: string }) => s.name)).toEqual(kit.screens.map((s) => s.name));
    expect(out.screens[0].blocks[0].type).toBe(kit.screens[0].blocks[0].type);
    expect(out.brief).toContain(kit.name.toLowerCase());
  });

  it("ui_kit appends the base screens a kit uses, once, after its own", async () => {
    const habit = JSON.parse(textOf(await client.callTool({ name: "ui_kit", arguments: { id: "habit" } })));
    const own = KITS.find((k) => k.id === "habit")!.screens.length;
    const names = habit.screens.map((s: { name: string }) => s.name);
    expect(names).toEqual(expect.arrayContaining(["Cài đặt", "Thông báo", "Đăng nhập", "Trả phí"]));
    expect(habit.screens.slice(0, own).every((s: { from?: string }) => !s.from)).toBe(true);
    expect(habit.screens.slice(own).every((s: { from?: string }) => s.from === "base-phone")).toBe(true);
    expect(habit.brief).toContain("base-phone");
    // saas already has its own sign-in and settings screens: the base ones are not added twice.
    const saas = JSON.parse(textOf(await client.callTool({ name: "ui_kit", arguments: { id: "saas" } })));
    const saasNames = saas.screens.map((s: { name: string }) => s.name);
    expect(new Set(saasNames).size).toBe(saasNames.length);
    expect(saasNames).toContain("Thông báo");
    const landing = JSON.parse(textOf(await client.callTool({ name: "ui_kit", arguments: { id: "landing" } })));
    expect(landing.screens.length).toBe(KITS.find((k) => k.id === "landing")!.screens.length);
  });

  it("ui_kit and ui_get answer compact JSON: no indentation, no empty props, nothing else lost", async () => {
    const dropEmpty = (v: unknown): unknown => JSON.parse(JSON.stringify(v, (_k, x) => (x === "" ? undefined : x)));
    for (const kit of KITS) {
      const out = textOf(await client.callTool({ name: "ui_kit", arguments: { id: kit.id } }));
      expect(out).not.toMatch(/\n\s/);
      expect(out).not.toContain('""');
      const { kits } = loadCatalog();
      expect(JSON.parse(out)).toEqual(dropEmpty(kitWithBase(kits.find((k) => k.id === kit.id), kits)));
    }
    const get = textOf(await client.callTool({ name: "ui_get", arguments: { id: "bottom-sheet" } }));
    expect(get.split("\n\n")[0]).not.toContain("\n");
  });

  it("logs each call as {op, tool, query|id, by, ok, ms}", () => {
    const rows = readFileSync(path.join(studioDir, "log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    expect(rows.length).toBeGreaterThanOrEqual(4);
    expect(rows[0]).toMatchObject({ op: "catalog", tool: "ui_search", query: "trượt dưới", by: "vitest", ok: true });
    expect(typeof rows[0].ms).toBe("number");
    expect(rows.some((r) => r.ok === false && r.id === "khong-co")).toBe(true);
  });

  it("promotes one functional alternative in column three on the third open, even with a warm cache", async ({ onTestFinished }) => {
    const isolated = await connectCatalog(path.join(studioDir, "opens"));
    onTestFinished(() => isolated.close());
    const find = async (explore?: boolean) => textOf(await isolated.callTool({
      name: "ui_search", arguments: { query: "accordion", limit: 2, explore },
    })).split("\n");
    const get = async () => textOf(await isolated.callTool({ name: "ui_get", arguments: { id: "accordion" } }));
    const base = await find(false);
    expect(base).toHaveLength(1);
    expect(await get()).not.toContain("Thử ");
    await get();
    expect(await find()).toEqual(base);
    await get();
    const lines = await find();
    expect(lines[0]).toBe(base[0]);
    expect(lines[1]).toMatch(/^collapsible-sidebar \| [^|]+ \| [^|]+ít mở[^|]+ \| specimen$/);
    expect(await find(false)).toEqual(base);
    const out = await get();
    expect(JSON.parse(out.split("\n\n")[0]).id).toBe("accordion");
    expect(out.split("\n").filter(l => l.includes("Thử "))).toHaveLength(1);
    expect(out).toContain("collapsible-sidebar");
    expect(out).not.toContain("dock-magnify");
  });
});

describe("specimen tiers", () => {
  it("ui_search never returns archive specimens, ui_get data still has them", () => {
    const c = loadCatalog();
    for (const q of ["nảy", "nền gradient", "chữ lấp lánh", "viền sáng", "halftone", "globe"]) {
      const hits = (searchAll(q, c, { kind: "specimen", limit: 50 }) as { item: { id: string } }[]).map((r) => r.item.id);
      expect(hits.filter((id) => ARCHIVE_IDS.has(id)), q).toEqual([]);
    }
    expect(c.specimens.find((s) => s.id === "globe")?.tier).toBe("archive");
  });

  it("archive never holds a popular, kit-block or unknown specimen", () => {
    const ids = new Set(SPECIMENS.map((s) => s.id));
    const inKits = new Set(Object.keys(specimenKits(KITS)));
    for (const id of ARCHIVE_IDS) {
      expect(ids.has(id), id).toBe(true);
      expect(inKits.has(id), id).toBe(false);
      expect(SPECIMENS.find((s) => s.id === id)?.popular, id).toBeFalsy();
    }
    for (const list of Object.values(BLOCK_SPECIMENS)) for (const id of list) expect(ids.has(id), id).toBe(true);
  });

  it("counts only successful ui_get lines and skips torn ones", () => {
    const log = [
      '{"op":"catalog","tool":"ui_get","id":"bottom-sheet","ok":true}',
      '{"op":"catalog","tool":"ui_get","id":"bottom-sheet","ok":true}',
      '{"op":"catalog","tool":"ui_get","id":"nope","ok":false}',
      '{"op":"catalog","tool":"ui_search","query":"ui_get"}',
      '{"tool":"ui_get","id":',
    ].join("\n");
    expect(countUiGets(log)).toEqual({ "bottom-sheet": 2 });
  });
});

describe("anti-rut explore mode and common aliases", () => {
  it("finds results for common English and Vietnamese queries that used to 0-hit", () => {
    const c = loadCatalog();
    for (const q of ["dialog", "alert", "badge", "sparkline", "danh sách", "mobile", "settings", "shop"]) {
      const hits = searchAll(q, c, { limit: 5 });
      expect(hits.length, q).toBeGreaterThan(0);
    }
  });

  it("explore mode demotes heavily used specimens so fresh matching alternatives surface", () => {
    const c = loadCatalog();
    const base = searchAll("tab", c, { kind: "specimen", limit: 5 }) as { item: { id: string } }[];
    expect(base.length).toBeGreaterThanOrEqual(2);
    const topId = base[0].item.id;
    const heavyUsage = new Map([[topId, 40]]);
    const explored = searchAll("tab", c, { kind: "specimen", limit: 5, explore: true, usageCounts: heavyUsage }) as { item: { id: string } }[];
    expect(explored[0].item.id).not.toBe(topId);
  });

  const catalog = loadCatalog();
  const ids = (query: string, options: Record<string, unknown> = {}): string[] =>
    searchAll(query, catalog, options).map((r: { item: Specimen }) => r.item.id);

  it("does not interpret a phone as a bottom sheet", () => {
    expect(ids("mobile")[0]).not.toBe("bottom-sheet");
    expect(ids("mobile settings")[0]).not.toBe("bottom-sheet");
    expect(ids("cài đặt điện thoại", { kind: "specimen" })).not.toContain("bottom-sheet");
  });

  it("counts only successful opens in the last 30 days", () => {
    const now = Date.now();
    const log = [0, 30, 31, -1, NaN].map(days => JSON.stringify({
      at: new Date(now - days * 86400000), tool: "ui_get", id: "accordion", ok: true,
    }));
    log.push("{", JSON.stringify({ at: new Date(now), tool: "ui_get", id: "accordion", ok: false }));
    expect(parseUsageCounts(log.join("\n"), now).get("accordion")).toBe(2);
  });

  it("uses only real core peers and moves the least opened once, before limiting", () => {
    const core = catalog.specimens.filter(s => s.tier !== "archive").map(s => s.id);
    for (const group of PEER_GROUPS) {
      expect(group.ids.length).toBeGreaterThan(1);
      for (const id of group.ids) expect(core).toContain(id);
    }
    const usageCounts = new Map([["bottom-sheet", 3], ["action-sheet", 2], ["popover", 1]]);
    const opts = { usageCounts, limit: 2 };
    expect(ids("bottom sheet", opts)).toEqual(["bottom-sheet", "slide-over-drawer"]);
    expect(ids("bottom sheet", { ...opts, limit: 1 })).toEqual(["bottom-sheet"]);
    expect(ids("bottom sheet", { ...opts, explore: false })).toEqual(["bottom-sheet", "action-sheet"]);
    usageCounts.set("action-sheet", 0);
    const results = ids("bottom sheet", { usageCounts });
    expect(results[1]).toBe("action-sheet");
    expect(new Set(results).size).toBe(results.length);
    for (const id of ["action-sheet", "slide-over-drawer", "popover"]) usageCounts.set(id, 3);
    expect(ids("bottom sheet", { usageCounts })).toEqual(ids("bottom sheet"));
  });

  it("pins exact IDs, names and aliases in explore, even with a hot match and limit 1", () => {
    for (const [q, id] of [["bottom-sheet", "bottom-sheet"], ["Sticky Header", "sticky-header"],
      ["nền trượt", "segmented-control"], ["kéo từ đáy", "bottom-sheet"], ["live transcript subtitles", "transcript"],
      ["bảng nhóm theo đầu não", "grouped-board"]]) {
      const opts = { explore: true, usageCounts: new Map([[id, 40]]), limit: 1 };
      expect(ids(q, opts)[0], q).toBe(id);
    }
  });

  it("partitions non-exact matches at three opens without reordering either tier by opens", () => {
    const opts = { kind: "specimen" };
    const base = ids("tab", opts);
    const usageCounts = new Map([[base[0], 30], [base[1], 2], [base[3], 3]]);
    expect(ids("tab", { ...opts, usageCounts, explore: true })).toEqual([base[1], base[2], base[0], base[3]]);
  });

  it("relaxes only a miss with a phrase or distinctive term and honors kind", () => {
    expect(ids("empty state ảnh nền tiêu đề")[0]).toBe("empty-state");
    expect(ids("inline rename editable section header", { kind: "specimen" })[0]).toBe("inline-edit");
    expect(ids("empty state ảnh nền tiêu đề", { kind: "kit" })).not.toContain("empty-state");
    for (const q of ["xyzqq không có", "xyzqq không có qqq zzz vvv", "inline inline inline rename zzz zzz zzz zzz zzz",
      "xyzqq empty xyzqq xyzqq xyzqq state", "xyzqq rename abc def ghi", "nổi bật sang trọng editorial"]) {
      expect(ids(q), q).toEqual([]);
    }
  });

  it("finds specimens when a partial ID/name appears inside a descriptive multi-word query", () => {
    expect(ids("popover widget panel")).toContain("popover");
    expect(ids("outline tree collapsible")).toContain("tree-view");
    expect(ids("copy share link")).toContain("copy-morph");
    expect(ids("settings theme preset selector segmented")[0]).toBe("segmented-control");
    expect(ids("thông báo cập nhật bản mới changelog toast")[0]).toBe("toast-notification");
  });
});
