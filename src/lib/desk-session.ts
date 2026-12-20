import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { appendDeskSpec, SPEC_BLOCK_MAX } from "./desk-spec";
import { deskBlock } from "./history";
import { isRemoteRequest, parseHostHeader } from "./origin-guard";
import { getProjectsRoot, IGNORED_PROJECT_DIRS } from "./project-scan";
import type { ForgeAngle } from "./types";

export const DESK_AGENTS = ["claude", "antigravity", "codex", "copilot"] as const;
export type DeskAgent = (typeof DESK_AGENTS)[number];

/** Desk hands the prompt to tmux as one argument, and tmux rejects a command of about 16 KB. */
export const SESSION_PROMPT_MAX_BYTES = 14_000;

const ANGLES: ForgeAngle[] = ["direct", "architect", "qa", "review"];
const REQUEST_ID = /^[A-Za-z0-9-]{8,64}$/;
const DEDUPE_MS = 10 * 60_000;
const CORE_TIMEOUT_MS = 20_000;

export interface SessionRequest {
  requestId: string;
  markdown: string;
  input: string;
  angle: ForgeAngle;
  project?: string;
  projectPath: string;
  agent: DeskAgent;
}

export type SessionBody =
  | { ok: true; saved: true; sessionId: string; url: string; agent: DeskAgent; accountId: string | null; skippedAccounts: string[] }
  /** `uncertain`: Desk may have opened the session anyway, so a blind retry could open a second one. */
  | { ok: false; saved: boolean; code: string; error: string; uncertain?: boolean };

export interface SessionReply {
  status: number;
  body: SessionBody;
}

export interface SessionDeps {
  fetch: typeof fetch;
  append: typeof appendDeskSpec;
  apiUrl: string;
  projectsRoot: string;
  env: Record<string, string | undefined>;
  now: () => number;
}

const defaultDeps = (): SessionDeps => ({
  fetch: (...args) => fetch(...args),
  append: appendDeskSpec,
  apiUrl: process.env.DESK_API_URL || "http://127.0.0.1:34567",
  projectsRoot: getProjectsRoot(),
  env: process.env,
  now: Date.now,
});

function fail(status: number, code: string, error: string, saved = false, uncertain = false): SessionReply {
  return { status, body: { ok: false, saved, code, error, ...(uncertain ? { uncertain } : {}) } };
}

export function parseSessionRequest(raw: unknown): { ok: true; value: SessionRequest } | { ok: false; reply: SessionReply } {
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const text = (k: string) => (typeof body[k] === "string" ? (body[k] as string) : "");
  const bad = (code: string, error: string) => ({ ok: false as const, reply: fail(400, code, error) });

  const requestId = text("requestId");
  if (!REQUEST_ID.test(requestId)) return bad("bad_request_id", "Thiếu mã yêu cầu");
  const markdown = text("markdown").trim();
  if (!markdown) return bad("empty_prompt", "Thiếu nội dung prompt");
  const projectPath = text("projectPath").trim();
  if (!projectPath || projectPath.length > 300) return bad("no_project", "Chọn dự án để mở phiên");
  const agent = body.agent === undefined ? "claude" : (body.agent as DeskAgent);
  if (!DESK_AGENTS.includes(agent)) return bad("bad_agent", "Agent không được hỗ trợ");
  const angle = ANGLES.includes(body.angle as ForgeAngle) ? (body.angle as ForgeAngle) : "direct";
  const project = text("project").slice(0, 60) || undefined;
  return { ok: true, value: { requestId, markdown, input: text("input"), angle, project, projectPath, agent } };
}

/** A real directory strictly inside the projects root, outside the archive and secret folders. */
export async function resolveSessionDir(input: string, projectsRoot: string): Promise<string | null> {
  const root = await fs.realpath(/*turbopackIgnore: true*/ projectsRoot).catch(() => null);
  if (!root) return null;
  const candidate = path.isAbsolute(input) ? input : path.join(/*turbopackIgnore: true*/ root, input);
  const real = await fs.realpath(/*turbopackIgnore: true*/ candidate).catch(() => null);
  if (!real || !real.startsWith(root + path.sep)) return null;
  const parts = path.relative(root, real).split(path.sep);
  if (parts.some((p) => p.startsWith(".") || IGNORED_PROJECT_DIRS.has(p))) return null;
  const stat = await fs.stat(/*turbopackIgnore: true*/ real).catch(() => null);
  return stat?.isDirectory() ? real : null;
}

/** Desk is reached on another address over Proxy than on this machine. */
export function deskWebBase(headers: Headers, env: Record<string, string | undefined>): string {
  const trim = (url: string) => url.replace(/\/+$/, "");
  if (!isRemoteRequest(headers)) return trim(env.DESK_WEB_URL || "http://localhost:6856");
  if (env.DESK_WEB_REMOTE_URL) return trim(env.DESK_WEB_REMOTE_URL);
  const host = parseHostHeader((headers.get("x-forwarded-host") ?? headers.get("host"))?.split(",")[0]);
  return `https://${host?.hostname ?? "localhost"}:8443`;
}

function sessionTitle(dir: string, input: string): string {
  const ask = input.replace(/\s+/g, " ").trim();
  return ask ? `${path.basename(dir)} · ${ask.slice(0, 48)}` : path.basename(dir);
}

type CoreResult =
  | { ok: true; sessionId: string; accountId: string | null; skippedAccounts: string[] }
  | { ok: false; status: number; code: string; error: string; uncertain?: boolean };

async function openInCore(req: SessionRequest, cwd: string, deps: SessionDeps): Promise<CoreResult> {
  let res: Response;
  try {
    res = await deps.fetch(`${deps.apiUrl}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent: req.agent, cwd, prompt: req.markdown, title: sessionTitle(cwd, req.input), openedBy: { agent: "Prompting" } }),
      signal: AbortSignal.timeout(CORE_TIMEOUT_MS),
    });
  } catch (e) {
    const refused = (e as { cause?: { code?: string } }).cause?.code === "ECONNREFUSED";
    return refused
      ? { ok: false, status: 502, code: "desk_down", error: "Desk chưa chạy" }
      : { ok: false, status: 504, code: "desk_no_reply", error: "Desk không trả lời. Kiểm tra bảng phiên trước khi gửi lại", uncertain: true };
  }
  const data = (await res.json().catch(() => null)) as { sessionId?: unknown; accountId?: unknown; skippedAccounts?: unknown; error?: unknown } | null;
  if (!res.ok) {
    const reason = typeof data?.error === "string" ? data.error : `HTTP ${res.status}`;
    return { ok: false, status: res.status, code: res.status === 409 ? "quota_blocked" : "desk_refused", error: reason };
  }
  if (typeof data?.sessionId !== "string" || !data.sessionId) {
    return { ok: false, status: 502, code: "desk_bad_reply", error: "Desk trả lời không đúng dạng. Kiểm tra bảng phiên", uncertain: true };
  }
  return {
    ok: true,
    sessionId: data.sessionId,
    accountId: typeof data.accountId === "string" ? data.accountId : null,
    skippedAccounts: Array.isArray(data.skippedAccounts) ? data.skippedAccounts.filter((x): x is string => typeof x === "string") : [],
  };
}

interface Remembered<T> {
  at: number;
  value: T;
}

// One server process serves one user, so memory is enough to stop a double click opening two agents.
const opening = new Map<string, Remembered<Promise<SessionReply>>>();
const savedBlocks = new Map<string, Remembered<true>>();

export function resetSessionMemory(): void {
  opening.clear();
  savedBlocks.clear();
}

function forgetOld(map: Map<string, Remembered<unknown>>, now: number): void {
  for (const [key, entry] of map) if (now - entry.at > DEDUPE_MS) map.delete(key);
}

const digest = (...parts: string[]) => createHash("sha256").update(JSON.stringify(parts)).digest("hex");

async function saveThenOpen(req: SessionRequest, headers: Headers, deps: SessionDeps): Promise<SessionReply> {
  const cwd = await resolveSessionDir(req.projectPath, deps.projectsRoot);
  if (!cwd) return fail(400, "bad_project", "Chỉ mở phiên trong thư mục dự án có thật");

  const block = deskBlock({ markdown: req.markdown, input: req.input, angle: req.angle, project: req.project, at: new Date(deps.now()) });
  if (block.length > SPEC_BLOCK_MAX) return fail(413, "spec_too_long", "Prompt quá dài cho SPEC.md của Desk");

  // A retry of the same prompt must not pin it a second time.
  const savedKey = digest(req.requestId, req.markdown);
  if (!savedBlocks.has(savedKey)) {
    const saved = await deps.append(block);
    if (!saved.ok) return fail(saved.status, "spec_write_failed", saved.error);
    savedBlocks.set(savedKey, { at: deps.now(), value: true });
  }

  if (Buffer.byteLength(req.markdown, "utf8") > SESSION_PROMPT_MAX_BYTES) {
    return fail(413, "prompt_too_long", "Prompt quá dài để mở phiên tự động", true);
  }

  const opened = await openInCore(req, cwd, deps);
  if (!opened.ok) return fail(opened.status, opened.code, opened.error, true, opened.uncertain);
  return {
    status: 200,
    body: {
      ok: true,
      saved: true,
      sessionId: opened.sessionId,
      url: `${deskWebBase(headers, deps.env)}/session/${encodeURIComponent(opened.sessionId)}?tab=terminal`,
      agent: req.agent,
      accountId: opened.accountId,
      skippedAccounts: opened.skippedAccounts,
    },
  };
}

/** Pins the prompt to SPEC.md, then opens a Desk session that starts with it. The caller checks who is asking. */
export async function handleDeskSession(raw: unknown, headers: Headers, overrides: Partial<SessionDeps> = {}): Promise<SessionReply> {
  const deps = { ...defaultDeps(), ...overrides };
  const parsed = parseSessionRequest(raw);
  if (!parsed.ok) return parsed.reply;
  const req = parsed.value;

  forgetOld(opening, deps.now());
  forgetOld(savedBlocks, deps.now());
  const key = digest(req.requestId, req.agent, req.projectPath, req.markdown);
  const running = opening.get(key);
  if (running) return running.value;

  const value = saveThenOpen(req, headers, deps);
  opening.set(key, { at: deps.now(), value });
  // Keep successes and unknown outcomes; a definite failure may be tried again.
  const reply = await value.catch((e: unknown) => {
    opening.delete(key);
    throw e;
  });
  if (!reply.body.ok && !reply.body.uncertain) opening.delete(key);
  return reply;
}
