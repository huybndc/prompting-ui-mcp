/** "Gu" of an App Kit: six neutral backgrounds, six fonts, sixteen presets and the custom controls. */

export const NEUTRALS = {
  light: { label: "Sáng", dark: false, bg: "#ffffff", surface: "#ffffff", side: "#f7f8fa", ink: "#111418", mute: "#667085", line: "#e6e8ec", hover: "#f1f3f6", good: "#16a34a", warn: "#b45309", bad: "#dc2626" },
  cool: { label: "Sáng lạnh", dark: false, bg: "#f6f9fc", surface: "#ffffff", side: "#ffffff", ink: "#0a2540", mute: "#5b6b7d", line: "#e3e8ee", hover: "#eef3fb", good: "#1ea672", warn: "#c4862d", bad: "#df1b41" },
  warm: { label: "Sáng ấm", dark: false, bg: "#fbfaf7", surface: "#ffffff", side: "#f4f2ec", ink: "#2b2a27", mute: "#8b877d", line: "#e9e5dc", hover: "#f1eee6", good: "#3f9b5c", warn: "#d08a2e", bad: "#d4493f" },
  grey: { label: "Xám", dark: false, bg: "#e9e7e2", surface: "#f5f4f0", side: "#dedbd4", ink: "#111111", mute: "#6d6a63", line: "#c9c5bc", hover: "#d9d6ce", good: "#2e7d32", warn: "#b26b00", bad: "#c62828" },
  dark: { label: "Tối", dark: true, bg: "#0f1012", surface: "#17181b", side: "#121316", ink: "#e8e9ec", mute: "#8a8f98", line: "#26282d", hover: "#1f2125", good: "#4cb782", warn: "#e2a03f", bad: "#eb5757" },
  ink: { label: "Đen", dark: true, bg: "#09090b", surface: "#111113", side: "#0c0c0e", ink: "#fafafa", mute: "#a1a1aa", line: "#27272a", hover: "#18181b", good: "#3ecf8e", warn: "#f59e0b", bad: "#f87171" },
} as const;

export type NeutralId = keyof typeof NEUTRALS;

/** The `--font-*` variables come from `next/font`, all loaded with the `vietnamese` subset. */
export const FONTS = {
  Inter: "var(--font-ak-inter), Inter, sans-serif",
  Jakarta: "var(--font-jakarta), 'Plus Jakarta Sans', sans-serif",
  "Be Vietnam": "var(--font-ak-bevietnam), 'Be Vietnam Pro', sans-serif",
  "Space Grotesk": "var(--font-ak-space), 'Space Grotesk', sans-serif",
  Newsreader: "var(--font-ak-newsreader), 'Newsreader', serif",
  Mono: "var(--font-jetbrains), 'JetBrains Mono', monospace",
} as const;

export type FontId = keyof typeof FONTS;

export const RADIUS_MAX = 24;

export interface Theme {
  /** Preset name; empty once any control was changed by hand. */
  preset: string;
  neutral: NeutralId;
  accent: string;
  radius: number;
  font: FontId;
  display: FontId;
}

type PresetValues = Omit<Theme, "preset">;

const preset = (neutral: NeutralId, accent: string, radius: number, font: FontId, display: FontId): PresetValues => ({
  neutral,
  accent,
  radius,
  font,
  display,
});

/** Order is the 4×4 Gu grid, row by row. */
export const PRESETS: Record<string, PresetValues> = {
  Linear: preset("dark", "#5e6ad2", 8, "Inter", "Inter"),
  "Braun · Cool Silver": preset("cool", "#ff4a00", 12, "Jakarta", "Jakarta"),
  Vercel: preset("light", "#111111", 6, "Inter", "Inter"),
  Stripe: preset("cool", "#635bff", 10, "Jakarta", "Jakarta"),
  Raycast: preset("dark", "#ff6363", 10, "Inter", "Space Grotesk"),
  "VS Code · Desk": preset("dark", "#38bdf8", 6, "Mono", "Mono"),
  Supabase: preset("ink", "#3ecf8e", 6, "Inter", "Inter"),
  Notion: preset("light", "#2383e2", 4, "Inter", "Newsreader"),
  "Teenage Eng.": preset("grey", "#ff4f00", 2, "Mono", "Mono"),
  Cosmos: preset("light", "#111111", 14, "Inter", "Newsreader"),
  "Cal.com": preset("light", "#292929", 10, "Inter", "Space Grotesk"),
  Resend: preset("ink", "#ffffff", 10, "Jakarta", "Jakarta"),
  Daylight: preset("warm", "#ea580c", 20, "Be Vietnam", "Be Vietnam"),
  Arcade: preset("ink", "#facc15", 16, "Space Grotesk", "Space Grotesk"),
  "Things · Calm": preset("warm", "#3e83f6", 14, "Jakarta", "Newsreader"),
  "Fintech Mint": preset("cool", "#0d9488", 16, "Be Vietnam", "Be Vietnam"),
};

/** Gu that came over from the removed Template tab; shown with a "mới" tag. */
export const NEW_PRESETS: ReadonlySet<string> = new Set(["Braun · Cool Silver", "VS Code · Desk", "Cosmos", "Resend"]);

/** Old Template ids (`src/data/templates.ts`) → the Gu that replaced them, so `?template=` links still land somewhere. */
export const TEMPLATE_PRESET: Record<string, string> = {
  linear: "Linear",
  "braun-silver": "Braun · Cool Silver",
  vercel: "Vercel",
  stripe: "Stripe",
  raycast: "Raycast",
  "vscode-desk": "VS Code · Desk",
  notion: "Notion",
  "teenage-engineering": "Teenage Eng.",
  cosmos: "Cosmos",
  "cal-com": "Cal.com",
  supabase: "Supabase",
  resend: "Resend",
  daylight: "Daylight",
  arcade: "Arcade",
  "things-calm": "Things · Calm",
};

export function presetForTemplate(templateId: string): string | undefined {
  return Object.hasOwn(TEMPLATE_PRESET, templateId) ? TEMPLATE_PRESET[templateId] : undefined;
}

export const PRESET_NAMES = Object.keys(PRESETS);

export const DEFAULT_THEME: Theme = { preset: "Stripe", ...PRESETS.Stripe };

export function applyPreset(theme: Theme, name: string): Theme {
  return Object.hasOwn(PRESETS, name) ? { preset: name, ...PRESETS[name] } : theme;
}

export function customizeTheme(theme: Theme, patch: Partial<PresetValues>): Theme {
  return sanitizeTheme({ ...theme, ...patch, preset: "" });
}

export function themeLabel(theme: Theme): string {
  return theme.preset || "tuỳ chỉnh";
}

/** Label colour on the accent. */
export function onColor(hex: string): "#111111" | "#ffffff" {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#111111" : "#ffffff";
}

/** CSS custom properties the preview stylesheet reads. */
export function themeVars(theme: Theme): Record<string, string> {
  const { label: _label, dark, ...colors } = NEUTRALS[theme.neutral];
  const vars: Record<string, string> = {
    ...colors,
    accent: theme.accent,
    on: onColor(theme.accent),
    r: `${theme.radius}px`,
    font: FONTS[theme.font],
    display: FONTS[theme.display],
  };
  return {
    ...Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--a-${k}`, v])),
    colorScheme: dark ? "dark" : "light",
  };
}

const isKey = <T extends object>(obj: T, key: unknown): key is keyof T => typeof key === "string" && Object.hasOwn(obj, key);

/** Accepts anything (stored JSON included) and returns a usable theme. */
export function sanitizeTheme(raw: unknown): Theme {
  if (!raw || typeof raw !== "object") return DEFAULT_THEME;
  const t = raw as Record<string, unknown>;
  if (isKey(PRESETS, t.preset)) return { preset: t.preset, ...PRESETS[t.preset] };
  return {
    preset: "",
    neutral: isKey(NEUTRALS, t.neutral) ? t.neutral : DEFAULT_THEME.neutral,
    accent: typeof t.accent === "string" && /^#[0-9a-f]{6}$/i.test(t.accent) ? t.accent.toLowerCase() : DEFAULT_THEME.accent,
    radius: typeof t.radius === "number" && Number.isFinite(t.radius) ? Math.round(Math.max(0, Math.min(RADIUS_MAX, t.radius))) : DEFAULT_THEME.radius,
    font: isKey(FONTS, t.font) ? t.font : DEFAULT_THEME.font,
    display: isKey(FONTS, t.display) ? t.display : DEFAULT_THEME.display,
  };
}
