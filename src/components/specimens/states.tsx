"use client";

import { useStageTimers } from "./primitives";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "framer-motion";
import { AlertCircle, ArrowDown, Check, Heart, Inbox, Loader2, Plus, RotateCcw, Square } from "lucide-react";
import { ABSwitch, Caption, LiveDot, PillButton, ReplayButton, SIGNAL, type SpecimenProps } from "./primitives";

function useTimeouts() {
  const timersForStage = useStageTimers();
  const ids = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => ids.current.forEach(clearTimeout), []);
  return (fn: () => void, ms: number) => {
    ids.current.push(timersForStage.after(fn, ms));
  };
}

/* 11 ─ Shimmer Skeleton (A/B vs Spinner) */
function ShimmerBlock({ className }: { className: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[6px] bg-white/[0.06] ${className}`}>
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.09), transparent)",
          animation: "shimmer 1.4s linear infinite",
        }}
      />
    </div>
  );
}

export function ShimmerSkeleton({ size }: SpecimenProps) {
  const [mode, setMode] = useState<"skeleton" | "spinner">("skeleton");
  const [loading, setLoading] = useState(true);
  const later = useTimeouts();
  const reload = () => {
    setLoading(true);
    later(() => setLoading(false), 1800);
  };
  useEffect(() => {
    later(() => setLoading(false), 1800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <ABSwitch
          layoutId={`skel-ab-${size}`}
          value={mode}
          onChange={(m) => {
            setMode(m);
            reload();
          }}
          options={[
            { value: "skeleton", label: "Skeleton" },
            { value: "spinner", label: "Spinner" },
          ]}
        />
        <ReplayButton onClick={reload} label="Reload" />
      </div>
      <div className="relative flex-1 rounded-[12px] border border-white/[0.07] p-3">
        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            mode === "skeleton" ? (
              <motion.div key="sk" exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="flex gap-3">
                <ShimmerBlock className="h-10 w-10 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-2 pt-1">
                  <ShimmerBlock className="h-3 w-2/5" />
                  <ShimmerBlock className="h-2.5 w-4/5" />
                  <ShimmerBlock className="h-2.5 w-3/5" />
                </div>
              </motion.div>
            ) : (
              <motion.div key="sp" exit={{ opacity: 0 }} className="flex h-full min-h-[60px] items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
              </motion.div>
            )
          ) : (
            <motion.div key="content" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white" style={{ background: SIGNAL }}>
                L
              </div>
              <div className="flex flex-col gap-1 pt-0.5">
                <span className="text-[13px] font-semibold text-zinc-100">Linh Tran</span>
                <span className="text-[11.5px] leading-snug text-zinc-400">Shipped the new onboarding flow. Conversion up 12% week over week.</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* 12 ─ Empty State */
export function EmptyState(_: SpecimenProps) {
  const [items, setItems] = useState<number[]>([]);
  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-center justify-between">
        <Caption>{items.length ? `${items.length} items` : "0 items"}</Caption>
        {items.length > 0 && <ReplayButton onClick={() => setItems([])} label="Clear" />}
      </div>
      <div className="flex flex-1 items-center justify-center">
        <AnimatePresence mode="popLayout" initial={false}>
          {items.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="flex flex-col items-center text-center"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10">
                <Inbox className="h-4 w-4 text-zinc-400" />
              </div>
              <div className="mt-2.5 text-[13px] font-semibold text-zinc-100">No projects yet</div>
              <div className="mt-0.5 text-[11.5px] text-zinc-500">Create one to start forging prompts.</div>
              <PillButton className="mt-3" onClick={() => setItems([Date.now()])}>
                <span className="flex items-center gap-1">
                  <Plus className="h-3.5 w-3.5" /> New project
                </span>
              </PillButton>
            </motion.div>
          ) : (
            <motion.ul key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex w-full flex-col gap-1.5">
              {items.map((id, i) => (
                <motion.li
                  key={id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-[10px] border border-white/[0.07] px-3 py-2 text-[12px] text-zinc-200"
                >
                  Project {i + 1}
                </motion.li>
              ))}
              {items.length < 4 && (
                <button type="button" onClick={() => setItems((x) => [...x, Date.now()])} className="py-1 text-left font-mono text-[11px] text-zinc-500 hover:text-zinc-200">
                  + add another
                </button>
              )}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* 13 ─ Error State + Retry */
export function ErrorStateRetry(_: SpecimenProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [attempt, setAttempt] = useState(0);
  const [value, setValue] = useState("hello@example.com");
  const later = useTimeouts();

  function submit() {
    setStatus("loading");
    const next = attempt + 1;
    setAttempt(next);
    later(() => setStatus(next % 2 === 1 ? "error" : "success"), 900);
  }

  return (
    <div className="flex h-full flex-col justify-center gap-3 p-4">
      <motion.div
        animate={status === "error" ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${status === "error" ? "border-[#FF4A00]/70" : "border-white/10"}`}
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-full bg-transparent text-[12px] text-zinc-100 outline-none"
          aria-label="Email"
        />
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={submit}
          className="flex h-6 min-w-[52px] shrink-0 items-center justify-center rounded-full bg-zinc-100 px-3 text-[12px] font-semibold text-[#09090B] hover:bg-white"
        >
          {status === "loading" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Send"}
        </motion.button>
      </motion.div>
      <div className="min-h-[52px]">
        <AnimatePresence mode="wait">
          {status === "error" && (
            <motion.div
              key="err"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-start justify-between gap-3 rounded-[10px] border border-[#FF4A00]/30 bg-[#FF4A00]/[0.07] px-3 py-2"
            >
              <div className="flex gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: SIGNAL }} />
                <div>
                  <div className="text-[12px] font-semibold text-zinc-100">Couldn&apos;t send. Network timeout.</div>
                  <div className="text-[11px] text-zinc-400">Your input is kept.</div>
                </div>
              </div>
              <button type="button" onClick={submit} className="flex shrink-0 items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-[#09090B]">
                <RotateCcw className="h-3 w-3" /> Retry
              </button>
            </motion.div>
          )}
          {status === "success" && (
            <motion.div key="ok" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 px-1 text-[12px] text-zinc-300">
              <Check className="h-3.5 w-3.5 text-emerald-400" /> Sent on attempt {attempt}.
            </motion.div>
          )}
          {status === "idle" && (
            <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="px-1">
              <Caption>first send fails on purpose</Caption>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* 14 ─ Disabled State + Tooltip */
export function DisabledStateTooltip(_: SpecimenProps) {
  const [agreed, setAgreed] = useState(false);
  const [hover, setHover] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <label className="flex cursor-pointer items-center gap-2 text-[12px] text-zinc-300">
        <span
          className={`flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors ${agreed ? "border-zinc-100 bg-zinc-100" : "border-white/25"}`}
        >
          {agreed && <Check className="h-3 w-3 text-[#09090B]" strokeWidth={3} />}
        </span>
        <input type="checkbox" className="sr-only" checked={agreed} onChange={(e) => (setAgreed(e.target.checked), setDone(false))} />
        I accept the terms
      </label>
      <div className="relative" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
        <motion.button
          type="button"
          aria-disabled={!agreed}
          onClick={() => agreed && setDone(true)}
          whileTap={agreed ? { scale: 0.95 } : undefined}
          animate={{ opacity: agreed ? 1 : 0.45 }}
          className={`rounded-full px-5 py-2 text-[12px] font-semibold ${agreed ? "bg-zinc-100 text-[#09090B]" : "cursor-not-allowed bg-zinc-700 text-zinc-300"}`}
        >
          {done ? "Account created" : "Create account"}
        </motion.button>
        <AnimatePresence>
          {hover && !agreed && (
            <motion.div
              role="tooltip"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[8px] bg-zinc-100 px-2 py-1 text-[11px] font-medium text-[#09090B]"
            >
              Accept the terms first
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <Caption>hover the disabled button</Caption>
    </div>
  );
}

/* 15 ─ Optimistic UI */
export function OptimisticUI(_: SpecimenProps) {
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(41);
  const [pending, setPending] = useState(0);
  const [failNext, setFailNext] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const later = useTimeouts();
  const mutationId = useRef(0);

  function toggle() {
    const prevLiked = liked;
    const prevCount = count;
    const id = ++mutationId.current;
    setLiked(!prevLiked);
    setCount(prevCount + (prevLiked ? -1 : 1));
    setPending((p) => p + 1);
    const shouldFail = failNext;
    if (shouldFail) setFailNext(false);
    later(() => {
      setPending((p) => p - 1);
      if (shouldFail && id === mutationId.current) {
        setLiked(prevLiked);
        setCount(prevCount);
        setToast("Server error — rolled back");
        later(() => setToast(null), 1600);
      }
    }, 1100);
  }

  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-4 p-4">
      <motion.button
        type="button"
        onClick={toggle}
        whileTap={{ scale: 0.92 }}
        className="flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-[13px] text-zinc-100"
      >
        <motion.span animate={liked ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.3 }}>
          <Heart className="h-4 w-4" style={{ color: liked ? SIGNAL : "#A1A1AA", fill: liked ? SIGNAL : "transparent" }} />
        </motion.span>
        <span className="font-mono tabular-nums">{count}</span>
      </motion.button>
      <div className="flex h-4 items-center gap-1.5 font-mono text-[10.5px] text-zinc-500">
        {pending > 0 ? (
          <>
            <LiveDot /> syncing with server…
          </>
        ) : (
          "UI updated instantly · server in background"
        )}
      </div>
      <label className="flex cursor-pointer items-center gap-1.5 font-mono text-[10.5px] text-zinc-400">
        <input type="checkbox" checked={failNext} onChange={(e) => setFailNext(e.target.checked)} className="accent-[#FF4A00]" />
        fail next request
      </label>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute bottom-3 rounded-full bg-zinc-100 px-3 py-1 text-[11px] font-medium text-[#09090B]"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Progress Bar (Indeterminate → Determinate) */
export function ProgressBar({ size }: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [mode, setMode] = useState<"indeterminate" | "determinate">("indeterminate");
  const [progress, setProgress] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (mode !== "determinate") return;
    setProgress(0);
    const id = timersForStage.every(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(id);
          return 100;
        }
        return Math.min(100, p + Math.random() * 14 + 3);
      });
    }, 220);
    return () => clearInterval(id);
  }, [mode, run]);
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="flex items-center justify-between">
        <ABSwitch
          layoutId={`progress-ab-${size}`}
          value={mode}
          onChange={setMode}
          options={[
            { value: "indeterminate", label: "Unknown" },
            { value: "determinate", label: "Known %" },
          ]}
        />
        {mode === "determinate" && <ReplayButton onClick={() => setRun((r) => r + 1)} />}
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex justify-between font-mono text-[11px] text-zinc-400">
          <span>{mode === "indeterminate" ? "Connecting…" : progress >= 100 ? "Upload complete" : "Uploading hero.mp4"}</span>
          {mode === "determinate" && <span className="tabular-nums text-zinc-100">{Math.round(progress)}%</span>}
        </div>
        <div className="relative h-1.5 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-valuenow={mode === "determinate" ? Math.round(progress) : undefined}>
          {mode === "indeterminate" ? (
            <motion.div
              className="absolute inset-y-0 w-2/5 rounded-full"
              style={{ background: SIGNAL }}
              animate={{ x: ["-100%", "260%"] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: [0.65, 0, 0.35, 1] }}
            />
          ) : (
            <motion.div
              className="absolute inset-0 origin-left rounded-full"
              animate={{ scaleX: progress / 100, backgroundColor: progress >= 100 ? "#10B981" : SIGNAL }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          )}
        </div>
      </div>
      <Caption>{mode === "indeterminate" ? "x: −100% → 260% · 1.2s loop" : "scaleX = progress · spring"}</Caption>
    </div>
  );
}

/* Circular Progress Ring */
export function ProgressRing(_: SpecimenProps) {
  const [target, setTarget] = useState(72);
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState(0);
  const R = 42;
  const C = 2 * Math.PI * R;
  const offset = useTransform(mv, (v) => C * (1 - v / 100));
  useMotionValueEvent(mv, "change", (v) => setDisplay(Math.round(v)));
  useEffect(() => {
    const c = animate(mv, target, { type: "spring", stiffness: 60, damping: 16 });
    return () => c.stop();
  }, [target, mv]);
  return (
    <div className="flex h-full items-center justify-center gap-6 p-4">
      <div className="relative h-[110px] w-[110px]">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
          <motion.circle cx="50" cy="50" r={R} fill="none" stroke={SIGNAL} strokeWidth="8" strokeLinecap="round" strokeDasharray={C} style={{ strokeDashoffset: offset }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-[22px] font-semibold tabular-nums text-zinc-100">{display}%</span>
          <span className="text-[10px] text-zinc-500">storage</span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        {[25, 50, 72, 100].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setTarget(v)}
            className={`rounded-full border px-2.5 py-1 font-mono text-[10.5px] ${target === v ? "border-white/30 text-zinc-100" : "border-white/[0.08] text-zinc-500 hover:text-zinc-300"}`}
          >
            {v}%
          </button>
        ))}
        <button type="button" onClick={() => setTarget(Math.round(Math.random() * 100))} className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-400 hover:text-white">
          random
        </button>
      </div>
    </div>
  );
}

/* Pull-to-Refresh */
export function PullToRefresh(_: SpecimenProps) {
  const THRESHOLD = 70;
  const y = useMotionValue(0);
  const rotate = useTransform(y, [0, THRESHOLD], [0, 270]);
  const opacity = useTransform(y, [0, 30], [0, 1]);
  const [refreshing, setRefreshing] = useState(false);
  const [past, setPast] = useState(false);
  const [items, setItems] = useState(["Spring toggle shipped", "New: shimmer text", "Dock magnify fixed"]);
  const later = useTimeouts();
  useMotionValueEvent(y, "change", (v) => setPast(v > THRESHOLD));
  return (
    <div className="relative h-full overflow-hidden">
      <motion.div style={{ opacity }} className="absolute inset-x-0 top-3 flex justify-center">
        <motion.span style={refreshing ? undefined : { rotate }} animate={refreshing ? { rotate: 360 } : undefined} transition={refreshing ? { duration: 0.8, repeat: Infinity, ease: "linear" } : undefined} className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800 text-zinc-200">
          {refreshing ? <Loader2 className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" style={{ color: past ? SIGNAL : undefined }} />}
        </motion.span>
      </motion.div>
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        style={{ y }}
        onDragEnd={() => {
          if (y.get() > THRESHOLD && !refreshing) {
            setRefreshing(true);
            animate(y, 50, { type: "spring", stiffness: 400, damping: 34 });
            later(() => {
              setItems((it) => [`Fresh update · ${new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`, ...it].slice(0, 5));
              setRefreshing(false);
              animate(y, 0, { type: "spring", stiffness: 400, damping: 34 });
            }, 1000);
          }
        }}
        className="flex h-full cursor-grab touch-none flex-col gap-1.5 bg-[#09090B] p-3 active:cursor-grabbing"
      >
        <Caption>{refreshing ? "refreshing…" : past ? "release to refresh" : "pull down the list"}</Caption>
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div key={t} layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[9px] border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[12px] text-zinc-200">
              {t}
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/* Streaming Typewriter Cursor */
const STREAM_TEXT =
  "Dùng spring transition (stiffness 400, damping 22) cho nút bật tắt, thêm shimmer skeleton khi đang tải và giữ footer cố định bằng inner scroll.";

export function TypewriterStream(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [n, setN] = useState(0);
  const [running, setRunning] = useState(true);
  const [run, setRun] = useState(0);
  const tokens = STREAM_TEXT.split(/(\s+)/);
  useEffect(() => {
    if (!running) return;
    const id = timersForStage.every(() => setN((v) => Math.min(v + 1, tokens.length)), 45);
    return () => clearInterval(id);
  }, [running, run, tokens.length]);
  const done = n >= tokens.length;
  if (done && running) setRunning(false);
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ background: SIGNAL }}>
            AI
          </span>
          <Caption>{running ? "streaming…" : done ? "done" : "stopped"}</Caption>
        </div>
        {running ? (
          <button type="button" onClick={() => setRunning(false)} className="flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-300 hover:border-white/25">
            <Square className="h-2.5 w-2.5 fill-current" /> Stop
          </button>
        ) : (
          <ReplayButton
            onClick={() => {
              setN(0);
              setRunning(true);
              setRun((r) => r + 1);
            }}
          />
        )}
      </div>
      <p className="text-[13px] leading-relaxed text-zinc-200">
        {tokens.slice(0, n).join("")}
        <motion.span
          aria-hidden
          className="ml-0.5 inline-block h-[1.05em] w-[0.5em] translate-y-[0.15em] rounded-[1px]"
          style={{ background: SIGNAL }}
          animate={{ opacity: running ? 1 : [1, 0, 1] }}
          transition={running ? { duration: 0 } : { duration: 1, repeat: Infinity, times: [0, 0.5, 1], ease: "linear" }}
        />
      </p>
    </div>
  );
}

/* Confetti Success Burst */
const CONFETTI_COLORS = [SIGNAL, "#FBBF24", "#10B981", "#3B82F6", "#F43F5E", "#A855F7"];

export function ConfettiBurst(_: SpecimenProps) {
  const [bursts, setBursts] = useState<{ id: number; parts: { x: number; y: number; r: number; c: string; w: number }[] }[]>([]);
  const seq = useRef(0);
  const later = useTimeouts();
  function fire() {
    const id = seq.current++;
    const parts = Array.from({ length: 24 }).map((_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      const v = 70 + Math.random() * 90;
      return { x: Math.cos(a) * v, y: Math.sin(a) * v, r: (Math.random() - 0.5) * 720, c: CONFETTI_COLORS[i % CONFETTI_COLORS.length], w: 4 + Math.random() * 4 };
    });
    setBursts((b) => [...b, { id, parts }]);
    later(() => setBursts((b) => b.filter((x) => x.id !== id)), 1400);
  }
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 overflow-hidden p-4">
      <div className="relative">
        {bursts.map((b) =>
          b.parts.map((p, i) => (
            <motion.span
              key={`${b.id}-${i}`}
              className="pointer-events-none absolute left-1/2 top-1/2 block rounded-[1px]"
              style={{ width: p.w, height: p.w * 0.45, background: p.c }}
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              animate={{ x: [0, p.x, p.x * 1.1], y: [0, p.y, p.y + 120], rotate: p.r, opacity: [1, 1, 0] }}
              transition={{ duration: 1.2, times: [0, 0.35, 1], ease: ["easeOut", "easeIn"] }}
            />
          )),
        )}
        <motion.button type="button" onClick={fire} whileTap={{ scale: 0.92 }} className="relative flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold text-white" style={{ background: SIGNAL }}>
          <Check className="h-4 w-4" /> Complete task
        </motion.button>
      </div>
      <Caption>24 particles · gravity · 1.2s</Caption>
    </div>
  );
}
