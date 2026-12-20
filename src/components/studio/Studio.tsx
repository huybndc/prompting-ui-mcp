"use client";

import { fetchMockupList } from "./mockup-list";
import { countWaiting } from "@/lib/mockups";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Camera, Check, CheckCheck, ChevronDown, Columns2, Copy, ExternalLink, Image as ImageIcon, MessageSquare, MonitorPlay, Play, RotateCcw, Save, Search, Trash2 } from "lucide-react";
import { useOverlay } from "@/components/overlay/OverlayProvider";
import { LiveStage } from "./LiveStage";
import {
  DEFAULT_STATE,
  DEVICES,
  DEVICE_IDS,
  authorOf,
  nextAfterRemove,
  outline,
  resolveShownScreen,
  sameShot,
  siblingFor,
  stateOf,
  timeAgo,
  timeAgoFull,
  type AppSummary,
  type DeviceId,
  type Screen,
} from "@/lib/studio";
import {
  STUDIO_SEEN_KEY,
  countNewStatesByApp,
  initSeenStoreOnFirstRun,
  isScreenNew,
  isStateNew,
  markAppAllSeen,
  markStateSeen,
  parseSeenStore,
  restoreAppSeen,
  serializeSeenStore,
  type AppSeenState,
  type StudioSeenStore,
} from "@/lib/studio-seen";
import {
  matchFlowScreens,
  normalizeKey,
  type AppFlowSpec,
  type FlowPattern,
  type StudioFlowsPayload,
} from "@/lib/studio-flows";
import {
  buildStudioHref,
  buildStudioQuery,
  readStudioApp,
  readStudioLink,
  type StudioLink,
  type StudioTab,
} from "@/lib/studio-link";
import {
  MSG_AUTO_CLEAR_MS,
  canSaveReviewDraft,
  resolveStudioKeyAction,
  shouldAutoClearMsg,
  shouldClearSearchOnKey,
  shouldScrollStageIntoView,
  stepStateRow,
  stepVersion,
  syncReviewDraftForView,
  toggleReviewDraft,
  type ReviewDraft,
} from "@/lib/studio-interactions";
import { FlowRail, FlowStage } from "./FlowTab";
import { MockupReviewTab } from "./MockupReviewTab";
import { getKit } from "@/lib/appkit";
import { AppKitTab } from "./appkit/AppKitTab";
import { useAppKit } from "./appkit/useAppKit";
import {
  AssembleRail,
  AssembleStage,
  BLUEPRINTS,
  INITIAL_ASSEMBLE,
  lookName,
  buildDesignBrief,
  buildTokenExport,
  renderAssemblePng,
  type AssemblePreset,
  type AssembleState,
} from "./AssembleTab";

const FRAME: Record<DeviceId, { pad: number; radius: number; island: boolean }> = {
  iphone: { pad: 11, radius: 54, island: true },
  ipad: { pad: 18, radius: 32, island: false },
  desktop: { pad: 10, radius: 14, island: false },
};
const BACKDROPS = ["#f4f5f7", "#e4e4df", "#dfe7f5", "#1b1d22"];
const BG_KEY = "studio:bg";

type Mode = "saved" | "live";

const TABS: { id: StudioTab; label: string }[] = [
  { id: "screens", label: "Màn hình" },
  { id: "flows", label: "Luồng" },
  { id: "assemble", label: "Lắp ráp" },
  { id: "appkit", label: "App Kit" },
  { id: "review", label: "Duyệt mockup" },
];

function useStageScale(ref: React.RefObject<HTMLDivElement | null>, device: DeviceId) {
  const [scale, setScale] = useState(0.5);
  const [pairScale, setPairScale] = useState(0.25);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const d = DEVICES[device];
    const f = FRAME[device];
    const fit = () => {
      const w = el.clientWidth - 32;
      const h = el.clientHeight - 64;
      const fw = d.width + 2 * f.pad;
      const fh = d.height + 2 * f.pad;
      setScale(Math.max(0.15, Math.min(w / fw, h / fh, 1)));
      setPairScale(Math.max(0.1, Math.min((w - 16) / (2 * fw), (h - 24) / fh, 1)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, device]);
  return { scale, pairScale };
}

function DeviceFrame({ device, scale, children }: { device: DeviceId; scale: number; children: React.ReactNode }) {
  const d = DEVICES[device];
  const f = FRAME[device];
  return (
    <div
      className="relative shrink-0 bg-[#0a0b0d] shadow-[0_1px_0_rgba(255,255,255,.06)_inset,0_30px_60px_-30px_rgba(17,19,24,.45)]"
      style={{ width: (d.width + 2 * f.pad) * scale, height: (d.height + 2 * f.pad) * scale, borderRadius: f.radius * scale }}
    >
      {f.island && (
        <div
          className="absolute left-1/2 z-10 h-[11px] w-[34%] -translate-x-1/2 rounded-full bg-[#0a0b0d]"
          style={{ top: 9 * scale + 6 }}
        />
      )}
      <div
        className="absolute overflow-hidden bg-white"
        style={{
          left: f.pad * scale,
          top: f.pad * scale,
          width: d.width * scale,
          height: d.height * scale,
          borderRadius: Math.max(0, f.radius - f.pad) * scale,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Follows `/studio?…` links that arrive while Studio is already mounted (`Ctrl+K`, back button).
 * The first query is loaded by Studio itself, except a kit or Gu (old template links included). Kept in its own component so only
 * this one waits for the query string and the page shell stays prerendered.
 */
function QueryLink({ onLink }: { onLink: (link: StudioLink, query: string) => void }) {
  const query = useSearchParams().toString();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (handled.current === query) return;
    const first = handled.current === null;
    handled.current = query;
    const link = readStudioLink(query);
    const opensAppKit = Boolean(link.kitId || link.gu || link.fromTemplate);
    if (first && !opensAppKit) return;
    onLink(link, query);
    if (opensAppKit) {
      // Consumed: dropping it lets the same kit/Gu be picked again.
      const u = new URLSearchParams(query);
      u.delete("template");
      u.delete("gu");
      u.delete("kit");
      u.set("tab", link.tab);
      history.replaceState(null, "", `?${u.toString()}`);
    }
  }, [query, onLink]);
  return null;
}

export function Studio() {
  const router = useRouter();
  const { openSpecimen } = useOverlay();
  const [tab, setTab] = useState<StudioTab>("screens");
  const [apps, setApps] = useState<AppSummary[]>([]);
  const [screens, setScreens] = useState<Screen[]>([]);
  const [patterns, setPatterns] = useState<FlowPattern[]>([]);
  const [flows, setFlows] = useState<AppFlowSpec[]>([]);
  const [app, setApp] = useState("");
  const [device, setDevice] = useState<DeviceId>("desktop");
  const [selected, setSelected] = useState<Screen | null>(null);
  const [selectedFlowId, setSelectedFlowId] = useState("");
  const [selectedPattern, setSelectedPattern] = useState<string | null>(null);
  const [flowSearch, setFlowSearch] = useState("");
  const [screenSearch, setScreenSearch] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [onlyNew, setOnlyNew] = useState(false);
  const [seenStore, setSeenStore] = useState<StudioSeenStore | null>(null);
  const [pendingMarkAllSeen, setPendingMarkAllSeen] = useState<{
    app: string;
    previous: AppSeenState | undefined;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const pendingMarkAllSeenRef = useRef(pendingMarkAllSeen);
  pendingMarkAllSeenRef.current = pendingMarkAllSeen;
  const [expandedPages, setExpandedPages] = useState<Record<string, boolean>>({});
  const appKit = useAppKit();
  const [assemble, setAssemble] = useState<AssembleState>(INITIAL_ASSEMBLE);
  const [presets, setPresets] = useState<AssemblePreset[]>([]);
  const [copiedToken, setCopiedToken] = useState(false);
  const [mode, setMode] = useState<Mode>("saved");
  const [bg, setBg] = useState(BACKDROPS[0]);
  const [url, setUrl] = useState("http://localhost:3000/");
  const [shotName, setShotName] = useState("");
  const [shotState, setShotState] = useState("");
  const [compare, setCompare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [runningFlow, setRunningFlow] = useState(false);
  const [reviewDraft, setReviewDraft] = useState<ReviewDraft | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ screen: Screen; timer: ReturnType<typeof setTimeout> } | null>(null);
  const pendingDeleteRef = useRef<{ screen: Screen; timer: ReturnType<typeof setTimeout> } | null>(null);
  pendingDeleteRef.current = pendingDelete;
  const [msg, setMsg] = useState("");
  const [retryKind, setRetryKind] = useState<"capture" | "flow" | null>(null);
  const [onLoopback, setOnLoopback] = useState(true);
  const [reviewWaitCount, setReviewWaitCount] = useState(0);
  const [reviewLink, setReviewLink] = useState<{ viecId?: string; fileId?: string }>({});
  const stageRef = useRef<HTMLDivElement>(null);
  const { scale, pairScale } = useStageScale(stageRef, device);

  const load = useCallback(async () => {
    const res = await fetch("/api/studio", { cache: "no-store" });
    const data = (await res.json()) as { apps: AppSummary[]; screens: Screen[] };
    setApps(data.apps);
    setScreens(data.screens);
    return data;
  }, []);

  const loadFlows = useCallback(async () => {
    const res = await fetch("/api/studio/flows", { cache: "no-store" });
    if (!res.ok) return { patterns: [], flows: [] } as StudioFlowsPayload;
    const data = (await res.json()) as StudioFlowsPayload;
    setPatterns(data.patterns);
    setFlows(data.flows);
    return data;
  }, []);

  const showScreen = useCallback((s: Screen) => {
    setSelected(s);
    setDevice(s.device);
    if (s.url) setUrl(s.url);
    setShotName(s.name);
    setShotState(s.state ?? "");
  }, []);

  const persistSeen = useCallback((next: StudioSeenStore) => {
    setSeenStore(next);
    try {
      localStorage.setItem(STUDIO_SEEN_KEY, serializeSeenStore(next));
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const markScreenStateSeen = useCallback((target: Screen, pool: Screen[]) => {
    let latestCreatedAt = target.createdAt;
    for (const s of pool) {
      if (sameShot(s, target) && s.createdAt > latestCreatedAt) latestCreatedAt = s.createdAt;
    }
    setSeenStore((cur) => {
      if (!cur) return cur;
      const next = markStateSeen(cur, target.app, target.name, target.state, latestCreatedAt);
      if (next === cur) return cur;
      try {
        localStorage.setItem(STUDIO_SEEN_KEY, serializeSeenStore(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  useEffect(() => {
    setOnLoopback(["localhost", "127.0.0.1", "[::1]"].includes(location.hostname));
    try {
      const saved = localStorage.getItem(BG_KEY);
      if (saved && BACKDROPS.includes(saved)) setBg(saved);
    } catch {
      /* ignore */
    }
    const q = new URLSearchParams(location.search);
    const initialLink = readStudioLink(location.search);
    setTab(initialLink.tab);
    if (initialLink.viecId || initialLink.fileId) {
      setReviewLink({ viecId: initialLink.viecId, fileId: initialLink.fileId });
    }
    if (initialLink.tab !== "review") fetchMockupList("open")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { open?: { status?: string; files: unknown[] }[] } | null) => {
        if (Array.isArray(d?.open)) {
          setReviewWaitCount(countWaiting(d.open as { hidden?: boolean; status: string; files: unknown[] }[]));
        }
      })
      .catch(() => undefined);

    Promise.all([
      load(),
      loadFlows(),
      fetch("/api/studio/prefs", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { presets: [] }))
        .catch(() => ({ presets: [] })),
    ]).then(([data, flowData, prefsData]) => {
      if (Array.isArray(prefsData?.presets)) {
        setPresets(prefsData.presets as AssemblePreset[]);
      }
      const pick = data.screens.find((s) => s.id === q.get("screen"));
      let store: StudioSeenStore | null = null;
      try {
        store = parseSeenStore(localStorage.getItem(STUDIO_SEEN_KEY));
      } catch {
        /* ignore */
      }
      if (!store) {
        store = initSeenStoreOnFirstRun(data.screens);
      }
      if (pick) {
        let latestAt = pick.createdAt;
        for (const s of data.screens) {
          if (sameShot(s, pick) && s.createdAt > latestAt) latestAt = s.createdAt;
        }
        store = markStateSeen(store, pick.app, pick.name, pick.state, latestAt);
      }
      persistSeen(store);

      const firstApp = q.get("app") || pick?.app || data.apps[0]?.app || flowData.flows[0]?.app || "";
      setApp(firstApp);
      const first = pick ?? data.screens.find((s) => s.app === firstApp);
      if (first) showScreen(first);
      const firstFlow = flowData.flows.find((f) => normalizeKey(f.app) === normalizeKey(firstApp));
      if (firstFlow) setSelectedFlowId(firstFlow.id);
    });
  }, [load, loadFlows, showScreen, persistSeen]);

  async function openLinkedScreen(id: string) {
    // `Ctrl+K` reads the library fresh, so the screen may be newer than this page's copy.
    const existing = screens.find((s) => s.id === id);
    const pool = existing ? screens : (await load()).screens;
    const found = existing ?? pool.find((s) => s.id === id);
    if (!found) return;
    setTab("screens");
    setMsg("");
    setApp(found.app);
    setSelectedPattern(null);
    setMode("saved");
    showScreen(found);
    markScreenStateSeen(found, pool);
  }

  function followLink(link: StudioLink, query: string) {
    if (link.gu || link.fromTemplate) appKit.openGu(link.gu, Boolean(link.fromTemplate));
    const linkedKit = getKit(link.kitId ?? "");
    if (linkedKit) {
      appKit.openKit(linkedKit.id);
    }
    if (link.screenId) {
      if (tab === "screens" && mode === "saved" && shownIdRef.current === link.screenId) return;
      void openLinkedScreen(link.screenId);
      return;
    }
    const linkedApp = readStudioApp(query);
    if (linkedApp && linkedApp !== app) {
      setApp(linkedApp);
      setSelectedPattern(null);
      setOnlyNew(false);
      const first = visibleScreens.find((s) => s.app === linkedApp);
      setSelected(first ?? null);
      if (first) {
        setDevice(first.device);
        if (first.url) setUrl(first.url);
        setShotName(first.name);
        setShotState(first.state ?? "");
      }
      const nextFlow = flows.find((f) => normalizeKey(f.app) === normalizeKey(linkedApp));
      setSelectedFlowId(nextFlow?.id ?? "");
    }
    if (link.viecId || link.fileId) {
      setReviewLink({ viecId: link.viecId, fileId: link.fileId });
    }
    if (link.tab !== tab) {
      // Studio's own URL updates land here too; they already match, so nothing changes.
      setTab(link.tab);
      setMsg("");
      setRetryKind(null);
    }
  }

  const appOptions = useMemo(() => {
    const names = new Set(apps.map((a) => a.app));
    for (const f of flows) names.add(f.app);
    if (app) names.add(app);
    return [...names];
  }, [apps, flows, app]);

  const visibleScreens = useMemo(
    () => (pendingDelete ? screens.filter((s) => s.id !== pendingDelete.screen.id) : screens),
    [screens, pendingDelete],
  );
  const newCountByApp = useMemo(() => countNewStatesByApp(seenStore, visibleScreens), [seenStore, visibleScreens]);
  const activeAppNewCount = newCountByApp[app] ?? 0;

  const appScreens = useMemo(() => visibleScreens.filter((s) => s.app === app), [visibleScreens, app]);
  const allPages = useMemo(() => outline(appScreens), [appScreens]);
  const pages = useMemo(() => {
    const q = normalizeKey(screenSearch);
    return allPages
      .map((p) => {
        const pageMatches = !q || normalizeKey(p.name).includes(q);
        const states = p.states.filter((st) => {
          if (onlyMissing && st.devices.size >= DEVICE_IDS.length) return false;
          if (onlyNew && !isStateNew(seenStore, app, p.name, st.state, st.latest.createdAt)) return false;
          if (!q) return true;
          return pageMatches || normalizeKey(st.state).includes(q);
        });
        return { ...p, states };
      })
      .filter((p) => p.states.length > 0);
  }, [allPages, screenSearch, onlyMissing, onlyNew, seenStore, app]);

  const activeFlow = useMemo(() => {
    if (selectedPattern) return null;
    const mine = flows.filter((f) => normalizeKey(f.app) === normalizeKey(app));
    return mine.find((f) => f.id === selectedFlowId) ?? mine[0] ?? null;
  }, [flows, app, selectedFlowId, selectedPattern]);

  const activePatternObj = useMemo(
    () => (selectedPattern ? patterns.find((p) => p.slug === selectedPattern) ?? null : null),
    [patterns, selectedPattern],
  );

  const flowProgress = useMemo(() => {
    if (!activeFlow) return null;
    const matched = matchFlowScreens(activeFlow, visibleScreens, device);
    const captured = matched.filter((m) => m.screen || m.fallbackScreen).length;
    return { captured, total: activeFlow.branches.length };
  }, [activeFlow, visibleScreens, device]);

  const shown = resolveShownScreen(visibleScreens, selected, device);
  const shownIdRef = useRef<string | undefined>(undefined);
  shownIdRef.current = shown?.id;
  const activeReview = syncReviewDraftForView(reviewDraft, { tab, mode, shownId: shown?.id });
  const editingReview = activeReview !== null;
  const versions = useMemo(
    () => (shown ? appScreens.filter((s) => sameShot(s, shown) && s.device === device).slice(0, 6) : []),
    [appScreens, shown, device],
  );
  const previous = shown ? versions[versions.findIndex((v) => v.id === shown.id) + 1] : undefined;

  useEffect(() => {
    if (reviewDraft && !activeReview) setReviewDraft(null);
  }, [reviewDraft, activeReview]);

  useEffect(() => {
    if (!shouldAutoClearMsg({ msg, busy, runningFlow, retryKind })) return;
    const timer = setTimeout(() => setMsg(""), MSG_AUTO_CLEAR_MS);
    return () => clearTimeout(timer);
  }, [msg, busy, runningFlow, retryKind]);

  const sourceFlowOfShown = useMemo(() => {
    if (!shown) return null;
    return (
      flows.find(
        (f) =>
          normalizeKey(f.app) === normalizeKey(shown.app) &&
          normalizeKey(f.name) === normalizeKey(shown.name) &&
          f.pattern,
      ) ?? null
    );
  }, [flows, shown]);

  function clearTransientMsg() {
    if (!busy && !runningFlow) {
      setMsg("");
      setRetryKind(null);
    }
  }

  function syncUrl(
    next: { app?: string; tab: StudioTab; screenId?: string; mode?: Mode },
    historyMode: "replace" | "push" = "replace",
  ) {
    const qs = buildStudioQuery(next);
    const currentQs = new URLSearchParams(location.search).toString();
    if (qs === currentQs) return;
    const href = buildStudioHref(next);
    if (historyMode === "push") history.pushState(null, "", href);
    else history.replaceState(null, "", href);
  }

  function scrollStageIfNeeded() {
    requestAnimationFrame(() => {
      const el = stageRef.current;
      if (!el) return;
      if (!shouldScrollStageIntoView(el.getBoundingClientRect(), window.innerHeight)) return;
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
  }

  function switchTab(next: StudioTab) {
    if (next === tab) return;
    setTab(next);
    setMsg("");
    setRetryKind(null);
    syncUrl(
      { app, tab: next, screenId: next === "screens" && mode === "saved" ? shown?.id : undefined, mode },
      "push",
    );
  }

  function switchApp(next: string) {
    setApp(next);
    setSelectedPattern(null);
    setOnlyNew(false);
    clearTransientMsg();
    const first = visibleScreens.find((s) => s.app === next);
    setSelected(first ?? null);
    if (first) {
      setDevice(first.device);
      if (first.url) setUrl(first.url);
      setShotName(first.name);
      setShotState(first.state ?? "");
    }
    const nextFlow = flows.find((f) => normalizeKey(f.app) === normalizeKey(next));
    setSelectedFlowId(nextFlow?.id ?? "");
    syncUrl(
      { app: next, tab, screenId: tab === "screens" && mode === "saved" ? first?.id : undefined, mode },
      "replace",
    );
  }

  function switchDevice(nextDevice: DeviceId) {
    setDevice(nextDevice);
    clearTransientMsg();
    if (tab === "screens" && mode === "saved") {
      const nextShown = resolveShownScreen(visibleScreens, selected, nextDevice);
      syncUrl({ app, tab: "screens", screenId: nextShown?.id, mode: "saved" }, "replace");
    }
  }

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    if (tab === "screens") {
      syncUrl(
        { app, tab: "screens", screenId: nextMode === "saved" ? shown?.id : undefined, mode: nextMode },
        "replace",
      );
    }
  }

  function pickVersion(v: Screen) {
    setSelected(v);
    clearTransientMsg();
    markScreenStateSeen(v, visibleScreens);
    syncUrl({ app: v.app, tab: "screens", screenId: v.id, mode: "saved" }, "replace");
  }

  function pickRow(latest: Screen, opts?: { scroll?: boolean }) {
    const onDevice = siblingFor(visibleScreens, latest, device);
    const target = onDevice ?? latest;
    setSelected(target);
    if (!onDevice) setDevice(latest.device);
    if (latest.url) setUrl(latest.url);
    setShotName(latest.name);
    setShotState(latest.state ?? "");
    setMode("saved");
    clearTransientMsg();
    markScreenStateSeen(latest, visibleScreens);
    syncUrl({ app: target.app, tab: "screens", screenId: target.id, mode: "saved" }, "replace");
    if (opts?.scroll !== false) scrollStageIfNeeded();
  }

  const keyStateRef = useRef({
    tab,
    mode,
    editingReview,
    pages,
    shown,
    selected,
    app,
    versions,
    pickRow,
    pickVersion,
  });
  keyStateRef.current = {
    tab,
    mode,
    editingReview,
    pages,
    shown,
    selected,
    app,
    versions,
    pickRow,
    pickVersion,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const cur = keyStateRef.current;
      const target = e.target as HTMLElement | null;
      const isEditableTarget = Boolean(
        target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable),
      );
      const modalOpen = Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));
      const action = resolveStudioKeyAction({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        shiftKey: e.shiftKey,
        tab: cur.tab,
        mode: cur.mode,
        editingReview: cur.editingReview,
        isEditableTarget,
        modalOpen,
      });
      if (!action) return;
      if (action === "close-review") {
        e.preventDefault();
        setReviewDraft(null);
        return;
      }
      if (action === "prev-state" || action === "next-state") {
        const next = stepStateRow(cur.pages, cur.shown ?? cur.selected, action === "prev-state" ? -1 : 1);
        if (!next) return;
        e.preventDefault();
        setExpandedPages((m) => ({ ...m, [`${cur.app}::${next.pageName}`]: true }));
        cur.pickRow(next.row.latest, { scroll: false });
        return;
      }
      if (action === "prev-version" || action === "next-version") {
        const next = stepVersion(cur.versions, cur.shown?.id, action === "prev-version" ? -1 : 1);
        if (!next) return;
        e.preventDefault();
        cur.pickVersion(next);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function markAllSeen() {
    if (!seenStore || !app) return;
    if (pendingMarkAllSeen) clearTimeout(pendingMarkAllSeen.timer);
    const { next, previous } = markAppAllSeen(seenStore, app, appScreens);
    persistSeen(next);
    setOnlyNew(false);
    const targetApp = app;
    const timer = setTimeout(() => {
      setPendingMarkAllSeen(null);
    }, 6000);
    setPendingMarkAllSeen({ app: targetApp, previous, timer });
  }

  function undoMarkAllSeen() {
    if (!pendingMarkAllSeen || !seenStore) return;
    clearTimeout(pendingMarkAllSeen.timer);
    persistSeen(restoreAppSeen(seenStore, pendingMarkAllSeen.app, pendingMarkAllSeen.previous));
    setPendingMarkAllSeen(null);
  }

  function pickBg(c: string) {
    setBg(c);
    try {
      localStorage.setItem(BG_KEY, c);
    } catch {
      /* ignore */
    }
  }

  async function captureNow() {
    if (!app.trim() || !shotName.trim()) return setMsg("Điền tên app và tên màn trước.");
    setBusy(true);
    setRetryKind(null);
    setMsg("Đang chụp 3 thiết bị…");
    try {
      const res = await fetch("/api/studio/capture", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          app: app.trim(),
          name: shotName.trim(),
          state: shotState.trim() || undefined,
          url: url.trim(),
          source: "user",
          by: "User",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load();
      const mine = (data.screens as Screen[]).find((s) => s.device === device) ?? data.screens[0];
      setApp(mine.app);
      setSelected(mine);
      setMode("saved");
      syncUrl({ app: mine.app, tab: "screens", screenId: mine.id, mode: "saved" }, "replace");
      setMsg("Đã lưu.");
    } catch (e) {
      setRetryKind("capture");
      setMsg(e instanceof Error ? e.message : "Chụp thất bại");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    return () => {
      if (pendingDeleteRef.current) clearTimeout(pendingDeleteRef.current.timer);
      if (pendingMarkAllSeenRef.current) clearTimeout(pendingMarkAllSeenRef.current.timer);
    };
  }, []);

  async function commitDelete(screen: Screen) {
    const res = await fetch(`/api/studio/screens/${screen.id}`, { method: "DELETE" }).catch(() => null);
    await load();
    if (!res?.ok) setMsg(`Chưa xoá được “${screen.name}”. Thử lại.`);
  }

  function remove(s: Screen) {
    const excluded = new Set<string>([s.id]);
    if (pendingDelete) {
      clearTimeout(pendingDelete.timer);
      excluded.add(pendingDelete.screen.id);
      const prev = pendingDelete.screen;
      setScreens((list) => list.filter((x) => x.id !== prev.id));
      void commitDelete(prev);
    }
    const remaining = visibleScreens.filter((x) => !excluded.has(x.id));
    const next = nextAfterRemove(remaining, s);
    setSelected(next);
    const nextShown = resolveShownScreen(remaining, next, device);
    syncUrl({ app, tab: "screens", screenId: mode === "saved" ? nextShown?.id : undefined, mode }, "replace");
    const timer = setTimeout(() => {
      setPendingDelete(null);
      void commitDelete(s);
    }, 6000);
    setPendingDelete({ screen: s, timer });
    setMsg("");
  }

  function undoDelete() {
    if (!pendingDelete) return;
    clearTimeout(pendingDelete.timer);
    const restored = pendingDelete.screen;
    setSelected(restored);
    setPendingDelete(null);
    syncUrl({ app: restored.app, tab: "screens", screenId: mode === "saved" ? restored.id : undefined, mode }, "replace");
    setMsg("Đã hoàn tác xoá ảnh.");
  }

  /** Optimistic: rolls back when the server did not store the list. */
  async function persistPresets(next: AssemblePreset[]) {
    const before = presets;
    setPresets(next);
    const res = await fetch("/api/studio/prefs", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ presets: next }),
    }).catch(() => null);
    if (!res?.ok) setPresets(before);
    return !!res?.ok;
  }

  async function savePreset(name: string) {
    const preset: AssemblePreset = { id: `p-${Date.now()}`, name, state: assemble };
    const ok = await persistPresets([preset, ...presets.filter((p) => p.name !== name)].slice(0, 20));
    setMsg(ok ? `Đã lưu preset “${name}”.` : `Chưa lưu được preset “${name}”. Thử lại.`);
  }

  async function deletePreset(id: string) {
    const ok = await persistPresets(presets.filter((p) => p.id !== id));
    if (!ok) setMsg("Chưa xoá được preset. Thử lại.");
  }

  async function copyTokens() {
    const css = buildTokenExport(app, assemble);
    try {
      await navigator.clipboard.writeText(css);
    } catch {
      setMsg("Trình duyệt chặn clipboard, chưa chép được token.");
      return;
    }
    setCopiedToken(true);
    setMsg("Đã chép CSS token.");
    setTimeout(() => setCopiedToken(false), 1800);
  }

  function sendAssembleToForge() {
    const text = buildDesignBrief(app, assemble);
    try {
      sessionStorage.setItem(
        "prompting-forge-draft",
        JSON.stringify({ text, source: "studio", specimenIds: assemble.specimens }),
      );
    } catch {
      /* ignore */
    }
    router.push("/");
  }

  async function runActiveFlow() {
    if (!activeFlow) return;
    setRunningFlow(true);
    setRetryKind(null);
    setMsg(`Đang chạy luồng “${activeFlow.name}” (${DEVICES[device].label})…`);
    try {
      const res = await fetch("/api/studio/flows/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          app: activeFlow.app,
          flow: activeFlow.name,
          devices: [device],
          by: "User",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      await load();
      const s = data.summary as { ok?: number; failed?: number; skipped?: number } | undefined;
      setMsg(`Chạy luồng xong: ${s?.ok ?? 0} đạt${s?.failed ? `, ${s.failed} lỗi` : ""}${s?.skipped ? `, ${s.skipped} bỏ qua` : ""}.`);
    } catch (e) {
      setRetryKind("flow");
      setMsg(e instanceof Error ? e.message : "Chạy luồng thất bại");
    } finally {
      setRunningFlow(false);
    }
  }

  async function saveReview() {
    if (!activeReview || !shown || !canSaveReviewDraft(activeReview, shown.id, busy)) return;
    const targetId = activeReview.screenId;
    const comment = activeReview.text.trim();
    const score = activeReview.score ? Number(activeReview.score) : undefined;
    setBusy(true);
    try {
      const res = await fetch(`/api/studio/screens/${targetId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ review: { comment, ...(score ? { score } : {}) }, by: "User" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      await load();
      if (shownIdRef.current === targetId) {
        setSelected(data.screen as Screen);
        setReviewDraft(null);
      }
      setMsg("Đã lưu nhận xét.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Lưu nhận xét thất bại");
    } finally {
      setBusy(false);
    }
  }

  async function saveAssembledState() {
    if (!app.trim()) return setMsg("Chọn một app trước.");
    setBusy(true);
    setMsg("Đang lưu trạng thái lắp ráp…");
    try {
      const png = renderAssemblePng(app, device, assemble);
      const res = await fetch("/api/studio/screens", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          app: app.trim(),
          name: `Lắp ráp · ${BLUEPRINTS[assemble.blueprint].label}`,
          state: lookName(assemble),
          device,
          png,
          source: "user",
          by: "User",
          note: `Combo ${lookName(assemble)} · r=${assemble.radius}px · ${assemble.font}${assemble.specimens.length ? ` · ${assemble.specimens.length} specimens` : ""}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await load();
      setSelected(data.screen as Screen);
      setMsg("Đã lưu vào tab Màn hình.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Lưu thất bại");
    } finally {
      setBusy(false);
    }
  }

  const [narrowScreen, setNarrowScreen] = useState(false);
  useEffect(() => {
    const query = matchMedia("(max-width:699px)");
    const update = () => setNarrowScreen(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const mobileTabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = mobileTabs.current;
    const button = strip?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (strip && button && strip.firstElementChild) strip.firstElementChild.scrollLeft += button.getBoundingClientRect().left - strip.getBoundingClientRect().left - (strip.clientWidth - button.offsetWidth) / 2;
  }, [tab, narrowScreen]);
  const tabButtons = (
          <div className="no-scrollbar flex max-w-full overflow-x-auto rounded-full border border-hairline-strong bg-elevated p-[3px]" role="tablist" aria-label="Chế độ Xưởng UI">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => switchTab(t.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                  tab === t.id ? "bg-ink text-canvas" : "text-muted hover:text-ink"
                }`}
              >
                {t.label}
                {t.id === "review" && reviewWaitCount > 0 && (
                  <span className="rounded-full bg-signal px-1.5 py-[2px] font-mono text-[10px] font-semibold leading-none text-white">
                    {reviewWaitCount}
                  </span>
                )}
              </button>
            ))}
          </div>
  );

  const dark = bg === "#1b1d22";

  return (
    <div
      className={`mx-[calc(50%-50vw)] flex w-screen flex-col md:h-[calc(100dvh-64px)] md:flex-row ${
        tab === "review" ? "h-[calc(100dvh-64px)]" : ""
      } ${tab === "appkit" ? "[&>aside]:hidden" : ""}`}
    >
      <Suspense>
        <QueryLink onLink={followLink} />
      </Suspense>
      {tab === "review" ? (
        <MockupReviewTab
          tabs={TABS}
          activeTab={tab}
          onSwitchTab={switchTab}
          linkedViecId={reviewLink.viecId}
          linkedFileId={reviewLink.fileId}
          onWaitCountChange={setReviewWaitCount}
        />
      ) : (
        <>
      {narrowScreen && <div className="sticky top-[100px] z-20 sm:top-16 bg-canvas px-3 py-2" ref={mobileTabs}>{tabButtons}</div>}
      <aside className="flex shrink-0 flex-col gap-2.5 border-b border-hairline bg-canvas p-3.5 md:w-[244px] md:border-b-0 md:border-r md:p-4">
        <span className="hidden font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted md:block">
          App
        </span>
        <select aria-label="Chọn app" className="rounded-full border border-hairline bg-elevated px-3 py-2 min-[700px]:hidden" value={app} onChange={e => {
          const next = e.target.value === "__new__" ? prompt("Tên app mới")?.trim() : e.target.value;
          if (next) switchApp(next);
        }}>
          {appOptions.map(a => <option key={a} value={a}>{a}</option>)}
          <option value="__new__">+ App mới…</option>
        </select>
        <div className="flex flex-col gap-0.5 max-[699px]:hidden" role="listbox" aria-label="Danh sách app">
          {appOptions.map((a) => {
            const active = a === app;
            const count = newCountByApp[a] ?? 0;
            return (
              <button
                key={a}
                type="button"
                role="option"
                aria-selected={active}
                data-testid={`studio-app-${a}`}
                onClick={() => switchApp(a)}
                className={`flex w-full items-center justify-between gap-2 rounded-[12px] border px-3 py-1.5 text-left text-[13.5px] transition-colors ${
                  active
                    ? "border-hairline-strong bg-elevated font-semibold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                    : "border-transparent text-muted hover:bg-surface hover:text-ink"
                }`}
              >
                <span className="min-w-0 truncate">{a}</span>
                {count > 0 && (
                  <span className="shrink-0 rounded-full bg-signal px-2 py-0.5 font-mono text-[10.5px] font-semibold leading-none text-white">
                    {count} mới
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              const next = prompt("Tên app mới (vd: Notes)")?.trim() ?? "";
              if (!next) return;
              switchApp(next);
            }}
            className="w-full rounded-[10px] px-3 py-1 text-left text-[12.5px] text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            + App mới…
          </button>
        </div>

        {tab === "screens" && (
          <>
            <div className="flex items-center gap-1.5">
              <div className="relative flex flex-1 items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted" />
                <input
                  value={screenSearch}
                  onChange={(e) => setScreenSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (shouldClearSearchOnKey(e.key, screenSearch)) {
                      e.preventDefault();
                      e.stopPropagation();
                      setScreenSearch("");
                    }
                  }}
                  placeholder="Tìm màn, trạng thái…"
                  aria-label="Tìm màn hoặc trạng thái"
                  className="w-full rounded-full border border-hairline-strong bg-elevated py-1 pl-7 pr-2.5 text-[12px] outline-none focus:border-signal"
                />
              </div>
              <button
                type="button"
                onClick={() => setOnlyMissing((v) => !v)}
                title="Chỉ hiện trạng thái chưa đủ 3 thiết bị"
                className={`shrink-0 rounded-full border px-2 py-1 font-mono text-[10px] transition-colors ${
                  onlyMissing
                    ? "border-signal bg-signal text-white"
                    : "border-hairline-strong bg-elevated text-muted hover:text-ink"
                }`}
              >
                Thiếu
              </button>
            </div>

            {pendingMarkAllSeen?.app === app ? (
              <div className="flex justify-center">
                <span
                  role="status"
                  data-testid="studio-seen-undo"
                  className="inline-flex items-center gap-2 rounded-full bg-ink px-3 py-1 text-[11.5px] text-canvas"
                >
                  Đã xem hết
                  <button
                    type="button"
                    onClick={undoMarkAllSeen}
                    className="inline-flex items-center gap-1 font-semibold text-signal hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" /> Hoàn tác
                  </button>
                </span>
              </div>
            ) : activeAppNewCount > 0 || onlyNew ? (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-pressed={onlyNew}
                  data-testid="studio-filter-new"
                  onClick={() => setOnlyNew((v) => !v)}
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                    onlyNew
                      ? "border-signal bg-signal font-semibold text-white"
                      : "border-signal bg-elevated text-signal hover:bg-signal/10"
                  }`}
                >
                  Mới {activeAppNewCount}
                </button>
                {activeAppNewCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllSeen}
                    title="Đánh dấu đã xem hết"
                    className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11.5px] font-medium text-muted transition-colors hover:text-ink"
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Đã xem hết
                  </button>
                )}
              </div>
            ) : null}

            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
              {onlyNew
                ? `Đang lọc: ${pages.reduce((n, p) => n + p.states.length, 0)} trạng thái mới`
                : `Trang · ${pages.length} — trạng thái · ${pages.reduce((n, p) => n + p.states.length, 0)}`}
            </p>
            <div className="flex max-h-[34dvh] flex-col gap-1 overflow-y-auto md:max-h-none md:min-h-0 md:flex-1">
              {pages.length === 0 && (
                onlyNew ? (
                  <p className="text-[12.5px] text-muted">
                    Không còn trạng thái mới.{" "}
                    <button type="button" onClick={() => setOnlyNew(false)} className="font-medium text-ink underline hover:text-signal">
                      Hiện tất cả
                    </button>
                  </p>
                ) : (
                  <p className="text-[13px] text-muted">Chưa có ảnh. Chuyển sang “Chạy thật” rồi bấm Chụp, hoặc để agent gọi studio_capture.</p>
                )
              )}
              {pages.map(({ name, latest, states }) => {
                const pageOn = selected?.app === app && selected.name === name;
                const pageKey = `${app}::${name}`;
                const isOpen = screenSearch.trim().length > 0 || onlyNew || (expandedPages[pageKey] ?? pageOn);
                const pageHasNew = states.some((st) => isStateNew(seenStore, app, name, st.state, st.latest.createdAt));
                return (
                  <div
                    key={name}
                    className={`shrink-0 rounded-[12px] border p-1.5 ${
                      pageOn ? "border-hairline-strong bg-elevated" : "border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          pickRow(states[0].latest);
                          setExpandedPages((m) => ({ ...m, [pageKey]: true }));
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[8px] text-left hover:bg-surface"
                      >
                        <span className="relative shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/api/studio/image/${latest.id}`}
                            alt=""
                            className="h-[44px] w-[32px] shrink-0 rounded-[6px] bg-frame object-cover object-top"
                          />
                          {pageHasNew && (
                            <span className="absolute -left-1 -top-1 rounded-full bg-signal px-1.5 py-[1px] font-mono text-[9px] font-bold leading-tight text-white shadow-sm">
                              Mới
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-1.5">
                            <b className="min-w-0 flex-1 truncate text-[13px] font-semibold">{name}</b>
                            <span className="shrink-0 font-mono text-[10.5px] text-muted">{states.length}</span>
                          </span>
                          <em className="block truncate text-[11px] not-italic text-muted">
                            {authorOf(latest)} · {timeAgoFull(latest.createdAt)}
                          </em>
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={isOpen ? `Thu gọn ${name}` : `Mở rộng ${name}`}
                        aria-expanded={isOpen}
                        onClick={() => setExpandedPages((m) => ({ ...m, [pageKey]: !isOpen }))}
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"
                      >
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? "" : "-rotate-90"}`} />
                      </button>
                    </div>
                    {isOpen && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 pl-[42px]">
                        {states.map((st) => {
                          const on = pageOn && stateOf(selected!) === st.state;
                          const stNew = isStateNew(seenStore, app, name, st.state, st.latest.createdAt);
                          const missingDevices = DEVICE_IDS.filter((d) => !st.devices.has(d));
                          return (
                            <button
                              key={st.state}
                              type="button"
                              onClick={() => pickRow(st.latest)}
                              title={
                                missingDevices.length
                                  ? `Đã chụp: ${DEVICE_IDS.filter((d) => st.devices.has(d)).map((d) => DEVICES[d].label).join(", ")} · Thiếu: ${missingDevices.map((d) => DEVICES[d].label).join(", ")}`
                                  : "Đủ 3 thiết bị"
                              }
                              className={`relative flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11.5px] ${
                                on ? "border-ink bg-ink text-canvas" : "border-hairline-strong text-muted hover:text-ink"
                              }`}
                            >
                              {st.state}
                              <span className="ml-0.5 inline-flex items-center gap-[2px]" aria-label={`Đã chụp ${st.devices.size}/3 thiết bị`}>
                                {DEVICE_IDS.map((d) => (
                                  <span
                                    key={d}
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      st.devices.has(d)
                                        ? on
                                          ? "bg-canvas"
                                          : "bg-ink/60"
                                        : d === device
                                          ? "bg-signal"
                                          : "border border-current opacity-35"
                                    }`}
                                  />
                                ))}
                              </span>
                              {stNew && (
                                <span
                                  aria-label="Trạng thái mới"
                                  data-testid="state-new-dot"
                                  className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-signal ring-2 ${
                                    pageOn ? "ring-elevated" : "ring-canvas"
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === "flows" && (
          <FlowRail
            app={app}
            flows={flows}
            patterns={patterns}
            screens={visibleScreens}
            device={device}
            selectedFlowId={activeFlow?.id ?? ""}
            selectedPattern={selectedPattern}
            search={flowSearch}
            onSearch={setFlowSearch}
            onSelectFlow={(f) => {
              setSelectedPattern(null);
              setSelectedFlowId(f.id);
            }}
            onSelectPattern={(slug) => {
              const matchingFlow = flows.find(
                (f) => normalizeKey(f.app) === normalizeKey(app) && f.pattern === slug,
              );
              if (matchingFlow) {
                setSelectedPattern(null);
                setSelectedFlowId(matchingFlow.id);
              } else {
                setSelectedPattern(slug);
              }
            }}
          />
        )}

        {tab === "assemble" && (
          <AssembleRail
            value={assemble}
            presets={presets}
            onChange={setAssemble}
            onSavePreset={savePreset}
            onDeletePreset={deletePreset}
          />
        )}
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 border-b border-hairline px-3.5 py-2.5 md:px-5">
          {!narrowScreen && tabButtons}

          <div hidden={tab === "appkit"} className="no-scrollbar flex overflow-x-auto rounded-full border border-hairline-strong bg-elevated p-[3px]">
            {DEVICE_IDS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => switchDevice(d)}
                className={`flex items-baseline gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12.5px] md:px-3 ${
                  device === d ? "bg-ink text-canvas" : "text-muted hover:text-ink"
                }`}
              >
                {DEVICES[d].label}
                <small className="hidden font-mono text-[10px] opacity-70 lg:inline">
                  {DEVICES[d].width}×{DEVICES[d].height}
                </small>
              </button>
            ))}
          </div>

          <div className="flex w-full items-center justify-between gap-2 sm:ml-auto sm:w-auto sm:justify-end">
            {tab === "screens" && (
              <>
                <div className="flex rounded-full border border-hairline-strong bg-elevated p-[3px]">
                  <button
                    type="button"
                    onClick={() => switchMode("saved")}
                    className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] ${
                      mode === "saved" ? "bg-ink text-canvas" : "text-muted"
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" /> Ảnh đã lưu
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("live")}
                    className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] ${
                      mode === "live" ? "bg-ink text-canvas" : "text-muted"
                    }`}
                  >
                    <MonitorPlay className="h-3.5 w-3.5" /> Chạy thật
                  </button>
                </div>
                <div className="flex items-center gap-1.5" title="Màu nền sân khấu">
                  {BACKDROPS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Nền ${c}`}
                      onClick={() => pickBg(c)}
                      className={`h-5 w-5 rounded-full border border-hairline-strong ${
                        bg === c ? "outline outline-2 outline-offset-2 outline-signal" : ""
                      }`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </>
            )}

            {tab === "flows" && activeFlow && flowProgress && (
              <>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted">
                  {flowProgress.captured}/{flowProgress.total} nhánh đã chụp
                </span>
                <button
                  type="button"
                  disabled={runningFlow}
                  onClick={runActiveFlow}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-hairline-strong bg-elevated px-3 py-1.5 text-[12.5px] font-medium transition-colors hover:border-signal hover:text-signal disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" /> {runningFlow ? "Đang chạy…" : "Chạy luồng"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShotName(activeFlow.name);
                    setShotState("");
                    setMode("live");
                    setTab("screens");
                    setMsg("");
                    setRetryKind(null);
                    syncUrl({ app, tab: "screens", mode: "live" }, "push");
                  }}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3.5 py-1.5 text-[12.5px] font-semibold text-canvas transition-colors hover:bg-signal"
                >
                  <Camera className="h-3.5 w-3.5" /> Chụp nhánh
                </button>
              </>
            )}

            {tab === "assemble" && (
              <>
                <button
                  type="button"
                  onClick={copyTokens}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-hairline-strong bg-elevated px-3 py-1.5 text-[12.5px] font-medium hover:border-ink/40"
                >
                  {copiedToken ? <Check className="h-3.5 w-3.5 text-signal" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedToken ? "Đã chép" : "Xuất token"}
                </button>
                <button
                  type="button"
                  onClick={sendAssembleToForge}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-hairline-strong bg-elevated px-3 py-1.5 text-[12.5px] font-medium hover:border-signal hover:text-signal"
                >
                  Gửi sang Forge <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveAssembledState}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3.5 py-1.5 text-[12.5px] font-semibold text-canvas transition-colors hover:bg-signal disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" /> {busy ? "Đang lưu…" : "Lưu trạng thái"}
                </button>
              </>
            )}
          </div>
        </div>

        {tab === "screens" && mode === "live" && (
          <div className="flex flex-wrap items-center gap-2 border-b border-hairline px-4 py-2 md:px-5">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              aria-label="Địa chỉ trang"
              className="min-w-[200px] flex-1 rounded-full border border-hairline-strong bg-elevated px-3 py-1.5 font-mono text-[12.5px] outline-none focus:border-signal"
            />
            <input
              value={shotName}
              onChange={(e) => setShotName(e.target.value)}
              placeholder="Trang, vd: Đăng nhập"
              aria-label="Tên trang"
              className="w-[160px] rounded-full border border-hairline-strong bg-elevated px-3 py-1.5 text-[13px] outline-none focus:border-signal"
            />
            <input
              value={shotState}
              onChange={(e) => setShotState(e.target.value)}
              placeholder={`Trạng thái: ${DEFAULT_STATE}`}
              aria-label="Trạng thái"
              className="w-[160px] rounded-full border border-hairline-strong bg-elevated px-3 py-1.5 text-[13px] outline-none focus:border-signal"
            />
            <button
              type="button"
              disabled={busy}
              onClick={captureNow}
              className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-canvas transition-colors hover:bg-signal disabled:opacity-50"
            >
              <Camera className="h-3.5 w-3.5" /> {busy ? "Đang chụp…" : "Chụp 3 thiết bị"}
            </button>
          </div>
        )}

        {tab === "screens" ? (
          <div
            ref={stageRef}
            className="relative flex min-h-[70dvh] flex-1 items-center justify-center overflow-hidden transition-colors md:min-h-0"
            style={{ background: bg }}
          >
            {mode === "saved" ? (
              shown ? (
                compare && previous ? (
                  <div className="flex items-start gap-4">
                    {[previous, shown].map((s, i) => (
                      <figure key={s.id} className="flex flex-col items-center gap-1.5">
                        <DeviceFrame device={device} scale={pairScale}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/studio/image/${s.id}`} alt={s.name} className="block w-full" />
                        </DeviceFrame>
                        <figcaption className={`font-mono text-[11px] ${dark ? "text-white/60" : "text-muted"}`}>
                          {i === 0 ? "Trước" : "Sau"} · {s.by ?? "User"} · {timeAgo(s.createdAt)}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                ) : (
                  <DeviceFrame device={device} scale={scale}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/studio/image/${shown.id}`} alt={shown.name} className="block w-full" />
                  </DeviceFrame>
                )
              ) : (
                <p className={`max-w-[320px] text-center text-[14px] ${dark ? "text-white/60" : "text-muted"}`}>
                  {selected
                    ? `Chưa có ảnh “${selected.name}” cho ${DEVICES[device].label}. Chụp lại ở chế độ Chạy thật.`
                    : "Chọn một màn ở cột trái."}
                </p>
              )
            ) : (
              <LiveStage
                app={app}
                url={url}
                screenId={shown && shown.url === url ? shown.id : undefined}
                shot={shown && shown.url === url ? shown : undefined}
                scale={scale}
                dark={dark}
                onLoopback={onLoopback}
                viewport={DEVICES[device]}
                frame={(node, s) => (
                  <DeviceFrame key={device} device={device} scale={s}>
                    {node}
                  </DeviceFrame>
                )}
                frameWidth={(s) => (DEVICES[device].width + 2 * FRAME[device].pad) * s}
              />
            )}

            {mode === "saved" && shown && (shown.review || editingReview) && (
              <div className="absolute right-4 top-4 z-20 w-[268px] rounded-[14px] border border-hairline-strong bg-elevated/95 p-3 text-ink shadow-[0_12px_30px_-16px_rgba(17,19,24,0.35)] backdrop-blur-md">
                {activeReview ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted">Nhận xét UI</span>
                      <select
                        value={activeReview.score}
                        onChange={(e) => {
                          const score = e.target.value;
                          setReviewDraft((cur) => (cur && cur.screenId === shown.id ? { ...cur, score } : cur));
                        }}
                        aria-label="Điểm"
                        className="rounded-full border border-hairline-strong bg-canvas px-2 py-0.5 font-mono text-[11px]"
                      >
                        <option value="">Không điểm</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={String(n)}>
                            {n}/5
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      rows={3}
                      value={activeReview.text}
                      onChange={(e) => {
                        const text = e.target.value;
                        setReviewDraft((cur) => (cur && cur.screenId === shown.id ? { ...cur, text } : cur));
                      }}
                      placeholder="Ghi ngắn gọn chỗ ổn / chỗ cần sửa…"
                      className="w-full resize-none rounded-[10px] border border-hairline-strong bg-canvas p-2 text-[12px] outline-none focus:border-signal"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReviewDraft(null)}
                        className="rounded-full border border-hairline-strong px-2.5 py-1 text-[11px] text-muted hover:text-ink"
                      >
                        Huỷ
                      </button>
                      <button
                        type="button"
                        disabled={!canSaveReviewDraft(activeReview, shown.id, busy)}
                        onClick={saveReview}
                        className="rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-canvas hover:bg-signal disabled:opacity-40"
                      >
                        Lưu
                      </button>
                    </div>
                  </div>
                ) : (
                  shown.review && (
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted">
                          Review · {shown.review.by ?? "agent"}
                        </span>
                        {shown.review.score !== undefined && (
                          <span className="rounded-full bg-signal/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-signal">
                            {shown.review.score}/5
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] leading-snug text-ink">{shown.review.comment}</p>
                    </div>
                  )
                )}
              </div>
            )}

            <div
              className={`absolute bottom-3 left-4 right-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] ${
                dark ? "text-white/60" : "text-muted"
              }`}
            >
              {mode === "saved" && shown ? (
                <>
                  <span>{Math.round(scale * 100)}%</span>
                  <span
                    data-testid="stage-author-time"
                    className={`font-sans text-[12px] font-semibold ${dark ? "text-white/90" : "text-ink"}`}
                  >
                    {authorOf(shown)} · {timeAgoFull(shown.createdAt)}
                  </span>
                </>
              ) : (
                <span>
                  {DEVICES[device].label} · {DEVICES[device].width}×{DEVICES[device].height} · {Math.round(scale * 100)}%
                </span>
              )}
              {mode === "saved" && shown && (
                <>
                  {sourceFlowOfShown?.pattern && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPattern(null);
                        setSelectedFlowId(sourceFlowOfShown.id);
                        switchTab("flows");
                      }}
                      className="hover:text-signal"
                    >
                      từ luồng {sourceFlowOfShown.pattern}
                    </button>
                  )}
                  {shown.note && <span className="max-w-[320px] truncate">“{shown.note}”</span>}
                  {versions.length > 1 && (
                    <span className="flex items-center gap-1">
                      Bản:
                      {versions.map((v) => {
                        const vNew = isScreenNew(seenStore, v);
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => pickVersion(v)}
                            className={`inline-flex items-center gap-1 rounded-full px-1.5 ${v.id === shown.id ? "bg-ink text-canvas" : "hover:text-ink"}`}
                          >
                            {vNew && <span aria-label="Bản mới" className="h-1.5 w-1.5 rounded-full bg-signal" />}
                            {timeAgo(v.createdAt)}
                          </button>
                        );
                      })}
                    </span>
                  )}
                  {previous && (
                    <button
                      type="button"
                      onClick={() => setCompare((c) => !c)}
                      className={`flex items-center gap-1 rounded-full px-1.5 ${compare ? "bg-ink text-canvas" : "hover:text-ink"}`}
                    >
                      <Columns2 className="h-3 w-3" /> So bản trước
                    </button>
                  )}
                  {shown.url && (
                    <button
                      type="button"
                      onClick={() => {
                        setUrl(shown.url!);
                        switchMode("live");
                      }}
                      className="flex items-center gap-1 hover:text-ink"
                    >
                      <ExternalLink className="h-3 w-3" /> Chạy thật
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReviewDraft((cur) => toggleReviewDraft(cur, shown))}
                    className={`flex items-center gap-1 rounded-full px-1.5 ${editingReview ? "bg-ink text-canvas" : "hover:text-ink"}`}
                  >
                    <MessageSquare className="h-3 w-3" /> {shown.review ? "Sửa review" : "Nhận xét"}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(shown)}
                    className="ml-auto flex items-center gap-1 hover:text-signal"
                    aria-label="Xoá ảnh này"
                  >
                    <Trash2 className="h-3 w-3" /> Xoá
                  </button>
                </>
              )}
              {pendingDelete && (
                <span className="inline-flex items-center gap-2 rounded-full bg-ink px-2.5 py-0.5 text-canvas">
                  Đã xoá “{pendingDelete.screen.name}”
                  <button type="button" onClick={undoDelete} className="inline-flex items-center gap-1 font-semibold text-signal hover:underline">
                    <RotateCcw className="h-3 w-3" /> Hoàn tác
                  </button>
                </span>
              )}
              {msg && (
                <span className="inline-flex items-center gap-2 text-signal">
                  {msg}
                  {retryKind === "capture" && (
                    <button type="button" onClick={captureNow} className="underline hover:text-ink">
                      Thử lại
                    </button>
                  )}
                </span>
              )}
            </div>
          </div>
        ) : tab === "appkit" ? (
          <AppKitTab store={appKit} />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3.5 md:px-5 md:py-4">
            {msg && (
              <div className="mb-3 flex items-center justify-between gap-2 rounded-full border border-hairline-strong bg-elevated px-3.5 py-1.5 font-mono text-[11.5px] text-signal">
                <span>{msg}</span>
                {retryKind === "flow" && (
                  <button type="button" onClick={runActiveFlow} className="shrink-0 font-semibold underline hover:text-ink">
                    Thử lại
                  </button>
                )}
              </div>
            )}

            {tab === "flows" && (
              <FlowStage
                flow={activeFlow}
                pattern={activePatternObj}
                allFlows={flows}
                screens={visibleScreens}
                device={device}
                onOpenScreen={(s) => {
                  setApp(s.app);
                  setSelected(s);
                  setDevice(s.device);
                  setMode("saved");
                  markScreenStateSeen(s, visibleScreens);
                  setTab("screens");
                  setMsg("");
                  setRetryKind(null);
                  syncUrl({ app: s.app, tab: "screens", screenId: s.id, mode: "saved" }, "push");
                }}
                onPickAppFlow={(targetApp, targetFlowId) => {
                  setApp(targetApp);
                  setSelectedPattern(null);
                  setSelectedFlowId(targetFlowId);
                  syncUrl({ app: targetApp, tab: "flows" }, "replace");
                }}
                onCaptureBranch={(pageName, stateName) => {
                  setShotName(pageName);
                  setShotState(stateName);
                  setMode("live");
                  setTab("screens");
                  setMsg("");
                  setRetryKind(null);
                  syncUrl({ app, tab: "screens", mode: "live" }, "push");
                }}
              />
            )}

            {tab === "assemble" && (
              <AssembleStage
                app={app}
                device={device}
                value={assemble}
                onChange={setAssemble}
                onPreviewSpecimen={openSpecimen}
              />
            )}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
