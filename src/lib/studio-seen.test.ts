import { describe, expect, it } from "vitest";
import { authorOf, timeAgoFull, type Screen } from "./studio";
import {
  countNewStatesByApp,
  initSeenStoreOnFirstRun,
  isScreenNew,
  isStateNew,
  markAppAllSeen,
  markStateSeen,
  parseSeenStore,
  restoreAppSeen,
  serializeSeenStore,
} from "./studio-seen";

const scr = (p: Partial<Screen>): Screen => ({
  id: "id-1",
  app: "Prompting",
  name: "Forge",
  device: "desktop",
  width: 1280,
  height: 720,
  source: "agent",
  by: "Antigravity",
  createdAt: "2026-11-27T01:00:00.000Z",
  ...p,
});

describe("studio-seen first run and counting", () => {
  const screens = [
    scr({ id: "1", app: "Prompting", name: "Forge", state: "Mặc định", device: "desktop", createdAt: "2026-11-27T01:00:00.000Z" }),
    scr({ id: "2", app: "Prompting", name: "Forge", state: "Mặc định", device: "iphone", createdAt: "2026-11-27T01:00:05.000Z" }),
    scr({ id: "3", app: "Desk", name: "Phiên", state: "Cần duyệt", device: "iphone", createdAt: "2026-11-27T00:50:00.000Z" }),
  ];

  it("marks nothing as new on first run", () => {
    const store = initSeenStoreOnFirstRun(screens, "2026-11-27T01:05:00.000Z");
    expect(countNewStatesByApp(store, screens)).toEqual({});
    expect(isScreenNew(store, screens[0])).toBe(false);
    expect(isStateNew(store, "Prompting", "Forge", "Mặc định", screens[1].createdAt)).toBe(false);
  });

  it("counts states (not individual device screenshots) when new captures arrive", () => {
    const store = initSeenStoreOnFirstRun(screens, "2026-11-27T01:05:00.000Z");
    const updated = [
      ...screens,
      // 3 devices for the same state should count as 1 new state
      scr({ id: "4", app: "Prompting", name: "Forge", state: "Xác nhận", device: "desktop", createdAt: "2026-11-27T01:10:00.000Z" }),
      scr({ id: "5", app: "Prompting", name: "Forge", state: "Xác nhận", device: "ipad", createdAt: "2026-11-27T01:10:01.000Z" }),
      scr({ id: "6", app: "Prompting", name: "Forge", state: "Xác nhận", device: "iphone", createdAt: "2026-11-27T01:10:02.000Z" }),
      // A brand-new app captured after first run also counts as new
      scr({ id: "7", app: "Notes", name: "Trang chủ", device: "iphone", createdAt: "2026-11-27T01:12:00.000Z" }),
    ];
    expect(countNewStatesByApp(store, updated)).toEqual({ Prompting: 1, Notes: 1 });
    expect(isScreenNew(store, updated[3])).toBe(true);
    expect(isScreenNew(store, updated[0])).toBe(false);
  });

  it("clears a whole state across all devices on open, and re-flags if a newer version arrives later", () => {
    const base = initSeenStoreOnFirstRun(screens, "2026-11-27T01:05:00.000Z");
    const v1Desk = scr({ id: "4", app: "Prompting", name: "Forge", state: "Xác nhận", device: "desktop", createdAt: "2026-11-27T01:10:00.000Z" });
    const v1Mob = scr({ id: "5", app: "Prompting", name: "Forge", state: "Xác nhận", device: "iphone", createdAt: "2026-11-27T01:10:02.000Z" });
    const list1 = [...screens, v1Desk, v1Mob];

    const afterOpen = markStateSeen(base, "Prompting", "Forge", "Xác nhận", v1Mob.createdAt, "2026-11-27T01:11:00.000Z");
    expect(countNewStatesByApp(afterOpen, list1)).toEqual({});
    expect(isScreenNew(afterOpen, v1Desk)).toBe(false);
    expect(isScreenNew(afterOpen, v1Mob)).toBe(false);

    const v2Desk = scr({ id: "6", app: "Prompting", name: "Forge", state: "Xác nhận", device: "desktop", createdAt: "2026-11-27T01:20:00.000Z" });
    expect(isScreenNew(afterOpen, v2Desk)).toBe(true);
    expect(countNewStatesByApp(afterOpen, [...list1, v2Desk])).toEqual({ Prompting: 1 });
  });

  it("marks only the active app as all-seen and restores cleanly on Undo", () => {
    const base = initSeenStoreOnFirstRun([], "2026-11-27T00:00:00.000Z");
    const list = [
      scr({ id: "1", app: "Prompting", name: "Forge", createdAt: "2026-11-27T01:00:00.000Z" }),
      scr({ id: "2", app: "Prompting", name: "Specimens", createdAt: "2026-11-27T01:05:00.000Z" }),
      scr({ id: "3", app: "Desk", name: "Phiên", createdAt: "2026-11-27T01:02:00.000Z" }),
    ];
    expect(countNewStatesByApp(base, list)).toEqual({ Prompting: 2, Desk: 1 });

    const { next, previous } = markAppAllSeen(
      base,
      "Prompting",
      list.filter((s) => s.app === "Prompting"),
      "2026-11-27T01:06:00.000Z",
    );
    expect(countNewStatesByApp(next, list)).toEqual({ Desk: 1 });

    const undone = restoreAppSeen(next, "Prompting", previous);
    expect(countNewStatesByApp(undone, list)).toEqual({ Prompting: 2, Desk: 1 });
  });

  it("survives serialization and malformed JSON", () => {
    const store = initSeenStoreOnFirstRun(screens, "2026-11-27T01:05:00.000Z");
    expect(parseSeenStore(serializeSeenStore(store))).toEqual(store);
    expect(parseSeenStore(null)).toBeNull();
    expect(parseSeenStore("{bad")).toBeNull();
    expect(parseSeenStore("{}")).toBeNull();
  });
});

describe("authorOf and timeAgoFull", () => {
  it("formats author with sensible fallback", () => {
    expect(authorOf({ by: "Claude", source: "agent" })).toBe("Claude");
    expect(authorOf({ by: "  ", source: "agent" })).toBe("Agent");
    expect(authorOf({ source: "user" })).toBe("User");
  });

  it("formats relative Vietnamese time with 'trước'", () => {
    const now = Date.parse("2026-11-27T10:00:00.000Z");
    expect(timeAgoFull("2026-11-27T09:59:40.000Z", now)).toBe("vừa xong");
    expect(timeAgoFull("2026-11-27T09:55:00.000Z", now)).toBe("5 phút trước");
    expect(timeAgoFull("2026-11-27T07:00:00.000Z", now)).toBe("3 giờ trước");
    expect(timeAgoFull("2026-11-25T10:00:00.000Z", now)).toBe("2 ngày trước");
  });
});
