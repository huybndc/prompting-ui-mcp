import { NextResponse } from "next/server";
import { translateMarkdownVi } from "@/lib/forge-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let markdown = "";
  try {
    const body = (await request.json()) as { markdown?: unknown };
    markdown = typeof body?.markdown === "string" ? body.markdown.trim().slice(0, 20_000) : "";
  } catch {
    markdown = "";
  }
  if (!markdown) {
    return NextResponse.json({ error: "markdown is required" }, { status: 400 });
  }
  const result = await translateMarkdownVi(markdown, request.signal);
  return NextResponse.json(result);
}
