import { describe, expect, it } from "vitest";
import {
  buildStepReport,
  checkCaptureUrl,
  cleanApp,
  cleanName,
  cleanReview,
  DEFAULT_STATE,
  findSimilarNames,
  isPng,
  htmlFileName,
  liveCandidates,
  liveSrc,
  pickLive,
  rebaseUrl,
  nextAfterRemove,
  outline,
  parseBatchStates,
  parseScale,
  parseSteps,
  pngSize,
  resolveShownScreen,
  selectScreensToDelete,
  siblingFor,
  stateOf,
  summarizeApps,
  STEP_HELP,
  summarizeStepAction,
  suggestTargets,
  type Screen,
} from "./studio";

describe("suggestTargets (step target not found)", () => {
  const onScreen = ["Đăng nhập", "Thêm mã Gemini", "Huỷ", "Cài đặt", "Trợ giúp", "Thêm mã Gemini"];
  it("puts the closest visible control first, from a role selector", () => {
    expect(suggestTargets('role=button[name="Thêm mã"] >> visible=true', onScreen)[0]).toBe("Thêm mã Gemini");
  });
  it("reads labels out of has-text, data attributes and ids, without diacritics", () => {
    expect(suggestTargets('aside button:has-text("cai dat")', onScreen)[0]).toBe("Cài đặt");
    expect(suggestTargets("[data-tro-giup]", onScreen)[0]).toBe("Trợ giúp");
  });
  it("lists what is on screen (deduped, capped) when nothing is close", () => {
    const out = suggestTargets("#zzz", onScreen, 3);
    expect(out).toEqual(["Đăng nhập", "Thêm mã Gemini", "Huỷ"]);
  });
  it("an exact label beats a longer one that contains it", () => {
    expect(suggestTargets("Huỷ", ["Huỷ bỏ thay đổi", "Huỷ"])[0]).toBe("Huỷ");
  });
  it("reads the name out of a data- attribute selector", () => {
    expect(suggestTargets("[data-cancel]", ["Data cancel log", "Cancel"])[0]).toBe("Cancel");
  });
  it("never lists the same label twice", () => {
    expect(suggestTargets("#zzz", onScreen)).toEqual(["Đăng nhập", "Thêm mã Gemini", "Huỷ", "Cài đặt", "Trợ giúp"]);
  });
  it("does not match a short label inside another word ('UI' in 'Gửi')", () => {
    expect(suggestTargets('role=button[name="Gửi Desk"]', ["UI", "Gửi sang Desk", "Tạo prompt"])[0]).toBe("Gửi sang Desk");
    expect(suggestTargets('role=button[name="Gửi Desk"]', ["UI", "Tạo prompt"])).toEqual(["UI", "Tạo prompt"]);
  });
  it("drops empty and very long labels", () => {
    expect(suggestTargets("x", ["", "   ", "a".repeat(80), "OK"])).toEqual(["OK"]);
  });
});

const png = (w: number, h: number) => {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const dv = new DataView(b.buffer);
  dv.setUint32(16, w);
  dv.setUint32(20, h);
  return b;
};

const scr = (p: Partial<Screen>): Screen => ({
  id: "x", app: "Desk", name: "Home", device: "iphone", width: 402, height: 874, source: "agent", createdAt: "2026-11-26T09:00:00.000Z", ...p,
});

describe("checkCaptureUrl", () => {
  it("accepts loopback pages", () => {
    expect(checkCaptureUrl("http://localhost:34999/")?.port).toBe("34999");
    expect(checkCaptureUrl("http://127.0.0.1:3000/specimens")).not.toBeNull();
  });
  it("rejects other hosts, schemes and credentials", () => {
    expect(checkCaptureUrl("http://169.254.169.254/latest")).toBeNull();
    expect(checkCaptureUrl("https://example.com")).toBeNull();
    expect(checkCaptureUrl("file:///etc/passwd")).toBeNull();
    expect(checkCaptureUrl("http://user:pw@localhost/")).toBeNull();
    expect(checkCaptureUrl("not a url")).toBeNull();
  });
  it("allows hosts listed in config", () => {
    expect(checkCaptureUrl("http://dev.example.com:3000/", ["dev.example.com"])).not.toBeNull();
  });
});

describe("liveSrc", () => {
  it("turns Prompting pages into same-origin paths", () => {
    expect(liveSrc("http://localhost:3000/specimens?q=1", false)).toEqual({ src: "/specimens?q=1", remoteOnly: false });
    expect(liveSrc("/voice", false)).toEqual({ src: "/voice", remoteOnly: false });
  });
  it("flags other local apps when viewed from another device", () => {
    expect(liveSrc("http://localhost:34999/", false)).toEqual({ src: "http://localhost:34999/", remoteOnly: true });
    expect(liveSrc("http://localhost:34999/", true)?.remoteOnly).toBe(false);
    expect(liveSrc("https://example.com", true)).toBeNull();
  });
});

describe("live URL choice", () => {
  const saved = "http://localhost:5391/laptop-00-m%E1%BB%9F.html#s=2&theme=dark";
  it("prefers the file on disk even when every port is down", () => {
    const c = liveCandidates(saved, { fileSrc: "/api/studio/live/f/x/a.html#s=2", root: "http://localhost:5173" });
    expect(pickLive(c, () => false)).toEqual({ kind: "ok", src: "/api/studio/live/f/x/a.html#s=2", via: "file" });
  });
  it("uses the saved URL while its port answers", () => {
    const c = liveCandidates("http://localhost:5180/?demo=1", { root: "http://localhost:6856" });
    expect(pickLive(c, (o) => o === "http://localhost:5180")).toEqual({ kind: "ok", src: "http://localhost:5180/?demo=1", via: "saved" });
  });
  it("falls back to the root address with the same path, query and hash", () => {
    const c = liveCandidates("http://127.0.0.1:5180/session/demo?demo=running#x", { root: "http://localhost:6856/ignored" });
    expect(pickLive(c, (o) => o === "http://localhost:6856")).toEqual({
      kind: "ok",
      src: "http://localhost:6856/session/demo?demo=running#x",
      via: "root",
    });
  });
  it("reports the root port when nothing answers, else the saved port", () => {
    expect(pickLive(liveCandidates("http://localhost:5180/", { root: "http://localhost:6856" }), () => false)).toEqual({ kind: "dead", port: "6856" });
    expect(pickLive(liveCandidates(saved), () => false)).toEqual({ kind: "dead", port: "5391" });
    expect(pickLive(liveCandidates("http://localhost:5391/", { root: "http://localhost:5391" }), () => false)).toEqual({ kind: "dead", port: "5391" });
    expect(liveCandidates("http://localhost:5391/", { root: "http://localhost:5391" })).toHaveLength(1);
  });
  it("rejects non-local URLs and roots", () => {
    expect(pickLive(liveCandidates("https://example.com/a.html"), () => true)).toBeNull();
    expect(liveCandidates("http://localhost:1/", { root: "https://evil.example" })).toHaveLength(1);
    expect(rebaseUrl("http://localhost:1/a?b#c", "file:///etc")).toBeNull();
  });
  it("names only .html pages", () => {
    expect(htmlFileName(saved)).toBe("laptop-00-mở.html");
    expect(htmlFileName("http://localhost:8799/mockup.html#look")).toBe("mockup.html");
    expect(htmlFileName("http://localhost:6856/")).toBeNull();
    expect(htmlFileName("http://localhost:6856/a%2Fb.html")).toBeNull();
  });
});

describe("parseSteps", () => {
  it("accepts a login flow", () => {
    const steps = [{ click: "Đăng nhập" }, { fill: "input[type=email]", value: "khach@example.com" }, { press: "Enter" }, { wait: 500 }, { goto: "/settings" }, { expect: "Cài đặt" }];
    expect(parseSteps(steps)).toEqual(steps);
    expect(parseSteps(undefined)).toEqual([]);
  });
  it("keeps optional only when it is true", () => {
    expect(parseSteps([{ click: "#menu", optional: true }, { click: "#gear", optional: "yes" }])).toEqual([{ click: "#menu", optional: true }, { click: "#gear" }]);
  });
  it("accepts network mocks and rejects bad status or delay", () => {
    expect(parseSteps([{ mock: "googleapis.com", status: 403, body: "{}" }, { mock: "googleapis.com", abort: true, delay: 300 }])).toEqual([
      { mock: "googleapis.com", status: 403, body: "{}" },
      { mock: "googleapis.com", status: 200, delay: 300, abort: true },
    ]);
    expect(parseSteps([{ mock: "x", status: 42 }])).toBe(`Bước 1 không hợp lệ. ${STEP_HELP}`);
    expect(parseSteps([{ mock: "x", delay: 60_000 }])).toBe(`Bước 1 không hợp lệ. ${STEP_HELP}`);
  });
  it("rejects off-site goto, unknown actions and long waits", () => {
    expect(parseSteps([{ goto: "https://evil.test/" }])).toBe(`Bước 1 không hợp lệ. ${STEP_HELP}`);
    expect(parseSteps([{ goto: "//evil.test/" }])).toBe(`Bước 1 không hợp lệ. ${STEP_HELP}`);
    expect(parseSteps([{ wait: 5 }, { eval: "alert(1)" }])).toBe(`Bước 2 không hợp lệ. ${STEP_HELP}`);
    expect(parseSteps([{ wait: 60_000 }])).toBe(`Bước 1 không hợp lệ. ${STEP_HELP}`);
  });
});

describe("names", () => {
  it("keeps Vietnamese app names and rejects path tricks", () => {
    expect(cleanApp("  Xưởng   UI ")).toBe("Xưởng UI");
    expect(cleanApp("../etc")).toBeNull();
    expect(cleanApp("a/b")).toBeNull();
    expect(cleanApp("")).toBeNull();
  });
  it("strips control characters from screen names", () => {
    expect(cleanName("Trang\nchủ")).toBe("Trang chủ");
    expect(cleanName("x".repeat(81))).toBeNull();
  });
});

describe("png", () => {
  it("reads size and rejects non-png", () => {
    expect(pngSize(png(804, 1748))).toEqual({ width: 804, height: 1748 });
    expect(isPng(new TextEncoder().encode("<svg></svg> padding"))).toBe(false);
  });
});

describe("gallery helpers", () => {
  const list = [
    scr({ id: "a", device: "iphone", createdAt: "2026-11-26T09:00:00.000Z" }),
    scr({ id: "b", device: "ipad", createdAt: "2026-11-26T09:01:00.000Z" }),
    scr({ id: "c", device: "iphone", createdAt: "2026-11-26T10:00:00.000Z" }),
    scr({ id: "d", app: "Notes", createdAt: "2026-11-25T10:00:00.000Z" }),
  ];
  it("summarizes apps newest first", () => {
    expect(summarizeApps(list)).toEqual([
      { app: "Desk", count: 3, latest: "2026-11-26T10:00:00.000Z" },
      { app: "Notes", count: 1, latest: "2026-11-25T10:00:00.000Z" },
    ]);
  });
  it("finds the newest capture of the same screen on another device", () => {
    expect(siblingFor(list, list[1], "iphone")?.id).toBe("c");
    expect(siblingFor(list, list[0], "desktop")).toBeUndefined();
  });
  it("keeps states apart when finding siblings", () => {
    const err = scr({ id: "e", device: "iphone", state: "Lỗi nhập", createdAt: "2026-11-26T11:00:00.000Z" });
    expect(siblingFor([...list, err], list[1], "iphone")?.id).toBe("c");
    expect(stateOf(err)).toBe("Lỗi nhập");
    expect(stateOf(list[0])).toBe(DEFAULT_STATE);
  });
  it("groups screens into pages with the default state first", () => {
    const rows = outline([
      ...list.slice(0, 3),
      scr({ id: "e", state: "Lỗi nhập", createdAt: "2026-11-26T08:00:00.000Z" }),
      scr({ id: "f", name: "Cài đặt", createdAt: "2026-11-26T12:00:00.000Z" }),
    ]);
    expect(rows.map((p) => p.name)).toEqual(["Cài đặt", "Home"]);
    const home = rows[1];
    expect(home.states.map((s) => s.state)).toEqual([DEFAULT_STATE, "Lỗi nhập"]);
    expect(home.states[0].latest.id).toBe("c");
    expect([...home.states[0].devices].sort()).toEqual(["ipad", "iphone"]);
  });
});

describe("selectScreensToDelete", () => {
  const list = [
    scr({ id: "1", app: "Desk", name: "Đăng nhập", state: undefined, device: "iphone" }),
    scr({ id: "2", app: "Desk", name: "Đăng nhập", state: "Bị khóa", device: "ipad" }),
    scr({ id: "3", app: "Desk", name: "Phiên", state: "Cần duyệt", device: "desktop" }),
    scr({ id: "4", app: "Notes", name: "Nhập mã Gemini", state: "Đã lưu", device: "iphone" }),
  ];

  it("matches by explicit id or ids", () => {
    expect(selectScreensToDelete(list, { id: "2" })).toEqual([list[1]]);
    expect(selectScreensToDelete(list, { ids: ["1", "4"] })).toEqual([list[0], list[3]]);
  });

  it("matches by app + normalized state/name/device", () => {
    expect(selectScreensToDelete(list, { app: "Desk", name: "Đăng nhập", state: "Bị khoá" })).toEqual([list[1]]);
    expect(selectScreensToDelete(list, { app: "Desk", name: "Đăng nhập", state: DEFAULT_STATE })).toEqual([list[0]]);
    expect(selectScreensToDelete(list, { app: "Desk", device: "desktop" })).toEqual([list[2]]);
  });

  it("rejects empty or overly broad app-only filters", () => {
    expect(typeof selectScreensToDelete(list, {})).toBe("string");
    expect(typeof selectScreensToDelete(list, { app: "Desk" })).toBe("string");
  });
});

describe("step report helpers", () => {
  it("summarizes step actions and aggregates ran/skipped/mocked counts", () => {
    expect(summarizeStepAction({ click: "#sideOpen", optional: true })).toEqual({
      action: "click",
      target: "#sideOpen",
      optional: true,
    });
    expect(summarizeStepAction({ mock: "googleapis.com", status: 200, delay: 10_000 })).toEqual({
      action: "mock",
      target: "googleapis.com (status 200, delay 10000ms)",
    });
    expect(summarizeStepAction({ mock: "googleapis.com", status: 200, abort: true })).toEqual({
      action: "mock",
      target: "googleapis.com (abort)",
    });

    const report = buildStepReport("ipad", [
      { index: 1, action: "mock", target: "googleapis.com (status 200)", status: "mocked" },
      { index: 2, action: "click", target: "#sideOpen", optional: true, status: "skipped", reason: "không hiện ở cỡ màn này" },
      { index: 3, action: "click", target: "#gear", status: "ran" },
      { index: 4, action: "expect", target: "Quản lý", status: "ran" },
    ]);
    expect(report).toMatchObject({ device: "ipad", ran: 2, skipped: 1, mocked: 1 });
    expect(report.steps).toHaveLength(4);
  });
});

describe("review, scale, batch states and similar-name warnings", () => {
  it("parses review from string or object with clamped score", () => {
    expect(cleanReview("Gọn, không gradient", "Antigravity")).toMatchObject({
      comment: "Gọn, không gradient",
      by: "Antigravity",
    });
    expect(cleanReview({ score: 2, comment: "Lưới hơi đều" }, "agent")).toMatchObject({
      score: 2,
      comment: "Lưới hơi đều",
      by: "agent",
    });
    expect(cleanReview({ score: 9, comment: "ok" })?.score).toBeUndefined();
    expect(cleanReview("")).toBeUndefined();
  });

  it("validates scale between 0.1 and 1", () => {
    expect(parseScale("0.5")).toBe(0.5);
    expect(parseScale(1)).toBe(1);
    expect(parseScale("0.05")).toBeNull();
    expect(parseScale("1.5")).toBeNull();
    expect(parseScale(null)).toBeNull();
  });

  it("parses batch states and rejects invalid items", () => {
    const parsed = parseBatchStates([
      { state: DEFAULT_STATE, url: "http://localhost:5180/" },
      { state: "Cần duyệt", url: "http://localhost:5180/?demo=approve", review: "Tốt" },
    ]);
    expect(Array.isArray(parsed)).toBe(true);
    if (Array.isArray(parsed)) {
      expect(parsed[0].state).toBeUndefined();
      expect(parsed[1].state).toBe("Cần duyệt");
      expect(parsed[1].review?.comment).toBe("Tốt");
    }
    expect(typeof parseBatchStates([])).toBe("string");
  });

  it("warns on near-duplicate page or state names in the same app", () => {
    const existing = [
      scr({ id: "1", app: "Desk", name: "Đăng nhập", state: "Sai mật khẩu" }),
    ];
    expect(findSimilarNames(existing, "Desk", "Đăng nhập", "Sai mật khẩu")).toEqual([]);
    const warns = findSimilarNames(existing, "Desk", "dang nhap", "Sai mat khau");
    expect(warns).toHaveLength(2);
    expect(warns[0]).toContain("Đăng nhập");
    expect(warns[1]).toContain("Sai mật khẩu");
  });
});

describe("soft-delete selection helpers", () => {
  const deskNew = scr({ id: "desk-2", device: "desktop", createdAt: "2026-11-26T10:00:00.000Z" });
  const deskOld = scr({ id: "desk-1", device: "desktop", createdAt: "2026-11-26T09:00:00.000Z" });
  const iphone = scr({ id: "mob-1", device: "iphone", createdAt: "2026-11-26T10:00:00.000Z" });
  const otherDesk = scr({ id: "other-1", name: "Cài đặt", device: "desktop", createdAt: "2026-11-26T08:00:00.000Z" });

  it("never resurfaces a pending-deleted screen via siblingFor", () => {
    const visible = [iphone, otherDesk];
    const next = nextAfterRemove(visible, deskNew);
    expect(next?.id).toBe("mob-1");
    expect(resolveShownScreen(visible, next, "desktop")).toBeUndefined();
    expect(resolveShownScreen(visible, deskNew, "desktop")).toBeUndefined();
  });

  it("falls back to an older version on the same device first", () => {
    const visible = [deskOld, iphone, otherDesk];
    const next = nextAfterRemove(visible, deskNew);
    expect(next?.id).toBe("desk-1");
    expect(resolveShownScreen(visible, next, "desktop")?.id).toBe("desk-1");
  });

  it("prefers another screen on the same device when no sibling remains", () => {
    const otherIphone = scr({ id: "other-mob", name: "Luồng", device: "iphone", createdAt: "2026-11-26T11:00:00.000Z" });
    const visible = [otherIphone, otherDesk];
    expect(nextAfterRemove(visible, deskNew)?.id).toBe("other-1");
  });
});
