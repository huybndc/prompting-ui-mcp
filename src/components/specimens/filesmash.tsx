"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, FolderOpen, Search, Sparkles, SplitSquareHorizontal } from "lucide-react";
import type { SpecimenProps } from "./primitives";

/** 1. Intro Curtain Reveal — opaque veil holds brand mark then slides upward. */
export function IntroCurtain({ size }: SpecimenProps) {
  const [run, setRun] = useState(1);
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center p-4">
      <div className="text-center">
        <div className="text-sm font-semibold text-zinc-100">Nội dung chính đã sẵn sàng</div>
        <p className="mt-1 text-xs text-zinc-400">Không giật bố cục khi nạp dữ liệu đầu trang</p>
        <button
          type="button"
          onClick={() => setRun((n) => n + 1)}
          className="mt-3 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500 active:scale-95"
        >
          Chạy lại màn che
        </button>
      </div>
      <motion.div
        key={run}
        initial={{ opacity: 1, y: 0 }}
        animate={{ opacity: [1, 1, 0], y: ["0%", "0%", "-100%"] }}
        transition={{ duration: 1.25, times: [0, 0.45, 1], ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-950"
      >
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-base font-extrabold text-white">
          P
        </div>
        <span className="text-xs font-medium text-zinc-300">
          {size === "full" ? "Giữ logo 0.45s rồi trượt màn che lên" : "Đang mở…"}
        </span>
      </motion.div>
    </div>
  );
}

/** 2. CSS Scroll-Driven Story — side step rail + kinetic headline swap. */
const STORY_STEPS = [
  { key: "STABILITY", word: "stability", desc: "Ổn định từng thao tác hàng ngày." },
  { key: "SAFETY", word: "safety", desc: "Dữ liệu nằm gọn trên máy, không gửi đi đâu." },
  { key: "SPEED", word: "speed", desc: "Phản hồi tức thì ở tốc độ 60fps." },
] as const;

export function ScrollStoryTimeline({ size }: SpecimenProps) {
  const [step, setStep] = useState(0);
  const cur = STORY_STEPS[step];
  return (
    <div className="flex h-full w-full items-center gap-5 px-5">
      <div className="flex flex-col gap-2.5">
        {STORY_STEPS.map((s, idx) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setStep(idx)}
            className={`flex items-center gap-2 font-mono text-[11px] font-semibold transition ${
              idx === step ? "text-zinc-100" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full transition-transform ${
                idx === step ? "scale-125 bg-blue-500" : "bg-zinc-700"
              }`}
            />
            {s.key}
          </button>
        ))}
      </div>
      <motion.div
        key={cur.key}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="flex-1"
      >
        <div className={`${size === "full" ? "text-2xl" : "text-xl"} font-extrabold tracking-tight text-white`}>
          Built for <span className="text-blue-400">{cur.word}</span>
        </div>
        <p className="mt-1 text-xs text-zinc-400">{cur.desc}</p>
      </motion.div>
    </div>
  );
}

/** 3. Hero Bloom & Retract — floating icons bloom outward and retract into frame on scroll. */
const BLOOM_CHIPS = [
  { label: "A", x: -94, y: -44, bg: "bg-blue-600" },
  { label: "B", x: 96, y: -42, bg: "bg-violet-600" },
  { label: "C", x: -84, y: 44, bg: "bg-emerald-700" },
  { label: "D", x: 86, y: 42, bg: "bg-amber-700" },
] as const;

export function BloomRetractIcons({ size }: SpecimenProps) {
  const [scrollPct, setScrollPct] = useState(0);
  const t = 1 - scrollPct / 100;
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center p-4">
      <div className="relative grid h-36 w-full place-items-center">
        {BLOOM_CHIPS.map((c) => (
          <div
            key={c.label}
            style={{
              transform: `translate(${c.x * t}px, ${c.y * t}px) scale(${0.35 + 0.65 * t})`,
              opacity: 0.15 + 0.85 * t,
            }}
            className={`absolute grid h-9 w-9 place-items-center rounded-xl text-xs font-bold text-white shadow-lg transition-transform duration-150 ${c.bg}`}
          >
            {c.label}
          </div>
        ))}
        <div className="relative z-10 grid h-14 w-24 place-items-center rounded-xl border border-zinc-700 bg-zinc-900 text-xs font-semibold text-zinc-200 shadow-xl">
          App Frame
        </div>
      </div>
      <label className="mt-1 flex items-center gap-2 text-[11px] font-medium text-zinc-400">
        <span>{size === "full" ? "Mô phỏng cuộn trang" : "Cuộn"}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={scrollPct}
          onChange={(e) => setScrollPct(Number(e.target.value))}
          className="w-28 accent-blue-500"
        />
      </label>
    </div>
  );
}

/** 4. Success Jump Wobble — damped playful micro-bounce on completion. */
export function SuccessJumpWobble({ size }: SpecimenProps) {
  const [copied, setCopied] = useState(false);
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setCopied((v) => !v)}
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            copied
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500"
          }`}
        >
          <motion.span
            key={copied ? "ok" : "idle"}
            animate={copied ? { y: [0, -4, 1, -1, 0], rotate: [0, -10, 6, -3, 0], scale: [1, 1.14, 0.96, 1.03, 1] } : {}}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </motion.span>
          {copied ? "Đã chép" : "Sao chép mã"}
        </button>

        <button
          type="button"
          onClick={() => setChecked((v) => !v)}
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            checked
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500"
          }`}
        >
          <motion.span
            key={checked ? "done" : "todo"}
            animate={checked ? { y: [0, -4, 1, -1, 0], rotate: [0, -10, 6, -3, 0], scale: [1, 1.14, 0.96, 1.03, 1] } : {}}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className={`grid h-4 w-4 place-items-center rounded border text-[10px] ${
              checked ? "border-emerald-400 bg-emerald-500 text-zinc-950" : "border-zinc-500"
            }`}
          >
            {checked ? "✓" : ""}
          </motion.span>
          Hộ chiếu
        </button>
      </div>
      {size === "full" && (
        <span className="font-mono text-[11px] text-zinc-500">translateY(-4px) rotate(-10deg) scale(1.14)</span>
      )}
    </div>
  );
}

/** 5. Diagonal Specular Sheen — skewed light band sweeps diagonally across a card. */
export function DiagonalSheenCard({ size }: SpecimenProps) {
  const [run, setRun] = useState(1);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4">
      <button
        type="button"
        onClick={() => setRun((n) => n + 1)}
        className="relative flex items-center gap-3 overflow-hidden rounded-2xl border border-zinc-700 bg-gradient-to-br from-zinc-800 to-zinc-950 px-5 py-3.5 text-left shadow-xl"
      >
        <motion.div
          key={run}
          initial={{ x: "-140%" }}
          animate={{ x: "260%" }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute -top-4 bottom-0 left-0 w-16 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />
        <motion.span
          key={`star-${run}`}
          animate={{ scale: [1, 1.2, 1], rotate: [0, 14, 0] }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="grid h-8 w-8 place-items-center rounded-lg bg-blue-500/20 text-blue-300"
        >
          <Sparkles className="h-4 w-4" />
        </motion.span>
        <div>
          <div className="text-xs font-bold text-white">Chuyến bay sắp khởi hành</div>
          <div className="text-[11px] text-zinc-400">
            {size === "full" ? "Bấm thẻ để quét lại vệt sáng chéo" : "Bấm để quét sáng"}
          </div>
        </div>
      </button>
    </div>
  );
}

/** 6. Ambient Underglow Frame — rounded showcase frame with diffused bottom rim light. */
export function AmbientUnderglowFrame({ size }: SpecimenProps) {
  return (
    <div className="flex h-full w-full items-center justify-center p-5">
      <div className="relative w-full max-w-[290px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-2 left-[12%] right-[12%] h-2.5 rounded-full bg-gradient-to-r from-blue-600 via-sky-400 to-blue-600 opacity-80 blur-[6px]"
        />
        <div className="relative z-10 flex h-28 flex-col justify-between rounded-2xl border border-zinc-700/80 bg-zinc-900/95 p-4">
          <div className="flex gap-1.5">
            <span className="h-2 w-2 rounded-full bg-zinc-600" />
            <span className="h-2 w-2 rounded-full bg-zinc-600" />
            <span className="h-2 w-2 rounded-full bg-zinc-600" />
          </div>
          <div>
            <div className="text-xs font-bold text-zinc-100">Live App Showcase</div>
            <div className="mt-0.5 text-[11px] text-zinc-400">
              {size === "full" ? "Vệt sáng khuếch tán nhẹ ngay dưới đáy khung bo tròn" : "Quầng sáng đáy khung"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 7. Edge-Fade Snap Carousel — horizontal scroll-snap strip with masked edges + morphing pill dots. */
const CAROUSEL_CARDS = [
  { title: "HAN → ICN", sub: "08:40 · Cổng 14" },
  { title: "Myeongdong", sub: "Nhận phòng 15:00" },
  { title: "ICN → HAN", sub: "21:15 · Cổng 108" },
] as const;

export function EdgeFadeCarousel({ size }: SpecimenProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const jumpTo = (idx: number) => {
    setActive(idx);
    const child = trackRef.current?.children[idx] as HTMLElement | undefined;
    child?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-2">
      <div
        ref={trackRef}
        onScroll={() => {
          const el = trackRef.current;
          if (!el) return;
          const center = el.scrollLeft + el.clientWidth / 2;
          let best = 0;
          let bestDist = Infinity;
          Array.from(el.children).forEach((c, i) => {
            const node = c as HTMLElement;
            const d = Math.abs(node.offsetLeft + node.offsetWidth / 2 - center);
            if (d < bestDist) {
              bestDist = d;
              best = i;
            }
          });
          setActive(best);
        }}
        style={{
          WebkitMaskImage: "linear-gradient(90deg, transparent 0%, #000 12%, #000 88%, transparent 100%)",
          maskImage: "linear-gradient(90deg, transparent 0%, #000 12%, #000 88%, transparent 100%)",
        }}
        className="flex w-full snap-x snap-mandatory gap-2.5 overflow-x-auto px-8 py-1 [scrollbar-width:none]"
      >
        {CAROUSEL_CARDS.map((card) => (
          <div
            key={card.title}
            className={`${size === "full" ? "w-44" : "w-36"} shrink-0 snap-center rounded-xl border border-zinc-700/80 bg-zinc-900 px-3.5 py-3`}
          >
            <div className="text-xs font-bold text-zinc-100">{card.title}</div>
            <div className="mt-0.5 text-[11px] text-zinc-400">{card.sub}</div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2.5">
        {CAROUSEL_CARDS.map((card, i) => (
          <button
            key={card.title}
            type="button"
            aria-label={card.title}
            onClick={() => jumpTo(i)}
            className={`h-1.5 w-2 rounded-full transition-transform duration-300 ${
              active === i ? "scale-x-[2.4] bg-blue-500" : "bg-zinc-600"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/** 8. Glow Rail Feature Tabs — vertical switcher where active icon badge illuminates. */
const RAIL_TABS = [
  { icon: FolderOpen, label: "Mở thư mục", title: "Mở thẳng trong thư mục", desc: "Icon đang chọn tỏa vòng sáng tròn rõ điểm neo." },
  { icon: SplitSquareHorizontal, label: "Chia đôi màn", title: "Chia đôi hai cột song song", desc: "Kéo thả tệp giữa hai khung không cần mở thêm cửa sổ." },
  { icon: Search, label: "Tìm tức thì", title: "Tìm trước khi gõ xong", desc: "Kết quả hiện ngay từng ký tự nhờ chỉ mục cục bộ." },
] as const;

export function GlowRailTabs({ size }: SpecimenProps) {
  const [active, setActive] = useState(0);
  const cur = RAIL_TABS[active];
  return (
    <div className="grid h-full w-full grid-cols-[132px_1fr] items-center gap-3 px-4 py-3">
      <div className="flex flex-col gap-1.5">
        {RAIL_TABS.map((t, idx) => {
          const Icon = t.icon;
          const isOn = idx === active;
          return (
            <button
              key={t.label}
              type="button"
              onClick={() => setActive(idx)}
              className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold transition ${
                isOn ? "text-white" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition ${
                  isOn ? "bg-blue-600 text-white ring-4 ring-blue-500/25" : "bg-zinc-800 text-zinc-400"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>
      <motion.div
        key={cur.label}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="rounded-xl border border-zinc-800 bg-zinc-900/90 p-3.5"
      >
        <div className="text-xs font-bold text-zinc-100">{cur.title}</div>
        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
          {size === "full" ? cur.desc : cur.desc}
        </p>
      </motion.div>
    </div>
  );
}
