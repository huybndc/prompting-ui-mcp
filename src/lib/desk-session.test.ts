import { mkdtemp, mkdir, readFile, rm, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deskWebBase, handleDeskSession, resetSessionMemory, resolveSessionDir, SESSION_PROMPT_MAX_BYTES, type SessionDeps } from "./desk-session";
import { appendDeskSpec } from "./desk-spec";

let root = "";
let specDir = "";

beforeEach(async () => {
  resetSessionMemory();
  const base = await mkdtemp(path.join(os.tmpdir(), "desk-session-"));
  root = path.join(base, "projects");
  specDir = path.join(root, "Desk_App");
  for (const dir of ["VoiceApp", "Desk_App", "Secret", ".hidden"]) await mkdir(path.join(root, dir), { recursive: true });
  await mkdir(path.join(base, "outside"));
  await symlink(path.join(base, "outside"), path.join(root, "escape"));
});

afterEach(async () => {
  await rm(path.dirname(root), { recursive: true, force: true });
});

const local = new Headers({ host: "localhost:3000" });
const request = (extra: Record<string, unknown> = {}) => ({
  requestId: "req-00000001",
  markdown: "## 1. Intent\nFix the button",
  input: "Sửa nút lưu",
  angle: "direct",
  projectPath: path.join(root, "VoiceApp"),
  ...extra,
});
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function deps(core: () => Promise<Response> = async () => reply(200, { ok: true, sessionId: "abc-123", accountId: null })) {
  const fetchMock = vi.fn<typeof fetch>(() => core());
  const overrides: Partial<SessionDeps> = {
    fetch: fetchMock,
    append: (block) => appendDeskSpec(block, specDir),
    apiUrl: "http://core.test",
    projectsRoot: root,
    env: {},
  };
  return { fetchMock, overrides };
}

const spec = () => readFile(path.join(specDir, "SPEC.md"), "utf8").catch(() => "");
const pins = async () => (await spec()).split("## Prompting → Desk").length - 1;

describe("handleDeskSession", () => {
  it("pins the prompt, opens a Claude session in the project and returns its link", async () => {
    const { fetchMock, overrides } = deps();
    const result = await handleDeskSession(request(), local, overrides);

    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ ok: true, sessionId: "abc-123", url: "http://localhost:6856/session/abc-123?tab=terminal" });
    expect(await pins()).toBe(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://core.test/api/sessions");
    expect(JSON.parse(String(init?.body))).toEqual({
      openedBy: { agent: "Prompting" },
      agent: "claude",
      cwd: path.join(root, "VoiceApp"),
      prompt: "## 1. Intent\nFix the button",
      title: "VoiceApp · Sửa nút lưu",
    });
  });

  it("opens one session for repeated and concurrent sends", async () => {
    const { fetchMock, overrides } = deps();
    await Promise.all([handleDeskSession(request(), local, overrides), handleDeskSession(request(), local, overrides)]);
    await handleDeskSession(request(), local, overrides);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await pins()).toBe(1);
  });

  it("keeps the pin and allows a retry after Desk refuses for quota", async () => {
    let calls = 0;
    const { fetchMock, overrides } = deps(async () => (++calls === 1 ? reply(409, { error: "hết hạn mức" }) : reply(200, { sessionId: "second" })));
    const first = await handleDeskSession(request(), local, overrides);
    const second = await handleDeskSession(request(), local, overrides);

    expect(first).toMatchObject({ status: 409, body: { ok: false, saved: true, code: "quota_blocked", error: "hết hạn mức" } });
    expect(second.body).toMatchObject({ ok: true, sessionId: "second" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await pins()).toBe(1);
  });

  it("does not try again when it cannot tell whether a session opened", async () => {
    const { fetchMock, overrides } = deps(async () => {
      throw new DOMException("timed out", "TimeoutError");
    });
    const first = await handleDeskSession(request(), local, overrides);
    const second = await handleDeskSession(request(), local, overrides);

    expect(first).toMatchObject({ status: 504, body: { saved: true, uncertain: true } });
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("says Desk is down when the connection is refused", async () => {
    const { overrides } = deps(async () => {
      throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNREFUSED" } });
    });
    const result = await handleDeskSession(request(), local, overrides);

    expect(result).toMatchObject({ status: 502, body: { saved: true, code: "desk_down" } });
    expect(result.body).not.toHaveProperty("uncertain");
  });

  it("pins but does not open a prompt too long for tmux, counting bytes", async () => {
    const { fetchMock, overrides } = deps();
    const markdown = "ệ".repeat(Math.floor(SESSION_PROMPT_MAX_BYTES / 3) + 1);
    const result = await handleDeskSession(request({ markdown }), local, overrides);

    expect(result).toMatchObject({ status: 413, body: { saved: true, code: "prompt_too_long" } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await pins()).toBe(1);
  });

  it.each([
    [{ requestId: "x" }, "bad_request_id"],
    [{ markdown: "  " }, "empty_prompt"],
    [{ projectPath: "" }, "no_project"],
    [{ agent: "shell" }, "bad_agent"],
    [{ projectPath: "/etc" }, "bad_project"],
  ])("rejects %o without pinning or opening", async (extra, code) => {
    const { fetchMock, overrides } = deps();
    const result = await handleDeskSession(request(extra), local, overrides);

    expect(result).toMatchObject({ status: 400, body: { ok: false, saved: false, code } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await spec()).toBe("");
  });
});

describe("resolveSessionDir", () => {
  it("accepts a project folder", async () => {
    expect(await resolveSessionDir("VoiceApp", root)).toBe(path.join(root, "VoiceApp"));
  });

  it.each(["", ".", "..", "Secret", ".hidden", "escape", "missing"])("refuses %j", async (input) => {
    expect(await resolveSessionDir(input, root)).toBeNull();
  });
});

describe("deskWebBase", () => {
  it("uses the local address on this machine", () => {
    expect(deskWebBase(local, {})).toBe("http://localhost:6856");
    expect(deskWebBase(local, { DESK_WEB_URL: "http://127.0.0.1:7000/" })).toBe("http://127.0.0.1:7000");
  });

  it("uses the Proxy address for a remote viewer", () => {
    const remote = new Headers({ host: "box.example.com", "x-forwarded-proto": "https" });
    expect(deskWebBase(remote, {})).toBe("https://box.example.com:8443");
    expect(deskWebBase(remote, { DESK_WEB_REMOTE_URL: "https://desk.example" })).toBe("https://desk.example");
  });
});
