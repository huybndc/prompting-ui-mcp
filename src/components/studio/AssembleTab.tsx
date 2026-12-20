"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, BookmarkPlus, ChevronDown, Eye, Plus, Search, Trash2, X } from "lucide-react";
import { DEVICES, type DeviceId } from "@/lib/studio";
import { SPECIMENS, getSpecimen } from "@/data/specimens";
import type { DesignTemplate } from "@/data/templates";
import { applyTheme, previewCopy, readableOn, type ThemeOverride } from "@/lib/assemble-theme";

export type ComboId = "Cool Silver" | "Klein Swiss" | "Concrete" | "Đêm gọn";
export type FontChoice = "Plus Jakarta" | "Newsreader" | "JetBrains Mono";
export type BlueprintId = "dashboard" | "workspace" | "auth" | "settings";
export type BlockId = "head" | "banner" | "metrics" | "split" | "card" | "input" | "btn" | "tab";

export type ComboSpec = {
  bg: string;
  fg: string;
  card: string;
  mut: string;
  acc: string;
  soft: string;
  line: string;
  r: number;
  ff: FontChoice;
  shadow: boolean;
};

export const COMBOS: Record<ComboId, ComboSpec> = {
  "Cool Silver": {
    bg: "#f4f5f7",
    fg: "#111318",
    card: "#ffffff",
    mut: "#646a73",
    acc: "#111318",
    soft: "rgba(255,74,0,0.09)",
    line: "rgba(17,19,24,0.09)",
    r: 12,
    ff: "Plus Jakarta",
    shadow: false,
  },
  "Klein Swiss": {
    bg: "#f7f8fa",
    fg: "#0f172a",
    card: "#ffffff",
    mut: "#64748b",
    acc: "#1d4ed8",
    soft: "rgba(29,78,216,0.09)",
    line: "rgba(15,23,42,0.09)",
    r: 10,
    ff: "Plus Jakarta",
    shadow: false,
  },
  Concrete: {
    bg: "#eeeeeb",
    fg: "#171717",
    card: "#fafaf8",
    mut: "#666660",
    acc: "#0f766e",
    soft: "rgba(15,118,110,0.10)",
    line: "rgba(23,23,23,0.10)",
    r: 14,
    ff: "Newsreader",
    shadow: true,
  },
  "Đêm gọn": {
    bg: "#0d0e11",
    fg: "#eceef2",
    card: "#191c22",
    mut: "#8e94a0",
    acc: "#ff5500",
    soft: "rgba(255,85,0,0.14)",
    line: "rgba(236,238,242,0.10)",
    r: 12,
    ff: "Plus Jakarta",
    shadow: false,
  },
};

export const ACCENT_SWATCHES = ["#111318", "#ff4a00", "#1d4ed8", "#0f766e", "#15803d"];
export const FONT_CHOICES: FontChoice[] = ["Plus Jakarta", "Newsreader", "JetBrains Mono"];

export const BLOCK_CATALOG: Record<BlockId, string> = {
  head: "Thanh tiêu đề",
  banner: "Băng trạng thái",
  metrics: "Hàng chỉ số (KPI)",
  split: "Khung chia đôi / phiên",
  card: "Thẻ danh sách",
  input: "Ô nhập liệu",
  btn: "Nút hành động chính",
  tab: "Thanh điều hướng",
};

export const BLUEPRINTS: Record<
  BlueprintId,
  { label: string; hint: string; defaultBlocks: BlockId[]; defaultSpecimens: string[] }
> = {
  dashboard: {
    label: "Bảng điều khiển",
    hint: "Tổng quan, chỉ số & danh sách",
    defaultBlocks: ["head", "metrics", "card", "btn"],
    defaultSpecimens: ["shimmer-skeleton", "spring-transition", "command-palette"],
  },
  workspace: {
    label: "Phiên làm việc",
    hint: "Chia ô song song kiểu IDE / Desk",
    defaultBlocks: ["head", "banner", "split", "input"],
    defaultSpecimens: ["inner-scroll", "sticky-header", "optimistic-ui"],
  },
  auth: {
    label: "Đăng nhập",
    hint: "Form gọn, trạng thái lỗi & nút chính",
    defaultBlocks: ["head", "banner", "input", "btn"],
    defaultSpecimens: ["tactile-press", "error-state"],
  },
  settings: {
    label: "Cài đặt",
    hint: "Danh sách mục & cấu hình",
    defaultBlocks: ["head", "banner", "card", "btn", "tab"],
    defaultSpecimens: ["slide-over-drawer", "spring-transition"],
  },
};

export type AssembleState = {
  blueprint: BlueprintId;
  combo: ComboId;
  accent: string;
  radius: number;
  font: FontChoice;
  picked: BlockId;
  blocks: { id: BlockId; on: boolean }[];
  specimens: string[];
  /** Set by "Dùng vào Lắp ráp"; picking a combo clears it. */
  theme?: ThemeOverride;
};

export type AssemblePreset = {
  id: string;
  name: string;
  state: AssembleState;
};

export function blocksForBlueprint(bp: BlueprintId): { id: BlockId; on: boolean }[] {
  return BLUEPRINTS[bp].defaultBlocks.map((id) => ({ id, on: true }));
}

export const INITIAL_ASSEMBLE: AssembleState = {
  blueprint: "dashboard",
  combo: "Cool Silver",
  accent: COMBOS["Cool Silver"].acc,
  radius: 12,
  font: "Plus Jakarta",
  picked: "metrics",
  blocks: blocksForBlueprint("dashboard"),
  specimens: BLUEPRINTS.dashboard.defaultSpecimens,
};

export function assembleFromTemplate(t: DesignTemplate): AssembleState {
  const blocks = blocksForBlueprint(t.blueprint);
  const { bg, surface, ink, muted, border, accent, radius, font } = t.tokens;
  return {
    blueprint: t.blueprint,
    combo: t.combo,
    accent,
    radius,
    font,
    picked: blocks[0].id,
    blocks,
    specimens: t.specimens,
    theme: { name: t.name, bg, surface, ink, muted, border },
  };
}

export function resolveColors(st: AssembleState): ComboSpec {
  return applyTheme(COMBOS[st.combo], st.theme, st.accent);
}

export function lookName(st: AssembleState): string {
  return st.theme?.name ?? st.combo;
}

function copyFor(app: string, st: AssembleState) {
  return previewCopy({ app, blueprint: st.blueprint, hint: BLUEPRINTS[st.blueprint].hint, look: lookName(st), radius: st.radius });
}

export function buildTokenExport(app: string, st: AssembleState): string {
  const c = resolveColors(st);
  const specLines = st.specimens
    .map((id) => getSpecimen(id))
    .filter(Boolean)
    .map((s) => `${s!.name} (${s!.spec})`);
  return [
    `/* Xưởng UI · Lắp ráp (${app || "App"} · ${BLUEPRINTS[st.blueprint].label} · combo ${lookName(st)}) */`,
    `:root {`,
    `  --bg: ${c.bg};`,
    `  --surface: ${c.card};`,
    `  --ink: ${c.fg};`,
    `  --muted: ${c.mut};`,
    `  --accent: ${st.accent};`,
    `  --radius: ${st.radius}px;`,
    `  --font: "${st.font}", system-ui, sans-serif;`,
    `}`,
    `/* Khối đang bật: ${st.blocks.filter((b) => b.on).map((b) => BLOCK_CATALOG[b.id]).join(" → ")} */`,
    ...(specLines.length ? [`/* Specimens: ${specLines.join(" | ")} */`] : []),
  ].join("\n");
}

export function buildDesignBrief(app: string, st: AssembleState): string {
  const c = resolveColors(st);
  const bp = BLUEPRINTS[st.blueprint];
  const activeBlocks = st.blocks.filter((b) => b.on).map((b) => BLOCK_CATALOG[b.id]);
  const specs = st.specimens
    .map((id) => getSpecimen(id))
    .filter(Boolean)
    .map((s) => `- ${s!.name}: ${s!.spec}`);
  return [
    `Dựng giao diện "${bp.label}" cho ${app || "ứng dụng"} theo thiết kế đã lắp ráp trong Xưởng UI (combo ${lookName(st)}).`,
    `Token màu & kiểu chữ: --bg ${c.bg}, --surface ${c.card}, --ink ${c.fg}, --muted ${c.mut}, --accent ${st.accent}, --radius ${st.radius}px, font "${st.font}".`,
    `Thứ tự khối trên màn: ${activeBlocks.join(" → ") || "tùy chọn"}.`,
    ...(specs.length ? [`Hiệu ứng & tương tác đính kèm (Specimens):\n${specs.join("\n")}`] : []),
    `Giữ đúng bảng màu, bo góc và thứ bậc thị giác này; không thêm gradient hay màu ngoài token.`,
  ].join("\n");
}

/** Render the assembled mockup onto an offscreen canvas so "Lưu trạng thái" uploads a real PNG to .studio. */
export function renderAssemblePng(app: string, device: DeviceId, st: AssembleState): string {
  const d = DEVICES[device];
  const c = resolveColors(st);
  const copy = copyFor(app, st);
  const scale = device === "desktop" ? 1 : 2;
  const w = d.width * scale;
  const h = d.height * scale;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);

  const fontFam =
    st.font === "JetBrains Mono"
      ? '"JetBrains Mono", monospace'
      : st.font === "Newsreader"
        ? '"Newsreader", Georgia, serif'
        : '"Plus Jakarta Sans", system-ui, sans-serif';

  const rr = (x: number, y: number, bw: number, bh: number, r: number) => {
    const rad = Math.min(r, bw / 2, bh / 2);
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, rad);
  };

  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, d.width, d.height);

  const padX = device === "desktop" ? (st.blueprint === "auth" ? 390 : 120) : device === "ipad" ? 80 : 20;
  const colW = d.width - padX * 2;
  let y = device === "iphone" ? 38 : 44;

  for (const b of st.blocks.filter((x) => x.on)) {
    if (b.id === "head") {
      ctx.fillStyle = c.fg;
      ctx.font = `700 22px ${fontFam}`;
      ctx.fillText(copy.heading, padX, y + 20);
      ctx.font = `500 11px "JetBrains Mono", monospace`;
      const badge = lookName(st);
      const bw = ctx.measureText(badge).width + 18;
      rr(padX + colW - bw, y + 4, bw, 22, 11);
      ctx.fillStyle = c.soft;
      ctx.fill();
      ctx.fillStyle = st.accent;
      ctx.fillText(badge, padX + colW - bw + 9, y + 19);
      y += 42;
    } else if (b.id === "banner") {
      rr(padX, y, colW, 56, st.radius);
      ctx.fillStyle = c.soft;
      ctx.fill();
      ctx.fillStyle = c.fg;
      ctx.font = `600 13.5px ${fontFam}`;
      ctx.fillText(copy.bannerTitle, padX + 14, y + 24);
      ctx.fillStyle = c.mut;
      ctx.font = `400 12px ${fontFam}`;
      ctx.fillText(copy.bannerSub, padX + 14, y + 42);
      y += 70;
    } else if (b.id === "metrics") {
      const gap = 12;
      const boxW = (colW - gap * 2) / 3;
      copy.metrics.forEach((m, idx) => {
        const bx = padX + idx * (boxW + gap);
        rr(bx, y, boxW, 68, st.radius);
        ctx.fillStyle = c.card;
        ctx.fill();
        ctx.strokeStyle = c.line;
        ctx.stroke();
        ctx.fillStyle = c.mut;
        ctx.font = `500 11px ${fontFam}`;
        ctx.fillText(m.label, bx + 12, y + 24);
        ctx.fillStyle = m.accent ? st.accent : c.fg;
        ctx.font = `700 18px ${fontFam}`;
        ctx.fillText(m.value, bx + 12, y + 48);
      });
      y += 84;
    } else if (b.id === "split") {
      const gap = 12;
      const half = (colW - gap) / 2;
      const sh = 176;
      copy.panes.forEach((p, idx) => {
        const bx = padX + idx * (half + gap);
        rr(bx, y, half, sh, st.radius);
        ctx.fillStyle = c.card;
        ctx.fill();
        ctx.strokeStyle = c.line;
        ctx.stroke();
        ctx.fillStyle = c.fg;
        ctx.font = `600 13px ${fontFam}`;
        ctx.fillText(p.title, bx + 14, y + 26);
        ctx.fillStyle = c.mut;
        ctx.font = `400 11.5px ${fontFam}`;
        ctx.fillText(p.sub, bx + 14, y + sh - 16);
      });
      y += sh + 16;
    } else if (b.id === "card") {
      const cardH = 156;
      rr(padX, y, colW, cardH, st.radius);
      ctx.fillStyle = c.card;
      ctx.fill();
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1;
      ctx.stroke();
      copy.rows.forEach((row, idx) => {
        const ry = y + 14 + idx * 48;
        if (idx > 0) {
          ctx.strokeStyle = c.line;
          ctx.beginPath();
          ctx.moveTo(padX + 14, ry - 8);
          ctx.lineTo(padX + colW - 14, ry - 8);
          ctx.stroke();
        }
        ctx.fillStyle = c.fg;
        ctx.font = `600 13.5px ${fontFam}`;
        ctx.fillText(row.title, padX + 14, ry + 13);
        ctx.fillStyle = c.mut;
        ctx.font = `400 11.5px ${fontFam}`;
        ctx.fillText(row.sub, padX + 14, ry + 30);
        ctx.fillStyle = row.accent ? st.accent : c.mut;
        ctx.font = `600 12.5px ${fontFam}`;
        const tw = ctx.measureText(row.action).width;
        ctx.fillText(row.action, padX + colW - 14 - tw, ry + 20);
      });
      y += cardH + 16;
    } else if (b.id === "input") {
      rr(padX, y, colW, 44, st.radius);
      ctx.fillStyle = c.card;
      ctx.fill();
      ctx.strokeStyle = c.line;
      ctx.stroke();
      ctx.fillStyle = c.mut;
      ctx.font = `400 13px ${fontFam}`;
      ctx.fillText(copy.placeholder, padX + 14, y + 27);
      y += 58;
    } else if (b.id === "btn") {
      rr(padX, y, colW, 44, st.radius);
      ctx.fillStyle = st.accent;
      ctx.fill();
      ctx.fillStyle = readableOn(st.accent);
      ctx.font = `600 13.5px ${fontFam}`;
      ctx.fillText(copy.button, padX + (colW - ctx.measureText(copy.button).width) / 2, y + 27);
      y += 58;
    } else if (b.id === "tab") {
      const ty = d.height - 54;
      ctx.strokeStyle = c.line;
      ctx.beginPath();
      ctx.moveTo(padX, ty);
      ctx.lineTo(padX + colW, ty);
      ctx.stroke();
      copy.tabs.forEach((it, idx) => {
        ctx.fillStyle = idx === 0 ? st.accent : c.mut;
        ctx.font = `${idx === 0 ? 600 : 500} 12.5px ${fontFam}`;
        const x = padX + (colW / 3) * idx + (colW / 3 - ctx.measureText(it).width) / 2;
        ctx.fillText(it, x, ty + 28);
      });
    }
  }

  return canvas.toDataURL("image/png");
}

export function AssembleRail({
  value,
  presets,
  onChange,
  onSavePreset,
  onDeletePreset,
}: {
  value: AssembleState;
  presets: AssemblePreset[];
  onChange: (next: AssembleState) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
}) {
  const [openBlueprint, setOpenBlueprint] = useState(true);
  const [openCombo, setOpenCombo] = useState(true);
  const [openStyle, setOpenStyle] = useState(false);
  const [openPresets, setOpenPresets] = useState(false);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5">
      <button
        type="button"
        onClick={() => setOpenBlueprint((v) => !v)}
        aria-expanded={openBlueprint}
        className="flex w-full items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink"
      >
        <span>1 · Khung trang</span>
        <span className="inline-flex items-center gap-1">
          {!openBlueprint && <span className="normal-case tracking-normal text-ink">{BLUEPRINTS[value.blueprint].label}</span>}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openBlueprint ? "" : "-rotate-90"}`} />
        </span>
      </button>
      {openBlueprint && (
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(BLUEPRINTS) as BlueprintId[]).map((bp) => {
            const on = value.blueprint === bp;
            return (
              <button
                key={bp}
                type="button"
                onClick={() => {
                  const blocks = blocksForBlueprint(bp);
                  onChange({
                    ...value,
                    blueprint: bp,
                    blocks,
                    picked: blocks[0].id,
                    specimens: BLUEPRINTS[bp].defaultSpecimens,
                  });
                }}
                className={`rounded-[10px] border px-2.5 py-2 text-left transition-all ${
                  on ? "border-signal bg-elevated ring-1 ring-signal" : "border-hairline-strong bg-canvas hover:bg-elevated"
                }`}
              >
                <span className="block text-[11.5px] font-semibold">{BLUEPRINTS[bp].label}</span>
                <span className="block truncate text-[10px] text-muted">{BLUEPRINTS[bp].hint}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="h-px bg-hairline" />

      <button
        type="button"
        onClick={() => setOpenCombo((v) => !v)}
        aria-expanded={openCombo}
        className="flex w-full items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink"
      >
        <span className="shrink-0">2 · Combo màu</span>
        <span className="inline-flex min-w-0 items-center gap-1">
          {!openCombo && <span className="truncate normal-case tracking-normal text-ink">{lookName(value)}</span>}
          <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${openCombo ? "" : "-rotate-90"}`} />
        </span>
      </button>
      {openCombo && (
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(COMBOS) as ComboId[]).map((name) => {
            const c = COMBOS[name];
            const on = !value.theme && value.combo === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => onChange({ ...value, combo: name, accent: c.acc, radius: c.r, font: c.ff, theme: undefined })}
                className={`rounded-[10px] border p-2 text-left transition-all ${
                  on ? "border-signal bg-elevated ring-1 ring-signal" : "border-hairline-strong bg-canvas hover:bg-elevated"
                }`}
              >
                <span className="mb-1.5 flex flex-row gap-1">
                  <i className="block h-3.5 w-3.5 rounded-[4px] border border-hairline-strong" style={{ background: c.bg }} />
                  <i className="block h-3.5 w-3.5 rounded-[4px] border border-hairline-strong" style={{ background: c.card }} />
                  <i className="block h-3.5 w-3.5 rounded-[4px] border border-hairline-strong" style={{ background: c.acc }} />
                </span>
                <span className="block text-[11.5px] font-semibold">{name}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="h-px bg-hairline" />

      <button
        type="button"
        onClick={() => setOpenStyle((v) => !v)}
        aria-expanded={openStyle}
        className="flex w-full items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink"
      >
        <span className="shrink-0">3 · Chi tiết</span>
        <span className="inline-flex min-w-0 items-center gap-1">
          {!openStyle && <span className="truncate normal-case tracking-normal text-ink">{value.radius}px · {value.font}</span>}
          <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${openStyle ? "" : "-rotate-90"}`} />
        </span>
      </button>
      {openStyle && (
        <div className="flex flex-col gap-2">
          <label className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
            <span>Bo góc</span>
            <span>{value.radius}px</span>
          </label>
          <input
            type="range"
            min={0}
            max={20}
            value={value.radius}
            onChange={(e) => onChange({ ...value, radius: Number(e.target.value) })}
            className="w-full accent-signal"
          />

          <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">Màu nhấn</p>
          <div className="flex items-center gap-1.5">
            {ACCENT_SWATCHES.map((col) => (
              <button
                key={col}
                type="button"
                aria-label={`Màu nhấn ${col}`}
                onClick={() => onChange({ ...value, accent: col })}
                className={`h-5 w-5 rounded-full border border-hairline-strong ${
                  value.accent === col ? "outline outline-2 outline-offset-2 outline-signal" : ""
                }`}
                style={{ background: col }}
              />
            ))}
          </div>

          <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">Phông chữ</p>
          <div className="flex flex-wrap gap-1.5">
            {FONT_CHOICES.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => onChange({ ...value, font: f })}
                className={`rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                  value.font === f ? "border-ink bg-ink text-canvas" : "border-hairline-strong bg-canvas text-ink hover:bg-elevated"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="h-px bg-hairline" />

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOpenPresets((v) => !v)}
          aria-expanded={openPresets}
          className="flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink"
        >
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openPresets ? "" : "-rotate-90"}`} />
          Preset ({presets.length})
        </button>
        <button
          type="button"
          onClick={() => {
            const name = prompt("Tên preset (vd: Desk tối gọn)")?.trim();
            if (name) {
              onSavePreset(name);
              setOpenPresets(true);
            }
          }}
          className="inline-flex items-center gap-1 rounded-full border border-hairline-strong px-2 py-0.5 font-mono text-[10px] text-ink hover:border-signal hover:text-signal"
        >
          <BookmarkPlus className="h-3 w-3" /> Lưu
        </button>
      </div>
      {openPresets && presets.length > 0 && (
        <div className="flex flex-col gap-1">
          {presets.map((p) => (
            <div key={p.id} className="flex items-center gap-1 rounded-[9px] border border-hairline bg-elevated px-2 py-1 text-[11.5px]">
              <button
                type="button"
                onClick={() => onChange(p.state)}
                className="min-w-0 flex-1 truncate text-left font-medium hover:text-signal"
              >
                {p.name}
              </button>
              <button
                type="button"
                aria-label={`Xoá preset ${p.name}`}
                onClick={() => onDeletePreset(p.id)}
                className="text-muted hover:text-signal"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AssembleStage({
  app,
  device,
  value,
  onChange,
  onPreviewSpecimen,
}: {
  app: string;
  device: DeviceId;
  value: AssembleState;
  onChange: (next: AssembleState) => void;
  onPreviewSpecimen: (id: string) => void;
}) {
  const [specQuery, setSpecQuery] = useState("");
  const [openBlocks, setOpenBlocks] = useState(true);
  const [openSpecimens, setOpenSpecimens] = useState(false);
  const c = resolveColors(value);
  const copy = copyFor(app, value);
  const bp = BLUEPRINTS[value.blueprint];
  const fontClass =
    value.font === "JetBrains Mono" ? "font-mono" : value.font === "Newsreader" ? "font-serif" : "font-sans";
  const frameClass =
    device === "desktop"
      ? "w-full max-w-[560px] h-[390px] rounded-[18px] p-2"
      : device === "ipad"
        ? "w-[320px] h-[440px] rounded-[28px] p-2.5"
        : "w-[266px] h-[530px] rounded-[38px] p-2";

  const presentIds = new Set(value.blocks.map((b) => b.id));
  const missingIds = (Object.keys(BLOCK_CATALOG) as BlockId[]).filter((id) => !presentIds.has(id));

  const move = (idx: number, delta: number) => {
    const j = idx + delta;
    if (j < 0 || j >= value.blocks.length) return;
    const next = [...value.blocks];
    [next[idx], next[j]] = [next[j], next[idx]];
    onChange({ ...value, blocks: next });
  };

  const suggestedSpecimens = useMemo(() => {
    const q = specQuery.trim().toLowerCase();
    const pool = q
      ? SPECIMENS.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.nameVi.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q),
        )
      : SPECIMENS.filter((s) => s.popular);
    return pool.slice(0, 8);
  }, [specQuery]);

  const toggleSpecimen = (id: string) => {
    const exists = value.specimens.includes(id);
    if (exists) {
      onChange({ ...value, specimens: value.specimens.filter((x) => x !== id) });
    } else if (value.specimens.length < 6) {
      onChange({ ...value, specimens: [...value.specimens, id] });
    }
  };

  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-[1fr_272px]">
      <div className="flex flex-col items-center gap-3 rounded-[14px] border border-hairline bg-surface p-3.5 md:p-4">
        <div className="flex w-full items-center justify-between gap-2">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
            Lắp ráp · {app || "App"} · {bp.label}
          </span>
          <span className="shrink-0 whitespace-nowrap rounded-full border border-hairline-strong bg-elevated px-2.5 py-0.5 font-mono text-[11px]">
            combo <span className="text-signal">{lookName(value)}</span>
          </span>
        </div>

        <div className={`bg-[#0a0b0d] shadow-[0_24px_50px_-24px_rgba(17,19,24,0.42)] ${frameClass}`}>
          <div
            className={`flex h-full w-full flex-col gap-2.5 overflow-y-auto px-4 pb-3.5 pt-4 ${fontClass}`}
            style={{
              borderRadius: device === "desktop" ? 10 : device === "ipad" ? 18 : 30,
              background: c.bg,
              color: c.fg,
            }}
          >
            {value.blocks
              .filter((b) => b.on)
              .map((b) => {
                const pickCls = value.picked === b.id ? "outline-2 outline-dashed outline-signal outline-offset-[3px]" : "";
                if (b.id === "head") {
                  return (
                    <div
                      key={b.id}
                      onClick={() => onChange({ ...value, picked: b.id })}
                      className={`flex cursor-pointer items-center justify-between px-0.5 ${pickCls}`}
                    >
                      <span className="text-[18px] font-bold tracking-[-0.02em]">{copy.heading}</span>
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                        style={{ background: c.soft, color: value.accent }}
                      >
                        {lookName(value)}
                      </span>
                    </div>
                  );
                }
                if (b.id === "banner") {
                  return (
                    <div
                      key={b.id}
                      onClick={() => onChange({ ...value, picked: b.id })}
                      className={`cursor-pointer px-3 py-2 text-[12px] leading-snug ${pickCls}`}
                      style={{ background: c.soft, borderRadius: value.radius }}
                    >
                      <b className="mb-0.5 block text-[12px]">
                        {copy.bannerTitle}
                      </b>
                      <span style={{ color: c.mut }}>{copy.bannerSub}</span>
                    </div>
                  );
                }
                if (b.id === "metrics") {
                  return (
                    <div
                      key={b.id}
                      onClick={() => onChange({ ...value, picked: b.id })}
                      className={`grid cursor-pointer grid-cols-3 gap-2 ${pickCls}`}
                    >
                      {copy.metrics.map(({ label: k, value: v, accent: acc }) => (
                        <div
                          key={k}
                          className="px-2.5 py-2"
                          style={{
                            background: c.card,
                            border: `1px solid ${c.line}`,
                            borderRadius: value.radius,
                          }}
                        >
                          <span className="block text-[10px]" style={{ color: c.mut }}>
                            {k}
                          </span>
                          <b className="text-[14px] font-bold" style={{ color: acc ? value.accent : c.fg }}>
                            {v}
                          </b>
                        </div>
                      ))}
                    </div>
                  );
                }
                if (b.id === "split") {
                  return (
                    <div
                      key={b.id}
                      onClick={() => onChange({ ...value, picked: b.id })}
                      className={`grid cursor-pointer grid-cols-2 gap-2 ${pickCls}`}
                    >
                      {copy.panes.map(({ title: t, sub }) => (
                        <div
                          key={t}
                          className="flex min-h-[112px] flex-col justify-between p-2.5"
                          style={{
                            background: c.card,
                            border: `1px solid ${c.line}`,
                            borderRadius: value.radius,
                          }}
                        >
                          <b className="text-[12px] font-semibold">{t}</b>
                          <span className="font-mono text-[10.5px]" style={{ color: c.mut }}>
                            {sub}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }
                if (b.id === "card") {
                  return (
                    <div
                      key={b.id}
                      onClick={() => onChange({ ...value, picked: b.id })}
                      className={`cursor-pointer px-3 py-2 ${pickCls}`}
                      style={{
                        background: c.card,
                        borderRadius: value.radius,
                        border: `1px solid ${c.line}`,
                        boxShadow: c.shadow ? "0 8px 20px -14px rgba(0,0,0,0.22)" : "none",
                      }}
                    >
                      {copy.rows.map(({ title, sub, action: act, accent: isAcc }, idx) => (
                        <div
                          key={title}
                          className="flex items-center justify-between py-1.5 text-[12px]"
                          style={{ borderTop: idx === 0 ? "none" : `1px solid ${c.line}` }}
                        >
                          <span>
                            <b className="block font-semibold">{title}</b>
                            <small className="block text-[10px]" style={{ color: c.mut }}>
                              {sub}
                            </small>
                          </span>
                          <span className="font-semibold" style={{ color: isAcc ? value.accent : c.mut }}>
                            {act}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }
                if (b.id === "input") {
                  return (
                    <div
                      key={b.id}
                      onClick={() => onChange({ ...value, picked: b.id })}
                      className={`cursor-pointer px-3 py-2 text-[12px] ${pickCls}`}
                      style={{
                        background: c.card,
                        border: `1px solid ${c.line}`,
                        borderRadius: value.radius,
                        color: c.mut,
                      }}
                    >
                      {copy.placeholder}
                    </div>
                  );
                }
                if (b.id === "btn") {
                  return (
                    <div
                      key={b.id}
                      onClick={() => onChange({ ...value, picked: b.id })}
                      className={`cursor-pointer py-2 text-center text-[12.5px] font-semibold ${pickCls}`}
                      style={{ background: value.accent, color: readableOn(value.accent), borderRadius: value.radius }}
                    >
                      {copy.button}
                    </div>
                  );
                }
                return (
                  <div
                    key={b.id}
                    onClick={() => onChange({ ...value, picked: b.id })}
                    className={`mt-auto flex cursor-pointer justify-around pt-2 text-[11px] ${pickCls}`}
                    style={{ borderTop: `1px solid ${c.line}`, color: c.mut }}
                  >
                    {copy.tabs.map((label, idx) => (
                      <span key={label} className={idx === 0 ? "font-semibold" : ""} style={idx === 0 ? { color: value.accent } : undefined}>
                        {label}
                      </span>
                    ))}
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-[14px] border border-hairline bg-elevated p-3.5">
        <button
          type="button"
          onClick={() => setOpenBlocks((v) => !v)}
          aria-expanded={openBlocks}
          className="flex w-full items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink"
        >
          <span>4 · Khối trên màn ({value.blocks.filter((b) => b.on).length})</span>
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openBlocks ? "" : "-rotate-90"}`} />
        </button>
        {openBlocks && (
          <>
            <ul className="flex flex-col gap-1">
              {value.blocks.map((b, i) => (
                <li
                  key={b.id}
                  onClick={() => onChange({ ...value, picked: b.id })}
                  className={`flex cursor-pointer items-center gap-2 rounded-[8px] border px-2 py-1.5 text-[12px] ${
                    value.picked === b.id ? "border-hairline-strong bg-canvas" : "border-transparent hover:bg-canvas/60"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={b.on}
                    onChange={(e) => {
                      const next = value.blocks.map((x, idx) => (idx === i ? { ...x, on: e.target.checked } : x));
                      onChange({ ...value, blocks: next });
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="accent-signal"
                  />
                  <span className="min-w-0 flex-1 leading-snug">{BLOCK_CATALOG[b.id]}</span>
                  <span className="flex shrink-0 gap-0.5">
                    <button
                      type="button"
                      aria-label="Đẩy lên"
                      onClick={(e) => {
                        e.stopPropagation();
                        move(i, -1);
                      }}
                      className="grid h-5 w-5 place-items-center rounded-[5px] border border-hairline bg-elevated text-muted hover:text-ink"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Đẩy xuống"
                      onClick={(e) => {
                        e.stopPropagation();
                        move(i, 1);
                      }}
                      className="grid h-5 w-5 place-items-center rounded-[5px] border border-hairline bg-elevated text-muted hover:text-ink"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>

            {missingIds.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {missingIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        picked: id,
                        blocks: [...value.blocks, { id, on: true }],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-dashed border-hairline-strong px-2 py-0.5 text-[11px] text-muted hover:border-signal hover:text-ink"
                  >
                    <Plus className="h-3 w-3" /> {BLOCK_CATALOG[id]}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        <div className="h-px bg-hairline" />

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setOpenSpecimens((v) => !v)}
            aria-expanded={openSpecimens}
            className="flex w-full items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink"
          >
            <span>5 · Hiệu ứng ({value.specimens.length}/6)</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openSpecimens ? "" : "-rotate-90"}`} />
          </button>
          {openSpecimens && (
            <>
              {value.specimens.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {value.specimens.map((id) => {
                    const sp = getSpecimen(id);
                    if (!sp) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1 rounded-full border border-hairline-strong bg-canvas px-2 py-0.5 text-[11px] font-medium"
                      >
                        <button
                          type="button"
                          onClick={() => onPreviewSpecimen(id)}
                          title="Xem hiệu ứng mẫu"
                          className="inline-flex items-center gap-1 hover:text-signal"
                        >
                          <Eye className="h-3 w-3 text-muted" />
                          {sp.name}
                        </button>
                        <button
                          type="button"
                          aria-label={`Bỏ ${sp.name}`}
                          onClick={() => toggleSpecimen(id)}
                          className="text-muted hover:text-signal"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3 w-3 text-muted" />
                <input
                  value={specQuery}
                  onChange={(e) => setSpecQuery(e.target.value)}
                  placeholder="Gắn thêm Specimen…"
                  aria-label="Tìm Specimen để gắn"
                  className="w-full rounded-full border border-hairline-strong bg-canvas py-1 pl-7 pr-2.5 text-[11.5px] outline-none focus:border-signal"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {suggestedSpecimens
                  .filter((s) => !value.specimens.includes(s.id))
                  .slice(0, 6)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={value.specimens.length >= 6}
                      onClick={() => toggleSpecimen(s.id)}
                      className="rounded-full border border-hairline bg-canvas px-2 py-0.5 text-[10.5px] text-muted hover:border-signal hover:text-ink disabled:opacity-40"
                    >
                      + {s.name}
                    </button>
                  ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
