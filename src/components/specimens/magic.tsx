"use client";

/**
 * Motion patterns from Magic UI (MIT, https://magicui.design), rewritten for the specimen stage:
 * no Tailwind plugin, no shadcn registry, only framer-motion which Prompting already ships.
 */
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "framer-motion";
import { Caption, SIGNAL, useStageTimers, type SpecimenProps } from "./primitives";
import { SourceTag } from "./shaders";

const MAGIC = { label: "Magic UI · MIT", url: "https://magicui.design" };

/* Text Reveal on Scroll */
const REVEAL = "Prompting biến ý tưởng tiếng Việt thành prompt rõ ràng cho agent, và cho bạn chạm vào hiệu ứng trước khi gọi đúng tên của nó.".split(" ");

function RevealWord({ word, range, progress }: { word: string; range: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

export function TextRevealScroll(_: SpecimenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: ref });
  return (
    <div className="relative h-full">
      <SourceTag {...MAGIC} />
      <div ref={ref} className="h-full overflow-y-auto px-6 [scrollbar-width:none]">
        <div className="h-[110px]" />
        <p className="text-[20px] font-semibold leading-[1.35] tracking-[-0.02em] text-white">
          {REVEAL.map((w, i) => (
            <RevealWord key={i} word={w} progress={scrollYProgress} range={[i / REVEAL.length, (i + 1) / REVEAL.length]} />
          ))}
        </p>
        <div className="h-[170px]" />
      </div>
      <div className="pointer-events-none absolute bottom-3 left-4">
        <Caption>scroll inside · opacity 0.15 → 1 per word</Caption>
      </div>
    </div>
  );
}

/* Scroll Velocity Marquee */
const LINE = " PROMPT · SPECIMEN · FORGE · MOTION ·";

function VelocityRow({ base, factor, outline }: { base: number; factor: MotionValue<number>; outline?: boolean }) {
  const x = useMotionValue(0);
  const dir = useRef(1);
  const reduce = useReducedMotion();
  useAnimationFrame((_, delta) => {
    if (reduce) return;
    const f = factor.get();
    if (f < 0) dir.current = -1;
    else if (f > 0) dir.current = 1;
    const next = x.get() + dir.current * base * (delta / 1000) * (1 + Math.abs(f));
    x.set(((next % 50) - 50) % 50);
  });
  const tx = useTransform(x, (v) => `${v}%`);
  return (
    <div className="overflow-hidden whitespace-nowrap">
      <motion.div style={{ x: tx }} className={`inline-block text-[28px] font-bold tracking-[-0.03em] ${outline ? "text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.5)]" : "text-white"}`}>
        {LINE.repeat(6)}
      </motion.div>
    </div>
  );
}

export function ScrollVelocityMarquee(_: SpecimenProps) {
  // Wheel deltas stand in for page scroll so the effect works inside the card.
  const wheel = useMotionValue(0);
  const velocity = useVelocity(wheel);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const factor = useTransform(smooth, [-3000, 0, 3000], [-6, 0, 6], { clamp: false });
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      wheel.set(wheel.get() + e.deltaY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [wheel]);
  return (
    <div ref={ref} className="relative flex h-full flex-col justify-center gap-2">
      <SourceTag {...MAGIC} />
      <VelocityRow base={3} factor={factor} />
      <VelocityRow base={-3} factor={factor} outline />
      <div className="pointer-events-none absolute bottom-3 left-4">
        <Caption>wheel here · faster scroll, faster text</Caption>
      </div>
    </div>
  );
}

/* Animated Beam */
const NODES = [
  { id: "Forge", x: 60, y: 50 },
  { id: "Groq", x: 60, y: 170 },
  { id: "Desk", x: 190, y: 110 },
  { id: "Agent", x: 320, y: 110 },
];
const LINKS: [number, number][] = [[0, 2], [1, 2], [2, 3]];

export function AnimatedBeam(_: SpecimenProps) {
  const reduce = useReducedMotion();
  return (
    <div className="relative h-full">
      <SourceTag {...MAGIC} />
      <svg viewBox="0 0 380 230" className="absolute inset-0 h-full w-full" aria-hidden>
        {LINKS.map(([a, b], i) => {
          const A = NODES[a], B = NODES[b];
          const d = `M${A.x},${A.y} Q${(A.x + B.x) / 2},${(A.y + B.y) / 2 - 24} ${B.x},${B.y}`;
          return (
            <g key={i}>
              <path d={d} stroke="#27272a" strokeWidth={2} fill="none" />
              <motion.path
                d={d}
                stroke={SIGNAL}
                strokeWidth={2}
                strokeLinecap="round"
                fill="none"
                initial={{ pathLength: 0.18, pathOffset: 0 }}
                animate={reduce ? undefined : { pathOffset: [0, 1] }}
                transition={{ duration: 2.4, delay: i * 0.4, repeat: Infinity, ease: "easeInOut" }}
              />
            </g>
          );
        })}
      </svg>
      {NODES.map((n) => (
        <div
          key={n.id}
          className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[12px] border border-zinc-800 bg-zinc-900 font-mono text-[10px] text-zinc-300"
          style={{ left: `${(n.x / 380) * 100}%`, top: `${(n.y / 230) * 100}%` }}
        >
          {n.id}
        </div>
      ))}
    </div>
  );
}

/* Animated List */
const EVENTS = [
  { t: "Forge xong prompt", s: "Đạt · 4 lớp", c: SIGNAL },
  { t: "Desk nhận việc", s: "Desk_App/SPEC.md", c: "#002FA7" },
  { t: "Chụp màn mới", s: "Xưởng UI · 3 thiết bị", c: "#a1a1aa" },
  { t: "Mockup được duyệt", s: "UI Lab", c: "#16a34a" },
];

export function AnimatedList(_: SpecimenProps) {
  const timers = useStageTimers();
  const [items, setItems] = useState(() => [0, 1, 2].map((i) => ({ key: i, ...EVENTS[i] })));
  useEffect(() => {
    let n = 3;
    const id = timers.every(() => {
      const next = { key: n, ...EVENTS[n % EVENTS.length] };
      n += 1;
      setItems((list) => [...list.slice(-2), next]);
    }, 1600);
    return () => clearInterval(id);
  }, [timers]);
  return (
    <div className="relative flex h-full flex-col justify-end gap-2 overflow-hidden px-5 py-4">
      <SourceTag {...MAGIC} />
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((it) => (
          <motion.div
            key={it.key}
            layout
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ type: "spring", stiffness: 350, damping: 30 }}
            className="flex items-center gap-2.5 rounded-[12px] border border-zinc-800 bg-zinc-900 px-3 py-2.5"
          >
            <span className="h-6 w-6 shrink-0 rounded-[8px]" style={{ background: it.c }} />
            <div className="min-w-0">
              <div className="truncate text-[12.5px] text-zinc-200">{it.t}</div>
              <div className="truncate text-[11px] text-zinc-500">{it.s}</div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ───────── Batch 2 ───────── */

/* Orbiting Circles */
const ORBIT_INNER = ["TS", "CSS", "JS"];
const ORBIT_OUTER = ["Git", "npm", "AI", "API"];

function Orbit({ items, radius, duration, reverse }: { items: string[]; radius: number; duration: number; reverse?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <>
      <div className="absolute left-1/2 top-1/2 rounded-full border border-white/[0.07]" style={{ width: radius * 2, height: radius * 2, marginLeft: -radius, marginTop: -radius }} />
      <motion.div
        className="absolute left-1/2 top-1/2 h-0 w-0"
        animate={reduce ? undefined : { rotate: reverse ? -360 : 360 }}
        transition={{ duration, repeat: Infinity, ease: "linear" }}
      >
        {items.map((label, i) => {
          const a = (i / items.length) * Math.PI * 2;
          return (
            <motion.span
              key={label}
              className="absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-zinc-700 bg-zinc-900 font-mono text-[9.5px] text-zinc-300"
              style={{ left: Math.cos(a) * radius, top: Math.sin(a) * radius }}
              animate={reduce ? undefined : { rotate: reverse ? 360 : -360 }}
              transition={{ duration, repeat: Infinity, ease: "linear" }}
            >
              {label}
            </motion.span>
          );
        })}
      </motion.div>
    </>
  );
}

export function OrbitingCircles(_: SpecimenProps) {
  return (
    <div className="relative h-full overflow-hidden">
      <SourceTag {...MAGIC} />
      <div className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-bold text-white" style={{ background: SIGNAL }}>P</div>
      <Orbit items={ORBIT_INNER} radius={52} duration={14} />
      <Orbit items={ORBIT_OUTER} radius={96} duration={22} reverse />
    </div>
  );
}

/* Meteors */
export function Meteors(_: SpecimenProps) {
  const reduce = useReducedMotion();
  const meteors = Array.from({ length: 14 }, (_, i) => ({ left: (i * 37) % 110 - 10, delay: (i * 0.53) % 4, dur: 2.2 + ((i * 7) % 5) * 0.35 }));
  return (
    <div className="relative h-full overflow-hidden">
      <SourceTag {...MAGIC} />
      {!reduce &&
        meteors.map((m, i) => (
          <motion.span
            key={i}
            className="absolute top-0 h-px w-[70px] rotate-[215deg]"
            style={{ left: `${m.left}%`, background: `linear-gradient(90deg, ${SIGNAL}, transparent)` }}
            initial={{ x: 0, y: -20, opacity: 0 }}
            animate={{ x: -260, y: 220, opacity: [0, 1, 1, 0] }}
            transition={{ duration: m.dur, delay: m.delay, repeat: Infinity, ease: "linear" }}
          />
        ))}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span className="text-[20px] font-semibold tracking-tight text-white">Meteors</span>
        <Caption>rotate 215° · translate −260px · linear</Caption>
      </div>
    </div>
  );
}

/* Retro Grid */
export function RetroGrid(_: SpecimenProps) {
  const reduce = useReducedMotion();
  return (
    <div className="relative h-full overflow-hidden [perspective:220px]">
      <SourceTag {...MAGIC} />
      <div className="absolute inset-0 [transform:rotateX(65deg)]">
        <motion.div
          className="absolute -inset-x-1/2 inset-y-[-200%]"
          style={{
            backgroundImage: `linear-gradient(to right, ${SIGNAL}80 1px, transparent 0), linear-gradient(to bottom, ${SIGNAL}80 1px, transparent 0)`,
            backgroundSize: "40px 40px",
          }}
          animate={reduce ? undefined : { y: [0, 40] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-[#09090B]" />
      <div className="absolute inset-x-0 top-[30%] text-center text-[30px] font-bold tracking-[-0.04em] text-white">Retro Grid</div>
    </div>
  );
}

/* Flickering Grid */
export function FlickeringGrid(_: SpecimenProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const size = 4, gap = 6;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const cols = Math.ceil(w / (size + gap)), rows = Math.ceil(h / (size + gap));
    const alpha = Array.from({ length: cols * rows }, () => Math.random() * 0.3);
    let frame = 0, last = 0;
    const draw = (t: number) => {
      if (t - last > 60) {
        last = t;
        for (let i = 0; i < alpha.length; i++) if (Math.random() < 0.04) alpha[i] = Math.random() * 0.3;
        ctx.clearRect(0, 0, w, h);
        for (let c = 0; c < cols; c++)
          for (let r = 0; r < rows; r++) {
            ctx.fillStyle = `rgba(255,74,0,${alpha[c * rows + r]})`;
            ctx.fillRect(c * (size + gap), r * (size + gap), size, size);
          }
      }
      if (!reduce) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduce]);
  return (
    <div className="relative h-full">
      <SourceTag {...MAGIC} />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-4"><Caption>canvas · 4% cells re-roll every 60ms</Caption></div>
    </div>
  );
}

/* Hyper Text */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
export function HyperText(_: SpecimenProps) {
  const word = "PROMPTING";
  const [text, setText] = useState(word);
  const timers = useStageTimers();
  const run = () => {
    let step = 0;
    const id = timers.every(() => {
      step += 1 / 3;
      setText(word.split("").map((ch, i) => (i < step ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
      if (step >= word.length) clearInterval(id);
    }, 30);
  };
  useEffect(run, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-2" onPointerEnter={run}>
      <SourceTag {...MAGIC} />
      <span className="font-mono text-[34px] font-bold tracking-[0.04em] text-white">{text}</span>
      <Caption>hover to scramble · 30ms per frame</Caption>
    </div>
  );
}

/* Sparkles Text */
function Sparkle({ seed }: { seed: number }) {
  const reduce = useReducedMotion();
  const x = (seed * 53) % 100, y = (seed * 31) % 100;
  if (reduce) return null;
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className="pointer-events-none absolute h-3.5 w-3.5"
      style={{ left: `${x}%`, top: `${y}%`, color: seed % 2 ? SIGNAL : "#ffd2bd" }}
      initial={{ scale: 0, rotate: 0, opacity: 0 }}
      animate={{ scale: [0, 1, 0], rotate: [0, 90], opacity: [0, 1, 0] }}
      transition={{ duration: 1.4, delay: (seed % 7) * 0.25, repeat: Infinity, repeatDelay: 0.6 }}
    >
      <path fill="currentColor" d="M12 0l2.4 9.6L24 12l-9.6 2.4L12 24l-2.4-9.6L0 12l9.6-2.4z" />
    </motion.svg>
  );
}
export function SparklesText(_: SpecimenProps) {
  return (
    <div className="relative flex h-full items-center justify-center">
      <SourceTag {...MAGIC} />
      <span className="relative px-4 text-[38px] font-bold tracking-[-0.04em] text-white">
        Lấp lánh
        {Array.from({ length: 8 }, (_, i) => <Sparkle key={i} seed={i + 1} />)}
      </span>
    </div>
  );
}

/* Shine Border */
export function ShineBorder(_: SpecimenProps) {
  const reduce = useReducedMotion();
  return (
    <div className="relative flex h-full items-center justify-center">
      <SourceTag {...MAGIC} />
      <div className="relative w-[64%] overflow-hidden rounded-[16px] p-[1.5px]">
        <motion.div
          className="absolute inset-[-60%]"
          style={{ background: `conic-gradient(from 0deg, transparent 0 70%, ${SIGNAL}, #ffd2bd, transparent 85%)` }}
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
        <div className="relative rounded-[15px] bg-zinc-950 px-5 py-6">
          <div className="text-[15px] font-semibold text-white">Gói Pro</div>
          <div className="mt-1 text-[12px] text-zinc-500">Viền sáng chạy vòng quanh thẻ</div>
        </div>
      </div>
    </div>
  );
}

/* Neon Gradient Card */
export function NeonGradientCard(_: SpecimenProps) {
  const reduce = useReducedMotion();
  return (
    <div className="relative flex h-full items-center justify-center">
      <SourceTag {...MAGIC} />
      <div className="relative w-[62%]">
        <motion.div
          className="absolute -inset-[3px] rounded-[18px] blur-[18px]"
          style={{ background: `linear-gradient(120deg, ${SIGNAL}, ${KLEIN_MAGIC}, ${SIGNAL})`, backgroundSize: "200% 200%" }}
          animate={reduce ? undefined : { backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
          transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute -inset-[2px] rounded-[18px]"
          style={{ background: `linear-gradient(120deg, ${SIGNAL}, ${KLEIN_MAGIC}, ${SIGNAL})`, backgroundSize: "200% 200%" }}
          animate={reduce ? undefined : { backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
          transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
        />
        <div className="relative rounded-[16px] bg-zinc-950 px-5 py-7 text-center">
          <div className="text-[22px] font-bold tracking-[-0.03em] text-white">Neon</div>
          <div className="mt-1 text-[12px] text-zinc-500">viền gradient + quầng mờ</div>
        </div>
      </div>
    </div>
  );
}
const KLEIN_MAGIC = "#3d63ff";

/* Ripple */
export function Ripple(_: SpecimenProps) {
  const reduce = useReducedMotion();
  return (
    <div className="relative h-full overflow-hidden">
      <SourceTag {...MAGIC} />
      {Array.from({ length: 6 }, (_, i) => {
        const size = 70 + i * 52;
        return (
          <motion.div
            key={i}
            className="absolute left-1/2 top-1/2 rounded-full border"
            style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderColor: `rgba(255,74,0,${0.5 - i * 0.07})`, background: `rgba(255,74,0,${0.08 - i * 0.012})` }}
            animate={reduce ? undefined : { scale: [1, 0.92, 1] }}
            transition={{ duration: 2, delay: i * 0.06, repeat: Infinity, ease: "easeInOut" }}
          />
        );
      })}
      <div className="absolute inset-0 flex items-center justify-center text-[13px] font-semibold text-white">Ripple</div>
    </div>
  );
}

/* Morphing Text */
const MORPH = ["Prompt", "Specimen", "Forge", "Desk"];
export function MorphingText(_: SpecimenProps) {
  const timers = useStageTimers();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = timers.every(() => setI((n) => (n + 1) % MORPH.length), 1800);
    return () => clearInterval(id);
  }, [timers]);
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3">
      <SourceTag {...MAGIC} />
      <svg className="absolute h-0 w-0" aria-hidden>
        <filter id="morph-threshold"><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 255 -100" /></filter>
      </svg>
      <div className="relative h-[52px] w-full" style={{ filter: "url(#morph-threshold)" }}>
        <AnimatePresence initial={false}>
          <motion.span
            key={i}
            className="absolute inset-0 text-center text-[40px] font-bold tracking-[-0.04em] text-white"
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(6px)" }}
            transition={{ duration: 0.9 }}
          >
            {MORPH[i]}
          </motion.span>
        </AnimatePresence>
      </div>
      <Caption>blur crossfade + alpha threshold filter</Caption>
    </div>
  );
}

/* Particles */
export function Particles(_: SpecimenProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -999, y: -999 });
  const reduce = useReducedMotion();
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const pts = Array.from({ length: 70 }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, r: Math.random() * 1.6 + 0.4 }));
    let frame = 0;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        const dx = p.x - mouse.current.x, dy = p.y - mouse.current.y;
        const d = Math.hypot(dx, dy);
        if (d < 70) { p.vx += (dx / d) * 0.06; p.vy += (dy / d) * 0.06; }
        p.vx *= 0.98; p.vy *= 0.98;
        p.x = (p.x + p.vx + 0.05 + w) % w; p.y = (p.y + p.vy + h) % h;
        ctx.fillStyle = "rgba(255,210,189,0.85)";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduce) frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [reduce]);
  return (
    <div
      className="relative h-full"
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mouse.current = { x: e.clientX - r.left, y: e.clientY - r.top }; }}
      onPointerLeave={() => { mouse.current = { x: -999, y: -999 }; }}
    >
      <SourceTag {...MAGIC} />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-4"><Caption>move pointer · particles push away</Caption></div>
    </div>
  );
}

/* ───────── Batch 3 ───────── */

/** Points spread evenly on a sphere (Fibonacci lattice). */
function fibonacciSphere(n: number) {
  const pts: [number, number, number][] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = golden * i;
    pts.push([Math.cos(t) * r, y, Math.sin(t) * r]);
  }
  return pts;
}

/** Shared canvas loop: rotation follows drag, otherwise drifts. */
function useSphereCanvas(draw: (g: CanvasRenderingContext2D, w: number, h: number, rotY: number, rotX: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const rot = useRef({ y: 0, x: -0.3, vy: 0.004 });
  const reduce = useReducedMotion();
  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    g.scale(dpr, dpr);
    let frame = 0;
    const tick = () => {
      if (!drag.current && !reduce) rot.current.y += rot.current.vy;
      g.clearRect(0, 0, w, h);
      draw(g, w, h, rot.current.y, rot.current.x);
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [draw, reduce]);
  const handlers = {
    onPointerDown: (e: React.PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY }; (e.target as Element).setPointerCapture?.(e.pointerId); },
    onPointerMove: (e: React.PointerEvent) => {
      if (!drag.current) return;
      rot.current.y += (e.clientX - drag.current.x) * 0.01;
      rot.current.x = Math.max(-1.2, Math.min(1.2, rot.current.x + (e.clientY - drag.current.y) * 0.01));
      drag.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: () => { drag.current = null; },
  };
  return { ref, handlers };
}

function project([x, y, z]: [number, number, number], rotY: number, rotX: number) {
  const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
  const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
  const y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
  return [x1, y1, z2] as const;
}

/* Icon Cloud */
const CLOUD = ["React", "Next", "TS", "Tailwind", "Motion", "Node", "Git", "Vite", "Groq", "Claude", "Codex", "Cursor", "Figma", "Docker", "SQL", "WebGL", "CSS", "HTML"];
const CLOUD_PTS = fibonacciSphere(CLOUD.length);

export function IconCloud(_: SpecimenProps) {
  const draw = useRef((g: CanvasRenderingContext2D, w: number, h: number, ry: number, rx: number) => {
    const R = Math.min(w, h) * 0.38;
    const items = CLOUD_PTS.map((p, i) => ({ p: project(p, ry, rx), label: CLOUD[i] })).sort((a, b) => a.p[2] - b.p[2]);
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const { p, label } of items) {
      const depth = (p[2] + 1) / 2;
      g.font = `600 ${10 + depth * 6}px ui-sans-serif, system-ui`;
      g.fillStyle = depth > 0.75 ? SIGNAL : `rgba(228,228,231,${0.25 + depth * 0.7})`;
      g.fillText(label, w / 2 + p[0] * R, h / 2 + p[1] * R);
    }
  }).current;
  const { ref, handlers } = useSphereCanvas(draw);
  return (
    <div className="relative h-full touch-none" {...handlers}>
      <SourceTag {...MAGIC} />
      <canvas ref={ref} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute bottom-3 left-4"><Caption>drag to spin · depth sorts and fades</Caption></div>
    </div>
  );
}

/* Globe */
const GLOBE_PTS = fibonacciSphere(700);
const GLOBE_PINS: [number, number][] = [[10.8, 106.7], [37.5, 127], [35.7, 139.7], [37.8, -122.4], [51.5, -0.1]];
const latLon = (lat: number, lon: number): [number, number, number] => {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(b), -Math.sin(a), Math.cos(a) * Math.cos(b)];
};

export function Globe(_: SpecimenProps) {
  const draw = useRef((g: CanvasRenderingContext2D, w: number, h: number, ry: number, rx: number) => {
    const R = Math.min(w, h) * 0.42;
    const cx = w / 2, cy = h / 2 + 10;
    g.fillStyle = "rgba(255,255,255,0.03)";
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    for (const pt of GLOBE_PTS) {
      const p = project(pt, ry, rx);
      if (p[2] < 0) continue;
      g.fillStyle = `rgba(228,228,231,${0.15 + p[2] * 0.55})`;
      g.fillRect(cx + p[0] * R, cy + p[1] * R, 1.6, 1.6);
    }
    for (const [lat, lon] of GLOBE_PINS) {
      const p = project(latLon(lat, lon), ry, rx);
      if (p[2] < 0) continue;
      g.fillStyle = SIGNAL;
      g.beginPath(); g.arc(cx + p[0] * R, cy + p[1] * R, 3.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(255,74,0,0.35)";
      g.beginPath(); g.arc(cx + p[0] * R, cy + p[1] * R, 8, 0, Math.PI * 2); g.stroke();
    }
  }).current;
  const { ref, handlers } = useSphereCanvas(draw);
  return (
    <div className="relative h-full touch-none" {...handlers}>
      <SourceTag {...MAGIC} />
      <canvas ref={ref} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute bottom-3 left-4"><Caption>drag to spin · dotted sphere + pins</Caption></div>
    </div>
  );
}
