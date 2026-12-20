import { describe, expect, it } from "vitest";
import { deskBlock, parseHistory, pushHistory, rateHistory, type HistoryEntry } from "./history";
import type { ForgeResponse } from "./types";

const result = { markdown: "## Intent\nDo it" } as ForgeResponse;
const entry = (id: string, input = "sửa nút", angle: HistoryEntry["angle"] = "direct"): HistoryEntry => ({
  id,
  at: 1,
  input,
  angle,
  format: "standard",
  result,
});

describe("pushHistory", () => {
  it("puts the newest first and caps the list", () => {
    const list = [entry("a", "1"), entry("b", "2"), entry("c", "3")];
    expect(pushHistory(list, entry("d", "4"), 3).map((e) => e.id)).toEqual(["d", "a", "b"]);
  });

  it("replaces a re-forge of the same input/angle/format but keeps other angles", () => {
    const list = [entry("a"), entry("b", "sửa nút", "qa")];
    expect(pushHistory(list, entry("c")).map((e) => e.id)).toEqual(["c", "b"]);
  });
});

describe("rateHistory", () => {
  it("sets an outcome and toggles it off on a second click", () => {
    const rated = rateHistory([entry("a"), entry("b")], "a", "good");
    expect(rated.map((e) => e.outcome)).toEqual(["good", undefined]);
    expect(rateHistory(rated, "a", "good")[0].outcome).toBeUndefined();
    expect(rateHistory(rated, "a", "bad")[0].outcome).toBe("bad");
  });
});

describe("parseHistory", () => {
  it("drops malformed entries and survives bad JSON", () => {
    const raw = JSON.stringify([entry("a"), { id: "x" }, null, { ...entry("b"), result: {} }]);
    expect(parseHistory(raw).map((e) => e.id)).toEqual(["a"]);
    expect(parseHistory("{oops")).toEqual([]);
    expect(parseHistory(null)).toEqual([]);
  });
});

describe("deskBlock", () => {
  it("heads the prompt with time, angle, project and a trimmed original ask", () => {
    const block = deskBlock({
      markdown: "  ## Intent\nDo it  ",
      input: "x".repeat(250),
      angle: "qa",
      project: "Notes",
      at: new Date("2026-11-26T01:02:00Z"),
    });
    const lines = block.split("\n");
    expect(lines[0]).toBe("## Prompting → Desk · 2026-11-26 01:02 UTC");
    expect(lines[2]).toBe("> góc: Test biên · dự án: Notes");
    expect(lines[3]).toBe(`> Ý gốc: ${"x".repeat(200)}…`);
    expect(block.endsWith("## Intent\nDo it")).toBe(true);
  });
});
