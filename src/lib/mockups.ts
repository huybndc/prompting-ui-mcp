import path from "node:path";

export type MockupDevice = "laptop" | "ipad" | "phone" | "other";
export type MockupFileType = "png" | "gif" | "html";
export type MockupTaskStatus = "wait" | "change" | "ok" | "done";

export const SELECTED_PREFIX = "_Selected-";

export const MOCKUP_DEVICE_LABELS: Record<Exclude<MockupDevice, "other"> | "all", string> = {
  all: "Tất cả",
  laptop: "Laptop",
  ipad: "iPad",
  phone: "Điện thoại",
};

export interface MockupFile {
  id: string;
  /** Exact filename on disk (preserving original NFD/NFC bytes). */
  name: string;
  /** NFC-normalized display name. */
  displayName: string;
  /** Short badge code e.g. "laptop-02", or stem if non-standard. */
  code: string;
  device: MockupDevice;
  type: MockupFileType;
  approved: boolean;
  /** True if an open file-specific change request targets this file. */
  changeRequested: boolean;
  sizeBytes: number;
  mtimeMs: number;
}

export interface MockupQuestionOption {
  label: string;
  recommended: boolean;
}

export interface MockupQuestion {
  id: string;
  index: number;
  title: string;
  rawText: string;
  options: MockupQuestionOption[];
  /** True when the markdown bullet could not be split cleanly into 2+ choices. */
  freeText: boolean;
  /** Saved choice index (0-based) or null. */
  pickedIndex: number | null;
  /** Saved free-text note or custom answer. */
  customAnswer: string;
}

export interface MockupChangeRequest {
  id: string;
  scope: "file" | "task";
  fileName?: string;
  text: string;
  who: string;
  via: "loopback" | "remote";
  login?: string;
  at: string;
}

export interface MockupLogEntry {
  id: string;
  who: string;
  via?: "loopback" | "remote";
  login?: string;
  what: string;
  at: string;
  text: string;
  /** Folder at review time and the catalog ids its note declared for the judged version (mcp/patterns.mjs). */
  folder?: string;
  specimenIds?: string[];
}

export interface MockupTask {
  id: string;
  name: string;
  /** Optional parent group folder name (e.g. "Notes - transcription tool"). */
  group: string | null;
  done: boolean;
  project: string;
  status: MockupTaskStatus;
  latestMtimeMs: number;
  /** Done tasks: when the watchdog first saw the folder in Completed. */
  enteredMs?: number;
  /** Relative path(s) of matched docs/mockups/*.md notes. */
  docPaths: string[];
  hiddenFiles?: MockupFile[];
  /** User hid the whole task from the review queue (files untouched). */
  hidden?: boolean;
  files: MockupFile[];
  questions: MockupQuestion[];
  requests: MockupChangeRequest[];
  log: MockupLogEntry[];
}

export interface MockupTaskReviewState {
  hiddenFiles?: string[];
  hidden?: boolean;
  requests: MockupChangeRequest[];
  answers: Record<string, { optionIndex: number | null; customAnswer?: string; at: string; who: string }>;
  log: MockupLogEntry[];
  /** Timestamp when task-level change requests were resolved (e.g. by approving a file). */
  resolvedAt?: string;
}

export interface MockupReviewStore {
  version: 1;
  tasks: Record<string, MockupTaskReviewState>;
}

const ALLOWED_EXTS = new Set<MockupFileType>(["png", "gif", "html"]);
const DEVICE_NN_RE = /^(_Selected-)?(laptop|ipad|phone)-(\d+)(?:[.\-_ ]|$)/i;

export function getMockupFileType(filename: string): MockupFileType | null {
  const dot = filename.lastIndexOf(".");
  if (dot <= 0) return null;
  const ext = filename.slice(dot + 1).toLowerCase();
  return ALLOWED_EXTS.has(ext as MockupFileType) ? (ext as MockupFileType) : null;
}

export function hasDevicePrefix(filename: string): boolean {
  return DEVICE_NN_RE.test(filename);
}

export function parseMockupFilename(rawName: string): {
  approved: boolean;
  device: MockupDevice;
  number: number | null;
  code: string;
  type: MockupFileType | null;
  baseName: string;
} {
  const type = getMockupFileType(rawName);
  const approved = rawName.startsWith(SELECTED_PREFIX);
  const baseName = approved ? rawName.slice(SELECTED_PREFIX.length) : rawName;
  const m = DEVICE_NN_RE.exec(rawName);
  if (m) {
    const dev = m[2].toLowerCase() as Exclude<MockupDevice, "other">;
    const numStr = m[3];
    return {
      approved,
      device: dev,
      number: Number(numStr),
      code: `${dev}-${numStr}`,
      type,
      baseName,
    };
  }
  const stem = baseName.replace(/\.[^.]+$/, "");
  return {
    approved,
    device: "other",
    number: null,
    code: stem.slice(0, 14) || "file",
    type,
    baseName,
  };
}

/** Add `_Selected-` prefix without mutating original NFD/NFC bytes. */
export function addSelectedPrefix(rawName: string): string {
  if (rawName.startsWith(SELECTED_PREFIX)) return rawName;
  return `${SELECTED_PREFIX}${rawName}`;
}

/** Remove `_Selected-` prefix without mutating original NFD/NFC bytes. */
export function removeSelectedPrefix(rawName: string): string {
  if (!rawName.startsWith(SELECTED_PREFIX)) return rawName;
  return rawName.slice(SELECTED_PREFIX.length);
}

/** Compare two Vietnamese filenames by NFC while allowing raw bytes to stay NFD on disk. */
export function sameFilenameNfc(a: string, b: string): boolean {
  return a.normalize("NFC") === b.normalize("NFC");
}

/** Diacritic-insensitive Vietnamese text normalization for search & matching. */
export function normalizeVi(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();
}

/** Strict containment check ensuring `targetRealPath` stays inside `rootRealPath`. */
export function isPathInsideRoot(rootRealPath: string, targetRealPath: string): boolean {
  const rel = path.relative(rootRealPath, targetRealPath);
  if (!rel) return false;
  if (rel === ".." || rel.startsWith(`..${path.sep}`) || rel.startsWith("../")) return false;
  if (path.isAbsolute(rel)) return false;
  return true;
}

/**
 * CSP header for serving HTML mockups:
 * - Isolated sandbox (`sandbox allow-scripts`, NO `allow-same-origin`);
 * - Allows loading external HTTPS libraries/styles/fonts/images (for 3D / CDN mockups);
 * - Strictly blocks ALL API/network calls (`connect-src 'none'`, `form-action 'none'`).
 */
export function buildMockupFileHeaders(type: MockupFileType): Record<string, string> {
  const base: Record<string, string> = {
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
  };
  if (type === "html") {
    return {
      ...base,
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-cache",
      "content-security-policy":
        "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' https:; style-src 'unsafe-inline' https:; img-src data: blob: https:; font-src data: https:; media-src data: blob: https:; connect-src 'none'; form-action 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'",
    };
  }
  return {
    ...base,
    "content-type": type === "gif" ? "image/gif" : "image/png",
    "cache-control": "private, no-cache",
  };
}

/** Compute task status from files, done flag, and stored change requests. */
export function computeTaskStatus(opts: {
  done: boolean;
  /** Folder renamed `_Selected-<task>`: the whole task was approved by hand. */
  folderApproved?: boolean;
  hiddenFiles?: string[];
  files: Pick<MockupFile, "approved" | "mtimeMs" | "name">[];
  requests: MockupChangeRequest[];
  resolvedAt?: string;
}): { status: MockupTaskStatus; activeRequests: MockupChangeRequest[] } {
  if (opts.done) return { status: "done", activeRequests: [] };
  const resolvedMs = opts.resolvedAt ? Date.parse(opts.resolvedAt) || 0 : 0;
  const visible = visibleReviewFiles(opts.files, opts.hiddenFiles ?? []);
  const hidden = new Set(opts.hiddenFiles);
  const latestFileMs = visible.reduce((max, f) => Math.max(max, f.mtimeMs), 0);
  // A change request is active if it is newer than both `resolvedAt` and the latest file mtime.
  const activeRequests = opts.requests.filter((r) => {
    if (r.fileName && hidden.has(hiddenKey(r.fileName))) return false;
    const reqMs = Date.parse(r.at) || 0;
    if (reqMs <= resolvedMs) return false;
    // If the agent added/updated files strictly after the change request (with 1.5s margin for fs mtime jitter),
    // the task moves back to "Chờ duyệt".
    if (latestFileMs > reqMs + 1500) return false;
    return true;
  });
  if (activeRequests.length > 0) {
    return { status: "change", activeRequests };
  }
  if (opts.folderApproved || visible.some((f) => f.approved)) {
    return { status: "ok", activeRequests: [] };
  }
  return { status: "wait", activeRequests: [] };
}

/** Sort mockup files: by number ascending (00, 01, 02...), then device order, then name. */
export function sortMockupFiles<T extends Pick<MockupFile, "name" | "device">>(list: T[]): T[] {
  const devOrder: Record<MockupDevice, number> = { laptop: 0, ipad: 1, phone: 2, other: 3 };
  return [...list].sort((a, b) => {
    const pa = parseMockupFilename(a.name);
    const pb = parseMockupFilename(b.name);
    if (pa.number !== null && pb.number !== null && pa.number !== pb.number) {
      return pa.number - pb.number;
    }
    if (pa.number !== null && pb.number === null) return -1;
    if (pa.number === null && pb.number !== null) return 1;
    if (devOrder[pa.device] !== devOrder[pb.device]) {
      return devOrder[pa.device] - devOrder[pb.device];
    }
    return pa.baseName.localeCompare(pb.baseName, "vi");
  });
}

function stripMarkdownBold(s: string): string {
  return s.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").trim();
}

function isRecommendedText(s: string): boolean {
  return /\(đề xuất[^)]*\)|đề xuất\b/i.test(s);
}

function cleanOptionLabel(s: string): string {
  return stripMarkdownBold(s)
    .replace(/\s*\(đề xuất\s*:\s*([^)]+)\)/i, ": $1")
    .replace(/\s*\(đề xuất\s*,\s*([^)]+)\)/i, " ($1)")
    .replace(/\s*\(đề xuất\)/i, "")
    .replace(/\.+$/, "")
    .trim();
}

/**
 * Split a Vietnamese choice line like:
 * - "A (không tốn chiều cao) hay **B (đề xuất: thấy rõ nháp đã giữ)**."
 * - "từng file (đề xuất: khớp quy tắc) hay cả việc một lần (nhanh)."
 * Avoids splitting on `hay` inside parentheses.
 */
function splitChoicesOutsideParens(body: string): string[] | null {
  let depth = 0;
  const cuts: number[] = [];
  const lower = body.toLowerCase();
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    if (ch === "(") depth++;
    else if (ch === ")" && depth > 0) depth--;
    else if (depth === 0 && lower.startsWith(" hay ", i)) {
      cuts.push(i);
      i += 4;
    }
  }
  if (cuts.length === 0) return null;
  const parts: string[] = [];
  let start = 0;
  for (const idx of cuts) {
    parts.push(body.slice(start, idx).trim());
    start = idx + 5;
  }
  parts.push(body.slice(start).trim());
  const cleaned = parts.filter((p) => p.length > 0);
  return cleaned.length >= 2 ? cleaned : null;
}

/**
 * Parse `## Chờ bạn chọn` from a mockup markdown document.
 * Each numbered line `1. ...` becomes a MockupQuestion.
 */
export function parseMockupQuestions(
  markdown: string,
  savedAnswers?: MockupTaskReviewState["answers"],
): MockupQuestion[] {
  const lines = markdown.split(/\r?\n/);
  let inSection = false;
  const items: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^##\s+/.test(line)) {
      if (inSection) break;
      if (/^##\s+chờ\s+bạn\s+chọn/i.test(line)) {
        inSection = true;
      }
      continue;
    }
    if (!inSection) continue;
    const numMatch = /^\d+\.\s+(.+)$/.exec(line);
    if (numMatch) {
      items.push(numMatch[1].trim());
    } else if (items.length > 0 && line && !line.startsWith("#")) {
      items[items.length - 1] += ` ${line}`;
    }
  }

  return items.map((raw, i) => {
    const id = `q-${i + 1}`;
    const saved = savedAnswers?.[id];
    const colonIdx = raw.indexOf(":");
    let title = `Câu ${i + 1}`;
    let body = raw;
    if (colonIdx > 0 && colonIdx < 80) {
      title = stripMarkdownBold(raw.slice(0, colonIdx)).replace(/\?+$/, "").trim();
      body = raw.slice(colonIdx + 1).trim();
    } else {
      title = stripMarkdownBold(raw);
    }

    const parts = splitChoicesOutsideParens(body);
    if (parts) {
      const options: MockupQuestionOption[] = parts.map((p) => ({
        recommended: isRecommendedText(p),
        label: cleanOptionLabel(p),
      }));
      return {
        id,
        index: i + 1,
        title,
        rawText: stripMarkdownBold(raw),
        options,
        freeText: false,
        pickedIndex: saved?.optionIndex ?? null,
        customAnswer: saved?.customAnswer ?? "",
      };
    }

    return {
      id,
      index: i + 1,
      title,
      rawText: stripMarkdownBold(raw),
      options: [],
      freeText: true,
      pickedIndex: null,
      customAnswer: saved?.customAnswer ?? "",
    };
  });
}

export const UI_LAB_PROJECTS = (process.env.NEXT_PUBLIC_UI_LAB_PROJECTS ?? "")
  .split(",").map(p => p.trim()).filter(Boolean);

export function inferProjectName(folderName: string, group: string | null, docPath?: string): string {
  // Since 2026-11-30 the parent folder is the project: UI Lab/<Project>/<Task>.
  const byFolder = UI_LAB_PROJECTS.length ? UI_LAB_PROJECTS.find((p) => p === group) : group;
  if (byFolder) return byFolder;
  if (docPath) {
    const lower = docPath.toLowerCase();
    if (lower.includes("notes_app") || lower.includes("/notes")) return "Notes";
    if (lower.includes("desk_app")) return "Desk";
    if (lower.includes("/voiceapp") || lower.includes("/assistant")) return "Assistant";
    if (lower.includes("prompting")) return "Prompting";
  }
  const combined = normalizeVi(`${group ?? ""} ${folderName}`);
  if (combined.includes("notes") || combined.includes("transcription")) return "Notes";
  if (combined.includes("desk") || combined.includes("task desk") || combined.includes("terminal")) return "Desk";
  if (combined.includes("voiceapp") || combined.includes("assistant")) return "Assistant";
  return "Prompting";
}

export function formatRelativeAge(mtimeMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - mtimeMs) / 1000));
  if (diffSec < 60) return "vừa xong";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "hôm qua";
  if (days < 30) return `${days} ngày trước`;
  const d = new Date(mtimeMs);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export type ReviewKeyAction =
  | "prev-file"
  | "next-file"
  | "prev-task"
  | "next-task"
  | "toggle-zoom"
  | "approve"
  | "open-change"
  | "undo"
  | "dev-all"
  | "dev-laptop"
  | "dev-ipad"
  | "dev-phone"
  | "send-change"
  | "escape";

export interface ReviewKeyInput {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  isEditableTarget: boolean;
  isButtonTarget: boolean;
  externalModalOpen: boolean;
  composeOpen: boolean;
  zoomOpen: boolean;
}

/** Pure keyboard shortcut resolver for the Duyệt mockup tab. */
export function resolveReviewKeyAction(input: ReviewKeyInput): ReviewKeyAction | null {
  if (input.externalModalOpen) return null;
  if (input.altKey) return null;

  if (input.key === "Escape") {
    return "escape";
  }

  if (input.key === "Enter" && (input.metaKey || input.ctrlKey) && input.composeOpen) {
    return "send-change";
  }

  if (input.isEditableTarget) {
    return null;
  }

  const k = input.key.toLowerCase();
  if ((input.metaKey || input.ctrlKey) && k !== "z") return null;
  if (k === " " && input.isButtonTarget) return null;

  switch (k) {
    case "arrowleft":
      return "prev-file";
    case "arrowright":
      return "next-file";
    case "arrowup":
      return input.zoomOpen ? null : "prev-task";
    case "arrowdown":
      return input.zoomOpen ? null : "next-task";
    case " ":
      return "toggle-zoom";
    case "d":
      return "approve";
    case "s":
      return "open-change";
    case "z":
      return "undo";
    case "0":
      return input.zoomOpen ? null : "dev-all";
    case "1":
      return input.zoomOpen ? null : "dev-laptop";
    case "2":
      return input.zoomOpen ? null : "dev-ipad";
    case "3":
      return input.zoomOpen ? null : "dev-phone";
    default:
      return null;
  }
}

function hiddenKey(name: string) {
  return removeSelectedPrefix(name).normalize("NFC");
}

/** Hidden tasks leave the queue but stay restorable. */
export function splitHiddenTasks<T extends { hidden?: boolean }>(tasks: T[]): { shown: T[]; hidden: T[] } {
  return { shown: tasks.filter((t) => !t.hidden), hidden: tasks.filter((t) => t.hidden) };
}

/** The "Chờ duyệt" count: visible tasks with at least one file still waiting. */
export function countWaiting(tasks: { hidden?: boolean; status: string; files: unknown[] }[]): number {
  return tasks.filter((t) => !t.hidden && t.files.length > 0 && t.status === "wait").length;
}

export function changeHiddenFiles(names: string[], name: string, hidden: boolean) {
  const keys = new Set(names);
  const key = hiddenKey(name);
  if (hidden) keys.add(key);
  else keys.delete(key);
  return [...keys];
}

export function visibleReviewFiles<T extends { name: string }>(files: T[], names: string[]) {
  const keys = new Set(names);
  return files.filter(file => !keys.has(hiddenKey(file.name)));
}

/** Most recently viewed ids first, capped at `max`. */
export function rememberRecent(list: string[], id: string, max = 4): string[] {
  return [id, ...list.filter((x) => x !== id)].slice(0, max);
}

/**
 * HTML files whose iframe stays mounted: current, next (preload), then recently viewed, at most `max`.
 * Keeps the previous order (only drops and appends) because moving an iframe in the DOM reloads it.
 */
export function htmlStageIds(
  prev: string[],
  recent: string[],
  current: string | null,
  next: string | null,
  max = 4,
): string[] {
  const wanted = [...new Set([current, next, ...recent].filter((x): x is string => Boolean(x)))].slice(0, max);
  return [...prev.filter((id) => wanted.includes(id)), ...wanted.filter((id) => !prev.includes(id))];
}
