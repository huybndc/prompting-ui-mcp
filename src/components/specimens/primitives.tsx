"use client";

import { createContext, useContext, useMemo } from "react";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";

export interface SpecimenProps {
  /** "card" = compact gallery preview, "full" = floating modal (enables hotkeys). */
  size: "card" | "full";
}

export const PlaybackRate = createContext(1);

export function useStageTimers() {
  const rate = useContext(PlaybackRate);
  return useMemo(() => ({
    after: (fn: () => void, ms: number) => setTimeout(fn, ms / rate),
    every: (fn: () => void, ms: number) => setInterval(fn, ms / rate),
  }), [rate]);
}

export const SIGNAL = "#FF4A00";

export function ABSwitch<T extends string>({
  value,
  onChange,
  options,
  layoutId,
  textClass = "text-[10px]",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  layoutId: string;
  /** Font size class; newer specimens pass "text-[11px]" to meet the 11px floor. */
  textClass?: string;
}) {
  return (
    <div
      className={`relative z-20 flex rounded-full border border-white/10 bg-white/[0.04] p-[2px] font-mono ${textClass} uppercase tracking-[0.08em]`}
      onClick={(e) => e.stopPropagation()}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`relative rounded-full px-2.5 py-1 transition-colors ${value === o.value ? "text-[#09090B]" : "text-zinc-400 hover:text-zinc-100"}`}
        >
          {value === o.value && (
            <motion.span
              layoutId={layoutId}
              className="absolute inset-0 rounded-full bg-zinc-100"
              transition={{ type: "spring", stiffness: 500, damping: 36 }}
            />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function ReplayButton({ onClick, label = "Replay" }: { onClick: () => void; label?: string }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="relative z-20 flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
    >
      <RotateCcw className="h-3 w-3" />
      {label}
    </motion.button>
  );
}

export function Caption({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500">{children}</span>;
}

export function LiveDot() {
  return (
    <span className="relative flex h-1.5 w-1.5">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" style={{ background: SIGNAL }} />
      <span className="relative inline-flex h-1.5 w-1.5 rounded-full" style={{ background: SIGNAL }} />
    </span>
  );
}

export function PillButton({
  children,
  onClick,
  variant = "light",
  className = "",
  ...rest
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "light" | "ghost";
  className?: string;
} & Omit<React.ComponentProps<typeof motion.button>, "children" | "onClick">) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 600, damping: 30 }}
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
        variant === "light" ? "bg-zinc-100 text-[#09090B] hover:bg-white" : "border border-white/15 text-zinc-200 hover:border-white/30"
      } ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
