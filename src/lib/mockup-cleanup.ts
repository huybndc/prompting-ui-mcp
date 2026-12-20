/** Age rules for the review tab. */
export const HIDE_AFTER_DAYS = 15;
export const DROP_AFTER_DAYS = 30;
const DAY_MS = 86_400_000;

interface AgedTask {
  name: string;
  done: boolean;
  latestMtimeMs: number;
  /** When the watchdog first saw the folder in Completed (0 = it was there from the start). */
  enteredMs?: number;
  files: { name: string; approved: boolean }[];
}

export function idleDays(t: AgedTask, now = Date.now()): number {
  return Math.max(0, Math.floor((now - Math.max(t.latestMtimeMs, t.enteredMs ?? 0)) / DAY_MS));
}

export function isOld(t: AgedTask, now = Date.now()): boolean {
  return idleDays(t, now) >= HIDE_AFTER_DAYS;
}

export function hasChosen(t: AgedTask): boolean {
  return t.name.startsWith("_Selected-") || t.files.some((f) => f.approved);
}

export function isRealShot(name: string): boolean {
  return name.normalize("NFC").toLowerCase().replace(/-/g, " ").includes("app thật");
}

/** Days until the watchdog recycles a never-chosen task; null when it never will. */
export function dropInDays(t: AgedTask, now = Date.now()): number | null {
  if (!t.done || hasChosen(t) || t.files.some((f) => isRealShot(f.name))) return null;
  return Math.max(0, DROP_AFTER_DAYS - idleDays(t, now));
}

export interface CleanupItem {
  id: string;
  name: string;
  project: string;
  idle: number;
  files: number;
  bytes: number;
  chosen: boolean;
  dropIn: number | null;
  /** Opaque ids of up to four PNG files, chosen ones first. */
  thumbs: string[];
}
