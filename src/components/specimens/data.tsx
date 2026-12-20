"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, Reorder, motion, useDragControls, useReducedMotion } from "framer-motion";
import { ChevronRight, CircleDashed, File, Folder, GripVertical, Minus, Plus, Trash2 } from "lucide-react";
import { ABSwitch, Caption, ReplayButton, SIGNAL, type SpecimenProps } from "./primitives";
import { summarizeLane, waitingLabel, type BoardGroup, type CardStatus } from "@/lib/grouped-board";
import { mindMapLayout, type MindMapBranch, type MindMapMode } from "@/lib/mind-map-layout";

/* Swipe-to-Delete */
const MAILS = [
  { id: 1, from: "Linear", subject: "3 issues assigned to you" },
  { id: 2, from: "Vercel", subject: "Deployment ready · prompting" },
  { id: 3, from: "GitHub", subject: "Review requested on #104" },
  { id: 4, from: "Figma", subject: "New comment on Specimens" },
];

export function SwipeToDelete(_: SpecimenProps) {
  const [items, setItems] = useState(MAILS);
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="flex items-center justify-between px-1">
        <Caption>swipe a row left ←</Caption>
        {items.length < MAILS.length && <ReplayButton onClick={() => setItems(MAILS)} label="Reset" />}
      </div>
      <ul className="flex flex-col gap-1.5">
        <AnimatePresence initial={false}>
          {items.map((m) => (
            <motion.li
              key={m.id}
              layout
              exit={{ opacity: 0, height: 0, marginTop: -6, transition: { duration: 0.22 } }}
              className="relative overflow-hidden rounded-[10px]"
            >
              <div className="absolute inset-0 flex items-center justify-end bg-red-500/90 pr-4 text-white">
                <Trash2 className="h-4 w-4" />
              </div>
              <motion.div
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={{ left: 0.9, right: 0.05 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -110 || info.velocity.x < -600) setItems((arr) => arr.filter((x) => x.id !== m.id));
                }}
                whileDrag={{ cursor: "grabbing" }}
                className="relative flex cursor-grab touch-pan-y flex-col border border-white/[0.07] bg-zinc-900 px-3 py-1.5"
                style={{ borderRadius: 10 }}
              >
                <span className="text-[12px] font-semibold text-zinc-100">{m.from}</span>
                <span className="truncate text-[11px] text-zinc-400">{m.subject}</span>
              </motion.div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {items.length === 0 && <div className="mt-6 text-center text-[12px] text-zinc-500">Inbox zero ✨</div>}
    </div>
  );
}

/* Drag-to-Reorder List */
const TASKS = ["🎨 Design tokens", "⚙️ Spring config", "🧪 Write tests", "🚀 Ship it"];

function ReorderRow({ item }: { item: string }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.03, boxShadow: "0 10px 30px rgba(0,0,0,0.5)", zIndex: 10 }}
      transition={{ type: "spring", stiffness: 500, damping: 36 }}
      className="relative flex items-center gap-2 rounded-[10px] border border-white/[0.08] bg-zinc-900 px-2 py-2 text-[12.5px] text-zinc-200"
    >
      <span onPointerDown={(e) => controls.start(e)} className="cursor-grab touch-none rounded p-0.5 text-zinc-500 hover:text-zinc-200 active:cursor-grabbing" aria-label="Drag handle">
        <GripVertical className="h-4 w-4" />
      </span>
      {item}
    </Reorder.Item>
  );
}

export function ReorderList(_: SpecimenProps) {
  const [items, setItems] = useState(TASKS);
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <Caption>drag the ⋮⋮ handle to reorder</Caption>
      <Reorder.Group axis="y" values={items} onReorder={setItems} className="flex flex-col gap-1.5">
        {items.map((it) => (
          <ReorderRow key={it} item={it} />
        ))}
      </Reorder.Group>
    </div>
  );
}

/* Number Counter Roll */
function Digit({ d }: { d: number }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden">
      <motion.span className="absolute left-0 top-0 flex flex-col" animate={{ y: `${-d}em` }} transition={{ type: "spring", stiffness: 180, damping: 22 }}>
        {Array.from({ length: 10 }).map((_, i) => (
          <span key={i} className="block h-[1em] leading-[1em]">
            {i}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function NumberRoll(_: SpecimenProps) {
  const [value, setValue] = useState(12480);
  const str = value.toLocaleString("en-US");
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
      <Caption>monthly active users</Caption>
      <div className="flex font-mono text-[40px] font-semibold tabular-nums leading-none tracking-[-0.03em] text-zinc-100" aria-live="polite" aria-label={str}>
        {str.split("").map((c, i) => (c === "," ? <span key={`c${i}`} className="w-[0.3em] text-zinc-500">,</span> : <Digit key={str.length - i} d={Number(c)} />))}
      </div>
      <div className="flex gap-2">
        <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => setValue((v) => Math.max(0, v - Math.floor(Math.random() * 900 + 100)))} className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-300 hover:bg-white/[0.06]" aria-label="Decrease">
          <Minus className="h-4 w-4" />
        </motion.button>
        <motion.button type="button" whileTap={{ scale: 0.95 }} onClick={() => setValue(Math.floor(Math.random() * 99000 + 1000))} className="rounded-full border border-white/10 px-3 text-[11.5px] text-zinc-300 hover:bg-white/[0.06]">
          Randomize
        </motion.button>
        <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => setValue((v) => v + Math.floor(Math.random() * 900 + 100))} className="flex h-8 w-8 items-center justify-center rounded-full text-white" style={{ background: SIGNAL }} aria-label="Increase">
          <Plus className="h-4 w-4" />
        </motion.button>
      </div>
    </div>
  );
}

/* Infinite Marquee */
const LOGOS = ["Vercel", "Linear", "Raycast", "Figma", "Stripe", "Notion", "Arc", "Supabase"];

export function InfiniteMarquee(_: SpecimenProps) {
  const [hover, setHover] = useState(false);
  const [reverse, setReverse] = useState(false);
  const row = (dir: 1 | -1, speed: number) => (
    <div className="relative flex overflow-hidden" style={{ maskImage: "linear-gradient(90deg, transparent, #000 15%, #000 85%, transparent)", WebkitMaskImage: "linear-gradient(90deg, transparent, #000 15%, #000 85%, transparent)" }}>
      <motion.div
        className="flex shrink-0 gap-3 pr-3"
        animate={{ x: dir > 0 ? ["0%", "-50%"] : ["-50%", "0%"] }}
        transition={{ duration: hover ? speed * 3 : speed, repeat: Infinity, ease: "linear" }}
      >
        {[...LOGOS, ...LOGOS].map((l, i) => (
          <span key={i} className="whitespace-nowrap rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[12.5px] font-semibold tracking-[-0.01em] text-zinc-300">
            {l}
          </span>
        ))}
      </motion.div>
    </div>
  );
  return (
    <div className="flex h-full flex-col justify-center gap-3 py-4" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      {row(reverse ? -1 : 1, 18)}
      {row(reverse ? 1 : -1, 22)}
      <div className="flex items-center justify-between px-4">
        <Caption>{hover ? "slowed on hover" : "x: 0 → −50% · linear loop"}</Caption>
        <ReplayButton onClick={() => setReverse((r) => !r)} label="Reverse" />
      </div>
    </div>
  );
}

/* Live Status Pulse Dot */
const STATUS = {
  online: { color: "#10B981", label: "Online" },
  away: { color: "#F59E0B", label: "Away" },
  busy: { color: "#EF4444", label: "Do not disturb" },
  offline: { color: "#71717A", label: "Offline" },
} as const;
type StatusKey = keyof typeof STATUS;

export function StatusPulse(_: SpecimenProps) {
  const [status, setStatus] = useState<StatusKey>("online");
  const s = STATUS[status];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-4">
      <div className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] py-2 pl-2 pr-4">
        <div className="relative">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-zinc-600 to-zinc-800 text-[12px] font-semibold text-white">LN</div>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#09090B]">
            {status !== "offline" && (
              <motion.span
                key={status}
                className="absolute h-2.5 w-2.5 rounded-full"
                style={{ background: s.color }}
                animate={{ scale: [1, 2.4], opacity: [0.6, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
              />
            )}
            <motion.span className="relative h-2.5 w-2.5 rounded-full" animate={{ backgroundColor: s.color }} />
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-[12.5px] font-semibold text-zinc-100">Lan Nguyễn</span>
          <AnimatePresence mode="wait">
            <motion.span key={status} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} className="text-[11px]" style={{ color: s.color }}>
              {s.label}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
      <div className="flex gap-1.5">
        {(Object.keys(STATUS) as StatusKey[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setStatus(k)}
            className={`flex items-center gap-1.5 rounded-full border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] ${status === k ? "border-white/30 text-zinc-100" : "border-white/[0.08] text-zinc-500 hover:text-zinc-300"}`}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS[k].color }} />
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}

/* Avatar Stack Overlap */
const PEOPLE = [
  { i: "AN", c: "#F97316" },
  { i: "BT", c: "#3B82F6" },
  { i: "CH", c: "#10B981" },
  { i: "DL", c: "#A855F7" },
  { i: "EM", c: "#F43F5E" },
  { i: "PH", c: "#EAB308" },
  { i: "QV", c: "#06B6D4" },
];

export function AvatarStack(_: SpecimenProps) {
  const [hover, setHover] = useState(false);
  const [count, setCount] = useState(5);
  const MAX = 4;
  const shown = PEOPLE.slice(0, Math.min(count, MAX));
  const extra = count - shown.length;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-4">
      <div className="flex items-center" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
        <AnimatePresence initial={false}>
          {shown.map((p, i) => (
            <motion.div
              key={p.i}
              layout
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, marginLeft: i === 0 ? 0 : hover ? 6 : -12 }}
              exit={{ scale: 0, opacity: 0 }}
              whileHover={{ y: -4, zIndex: 10 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-semibold text-white ring-[3px] ring-[#09090B]"
              style={{ background: p.c, zIndex: shown.length - i }}
              title={p.i}
            >
              {p.i}
            </motion.div>
          ))}
          {extra > 0 && (
            <motion.div
              key="extra"
              layout
              initial={{ scale: 0 }}
              animate={{ scale: 1, marginLeft: hover ? 6 : -12 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-zinc-700 font-mono text-[11px] font-semibold text-zinc-100 ring-[3px] ring-[#09090B]"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={extra} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }}>
                  +{extra}
                </motion.span>
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setCount((c) => Math.max(1, c - 1))} className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-zinc-300 hover:bg-white/[0.06]" aria-label="Remove person">
          <Minus className="h-3.5 w-3.5" />
        </button>
        <Caption>{count} people · hover to fan out</Caption>
        <button type="button" onClick={() => setCount((c) => Math.min(PEOPLE.length, c + 1))} className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-zinc-300 hover:bg-white/[0.06]" aria-label="Add person">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/* Tree View Expand */
interface TreeNode {
  name: string;
  children?: TreeNode[];
}
const TREE: TreeNode[] = [
  {
    name: "src",
    children: [
      { name: "components", children: [{ name: "controls.tsx" }, { name: "inputs.tsx" }, { name: "data.tsx" }] },
      { name: "data", children: [{ name: "specimens.ts" }] },
      { name: "page.tsx" },
    ],
  },
  { name: "package.json" },
];

function TreeItem({ node, depth, openSet, toggle, path }: { node: TreeNode; depth: number; openSet: Set<string>; toggle: (p: string) => void; path: string }) {
  const isDir = !!node.children;
  const open = openSet.has(path);
  return (
    <li role="treeitem" aria-expanded={isDir ? open : undefined}>
      <button
        type="button"
        onClick={() => isDir && toggle(path)}
        className="flex w-full items-center gap-1.5 rounded-[6px] py-[3px] pr-2 text-left text-[12px] text-zinc-300 hover:bg-white/[0.05]"
        style={{ paddingLeft: 6 + depth * 14 }}
      >
        {isDir ? (
          <motion.span animate={{ rotate: open ? 90 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} className="text-zinc-500">
            <ChevronRight className="h-3 w-3" />
          </motion.span>
        ) : (
          <span className="w-3" />
        )}
        {isDir ? <Folder className="h-3.5 w-3.5" style={{ color: open ? SIGNAL : "#A1A1AA" }} /> : <File className="h-3.5 w-3.5 text-zinc-500" />}
        <span className="font-mono">{node.name}</span>
      </button>
      <AnimatePresence initial={false}>
        {isDir && open && (
          <motion.ul
            role="group"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ height: { type: "spring", stiffness: 400, damping: 38 }, opacity: { duration: 0.15 } }}
            className="relative overflow-hidden"
          >
            <span aria-hidden className="absolute bottom-1 top-0 w-px bg-white/[0.08]" style={{ left: 12 + depth * 14 }} />
            {node.children!.map((c) => (
              <TreeItem key={c.name} node={c} depth={depth + 1} openSet={openSet} toggle={toggle} path={`${path}/${c.name}`} />
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

export function TreeView(_: SpecimenProps) {
  const [openSet, setOpenSet] = useState<Set<string>>(() => new Set(["src"]));
  const toggle = (p: string) =>
    setOpenSet((s) => {
      const n = new Set(s);
      if (n.has(p)) n.delete(p);
      else n.add(p);
      return n;
    });
  return (
    <div className="h-full overflow-y-auto p-3">
      <ul role="tree" aria-label="Files">
        {TREE.map((n) => (
          <TreeItem key={n.name} node={n} depth={0} openSet={openSet} toggle={toggle} path={n.name} />
        ))}
      </ul>
    </div>
  );
}

/* Inline Diff Highlight */
const DIFF: { t: string; k: "same" | "del" | "add" }[][] = [
  [{ t: "transition={{ ", k: "same" }, { t: "duration: 0.3", k: "del" }, { t: "type: \"spring\", stiffness: 400", k: "add" }, { t: " }}", k: "same" }],
  [{ t: "className=\"", k: "same" }, { t: "overflow-hidden", k: "del" }, { t: "overflow-y-auto min-h-0", k: "add" }, { t: "\"", k: "same" }],
  [{ t: "<Spinner />", k: "del" }, { t: "<Skeleton rows={3} />", k: "add" }],
];

export function InlineDiff(_: SpecimenProps) {
  const [showDiff, setShowDiff] = useState(true);
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <Caption>specimen.tsx · {showDiff ? "+3 −3" : "result"}</Caption>
        <button type="button" onClick={() => setShowDiff((d) => !d)} className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-300 hover:border-white/25">
          {showDiff ? "Show result" : "Show diff"}
        </button>
      </div>
      <div className="flex flex-col gap-1.5 rounded-[10px] border border-white/[0.07] bg-white/[0.02] p-3 font-mono text-[11px] leading-relaxed">
        {DIFF.map((line, li) => (
          <div key={li} className="flex flex-wrap">
            <AnimatePresence initial={false} mode="popLayout">
              {line
                .filter((seg) => showDiff || seg.k !== "del")
                .map((seg) => (
                  <motion.span
                    key={`${li}-${seg.k}-${seg.t}`}
                    layout
                    initial={seg.k === "same" ? false : { opacity: 0, backgroundColor: "rgba(0,0,0,0)" }}
                    animate={{
                      opacity: 1,
                      backgroundColor: !showDiff || seg.k === "same" ? "rgba(0,0,0,0)" : seg.k === "del" ? "rgba(239,68,68,0.18)" : "rgba(16,185,129,0.18)",
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: seg.k === "add" ? 0.12 + li * 0.08 : li * 0.08 }}
                    className={`rounded-[3px] px-0.5 ${showDiff && seg.k === "del" ? "text-red-300 line-through decoration-red-400/70" : showDiff && seg.k === "add" ? "text-emerald-300" : "text-zinc-300"}`}
                  >
                    {seg.t}
                  </motion.span>
                ))}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Mind Map Layout */
const MIND_MAP: { root: string; branches: MindMapBranch[] } = {
  root: "Launch v2",
  branches: [
    { id: "design", label: "Design", leaves: ["Brief", "Draft"] },
    { id: "build", label: "Build", leaves: ["API", "UI", "Auth"] },
    { id: "test", label: "Test", hot: true, leaves: ["E2E", "QA"] },
    { id: "ship", label: "Ship", leaves: ["Docs", "Live"] },
  ],
};

export function MindMap(_: SpecimenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [mode, setMode] = useState<MindMapMode>("radial");
  const [open, setOpen] = useState<Set<string>>(() => new Set(MIND_MAP.branches.map((b) => b.id)));
  const reduce = useReducedMotion();
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 320, damping: 32 };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const L = size ? mindMapLayout(mode, size.w, size.h, MIND_MAP.branches, open) : null;

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden">
      <div className="absolute inset-x-3 top-2.5 z-20 flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-zinc-500">click a branch</span>
        <ABSwitch
          textClass="text-[11px]"
          value={mode}
          onChange={setMode}
          layoutId="mind-map-mode"
          options={[
            { value: "radial", label: "Radial" },
            { value: "ltr", label: "Left → right" },
          ]}
        />
      </div>
      {L && size && (
        <>
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden>
            {L.edges.map((e) => (
              <motion.path
                key={e.id}
                initial={false}
                animate={{ d: e.d, opacity: e.hidden ? 0 : 1 }}
                transition={spring}
                fill="none"
                stroke={e.hot ? SIGNAL : "rgba(255,255,255,0.16)"}
                strokeWidth={e.hot ? 1.5 : 1.25}
              />
            ))}
          </svg>
          {MIND_MAP.branches.map((b) => {
            const box = L.boxes[b.id];
            return (
              <motion.div
                key={`box-${b.id}`}
                initial={false}
                animate={{ x: box.x, y: box.y, width: box.w, height: box.h }}
                transition={spring}
                className={`absolute left-0 top-0 rounded-[10px] border ${b.hot ? "border-[#FF4A00]/55 bg-[#FF4A00]/[0.06]" : "border-white/[0.08] bg-white/[0.025]"}`}
              />
            );
          })}
          <motion.div
            initial={false}
            animate={{ x: L.root.x, y: L.root.y }}
            transition={spring}
            style={{ width: L.root.w, height: L.root.h }}
            className="absolute left-0 top-0 flex items-center justify-center rounded-full bg-zinc-100 text-[12px] font-bold text-[#09090B]"
          >
            {MIND_MAP.root}
          </motion.div>
          {MIND_MAP.branches.map((b) => {
            const br = L.branches[b.id];
            const isOpen = open.has(b.id);
            return (
              <motion.button
                key={`br-${b.id}`}
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(b.id)}
                initial={false}
                animate={{ x: br.x, y: br.y }}
                transition={spring}
                style={{ width: br.w, height: br.h }}
                className="absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap rounded-[8px] px-2 text-[12px] font-semibold text-zinc-100 hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF4A00]"
              >
                <ChevronRight className={`h-3 w-3 shrink-0 text-zinc-500 transition-transform ${isOpen ? "rotate-90" : ""}`} />
                {b.label}
                <span className="font-mono text-[11px] text-zinc-500">{b.leaves.length}</span>
                {b.hot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: SIGNAL }} />}
              </motion.button>
            );
          })}
          {MIND_MAP.branches.flatMap((b) =>
            b.leaves.map((leaf, j) => {
              const p = L.leaves[`${b.id}:${j}`];
              return (
                <motion.div
                  key={`${b.id}:${j}`}
                  initial={false}
                  animate={{ x: p.x, y: p.y, width: p.w, opacity: p.hidden ? 0 : 1 }}
                  transition={spring}
                  style={{ height: p.h, pointerEvents: p.hidden ? "none" : undefined }}
                  aria-hidden={p.hidden}
                  className="absolute left-0 top-0 flex items-center gap-1.5 overflow-hidden whitespace-nowrap pl-1 text-[11px] text-zinc-400"
                >
                  {mode === "ltr" && <span className={`h-1 w-1 shrink-0 rounded-full ${b.hot ? "bg-[#FF4A00]" : "bg-zinc-500"}`} />}
                  <span className="truncate">{leaf}</span>
                </motion.div>
              );
            }),
          )}
        </>
      )}
    </div>
  );
}

/* Grouped Board (swimlanes) */
const BOARD: BoardGroup[] = [
  {
    id: "whale",
    title: "Chốt việc dở Planner",
    columns: [
      {
        id: "w1",
        title: "Triển khai",
        cards: [
          { id: "a", title: "Triển khai 4 góp ý", status: "running" },
          { id: "b", title: "Thử khả thi lịch", status: "done" },
        ],
      },
      { id: "w2", title: "Báo cáo", cards: [{ id: "c", title: "Báo cáo kiểm thử", status: "running" }, { id: "d", title: "Đổi tên phiên cũ", status: "plan", unopened: true }] },
      { id: "w3", title: "App Kit", cards: [{ id: "e", title: "Build-2, build-3", status: "waiting" }] },
      {
        id: "w4",
        title: "Dọn mockup",
        cards: [
          { id: "f", title: "Lọc 6 mockup cũ", status: "plan", unopened: true },
          { id: "g", title: "Lọc mockup", status: "plan", unopened: true },
        ],
      },
    ],
  },
];

const LOOSE: BoardGroup = {
  id: "loose",
  title: "Việc lẻ",
  columns: [{ id: "l1", title: "", cards: [{ id: "h", title: "Sửa dịch dự phòng", status: "running" }, { id: "i", title: "Mockup 4 góp ý", status: "done" }] }],
};

const STATUS_VI: Record<CardStatus, { label: string; dot: string }> = {
  running: { label: "Đang chạy", dot: "bg-sky-400" },
  done: { label: "Đã xong", dot: "bg-emerald-400" },
  waiting: { label: "Chờ bạn", dot: "bg-amber-400" },
  plan: { label: "Kế hoạch", dot: "bg-zinc-500" },
};

function BoardCardView({ title, status, unopened }: { title: string; status: CardStatus; unopened?: boolean }) {
  const st = STATUS_VI[status];
  return (
    <div className={`rounded-[8px] px-2 py-1.5 ${unopened ? "border border-dashed border-white/15" : "bg-white/[0.04]"}`}>
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold text-zinc-300" aria-hidden>
          {title.charAt(0)}
        </span>
        <p className="min-w-0 text-[11px] leading-snug text-zinc-200">{title}</p>
      </div>
      <span className="mt-1 ml-6 inline-flex items-center gap-1 text-[11px] text-zinc-400">
        <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
        {st.label}
      </span>
    </div>
  );
}

function BoardLane({ group, dashed }: { group: BoardGroup; dashed?: boolean }) {
  const [open, setOpen] = useState(true);
  const s = summarizeLane(group);
  const wait = waitingLabel(s.waiting);
  return (
    <section className={`rounded-[12px] border ${dashed ? "border-dashed border-white/15" : "border-white/[0.08]"}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-2.5 py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF4A00]"
      >
        <ChevronRight className={`h-3 w-3 shrink-0 text-zinc-500 transition-transform ${open ? "rotate-90" : ""}`} />
        {dashed && <CircleDashed className="h-3 w-3 shrink-0 text-zinc-500" />}
        <span className="text-[12px] font-semibold text-zinc-100">{group.title}</span>
        <span className="font-mono text-[11px] text-zinc-500">{s.count} mục</span>
        {wait && <span className="ml-auto rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] text-amber-300">{wait}</span>}
      </button>
      {open && (
        <div className="grid gap-2 px-2.5 pb-2.5" style={{ gridTemplateColumns: `repeat(${Math.max(1, s.columns.length)}, minmax(0, 1fr))` }}>
          {s.columns.map((c) => (
            <div key={c.id} className={`flex flex-col gap-1.5 rounded-[10px] border p-1.5 ${c.waiting ? "border-amber-400/60" : "border-white/[0.08]"}`}>
              {c.title && (
                <p className="px-0.5 text-[11px] font-semibold text-zinc-300">
                  {c.title} <span className="font-mono text-zinc-500">{c.cards.length}</span>
                </p>
              )}
              {c.cards.map((k) => (
                <BoardCardView key={k.id} title={k.title} status={k.status} unopened={k.unopened} />
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function GroupedBoard(_: SpecimenProps) {
  return (
    <div className="flex h-full w-full flex-col gap-2 overflow-y-auto p-3">
      {BOARD.map((g) => (
        <BoardLane key={g.id} group={g} />
      ))}
      <BoardLane group={LOOSE} dashed />
    </div>
  );
}
