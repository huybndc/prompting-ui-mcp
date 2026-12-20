import { describe, expect, it } from "vitest";
import { MAX_COLUMNS, summarizeLane, waitingLabel, type BoardColumn, type BoardGroup } from "./grouped-board";

const col = (id: string, ...statuses: ("running" | "done" | "waiting" | "plan")[]): BoardColumn => ({
  id,
  title: id,
  cards: statuses.map((status, i) => ({ id: `${id}${i}`, title: "t", status })),
});

describe("summarizeLane", () => {
  it("counts cards and waiting cards across columns", () => {
    const g: BoardGroup = { id: "g", title: "G", columns: [col("a", "running", "done"), col("b", "waiting", "waiting")] };
    const s = summarizeLane(g);
    expect(s.count).toBe(4);
    expect(s.waiting).toBe(2);
    expect(s.columns.map((c) => c.waiting)).toEqual([false, true]);
  });

  it("caps columns at 4 but still counts hidden cards", () => {
    const g: BoardGroup = { id: "g", title: "G", columns: ["a", "b", "c", "d", "e"].map((id) => col(id, "waiting")) };
    const s = summarizeLane(g);
    expect(s.columns).toHaveLength(MAX_COLUMNS);
    expect(s.hiddenColumns).toBe(1);
    expect(s.count).toBe(5);
    expect(s.waiting).toBe(5);
  });

  it("handles an empty lane", () => {
    const s = summarizeLane({ id: "g", title: "G", columns: [] });
    expect(s).toMatchObject({ count: 0, waiting: 0, hiddenColumns: 0, columns: [] });
  });
});

describe("waitingLabel", () => {
  it("returns Vietnamese label only when something waits", () => {
    expect(waitingLabel(0)).toBeNull();
    expect(waitingLabel(2)).toBe("2 câu chờ bạn");
  });
});
