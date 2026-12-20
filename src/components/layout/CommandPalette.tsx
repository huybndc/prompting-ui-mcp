"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Boxes, Compass, Layers, Mic, Monitor, Moon, Palette, Search, Sparkles, Sun } from "lucide-react";
import { SPECIMENS } from "@/data/specimens";
import { PALETTES, useTheme } from "@/components/theme/ThemeProvider";
import { useOverlay } from "@/components/overlay/OverlayProvider";
import { DEVICES, stateOf, type Screen } from "@/lib/studio";
import { appKitCommands, filterCommands, guCommands } from "@/lib/command-search";

type CmdItem = {
  id: string;
  group: string;
  label: string;
  hint?: string;
  keywords?: string;
  icon: typeof Compass;
  run: () => void;
};

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { theme, toggle, setPalette } = useTheme();
  const { openSpecimen, toast } = useOverlay();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [screens, setScreens] = useState<Screen[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setCursor(0);
    setTimeout(() => inputRef.current?.focus(), 20);
    fetch("/api/studio", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { screens: [] }))
      .then((d) => {
        if (Array.isArray(d?.screens)) setScreens(d.screens as Screen[]);
      })
      .catch(() => undefined);
  }, [open]);

  const items = useMemo<CmdItem[]>(() => {
    const go = (href: string) => () => {
      onClose();
      router.push(href);
    };

    const nav: CmdItem[] = [
      { id: "nav-forge", group: "Điều hướng", label: "Forge · Viết prompt", hint: "/", icon: Sparkles, run: go("/") },
      { id: "nav-specimens", group: "Điều hướng", label: `Specimens · Thư viện hiệu ứng (${SPECIMENS.length})`, hint: "/specimens", icon: Layers, run: go("/specimens") },
      { id: "nav-studio", group: "Điều hướng", label: "Xưởng UI · Màn hình", hint: "/studio", icon: Monitor, run: go("/studio") },
      { id: "nav-studio-flows", group: "Điều hướng", label: "Xưởng UI · Luồng kịch bản", hint: "/studio?tab=flows", icon: Compass, run: go("/studio?tab=flows") },
      { id: "nav-studio-assemble", group: "Điều hướng", label: "Xưởng UI · Lắp ráp giao diện", hint: "/studio?tab=assemble", icon: Layers, run: go("/studio?tab=assemble") },
      { id: "nav-studio-review", group: "Điều hướng", label: "Xưởng UI · Duyệt mockup", hint: "/studio?tab=review", keywords: "duyet mockup ui lab selected review", icon: Monitor, run: go("/studio?tab=review") },
      { id: "nav-voice", group: "Điều hướng", label: "Voice · Chép lời vào Forge", hint: "/voice", icon: Mic, run: go("/voice") },
    ];

    const actions: CmdItem[] = [
      {
        id: "act-theme",
        group: "Giao diện",
        label: theme === "dark" ? "Chuyển sang chế độ Sáng" : "Chuyển sang chế độ Tối",
        icon: theme === "dark" ? Sun : Moon,
        keywords: "theme dark light sang toi",
        run: () => {
          toggle();
          onClose();
        },
      },
      ...PALETTES.map((p) => ({
        id: `pal-${p.id}`,
        group: "Giao diện",
        label: `Bảng màu ${p.name}`,
        hint: p.desc,
        keywords: `palette mau ${p.id} ${p.name}`,
        icon: Palette,
        run: () => {
          setPalette(p.id);
          toast(`Đã đổi sang ${p.name}`);
          onClose();
        },
      })),
    ];

    const seen = new Set<string>();
    const studioItems: CmdItem[] = [];
    for (const s of screens) {
      const k = `${s.app}::${s.name}::${stateOf(s)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      studioItems.push({
        id: `scr-${s.id}`,
        group: "Xưởng UI",
        label: `${s.app} · ${s.name}`,
        hint: `${stateOf(s)} · ${DEVICES[s.device].label}`,
        keywords: `${s.app} ${s.name} ${stateOf(s)} ${s.note ?? ""}`,
        icon: Monitor,
        run: go(`/studio?app=${encodeURIComponent(s.app)}&screen=${s.id}`),
      });
      if (studioItems.length >= 24) break;
    }

    const specimenItems: CmdItem[] = SPECIMENS.map((sp) => ({
      id: `sp-${sp.id}`,
      group: "Specimens",
      label: sp.name,
      hint: sp.nameVi,
      keywords: `${sp.id} ${sp.name} ${sp.nameVi} ${sp.keywords.join(" ")}`,
      icon: Sparkles,
      run: () => {
        onClose();
        openSpecimen(sp.id);
      },
    }));

    const guItems: CmdItem[] = guCommands().map(({ href, ...t }) => ({
      ...t,
      group: "Gu",
      icon: Palette,
      run: go(href),
    }));

    const appKitItems: CmdItem[] = appKitCommands().map(({ href, ...k }) => ({
      ...k,
      group: "App Kit",
      icon: Boxes,
      run: go(href),
    }));

    // App Kits and Gu come before saved screens and specimens so their names open directly on Enter.
    return [...nav, ...appKitItems, ...guItems, ...studioItems, ...actions, ...specimenItems];
  }, [router, onClose, theme, toggle, setPalette, toast, screens, openSpecimen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return items.filter((it) => it.group === "Điều hướng" || it.group === "Xưởng UI" || it.group === "Giao diện").slice(0, 14);
    }
    return filterCommands(items, q);
  }, [items, query]);

  const safeCursor = Math.min(cursor, Math.max(0, filtered.length - 1));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setCursor((c) => (filtered.length ? (c + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setCursor((c) => (filtered.length ? (c - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === "Enter" && filtered[safeCursor]) {
        e.preventDefault();
        filtered[safeCursor].run();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, safeCursor, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px] dark:bg-black/60"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Bảng lệnh nhanh"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 460, damping: 34 }}
            className="relative flex w-full max-w-[540px] flex-col overflow-hidden rounded-[14px] border border-hairline-strong bg-elevated shadow-[0_24px_70px_-20px_rgba(0,0,0,0.45)]"
          >
            <div className="flex items-center gap-2.5 border-b border-hairline px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setCursor(0);
                }}
                data-ring="wrapper"
                placeholder="Đi tới trang, App Kit, Gu, màn hình, Specimen…"
                className="w-full bg-transparent text-[14px] outline-none placeholder:text-muted"
              />
              <kbd className="rounded-[6px] border border-hairline-strong bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-muted">
                ESC
              </kbd>
            </div>

            <div className="max-h-[52dvh] overflow-y-auto p-1.5">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-muted">Không thấy mục nào khớp “{query}”.</p>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === safeCursor;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setCursor(idx)}
                      onClick={item.run}
                      className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left transition-colors ${
                        active ? "bg-ink text-canvas" : "text-ink hover:bg-surface"
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? "text-signal" : "text-muted"}`} />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{item.label}</span>
                      {item.hint && (
                        <span className={`max-w-[180px] truncate font-mono text-[11px] ${active ? "text-canvas/70" : "text-muted"}`}>
                          {item.hint}
                        </span>
                      )}
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] ${
                          active ? "bg-white/15 text-canvas" : "bg-surface text-muted"
                        }`}
                      >
                        {item.group}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-hairline bg-canvas/60 px-4 py-2 font-mono text-[10.5px] text-muted">
              <span>↑↓ chọn · Enter mở</span>
              <span>Ctrl+K / ⌘K</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
