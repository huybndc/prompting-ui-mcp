import { execFile } from "node:child_process";
import { readdir, stat } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { DROP_AFTER_DAYS, idleDays, isRealShot, type CleanupItem } from "./mockup-cleanup";
import { SELECTED_PREFIX } from "./mockups";
import { scanUiLab } from "./mockups-store";

/** Shortest age the cleanup view offers. */
const LIST_FROM_DAYS = 7;

type Opts = { uiLabDir?: string; studioDir?: string };

async function walk(dir: string): Promise<{ name: string; size: number; mtimeMs: number }[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const parts = await Promise.all(
    entries.map(async (e) => {
      const abs = path.join(dir, e.name);
      if (e.isDirectory()) return walk(abs);
      if (!e.isFile()) return [];
      const s = await stat(abs);
      return [{ name: e.name, size: s.size, mtimeMs: s.mtimeMs }];
    }),
  );
  return parts.flat();
}

async function doneTasksWithDirs(opts?: Opts) {
  const scan = await scanUiLab({ ...opts, skipDocs: true });
  const dirs = new Map<string, string>();
  for (const ref of scan.fileMap.values()) if (ref.done) dirs.set(ref.taskId, ref.dirAbsPath);
  return { scan, dirs };
}

export async function listCleanup(opts?: Opts): Promise<CleanupItem[]> {
  const { scan, dirs } = await doneTasksWithDirs(opts);
  const now = Date.now();
  const aged = scan.doneTasks.filter((t) => idleDays(t, now) >= LIST_FROM_DAYS && dirs.has(t.id));
  const items = await Promise.all(
    aged.map(async (t): Promise<CleanupItem> => {
      const tree = await walk(dirs.get(t.id)!);
      // Judge "chosen" on the whole tree, like the watchdog does.
      const chosen = t.name.startsWith(SELECTED_PREFIX) || tree.some((f) => f.name.startsWith(SELECTED_PREFIX));
      const idle = idleDays({ ...t, latestMtimeMs: Math.max(t.latestMtimeMs, ...tree.map((f) => f.mtimeMs)) }, now);
      const kept = chosen || tree.some((f) => isRealShot(f.name));
      return {
        id: t.id,
        name: t.name.replace(SELECTED_PREFIX, ""),
        project: t.group ?? t.project,
        idle,
        files: tree.length,
        bytes: tree.reduce((a, f) => a + f.size, 0),
        chosen,
        dropIn: kept ? null : Math.max(0, DROP_AFTER_DAYS - idle),
        thumbs: t.files
          .filter((f) => f.type === "png")
          .sort((a, b) => Number(b.approved) - Number(a.approved))
          .slice(0, 4)
          .map((f) => f.id),
      };
    }),
  );
  return items.filter((i) => i.idle >= LIST_FROM_DAYS).sort((a, b) => b.bytes - a.bytes);
}

/** Send whole Completed task folders to the Windows Recycle Bin through the watchdog, which checks and logs each path. */
export async function discardTasks(ids: string[], opts?: Opts): Promise<number> {
  const { scan, dirs } = await doneTasksWithDirs(opts);
  const targets = ids.map((id) => {
    const dir = dirs.get(id);
    if (!dir) throw new Error("Có việc không còn trong Completed. Tải lại rồi chọn lại.");
    return dir;
  });
  const script = process.env.UI_LAB_GAC;
  if (!script) throw new Error("Cần cấu hình UI_LAB_GAC để dọn mockup.");
  await promisify(execFile)("python3", [script, "--bo", ...targets], {
    env: { ...process.env, UI_LAB_DIR: scan.realRoot },
    timeout: 150_000,
  });
  return targets.length;
}
