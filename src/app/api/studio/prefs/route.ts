import { NextResponse } from "next/server";
import { guardMockupWrite } from "@/lib/mockups-store";
import { readPrefs, writePrefs } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await readPrefs());
}

export async function PUT(request: Request) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok) return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  const raw = await request.text().catch(() => "");
  if (raw.length > 100_000) {
    return NextResponse.json({ error: "Dữ liệu preset quá lớn" }, { status: 413 });
  }
  let body: { presets?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }
  if (!Array.isArray(body?.presets)) {
    return NextResponse.json({ error: "presets phải là mảng" }, { status: 400 });
  }
  const saved = await writePrefs({ presets: body.presets });
  return NextResponse.json(saved);
}
