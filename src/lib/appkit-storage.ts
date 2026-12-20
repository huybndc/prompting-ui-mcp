/** What App Kit keeps in `localStorage`: the chosen gu and the screens of every edited kit. */
import { isBlockType, isLinkProp, sanitizeProps } from "./appkit-blocks";
import { getKit, KITS, type Block, type Kit, type KitScreen } from "./appkit";
import { DEFAULT_THEME, sanitizeTheme, type Theme } from "./appkit-theme";

export const APPKIT_STORAGE_KEY = "prompting-appkit-v1";

export interface AppKitData {
  theme: Theme;
  /** Screens of edited kits by kit id; a kit that is absent is untouched. */
  edits: Record<string, KitScreen[]>;
}

export const EMPTY_APPKIT: AppKitData = { theme: DEFAULT_THEME, edits: {} };

export function resolveKit(data: AppKitData, id: string): Kit | undefined {
  const base = getKit(id);
  if (!base) return undefined;
  return Object.hasOwn(data.edits, id) ? { ...base, screens: data.edits[id] } : base;
}

export function isKitEdited(data: AppKitData, id: string): boolean {
  return Object.hasOwn(data.edits, id);
}

export function saveKit(data: AppKitData, kit: Kit): AppKitData {
  return { ...data, edits: { ...data.edits, [kit.id]: kit.screens } };
}

export function resetKit(data: AppKitData, id: string): AppKitData {
  if (!Object.hasOwn(data.edits, id)) return data;
  const edits = { ...data.edits };
  delete edits[id];
  return { ...data, edits };
}

/** Restores a kit's saved screens for Undo; `null` returns it to the untouched base kit. */
export function restoreKitScreens(data: AppKitData, id: string, screens: KitScreen[] | null): AppKitData {
  if (screens === null) return resetKit(data, id);
  return { ...data, edits: { ...data.edits, [id]: screens } };
}

const record = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function parseScreens(raw: unknown): KitScreen[] {
  const seen = new Set<string>();
  const screens = list(raw).flatMap((entry) => {
    const s = record(entry);
    if (typeof s.id !== "string" || !s.id || seen.has(s.id) || typeof s.name !== "string") return [];
    seen.add(s.id);
    const blocks: Block[] = list(s.blocks).flatMap((item) => {
      const { type, props } = record(item);
      return isBlockType(type) ? [{ type, props: sanitizeProps(type, props) }] : [];
    });
    return [{ id: s.id, name: s.name.slice(0, 80), chrome: s.chrome !== false, blocks }];
  });
  // Links to a screen that did not survive are cleared.
  for (const s of screens) {
    for (const block of s.blocks) {
      for (const [key, value] of Object.entries(block.props)) {
        if (isLinkProp(key) && value && !seen.has(String(value))) block.props[key] = "";
      }
    }
  }
  return screens;
}

export function parseAppKit(raw: string | null): AppKitData {
  if (!raw) return EMPTY_APPKIT;
  try {
    const data = record(JSON.parse(raw));
    const stored = record(data.edits);
    const edits: AppKitData["edits"] = {};
    for (const kit of KITS) {
      const screens = parseScreens(stored[kit.id]);
      if (screens.length) edits[kit.id] = screens;
    }
    return { theme: sanitizeTheme(data.theme), edits };
  } catch {
    return EMPTY_APPKIT;
  }
}
