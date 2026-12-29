import { NextResponse } from "next/server";
import { appendDeskSpec } from "@/lib/desk-spec";
import { deskBlock } from "@/lib/history";
import { guardMockupWrite } from "@/lib/mockups-store";
import type { ForgeAngle } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ANGLES: ForgeAngle[] = ["direct", "architect", "qa", "review"];

export async function POST(req: Request) {
  const guard = await guardMockupWrite(req);
  if (!guard.ok) return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const markdown = typeof body?.markdown === "string" ? body.markdown.trim() : "";
  const input = typeof body?.input === "string" ? body.input : "";
  const angle = ANGLES.includes(body?.angle as ForgeAngle) ? (body!.angle as ForgeAngle) : "direct";
  const project = typeof body?.project === "string" ? body.project.slice(0, 60) : undefined;
  if (!markdown) return NextResponse.json({ error: "Thiếu nội dung prompt" }, { status: 400 });

  const saved = await appendDeskSpec(deskBlock({ markdown, input, angle, project, at: new Date() }));
  if (!saved.ok) return NextResponse.json({ error: saved.error }, { status: saved.status });
  return NextResponse.json({ ok: true, path: saved.path });
}
