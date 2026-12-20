"use client";

import { useStageTimers } from "./primitives";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, RefreshCw, Trash2, Undo2, Wifi, WifiOff } from "lucide-react";
import { ABSwitch, Caption, ReplayButton, SIGNAL, type SpecimenProps } from "./primitives";

const DELAY = 300;
const WINDOW_MS = 4000;

interface Tick {
  id: number;
  t: number;
}

/* 24 ─ Debounce */
export function Debounce(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [value, setValue] = useState("");
  const [raw, setRaw] = useState<Tick[]>([]);
  const [debounced, setDebounced] = useState<Tick[]>([]);
  const [lastQuery, setLastQuery] = useState("");
  const [now, setNow] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);
  const lastActivity = useRef(-Infinity);
  const [rawTotal, setRawTotal] = useState(0);
  const [debTotal, setDebTotal] = useState(0);

  useEffect(() => {
    let frame = 0;
    const loop = () => {
      const t = performance.now();
      if (t - lastActivity.current < WINDOW_MS + 200) setNow(t);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function onChange(v: string) {
    setValue(v);
    const t = performance.now();
    lastActivity.current = t;
    setRawTotal((n) => n + 1);
    setRaw((r) => [...r.filter((x) => t - x.t < WINDOW_MS), { id: seq.current++, t }]);
    if (timer.current) clearTimeout(timer.current);
    timer.current = timersForStage.after(() => {
      const t2 = performance.now();
      lastActivity.current = t2;
      setDebTotal((n) => n + 1);
      setDebounced((d) => [...d.filter((x) => t2 - x.t < WINDOW_MS), { id: seq.current++, t: t2 }]);
      setLastQuery(v);
    }, DELAY);
  }

  const lane = (ticks: Tick[], color: string) => (
    <div className="relative h-5 overflow-hidden rounded-full bg-white/[0.04]">
      <AnimatePresence>
        {ticks
          .filter((x) => now - x.t < WINDOW_MS)
          .map((x) => (
            <motion.span
              key={x.id}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full"
              style={{ right: `${((now - x.t) / WINDOW_MS) * 100}%`, background: color }}
            />
          ))}
      </AnimatePresence>
    </div>
  );

  return (
    <div className="flex h-full flex-col justify-center gap-3 p-4">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type fast: react hooks…"
        className="w-full rounded-full border border-white/10 bg-transparent px-3.5 py-2 text-[12.5px] text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-white/30"
      />
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between font-mono text-[10.5px] text-zinc-400">
          <span>raw onChange calls</span>
          <span className="tabular-nums text-zinc-100">{rawTotal}</span>
        </div>
        {lane(raw, "#71717A")}
        <div className="mt-1 flex justify-between font-mono text-[10.5px]" style={{ color: SIGNAL }}>
          <span>debounced API calls · {DELAY}ms</span>
          <span className="tabular-nums">{debTotal}</span>
        </div>
        {lane(debounced, SIGNAL)}
      </div>
      <Caption>last API query: {lastQuery ? `"${lastQuery}"` : "—"}</Caption>
    </div>
  );
}

/* Throttle vs Debounce (A/B) */
const TD_WINDOW = 3000;
const TD_INTERVAL = 250;

export function ThrottleVsDebounce({ size }: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [mode, setMode] = useState<"throttle" | "debounce">("throttle");
  const [now, setNow] = useState(() => Date.now());
  const [active, setActive] = useState(false);
  const raw = useRef<number[]>([]);
  const fired = useRef<number[]>([]);
  const lastFire = useRef(0);
  const lastInput = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (!active) return;
    let id = 0;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t - lastInput.current > TD_WINDOW + TD_INTERVAL) {
        setActive(false);
        return;
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active]);
  function onInput() {
    const t = Date.now();
    lastInput.current = t;
    if (!active) setActive(true);
    raw.current = [...raw.current.filter((x) => t - x < TD_WINDOW), t];
    if (mode === "throttle") {
      if (t - lastFire.current >= TD_INTERVAL) {
        lastFire.current = t;
        fired.current = [...fired.current.filter((x) => t - x < TD_WINDOW), t];
      }
    } else {
      if (timer.current) clearTimeout(timer.current);
      timer.current = timersForStage.after(() => {
        const f = Date.now();
        fired.current = [...fired.current.filter((x) => f - x < TD_WINDOW), f];
      }, TD_INTERVAL);
    }
  }
  const pos = (t: number) => `${100 - ((now - t) / TD_WINDOW) * 100}%`;
  const lane = (label: string, list: number[], color: string) => (
    <div className="flex items-center gap-2">
      <span className="w-14 font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500">{label}</span>
      <div className="relative h-5 flex-1 overflow-hidden rounded-[5px] bg-white/[0.03]">
        {list
          .filter((t) => now - t < TD_WINDOW)
          .map((t) => (
            <span key={t} className="absolute top-1/2 h-3 w-[3px] -translate-y-1/2 rounded-full" style={{ left: pos(t), background: color }} />
          ))}
      </div>
    </div>
  );
  return (
    <div className="flex h-full flex-col justify-between gap-2 p-4">
      <ABSwitch
        layoutId={`td-ab-${size}`}
        value={mode}
        onChange={(v) => {
          setMode(v);
          fired.current = [];
          raw.current = [];
        }}
        options={[
          { value: "throttle", label: "Throttle" },
          { value: "debounce", label: "Debounce" },
        ]}
      />
      <div
        onPointerMove={onInput}
        className="flex h-14 cursor-crosshair items-center justify-center rounded-[10px] border border-dashed border-white/15 text-[11.5px] text-zinc-400"
      >
        wiggle your mouse here
      </div>
      <div className="flex flex-col gap-1.5">
        {lane("events", raw.current, "rgba(255,255,255,0.35)")}
        {lane("handler", fired.current, SIGNAL)}
      </div>
      <Caption>{mode === "throttle" ? "fires at most every 250ms while moving" : "fires once, 250ms after you stop"}</Caption>
    </div>
  );
}

/* Undo Toast (instead of confirm) */
const UNDO_FILES = ["Q3-report.pdf", "hero-shot.png", "notes.md"];

export function UndoToast(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [files, setFiles] = useState(UNDO_FILES);
  const [pending, setPending] = useState<{ name: string; index: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  function remove(name: string) {
    if (timer.current) clearTimeout(timer.current);
    setPending({ name, index: files.indexOf(name) });
    setFiles((f) => f.filter((x) => x !== name));
    timer.current = timersForStage.after(() => setPending(null), 4000);
  }
  function undo() {
    if (!pending) return;
    if (timer.current) clearTimeout(timer.current);
    setFiles((f) => {
      const n = [...f];
      n.splice(pending.index, 0, pending.name);
      return n;
    });
    setPending(null);
  }
  return (
    <div className="relative flex h-full flex-col gap-1.5 p-3">
      <AnimatePresence initial={false}>
        {files.map((f) => (
          <motion.div
            key={f}
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0, x: -30 }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-between rounded-[9px] border border-white/[0.07] bg-white/[0.03] px-3 py-2">
              <span className="text-[12px] text-zinc-200">{f}</span>
              <button type="button" aria-label={`Delete ${f}`} onClick={() => remove(f)} className="text-zinc-500 hover:text-red-400">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      {files.length === 0 && !pending && <ReplayButton label="Restore" onClick={() => setFiles(UNDO_FILES)} />}
      <AnimatePresence>
        {pending && (
          <motion.div
            key={pending.name}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            className="absolute inset-x-3 bottom-3 overflow-hidden rounded-[10px] bg-zinc-100 text-zinc-900 shadow-xl"
          >
            <div className="flex items-center justify-between px-3 py-2 text-[12px]">
              <span className="truncate">Deleted {pending.name}</span>
              <button type="button" onClick={undo} className="flex items-center gap-1 font-semibold" style={{ color: SIGNAL }}>
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
            </div>
            <motion.span className="block h-[2px] origin-left" style={{ background: SIGNAL }} initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: 4, ease: "linear" }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Stale-While-Revalidate (A/B) */
export function StaleWhileRevalidate({ size }: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [mode, setMode] = useState<"blocking" | "swr">("swr");
  const [data, setData] = useState({ price: 42.1, at: 0 });
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  function refetch() {
    if (loading) return;
    setLoading(true);
    timer.current = timersForStage.after(() => {
      setData((d) => ({ price: +(d.price + (Math.random() - 0.4) * 3).toFixed(2), at: d.at + 1 }));
      setLoading(false);
    }, 1200);
  }
  const showStale = mode === "swr" || !loading;
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="flex items-center justify-between">
        <ABSwitch
          layoutId={`swr-ab-${size}`}
          value={mode}
          onChange={setMode}
          options={[
            { value: "blocking", label: "Blocking" },
            { value: "swr", label: "SWR" },
          ]}
        />
        <button type="button" onClick={refetch} className="flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-zinc-400 hover:text-white">
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Refetch
        </button>
      </div>
      <div className="relative flex h-[88px] flex-col justify-center rounded-[12px] border border-white/[0.08] bg-white/[0.02] px-4">
        <AnimatePresence mode="wait" initial={false}>
          {showStale ? (
            <motion.div key={`d-${data.at}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-zinc-500">BTC · index</span>
              <p className="font-mono text-[24px] font-semibold tabular-nums text-zinc-100">${data.price.toFixed(2)}</p>
            </motion.div>
          ) : (
            <motion.div key="spin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {mode === "swr" && loading && (
            <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-[9.5px] text-zinc-400">
              <Loader2 className="h-2.5 w-2.5 animate-spin" /> updating
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <Caption>{mode === "swr" ? "show cached data, revalidate in background" : "blank spinner until fresh data"}</Caption>
    </div>
  );
}

/* Cooldown / Rate-limit Button */
export function CooldownButton(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const COOLDOWN = 5;
  const [left, setLeft] = useState(0);
  const [sent, setSent] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const id = timersForStage.after(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  const cooling = left > 0;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4">
      <p className="text-[12px] text-zinc-400">Didn&apos;t get the code?</p>
      <motion.button
        type="button"
        disabled={cooling}
        onClick={() => {
          setSent((s) => s + 1);
          setLeft(COOLDOWN);
        }}
        whileTap={cooling ? undefined : { scale: 0.95 }}
        className="relative overflow-hidden rounded-full border border-white/10 px-5 py-2.5 text-[13px] font-semibold disabled:cursor-not-allowed"
        animate={{ color: cooling ? "#71717a" : "#fafafa" }}
      >
        {cooling && (
          <motion.span
            key={sent}
            className="absolute inset-0 origin-left bg-white/[0.06]"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: COOLDOWN, ease: "linear" }}
          />
        )}
        <span className="relative">
          {cooling ? (
            <>
              Resend in{" "}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={left} className="inline-block tabular-nums" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}>
                  {left}
                </motion.span>
              </AnimatePresence>
              s
            </>
          ) : (
            "Resend code"
          )}
        </span>
      </motion.button>
      <Caption>{sent ? `sent ×${sent} · ${COOLDOWN}s cooldown` : `${COOLDOWN}s cooldown after each send`}</Caption>
    </div>
  );
}

/* Offline Banner */
export function OfflineBanner(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [online, setOnline] = useState(true);
  const [justBack, setJustBack] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  function toggle() {
    if (timer.current) clearTimeout(timer.current);
    if (online) {
      setOnline(false);
      setJustBack(false);
    } else {
      setOnline(true);
      setJustBack(true);
      timer.current = timersForStage.after(() => setJustBack(false), 1800);
    }
  }
  const show = !online || justBack;
  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      <AnimatePresence initial={false}>
        {show && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: "auto", backgroundColor: online ? "#059669" : "#27272a" }}
            exit={{ height: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 36 }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-center gap-2 py-2 text-[11.5px] text-white">
              {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {online ? "Back online · synced" : "You're offline. Changes will sync later."}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4">
        <motion.div animate={{ opacity: online ? 1 : 0.55 }} className="w-full max-w-[220px] rounded-[10px] border border-white/[0.07] bg-white/[0.03] p-3">
          <span className="block h-2 w-1/2 rounded-full bg-white/[0.12]" />
          <span className="mt-2 block h-1.5 w-4/5 rounded-full bg-white/[0.06]" />
        </motion.div>
        <button
          type="button"
          onClick={toggle}
          className="rounded-full border border-white/10 px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-zinc-300 hover:border-white/25"
        >
          {online ? "Go offline" : "Reconnect"}
        </button>
      </div>
    </div>
  );
}
