export const DEVICES = {
  iphone: { label: "iPhone 16 Pro", width: 402, height: 874, scale: 2, mobile: true },
  ipad: { label: "iPad gen 9", width: 810, height: 1080, scale: 2, mobile: true },
  desktop: { label: "Desktop", width: 1280, height: 720, scale: 1, mobile: false },
} as const;

export type DeviceId = keyof typeof DEVICES;
export const DEVICE_IDS = Object.keys(DEVICES) as DeviceId[];

export type ScreenReview = {
  /** Optional 1-5 self-rating (e.g. AI-ness or quality score). */
  score?: number;
  comment: string;
  by?: string;
  updatedAt?: string;
};

export type Screen = {
  id: string;
  app: string;
  /** Page or flow step, e.g. "Đăng nhập". */
  name: string;
  /** Situation on that page, e.g. "Nhập sai mật khẩu". Missing means DEFAULT_STATE. */
  state?: string;
  device: DeviceId;
  width: number;
  height: number;
  source: "agent" | "user";
  by?: string;
  url?: string;
  /** Absolute path of the static .html behind `url`, so "Chạy thật" still works after its port is gone. */
  file?: string;
  note?: string;
  review?: ScreenReview;
  createdAt: string;
};

export type AppSummary = { app: string; count: number; latest: string };

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);
/** Port of Prompting itself; its own pages can be previewed same-origin from the iPad over the remote. */
export const SELF_PORT = "3000";
export const MAX_PNG_BYTES = 10 * 1024 * 1024;

/**
 * iframe src for live preview. Prompting's own pages become same-origin paths so they also work when
 * /studio is opened from another device; other loopback apps only load in a browser on this machine.
 */
export function liveSrc(raw: string, viewingFromLoopback: boolean): { src: string; remoteOnly: boolean } | null {
  const u = checkCaptureUrl(raw.startsWith("/") ? `http://localhost:${SELF_PORT}${raw}` : raw);
  if (!u) return null;
  if (LOOPBACK.has(u.hostname) && u.port === SELF_PORT) return { src: `${u.pathname}${u.search}${u.hash}`, remoteOnly: false };
  return { src: u.href, remoteOnly: !viewingFromLoopback };
}

/** Decoded file name when the URL points at a static .html page, e.g. a mockup served by a throwaway server. */
export function htmlFileName(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  let name: string;
  try {
    name = decodeURIComponent(u.pathname.split("/").pop() ?? "");
  } catch {
    return null;
  }
  return /\.html?$/i.test(name) && !name.includes("/") ? name.normalize("NFC") : null;
}

/** Same path, query and hash on another origin (the app's "địa chỉ gốc"). */
export function rebaseUrl(raw: string, root: string): string | null {
  const u = checkCaptureUrl(raw);
  const r = checkCaptureUrl(root);
  if (!u || !r) return null;
  return `${r.origin}${u.pathname}${u.search}${u.hash}`;
}

const portOf = (u: URL) => u.port || (u.protocol === "https:" ? "443" : "80");

/** `check: null` means Prompting serves it itself, so it is always reachable. */
export type LiveCandidate = { src: string; check: string | null; via: "file" | "saved" | "root"; port: string };

/** Order to try for "Chạy thật": the file on disk, then the saved URL, then the same path on the app's root address. */
export function liveCandidates(raw: string, opts: { fileSrc?: string | null; root?: string | null } = {}): LiveCandidate[] {
  const out: LiveCandidate[] = [];
  const u = checkCaptureUrl(raw);
  if (opts.fileSrc) out.push({ src: opts.fileSrc, check: null, via: "file", port: "" });
  if (!u) return out;
  out.push({ src: u.href, check: u.origin, via: "saved", port: portOf(u) });
  const r = opts.root ? checkCaptureUrl(opts.root) : null;
  if (r && r.origin !== u.origin) out.push({ src: rebaseUrl(u.href, r.href)!, check: r.origin, via: "root", port: portOf(r) });
  return out;
}

export type LiveChoice =
  | { kind: "ok"; src: string; via: LiveCandidate["via"] }
  | { kind: "dead"; port: string };

/** First candidate that answers; otherwise "dead" with the port worth naming (the root's when the app has one). */
export function pickLive(cands: LiveCandidate[], isUp: (origin: string) => boolean): LiveChoice | null {
  if (!cands.length) return null;
  for (const c of cands) if (c.check === null || isUp(c.check)) return { kind: "ok", src: c.src, via: c.via };
  return { kind: "dead", port: cands[cands.length - 1].port };
}

export function isDeviceId(x: unknown): x is DeviceId {
  return typeof x === "string" && x in DEVICES;
}

export function cleanApp(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!s || s.length > 40 || !/^[\p{L}\p{N} ._-]+$/u.test(s)) return null;
  return s;
}

export function cleanName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.normalize("NFC").replace(/[\p{Cc}]/gu, " ").replace(/\s+/g, " ").trim();
  if (!s || s.length > 80) return null;
  return s;
}

export function cleanNote(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const s = raw.replace(/[\p{Cc}]/gu, " ").trim().slice(0, 500);
  return s || undefined;
}

export function cleanReview(raw: unknown, fallbackBy?: string): ScreenReview | undefined {
  if (typeof raw === "string") {
    const comment = cleanNote(raw);
    if (!comment) return undefined;
    return { comment, ...(fallbackBy ? { by: fallbackBy } : {}), updatedAt: new Date().toISOString() };
  }
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const comment = cleanNote(r.comment);
  if (!comment) return undefined;
  let score: number | undefined;
  if (typeof r.score === "number" && Number.isFinite(r.score) && r.score >= 1 && r.score <= 5) {
    score = Math.round(r.score);
  }
  const by = cleanName(r.by) ?? fallbackBy;
  const updatedAt = typeof r.updatedAt === "string" && r.updatedAt ? r.updatedAt : new Date().toISOString();
  return {
    ...(score !== undefined ? { score } : {}),
    comment,
    ...(by ? { by } : {}),
    updatedAt,
  };
}

export function parseScale(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(n) || n < 0.1 || n > 1) return null;
  return Math.round(n * 100) / 100;
}

export type BatchStateItem = {
  state?: string;
  url?: string;
  steps?: Step[];
  note?: string;
  review?: ScreenReview;
};

export const MAX_BATCH_STATES = 20;

export function parseBatchStates(raw: unknown, fallbackBy?: string): BatchStateItem[] | string {
  if (!Array.isArray(raw) || raw.length === 0) return "states phải là mảng không rỗng";
  if (raw.length > MAX_BATCH_STATES) return `Tối đa ${MAX_BATCH_STATES} trạng thái trong một lần gọi`;
  const out: BatchStateItem[] = [];
  for (const [i, item] of raw.entries()) {
    if (!item || typeof item !== "object") return `Trạng thái thứ ${i + 1} không hợp lệ`;
    const obj = item as Record<string, unknown>;
    const rawState = cleanName(obj.state);
    const state = rawState && rawState !== DEFAULT_STATE ? rawState : undefined;
    const steps = parseSteps(obj.steps);
    if (typeof steps === "string") return `Trạng thái thứ ${i + 1}: ${steps}`;
    const url = typeof obj.url === "string" && obj.url.trim() ? obj.url.trim() : undefined;
    out.push({
      state,
      url,
      steps: steps.length ? steps : undefined,
      note: cleanNote(obj.note),
      review: cleanReview(obj.review, fallbackBy),
    });
  }
  return out;
}

/** Only pages served on this machine may be captured, so remote clients cannot make the server fetch arbitrary hosts. */
export function checkCaptureUrl(raw: unknown, extraHosts: string[] = []): URL | null {
  if (typeof raw !== "string") return null;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  if (!LOOPBACK.has(host) && !extraHosts.map((h) => h.toLowerCase()).includes(host)) return null;
  return u;
}

export type Step =
  | { click: string; optional?: boolean }
  | { fill: string; value: string; optional?: boolean }
  | { press: string }
  | { wait: number }
  | { goto: string }
  | { expect: string }
  | { mock: string; status: number; body?: string; delay?: number; abort?: boolean };

export type StepReportStatus = "ran" | "skipped" | "mocked";

export type StepReportItem = {
  index: number;
  action: "click" | "fill" | "press" | "wait" | "goto" | "expect" | "mock";
  target: string;
  status: StepReportStatus;
  optional?: boolean;
  reason?: string;
};

export type CaptureStepReport = {
  device: DeviceId;
  ran: number;
  skipped: number;
  mocked: number;
  steps: StepReportItem[];
};

export function summarizeStepAction(step: Step): { action: StepReportItem["action"]; target: string; optional?: boolean } {
  if ("click" in step) return { action: "click", target: step.click, ...(step.optional ? { optional: true } : {}) };
  if ("fill" in step) return { action: "fill", target: step.fill, ...(step.optional ? { optional: true } : {}) };
  if ("press" in step) return { action: "press", target: step.press };
  if ("wait" in step) return { action: "wait", target: `${step.wait}ms` };
  if ("goto" in step) return { action: "goto", target: step.goto };
  if ("expect" in step) return { action: "expect", target: step.expect };
  const details = [
    step.abort ? "abort" : `status ${step.status}`,
    step.delay ? `delay ${step.delay}ms` : "",
  ]
    .filter(Boolean)
    .join(", ");
  return { action: "mock", target: `${step.mock} (${details})` };
}

export function buildStepReport(device: DeviceId, steps: StepReportItem[]): CaptureStepReport {
  let ran = 0;
  let skipped = 0;
  let mocked = 0;
  for (const s of steps) {
    if (s.status === "ran") ran += 1;
    else if (s.status === "skipped") skipped += 1;
    else if (s.status === "mocked") mocked += 1;
  }
  return { device, ran, skipped, mocked, steps };
}

const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();

/** The human words inside a step target: `role=button[name="Thêm mã"]` → "Thêm mã", `#help` → "help". */
function targetLabel(sel: string): string {
  const m =
    sel.match(/name="([^"]+)"/) ?? sel.match(/has-text\("([^"]+)"\)/) ?? sel.match(/text-is\("([^"]+)"\)/) ??
    sel.match(/^text=(.+)$/) ?? sel.match(/\[data-([\w-]+)/) ?? sel.match(/#([\w-]+)/);
  return m ? m[1] : sel;
}

/**
 * When a click/fill/expect target is missing, name the visible controls closest to it (or simply the
 * first few on screen), so the agent can fix its selector in one retry instead of guessing.
 */
export function suggestTargets(sel: string, visible: string[], max = 6): string[] {
  const labels = [...new Set(visible.map((v) => v.replace(/\s+/g, " ").trim()).filter((v) => v.length > 0 && v.length <= 40))];
  const want = fold(targetLabel(sel));
  const wantWords = new Set(want.split(" ").filter(Boolean));
  const scored = labels.map((label, i) => {
    const have = fold(label);
    let score = 0;
    if (want && have === want) score += 10;
    else if (want && have && (` ${have} `.includes(` ${want} `) || ` ${want} `.includes(` ${have} `))) score += 5;
    score += 2 * have.split(" ").filter((w) => wantWords.has(w)).length;
    return { label, score, i };
  });
  const close = scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.i - b.i);
  return (close.length ? close : scored).slice(0, max).map((x) => x.label);
}

export const MAX_STEPS = 30;

/**
 * Validate a short scripted flow run before the screenshot. Targets are Playwright selectors or plain
 * visible text ("text=Đăng nhập" or just "Đăng nhập"). `goto` must stay on the captured page's origin.
 * `optional: true` skips a click/fill whose target is not visible on the current device (e.g. a menu
 * button that only exists on phones). `expect` fails the capture unless its target becomes visible, so a
 * click that silently did nothing does not save a wrong screenshot.
 * `mock` answers every request whose URL contains the given text with `status` (default 200) and `body`,
 * after `delay` ms, or fails it like a lost network when `abort` is true. Mocks apply from the first
 * page load wherever they sit in the list, so one flow can show the "right key", "refused" and
 * "offline" branches without a real server.
 */
/** Sent with every bad step: the MCP schema for `steps` is one flat object, so the rules live here. */
export const STEP_HELP =
  "Mỗi bước có đúng một trong: click (chữ hoặc selector, có thể kèm optional: true), fill + value, press (phím), wait (0–10000 ms), goto (đường dẫn bắt đầu bằng /), expect (chữ phải hiện), mock (chuỗi URL, kèm status 100–599, body ≤ 20000 ký tự, delay 0–10000, abort).";

export function parseSteps(raw: unknown): Step[] | string {
  if (raw == null) return [];
  if (!Array.isArray(raw)) return "steps phải là mảng";
  if (raw.length > MAX_STEPS) return `Tối đa ${MAX_STEPS} bước`;
  const out: Step[] = [];
  for (const [i, s] of raw.entries()) {
    const bad = `Bước ${i + 1} không hợp lệ. ${STEP_HELP}`;
    if (!s || typeof s !== "object") return bad;
    const str = (v: unknown, max = 300) => typeof v === "string" && v.trim() !== "" && v.length <= max;
    const opt = "optional" in s && s.optional === true ? { optional: true } : {};
    if ("click" in s && str(s.click)) out.push({ click: s.click, ...opt });
    else if ("fill" in s && str(s.fill) && typeof s.value === "string" && s.value.length <= 2000) out.push({ fill: s.fill, value: s.value, ...opt });
    else if ("press" in s && str(s.press, 40)) out.push({ press: s.press });
    else if ("wait" in s && typeof s.wait === "number" && s.wait >= 0 && s.wait <= 10_000) out.push({ wait: s.wait });
    else if ("goto" in s && str(s.goto) && s.goto.startsWith("/") && !s.goto.startsWith("//")) out.push({ goto: s.goto });
    else if ("expect" in s && str(s.expect)) out.push({ expect: s.expect });
    else if ("mock" in s && str(s.mock)) {
      const m = s as { mock: string; status?: unknown; body?: unknown; delay?: unknown; abort?: unknown };
      const status = m.status ?? 200;
      if (typeof status !== "number" || !Number.isInteger(status) || status < 100 || status > 599) return bad;
      if (m.body !== undefined && (typeof m.body !== "string" || m.body.length > 20_000)) return bad;
      if (m.delay !== undefined && (typeof m.delay !== "number" || m.delay < 0 || m.delay > 10_000)) return bad;
      out.push({
        mock: m.mock,
        status,
        ...(typeof m.body === "string" ? { body: m.body } : {}),
        ...(typeof m.delay === "number" ? { delay: m.delay } : {}),
        ...(m.abort === true ? { abort: true } : {}),
      });
    } else return bad;
  }
  return out;
}

export function isPng(buf: Uint8Array): boolean {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  return buf.length > sig.length && sig.every((b, i) => buf[i] === b);
}

/** Width and height from the IHDR chunk. */
export function pngSize(buf: Uint8Array): { width: number; height: number } | null {
  if (!isPng(buf) || buf.length < 24) return null;
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  return { width: dv.getUint32(16), height: dv.getUint32(20) };
}

export function summarizeApps(screens: Screen[]): AppSummary[] {
  const map = new Map<string, AppSummary>();
  for (const s of screens) {
    const cur = map.get(s.app);
    if (!cur) map.set(s.app, { app: s.app, count: 1, latest: s.createdAt });
    else {
      cur.count += 1;
      if (s.createdAt > cur.latest) cur.latest = s.createdAt;
    }
  }
  return [...map.values()].sort((a, b) => b.latest.localeCompare(a.latest));
}

export const DEFAULT_STATE = "Mặc định";
export const stateOf = (s: Pick<Screen, "state">) => s.state || DEFAULT_STATE;
/** Same page and same state; captures that match are versions of one shot. */
export const sameShot = (a: Screen, b: Screen) => a.app === b.app && a.name === b.name && stateOf(a) === stateOf(b);

/** Newest capture of the same app, page and state for a given device. */
export function siblingFor(screens: Screen[], of: Screen, device: DeviceId): Screen | undefined {
  return screens
    .filter((s) => sameShot(s, of) && s.device === device)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

/** Active screen for the current device, strictly from visible (non-deleted) screens. */
export function resolveShownScreen(visibleScreens: Screen[], selected: Screen | null, device: DeviceId): Screen | undefined {
  if (!selected) return undefined;
  const live = visibleScreens.find((s) => s.id === selected.id);
  if (live && live.device === device) return live;
  return siblingFor(visibleScreens, selected, device);
}

/** Next screen to select after soft-deleting `removed` from `remaining` (which already excludes `removed`). */
export function nextAfterRemove(remaining: Screen[], removed: Screen): Screen | null {
  return (
    remaining.find((x) => sameShot(x, removed) && x.device === removed.device) ??
    remaining.find((x) => sameShot(x, removed)) ??
    remaining.find((x) => x.app === removed.app && x.device === removed.device) ??
    remaining.find((x) => x.app === removed.app) ??
    null
  );
}

export type StateRow = { state: string; latest: Screen; devices: Set<DeviceId> };
export type PageRow = { name: string; latest: Screen; states: StateRow[] };

/**
 * App outline: pages (newest change first), each with its states. The default state comes first,
 * then the others in the order they were first captured, so a flow reads top to bottom.
 */
export function outline(screens: Screen[]): PageRow[] {
  const sorted = [...screens].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const pages = new Map<string, Map<string, StateRow>>();
  for (const s of sorted) {
    const states = pages.get(s.name) ?? new Map<string, StateRow>();
    pages.set(s.name, states);
    const key = stateOf(s);
    const row = states.get(key);
    if (row) {
      row.latest = s;
      row.devices.add(s.device);
    } else states.set(key, { state: key, latest: s, devices: new Set([s.device]) });
  }
  return [...pages.entries()]
    .map(([name, states]) => {
      const list = [...states.values()].sort((a, b) => Number(b.state === DEFAULT_STATE) - Number(a.state === DEFAULT_STATE));
      const latest = list.reduce((m, r) => (r.latest.createdAt > m.createdAt ? r.latest : m), list[0].latest);
      return { name, latest, states: list };
    })
    .sort((a, b) => b.latest.createdAt.localeCompare(a.latest.createdAt));
}

export function timeAgo(iso: string, now = Date.now()): string {
  const sec = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (sec < 60) return "vừa xong";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} phút`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} giờ`;
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function timeAgoFull(iso: string, now = Date.now()): string {
  const sec = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (sec < 60) return "vừa xong";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} phút trước`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} giờ trước`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days} ngày trước`;
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function authorOf(s: Pick<Screen, "by" | "source">): string {
  const by = s.by?.trim();
  return by || (s.source === "agent" ? "Agent" : "User");
}

export type DeleteScreenFilter = {
  id?: string;
  ids?: string[];
  app?: string;
  name?: string;
  state?: string;
  device?: DeviceId;
};

function normMatch(raw: string): string {
  return raw
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/oá/g, "óa")
    .replace(/oà/g, "òa")
    .replace(/oả/g, "ỏa")
    .replace(/oã/g, "õa")
    .replace(/oạ/g, "ọa")
    .replace(/uý/g, "úy")
    .replace(/\s+/g, " ");
}

function looseKey(raw: string): string {
  return normMatch(raw)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

/**
 * Warn when a new capture/upload uses a name or state that closely matches an existing one in the same app
 * (differing only in casing, spacing, or Vietnamese diacritics) so agents avoid creating duplicate buckets.
 */
export function findSimilarNames(screens: Screen[], app: string, name: string, state?: string): string[] {
  const warnings: string[] = [];
  const appNorm = normMatch(app);
  const inApp = screens.filter((s) => normMatch(s.app) === appNorm);
  if (inApp.length === 0) return warnings;

  const nameLoose = looseKey(name);
  const existingNames = [...new Set(inApp.map((s) => s.name))];
  if (!existingNames.includes(name)) {
    const near = existingNames.find((n) => looseKey(n) === nameLoose);
    if (near) {
      warnings.push(`Tên màn gần trùng với bản đã có: "${near}" (bạn gửi "${name}")`);
    }
  }

  if (state && state !== DEFAULT_STATE) {
    const stateLoose = looseKey(state);
    const samePageStates = [
      ...new Set(inApp.filter((s) => looseKey(s.name) === nameLoose).map((s) => stateOf(s))),
    ];
    if (!samePageStates.includes(state)) {
      const near = samePageStates.find((st) => looseKey(st) === stateLoose);
      if (near) {
        warnings.push(`Trạng thái gần trùng với bản đã có: "${near}" (bạn gửi "${state}")`);
      }
    }
  }
  return warnings;
}

/**
 * Select screens to delete by explicit id(s) or by app + at least one narrower filter (name, state, device).
 * Returns an error string when the filter is missing or too broad (to prevent wiping an entire app by accident).
 */
export function selectScreensToDelete(screens: Screen[], filter: DeleteScreenFilter): Screen[] | string {
  const explicitIds = new Set<string>();
  if (typeof filter.id === "string" && filter.id.trim()) explicitIds.add(filter.id.trim());
  if (Array.isArray(filter.ids)) {
    for (const id of filter.ids) {
      if (typeof id === "string" && id.trim()) explicitIds.add(id.trim());
    }
  }
  if (explicitIds.size > 0) {
    return screens.filter((s) => explicitIds.has(s.id));
  }

  const app = filter.app?.trim();
  if (!app) return "Cần truyền id, ids, hoặc app kèm name/state/device để xoá";

  const name = filter.name?.trim();
  const state = filter.state?.trim();
  const device = filter.device;
  if (!name && !state && !device) {
    return "Thiếu name, state hoặc device (không xoá toàn bộ app cùng lúc)";
  }
  if (device && !isDeviceId(device)) {
    return `Thiết bị hợp lệ: ${DEVICE_IDS.join(", ")}`;
  }

  const appNorm = normMatch(app);
  const nameNorm = name ? normMatch(name) : undefined;
  const stateNorm = state ? normMatch(state) : undefined;

  return screens.filter((s) => {
    if (normMatch(s.app) !== appNorm) return false;
    if (nameNorm && normMatch(s.name) !== nameNorm) return false;
    if (stateNorm && normMatch(stateOf(s)) !== stateNorm) return false;
    if (device && s.device !== device) return false;
    return true;
  });
}
