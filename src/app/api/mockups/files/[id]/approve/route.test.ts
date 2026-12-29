import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { scanUiLab } from "@/lib/mockups-store";
import { DELETE, POST } from "./route";

// These tests play User's browser. Who counts as User: src/lib/caller.test.ts and tests/write-routes.test.ts.
vi.mock("@/lib/caller", () => ({ whoCalls: async () => "user" }));

const tempDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  vi.unstubAllEnvs();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

function makeRequest(method: "POST" | "DELETE", fileId: string, expectedName: string, singleVariant?: unknown) {
  return new Request(`http://localhost:3000/api/mockups/files/${fileId}/approve`, {
    method,
    headers: {
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "content-type": "application/json",
    },
    body: JSON.stringify({ expectedName, singleVariant }),
  });
}

describe("POST/DELETE /api/mockups/files/[id]/approve", () => {
  async function variants() {
    const uiLab = await makeTempDir("uilab-route-");
    vi.stubEnv("UI_LAB_DIR", uiLab);
    vi.stubEnv("STUDIO_DIR", await makeTempDir("studio-route-"));
    const folder = path.join(uiLab, "Desk (14-12)");
    const names = ["_Selected-laptop-04-Bản 2.png", "laptop-01-So sánh.png", "laptop-03-Bản 1.html"];
    await mkdir(folder);
    for (const name of names) await writeFile(path.join(folder, name), "mockup");
    const task = (await scanUiLab({ skipDocs: true })).openTasks[0];
    const file = (name: string) => task.files.find(f => f.name === name)!;
    return { folder, names, html: file(names[2]), comparison: file(names[1]) };
  }

  it("switches only the selected variant even for HTML and rejects stale names", async () => {
    const { folder, names, html } = await variants();
    const context = { params: Promise.resolve({ id: html.id }) };
    const stale = await POST(makeRequest("POST", html.id, "old.html", true), context);
    expect(stale.status).toBe(409);
    expect((await stale.json()).code).toBe("name_conflict");
    expect((await readdir(folder)).sort()).toEqual(names);
    const response = await POST(makeRequest("POST", html.id, html.name, true), context);
    expect(response.status).toBe(200);
    expect((await readdir(folder)).sort()).toEqual(["_Selected-" + html.name, names[1], "laptop-04-Bản 2.png"]);
  });

  it("rejects a comparison or a variant that became ambiguous before approval", async () => {
    const { folder, names, html, comparison } = await variants();
    const duplicate = "phone-03-Bản 1.png";
    await writeFile(path.join(folder, duplicate), "other");
    for (const { id, name } of [comparison, html]) {
      const res = await POST(makeRequest("POST", id, name, true), { params: Promise.resolve({ id }) });
      expect(res.status).toBe(409);
      expect((await res.json()).code).toBe("invalid_variant");
    }
    expect((await readdir(folder)).sort()).toEqual([...names, duplicate]);
  });

  it("ignores string flags on POST and boolean flags on DELETE", async () => {
    const { html, folder, names } = await variants();
    const response = await POST(makeRequest("POST", html.id, html.name, "true"), { params: Promise.resolve({ id: html.id }) });
    expect(response.status).toBe(200);
    const { task } = await response.json();
    const marked = task.files.find((f: { name: string }) => f.name === "_Selected-" + names[1]);
    const undo = await DELETE(makeRequest("DELETE", marked.id, marked.name, true), { params: Promise.resolve({ id: marked.id }) });
    expect(undo.status).toBe(200);
    expect((await readdir(folder)).sort()).toEqual(["_Selected-" + html.name, names[0], names[1]]);
  });

  it("POST on .html approves every mockup file in the folder and logs each file; DELETE on .html only unapproves the .html file", async () => {
    const uiLab = await makeTempDir("uilab-route-");
    const studioDir = await makeTempDir("studio-route-");
    vi.stubEnv("UI_LAB_DIR", uiLab);
    vi.stubEnv("STUDIO_DIR", studioDir);

    const taskDir = path.join(uiLab, "API duyệt HTML (27-11)");
    await mkdir(taskDir, { recursive: true });
    await writeFile(path.join(taskDir, "laptop-00-tương tác.html"), "<h1>Interactive</h1>");
    await writeFile(path.join(taskDir, "laptop-01-màn chính.png"), "PNG1");
    await writeFile(path.join(taskDir, "_Selected-phone-02-đã chọn.png"), "PNG2");

    const scan1 = await scanUiLab({ uiLabDir: uiLab, studioDir, skipDocs: true });
    const htmlFile = scan1.openTasks[0].files.find((f) => f.type === "html")!;

    const postRes = await POST(makeRequest("POST", htmlFile.id, htmlFile.name), {
      params: Promise.resolve({ id: htmlFile.id }),
    });
    expect(postRes.status).toBe(200);
    const postBody = (await postRes.json()) as {
      task: { files: { name: string; approved: boolean }[] };
      file: { id: string; name: string; approved: boolean };
      previousName: string;
      renamedFiles: { from: string; to: string }[];
    };
    expect(postBody.file.name).toBe("_Selected-laptop-00-tương tác.html");
    expect(postBody.file.approved).toBe(true);
    expect(postBody.previousName).toBe("laptop-00-tương tác.html");
    expect(postBody.task.files.every((f) => f.approved)).toBe(true);
    expect(postBody.renamedFiles).toHaveLength(2);

    const disk1 = (await readdir(taskDir)).sort();
    expect(disk1).toEqual([
      "_Selected-laptop-00-tương tác.html",
      "_Selected-laptop-01-màn chính.png",
      "_Selected-phone-02-đã chọn.png",
    ]);

    const logLines1 = (await readFile(path.join(studioDir, "log.jsonl"), "utf8"))
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(logLines1).toHaveLength(2);
    expect(logLines1.map((l) => l.from).sort()).toEqual([
      "laptop-00-tương tác.html",
      "laptop-01-màn chính.png",
    ]);

    // DELETE on .html -> only unapproves .html, keeps images approved
    const delRes = await DELETE(makeRequest("DELETE", postBody.file.id, postBody.file.name), {
      params: Promise.resolve({ id: postBody.file.id }),
    });
    expect(delRes.status).toBe(200);
    const delBody = (await delRes.json()) as {
      file: { name: string; approved: boolean };
      renamedFiles: { from: string; to: string }[];
    };
    expect(delBody.file.name).toBe("laptop-00-tương tác.html");
    expect(delBody.file.approved).toBe(false);
    expect(delBody.renamedFiles).toEqual([
      { from: "_Selected-laptop-00-tương tác.html", to: "laptop-00-tương tác.html" },
    ]);

    const disk2 = (await readdir(taskDir)).sort();
    expect(disk2).toEqual([
      "_Selected-laptop-01-màn chính.png",
      "_Selected-phone-02-đã chọn.png",
      "laptop-00-tương tác.html",
    ]);
  });
});
