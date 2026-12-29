import { NextResponse } from "next/server";
import { readSigned } from "@/lib/caller";
import { cleanName, cleanReview } from "@/lib/studio";
import { logEvent, removeScreen, updateScreenReview } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ok = await removeScreen(id);
  return ok ? NextResponse.json({ ok }) : NextResponse.json({ error: "Không tìm thấy" }, { status: 404 });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await readSigned(request);
  const by = cleanName(body?.by) ?? undefined;
  const review = cleanReview(body?.review ?? body, by);
  if (!review) return NextResponse.json({ error: "Thiếu nội dung review (comment)" }, { status: 400 });
  const screen = await updateScreenReview(id, review);
  if (!screen) return NextResponse.json({ error: "Không tìm thấy" }, { status: 404 });
  void logEvent({ op: "review", ok: true, id, by: review.by, score: review.score });
  return NextResponse.json({ screen });
}
