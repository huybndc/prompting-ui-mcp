import { stateOf, type Screen } from "./studio";

export const STUDIO_SEEN_KEY = "prompting-studio-seen-v1";

export interface AppSeenState {
  /** ISO timestamp; screens at or before this time are considered seen. */
  since: string;
  /** Per-state (`page\0state`) ISO cutoff when individually opened. */
  seen: Record<string, string>;
}

export interface StudioSeenStore {
  /** First-run baseline used for apps that appear later. */
  initializedAt: string;
  apps: Record<string, AppSeenState>;
}

export function stateSeenKey(name: string, state?: string): string {
  return `${name}\0${stateOf({ state })}`;
}

export function parseSeenStore(raw: string | null): StudioSeenStore | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.initializedAt !== "string" || !obj.initializedAt) return null;
    const apps: Record<string, AppSeenState> = {};
    if (obj.apps && typeof obj.apps === "object" && !Array.isArray(obj.apps)) {
      for (const [appName, val] of Object.entries(obj.apps as Record<string, unknown>)) {
        if (!val || typeof val !== "object" || Array.isArray(val)) continue;
        const entry = val as Record<string, unknown>;
        if (typeof entry.since !== "string") continue;
        const seen: Record<string, string> = {};
        if (entry.seen && typeof entry.seen === "object" && !Array.isArray(entry.seen)) {
          for (const [k, v] of Object.entries(entry.seen as Record<string, unknown>)) {
            if (typeof v === "string" && v) seen[k] = v;
          }
        }
        apps[appName] = { since: entry.since, seen };
      }
    }
    return { initializedAt: obj.initializedAt, apps };
  } catch {
    return null;
  }
}

export function serializeSeenStore(store: StudioSeenStore): string {
  return JSON.stringify(store);
}

/** First run in a browser marks nothing as "Mới": every current app starts caught up. */
export function initSeenStoreOnFirstRun(screens: Screen[], nowIso = new Date().toISOString()): StudioSeenStore {
  let maxOverall = nowIso;
  const maxByApp = new Map<string, string>();
  for (const s of screens) {
    if (s.createdAt > maxOverall) maxOverall = s.createdAt;
    const cur = maxByApp.get(s.app);
    if (!cur || s.createdAt > cur) maxByApp.set(s.app, s.createdAt);
  }
  const apps: Record<string, AppSeenState> = {};
  for (const [appName, latest] of maxByApp.entries()) {
    apps[appName] = { since: latest > nowIso ? latest : nowIso, seen: {} };
  }
  return { initializedAt: maxOverall, apps };
}

export function cutoffForState(
  store: StudioSeenStore | null,
  app: string,
  name: string,
  state?: string,
): string | null {
  if (!store) return null;
  const entry = store.apps[app];
  const base = entry ? entry.since : store.initializedAt;
  const key = stateSeenKey(name, state);
  const individual = entry?.seen[key];
  return individual && individual > base ? individual : base;
}

export function isScreenNew(
  store: StudioSeenStore | null,
  screen: Pick<Screen, "app" | "name" | "state" | "createdAt">,
): boolean {
  const cutoff = cutoffForState(store, screen.app, screen.name, screen.state);
  if (!cutoff) return false;
  return screen.createdAt > cutoff;
}

export function isStateNew(
  store: StudioSeenStore | null,
  app: string,
  name: string,
  state: string,
  latestCreatedAt: string,
): boolean {
  const cutoff = cutoffForState(store, app, name, state);
  if (!cutoff) return false;
  return latestCreatedAt > cutoff;
}

/** Counts new states (page + state, NOT individual device images) per app. */
export function countNewStatesByApp(store: StudioSeenStore | null, screens: Screen[]): Record<string, number> {
  if (!store) return {};
  const latestByBucket = new Map<string, { app: string; name: string; state: string; createdAt: string }>();
  for (const s of screens) {
    const st = stateOf(s);
    const bucketKey = `${s.app}\0${s.name}\0${st}`;
    const existing = latestByBucket.get(bucketKey);
    if (!existing || s.createdAt > existing.createdAt) {
      latestByBucket.set(bucketKey, { app: s.app, name: s.name, state: st, createdAt: s.createdAt });
    }
  }
  const counts: Record<string, number> = {};
  for (const bucket of latestByBucket.values()) {
    if (isStateNew(store, bucket.app, bucket.name, bucket.state, bucket.createdAt)) {
      counts[bucket.app] = (counts[bucket.app] ?? 0) + 1;
    }
  }
  return counts;
}

/** Marks one state (all 3 devices and all versions up to `latestCreatedAt`) as seen. */
export function markStateSeen(
  store: StudioSeenStore,
  app: string,
  name: string,
  state: string | undefined,
  latestCreatedAt: string,
  nowIso = new Date().toISOString(),
): StudioSeenStore {
  const key = stateSeenKey(name, state);
  const existing = store.apps[app] ?? { since: store.initializedAt, seen: {} };
  const stamp = latestCreatedAt > nowIso ? latestCreatedAt : nowIso;
  const currentCutoff = existing.seen[key] && existing.seen[key] > existing.since ? existing.seen[key] : existing.since;
  if (latestCreatedAt <= currentCutoff) return store;
  return {
    ...store,
    apps: {
      ...store.apps,
      [app]: {
        since: existing.since,
        seen: { ...existing.seen, [key]: stamp },
      },
    },
  };
}

/** Marks all current states of a single app as seen, returning the previous entry for 6s Undo. */
export function markAppAllSeen(
  store: StudioSeenStore,
  app: string,
  appScreens: Screen[],
  nowIso = new Date().toISOString(),
): { next: StudioSeenStore; previous: AppSeenState | undefined } {
  const previous = store.apps[app];
  let maxCreated = nowIso;
  for (const s of appScreens) {
    if (s.createdAt > maxCreated) maxCreated = s.createdAt;
  }
  return {
    previous,
    next: {
      ...store,
      apps: {
        ...store.apps,
        [app]: { since: maxCreated, seen: {} },
      },
    },
  };
}

export function restoreAppSeen(
  store: StudioSeenStore,
  app: string,
  previous: AppSeenState | undefined,
): StudioSeenStore {
  const apps = { ...store.apps };
  if (previous) apps[app] = previous;
  else delete apps[app];
  return { ...store, apps };
}
