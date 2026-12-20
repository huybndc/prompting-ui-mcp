"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addScreen,
  getKit,
  removeBlockAt,
  removeScreen,
  renameScreen,
  resolveRestoredScreenIndex,
  type BlockEdit,
  type Kit,
  type KitScreen,
} from "@/lib/appkit";
import { BLOCKS } from "@/lib/appkit-blocks";
import {
  APPKIT_STORAGE_KEY,
  EMPTY_APPKIT,
  isKitEdited,
  parseAppKit,
  resetKit,
  resolveKit,
  restoreKitScreens,
  saveKit,
  type AppKitData,
} from "@/lib/appkit-storage";
import { applyPreset, type Theme } from "@/lib/appkit-theme";

export const APPKIT_UNDO_MS = 6000;

export type AppKitMode = "edit" | "play";

export interface AppKitView {
  kitId: string;
  screenIndex: number;
  mode: AppKitMode;
  selected: number | null;
}

export interface AppKitUndo {
  kind: "reset" | "remove-screen" | "remove-block";
  kitId: string;
  label: string;
  clearedLinks: number;
  /** `null` when the kit was previously untouched (base kit). */
  previousScreens: KitScreen[] | null;
  previousView: Pick<AppKitView, "screenIndex" | "selected">;
}

/** App Kit state. Held by `Studio` so the open kit survives a trip to another tab. */
export function useAppKit() {
  const [data, setData] = useState<AppKitData>(EMPTY_APPKIT);
  const [ready, setReady] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [view, setView] = useState<AppKitView | null>(null);
  const [pendingUndo, setPendingUndo] = useState<AppKitUndo | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** One-line note above the gallery, e.g. after an old Template link. */
  const [notice, setNotice] = useState<{ text: string; gu?: string } | null>(null);
  /** A Gu asked for by a link before localStorage was read; applied on top of the stored data. */
  const pendingGuRef = useRef<string | null>(null);

  useEffect(() => {
    let loaded = EMPTY_APPKIT;
    try {
      loaded = parseAppKit(localStorage.getItem(APPKIT_STORAGE_KEY));
    } catch {
      /* storage blocked: start from the shipped kits */
    }
    const gu = pendingGuRef.current;
    pendingGuRef.current = null;
    setData(gu ? { ...loaded, theme: applyPreset(loaded.theme, gu) } : loaded);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(APPKIT_STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* blocked or full: edits stay in memory */
    }
  }, [ready, data]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setPendingUndo(null);
  }, []);

  const scheduleUndo = useCallback((next: AppKitUndo) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setPendingUndo(next);
    undoTimerRef.current = setTimeout(() => {
      setPendingUndo(null);
      undoTimerRef.current = null;
    }, APPKIT_UNDO_MS);
  }, []);

  const kit = view ? resolveKit(data, view.kitId) : undefined;
  const isEdited = kit ? isKitEdited(data, kit.id) : false;

  const patchView = (patch: Partial<AppKitView>) => setView((v) => (v ? { ...v, ...patch } : v));

  return {
    data,
    ready,
    theme: data.theme,
    setTheme: (theme: Theme) => setData((d) => ({ ...d, theme })),
    category,
    setCategory,
    notice,
    dismissNotice: () => setNotice(null),
    /** Follows a `?gu=` / old `?template=` link: back to the gallery with that Gu applied. */
    openGu(gu: string | undefined, fromTemplate: boolean) {
      if (gu) {
        if (!ready) pendingGuRef.current = gu;
        setData((d) => ({ ...d, theme: applyPreset(d.theme, gu) }));
      }
      if (fromTemplate) {
        dismissUndo();
        setView(null);
        setNotice({ text: "Template đã gộp vào Gu của App Kit.", gu });
      } else if (gu) {
        dismissUndo();
        setView(null);
      }
    },
    view,
    kit,
    isEdited,
    pendingUndo: view && pendingUndo?.kitId === view.kitId ? pendingUndo : null,
    dismissUndo,
    openKit: (kitId: string) => {
      dismissUndo();
      setView({ kitId, screenIndex: 0, mode: "edit", selected: null });
    },
    closeKit: () => {
      dismissUndo();
      setView(null);
    },
    goToScreen: (screenIndex: number) => patchView({ screenIndex, selected: null }),
    setMode: (mode: AppKitMode) => patchView({ mode, selected: null }),
    select: (selected: number | null) => patchView({ selected }),
    /** Applies one pure edit to the open kit and selects the block it points at. */
    edit(change: (kit: Kit) => BlockEdit) {
      if (!kit) return;
      const result = change(kit);
      if (result.kit !== kit) {
        dismissUndo();
        setData((d) => saveKit(d, result.kit));
      }
      patchView({ selected: result.index });
    },
    removeBlock(screenIndex: number, blockIndex: number) {
      if (!kit || !view) return;
      const result = removeBlockAt(kit, screenIndex, blockIndex);
      if (!result.removed) return;
      const previousScreens = isKitEdited(data, kit.id) ? kit.screens : null;
      const previousView = { screenIndex: view.screenIndex, selected: blockIndex };
      setData((d) => saveKit(d, result.kit));
      patchView({ selected: null });
      scheduleUndo({
        kind: "remove-block",
        kitId: kit.id,
        label: BLOCKS[result.removed.type].name,
        clearedLinks: 0,
        previousScreens,
        previousView,
      });
    },
    addScreen() {
      if (!kit) return;
      dismissUndo();
      const result = addScreen(kit);
      setData((d) => saveKit(d, result.kit));
      patchView({ screenIndex: result.screenIndex, mode: "edit", selected: null });
    },
    renameScreen(screenIndex: number, name: string) {
      if (!kit) return;
      const result = renameScreen(kit, screenIndex, name);
      if (result.kit === kit) return;
      dismissUndo();
      setData((d) => saveKit(d, result.kit));
    },
    removeScreen(screenIndex: number) {
      if (!kit || !view) return;
      const result = removeScreen(kit, screenIndex, view.screenIndex);
      if (!result.removed) return;
      const previousScreens = isKitEdited(data, kit.id) ? kit.screens : null;
      const previousView = { screenIndex: view.screenIndex, selected: view.selected };
      setData((d) => saveKit(d, result.kit));
      patchView({
        screenIndex: result.screenIndex,
        selected: screenIndex === view.screenIndex ? null : view.selected,
      });
      scheduleUndo({
        kind: "remove-screen",
        kitId: kit.id,
        label: result.removed.name,
        clearedLinks: result.clearedLinks,
        previousScreens,
        previousView,
      });
    },
    resetOpenKit() {
      if (!kit || !view || !isKitEdited(data, kit.id)) return;
      const base = getKit(kit.id);
      if (!base) return;
      const previousScreens = kit.screens;
      const previousView = { screenIndex: view.screenIndex, selected: view.selected };
      const nextScreenIndex = resolveRestoredScreenIndex(base, kit.screens[view.screenIndex]?.id);
      setData((d) => resetKit(d, kit.id));
      patchView({ screenIndex: nextScreenIndex, selected: null });
      scheduleUndo({
        kind: "reset",
        kitId: kit.id,
        label: kit.name,
        clearedLinks: 0,
        previousScreens,
        previousView,
      });
    },
    undo() {
      if (!pendingUndo) return;
      const snap = pendingUndo;
      dismissUndo();
      setData((d) => restoreKitScreens(d, snap.kitId, snap.previousScreens));
      setView((v) =>
        v && v.kitId === snap.kitId
          ? { ...v, screenIndex: snap.previousView.screenIndex, selected: snap.previousView.selected }
          : v,
      );
    },
  };
}

export type AppKitStore = ReturnType<typeof useAppKit>;
