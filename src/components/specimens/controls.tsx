"use client";

import { useStageTimers } from "./primitives";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimate } from "framer-motion";
import {
  BellRing,
  Check,
  ChevronDown,
  Copy,
  Heart,
  Image as ImageIcon,
  Loader2,
  Mic,
  Minus,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  Share2,
  Star,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Caption, ReplayButton, SIGNAL, type SpecimenProps } from "./primitives";

const SPRING = { type: "spring" as const, stiffness: 500, damping: 32 };

/* Spring Toggle Switch */
export function SpringToggle(_: SpecimenProps) {
  const [items, setItems] = useState([
    { label: "Wi-Fi", on: true },
    { label: "Dark mode", on: false },
    { label: "Notifications", on: true },
  ]);
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-6">
      {items.map((it, i) => (
        <div key={it.label} className="flex items-center justify-between">
          <span className="text-[12.5px] text-zinc-300">{it.label}</span>
          <motion.button
            type="button"
            role="switch"
            aria-checked={it.on}
            aria-label={it.label}
            onClick={() => setItems((arr) => arr.map((x, j) => (j === i ? { ...x, on: !x.on } : x)))}
            className={`flex h-7 w-12 items-center rounded-full p-[3px] ${it.on ? "justify-end" : "justify-start"}`}
            animate={{ backgroundColor: it.on ? SIGNAL : "#3F3F46" }}
            transition={{ duration: 0.2 }}
            whileTap="press"
          >
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 700, damping: 30 }}
              variants={{ press: { width: 26 } }}
              className="block h-[22px] w-[22px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
            />
          </motion.button>
        </div>
      ))}
      <Caption>role=switch · press &amp; hold stretches knob</Caption>
    </div>
  );
}

/* Checkbox Path Draw */
export function CheckboxDraw(_: SpecimenProps) {
  const [todos, setTodos] = useState([
    { label: "Design tokens", done: true },
    { label: "Spring toggle", done: false },
    { label: "Ship to prod", done: false },
  ]);
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 px-6">
      {todos.map((t, i) => (
        <button
          key={t.label}
          type="button"
          role="checkbox"
          aria-checked={t.done}
          onClick={() => setTodos((arr) => arr.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
          className="flex items-center gap-3 text-left"
        >
          <motion.span
            animate={{ backgroundColor: t.done ? SIGNAL : "rgba(0,0,0,0)", borderColor: t.done ? SIGNAL : "#52525B", scale: t.done ? [0.85, 1] : 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className="flex h-5 w-5 items-center justify-center rounded-[6px] border-[1.5px]"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
              <motion.path
                d="M5 12.5l4.5 4.5L19 7.5"
                stroke="white"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={false}
                animate={{ pathLength: t.done ? 1 : 0, opacity: t.done ? 1 : 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              />
            </svg>
          </motion.span>
          <span className="relative text-[13px]">
            <motion.span animate={{ color: t.done ? "#71717A" : "#E4E4E7" }}>{t.label}</motion.span>
            <motion.span
              aria-hidden
              className="absolute left-0 top-1/2 h-px w-full origin-left bg-zinc-500"
              initial={false}
              animate={{ scaleX: t.done ? 1 : 0 }}
              transition={{ duration: 0.25, delay: t.done ? 0.1 : 0 }}
            />
          </span>
        </button>
      ))}
      <Caption>pathLength 0 → 1 · 220ms</Caption>
    </div>
  );
}

/* Radio Dot Bounce */
export function RadioBounce(_: SpecimenProps) {
  const opts = ["Free", "Pro · $12", "Team · $49"];
  const [sel, setSel] = useState(1);
  return (
    <div className="flex h-full flex-col justify-center gap-2 px-6" role="radiogroup" aria-label="Plan">
      {opts.map((o, i) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={sel === i}
          onClick={() => setSel(i)}
          className={`flex items-center gap-3 rounded-[10px] border px-3 py-2 text-left text-[13px] transition-colors ${
            sel === i ? "border-white/25 bg-white/[0.05] text-zinc-100" : "border-white/[0.07] text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <motion.span
            animate={{ borderColor: sel === i ? SIGNAL : "#52525B" }}
            className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-[1.5px]"
          >
            <AnimatePresence>
              {sel === i && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 600, damping: 15 }}
                  className="h-2 w-2 rounded-full"
                  style={{ background: SIGNAL }}
                />
              )}
            </AnimatePresence>
          </motion.span>
          {o}
        </button>
      ))}
    </div>
  );
}

/* Copy-to-Checkmark Morph */
export function CopyMorph(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const text = "npm i framer-motion";
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  function copy() {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = timersForStage.after(() => setCopied(false), 1600);
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <div className="flex items-center gap-2 rounded-[10px] border border-white/10 bg-white/[0.03] py-1.5 pl-3.5 pr-1.5 font-mono text-[12.5px] text-zinc-200">
        <span className="text-zinc-500">$</span> {text}
        <motion.button
          type="button"
          onClick={copy}
          whileTap={{ scale: 0.9 }}
          aria-label={copied ? "Copied" : "Copy"}
          className="relative ml-2 flex h-8 w-8 items-center justify-center overflow-hidden rounded-[8px] border border-white/10 hover:bg-white/[0.06]"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {copied ? (
              <motion.span
                key="check"
                initial={{ scale: 0.4, opacity: 0, rotate: -45 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
              >
                <Check className="h-4 w-4 text-emerald-400" />
              </motion.span>
            ) : (
              <motion.span
                key="copy"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0, filter: "blur(4px)" }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
              >
                <Copy className="h-4 w-4" />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
      <AnimatePresence mode="wait">
        <motion.span key={String(copied)} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
          <Caption>{copied ? "copied to clipboard" : "click the copy icon"}</Caption>
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

/* Hold-to-Delete */
export function HoldToDelete(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [holding, setHolding] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const HOLD = 1.2;
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  function start() {
    if (deleted) return;
    setHolding(true);
    timer.current = timersForStage.after(() => {
      setHolding(false);
      setDeleted(true);
    }, HOLD * 1000);
  }
  function cancel() {
    if (timer.current) clearTimeout(timer.current);
    setHolding(false);
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <AnimatePresence mode="wait">
        {deleted ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3">
            <span className="text-[13px] text-zinc-300">Project deleted.</span>
            <ReplayButton onClick={() => setDeleted(false)} label="Restore" />
          </motion.div>
        ) : (
          <motion.button
            key="btn"
            type="button"
            onPointerDown={start}
            onPointerUp={cancel}
            onPointerLeave={cancel}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !holding) start();
            }}
            onKeyUp={cancel}
            animate={{ scale: holding ? 0.97 : 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="relative flex select-none items-center gap-2 overflow-hidden rounded-full border border-red-500/40 px-5 py-2.5 text-[13px] font-semibold text-red-300"
          >
            <motion.span
              aria-hidden
              className="absolute inset-0 origin-left bg-red-500"
              initial={false}
              animate={{ scaleX: holding ? 1 : 0 }}
              transition={holding ? { duration: HOLD, ease: "linear" } : { type: "spring", stiffness: 400, damping: 40 }}
            />
            <span className={`relative flex items-center gap-2 ${holding ? "text-white" : ""}`}>
              <Trash2 className="h-4 w-4" /> Hold to delete
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      <Caption>press &amp; hold 1.2s · release early cancels</Caption>
    </div>
  );
}

/* Long-Press Confirm */
export function LongPressConfirm(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [holding, setHolding] = useState(false);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const C = 2 * Math.PI * 34;
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  function start() {
    setHolding(true);
    setPicked(null);
    timer.current = timersForStage.after(() => {
      setHolding(false);
      setOpen(true);
    }, 700);
  }
  function cancel() {
    if (timer.current) clearTimeout(timer.current);
    setHolding(false);
  }
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 p-4" onClick={() => open && setOpen(false)}>
      <div className="relative">
        <svg className="pointer-events-none absolute -inset-3 h-[calc(100%+24px)] w-[calc(100%+24px)] -rotate-90" viewBox="0 0 76 76">
          <motion.circle
            cx="38"
            cy="38"
            r="34"
            fill="none"
            stroke={SIGNAL}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={C}
            initial={false}
            animate={{ strokeDashoffset: holding ? 0 : C }}
            transition={holding ? { duration: 0.7, ease: "linear" } : { duration: 0.2 }}
          />
        </svg>
        <motion.button
          type="button"
          onPointerDown={start}
          onPointerUp={cancel}
          onPointerLeave={cancel}
          onContextMenu={(e) => e.preventDefault()}
          animate={{ scale: holding ? 0.92 : open ? 1.05 : 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 20 }}
          className="flex h-[52px] w-[52px] select-none items-center justify-center rounded-[14px] bg-zinc-800 text-zinc-200"
          aria-label="Long press for options"
        >
          <ImageIcon className="h-5 w-5" />
        </motion.button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={SPRING}
            className="absolute top-[62%] z-10 flex overflow-hidden rounded-[10px] border border-white/10 bg-zinc-900 text-[12px] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {["Share", "Delete"].map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => {
                  setPicked(a);
                  setOpen(false);
                }}
                className={`px-3.5 py-2 hover:bg-white/[0.06] ${a === "Delete" ? "text-red-400" : "text-zinc-200"}`}
              >
                {a}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="absolute bottom-3 left-4">
        <Caption>{picked ? `chose: ${picked}` : "long-press the tile · 700ms"}</Caption>
      </div>
    </div>
  );
}

/* Ripple Button */
export function RippleButton(_: SpecimenProps) {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; s: number }[]>([]);
  const seq = useRef(0);
  function add(e: React.PointerEvent<HTMLButtonElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const s = Math.max(r.width, r.height) * 2;
    const id = seq.current++;
    setRipples((rs) => [...rs, { id, x: e.clientX - r.left, y: e.clientY - r.top, s }]);
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <button
        type="button"
        onPointerDown={add}
        className="relative overflow-hidden rounded-[10px] px-8 py-3 text-[13px] font-semibold text-white"
        style={{ background: SIGNAL }}
      >
        <span className="relative z-10">Click anywhere on me</span>
        <AnimatePresence>
          {ripples.map((r) => (
            <motion.span
              key={r.id}
              className="pointer-events-none absolute rounded-full bg-white"
              style={{ left: r.x - r.s / 2, top: r.y - r.s / 2, width: r.s, height: r.s }}
              initial={{ scale: 0, opacity: 0.35 }}
              animate={{ scale: 1, opacity: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              onAnimationComplete={() => setRipples((rs) => rs.filter((x) => x.id !== r.id))}
            />
          ))}
        </AnimatePresence>
      </button>
      <Caption>ripple spawns at pointer · 600ms</Caption>
    </div>
  );
}

/* Loading Button Morph */
export function LoadingButtonMorph(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  function submit() {
    if (state !== "idle") return;
    setState("loading");
    timers.current.push(timersForStage.after(() => setState("done"), 1400));
    timers.current.push(timersForStage.after(() => setState("idle"), 2900));
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <motion.button
        type="button"
        layout
        onClick={submit}
        disabled={state !== "idle"}
        aria-busy={state === "loading"}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        style={{ borderRadius: 999 }}
        animate={{ backgroundColor: state === "done" ? "#10B981" : SIGNAL }}
        className={`flex h-11 items-center justify-center overflow-hidden text-[13px] font-semibold text-white ${state === "idle" ? "px-7" : "w-11"}`}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {state === "idle" && (
            <motion.span key="t" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
              Submit order
            </motion.span>
          )}
          {state === "loading" && (
            <motion.span key="l" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}>
              <Loader2 className="h-5 w-5 animate-spin" />
            </motion.span>
          )}
          {state === "done" && (
            <motion.span key="d" initial={{ opacity: 0, scale: 0.3, rotate: -60 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0 }}>
              <Check className="h-5 w-5" strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
      <Caption>{state === "idle" ? "click to submit" : state === "loading" ? "aria-busy · disabled" : "success ✓"}</Caption>
    </div>
  );
}

/* Icon Swap Morph */
const SWAPS = [
  { a: Play, b: Pause, la: "play", lb: "pause" },
  { a: Sun, b: Moon, la: "light", lb: "dark" },
  { a: Volume2, b: VolumeX, la: "sound", lb: "muted" },
];

export function IconSwapMorph(_: SpecimenProps) {
  const [flags, setFlags] = useState([false, false, false]);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-4">
      <div className="flex gap-4">
        {SWAPS.map((s, i) => {
          const Icon = flags[i] ? s.b : s.a;
          return (
            <div key={s.la} className="flex flex-col items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => setFlags((f) => f.map((v, j) => (j === i ? !v : v)))}
                aria-label={flags[i] ? s.lb : s.la}
                className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/[0.04] text-zinc-100 hover:bg-white/[0.08]"
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={String(flags[i])}
                    initial={{ rotate: -90, scale: 0.5, opacity: 0, filter: "blur(4px)" }}
                    animate={{ rotate: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
                    exit={{ rotate: 90, scale: 0.5, opacity: 0, filter: "blur(4px)" }}
                    transition={{ type: "spring", stiffness: 500, damping: 28 }}
                  >
                    <Icon className="h-5 w-5" />
                  </motion.span>
                </AnimatePresence>
              </motion.button>
              <Caption>{flags[i] ? s.lb : s.la}</Caption>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* Split Button */
const SPLIT_ACTIONS = ["Merge pull request", "Squash and merge", "Rebase and merge"];

export function SplitButton(_: SpecimenProps) {
  const [action, setAction] = useState(0);
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useState(0);
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 p-4" onClick={() => setOpen(false)}>
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <div className="flex overflow-hidden rounded-[10px] text-[12.5px] font-semibold text-white" style={{ background: SIGNAL }}>
          <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => setFlash((f) => f + 1)} className="px-4 py-2 hover:bg-black/10">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={action} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} className="block">
                {SPLIT_ACTIONS[action]}
              </motion.span>
            </AnimatePresence>
          </motion.button>
          <button type="button" aria-label="More merge options" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="border-l border-black/20 px-2 hover:bg-black/10">
            <motion.span animate={{ rotate: open ? 180 : 0 }} className="block">
              <ChevronDown className="h-4 w-4" />
            </motion.span>
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div
              role="menu"
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -2 }}
              transition={SPRING}
              style={{ transformOrigin: "top right" }}
              className="absolute right-0 top-[calc(100%+6px)] z-10 w-[200px] rounded-[10px] border border-white/10 bg-zinc-900 p-1 shadow-xl"
            >
              {SPLIT_ACTIONS.map((a, i) => (
                <button
                  key={a}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAction(i);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-[7px] px-2.5 py-1.5 text-left text-[12px] text-zinc-200 hover:bg-white/[0.06]"
                >
                  {a}
                  {i === action && <Check className="h-3.5 w-3.5" style={{ color: SIGNAL }} />}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="absolute bottom-3 left-4">
        <Caption>{flash ? `ran “${SPLIT_ACTIONS[action]}” ×${flash}` : "main = default · chevron = options"}</Caption>
      </div>
    </div>
  );
}

/* Stepper Counter */
export function StepperCounter(_: SpecimenProps) {
  const [n, setN] = useState(2);
  const [dir, setDir] = useState(1);
  const [scope, animate] = useAnimate();
  const MIN = 0;
  const MAX = 9;
  function step(d: number) {
    const next = n + d;
    if (next < MIN || next > MAX) {
      animate(scope.current, { x: [0, -6, 6, -4, 4, 0] }, { duration: 0.35 });
      return;
    }
    setDir(d);
    setN(next);
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <div ref={scope} className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
        <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => step(-1)} aria-label="Decrease" className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 hover:bg-white/[0.08] disabled:opacity-40" disabled={n === MIN}>
          <Minus className="h-4 w-4" />
        </motion.button>
        <div className="relative h-9 w-10 overflow-hidden text-center font-mono text-[18px] font-semibold tabular-nums leading-9 text-zinc-100" aria-live="polite">
          <AnimatePresence initial={false} custom={dir}>
            <motion.span
              key={n}
              custom={dir}
              variants={{ enter: (d: number) => ({ y: d > 0 ? 24 : -24, opacity: 0 }), center: { y: 0, opacity: 1 }, exit: (d: number) => ({ y: d > 0 ? -24 : 24, opacity: 0 }) }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className="absolute inset-0"
            >
              {n}
            </motion.span>
          </AnimatePresence>
        </div>
        <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => step(1)} aria-label="Increase" className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 hover:bg-white/[0.08] disabled:opacity-40" disabled={n === MAX}>
          <Plus className="h-4 w-4" />
        </motion.button>
      </div>
      <Caption>min {MIN} · max {MAX} · digit slides by direction</Caption>
    </div>
  );
}

/* Segmented Control */
export function SegmentedControl({ size }: SpecimenProps) {
  const opts = ["Day", "Week", "Month", "Year"];
  const [sel, setSel] = useState(1);
  const bars = [
    [4, 7, 5, 9, 6, 8, 3],
    [6, 4, 8, 5, 7, 9, 6],
    [3, 5, 7, 9, 8, 6, 4],
    [9, 7, 8, 6, 5, 7, 8],
  ][sel];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-4">
      <div role="radiogroup" className="flex rounded-[10px] bg-white/[0.06] p-[3px]">
        {opts.map((o, i) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={sel === i}
            onClick={() => setSel(i)}
            className={`relative rounded-[8px] px-3.5 py-1.5 text-[12px] font-medium transition-colors ${sel === i ? "text-[#09090B]" : "text-zinc-400 hover:text-zinc-200"}`}
          >
            {sel === i && <motion.span layoutId={`seg-thumb-${size}`} className="absolute inset-0 rounded-[8px] bg-zinc-100 shadow" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
            <span className="relative">{o}</span>
          </button>
        ))}
      </div>
      <div className="flex h-16 items-end gap-1.5">
        {bars.map((h, i) => (
          <motion.div key={i} className="w-4 rounded-t-[4px]" style={{ background: i === 3 ? SIGNAL : "#3F3F46" }} animate={{ height: h * 6 }} transition={{ type: "spring", stiffness: 300, damping: 24, delay: i * 0.02 }} />
        ))}
      </div>
    </div>
  );
}

/* Rating Star Bounce */
export function RatingStars(_: SpecimenProps) {
  const [value, setValue] = useState(0);
  const [hover, setHover] = useState(0);
  const [burst, setBurst] = useState(0);
  const shown = hover || value;
  const labels = ["", "Tệ", "Tạm", "Ổn", "Tốt", "Tuyệt vời!"];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4">
      <div className="flex gap-1" onPointerLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <motion.button
            key={`${i}-${burst}`}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={`${i} stars`}
            onPointerEnter={() => setHover(i)}
            onClick={() => {
              setValue(i);
              setBurst((b) => b + 1);
            }}
            initial={burst > 0 && i <= value ? { scale: 0.6 } : false}
            animate={{ scale: hover === i ? 1.15 : 1 }}
            whileTap={{ scale: 0.85 }}
            transition={{ type: "spring", stiffness: 500, damping: 12, delay: burst > 0 && i <= value ? i * 0.04 : 0 }}
            className="p-1"
          >
            <Star className="h-7 w-7 transition-colors duration-150" style={{ color: i <= shown ? "#FBBF24" : "#52525B", fill: i <= shown ? "#FBBF24" : "transparent" }} />
          </motion.button>
        ))}
      </div>
      <div className="h-5 text-[13px] font-medium text-zinc-200">
        <AnimatePresence mode="wait">
          <motion.span key={shown} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="block">
            {labels[shown] || <span className="text-zinc-500">Hover to preview</span>}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* Like Heart Burst */
export function LikeHeartBurst(_: SpecimenProps) {
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(128);
  const [burst, setBurst] = useState(0);
  function toggle() {
    setLiked((l) => !l);
    setCount((c) => (liked ? c - 1 : c + 1));
    if (!liked) setBurst((b) => b + 1);
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4">
      <motion.button type="button" onClick={toggle} whileTap={{ scale: 0.85 }} aria-pressed={liked} aria-label="Like" className="relative flex h-16 w-16 items-center justify-center">
        <AnimatePresence>
          {liked &&
            Array.from({ length: 8 }).map((_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return (
                <motion.span
                  key={`${burst}-${i}`}
                  className="absolute h-1.5 w-1.5 rounded-full"
                  style={{ background: i % 2 ? "#F43F5E" : "#FBBF24" }}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{ x: Math.cos(a) * 32, y: Math.sin(a) * 32, scale: 0, opacity: 0 }}
                  transition={{ duration: 0.55, ease: "easeOut" }}
                />
              );
            })}
        </AnimatePresence>
        <motion.span initial={false} animate={{ scale: liked ? [0.6, 1.25, 1] : 1 }} transition={{ duration: 0.4 }}>
          <Heart className="h-9 w-9 transition-colors" style={{ color: liked ? "#F43F5E" : "#A1A1AA", fill: liked ? "#F43F5E" : "transparent" }} />
        </motion.span>
      </motion.button>
      <div className="flex h-5 overflow-hidden font-mono text-[13px] tabular-nums text-zinc-200">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={count} initial={{ y: liked ? 14 : -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: liked ? -14 : 14, opacity: 0 }}>
            {count}
          </motion.span>
        </AnimatePresence>
        <span className="ml-1 text-zinc-500">likes</span>
      </div>
    </div>
  );
}

/* Mute / Unmute Wave */
export function MuteWave(_: SpecimenProps) {
  const [muted, setMuted] = useState(false);
  const bars = [0.5, 0.9, 0.6, 1, 0.7];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <motion.button
        type="button"
        onClick={() => setMuted((m) => !m)}
        whileTap={{ scale: 0.94 }}
        aria-pressed={muted}
        className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 hover:bg-white/[0.07]"
      >
        <motion.span animate={{ color: muted ? "#71717A" : SIGNAL }}>{muted ? <VolumeX className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</motion.span>
        <div className="flex h-6 items-center gap-[3px]">
          {bars.map((b, i) => (
            <motion.span
              key={i}
              className="w-[3px] rounded-full"
              style={{ height: 24, originY: 0.5 }}
              animate={muted ? { scaleY: 0.1, backgroundColor: "#52525B" } : { scaleY: [b * 0.3, b, b * 0.45, b * 0.85, b * 0.3], backgroundColor: SIGNAL }}
              transition={muted ? { type: "spring", stiffness: 400, damping: 30 } : { duration: 0.9 + i * 0.1, repeat: Infinity, ease: "easeInOut" }}
            />
          ))}
        </div>
        <span className="w-14 text-left text-[12px] text-zinc-300">{muted ? "Muted" : "Live"}</span>
      </motion.button>
      <Caption>click to mute / unmute</Caption>
    </div>
  );
}

/* Expandable FAB */
const FAB_ACTIONS = [
  { icon: Pencil, label: "New note" },
  { icon: ImageIcon, label: "Upload" },
  { icon: Share2, label: "Share" },
  { icon: BellRing, label: "Remind" },
];

export function ExpandableFab(_: SpecimenProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative h-full" onClick={() => setOpen(false)}>
      <div className="absolute left-4 top-3">
        <Caption>speed dial · stagger 40ms</Caption>
      </div>
      <AnimatePresence>{open && <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}</AnimatePresence>
      <div className="absolute bottom-4 right-4 flex flex-col items-end gap-2" onClick={(e) => e.stopPropagation()}>
        <AnimatePresence>
          {open &&
            FAB_ACTIONS.map((a, i) => {
              const rev = FAB_ACTIONS.length - 1 - i;
              return (
                <motion.button
                  key={a.label}
                  type="button"
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 16, scale: 0.6 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 500, damping: 26, delay: rev * 0.04 } }}
                  exit={{ opacity: 0, y: 10, scale: 0.6, transition: { duration: 0.12, delay: i * 0.02 } }}
                  className="flex items-center gap-2"
                >
                  <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-200 shadow">{a.label}</span>
                  <span className="mr-1 flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-900 shadow-lg">
                    <a.icon className="h-4 w-4" />
                  </span>
                </motion.button>
              );
            })}
        </AnimatePresence>
        <motion.button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? "Close actions" : "Open actions"}
          whileTap={{ scale: 0.9 }}
          className="flex h-12 w-12 items-center justify-center rounded-full text-white shadow-xl"
          style={{ background: SIGNAL }}
        >
          <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>
            <Plus className="h-5 w-5" />
          </motion.span>
        </motion.button>
      </div>
    </div>
  );
}
