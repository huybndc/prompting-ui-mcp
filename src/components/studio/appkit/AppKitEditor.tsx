"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useOverlay } from "@/components/overlay/OverlayProvider";
import {
  blockInsertAt,
  dropGap,
  duplicateBlock,
  FORGE_INPUT_LIMIT,
  forgePrompt,
  insertBlock,
  insertBlockAfter,
  moveBlock,
  platformLabel,
  resolveAppKitShortcut,
  SCREEN_NAME_MAX,
  setBlockProp,
  shiftBlock,
  type Kit,
} from "@/lib/appkit";
import { BLOCK_GROUPS, BLOCK_TYPES, BLOCKS, isLinkProp, numberRange, PROP_LABELS, type BlockType } from "@/lib/appkit-blocks";
import { applyPreset, PRESET_NAMES } from "@/lib/appkit-theme";
import { DeviceShell, PREVIEW_SIZE, type BlockEditing } from "./AppPreview";
import type { AppKitStore, AppKitView } from "./useAppKit";

type Drag = { type: BlockType } | { from: number };

const sectionTitle = "font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted";
const field = "w-full rounded-[7px] border border-hairline-strong bg-elevated px-2 py-1.5 text-[13px] text-ink outline-none focus:border-signal";
const segment = (on: boolean) =>
  `whitespace-nowrap rounded-[7px] px-2.5 py-1 text-[12.5px] font-medium transition-colors ${on ? "bg-elevated text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-muted hover:text-ink"}`;

/**
 * Controls that change a block in place in Xem thử (steps, plans, play/pause, tiles) without leaving the screen.
 * The change lives in the preview only: it is never stored and resets when the block is drawn again.
 */
function runPreviewControl(target: Element): boolean {
  const tile = target.closest("[data-flip]");
  if (tile) {
    tile.classList.toggle("ak-flipped");
    return true;
  }
  const control = target.closest("[data-pick]");
  const [group, value] = control?.getAttribute("data-pick")?.split(":") ?? [];
  if (!control || !group || value === undefined) return false;
  control.closest(`[data-picks~="${CSS.escape(group)}"]`)?.setAttribute(`data-${group}`, value);
  return true;
}

/** The device frame, scaled down to fit the stage. */
function Stage({ platform, children, onClick }: { platform: Kit["platform"]; children: React.ReactNode; onClick: (e: React.MouseEvent) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const { width, height } = PREVIEW_SIZE[platform].frame;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(Math.max(0.1, Math.min((el.clientWidth - 28) / width, (el.clientHeight - 28) / height, 1)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height]);
  return (
    <div ref={ref} className="relative min-h-[70dvh] flex-1 overflow-hidden lg:min-h-0">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative shrink-0" style={{ width: width * scale, height: height * scale, visibility: scale ? "visible" : "hidden" }} onClick={onClick}>
          <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${scale})` }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function BlockPanel({ store, kit, view }: { store: AppKitStore; kit: Kit; view: AppKitView }) {
  const { screenIndex, selected } = view;
  const block = selected === null ? undefined : kit.screens[screenIndex].blocks[selected];
  if (!block || selected === null) {
    return (
      <p className="rounded-[8px] border border-dashed border-hairline-strong p-2.5 text-center text-[12px] text-muted">
        {view.mode === "edit" ? "Click một khối trên màn để sửa chữ, số cột, hoặc nơi nó dẫn tới." : "Đang ở chế độ Xem thử."}
      </p>
    );
  }
  const def = BLOCKS[block.type];
  const set = (key: string, value: string | number) => store.edit((k) => setBlockProp(k, screenIndex, selected, key, value));
  const action = "flex-1 whitespace-nowrap rounded-[7px] border border-hairline-strong bg-elevated px-2 py-1.5 text-[12.5px] hover:border-ink/40 disabled:opacity-40";
  return (
    <div>
      <b className="text-[13.5px]">{def.name}</b>
      <span className="font-mono text-[11px] text-muted"> · {block.type}</span>
      {/* Keyed so that picking another block never carries a half-typed value over. */}
      <div key={`${kit.id}:${screenIndex}:${selected}`}>
        {Object.entries(block.props).map(([key, value]) => (
          <label key={key} className="mt-2 block text-[11.5px] text-muted">
            <span className="mb-[3px] block">{PROP_LABELS[key] ?? key}</span>
            {isLinkProp(key) ? (
              <select value={value} onChange={(e) => set(key, e.target.value)} className={field}>
                <option value="">— không —</option>
                {kit.screens.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            ) : typeof value === "number" ? (
              <input
                type="number"
                min={numberRange(block.type, key)[0]}
                max={numberRange(block.type, key)[1]}
                value={value}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  if (e.target.value !== "") set(key, Number(e.target.value));
                }}
                className={field}
              />
            ) : (
              <input value={value} maxLength={200} onChange={(e) => set(key, e.target.value)} className={field} />
            )}
          </label>
        ))}
      </div>
      <div className="mt-2.5 flex gap-1.5">
        <button
          type="button"
          aria-label="Đưa khối lên"
          title="Đưa khối lên (Alt+↑)"
          disabled={selected === 0}
          onClick={() => store.edit((k) => shiftBlock(k, screenIndex, selected, -1))}
          className={action}
        >
          <span className="block leading-tight">↑</span>
          <span className="block font-mono text-[9px] text-muted">Alt+↑</span>
        </button>
        <button
          type="button"
          aria-label="Đưa khối xuống"
          title="Đưa khối xuống (Alt+↓)"
          disabled={selected === kit.screens[screenIndex].blocks.length - 1}
          onClick={() => store.edit((k) => shiftBlock(k, screenIndex, selected, 1))}
          className={action}
        >
          <span className="block leading-tight">↓</span>
          <span className="block font-mono text-[9px] text-muted">Alt+↓</span>
        </button>
        <button type="button" onClick={() => store.edit((k) => duplicateBlock(k, screenIndex, selected))} className={action}>
          Nhân đôi
        </button>
        <button
          type="button"
          title="Xoá khối (Delete)"
          onClick={() => store.removeBlock(screenIndex, selected)}
          className={`${action} text-signal`}
        >
          <span className="block leading-tight">Xoá</span>
          <span className="block font-mono text-[9px] opacity-75">Del</span>
        </button>
      </div>
    </div>
  );
}

export function AppKitEditor({ store, kit, view }: { store: AppKitStore; kit: Kit; view: AppKitView }) {
  const router = useRouter();
  const { toast } = useOverlay();
  const { screenIndex, mode, selected } = view;
  const { theme } = store;
  const drag = useRef<Drag | null>(null);
  const didDragRef = useRef(false);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [renamingIndex, setRenamingIndex] = useState<number | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const renameInputRef = useRef<HTMLInputElement>(null);
  const renameHandledRef = useRef(false);
  const prompt = forgePrompt(kit, theme);

  function startRename(index: number) {
    const target = kit.screens[index];
    if (!target) return;
    setConfirmReset(false);
    renameHandledRef.current = false;
    setRenamingIndex(index);
    setRenameDraft(target.name);
    requestAnimationFrame(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    });
  }

  function commitRename() {
    if (renameHandledRef.current || renamingIndex === null) return;
    renameHandledRef.current = true;
    store.renameScreen(renamingIndex, renameDraft);
    setRenamingIndex(null);
  }

  function cancelRename() {
    renameHandledRef.current = true;
    setRenamingIndex(null);
  }

  function handleConfirmReset() {
    cancelRename();
    setConfirmReset(false);
    store.resetOpenKit();
  }

  function handleRemoveScreen(index: number) {
    cancelRename();
    setConfirmReset(false);
    store.removeScreen(index);
  }

  function sendToForge() {
    try {
      // An empty `specimenIds` releases the specimens an earlier brief attached.
      sessionStorage.setItem("prompting-forge-draft", JSON.stringify({ text: prompt.text, source: "studio", specimenIds: [] }));
    } catch {
      toast("Trình duyệt chặn lưu tạm, chưa chuyển được prompt");
      return;
    }
    router.push("/");
  }

  function endDrag() {
    drag.current = null;
    setDropAt(null);
    if (didDragRef.current) {
      requestAnimationFrame(() => {
        didDragRef.current = false;
      });
    }
  }

  function addBlockFromLibrary(type: BlockType) {
    if (mode !== "edit" || didDragRef.current) return;
    const nextIndex = blockInsertAt(kit.screens[screenIndex].blocks.length, selected);
    store.edit((k) => insertBlockAfter(k, screenIndex, selected, type));
    toast(`Đã thêm khối “${BLOCKS[type].name}”`);
    requestAnimationFrame(() => {
      document.querySelector(`[data-block="${nextIndex}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function gapUnder(e: React.DragEvent<HTMLElement>) {
    const middles = [...e.currentTarget.querySelectorAll(":scope > [data-block]")].map((el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    return dropGap(middles, e.clientY);
  }

  function startDrag(next: Drag, e: React.DragEvent) {
    didDragRef.current = true;
    drag.current = next;
    e.dataTransfer.effectAllowed = "move";
    // Firefox starts a drag only when some data is set.
    e.dataTransfer.setData("text/plain", "type" in next ? next.type : String(next.from));
  }

  const editing: BlockEditing = {
    selected,
    dropAt,
    onSelect: (i) => {
      if (i !== selected) store.select(i);
    },
    onDragStart: (from, e) => startDrag({ from }, e),
    onDragOver: (e) => {
      if (!drag.current) return;
      e.preventDefault();
      setDropAt(gapUnder(e));
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropAt(null);
    },
    onDrop: (e) => {
      const item = drag.current;
      if (!item) return;
      e.preventDefault();
      const gap = gapUnder(e);
      store.edit((k) => ("type" in item ? insertBlock(k, screenIndex, gap, item.type) : moveBlock(k, screenIndex, item.from, gap)));
      endDrag();
      toast("Đã đặt khối");
    },
    onDragEnd: endDrag,
  };

  function onStageClick(e: React.MouseEvent) {
    const target = e.target as Element;
    if (mode === "edit") {
      e.preventDefault();
      const hit = target.closest("[data-block]");
      store.select(hit ? Number(hit.getAttribute("data-block")) : null);
      return;
    }
    if (runPreviewControl(target)) return;
    const id = target.closest("[data-go]")?.getAttribute("data-go");
    const next = kit.screens.findIndex((s) => s.id === id);
    if (next >= 0) store.goToScreen(next);
  }

  // The window listeners are registered once and read the latest handler from here.
  const onKey = useRef<(e: KeyboardEvent, tabbed: boolean) => void>(() => {});
  onKey.current = (e, tabbed) => {
    if (e.defaultPrevented || e.isComposing) return;
    const target = e.target as Element;
    const action = resolveAppKitShortcut({
      key: e.key,
      altKey: e.altKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      repeat: e.repeat,
      mode,
      selected,
      confirmReset,
      inInput: Boolean(target.closest("input, select, textarea, [contenteditable='true'], [role='dialog']")),
      inPaletteBlock: Boolean(target.closest("[data-palette-block]")),
      tabbedOnButton: tabbed && Boolean(target.closest("button, a")),
    });
    if (!action) return;
    e.preventDefault();
    const count = kit.screens.length;
    if (action.type === "dismiss-reset") {
      setConfirmReset(false);
    } else if (action.type === "prev-screen") {
      store.goToScreen((screenIndex + count - 1) % count);
    } else if (action.type === "next-screen") {
      store.goToScreen((screenIndex + 1) % count);
    } else if (action.type === "move-block" && selected !== null) {
      const wasBlockFocused = Boolean(target.closest("[data-block]"));
      const nextIndex = Math.max(0, Math.min(kit.screens[screenIndex].blocks.length - 1, selected + action.delta));
      store.edit((k) => shiftBlock(k, screenIndex, selected, action.delta));
      if (wasBlockFocused) {
        requestAnimationFrame(() => {
          (document.querySelector(`[data-block="${nextIndex}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
        });
      }
    } else if (action.type === "delete-block" && selected !== null) {
      store.removeBlock(screenIndex, selected);
    } else if (action.type === "send-to-forge") {
      sendToForge();
    }
  };

  useEffect(() => {
    let tabbed = false;
    const pointer = () => {
      tabbed = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Tab") tabbed = true;
      onKey.current(e, tabbed);
    };
    window.addEventListener("pointerdown", pointer, true);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", pointer, true);
      window.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:grid lg:grid-cols-[250px_minmax(0,1fr)_300px] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
      <aside className="shrink-0 border-b border-hairline p-3 lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <button type="button" onClick={store.closeKit} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Tất cả App Kit
        </button>
        <h2 className="mt-1.5 text-[16px] font-semibold">{kit.name}</h2>
        <p className="text-[12px] text-muted">
          {kit.category} · {platformLabel(kit.platform)}
        </p>

        {store.pendingUndo?.kind === "reset" ? (
          <div role="status" className="mt-2 flex items-center justify-between gap-2 rounded-[9px] bg-ink px-2.5 py-1.5 text-[12px] text-canvas">
            <span>Đã khôi phục bộ gốc</span>
            <button type="button" onClick={store.undo} className="inline-flex shrink-0 items-center gap-1 font-semibold text-signal hover:underline">
              <RotateCcw className="h-3 w-3" /> Hoàn tác
            </button>
          </div>
        ) : store.isEdited && confirmReset ? (
          <div role="region" aria-label="Xác nhận khôi phục bộ gốc" className="mt-2 rounded-[9px] border border-signal/40 bg-elevated p-2 shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
            <p className="text-[12px] font-medium text-ink">Khôi phục bộ gốc?</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">Mọi sửa ở {kit.name} sẽ quay về bản gốc.</p>
            <div className="mt-2 flex gap-1.5">
              <button
                type="button"
                onClick={handleConfirmReset}
                className="flex-1 rounded-[6px] bg-signal px-2 py-1 text-[11.5px] font-semibold text-white transition-opacity hover:opacity-90"
              >
                Xác nhận
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-[6px] border border-hairline-strong bg-surface px-2 py-1 text-[11.5px] font-medium text-ink hover:border-ink/40"
              >
                Huỷ
              </button>
            </div>
          </div>
        ) : store.isEdited ? (
          <button
            type="button"
            onClick={() => {
              cancelRename();
              setConfirmReset(true);
            }}
            className="mt-2 inline-flex items-center gap-1.5 rounded-[7px] border border-hairline-strong bg-elevated px-2.5 py-1 text-[12px] font-medium text-ink transition-colors hover:border-signal hover:text-signal"
          >
            <RotateCcw className="h-3 w-3" /> Khôi phục bộ gốc
          </button>
        ) : null}

        <div className="mb-1.5 mt-3.5 flex items-center justify-between">
          <span className={sectionTitle}>Màn</span>
          <button
            type="button"
            onClick={() => {
              cancelRename();
              setConfirmReset(false);
              store.addScreen();
            }}
            className="inline-flex items-center gap-0.5 rounded-[6px] border border-hairline-strong bg-elevated px-1.5 py-0.5 font-mono text-[11px] hover:border-signal"
          >
            <Plus className="h-3 w-3" /> Màn
          </button>
        </div>
        <div className="flex flex-col gap-0.5">
          {kit.screens.map((s, i) => {
            const active = i === screenIndex;
            const isLast = kit.screens.length <= 1;
            if (renamingIndex === i) {
              return (
                <div key={s.id} className="flex items-center gap-1 rounded-[8px] border border-signal bg-elevated px-1.5 py-1">
                  <input
                    ref={renameInputRef}
                    value={renameDraft}
                    maxLength={SCREEN_NAME_MAX}
                    aria-label="Tên màn"
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        e.stopPropagation();
                        commitRename();
                      } else if (e.key === "Escape") {
                        e.preventDefault();
                        e.stopPropagation();
                        cancelRename();
                      }
                    }}
                    className="min-w-0 flex-1 bg-transparent px-1 py-0.5 text-[12.5px] text-ink outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Lưu tên màn"
                    title="Lưu (Enter)"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={commitRename}
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-ink text-canvas hover:bg-signal"
                  >
                    <Check className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label="Huỷ đổi tên"
                    title="Huỷ (Esc)"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={cancelRename}
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-surface text-muted hover:text-ink"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            }
            const iconBtn = active
              ? "inline-flex h-5 w-5 items-center justify-center rounded-[5px] bg-canvas/12 text-canvas/85 transition-colors hover:bg-canvas/25 hover:text-canvas disabled:cursor-not-allowed disabled:opacity-30"
              : "inline-flex h-5 w-5 items-center justify-center rounded-[5px] text-muted transition-colors hover:bg-elevated hover:text-ink disabled:cursor-not-allowed disabled:opacity-30";
            return (
              <div
                key={s.id}
                className={`group flex w-full items-center gap-1 rounded-[8px] px-2 py-1 text-[13px] ${active ? "bg-ink text-canvas" : "hover:bg-surface"}`}
              >
                <button
                  type="button"
                  aria-current={active || undefined}
                  onClick={() => store.goToScreen(i)}
                  onDoubleClick={() => startRename(i)}
                  title="Click để mở · double-click để đổi tên"
                  className="min-w-0 flex-1 truncate py-0.5 text-left"
                >
                  {s.name}
                </button>
                <span className={`shrink-0 font-mono text-[10px] opacity-60 ${active ? "" : "group-hover:hidden group-focus-within:hidden"}`}>
                  {s.blocks.length} khối
                </span>
                <span className={`shrink-0 items-center gap-0.5 ${active ? "flex" : "hidden group-hover:flex group-focus-within:flex"}`}>
                  <button
                    type="button"
                    aria-label={`Đổi tên màn ${s.name}`}
                    title="Đổi tên màn"
                    onClick={() => startRename(i)}
                    className={iconBtn}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={isLast}
                    aria-label={isLast ? "Không thể xoá màn cuối cùng" : `Xoá màn ${s.name}`}
                    title={isLast ? "Không thể xoá màn cuối cùng" : "Xoá màn"}
                    onClick={() => handleRemoveScreen(i)}
                    className={`${iconBtn} ${isLast ? "" : active ? "hover:text-signal" : "hover:text-signal"}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              </div>
            );
          })}
        </div>

        {store.pendingUndo?.kind === "remove-screen" && (
          <div role="status" className="mt-2 flex items-center justify-between gap-2 rounded-[9px] bg-ink px-2.5 py-1.5 text-[12px] text-canvas">
            <div className="min-w-0">
              <div className="truncate">Đã xoá “{store.pendingUndo.label}”</div>
              {store.pendingUndo.clearedLinks > 0 && (
                <div className="text-[10.5px] opacity-75">Đã gỡ {store.pendingUndo.clearedLinks} liên kết dẫn tới màn này</div>
              )}
            </div>
            <button type="button" onClick={store.undo} className="inline-flex shrink-0 items-center gap-1 font-semibold text-signal hover:underline">
              <RotateCcw className="h-3 w-3" /> Hoàn tác
            </button>
          </div>
        )}

        <div className="mb-1.5 mt-3.5">
          <p className={sectionTitle}>Thư viện khối</p>
          <p className="mt-0.5 text-[11px] leading-snug text-muted">
            Click hoặc <kbd className="rounded-[4px] border border-hairline-strong bg-elevated px-1 font-mono text-[9.5px] text-ink">Enter</kbd> để thêm · kéo để thả
          </p>
        </div>
        {BLOCK_GROUPS.map((group) => (
          <div key={group}>
            <p className="mb-[5px] mt-2.5 font-mono text-[10.5px] text-muted">{group}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {BLOCK_TYPES.filter((t) => BLOCKS[t].group === group).map((type) => (
                <button
                  key={type}
                  type="button"
                  disabled={mode !== "edit"}
                  draggable={mode === "edit"}
                  onClick={() => addBlockFromLibrary(type)}
                  onDragStart={(e) => startDrag({ type }, e)}
                  onDragEnd={endDrag}
                  data-palette-block={type}
                  title={mode === "edit" ? "Click hoặc Enter để thêm · kéo vào màn để chọn vị trí" : "Chuyển sang Lắp ráp để thêm khối"}
                  className={`group flex touch-manipulation select-none items-center gap-1.5 rounded-[8px] border border-hairline-strong bg-elevated px-2 py-1.5 text-left text-[12px] text-ink outline-none transition-colors ${
                    mode === "edit"
                      ? "cursor-pointer hover:border-signal focus-visible:border-signal focus-visible:ring-2 focus-visible:ring-signal/25 active:scale-[0.98]"
                      : "cursor-not-allowed opacity-50"
                  }`}
                >
                  <i className="h-2.5 w-3.5 shrink-0 rounded-[2px] border border-hairline-strong bg-surface" />
                  <span className="min-w-0 flex-1 leading-snug">{BLOCKS[type].name}</span>
                  {mode === "edit" && (
                    <Plus className="h-3 w-3 shrink-0 text-signal opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </aside>

      <div className="flex min-w-0 shrink-0 flex-col lg:min-h-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-hairline px-3.5 py-2">
          <div className="flex gap-0.5 rounded-[9px] bg-surface p-[3px]" role="group" aria-label="Chế độ">
            {(["edit", "play"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => store.setMode(m)} className={segment(mode === m)}>
                {m === "edit" ? "Lắp ráp" : "Xem thử"}
              </button>
            ))}
          </div>
          <div className="no-scrollbar flex min-w-0 max-w-full gap-0.5 overflow-x-auto rounded-[9px] bg-surface p-[3px] sm:max-w-[520px]" role="group" aria-label="Gu">
            {PRESET_NAMES.map((name) => (
              <button key={name} type="button" aria-pressed={theme.preset === name} onClick={() => store.setTheme(applyPreset(theme, name))} className={segment(theme.preset === name)}>
                {name}
              </button>
            ))}
          </div>
          <span className="ml-auto font-mono text-[11px] text-muted">
            {mode === "edit" ? "Click/kéo thêm · Alt+↑↓ đổi chỗ · Delete xoá" : "Click trong app để đi màn · ← → đổi màn"}
          </span>
        </div>
        <Stage platform={kit.platform} onClick={onStageClick}>
          <DeviceShell kit={kit} screenIndex={screenIndex} theme={theme} editing={mode === "edit" ? editing : undefined} />
        </Stage>
      </div>

      <aside className="flex shrink-0 flex-col gap-2.5 border-t border-hairline p-3 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <p className={sectionTitle}>Khối đang chọn</p>
        <BlockPanel store={store} kit={kit} view={view} />
        {store.pendingUndo?.kind === "remove-block" && (
          <div role="status" className="flex items-center justify-between gap-2 rounded-[9px] bg-ink px-2.5 py-1.5 text-[12px] text-canvas">
            <span className="min-w-0 truncate">Đã xoá khối “{store.pendingUndo.label}”</span>
            <button type="button" onClick={store.undo} className="inline-flex shrink-0 items-center gap-1 font-semibold text-signal hover:underline">
              <RotateCcw className="h-3 w-3" /> Hoàn tác
            </button>
          </div>
        )}
        <p className={`mt-1 ${sectionTitle}`}>Prompt cho cả app</p>
        <div
          tabIndex={0}
          aria-label="Prompt cho cả app"
          className="min-h-[180px] flex-1 overflow-auto whitespace-pre-wrap rounded-[10px] bg-[#16191d] p-2.5 font-mono text-[11.5px] leading-[1.55] text-[#dfe3e8]"
        >
          {prompt.text.split("\n").map((line, i) => (
            <div key={i} className={line.startsWith("## ") ? "text-[#8fb0ff]" : "min-h-[1.55em]"}>
              {line}
            </div>
          ))}
        </div>
        {prompt.shortened && (
          <p className="text-[11.5px] text-signal" role="status">
            {prompt.overLimit
              ? `Prompt dài hơn ${FORGE_INPUT_LIMIT} ký tự, Forge sẽ chỉ nhận phần đầu. Bớt khối hoặc màn.`
              : `Đã bỏ phần chữ trong khối để vừa ${FORGE_INPUT_LIMIT} ký tự của Forge.`}
          </p>
        )}
        <button
          type="button"
          onClick={sendToForge}
          className="inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-ink px-3 py-2.5 text-[13.5px] font-semibold text-canvas transition-colors hover:bg-signal"
        >
          Forge <ArrowRight className="h-4 w-4" /> (click hoặc Enter)
        </button>
      </aside>
    </div>
  );
}
