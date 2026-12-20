"use client";

import { motion } from "framer-motion";
import { Loader2, Volume2 } from "lucide-react";
import type { PronounceStatus } from "@/hooks/usePronounce";

export function Equalizer({ active }: { active: boolean }) {
  return (
    <span className="flex h-3 items-end gap-[2px]" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-[2.5px] rounded-full bg-current"
          animate={active ? { height: ["30%", "100%", "45%", "85%", "30%"] } : { height: "30%" }}
          transition={active ? { duration: 0.8, repeat: Infinity, ease: "easeInOut", delay: i * 0.12 } : { duration: 0.2 }}
          style={{ height: "30%" }}
        />
      ))}
    </span>
  );
}

export function AudioControls({
  status,
  rate,
  onPlay,
  source,
}: {
  status: PronounceStatus;
  rate: 1 | 0.75;
  onPlay: (rate: 1 | 0.75) => void;
  source: "mp3" | "tts" | null;
}) {
  const btn = (r: 1 | 0.75, label: string) => {
    const mine = rate === r;
    const playing = status === "playing" && mine;
    const loading = status === "loading" && mine;
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", stiffness: 600, damping: 30 }}
        onClick={() => onPlay(r)}
        aria-label={`Phát âm tốc độ ${label}`}
        className={`flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[11.5px] font-medium transition-colors ${
          playing ? "border-signal text-signal" : "border-hairline-strong text-ink hover:border-signal hover:text-signal"
        }`}
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : playing ? <Equalizer active /> : <Volume2 className="h-3.5 w-3.5" />}
        {label}
      </motion.button>
    );
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {btn(1, "1.0x")}
      {btn(0.75, "0.75x")}
      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
        {status === "error" ? "không phát được" : source === "tts" ? "en-US voice" : "US · MP3"}
      </span>
    </div>
  );
}
