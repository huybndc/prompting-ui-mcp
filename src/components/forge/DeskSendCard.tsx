"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useIsPresent } from "framer-motion";
import { FileText, Loader2, Send } from "lucide-react";
import { deskConfirmKeyAction } from "@/lib/desk-confirm";
import { deskProjectLabel, newDeskRequestId, type DeskProject } from "@/lib/desk-projects";
import { createClickGuard, openBlankTab, sendAndOpen, type DeskSendOutcome } from "@/lib/desk-send";
import type { DeskAgent } from "@/lib/desk-session";
import type { ForgeAngle } from "@/lib/types";

const AGENTS: { value: DeskAgent; label: string }[] = [
  { value: "claude", label: "Claude (mặc định)" },
  { value: "antigravity", label: "Antigravity" },
  { value: "codex", label: "Codex" },
  { value: "copilot", label: "Copilot" },
];

const SELECT =
  "h-8 min-w-0 max-w-full rounded-full border border-hairline-strong bg-elevated px-3 text-[12.5px] text-ink outline-none focus:border-signal disabled:opacity-50";
const GHOST =
  "rounded-full border border-hairline-strong px-3.5 py-1.5 text-[12px] font-medium text-muted transition-colors hover:text-ink disabled:opacity-50";

function Note({ signal, children }: { signal?: boolean; children: ReactNode }) {
  return (
    <div role="status" className={`rounded-[10px] border px-3.5 py-2.5 text-[12.5px] leading-relaxed ${signal ? "border-signal" : "border-hairline-strong"}`}>
      {children}
    </div>
  );
}

interface DeskSendCardProps {
  markdown: string;
  input: string;
  angle: ForgeAngle;
  projects: DeskProject[];
  /** Name of the project the prompt was forged for, if any. */
  initialProject?: string;
  /** The exact SPEC.md block for the chosen project. */
  preview: (project?: string) => string;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onClose: () => void;
  onPinOnly: (project?: string) => void;
  toast: (message: string) => void;
}

/** Mounted afresh each time the preview opens, so one preview is one request id. */
export function DeskSendCard({ markdown, input, angle, projects, initialProject, preview, busy, onBusyChange, onClose, onPinOnly, toast }: DeskSendCardProps) {
  const [requestId] = useState(() => newDeskRequestId());
  const [projectPath, setProjectPath] = useState(() => projects.find((p) => p.name === initialProject)?.path ?? "");
  const [agent, setAgent] = useState<DeskAgent>("claude");
  const [outcome, setOutcome] = useState<DeskSendOutcome | null>(null);
  const [pinned, setPinned] = useState(false);
  const [guard] = useState(() => createClickGuard());
  const confirmRef = useRef<HTMLButtonElement>(null);
  const mounted = useRef(true);
  // While the closing animation runs the card is still mounted; it must not answer Enter any more.
  const present = useIsPresent();

  const project = projects.find((p) => p.path === projectPath);
  const projectName = project?.name ?? initialProject;
  const popupBlocked = outcome?.kind === "opened" && outcome.popupBlocked;
  const uncertain = outcome?.kind === "not-opened" && outcome.uncertain;
  const canOpen = present && !!project && !busy && !popupBlocked && !uncertain;

  useEffect(() => {
    mounted.current = true;
    const focus = setTimeout(() => confirmRef.current?.focus({ preventScroll: true }), 40);
    return () => {
      mounted.current = false;
      clearTimeout(focus);
    };
  }, []);

  // Called straight from the click: sendAndOpen needs the user gesture for the tab and the clipboard.
  function openSession() {
    if (!project || !canOpen) return;
    void guard(async () => {
      onBusyChange(true);
      setOutcome(null);
      try {
        const next = await sendAndOpen(
          { requestId, markdown, input, angle, project: project.name, projectPath: project.path, agent },
          {
            openTab: () => openBlankTab(window),
            fetch: (...args) => fetch(...args),
            copy: async (text) => navigator.clipboard.writeText(text),
          },
        );
        if (next.kind === "opened" && !next.popupBlocked) {
          toast("Đã mở phiên trong tab mới · đã ghim SPEC.md");
          if (mounted.current) onClose();
          return;
        }
        if (!mounted.current) {
          toast(next.kind === "opened" ? "Đã mở phiên trong Desk" : `Chưa mở phiên: ${next.error}`);
          return;
        }
        if (next.kind === "opened" || next.saved) setPinned(true);
        setOutcome(next);
      } finally {
        onBusyChange(false);
      }
    });
  }

  function pinOnly() {
    if (!pinned) return onPinOnly(projectName);
    toast("Prompt này đã ghim vào SPEC.md");
    onClose();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const action = deskConfirmKeyAction(
        {
          key: e.key,
          shiftKey: e.shiftKey,
          ctrlKey: e.ctrlKey,
          metaKey: e.metaKey,
          altKey: e.altKey,
          isComposing: e.isComposing,
          targetTag: target?.tagName,
          isContentEditable: target?.isContentEditable,
          isConfirmButton: target === confirmRef.current,
        },
        { open: present, sending: busy },
      );
      if (action === "close") {
        e.preventDefault();
        onClose();
      } else if (action === "confirm" && !e.repeat) {
        e.preventDefault();
        openSession();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      role="region"
      aria-label="Xem trước gửi Desk"
      data-testid="desk-preview-card"
      className="mt-3 flex flex-col gap-3 rounded-[14px] border border-hairline-strong bg-canvas p-4 shadow-[0_10px_28px_-18px_rgba(17,19,24,0.22)]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-signal">Xem trước gửi Desk</span>
        <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-[11px] text-muted">
          <FileText className="h-3 w-3" />
          Desk_App/SPEC.md
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 items-center gap-2 text-[11.5px] text-muted">
          <span className="shrink-0">Dự án</span>
          <select
            value={projectPath}
            disabled={busy || popupBlocked}
            onChange={(e) => {
              setProjectPath(e.target.value);
              setOutcome(null);
            }}
            className={`${SELECT} w-[240px]`}
          >
            <option value="">Chọn dự án…</option>
            {projects.map((p) => (
              <option key={p.path} value={p.path}>
                {deskProjectLabel(p)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[11.5px] text-muted">
          Agent
          <select
            value={agent}
            disabled={busy || popupBlocked}
            onChange={(e) => {
              setAgent(e.target.value as DeskAgent);
              setOutcome(null);
            }}
            className={SELECT}
          >
            {AGENTS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!project && <Note>Chọn dự án để mở phiên. Chưa chọn thì vẫn ghim được vào SPEC.md.</Note>}
      {agent === "antigravity" && !outcome && (
        <Note signal>
          <b>Antigravity chạy không hỏi quyền.</b> Prompt gửi đi sẽ được thực hiện ngay trên máy.
        </Note>
      )}
      {outcome?.kind === "not-opened" && (
        <Note signal>
          <b>Chưa mở phiên:</b> {outcome.error}.
          <br />
          {outcome.saved ? "Đã ghim vào SPEC.md" : "Chưa ghim vào SPEC.md"}
          {outcome.copied ? " và copy prompt." : ". Trình duyệt không cho copy prompt."}
        </Note>
      )}
      {outcome?.kind === "opened" && outcome.popupBlocked && (
        <Note signal>
          <b>Đã mở phiên.</b> Trình duyệt chặn tab mới:{" "}
          <a href={outcome.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            Mở phiên trong Desk
          </a>
        </Note>
      )}

      <pre
        data-testid="desk-preview-block"
        className="thin-scroll max-h-[150px] overflow-auto whitespace-pre-wrap break-words rounded-[10px] border border-hairline bg-surface p-3.5 font-mono text-[12px] leading-relaxed text-ink"
      >
        {preview(projectName)}
      </pre>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {popupBlocked ? (
          <button type="button" onClick={onClose} className={GHOST}>
            Đóng
          </button>
        ) : (
          <>
            <button type="button" disabled={busy} onClick={onClose} className={GHOST}>
              Huỷ
            </button>
            <button type="button" disabled={busy} onClick={pinOnly} className={GHOST}>
              Chỉ ghim SPEC
            </button>
            <motion.button
              ref={confirmRef}
              type="button"
              whileTap={{ scale: 0.95 }}
              disabled={!canOpen}
              onClick={openSession}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-canvas transition-colors hover:bg-signal hover:text-white disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {busy ? "Đang gửi…" : outcome?.kind === "not-opened" && !outcome.uncertain ? "Thử lại" : "Gửi và mở phiên"}
            </motion.button>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted">
        <span>Ghim cuối SPEC.md · mở phiên Desk trong tab mới · tự copy bản EN.</span>
        <span className="font-mono text-[10.5px] uppercase tracking-[0.06em]">ESC để đóng</span>
      </div>
    </div>
  );
}
