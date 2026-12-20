"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { FloatingOverlay, type OverlayPayload, type TermPayload } from "./FloatingOverlay";
import { EMPTY_LOCK, lockByHand, parseLock, swapBrief, unlockSpecimen, type SpecimenLock } from "@/lib/specimen-lock";

interface OverlayCtx {
  openSpecimen: (id: string) => void;
  openTerm: (term: TermPayload) => void;
  close: () => void;
  selectedSpecimens: string[];
  specimenLock: SpecimenLock;
  addSpecimen: (id: string) => void;
  removeSpecimen: (id: string) => void;
  clearSpecimens: () => void;
  restoreSpecimenLock: (lock: SpecimenLock) => void;
  /** Replace the specimens the previous brief attached; returns the new locked list. */
  swapBriefSpecimens: (ids: string[]) => string[];
  toast: (msg: string) => void;
}

const Ctx = createContext<OverlayCtx | null>(null);
const SEL_KEY = "prompting-selected-specimens";
const BRIEF_KEY = "prompting-brief-specimens";

export function OverlayProvider({ children }: { children: React.ReactNode }) {
  const [payload, setPayload] = useState<OverlayPayload | null>(null);
  const [lock, setLock] = useState<SpecimenLock>(EMPTY_LOCK);
  const lockRef = useRef(lock);
  const selectedSpecimens = lock.ids;
  const [toastMsg, setToastMsg] = useState<{ id: number; msg: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hydrated, setHydrated] = useState(false);

  /** Applied through a ref so callers get the result at once and the callbacks stay stable. */
  const updateLock = useCallback((fn: (current: SpecimenLock) => SpecimenLock) => {
    const next = fn(lockRef.current);
    lockRef.current = next;
    setLock(next);
    return next;
  }, []);

  useEffect(() => {
    try {
      const storedLocal = parseLock(localStorage.getItem(SEL_KEY), localStorage.getItem(BRIEF_KEY));
      const stored =
        storedLocal.ids.length > 0
          ? storedLocal
          : parseLock(sessionStorage.getItem(SEL_KEY), sessionStorage.getItem(BRIEF_KEY));
      if (stored.ids.length) updateLock(() => stored);
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, [updateLock]);

  // Waits for the render after hydration, so the empty first state never overwrites storage.
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(SEL_KEY, JSON.stringify(lock.ids));
      localStorage.setItem(BRIEF_KEY, JSON.stringify(lock.fromBrief));
    } catch {
      /* ignore */
    }
  }, [hydrated, lock]);

  const toast = useCallback((msg: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastMsg({ id: Date.now(), msg });
    toastTimer.current = setTimeout(() => setToastMsg(null), 2200);
  }, []);

  const close = useCallback(() => setPayload(null), []);
  const addSpecimen = useCallback((id: string) => void updateLock((l) => lockByHand(l, id)), [updateLock]);
  const swapBriefSpecimens = useCallback((ids: string[]) => updateLock((l) => swapBrief(l, ids)).ids, [updateLock]);
  const isSelected = useCallback((id: string) => selectedSpecimens.includes(id), [selectedSpecimens]);

  const value = useMemo<OverlayCtx>(
    () => ({
      openSpecimen: (id) => setPayload({ kind: "specimen", id }),
      openTerm: (term) => setPayload({ kind: "term", term }),
      close,
      selectedSpecimens,
      specimenLock: lock,
      addSpecimen,
      removeSpecimen: (id) => updateLock((l) => unlockSpecimen(l, id)),
      clearSpecimens: () => updateLock(() => EMPTY_LOCK),
      restoreSpecimenLock: (next) => void updateLock(() => next),
      swapBriefSpecimens,
      toast,
    }),
    [selectedSpecimens, lock, toast, close, addSpecimen, swapBriefSpecimens, updateLock],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <AnimatePresence>
        {payload && (
          <FloatingOverlay
            key={payload.kind === "specimen" ? `s-${payload.id}` : `t-${payload.term.term}`}
            payload={payload}
            onClose={close}
            onUseSpecimen={addSpecimen}
            isSelected={isSelected}
            toast={toast}
          />
        )}
      </AnimatePresence>
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center px-4">
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              key={toastMsg.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 500, damping: 34 }}
              className="flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[12.5px] font-medium text-canvas shadow-lg"
            >
              <Check className="h-3.5 w-3.5 text-signal" strokeWidth={3} />
              {toastMsg.msg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

export function useOverlay() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useOverlay must be used inside OverlayProvider");
  return ctx;
}
