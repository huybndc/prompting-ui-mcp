import { NextResponse } from "next/server";
import { groqTranscribe } from "@/lib/groq";
import { cleanTranscript } from "@/lib/voice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;

// Transcript-only: Prompting turns speech into text for Forge; spoken Q&A and PC control live in VoiceApp.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("audio");
  if (!(file instanceof Blob) || file.size === 0) return NextResponse.json({ error: "Thiếu âm thanh" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Âm thanh quá dài" }, { status: 413 });
  const name = file instanceof File && file.name ? file.name : "voice.webm";

  let raw: string;
  try {
    raw = (await groqTranscribe(file, name)).data;
  } catch {
    return NextResponse.json({ error: "Không nhận dạng được giọng nói" }, { status: 502 });
  }
  const transcript = cleanTranscript(raw);
  if (!transcript) return NextResponse.json({ error: "Không nghe thấy gì" }, { status: 422 });

  return NextResponse.json({ transcript });
}
