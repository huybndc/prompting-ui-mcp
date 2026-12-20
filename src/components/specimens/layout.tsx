"use client";

import { useStageTimers } from "./primitives";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowUp, Eye, EyeOff, GripVertical, Image as ImageIcon } from "lucide-react";
import { ABSwitch, Caption, ReplayButton, SIGNAL, type SpecimenProps } from "./primitives";

/* 16 ─ Inner Scroll (A/B vs Page Scroll) */
export function InnerScroll({ size }: SpecimenProps) {
  const [mode, setMode] = useState<"inner" | "page">("inner");
  const [footerVisible, setFooterVisible] = useState(true);
  const footerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const root = viewportRef.current;
    if (!footer || !root) return;
    const io = new IntersectionObserver(([e]) => setFooterVisible(e.intersectionRatio > 0.9), { root, threshold: [0, 0.9, 1] });
    io.observe(footer);
    return () => io.disconnect();
  }, [mode]);

  const items = Array.from({ length: 14 }, (_, i) => `Line item ${String(i + 1).padStart(2, "0")}`);

  return (
    <div className="flex h-full flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between">
        <ABSwitch
          layoutId={`scroll-ab-${size}`}
          value={mode}
          onChange={setMode}
          options={[
            { value: "inner", label: "Inner scroll" },
            { value: "page", label: "Page scroll" },
          ]}
        />
        <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em]" style={{ color: footerVisible ? "#A1A1AA" : SIGNAL }}>
          {footerVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          {footerVisible ? "button visible" : "button lost"}
        </span>
      </div>
      <div ref={viewportRef} className={`thin-scroll min-h-0 flex-1 rounded-[12px] border border-white/[0.08] ${mode === "page" ? "overflow-y-auto" : "overflow-hidden"}`}>
        <div className={`flex flex-col ${mode === "inner" ? "h-full" : ""}`}>
          <div className="shrink-0 border-b border-white/[0.07] px-3 py-2 text-[12px] font-semibold text-zinc-100">Invoice #2041</div>
          <div className={`thin-scroll flex flex-col gap-1 px-3 py-2 ${mode === "inner" ? "min-h-0 flex-1 overflow-y-auto" : ""}`}>
            {items.map((t) => (
              <div key={t} className="flex justify-between font-mono text-[11px] text-zinc-400">
                <span>{t}</span>
                <span>$12.00</span>
              </div>
            ))}
          </div>
          <div ref={footerRef} className="flex shrink-0 items-center justify-between border-t border-white/[0.07] px-3 py-2">
            <span className="font-mono text-[11px] text-zinc-300">Total $168.00</span>
            <button type="button" className="rounded-full bg-zinc-100 px-3 py-1 text-[11px] font-semibold text-[#09090B]">
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 17 ─ Sticky Header */
export function StickyHeader(_: SpecimenProps) {
  const [scrolled, setScrolled] = useState(false);
  const sections = ["Today", "Yesterday", "Last week"];
  return (
    <div className="flex h-full flex-col p-4">
      <div
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 2)}
        className="thin-scroll relative min-h-0 flex-1 overflow-y-auto rounded-[12px] border border-white/[0.08]"
      >
        <div
          className={`sticky top-0 z-10 flex items-center justify-between bg-[#09090B]/85 px-3 py-2 backdrop-blur-md transition-[border-color] duration-200 ${
            scrolled ? "border-b border-white/15" : "border-b border-transparent"
          }`}
        >
          <span className="text-[12px] font-semibold text-zinc-100">Inbox</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500">{scrolled ? "sticky · top: 0" : "scroll ↓"}</span>
        </div>
        {sections.map((s) => (
          <div key={s}>
            <div className="sticky top-[33px] bg-[#09090B] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em]" style={{ color: SIGNAL }}>
              {s}
            </div>
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="border-b border-white/[0.04] px-3 py-1.5 text-[11.5px] text-zinc-400">
                Message {i + 1} — {s.toLowerCase()}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* 18 ─ Scroll Snap */
export function ScrollSnap({ size }: SpecimenProps) {
  const [active, setActive] = useState(0);
  const [snap, setSnap] = useState(true);
  const cards = ["01", "02", "03", "04", "05"];
  return (
    <div className="flex h-full flex-col justify-center gap-3 py-4">
      <div className="flex items-center justify-between px-4">
        <ABSwitch
          layoutId={`snap-ab-${size}`}
          value={snap ? "on" : "off"}
          onChange={(v) => setSnap(v === "on")}
          options={[
            { value: "on", label: "Snap" },
            { value: "off", label: "Free" },
          ]}
        />
        <Caption>swipe / shift+wheel</Caption>
      </div>
      <div
        onScroll={(e) => {
          const el = e.currentTarget;
          const w = el.firstElementChild ? (el.firstElementChild as HTMLElement).offsetWidth + 10 : 1;
          setActive(Math.round(el.scrollLeft / w));
        }}
        className="no-scrollbar flex gap-2.5 overflow-x-auto px-[18%]"
        style={{ scrollSnapType: snap ? "x mandatory" : "none" }}
      >
        {cards.map((c, i) => (
          <div
            key={c}
            style={{ scrollSnapAlign: "center" }}
            className={`flex aspect-[4/3] w-[64%] shrink-0 items-end rounded-[12px] border p-3 transition-colors ${
              i === active ? "border-white/25 bg-white/[0.07]" : "border-white/[0.07] bg-white/[0.03]"
            }`}
          >
            <span className="font-mono text-[22px] font-semibold text-zinc-200">{c}</span>
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-1.5">
        {cards.map((c, i) => (
          <motion.span key={c} animate={{ width: i === active ? 16 : 6, backgroundColor: i === active ? SIGNAL : "#3F3F46" }} className="h-1.5 rounded-full" />
        ))}
      </div>
    </div>
  );
}

/* 19 ─ Padding vs Gap */
export function PaddingVsGap(_: SpecimenProps) {
  const [padding, setPadding] = useState(16);
  const [gap, setGap] = useState(8);
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="flex justify-between font-mono text-[10px] uppercase tracking-[0.08em]" style={{ color: SIGNAL }}>
            padding <span>{padding}px</span>
          </span>
          <input type="range" min={0} max={32} value={padding} onChange={(e) => setPadding(+e.target.value)} className="accent-[#FF4A00]" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="flex justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-300">
            gap <span>{gap}px</span>
          </span>
          <input type="range" min={0} max={32} value={gap} onChange={(e) => setGap(+e.target.value)} className="accent-zinc-300" />
        </label>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 500, damping: 40 }}
          className="flex rounded-[10px] border border-dashed"
          style={{
            padding,
            gap,
            borderColor: SIGNAL,
            background: "repeating-linear-gradient(45deg, rgba(255,74,0,0.14) 0 4px, transparent 4px 8px)",
          }}
        >
          {[0, 1, 2].map((i) => (
            <motion.div layout key={i} className="relative flex h-12 w-12 items-center justify-center rounded-[6px] bg-zinc-100 font-mono text-[11px] font-semibold text-[#09090B]">
              {i + 1}
              {i < 2 && gap > 0 && (
                <span className="absolute left-full top-0 h-full bg-white/20" style={{ width: gap }} />
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
      <Caption>orange = padding (inside) · white = gap (between)</Caption>
    </div>
  );
}

/* 20 ─ Layout Shift (CLS) A/B */
export function LayoutShift({ size }: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [mode, setMode] = useState<"shift" | "reserved">("shift");
  const [loaded, setLoaded] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    setLoaded(false);
    const t = timersForStage.after(() => setLoaded(true), 1100);
    return () => clearTimeout(t);
  }, [run, mode]);

  const reserved = mode === "reserved";
  return (
    <div className="flex h-full flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between">
        <ABSwitch
          layoutId={`cls-ab-${size}`}
          value={mode}
          onChange={setMode}
          options={[
            { value: "shift", label: "No reserve" },
            { value: "reserved", label: "Reserved" },
          ]}
        />
        <ReplayButton onClick={() => setRun((r) => r + 1)} label="Reload" />
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[12px] border border-white/[0.08] p-3">
        <div className="mb-2 h-2.5 w-1/2 rounded bg-white/15" />
        {(reserved || loaded) && (
          <div className="relative mb-2 w-full overflow-hidden rounded-[8px] bg-white/[0.05]" style={{ aspectRatio: "16 / 5" }}>
            <AnimatePresence>
              {loaded ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 flex items-center justify-center"
                  style={{ background: "linear-gradient(120deg,#27272A,#3F3F46 60%,#FF4A00)" }}
                >
                  <ImageIcon className="h-5 w-5 text-white/70" />
                </motion.div>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center font-mono text-[10px] text-zinc-600">aspect-ratio: 16/5</div>
              )}
            </AnimatePresence>
          </div>
        )}
        <p className="text-[11.5px] leading-relaxed text-zinc-300">
          Try to click the <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-semibold text-[#09090B]">Buy</span> button — without reserved space it jumps right as you reach it.
        </p>
      </div>
      <div className="flex items-center justify-between font-mono text-[10.5px]">
        <span className="text-zinc-500">CLS</span>
        <span style={{ color: !reserved && loaded ? SIGNAL : "#A1A1AA" }}>{!reserved && loaded ? "0.24 · poor" : "0.00 · good"}</span>
      </div>
    </div>
  );
}

/* Resizable Split Pane */
export function SplitPane(_: SpecimenProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(50);
  const [dragging, setDragging] = useState(false);
  function onMove(e: React.PointerEvent) {
    if (!dragging || !wrap.current) return;
    const r = wrap.current.getBoundingClientRect();
    setPct(Math.max(20, Math.min(80, ((e.clientX - r.left) / r.width) * 100)));
  }
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div
        ref={wrap}
        onPointerMove={onMove}
        onPointerUp={() => setDragging(false)}
        onPointerLeave={() => setDragging(false)}
        className="relative flex flex-1 touch-none select-none overflow-hidden rounded-[10px] border border-white/[0.08]"
      >
        <div style={{ width: `${pct}%` }} className="flex flex-col gap-1.5 bg-white/[0.02] p-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-500">editor</span>
          {[80, 60, 72, 45].map((w, i) => (
            <span key={i} className="h-1.5 rounded-full bg-white/[0.08]" style={{ width: `${w}%` }} />
          ))}
        </div>
        <motion.div
          onPointerDown={(e) => {
            (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
            setDragging(true);
          }}
          onDoubleClick={() => setPct(50)}
          className="group relative flex w-3 cursor-col-resize items-center justify-center"
        >
          <motion.span
            className="absolute inset-y-0 w-px"
            animate={{ backgroundColor: dragging ? SIGNAL : "rgba(255,255,255,0.12)", width: dragging ? 2 : 1 }}
          />
          <motion.span animate={{ scale: dragging ? 1.15 : 1 }} className="relative z-10 flex h-6 w-3 items-center justify-center rounded-[4px] bg-zinc-800 text-zinc-400">
            <GripVertical className="h-3 w-3" />
          </motion.span>
        </motion.div>
        <div className="flex flex-1 flex-col gap-1.5 p-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-500">preview</span>
          <div className="flex-1 rounded-[6px]" style={{ background: `linear-gradient(135deg, ${SIGNAL}33, transparent)` }} />
        </div>
      </div>
      <Caption>{`${Math.round(pct)} / ${Math.round(100 - pct)} · double-click to reset`}</Caption>
    </div>
  );
}

/* Bento Grid Expand */
const BENTO = [
  { id: "a", title: "Motion", span: "col-span-2 row-span-2", hue: SIGNAL },
  { id: "b", title: "Type", span: "", hue: "#3B82F6" },
  { id: "c", title: "Color", span: "", hue: "#10B981" },
  { id: "d", title: "Grid", span: "col-span-2", hue: "#A855F7" },
];

export function BentoGrid({ size }: SpecimenProps) {
  const [open, setOpen] = useState<string | null>(null);
  const active = BENTO.find((b) => b.id === open);
  return (
    <div className="relative h-full p-3">
      <div className="grid h-full grid-cols-4 grid-rows-3 gap-2">
        {BENTO.map((b) => (
          <motion.button
            key={b.id}
            type="button"
            layoutId={`bento-${b.id}-${size}`}
            onClick={() => setOpen(b.id)}
            whileHover={{ scale: 1.02 }}
            className={`${b.span} flex items-end overflow-hidden rounded-[10px] border border-white/[0.08] p-2 text-left`}
            style={{ background: `linear-gradient(160deg, ${b.hue}40, ${b.hue}10)` }}
          >
            <motion.span layoutId={`bento-t-${b.id}-${size}`} className="text-[12px] font-semibold text-zinc-100">
              {b.title}
            </motion.span>
          </motion.button>
        ))}
        <div className="col-span-2 flex items-center justify-center rounded-[10px] border border-dashed border-white/[0.08]">
          <Caption>tap a tile</Caption>
        </div>
      </div>
      <AnimatePresence>
        {active && (
          <motion.button
            type="button"
            layoutId={`bento-${active.id}-${size}`}
            onClick={() => setOpen(null)}
            className="absolute inset-3 z-10 flex flex-col justify-between overflow-hidden rounded-[14px] border border-white/10 p-4 text-left"
            style={{ background: `linear-gradient(160deg, ${active.hue}60, #09090B)` }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          >
            <motion.span layoutId={`bento-t-${active.id}-${size}`} className="text-[18px] font-semibold text-white">
              {active.title}
            </motion.span>
            <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.15 } }} exit={{ opacity: 0 }} className="text-[12px] text-zinc-300">
              Tile expands via shared layoutId. Tap anywhere to collapse back into the grid.
            </motion.p>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Masonry Reflow */
const MASONRY_HEIGHTS = [60, 90, 45, 75, 55, 100, 40, 70, 85];

export function Masonry(_: SpecimenProps) {
  const [cols, setCols] = useState(3);
  const [items, setItems] = useState(MASONRY_HEIGHTS.map((h, i) => ({ id: i, h })));
  const columns: { id: number; h: number }[][] = Array.from({ length: cols }, () => []);
  const heights = new Array(cols).fill(0);
  items.forEach((it) => {
    const c = heights.indexOf(Math.min(...heights));
    columns[c].push(it);
    heights[c] += it.h + 6;
  });
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {[2, 3, 4].map((n) => (
            <button key={n} type="button" onClick={() => setCols(n)} className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] ${cols === n ? "border-white/30 text-zinc-100" : "border-white/[0.08] text-zinc-500"}`}>
              {n} col
            </button>
          ))}
        </div>
        <ReplayButton label="Shuffle" onClick={() => setItems((it) => [...it].sort(() => Math.random() - 0.5))} />
      </div>
      <div className="flex flex-1 gap-1.5 overflow-hidden">
        {columns.map((col, ci) => (
          <div key={ci} className="flex flex-1 flex-col gap-1.5">
            {col.map((it) => (
              <motion.div
                key={it.id}
                layout
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="rounded-[7px] border border-white/[0.06]"
                style={{ height: it.h * 0.75, background: `hsl(${(it.id * 37) % 360} 60% 55% / 0.22)` }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* Scroll Progress Indicator */
export function ScrollProgress(_: SpecimenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: ref });
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
  const [pct, setPct] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setPct(Math.round(v * 100)));
  return (
    <div className="relative flex h-full flex-col">
      <div className="relative z-10 flex items-center justify-between border-b border-white/[0.06] bg-[#09090B] px-4 py-2">
        <span className="text-[12px] font-semibold text-zinc-100">Reading: Motion 101</span>
        <span className="font-mono text-[10.5px] tabular-nums text-zinc-400">{pct}%</span>
        <motion.span className="absolute inset-x-0 bottom-0 h-[2px] origin-left" style={{ scaleX, background: SIGNAL }} />
      </div>
      <div ref={ref} className="flex-1 overflow-y-auto px-4 py-3">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="mb-3 flex flex-col gap-1.5">
            <span className="h-2 w-1/3 rounded-full bg-white/[0.12]" />
            {[92, 84, 70].map((w, j) => (
              <span key={j} className="h-1.5 rounded-full bg-white/[0.06]" style={{ width: `${w}%` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* Back-to-Top Button */
export function BackToTop(_: SpecimenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY, scrollYProgress } = useScroll({ container: ref });
  const [show, setShow] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setShow(v > 120));
  const ring = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <div className="relative h-full">
      <div ref={ref} className="h-full overflow-y-auto px-4 py-3">
        <Caption>scroll down ↓</Caption>
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} className="mt-2 flex items-center gap-2 rounded-[8px] border border-white/[0.06] bg-white/[0.02] px-3 py-2">
            <span className="h-5 w-5 rounded-full bg-white/[0.08]" />
            <span className="h-1.5 flex-1 rounded-full bg-white/[0.07]" />
          </div>
        ))}
      </div>
      <AnimatePresence>
        {show && (
          <motion.button
            type="button"
            aria-label="Back to top"
            initial={{ opacity: 0, scale: 0.6, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 16 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
            onClick={() => ref.current?.scrollTo({ top: 0, behavior: "smooth" })}
            className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-900 shadow-lg"
          >
            <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
              <motion.circle cx="20" cy="20" r="18" fill="none" stroke={SIGNAL} strokeWidth="2.5" style={{ pathLength: ring }} />
            </svg>
            <ArrowUp className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
