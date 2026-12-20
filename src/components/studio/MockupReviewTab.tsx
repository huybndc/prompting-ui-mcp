"use client";

import { fetchMockupList } from "./mockup-list";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  FileText,
  Folder,
  Image as ImageIcon,
  ImageOff,
  ListChecks,
  Lock,
  Maximize2,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Wand2,
  WifiOff,
  X,
} from "lucide-react";
import { ForgeEditDrawer, type ForgeEditTarget } from "./ForgeEditDrawer";
import type { StudioTab } from "@/lib/studio-link";
import { buildStudioHref } from "@/lib/studio-link";
import type { MockupAuthStatus } from "@/lib/origin-guard";
import {
  MOCKUP_DEVICE_LABELS,
  formatRelativeAge,
  normalizeVi,
  countWaiting,
  htmlStageIds,
  rememberRecent,
  splitHiddenTasks,
  resolveReviewKeyAction,
  type MockupDevice,
  type MockupFile,
  type MockupTask,
  type MockupTaskStatus,
} from "@/lib/mockups";
import { FRAME_SIZES, defaultFrameChoice, fitScreen, type FrameChoice, type FrameDevice } from "@/lib/mockup-frame";
import { isComparison, replyVariants } from "@/lib/mockup-reply";
import { MockupReply } from "./MockupReply";
import { MockupCleanup } from "./MockupCleanup";
import { HIDE_AFTER_DAYS, dropInDays, isOld } from "@/lib/mockup-cleanup";
import "./MockupReviewTab.css";

type ScopeTab = "open" | "done";
type StatusFilter = "all" | "wait" | "change" | "ok";
type DeviceFilter = "all" | Exclude<MockupDevice, "other">;

interface MockupListResponse {
  open: MockupTask[];
  done: MockupTask[];
  doneCount: number;
  auth: MockupAuthStatus;
  scannedAt: string;
}

interface ToastState {
  key: number;
  msg: string;
  undo?: () => Promise<void>;
}

const QUICK_CHIPS = [
  "Chữ khó đọc",
  "Chật quá",
  "Lệch phong cách app",
  "Thiếu trạng thái",
  "Thiếu iPad / điện thoại",
];

const DEFAULT_RATIO: Record<MockupDevice, [number, number]> = {
  laptop: [1280, 800],
  ipad: [810, 1080],
  phone: [402, 874],
  other: [1280, 800],
};

function StatusPill({ status }: { status: MockupTaskStatus }) {
  if (status === "wait") return <span className="mrev-st wait">Chờ duyệt</span>;
  if (status === "change") {
    return (
      <span className="mrev-st change">
        <Pencil className="h-[11px] w-[11px]" /> Cần sửa
      </span>
    );
  }
  if (status === "ok") {
    return (
      <span className="mrev-st ok">
        <Check className="h-[11px] w-[11px]" /> Đã duyệt
      </span>
    );
  }
  return (
    <span className="mrev-st done">
      <Check className="h-[11px] w-[11px]" /> Đã xong
    </span>
  );
}

function fileUrlOf(file: MockupFile, bust?: number): string {
  // `v` changes when the file changes on disk, so a kept iframe reloads only then.
  const v = `v=${Math.floor(file.mtimeMs)}`;
  return bust ? `/api/mockups/files/${file.id}?${v}&r=${bust}` : `/api/mockups/files/${file.id}?${v}`;
}

function thumbUrl(file: MockupFile, width: 240 | 640) {
  return `/api/mockups/files/${file.id}/thumb?w=${width}&v=${file.mtimeMs}`;
}

function unansweredCount(task: MockupTask): number {
  return task.questions.filter((q) => (q.freeText ? !q.customAnswer.trim() : q.pickedIndex === null)).length;
}

export function MockupReviewTab({
  tabs,
  activeTab,
  onSwitchTab,
  linkedViecId,
  linkedFileId,
  onWaitCountChange,
}: {
  tabs: { id: StudioTab; label: string }[];
  activeTab: StudioTab;
  onSwitchTab: (tab: StudioTab) => void;
  linkedViecId?: string;
  linkedFileId?: string;
  onWaitCountChange?: (count: number) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [doneCount, setDoneCount] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [allOpenTasks, setOpenTasks] = useState<MockupTask[]>([]);
  const { shown: openTasks, hidden: hiddenTasks } = useMemo(() => splitHiddenTasks(allOpenTasks), [allOpenTasks]);
  const [hiddenTaskList, setHiddenTaskList] = useState(false);
  // Report the wait count after render: calling the parent's setState inside an updater breaks React.
  const openWaitCount = openTasks.filter((t) => t.files.length && t.status === "wait").length;
  useEffect(() => {
    onWaitCountChange?.(openWaitCount);
  }, [openWaitCount, onWaitCountChange]);
  const [doneTasks, setDoneTasks] = useState<MockupTask[]>([]);
  const [auth, setAuth] = useState<MockupAuthStatus>({ canWrite: true, via: "loopback" });

  const [scope, setScope] = useState<ScopeTab>("open");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [desktop, setDesktop] = useState(false);
  const [phone, setPhone] = useState(false);
  const [limit, setLimit] = useState(12);
  const [hiddenList, setHiddenList] = useState(false);
  const listEnd = useRef<HTMLDivElement>(null);
  const sheetTouchY = useRef(0);
  useEffect(() => {
    const query = matchMedia("(max-width:699px), (orientation:landscape) and (max-height:500px) and (max-width:950px) and (pointer:coarse)");
    const wide = matchMedia("(min-width:1100px)");
    const update = () => {
      setPhone(query.matches);
      setDesktop(wide.matches);
    };
    update();
    if (query.matches) setStatusFilter("wait");
    query.addEventListener("change", update);
    wide.addEventListener("change", update);
    return () => {
      query.removeEventListener("change", update);
      wide.removeEventListener("change", update);
    };
  }, []);
  const [search, setSearch] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [taskId, setTaskId] = useState<string>(linkedViecId ?? "");
  const [devFilter, setDevFilter] = useState<DeviceFilter>("all");
  const [fileId, setFileId] = useState<string>(linkedFileId ?? "");

  const [detailMobile, setDetailMobile] = useState(false);
  const [sheet, setSheet] = useState<"q" | "change" | "tools" | null>(null);
  const [compose, setCompose] = useState<"file" | "task" | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [zoom, setZoom] = useState(false);
  const [loadedOriginal, setLoadedOriginal] = useState("");
  useEffect(() => { if (!zoom) setLoadedOriginal(""); }, [zoom]);
  const [zoom100, setZoom100] = useState(false);
  // HTML mockups: chosen screen and "whole page" mode are remembered per file while the tab is open
  const [frameChoices, setFrameChoices] = useState<Record<string, FrameChoice>>({});
  const [pageMode, setPageMode] = useState<Record<string, boolean>>({});
  const [htmlFull, setHtmlFull] = useState(false);
  const [showOld, setShowOld] = useState(false);
  const [cleanupOpen, setCleanupOpen] = useState(false);
  const [forgeTarget, setForgeTarget] = useState<ForgeEditTarget | null>(null);

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [brokenFiles, setBrokenFiles] = useState<Record<string, number>>({});
  const [replayTicks, setReplayTicks] = useState<Record<string, number>>({});
  const [naturalSizes, setNaturalSizes] = useState<Record<string, [number, number]>>({});
  const [stageBox, setStageBox] = useState<{ w: number; h: number }>({ w: 800, h: 520 });
  const [zoomBox, setZoomBox] = useState<{ w: number; h: number }>({ w: 1000, h: 680 });

  const [openDocTaskId, setOpenDocTaskId] = useState<string | null>(null);
  const [docCache, setDocCache] = useState<Record<string, { path: string; content: string }[]>>({});
  const [docLoading, setDocLoading] = useState(false);
  const [freeTextDrafts, setFreeTextDrafts] = useState<Record<string, string>>({});

  const stageRef = useRef<HTMLDivElement | null>(null);
  const zbodyRef = useRef<HTMLDivElement | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const noteInputRef = useRef<HTMLTextAreaElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const requestId = useRef(0);
  const lastFetchMs = useRef<number>(0);

  const showToast = useCallback((msg: string, undo?: () => Promise<void>) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    const key = Date.now();
    setToast({ key, msg, undo });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadMockups = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      const seq = ++requestId.current;
      lastFetchMs.current = Date.now();
      try {
        const res = await fetchMockupList(scope);
        const data = (await res.json().catch(() => null)) as (MockupListResponse & { error?: string; code?: string }) | null;
        if (seq !== requestId.current) return;
        if (!res.ok) {
          if (data?.auth) setAuth(data.auth);
          setLoadError(data?.error || `HTTP ${res.status}`);
          setOffline(false);
          return;
        }
        if (!data) throw new Error("Phản hồi rỗng");
        setOpenTasks(data.open);
        setDoneCount(data.doneCount);
        if (scope === "done") setDoneTasks(data.done);
        if (scope === "open" && linkedViecId && !data.open.some(t => t.id === linkedViecId)) setScope("done");
        setAuth(data.auth);
        setLoadError(null);
        setOffline(false);
        setLastSyncedAt(
          new Date(data.scannedAt || Date.now()).toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        );
        const waitCnt = data.open.filter((t) => t.files.length && t.status === "wait").length;
        onWaitCountChange?.(waitCnt);
      } catch {
        if (seq !== requestId.current) return;
        setOffline(true);
        if (!opts?.silent && openTasks.length === 0 && doneTasks.length === 0) {
          setLoadError("Mất kết nối tới máy chủ Prompting.");
        }
      } finally {
        if (seq === requestId.current) setLoading(false);
      }
    },
    [scope, linkedViecId, onWaitCountChange, openTasks.length, doneTasks.length],
  );

  // Initial load + URL query read
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const v = q.get("viec");
    const f = q.get("file");
    if (v) setTaskId(v);
    if (f) setFileId(f);
    // Scroll mobile tab strip so Duyệt mockup is visible
    requestAnimationFrame(() => {
      tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({inline:"center",block:"nearest"});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { void loadMockups(); }, [scope]);

  // Follow external URL changes (Back/Forward / Ctrl+K)
  useEffect(() => {
    if (linkedViecId) setTaskId(linkedViecId);
    if (linkedFileId) setFileId(linkedFileId);
  }, [linkedViecId, linkedFileId]);

  // Reload on focus / visibility & track browser offline/online
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible" && Date.now() - lastFetchMs.current > 3000) {
        void loadMockups({ silent: true });
      }
    };
    const onOnline = () => {
      setOffline(false);
      void loadMockups({ silent: true });
    };
    const onOffline = () => setOffline(true);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setOffline(true);
    }
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [loadMockups]);

  // If linkedViecId is in doneTasks, switch scope automatically
  useEffect(() => {
    if (!taskId) return;
    if (openTasks.some((t) => t.id === taskId)) return;
    if (doneTasks.some((t) => t.id === taskId)) {
      setScope("done");
    }
  }, [taskId, openTasks, doneTasks]);

  const waitCount = useMemo(() => countWaiting(openTasks), [openTasks]);

  useEffect(() => {
    requestAnimationFrame(() => {
      tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({inline:"center",block:"nearest"});
    });
  }, [waitCount, loading]);
  const changeCount = useMemo(() => openTasks.filter((t) => t.status === "change").length, [openTasks]);
  const okCount = useMemo(() => openTasks.filter((t) => t.status === "ok").length, [openTasks]);

  const pool = scope === "open" ? openTasks : doneTasks;

  const filteredPool = useMemo(() => {
    const q = normalizeVi(search);
    return pool.filter((t) => {
      if (scope === "open" && statusFilter !== "all" && (!t.files.length || t.status !== statusFilter)) return false;
      // Old tasks stay out of the list until asked for; search and deep links still reach them.
      if (!q) return showOld || t.id === taskId || !isOld(t);
      return (
        normalizeVi(t.name).includes(q) ||
        normalizeVi(t.project).includes(q) ||
        (t.group ? normalizeVi(t.group).includes(q) : false)
      );
    });
  }, [pool, scope, statusFilter, search, showOld, taskId]);

  const oldCount = useMemo(() => pool.filter((t) => isOld(t)).length, [pool]);

  useEffect(() => setLimit(12), [scope, statusFilter, search]);
  useEffect(() => {
    if (!phone || !listEnd.current || limit >= filteredPool.length) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setLimit(n => n + 12);
    }, {root:listEnd.current.parentElement, rootMargin:"0px 0px 80px"});
    observer.observe(listEnd.current);
    return () => observer.disconnect();
  }, [phone, limit, filteredPool.length, loading, detailMobile]);
  const listedTasks = useMemo(() => phone ? filteredPool.slice(0, limit) : filteredPool, [phone, filteredPool, limit]);
  const topLevelTasks = useMemo(() => listedTasks.filter((t) => !t.group), [listedTasks]);

  const groupedTasks = useMemo(() => {
    const map = new Map<string, MockupTask[]>();
    for (const t of listedTasks) {
      if (!t.group) continue;
      const arr = map.get(t.group) ?? [];
      arr.push(t);
      map.set(t.group, arr);
    }
    return [...map.entries()].map(([name, tasks]) => ({ name, tasks }));
  }, [listedTasks]);

  const flatVisibleTasks = useMemo(() => {
    const autoOpenGroups = Boolean(search.trim()) || statusFilter !== "all";
    const out = [...topLevelTasks];
    for (const g of groupedTasks) {
      if (autoOpenGroups || expandedGroups[`${scope}::${g.name}`]) {
        out.push(...g.tasks);
      }
    }
    return out;
  }, [topLevelTasks, groupedTasks, expandedGroups, scope, search, statusFilter]);

  const activeTask = useMemo(() => {
    return pool.find((t) => t.id === taskId) ?? topLevelTasks[0] ?? filteredPool[0] ?? null;
  }, [pool, taskId, topLevelTasks, filteredPool]);

  const visibleFiles = useMemo(() => {
    if (!activeTask) return [];
    if (devFilter === "all") return activeTask.files;
    return activeTask.files.filter((f) => f.device === devFilter);
  }, [activeTask, devFilter]);

  const curFile = useMemo(() => {
    if (visibleFiles.length === 0) return null;
    return visibleFiles.find((f) => f.id === fileId) ?? visibleFiles[0];
  }, [visibleFiles, fileId]);

  const curFileIndex = curFile ? visibleFiles.findIndex((f) => f.id === curFile.id) : -1;

  // HTML iframes stay mounted (max 4) and are only hidden, so switching back does not reload them.
  const [recentHtml, setRecentHtml] = useState<string[]>([]);
  const [htmlStages, setHtmlStages] = useState<string[]>([]);
  const fileById = useMemo(() => {
    const map = new Map<string, MockupFile>();
    for (const t of pool) for (const f of t.files) map.set(f.id, f);
    return map;
  }, [pool]);
  const curHtmlId = curFile?.type === "html" ? curFile.id : null;
  const nextFile = curFileIndex >= 0 ? visibleFiles[curFileIndex + 1] : undefined;
  const nextHtmlId = nextFile?.type === "html" ? nextFile.id : null;
  const recentNow = curHtmlId ? rememberRecent(recentHtml, curHtmlId) : recentHtml;
  const stageIds = htmlStageIds(htmlStages, recentNow, curHtmlId, nextHtmlId).filter((id) => fileById.has(id));
  const stageKey = stageIds.join(",");
  const recentKey = recentNow.join(",");
  useEffect(() => {
    setRecentHtml((p) => (p.join(",") === recentKey ? p : recentKey ? recentKey.split(",") : []));
    setHtmlStages((p) => (p.join(",") === stageKey ? p : stageKey ? stageKey.split(",") : []));
  }, [recentKey, stageKey]);

  // Sync URL whenever activeTask / curFile settles
  useEffect(() => {
    if (loading || !activeTask) return;
    const nextHref = buildStudioHref({
      tab: "review",
      viecId: activeTask.id,
      fileId: curFile?.id,
    });
    const curPath = `${location.pathname}${location.search}`;
    if (curPath !== nextHref) {
      history.replaceState(null, "", nextHref);
    }
  }, [loading, activeTask, curFile]);

  // Measure stage box & zoom box for crisp device fitting
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const cs = getComputedStyle(el);
      const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      setStageBox({
        w: Math.max(120, el.clientWidth - padX),
        h: Math.max(120, el.clientHeight - padY),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [loading, loadError, activeTask?.id, curFile?.id, detailMobile]);

  useEffect(() => {
    if (!zoom) return;
    const el = zbodyRef.current;
    if (!el) return;
    const update = () => {
      const pad = window.innerWidth < 700 ? 0 : 112;
      setZoomBox({
        w: Math.max(120, el.clientWidth - pad),
        h: Math.max(120, el.clientHeight - 16),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [zoom]);

  const focusReply = useRef<((field: "approve" | "open-change") => void) | null>(null);
  const paired = activeTask && replyVariants(activeTask).every(Boolean);
  const isReadOnly = Boolean(activeTask?.done);
  const writeLocked = isReadOnly || offline || !auth.canWrite || busy;

  const replaceTaskInState = useCallback(
    (updated: MockupTask) => {
      const updater = (list: MockupTask[]) => list.map((t) => (t.id === updated.id ? updated : t));
      if (updated.done) {
        setDoneTasks(updater);
      } else {
        setOpenTasks(updater);
      }
    },
    [onWaitCountChange],
  );

  async function setTaskHidden(task: MockupTask, hidden: boolean) {
    setBusy(true);
    try {
      const res = await fetch(`/api/mockups/${task.id}/hidden`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hidden }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      replaceTaskInState(data.task);
      if (hidden) showToast("Đã ẩn việc " + task.name, () => setTaskHidden(task, false));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Chưa lưu được trạng thái việc.");
    } finally {
      setBusy(false);
    }
  }

  async function setHidden(file: MockupFile, hidden: boolean) {
    setBusy(true);
    try {
      const res = await fetch(`/api/mockups/files/${file.id}/hidden`, {
        method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({hidden})
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      replaceTaskInState(data.task);
      if (hidden) showToast("Đã ẩn " + file.code + " - file gốc vẫn còn", () => setHidden(file, false));
      else setFileId(file.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Chưa lưu được trạng thái file.");
    } finally {
      setBusy(false);
    }
  }

  const selectTask = useCallback((t: MockupTask, openMobileDetail = false) => {
    setTaskId(t.id);
    setDevFilter("all");
    setFileId(t.files[0]?.id ?? "");
    setCompose(null);
    setActionError(null);
    setOpenDocTaskId(null);
    if (openMobileDetail) setDetailMobile(true);
  }, []);

  const stepFile = useCallback(
    (delta: -1 | 1) => {
      if (visibleFiles.length === 0) return;
      const nextIdx = Math.max(0, Math.min(visibleFiles.length - 1, curFileIndex + delta));
      const next = visibleFiles[nextIdx];
      if (next && next.id !== curFile?.id) {
        setFileId(next.id);
        setCompose(null);
        setActionError(null);
      }
    },
    [visibleFiles, curFileIndex, curFile?.id],
  );

  const stepTask = useCallback(
    (delta: -1 | 1) => {
      if (flatVisibleTasks.length === 0) return;
      const idx = activeTask ? flatVisibleTasks.findIndex((t) => t.id === activeTask.id) : -1;
      const nextIdx = idx === -1 ? 0 : Math.max(0, Math.min(flatVisibleTasks.length - 1, idx + delta));
      const next = flatVisibleTasks[nextIdx];
      if (next && next.id !== activeTask?.id) {
        selectTask(next, false);
      }
    },
    [flatVisibleTasks, activeTask, selectTask],
  );

  const runApproval = useCallback(
    async (targetFile: MockupFile, targetTask: MockupTask, approve: boolean, isUndo = false) => {
      setBusy(true);
      setActionError(null);
      try {
        const res = await fetch(`/api/mockups/files/${targetFile.id}/approve`, {
          method: approve ? "POST" : "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ expectedName: targetFile.name }),
        });
        const data = (await res.json().catch(() => null)) as {
          task?: MockupTask;
          file?: MockupFile;
          error?: string;
          code?: string;
        } | null;

        if (!res.ok || !data?.task || !data?.file) {
          if (res.status === 409) {
            void loadMockups({ silent: true });
          }
          setActionError(data?.error || `HTTP ${res.status}`);
          return;
        }

        const updatedTask = data.task;
        const updatedFile = data.file;
        replaceTaskInState(updatedTask);
        setFileId(updatedFile.id);

        if (isUndo) {
          showToast("Đã hoàn tác");
        } else if (approve) {
          const left = unansweredCount(updatedTask);
          showToast(`Đã duyệt ${updatedFile.code}${left ? ` - còn ${left} câu chưa chốt` : ""}`, async () => {
            await runApproval(updatedFile, updatedTask, false, true);
          });
        } else {
          showToast(`Đã bỏ duyệt ${updatedFile.code}`, async () => {
            await runApproval(updatedFile, updatedTask, true, true);
          });
        }
      } catch {
        setOffline(true);
        setActionError("Không kết nối được tới máy chủ. Tên file giữ nguyên.");
      } finally {
        setBusy(false);
      }
    },
    [loadMockups, replaceTaskInState, showToast],
  );

  const handleApprove = useCallback(() => {
    if (!activeTask || !curFile || writeLocked || curFile.approved) return;
    void runApproval(curFile, activeTask, true);
  }, [activeTask, curFile, writeLocked, runApproval]);

  const handleUnapprove = useCallback(() => {
    if (!activeTask || !curFile || writeLocked || !curFile.approved) return;
    void runApproval(curFile, activeTask, false);
  }, [activeTask, curFile, writeLocked, runApproval]);

  const openChangeComposer = useCallback(() => {
    if (writeLocked) return;
    setZoom(false);
    setCompose("file");
    if (typeof window !== "undefined" && window.innerWidth < 1100) {
      setSheet("change");
    }
    setTimeout(() => noteInputRef.current?.focus(), 20);
  }, [writeLocked]);

  // The target is a snapshot: a reload behind the drawer must not move the note to another file.
  const openForgeEditor = useCallback(() => {
    if (!activeTask || !curFile || writeLocked) return;
    setCompose(null);
    setSheet(null);
    setForgeTarget({
      taskId: activeTask.id,
      taskName: activeTask.name,
      project: activeTask.project,
      fileName: curFile.name,
      fileCode: curFile.code,
    });
  }, [activeTask, curFile, writeLocked]);

  const draftKey = activeTask && curFile ?`${activeTask.id}|${compose === "task" ? "*" : curFile.name}` : "";
  const currentDraft = draftKey ? drafts[draftKey] ?? "" : "";

  const sendChangeRequest = useCallback(async () => {
    if (!activeTask || !curFile || !compose || writeLocked) return;
    const key = `${activeTask.id}|${compose === "task" ? "*" : curFile.name}`;
    const text = (drafts[key] ?? "").trim();
    if (!text) return;

    setBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/mockups/${activeTask.id}/requests`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          scope: compose,
          fileName: compose === "file" ? curFile.name : undefined,
          text,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        task?: MockupTask;
        request?: { id: string };
        error?: string;
      } | null;
      if (!res.ok || !data?.task || !data.request) {
        setActionError(data?.error || `HTTP ${res.status}`);
        return;
      }
      const reqId = data.request.id;
      const tId = activeTask.id;
      replaceTaskInState(data.task);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setCompose(null);
      setSheet(null);
      showToast("Đã gửi yêu cầu sửa", async () => {
        const undoRes = await fetch(`/api/mockups/${tId}/requests`, {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ requestId: reqId }),
        });
        const undoData = (await undoRes.json().catch(() => null)) as { task?: MockupTask } | null;
        if (undoRes.ok && undoData?.task) {
          replaceTaskInState(undoData.task);
          setDrafts((prev) => ({ ...prev, [key]: text }));
          showToast("Đã hoàn tác");
        }
      });
    } catch {
      setOffline(true);
      setActionError("Không gửi được yêu cầu sửa.");
    } finally {
      setBusy(false);
    }
  }, [activeTask, curFile, compose, writeLocked, drafts, replaceTaskInState, showToast]);

  const handlePickOption = useCallback(
    async (task: MockupTask, questionId: string, optionIndex: number, currentPicked: number | null) => {
      if (writeLocked) return;
      const nextIndex = currentPicked === optionIndex ? null : optionIndex;
      setBusy(true);
      try {
        const res = await fetch(`/api/mockups/${task.id}/answers`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ questionId, optionIndex: nextIndex }),
        });
        const data = (await res.json().catch(() => null)) as { task?: MockupTask; error?: string } | null;
        if (res.ok && data?.task) {
          replaceTaskInState(data.task);
        } else {
          setActionError(data?.error || "Không lưu được lựa chọn.");
        }
      } catch {
        setOffline(true);
      } finally {
        setBusy(false);
      }
    },
    [writeLocked, replaceTaskInState],
  );

  const handleSaveFreeText = useCallback(
    async (task: MockupTask, questionId: string, value: string) => {
      if (writeLocked) return;
      setBusy(true);
      try {
        const res = await fetch(`/api/mockups/${task.id}/answers`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ questionId, optionIndex: null, customAnswer: value }),
        });
        const data = (await res.json().catch(() => null)) as { task?: MockupTask } | null;
        if (res.ok && data?.task) {
          replaceTaskInState(data.task);
          showToast("Đã lưu câu trả lời");
        }
      } catch {
        setOffline(true);
      } finally {
        setBusy(false);
      }
    },
    [writeLocked, replaceTaskInState, showToast],
  );

  const toggleDocPreview = useCallback(
    async (t: MockupTask) => {
      if (openDocTaskId === t.id) {
        setOpenDocTaskId(null);
        return;
      }
      setOpenDocTaskId(t.id);
      if (docCache[t.id]) return;
      setDocLoading(true);
      try {
        const res = await fetch(`/api/mockups/${t.id}`, { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as { docs?: { path: string; content: string }[] } | null;
        if (res.ok && Array.isArray(data?.docs)) {
          setDocCache((prev) => ({ ...prev, [t.id]: data.docs! }));
        }
      } finally {
        setDocLoading(false);
      }
    },
    [openDocTaskId, docCache],
  );

  const triggerUndo = useCallback(() => {
    if (!toast?.undo || busy) return;
    const fn = toast.undo;
    setToast(null);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    void fn();
  }, [toast, busy]);

  // Global keyboard shortcuts (ignores when typing or when Ctrl+K / external dialog is open)
  const keyRef = useRef({
    cleanupOpen,
    compose,
    sheet,
    zoom,
    detailMobile,
    stepFile,
    stepTask,
    handleApprove,
    openChangeComposer,
    sendChangeRequest,
    triggerUndo,
  });
  keyRef.current = {
    cleanupOpen,
    compose,
    sheet,
    zoom,
    detailMobile,
    stepFile,
    stepTask,
    handleApprove,
    openChangeComposer,
    sendChangeRequest,
    triggerUndo,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (keyRef.current.cleanupOpen) {
        if (e.key === "Escape") setCleanupOpen(false);
        return; // the review shortcuts (approve, undo) must not act behind the cleanup view
      }
      const target = e.target as HTMLElement | null;
      const isEditableTarget = Boolean(
        target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable),
      );
      const isButtonTarget = Boolean(target?.closest("button"));
      // External modal = e.g. CommandPalette (Ctrl+K) or FloatingOverlay (not our own zoom/sheet)
      const externalModalOpen = Boolean(document.querySelector('[role="dialog"][aria-modal="true"]:not([data-mrev-modal])'));
      const cur = keyRef.current;

      const action = resolveReviewKeyAction({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        isEditableTarget,
        isButtonTarget,
        externalModalOpen,
        composeOpen: cur.compose !== null,
        zoomOpen: cur.zoom,
      });
      if (!action) return;

      if (action === "escape") {
        e.preventDefault();
        if (cur.zoom) setZoom(false);
        else if (cur.sheet || cur.compose) {
          setSheet(null);
          setCompose(null);
        } else if (isEditableTarget && target && target === searchInputRef.current) {
          setSearch("");
          target.blur();
        } else if (cur.detailMobile) {
          setDetailMobile(false);
        }
        return;
      }

      e.preventDefault();
      if (!cur.zoom && focusReply.current && (action === "approve" || action === "open-change")) {
        focusReply.current(action);
        return;
      }
      switch (action) {
        case "prev-file":
          cur.stepFile(-1);
          break;
        case "next-file":
          cur.stepFile(1);
          break;
        case "prev-task":
          cur.stepTask(-1);
          break;
        case "next-task":
          cur.stepTask(1);
          break;
        case "toggle-zoom":
          setZoom((v) => !v);
          setZoom100(false);
          break;
        case "approve":
          cur.handleApprove();
          break;
        case "open-change":
          cur.openChangeComposer();
          break;
        case "send-change":
          void cur.sendChangeRequest();
          break;
        case "undo":
          cur.triggerUndo();
          break;
        case "dev-all":
          setDevFilter("all");
          break;
        case "dev-laptop":
          setDevFilter("laptop");
          break;
        case "dev-ipad":
          setDevFilter("ipad");
          break;
        case "dev-phone":
          setDevFilter("phone");
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Compute fitted pixel dimensions for stage and zoom
  function mediaDims(f: MockupFile, box: { w: number; h: number }, raw100: boolean, original: boolean): { width: number; height: number } {
    const sizeKey = original ? f.id + "-original" : f.id;
    const [natW, natH] = naturalSizes[sizeKey] ?? naturalSizes[f.id] ?? DEFAULT_RATIO[f.device];
    if (raw100 && f.type === "png") {
      return { width: natW, height: natH };
    }
    const k = Math.max(0.05, Math.min(box.w / natW, box.h / natH, original ? 1 : Number.POSITIVE_INFINITY));
    return { width: Math.round(natW * k), height: Math.round(natH * k) };
  }

  function frameChoiceOf(f: MockupFile): FrameChoice {
    return frameChoices[f.id] ?? defaultFrameChoice(f.device);
  }

  /** The HTML mockup at its real screen size, scaled with CSS. The same tree in both modes keeps the page loaded. */
  function renderHtml(f: MockupFile, inZoom: boolean) {
    const box = inZoom ? zoomBox : stageBox;
    const wholePage = Boolean(pageMode[f.id]);
    const choice = frameChoiceOf(f);
    const fit = fitScreen(box, choice.size, choice.device, inZoom ? zoom100 : htmlFull);
    const bust = replayTicks[f.id];
    const w = wholePage ? Math.round(box.w) : fit.width;
    const h = wholePage ? Math.round(box.h) : fit.height;
    const k = wholePage ? 1 : fit.scale;
    const outerW = wholePage ? w : fit.outerWidth;
    const outerH = wholePage ? h : fit.outerHeight;
    return (
      <div className="mrev-holder" style={{ width: outerW * k, height: outerH * k }}>
        <div
          className={`mrev-frame scaled ${wholePage ? "page" : choice.device} ${f.approved && !inZoom ? "ok" : ""}`}
          style={{ width: outerW, height: outerH, transform: `scale(${k})` }}
        >
          <iframe
            key={`${f.id}-${bust ?? 0}`}
            src={fileUrlOf(f, bust)}
            title={f.displayName}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            style={{ width: w, height: h }}
          />
        </div>
      </div>
    );
  }

  function renderZoomLevel(full: boolean, setFull: (v: boolean) => void, pill: string) {
    return (
      <>
        <button type="button" className={`${pill} ${!full ? "on" : ""}`} aria-pressed={!full} onClick={() => setFull(false)}>
          Vừa khung
        </button>
        <button type="button" className={`${pill} ${full ? "on" : ""}`} aria-pressed={full} onClick={() => setFull(true)}>
          100%
        </button>
      </>
    );
  }

  function renderFrameBar(f: MockupFile, inZoom: boolean) {
    const wholePage = Boolean(pageMode[f.id]);
    const choice = frameChoiceOf(f);
    const full = inZoom ? zoom100 : htmlFull;
    const setFull = inZoom ? setZoom100 : setHtmlFull;
    const fit = fitScreen(inZoom ? zoomBox : stageBox, choice.size, choice.device, full);
    const setChoice = (next: FrameChoice) => setFrameChoices((p) => ({ ...p, [f.id]: next }));
    return (
      <div className="mrev-framebar">
        <div className="mrev-seg" role="group" aria-label="Cách hiển thị">
          {[false, true].map((v) => (
            <button
              key={String(v)}
              type="button"
              className={wholePage === v ? "on" : ""}
              aria-pressed={wholePage === v}
              onClick={() => setPageMode((p) => ({ ...p, [f.id]: v }))}
            >
              {v ? "Toàn trang" : "Khung máy"}
            </button>
          ))}
        </div>
        {!wholePage && (
          <>
            <div className="mrev-seg" role="group" aria-label="Loại máy">
              {(Object.keys(FRAME_SIZES) as FrameDevice[])
                .sort((x, y) => ["phone", "ipad", "laptop"].indexOf(x) - ["phone", "ipad", "laptop"].indexOf(y))
                .map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={choice.device === d ? "on" : ""}
                    aria-pressed={choice.device === d}
                    onClick={() => setChoice({ device: d, size: FRAME_SIZES[d][0].value })}
                  >
                    {MOCKUP_DEVICE_LABELS[d]}
                  </button>
                ))}
            </div>
            <select
              className="mrev-size"
              aria-label="Cỡ máy"
              value={choice.size}
              onChange={(e) => setChoice({ device: choice.device, size: e.target.value })}
            >
              {FRAME_SIZES[choice.device].map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <span className="mrev-framebar-zoom">
              <span className="mrev-seg">{renderZoomLevel(full, setFull, "")}</span>
              <span className="mrev-sub">
                Mockup thấy màn <b>{choice.size.replace("x", "×")}</b>, đang hiển thị <b>{Math.round(fit.scale * 100)}%</b>
              </span>
            </span>
          </>
        )}
      </div>
    );
  }

  function renderThumbHtml(f: MockupFile) {
    if (phone) return <span className="mrev-thumb-ph">HTML</span>;
    const [w, h] = defaultFrameChoice(f.device).size.split("x").map(Number);
    return (
      <span className="mrev-thumb-html" aria-hidden="true">
        <iframe
          src={fileUrlOf(f, replayTicks[f.id])}
          title=""
          tabIndex={-1}
          loading="lazy"
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          style={{ width: w, height: h, transform: `scale(${78 / w})` }}
        />
      </span>
    );
  }

  function renderMedia(f: MockupFile, inZoom: boolean) {
    if (f.type === "html") return renderHtml(f, inZoom);
    const choice = frameChoiceOf(f);
    const frame = fitScreen(stageBox, choice.size, choice.device, htmlFull);
    const comparison = isComparison(f.name, naturalSizes[f.id]);
    const framed = phone && !comparison && !inZoom && !pageMode[f.id];
    const box = framed ? { w: frame.width * frame.scale, h: frame.height * frame.scale } : stageBox;
    const inset = comparison || phone ? 0 : frame.pad * 2;
    const dims = mediaDims(f, inZoom ? zoomBox : { w: box.w - inset, h: box.h - inset }, inZoom && zoom100, inZoom);
    const bust = replayTicks[f.id];
    const src = fileUrlOf(f, bust);

    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={`${f.id}-${bust ?? 0}`}
        src={src}
        alt={f.displayName}
        style={{ width: dims.width, height: dims.height }}
        onLoad={(e) => {
          const img = e.currentTarget;
          if (inZoom && phone) setLoadedOriginal(f.id);
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            setNaturalSizes((prev) => {
              const sizeKey = inZoom ? f.id + "-original" : f.id;
              const ex = prev[sizeKey];
              if (ex && ex[0] === img.naturalWidth && ex[1] === img.naturalHeight) return prev;
              return { ...prev, [sizeKey]: [img.naturalWidth, img.naturalHeight] };
            });
          }
        }}
        onError={() => {
          setBrokenFiles((prev) => ({ ...prev, [f.id]: (prev[f.id] ?? 0) + 1 }));
        }}
      />
    );
  }

  function renderApproveButton(f: MockupFile, extraClass = "") {
    if (f.approved) {
      return (
        <button
          type="button"
          className={`mrev-pill ${extraClass}`}
          disabled={writeLocked}
          onClick={handleUnapprove}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Bỏ duyệt
        </button>
      );
    }
    return (
      <button
        type="button"
        className={`mrev-pill primary ${extraClass}`}
        disabled={writeLocked || loading}
        onClick={handleApprove}
      >
        <Check className="h-3.5 w-3.5" />
        <span>
          Duyệt<span className="mrev-long">&nbsp;file này</span>
        </span>
        {!desktop && <kbd>D</kbd>}
      </button>
    );
  }

  function renderComposer(t: MockupTask, f: MockupFile) {
    return (
      <>
        <div className="mrev-seg full">
          <button
            type="button"
            className={compose === "file" ? "on" : ""}
            onClick={() => setCompose("file")}
          >
            File này ({f.code})
          </button>
          <button
            type="button"
            className={compose === "task" ? "on" : ""}
            onClick={() => setCompose("task")}
          >
            Cả việc
          </button>
        </div>
        <textarea
          ref={noteInputRef}
          rows={4}
          className="mrev-textarea"
          value={currentDraft}
          onChange={(e) => {
            const val = e.target.value;
            setDrafts((prev) => ({ ...prev, [draftKey]: val }));
          }}
          placeholder="Cần sửa gì? Viết ngắn, mỗi ý một dòng."
          aria-label="Ghi chú yêu cầu sửa"
        />
        <div className="mrev-chips">
          {QUICK_CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              className="mrev-chip"
              onClick={() => {
                setDrafts((prev) => {
                  const cur = prev[draftKey] ?? "";
                  return { ...prev, [draftKey]: (cur ? cur.replace(/\n?$/, "\n") : "") + c };
                });
                noteInputRef.current?.focus();
              }}
            >
              + {c}
            </button>
          ))}
        </div>
        <div className="mrev-two">
          <button
            type="button"
            className="mrev-pill"
            onClick={() => {
              setCompose(null);
              setSheet(null);
            }}
          >
            Huỷ <kbd>Esc</kbd>
          </button>
          <button
            type="button"
            className="mrev-pill primary"
            disabled={!currentDraft.trim() || writeLocked}
            onClick={() => void sendChangeRequest()}
          >
            Gửi yêu cầu <kbd>⌘↵</kbd>
          </button>
        </div>
        <p className="mrev-sub">Nháp giữ riêng cho từng file. Không đổi tên file nào.</p>
      </>
    );
  }

  function renderQuestions(t: MockupTask) {
    if (t.questions.length === 0) {
      return <p className="mrev-sub">Ghi chú không có mục &quot;Chờ bạn chọn&quot;.</p>;
    }
    return t.questions.map((q) => {
      if (q.freeText) {
        const draftKeyQ = `${t.id}::${q.id}`;
        const val = freeTextDrafts[draftKeyQ] ?? q.customAnswer;
        return (
          <div key={q.id} className="mrev-q">
            <b>
              {q.index}. {q.title}
            </b>
            <p className="mrev-sub">{q.rawText}</p>
            <div className="flex gap-1.5">
              <input
                value={val}
                disabled={writeLocked}
                onChange={(e) => setFreeTextDrafts((p) => ({ ...p, [draftKeyQ]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSaveFreeText(t, q.id, val);
                  }
                }}
                placeholder="Ghi lựa chọn của bạn…"
                className="min-w-0 flex-1 rounded-[10px] border border-hairline-strong bg-canvas px-2.5 py-1.5 text-[12px] outline-none focus:border-signal"
              />
              <button
                type="button"
                className="mrev-pill sm"
                disabled={writeLocked}
                onClick={() => void handleSaveFreeText(t, q.id, val)}
              >
                Lưu
              </button>
            </div>
          </div>
        );
      }

      return (
        <div key={q.id} className="mrev-q">
          <b>
            {q.index}. {q.title}
          </b>
          {q.options.map((opt, idx) => {
            const on = q.pickedIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                className={`mrev-opt ${on ? "on" : ""}`}
                aria-pressed={on}
                disabled={writeLocked}
                onClick={() => void handlePickOption(t, q.id, idx, q.pickedIndex)}
              >
                <i />
                <span>
                  {opt.label}
                  {opt.recommended && <span className="mrev-rec">đề xuất</span>}
                </span>
              </button>
            );
          })}
        </div>
      );
    });
  }

  function renderTaskRow(t: MockupTask) {
    const active = activeTask?.id === t.id;
    const firstPng = t.files.find((f) => f.type === "png");
    return (
      <div key={t.id} className="mrev-task-wrap">
      <button
        type="button"
        className={`mrev-task ${active ? "on" : ""}`}
        onClick={() => selectTask(t, true)}
      >
        {firstPng ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbUrl(firstPng, 240)}
            alt=""
            loading="lazy"
            decoding="async"
            className="mrev-task-th"
          />
        ) : (
          <span className="mrev-task-th">{(t.files[0]?.type ?? "FILE").toUpperCase()}</span>
        )}
        <span className="mrev-task-tx">
          <b>{t.name}</b>
          <em>
            {t.project} - {t.files.length} file - {t.done ? "trong Completed" : formatRelativeAge(t.latestMtimeMs)}
          </em>
          <StatusPill status={t.status} />
          {isOld(t) && dropInDays(t) !== null && <em>Chưa chọn bản, còn {dropInDays(t)} ngày sẽ tự bỏ</em>}
        </span>
      </button>
      {!t.done && (
        <button
          type="button"
          className="mrev-task-x"
          aria-label={"Ẩn việc " + t.name}
          title="Ẩn việc khỏi hàng duyệt (file gốc vẫn còn)"
          disabled={busy || !auth.canWrite}
          onClick={() => void setTaskHidden(t, true)}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      </div>
    );
  }

  const deviceCount = (d: DeviceFilter) => {
    if (!activeTask) return 0;
    if (d === "all") return activeTask.files.length;
    return activeTask.files.filter((f) => f.device === d).length;
  };

  return (
    <div className={`mrev ${phone && detailMobile ? "mrev-full-phone" : ""}`} data-testid="mockup-review-root">
      {offline && (
        <div className="mrev-banner" role="alert">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>
            Mất kết nối tới máy Windows.
            {lastSyncedAt ? ` Đang hiện bản đọc lúc ${lastSyncedAt}, tạm khoá duyệt.` : " Tạm khoá duyệt."}
          </span>
          <button type="button" onClick={() => void loadMockups()}>
            Thử lại
          </button>
        </div>
      )}

      {!offline && !auth.canWrite && (
        <div className="mrev-banner" role="status">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>{auth.reason || "Chỉ xem qua remote."}</span>
        </div>
      )}

      <div className={`mrev-shell ${detailMobile ? "detail" : ""}`}>
        {/* Left rail: task list */}
        <aside className="mrev-rail" aria-label="Danh sách việc mockup">
          <div className="mrev-seg full" role="tablist" aria-label="Phạm vi việc">
            <button
              type="button"
              role="tab"
              aria-selected={scope === "open"}
              className={scope === "open" ? "on" : ""}
              onClick={() => {
                setScope("open");
                setStatusFilter("all");
                setCompose(null);
                setDetailMobile(false);
                if (openTasks[0]) {
                  setTaskId(openTasks[0].id);
                  setFileId(openTasks[0].files[0]?.id ?? "");
                }
              }}
            >
              Đang làm <span className="mrev-n">{loading || loadError ? "–" : openTasks.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scope === "done"}
              className={scope === "done" ? "on" : ""}
              onClick={() => {
                setScope("done");
                setStatusFilter("all");
                setCompose(null);
                setDetailMobile(false);
                if (doneTasks[0]) {
                  setTaskId(doneTasks[0].id);
                  setFileId(doneTasks[0].files[0]?.id ?? "");
                }
              }}
            >
              Đã xong <span className="mrev-n">{loading || loadError ? "–" : doneCount}</span>
            </button>
          </div>

          <label className="mrev-search">
            <Search className="h-3.5 w-3.5 shrink-0" />
            <input
              ref={searchInputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm việc…"
              aria-label="Tìm việc"
            />
          </label>

          {scope === "open" && (
            <div className="mrev-chips">
              {(
                [
                  ["all", "Tất cả", openTasks.length],
                  ["wait", "Chờ duyệt", waitCount],
                  ["change", "Cần sửa", changeCount],
                  ["ok", "Đã duyệt", okCount],
                ] as const
              ).map(([id, label, cnt]) => (
                <button
                  key={id}
                  type="button"
                  className={`mrev-chip ${statusFilter === id ? "on" : ""}`}
                  onClick={() => setStatusFilter(id)}
                >
                  {label} <span className="mrev-n">{loading || loadError ? "" : cnt}</span>
                </button>
              ))}
            </div>
          )}

          <p className="mrev-cap">{scope === "open" ? (statusFilter === "wait" ? "Chờ duyệt - mới nhất trước" : "Việc - mới nhất trước") : "Completed - chỉ xem"}</p>

          {scope === "open" && hiddenTasks.length > 0 && <details className="mrev-hidden" open={hiddenTaskList} onToggle={e => setHiddenTaskList(e.currentTarget.open)}>
            <summary>Đã ẩn {hiddenTasks.length} việc - {hiddenTaskList ? "Thu lại" : "Hiện"}</summary>
            {hiddenTaskList && hiddenTasks.map(t => <button className="mrev-link block" key={t.id} disabled={busy || !auth.canWrite} onClick={() => void setTaskHidden(t, false)}>Hiện {t.name}</button>)}
          </details>}
          {pool.some(t => t.hiddenFiles?.length) && <details className="mrev-hidden" open={hiddenList} onToggle={e => setHiddenList(e.currentTarget.open)}>
            <summary>Đã ẩn {pool.reduce((sum,t) => sum + (t.hiddenFiles?.length ?? 0), 0)} file - {hiddenList ? "Thu lại" : "Hiện"}</summary>
            {hiddenList && pool.flatMap(t => (t.hiddenFiles ?? []).map(f => <button className="mrev-link block" key={f.id} disabled={busy || !auth.canWrite || t.done} onClick={() => void setHidden(f,false)}>Hiện {f.displayName}</button>))}
          </details>}
          <div className="mrev-list">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="mrev-task">
                  <div className="mrev-sk" style={{ width: 32, height: 44 }} />
                  <div className="mrev-task-tx">
                    <div className="mrev-sk" style={{ height: 12, width: `${82 - i * 6}%`, margin: "3px 0 8px" }} />
                    <div className="mrev-sk" style={{ height: 10, width: "46%" }} />
                  </div>
                </div>
              ))
            ) : loadError ? (
              <p className="mrev-sub">Chưa có danh sách.</p>
            ) : pool.length === 0 ? (
              <p className="mrev-sub">Không có việc nào trong UI Lab.</p>
            ) : topLevelTasks.length === 0 && groupedTasks.length === 0 ? (
              <p className="mrev-sub">
                Không có việc khớp.{" "}
                <button
                  type="button"
                  className="mrev-link"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                >
                  Xoá bộ lọc
                </button>
              </p>
            ) : (
              <>
                {topLevelTasks.map(renderTaskRow)}
                {groupedTasks.map((g) => {
                  const gKey = `${scope}::${g.name}`;
                  const expanded = Boolean(search.trim()) || statusFilter !== "all" || Boolean(expandedGroups[gKey]);
                  return (
                    <div key={g.name} className="flex flex-col gap-1">
                      <button
                        type="button"
                        className="mrev-group"
                        aria-expanded={expanded}
                        onClick={() => setExpandedGroups((prev) => ({ ...prev, [gKey]: !expanded }))}
                      >
                        <Folder className="h-3.5 w-3.5 shrink-0" />
                        <span className="min-w-0 truncate">{g.name}</span>
                        <span className="mrev-n ml-auto whitespace-nowrap">{g.tasks.length} việc</span>
                        {expanded ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                        )}
                      </button>
                      {expanded && <div className="flex flex-col gap-1 pl-2">{g.tasks.map(renderTaskRow)}</div>}
                    </div>
                  );
                })}
              </>
            )}
            <div ref={listEnd} className="h-px shrink-0" aria-hidden="true" />
            {!loading && !loadError && !search.trim() && oldCount > 0 && (
              <button type="button" className="mrev-link" onClick={() => setShowOld((v) => !v)}>
                {showOld ? "Ẩn việc cũ" : `Hiện ${oldCount} việc cũ từ ${HIDE_AFTER_DAYS} ngày`}
              </button>
            )}
          </div>
          {scope === "done" && (
            <button type="button" className="mrev-pill primary mrev-entry" onClick={() => setCleanupOpen(true)}>
              Dọn dẹp
            </button>
          )}
        </aside>

        {/* Main section */}
        <main className="mrev-main">
          {/* Top toolbar: 6 Studio tabs + device filter + reload */}
          <div className="mrev-bar">
            <div ref={tabsRef} className="mrev-seg mrev-tabs" role="tablist" aria-label="Chế độ Xưởng UI">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === t.id}
                  className={activeTab === t.id ? "on" : ""}
                  onClick={() => onSwitchTab(t.id)}
                >
                  {t.label}
                  {t.id === "review" && !loading && !loadError && waitCount > 0 && (
                    <span className="mrev-badge">{waitCount}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="mrev-seg mrev-devices" aria-label="Lọc thiết bị">
              {(["all", "laptop", "ipad", "phone"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={!activeTask}
                  className={devFilter === d ? "on" : ""}
                  onClick={() => {
                    setDevFilter(d);
                    if (activeTask) {
                      const nextFiles = d === "all" ? activeTask.files : activeTask.files.filter((f) => f.device === d);
                      setFileId(nextFiles[0]?.id ?? "");
                    }
                  }}
                >
                  {MOCKUP_DEVICE_LABELS[d]} <span className="mrev-n">{activeTask ? deviceCount(d) : ""}</span>
                </button>
              ))}
            </div>

            <span className="mrev-bar-sp ml-auto" />
            <button
              type="button"
              className="mrev-rbtn"
              title="Đọc lại UI Lab"
              aria-label="Đọc lại UI Lab"
              onClick={() => void loadMockups()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {/* Phone detail header */}
          {detailMobile && activeTask && (
            <>
              <div className="mrev-phonehead">
                <button type="button" aria-label="Về danh sách" onClick={() => setDetailMobile(false)}>
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="mrev-phonehead-mid">
                  <b>{activeTask.name}</b>
                  <div className="mt-0.5">
                    {curFile?.displayName}
                  </div>
                </div>
                <span>{curFileIndex+1}/{visibleFiles.length}</span>
                <button type="button" aria-label="Tuỳ chọn xem và duyệt" onClick={() => setSheet("tools")}>
                  <Ellipsis className="h-5 w-5" />
                </button>
              </div>
              {actionError && (
                <div className="mrev-phonefail">
                  <div className="mrev-alert" role="alert">
                    <b>
                      <AlertTriangle className="h-3.5 w-3.5" /> Chưa thực hiện được
                    </b>
                    <span>{actionError}</span>
                  </div>
                </div>
              )}
            </>
          )}

          {(!phone || detailMobile) && <div className="mrev-work">
            {/* Center viewer */}
            <div className="mrev-view">
              {loading ? (
                <>
                  <div className="mrev-fhead">
                    <div className="mrev-sk" style={{ height: 14, width: 290, maxWidth: "70%" }} />
                  </div>
                  <div className="mrev-stage">
                    <div className="mrev-sk" style={{ width: "100%", maxWidth: 620, aspectRatio: "16/10", borderRadius: 14 }} />
                  </div>
                  <div className="mrev-strip">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="mrev-sk" style={{ width: 80, height: 54 }} />
                    ))}
                  </div>
                  <p className="mrev-sub pb-3 text-center" role="status">
                    Đang đọc UI Lab…
                  </p>
                </>
              ) : loadError ? (
                <div className="mrev-empty" role="alert">
                  <span className="mrev-empty-ic" style={{ color: "var(--mrev-bad)" }}>
                    <AlertTriangle className="h-5 w-5" />
                  </span>
                  <h3>Không đọc được UI Lab</h3>
                  <p>{loadError}</p>
                  <code>UI Lab - không truy cập được</code>
                  <button type="button" className="mrev-pill primary" onClick={() => void loadMockups()}>
                    <RefreshCw className="h-3.5 w-3.5" /> Thử lại
                  </button>
                </div>
              ) : pool.length === 0 && scope === "open" ? (
                <div className="mrev-empty">
                  <span className="mrev-empty-ic">
                    <CheckCheck className="h-5 w-5" />
                  </span>
                  <h3>Không còn gì chờ duyệt</h3>
                  <p>Khi agent lưu mockup mới vào UI Lab, việc đó tự hiện ở đây.</p>
                  <button
                    type="button"
                    className="mrev-pill"
                    onClick={() => {
                      setScope("done");
                      if (doneTasks[0]) selectTask(doneTasks[0]);
                    }}
                  >
                    Xem việc đã xong <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : !activeTask ? (
                <div className="mrev-empty">
                  <span className="mrev-empty-ic">
                    <Search className="h-5 w-5" />
                  </span>
                  <h3>Không có việc khớp</h3>
                  <button
                    type="button"
                    className="mrev-pill"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("all");
                    }}
                  >
                    Xoá bộ lọc
                  </button>
                </div>
              ) : !curFile ? (
                <div className="mrev-empty">
                  <span className="mrev-empty-ic">
                    <ImageIcon className="h-5 w-5" />
                  </span>
                  <h3>
                    Việc này chưa có file cho {devFilter === "all" ? "thiết bị này" : MOCKUP_DEVICE_LABELS[devFilter]}
                  </h3>
                  <p>Có {activeTask.files.length} file ở thiết bị khác.</p>
                  <button
                    type="button"
                    className="mrev-pill"
                    onClick={() => {
                      setDevFilter("all");
                      setFileId(activeTask.files[0]?.id ?? "");
                    }}
                  >
                    Xem tất cả thiết bị
                  </button>
                </div>
              ) : (
                <>
                  <div className="mrev-fhead">
                    <span className="mrev-tag">{curFile.type.toUpperCase()}</span>
                    <span className="mrev-fhead-name" title={curFile.displayName}>
                      {curFile.displayName}
                    </span>
                    <span className="mrev-n ml-auto">
                      {curFileIndex + 1}/{visibleFiles.length}
                    </span>
                    {curFile.type === "gif" && (
                      <button
                        type="button"
                        className="mrev-pill sm"
                        onClick={() => setReplayTicks((p) => ({ ...p, [curFile.id]: Date.now() }))}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> <span>Phát lại</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="mrev-pill sm"
                      onClick={() => {
                        setZoom(true);
                        setZoom100(false);
                      }}
                    >
                      <Maximize2 className="h-3.5 w-3.5" /> <span>Phóng to</span>
                    </button>
                  </div>

                  {!phone && curFile.type === "html" && renderFrameBar(curFile, false)}

                  <div
                    ref={stageRef}
                    className="mrev-stage"
                    onTouchStart={(e) => {
                      touchStartX.current = e.touches[0]?.clientX ?? null;
                    }}
                    onTouchEnd={(e) => {
                      if (touchStartX.current === null) return;
                      const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                      touchStartX.current = null;
                      if (curFile.type === "html" && htmlFull) return; // dragging pans the full-size frame
                      if (Math.abs(dx) > 50) stepFile(dx < 0 ? 1 : -1);
                    }}
                  >
                    {phone && <span className="mrev-file-status">{curFile.approved ? "Đã duyệt" : curFile.changeRequested ? "Cần sửa" : "Chờ duyệt"}</span>}
                    <button
                      type="button"
                      className="mrev-nav-btn l"
                      disabled={curFileIndex <= 0}
                      aria-label="File trước"
                      onClick={() => stepFile(-1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    {brokenFiles[curFile.id] ? (
                      <div className="mrev-empty" role="alert">
                        <span className="mrev-empty-ic" style={{ color: "var(--mrev-bad)" }}>
                          <ImageOff className="h-5 w-5" />
                        </span>
                        <h3>Không tải được file này</h3>
                        <p>OneDrive có thể chưa tải file về máy Windows.</p>
                        <button
                          type="button"
                          className="mrev-pill"
                          onClick={() => {
                            setBrokenFiles((p) => {
                              const next = { ...p };
                              delete next[curFile.id];
                              return next;
                            });
                            setReplayTicks((p) => ({ ...p, [curFile.id]: Date.now() }));
                          }}
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Tải lại file
                        </button>
                      </div>
                    ) : curFile.type === "html" ? null : (
                      <div
                        className={`mrev-frame ${isComparison(curFile.name, naturalSizes[curFile.id]) ? "comparison" : curFile.device} ${curFile.approved ? "ok" : ""} zoomable`}
                        onClick={() => {
                          setZoom(true);
                          setZoom100(phone && curFile.type === "png");
                        }}
                      >
                        {renderMedia(curFile, false)}
                      </div>
                    )}
                    {stageIds.map((id) => {
                      const f = fileById.get(id)!;
                      const shown = id === curFile.id && !brokenFiles[id];
                      return (
                        <div
                          key={id}
                          className={`mrev-scroll${shown ? "" : " parked"}`}
                          aria-hidden={shown ? undefined : true}
                          inert={!shown}
                        >
                          {renderHtml(f, false)}
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      className="mrev-nav-btn r"
                      disabled={curFileIndex >= visibleFiles.length - 1}
                      aria-label="File sau"
                      onClick={() => stepFile(1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Filmstrip */}
                  <div className="mrev-strip" aria-label="Danh sách file trong việc">
                    {visibleFiles.map((f) => {
                      const on = f.id === curFile.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          className={`mrev-thumb ${on ? "on" : ""}`}
                          title={f.displayName}
                          onClick={() => {
                            setFileId(f.id);
                            setCompose(null);
                            setActionError(null);
                          }}
                        >
                          {f.type === "png" ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={thumbUrl(f, 240)} alt="" loading="lazy" decoding="async" />
                          ) : f.type === "html" ? (
                            renderThumbHtml(f)
                          ) : (
                            <span className="mrev-thumb-ph">{f.type.toUpperCase()}</span>
                          )}
                          <span className="mrev-thumb-no">{f.code}</span>
                          {f.approved ? (
                            <span className="mrev-thumb-ck" aria-label="Đã duyệt">
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                          ) : f.changeRequested ? (
                            <span className="mrev-thumb-ck ch" aria-label="Yêu cầu sửa">
                              <Pencil className="h-2.5 w-2.5" strokeWidth={2.5} />
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Right panel (desktop >=1100px) */}
            <aside className="mrev-panel" aria-label="Quyết định">
              <div className="mrev-pbody">
                {loading ? (
                  <>
                    <div className="mrev-psec">
                      <div className="mrev-sk" style={{ height: 16, width: "75%" }} />
                      <div className="mrev-sk" style={{ height: 38, borderRadius: 999 }} />
                    </div>
                    <div className="mrev-psec">
                      <div className="mrev-sk" style={{ height: 96 }} />
                      <div className="mrev-sk" style={{ height: 96 }} />
                    </div>
                  </>
                ) : !activeTask || !curFile ? (
                  <div className="mrev-psec">
                    <p className="mrev-sub">Chọn một việc để duyệt.</p>
                  </div>
                ) : (
                  <>
                    <div className="mrev-psec">
                      <h2>{activeTask.name}</h2>
                      <p className="mrev-sub">
                        {activeTask.project} - {activeTask.files.length} file -{" "}
                        {activeTask.done ? "trong Completed" : formatRelativeAge(activeTask.latestMtimeMs)}
                      </p>
                      <div>
                        <StatusPill status={activeTask.status} />
                      </div>
                    </div>

                    {desktop && !isReadOnly && auth.canWrite && (
                      <MockupReply ref={focusReply} key={activeTask.id} taskId={activeTask.id} locked={writeLocked}
                        onBusy={setBusy} onUpdate={updated => {
                          replaceTaskInState(updated);
                          const sameFile = updated.files.find(f => f.code === curFile.code);
                          if (sameFile) setFileId(sameFile.id);
                        }} />
                    )}
                    <div className="mrev-psec">
                      {isReadOnly ? (
                        <p className="mrev-sub flex items-center gap-1.5">
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                          Việc đã xong: chỉ xem, không đổi tên file.
                        </p>
                      ) : compose ? (
                        renderComposer(activeTask, curFile)
                      ) : (
                        <>
                          {actionError && (
                            <div className="mrev-alert" role="alert">
                              <b>
                                <AlertTriangle className="h-3.5 w-3.5" /> Chưa duyệt được
                              </b>
                              <span>{actionError}</span>
                              <button
                                type="button"
                                className="mrev-link"
                                onClick={() => {
                                  setActionError(null);
                                  void loadMockups({ silent: true });
                                }}
                              >
                                <RefreshCw className="h-3 w-3" /> Tải lại danh sách
                              </button>
                            </div>
                          )}
                          {!paired && (
                            <div className="mrev-two">
                              {renderApproveButton(curFile)}
                              <button
                                type="button"
                                className="mrev-pill"
                                disabled={writeLocked}
                                onClick={openChangeComposer}
                              >
                                <Pencil className="h-3.5 w-3.5" /> Yêu cầu sửa
                              </button>
                            </div>
                          )}
                          <div className="mrev-two">
                            <button type="button" className="mrev-pill" disabled={writeLocked} onClick={openForgeEditor}>
                              <Wand2 className="h-3.5 w-3.5" /> Sửa bằng Forge
                            </button>
                            <button type="button" className="mrev-pill" disabled={writeLocked} onClick={() => void setHidden(curFile, true)} title="Ẩn file khỏi hàng duyệt, file gốc vẫn còn">
                              <X className="h-3.5 w-3.5" /> Ẩn file
                            </button>
                          </div>
                          {curFile.type === "html" && <p className="mrev-sub">Trong khung vẫn bấm và cuộn thử được.</p>}
                        </>
                      )}
                    </div>

                    {!isReadOnly && (
                      <div className="mrev-psec">
                        <p className="mrev-cap">
                          Cần chốt{" "}
                          {activeTask.questions.length > 0
                            ? `- còn ${unansweredCount(activeTask)}/${activeTask.questions.length}`
                            : ""}
                        </p>
                        {renderQuestions(activeTask)}
                        {activeTask.docPaths.length > 0 && (
                          <div className="flex flex-col gap-1.5 pt-1">
                            <button
                              type="button"
                              className="mrev-link"
                              onClick={() => void toggleDocPreview(activeTask)}
                            >
                              <FileText className="h-3.5 w-3.5 shrink-0" />
                              <span className="break-all">{activeTask.docPaths[0]}</span>
                            </button>
                            {openDocTaskId === activeTask.id && (
                              <div className="mrev-docbox">
                                {docLoading
                                  ? "Đang đọc ghi chú…"
                                  : (docCache[activeTask.id] ?? []).map((d) => d.content).join("\n\n---\n\n") ||
                                    "Không có nội dung."}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {activeTask.log.length > 0 && (
                      <div className="mrev-psec">
                        <p className="mrev-cap">Trao đổi</p>
                        {activeTask.log.map((g) => (
                          <div key={g.id} className="mrev-log">
                            <span>
                              {g.who} - {g.what} - {formatRelativeAge(Date.parse(g.at) || Date.now())}
                            </span>
                            {g.text}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="mrev-keys">
                ← → file - ↑ ↓ việc
                <br />D chọn bản - S ghi chú - Z hoàn tác - 0–3 thiết bị
              </div>
            </aside>
          </div>

          }
          {/* Bottom bar on iPad & phone detail */}
          {!loading && !loadError && activeTask && curFile && (
            <div className="mrev-bottombar">
              {isReadOnly ? (
                <span className="mrev-sub">Việc đã xong: chỉ xem.</span>
              ) : (
                <>
                  {phone ? <button className="mrev-pill" disabled={writeLocked} onClick={() => void setHidden(curFile,true)}><X size={17}/>Ẩn</button> : <>
                  <button type="button" className="mrev-pill" onClick={() => setSheet("q")}>
                    <ListChecks className="h-4 w-4" />
                    <span className="mrev-long">Cần chốt</span>
                    <span className="mrev-short">Chốt</span>
                    {unansweredCount(activeTask) > 0 ? (
                      <span className="mrev-badge">{unansweredCount(activeTask)}</span>
                    ) : activeTask.questions.length > 0 ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <span className="mrev-n">0</span>
                    )}
                  </button>
                  <span className="mrev-grow" />
                  <button
                    type="button"
                    className="mrev-pill min-w-[44px]"
                    aria-label="Sửa bằng Forge"
                    disabled={writeLocked}
                    onClick={openForgeEditor}
                  >
                    <Wand2 className="h-4 w-4" />
                    <span className="mrev-long">Forge</span>
                  </button>
                  <button type="button" className="mrev-pill min-w-[44px]" aria-label="Ẩn file này" disabled={writeLocked} onClick={() => void setHidden(curFile, true)}>
                    <X className="h-4 w-4" />
                    <span className="mrev-long">Ẩn</span>
                  </button>
                  </>}
                  <button type="button" className="mrev-pill" disabled={writeLocked} onClick={openChangeComposer}>
                    <Pencil className="h-4 w-4" />
                    <span className="mrev-long">Yêu cầu sửa</span>
                    <span className="mrev-short">Sửa</span>
                  </button>
                  {renderApproveButton(curFile)}
                </>
              )}
            </div>
          )}
        </main>

        {/* 6-second Undo toast */}
        {toast && (
          <div className="mrev-toast" role="status" key={toast.key}>
            <span>{toast.msg}</span>
            {toast.undo && (
              <button type="button" onClick={triggerUndo}>
                <RotateCcw className="h-3.5 w-3.5" /> Hoàn tác
              </button>
            )}
            {toast.undo && <span className="mrev-toast-bar" />}
          </div>
        )}
      </div>

      {/* Bottom sheet for iPad / phone */}
      {sheet && activeTask && (
        <div
          className="mrev-sheetwrap"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSheet(null);
              setCompose(null);
            }
          }}
        >
          <div className="mrev-sheet" role="dialog" aria-modal="true" data-mrev-modal="sheet">
            <button className="mrev-grip-control" aria-label="Đóng bảng" onClick={() => setSheet(null)}
              onTouchStart={e => {sheetTouchY.current=e.touches[0].clientY;}}
              onTouchEnd={e => {if (e.changedTouches[0].clientY-sheetTouchY.current>45) setSheet(null);}}>
              <span className="mrev-sheet-grip block" />
            </button>
            <div className="mrev-pbody">
              {sheet === "tools" ? (
                <div className="mrev-tools">
                  <h2>Khung xem</h2>
                  {curFile && renderFrameBar(curFile,false)}
                  <h2>Việc này</h2>
                  <div className="mrev-seg" aria-label="Lọc thiết bị">{(["all","phone","ipad","laptop"] as const).map(d =>
                    <button key={d} className={devFilter===d ? "on":""} onClick={() => setDevFilter(d)}>{MOCKUP_DEVICE_LABELS[d]}</button>)}</div>
                  <button onClick={() => setSheet("q")}>Chốt câu hỏi - {unansweredCount(activeTask)}/{activeTask.questions.length}</button>
                  <button disabled={writeLocked || !curFile} onClick={openForgeEditor}>Sửa bằng Forge</button>
                  {!!activeTask.hiddenFiles?.length && <details><summary>Đã ẩn {activeTask.hiddenFiles.length} file - Hiện</summary>
                    {activeTask.hiddenFiles.map(f => <button key={f.id} disabled={writeLocked} onClick={() => void setHidden(f,false)}>Hiện {f.displayName}</button>)}</details>}
                  <button onClick={() => {setSheet(null); void loadMockups();}}>Đọc lại UI Lab</button>
                </div>
              ) : sheet === "change" && curFile ? (
                <div className="mrev-psec" style={{ borderBottom: 0 }}>
                  <h2>Yêu cầu sửa</h2>
                  <p className="mrev-sub">{activeTask.name}</p>
                  {renderComposer(activeTask, curFile)}
                </div>
              ) : (
                <>
                  <div className="mrev-psec">
                    <h2>
                      Cần chốt{" "}
                      {activeTask.questions.length > 0
                        ? `- còn ${unansweredCount(activeTask)}/${activeTask.questions.length}`
                        : ""}
                    </h2>
                    {activeTask.docPaths[0] && (
                      <p className="mrev-sub">
                        Từ <span className="font-mono">{activeTask.docPaths[0]}</span>
                      </p>
                    )}
                  </div>
                  <div className="mrev-psec">{renderQuestions(activeTask)}</div>
                  {activeTask.log.length > 0 && (
                    <div className="mrev-psec">
                      <p className="mrev-cap">Trao đổi</p>
                      {activeTask.log.map((g) => (
                        <div key={g.id} className="mrev-log">
                          <span>
                            {g.who} - {g.what} - {formatRelativeAge(Date.parse(g.at) || Date.now())}
                          </span>
                          {g.text}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mrev-psec" style={{ borderBottom: 0 }}>
                    <button
                      type="button"
                      className="mrev-pill primary"
                      style={{ minHeight: 44 }}
                      onClick={() => setSheet(null)}
                    >
                      Xong
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Zoom lightbox */}
      {zoom && activeTask && curFile && (
        <div
          className="mrev-zoom"
          role="dialog"
          aria-modal="true"
          aria-label="Phóng to"
          data-mrev-modal="zoom"
        >
          <div className="mrev-zbar">
            <span className="mrev-tag">{curFile.type.toUpperCase()}</span>
            <span className="mrev-zbar-name">{curFile.displayName}</span>
            <span className="mrev-n">
              {curFileIndex + 1}/{visibleFiles.length}
            </span>
            <span className="ml-auto" />
            {curFile.type !== "gif" && !(curFile.type === "html" && pageMode[curFile.id]) && renderZoomLevel(zoom100, setZoom100, "mrev-pill sm")}
            <button type="button" className="mrev-pill sm" aria-label="Đóng" onClick={() => setZoom(false)}>
              <X className="h-3.5 w-3.5" /> <kbd>Esc</kbd>
            </button>
          </div>

          <div
            ref={zbodyRef}
            className="mrev-zbody"
            onTouchStart={(e) => {
              if (e.touches.length !== 1) { touchStartX.current = null; return; }
              if (!zoom100) touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(dx) > 50) stepFile(dx < 0 ? 1 : -1);
            }}
          >
            <button
              type="button"
              className="mrev-nav-btn l"
              disabled={curFileIndex <= 0}
              aria-label="File trước"
              onClick={() => stepFile(-1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="mrev-zbody-inner">
              {phone && curFile.type !== "html" && loadedOriginal !== curFile.id && <div className="mrev-zoom-preview">
                <img src={thumbUrl(curFile,640)} alt="" />
                <span>Đang tải ảnh gốc - {Math.ceil(curFile.sizeBytes / 1024)} KB</span>
              </div>}
              {renderMedia(curFile, true)}
            </div>
            <button
              type="button"
              className="mrev-nav-btn r"
              disabled={curFileIndex >= visibleFiles.length - 1}
              aria-label="File sau"
              onClick={() => stepFile(1)}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mrev-zfoot">
            {isReadOnly ? (
              <span className="mrev-zfoot-hint">Chỉ xem</span>
            ) : (
              <>
                <button type="button" className="mrev-pill" disabled={writeLocked} onClick={openChangeComposer}>
                  <Pencil className="h-3.5 w-3.5" /> Yêu cầu sửa
                </button>
                {renderApproveButton(curFile)}
              </>
            )}
            <span className="mrev-zfoot-hint">← → lướt</span>
          </div>
        </div>
      )}

      {cleanupOpen && (
        <MockupCleanup
          canWrite={!offline && auth.canWrite}
          onClose={() => setCleanupOpen(false)}
          onChanged={() => void loadMockups({ silent: true })}
        />
      )}

      <ForgeEditDrawer
        target={forgeTarget}
        canSave={!offline && auth.canWrite}
        onClose={() => setForgeTarget(null)}
        onSaved={replaceTaskInState}
      />
    </div>
  );
}
