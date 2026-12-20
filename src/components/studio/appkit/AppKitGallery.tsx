"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useOverlay } from "@/components/overlay/OverlayProvider";
import { buildTemplateBrief, getTemplate } from "@/data/templates";
import { KIT_CATEGORIES, KITS, platformLabel, type Kit } from "@/lib/appkit";
import { isKitEdited, resolveKit } from "@/lib/appkit-storage";
import {
  applyPreset,
  customizeTheme,
  FONTS,
  NEUTRALS,
  NEW_PRESETS,
  PRESETS,
  RADIUS_MAX,
  TEMPLATE_PRESET,
  themeLabel,
  type FontId,
  type NeutralId,
  type Theme,
} from "@/lib/appkit-theme";
import { AppSurface, PREVIEW_SIZE, ScreenView } from "./AppPreview";
import type { AppKitStore } from "./useAppKit";

const THUMB = { web: { scale: 0.115, count: 2 }, phone: { scale: 0.165, count: 4 } };

const pill = (on: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[12.5px] font-medium transition-colors ${
    on ? "border-ink bg-ink text-canvas" : "border-hairline-strong bg-elevated hover:border-ink/40"
  }`;
const rowLabel = "min-w-[72px] font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted";
const control = "rounded-[7px] border border-hairline-strong bg-canvas px-2 py-0.5 text-[12px] text-ink";
const button = "inline-flex h-[30px] items-center rounded-full border border-hairline-strong bg-elevated px-3 text-[12.5px] font-medium hover:border-ink";

/** Forge brief for a Gu: the old Template brief when the Gu came from one, else the raw tokens. */
function guBrief(theme: Theme): { text: string; specimenIds: string[] } {
  const templateId = Object.keys(TEMPLATE_PRESET).find((id) => TEMPLATE_PRESET[id] === theme.preset);
  const template = templateId ? getTemplate(templateId) : undefined;
  if (template) return { text: buildTemplateBrief(template), specimenIds: template.specimens };
  const n = NEUTRALS[theme.neutral];
  return {
    text: [
      `Thiết kế giao diện theo gu "${themeLabel(theme)}" của App Kit.`,
      `Token: --bg ${n.bg}, --surface ${n.surface}, --ink ${n.ink}, --muted ${n.mute}, --accent ${theme.accent}, --radius ${theme.radius}px, chữ "${theme.font}", tiêu đề "${theme.display}"${n.dark ? ", nền tối" : ""}.`,
      "Giữ bố cục thoáng, ít chữ, đúng hệ token này và không thêm gradient hay màu ngoài bảng.",
    ].join("\n"),
    specimenIds: [],
  };
}

/** "Gu: <name> ▾" button with a 4×4 panel; hovering or focusing a cell previews it on the kits. */
function GuPicker({ theme, onPick, onPreview }: { theme: Theme; onPick: (name: string) => void; onPreview: (name: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const names = Object.keys(PRESETS);

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      onPreview(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onPreview]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen((o) => !o);
          onPreview(null);
        }}
        className="inline-flex h-9 min-w-[200px] items-center gap-2 rounded-[10px] border border-ink bg-elevated pl-2.5 pr-3 text-[13px] font-semibold"
      >
        <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: theme.accent, boxShadow: `0 0 0 2px ${NEUTRALS[theme.neutral].bg}` }} />
        <span className="sr-only">Gu:</span>
        {themeLabel(theme)}
        <span aria-hidden className="ml-auto h-[7px] w-[7px] -translate-y-0.5 rotate-45 border-b-[1.5px] border-r-[1.5px] border-ink" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Chọn gu"
          className="absolute left-0 top-[42px] z-20 w-[min(760px,calc(100vw-40px))] rounded-[14px] border border-hairline-strong bg-elevated p-3.5 shadow-[0_12px_32px_rgba(17,19,24,0.14)]"
        >
          <div className="mx-0.5 mb-2.5 flex flex-wrap items-baseline gap-x-3">
            <b className="text-[14px]">Chọn gu</b>
            <span className="text-[12.5px] text-muted">{names.length} gu. Rê chuột lên một gu để xem thử trên kit.</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" onMouseLeave={() => onPreview(null)}>
            {names.map((name) => {
              const p = PRESETS[name];
              const on = theme.preset === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onMouseEnter={() => onPreview(name)}
                  onFocus={() => onPreview(name)}
                  onClick={() => {
                    onPick(name);
                    onPreview(null);
                    setOpen(false);
                  }}
                  className={`flex items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-left hover:bg-surface ${on ? "border-ink bg-surface" : "border-transparent"}`}
                >
                  <span className="h-[22px] w-[22px] shrink-0 rounded-[6px] border border-black/10" style={{ background: p.accent }} />
                  <span className="min-w-0">
                    <b className="block truncate text-[13px] font-semibold">{name}</b>
                    <small className="block text-[11.5px] text-muted">
                      {p.font}
                      {NEW_PRESETS.has(name) && <em className="ml-1.5 font-semibold not-italic text-signal">mới</em>}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function KitCard({ kit, theme, edited, onOpen }: { kit: Kit; theme: Theme; edited: boolean; onOpen: () => void }) {
  const { scale, count } = THUMB[kit.platform];
  const size = PREVIEW_SIZE[kit.platform].thumb;
  return (
    <div className="relative overflow-hidden rounded-[14px] border border-hairline-strong bg-elevated transition-[transform,box-shadow] duration-150 focus-within:-translate-y-0.5 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-12px_rgba(0,0,0,0.25)]">
      <div className="flex h-[170px] items-start gap-2 overflow-hidden bg-surface p-3" inert aria-hidden>
        {kit.screens.slice(0, count).map((s, i) => (
          <div
            key={s.id}
            className="relative shrink-0 overflow-hidden rounded-[7px] shadow-[0_4px_14px_-6px_rgba(0,0,0,0.35)]"
            style={{ width: size.width * scale, height: size.height * scale }}
          >
            <AppSurface theme={theme} className="!absolute left-0 top-0 origin-top-left" style={{ ...size, transform: `scale(${scale})` }}>
              <ScreenView kit={kit} screenIndex={i} />
            </AppSurface>
          </div>
        ))}
      </div>
      <div className="px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14.5px] font-semibold">{kit.name}</h3>
          {edited && <span className="shrink-0 font-mono text-[10.5px] font-medium text-signal">Đã sửa</span>}
        </div>
        <p className="mt-0.5 text-[12px] text-muted">
          {kit.category} · {platformLabel(kit.platform)} · {kit.screens.length} màn · {themeLabel(theme)}
        </p>
      </div>
      <button type="button" onClick={onOpen} aria-label={`Mở ${kit.name}`} className="absolute inset-0 rounded-[14px] focus-visible:!-outline-offset-2" />
    </div>
  );
}

export function AppKitGallery({ store }: { store: AppKitStore }) {
  const { theme, setTheme, category, setCategory, data, notice, dismissNotice } = store;
  const router = useRouter();
  const { toast } = useOverlay();
  const [preview, setPreview] = useState<string | null>(null);
  const shown = preview ? applyPreset(theme, preview) : theme;
  const custom = (patch: Parameters<typeof customizeTheme>[1]) => setTheme(customizeTheme(theme, patch));
  const kits = KITS.filter((k) => !category || k.category === category).map((k) => resolveKit(data, k.id)!);

  function sendGuToForge() {
    try {
      sessionStorage.setItem("prompting-forge-draft", JSON.stringify({ ...guBrief(theme), source: "studio" }));
    } catch {
      toast("Trình duyệt chặn lưu tạm, chưa chuyển được gu");
      return;
    }
    router.push("/");
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-8 pt-3.5 md:px-5">
      {notice && (
        <div role="status" className="mb-2.5 flex w-fit max-w-full items-center gap-2.5 rounded-[10px] border border-hairline-strong bg-elevated py-1.5 pl-3.5 pr-1.5 text-[13px]">
          <span>
            {notice.text}
            {notice.gu && (
              <>
                {" "}Đang mở gu <b>{notice.gu}</b>.
              </>
            )}
          </span>
          <button type="button" onClick={dismissNotice} className={button}>
            Đóng
          </button>
        </div>
      )}

      <div className="mb-2.5 flex flex-wrap items-start gap-2">
        <span className={`${rowLabel} pt-2.5`}>Gu</span>
        <GuPicker theme={theme} onPick={(name) => setTheme(applyPreset(theme, name))} onPreview={setPreview} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border border-hairline-strong bg-elevated px-3 py-[5px] text-[12px] text-muted" role="group" aria-label="Tuỳ chỉnh gu">
          <label className="flex items-center gap-1.5">
            Màu nhấn
            <input type="color" value={theme.accent} onChange={(e) => custom({ accent: e.target.value })} className="h-[22px] w-7 cursor-pointer border-0 bg-transparent p-0" />
          </label>
          <label className="flex items-center gap-1.5">
            Nền
            <select value={theme.neutral} onChange={(e) => custom({ neutral: e.target.value as NeutralId })} className={control}>
              {Object.entries(NEUTRALS).map(([id, n]) => (
                <option key={id} value={id}>
                  {n.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5">
            Bo góc
            <input type="range" min={0} max={RADIUS_MAX} value={theme.radius} onChange={(e) => custom({ radius: Number(e.target.value) })} className="w-[72px] accent-signal" />
            <span className="w-9 font-mono text-[11px] text-ink">{theme.radius}px</span>
          </label>
          {(["font", "display"] as const).map((key) => (
            <label key={key} className="flex items-center gap-1.5">
              {key === "font" ? "Chữ" : "Tiêu đề"}
              <select value={theme[key]} onChange={(e) => custom({ [key]: e.target.value as FontId })} className={control}>
                {Object.keys(FONTS).map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <button type="button" onClick={sendGuToForge} className={`${button} mt-[3px]`}>
          Gửi gu sang Forge
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Dạng app">
        <span className={rowLabel}>Dạng</span>
        {[null, ...KIT_CATEGORIES].map((c) => (
          <button key={c ?? "all"} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={pill(category === c)}>
            {c ?? "Tất cả"}
          </button>
        ))}
      </div>

      <div className="mt-3.5 grid grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-3.5">
        {kits.map((kit) => (
          <KitCard key={kit.id} kit={kit} theme={shown} edited={isKitEdited(data, kit.id)} onOpen={() => store.openKit(kit.id)} />
        ))}
      </div>
    </div>
  );
}
