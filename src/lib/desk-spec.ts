import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

/** Matches Desk's SPEC_APPEND_MAX_CHARS. */
export const SPEC_BLOCK_MAX = 20_000;

export type SpecAppendResult = { ok: true; path: string } | { ok: false; status: number; error: string };

// Server-owned target: the browser never names this path. Desk's SPEC panel reads <dir>/SPEC.md.
function specDir(): string {
  return process.env.DESK_SPEC_DIR || path.join(os.homedir(), "projects", "Desk_App");
}

/** Appends one block to the shared SPEC.md, separated by a blank line. Never overwrites. */
export async function appendDeskSpec(block: string, dir = specDir()): Promise<SpecAppendResult> {
  if (block.length > SPEC_BLOCK_MAX) return { ok: false, status: 413, error: "Prompt quá dài cho SPEC.md của Desk" };

  const stat = await fs.stat(/*turbopackIgnore: true*/ dir).catch(() => null);
  if (!stat?.isDirectory()) return { ok: false, status: 404, error: "Không tìm thấy thư mục Desk" };

  const file = path.join(/*turbopackIgnore: true*/ dir, "SPEC.md");
  const existing = await fs.readFile(/*turbopackIgnore: true*/ file, "utf8").catch(() => "");
  const lead = existing === "" || existing.endsWith("\n\n") ? "" : existing.endsWith("\n") ? "\n" : "\n\n";
  try {
    await fs.appendFile(/*turbopackIgnore: true*/ file, `${lead}${block}\n`, "utf8");
  } catch {
    return { ok: false, status: 500, error: "Không ghi được SPEC.md của Desk" };
  }
  return { ok: true, path: file };
}
