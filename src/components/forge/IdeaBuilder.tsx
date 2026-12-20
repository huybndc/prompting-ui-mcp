"use client";

import { useState } from "react";
import { ChevronDown, Compass, Sparkles, Wand2, X } from "lucide-react";
import { DESIGN_TEMPLATES } from "@/data/templates";
import {
  buildIdeaPrompt,
  DEFAULT_IDEA_DRAFT,
  IDEA_AUDIENCES,
  IDEA_DEVICES,
  IDEA_PROBLEM_STARTERS,
  IDEA_PRODUCT_TYPES,
  type IdeaDraft,
} from "@/lib/idea-builder";

interface IdeaBuilderProps {
  onFill: (text: string, specimenIds: string[]) => void;
  onForgeNow: (text: string, specimenIds: string[]) => void;
  onClose: () => void;
}

export function IdeaBuilder({ onFill, onForgeNow, onClose }: IdeaBuilderProps) {
  const [draft, setDraft] = useState<IdeaDraft>(DEFAULT_IDEA_DRAFT);
  const [showAllTemplates, setShowAllTemplates] = useState(false);

  const visibleTemplates = showAllTemplates
    ? DESIGN_TEMPLATES
    : DESIGN_TEMPLATES.filter((t) => t.featured);

  const selectedTemplate = DESIGN_TEMPLATES.find((t) => t.id === draft.templateId);

  function handleBuild(runImmediately: boolean) {
    const { text, specimenIds } = buildIdeaPrompt(draft);
    if (runImmediately) onForgeNow(text, specimenIds);
    else onFill(text, specimenIds);
  }

  return (
    <div className="mt-3 flex flex-col gap-3.5 rounded-[14px] border border-hairline-strong bg-surface p-4 text-left">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wand2 className="h-3.5 w-3.5 text-signal" />
          <span className="text-[13.5px] font-semibold tracking-[-0.01em]">Lắp ý tưởng mới (0→1)</span>
          <span className="rounded-full border border-hairline bg-canvas px-2 py-0.5 font-mono text-[10px] text-muted">
            Mặc định góc Lên plan
          </span>
        </div>
        <button
          type="button"
          aria-label="Đóng khung lắp ý tưởng"
          onClick={onClose}
          className="rounded-full p-1 text-muted transition-colors hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Axis 1: Loại */}
      <div className="flex flex-col gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">1 · Loại sản phẩm</span>
        <div className="flex flex-wrap gap-1.5">
          {IDEA_PRODUCT_TYPES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setDraft((d) => ({ ...d, productType: item }))}
              className={`rounded-full border px-2.5 py-1 text-[12px] transition-colors ${
                draft.productType === item
                  ? "border-ink bg-ink text-canvas"
                  : "border-hairline-strong bg-canvas text-muted hover:text-ink"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Axis 2 & 3: Đối tượng + Thiết bị */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">2 · Đối tượng dùng</span>
          <div className="flex flex-wrap gap-1.5">
            {IDEA_AUDIENCES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, audience: item }))}
                className={`rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                  draft.audience === item
                    ? "border-ink bg-ink text-canvas"
                    : "border-hairline-strong bg-canvas text-muted hover:text-ink"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">3 · Thiết bị chính</span>
          <div className="flex flex-wrap gap-1.5">
            {IDEA_DEVICES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, device: item }))}
                className={`rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                  draft.device === item
                    ? "border-ink bg-ink text-canvas"
                    : "border-hairline-strong bg-canvas text-muted hover:text-ink"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Axis 4: Gu từ kho Template */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            4 · Gu từ kho Template ({selectedTemplate?.name ?? "Tùy chọn"})
          </span>
          <button
            type="button"
            onClick={() => setShowAllTemplates((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-ink"
          >
            {showAllTemplates ? "Thu gọn" : `Xem đủ ${DESIGN_TEMPLATES.length} mẫu`}
            <ChevronDown className={`h-3 w-3 transition-transform ${showAllTemplates ? "rotate-180" : ""}`} />
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {visibleTemplates.map((t) => {
            const on = draft.templateId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                title={t.tagline}
                onClick={() => setDraft((d) => ({ ...d, templateId: t.id }))}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  on
                    ? "border-signal bg-canvas text-ink ring-1 ring-signal"
                    : "border-hairline-strong bg-canvas text-muted hover:text-ink"
                }`}
              >
                <span className="inline-flex items-center gap-0.5">
                  <i className="h-2.5 w-2.5 rounded-full border border-hairline-strong" style={{ background: t.tokens.bg }} />
                  <i className="h-2.5 w-2.5 rounded-full border border-hairline-strong" style={{ background: t.tokens.accent }} />
                </span>
                {t.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Axis 5: Vấn đề cốt lõi */}
      <div className="flex flex-col gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">5 · Vấn đề cốt lõi cần giải quyết</span>
        <input
          value={draft.coreProblem}
          onChange={(e) => setDraft((d) => ({ ...d, coreProblem: e.target.value }))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleBuild(true);
            }
          }}
          placeholder="Vd: Quản lý nhiều phiên agent mà không phải mở 5 cửa sổ terminal…"
          aria-label="Vấn đề cốt lõi cần giải quyết"
          className="w-full rounded-[10px] border border-hairline-strong bg-canvas px-3.5 py-2 text-[13px] outline-none placeholder:text-muted/80 focus:border-signal"
        />
        <div className="flex flex-wrap gap-1">
          {IDEA_PROBLEM_STARTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setDraft((d) => ({ ...d, coreProblem: s }))}
              className="rounded-full border border-hairline bg-canvas px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-hairline-strong hover:text-ink"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={() => handleBuild(false)}
          className="inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-canvas px-3 py-1.5 text-[12px] font-medium text-ink transition-colors hover:border-ink"
        >
          <Compass className="h-3.5 w-3.5 text-muted" /> Điền vào ô nhập
        </button>
        <button
          type="button"
          onClick={() => handleBuild(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-canvas transition-colors hover:bg-signal"
        >
          <Sparkles className="h-3.5 w-3.5" /> Ghép &amp; Lên plan ngay
        </button>
      </div>
    </div>
  );
}
