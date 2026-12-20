"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Check, Plus, X } from "lucide-react";
import { CATEGORIES, getSpecimen } from "@/data/specimens";
import { lookupTerm } from "@/data/glossary";
import { scopeLabels, layerLabels } from "@/data/specimens";
import { Favorite } from "@/components/specimens/Favorite";
import { SpecimenStage } from "@/components/specimens";
import { AudioControls } from "@/components/ui/AudioControls";
import { usePronounce } from "@/hooks/usePronounce";

export interface TermPayload {
  term: string;
  ipa?: string;
  meaning?: string;
  hayDocNham?: string;
  specimenId?: string;
  from?: string;
}

export type OverlayPayload = { kind: "specimen"; id: string } | { kind: "term"; term: TermPayload };

interface Props {
  payload: OverlayPayload;
  onClose: () => void;
  onUseSpecimen: (id: string) => void;
  isSelected: (id: string) => boolean;
  toast: (msg: string) => void;
}

export function FloatingOverlay({ payload, onClose, onUseSpecimen, isSelected, toast }: Props) {
  const specimen = getSpecimen(payload.kind === "specimen" ? payload.id : payload.term.specimenId);
  const t = payload.kind === "term" ? payload.term : null;
  const gloss = lookupTerm(t?.term ?? specimen?.name ?? "");

  const title = t?.term ?? specimen?.name ?? "";
  const ipaStatic = t?.ipa || gloss?.ipa || specimen?.ipa || "";
  const meaning = t?.meaning || gloss?.meaning || specimen?.description || "";
  const hayDocNham = t?.hayDocNham || gloss?.hayDocNham || "";
  const speakWord = t ? t.term.replace(/\(.*?\)/g, "").trim() : specimen?.name.replace(/\(.*?\)/g, "").trim() ?? "";

  const { play, status, rate, ipa, source } = usePronounce(speakWord);
  const selected = specimen ? isSelected(specimen.id) : false;
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    cardRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      if (e.key === "Escape") onClose();
      else if (e.key === "Tab" && cardRef.current) {
        const nodes = Array.from(
          cardRef.current.querySelectorAll<HTMLElement>(
            'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
          ),
        ).filter((n) => n.offsetParent !== null);
        if (!nodes.length) {
          e.preventDefault();
          cardRef.current.focus();
          return;
        }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement as HTMLElement | null;
        const inside = active && cardRef.current.contains(active) && active !== cardRef.current;
        if (e.shiftKey && (!inside || active === first)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (!inside || active === last)) {
          e.preventDefault();
          first.focus();
        }
      } else if (!typing && (e.key === "p" || e.key === "P") && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        play(e.shiftKey ? 0.75 : 1);
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onClose, play]);

  const category = specimen ? CATEGORIES.find((c) => c.id === specimen.category) : null;

  return (
    <div data-floating-overlay="" className="fixed inset-0 z-[60] flex items-end justify-center p-3 sm:items-center sm:p-6">
      <motion.div
        className="absolute inset-0 bg-black/30 backdrop-blur-[3px] dark:bg-black/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={onClose}
      />
      <motion.div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 420, damping: 34 }}
        className="thin-scroll relative max-h-[92dvh] w-full max-w-[580px] overflow-y-auto rounded-[14px] border border-hairline bg-elevated p-5 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.35)] outline-none sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" />
              {category ? `${category.label} · Specimen` : "Thuật ngữ"}
            </div>
            <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.03em]">{title}</h2>
            {specimen && <p className="mt-0.5 font-serif text-[19px] italic leading-snug text-muted">{specimen.nameVi}</p>}
            {t?.from && !specimen && <p className="mt-0.5 font-serif text-[19px] italic leading-snug text-muted">“{t.from}”</p>}
            <div className="mt-2 font-mono text-[13px] text-ink/80">{ipa || ipaStatic}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline text-muted transition-colors hover:border-hairline-strong hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <AudioControls status={status} rate={rate} onPlay={play} source={source} />
        </div>

        {specimen && (
          <div className="mt-5">
            <SpecimenStage id={specimen.id} size="full" />
            <div className="mt-2.5 rounded-[10px] border border-hairline bg-surface px-3 py-2 font-mono text-[11.5px] leading-relaxed text-ink/80">
              <Favorite id={specimen.id} /> {scopeLabels[specimen.scope]} · {layerLabels[specimen.layer]} · {specimen.spec}
            </div>
          </div>
        )}

        {meaning && <p className="mt-4 text-[14.5px] leading-relaxed">{meaning}</p>}

        {hayDocNham && (
          <div className="mt-3 flex gap-2.5 rounded-[10px] border border-hairline bg-surface px-3 py-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-signal" />
            <div className="text-[13px] leading-relaxed">
              <span className="font-semibold">Hay đọc nhầm: </span>
              <span className="text-ink/80">{hayDocNham}</span>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {specimen && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                onUseSpecimen(specimen.id);
                toast(`Đã thêm “${specimen.name}” vào Prompt`);
              }}
              disabled={selected}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors ${
                selected ? "bg-surface text-muted" : "bg-ink text-canvas hover:bg-signal hover:text-white"
              }`}
            >
              {selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {selected ? "Đã dùng trong Prompt" : "Dùng vào Prompt"}
            </motion.button>
          )}
          <span className="ml-auto hidden font-mono text-[10px] uppercase tracking-[0.1em] text-muted sm:block">P · ⇧P chậm · Esc</span>
        </div>
      </motion.div>
    </div>
  );
}
