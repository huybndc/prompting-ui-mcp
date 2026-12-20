"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Mic, Send, Sparkles, Square } from "lucide-react";
import type { ForgeResponse } from "@/lib/types";

type Phase = "idle" | "recording" | "transcribing" | "ready" | "forging" | "confirm" | "sent" | "error";

export function Voice() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [transcript, setTranscript] = useState("");
  const [brief, setBrief] = useState<ForgeResponse | null>(null);
  const [message, setMessage] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);

  const fail = (m: string) => {
    setMessage(m);
    setPhase("error");
  };

  async function start() {
    setMessage("");
    setBrief(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return fail("Chưa cấp quyền micro cho trang này.");
    }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported?.(t));
    const rec = mime ? new MediaRecorder(stream.current, { mimeType: mime }) : new MediaRecorder(stream.current);
    chunks.current = [];
    rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    rec.onstop = () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      void transcribe(new Blob(chunks.current, { type: rec.mimeType || mime || "audio/mp4" }));
    };
    recorder.current = rec;
    rec.start();
    setPhase("recording");
  }

  function stop() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function transcribe(blob: Blob) {
    setPhase("transcribing");
    try {
      const form = new FormData();
      form.append("audio", blob, blob.type.includes("mp4") ? "voice.mp4" : blob.type.includes("wav") ? "voice.wav" : "voice.webm");
      const res = await fetch("/api/voice", { method: "POST", body: form });
      const data = (await res.json()) as { transcript?: string; error?: string };
      if (!res.ok || !data.transcript) return fail(data.error || `HTTP ${res.status}`);
      setTranscript(data.transcript);
      setPhase("ready");
    } catch {
      fail("Lỗi mạng khi chép lời.");
    }
  }

  function sendToForge() {
    const text = transcript.trim();
    if (!text) return;
    try {
      sessionStorage.setItem("prompting-forge-draft", JSON.stringify({ text, source: "voice" }));
    } catch {
      /* ignore */
    }
    router.push("/");
  }

  async function forgeInline() {
    const text = transcript.trim();
    if (!text) return;
    setPhase("forging");
    setMessage("");
    try {
      const res = await fetch("/api/forge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawInput: text }),
      });
      if (!res.ok) return fail("Forge không phản hồi");
      setBrief((await res.json()) as ForgeResponse);
      setPhase("confirm");
    } catch {
      fail("Lỗi mạng khi gọi Forge.");
    }
  }

  async function confirmSend() {
    if (!brief) return;
    const res = await fetch("/api/desk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markdown: brief.markdown, input: transcript.trim(), angle: brief.angle }),
    });
    if (!res.ok) {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      return fail(d.error || "Không gửi được sang Desk");
    }
    setPhase("sent");
  }

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  const busy = phase === "transcribing" || phase === "forging";
  const hasText = transcript.trim().length > 0;

  return (
    <section className="mx-auto flex w-full min-w-0 max-w-[640px] flex-col gap-5 py-10" data-testid="voice">
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">Voice · Chép lời vào Forge</span>
        <h1 className="text-[22px] font-bold tracking-[-0.03em]">Nói ý tưởng, chỉnh nhanh, đưa sang Forge</h1>
        <p className="text-[13.5px] text-muted">
          Hỗ trợ tiếng Việt, Anh và Hàn (Groq Whisper). Không hỏi đáp trực tiếp — mọi tác vụ điều khiển máy nằm ở VoiceApp.
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-[14px] border border-hairline-strong bg-elevated p-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={phase === "recording" ? stop : start}
            disabled={busy}
            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[13.5px] font-semibold transition-colors disabled:opacity-50 ${
              phase === "recording"
                ? "bg-signal text-white"
                : "bg-ink text-canvas hover:bg-signal"
            }`}
          >
            {phase === "recording" ? <Square size={15} /> : <Mic size={15} />}
            {phase === "recording"
              ? "Dừng ghi âm"
              : phase === "transcribing"
                ? "Đang chép lời…"
                : "Bấm để nói"}
          </button>
          {phase === "recording" && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-signal">
              <span className="h-2 w-2 animate-pulse rounded-full bg-signal" />
              Đang thu âm…
            </span>
          )}
        </div>

        <textarea
          rows={4}
          value={transcript}
          onChange={(e) => {
            setTranscript(e.target.value);
            if (phase === "sent") setPhase("ready");
          }}
          placeholder="Lời nói sau khi chép sẽ hiện ở đây — bạn có thể sửa lại trước khi đưa sang Forge."
          data-testid="voice-transcript"
          className="w-full resize-y rounded-[12px] border border-hairline-strong bg-canvas p-3.5 text-[14px] leading-relaxed outline-none focus:border-signal"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!hasText || busy}
            onClick={sendToForge}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-canvas transition-colors hover:bg-signal disabled:opacity-40"
          >
            Đưa vào Forge <ArrowRight size={14} />
          </button>
          <button
            type="button"
            disabled={!hasText || busy}
            onClick={forgeInline}
            className="inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-canvas px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:border-signal hover:text-signal disabled:opacity-40"
          >
            <Sparkles size={14} /> {phase === "forging" ? "Đang tạo prompt…" : "Tạo prompt & xem trước"}
          </button>
        </div>
      </div>

      {phase === "confirm" && brief && (
        <div className="flex flex-col gap-3 rounded-[14px] border border-hairline-strong bg-elevated p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">Prompt sẵn sàng gửi Desk</span>
            <button
              type="button"
              onClick={confirmSend}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-[12.5px] font-semibold text-canvas transition-colors hover:bg-signal"
            >
              <Send size={13} /> Xác nhận gửi sang Desk
            </button>
          </div>
          <pre
            className="max-h-[42dvh] overflow-auto whitespace-pre-wrap break-words rounded-[10px] border border-hairline bg-canvas p-3.5 font-mono text-[12px]"
            data-testid="voice-brief"
          >
            {brief.markdown}
          </pre>
        </div>
      )}

      {phase === "sent" && (
        <p className="flex items-center gap-2 text-[13.5px] font-medium" data-testid="voice-sent">
          <Check size={16} className="text-signal" /> Đã ghim vào SPEC.md của Desk
        </p>
      )}
      {phase === "error" && (
        <p className="text-[13px] text-signal" role="alert">
          {message}
        </p>
      )}
    </section>
  );
}
