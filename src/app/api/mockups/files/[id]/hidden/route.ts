import { randomUUID } from "node:crypto";
import {
  guardMockupWrite,
  scanUiLab,
  mutateReviewsStore,
} from "@/lib/mockups-store";
import { changeHiddenFiles } from "@/lib/mockups";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok)
    return Response.json({ error: guard.error }, { status: guard.status });
  const body = await request.json().catch(() => null);
  if (typeof body?.hidden !== "boolean")
    return Response.json({ error: "Thiếu trạng thái ẩn." }, { status: 400 });
  const { id } = await params;
  const ref = (await scanUiLab({ openOnly: true, skipDocs: true })).fileMap.get(
    id,
  );
  if (!ref)
    return Response.json(
      { error: "Không tìm thấy file đang duyệt." },
      { status: 404 },
    );
  await mutateReviewsStore((store) => {
    const state = (store.tasks[ref.taskId] ??= {
      requests: [],
      answers: {},
      log: [],
    });
    const prev = state.hiddenFiles ?? [];
    state.hiddenFiles = changeHiddenFiles(prev, ref.file.name, body.hidden);
    if (prev.length !== state.hiddenFiles.length) {
      state.log.unshift({
        id: randomUUID(),
        ...guard.actor,
        what: (body.hidden ? "Ẩn " : "Hiện ") + ref.file.displayName,
        at: new Date().toISOString(),
        text: "",
      });
      state.log = state.log.slice(0, 60);
    }
  });
  const task = (await scanUiLab({ openOnly: true })).taskMap.get(ref.taskId);
  return Response.json({ task });
}
