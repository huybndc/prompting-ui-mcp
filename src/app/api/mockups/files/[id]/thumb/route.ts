import sharp from "sharp";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import {
  guardMockupRead,
  getMockupStudioDir,
  resolveMockupFile,
} from "@/lib/mockups-store";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await guardMockupRead(request);
  if (!guard.ok) return new Response(guard.error, { status: guard.status });
  const width = new URL(request.url).searchParams.get("w");
  if (width !== "240" && width !== "640")
    return new Response("Cỡ ảnh không hợp lệ.", { status: 400 });
  const { id } = await params;
  const source = await resolveMockupFile({ fileId: id });
  if (!source || source.file.type === "html")
    return new Response(null, { status: 404 });
  const dir = path.join(getMockupStudioDir(), "thumbs");
  const key = createHash("sha256").update(source.realFile).digest("hex");
  const cache = path.join(
    dir,
    key + "-" + source.file.mtimeMs + "-" + width + ".webp",
  );
  let bytes;
  try {
    bytes = await readFile(cache);
  } catch {
    bytes = await sharp(source.realFile, {
      animated: source.file.type === "gif",
    })
      .resize({ width: Number(width), withoutEnlargement: true })
      .webp()
      .toBuffer();
    await mkdir(dir, { recursive: true });
    const tmp = cache + "." + randomUUID();
    await writeFile(tmp, bytes);
    await rename(tmp, cache);
  }
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=0, must-revalidate",
    },
  });
}
