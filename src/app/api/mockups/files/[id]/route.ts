import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { buildMockupFileHeaders } from "@/lib/mockups";
import {
  UiLabUnavailableError,
  guardMockupRead,
  isValidOpaqueId,
  resolveMockupFile,
} from "@/lib/mockups-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardMockupRead(request);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  }
  const { id } = await params;
  if (!isValidOpaqueId(id)) {
    return new Response("Invalid file id", { status: 400 });
  }
  try {
    // Stat first: a matching etag answers 304 without reading the file.
    const source = await resolveMockupFile({ fileId: id });
    if (!source) {
      return new Response("Not found", { status: 404 });
    }
    const headers = buildMockupFileHeaders(source.file.type);
    const etag = `W/"${source.file.sizeBytes}-${Math.floor(source.file.mtimeMs)}"`;
    const ifNoneMatch = request.headers.get("if-none-match") ?? "";
    if (ifNoneMatch.split(",").some((tag) => tag.trim() === etag)) {
      return new Response(null, { status: 304, headers: { ...headers, etag } });
    }
    const buffer = await readFile(source.realFile);
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        ...headers,
        etag,
      },
    });
  } catch (e) {
    if (e instanceof UiLabUnavailableError) {
      return new Response(e.message, { status: 503 });
    }
    return new Response("Không đọc được file này.", { status: 500 });
  }
}
