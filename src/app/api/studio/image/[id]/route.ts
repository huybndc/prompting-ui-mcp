import { parseScale } from "@/lib/studio";
import { readImage, readScaledImage } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rawScale = new URL(request.url).searchParams.get("scale");
  const scale = parseScale(rawScale);
  if (rawScale !== null && scale === null) {
    return new Response("scale phải từ 0.1 đến 1", { status: 400 });
  }
  const png = scale && scale < 1 ? await readScaledImage(id, scale) : await readImage(id);
  if (!png) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(png), {
    headers: { "content-type": "image/png", "cache-control": "private, max-age=31536000, immutable" },
  });
}
