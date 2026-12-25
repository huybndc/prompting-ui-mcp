import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module shared with the MCP
import { isKnownGap, otherKinds, searchAll, storedMatches } from "../mcp/search.mjs";

const catalog = JSON.parse(readFileSync("mcp/catalog.json", "utf8"));
const ids = (q: string, opts = {}) => searchAll(q, catalog, { limit: 4, ...opts }).map((r: { item: { id: string } }) => r.item.id);

// Every search agents really made that returned nothing (log 28/11 - 23/12/2026) and still did on 25/12.
const HAS_PATTERN: [string, string, string?][] = [
  ["autocomplete suggestion input", "multi-select-combobox"], ["smooth button feedback interaction", "tactile-press"],
  ["soft calm premium personal", "braun-silver"],
  ["gu phong cách thương hiệu", "braun-silver"], ["checklist cảnh báo trước chuyến đi", "travel"],
  ["subtle pattern illustration", "noise-grain"], ["lock screen passcode minimal", "otp-input"], ["remember me", "checkbox-draw"],
  ["paste import preview", "file-dropzone"], ["sơ đồ khái niệm nút nối thu phóng", "mind-map"],
  ["deck columns nhiều cuộc trò chuyện song song", "split-pane"], ["keyboard shortcuts", "command-palette"], ["keyboard", "command-palette"],
  ["interactive tutorial", "coachmark-tour"], ["AI generate prompt box", "layout-task"], ["AI generate prompt box footer", "layout-task"],
  ["trạng thái thanh tiến độ cảnh báo cũ", "progress-bar"], ["options", "dropdown-menu"], ["status bar footer quota", "progress-bar"],
  ["settings", "layout-kit-base-web", "layout"], ["settings dialog", "layout-kit-base-web", "layout"],
  ["hero", "layout-kit-landing", "layout"], ["giới thiệu", "layout-kit-landing", "layout"],
  // Empty in the before/after trial of 25/12 (six mockup jobs, Claude and Codex).
  ["thinking", "typewriter-stream"], ["typing", "typewriter-stream"], ["unread", "mail"], ["digest", "mail"], ["library", "study"],
  // Used to answer with tabs and pagination because "badge" was read as "pill".
  ["badge", "status-pulse"], ["badge status pill", "status-pulse"],
];
const NO_PATTERN = ["QR", "bảng màu theo vùng miền văn hoá", "header logo tên app cân đối", "wordmark lockup brand",
  "image overlay readability", "image focal point", "logo app icon monogram orbit dark", "checklist summary key takeaways callout",
  "callout", "swatch", "color semantic diagram", "touch", "responsive", "IME composition", "breakpoint", "composition", "contact",
  "typography", "dynamic island", "high contrast", "underline"];

describe("searches that used to return nothing", () => {
  it.each(HAS_PATTERN)("%s -> %s", (q, id, kind) => expect(ids(q, { kind })).toContain(id));
  it.each(NO_PATTERN)("%s: says the catalog has none", (q) => {
    expect(ids(q)).toEqual([]);
    expect(isKnownGap(q)).toBe(true);
  });
  it.each([["orbit", "orbiting-circles"], ["editorial", "cosmos"], ["nổi bật sang trọng editorial", "cosmos"]])("%s: no main pattern, names %s from the archive", (q, id) => {
    expect(ids(q)).toEqual([]);
    expect(storedMatches(q, catalog).map((x: { id: string }) => x.id)).toContain(id);
  });
  it("nonsense is a plain miss, not a known gap", () => {
    expect(ids("xyzqq không có")).toEqual([]);
    expect(isKnownGap("xyzqq không có")).toBe(false);
  });
});

describe("a kind that has nothing while another kind does", () => {
  it.each([["settings", "specimen"], ["inbox", "specimen"], ["library", "specimen"]])("%s as %s: points to the other kinds", (q, kind) => {
    expect(ids(q, { kind })).toEqual([]);
    expect(otherKinds(q, catalog, kind).length).toBeGreaterThan(0);
  });
  it("stays silent for a known gap, nonsense, or a search without a kind", () => {
    expect(otherKinds("callout", catalog, "specimen")).toEqual([]);
    expect(otherKinds("xyzqq không có", catalog, "specimen")).toEqual([]);
    expect(otherKinds("settings", catalog)).toEqual([]);
  });
});

describe("User's reviews in the ranking", () => {
  it("lifts an approved pattern among close matches but never above an exact name", () => {
    const before = ids("danh sách", { limit: 30, explore: false });
    const target = before[3];
    const after = ids("danh sách", { limit: 30, explore: false, reviewWeights: new Map([[target, 9]]) });
    expect(after.indexOf(target)).toBeLessThan(3);
    expect(ids("accordion", { explore: false, reviewWeights: new Map([["tree-view", 99], ["accordion", -99]]) })[0]).toBe("accordion");
  });
});
