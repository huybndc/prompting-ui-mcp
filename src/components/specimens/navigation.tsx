"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Folder,
  Home,
  Inbox,
  Mail,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Terminal,
  Users,
} from "lucide-react";
import { Caption, SIGNAL, type SpecimenProps } from "./primitives";

/* Sliding Tab Pill */
export function SlidingTabs({ size }: SpecimenProps) {
  const tabs = ["Overview", "Activity", "Settings", "Billing"];
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div role="tablist" className="flex gap-1 self-center rounded-full border border-white/[0.07] bg-white/[0.03] p-1" onPointerLeave={() => setHover(null)}>
        {tabs.map((t, i) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={active === i}
            onPointerEnter={() => setHover(i)}
            onClick={() => {
              setDir(i > active ? 1 : -1);
              setActive(i);
            }}
            className={`relative rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${active === i ? "text-[#09090B]" : "text-zinc-400 hover:text-zinc-100"}`}
          >
            {hover === i && active !== i && (
              <motion.span layoutId={`tab-hover-${size}`} className="absolute inset-0 rounded-full bg-white/[0.07]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
            )}
            {active === i && <motion.span layoutId={`tab-pill-${size}`} className="absolute inset-0 rounded-full bg-zinc-100" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>
      <div className="relative flex-1 overflow-hidden rounded-[10px] border border-white/[0.06] bg-white/[0.02]">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={active}
            custom={dir}
            variants={{ in: (d: number) => ({ x: d * 40, opacity: 0 }), c: { x: 0, opacity: 1 }, out: (d: number) => ({ x: d * -40, opacity: 0 }) }}
            initial="in"
            animate="c"
            exit="out"
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
            className="absolute inset-0 flex flex-col gap-2 p-3"
          >
            <div className="text-[13px] font-semibold text-zinc-100">{tabs[active]}</div>
            {[0.9, 0.7, 0.8].map((w, i) => (
              <div key={i} className="h-2 rounded-full bg-white/[0.06]" style={{ width: `${(w - active * 0.08) * 100}%` }} />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* Accordion Smooth Height */
const FAQ = [
  { q: "Specimen là gì?", a: "Một hiệu ứng UI chạy thật ở 60fps để bạn cảm nhận trước khi học tên tiếng Anh của nó." },
  { q: "Có dùng được offline không?", a: "Có. Bộ so khớp từ khoá chạy cục bộ, Groq chỉ dùng để tinh chỉnh prompt." },
  { q: "Thêm vào prompt thế nào?", a: "Bấm nút “Prompt” trên thẻ — câu mô tả kỹ thuật sẽ được chèn vào lớp Spec." },
];

export function Accordion(_: SpecimenProps) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="flex h-full flex-col justify-center px-4">
      <div className="overflow-hidden rounded-[12px] border border-white/[0.08]">
        {FAQ.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q} className={i ? "border-t border-white/[0.06]" : ""}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[12.5px] font-medium text-zinc-100 hover:bg-white/[0.03]"
              >
                {f.q}
                <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ type: "spring", stiffness: 400, damping: 28 }} className="text-zinc-500">
                  <ChevronDown className="h-4 w-4" />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ height: { type: "spring", stiffness: 380, damping: 36 }, opacity: { duration: 0.18 } }}
                    className="overflow-hidden"
                  >
                    <p className="px-3.5 pb-3 text-[12px] leading-relaxed text-zinc-400">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* Breadcrumb Collapse */
const CRUMBS = ["Home", "Workspace", "Projects", "Prompting", "specimens", "controls.tsx"];

export function BreadcrumbCollapse(_: SpecimenProps) {
  const [expanded, setExpanded] = useState(false);
  const [current, setCurrent] = useState(CRUMBS.length - 1);
  const path = CRUMBS.slice(0, current + 1);
  const collapsible = path.length > 3 && !expanded;
  const shown: (string | null)[] = collapsible ? [path[0], null, ...path.slice(-2)] : path;
  return (
    <div className="flex h-full flex-col justify-center gap-4 px-5">
      <motion.nav layout aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[12.5px]">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((c, i) => {
            const isLast = i === shown.length - 1;
            return (
              <motion.span
                key={c ?? "ellipsis"}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: "spring", stiffness: 500, damping: 34 }}
                className="flex items-center gap-1"
              >
                {c === null ? (
                  <button type="button" onClick={() => setExpanded(true)} aria-label="Show full path" className="rounded-[6px] px-1.5 py-0.5 text-zinc-400 hover:bg-white/[0.08] hover:text-white">
                    …
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrent(CRUMBS.indexOf(c));
                      setExpanded(false);
                    }}
                    className={`rounded-[6px] px-1.5 py-0.5 ${isLast ? "font-semibold text-zinc-100" : "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"}`}
                    aria-current={isLast ? "page" : undefined}
                  >
                    {c}
                  </button>
                )}
                {!isLast && <ChevronRight className="h-3 w-3 text-zinc-600" />}
              </motion.span>
            );
          })}
        </AnimatePresence>
      </motion.nav>
      <div className="flex items-center gap-3">
        <Caption>{collapsible ? "click … to expand" : "click a crumb to navigate up"}</Caption>
        {current < CRUMBS.length - 1 && (
          <button type="button" onClick={() => { setCurrent(CRUMBS.length - 1); setExpanded(false); }} className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-400 hover:text-white">
            reset
          </button>
        )}
      </div>
    </div>
  );
}

/* Collapsible Sidebar */
const SIDE_ITEMS = [
  { icon: Home, label: "Home" },
  { icon: Inbox, label: "Inbox" },
  { icon: Calendar, label: "Calendar" },
  { icon: Users, label: "Team" },
  { icon: Settings, label: "Settings" },
];

export function CollapsibleSidebar({ size }: SpecimenProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [active, setActive] = useState(0);
  return (
    <div className="flex h-full">
      <motion.aside
        animate={{ width: collapsed ? 52 : 150 }}
        transition={{ type: "spring", stiffness: 400, damping: 36 }}
        className="flex shrink-0 flex-col gap-0.5 overflow-hidden border-r border-white/[0.07] bg-white/[0.02] p-2"
      >
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="mb-1 flex h-8 w-9 items-center justify-center rounded-[8px] text-zinc-400 hover:bg-white/[0.06] hover:text-white"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
        {SIDE_ITEMS.map((it, i) => (
          <button
            key={it.label}
            type="button"
            title={collapsed ? it.label : undefined}
            onClick={() => setActive(i)}
            className={`relative flex h-8 items-center gap-2.5 rounded-[8px] px-2.5 text-[12px] ${active === i ? "text-white" : "text-zinc-400 hover:text-zinc-100"}`}
          >
            {active === i && <motion.span layoutId={`side-active-${size}`} className="absolute inset-0 rounded-[8px] bg-white/[0.08]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <it.icon className="relative h-4 w-4 shrink-0" style={active === i ? { color: SIGNAL } : undefined} />
            <motion.span className="relative whitespace-nowrap" animate={{ opacity: collapsed ? 0 : 1, x: collapsed ? -6 : 0 }} transition={{ duration: 0.15 }}>
              {it.label}
            </motion.span>
          </button>
        ))}
      </motion.aside>
      <motion.main layout className="flex flex-1 flex-col gap-2 p-4">
        <div className="text-[13px] font-semibold text-zinc-100">{SIDE_ITEMS[active].label}</div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <motion.div layout key={i} className="h-10 rounded-[8px] bg-white/[0.04]" />
          ))}
        </div>
      </motion.main>
    </div>
  );
}

/* Morphing Mobile Menu */
export function MorphingMenu(_: SpecimenProps) {
  const [open, setOpen] = useState(false);
  const links = ["Product", "Specimens", "Pricing", "Docs", "Contact"];
  return (
    <div className="relative h-full overflow-hidden">
      <div className="relative z-20 flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
        <span className="text-[13px] font-semibold text-zinc-100">Prompting</span>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} className="flex h-8 w-8 flex-col items-center justify-center gap-[5px]">
          <motion.span className="block h-[2px] w-5 rounded-full bg-zinc-100" animate={open ? { rotate: 45, y: 7 } : { rotate: 0, y: 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
          <motion.span className="block h-[2px] w-5 rounded-full bg-zinc-100" animate={{ opacity: open ? 0 : 1, scaleX: open ? 0 : 1 }} transition={{ duration: 0.15 }} />
          <motion.span className="block h-[2px] w-5 rounded-full bg-zinc-100" animate={open ? { rotate: -45, y: -7 } : { rotate: 0, y: 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ type: "spring", stiffness: 300, damping: 34 }}
            className="absolute inset-x-0 bottom-0 top-[53px] z-10 bg-zinc-900 px-4 py-3"
          >
            <motion.ul initial="h" animate="s" exit="h" variants={{ s: { transition: { staggerChildren: 0.04, delayChildren: 0.08 } }, h: {} }} className="flex flex-col">
              {links.map((l) => (
                <motion.li key={l} variants={{ h: { opacity: 0, y: -8 }, s: { opacity: 1, y: 0 } }}>
                  <button type="button" onClick={() => setOpen(false)} className="w-full border-b border-white/[0.05] py-2 text-left text-[15px] font-semibold tracking-[-0.02em] text-zinc-100 hover:text-[#FF4A00]">
                    {l}
                  </button>
                </motion.li>
              ))}
            </motion.ul>
          </motion.nav>
        )}
      </AnimatePresence>
      <div className="flex flex-col gap-2 p-4">
        {[0.8, 0.6, 0.7].map((w, i) => (
          <div key={i} className="h-2 rounded-full bg-white/[0.06]" style={{ width: `${w * 100}%` }} />
        ))}
        <div className="mt-2">
          <Caption>tap ☰ — bars morph into ×</Caption>
        </div>
      </div>
    </div>
  );
}

/* Step Wizard Progress */
const STEPS = ["Account", "Profile", "Plan", "Done"];

export function StepWizard(_: SpecimenProps) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  function go(n: number) {
    setDir(n > step ? 1 : -1);
    setStep(n);
  }
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="relative flex items-center justify-between px-2">
        <div className="absolute left-5 right-5 top-[11px] h-[2px] bg-white/[0.08]">
          <motion.div className="h-full origin-left" style={{ background: SIGNAL }} animate={{ scaleX: step / (STEPS.length - 1) }} transition={{ type: "spring", stiffness: 200, damping: 30 }} />
        </div>
        {STEPS.map((s, i) => {
          const done = i < step;
          const cur = i === step;
          return (
            <button key={s} type="button" onClick={() => go(i)} className="relative z-10 flex flex-col items-center gap-1">
              <motion.span
                animate={{ backgroundColor: done || cur ? SIGNAL : "#27272A", scale: cur ? 1.12 : 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 26 }}
                className="flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10.5px] font-semibold text-white"
              >
                {done ? (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </motion.span>
                ) : (
                  i + 1
                )}
              </motion.span>
              <span className={`text-[10.5px] ${cur ? "text-zinc-100" : "text-zinc-500"}`}>{s}</span>
            </button>
          );
        })}
      </div>
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            variants={{ in: (d: number) => ({ x: d * 60, opacity: 0 }), c: { x: 0, opacity: 1 }, out: (d: number) => ({ x: d * -60, opacity: 0 }) }}
            initial="in"
            animate="c"
            exit="out"
            transition={{ type: "spring", stiffness: 400, damping: 36 }}
            className="absolute inset-0 flex flex-col justify-center gap-2 rounded-[10px] border border-white/[0.06] bg-white/[0.02] p-3"
          >
            <div className="text-[13px] font-semibold text-zinc-100">{step === 3 ? "All set 🎉" : `Step ${step + 1}: ${STEPS[step]}`}</div>
            <div className="h-2 w-3/4 rounded-full bg-white/[0.06]" />
            <div className="h-2 w-1/2 rounded-full bg-white/[0.06]" />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex justify-between">
        <button type="button" disabled={step === 0} onClick={() => go(step - 1)} className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] text-zinc-300 hover:text-white disabled:opacity-30">
          <ChevronLeft className="h-3.5 w-3.5" /> Back
        </button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => go(step === STEPS.length - 1 ? 0 : step + 1)}
          className="flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-[12px] font-semibold text-zinc-900"
        >
          {step === STEPS.length - 1 ? "Restart" : "Next"} <ChevronRight className="h-3.5 w-3.5" />
        </motion.button>
      </div>
    </div>
  );
}

/* Dock Magnification (macOS) */
const DOCK = [
  { icon: Compass, color: "#3B82F6" },
  { icon: Mail, color: "#0EA5E9" },
  { icon: Music, color: "#F43F5E" },
  { icon: Terminal, color: "#18181B" },
  { icon: FileText, color: "#F59E0B" },
  { icon: Folder, color: "#6366F1" },
  { icon: Settings, color: "#71717A" },
];

function DockIcon({ mouseX, icon: Icon, color }: { mouseX: MotionValue<number>; icon: typeof Compass; color: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const distance = useTransform(mouseX, (x) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return 999;
    return x - (r.left + r.width / 2);
  });
  const sizeT = useTransform(distance, [-110, 0, 110], [36, 64, 36]);
  const size = useSpring(sizeT, { mass: 0.1, stiffness: 200, damping: 14 });
  const [bounce, setBounce] = useState(0);
  return (
    <motion.button
      ref={ref}
      type="button"
      style={{ width: size, height: size, background: color }}
      onClick={() => setBounce((b) => b + 1)}
      className="relative flex aspect-square shrink-0 items-center justify-center rounded-[22%] text-white shadow-lg ring-1 ring-white/10"
    >
      <motion.span key={bounce} animate={bounce ? { y: [0, -18, 0, -8, 0] } : undefined} transition={{ duration: 0.7 }} className="flex h-full w-full items-center justify-center">
        <Icon className="h-1/2 w-1/2" />
      </motion.span>
    </motion.button>
  );
}

export function DockMagnify(_: SpecimenProps) {
  const mouseX = useMotionValue(Infinity);
  return (
    <div className="flex h-full flex-col items-center justify-end gap-3 pb-5">
      <Caption>hover along the dock · click to bounce</Caption>
      <div
        onPointerMove={(e) => mouseX.set(e.clientX)}
        onPointerLeave={() => mouseX.set(Infinity)}
        className="flex h-[52px] items-end gap-2 rounded-[16px] border border-white/10 bg-white/[0.06] px-2 pb-2 backdrop-blur"
      >
        {DOCK.map((d, i) => (
          <DockIcon key={i} mouseX={mouseX} icon={d.icon} color={d.color} />
        ))}
      </div>
    </div>
  );
}

/* Floating Navbar Hide/Show */
export function HideOnScrollNavbar(_: SpecimenProps) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  return (
    <div className="relative h-full overflow-hidden">
      <motion.div
        animate={{ y: hidden ? -60 : 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 36 }}
        className="absolute inset-x-3 top-3 z-10 flex items-center justify-between rounded-full border border-white/10 bg-zinc-900/80 px-4 py-2 backdrop-blur"
      >
        <span className="text-[12px] font-semibold text-zinc-100">Prompting</span>
        <div className="flex gap-3 text-[11px] text-zinc-400">
          <span>Forge</span>
          <span>Specimens</span>
          <span>Vocab</span>
        </div>
      </motion.div>
      <div
        className="h-full overflow-y-auto px-4 pb-4 pt-16"
        onScroll={(e) => {
          const y = e.currentTarget.scrollTop;
          const d = y - last.current;
          if (Math.abs(d) > 8) {
            setHidden(d > 0 && y > 40);
            last.current = y;
          }
        }}
      >
        <Caption>scroll down to hide · up to reveal</Caption>
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} className="mt-3 flex flex-col gap-1.5">
            <div className="h-2.5 rounded-full bg-white/[0.08]" style={{ width: `${55 + ((i * 17) % 40)}%` }} />
            <div className="h-2 rounded-full bg-white/[0.04]" style={{ width: `${70 + ((i * 11) % 25)}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* Scrollspy TOC */
const SECTIONS = ["Intro", "Install", "Usage", "API", "FAQ"];

export function ScrollspyToc({ size }: SpecimenProps) {
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(Number((vis[0].target as HTMLElement).dataset.idx));
      },
      { root, rootMargin: "0px 0px -65% 0px", threshold: 0 },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="flex h-full">
      <nav className="flex w-[90px] shrink-0 flex-col gap-0.5 border-r border-white/[0.06] p-3">
        {SECTIONS.map((s, i) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              const root = rootRef.current;
              const el = refs.current[i];
              if (root && el) root.scrollTo({ top: el.offsetTop - 8, behavior: "smooth" });
            }}
            className={`relative py-1 pl-3 text-left text-[11.5px] transition-colors ${active === i ? "text-zinc-100" : "text-zinc-500 hover:text-zinc-300"}`}
          >
            {active === i && <motion.span layoutId={`spy-${size}`} className="absolute left-0 top-1 bottom-1 w-[2px] rounded-full" style={{ background: SIGNAL }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            {s}
          </button>
        ))}
      </nav>
      <div ref={rootRef} className="relative flex-1 overflow-y-auto p-3">
        {SECTIONS.map((s, i) => (
          <section
            key={s}
            data-idx={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="mb-4"
          >
            <h4 className="text-[12.5px] font-semibold text-zinc-100">{s}</h4>
            {Array.from({ length: 4 }).map((_, j) => (
              <div key={j} className="mt-1.5 h-2 rounded-full bg-white/[0.05]" style={{ width: `${60 + ((i * 13 + j * 9) % 35)}%` }} />
            ))}
          </section>
        ))}
        <div className="h-24" />
      </div>
    </div>
  );
}

/* Pagination Pill */
export function PaginationPill({ size }: SpecimenProps) {
  const TOTAL = 12;
  const [page, setPage] = useState(1);
  const pages: (number | "…")[] = (() => {
    if (page <= 3) return [1, 2, 3, 4, "…", TOTAL];
    if (page >= TOTAL - 2) return [1, "…", TOTAL - 3, TOTAL - 2, TOTAL - 1, TOTAL];
    return [1, "…", page - 1, page, page + 1, "…", TOTAL];
  })();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-4">
      <motion.div key={page} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-mono text-[11px] text-zinc-400">
        showing {(page - 1) * 10 + 1}–{page * 10} of {TOTAL * 10}
      </motion.div>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <motion.button type="button" whileTap={{ scale: 0.9 }} disabled={page === 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous" className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 hover:bg-white/[0.06] disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" />
        </motion.button>
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`e${i}`} className="w-6 text-center text-[12px] text-zinc-600">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              aria-current={page === p ? "page" : undefined}
              className={`relative h-8 min-w-8 rounded-full px-2 font-mono text-[12px] tabular-nums transition-colors ${page === p ? "text-white" : "text-zinc-400 hover:text-zinc-100"}`}
            >
              {page === p && <motion.span layoutId={`page-pill-${size}`} className="absolute inset-0 rounded-full" style={{ background: SIGNAL }} transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
              <span className="relative">{p}</span>
            </button>
          ),
        )}
        <motion.button type="button" whileTap={{ scale: 0.9 }} disabled={page === TOTAL} onClick={() => setPage((p) => p + 1)} aria-label="Next" className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 hover:bg-white/[0.06] disabled:opacity-30">
          <ChevronRight className="h-4 w-4" />
        </motion.button>
      </nav>
    </div>
  );
}
