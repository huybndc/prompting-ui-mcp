import { describe, expect, it } from "vitest";
import { getTemplate } from "@/data/templates";
import { EMPTY_LOCK, lockByHand, parseLock, swapBrief, unlockSpecimen } from "./specimen-lock";

const linear = getTemplate("linear")!.specimens;
const braun = getTemplate("braun-silver")!.specimens;

describe("swapBrief", () => {
  it("replaces the previous template's specimens instead of piling them up", () => {
    const next = swapBrief(swapBrief(EMPTY_LOCK, linear), braun);
    expect(next.ids).toEqual(braun);
    expect(next.fromBrief).toEqual(braun);
  });

  it("keeps what was locked by hand, including an id the template also has", () => {
    const hand = lockByHand(lockByHand(EMPTY_LOCK, "modal-dialog"), linear[0]);
    const next = swapBrief(swapBrief(hand, linear), braun);
    expect(next.ids.slice(0, 2)).toEqual(["modal-dialog", linear[0]]);
    expect(new Set(next.ids)).toEqual(new Set(["modal-dialog", linear[0], ...braun]));
    expect(next.ids).toHaveLength(new Set(next.ids).size);
  });

  it("lets a hand lock claim a specimen the template attached", () => {
    const claimed = lockByHand(swapBrief(EMPTY_LOCK, linear), linear[0]);
    expect(swapBrief(claimed, []).ids).toEqual([linear[0]]);
  });

  it("forgets an unlocked specimen", () => {
    const next = unlockSpecimen(swapBrief(EMPTY_LOCK, linear), linear[0]);
    expect(next.ids).not.toContain(linear[0]);
    expect(next.fromBrief).not.toContain(linear[0]);
  });
});

describe("parseLock", () => {
  it("reads both lists and drops brief ids that are no longer locked", () => {
    expect(parseLock('["a","b",3]', '["b","c"]')).toEqual({ ids: ["a", "b"], fromBrief: ["b"] });
  });

  it("treats missing or broken storage as hand locks only", () => {
    expect(parseLock('["a"]', null)).toEqual({ ids: ["a"], fromBrief: [] });
    expect(parseLock("{oops", "{oops")).toEqual(EMPTY_LOCK);
  });
});
