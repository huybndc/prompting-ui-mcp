import { NextResponse } from "next/server";
import { parseForgeBody, runForge } from "@/lib/forge-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let req = null;
  try {
    req = parseForgeBody(await request.json());
  } catch {
    req = null;
  }
  if (!req) {
    return NextResponse.json({ error: "rawInput is required" }, { status: 400 });
  }
  const response = await runForge(req, request.signal);
  return NextResponse.json(response);
}
