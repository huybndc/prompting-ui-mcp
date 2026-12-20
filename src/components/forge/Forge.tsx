"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Eraser,
  FolderGit2,
  FolderSearch,
  HelpCircle,
  History,
  ImagePlus,
  Loader2,
  MousePointerClick,
  Plus,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Send,
  Sparkles,
  Terminal,
  ThumbsDown,
  ThumbsUp,
  Wand2,
  WifiOff,
  X,
} from "lucide-react";
import { useOverlay } from "@/components/overlay/OverlayProvider";
import type { TermPayload } from "@/components/overlay/FloatingOverlay";
import { buildTermMatcher } from "@/components/ui/HighlightedText";
import { PromptMarkdown } from "@/components/ui/PromptMarkdown";
import { Favorite } from "@/components/specimens/Favorite";
import { SpecimenStage } from "@/components/specimens";
import { ANGLE_OPTIONS, FORMAT_OPTIONS, OptionPreviewCard } from "./OptionPreview";
import { IdeaBuilder } from "./IdeaBuilder";
import { GUARDRAILS, DEFAULT_GUARDRAILS } from "@/data/guardrails";
import { SPECIMENS, getSpecimen } from "@/data/specimens";
import { extractLocalTerms } from "@/data/glossary";
import type { DiscoveredProject, ForgeAngle, ForgeFormat, ForgeResponse, ProjectListResponse, ProjectScanResponse } from "@/lib/types";
import { HISTORY_KEY, parseHistory, pushHistory, rateHistory, type HistoryEntry, type Outcome } from "@/lib/history";
import { buildDeskPreview } from "@/lib/desk-confirm";
import { deskProjectOptions } from "@/lib/desk-projects";
import { DeskSendCard } from "./DeskSendCard";
import { MAX_FORGE_IMAGES, imageFiles, prepareImage, type ForgeImage } from "@/lib/forge-image-client";
import {
  FORGE_DRAFT_KEY,
  applyIncomingBrief,
  clearDraftKeepingSettings,
  hasForgeDraft,
  parseForgeDraft,
  serializeForgeDraft,
  type ForgeDraft,
  type ForgeLanguage,
} from "@/lib/forge-draft";
import type { SpecimenLock } from "@/lib/specimen-lock";

function timeAgo(at: number): string {
  const min = Math.round((Date.now() - at) / 60_000);
  if (min < 1) return "vừa xong";
  if (min < 60) return `${min} phút`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} giờ` : `${Math.round(h / 24)} ngày`;
}

const STARTERS = [
  { icon: ScrollText, text: "Sửa layout mất nút khi cuộn", detail: "Danh sách dài đẩy nút Lưu ra khỏi màn hình, phải cuộn cả trang mới thấy." },
  { icon: Sparkles, text: "Thêm hiệu ứng mượt & trạng thái đang tải", detail: "Bấm nút thì đứng hình, dữ liệu hiện ra cái bụp, nhìn rất cứng." },
  { icon: RefreshCw, text: "Fix lỗi F5 mất dữ liệu", detail: "Điền form xong lỡ bấm F5 là mất sạch, người dùng phải nhập lại từ đầu." },
];

interface ProjectProfile {
  name: string;
  path: string;
  context?: string;
}

const CTX_KEY = "prompting-project-context";
const PROFILES_KEY = "prompting-project-profiles";
const UNDO_MS = 6000;
const DEFAULT_PROFILES: ProjectProfile[] = [];  // Discover projects via /api/project-scan.

export function Forge() {
  const {
    selectedSpecimens,
    specimenLock,
    swapBriefSpecimens,
    removeSpecimen,
    clearSpecimens,
    restoreSpecimenLock,
    openSpecimen,
    openTerm,
    toast,
  } = useOverlay();
  const [input, setInput] = useState("");
  const [guardrails, setGuardrails] = useState<string[]>(DEFAULT_GUARDRAILS);
  const [format, setFormat] = useState<ForgeFormat>("standard");
  const [angle, setAngle] = useState<ForgeAngle>("direct");
  const [hoveredAngle, setHoveredAngle] = useState<ForgeAngle | null>(null);
  const [pinnedAngleHelp, setPinnedAngleHelp] = useState(false);
  const [hoveredFormat, setHoveredFormat] = useState<ForgeFormat | null>(null);
  const [pinnedFormatHelp, setPinnedFormatHelp] = useState(false);
  const angleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const formatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [projectContext, setProjectContext] = useState("");
  const [profiles, setProfiles] = useState<ProjectProfile[]>(DEFAULT_PROFILES);
  const [pendingRemove, setPendingRemove] = useState<{ profile: ProjectProfile; index: number; prevContext: string | null } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scanning, setScanning] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [newPath, setNewPath] = useState("");
  const [discovered, setDiscovered] = useState<DiscoveredProject[] | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [showIdeaBuilder, setShowIdeaBuilder] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ForgeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useState<ForgeLanguage>("EN");
  const [translatingVi, setTranslatingVi] = useState(false);
  const [viError, setViError] = useState<string | null>(null);
  const viAbortRef = useRef<AbortController | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastInput, setLastInput] = useState("");
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [pendingDraftClear, setPendingDraftClear] = useState<{ draft: ForgeDraft; specimens: SpecimenLock } | null>(null);
  const draftUndoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [multiline, setMultiline] = useState(false);
  const [images, setImages] = useState<ForgeImage[]>([]);
  const [previewImageId, setPreviewImageId] = useState<string | null>(null);
  const previewCloseRef = useRef<HTMLButtonElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [deskPreviewAt, setDeskPreviewAt] = useState<Date | null>(null);

  useEffect(() => {
    try {
      setHistory(parseHistory(localStorage.getItem(HISTORY_KEY)));
      setProjectContext(localStorage.getItem(CTX_KEY) ?? "");
      const saved = JSON.parse(localStorage.getItem(PROFILES_KEY) ?? "null") as unknown;
      if (Array.isArray(saved)) {
        setProfiles(
          saved.filter((p): p is ProjectProfile => !!p && typeof p.name === "string" && typeof p.path === "string"),
        );
      }

      let restored = parseForgeDraft(localStorage.getItem(FORGE_DRAFT_KEY), DEFAULT_GUARDRAILS);

      const rawDraft = sessionStorage.getItem("prompting-forge-draft");
      if (rawDraft) {
        sessionStorage.removeItem("prompting-forge-draft");
        let text = rawDraft;
        let source = "";
        let specimenIds: string[] | null = null;
        try {
          const parsed = JSON.parse(rawDraft) as { text?: string; source?: string; specimenIds?: unknown };
          if (typeof parsed?.text === "string") {
            text = parsed.text;
            source = parsed.source ?? "";
          }
          if (Array.isArray(parsed?.specimenIds)) {
            specimenIds = parsed.specimenIds.filter((x): x is string => typeof x === "string");
          }
        } catch {
          /* plain string draft */
        }
        if (specimenIds) swapBriefSpecimens(specimenIds);
        if (text.trim()) {
          const base: ForgeDraft = restored ?? {
            input: "",
            lastInput: "",
            result: null,
            language: "EN",
            angle: "direct",
            format: "standard",
            guardrails: DEFAULT_GUARDRAILS,
            historyId: null,
          };
          restored = applyIncomingBrief(base, text);
          toast(source === "voice" ? "Đã nhận lời nói từ Voice" : "Đã nhận design brief từ Xưởng UI");
          setTimeout(() => taRef.current?.focus(), 60);
        }
      }

      if (restored) {
        setInput(restored.input);
        setLastInput(restored.lastInput);
        setResult(restored.result);
        setLanguage(restored.language);
        setAngle(restored.angle);
        setFormat(restored.format);
        setGuardrails(restored.guardrails);
        setHistoryId(restored.historyId);
      }
    } catch {
      /* ignore */
    }
    setDraftHydrated(true);
  }, [toast, swapBriefSpecimens]);

  useEffect(() => {
    if (!draftHydrated) return;
    try {
      localStorage.setItem(
        FORGE_DRAFT_KEY,
        serializeForgeDraft({ input, lastInput, result, language, angle, format, guardrails, historyId }),
      );
    } catch {
      /* quota full or storage blocked */
    }
  }, [draftHydrated, input, lastInput, result, language, angle, format, guardrails, historyId]);

  const saveProfiles = useCallback((next: ProjectProfile[]) => {
    setProfiles(next);
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const updateHistory = useCallback((fn: (list: HistoryEntry[]) => HistoryEntry[]) => {
    setHistory((list) => {
      const next = fn(list);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        /* quota full: keep in memory only */
      }
      return next;
    });
  }, []);

  const activeProject = profiles.find((p) => !!p.context && p.context === projectContext.trim())?.name;
  const missingDefaults = useMemo(
    () => DEFAULT_PROFILES.filter((d) => !profiles.some((p) => p.path === d.path)),
    [profiles],
  );

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      if (draftUndoTimerRef.current) clearTimeout(draftUndoTimerRef.current);
      if (angleTimerRef.current) clearTimeout(angleTimerRef.current);
      if (formatTimerRef.current) clearTimeout(formatTimerRef.current);
    };
  }, []);

  const dismissDraftUndo = useCallback(() => {
    if (draftUndoTimerRef.current) {
      clearTimeout(draftUndoTimerRef.current);
      draftUndoTimerRef.current = null;
    }
    setPendingDraftClear(null);
  }, []);

  const clearDraft = useCallback(() => {
    if (draftUndoTimerRef.current) clearTimeout(draftUndoTimerRef.current);
    const snapshot: ForgeDraft = { input, lastInput, result, language, angle, format, guardrails, historyId };
    const specimensSnapshot: SpecimenLock = { ids: [...specimenLock.ids], fromBrief: [...specimenLock.fromBrief] };
    abortRef.current?.abort();
    setLoading(false);
    setError(null);
    setDeskPreviewAt(null);
    const cleared = clearDraftKeepingSettings(snapshot);
    setInput(cleared.input);
    setLastInput(cleared.lastInput);
    setResult(cleared.result);
    setLanguage(cleared.language);
    setHistoryId(cleared.historyId);
    clearSpecimens();
    setPendingDraftClear({ draft: snapshot, specimens: specimensSnapshot });
    draftUndoTimerRef.current = setTimeout(() => {
      setPendingDraftClear(null);
      draftUndoTimerRef.current = null;
    }, UNDO_MS);
  }, [input, lastInput, result, language, angle, format, guardrails, historyId, specimenLock, clearSpecimens]);

  const undoClearDraft = useCallback(() => {
    if (!pendingDraftClear) return;
    if (draftUndoTimerRef.current) {
      clearTimeout(draftUndoTimerRef.current);
      draftUndoTimerRef.current = null;
    }
    const { draft, specimens } = pendingDraftClear;
    setInput(draft.input);
    setLastInput(draft.lastInput);
    setResult(draft.result);
    setLanguage(draft.language);
    setAngle(draft.angle);
    setFormat(draft.format);
    setGuardrails(draft.guardrails);
    setHistoryId(draft.historyId);
    restoreSpecimenLock(specimens);
    setPendingDraftClear(null);
  }, [pendingDraftClear, restoreSpecimenLock]);

  const previewIndex = previewImageId ? images.findIndex((x) => x.id === previewImageId) : -1;
  const previewImage = previewIndex >= 0 ? images[previewIndex] : null;

  useEffect(() => {
    if (!previewImage) return;
    const prev = document.activeElement as HTMLElement | null;
    previewCloseRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setPreviewImageId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [previewImage]);

  useEffect(() => {
    if (!pinnedAngleHelp && !pinnedFormatHelp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPinnedAngleHelp(false);
        setPinnedFormatHelp(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pinnedAngleHelp, pinnedFormatHelp]);

  const removeProfile = useCallback(
    (profile: ProjectProfile) => {
      const idx = profiles.findIndex((x) => x.path === profile.path);
      if (idx === -1) return;
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      const wasActive = !!profile.context && projectContext === profile.context;
      if (wasActive) setProjectContext("");
      saveProfiles(profiles.filter((x) => x.path !== profile.path));
      setPendingRemove({ profile, index: idx, prevContext: wasActive ? projectContext : null });
      undoTimerRef.current = setTimeout(() => {
        setPendingRemove(null);
        undoTimerRef.current = null;
      }, UNDO_MS);
    },
    [profiles, projectContext, saveProfiles],
  );

  const undoRemoveProfile = useCallback(() => {
    if (!pendingRemove) return;
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    const { profile, index, prevContext } = pendingRemove;
    if (!profiles.some((p) => p.path === profile.path)) {
      const next = [...profiles];
      next.splice(Math.min(index, next.length), 0, profile);
      saveProfiles(next);
    }
    if (prevContext !== null) setProjectContext(prevContext);
    setPendingRemove(null);
    toast(`Đã hoàn tác ${profile.name}`);
  }, [pendingRemove, profiles, saveProfiles, toast]);

  const restoreDefaultProfiles = useCallback(() => {
    if (!missingDefaults.length) return;
    const next = [...profiles];
    for (const def of missingDefaults) {
      if (!next.some((p) => p.path === def.path)) next.push(def);
    }
    saveProfiles(next);
    if (pendingRemove && missingDefaults.some((d) => d.path === pendingRemove.profile.path)) {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      setPendingRemove(null);
    }
    toast("Đã khôi phục dự án mặc định");
  }, [missingDefaults, pendingRemove, profiles, saveProfiles, toast]);

  const loadDiscoveredProjects = useCallback(async () => {
    setLoadingProjects(true);
    setPickerError(null);
    try {
      const res = await fetch("/api/project-scan");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as ProjectListResponse;
      setDiscovered(Array.isArray(data.projects) ? data.projects : []);
    } catch {
      setPickerError("Không quét được thư mục ~/projects.");
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  const toggleProjectPicker = useCallback(() => {
    setShowPicker((open) => {
      const next = !open;
      if (next) {
        setManualMode(false);
        if (discovered === null) loadDiscoveredProjects();
      }
      return next;
    });
  }, [discovered, loadDiscoveredProjects]);

  const scanProject = useCallback(
    async (projectPath: string, preferredName?: string) => {
      setScanning(projectPath);
      try {
        const res = await fetch("/api/project-scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: projectPath }),
        });
        const data = (await res.json()) as ProjectScanResponse & { error?: string };
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        setProjectContext(data.context);
        const existing = profiles.find((p) => p.path === projectPath || p.path === data.path);
        const profile: ProjectProfile = {
          name: existing?.name ?? preferredName ?? data.name,
          path: data.path || projectPath,
          context: data.context,
        };
        saveProfiles(existing ? profiles.map((p) => (p.path === existing.path ? profile : p)) : [...profiles, profile]);
        setShowPicker(false);
        setManualMode(false);
        setNewPath("");
        toast(`Đã nạp ngữ cảnh ${profile.name}${data.provider === "offline" ? " (offline)" : ""}`);
      } catch (e) {
        toast((e as Error).message || "Không quét được dự án");
      } finally {
        setScanning(null);
      }
    },
    [profiles, saveProfiles, toast],
  );

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "0px";
    const h = Math.min(ta.scrollHeight, 168);
    ta.style.height = `${h}px`;
    setMultiline(h > 34);
  }, [input]);

  const addImages = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      const room = MAX_FORGE_IMAGES - images.length;
      if (room <= 0) {
        toast(`Tối đa ${MAX_FORGE_IMAGES} ảnh`);
        return;
      }
      if (files.length > room) toast(`Tối đa ${MAX_FORGE_IMAGES} ảnh, đã bỏ ${files.length - room} ảnh`);
      const urls = await Promise.all(files.slice(0, room).map((f) => prepareImage(f).catch(() => null)));
      if (urls.some((u) => !u)) toast("Ảnh này không dùng được");
      const added = urls.filter((u): u is string => !!u).map((dataUrl) => ({ id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, dataUrl }));
      if (added.length) setImages((cur) => [...cur, ...added].slice(0, MAX_FORGE_IMAGES));
    },
    [images.length, toast],
  );

  const forge = useCallback(
    async (raw: string, specimensOverride?: string[], angleOverride?: ForgeAngle) => {
      const text = raw.trim();
      if (!text) return;
      abortRef.current?.abort();
      viAbortRef.current?.abort();
      setTranslatingVi(false);
      setViError(null);
      const ac = new AbortController();
      abortRef.current = ac;
      setLoading(true);
      setError(null);
      setDeskPreviewAt(null);
      dismissDraftUndo();
      setLastInput(text);
      try {
        localStorage.setItem(CTX_KEY, projectContext);
      } catch {
        /* ignore */
      }
      try {
        const res = await fetch("/api/forge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ac.signal,
          body: JSON.stringify({
            rawInput: text,
            guardrails,
            projectContext: projectContext.trim() || undefined,
            selectedSpecimens: specimensOverride ?? selectedSpecimens,
            format,
            angle: angleOverride ?? angle,
            images: images.length ? images.map((i) => i.dataUrl) : undefined,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as ForgeResponse;
        const entry: HistoryEntry = {
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          at: Date.now(),
          input: text,
          angle: angleOverride ?? angle,
          format,
          project: activeProject,
          result: data,
        };
        updateHistory((list) => pushHistory(list, entry));
        setHistoryId(entry.id);
        setLanguage("EN");
        setResult(data);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
      } finally {
        if (abortRef.current === ac) setLoading(false);
      }
    },
    [guardrails, projectContext, selectedSpecimens, format, angle, activeProject, updateHistory, dismissDraftUndo, images],
  );

  function restore(entry: HistoryEntry) {
    abortRef.current?.abort();
    viAbortRef.current?.abort();
    setLoading(false);
    setTranslatingVi(false);
    setViError(null);
    setError(null);
    setDeskPreviewAt(null);
    dismissDraftUndo();
    setInput(entry.input);
    setLastInput(entry.input);
    setAngle(entry.angle);
    setFormat(entry.format);
    setLanguage("EN");
    setResult(entry.result);
    setHistoryId(entry.id);
    setShowHistory(false);
  }

  const current = history.find((e) => e.id === historyId);
  const showDeskPreview = deskPreviewAt !== null && result !== null;

  const deskPreview = useCallback(
    (project?: string) => {
      if (!result || !deskPreviewAt) return "";
      return buildDeskPreview({ markdown: result.markdown, input: lastInput || input, angle: result.angle, project, at: deskPreviewAt });
    },
    [result, deskPreviewAt, lastInput, input],
  );

  /** Pins the prompt to SPEC.md without opening a session. */
  const sendToDesk = useCallback(async (project?: string) => {
    if (!result || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/desk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          markdown: result.markdown,
          input: lastInput || input,
          angle: result.angle,
          project,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setDeskPreviewAt(null);
      let copiedToo = false;
      try {
        await navigator.clipboard.writeText(result.markdown);
        copiedToo = true;
      } catch {
        /* clipboard blocked: SPEC.md still has it */
      }
      toast(copiedToo ? "Đã ghim vào SPEC.md của Desk · đã copy để dán vào ô terminal" : "Đã ghim vào SPEC.md của Desk");
    } catch (e) {
      toast((e as Error).message || "Không gửi được sang Desk");
    } finally {
      setSending(false);
    }
  }, [result, sending, lastInput, input, toast]);

  const toggleDeskPreview = useCallback(() => {
    if (deskPreviewAt === null && discovered === null) loadDiscoveredProjects();
    setDeskPreviewAt((prev) => (prev !== null ? null : new Date()));
  }, [deskPreviewAt, discovered, loadDiscoveredProjects]);

  const selectLanguage = useCallback(
    async (lang: ForgeLanguage) => {
      setLanguage(lang);
      if (lang !== "VI" || !result || result.markdownVi || result.provider === "offline") return;
      viAbortRef.current?.abort();
      const ac = new AbortController();
      viAbortRef.current = ac;
      setTranslatingVi(true);
      setViError(null);
      const targetMarkdown = result.markdown;
      const targetHistoryId = historyId;
      try {
        const res = await fetch("/api/forge/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ac.signal,
          body: JSON.stringify({ markdown: targetMarkdown }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { markdownVi?: string; ok?: boolean };
        if (ac.signal.aborted) return;
        const text = typeof data.markdownVi === "string" ? data.markdownVi.trim() : "";
        if (!text || data.ok === false) {
          setViError(text || "Chưa dịch được bản VI (Groq đang bận). Bản EN vẫn dùng được; bấm thử lại.");
          return;
        }
        setResult((cur) => (cur && cur.markdown === targetMarkdown ? { ...cur, markdownVi: text } : cur));
        if (targetHistoryId) {
          updateHistory((list) =>
            list.map((e) => (e.id === targetHistoryId ? { ...e, result: { ...e.result, markdownVi: text } } : e)),
          );
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          setViError("Chưa dịch được bản VI (mất kết nối). Bản EN vẫn dùng được; bấm thử lại.");
        }
      } finally {
        if (viAbortRef.current === ac) setTranslatingVi(false);
      }
    },
    [result, historyId, updateHistory],
  );

  function pickAngle(next: ForgeAngle) {
    if (next === angle) return;
    setAngle(next);
    if (result && lastInput) forge(lastInput, undefined, next);
  }

  function answerNudge(question: string, option: string) {
    const base = (lastInput || input).trim().replace(/[.\s]*$/, "");
    const next = `${base}. ${question.replace(/\?$/, "")}: ${option}.`;
    setInput(next);
    forge(next);
  }

  const showStarters = !input.trim() && !result && !loading;

  const terms = useMemo<TermPayload[]>(() => {
    if (!result) return [];
    const list: TermPayload[] = result.upgradedTerms.map((t) => ({ term: t.term, ipa: t.ipa, meaning: t.meaning, specimenId: t.specimenId, from: t.from }));
    for (const id of [...selectedSpecimens, ...result.suggestedSpecimenIds]) {
      const s = getSpecimen(id);
      if (s) list.push({ term: s.name.replace(/\s*\(.*\)$/, ""), ipa: s.ipa, meaning: s.description, specimenId: s.id });
    }
    for (const g of extractLocalTerms(result.markdown, 40)) {
      list.push({ term: g.term, ipa: g.ipa, meaning: g.meaning, hayDocNham: g.hayDocNham, specimenId: g.specimenId });
      for (const a of g.aliases ?? []) if (a.length > 3) list.push({ term: a, ipa: g.ipa, meaning: g.meaning, hayDocNham: g.hayDocNham, specimenId: g.specimenId });
    }
    return list;
  }, [result, selectedSpecimens]);
  const matcher = useMemo(() => buildTermMatcher(terms), [terms]);

  const suggested = (result?.suggestedSpecimenIds ?? []).filter((id) => !selectedSpecimens.includes(id) && getSpecimen(id));
  const lockedChanged = result && lastInput && selectedSpecimens.some((id) => !result.upgradedTerms.some((t) => t.specimenId === id));

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast("Trình duyệt chặn clipboard");
    }
  }

  return (
    <div className={`mx-auto flex w-full max-w-[760px] flex-col ${result || loading ? "pt-10 sm:pt-14" : "pt-[14vh] sm:pt-[18vh]"} pb-24 transition-[padding] duration-500`}>
      <motion.div layout="position" className="mb-7 text-center">
        <h1 className="text-[34px] font-bold leading-[1.05] tracking-[-0.045em] sm:text-[46px]">
          Nói như bạn nghĩ.
          <br />
          <span className="font-serif text-[40px] font-normal italic tracking-[-0.02em] text-muted sm:text-[54px]">Prompt như kỹ sư.</span>
        </h1>
      </motion.div>

      {/* Command bar */}
      <motion.form
        layout="position"
        onSubmit={(e) => {
          e.preventDefault();
          forge(input);
        }}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false);
        }}
        onDrop={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragOver(false);
          void addImages(imageFiles(e.dataTransfer.files));
        }}
        data-testid="forge-bar"
        className={`group relative flex flex-col border py-2 pl-5 pr-2 shadow-[0_1px_0_rgba(0,0,0,0.02),0_8px_30px_-12px_rgba(0,0,0,0.12)] transition-[border-radius,border-color] duration-300 ${
          dragOver ? "border-dashed border-signal bg-signal/5" : "border-hairline-strong bg-canvas focus-within:border-signal"
        } ${multiline || images.length ? "rounded-[26px]" : "rounded-full"} ${images.length ? "pt-3" : ""}`}
      >
        {images.length > 0 && (
          <div className="mb-1.5 flex gap-2" aria-label="Ảnh đính kèm">
            {images.map((img, i) => (
              <div key={img.id} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] border border-hairline-strong bg-surface">
                <button
                  type="button"
                  onClick={() => setPreviewImageId(img.id)}
                  aria-label={`Xem ảnh ${i + 1}`}
                  title="Xem ảnh lớn"
                  data-testid={`forge-image-thumb-${i}`}
                  className="block h-full w-full cursor-zoom-in transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-signal"
                >
                  <img src={img.dataUrl} alt={`Ảnh ${i + 1}`} className="h-full w-full object-cover" />
                </button>
                {!loading && (
                  <button
                    type="button"
                    onClick={() => {
                      setImages((cur) => cur.filter((x) => x.id !== img.id));
                      setPreviewImageId((cur) => (cur === img.id ? null : cur));
                    }}
                    aria-label={`Bỏ ảnh ${i + 1}`}
                    title="Bỏ ảnh"
                    className="absolute right-[3px] top-[3px] flex h-[18px] w-[18px] items-center justify-center rounded-full bg-ink/75 text-canvas transition-colors hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal"
                  >
                    <X className="h-2.5 w-2.5" strokeWidth={3} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
        {dragOver ? (
          <div className="flex min-h-[34px] flex-1 items-center gap-2 text-[15px] font-semibold text-signal">
            <ImagePlus className="h-[17px] w-[17px]" /> Thả ảnh vào đây
          </div>
        ) : (
        <textarea
          ref={taRef}
          value={input}
          rows={1}
          onChange={(e) => {
            setInput(e.target.value);
            if (pendingDraftClear && e.target.value.trim()) dismissDraftUndo();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              forge(input);
            }
          }}
          onPaste={(e) => {
            const files = imageFiles(e.clipboardData.items);
            if (!files.length) return;
            if (!e.clipboardData.getData("text/plain")) e.preventDefault();
            void addImages(files);
          }}
          data-ring="wrapper"
          placeholder="Gõ ý tưởng thô bằng tiếng Việt…"
          aria-label="Mô tả việc bạn muốn Coding Agent làm"
          className="thin-scroll max-h-[168px] min-h-[34px] flex-1 resize-none bg-transparent py-[6px] text-[16px] leading-[22px] outline-none placeholder:text-muted/80 focus-visible:outline-none"
        />
        )}
        {!dragOver && (
          <>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              hidden
              onChange={(e) => {
                void addImages(imageFiles(e.target.files));
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={loading || images.length >= MAX_FORGE_IMAGES}
              aria-label="Thêm ảnh"
              title={images.length >= MAX_FORGE_IMAGES ? `Tối đa ${MAX_FORGE_IMAGES} ảnh` : "Thêm ảnh (hoặc dán Ctrl+V)"}
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted"
            >
              <ImagePlus className="h-[17px] w-[17px]" />
            </button>
          </>
        )}
        <motion.button
          type="submit"
          whileTap={{ scale: 0.92 }}
          disabled={!input.trim() || loading}
          aria-label="Forge prompt"
          className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-ink text-canvas transition-colors hover:bg-signal hover:text-white disabled:bg-surface disabled:text-muted"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" strokeWidth={2.4} />}
        </motion.button>
        </div>
      </motion.form>
      {loading && images.length > 0 && (
        <p role="status" className="mt-2.5 text-center text-[12px] text-muted">
          Đang đọc {images.length} ảnh…
        </p>
      )}

      {/* Draft status / Undo bar (Phương án B) */}
      <AnimatePresence initial={false} mode="wait">
        {pendingDraftClear ? (
          <motion.div
            key="draft-undo"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="mt-2.5 flex justify-center"
          >
            <span
              role="status"
              data-testid="forge-draft-undo"
              className="inline-flex items-center gap-2.5 rounded-full bg-ink px-3.5 py-1 text-[12px] text-canvas"
            >
              Đã xoá nháp
              <button
                type="button"
                onClick={undoClearDraft}
                className="inline-flex items-center gap-1 font-semibold text-signal hover:underline"
              >
                <RotateCcw className="h-3 w-3" /> Hoàn tác
              </button>
            </span>
          </motion.div>
        ) : draftHydrated && hasForgeDraft({ input, result }) ? (
          <motion.div
            key="draft-status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            data-testid="forge-draft-bar"
            className="mt-2 flex items-center justify-between gap-2 px-3 text-[12px]"
          >
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" />
              Đã giữ bản nháp trên máy này
            </span>
            <button
              type="button"
              onClick={clearDraft}
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium text-ink transition-colors hover:text-signal"
            >
              <Eraser className="h-3 w-3" /> Xoá nháp
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Options row */}
      <motion.div layout="position" className="relative z-20 mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 px-2">
        <div
          className="relative flex items-center"
          onMouseEnter={() => {
            if (angleTimerRef.current) {
              clearTimeout(angleTimerRef.current);
              angleTimerRef.current = null;
            }
          }}
          onMouseLeave={() => {
            angleTimerRef.current = setTimeout(() => setHoveredAngle(null), 120);
          }}
        >
          <div className="flex items-center rounded-full border border-hairline p-[2px]" role="radiogroup" aria-label="Góc kỹ thuật">
            {ANGLE_OPTIONS.map((a) => (
              <button
                key={a.value}
                type="button"
                role="radio"
                aria-checked={angle === a.value}
                onMouseEnter={() => setHoveredAngle(a.value)}
                onFocus={() => setHoveredAngle(a.value)}
                onBlur={() => setHoveredAngle(null)}
                onClick={() => {
                  pickAngle(a.value);
                  setPinnedAngleHelp(false);
                }}
                className={`relative flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  angle === a.value ? "text-canvas" : "text-muted hover:text-ink"
                }`}
              >
                {angle === a.value && (
                  <motion.span layoutId="angle-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
                )}
                <a.icon className="relative h-3 w-3" />
                <span className="relative">{a.label}</span>
              </button>
            ))}
            <button
              type="button"
              aria-label="Xem mô tả góc kỹ thuật"
              aria-pressed={pinnedAngleHelp}
              onClick={() => {
                setPinnedFormatHelp(false);
                setPinnedAngleHelp((v) => !v);
              }}
              className={`ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-muted transition-colors hover:text-ink ${
                pinnedAngleHelp ? "bg-surface text-signal" : ""
              }`}
            >
              <HelpCircle className="h-3 w-3" />
            </button>
          </div>
          <OptionPreviewCard
            category="Góc kỹ thuật"
            item={
              hoveredAngle
                ? ANGLE_OPTIONS.find((a) => a.value === hoveredAngle) ?? null
                : pinnedAngleHelp
                  ? ANGLE_OPTIONS.find((a) => a.value === angle) ?? null
                  : null
            }
          />
        </div>

        <div
          className="relative flex items-center"
          onMouseEnter={() => {
            if (formatTimerRef.current) {
              clearTimeout(formatTimerRef.current);
              formatTimerRef.current = null;
            }
          }}
          onMouseLeave={() => {
            formatTimerRef.current = setTimeout(() => setHoveredFormat(null), 120);
          }}
        >
          <div className="flex items-center rounded-full border border-hairline p-[2px]" role="radiogroup" aria-label="Định dạng prompt">
            {FORMAT_OPTIONS.map((f) => (
              <button
                key={f.value}
                type="button"
                role="radio"
                aria-checked={format === f.value}
                onMouseEnter={() => setHoveredFormat(f.value)}
                onFocus={() => setHoveredFormat(f.value)}
                onBlur={() => setHoveredFormat(null)}
                onClick={() => {
                  setFormat(f.value);
                  setPinnedFormatHelp(false);
                }}
                className={`relative flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  format === f.value ? "text-canvas" : "text-muted hover:text-ink"
                }`}
              >
                {format === f.value && (
                  <motion.span layoutId="format-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
                )}
                <f.icon className="relative h-3 w-3" />
                <span className="relative">{f.label}</span>
              </button>
            ))}
            <button
              type="button"
              aria-label="Xem mô tả định dạng"
              aria-pressed={pinnedFormatHelp}
              onClick={() => {
                setPinnedAngleHelp(false);
                setPinnedFormatHelp((v) => !v);
              }}
              className={`ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-muted transition-colors hover:text-ink ${
                pinnedFormatHelp ? "bg-surface text-signal" : ""
              }`}
            >
              <HelpCircle className="h-3 w-3" />
            </button>
          </div>
          <OptionPreviewCard
            category="Định dạng"
            item={
              hoveredFormat
                ? FORMAT_OPTIONS.find((f) => f.value === hoveredFormat) ?? null
                : pinnedFormatHelp
                  ? FORMAT_OPTIONS.find((f) => f.value === format) ?? null
                  : null
            }
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setShowIdeaBuilder((v) => !v);
            if (!showIdeaBuilder) setShowOptions(false);
          }}
          className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
            showIdeaBuilder
              ? "border-signal bg-surface text-signal"
              : "border-hairline text-muted hover:border-hairline-strong hover:text-ink"
          }`}
          aria-expanded={showIdeaBuilder}
        >
          <Wand2 className="h-3 w-3" />
          Lắp ý tưởng mới
        </button>
        <button
          type="button"
          onClick={() => {
            setShowOptions((v) => !v);
            if (!showOptions) setShowIdeaBuilder(false);
          }}
          className="flex items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-medium text-muted transition-colors hover:text-ink"
          aria-expanded={showOptions}
        >
          Giới hạn & ngữ cảnh
          <span className="font-mono text-[10px]">({guardrails.length})</span>
          <motion.span animate={{ rotate: showOptions ? 180 : 0 }}>
            <ChevronDown className="h-3 w-3" />
          </motion.span>
        </button>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className={`flex items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-medium transition-colors hover:text-ink ${showHistory ? "text-ink" : "text-muted"}`}
            aria-expanded={showHistory}
          >
            <History className="h-3 w-3" />
            Lịch sử
            <span className="font-mono text-[10px]">({history.length})</span>
          </button>
        )}
      </motion.div>

      <AnimatePresence initial={false}>
        {showIdeaBuilder && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            className="overflow-hidden"
          >
            <IdeaBuilder
              onClose={() => setShowIdeaBuilder(false)}
              onFill={(text, specimenIds) => {
                swapBriefSpecimens(specimenIds);
                setAngle("architect");
                setInput(text);
                setShowIdeaBuilder(false);
                toast("Đã lắp ý tưởng (góc Lên plan)");
                setTimeout(() => taRef.current?.focus(), 60);
              }}
              onForgeNow={(text, specimenIds) => {
                const locked = swapBriefSpecimens(specimenIds);
                setAngle("architect");
                setInput(text);
                setShowIdeaBuilder(false);
                forge(text, locked, "architect");
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {showHistory && history.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            className="overflow-hidden"
          >
            <ul className="thin-scroll mt-3 flex max-h-[300px] flex-col overflow-y-auto rounded-[14px] border border-hairline bg-surface p-1.5" aria-label="Lịch sử forge">
              {history.map((e) => {
                const a = ANGLE_OPTIONS.find((x) => x.value === e.angle);
                return (
                  <li key={e.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => restore(e)}
                      className={`flex min-w-0 flex-1 items-center gap-3 rounded-[10px] px-3 py-2 text-left transition-colors hover:bg-canvas ${e.id === historyId ? "bg-canvas" : ""}`}
                    >
                      {a && <a.icon className="h-3.5 w-3.5 shrink-0 text-muted" />}
                      <span className="min-w-0 flex-1 truncate text-[13px]">{e.input}</span>
                      {a && <span className="shrink-0 text-[11px] text-muted">{a.label}</span>}
                      {e.project && <span className="shrink-0 rounded-full border border-hairline px-2 py-0.5 text-[10.5px] text-muted">{e.project}</span>}
                      {e.outcome === "good" && <ThumbsUp className="h-3.5 w-3.5 shrink-0 text-ink" aria-label="Đạt" />}
                      {e.outcome === "bad" && <ThumbsDown className="h-3.5 w-3.5 shrink-0 text-signal" aria-label="Chưa đạt" />}
                      <span className="w-[52px] shrink-0 text-right font-mono text-[10.5px] text-muted">{timeAgo(e.at)}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Xoá "${e.input.slice(0, 30)}"`}
                      onClick={() => {
                        updateHistory((list) => list.filter((x) => x.id !== e.id));
                        if (e.id === historyId) setHistoryId(null);
                      }}
                      className="rounded-full p-1.5 text-muted opacity-0 transition-opacity hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {showOptions && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex flex-col gap-3 rounded-[14px] border border-hairline bg-surface p-4">
              <div className="flex flex-wrap gap-1.5">
                {GUARDRAILS.map((g) => {
                  const on = guardrails.includes(g.id);
                  return (
                    <motion.button
                      key={g.id}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setGuardrails((s) => (on ? s.filter((x) => x !== g.id) : [...s, g.id]))}
                      className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] transition-colors ${
                        on ? "border-ink bg-ink text-canvas" : "border-hairline-strong text-muted hover:text-ink"
                      }`}
                    >
                      {on && <Check className="h-3 w-3" strokeWidth={3} />}
                      {g.label}
                    </motion.button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <FolderSearch className="mr-0.5 h-3.5 w-3.5 text-muted" />
                {profiles.map((p) => {
                  const active = !!p.context && projectContext === p.context;
                  const busy = scanning === p.path;
                  return (
                    <span
                      key={p.path}
                      className={`group/chip flex items-center rounded-full border text-[12px] transition-colors ${
                        active ? "border-ink bg-ink text-canvas" : "border-hairline-strong text-muted hover:text-ink"
                      }`}
                    >
                      <button
                        type="button"
                        title={p.path}
                        disabled={!!scanning}
                        onClick={() => (p.context ? setProjectContext(p.context) : scanProject(p.path, p.name))}
                        className="flex items-center gap-1 py-1 pl-2.5 pr-1.5"
                      >
                        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : active && <Check className="h-3 w-3" strokeWidth={3} />}
                        {p.name}
                      </button>
                      {p.context && (
                        <button
                          type="button"
                          aria-label={`Quét lại ${p.name}`}
                          disabled={!!scanning}
                          onClick={() => scanProject(p.path, p.name)}
                          className="rounded-full p-1 opacity-40 transition-opacity group-hover/chip:opacity-80 hover:!opacity-100 focus-visible:opacity-100"
                        >
                          <RefreshCw className="h-2.5 w-2.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Bỏ ${p.name}`}
                        onClick={() => removeProfile(p)}
                        className="rounded-full p-1 pr-1.5 opacity-0 transition-opacity group-hover/chip:opacity-65 hover:!opacity-100 hover:text-signal focus-visible:opacity-100"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  );
                })}
                <button
                  type="button"
                  onClick={toggleProjectPicker}
                  aria-expanded={showPicker}
                  className={`flex items-center gap-1 rounded-full border border-dashed px-2.5 py-1 text-[12px] transition-colors ${
                    showPicker
                      ? "border-signal text-signal"
                      : "border-hairline-strong text-muted hover:text-ink"
                  }`}
                >
                  <Plus className="h-3 w-3" /> Dự án
                </button>
                {missingDefaults.length > 0 && (
                  <button
                    type="button"
                    onClick={restoreDefaultProfiles}
                    className="flex items-center gap-1 rounded-full border border-hairline-strong px-2.5 py-1 text-[11.5px] font-medium text-muted transition-colors hover:border-signal hover:text-signal"
                  >
                    <RotateCcw className="h-3 w-3" /> Khôi phục mặc định
                  </button>
                )}
                {pendingRemove && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-2 rounded-full bg-ink px-3 py-1 text-[11.5px] text-canvas"
                  >
                    Đã bỏ “{pendingRemove.profile.name}”
                    <button
                      type="button"
                      onClick={undoRemoveProfile}
                      className="inline-flex items-center gap-1 font-semibold text-signal hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" /> Hoàn tác
                    </button>
                  </span>
                )}
              </div>

              <AnimatePresence initial={false}>
                {showPicker && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 36 }}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-col gap-2.5 rounded-[12px] border border-hairline bg-canvas p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink">
                          <FolderGit2 className="h-3.5 w-3.5 text-signal" />
                          <span>Chọn dự án trong ~/projects</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={loadDiscoveredProjects}
                            disabled={loadingProjects}
                            aria-label="Quét lại danh sách dự án"
                            className="flex items-center gap-1 rounded-full border border-hairline px-2 py-0.5 text-[11px] text-muted transition-colors hover:text-ink disabled:opacity-50"
                          >
                            <RefreshCw className={`h-2.5 w-2.5 ${loadingProjects ? "animate-spin" : ""}`} />
                            Quét lại
                          </button>
                          <button
                            type="button"
                            onClick={() => setManualMode((v) => !v)}
                            className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
                              manualMode
                                ? "border-ink bg-ink text-canvas"
                                : "border-hairline text-muted hover:text-ink"
                            }`}
                          >
                            <Terminal className="h-2.5 w-2.5" />
                            Nhập đường dẫn tay
                          </button>
                          <button
                            type="button"
                            aria-label="Đóng chọn dự án"
                            onClick={() => setShowPicker(false)}
                            className="rounded-full p-1 text-muted hover:text-ink"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {!manualMode ? (
                        loadingProjects && !discovered ? (
                          <div className="flex items-center gap-2 py-2 text-[12px] text-muted">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang quét thư mục ~/projects…
                          </div>
                        ) : pickerError ? (
                          <div className="flex items-center justify-between gap-2 text-[12px] text-signal">
                            <span>{pickerError}</span>
                            <button type="button" onClick={loadDiscoveredProjects} className="underline hover:text-ink">
                              Thử lại
                            </button>
                          </div>
                        ) : discovered && discovered.length > 0 ? (
                          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                            {discovered.map((proj) => {
                              const exists = profiles.some((p) => p.path === proj.path);
                              const busy = scanning === proj.path;
                              return (
                                <button
                                  key={proj.path}
                                  type="button"
                                  disabled={!!scanning}
                                  onClick={() => scanProject(proj.path, proj.name)}
                                  className="group flex flex-col items-start gap-0.5 rounded-[10px] border border-hairline px-2.5 py-2 text-left transition-colors hover:border-signal hover:bg-surface disabled:opacity-60"
                                >
                                  <div className="flex w-full items-center justify-between gap-1.5">
                                    <span className="truncate text-[12.5px] font-semibold text-ink group-hover:text-signal">
                                      {busy ? "Đang quét…" : proj.name}
                                    </span>
                                    {busy ? (
                                      <Loader2 className="h-3 w-3 shrink-0 animate-spin text-signal" />
                                    ) : exists ? (
                                      <span className="shrink-0 rounded-full bg-surface px-1.5 py-0.5 font-mono text-[9.5px] text-muted">Đã có</span>
                                    ) : proj.hasDocs ? (
                                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal" title="Có AGENTS.md / CLAUDE.md" />
                                    ) : null}
                                  </div>
                                  <span className="w-full truncate font-mono text-[10.5px] text-muted">{proj.relPath}</span>
                                  {proj.stack && (
                                    <span className="w-full truncate text-[10.5px] text-muted/80">{proj.stack}</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="py-1 text-[12px] text-muted">Không tìm thấy repo nào trong ~/projects. Bấm “Nhập đường dẫn tay” để thêm.</p>
                        )
                      ) : (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (newPath.trim()) scanProject(newPath.trim());
                          }}
                          className="flex items-center gap-1.5 rounded-full border border-hairline bg-surface py-0.5 pl-3 pr-0.5 focus-within:border-signal"
                        >
                          <input
                            autoFocus
                            value={newPath}
                            onChange={(e) => setNewPath(e.target.value)}
                            onKeyDown={(e) => e.key === "Escape" && setShowPicker(false)}
                            aria-label="Đường dẫn dự án"
                            placeholder="my-app"
                            className="min-w-0 flex-1 bg-transparent font-mono text-[12px] outline-none"
                          />
                          <button type="submit" disabled={!!scanning || !newPath.trim()} className="rounded-full bg-ink px-3 py-1 text-[11.5px] font-semibold text-canvas disabled:opacity-50">
                            {scanning ? <Loader2 className="h-3 w-3 animate-spin" /> : "Quét"}
                          </button>
                        </form>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <textarea
                value={projectContext}
                onChange={(e) => setProjectContext(e.target.value)}
                rows={projectContext.length > 120 ? 4 : 1}
                maxLength={1500}
                placeholder="Ngữ cảnh dự án (vd: Next.js 15 + Tailwind, file src/app/cart/page.tsx)"
                className="thin-scroll w-full resize-none rounded-[12px] border border-hairline bg-canvas px-4 py-2 text-[13px] leading-[19px] outline-none placeholder:text-muted/80 focus:border-signal"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Locked specimens */}
      <AnimatePresence initial={false}>
        {selectedSpecimens.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 flex flex-wrap items-center justify-center gap-1.5"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">Đã khoá</span>
            {selectedSpecimens.map((id) => {
              const s = getSpecimen(id);
              if (!s) return null;
              return (
                <motion.span
                  layout
                  key={id}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex items-center gap-1 rounded-full border border-hairline-strong py-0.5 pl-2.5 pr-1 text-[12px]"
                >
                  <button type="button" onClick={() => openSpecimen(id)} className="hover:text-signal">
                    {s.name}
                  </button>
                  <button type="button" aria-label={`Bỏ ${s.name}`} onClick={() => removeSpecimen(id)} className="rounded-full p-0.5 text-muted hover:text-ink">
                    <X className="h-3 w-3" />
                  </button>
                </motion.span>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Zero blank-page: starters */}
      <AnimatePresence>
        {showStarters && (
          <motion.div
            key="starters"
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } }}
            className="mt-8 flex flex-col gap-1"
          >
            <div className="mb-1 px-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Thử ngay</div>
            {STARTERS.map((s) => (
              <motion.button
                key={s.text}
                type="button"
                variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
                whileTap={{ scale: 0.985 }}
                onClick={() => {
                  const full = `${s.text}. ${s.detail}`;
                  setInput(full);
                  forge(full);
                }}
                className="group flex items-center gap-3.5 rounded-[14px] px-3 py-3 text-left transition-colors hover:bg-surface"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline text-muted transition-colors group-hover:border-signal group-hover:text-signal">
                  <s.icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold tracking-[-0.01em]">{s.text}</span>
                  <span className="block truncate text-[12.5px] text-muted">{s.detail}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 -translate-x-1 text-muted opacity-0 transition-all group-hover:translate-x-0 group-hover:text-signal group-hover:opacity-100" />
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-[14px] border border-signal/40 px-4 py-3 text-[13px]">
          <span>{error}</span>
          <button type="button" onClick={() => forge(lastInput || input)} className="flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-[12px] font-semibold text-canvas">
            <RefreshCw className="h-3 w-3" /> Thử lại
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      <AnimatePresence mode="wait">
        {loading && !result && (
          <motion.div key="skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-10 flex flex-col gap-3 rounded-[14px] border border-hairline p-6">
            {[40, 92, 78, 30, 86, 64].map((w, i) => (
              <div key={i} className="relative h-3 overflow-hidden rounded-full bg-surface" style={{ width: `${w}%` }}>
                <div className="absolute inset-0" style={{ background: "linear-gradient(90deg,transparent,rgba(127,127,127,0.12),transparent)", animation: "shimmer 1.4s linear infinite" }} />
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.section
            key="result"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: loading ? 0.5 : 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            className="mt-10"
          >
            {/* Visual clarification */}
            {suggested.length > 0 && (
              <div className="mb-6">
                <div className="mb-3 flex items-center gap-2">
                  <MousePointerClick className="h-3.5 w-3.5 text-signal" />
                  <span className="text-[13.5px] font-semibold tracking-[-0.01em]">Ý bạn là hiệu ứng nào?</span>
                  <span className="text-[12.5px] text-muted">Chạm thử, chọn đúng cái bạn muốn để khoá thuật ngữ.</span>
                </div>
                <div className="no-scrollbar -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
                  {suggested.map((id) => {
                    const s = getSpecimen(id)!;
                    return (
                      <div key={id} className="w-[250px] shrink-0 snap-start overflow-hidden rounded-[14px] border border-hairline bg-surface p-1.5">
                        <Favorite id={id} />
                        <SpecimenStage id={id} size="card" heightClass="h-[190px]" />
                        <button type="button" onClick={() => openSpecimen(id)} className="flex w-full items-center justify-between gap-2 px-2 pb-1 pt-2 text-left">
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-semibold">{s.name}</span>
                            <span className="block truncate text-[11.5px] text-muted">{s.nameVi}</span>
                          </span>
                          <span className="shrink-0 rounded-full border border-hairline-strong px-2 py-0.5 text-[11px] font-medium hover:border-signal hover:text-signal">Xem</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {lockedChanged && (
              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => forge(lastInput)}
                className="mb-4 flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-canvas transition-colors hover:bg-signal hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Forge lại với specimen đã khoá
              </motion.button>
            )}

            <div className="overflow-hidden rounded-[14px] border border-hairline">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface px-4 py-2.5">
                <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-muted">
                  {result.provider === "offline" ? (
                    <WifiOff className="h-3 w-3" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-signal" />
                  )}
                  <span>{result.provider === "offline" ? "offline engine" : result.provider === "groq-backup" ? "groq · backup key" : "groq"}</span>
                  <span className="text-muted/60">·</span>
                  <span>{result.latencyMs}ms</span>
                </div>
                <div className="flex rounded-full border border-hairline p-0.5">{(["EN", "VI"] as const).map(lang => (
                  <button key={lang} type="button" aria-pressed={language === lang} onClick={() => selectLanguage(lang)} className={`rounded-full px-2 py-1 text-xs ${language === lang ? "bg-ink text-canvas" : ""}`}>{lang === "EN" ? "EN (Gửi Agent)" : "VI (Đọc hiểu)"}</button>
                ))}</div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={copy}
                  className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-canvas transition-colors hover:bg-signal hover:text-white"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Đã copy" : "Copy EN"}
                </motion.button>
              </div>
              <div className="px-5 py-5 sm:px-6">
                {language === "VI" && translatingVi ? (
                  <div className="flex items-center gap-2 py-6 text-[13px] text-muted" role="status">
                    <Loader2 className="h-4 w-4 animate-spin text-signal" />
                    <span>Đang dịch bản đọc hiểu tiếng Việt...</span>
                  </div>
                ) : language === "VI" && !result.markdownVi && viError ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-[13px] text-muted">
                    <span>{viError}</span>
                    <button
                      type="button"
                      onClick={() => selectLanguage("VI")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-hairline-strong px-3 py-1 text-[12px] font-medium text-ink hover:border-signal hover:text-signal"
                    >
                      <RefreshCw className="h-3 w-3" /> Thử dịch lại
                    </button>
                  </div>
                ) : (
                  <PromptMarkdown markdown={language === "VI" ? result.markdownVi : result.markdown} matcher={matcher} onTerm={openTerm} />
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
              {current ? (
                <div className="flex items-center gap-1.5" role="group" aria-label="Agent làm đúng ý?">
                  <span className="mr-1 text-[12.5px] text-muted">Agent làm đúng ý?</span>
                  {(
                    [
                      { v: "good", label: "Đạt", Icon: ThumbsUp },
                      { v: "bad", label: "Chưa đạt", Icon: ThumbsDown },
                    ] as { v: Outcome; label: string; Icon: typeof ThumbsUp }[]
                  ).map(({ v, label, Icon }) => {
                    const on = current.outcome === v;
                    return (
                      <motion.button
                        key={v}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        aria-pressed={on}
                        onClick={() => updateHistory((list) => rateHistory(list, current.id, v))}
                        className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] transition-colors ${
                          on ? "border-ink bg-ink text-canvas" : "border-hairline-strong text-muted hover:text-ink"
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        {label}
                      </motion.button>
                    );
                  })}
                </div>
              ) : (
                <span />
              )}
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                disabled={sending}
                aria-expanded={showDeskPreview}
                onClick={toggleDeskPreview}
                title="Xem trước và xác nhận trước khi ghim vào SPEC.md của Desk"
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors disabled:opacity-60 ${
                  showDeskPreview
                    ? "border-signal bg-signal/5 text-signal"
                    : "border-hairline-strong hover:border-signal hover:text-signal"
                }`}
              >
                {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Gửi sang Desk
              </motion.button>
            </div>

            <AnimatePresence initial={false}>
              {showDeskPreview && (
                <motion.div
                  key="desk-preview"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 38 }}
                  className="overflow-hidden"
                >
                  <DeskSendCard
                    key={deskPreviewAt.getTime()}
                    markdown={result.markdown}
                    input={lastInput || input}
                    angle={result.angle}
                    projects={deskProjectOptions(profiles, discovered)}
                    initialProject={current?.project ?? activeProject}
                    preview={deskPreview}
                    busy={sending}
                    onBusyChange={setSending}
                    onClose={() => setDeskPreviewAt(null)}
                    onPinOnly={(project) => void sendToDesk(project)}
                    toast={toast}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {result.nudges?.length > 0 && (
              <div className="mt-5 flex flex-col gap-2.5 rounded-[14px] border border-dashed border-hairline-strong px-4 py-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-3.5 w-3.5 text-signal" />
                  <span className="text-[13px] font-semibold tracking-[-0.01em]">Bạn chưa nói rõ</span>
                  <span className="text-[12px] text-muted">Chọn một ý, prompt sẽ forge lại.</span>
                </div>
                {result.nudges.map((n) => (
                  <div key={n.question} className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[12.5px]">{n.question}</span>
                    {n.options.map((o) => (
                      <motion.button
                        key={o}
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        disabled={loading}
                        onClick={() => answerNudge(n.question, o)}
                        className="rounded-full border border-hairline-strong px-2.5 py-1 text-[12px] text-muted transition-colors hover:border-signal hover:text-signal"
                      >
                        {o}
                      </motion.button>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {result.upgradedTerms.length > 0 && (
              <div className="mt-6">
                <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Từ bạn nói → Thuật ngữ chuẩn</div>
                <div className="flex flex-wrap gap-2">
                  {result.upgradedTerms.map((t) => (
                    <button
                      key={t.term}
                      type="button"
                      onClick={() => openTerm({ term: t.term, ipa: t.ipa, meaning: t.meaning, specimenId: t.specimenId, from: t.from })}
                      className="group flex items-center gap-2 rounded-full border border-hairline px-3 py-1.5 text-[12.5px] transition-colors hover:border-signal"
                    >
                      {t.from && <span className="text-muted">{t.from}</span>}
                      {t.from && <ArrowRight className="h-3 w-3 text-muted" />}
                      <span className="font-semibold group-hover:text-signal">{t.term}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {!result && !loading && !showStarters && (
        <p className="mt-6 text-center font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">Enter để forge · Shift+Enter xuống dòng</p>
      )}

      <AnimatePresence>
        {previewImage && (
          <motion.div
            key="forge-image-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Xem ảnh ${previewIndex + 1}`}
            data-testid="forge-image-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setPreviewImageId(null);
            }}
            className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-[2px] sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="relative my-auto max-w-[92vw] overflow-hidden rounded-[14px] border border-hairline-strong bg-elevated p-2 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.55)]"
            >
              <button
                ref={previewCloseRef}
                type="button"
                onClick={() => setPreviewImageId(null)}
                aria-label="Đóng xem ảnh"
                title="Đóng (Esc)"
                data-testid="forge-image-modal-close"
                className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-ink/80 text-canvas shadow-sm transition-colors hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={previewImage.dataUrl}
                alt={`Ảnh đính kèm ${previewIndex + 1}`}
                className="block max-h-[84dvh] max-w-[88vw] rounded-[10px] bg-surface object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="sr-only" aria-live="polite">
        {loading ? "Đang forge prompt" : result ? "Đã tạo prompt" : ""}
      </div>
      {/* Specimen count hint for discoverability */}
      <span className="sr-only">{SPECIMENS.length} specimens available</span>
    </div>
  );
}
