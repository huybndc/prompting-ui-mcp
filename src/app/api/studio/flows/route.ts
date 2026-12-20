import { NextResponse } from "next/server";
import { loadStudioFlows } from "@/lib/studio-flows-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const data = await loadStudioFlows();
  return NextResponse.json(data);
}
