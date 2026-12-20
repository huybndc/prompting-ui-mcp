import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { discoverProjects } from "./project-scan";

let tmpDir = "";

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "prompting-scan-test-"));
});

afterEach(async () => {
  if (tmpDir) await fs.rm(tmpDir, { recursive: true, force: true });
});

async function mk(rel: string, content?: string) {
  const full = path.join(tmpDir, rel);
  if (content === undefined) {
    await fs.mkdir(full, { recursive: true });
  } else {
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content, "utf8");
  }
}

describe("discoverProjects", () => {
  it("finds depth-1 and depth-2 repos and skips ignored folders", async () => {
    await mk("Prompting/package.json", JSON.stringify({ dependencies: { next: "16.0.0", tailwindcss: "4.0.0" }, devDependencies: { typescript: "5.8.0" } }));
    await mk("Prompting/AGENTS.md", "# Prompting");
    await mk("Desk_App/AGENTS.md", "# Desk");
    await mk("Desk_App/app/package.json", "{}");
    await mk("examples/Notes_App/.git");
    await mk("examples/Notes_App/CLAUDE.md", "# Notes");
    await mk("examples/Notes_App.worktrees/wt1/.git");
    await mk("VoiceApp/README.md", "# VoiceApp");
    await mk("Secret/AGENTS.md", "top secret");
    await mk("Storage/package.json", "{}");
    await mk("claude-archive/README.md", "old");
    await mk("node_modules/foo/package.json", "{}");
    await mk(".hidden/package.json", "{}");
    await mk("EmptyFolder");

    const { projects } = await discoverProjects(tmpDir);
    const names = projects.map((p) => p.name);

    expect(names).toEqual(["Desk", "Notes", "Prompting", "VoiceApp"]);
    expect(names).not.toContain("Secret");
    expect(names).not.toContain("Storage");
    expect(names).not.toContain("claude-archive");
    expect(names).not.toContain("node_modules");
    expect(names).not.toContain("EmptyFolder");
    expect(names).not.toContain("app");

    const prompting = projects.find((p) => p.name === "Prompting");
    expect(prompting?.hasDocs).toBe(true);
    expect(prompting?.stack).toBe("Next.js · TS · Tailwind");
    expect(prompting?.relPath).toBe("Prompting");

    const notes = projects.find((p) => p.name === "Notes");
    expect(notes?.relPath).toBe("examples/Notes_App");
    expect(notes?.dirName).toBe("Notes_App");
  });

  it("returns empty list when root does not exist", async () => {
    const res = await discoverProjects(path.join(tmpDir, "missing-root"));
    expect(res.projects).toEqual([]);
  });
});
