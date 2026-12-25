/**
 * Free UI libraries Forge points coding agents at (licences checked 2026-11-28).
 * All are MIT/Apache-2.0, so the agent may install or copy them as long as the licence
 * notice is kept. Other paid sites (Scrolltide, Snapblocks, Scroll Shaders)
 * are deliberately left out: their licences forbid reuse in a library. See docs/ui-resources.md.
 */
export interface UiResource {
  id: string;
  name: string;
  url: string;
  /** SPDX id, or "reference" for galleries that ship no code. */
  licence: "MIT" | "Apache-2.0" | "ISC" | "CC-BY-4.0" | "reference";
  /** What it is good for, one line. */
  use: string;
  /** How the agent gets it. */
  install?: string;
  /** Exact component / category names, for precise prompts. */
  vocabulary: string[];
  /** Repo-relative code to import, when the resource ships with Prompting. */
  codePath?: string;
  /** Repo-relative picture of finished work to compare against. */
  exampleImage?: string;
  /** Repo-relative code of one finished piece, runnable. */
  exampleCode?: string;
  /** How to get a good result, returned whole by ui_get. States goals and techniques, never a layout to copy. */
  guide?: string[];
}

export const UI_RESOURCES: UiResource[] = [
  {
    id: "magicui",
    name: "Magic UI",
    url: "https://magicui.design",
    licence: "MIT",
    use: "Animated React + Tailwind + Motion components for landing pages and scroll effects.",
    install: "npx shadcn@latest add \"https://magicui.design/r/<component>\"",
    vocabulary: ["Text Reveal", "Scroll Based Velocity", "Animated Beam", "Animated List", "Marquee", "Dock", "Number Ticker", "Border Beam", "Blur Fade"],
  },
  {
    id: "paper-shaders",
    name: "Paper Shaders",
    url: "https://github.com/paper-design/shaders",
    licence: "Apache-2.0",
    use: "Zero-dependency WebGL shader backgrounds as React components.",
    install: "npm i @paper-design/shaders-react",
    vocabulary: ["MeshGradient", "GrainGradient", "Dithering", "LiquidMetal", "GodRays", "Waves", "FlutedGlass", "HalftoneDots", "Warp"],
  },
  {
    id: "hyperui",
    name: "HyperUI",
    url: "https://www.hyperui.dev",
    licence: "MIT",
    use: "Copy-paste Tailwind HTML blocks for marketing pages and app shells.",
    vocabulary: ["Headers", "Announcements", "Banners", "CTAs", "FAQs", "Pricing", "Logo Clouds", "Footers"],
  },
  {
    id: "navbar-gallery",
    name: "Navbar Gallery",
    url: "https://navbar.gallery",
    licence: "reference",
    use: "519 real-site navbars (desktop + mobile screenshots), no code; browse by type before specifying a navbar.",
    vocabulary: ["mega menu", "dropdown", "full-screen menu", "static", "side bar", "announcement bar", "search bar", "breadcrumbs"],
  },
  // ── Icon Packs (8 open-source packs across 4 distinct visual styles; checked 2026-12-03) ──
  {
    id: "lucide-icons",
    name: "Lucide Icons",
    url: "https://lucide.dev",
    licence: "ISC",
    use: "Clean uniform 2px stroke UI icon pack (~1,500+ icons); default crisp technical look for web apps and tools.",
    install: "npm i lucide-react",
    vocabulary: ["icon", "icons", "biểu tượng", "stroke", "outline", "nét mảnh", "minimal", "technical", "lucide"],
  },
  {
    id: "radix-icons",
    name: "Radix Icons",
    url: "https://www.radix-ui.com/icons",
    licence: "MIT",
    use: "Ultra-crisp 15x15px geometric UI icons; ideal for dense toolbars, developer tools, and compact controls.",
    install: "npm i @radix-ui/react-icons",
    vocabulary: ["icon", "icons", "biểu tượng", "15px", "compact", "dense", "developer tool", "sắc nét", "radix"],
  },
  {
    id: "phosphor-icons",
    name: "Phosphor Icons",
    url: "https://phosphoricons.com",
    licence: "MIT",
    use: "Flexible 1,500+ icon family across 6 weights (Thin, Light, Regular, Bold, Fill, Duotone) to break away from flat SaaS look.",
    install: "npm i @phosphor-icons/react",
    vocabulary: ["icon", "icons", "biểu tượng", "duotone", "bold", "thin", "fill", "weight", "phosphor"],
  },
  {
    id: "solar-icons",
    name: "Solar Icons",
    url: "https://github.com/saoudi-h/solar-icons",
    licence: "CC-BY-4.0",
    use: "Soft rounded modern icons with standout Bold Duotone and Broken styles (keep 480 Design credit in THIRD_PARTY_NOTICES.md).",
    install: "npm i @solar-icons/react",
    vocabulary: ["icon", "icons", "biểu tượng", "duotone", "bold duotone", "broken", "bo tròn", "modern", "solar"],
  },
  {
    id: "mingcute-icons",
    name: "MingCute Icons",
    url: "https://www.mingcute.com",
    licence: "Apache-2.0",
    use: "Warm, friendly rounded-stroke & fill icon pack (~2,900+ icons); great for approachable study, consumer, and travel apps.",
    install: "npm i @mingcute/react",
    vocabulary: ["icon", "icons", "biểu tượng", "rounded", "friendly", "bo tròn", "thân thiện", "line", "fill", "mingcute"],
  },
  {
    id: "heroicons",
    name: "Heroicons",
    url: "https://heroicons.com",
    licence: "MIT",
    use: "Handcrafted Tailwind team icons in 24px Outline, 24px Solid, 20px Mini, and 16px Micro sizes.",
    install: "npm i @heroicons/react",
    vocabulary: ["icon", "icons", "biểu tượng", "outline", "solid", "mini", "micro", "tailwind", "heroicons"],
  },
  {
    id: "tabler-icons",
    name: "Tabler Icons",
    url: "https://tabler.io/icons",
    licence: "MIT",
    use: "Massive 6,500+ consistent 2px stroke & filled icon set covering niche dashboard, data, and utility concepts.",
    install: "npm i @tabler/icons-react",
    vocabulary: ["icon", "icons", "biểu tượng", "dashboard", "utility", "filled", "outline", "comprehensive", "tabler"],
  },
  {
    id: "pixelarticons",
    name: "Pixelarticons",
    url: "https://pixelarticons.com",
    licence: "MIT",
    use: "Crisp 24x24px pixel-art icon set (free MIT tier) for playful, retro, hardware, or distinctive studio accents.",
    install: "npm i pixelarticons",
    vocabulary: ["icon", "icons", "biểu tượng", "pixel", "retro", "arcade", "playful", "pixelarticons"],
  },
];

export const UI_RESOURCE_MAP = Object.fromEntries(UI_RESOURCES.map((r) => [r.id, r])) as Record<string, UiResource>;

/** One spec line pointing the agent at a library, with the licence duty spelled out. */
export function resourceLine(id: string, what: string): string {
  const r = UI_RESOURCE_MAP[id];
  if (r.licence === "reference") return `Visual reference: ${r.name} (${r.url}) — ${what}. Screenshots of other sites only: build your own markup.`;
  const how = r.install ? ` (\`${r.install}\`)` : "";
  return `Source: ${r.name} (${r.url}, ${r.licence})${how} — ${what}. Free to copy; keep its licence notice in the project.`;
}

/** Compact block for the Groq system prompt. */
export const UI_RESOURCE_PROMPT = UI_RESOURCES.map((r) => `- ${r.name} (${r.url}, ${r.licence}): ${r.use} Names: ${r.vocabulary.join(", ")}.`).join("\n");
