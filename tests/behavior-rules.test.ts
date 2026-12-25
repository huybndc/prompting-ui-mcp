import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("only the samples that passed the behaviour trial carry rules", () => {
  const { specimens } = JSON.parse(readFileSync("mcp/catalog.json", "utf8")) as { specimens: { id: string; behavior?: string[] }[] };
  const withRules = specimens.filter((s) => s.behavior);
  expect(withRules.map((s) => s.id).sort()).toEqual(["accordion", "autosave-indicator", "bottom-sheet", "file-dropzone", "inline-edit", "mind-map", "offline-banner", "pull-to-refresh", "range-slider-tooltip",
    "reorder-list", "segmented-control", "status-pulse", "step-wizard", "swipe-card-stack", "swipe-to-delete", "tree-view", "typewriter-stream"]);
  for (const s of withRules) expect(s.behavior!.every((r) => r?.length > 20), s.id).toBe(true);
});
