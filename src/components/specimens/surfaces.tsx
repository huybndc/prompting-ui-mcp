"use client";

import { useStageTimers } from "./primitives";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { RotateCcw, Sparkles } from "lucide-react";
import { ABSwitch, Caption, ReplayButton, SIGNAL, type SpecimenProps } from "./primitives";

/* 21 ─ Glassmorphism */
export function Glassmorphism(_: SpecimenProps) {
  const [blur, setBlur] = useState(16);
  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden">
      <motion.div
        aria-hidden
        className="absolute h-28 w-28 rounded-full"
        style={{ background: SIGNAL }}
        animate={{ x: [-70, 50, -70], y: [-30, 20, -30] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute h-24 w-24 rounded-[20px] bg-zinc-200"
        animate={{ x: [60, -40, 60], y: [30, -20, 30], rotate: [0, 45, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <div
        className="relative z-10 w-[70%] max-w-[260px] rounded-[14px] border border-white/20 p-4"
        style={{
          background: "rgba(255,255,255,0.10)",
          backdropFilter: `blur(${blur}px) saturate(1.4)`,
          WebkitBackdropFilter: `blur(${blur}px) saturate(1.4)`,
        }}
      >
        <div className="text-[13px] font-semibold text-white">Frosted panel</div>
        <div className="mt-0.5 font-mono text-[10.5px] text-white/70">backdrop-filter: blur({blur}px)</div>
        <input
          type="range"
          min={0}
          max={32}
          value={blur}
          onChange={(e) => setBlur(+e.target.value)}
          className="mt-3 w-full accent-[#FF4A00]"
          aria-label="Blur amount"
        />
      </div>
    </div>
  );
}

/* 22 ─ Spotlight / Border Beam */
export function SpotlightBorderBeam(_: SpecimenProps) {
  const mx = useMotionValue(-200);
  const my = useMotionValue(-200);
  const spotlight = useMotionTemplate`radial-gradient(180px circle at ${mx}px ${my}px, rgba(255,74,0,0.22), transparent 70%)`;
  return (
    <div className="flex h-full items-center justify-center p-5">
      <div className="relative w-full max-w-[300px] overflow-hidden rounded-[14px] p-px">
        <motion.div
          aria-hidden
          className="absolute left-1/2 top-1/2 aspect-square w-[180%]"
          style={{
            x: "-50%",
            y: "-50%",
            background: `conic-gradient(from 0deg, transparent 0deg, transparent 290deg, ${SIGNAL} 340deg, #fff 355deg, transparent 360deg)`,
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
        <div
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            mx.set(e.clientX - r.left);
            my.set(e.clientY - r.top);
          }}
          onPointerLeave={() => {
            mx.set(-200);
            my.set(-200);
          }}
          className="relative overflow-hidden rounded-[13px] bg-[#0C0C0E] p-5"
        >
          <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: spotlight }} />
          <Sparkles className="relative h-4 w-4 text-zinc-300" />
          <div className="relative mt-3 text-[13px] font-semibold text-zinc-100">Pro plan</div>
          <div className="relative mt-1 text-[11.5px] text-zinc-400">Move your cursor across the card.</div>
          <div className="relative mt-4 font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-500">conic beam · 4s linear</div>
        </div>
      </div>
    </div>
  );
}

/* 23 ─ Reduced Motion */
export function ReducedMotion({ size }: SpecimenProps) {
  const system = useReducedMotion();
  const [mode, setMode] = useState<"full" | "reduced">(system ? "reduced" : "full");
  const [run, setRun] = useState(0);
  const reduced = mode === "reduced";
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <ABSwitch
          layoutId={`rm-ab-${size}`}
          value={mode}
          onChange={(m) => {
            setMode(m);
            setRun((r) => r + 1);
          }}
          options={[
            { value: "full", label: "Full motion" },
            { value: "reduced", label: "Reduced" },
          ]}
        />
        <ReplayButton onClick={() => setRun((r) => r + 1)} />
      </div>
      <div className="flex flex-1 items-center justify-center">
        <motion.div
          key={`${mode}-${run}`}
          initial={reduced ? { opacity: 0 } : { opacity: 0, x: -80, scale: 0.7, rotate: -8 }}
          animate={{ opacity: 1, x: 0, scale: 1, rotate: 0 }}
          transition={reduced ? { duration: 0.25 } : { type: "spring", stiffness: 260, damping: 14 }}
          className="w-[64%] max-w-[220px] rounded-[14px] border border-white/10 bg-white/[0.05] p-4"
        >
          <div className="text-[13px] font-semibold text-zinc-100">Welcome back</div>
          <div className="mt-1 font-mono text-[10.5px] text-zinc-400">{reduced ? "opacity only · 250ms" : "translate + scale + rotate"}</div>
        </motion.div>
      </div>
      <Caption>your OS setting: {system ? "reduce" : "no-preference"}</Caption>
    </div>
  );
}

/* 3D Tilt Card */
export function TiltCard(_: SpecimenProps) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const sx = useSpring(mx, { stiffness: 220, damping: 20 });
  const sy = useSpring(my, { stiffness: 220, damping: 20 });
  const rotateX = useTransform(sy, [0, 1], [14, -14]);
  const rotateY = useTransform(sx, [0, 1], [-14, 14]);
  const gx = useTransform(sx, (v) => `${v * 100}%`);
  const gy = useTransform(sy, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(180px circle at ${gx} ${gy}, rgba(255,255,255,0.22), transparent 60%)`;
  return (
    <div className="flex h-full items-center justify-center p-4" style={{ perspective: 800 }}>
      <motion.div
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width);
          my.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          mx.set(0.5);
          my.set(0.5);
        }}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d", background: `linear-gradient(135deg, #1f1f24, #0e0e11)` }}
        className="relative flex h-[150px] w-[230px] flex-col justify-between overflow-hidden rounded-[16px] border border-white/10 p-4 shadow-2xl"
      >
        <motion.div className="pointer-events-none absolute inset-0" style={{ background: glare }} />
        <div className="flex items-center justify-between" style={{ transform: "translateZ(30px)" }}>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500">Pro Pass</span>
          <span className="h-6 w-8 rounded-[4px]" style={{ background: `linear-gradient(135deg, ${SIGNAL}, #FBBF24)` }} />
        </div>
        <div style={{ transform: "translateZ(40px)" }}>
          <p className="font-mono text-[14px] tracking-[0.14em] text-zinc-100">•••• 4242</p>
          <p className="text-[10.5px] text-zinc-500">hover & move</p>
        </div>
      </motion.div>
    </div>
  );
}

/* Cursor Trail / Spotlight Follow */
export function CursorTrail(_: SpecimenProps) {
  const [dots, setDots] = useState<{ id: number; x: number; y: number }[]>([]);
  const seq = useRef(0);
  const last = useRef(0);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 300, damping: 26 });
  const sy = useSpring(y, { stiffness: 300, damping: 26 });
  const spot = useMotionTemplate`radial-gradient(120px circle at ${sx}px ${sy}px, ${SIGNAL}2e, transparent 70%)`;
  return (
    <motion.div
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
        x.set(px);
        y.set(py);
        const now = performance.now();
        if (now - last.current < 28) return;
        last.current = now;
        const id = seq.current++;
        setDots((d) => [...d.slice(-14), { id, x: px, y: py }]);
      }}
      onPointerLeave={() => {
        x.set(-100);
        y.set(-100);
      }}
      style={{ background: spot }}
      className="relative h-full cursor-none overflow-hidden"
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <Caption>move your cursor here</Caption>
      </div>
      <AnimatePresence>
        {dots.map((d) => (
          <motion.span
            key={d.id}
            className="pointer-events-none absolute h-2.5 w-2.5 rounded-full"
            style={{ left: d.x - 5, top: d.y - 5, background: SIGNAL }}
            initial={{ opacity: 0.9, scale: 1 }}
            animate={{ opacity: 0, scale: 0.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            onAnimationComplete={() => setDots((all) => all.filter((x) => x.id !== d.id))}
          />
        ))}
      </AnimatePresence>
      <motion.span className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-white" style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }} />
    </motion.div>
  );
}

/* Animated Gradient Mesh → moved to shaders.tsx (real WebGL via Paper Shaders) */

/* Noise Grain Texture */
export function NoiseGrain({ size }: SpecimenProps) {
  const timersForStage = useStageTimers();
  const [on, setOn] = useState<"on" | "off">("on");
  const [seed, setSeed] = useState(1);
  useEffect(() => {
    if (on !== "on") return;
    const id = timersForStage.every(() => setSeed((s) => (s % 9) + 1), 110);
    return () => clearInterval(id);
  }, [on]);
  const fid = `grain-${size}`;
  return (
    <div className="relative flex h-full flex-col justify-between p-4">
      <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 30% 20%, ${SIGNAL}55, transparent 60%), linear-gradient(180deg, #18181b, #09090B)` }} />
      {on === "on" && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22] mix-blend-overlay" aria-hidden>
          <filter id={fid}>
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed={seed} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${fid})`} />
        </svg>
      )}
      <div className="relative">
        <ABSwitch
          layoutId={`grain-ab-${size}`}
          value={on}
          onChange={setOn}
          options={[
            { value: "off", label: "Flat" },
            { value: "on", label: "Grain" },
          ]}
        />
      </div>
      <div className="relative">
        <p className="text-[18px] font-semibold text-white">Tactile, film-like.</p>
        <Caption>feTurbulence · seed animates @ 9fps</Caption>
      </div>
    </div>
  );
}

/* 3D Flip Card */
export function FlipCard(_: SpecimenProps) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4" style={{ perspective: 900 }}>
      <motion.button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        style={{ transformStyle: "preserve-3d" }}
        className="relative h-[130px] w-[200px]"
      >
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-[14px] border border-white/10 bg-zinc-900" style={{ backfaceVisibility: "hidden" }}>
          <span className="text-[13px] font-semibold text-zinc-100">What is a spring?</span>
          <span className="text-[10.5px] text-zinc-500">tap to flip</span>
        </span>
        <span
          className="absolute inset-0 flex items-center justify-center rounded-[14px] p-4 text-[12px] leading-snug text-white"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", background: `linear-gradient(135deg, ${SIGNAL}, #c2410c)` }}
        >
          Physics-based motion driven by stiffness, damping & mass — not duration.
        </span>
      </motion.button>
      <Caption>rotateY 0 → 180 · backface-visibility</Caption>
    </div>
  );
}

/* Shimmer Text */
export function ShimmerText(_: SpecimenProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4">
      <motion.span
        className="bg-clip-text text-[22px] font-semibold tracking-tight text-transparent"
        style={{ backgroundImage: "linear-gradient(110deg, #52525b 35%, #fafafa 50%, #52525b 65%)", backgroundSize: "250% 100%" }}
        animate={{ backgroundPosition: ["100% 0%", "-100% 0%"] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
      >
        Thinking through it…
      </motion.span>
      <motion.span
        className="bg-clip-text text-[13px] font-medium text-transparent"
        style={{ backgroundImage: `linear-gradient(110deg, ${SIGNAL}88 35%, #fff 50%, ${SIGNAL}88 65%)`, backgroundSize: "250% 100%" }}
        animate={{ backgroundPosition: ["100% 0%", "-100% 0%"] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
      >
        Generating 3 variants
      </motion.span>
      <Caption>background-clip: text · bg-position loop</Caption>
    </div>
  );
}

/* Blur-in Text Reveal */
const BLUR_WORDS = "Motion should feel inevitable, never decorative.".split(" ");

export function BlurReveal(_: SpecimenProps) {
  const [run, setRun] = useState(0);
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="flex justify-end">
        <ReplayButton onClick={() => setRun((r) => r + 1)} label="Replay" />
      </div>
      <p key={run} className="text-[20px] font-semibold leading-tight tracking-tight text-zinc-100">
        {BLUR_WORDS.map((w, i) => (
          <motion.span
            key={i}
            className="mr-[0.25em] inline-block"
            initial={{ opacity: 0, filter: "blur(10px)", y: 8 }}
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            {w}
          </motion.span>
        ))}
      </p>
      <div className="flex items-center gap-1.5">
        <RotateCcw className="h-3 w-3 text-zinc-600" />
        <Caption>blur 10px → 0 · stagger 80ms</Caption>
      </div>
    </div>
  );
}
