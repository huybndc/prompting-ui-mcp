import { NextResponse } from "next/server";
import {
  UiLabUnavailableError,
  guardMockupRead,
  isValidOpaqueId,
  scanUiLab,
} from "@/lib/mockups-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardMockupRead(request);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  }
  const { id } = await params;
  if (!isValidOpaqueId(id)) {
    return NextResponse.json({ error: "Mã việc không hợp lệ." }, { status: 400 });
  }
  try {
    const scan = await scanUiLab();
    const task = scan.taskMap.get(id);
    if (!task) {
      return NextResponse.json({ error: "Không tìm thấy việc." }, { status: 404 });
    }
    return NextResponse.json({
      task,
      docs: scan.docsByTaskId.get(id) ?? [],
      auth: guard.authStatus,
    });
  } catch (e) {
    if (e instanceof UiLabUnavailableError) {
      return NextResponse.json({ error: e.message, code: "uilab_unavailable" }, { status: 503 });
    }
    return NextResponse.json({ error: "Lỗi đọc việc." }, { status: 500 });
  }
}
