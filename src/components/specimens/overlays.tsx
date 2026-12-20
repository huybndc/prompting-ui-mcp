"use client";

import { useStageTimers } from "./primitives";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Command,
  CornerDownLeft,
  Download,
  FileText,
  Link2,
  MapPin,
  Moon,
  Pencil,
  Search,
  Settings,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { Caption, PillButton, SIGNAL, type SpecimenProps } from "./primitives";

const backdrop = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.18 },
};

/* 5 ─ Modal Dialog */
export function ModalDialog(_: SpecimenProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const overlay = document.querySelector("[data-floating-overlay]");
        if (overlay && rootRef.current && !overlay.contains(rootRef.current)) return;
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  return (
    <div ref={rootRef} className="relative flex h-full items-center justify-center overflow-hidden">
      <PillButton onClick={() => setOpen(true)}>Open dialog</PillButton>
      <div className="absolute bottom-3 left-4">
        <Caption>click backdrop or Esc to dismiss</Caption>
      </div>
      <AnimatePresence>
        {open && (
          <>
            <motion.div {...backdrop} className="absolute inset-0 z-10 bg-black/60 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 4 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="absolute z-20 w-[78%] max-w-[300px] rounded-[14px] border border-white/10 bg-zinc-900 p-4 shadow-2xl"
            >
              <div className="text-[13px] font-semibold text-zinc-100">Delete project?</div>
              <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">This action cannot be undone.</p>
              <div className="mt-4 flex justify-end gap-2">
                <PillButton variant="ghost" onClick={() => setOpen(false)}>Cancel</PillButton>
                <PillButton onClick={() => setOpen(false)}>Delete</PillButton>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* 6 ─ Bottom Sheet (Vaul-style) */
export function BottomSheet(_: SpecimenProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden">
      <PillButton onClick={() => setOpen(true)}>Open sheet</PillButton>
      <div className="absolute left-4 top-3">
        <Caption>drag the handle down to dismiss</Caption>
      </div>
      <AnimatePresence>
        {open && (
          <>
            <motion.div {...backdrop} className="absolute inset-0 z-10 bg-black/50" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.05, bottom: 0.9 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 60 || info.velocity.y > 500) setOpen(false);
              }}
              className="absolute inset-x-0 bottom-0 z-20 cursor-grab touch-none rounded-t-[14px] border-t border-white/10 bg-zinc-900 px-4 pb-5 pt-2.5 active:cursor-grabbing"
            >
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-zinc-600" />
              <div className="text-[13px] font-semibold text-zinc-100">Share</div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {["Copy link", "Email", "Export"].map((l) => (
                  <div key={l} className="rounded-[10px] bg-white/[0.05] px-2 py-2.5 text-center text-[11px] text-zinc-300">
                    {l}
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* 7 ─ Slide-over Drawer */
export function SlideOverDrawer(_: SpecimenProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden">
      <PillButton onClick={() => setOpen(true)}>Open drawer</PillButton>
      <div className="absolute bottom-3 left-4">
        <Caption>x: 100% → 0 · overlays content</Caption>
      </div>
      <AnimatePresence>
        {open && (
          <>
            <motion.div {...backdrop} className="absolute inset-0 z-10 bg-black/50" onClick={() => setOpen(false)} />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className="absolute inset-y-0 right-0 z-20 flex w-[62%] max-w-[260px] flex-col border-l border-white/10 bg-zinc-900 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-zinc-100">Filters</span>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-zinc-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                {["Status", "Owner", "Due date", "Priority"].map((f) => (
                  <div key={f} className="rounded-[10px] border border-white/[0.07] px-3 py-2 text-[12px] text-zinc-300">
                    {f}
                  </div>
                ))}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* 8 ─ Popover */
export function Popover(_: SpecimenProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  return (
    <div className="relative flex h-full items-start justify-center pt-10">
      <div ref={ref} className="relative">
        <PillButton onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <span className="flex items-center gap-1.5">
            <Share2 className="h-3.5 w-3.5" /> Share
          </span>
        </PillButton>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -2 }}
              transition={{ type: "spring", stiffness: 520, damping: 32 }}
              style={{ transformOrigin: "top center" }}
              className="absolute left-1/2 top-[calc(100%+8px)] z-20 w-[200px] -translate-x-1/2 rounded-[12px] border border-white/10 bg-zinc-900 p-1.5 shadow-2xl"
            >
              <div className="absolute -top-[5px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-l border-t border-white/10 bg-zinc-900" />
              {["Copy link", "Invite people", "Export PDF"].map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setOpen(false)}
                  className="relative block w-full rounded-[8px] px-2.5 py-1.5 text-left text-[12px] text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                >
                  {i}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="absolute bottom-3 left-4">
        <Caption>anchored · click outside to close</Caption>
      </div>
    </div>
  );
}

/* 9 ─ Tooltip */
export function Tooltip(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const tipId = useId();
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const open = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = timersForStage.after(() => setShow(true), 300);
  };
  const close = () => {
    if (timer.current) clearTimeout(timer.current);
    setShow(false);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <div className="relative flex h-full items-center justify-center">
      <div className="relative">
        <button
          type="button"
          aria-describedby={show ? tipId : undefined}
          onPointerEnter={open}
          onPointerLeave={close}
          onFocus={open}
          onBlur={close}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-zinc-300 transition-colors hover:border-white/30 hover:text-white"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <AnimatePresence>
          {show && (
            <motion.div
              id={tipId}
              role="tooltip"
              initial={{ opacity: 0, y: 4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 2, scale: 0.98 }}
              transition={{ duration: 0.12 }}
              className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[8px] bg-zinc-100 px-2 py-1 text-[11px] font-medium text-[#09090B]"
            >
              Move to trash
              <span className="ml-1.5 font-mono text-[10px] text-zinc-500">⌫</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="absolute bottom-3 left-4">
        <Caption>hover · 300ms delay</Caption>
      </div>
    </div>
  );
}

/* 10 ─ Command Palette (⌘K) */
const COMMANDS = [
  { icon: FileText, label: "New document" },
  { icon: Search, label: "Search files" },
  { icon: Moon, label: "Toggle dark mode" },
  { icon: Share2, label: "Share workspace" },
  { icon: Settings, label: "Open settings" },
];

export function CommandPalette({ size }: SpecimenProps) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const [ran, setRan] = useState<string | null>(null);
  const items = useMemo(() => COMMANDS.filter((c) => c.label.toLowerCase().includes(q.toLowerCase())), [q]);

  useEffect(() => {
    if (size !== "full") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [size]);

  useEffect(() => setIdx(0), [q]);

  function run(label: string) {
    setRan(label);
    setOpen(false);
    setQ("");
  }

  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 overflow-hidden">
      <PillButton variant="ghost" onClick={() => setOpen(true)}>
        <span className="flex items-center gap-1.5">
          <Command className="h-3.5 w-3.5" /> K — open palette
        </span>
      </PillButton>
      <div className="h-4 font-mono text-[11px] text-zinc-500">{ran ? `ran: ${ran}` : size === "full" ? "or press ⌘K / Ctrl+K" : ""}</div>
      <AnimatePresence>
        {open && (
          <>
            <motion.div {...backdrop} className="absolute inset-0 z-10 bg-black/60" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 500, damping: 34 }}
              className="absolute top-4 z-20 w-[86%] max-w-[340px] overflow-hidden rounded-[14px] border border-white/10 bg-zinc-900 shadow-2xl"
            >
              <div className="flex items-center gap-2 border-b border-white/[0.07] px-3 py-2.5">
                <Search className="h-3.5 w-3.5 text-zinc-500" />
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setIdx((i) => Math.min(i + 1, items.length - 1));
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setIdx((i) => Math.max(i - 1, 0));
                    } else if (e.key === "Enter" && items[idx]) {
                      run(items[idx].label);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      setOpen(false);
                    }
                  }}
                  placeholder="Type a command…"
                  className="w-full bg-transparent text-[12px] text-zinc-100 outline-none placeholder:text-zinc-600"
                />
              </div>
              <ul className="max-h-[150px] overflow-y-auto p-1">
                {items.length === 0 && <li className="px-2.5 py-3 text-[12px] text-zinc-500">No results</li>}
                {items.map((c, i) => (
                  <li key={c.label}>
                    <button
                      type="button"
                      onMouseEnter={() => setIdx(i)}
                      onClick={() => run(c.label)}
                      className="relative flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-left text-[12px] text-zinc-300"
                    >
                      {i === idx && (
                        <motion.span layoutId={`cmdk-hl-${size}`} className="absolute inset-0 rounded-[8px] bg-white/[0.07]" transition={{ type: "spring", stiffness: 600, damping: 40 }} />
                      )}
                      <c.icon className="relative h-3.5 w-3.5 text-zinc-500" />
                      <span className="relative flex-1 text-zinc-200">{c.label}</span>
                      {i === idx && <CornerDownLeft className="relative h-3 w-3 text-zinc-500" />}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Toast Notification (Sonner-style) */
const TOAST_KINDS = [
  { text: "Saved to library", tone: "#10B981" },
  { text: "Prompt copied", tone: "#3B82F6" },
  { text: "Specimen added", tone: SIGNAL },
];

export function ToastNotification(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [toasts, setToasts] = useState<{ id: number; text: string; tone: string }[]>([]);
  const [expanded, setExpanded] = useState(false);
  const seq = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const map = timers.current;
    return () => map.forEach(clearTimeout);
  }, []);
  function dismiss(id: number) {
    setToasts((ts) => ts.filter((t) => t.id !== id));
    const t = timers.current.get(id);
    if (t) clearTimeout(t);
    timers.current.delete(id);
  }
  function push() {
    const id = seq.current++;
    const k = TOAST_KINDS[id % TOAST_KINDS.length];
    setToasts((ts) => [...ts, { id, ...k }].slice(-4));
    timers.current.set(id, timersForStage.after(() => dismiss(id), 3000));
  }
  const visible = toasts.slice(-3);
  return (
    <div className="relative h-full overflow-hidden">
      <div className="flex h-full flex-col items-center justify-center gap-2 pb-10">
        <PillButton onClick={push}>Show toast</PillButton>
        <Caption>auto-dismiss 3s · swipe → to close</Caption>
      </div>
      <ol className="absolute bottom-3 right-3 w-[210px]" onPointerEnter={() => setExpanded(true)} onPointerLeave={() => setExpanded(false)}>
        <AnimatePresence initial={false}>
          {visible.map((t, i) => {
            const fromTop = visible.length - 1 - i;
            return (
              <motion.li
                key={t.id}
                layout
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={{ left: 0.05, right: 0.8 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x > 70 || info.velocity.x > 500) dismiss(t.id);
                }}
                initial={{ y: 40, opacity: 0, scale: 0.9 }}
                animate={{ y: expanded ? -fromTop * 46 : -fromTop * 8, scale: expanded ? 1 : 1 - fromTop * 0.05, opacity: fromTop > 2 ? 0 : 1 }}
                exit={{ x: 220, opacity: 0, transition: { duration: 0.2 } }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                style={{ zIndex: i, transformOrigin: "bottom center" }}
                className="absolute bottom-0 right-0 flex w-full cursor-grab touch-pan-y items-center gap-2 rounded-[10px] border border-white/10 bg-zinc-900 px-3 py-2.5 text-[12px] text-zinc-100 shadow-xl"
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full" style={{ background: t.tone }}>
                  <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                </span>
                {t.text}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </div>
  );
}

/* Dropdown Menu */
const DROPDOWN_ITEMS = [
  { icon: Pencil, label: "Rename" },
  { icon: Copy, label: "Duplicate" },
  { icon: Link2, label: "Copy link" },
  { icon: Download, label: "Export" },
  { icon: Trash2, label: "Delete", danger: true },
];

export function DropdownMenu({ size }: SpecimenProps) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="relative flex h-full flex-col items-center pt-8" onClick={() => setOpen(false)}>
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          onKeyDown={(e) => {
            if (!open) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHover((h) => ((h ?? -1) + 1) % DROPDOWN_ITEMS.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHover((h) => ((h ?? DROPDOWN_ITEMS.length) - 1 + DROPDOWN_ITEMS.length) % DROPDOWN_ITEMS.length);
            } else if (e.key === "Enter" && hover !== null) {
              e.preventDefault();
              setPicked(DROPDOWN_ITEMS[hover].label);
              setOpen(false);
            }
          }}
          className="flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-[12px] font-semibold text-zinc-200 hover:border-white/30"
        >
          Options
          <motion.span animate={{ rotate: open ? 180 : 0 }}>
            <ChevronDown className="h-3.5 w-3.5" />
          </motion.span>
        </motion.button>
        <AnimatePresence>
          {open && (
            <motion.ul
              role="menu"
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -2, transition: { duration: 0.12 } }}
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
              style={{ transformOrigin: "top center" }}
              onPointerLeave={() => setHover(null)}
              className="absolute left-1/2 top-[calc(100%+6px)] z-10 w-[170px] -translate-x-1/2 rounded-[10px] border border-white/10 bg-zinc-900 p-1 shadow-2xl"
            >
              {DROPDOWN_ITEMS.map((it, i) => (
                <motion.li
                  key={it.label}
                  role="menuitem"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: 0.02 + i * 0.025 } }}
                  onPointerEnter={() => setHover(i)}
                  onClick={() => {
                    setPicked(it.label);
                    setOpen(false);
                  }}
                  className={`relative flex cursor-pointer items-center gap-2 rounded-[7px] px-2.5 py-1.5 text-[12px] ${it.danger ? "text-red-400" : "text-zinc-200"} ${it.danger ? "mt-1 border-t border-white/[0.06]" : ""}`}
                >
                  {hover === i && <motion.span layoutId={`dd-hl-${size}`} className="absolute inset-0 rounded-[7px] bg-white/[0.07]" transition={{ type: "spring", stiffness: 600, damping: 40 }} />}
                  <it.icon className="relative h-3.5 w-3.5" />
                  <span className="relative">{it.label}</span>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
      <div className="absolute bottom-3 left-4">
        <Caption>{picked ? `selected: ${picked}` : "click · ↑↓ Enter · click outside to close"}</Caption>
      </div>
    </div>
  );
}

/* Context Menu */
export function ContextMenu(_: SpecimenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const W = 150;
  const H = 128;
  function onContext(e: React.MouseEvent) {
    e.preventDefault();
    const r = ref.current!.getBoundingClientRect();
    const x = Math.min(e.clientX - r.left, r.width - W - 6);
    const y = Math.min(e.clientY - r.top, r.height - H - 6);
    setPos({ x: Math.max(6, x), y: Math.max(6, y) });
  }
  useEffect(() => {
    if (!pos) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setPos(null);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [pos]);
  return (
    <div ref={ref} className="relative h-full select-none" onContextMenu={onContext} onClick={() => setPos(null)}>
      <div className="m-4 flex h-[calc(100%-32px)] flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed border-white/10 text-center">
        <span className="text-[13px] text-zinc-300">Right-click anywhere here</span>
        <Caption>{last ? `ran: ${last}` : "or long-press on touch"}</Caption>
      </div>
      <AnimatePresence>
        {pos && (
          <motion.div
            key={`${pos.x}-${pos.y}`}
            role="menu"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.1 } }}
            transition={{ type: "spring", stiffness: 600, damping: 34 }}
            style={{ left: pos.x, top: pos.y, width: W, transformOrigin: "top left" }}
            className="absolute z-20 rounded-[10px] border border-white/10 bg-zinc-900/95 p-1 shadow-2xl backdrop-blur"
            onClick={(e) => e.stopPropagation()}
          >
            {[
              { icon: Copy, label: "Copy", k: "⌘C" },
              { icon: Bookmark, label: "Bookmark", k: "⌘D" },
              { icon: Share2, label: "Share…", k: "" },
              { icon: Trash2, label: "Delete", k: "⌫" },
            ].map((it) => (
              <button
                key={it.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setLast(it.label);
                  setPos(null);
                }}
                className={`flex w-full items-center gap-2 rounded-[7px] px-2 py-1.5 text-left text-[12px] hover:bg-white/[0.07] ${it.label === "Delete" ? "text-red-400" : "text-zinc-200"}`}
              >
                <it.icon className="h-3.5 w-3.5" />
                <span className="flex-1">{it.label}</span>
                <span className="font-mono text-[10px] text-zinc-500">{it.k}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Hover Card */
export function HoverCard(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [open, setOpen] = useState(false);
  const openT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = useId();
  useEffect(() => () => {
    if (openT.current) clearTimeout(openT.current);
    if (closeT.current) clearTimeout(closeT.current);
  }, []);
  function enter() {
    if (closeT.current) clearTimeout(closeT.current);
    openT.current = timersForStage.after(() => setOpen(true), 500);
  }
  function leave() {
    if (openT.current) clearTimeout(openT.current);
    closeT.current = timersForStage.after(() => setOpen(false), 150);
  }
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-6">
      <p className="text-[13px] leading-relaxed text-zinc-300">
        Designed by{" "}
        <span className="relative inline-block" onPointerEnter={enter} onPointerLeave={leave} onFocus={enter} onBlur={leave}>
          <button type="button" aria-describedby={open ? id : undefined} className="font-semibold underline decoration-dotted underline-offset-4" style={{ color: SIGNAL }}>
            @linh.ng
          </button>
          <AnimatePresence>
            {open && (
              <motion.div
                id={id}
                role="tooltip"
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }}
                transition={{ type: "spring", stiffness: 500, damping: 32 }}
                className="absolute left-1/2 top-[calc(100%+8px)] z-20 w-[220px] -translate-x-1/2 rounded-[12px] border border-white/10 bg-zinc-900 p-3 text-left shadow-2xl"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full text-[12px] font-semibold text-white" style={{ background: SIGNAL }}>
                    LN
                  </div>
                  <div>
                    <div className="text-[12.5px] font-semibold text-zinc-100">Linh Nguyễn</div>
                    <div className="text-[11px] text-zinc-500">@linh.ng</div>
                  </div>
                </div>
                <p className="mt-2 text-[11.5px] leading-snug text-zinc-400">Motion designer. Spring physics enjoyer.</p>
                <div className="mt-2 flex items-center gap-1 text-[10.5px] text-zinc-500">
                  <MapPin className="h-3 w-3" /> Hà Nội · 2.4k followers
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </span>{" "}
        for the Prompting specimen library.
      </p>
      <Caption>hover 500ms to open · 150ms close delay</Caption>
    </div>
  );
}

/* Confirm Popover */
export function ConfirmPopover(_: SpecimenProps) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(["Old draft", "Untitled", "Copy of spec"]);
  const [target, setTarget] = useState<string | null>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) confirmRef.current?.focus();
  }, [open]);
  return (
    <div className="flex h-full flex-col justify-center gap-1.5 px-5" onClick={() => setOpen(false)}>
      <AnimatePresence initial={false}>
        {rows.map((r) => (
          <motion.div
            key={r}
            layout
            exit={{ opacity: 0, x: -20, height: 0 }}
            className="relative flex items-center justify-between rounded-[10px] border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[12.5px] text-zinc-200"
          >
            {r}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                aria-label={`Delete ${r}`}
                onClick={() => {
                  setTarget(r);
                  setOpen(target !== r || !open);
                }}
                className="rounded-[6px] p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <AnimatePresence>
                {open && target === r && (
                  <motion.div
                    role="alertdialog"
                    initial={{ opacity: 0, scale: 0.9, x: 6 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 600, damping: 32 }}
                    style={{ transformOrigin: "right center" }}
                    className="absolute right-[calc(100%+8px)] top-1/2 z-10 flex -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-white/10 bg-zinc-900 px-2 py-1.5 shadow-xl"
                  >
                    <span className="px-1 text-[11.5px] text-zinc-300">Chắc chưa?</span>
                    <button type="button" onClick={() => setOpen(false)} className="rounded-[6px] px-2 py-0.5 text-[11px] text-zinc-300 hover:bg-white/[0.06]">
                      Huỷ
                    </button>
                    <button
                      ref={confirmRef}
                      type="button"
                      onClick={() => {
                        setRows((rs) => rs.filter((x) => x !== r));
                        setOpen(false);
                      }}
                      className="rounded-[6px] bg-red-500 px-2 py-0.5 text-[11px] font-semibold text-white"
                    >
                      Xoá
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      {rows.length === 0 && (
        <button type="button" onClick={() => setRows(["Old draft", "Untitled", "Copy of spec"])} className="self-center font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-400 hover:text-white">
          reset rows
        </button>
      )}
    </div>
  );
}

/* Lightbox Zoom */
const PHOTOS = [
  "linear-gradient(135deg,#FF4A00,#7C2D12)",
  "linear-gradient(135deg,#0EA5E9,#1E3A8A)",
  "linear-gradient(135deg,#10B981,#064E3B)",
  "linear-gradient(135deg,#A855F7,#3B0764)",
];

export function LightboxZoom({ size }: SpecimenProps) {
  const [sel, setSel] = useState<number | null>(null);
  return (
    <div className="relative h-full p-4">
      <div className="grid h-full grid-cols-2 gap-2">
        {PHOTOS.map((p, i) => (
          <motion.button
            key={i}
            type="button"
            layoutId={`lb-${size}-${i}`}
            onClick={() => setSel(i)}
            style={{ background: p, borderRadius: 10 }}
            className="cursor-zoom-in"
            whileHover={{ scale: 1.02 }}
            aria-label={`Open photo ${i + 1}`}
          />
        ))}
      </div>
      <AnimatePresence>
        {sel !== null && (
          <>
            <motion.div key="bd" className="absolute inset-0 z-10 bg-black/85" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSel(null)} />
            <motion.button
              key="photo"
              type="button"
              layoutId={`lb-${size}-${sel}`}
              onClick={() => setSel(null)}
              style={{ background: PHOTOS[sel], borderRadius: 14 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="absolute inset-x-6 inset-y-5 z-20 cursor-zoom-out"
              aria-label="Close photo"
            />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Spotlight Tour / Coachmark */
const TOUR = [
  { x: 12, y: 12, w: 90, h: 30, title: "Search", body: "Tìm hiệu ứng bằng cảm giác tiếng Việt." },
  { x: 0, y: 0, w: 32, h: 30, right: true, title: "Theme", body: "Đổi sáng / tối bất cứ lúc nào." },
  { x: 12, y: 54, w: 0, h: 74, full: true, title: "Specimens", body: "Bấm vào thẻ để xem chi tiết và phát âm." },
];

export function CoachmarkTour(_: SpecimenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<number | null>(null);
  const [box, setBox] = useState({ w: 300, h: 230 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const s = step !== null ? TOUR[step] : null;
  const rect = s ? { left: s.right ? box.w - 12 - s.w : s.x, top: s.y, width: s.full ? box.w - 24 : s.w, height: s.h } : null;
  return (
    <div ref={ref} className="relative h-full overflow-hidden">
      <div className="flex items-center justify-between p-3">
        <div className="flex h-[30px] w-[90px] items-center gap-1.5 rounded-full border border-white/10 px-2.5 text-[11px] text-zinc-500">
          <Search className="h-3 w-3" /> Search
        </div>
        <div className="flex h-[30px] w-[32px] items-center justify-center rounded-full border border-white/10 text-zinc-400">
          <Moon className="h-3.5 w-3.5" />
        </div>
      </div>
      <div className="mx-3 grid h-[74px] grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-[8px] bg-white/[0.05]" />
        ))}
      </div>
      {step === null && (
        <div className="absolute inset-x-0 bottom-4 flex justify-center">
          <PillButton onClick={() => setStep(0)}>Start tour</PillButton>
        </div>
      )}
      <AnimatePresence>
        {rect && s && (
          <>
            <motion.div
              key="hole"
              className="pointer-events-none absolute z-10 rounded-[10px]"
              initial={{ opacity: 0, ...rect }}
              animate={{ opacity: 1, ...rect }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              style={{ boxShadow: "0 0 0 9999px rgba(0,0,0,0.72)", outline: `2px solid ${SIGNAL}`, outlineOffset: 2 }}
            />
            <motion.div
              key="tip"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, top: rect.top + rect.height + 12, left: Math.min(Math.max(rect.left, 12), box.w - 212) }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              className="absolute z-20 w-[200px] rounded-[10px] bg-zinc-100 p-3 text-zinc-900 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold">{s.title}</span>
                <span className="font-mono text-[10px] text-zinc-500">
                  {step! + 1}/{TOUR.length}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] leading-snug text-zinc-600">{s.body}</p>
              <div className="mt-2 flex justify-end gap-1.5">
                <button type="button" onClick={() => setStep(null)} className="rounded-full px-2 py-0.5 text-[11px] text-zinc-500 hover:text-zinc-900">
                  Skip
                </button>
                <button
                  type="button"
                  onClick={() => setStep((st) => (st! + 1 < TOUR.length ? st! + 1 : null))}
                  className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-semibold text-white"
                >
                  {step! + 1 < TOUR.length ? "Next" : "Done"}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Action Sheet (iOS) */
export function ActionSheet(_: SpecimenProps) {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const actions = [
    { label: "Share photo", icon: Share2 },
    { label: "Save to Files", icon: Download },
    { label: "Delete photo", icon: Trash2, danger: true },
  ];
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-2 overflow-hidden">
      <PillButton onClick={() => setOpen(true)}>Open action sheet</PillButton>
      <Caption>{last ? `chose: ${last}` : "iOS-style · Cancel is separate"}</Caption>
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="bd" className="absolute inset-0 z-10 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div
              key="sheet"
              role="dialog"
              initial={{ y: "110%" }}
              animate={{ y: 0 }}
              exit={{ y: "110%" }}
              transition={{ type: "spring", stiffness: 400, damping: 38 }}
              className="absolute inset-x-3 bottom-3 z-20 flex flex-col gap-2"
            >
              <div className="overflow-hidden rounded-[12px] bg-zinc-800/95 backdrop-blur">
                {actions.map((a, i) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={() => {
                      setLast(a.label);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-center gap-2 py-2.5 text-[13px] hover:bg-white/[0.06] ${i ? "border-t border-white/[0.08]" : ""} ${a.danger ? "text-red-400" : "text-sky-400"}`}
                  >
                    <a.icon className="h-3.5 w-3.5" />
                    {a.label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-[12px] bg-zinc-800 py-2.5 text-[13px] font-semibold text-sky-400 hover:bg-zinc-700">
                Cancel
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
