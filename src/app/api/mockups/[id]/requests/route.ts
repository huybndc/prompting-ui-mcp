import { NextResponse } from "next/server";
import {
  addMockupChangeRequest,
  guardMockupWrite,
  removeMockupChangeRequest,
} from "@/lib/mockups-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  }
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as {
    scope?: unknown;
    fileName?: unknown;
    text?: unknown;
  } | null;
  const scope = body?.scope === "task" ? "task" : "file";
  const fileName = typeof body?.fileName === "string" ? body.fileName : undefined;
  const text = typeof body?.text === "string" ? body.text : "";

  const res = await addMockupChangeRequest({
    taskId: id,
    scope,
    fileName,
    text,
    actor: guard.actor,
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ request: res.request, task: res.task });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  }
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { requestId?: unknown } | null;
  const requestId = typeof body?.requestId === "string" ? body.requestId : "";
  const res = await removeMockupChangeRequest({ taskId: id, requestId });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ task: res.task });
}
