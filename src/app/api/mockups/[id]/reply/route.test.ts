import { EventEmitter } from "node:events";
import { mkdtemp, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { scanUiLab } from "@/lib/mockups-store";
import { GET, POST } from "./route";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("node:http", () => ({ request: send }));
// These tests play User's browser. Who counts as User: src/lib/caller.test.ts and tests/write-routes.test.ts.
vi.mock("@/lib/caller", () => ({ whoCalls: async () => "user" }));
let root: string;
let folder: string;
let context: { params: Promise<{ id: string }> };
let sessions: object[];
let messages: string[];
const headers = { host: "localhost:3000", origin: "http://localhost:3000", "content-type": "application/json" };
const url = "http://localhost:3000/api/mockups/test/reply";
const files = ["laptop-01-So sánh.png", "laptop-03-Bản 1.html", "laptop-04-Bản 2.png"];

function post(choice = "Bản 1", note = "Nội dung\nDòng hai", extra: Record<string, string> = {}, reasons?: unknown) {
  return POST(new Request(url, {
    method: "POST", headers: { ...headers, ...extra }, body: JSON.stringify({ choice, note, recipientId: "h", reasons }),
  }), context);
}

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "reply-"));
  folder = path.join(root, "lab", "Desk", "Khung thông báo (14-12)");
  vi.stubEnv("UI_LAB_DIR", path.join(root, "lab"));
  vi.stubEnv("STUDIO_DIR", path.join(root, "studio"));
  await mkdir(folder, { recursive: true });
  for (const name of files) await writeFile(path.join(folder, name), "mockup");
  const task = (await scanUiLab({ skipDocs: true })).openTasks[0];
  context = { params: Promise.resolve({ id: task.id }) };
  sessions = [{ id: "h", title: "Điều phối", role: "head", live: true }];
  vi.stubGlobal("fetch", async (url: string) => Response.json(url.includes("sessions") ? { sessions } : { retired: false }));
  messages = [];
  send.mockImplementation((_url, _options, reply) => {
    return Object.assign(new EventEmitter(), {
      end: (body: string) => {
        messages.push(JSON.parse(body).text);
        const res = Object.assign(new EventEmitter(), { statusCode: 200, setEncoding: () => res });
        reply(res);
        res.emit("data", JSON.stringify({ ok: true, head: "h", message: JSON.parse(body) }));
        res.emit("end");
      },
    });
  });
});

afterEach(async () => {
  send.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await rm(root, { recursive: true, force: true });
});

it("forwards a guarded browser decision to the displayed mailbox and marks just the chosen HTML", async () => {
  const get = await GET(new Request(url, { headers }), context);
  expect(await get.json()).toEqual({ recipient: { id: "h", title: "Điều phối" } });
  const response = await post();
  expect(response.status).toBe(200);
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][0].pathname).toBe("/api/mailbox/h/send");
  expect(send.mock.calls[0][1].headers).toEqual(headers);
  expect((await readdir(folder)).sort()).toEqual(["_Selected-" + files[1], files[0], files[2]]);
});

it("switches the mark when the decision is revised", async () => {
  expect((await post()).status).toBe(200);
  expect((await post("Bản 2")).status).toBe(200);
  expect((await readdir(folder)).sort()).toEqual(["_Selected-" + files[2], files[0], files[1]]);
});

it("moves a single mark between revision files even when the target is HTML", async () => {
  const first = "laptop-03-Bản đã chọn.png";
  const second = "laptop-04-Bản sửa.html";
  await rename(path.join(folder, files[1]), path.join(folder, "_Selected-" + first));
  await rename(path.join(folder, files[2]), path.join(folder, second));
  expect((await post("Bản 2")).status).toBe(200);
  expect((await readdir(folder)).sort()).toEqual(["_Selected-" + second, files[0], first]);
  expect((await post("Bản 1")).status).toBe(200);
  expect((await readdir(folder)).sort()).toEqual(["_Selected-" + first, files[0], second]);
});

it("sends Giữ nguyên without changing approvals", async () => {
  expect((await post("Giữ nguyên")).status).toBe(200);
  expect(send).toHaveBeenCalledTimes(1);
  expect((await readdir(folder)).sort()).toEqual(files);
});

const prepare = { "x-desk-delivery": "prepare" };

it.each([{}, prepare])("refuses invalid origins, invalid decisions, oversized messages and stale destinations with %j", async extra => {
  expect((await post("Bản 2", "", { ...extra, origin: "https://other.example" })).status).toBe(403);
  expect((await post("Bản 3", "", extra)).status).toBe(400);
  expect((await post("Bản 1", "a".repeat(4000), extra)).status).toBe(400);
  sessions = [{ id: "other", title: "Khác", role: "head", live: true }];
  expect((await post("Bản 1", "", extra)).status).toBe(409);
  expect(send).not.toHaveBeenCalled();
  expect((await readdir(folder)).sort()).toEqual(files);
});

const desktop = "desk.example.com";
const desk = desktop + ":8443";
it.each([[desktop, desk], [desk, desktop]])("prepares only for an approver on %s with a matching origin", async (host, other) => {
  const relay = { ...prepare, "x-forwarded-host": host, origin: "https://" + host, "x-proxy-user-login": "owner@example.com" };
  expect((await post("Bản 1", "", relay)).status).toBe(403);
  await mkdir(path.join(root, "studio"), { recursive: true });
  await writeFile(path.join(root, "studio", "mockup-auth.json"), JSON.stringify({ approvers: ["owner@example.com"], allowedHosts: [desktop, desk] }));
  expect((await post("Bản 1", "", { ...relay, "x-proxy-user-login": "viewer@example.com" })).status).toBe(403);
  expect((await post("Bản 1", "", { ...relay, origin: "https://" + other })).status).toBe(403);
  const response = await post("Bản 1", "  Dòng 1\nDòng 2  ", relay);
  expect(response.status).toBe(200);
  const task = (await scanUiLab({ skipDocs: true })).openTasks[0];
  expect(await response.json()).toEqual({
    recipient: { id: "h", title: "Điều phối" },
    text: "Duyệt mockup - Desk - Khung thông báo (14-12)\nBản 1\nDòng 1\nDòng 2",
    selection: { id: task.files.find(f => f.name === files[1])!.id, name: files[1] },
  });
  expect(send).not.toHaveBeenCalled();
  expect((await readdir(folder)).sort()).toEqual(files);
});

it("omits selection when keeping the current decision or choosing an already approved variant", async () => {
  await post("Bản 2");
  send.mockClear();
  for (const choice of ["Giữ nguyên", "Bản 2"]) {
    const response = await post(choice, "", prepare);
    expect(await response.json()).toEqual({
      recipient: { id: "h", title: "Điều phối" },
      text: "Duyệt mockup - Desk - Khung thông báo (14-12)\n" + choice,
    });
  }
  expect(send).not.toHaveBeenCalled();
  expect((await readdir(folder)).sort()).toEqual(["_Selected-" + files[2], files[0], files[1]]);
});

it("does not approve when Desk cannot accept the message", async () => {
  send.mockImplementationOnce(() => { throw new Error("offline"); });
  expect((await post()).status).toBe(502);
  expect((await readdir(folder)).sort()).toEqual(files);
});

async function replies(op = "mockup_reply") {
  const log = await readFile(path.join(root, "studio", "log.jsonl"), "utf8").catch(() => "");
  return log.trim().split("\n").filter(Boolean).map(line => JSON.parse(line)).filter(row => row.op === op);
}

it("sends unique reasons, links revisions by folder and never logs free text", async () => {
  const reasons = ["Chật/bày nhiều", "Màu/gu"];
  const { id } = await context.params;
  expect((await post("Bản 1", "Ghi riêng", {}, [...reasons, reasons[0]])).status).toBe(200);
  expect(messages[0]).toBe("Duyệt mockup - Desk - Khung thông báo (14-12)\nBản 1\nLý do sửa: Chật/bày nhiều - Màu/gu\nGhi riêng");
  await rename(path.join(folder, files[2]), path.join(folder, "laptop-04-Bản sửa.png"));
  const revised = ["Lệch phong cách app", "Thiếu điều khiển"];
  expect((await post("Bản 2", "", {}, revised)).status).toBe(200);
  expect((await post("Giữ nguyên", "", {}, reasons)).status).toBe(200);
  expect((await post("Bản 2", "")).status).toBe(200);
  const events = await replies();
  expect(events).toMatchObject([
    { decisionId: id, choice: "Bản 1", reasons },
    { decisionId: id, choice: "Bản 2", reasons: revised },
    { decisionId: id, choice: "Giữ nguyên", reasons },
    { decisionId: id, choice: "Bản 2", reasons: [] },
  ]);
  expect(JSON.stringify(events)).not.toContain("Ghi riêng");
});

it("keeps the original wire format with omitted or empty reasons", async () => {
  for (const reasons of [undefined, []]) {
    expect((await post("Giữ nguyên", "  Cũ  ", {}, reasons)).status).toBe(200);
  }
  expect(messages).toEqual(Array(2).fill("Duyệt mockup - Desk - Khung thông báo (14-12)\nGiữ nguyên\nCũ"));
});

it("rejects malformed or mixed reasons before preparing or sending", async () => {
  for (const reasons of [null, "Màu/gu", [1], ["Màu/gu", "Khác"], ["màu/gu"]]) {
    for (const extra of [{}, prepare]) expect((await post("Bản 1", "", extra, reasons)).status).toBe(400);
  }
  expect(send).not.toHaveBeenCalled();
  expect(await replies()).toEqual([]);
  expect((await readdir(folder)).sort()).toEqual(files);
});

it("distinguishes a relay preparation from delivery and never counts a refused send", async () => {
  const reasons = ["Màu/gu"];
  const prepared = await post("Bản 1", "", prepare, reasons);
  expect((await prepared.json()).text).toMatch(/\nLý do sửa: Màu\/gu$/);
  expect(await replies("mockup_reply_prepared")).toMatchObject([
    { decisionId: (await context.params).id, choice: "Bản 1", reasons },
  ]);
  send.mockImplementationOnce(() => { throw new Error("offline"); });
  expect((await post("Bản 1", "", {}, reasons)).status).toBe(502);
  expect(await replies()).toEqual([]);
});
