import { describe, expect, it } from "vitest";
import { mindMapLayout, type MindMapBox, type MindMapBranch } from "./mind-map-layout";

const BRANCHES: MindMapBranch[] = [
  { id: "design", label: "Design", leaves: ["Brief", "Draft"] },
  { id: "build", label: "Build", leaves: ["API", "UI", "Auth"] },
  { id: "test", label: "Test", hot: true, leaves: ["E2E", "QA"] },
  { id: "ship", label: "Ship", leaves: ["Notes", "Live"] },
];
const ALL = new Set(BRANCHES.map((b) => b.id));
const SIZES = [
  [360, 230],
  [640, 320],
] as const;

const overlap = (a: MindMapBox, b: MindMapBox) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: MindMapBox, w: number, h: number) => a.x >= 0 && a.y >= 0 && a.x + a.w <= w && a.y + a.h <= h;

describe("mindMapLayout radial", () => {
  it.each(SIZES)("keeps the 4 boxes apart, off the root and inside %ix%i", (w, h) => {
    const L = mindMapLayout("radial", w, h, BRANCHES, ALL);
    const boxes = Object.values(L.boxes);
    expect(boxes).toHaveLength(4);
    for (const [i, a] of boxes.entries()) {
      expect(inside(a, w, h)).toBe(true);
      expect(overlap(a, L.root)).toBe(false);
      for (const b of boxes.slice(i + 1)) expect(overlap(a, b)).toBe(false);
    }
  });

  it("puts every open leaf inside its branch box, below the label", () => {
    const L = mindMapLayout("radial", 360, 230, BRANCHES, ALL);
    for (const b of BRANCHES) {
      const box = L.boxes[b.id];
      b.leaves.forEach((_, j) => {
        const leaf = L.leaves[`${b.id}:${j}`];
        expect(leaf.hidden).toBe(false);
        expect(leaf.x >= box.x && leaf.x + leaf.w <= box.x + box.w).toBe(true);
        expect(leaf.y >= L.branches[b.id].y + L.branches[b.id].h && leaf.y + leaf.h <= box.y + box.h).toBe(true);
      });
    }
  });

  it("collapsing a branch hides its leaves and shrinks only its box", () => {
    const open = new Set(ALL);
    const before = mindMapLayout("radial", 360, 230, BRANCHES, open);
    open.delete("build");
    const after = mindMapLayout("radial", 360, 230, BRANCHES, open);
    expect(after.leaves["build:0"].hidden).toBe(true);
    expect(after.boxes.build.h).toBeLessThan(before.boxes.build.h);
    expect(after.boxes.design).toEqual(before.boxes.design);
  });

  it("one edge per branch from the root, hot only on the waiting branch", () => {
    const L = mindMapLayout("radial", 640, 320, BRANCHES, ALL);
    const visible = L.edges.filter((e) => !e.hidden);
    expect(visible.map((e) => e.id).sort()).toEqual(["build", "design", "ship", "test"]);
    expect(visible.filter((e) => e.hot).map((e) => e.id)).toEqual(["test"]);
    for (const e of visible) expect(e.d).toMatch(/^M[\d.]+ [\d.]+ C /);
  });
});

describe("mindMapLayout ltr", () => {
  it.each(SIZES)("stacks branches top to bottom with no overlap at %ix%i", (w, h) => {
    const L = mindMapLayout("ltr", w, h, BRANCHES, ALL);
    const ys = BRANCHES.map((b) => L.branches[b.id]);
    for (let i = 1; i < ys.length; i++) expect(ys[i].y).toBeGreaterThanOrEqual(ys[i - 1].y + ys[i - 1].h);
    const leaves = Object.values(L.leaves).filter((l) => !l.hidden);
    expect(leaves).toHaveLength(9);
    for (const [i, a] of leaves.entries()) {
      expect(inside(a, w, h)).toBe(true);
      for (const b of leaves.slice(i + 1)) expect(overlap(a, b)).toBe(false);
    }
    expect(L.root.x + L.root.w).toBeLessThan(ys[0].x);
  });

  it("leaves sit right of their branch and centre on it", () => {
    const L = mindMapLayout("ltr", 640, 320, BRANCHES, ALL);
    for (const b of BRANCHES) {
      const br = L.branches[b.id];
      const ys = b.leaves.map((_, j) => L.leaves[`${b.id}:${j}`].y + L.leaves[`${b.id}:${j}`].h / 2);
      for (const j of b.leaves.keys()) expect(L.leaves[`${b.id}:${j}`].x).toBeGreaterThan(br.x + br.w);
      expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(br.y + br.h / 2, 5);
    }
  });

  it("collapsing a branch frees its slots so the others move", () => {
    const open = new Set(ALL);
    const before = mindMapLayout("ltr", 360, 230, BRANCHES, open);
    open.delete("build");
    const after = mindMapLayout("ltr", 360, 230, BRANCHES, open);
    expect(BRANCHES[1].leaves.every((_, j) => after.leaves[`build:${j}`].hidden)).toBe(true);
    expect(after.edges.filter((e) => e.id.startsWith("build:")).every((e) => e.hidden)).toBe(true);
    expect(after.branches.design.y).not.toBe(before.branches.design.y);
  });

  it("hot leaf edges only for the waiting branch while it is open", () => {
    const L = mindMapLayout("ltr", 640, 320, BRANCHES, ALL);
    expect(L.edges.filter((e) => e.hot).map((e) => e.id).sort()).toEqual(["test", "test:0", "test:1"]);
  });
});

it("draws at most 4 branches", () => {
  const five = [...BRANCHES, { id: "extra", label: "Extra", leaves: ["x"] }];
  for (const mode of ["radial", "ltr"] as const) {
    const L = mindMapLayout(mode, 640, 320, five, new Set(five.map((b) => b.id)));
    expect(Object.keys(L.branches)).toHaveLength(4);
  }
});

it("collapsed leaves fold back onto their branch (radial: inside the box, ltr: no hot edge)", () => {
  const open = new Set(ALL);
  open.delete("test");
  const r = mindMapLayout("radial", 360, 230, BRANCHES, open);
  const box = r.boxes.test;
  for (const j of [0, 1]) {
    const leaf = r.leaves[`test:${j}`];
    expect(leaf.y >= box.y && leaf.y + leaf.h <= box.y + box.h).toBe(true);
  }
  const l = mindMapLayout("ltr", 360, 230, BRANCHES, open);
  expect(l.edges.filter((e) => e.hot).map((e) => e.id)).toEqual(["test"]);
});
