import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { DiscoveredProject } from "@/lib/types";

export const IGNORED_PROJECT_DIRS = new Set([
  "Secret",
  "Storage",
  "claude-archive",
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "out",
  "coverage",
  ".turbo",
  ".vercel",
]);

const REPO_MARKERS = new Set([
  ".git",
  "package.json",
  "AGENTS.md",
  "CLAUDE.md",
  "pyproject.toml",
  "Cargo.toml",
  "go.mod",
  "README.md",
]);

const DOC_MARKERS = new Set(["AGENTS.md", "CLAUDE.md"]);

const FRIENDLY_NAMES: Record<string, string> = {
  Notes_App: "Notes",
  Desk_App: "Desk",
  Prompting: "Prompting",
};

export function getProjectsRoot(): string {
  return process.env.PROJECTS_ROOT || path.join(os.homedir(), "projects");
}

function shouldSkipDir(name: string): boolean {
  if (!name || name.startsWith(".")) return true;
  if (IGNORED_PROJECT_DIRS.has(name)) return true;
  if (name.endsWith(".worktrees")) return true;
  return false;
}

async function inspectDir(dirPath: string): Promise<{ isRepo: boolean; hasDocs: boolean; hasPackageJson: boolean }> {
  const entries = await fs.readdir(/*turbopackIgnore: true*/ dirPath, { withFileTypes: true }).catch(() => []);
  let isRepo = false;
  let hasDocs = false;
  let hasPackageJson = false;
  for (const e of entries) {
    if (REPO_MARKERS.has(e.name)) isRepo = true;
    if (DOC_MARKERS.has(e.name) && e.isFile()) hasDocs = true;
    if (e.name === "package.json" && e.isFile()) hasPackageJson = true;
  }
  return { isRepo, hasDocs, hasPackageJson };
}

async function readStackHint(dirPath: string): Promise<string | undefined> {
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dirPath, "package.json"), "utf8");
    const pkg = JSON.parse(raw) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    const tags: string[] = [];
    if ("next" in deps) tags.push("Next.js");
    else if ("vite" in deps) tags.push("Vite");
    else if ("react" in deps) tags.push("React");
    else if ("vue" in deps) tags.push("Vue");
    if ("typescript" in deps) tags.push("TS");
    if ("tailwindcss" in deps) tags.push("Tailwind");
    return tags.length ? tags.slice(0, 3).join(" · ") : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Scan up to depth 2 inside `rootDir` for valid project repos,
 * skipping ignored folders (`Secret`, `Storage`, `claude-archive`, `node_modules`, hidden dirs, `*.worktrees`).
 */
export async function discoverProjects(rootDir: string = getProjectsRoot()): Promise<{ root: string; projects: DiscoveredProject[] }> {
  const realRoot = await fs.realpath(/*turbopackIgnore: true*/ rootDir).catch(() => null);
  if (!realRoot) return { root: rootDir, projects: [] };
  const root: string = realRoot;

  const discovered: DiscoveredProject[] = [];
  const seen = new Set<string>();

  async function walk(currentDir: string, depth: number) {
    const entries = await fs.readdir(/*turbopackIgnore: true*/ currentDir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (shouldSkipDir(entry.name)) continue;

      const fullPath = path.join(/*turbopackIgnore: true*/ currentDir, entry.name);
      const realPath = await fs.realpath(/*turbopackIgnore: true*/ fullPath).catch(() => null);
      if (!realPath) continue;
      if (realPath !== root && !realPath.startsWith(root + path.sep)) continue;
      if (seen.has(realPath)) continue;

      const { isRepo, hasDocs, hasPackageJson } = await inspectDir(realPath);
      if (isRepo) {
        seen.add(realPath);
        const relPath = path.relative(root, realPath).split(path.sep).join("/");
        const stack = hasPackageJson ? await readStackHint(realPath) : undefined;
        discovered.push({
          name: FRIENDLY_NAMES[entry.name] ?? entry.name,
          dirName: entry.name,
          path: realPath,
          relPath,
          hasDocs,
          ...(stack ? { stack } : {}),
        });
      } else if (depth < 2) {
        await walk(realPath, depth + 1);
      }
    }
  }

  await walk(realRoot, 1);

  discovered.sort((a, b) => {
    if (a.hasDocs !== b.hasDocs) return a.hasDocs ? -1 : 1;
    return a.name.localeCompare(b.name, "vi");
  });

  return { root: realRoot, projects: discovered };
}
