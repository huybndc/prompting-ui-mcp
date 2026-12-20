import { NextResponse } from "next/server";
import { discardTasks, listCleanup } from "@/lib/mockup-cleanup-store";
import { guardMockupRead, guardMockupWrite, isValidOpaqueId } from "@/lib/mockups-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failed = (e: unknown) => {
  const detail = (e as { stderr?: string })?.stderr?.trim() || (e instanceof Error ? e.message : "");
  return NextResponse.json({ error: detail.slice(-300) || "Không dọn được." }, { status: 500 });
};

export async function GET(request: Request) {
  const guard = await guardMockupRead(request);
  if (!guard.ok) return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  try {
    return NextResponse.json({ items: await listCleanup() });
  } catch (e) {
    return failed(e);
  }
}

export async function POST(request: Request) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok) return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  const body = (await request.json().catch(() => null)) as { ids?: unknown } | null;
  const ids = Array.isArray(body?.ids) ? body.ids.filter((x): x is string => typeof x === "string" && isValidOpaqueId(x)) : [];
  if (ids.length === 0 || ids.length > 300) return NextResponse.json({ error: "Chưa chọn việc nào." }, { status: 400 });
  try {
    return NextResponse.json({ recycled: await discardTasks(ids) });
  } catch (e) {
    return failed(e);
  }
}
