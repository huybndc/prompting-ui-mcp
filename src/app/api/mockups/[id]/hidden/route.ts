import { randomUUID } from "node:crypto";
import { guardMockupWrite, isValidOpaqueId, mutateReviewsStore, scanUiLab } from "@/lib/mockups-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Hide or show a whole task in the review queue. Files on disk are never touched. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok) return Response.json({ error: guard.error }, { status: guard.status });
  const body = await request.json().catch(() => null);
  if (typeof body?.hidden !== "boolean") return Response.json({ error: "Thiếu trạng thái ẩn." }, { status: 400 });
  const { id } = await params;
  if (!isValidOpaqueId(id)) return Response.json({ error: "Mã việc không hợp lệ." }, { status: 400 });
  const before = (await scanUiLab({ openOnly: true, skipDocs: true })).taskMap.get(id);
  if (!before) return Response.json({ error: "Không tìm thấy việc đang duyệt." }, { status: 404 });
  await mutateReviewsStore((store) => {
    const state = (store.tasks[id] ??= { requests: [], answers: {}, log: [] });
    if ((state.hidden === true) === body.hidden) return;
    state.hidden = body.hidden;
    state.log.unshift({
      id: randomUUID(),
      ...guard.actor,
      what: body.hidden ? "Ẩn việc khỏi hàng duyệt" : "Hiện lại việc",
      at: new Date().toISOString(),
      text: "",
    });
    state.log = state.log.slice(0, 60);
  });
  const task = (await scanUiLab({ openOnly: true })).taskMap.get(id);
  return Response.json({ task });
}
