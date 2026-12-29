import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { Dirent } from "node:fs";
import { appendFile, lstat, mkdir, readFile, readdir, realpath, rename, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import {
  DEFAULT_ALLOWED_HOSTS,
  checkMockupWriteGuard,
  getMockupAuthStatus,
  isMockupReadAllowed,
  type GuardResult,
  type MockupActor,
  type MockupAuthStatus,
} from "./origin-guard";
import { whoCalls } from "./caller";
import {
  addSelectedPrefix,
  SELECTED_PREFIX,
  computeTaskStatus,
  getMockupFileType,
  hasDevicePrefix,
  inferProjectName,
  isPathInsideRoot,
  visibleReviewFiles,
  parseMockupFilename,
  parseMockupQuestions,
  removeSelectedPrefix,
  sameFilenameNfc,
  sortMockupFiles,
  type MockupChangeRequest,
  type MockupFile,
  type MockupLogEntry,
  type MockupReviewStore,
  type MockupTask,
  type MockupTaskReviewState,
} from "./mockups";
import { replyVariants, type ReplyChoice, type ReplyReason } from "./mockup-reply";
import { indexDoc, matchesDoc } from "./mockup-doc-index";
import { logEvent } from "./studio-store";
import { idsForFile, parseDeclaration } from "../../mcp/patterns.mjs";

export function getUiLabDir(override?: string): string {
  return override || process.env.UI_LAB_DIR || path.join(homedir(), "Desktop", "UI Lab");
}

export function getMockupStudioDir(override?: string): string {
  return override || process.env.STUDIO_DIR || path.join(process.cwd(), ".studio");
}

export class UiLabUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UiLabUnavailableError";
  }
}

export interface MockupAuthConfig {
  approvers: string[];
  allowedHosts: string[];
  configured: boolean;
}

/**
 * Reads remote approvers and extra allowed hosts from `.studio/mockup-auth.json` (gitignored).
 * NEVER reads approvers from `.env`. Missing/invalid config returns empty approvers (deny-by-default).
 */
export async function readMockupAuthConfig(studioDirOverride?: string): Promise<MockupAuthConfig> {
  const dir = getMockupStudioDir(studioDirOverride);
  const authPath = path.join(dir, "mockup-auth.json");
  try {
    const raw = JSON.parse(await readFile(authPath, "utf8")) as Record<string, unknown>;
    const rawApprovers = Array.isArray(raw?.approvers)
      ? raw.approvers
      : Array.isArray(raw?.proxyLogins)
        ? raw.proxyLogins
        : [];
    const approvers = rawApprovers
      .filter((x): x is string => typeof x === "string")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const rawHosts = Array.isArray(raw?.allowedHosts) ? raw.allowedHosts : [];
    const allowedHosts = rawHosts
      .filter((x): x is string => typeof x === "string")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    return { approvers, allowedHosts, configured: approvers.length > 0 };
  } catch {
    return { approvers: [], allowedHosts: [], configured: false };
  }
}

export async function resolveAllowedHosts(studioDirOverride?: string): Promise<{
  allowedHosts: string[];
  authConfig: MockupAuthConfig;
}> {
  const authConfig = await readMockupAuthConfig(studioDirOverride);
  const envHosts = [
    ...(process.env.PROMPTING_ALLOWED_HOSTS ?? "").split(","),
    ...(process.env.PROMPTING_ALLOWED_ORIGINS ?? "").split(","),
  ]
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const allowedHosts = Array.from(new Set([...DEFAULT_ALLOWED_HOSTS, ...envHosts, ...authConfig.allowedHosts]));
  return { allowedHosts, authConfig };
}

export async function guardMockupRead(
  request: Request,
  studioDirOverride?: string,
): Promise<GuardResult<{ authStatus: MockupAuthStatus }>> {
  const { allowedHosts, authConfig } = await resolveAllowedHosts(studioDirOverride);
  const res = isMockupReadAllowed(request.headers, allowedHosts);
  if (!res.ok) return res;
  const authStatus = getMockupAuthStatus(request.headers, authConfig.approvers);
  if (authStatus.canWrite && (authStatus.via !== "loopback" || process.platform !== "linux")) {
    authStatus.canWrite = false;
    authStatus.reason = "Chỉ duyệt được trên máy Linux chạy Studio.";
  }
  return { ok: true, authStatus };
}

/** For every route only User may use, in /api/mockups and elsewhere. */
export async function guardMockupWrite(
  request: Request,
  studioDirOverride?: string,
): Promise<GuardResult<{ actor: MockupActor }>> {
  const { allowedHosts, authConfig } = await resolveAllowedHosts(studioDirOverride);
  const guard = checkMockupWriteGuard({
    headers: request.headers,
    allowedHosts,
    approvers: authConfig.approvers,
    requireJson: true,
  });
  if (!guard.ok) return guard;
  const caller = await whoCalls(request.headers, guard.actor.via === "remote");
  if (caller === "user") return guard;
  return { ok: false, status: 403, code: "local_browser_required", error: "Mở Studio trên máy Linux bằng trình duyệt thường để thực hiện thao tác này." };
}

let reviewChain: Promise<unknown> = Promise.resolve();
function lockedReview<T>(fn: () => Promise<T>): Promise<T> {
  const next = reviewChain.then(fn, fn);
  reviewChain = next.catch(() => undefined);
  return next;
}

export async function readReviewsStore(studioDirOverride?: string): Promise<MockupReviewStore> {
  const file = path.join(getMockupStudioDir(studioDirOverride), "reviews.json");
  try {
    const data = JSON.parse(await readFile(file, "utf8")) as Partial<MockupReviewStore>;
    if (data && typeof data.tasks === "object" && data.tasks !== null) {
      return { version: 1, tasks: data.tasks as Record<string, MockupTaskReviewState> };
    }
  } catch {
    /* file not created yet */
  }
  return { version: 1, tasks: {} };
}

export async function mutateReviewsStore<T>(
  fn: (store: MockupReviewStore) => Promise<T> | T,
  studioDirOverride?: string,
): Promise<T> {
  const dir = getMockupStudioDir(studioDirOverride);
  const file = path.join(dir, "reviews.json");
  return lockedReview(async () => {
    const store = await readReviewsStore(studioDirOverride);
    const result = await fn(store);
    await mkdir(dir, { recursive: true });
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tmp, JSON.stringify(store, null, 2));
    await rename(tmp, file);
    listCache.clear();
    return result;
  });
}

function makeOpaqueId(relPosixPath: string): string {
  return createHash("sha256").update(relPosixPath).digest("hex").slice(0, 16);
}

const OPAQUE_ID_RE = /^[0-9a-f]{16}$/;
export function isValidOpaqueId(id: string): boolean {
  return OPAQUE_ID_RE.test(id);
}

interface ScannedFileRef {
  file: MockupFile;
  absPath: string;
  dirAbsPath: string;
  taskId: string;
  done: boolean;
}

interface ScannedDoc {
  index: ReturnType<typeof indexDoc>;
  relDisplay: string;
  absPath: string;
  filename: string;
  mtimeMs: number;
  content: string;
}

async function discoverDocRoots(): Promise<string[]> {
  if (process.env.MOCKUP_DOC_ROOTS) {
    return process.env.MOCKUP_DOC_ROOTS.split(path.delimiter)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [process.cwd()];
}

async function loadMockupDocs(): Promise<ScannedDoc[]> {
  const roots = await discoverDocRoots();
  const byName = new Map<string, ScannedDoc>();

  for (const root of roots) {
    const docsDir = path.join(root, "docs", "mockups");
    let entries;
    try {
      entries = await readdir(docsDir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of entries) {
      if (!ent.isFile() || ent.isSymbolicLink() || !ent.name.toLowerCase().endsWith(".md")) continue;
      const absPath = path.join(docsDir, ent.name);
      try {
        const st = await stat(absPath);
        const existing = byName.get(ent.name);
        if (existing && existing.mtimeMs >= st.mtimeMs) continue;
        const content = await readFile(absPath, "utf8");

        byName.set(ent.name, {
          relDisplay: `docs/mockups/${ent.name}`,
          absPath,
          filename: ent.name,
          mtimeMs: st.mtimeMs,
          content,
          index: indexDoc(content),
        });

      } catch {
        /* ignore unreadable doc */
      }
    }
  }
  return [...byName.values()].sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function matchDocsForTask(taskFolderName: string, docs: ScannedDoc[]): ScannedDoc[] {
  return docs.filter(doc => matchesDoc(doc.index, taskFolderName));
}

function isReviewDirectory(entry: Dirent) {
  return entry.isDirectory() && !entry.isSymbolicLink() && !/^[._]/.test(entry.name);
}

// Only a device-prefixed file can make a project folder itself a legacy task.
function identifiesTask(name: string, isFeature: boolean) {
  return isFeature || hasDevicePrefix(name);
}

// Reserve device codes and unique short labels first. The base-name sort makes
// tie breaking stable across approval renames, even for home.png and home.gif.
function disambiguateFileCodes(files: MockupFile[]) {
  const counts = new Map<string, number>();
  for (const { code } of files) counts.set(code, (counts.get(code) ?? 0) + 1);
  const needsFullName = (file: MockupFile) => file.device === "other" && counts.get(file.code)! > 1;
  const used = new Set(files.filter(f => !needsFullName(f)).map(f => f.code));
  for (const file of files.filter(needsFullName)) {
    const stem = removeSelectedPrefix(file.name).replace(/\.[^.]+$/, "") || "file";
    let code = stem;
    for (let n = 2; used.has(code); n++) code = `${stem}-${n}`;
    file.code = code;
    used.add(code);
  }
}

async function scanSingleTaskDir(opts: {
  realRoot: string;
  dirAbs: string;
  relPosix: string;
  name: string;
  group: string | null;
  done: boolean;
  docs: ScannedDoc[];
  reviewStore: MockupReviewStore;
}): Promise<{ task: MockupTask; fileRefs: ScannedFileRef[]; matchedDocs: ScannedDoc[] } | null> {
  let realDir: string;
  try {
    realDir = await realpath(opts.dirAbs);
  } catch {
    return null;
  }
  if (!isPathInsideRoot(opts.realRoot, realDir)) return null;

  let entries;
  try {
    entries = await readdir(realDir, { withFileTypes: true });
  } catch {
    return null;
  }

  const taskId = makeOpaqueId(opts.relPosix);
  const reviewState = opts.reviewStore.tasks[taskId];
  const rawFiles: {
    id: string;
    rawName: string;
    absPath: string;
    mtimeMs: number;
    sizeBytes: number;
    type: ReturnType<typeof getMockupFileType>;
  }[] = [];

  const candidates = entries
    .filter((ent) => !ent.isSymbolicLink() && ent.isFile())
    .map((ent) => ({ ent, type: getMockupFileType(ent.name) }))
    .filter((x): x is { ent: (typeof entries)[number]; type: NonNullable<ReturnType<typeof getMockupFileType>> } => x.type !== null);

  const isFeature = opts.group !== null;
  if (!candidates.some((c) => identifiesTask(c.ent.name, isFeature))) {
    return null;
  }

  const statResults = await Promise.all(
    candidates.map(async ({ ent, type }) => {
      const absPath = path.join(realDir, ent.name);
      if (!isPathInsideRoot(opts.realRoot, absPath)) return null;
      try {
        const st = await lstat(absPath);
        if (st.isSymbolicLink() || !st.isFile()) return null;
        const fileRel = `${opts.relPosix}/${ent.name}`;
        return {
          id: makeOpaqueId(fileRel),
          rawName: ent.name,
          absPath,
          mtimeMs: st.mtimeMs,
          sizeBytes: st.size,
          type,
        };
      } catch {
        return null;
      }
    }),
  );
  for (const item of statResults) {
    if (item) rawFiles.push(item);
  }

  if (!rawFiles.some((f) => identifiesTask(f.rawName, isFeature))) {
    return null;
  }

  const hidden = reviewState?.hiddenFiles ?? [];
  const { status, activeRequests } = computeTaskStatus({
    done: opts.done,
    folderApproved: opts.name.startsWith(SELECTED_PREFIX),
    hiddenFiles: hidden,
    files: rawFiles.map((f) => ({
      approved: parseMockupFilename(f.rawName).approved,
      mtimeMs: f.mtimeMs,
      name: f.rawName,
    })),
    requests: reviewState?.requests ?? [],
    resolvedAt: reviewState?.resolvedAt,
  });

  const files: MockupFile[] = sortMockupFiles(
    rawFiles.map((f) => {
      const parsed = parseMockupFilename(f.rawName);
      const changeRequested = activeRequests.some(
        (r) => r.scope === "file" && r.fileName && sameFilenameNfc(r.fileName, f.rawName),
      );
      return {
        id: f.id,
        name: f.rawName,
        displayName: f.rawName.normalize("NFC"),
        code: parsed.code,
        device: parsed.device,
        type: f.type!,
        approved: parsed.approved,
        changeRequested,
        sizeBytes: f.sizeBytes,
        mtimeMs: f.mtimeMs,
      };
    }),
  );

  disambiguateFileCodes(files);
  const fileRefs: ScannedFileRef[] = files.map((file) => {
    const raw = rawFiles.find((r) => r.id === file.id)!;
    return {
      file,
      absPath: raw.absPath,
      dirAbsPath: realDir,
      taskId,
      done: opts.done,
    };
  });

  const latestMtimeMs = files.reduce((max, f) => Math.max(max, f.mtimeMs), 0);
  const matchedDocs = matchDocsForTask(opts.name, opts.docs);
  const mergedQuestions = matchedDocs.flatMap((doc) => parseMockupQuestions(doc.content, reviewState?.answers)).map((q, idx) => ({
    ...q,
    id: `q-${idx + 1}`,
    index: idx + 1,
    pickedIndex: reviewState?.answers?.[`q-${idx + 1}`]?.optionIndex ?? q.pickedIndex,
    customAnswer: reviewState?.answers?.[`q-${idx + 1}`]?.customAnswer ?? q.customAnswer,
  }));

  const task: MockupTask = {
    id: taskId,
    name: opts.name.normalize("NFC"),
    group: opts.group ? opts.group.normalize("NFC") : null,
    done: opts.done,
    project: opts.done ? "đã xong" : inferProjectName(opts.name, opts.group, matchedDocs[0]?.absPath),
    status,
    latestMtimeMs,
    docPaths: matchedDocs.map((d) => d.relDisplay),
    files: visibleReviewFiles(files, hidden),
    hiddenFiles: files.filter(f => hidden.includes(removeSelectedPrefix(f.name).normalize("NFC"))),
    hidden: reviewState?.hidden === true,
    questions: mergedQuestions,
    requests: reviewState?.requests ?? [],
    log: reviewState?.log ?? [],
  };

  return { task, fileRefs, matchedDocs };
}

export interface UiLabScanResult {
  realRoot: string;
  openTasks: MockupTask[];
  doneTasks: MockupTask[];
  doneCount: number;
  allTasks: MockupTask[];
  fileMap: Map<string, ScannedFileRef>;
  taskMap: Map<string, MockupTask>;
  docsByTaskId: Map<string, { path: string; content: string }[]>;
}

/** The watchdog's record of when each folder reached Completed; missing file means no extra information. */
async function readEnteredTimes(): Promise<Map<string, number>> {
  const dir = process.env.UI_LAB_STATE || path.join(homedir(), ".local", "state", "prompting");
  try {
    const raw = JSON.parse(await readFile(path.join(dir, "ui-lab-state.json"), "utf8")) as { entered?: Record<string, number> };
    return new Map(Object.entries(raw.entered ?? {}).map(([k, v]) => [k.normalize("NFC"), v * 1000]));
  } catch {
    return new Map();
  }
}

// Count completed folders for the chip without stat-ing files or matching notes.
async function countCompleted(dir: string, depth = 0): Promise<number> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  if (depth && entries.some(e => e.isFile() && getMockupFileType(e.name) && identifiesTask(e.name, depth === 2))) return 1;
  if (depth === 2) return 0;
  const counts = await Promise.all(entries.filter(isReviewDirectory)
    .map(e => countCompleted(path.join(dir, e.name), depth + 1)));
  return counts.reduce((sum, n) => sum + n, 0);
}

/** Scan legacy tasks and project/feature folders, skipping symlinks and hidden directories. */
export async function scanUiLab(opts?: {
  uiLabDir?: string;
  studioDir?: string;
  skipDocs?: boolean;
  openOnly?: boolean;
}): Promise<UiLabScanResult> {
  const rawRoot = getUiLabDir(opts?.uiLabDir);
  let realRoot: string;
  try {
    realRoot = await realpath(/*turbopackIgnore: true*/ rawRoot);
    const st = await stat(realRoot);
    if (!st.isDirectory()) throw new Error("not a directory");
  } catch {
    throw new UiLabUnavailableError("Không đọc được thư mục UI Lab (OneDrive hoặc ổ đĩa chưa sẵn sàng).");
  }

  const [topEntries, reviewStore, docs] = await Promise.all([
    readdir(realRoot, { withFileTypes: true }),
    readReviewsStore(opts?.studioDir),
    opts?.skipDocs ? Promise.resolve([] as ScannedDoc[]) : loadMockupDocs(),
  ]);

  const openTasks: MockupTask[] = [];
  const doneTasks: MockupTask[] = [];
  const fileMap = new Map<string, ScannedFileRef>();
  const taskMap = new Map<string, MockupTask>();
  const docsByTaskId = new Map<string, { path: string; content: string }[]>();

  const register = (res: { task: MockupTask; fileRefs: ScannedFileRef[]; matchedDocs: ScannedDoc[] } | null) => {
    if (!res) return;
    if (res.task.done) doneTasks.push(res.task);
    else openTasks.push(res.task);
    taskMap.set(res.task.id, res.task);
    for (const ref of res.fileRefs) {
      fileMap.set(ref.file.id, ref);
    }
    if (!opts?.skipDocs) {
      const matched = res.matchedDocs;
      if (matched.length > 0) {
        docsByTaskId.set(
          res.task.id,
          matched.map((d) => ({ path: d.relDisplay, content: d.content })),
        );
      }
    }
  };

  async function scanContainer(containerAbs: string, relPrefix: string, done: boolean) {
    let entries;
    try {
      entries = await readdir(containerAbs, { withFileTypes: true });
    } catch {
      return;
    }
    await Promise.all(
      entries.map(async (ent) => {
        if (!isReviewDirectory(ent)) return;
        if (!done && ent.name === "Completed") return;
        const dirAbs = path.join(containerAbs, ent.name);
        const relPosix = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;

        const direct = await scanSingleTaskDir({
          realRoot,
          dirAbs,
          relPosix,
          name: ent.name,
          group: null,
          done,
          docs,
          reviewStore,
        });
        if (direct) {
          register(direct);
          return;
        }

        let subEntries;
        try {
          const realGroupDir = await realpath(/*turbopackIgnore: true*/ dirAbs);
          if (!isPathInsideRoot(realRoot, realGroupDir)) return;
          subEntries = await readdir(realGroupDir, { withFileTypes: true });
        } catch {
          return;
        }
        await Promise.all(
          subEntries.map(async (sub) => {
            if (!isReviewDirectory(sub)) return;
            const subAbs = path.join(dirAbs, sub.name);
            const subRel = `${relPosix}/${sub.name}`;
            const child = await scanSingleTaskDir({
              realRoot,
              dirAbs: subAbs,
              relPosix: subRel,
              name: sub.name,
              group: ent.name,
              done,
              docs,
              reviewStore,
            });
            register(child);
          }),
        );
      }),
    );
  }

  await scanContainer(realRoot, "", false);

  const completedEnt = topEntries.find((e) => !e.isSymbolicLink() && e.isDirectory() && e.name === "Completed");
  if (completedEnt && !opts?.openOnly) {
    const completedAbs = path.join(realRoot, completedEnt.name);
    try {
      const realCompleted = await realpath(completedAbs);
      if (isPathInsideRoot(realRoot, realCompleted)) {
        await scanContainer(realCompleted, "Completed", true);
      }
    } catch {
      /* ignore */
    }
  }

  const entered = await readEnteredTimes();
  for (const ref of fileMap.values()) {
    const at = ref.done ? entered.get(ref.dirAbsPath.normalize("NFC")) : undefined;
    const task = at ? taskMap.get(ref.taskId) : undefined;
    if (task) task.enteredMs = at;
  }

  // Sort newest first
  openTasks.sort((a, b) => b.latestMtimeMs - a.latestMtimeMs);
  doneTasks.sort((a, b) => b.latestMtimeMs - a.latestMtimeMs);

  const result: UiLabScanResult = {
    realRoot,
    openTasks,
    doneTasks,
    doneCount: opts?.openOnly && completedEnt ? await countCompleted(path.join(realRoot, completedEnt.name)) : doneTasks.length,
    allTasks: [...openTasks, ...doneTasks],
    fileMap,
    taskMap,
    docsByTaskId,
  };
  FILE_INDEX_CACHE.set(realRoot, { realRoot, fileMap, at: Date.now() });
  return result;
}

const listCache = new Map<string, { expires: number; reviewsMtime: number; result: Promise<UiLabScanResult> }>();

export async function listMockups(openOnly: boolean) {
  const reviewsMtime = await stat(path.join(getMockupStudioDir(), "reviews.json")).then(s => s.mtimeMs, () => 0);
  const key = JSON.stringify([getUiLabDir(), getMockupStudioDir(), openOnly]);
  const cached = listCache.get(key);
  if (cached && cached.reviewsMtime === reviewsMtime && cached.expires > Date.now()) return cached.result;
  const entry = { expires: Infinity, reviewsMtime, result: scanUiLab({ openOnly }) };
  listCache.set(key, entry);
  entry.result.then(() => { entry.expires = Date.now() + 3000; }, () => {
    if (listCache.get(key) === entry) listCache.delete(key);
  });
  return entry.result;
}

type FileIndex = { realRoot: string; fileMap: Map<string, ScannedFileRef>; at: number };
const shared = globalThis as typeof globalThis & {
  mockupIndexes?: Map<string, FileIndex>;
  mockupIndexReads?: Map<string, Promise<UiLabScanResult>>;
};
const FILE_INDEX_CACHE = shared.mockupIndexes ??= new Map();
const indexReads = shared.mockupIndexReads ??= new Map();
const FILE_INDEX_TTL_MS = 30_000;

export async function resolveMockupFile(opts: {
  fileId: string;
  uiLabDir?: string;
  studioDir?: string;
}): Promise<{ realFile: string; file: MockupFile } | null> {
  if (!isValidOpaqueId(opts.fileId)) return null;
  const rawRoot = getUiLabDir(opts.uiLabDir);
  let realRoot: string;
  try {
    realRoot = await realpath(/*turbopackIgnore: true*/ rawRoot);
  } catch {
    throw new UiLabUnavailableError("Không đọc được thư mục UI Lab (OneDrive hoặc ổ đĩa chưa sẵn sàng).");
  }

  let cached = FILE_INDEX_CACHE.get(realRoot);
  if (!cached || Date.now() - cached.at > FILE_INDEX_TTL_MS || !cached.fileMap.has(opts.fileId)) {
    let pending = indexReads.get(realRoot);
    if (!pending) {
      pending = scanUiLab({ uiLabDir: opts.uiLabDir, studioDir: opts.studioDir, skipDocs: true });
      indexReads.set(realRoot, pending);
      const release = () => indexReads.delete(realRoot);
      pending.then(release, release);
    }
    const scan = await pending;
    cached = { realRoot: scan.realRoot, fileMap: scan.fileMap, at: Date.now() };
  }

  const ref = cached.fileMap.get(opts.fileId);
  if (!ref) return null;
  try {
    const st = await lstat(ref.absPath);
    if (st.isSymbolicLink() || !st.isFile()) return null;
    const realFile = await realpath(/*turbopackIgnore: true*/ ref.absPath);
    if (!isPathInsideRoot(cached.realRoot, realFile)) return null;
    return { realFile, file: { ...ref.file, mtimeMs: st.mtimeMs, sizeBytes: st.size } };
  } catch {
    return null;
  }
}

export async function readMockupFileBuffer(opts: Parameters<typeof resolveMockupFile>[0]) {
  const source = await resolveMockupFile(opts);
  if (!source) return null;
  return { buffer: await readFile(source.realFile), file: source.file };
}

export interface RenamedMockupFile {
  from: string;
  to: string;
}

export type RenameApprovalResult =
  | { ok: true; task: MockupTask; file: MockupFile; previousName: string; renamedFiles: RenamedMockupFile[] }
  | { ok: false; status: number; code: string; error: string };

async function appendMockupLogEvent(entry: Record<string, unknown>, studioDirOverride?: string): Promise<void> {
  if (!studioDirOverride && !process.env.STUDIO_DIR) {
    await logEvent(entry);
    return;
  }
  const dir = getMockupStudioDir(studioDirOverride);
  await mkdir(dir, { recursive: true }).catch(() => undefined);
  await appendFile(path.join(dir, "log.jsonl"), `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`).catch(
    () => undefined,
  );
}

export function logMockupReply(
  op: "mockup_reply" | "mockup_reply_prepared",
  taskId: string, actor: MockupActor, choice: ReplyChoice, reasons: ReplyReason[],
) {
  // One S5 folder per decision. Its opaque ID survives file replacement and approval renames.
  return appendMockupLogEvent({
    op, ok: true, by: actor.who, via: actor.via, taskId, decisionId: taskId, choice, reasons,
  });
}

/**
 * What User judged, copied into the review itself. Folders move to Completed or get deleted, and the task id is a
 * hash of the path, so a link worked out later is lost.
 */
async function reviewEvidence(task: MockupTask | undefined, fileName: string, wholeTask: boolean) {
  if (!task) return {};
  const folder = task.group ? `${task.group}/${task.name}` : task.name;
  const notes = matchDocsForTask(task.name, await loadMockupDocs());
  const specimenIds = [...new Set(notes.flatMap((n) => idsForFile(parseDeclaration(n.content), fileName, { wholeTask })))];
  return { folder, ...(specimenIds.length ? { specimenIds } : {}) };
}

/**
 * Add or remove the `_Selected-` prefix in the same directory.
 * Unless selecting a single variant, approving an `.html` adds `_Selected-` to every mockup file in the folder
 * (skipping files that already have the prefix) and logs each renamed file to `.studio/log.jsonl`.
 * Unapproving an `.html` file only removes `_Selected-` from that `.html` file.
 * Enforces:
 * - Only inside realRoot (no path escape, no symlinks);
 * - Not in Completed;
 * - `expectedName` matches disk name by NFC (returns 409 if externally modified);
 * - Preserves original disk bytes (NFD/NFC) on rename;
 * - Refuses to overwrite if any target file already exists (returns 409 before renaming).
 */
export async function renameMockupFileApproval(opts: {
  /** A reply selects one variant, even when the chosen mockup is HTML. */
  singleVariant?: boolean;
  fileId: string;
  approve: boolean;
  expectedName: string;
  actor: MockupActor;
  uiLabDir?: string;
  studioDir?: string;
}): Promise<RenameApprovalResult> {
  if (!isValidOpaqueId(opts.fileId)) {
    return { ok: false, status: 400, code: "invalid_id", error: "Mã file không hợp lệ." };
  }
  const scan = await scanUiLab({ uiLabDir: opts.uiLabDir, studioDir: opts.studioDir, skipDocs: true });
  const ref = scan.fileMap.get(opts.fileId);
  if (!ref) {
    return { ok: false, status: 404, code: "not_found", error: "Không tìm thấy file trong UI Lab (có thể đã bị đổi tên)." };
  }
  if (ref.done) {
    return { ok: false, status: 403, code: "completed_readonly", error: "Việc đã xong: chỉ xem, không đổi tên file." };
  }

  const rawName = ref.file.name;
  if (!sameFilenameNfc(rawName, opts.expectedName)) {
    return {
      ok: false,
      status: 409,
      code: "name_conflict",
      error: "Tên file trên ổ đĩa đã thay đổi. Đang tải lại danh sách.",
    };
  }

  const expandFolder = opts.approve && !opts.singleVariant && ref.file.type === "html";
  const candidateRefs: ScannedFileRef[] = [ref];
  if (opts.singleVariant && opts.approve) {
    const task = scan.taskMap.get(ref.taskId);
    const variants = task ? replyVariants(task) : [];
    if (!variants.some(file => file?.id === ref.file.id)) {
      return { ok: false, status: 409, code: "invalid_variant", error: "Không xác định được bản đã chọn. Hãy tải lại danh sách." };
    }
    const previous = variants.find(file => file?.approved && file.id !== ref.file.id);
    const other = previous && scan.fileMap.get(previous.id);
    if (other) candidateRefs.push(other);
  }
  if (expandFolder) {
    const task = scan.taskMap.get(ref.taskId);
    if (task) {
      for (const f of [...task.files, ...(task.hiddenFiles ?? [])]) {
        if (f.id === ref.file.id) continue;
        const siblingRef = scan.fileMap.get(f.id);
        if (siblingRef) candidateRefs.push(siblingRef);
      }
    }
  }

  interface PlannedRename {
    rawName: string;
    nextRawName: string;
    sourceReal: string;
    targetAbs: string;
  }

  const planned: PlannedRename[] = [];
  const seenTargets = new Set<string>();

  for (const item of candidateRefs) {
    const itemRawName = item.file.name;
    const mark = opts.approve && (!opts.singleVariant || item === ref);
    const itemNextRawName = mark ? addSelectedPrefix(itemRawName) : removeSelectedPrefix(itemRawName);
    if (itemNextRawName === itemRawName) continue;

    // Strict containment verification on source and target
    const sourceReal = await realpath(item.absPath);
    if (!isPathInsideRoot(scan.realRoot, sourceReal)) {
      return { ok: false, status: 403, code: "path_escape", error: "Đường dẫn nằm ngoài UI Lab." };
    }
    const sourceLstat = await lstat(item.absPath);
    if (sourceLstat.isSymbolicLink()) {
      return { ok: false, status: 403, code: "symlink_blocked", error: "Không đổi tên symlink." };
    }

    const parentReal = await realpath(item.dirAbsPath);
    if (!isPathInsideRoot(scan.realRoot, parentReal)) {
      return { ok: false, status: 403, code: "path_escape", error: "Thư mục nằm ngoài UI Lab." };
    }

    // Ensure nextRawName has no path separators
    if (itemNextRawName.includes("/") || itemNextRawName.includes("\\") || itemNextRawName.includes("\0")) {
      return { ok: false, status: 400, code: "invalid_name", error: "Tên file đích không hợp lệ." };
    }

    const targetAbs = path.join(parentReal, itemNextRawName);
    if (path.dirname(targetAbs) !== parentReal || !isPathInsideRoot(scan.realRoot, targetAbs)) {
      return { ok: false, status: 403, code: "path_escape", error: "Đích đổi tên vượt khỏi thư mục." };
    }

    // Never overwrite an existing destination file
    const targetExists =
      seenTargets.has(targetAbs) ||
      (await lstat(targetAbs).then(
        () => true,
        (err: NodeJS.ErrnoException) => err.code !== "ENOENT",
      ));
    if (targetExists) {
      return {
        ok: false,
        status: 409,
        code: "target_exists",
        error: `File đích “${itemNextRawName.normalize("NFC")}” đã tồn tại, không ghi đè.`,
      };
    }

    seenTargets.add(targetAbs);
    planned.push({ rawName: itemRawName, nextRawName: itemNextRawName, sourceReal, targetAbs });
  }

  if (planned.length === 0) {
    // Already in desired state
    const updatedScan = await scanUiLab({ uiLabDir: opts.uiLabDir, studioDir: opts.studioDir });
    const updatedTask = updatedScan.taskMap.get(ref.taskId);
    if (!updatedTask) return { ok: false, status: 404, code: "not_found", error: "Không tìm thấy việc." };
    return { ok: true, task: updatedTask, file: ref.file, previousName: rawName, renamedFiles: [] };
  }

  const completed: PlannedRename[] = [];
  try {
    for (const step of planned) {
      await rename(step.sourceReal, step.targetAbs);
      completed.push(step);
    }
    FILE_INDEX_CACHE.delete(scan.realRoot);
  } catch (e) {
    for (let i = completed.length - 1; i >= 0; i--) {
      await rename(completed[i].targetAbs, completed[i].sourceReal).catch(() => undefined);
    }
    FILE_INDEX_CACHE.delete(scan.realRoot);
    const msg = e instanceof Error ? e.message : "Lỗi đổi tên file";
    return {
      ok: false,
      status: 500,
      code: "rename_failed",
      error: `Không đổi tên được file (OneDrive có thể đang khoá): ${msg}`,
    };
  }

  const primaryNextRawName = opts.approve ? addSelectedPrefix(rawName) : removeSelectedPrefix(rawName);
  const nowIso = new Date().toISOString();
  const what =
    expandFolder && completed.length > 1
      ? `duyệt ${ref.file.code} (cả thư mục, ${completed.length} file)`
      : `${opts.approve ? "duyệt" : "bỏ duyệt"} ${ref.file.code}`;

  // The clicked file names the version; approving an HTML renames the whole folder but still picks that one.
  const evidence = await reviewEvidence(scan.taskMap.get(ref.taskId), rawName, false);
  await mutateReviewsStore((store) => {
    const cur: MockupTaskReviewState = store.tasks[ref.taskId] ?? { requests: [], answers: {}, log: [] };
    if (opts.approve) {
      cur.resolvedAt = nowIso;
    }
    const entry: MockupLogEntry = {
      id: randomUUID(),
      who: opts.actor.who,
      via: opts.actor.via,
      ...(opts.actor.login ? { login: opts.actor.login } : {}),
      what,
      at: nowIso,
      text: "",
      ...evidence,
    };
    cur.log = [entry, ...cur.log].slice(0, 60);
    store.tasks[ref.taskId] = cur;
  }, opts.studioDir);

  const renamedFiles: RenamedMockupFile[] = completed.map((step) => ({
    from: step.rawName.normalize("NFC"),
    to: step.nextRawName.normalize("NFC"),
  }));

  for (const item of renamedFiles) {
    await appendMockupLogEvent(
      {
        op: item.to.startsWith(SELECTED_PREFIX) ? "mockup_approve" : "mockup_unapprove",
        ok: true,
        by: opts.actor.who,
        via: opts.actor.via,
        ...(opts.actor.login ? { login: opts.actor.login } : {}),
        taskId: ref.taskId,
        from: item.from,
        to: item.to,
      },
      opts.studioDir,
    );
  }

  const freshScan = await scanUiLab({ uiLabDir: opts.uiLabDir, studioDir: opts.studioDir });
  const updatedTask = freshScan.taskMap.get(ref.taskId);
  const updatedFile = updatedTask && [...updatedTask.files, ...(updatedTask.hiddenFiles ?? [])].find((f) => sameFilenameNfc(f.name, primaryNextRawName));
  if (!updatedTask || !updatedFile) {
    return { ok: false, status: 500, code: "reload_failed", error: "Đã đổi tên nhưng không đọc lại được file." };
  }
  return { ok: true, task: updatedTask, file: updatedFile, previousName: rawName, renamedFiles };
}

export async function addMockupChangeRequest(opts: {
  taskId: string;
  scope: "file" | "task";
  fileName?: string;
  text: string;
  actor: MockupActor;
  uiLabDir?: string;
  studioDir?: string;
}): Promise<{ ok: true; request: MockupChangeRequest; task: MockupTask } | { ok: false; status: number; error: string }> {
  if (!isValidOpaqueId(opts.taskId)) return { ok: false, status: 400, error: "Mã việc không hợp lệ." };
  const cleanText = opts.text.trim().slice(0, 2000);
  if (!cleanText) return { ok: false, status: 400, error: "Nhập ghi chú cần sửa." };

  const scan = await scanUiLab({ uiLabDir: opts.uiLabDir, studioDir: opts.studioDir, skipDocs: true });
  const task = scan.taskMap.get(opts.taskId);
  if (!task) return { ok: false, status: 404, error: "Không tìm thấy việc." };
  if (task.done) return { ok: false, status: 403, error: "Việc đã xong: chỉ xem." };

  const targetFile =
    opts.scope === "file" && opts.fileName
      ? task.files.find((f) => sameFilenameNfc(f.name, opts.fileName!))
      : undefined;

  const nowIso = new Date().toISOString();
  const reqItem: MockupChangeRequest = {
    id: randomUUID(),
    scope: opts.scope,
    ...(targetFile ? { fileName: targetFile.name } : {}),
    text: cleanText,
    who: opts.actor.who,
    via: opts.actor.via,
    ...(opts.actor.login ? { login: opts.actor.login } : {}),
    at: nowIso,
  };

  const evidence = await reviewEvidence(task, targetFile?.name ?? "", !targetFile);
  await mutateReviewsStore((store) => {
    const cur: MockupTaskReviewState = store.tasks[opts.taskId] ?? { requests: [], answers: {}, log: [] };
    cur.requests = [reqItem, ...cur.requests].slice(0, 40);
    const what = `yêu cầu sửa ${opts.scope === "task" || !targetFile ? "cả việc" : targetFile.code}`;
    cur.log = [
      {
        id: reqItem.id,
        who: opts.actor.who,
        via: opts.actor.via,
        ...(opts.actor.login ? { login: opts.actor.login } : {}),
        what,
        at: nowIso,
        text: cleanText,
        ...evidence,
      },
      ...cur.log,
    ].slice(0, 60);
    store.tasks[opts.taskId] = cur;
  }, opts.studioDir);

  const fresh = await scanUiLab({ uiLabDir: opts.uiLabDir, studioDir: opts.studioDir });
  const updatedTask = fresh.taskMap.get(opts.taskId);
  if (!updatedTask) return { ok: false, status: 404, error: "Không đọc lại được việc." };
  return { ok: true, request: reqItem, task: updatedTask };
}

export async function removeMockupChangeRequest(opts: {
  taskId: string;
  requestId: string;
  uiLabDir?: string;
  studioDir?: string;
}): Promise<{ ok: true; task: MockupTask } | { ok: false; status: number; error: string }> {
  if (!isValidOpaqueId(opts.taskId) || !opts.requestId) {
    return { ok: false, status: 400, error: "Thiếu mã yêu cầu." };
  }
  await mutateReviewsStore((store) => {
    const cur = store.tasks[opts.taskId];
    if (!cur) return;
    cur.requests = cur.requests.filter((r) => r.id !== opts.requestId);
    cur.log = cur.log.filter((g) => g.id !== opts.requestId);
    store.tasks[opts.taskId] = cur;
  }, opts.studioDir);

  const fresh = await scanUiLab({ uiLabDir: opts.uiLabDir, studioDir: opts.studioDir });
  const updatedTask = fresh.taskMap.get(opts.taskId);
  if (!updatedTask) return { ok: false, status: 404, error: "Không tìm thấy việc." };
  return { ok: true, task: updatedTask };
}

export async function saveMockupAnswer(opts: {
  taskId: string;
  questionId: string;
  optionIndex: number | null;
  customAnswer?: string;
  actor: MockupActor;
  uiLabDir?: string;
  studioDir?: string;
}): Promise<{ ok: true; task: MockupTask } | { ok: false; status: number; error: string }> {
  if (!isValidOpaqueId(opts.taskId) || !/^q-\d+$/.test(opts.questionId)) {
    return { ok: false, status: 400, error: "Mã câu hỏi không hợp lệ." };
  }
  const scan = await scanUiLab({ uiLabDir: opts.uiLabDir, studioDir: opts.studioDir, skipDocs: true });
  const task = scan.taskMap.get(opts.taskId);
  if (!task) return { ok: false, status: 404, error: "Không tìm thấy việc." };
  if (task.done) return { ok: false, status: 403, error: "Việc đã xong: chỉ xem." };

  const nowIso = new Date().toISOString();
  await mutateReviewsStore((store) => {
    const cur: MockupTaskReviewState = store.tasks[opts.taskId] ?? { requests: [], answers: {}, log: [] };
    cur.answers[opts.questionId] = {
      optionIndex: typeof opts.optionIndex === "number" ? opts.optionIndex : null,
      ...(typeof opts.customAnswer === "string" ? { customAnswer: opts.customAnswer.slice(0, 1000) } : {}),
      at: nowIso,
      who: opts.actor.who,
    };
    store.tasks[opts.taskId] = cur;
  }, opts.studioDir);

  const fresh = await scanUiLab({ uiLabDir: opts.uiLabDir, studioDir: opts.studioDir });
  const updatedTask = fresh.taskMap.get(opts.taskId);
  if (!updatedTask) return { ok: false, status: 404, error: "Không đọc lại được việc." };
  return { ok: true, task: updatedTask };
}
