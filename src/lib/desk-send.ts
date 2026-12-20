import type { DeskAgent, SessionBody } from "./desk-session";
import type { ForgeAngle } from "./types";

export interface DeskSendPayload {
  requestId: string;
  markdown: string;
  input: string;
  angle: ForgeAngle;
  project?: string;
  projectPath: string;
  agent?: DeskAgent;
}

export interface TabHandle {
  go: (url: string) => void;
  close: () => void;
}

export interface DeskSendDeps {
  openTab: () => TabHandle | null;
  fetch: typeof fetch;
  copy: (text: string) => Promise<void>;
}

export type DeskSendOutcome =
  /** `popupBlocked`: no tab could be opened, so the caller shows `url` as a link. */
  | { kind: "opened"; url: string; sessionId: string; popupBlocked: boolean }
  /** The prompt is not running; `saved` says whether SPEC.md has it. */
  | { kind: "not-opened"; saved: boolean; uncertain: boolean; copied: boolean; error: string };

export const SEND_REPEAT_MS = 300;

/** An empty tab that can be pointed at the session once its address is known. */
export function openBlankTab(win: Pick<Window, "open">): TabHandle | null {
  const tab = win.open("", "_blank");
  if (!tab) return null;
  tab.opener = null;
  tab.document.title = "Đang mở phiên Desk…";
  return { go: (url) => tab.location.replace(url), close: () => tab.close() };
}

/**
 * Must be called straight from the click: browsers block a tab opened after an await, and refuse the
 * clipboard once the new tab has taken focus. So both start before the request does.
 */
export async function sendAndOpen(payload: DeskSendPayload, deps: DeskSendDeps): Promise<DeskSendOutcome> {
  const copying = deps.copy(payload.markdown).then(
    () => true,
    () => false,
  );
  const tab = deps.openTab();

  let body: SessionBody | null = null;
  let unreachable = false;
  try {
    const res = await deps.fetch("/api/desk/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    body = (await res.json()) as SessionBody;
  } catch {
    unreachable = true;
  }

  if (body?.ok) {
    tab?.go(body.url);
    return { kind: "opened", url: body.url, sessionId: body.sessionId, popupBlocked: tab === null };
  }
  tab?.close();
  const copied = await copying;
  if (unreachable || !body) {
    return { kind: "not-opened", saved: false, uncertain: true, copied, error: "Mất kết nối. Kiểm tra bảng phiên của Desk trước khi gửi lại" };
  }
  // The origin guard in proxy.ts answers with `error` only.
  return { kind: "not-opened", saved: body.saved === true, uncertain: body.uncertain === true, copied, error: body.error || "Không mở được phiên" };
}

/** Acts on the first click at once, and ignores clicks while it runs or within `ms` of it. */
export function createClickGuard(ms = SEND_REPEAT_MS, now: () => number = Date.now) {
  let busy = false;
  let last = Number.NEGATIVE_INFINITY;
  return async function guard<T>(action: () => Promise<T>): Promise<T | undefined> {
    if (busy || now() - last < ms) return undefined;
    busy = true;
    last = now();
    try {
      return await action();
    } finally {
      busy = false;
    }
  };
}
