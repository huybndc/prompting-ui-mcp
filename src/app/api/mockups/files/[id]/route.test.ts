import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { scanUiLab } from "@/lib/mockups-store";
import { GET } from "./route";

const tempDirs: string[] = [];

afterEach(async () => {
  vi.unstubAllEnvs();
  while (tempDirs.length > 0) await rm(tempDirs.pop()!, { recursive: true, force: true });
});

async function setup() {
  const uiLab = await mkdtemp(path.join(os.tmpdir(), "uilab-file-"));
  const studioDir = await mkdtemp(path.join(os.tmpdir(), "studio-file-"));
  tempDirs.push(uiLab, studioDir);
  vi.stubEnv("UI_LAB_DIR", uiLab);
  vi.stubEnv("STUDIO_DIR", studioDir);
  const taskDir = path.join(uiLab, "Cache HTML (11-12)");
  await mkdir(taskDir, { recursive: true });
  const htmlPath = path.join(taskDir, "laptop-01-màn chính.html");
  await writeFile(htmlPath, "<h1>A</h1>");
  const scan = await scanUiLab({ uiLabDir: uiLab, studioDir, skipDocs: true });
  const file = scan.openTasks[0].files.find((f) => f.type === "html")!;
  return { htmlPath, file };
}

function get(id: string, etag?: string) {
  const headers: Record<string, string> = { host: "localhost:3000" };
  if (etag) headers["if-none-match"] = etag;
  return GET(new Request(`http://localhost:3000/api/mockups/files/${id}`, { headers }), {
    params: Promise.resolve({ id }),
  });
}

describe("GET /api/mockups/files/[id] for HTML", () => {
  it("revalidates with no-cache, answers 304 on a matching etag and keeps the sandbox CSP", async () => {
    const { file } = await setup();
    const first = await get(file.id);
    expect(first.status).toBe(200);
    expect(first.headers.get("cache-control")).toBe("private, no-cache");
    const etag = first.headers.get("etag")!;
    expect(etag).toBeTruthy();
    expect(await first.text()).toBe("<h1>A</h1>");

    const again = await get(file.id, etag);
    expect(again.status).toBe(304);
    expect(again.headers.get("etag")).toBe(etag);
    expect(again.headers.get("content-security-policy")).toContain("sandbox allow-scripts");
    expect(await again.text()).toBe("");

    const listed = await get(file.id, `W/"other", ${etag}`);
    expect(listed.status).toBe(304);
  });

  it("sends the new content when the file changed on disk", async () => {
    const { htmlPath, file } = await setup();
    const etag = (await get(file.id)).headers.get("etag")!;
    await writeFile(htmlPath, "<h1>B changed</h1>");
    const later = new Date(Date.now() + 5000);
    await utimes(htmlPath, later, later);
    const res = await get(file.id, etag);
    expect(res.status).toBe(200);
    expect(res.headers.get("etag")).not.toBe(etag);
    expect(await res.text()).toBe("<h1>B changed</h1>");
  });
});
