/**
 * Specimen tiers. Core = opened by an agent (ui_get in .studio/log.jsonl on 30/11),
 * matched by an App Kit block, popular, or without a near-duplicate. Archive = the rest: kept in the gallery
 * (at the end, labelled "Kho") and in ui_get, but hidden from ui_search so agents get fewer near-duplicates.
 * A specimen in the archive that agents open again should move back to core.
 */

export type SpecimenTier = "core" | "archive";
export type SpecimenDevice = "phone" | "desktop";

export const ARCHIVE_IDS = new Set([
  // Animated backgrounds (core keeps grain-gradient, perlin-noise, flickering-grid, noise-grain)
  "gradient-mesh", "dithering", "liquid-metal", "god-rays", "waves", "metaballs", "warp", "swirl", "smoke-ring",
  "voronoi", "neuro-noise", "color-panels", "spiral", "dot-orbit", "simplex-noise", "retro-grid", "meteors",
  "ripple", "particles", "heatmap", "gem-smoke",
  // Image filters (core keeps halftone-dots)
  "fluted-glass", "halftone-cmyk", "image-dithering", "lens-distortion", "paper-texture", "water",
  // Glowing borders (core keeps spotlight-border-beam)
  "shine-border", "neon-gradient-card", "pulsing-border", "animated-beam",
  // Text effects (core keeps typewriter-stream, blur-reveal, text-reveal-scroll)
  "hyper-text", "sparkles-text", "morphing-text", "shimmer-text",
  // 3D decoration
  "icon-cloud", "globe", "orbiting-circles",
  // Same job as a core specimen
  "tilt-card", "scroll-velocity-marquee", "ripple-button", "long-press-confirm", "throttle-vs-debounce",
]);

/** Near-duplicate groups that could become one specimen with variants later (listed only, not merged). */
export const MERGE_CANDIDATES: { name: string; ids: string[] }[] = [
  { name: "Nền chuyển động", ids: ["grain-gradient", "perlin-noise", "gradient-mesh", "simplex-noise", "swirl", "warp", "god-rays", "neuro-noise", "voronoi"] },
  { name: "Lọc ảnh", ids: ["halftone-dots", "halftone-cmyk", "image-dithering", "fluted-glass", "lens-distortion", "paper-texture", "water"] },
  { name: "Viền sáng", ids: ["spotlight-border-beam", "shine-border", "neon-gradient-card", "pulsing-border"] },
  { name: "Chữ hiệu ứng", ids: ["blur-reveal", "shimmer-text", "hyper-text", "sparkles-text", "morphing-text"] },
  { name: "Theo con trỏ", ids: ["magnetic-button", "tilt-card", "cursor-trail", "dock-magnify", "particles"] },
  { name: "Nhấn giữ", ids: ["hold-to-delete", "long-press-confirm"] },
  { name: "Bấm có phản hồi", ids: ["tactile-press", "ripple-button"] },
];

/** Needs a mouse (hover, cursor, right click, keyboard shortcut). */
const DESKTOP_ONLY = new Set([
  "magnetic-button", "tilt-card", "cursor-trail", "tooltip", "hover-card", "context-menu", "command-palette",
  "dock-magnify", "spotlight-border-beam", "particles", "split-pane", "collapsible-sidebar", "disabled-state-tooltip",
]);
/** Touch patterns. */
const PHONE_ONLY = new Set(["bottom-sheet", "action-sheet", "pull-to-refresh", "swipe-card-stack", "swipe-to-delete"]);

export function tierOf(id: string): SpecimenTier {
  return ARCHIVE_IDS.has(id) ? "archive" : "core";
}

export function devicesOf(id: string): SpecimenDevice[] {
  if (DESKTOP_ONLY.has(id)) return ["desktop"];
  if (PHONE_ONLY.has(id)) return ["phone"];
  return ["phone", "desktop"];
}

/** App Kit block type → the specimen that shows how that block behaves. */
export const BLOCK_SPECIMENS: Record<string, string[]> = {
  skeleton: ["shimmer-skeleton"],
  empty: ["empty-state"],
  error: ["error-state-retry"],
  tabs: ["sliding-tabs"],
  search: ["search-clear-morph"],
  settings: ["spring-toggle"],
  form: ["floating-label", "error-shake"],
  login: ["password-strength"],
  cart: ["stepper-counter"],
  pd: ["rating-stars"],
  navMega: ["dropdown-menu"],
  navMobile: ["morphing-menu"],
  logos: ["infinite-marquee"],
  faq: ["accordion"],
  feats: ["bento-grid"],
  kpis: ["number-roll"],
  chatAttach: ["file-dropzone"],
  chatVoice: ["mute-wave"],
  waveform: ["mute-wave"],
  chatStream: ["typewriter-stream"],
  diff: ["inline-diff"],
  noteTree: ["tree-view"],
  noteEditor: ["autosave-indicator"],
  noteSearch: ["command-palette"],
  kanban: ["reorder-list"],
  playlist: ["reorder-list"],
  rings: ["progress-ring"],
  timer: ["progress-ring"],
  quota: ["progress-bar"],
  flashcard: ["flip-card"],
  orderTracking: ["step-wizard"],
  onboarding: ["step-wizard"],
  sessions: ["status-pulse"],
  agentLog: ["status-pulse"],
  recbar: ["status-pulse"],
  player: ["icon-swap-morph"],
  filterBar: ["multi-select-combobox"],
};

type KitLike = { name: string; screens: { blocks: { type: string }[] }[] };

/** specimen id → names of the kits whose blocks use it. */
export function specimenKits(kits: KitLike[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const kit of kits) {
    const ids = new Set(kit.screens.flatMap((s) => s.blocks.flatMap((b) => BLOCK_SPECIMENS[b.type] ?? [])));
    for (const id of ids) (out[id] ??= []).push(kit.name);
  }
  return out;
}
