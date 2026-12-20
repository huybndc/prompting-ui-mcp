import "server-only";
import { readFile, readdir, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { getUiLabDir } from "./mockups-store";
import { htmlFileName } from "./studio";

/** Optional launcher integration. */
export const LAUNCHER_PROJECTS = process.env.LAUNCHER_PROJECTS || "";
export const LAUNCHER_ENGINE = process.env.LAUNCHER_ENGINE || "";

export type LauncherProject = { name: string; port?: number; dir?: string };

export async function readLauncher(): Promise<LauncherProject[]> {
  try {
    const data = JSON.parse(await readFile(LAUNCHER_PROJECTS, "utf8"));
    if (!Array.isArray(data?.projects)) return [];
    return data.projects
      .filter((p: unknown): p is Record<string, unknown> => !!p && typeof (p as { name?: unknown }).name === "string")
      .map((p: Record<string, unknown>) => ({
        name: p.name as string,
        port: Number.isInteger(p.port) ? (p.port as number) : undefined,
        dir: typeof p.dir === "string" && p.dir.startsWith("/") ? (p.dir as string) : undefined,
      }));
  } catch {
    return [];
  }
}

const fold = (s: string) => s.normalize("NFC").trim().toLowerCase();

/** Launcher entry whose name is the studio app name (case-insensitive). Only these can be opened from Prompting. */
export function launcherFor(projects: LauncherProject[], app: string): LauncherProject | undefined {
  return projects.find((p) => fold(p.name) === fold(app));
}

/** Any HTTP answer counts as up; refused or slow (>timeoutMs) counts as down. */
export async function isOriginUp(origin: string, timeoutMs = 1200): Promise<boolean> {
  try {
    const res = await fetch(origin, { method: "GET", redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
    void res.body?.cancel().catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

/** Folders whose .html files Prompting may serve: UI Lab and the Launcher projects' repos. */
export async function servableRoots(projects?: LauncherProject[]): Promise<string[]> {
  const list = [getUiLabDir(), ...(projects ?? (await readLauncher())).map((p) => p.dir).filter((d): d is string => !!d)];
  const out: string[] = [];
  for (const d of list) {
    const real = await realpath(d).catch(() => null);
    if (real && !out.includes(real)) out.push(real);
  }
  return out;
}

const inside = (root: string, p: string) => p === root || p.startsWith(root.endsWith(path.sep) ? root : root + path.sep);

/** Real path of `p` when it exists and lies inside one of `roots`, else null. */
export async function servablePath(p: string, roots: string[]): Promise<string | null> {
  const real = await realpath(p).catch(() => null);
  if (!real || !roots.some((r) => inside(r, real))) return null;
  const st = await stat(real).catch(() => null);
  return st?.isFile() ? real : null;
}

const SKIP = new Set(["node_modules", ".git", ".next", "dist", "build", ".venv", "__pycache__", ".cache", "coverage"]);
type Found = { file: string; mtimeMs: number };

async function walk(dir: string, depth: number, out: Map<string, Found[]>) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const e of entries) {
    if (e.isSymbolicLink()) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (depth > 0 && !SKIP.has(e.name) && !e.name.startsWith(".")) await walk(full, depth - 1, out);
      continue;
    }
    if (!e.isFile() || !/\.html?$/i.test(e.name)) continue;
    const key = e.name.normalize("NFC").replace(/^_Selected-/, "");
    const st = await stat(full).catch(() => null);
    if (st) out.set(key, [...(out.get(key) ?? []), { file: full, mtimeMs: st.mtimeMs }]);
  }
}

let cache: { at: number; key: string; hits: Promise<Map<string, Found[]>> } | null = null;

/** Every .html under the servable roots by name; one scan serves 30 s of lookups. */
async function htmlIndex(roots: string[]): Promise<Map<string, Found[]>> {
  const key = roots.join("|");
  if (cache && cache.key === key && Date.now() - cache.at < 30_000) return cache.hits;
  const hits = (async () => {
    const out = new Map<string, Found[]>();
    const uiLab = await realpath(getUiLabDir()).catch(() => null);
    for (const r of roots) await walk(r, r === uiLab ? 4 : 3, out);
    return out;
  })();
  cache = { at: Date.now(), key, hits };
  return hits;
}

/**
 * Finds a static mockup on disk by its file name (also after User's approval renamed it `_Selected-…`).
 * Several hits: one under a folder named after the app wins, then the newest.
 */
export async function findHtmlFile(app: string, url: string, projects?: LauncherProject[]): Promise<string | null> {
  const name = htmlFileName(url);
  if (!name) return null;
  const roots = await servableRoots(projects ?? (await readLauncher()));
  const list = (await htmlIndex(roots)).get(name) ?? [];
  if (!list.length) return null;
  const tag = `${path.sep}${fold(app)}${path.sep}`;
  const sorted = [...list].sort(
    (a, b) => Number(fold(b.file).includes(tag)) - Number(fold(a.file).includes(tag)) || b.mtimeMs - a.mtimeMs,
  );
  return sorted[0].file;
}

/** Folder of a served file, packed into one URL segment so relative assets (img/a.png) resolve beside it. */
export const dirToken = (dir: string) => Buffer.from(dir, "utf8").toString("base64url");
export const tokenToDir = (token: string) => {
  try {
    const dir = Buffer.from(token, "base64url").toString("utf8");
    return path.isAbsolute(dir) ? dir : null;
  } catch {
    return null;
  }
};

/** Same-origin iframe src for a file on disk, keeping the saved query and hash. */
export function fileSrc(file: string, savedUrl: string): string {
  let tail = "";
  try {
    const u = new URL(savedUrl);
    tail = `${u.search}${u.hash}`;
  } catch {
    /* typed by hand */
  }
  return `/api/studio/live/f/${dirToken(path.dirname(file))}/${encodeURIComponent(path.basename(file))}${tail}`;
}
