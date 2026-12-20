import { describe, expect, it, vi } from "vitest";
import { createClickGuard, sendAndOpen, type DeskSendDeps, type DeskSendPayload } from "./desk-send";

const payload: DeskSendPayload = { requestId: "req-00000001", markdown: "prompt", input: "ý", angle: "direct", projectPath: "/p/VoiceApp" };

function setup(body: unknown, { tabBlocked = false } = {}) {
  const log: string[] = [];
  const tab = { go: vi.fn((url: string) => void log.push(`go ${url}`)), close: vi.fn(() => void log.push("close")) };
  const deps: DeskSendDeps = {
    copy: async () => void log.push("copy"),
    openTab: () => {
      log.push("tab");
      return tabBlocked ? null : tab;
    },
    fetch: async () => {
      log.push("fetch");
      if (body instanceof Error) throw body;
      return new Response(JSON.stringify(body));
    },
  };
  return { deps, tab, log };
}

describe("sendAndOpen", () => {
  it("copies and opens the tab before the request, then points the tab at the session", async () => {
    const { deps, log } = setup({ ok: true, saved: true, sessionId: "s1", url: "http://b/session/s1" });
    const outcome = await sendAndOpen(payload, deps);

    expect(outcome).toEqual({ kind: "opened", sessionId: "s1", url: "http://b/session/s1", popupBlocked: false });
    expect(log).toEqual(["copy", "tab", "fetch", "go http://b/session/s1"]);
  });

  it("reports a blocked popup so the link can be shown", async () => {
    const { deps } = setup({ ok: true, saved: true, sessionId: "s1", url: "http://b/session/s1" }, { tabBlocked: true });
    expect(await sendAndOpen(payload, deps)).toMatchObject({ kind: "opened", popupBlocked: true });
  });

  it("closes the tab and keeps the copy when Desk refuses", async () => {
    const { deps, tab } = setup({ ok: false, saved: true, code: "quota_blocked", error: "hết hạn mức" });
    expect(await sendAndOpen(payload, deps)).toEqual({ kind: "not-opened", saved: true, uncertain: false, copied: true, error: "hết hạn mức" });
    expect(tab.close).toHaveBeenCalledOnce();
  });

  it("treats a lost connection as unknown", async () => {
    const { deps, tab } = setup(new TypeError("offline"));
    expect(await sendAndOpen(payload, deps)).toMatchObject({ kind: "not-opened", saved: false, uncertain: true });
    expect(tab.close).toHaveBeenCalledOnce();
  });

  it("says so when the clipboard is blocked", async () => {
    const { deps } = setup({ error: "cross-origin write blocked" });
    deps.copy = () => Promise.reject(new Error("blocked"));
    expect(await sendAndOpen(payload, deps)).toMatchObject({ saved: false, copied: false, error: "cross-origin write blocked" });
  });
});

describe("createClickGuard", () => {
  it("runs the first click at once and drops repeats while busy or within the window", async () => {
    let time = 1000;
    const guard = createClickGuard(300, () => time);
    let release = () => {};
    const action = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));

    const first = guard(action);
    expect(action).toHaveBeenCalledTimes(1);
    time += 1000;
    await guard(action);
    expect(action).toHaveBeenCalledTimes(1);

    release();
    await first;
    await guard(async () => {});
    time += 100;
    await guard(action);
    expect(action).toHaveBeenCalledTimes(1);

    time += 300;
    void guard(action);
    expect(action).toHaveBeenCalledTimes(2);
  });
});
