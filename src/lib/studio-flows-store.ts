import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import {
  parseAppFlowFile,
  parsePatternReadme,
  type AppFlowSpec,
  type StudioFlowsPayload,
} from "./studio-flows";

const FLOWS_DIR = process.env.STUDIO_FLOWS_DIR || path.join(process.cwd(), "docs", "flows");
const PATTERNS_DIR = path.join(FLOWS_DIR, "patterns");

export async function loadStudioFlows(): Promise<StudioFlowsPayload> {
  const patternReadme = await readFile(path.join(PATTERNS_DIR, "README.md"), "utf8").catch(() => "");
  const patternFiles = (await readdir(PATTERNS_DIR).catch(() => [] as string[]))
    .filter((f) => f.endsWith(".md") && f.toLowerCase() !== "readme.md");

  const patternDocs: Record<string, string> = {};
  await Promise.all(
    patternFiles.map(async (f) => {
      const slug = f.replace(/\.md$/i, "");
      patternDocs[slug] = await readFile(path.join(PATTERNS_DIR, f), "utf8").catch(() => "");
    }),
  );

  const patterns = parsePatternReadme(patternReadme, patternDocs);

  const appFiles = (await readdir(FLOWS_DIR).catch(() => [] as string[]))
    .filter((f) => f.endsWith(".md") && f.toLowerCase() !== "readme.md")
    .sort();

  const flows: AppFlowSpec[] = [];
  for (const f of appFiles) {
    const md = await readFile(path.join(FLOWS_DIR, f), "utf8").catch(() => "");
    flows.push(...parseAppFlowFile(md, `docs/flows/${f}`, patterns));
  }

  return { patterns, flows };
}
