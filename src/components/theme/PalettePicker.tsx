"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, SlidersHorizontal } from "lucide-react";
import { PALETTES, useTheme } from "./ThemeProvider";

export function PalettePicker() {
  const { palette, setPalette } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Chọn bảng màu"
        aria-expanded={open}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline-strong bg-surface text-muted transition-colors hover:border-ink/30 hover:text-ink"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 520, damping: 34 }}
            className="absolute right-0 top-10 z-50 w-56 rounded-[14px] border border-hairline-strong bg-elevated p-2 shadow-[0_16px_44px_rgba(0,0,0,0.14)]"
          >
            <div className="px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              Bảng màu
            </div>
            <div className="mt-1 flex flex-col gap-0.5">
              {PALETTES.map((p) => {
                const active = palette === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPalette(p.id);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-[10px] px-2.5 py-2 text-left transition-colors ${
                      active ? "bg-surface text-ink" : "text-muted hover:bg-surface/60 hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="relative flex h-4 w-4 items-center justify-center rounded-full border border-hairline-strong"
                        style={{ background: p.swatch }}
                      >
                        <span className="h-2 w-2 rounded-full" style={{ background: p.accent }} />
                      </span>
                      <span>
                        <span className="block text-[12.5px] font-semibold leading-tight text-ink">
                          {p.name}
                        </span>
                        <span className="block font-mono text-[10px] text-muted">{p.desc}</span>
                      </span>
                    </span>
                    {active && <Check className="h-3.5 w-3.5 text-signal" strokeWidth={2.5} />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
