import { NextResponse } from "next/server";
import { handleDeskSession } from "@/lib/desk-session";
import { guardMockupWrite } from "@/lib/mockups-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NOT_APPROVED = "Tài khoản Proxy này không được phép mở phiên Desk.";

export async function POST(req: Request) {
  // Opening a session runs an agent on this machine, so it takes the same owner check as approving a mockup.
  const guard = await guardMockupWrite(req);
  if (!guard.ok) {
    const error = guard.code.startsWith("proxy") || guard.code.startsWith("approvers") ? NOT_APPROVED : "Yêu cầu mở phiên bị chặn.";
    return NextResponse.json({ ok: false, saved: false, code: guard.code, error }, { status: guard.status });
  }
  const reply = await handleDeskSession(await req.json().catch(() => null), req.headers);
  return NextResponse.json(reply.body, { status: reply.status });
}
