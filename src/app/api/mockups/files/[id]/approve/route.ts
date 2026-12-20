import { NextResponse } from "next/server";
import { guardMockupWrite, renameMockupFileApproval } from "@/lib/mockups-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request, params: Promise<{ id: string }>, approve: boolean) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  }
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { expectedName?: unknown; singleVariant?: unknown } | null;
  if (!body || typeof body.expectedName !== "string" || !body.expectedName.trim()) {
    return NextResponse.json({ error: "Thiếu expectedName." }, { status: 400 });
  }
  const res = await renameMockupFileApproval({
    fileId: id,
    approve,
    singleVariant: approve && body.singleVariant === true,
    expectedName: body.expectedName,
    actor: guard.actor,
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error, code: res.code }, { status: res.status });
  }
  return NextResponse.json({
    task: res.task,
    file: res.file,
    previousName: res.previousName,
    renamedFiles: res.renamedFiles,
  });
}

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(request, ctx.params, true);
}

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(request, ctx.params, false);
}
