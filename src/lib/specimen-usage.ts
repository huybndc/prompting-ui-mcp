import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

/** How many times agents opened each id with ui_get, from `.studio/log.jsonl` lines. */
export function countUiGets(logText: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const line of logText.split("\n")) {
    if (!line.includes('"ui_get"')) continue;
    try {
      const e = JSON.parse(line) as { tool?: string; id?: unknown; ok?: boolean };
      if (e.tool === "ui_get" && e.ok !== false && typeof e.id === "string") counts[e.id] = (counts[e.id] ?? 0) + 1;
    } catch {
      // A torn line must not hide the other counts.
    }
  }
  return counts;
}

export async function readSpecimenUsage(): Promise<Record<string, number>> {
  const dir = process.env.STUDIO_DIR || path.join(process.cwd(), ".studio");
  try {
    return countUiGets(await readFile(path.join(dir, "log.jsonl"), "utf8"));
  } catch {
    return {};
  }
}
