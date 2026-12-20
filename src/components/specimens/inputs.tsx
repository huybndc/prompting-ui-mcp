"use client";

import { useStageTimers } from "./primitives";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimate } from "framer-motion";
import { AlertCircle, Check, ChevronDown, Cloud, FileUp, Search, X } from "lucide-react";
import { Caption, SIGNAL, type SpecimenProps } from "./primitives";

const SPRING = { type: "spring" as const, stiffness: 500, damping: 32 };

function FloatField({ label, type = "text" }: { label: string; type?: string }) {
  const [value, setValue] = useState("");
  const [focus, setFocus] = useState(false);
  const up = focus || value.length > 0;
  return (
    <label className="relative block">
      <motion.div
        animate={{ borderColor: focus ? SIGNAL : "rgba(255,255,255,0.12)" }}
        className="rounded-[10px] border bg-white/[0.02] px-3 pb-2 pt-5"
      >
        <input
          type={type}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          className="w-full bg-transparent text-[13px] text-zinc-100 outline-none"
        />
      </motion.div>
      <motion.span
        className="pointer-events-none absolute left-3 top-1/2 origin-left text-[13px]"
        initial={false}
        animate={{ y: up ? -17 : -9, scale: up ? 0.78 : 1, color: focus ? SIGNAL : "#71717A" }}
        transition={{ type: "spring", stiffness: 500, damping: 34 }}
      >
        {label}
      </motion.span>
    </label>
  );
}

/* Floating Label Input */
export function FloatingLabel(_: SpecimenProps) {
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-6">
      <FloatField label="Email address" type="email" />
      <FloatField label="Full name" />
      <Caption>focus or type → label floats up</Caption>
    </div>
  );
}

/* Haptic Error Shake */
export function ErrorShake(_: SpecimenProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [scope, animate] = useAnimate();
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (value !== "1234") {
      setError(value ? "Sai mật khẩu. Thử “1234”." : "Vui lòng nhập mật khẩu.");
      setOk(false);
      animate(scope.current, { x: [0, -10, 10, -8, 8, -4, 4, 0] }, { duration: 0.4 });
    } else {
      setError(null);
      setOk(true);
    }
  }
  return (
    <form onSubmit={submit} className="flex h-full flex-col justify-center gap-2 px-6">
      <div ref={scope} className="flex gap-2">
        <motion.input
          type="password"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOk(false);
          }}
          placeholder="Password"
          aria-invalid={!!error}
          animate={{ borderColor: error ? "#EF4444" : ok ? "#10B981" : "rgba(255,255,255,0.12)" }}
          className="min-w-0 flex-1 rounded-[10px] border bg-white/[0.02] px-3 py-2 text-[13px] text-zinc-100 outline-none placeholder:text-zinc-600"
        />
        <motion.button type="submit" whileTap={{ scale: 0.95 }} className="rounded-[10px] bg-zinc-100 px-3.5 text-[12px] font-semibold text-zinc-900">
          Sign in
        </motion.button>
      </div>
      <div className="h-5">
        <AnimatePresence mode="wait">
          {error && (
            <motion.p key={error} role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5 text-[11.5px] text-red-400">
              <AlertCircle className="h-3.5 w-3.5" /> {error}
            </motion.p>
          )}
          {ok && (
            <motion.p key="ok" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5 text-[11.5px] text-emerald-400">
              <Check className="h-3.5 w-3.5" /> Welcome back!
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <Caption>submit wrong → shake 400ms</Caption>
    </form>
  );
}

/* OTP / PIN Input */
export function OtpInput(_: SpecimenProps) {
  const N = 6;
  const [digits, setDigits] = useState<string[]>(Array(N).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const done = digits.every((d) => d !== "");
  function setAt(i: number, v: string) {
    setDigits((ds) => ds.map((d, j) => (j === i ? v : d)));
  }
  function onChange(i: number, raw: string) {
    const v = raw.replace(/\D/g, "");
    if (!v) return setAt(i, "");
    if (v.length > 1) {
      const chars = v.slice(0, N - i).split("");
      setDigits((ds) => ds.map((d, j) => (j >= i && j - i < chars.length ? chars[j - i] : d)));
      refs.current[Math.min(i + chars.length, N - 1)]?.focus();
      return;
    }
    setAt(i, v);
    if (i < N - 1) refs.current[i + 1]?.focus();
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <motion.div className="flex gap-1.5" animate={done ? { scale: [1, 1.04, 1] } : { scale: 1 }}>
        {digits.map((d, i) => (
          <motion.input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label={`Digit ${i + 1}`}
            value={d}
            maxLength={N}
            onChange={(e) => onChange(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
              if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
              if (e.key === "ArrowRight" && i < N - 1) refs.current[i + 1]?.focus();
            }}
            onFocus={(e) => e.target.select()}
            animate={{ borderColor: done ? "#10B981" : d ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.12)", scale: d ? [1.12, 1] : 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 20 }}
            className="h-11 w-9 rounded-[9px] border bg-white/[0.03] text-center font-mono text-[17px] text-zinc-100 caret-[#FF4A00] outline-none focus:border-[#FF4A00]"
          />
        ))}
      </motion.div>
      <div className="flex items-center gap-3">
        <AnimatePresence mode="wait">
          <motion.span key={String(done)} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Caption>{done ? "✓ verified" : "type or paste 6 digits"}</Caption>
          </motion.span>
        </AnimatePresence>
        {digits.some(Boolean) && (
          <button type="button" onClick={() => { setDigits(Array(N).fill("")); refs.current[0]?.focus(); }} className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-400 hover:text-zinc-100">
            clear
          </button>
        )}
      </div>
    </div>
  );
}

/* Tag / Chip Input */
export function TagInput(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [tags, setTags] = useState(["react", "motion"]);
  const [value, setValue] = useState("");
  function commit() {
    const t = value.trim().replace(/,$/, "");
    if (t && !tags.includes(t)) setTags((ts) => [...ts, t]);
    setValue("");
  }
  return (
    <div className="flex h-full flex-col justify-center gap-2 px-5">
      <div className="flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-[10px] border border-white/12 bg-white/[0.02] p-2 focus-within:border-[#FF4A00]">
        <AnimatePresence initial={false}>
          {tags.map((t) => (
            <motion.span
              key={t}
              layout
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 26 }}
              className="flex items-center gap-1 rounded-full bg-white/[0.08] py-0.5 pl-2.5 pr-1 text-[12px] text-zinc-200"
            >
              {t}
              <button type="button" aria-label={`Remove ${t}`} onClick={() => setTags((ts) => ts.filter((x) => x !== t))} className="rounded-full p-0.5 text-zinc-400 hover:bg-white/10 hover:text-white">
                <X className="h-3 w-3" />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        <motion.input
          layout
          value={value}
          onChange={(e) => {
            if (e.target.value.endsWith(",")) {
              setValue(e.target.value);
              timersForStage.after(commit, 0);
            } else setValue(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Backspace" && !value && tags.length) setTags((ts) => ts.slice(0, -1));
          }}
          placeholder="Add tag…"
          className="min-w-[70px] flex-1 bg-transparent px-1 text-[12.5px] text-zinc-100 outline-none placeholder:text-zinc-600"
        />
      </div>
      <Caption>Enter / comma to add · Backspace removes</Caption>
    </div>
  );
}

/* Inline Click-to-Edit */
export function InlineEdit(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [title, setTitle] = useState("Q4 Launch Plan");
  const [draft, setDraft] = useState(title);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);
  function save() {
    const t = draft.trim();
    if (t) {
      setTitle(t);
      setSaved(true);
      timersForStage.after(() => setSaved(false), 1200);
    } else setDraft(title);
    setEditing(false);
  }
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-6">
      <Caption>document title</Caption>
      <div className="relative h-10">
        <AnimatePresence mode="wait" initial={false}>
          {editing ? (
            <motion.input
              key="input"
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={save}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setDraft(title);
                  setEditing(false);
                }
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="absolute inset-0 rounded-[8px] border bg-white/[0.04] px-2 text-[18px] font-semibold tracking-[-0.02em] text-zinc-100 outline-none"
              style={{ borderColor: SIGNAL }}
            />
          ) : (
            <motion.button
              key="text"
              type="button"
              onClick={() => {
                setDraft(title);
                setEditing(true);
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="absolute inset-0 truncate rounded-[8px] border border-transparent px-2 text-left text-[18px] font-semibold tracking-[-0.02em] text-zinc-100 hover:border-dashed hover:border-white/20 hover:bg-white/[0.03]"
            >
              {title}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <div className="h-4">
        <AnimatePresence mode="wait">
          <motion.span key={editing ? "e" : saved ? "s" : "i"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Caption>{editing ? "Enter to save · Esc to cancel" : saved ? "✓ saved" : "click the title to edit"}</Caption>
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* Password Strength Meter */
const PW_RULES = [
  { label: "8+ ký tự", test: (s: string) => s.length >= 8 },
  { label: "Chữ hoa", test: (s: string) => /[A-Z]/.test(s) },
  { label: "Chữ số", test: (s: string) => /\d/.test(s) },
  { label: "Ký tự đặc biệt", test: (s: string) => /[^A-Za-z0-9]/.test(s) },
];
const PW_COLORS = ["#3F3F46", "#EF4444", "#F59E0B", "#EAB308", "#10B981"];
const PW_LABELS = ["", "Yếu", "Trung bình", "Khá", "Mạnh"];

export function PasswordStrength(_: SpecimenProps) {
  const [pw, setPw] = useState("");
  const score = PW_RULES.filter((r) => r.test(pw)).length;
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 px-6">
      <input
        type="text"
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        placeholder="Type a password…"
        aria-label="Password"
        className="rounded-[10px] border border-white/12 bg-white/[0.02] px-3 py-2 font-mono text-[13px] text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-white/30"
      />
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div className="h-full origin-left rounded-full" animate={{ scaleX: i < score ? 1 : 0, backgroundColor: PW_COLORS[score] }} transition={{ type: "spring", stiffness: 400, damping: 30 }} />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          {PW_RULES.map((r) => {
            const ok = r.test(pw);
            return (
              <motion.span key={r.label} animate={{ color: ok ? "#10B981" : "#71717A" }} className="flex items-center gap-1 text-[11px]">
                <motion.span animate={{ scale: ok ? 1 : 0.6, opacity: ok ? 1 : 0.4 }}>
                  <Check className="h-3 w-3" />
                </motion.span>
                {r.label}
              </motion.span>
            );
          })}
        </div>
        <motion.span key={score} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0, color: PW_COLORS[score] }} className="text-[12px] font-semibold">
          {PW_LABELS[score]}
        </motion.span>
      </div>
    </div>
  );
}

/* Character Limit Ring */
export function CharLimitRing(_: SpecimenProps) {
  const LIMIT = 80;
  const [text, setText] = useState("Shipping 104 live specimens today ✨");
  const len = text.length;
  const pct = Math.min(len / LIMIT, 1);
  const left = LIMIT - len;
  const color = left < 0 ? "#EF4444" : pct >= 0.8 ? "#F59E0B" : SIGNAL;
  const R = 10;
  const C = 2 * Math.PI * R;
  return (
    <div className="flex h-full flex-col justify-center gap-2 px-5">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        aria-label="Post"
        className="resize-none rounded-[10px] border border-white/12 bg-white/[0.02] p-3 text-[13px] leading-relaxed text-zinc-100 outline-none focus:border-white/30"
      />
      <div className="flex items-center justify-end gap-3">
        <AnimatePresence>
          {pct >= 0.8 && (
            <motion.span initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0, color }} exit={{ opacity: 0 }} className="font-mono text-[12px] tabular-nums">
              {left}
            </motion.span>
          )}
        </AnimatePresence>
        <motion.svg viewBox="0 0 28 28" className="h-7 w-7 -rotate-90" animate={{ scale: left < 0 ? 1.15 : 1 }}>
          <circle cx="14" cy="14" r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2.5" />
          <motion.circle
            cx="14"
            cy="14"
            r={R}
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={C}
            animate={{ strokeDashoffset: C * (1 - pct), stroke: color }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        </motion.svg>
        <button type="button" disabled={left < 0 || len === 0} className="rounded-full bg-zinc-100 px-3 py-1 text-[12px] font-semibold text-zinc-900 transition-opacity disabled:opacity-40">
          Post
        </button>
      </div>
    </div>
  );
}

/* Search Clear Morph */
export function SearchClearMorph(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const results = ["Spring toggle", "Sliding tabs", "Shimmer skeleton", "Scroll snap", "Split pane"].filter((r) => value && r.toLowerCase().includes(value.toLowerCase()));
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-4">
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 420, damping: 34 }}
        className="flex h-10 items-center overflow-hidden rounded-full border border-white/12 bg-white/[0.04]"
        style={{ width: open ? 230 : 40 }}
      >
        <button
          type="button"
          aria-label="Search"
          onClick={() => {
            setOpen(true);
            timersForStage.after(() => inputRef.current?.focus(), 50);
          }}
          className="flex h-10 w-10 shrink-0 items-center justify-center text-zinc-300"
        >
          <Search className="h-4 w-4" />
        </button>
        {open && (
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                if (value) setValue("");
                else setOpen(false);
              }
            }}
            onBlur={() => !value && setOpen(false)}
            placeholder="Search…"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-zinc-100 outline-none placeholder:text-zinc-600"
          />
        )}
        <AnimatePresence>
          {value && (
            <motion.button
              type="button"
              aria-label="Clear"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 90 }}
              transition={{ type: "spring", stiffness: 600, damping: 26 }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setValue("");
                inputRef.current?.focus();
              }}
              className="mr-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-zinc-200 hover:bg-white/25"
            >
              <X className="h-3 w-3" />
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>
      <div className="h-[72px] w-[230px]">
        <AnimatePresence>
          {results.map((r, i) => (
            <motion.div key={r} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03 } }} exit={{ opacity: 0 }} className="px-3 py-0.5 text-[12px] text-zinc-400">
              {r}
            </motion.div>
          ))}
        </AnimatePresence>
        {!open && <div className="text-center"><Caption>click the magnifier</Caption></div>}
      </div>
    </div>
  );
}

/* Multi-Select Combobox */
const FRAMEWORKS = ["Next.js", "Remix", "Astro", "SvelteKit", "Nuxt", "Vite", "Expo", "Tauri"];

export function MultiSelectCombobox(_: SpecimenProps) {
  const [selected, setSelected] = useState<string[]>(["Next.js"]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const filtered = FRAMEWORKS.filter((f) => f.toLowerCase().includes(query.toLowerCase()));
  function toggle(f: string) {
    setSelected((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f]));
  }
  return (
    <div className="relative flex h-full flex-col px-5 pt-5" onClick={() => setOpen(false)}>
      <div onClick={(e) => e.stopPropagation()}>
        <div
          className="flex min-h-[40px] flex-wrap items-center gap-1 rounded-[10px] border bg-white/[0.02] px-2 py-1.5"
          style={{ borderColor: open ? SIGNAL : "rgba(255,255,255,0.12)" }}
          onClick={() => setOpen(true)}
        >
          <AnimatePresence initial={false}>
            {selected.map((s) => (
              <motion.button
                key={s}
                layout
                type="button"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(s);
                }}
                className="flex items-center gap-1 rounded-full bg-white/[0.08] px-2 py-0.5 text-[11.5px] text-zinc-200 hover:bg-white/[0.14]"
              >
                {s} <X className="h-3 w-3" />
              </motion.button>
            ))}
          </AnimatePresence>
          <input
            role="combobox"
            aria-expanded={open}
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, filtered.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter" && filtered[active]) {
                e.preventDefault();
                toggle(filtered[active]);
              } else if (e.key === "Backspace" && !query && selected.length) setSelected((s) => s.slice(0, -1));
            }}
            placeholder={selected.length ? "" : "Pick frameworks…"}
            className="min-w-[60px] flex-1 bg-transparent px-1 text-[12.5px] text-zinc-100 outline-none placeholder:text-zinc-600"
          />
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="text-zinc-500">
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </div>
        <AnimatePresence>
          {open && (
            <motion.ul
              role="listbox"
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={SPRING}
              className="absolute left-5 right-5 z-10 mt-1 max-h-[120px] overflow-y-auto rounded-[10px] border border-white/10 bg-zinc-900 p-1 shadow-xl"
            >
              {filtered.length === 0 && <li className="px-2.5 py-1.5 text-[12px] text-zinc-500">No match</li>}
              {filtered.map((f, i) => {
                const on = selected.includes(f);
                return (
                  <li
                    key={f}
                    role="option"
                    aria-selected={on}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => toggle(f)}
                    className={`flex cursor-pointer items-center justify-between rounded-[7px] px-2.5 py-1.5 text-[12px] ${i === active ? "bg-white/[0.07] text-white" : "text-zinc-300"}`}
                  >
                    {f}
                    <motion.span initial={false} animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }}>
                      <Check className="h-3.5 w-3.5" style={{ color: SIGNAL }} />
                    </motion.span>
                  </li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
      <div className="absolute bottom-3 left-5">
        <Caption>type to filter · ↑↓ Enter · {selected.length} selected</Caption>
      </div>
    </div>
  );
}

/* Range Slider Tooltip */
export function RangeSliderTooltip(_: SpecimenProps) {
  const [value, setValue] = useState(42);
  const [drag, setDrag] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  function setFromX(clientX: number) {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r) return;
    const v = Math.round(Math.min(Math.max((clientX - r.left) / r.width, 0), 1) * 100);
    setValue(v);
  }
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-8">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-label="Volume"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(true);
          setFromX(e.clientX);
        }}
        onPointerMove={(e) => drag && setFromX(e.clientX)}
        onPointerUp={() => setDrag(false)}
        onPointerCancel={() => setDrag(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") setValue((v) => Math.min(100, v + 1));
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") setValue((v) => Math.max(0, v - 1));
        }}
        className="relative h-6 cursor-pointer touch-none outline-none"
      >
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/[0.08]" />
        <div className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full" style={{ width: `${value}%`, background: SIGNAL }} />
        <div className="absolute top-1/2" style={{ left: `${value}%` }}>
          <motion.div
            animate={{ scale: drag ? 1.25 : 1 }}
            transition={SPRING}
            className="-ml-2.5 -mt-2.5 h-5 w-5 rounded-full border-2 bg-white shadow"
            style={{ borderColor: SIGNAL }}
          />
          <AnimatePresence>
            {drag && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.6 }}
                transition={{ type: "spring", stiffness: 600, damping: 26 }}
                className="absolute bottom-[18px] left-0 -translate-x-1/2 rounded-[6px] bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-zinc-900"
              >
                {value}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="flex justify-between">
        <Caption>drag the thumb</Caption>
        <Caption>value: {value}</Caption>
      </div>
    </div>
  );
}

/* File Dropzone Highlight */
export function FileDropzone(_: SpecimenProps) {
  const [over, setOver] = useState(false);
  const [files, setFiles] = useState<{ name: string; id: number }[]>([]);
  const seq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  function add(names: string[]) {
    setFiles((fs) => [...names.map((name) => ({ name, id: seq.current++ })), ...fs].slice(0, 3));
  }
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <motion.div
        onDragEnter={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const names = Array.from(e.dataTransfer.files).map((f) => f.name);
          add(names.length ? names : ["dropped-file.txt"]);
        }}
        onClick={() => inputRef.current?.click()}
        onPointerEnter={() => setOver(true)}
        onPointerLeave={() => setOver(false)}
        animate={{ scale: over ? 1.02 : 1, borderColor: over ? SIGNAL : "rgba(255,255,255,0.14)", backgroundColor: over ? "rgba(255,74,0,0.06)" : "rgba(255,255,255,0.02)" }}
        transition={SPRING}
        className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[12px] border-2 border-dashed"
      >
        <motion.span animate={{ y: over ? -4 : 0 }} transition={SPRING}>
          <FileUp className="h-6 w-6" style={{ color: over ? SIGNAL : "#71717A" }} />
        </motion.span>
        <span className="text-[12px] text-zinc-300">Drop files or click to upload</span>
        <input ref={inputRef} type="file" multiple hidden onChange={(e) => add(Array.from(e.target.files ?? []).map((f) => f.name))} />
      </motion.div>
      <div className="flex flex-col gap-1">
        <AnimatePresence initial={false}>
          {files.slice(0, 2).map((f) => (
            <motion.div key={f.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                <span className="w-24 truncate font-mono">{f.name}</span>
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div className="h-full origin-left rounded-full" style={{ background: SIGNAL }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.4, ease: "easeOut" }} />
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* Autosave Status */
export function AutosaveIndicator(_: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [text, setText] = useState("Meeting notes:\n- ship the specimen library");
  const [status, setStatus] = useState<"idle" | "typing" | "saving" | "saved">("saved");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  function onChange(v: string) {
    setText(v);
    setStatus("typing");
    timers.current.forEach(clearTimeout);
    timers.current = [
      timersForStage.after(() => setStatus("saving"), 800),
      timersForStage.after(() => setStatus("saved"), 1700),
    ];
  }
  const label = { idle: "", typing: "Unsaved changes", saving: "Saving…", saved: "Saved" }[status];
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="flex items-center justify-between">
        <Caption>draft.md</Caption>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={status}
            initial={{ opacity: 0, y: 4, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -4, filter: "blur(2px)" }}
            transition={{ duration: 0.16 }}
            className="flex items-center gap-1.5 rounded-full border border-white/10 px-2 py-0.5 text-[11px]"
            style={{ color: status === "saved" ? "#10B981" : status === "saving" ? "#E4E4E7" : "#A1A1AA" }}
            aria-live="polite"
          >
            {status === "saving" && (
              <motion.span animate={{ y: [0, -2, 0] }} transition={{ duration: 0.6, repeat: Infinity }}>
                <Cloud className="h-3 w-3" />
              </motion.span>
            )}
            {status === "saved" && <Check className="h-3 w-3" />}
            {status === "typing" && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
            {label}
          </motion.span>
        </AnimatePresence>
      </div>
      <textarea
        value={text}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Draft"
        className="flex-1 resize-none rounded-[10px] border border-white/10 bg-white/[0.02] p-3 font-mono text-[12px] leading-relaxed text-zinc-200 outline-none focus:border-white/25"
      />
    </div>
  );
}
