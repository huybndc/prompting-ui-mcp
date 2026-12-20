import { NextResponse } from "next/server";
import { UiLabUnavailableError, guardMockupRead, listMockups } from "@/lib/mockups-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const guard = await guardMockupRead(request);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  }
  try {
    const scan = await listMockups(new URL(request.url).searchParams.get("scope") === "open");
    return NextResponse.json({
      open: scan.openTasks,
      done: scan.doneTasks,
      doneCount: scan.doneCount,
      auth: guard.authStatus,
      scannedAt: new Date().toISOString(),
    });
  } catch (e) {
    if (e instanceof UiLabUnavailableError) {
      return NextResponse.json(
        { error: e.message, code: "uilab_unavailable", auth: guard.authStatus },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Lỗi đọc UI Lab", code: "scan_failed" },
      { status: 500 },
    );
  }
}
