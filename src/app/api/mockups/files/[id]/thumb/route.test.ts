import { expect, it, vi } from "vitest";
import sharp from "sharp";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { scanUiLab } from "@/lib/mockups-store";
import { GET } from "./route";

it("serves only supported WebP widths and returns 404 for unknown files", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "review-thumb-"));
  vi.stubEnv("UI_LAB_DIR", root);
  vi.stubEnv("STUDIO_DIR", path.join(root, "studio"));
  try {
    await mkdir(path.join(root, "Test"));
    await sharp({
      create: { width: 800, height: 400, channels: 3, background: "red" },
    })
      .png()
      .toFile(path.join(root, "Test", "phone-01-test.png"));
    const file = (await scanUiLab({ skipDocs: true })).openTasks[0].files[0];
    const get = (id: string, w: string) =>
      GET(
        new Request("http://localhost/api/thumb?w=" + w, {
          headers: { host: "localhost" },
        }),
        { params: Promise.resolve({ id }) },
      );
    for (const width of [240, 640]) {
      const response = await get(file.id, String(width));
      expect(response.headers.get("content-type")).toBe("image/webp");
      expect(
        (await sharp(Buffer.from(await response.arrayBuffer())).metadata())
          .width,
      ).toBe(width);
    }
    expect((await get(file.id, "999")).status).toBe(400);
    expect((await get("0123456789abcdef", "240")).status).toBe(404);
  } finally {
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  }
});
