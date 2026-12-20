import { KITS, platformLabel } from "@/lib/appkit";
import { NEW_PRESETS, PRESETS } from "@/lib/appkit-theme";

export interface Searchable {
  label: string;
  hint?: string;
  keywords?: string;
}

export function filterCommands<T extends Searchable>(items: T[], query: string, limit = 32): T[] {
  const q = query.trim().toLowerCase();
  return items.filter((it) => `${it.label} ${it.hint ?? ""} ${it.keywords ?? ""}`.toLowerCase().includes(q)).slice(0, limit);
}

/** One `Ctrl+K` entry per App Kit Gu; opening it lands on the App Kit gallery with that Gu applied. */
export function guCommands() {
  return Object.entries(PRESETS).map(([name, p]) => ({
    id: `gu-${name}`,
    label: name,
    hint: `Gu App Kit · ${p.font}`,
    keywords: `gu phong cách style theme template mẫu${NEW_PRESETS.has(name) ? " mới" : ""}`,
    href: `/studio?tab=appkit&gu=${encodeURIComponent(name)}`,
  }));
}

/** One `Ctrl+K` entry per App Kit; opening it lands on the App Kit tab with that kit open. */
export function appKitCommands() {
  return KITS.map((k) => ({
    id: `kit-${k.id}`,
    label: k.name,
    hint: `${k.category} · ${platformLabel(k.platform)} · ${k.screens.length} màn`,
    keywords: `${k.id} ${k.name} ${k.category} ${k.platform} ${k.screens.map((s) => s.name).join(" ")} app kit appkit bộ mẫu`,
    href: `/studio?tab=appkit&kit=${encodeURIComponent(k.id)}`,
  }));
}
