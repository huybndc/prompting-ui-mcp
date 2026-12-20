import { NextResponse } from "next/server";
import { guardMockupWrite, saveMockupAnswer } from "@/lib/mockups-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  }
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as {
    questionId?: unknown;
    optionIndex?: unknown;
    customAnswer?: unknown;
  } | null;

  const questionId = typeof body?.questionId === "string" ? body.questionId : "";
  const optionIndex = typeof body?.optionIndex === "number" ? body.optionIndex : null;
  const customAnswer = typeof body?.customAnswer === "string" ? body.customAnswer : undefined;

  const res = await saveMockupAnswer({
    taskId: id,
    questionId,
    optionIndex,
    customAnswer,
    actor: guard.actor,
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ task: res.task });
}
