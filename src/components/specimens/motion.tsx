"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useAnimate, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { BellRing, Check, FileText, Image as ImageIcon, Music, Video, Folder, X } from "lucide-react";
import { ABSwitch, Caption, PillButton, ReplayButton, SIGNAL, type SpecimenProps } from "./primitives";

/* 1 ─ Spring Transition (A/B vs ease-out) */
export function SpringTransition({ size }: SpecimenProps) {
  const [on, setOn] = useState(false);
  const [mode, setMode] = useState<"both" | "spring" | "ease">("both");
  const lanes = [
    { key: "spring", label: "spring · k400 d22", transition: { type: "spring" as const, stiffness: 400, damping: 22 } },
    { key: "ease", label: "ease-out · 300ms", transition: { type: "tween" as const, ease: "easeOut" as const, duration: 0.3 } },
  ].filter((l) => mode === "both" || l.key === mode);

  return (
    <div className="flex h-full flex-col justify-between p-4" onClick={() => setOn((v) => !v)}>
      <div className="flex items-center justify-between">
        <ABSwitch
          layoutId={`spring-ab-${size}`}
          value={mode}
          onChange={setMode}
          options={[
            { value: "both", label: "A/B" },
            { value: "spring", label: "Spring" },
            { value: "ease", label: "Ease" },
          ]}
        />
        <Caption>click to toggle</Caption>
      </div>
      <div className="flex flex-col gap-3">
        {lanes.map((l) => (
          <div key={l.key} className="flex flex-col gap-1.5">
            <Caption>{l.label}</Caption>
            <div className={`flex h-10 rounded-full bg-white/[0.04] p-1 ${on ? "justify-end" : "justify-start"}`}>
              <motion.div
                layout
                transition={l.transition}
                className="h-8 w-8 rounded-full"
                style={{ background: l.key === "spring" ? SIGNAL : "#E4E4E7" }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 2 ─ Staggered Reveal */
const ROWS = [
  { icon: Folder, label: "src/components" },
  { icon: FileText, label: "README.md" },
  { icon: ImageIcon, label: "hero.png" },
  { icon: Music, label: "chime.mp3" },
  { icon: Video, label: "demo.mp4" },
];

export function StaggeredReveal({ size }: SpecimenProps) {
  const [run, setRun] = useState(0);
  const rows = size === "card" ? ROWS.slice(0, 4) : ROWS;
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <Caption>staggerChildren: 0.06</Caption>
        <ReplayButton onClick={() => setRun((r) => r + 1)} />
      </div>
      <motion.ul
        key={run}
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } }}
        className="flex flex-col gap-1.5"
      >
        {rows.map(({ icon: Icon, label }) => (
          <motion.li
            key={label}
            variants={{
              hidden: { opacity: 0, y: 12, filter: "blur(4px)" },
              show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring", stiffness: 420, damping: 30 } },
            }}
            className="flex items-center gap-2.5 rounded-[10px] border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[12px] text-zinc-200"
          >
            <Icon className="h-3.5 w-3.5 text-zinc-500" />
            <span className="font-mono">{label}</span>
          </motion.li>
        ))}
      </motion.ul>
    </div>
  );
}

/* 3 ─ Tactile Press */
export function TactilePress(_: SpecimenProps) {
  const [count, setCount] = useState(0);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-4">
      <div className="flex gap-4">
        <div className="flex flex-col items-center gap-2">
          <motion.button
            type="button"
            onClick={() => setCount((c) => c + 1)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.94, y: 3, boxShadow: "0 0px 0 0 #3f3f46, 0 0 0 1px rgba(255,255,255,0.06)" }}
            transition={{ type: "spring", stiffness: 600, damping: 24 }}
            style={{ boxShadow: "0 4px 0 0 #3f3f46, 0 0 0 1px rgba(255,255,255,0.06)" }}
            className="h-16 w-16 rounded-[14px] bg-zinc-800 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-100"
          >
            Press
          </motion.button>
          <Caption>tactile</Caption>
        </div>
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setCount((c) => c + 1)}
            className="h-16 w-16 rounded-[14px] bg-zinc-800 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500"
          >
            Flat
          </button>
          <Caption>no feedback</Caption>
        </div>
      </div>
      <div className="font-mono text-[11px] text-zinc-400">
        presses: <motion.span key={count} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block text-zinc-100">{count}</motion.span>
      </div>
    </div>
  );
}

/* 4 ─ Magnetic Button */
export function MagneticButton(_: SpecimenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 300, damping: 18, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 300, damping: 18, mass: 0.6 });
  const [near, setNear] = useState(false);

  function onMove(e: React.PointerEvent) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy);
    if (dist < 120) {
      x.set(dx * 0.35);
      y.set(dy * 0.35);
      setNear(true);
    } else {
      x.set(0);
      y.set(0);
      setNear(false);
    }
  }
  function reset() {
    x.set(0);
    y.set(0);
    setNear(false);
  }

  return (
    <div className="relative flex h-full items-center justify-center" onPointerMove={onMove} onPointerLeave={reset}>
      <motion.div
        aria-hidden
        className="absolute h-[240px] w-[240px] rounded-full border border-dashed border-white/10"
        animate={{ opacity: near ? 1 : 0.4, scale: near ? 1 : 0.96 }}
      />
      <motion.div ref={ref} style={{ x: sx, y: sy }}>
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          className="flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold text-white"
          animate={{ backgroundColor: near ? SIGNAL : "#27272A" }}
        >
          <Check className="h-4 w-4" /> Get started
        </motion.button>
      </motion.div>
      <div className="absolute bottom-3 left-4">
        <Caption>move cursor near the button</Caption>
      </div>
    </div>
  );
}

/* Shared Layout Morph */
const MORPH_CARDS = [
  { id: "a", title: "Aurora", hue: "#FF4A00", body: "Một thẻ, hai trạng thái — cùng layoutId nên trình duyệt nội suy vị trí và kích thước giữa chúng." },
  { id: "b", title: "Glacier", hue: "#3B82F6", body: "Bấm ra ngoài hoặc nút × để thu thẻ về đúng chỗ cũ." },
  { id: "c", title: "Moss", hue: "#10B981", body: "Không có cắt cảnh: mắt người dùng bám theo phần tử suốt quá trình." },
];

export function SharedLayoutMorph({ size }: SpecimenProps) {
  const [sel, setSel] = useState<string | null>(null);
  const card = MORPH_CARDS.find((c) => c.id === sel);
  return (
    <div className="relative h-full p-4">
      <div className="grid h-full grid-cols-3 gap-2">
        {MORPH_CARDS.map((c) => (
          <motion.button
            key={c.id}
            type="button"
            layoutId={`morph-${size}-${c.id}`}
            onClick={() => setSel(c.id)}
            className="flex flex-col justify-end overflow-hidden p-2.5 text-left"
            style={{ borderRadius: 12, background: `linear-gradient(160deg, ${c.hue}, #18181B 85%)` }}
            transition={{ type: "spring", stiffness: 350, damping: 32 }}
          >
            <motion.span layoutId={`morph-t-${size}-${c.id}`} className="text-[12.5px] font-semibold text-white">
              {c.title}
            </motion.span>
          </motion.button>
        ))}
      </div>
      <AnimatePresence>
        {card && (
          <>
            <motion.div key="bd" className="absolute inset-0 z-10 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSel(null)} />
            <motion.div
              key="detail"
              layoutId={`morph-${size}-${card.id}`}
              className="absolute inset-3 z-20 flex flex-col overflow-hidden p-4"
              style={{ borderRadius: 14, background: `linear-gradient(160deg, ${card.hue}, #18181B 75%)` }}
              transition={{ type: "spring", stiffness: 350, damping: 32 }}
            >
              <div className="flex items-start justify-between">
                <motion.span layoutId={`morph-t-${size}-${card.id}`} className="text-[18px] font-semibold text-white">
                  {card.title}
                </motion.span>
                <button type="button" onClick={() => setSel(null)} aria-label="Close" className="rounded-full bg-black/30 p-1 text-white hover:bg-black/50">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.12 } }} exit={{ opacity: 0, transition: { duration: 0.05 } }} className="mt-2 text-[12.5px] leading-relaxed text-white/85">
                {card.body}
              </motion.p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Drag with Momentum */
export function DragInertia(_: SpecimenProps) {
  const box = useRef<HTMLDivElement>(null);
  const [momentum, setMomentum] = useState(true);
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="flex items-center justify-between">
        <Caption>{momentum ? "flick it — it glides" : "no momentum — dead stop"}</Caption>
        <button
          type="button"
          onClick={() => setMomentum((m) => !m)}
          className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-300 hover:border-white/25"
        >
          momentum: {momentum ? "on" : "off"}
        </button>
      </div>
      <div ref={box} className="relative flex-1 rounded-[12px] border border-dashed border-white/10 bg-white/[0.02]">
        <motion.div
          key={String(momentum)}
          drag
          dragConstraints={box}
          dragMomentum={momentum}
          dragTransition={{ power: 0.3, timeConstant: 200, bounceStiffness: 400, bounceDamping: 18 }}
          whileDrag={{ scale: 1.1, cursor: "grabbing" }}
          whileHover={{ scale: 1.04 }}
          className="absolute left-4 top-4 h-12 w-12 cursor-grab touch-none rounded-[14px] shadow-lg"
          style={{ background: SIGNAL }}
        />
      </div>
    </div>
  );
}

/* Rubber-band Overscroll */
export function RubberBand(_: SpecimenProps) {
  const y = useMotionValue(0);
  const stretch = useTransform(y, [-120, 0, 120], [1.08, 1, 1.08]);
  const label = useTransform(y, (v) => `${Math.round(v)}px`);
  return (
    <div className="flex h-full items-center justify-center gap-6 p-4">
      <div className="relative h-[170px] w-[150px] overflow-hidden rounded-[14px] border border-white/10 bg-white/[0.02]">
        <motion.div
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={0.2}
          dragTransition={{ bounceStiffness: 500, bounceDamping: 24 }}
          style={{ y, scaleY: stretch }}
          className="flex h-full cursor-grab touch-none flex-col gap-1.5 p-2.5 active:cursor-grabbing"
        >
          {["Inbox", "Starred", "Sent", "Drafts", "Archive", "Trash"].map((t) => (
            <div key={t} className="rounded-[7px] bg-white/[0.05] px-2 py-1 text-[11.5px] text-zinc-300">
              {t}
            </div>
          ))}
        </motion.div>
      </div>
      <div className="flex flex-col gap-2">
        <Caption>drag the list up/down</Caption>
        <Caption>dragElastic: 0.2</Caption>
        <motion.span className="font-mono text-[12px] tabular-nums text-zinc-200">{label}</motion.span>
      </div>
    </div>
  );
}

/* SVG Path Draw */
export function SvgLineDraw(_: SpecimenProps) {
  const [run, setRun] = useState(0);
  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-center justify-between">
        <Caption>pathLength 0 → 1 · 1.2s</Caption>
        <ReplayButton onClick={() => setRun((r) => r + 1)} />
      </div>
      <svg key={run} viewBox="0 0 240 120" className="mx-auto mt-2 w-full max-w-[280px] flex-1" fill="none">
        <motion.path
          d="M10 95 C 40 20, 70 20, 90 70 S 140 120, 160 50 S 210 10, 230 60"
          stroke={SIGNAL}
          strokeWidth={3.5}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        />
        <motion.circle
          cx="230"
          cy="60"
          r="6"
          fill={SIGNAL}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 1.15, type: "spring", stiffness: 500, damping: 14 }}
        />
        <motion.path
          d="M10 110 H 230"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth={1}
          strokeDasharray="4 4"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
    </div>
  );
}

/* Swipe Card Stack */
const SWIPE_CARDS = [
  { id: 1, title: "Spring Toggle", hue: "#FF4A00" },
  { id: 2, title: "Bottom Sheet", hue: "#3B82F6" },
  { id: 3, title: "Shimmer", hue: "#10B981" },
  { id: 4, title: "Marquee", hue: "#A855F7" },
];

function SwipeCard({ card, onGone, index }: { card: (typeof SWIPE_CARDS)[number]; onGone: (dir: number) => void; index: number }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-150, 150], [-14, 14]);
  const like = useTransform(x, [20, 90], [0, 1]);
  const nope = useTransform(x, [-90, -20], [1, 0]);
  const top = index === 0;
  return (
    <motion.div
      className="absolute inset-0 flex cursor-grab touch-none flex-col justify-end p-4 active:cursor-grabbing"
      style={{ x, rotate, zIndex: 10 - index, borderRadius: 16, background: `linear-gradient(160deg, ${card.hue}, #18181B 90%)` }}
      initial={{ scale: 0.9, y: 16, opacity: 0 }}
      animate={{ scale: 1 - index * 0.05, y: index * 10, opacity: index > 2 ? 0 : 1 }}
      exit={{ x: x.get() >= 0 ? 320 : -320, opacity: 0, transition: { duration: 0.3 } }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      drag={top ? "x" : false}
      dragSnapToOrigin
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 100 || Math.abs(info.velocity.x) > 500) onGone(info.offset.x > 0 ? 1 : -1);
      }}
    >
      <motion.span style={{ opacity: like }} className="absolute left-4 top-4 rounded-[6px] border-2 border-emerald-400 px-1.5 font-mono text-[11px] font-bold text-emerald-400">
        LIKE
      </motion.span>
      <motion.span style={{ opacity: nope }} className="absolute right-4 top-4 rounded-[6px] border-2 border-red-400 px-1.5 font-mono text-[11px] font-bold text-red-400">
        NOPE
      </motion.span>
      <span className="text-[16px] font-semibold text-white">{card.title}</span>
    </motion.div>
  );
}

export function SwipeCardStack(_: SpecimenProps) {
  const [cards, setCards] = useState(SWIPE_CARDS);
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4">
      <div className="relative h-[130px] w-[170px]">
        <AnimatePresence>
          {cards.map((c, i) => (
            <SwipeCard
              key={c.id}
              card={c}
              index={i}
              onGone={(d) => {
                setLast(`${d > 0 ? "♥" : "✕"} ${c.title}`);
                setCards((cs) => cs.filter((x) => x.id !== c.id));
              }}
            />
          ))}
        </AnimatePresence>
        {cards.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <ReplayButton onClick={() => setCards(SWIPE_CARDS)} label="Reset deck" />
          </div>
        )}
      </div>
      <Caption>{last ?? "drag the top card left / right"}</Caption>
    </div>
  );
}

/* Crossfade Swap */
const QUOTES = [
  { q: "Make it feel physical.", a: "Spring, not ease-out" },
  { q: "Don't make me wait.", a: "Optimistic UI" },
  { q: "Show, don't spin.", a: "Shimmer skeleton" },
  { q: "Keep the button visible.", a: "Inner scroll" },
];

export function CrossfadeSwap({ size }: SpecimenProps) {
  const [i, setI] = useState(0);
  const [mode, setMode] = useState<"fade" | "instant">("fade");
  const next = () => setI((v) => (v + 1) % QUOTES.length);
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="flex items-center justify-between">
        <ABSwitch
          layoutId={`crossfade-ab-${size}`}
          value={mode}
          onChange={setMode}
          options={[
            { value: "fade", label: "Crossfade" },
            { value: "instant", label: "Instant" },
          ]}
        />
        <ReplayButton onClick={next} label="Next" />
      </div>
      <button type="button" onClick={next} className="relative flex h-[90px] items-center justify-center text-center">
        {mode === "fade" ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
              transition={{ duration: 0.18 }}
            >
              <div className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-100">“{QUOTES[i].q}”</div>
              <div className="mt-1 font-mono text-[11px]" style={{ color: SIGNAL }}>
                {QUOTES[i].a}
              </div>
            </motion.div>
          </AnimatePresence>
        ) : (
          <div>
            <div className="text-[18px] font-semibold tracking-[-0.02em] text-zinc-100">“{QUOTES[i].q}”</div>
            <div className="mt-1 font-mono text-[11px]" style={{ color: SIGNAL }}>
              {QUOTES[i].a}
            </div>
          </div>
        )}
      </button>
      <Caption>click text or Next to swap</Caption>
    </div>
  );
}

/* Attention Wiggle */
export function AttentionWiggle(_: SpecimenProps) {
  const [scope, animate] = useAnimate();
  const [count, setCount] = useState(0);
  function ping() {
    setCount((c) => c + 1);
    animate(scope.current, { rotate: [0, -14, 12, -8, 6, -2, 0] }, { duration: 0.6, ease: "easeInOut" });
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-4">
      <button type="button" onClick={ping} aria-label={`Notifications: ${count}`} className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/[0.08]">
        <span ref={scope} className="block" style={{ transformOrigin: "50% 10%" }}>
          <BellRing className="h-6 w-6 text-zinc-100" />
        </span>
        <AnimatePresence>
          {count > 0 && (
            <motion.span
              key={count}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 15 }}
              className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold text-white"
              style={{ background: SIGNAL }}
            >
              {count}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <div className="flex items-center gap-3">
        <Caption>click the chime → new notification</Caption>
        {count > 0 && (
          <button type="button" onClick={() => setCount(0)} className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-400 hover:text-white">
            clear
          </button>
        )}
      </div>
    </div>
  );
}

/* Parallax Scroll */
export function ScrollParallax(_: SpecimenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: ref });
  const far = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const mid = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const sun = useTransform(scrollYProgress, [0, 1], [0, 220]);
  return (
    <div className="relative h-full">
      <div ref={ref} className="h-full overflow-y-auto">
        <div className="relative h-[560px] overflow-hidden">
          <motion.div style={{ y: sun }} className="absolute left-[60%] top-6 h-14 w-14 rounded-full">
            <div className="h-full w-full rounded-full" style={{ background: SIGNAL, boxShadow: `0 0 60px ${SIGNAL}` }} />
          </motion.div>
          <motion.svg style={{ y: far }} viewBox="0 0 300 100" preserveAspectRatio="none" className="absolute inset-x-0 top-[90px] h-[110px] w-full">
            <path d="M0 100 L50 40 L95 80 L150 20 L210 75 L260 35 L300 70 L300 100 Z" fill="#27272A" />
          </motion.svg>
          <motion.svg style={{ y: mid }} viewBox="0 0 300 100" preserveAspectRatio="none" className="absolute inset-x-0 top-[140px] h-[110px] w-full">
            <path d="M0 100 L40 60 L100 90 L160 45 L220 85 L280 55 L300 70 L300 100 Z" fill="#3F3F46" />
          </motion.svg>
          <div className="absolute inset-x-0 top-[240px] bottom-0 bg-[#18181B] p-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="mb-2 h-2 rounded-full bg-white/[0.06]" style={{ width: `${60 + ((i * 17) % 35)}%` }} />
            ))}
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute left-4 top-3">
        <Caption>scroll inside · far layers lag behind</Caption>
      </div>
    </div>
  );
}
