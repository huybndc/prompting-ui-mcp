"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion";
import { AlertTriangle, Check, Send, X } from "lucide-react";
import { ANGLE_OPTIONS, FORMAT_OPTIONS } from "@/components/forge/OptionPreview";
import type { MockupTask } from "@/lib/mockups";
import {
  FORGE_EDIT_CONTEXT_MAX,
  FORGE_EDIT_NOTE_MAX,
  buildForgeEditChangeRequest,
  buildForgeEditRequest,
  changesForgePrompt,
  forgeEditDraftKey,
  initialForgeEditDraft,
  readForgeEditResponse,
  trapFocusIndex,
  type ForgeEditDraft,
} from "@/lib/forge-edit";

export interface ForgeEditTarget {
  taskId: string;
  taskName: string;
  project: string;
  fileName: string;
  fileCode: string;
}

interface DrawerProps {
  /** False when the tab cannot write (offline, read-only remote). A prompt can still be made. */
  canSave: boolean;
  onClose: () => void;
  onSaved: (task: MockupTask) => void;
}

type View =
  | { kind: "form" }
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "success"; markdown: string; offline: boolean }
  | { kind: "saved" };

const SCOPE_OPTIONS: { value: ForgeEditDraft["scope"]; label: string }[] = [
  { value: "file", label: "File này" },
  { value: "task", label: "Cả việc" },
];

const SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;

const INPUT =
  "w-full rounded-[12px] border border-hairline-strong bg-elevated px-3 py-2.5 text-[16px] leading-normal text-ink outline-none placeholder:text-muted/80 focus:border-signal sm:text-[14px]";
const PRIMARY =
  "flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border border-ink bg-ink px-4 text-[13px] font-semibold text-canvas transition-colors hover:border-signal hover:bg-signal hover:text-white disabled:border-hairline disabled:bg-surface disabled:text-muted";
const BOX = "rounded-[14px] border border-hairline-strong bg-elevated px-3.5 py-3 text-[12.5px] leading-relaxed";

/** Slide-over that turns a rough change note into a Forge prompt, then saves the note as a change request. */
export function ForgeEditDrawer({ target, ...props }: DrawerProps & { target: ForgeEditTarget | null }) {
  // Unsent notes survive closing the drawer, one per file.
  const drafts = useRef(new Map<string, ForgeEditDraft>());
  const key = target ? forgeEditDraftKey(target.taskId, target.fileName) : "";

  return (
    <AnimatePresence>
      {target && (
        <DrawerPanel
          key={key}
          target={target}
          initialDraft={drafts.current.get(key) ?? initialForgeEditDraft(target.project)}
          onDraftChange={(draft) => {
            if (draft) drafts.current.set(key, draft);
            else drafts.current.delete(key);
          }}
          {...props}
        />
      )}
    </AnimatePresence>
  );
}

function DrawerPanel({
  target,
  initialDraft,
  onDraftChange,
  canSave,
  onClose,
  onSaved,
}: DrawerProps & {
  target: ForgeEditTarget;
  initialDraft: ForgeEditDraft;
  onDraftChange: (draft: ForgeEditDraft | null) => void;
}) {
  const [draft, setDraft] = useState(initialDraft);
  const [view, setView] = useState<View>({ kind: "form" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copyLabel, setCopyLabel] = useState("Chép prompt");
  const reduceMotion = useReducedMotion();
  const isPresent = useIsPresent();

  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const locked = view.kind === "loading" || view.kind === "saved" || saving;
  const hasNote = Boolean(draft.note.trim());

  // While open: focus the first field and keep the keyboard inside. On close: hand focus back.
  useEffect(() => {
    if (!isPresent) return;
    const opener = document.activeElement as HTMLElement | null;
    noteRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      const panel = panelRef.current;
      if (!panel) return;
      // A dialog opened above this one (Ctrl+K) owns the keyboard.
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (Array.from(dialogs).some((el) => el !== panel)) return;
      if (e.key === "Escape" && !e.isComposing) {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>('button:not(:disabled), textarea, input, [tabindex="0"]'),
      );
      const next = trapFocusIndex(items.length, items.indexOf(document.activeElement as HTMLElement), e.shiftKey);
      if (next === null) return;
      e.preventDefault();
      items[next].focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      abortRef.current?.abort();
      opener?.focus({ preventScroll: true });
    };
  }, [isPresent]);

  // A finished or running step replaces the footer button, so move focus and show the result.
  useEffect(() => {
    if (view.kind === "form") return;
    if (view.kind === "loading") panelRef.current?.focus({ preventScroll: true });
    else primaryRef.current?.focus({ preventScroll: true });
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [view.kind]);

  function update(patch: Partial<ForgeEditDraft>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    onDraftChange(next);
    setSaveError(null);
    // A shown prompt must always match the fields above it.
    if (changesForgePrompt(patch)) setView({ kind: "form" });
  }

  async function makePrompt() {
    if (!hasNote) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setView({ kind: "loading" });
    setSaveError(null);
    setCopyLabel("Chép prompt");
    try {
      const res = await fetch("/api/forge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ac.signal,
        body: JSON.stringify(buildForgeEditRequest(draft)),
      });
      const result = res.ok ? readForgeEditResponse(await res.json()) : null;
      if (ac.signal.aborted) return;
      setView(result ? { kind: "success", ...result } : { kind: "error" });
    } catch {
      if (!ac.signal.aborted) setView({ kind: "error" });
    }
  }

  async function saveRequest() {
    if (!hasNote || !canSave || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/mockups/${target.taskId}/requests`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(buildForgeEditChangeRequest(draft, target.fileName)),
      });
      const data = (await res.json().catch(() => null)) as { task?: MockupTask; error?: string } | null;
      if (!res.ok || !data?.task) {
        setSaveError(data?.error || `HTTP ${res.status}`);
        return;
      }
      onDraftChange(null);
      onSaved(data.task);
      setView({ kind: "saved" });
    } catch {
      setSaveError("Không kết nối được máy chủ. Ghi chú vẫn còn.");
    } finally {
      setSaving(false);
    }
  }

  async function copyPrompt(markdown: string) {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopyLabel("Đã chép");
    } catch {
      setCopyLabel("Không chép được");
    }
  }

  const reveal = (index: number) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: index * 0.08, duration: 0.25 },
  });

  function segmented<T extends string>(
    label: string,
    options: { value: T; label: string }[],
    value: T,
    onPick: (v: T) => void,
  ) {
    return (
      <>
        <span className="mb-1.5 block text-[12px] font-semibold">{label}</span>
        <div role="group" aria-label={label} className="flex gap-0.5 rounded-full border border-hairline bg-surface p-[3px]">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={o.value === value}
              disabled={locked}
              onClick={() => onPick(o.value)}
              className={`min-h-[32px] flex-1 whitespace-nowrap rounded-full text-[12.5px] font-medium transition-colors ${
                o.value === value ? "bg-ink text-canvas" : "text-muted enabled:hover:text-ink"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className={`fixed inset-0 z-[65] ${isPresent ? "" : "pointer-events-none"}`}>
      <motion.div
        data-testid="forge-edit-overlay"
        className="absolute inset-0 bg-[rgba(0,0,0,0.4)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
        onClick={onClose}
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal={isPresent}
        aria-label="Sửa bằng Forge"
        tabIndex={-1}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={reduceMotion ? { duration: 0 } : SPRING}
        className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col border-l border-hairline-strong bg-canvas text-ink shadow-[-24px_0_60px_-30px_rgba(0,0,0,0.45)] outline-none"
      >
        <div className="flex items-start gap-3 border-b border-hairline px-5 pb-3.5 pt-[18px]">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold leading-snug">Sửa bằng Forge</h2>
            <p className="mt-0.5 text-[12px] text-muted">
              {target.taskName} · {target.fileCode}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-full border border-hairline-strong transition-colors hover:border-signal hover:text-signal"
          >
            <X className="h-[17px] w-[17px]" />
          </button>
        </div>

        <div ref={bodyRef} className="thin-scroll flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
          <motion.div {...reveal(0)}>
            <label htmlFor="forge-edit-note" className="mb-1.5 block text-[12px] font-semibold">
              Cần sửa gì?
            </label>
            <textarea
              id="forge-edit-note"
              ref={noteRef}
              rows={4}
              maxLength={FORGE_EDIT_NOTE_MAX}
              readOnly={locked}
              value={draft.note}
              onChange={(e) => update({ note: e.target.value })}
              data-ring="wrapper"
              placeholder="Viết ý thô bằng tiếng Việt, mỗi ý một dòng."
              className={`${INPUT} resize-y`}
            />
          </motion.div>
          <motion.div {...reveal(1)}>
            {segmented("Phạm vi", SCOPE_OPTIONS, draft.scope, (scope) => update({ scope }))}
          </motion.div>
          <motion.div {...reveal(2)}>
            {segmented("Góc", ANGLE_OPTIONS, draft.angle, (angle) => update({ angle }))}
          </motion.div>
          <motion.div {...reveal(3)}>
            {segmented("Định dạng", FORMAT_OPTIONS, draft.format, (format) => update({ format }))}
          </motion.div>
          <motion.div {...reveal(4)}>
            <label htmlFor="forge-edit-context" className="mb-1.5 block text-[12px] font-semibold">
              Ngữ cảnh dự án
            </label>
            <input
              id="forge-edit-context"
              maxLength={FORGE_EDIT_CONTEXT_MAX}
              readOnly={locked}
              value={draft.context}
              onChange={(e) => update({ context: e.target.value })}
              data-ring="wrapper"
              placeholder="Tuỳ chọn"
              className={INPUT}
            />
          </motion.div>

          <div aria-live="polite" className="flex shrink-0 flex-col gap-3 empty:hidden">
            {view.kind === "loading" && (
              <div className={BOX}>
                <b className="mb-1.5 block text-[13px]">Đang tạo prompt</b>
                {["w-3/5", "w-full", "w-4/5"].map((w) => (
                  <div key={w} className={`my-2 h-[11px] animate-pulse rounded-md bg-surface motion-reduce:animate-none ${w}`} />
                ))}
              </div>
            )}
            {view.kind === "success" && (
              <div className={BOX}>
                <b className="mb-1.5 flex items-center gap-1.5 text-[13px] text-[var(--mrev-ok)]">
                  <Check className="h-[15px] w-[15px]" />
                  Đã tạo prompt{view.offline ? " (bản ngoại tuyến)" : ""}
                </b>
                <pre
                  tabIndex={0}
                  className="thin-scroll max-h-[260px] overflow-auto whitespace-pre-wrap break-words font-mono text-[11.5px] leading-relaxed"
                >
                  {view.markdown}
                </pre>
              </div>
            )}
            {view.kind === "saved" && (
              <div className={BOX}>
                <b className="mb-1.5 flex items-center gap-1.5 text-[13px] text-[var(--mrev-ok)]">
                  <Check className="h-[15px] w-[15px]" />
                  Đã gửi yêu cầu sửa
                </b>
                Việc chuyển sang &quot;Cần sửa&quot;.
              </div>
            )}
            {view.kind === "error" && (
              <div className={BOX} role="alert">
                <b className="mb-1.5 flex items-center gap-1.5 text-[13px] text-signal">
                  <AlertTriangle className="h-[15px] w-[15px]" />
                  Chưa tạo được prompt
                </b>
                Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại. Ghi chú vẫn còn.
              </div>
            )}
            {saveError && (
              <div className={BOX} role="alert">
                <b className="mb-1.5 flex items-center gap-1.5 text-[13px] text-signal">
                  <AlertTriangle className="h-[15px] w-[15px]" />
                  Chưa gửi được yêu cầu sửa
                </b>
                {saveError}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-hairline px-5 pb-[calc(18px+env(safe-area-inset-bottom))] pt-3.5">
          {view.kind === "success" ? (
            <>
              <button
                type="button"
                onClick={() => void copyPrompt(view.markdown)}
                className="min-h-[44px] rounded-full border border-hairline-strong bg-elevated px-4 text-[13px] font-medium transition-colors hover:border-signal hover:text-signal"
              >
                {copyLabel}
              </button>
              <button
                ref={primaryRef}
                type="button"
                disabled={!canSave || saving}
                onClick={() => void saveRequest()}
                className={PRIMARY}
              >
                <Send className="h-[15px] w-[15px]" />
                {saving ? "Đang gửi…" : "Gửi yêu cầu sửa"}
              </button>
              <p className="w-full text-[11.5px] text-muted">
                {canSave
                  ? 'Yêu cầu sửa lưu ghi chú ở ô "Cần sửa gì?". Prompt dùng để chép.'
                  : "Đang không ghi được. Chép prompt hoặc thử lại sau."}
              </p>
            </>
          ) : view.kind === "saved" ? (
            <button ref={primaryRef} type="button" onClick={onClose} className={PRIMARY}>
              Xong
            </button>
          ) : (
            <>
              <button
                ref={primaryRef}
                type="button"
                disabled={!hasNote || view.kind === "loading"}
                onClick={() => void makePrompt()}
                className={PRIMARY}
              >
                <Send className="h-[15px] w-[15px]" />
                {view.kind === "loading" ? "Đang tạo…" : view.kind === "error" ? "Thử lại" : "Tạo prompt"}
              </button>
              {view.kind === "form" && (
                <p className="w-full text-[11.5px] text-muted">Chưa lưu gì cho đến khi bấm &quot;Gửi yêu cầu sửa&quot;.</p>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
