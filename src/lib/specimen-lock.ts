/**
 * Locked specimens, split by who attached them: the ones a brief brought (template, Lắp ráp,
 * Lắp ý tưởng) are replaced by the next brief, the ones locked by hand stay.
 */
export interface SpecimenLock {
  ids: string[];
  /** Subset of `ids` that came with the latest brief. */
  fromBrief: string[];
}

export const EMPTY_LOCK: SpecimenLock = { ids: [], fromBrief: [] };

/** Locking by hand also claims a specimen a brief had attached, so the next brief keeps it. */
export function lockByHand(lock: SpecimenLock, id: string): SpecimenLock {
  if (!lock.ids.includes(id)) return { ...lock, ids: [...lock.ids, id] };
  if (!lock.fromBrief.includes(id)) return lock;
  return { ...lock, fromBrief: lock.fromBrief.filter((x) => x !== id) };
}

export function unlockSpecimen(lock: SpecimenLock, id: string): SpecimenLock {
  return { ids: lock.ids.filter((x) => x !== id), fromBrief: lock.fromBrief.filter((x) => x !== id) };
}

export function swapBrief(lock: SpecimenLock, next: string[]): SpecimenLock {
  const kept = lock.ids.filter((id) => !lock.fromBrief.includes(id));
  const added = [...new Set(next)].filter((id) => !kept.includes(id));
  return { ids: [...kept, ...added], fromBrief: added };
}

function stringList(raw: string | null): string[] {
  try {
    const data = JSON.parse(raw ?? "[]") as unknown;
    return Array.isArray(data) ? data.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function parseLock(rawIds: string | null, rawFromBrief: string | null): SpecimenLock {
  const ids = stringList(rawIds);
  return { ids, fromBrief: stringList(rawFromBrief).filter((id) => ids.includes(id)) };
}
