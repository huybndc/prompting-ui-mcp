import { PRESETS, presetForTemplate } from "./appkit-theme";

export const STUDIO_TABS = ["screens", "flows", "assemble", "appkit", "review"] as const;
export type StudioTab = (typeof STUDIO_TABS)[number];

export interface StudioLink {
  tab: StudioTab;
  screenId?: string;
  /** Gu to apply in App Kit (`?gu=` or the Gu an old `?template=` became). */
  gu?: string;
  /** The link pointed at the removed Template tab (`?tab=templates` or `?template=`). */
  fromTemplate?: true;
  kitId?: string;
  viecId?: string;
  fileId?: string;
}

/**
 * What a `/studio` query string asks for. No `tab` means Màn hình; `kit` or `gu` opens App Kit; `viec` opens Duyệt mockup.
 * The Template tab is gone: `?tab=templates` and `?template=<id>` open App Kit with that template's Gu.
 */
export function readStudioLink(query: string): StudioLink {
  const q = new URLSearchParams(query);
  const screenId = q.get("screen");
  const templateId = q.get("template");
  const fromTemplate = templateId !== null || q.get("tab") === "templates";
  const guParam = q.get("gu");
  const gu = templateId ? presetForTemplate(templateId) : guParam && Object.hasOwn(PRESETS, guParam) ? guParam : undefined;
  const kitId = q.get("kit");
  const viecId = q.get("viec");
  const fileId = q.get("file");
  const explicitTab = STUDIO_TABS.find((t) => t === q.get("tab"));
  const tab: StudioTab =
    fromTemplate || kitId || guParam ? "appkit" : explicitTab ?? (viecId ? "review" : "screens");
  return {
    tab,
    ...(screenId ? { screenId } : {}),
    ...(gu ? { gu } : {}),
    ...(fromTemplate ? { fromTemplate: true as const } : {}),
    ...(kitId ? { kitId } : {}),
    ...(viecId ? { viecId } : {}),
    ...(fileId ? { fileId } : {}),
  };
}

/** Read the optional `app` query param from a `/studio` URL query string. */
export function readStudioApp(query: string): string | undefined {
  const app = new URLSearchParams(query).get("app");
  return app || undefined;
}

/** Serialize Studio view state to a canonical query string so F5 and copied links land on the same screen. */
export function buildStudioQuery(state: {
  app?: string;
  tab: StudioTab;
  screenId?: string;
  mode?: "saved" | "live";
  viecId?: string;
  fileId?: string;
}): string {
  const u = new URLSearchParams();
  if (state.tab === "review") {
    u.set("tab", "review");
    if (state.viecId) u.set("viec", state.viecId);
    if (state.fileId) u.set("file", state.fileId);
    return u.toString();
  }
  if (state.app) u.set("app", state.app);
  if (state.tab !== "screens") u.set("tab", state.tab);
  if (state.tab === "screens" && state.mode !== "live" && state.screenId) {
    u.set("screen", state.screenId);
  }
  return u.toString();
}

/** Build a `/studio` href from Studio view state. */
export function buildStudioHref(state: {
  app?: string;
  tab: StudioTab;
  screenId?: string;
  mode?: "saved" | "live";
  viecId?: string;
  fileId?: string;
}): string {
  const qs = buildStudioQuery(state);
  return qs ? `/studio?${qs}` : "/studio";
}
