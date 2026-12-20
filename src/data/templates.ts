import type { BlueprintId, ComboId, FontChoice } from "@/components/studio/AssembleTab";
import { buildGuContract } from "./gu-taste";

export type TemplateCategory = "workspace" | "devtools" | "editorial" | "calm";
export type TemplateLayout = "sidebar-app" | "split-pane" | "editorial" | "command" | "cards" | "docs";

export interface DesignTemplate {
  id: string;
  name: string;
  tagline: string;
  category: TemplateCategory;
  vibe: string;
  featured?: boolean;
  layout: TemplateLayout;
  blueprint: BlueprintId;
  combo: ComboId;
  specimens: string[];
  promptHint: string;
  tokens: {
    bg: string;
    surface: string;
    ink: string;
    muted: string;
    accent: string;
    border: string;
    radius: number;
    font: FontChoice;
    dark: boolean;
  };
}

export const TEMPLATE_CATEGORIES: { id: TemplateCategory | "all"; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "workspace", label: "Workspace" },
  { id: "devtools", label: "DevTools" },
  { id: "editorial", label: "Editorial" },
  { id: "calm", label: "Tối giản" },
];

export const EXTERNAL_INSPIRATION_LINKS = [
  { name: "Mobbin", url: "https://mobbin.com", note: "Luồng app thật" },
  { name: "Godly", url: "https://godly.website", note: "Web đẹp & chuyển động" },
  { name: "Component Gallery", url: "https://component.gallery", note: "Chuẩn component" },
] as const;

export const DESIGN_TEMPLATES: DesignTemplate[] = [
  {
    id: "linear",
    name: "Linear",
    tagline: "Workspace tối sắc nét, ưu tiên bàn phím",
    category: "workspace",
    featured: true,
    vibe: "Quản lý task, issue tracker, app làm việc tốc độ cao.",
    layout: "sidebar-app",
    blueprint: "dashboard",
    combo: "Đêm gọn",
    specimens: ["command-palette", "spring-transition", "shimmer-skeleton"],
    promptHint: "Linear-inspired dark precision UI: near-black canvas (#09090B), subtle 1px hairlines, crisp indigo accent (#5E6AD2), compact 8px radius, keyboard-first density.",
    tokens: {
      bg: "#09090b",
      surface: "#141519",
      ink: "#f4f4f5",
      muted: "#8a8f98",
      accent: "#5e6ad2",
      border: "rgba(255,255,255,0.09)",
      radius: 8,
      font: "Plus Jakarta",
      dark: true,
    },
  },
  {
    id: "braun-silver",
    name: "Braun · Cool Silver",
    tagline: "Tối giản công nghiệp, 1 điểm nhấn cam",
    category: "calm",
    featured: true,
    vibe: "Công cụ kỹ thuật sáng rõ, sạch nhiễu, giống Prompting.",
    layout: "cards",
    blueprint: "dashboard",
    combo: "Cool Silver",
    specimens: ["tactile-press", "progress-bar", "inner-scroll"],
    promptHint: "Dieter Rams / Cool Silver industrial minimalism: crisp #F4F5F7 canvas, pure white cards, #111318 ink, single surgical #FF4A00 accent, zero gradients.",
    tokens: {
      bg: "#f4f5f7",
      surface: "#ffffff",
      ink: "#111318",
      muted: "#646a73",
      accent: "#ff4a00",
      border: "rgba(17,19,24,0.09)",
      radius: 12,
      font: "Plus Jakarta",
      dark: false,
    },
  },
  {
    id: "vercel",
    name: "Vercel",
    tagline: "Đơn sắc Thụy Sĩ, lưới 1px sắc lạnh",
    category: "devtools",
    featured: true,
    vibe: "Dashboard deploy, bảng kỹ thuật, trang tài liệu hiện đại.",
    layout: "cards",
    blueprint: "dashboard",
    combo: "Cool Silver",
    specimens: ["shimmer-skeleton", "sticky-header", "command-palette"],
    promptHint: "Vercel Swiss monochrome aesthetic: pure white #FFFFFF canvas, hairline 1px grid borders, stark black primary CTAs, tight tracking, crisp tabular mono metrics.",
    tokens: {
      bg: "#ffffff",
      surface: "#fafafa",
      ink: "#09090b",
      muted: "#666666",
      accent: "#09090b",
      border: "rgba(9,9,11,0.10)",
      radius: 8,
      font: "Plus Jakarta",
      dark: false,
    },
  },
  {
    id: "stripe",
    name: "Stripe",
    tagline: "Fintech rõ ràng, phân tầng nhẹ có chiều sâu",
    category: "workspace",
    featured: true,
    vibe: "Bảng số liệu, thanh toán, cài đặt tài khoản nhiều tầng.",
    layout: "sidebar-app",
    blueprint: "settings",
    combo: "Klein Swiss",
    specimens: ["optimistic-ui", "error-state", "spring-transition"],
    promptHint: "Stripe dashboard clarity: cool #F6F9FC surface, crisp white elevated cards, #635BFF accent, structured typography, clear tabular numbers and inline validation.",
    tokens: {
      bg: "#f6f9fc",
      surface: "#ffffff",
      ink: "#0a2540",
      muted: "#425466",
      accent: "#635bff",
      border: "rgba(10,37,64,0.09)",
      radius: 10,
      font: "Plus Jakarta",
      dark: false,
    },
  },
  {
    id: "raycast",
    name: "Raycast",
    tagline: "Thanh lệnh trung tâm, phản hồi tức thì",
    category: "devtools",
    featured: true,
    vibe: "Launcher, tìm kiếm nhanh, trợ lý thao tác bằng phím tắt.",
    layout: "command",
    blueprint: "auth",
    combo: "Đêm gọn",
    specimens: ["command-palette", "tactile-press", "debounce"],
    promptHint: "Raycast command-bar craft: dark charcoal surface (#111215), focused floating command panel, coral #FF6363 focus accent, keyboard shortcut badges everywhere.",
    tokens: {
      bg: "#111215",
      surface: "#1b1d22",
      ink: "#f5f6f8",
      muted: "#8c919b",
      accent: "#ff6363",
      border: "rgba(255,255,255,0.10)",
      radius: 12,
      font: "Plus Jakarta",
      dark: true,
    },
  },
  {
    id: "vscode-desk",
    name: "VS Code · Desk",
    tagline: "Buồng lái nhiều ô song song cho agent & code",
    category: "devtools",
    featured: true,
    vibe: "IDE, terminal đa phiên, bảng điều phối agent như Desk.",
    layout: "split-pane",
    blueprint: "workspace",
    combo: "Đêm gọn",
    specimens: ["inner-scroll", "sticky-header", "optimistic-ui"],
    promptHint: "Multi-pane IDE cockpit (VS Code / Desk): dark slate #111318 canvas, compact 6px radius, monospace status rails, clear active pane border (#38BDF8), zero wasted vertical space.",
    tokens: {
      bg: "#111318",
      surface: "#1a1d24",
      ink: "#e6edf3",
      muted: "#8b949e",
      accent: "#38bdf8",
      border: "rgba(230,237,243,0.10)",
      radius: 6,
      font: "JetBrains Mono",
      dark: true,
    },
  },
  {
    id: "notion",
    name: "Notion",
    tagline: "Không gian ghi chép yên tĩnh, chữ là trung tâm",
    category: "calm",
    vibe: "Ghi chú, tài liệu học tập, wiki cá nhân hoặc nhóm nhỏ.",
    layout: "docs",
    blueprint: "settings",
    combo: "Concrete",
    specimens: ["slide-over-drawer", "sticky-header", "empty-state"],
    promptHint: "Calm document canvas: white reading surface with a quiet neutral-grey #F5F6F7 sidebar, minimal chrome until hovered, clear heading hierarchy, 6px subtle radius.",
    tokens: {
      bg: "#ffffff",
      surface: "#f5f6f7",
      ink: "#2f3437",
      muted: "#6b7078",
      accent: "#2f3437",
      border: "rgba(47,52,55,0.09)",
      radius: 6,
      font: "Plus Jakarta",
      dark: false,
    },
  },
  {
    id: "teenage-engineering",
    name: "Teenage Engineering",
    tagline: "Cảm giác phần cứng synth, mono & cam tín hiệu",
    category: "devtools",
    vibe: "Công cụ âm thanh, điều khiển phần cứng, UI cá tính mạnh.",
    layout: "cards",
    blueprint: "workspace",
    combo: "Đêm gọn",
    specimens: ["tactile-press", "spring-transition", "debounce"],
    promptHint: "Teenage Engineering hardware-inspired UI: pure #0A0A0C surface, exposed monospace telemetry, tactile rectangular buttons (6px radius), surgical #FF4A00 indicator dots.",
    tokens: {
      bg: "#0a0a0c",
      surface: "#16161a",
      ink: "#fafafa",
      muted: "#8e8e93",
      accent: "#ff4a00",
      border: "rgba(255,255,255,0.12)",
      radius: 6,
      font: "JetBrains Mono",
      dark: true,
    },
  },
  {
    id: "cosmos",
    name: "Cosmos",
    tagline: "Khoảng thở rộng, ảnh & chữ kiểu tạp chí",
    category: "editorial",
    vibe: "Thư viện hình ảnh, moodboard, portfolio, trang giới thiệu có gu.",
    layout: "editorial",
    blueprint: "dashboard",
    combo: "Concrete",
    specimens: ["staggered-reveal", "spring-transition", "modal-dialog"],
    promptHint: "Cosmos gallery-first editorial minimalism: airy #FAFAFA canvas, refined serif display headings (Newsreader), generous negative space, crisp dark ink (#111111), subtle 14px radius.",
    tokens: {
      bg: "#fafafa",
      surface: "#ffffff",
      ink: "#111111",
      muted: "#71717a",
      accent: "#111111",
      border: "rgba(17,17,17,0.08)",
      radius: 14,
      font: "Newsreader",
      dark: false,
    },
  },
  {
    id: "cal-com",
    name: "Cal.com",
    tagline: "Lịch & tiện ích sạch sẽ, bo viền rõ ràng",
    category: "workspace",
    vibe: "Đặt lịch, form cấu hình, cổng khách hàng dễ hiểu ngay.",
    layout: "sidebar-app",
    blueprint: "settings",
    combo: "Cool Silver",
    specimens: ["modal-dialog", "error-state", "tactile-press"],
    promptHint: "Cal.com utility clarity: soft #F9FAFB backdrop, white bordered cards, strong #111827 primary buttons, 10px radius, zero visual noise around date/form controls.",
    tokens: {
      bg: "#f9fafb",
      surface: "#ffffff",
      ink: "#111827",
      muted: "#6b7280",
      accent: "#111827",
      border: "rgba(17,24,39,0.10)",
      radius: 10,
      font: "Plus Jakarta",
      dark: false,
    },
  },
  {
    id: "supabase",
    name: "Supabase",
    tagline: "Console kỹ thuật nền tối + điểm nhấn xanh ngọc",
    category: "devtools",
    vibe: "Quản trị dữ liệu, bảng DB, log API và cấu hình server.",
    layout: "split-pane",
    blueprint: "workspace",
    combo: "Đêm gọn",
    specimens: ["shimmer-skeleton", "inner-scroll", "error-state"],
    promptHint: "Supabase developer console: deep #121212 background, #1C1C1C panels, crisp emerald #3ECF8E status/CTA accent, 8px radius, monospace badges for SQL/API state.",
    tokens: {
      bg: "#121212",
      surface: "#1c1c1c",
      ink: "#ededed",
      muted: "#8f8f8f",
      accent: "#3ecf8e",
      border: "rgba(255,255,255,0.09)",
      radius: 8,
      font: "JetBrains Mono",
      dark: true,
    },
  },
  {
    id: "resend",
    name: "Resend",
    tagline: "Nền đen tuyệt đối, tài liệu API cực tinh gọn",
    category: "devtools",
    vibe: "Trang dev product, API log, hộp thoại cấu hình gọn mắt.",
    layout: "docs",
    blueprint: "auth",
    combo: "Đêm gọn",
    specimens: ["command-palette", "tactile-press", "shimmer-skeleton"],
    promptHint: "Resend stark dark UI: pure #000000 canvas, #0F0F11 cards with ultra-subtle border, pure white high-contrast CTAs, clean 10px radius, crisp code snippets.",
    tokens: {
      bg: "#000000",
      surface: "#0f0f11",
      ink: "#ffffff",
      muted: "#888888",
      accent: "#ffffff",
      border: "rgba(255,255,255,0.12)",
      radius: 10,
      font: "Plus Jakarta",
      dark: true,
    },
  },
  {
    id: "daylight",
    name: "Daylight",
    tagline: "Mặt giấy ấm mắt, tập trung đọc & học sâu",
    category: "editorial",
    vibe: "App đọc bài giảng, học tập lâu không mỏi mắt, ghi chú.",
    layout: "editorial",
    blueprint: "settings",
    combo: "Concrete",
    specimens: ["sticky-header", "inner-scroll", "reduced-motion"],
    promptHint: "Daylight calm paper aesthetic: soft matte #F6F4EF surface, #FDFCF9 cards, warm charcoal #1F1D1A ink, Newsreader serif headings, amber #D97706 highlight, calm motion.",
    tokens: {
      bg: "#f6f4ef",
      surface: "#fdfcf9",
      ink: "#1f1d1a",
      muted: "#6f6a61",
      accent: "#d97706",
      border: "rgba(31,29,26,0.10)",
      radius: 14,
      font: "Newsreader",
      dark: false,
    },
  },
  {
    id: "arcade",
    name: "Arcade",
    tagline: "Hướng dẫn tương tác từng bước, xanh rõ ràng",
    category: "editorial",
    vibe: "Onboarding, demo sản phẩm tương tác, hướng dẫn người mới.",
    layout: "cards",
    blueprint: "auth",
    combo: "Klein Swiss",
    specimens: ["staggered-reveal", "spring-transition", "popover"],
    promptHint: "Arcade interactive showcase: crisp #F8FAFC canvas, bright white 14px cards, clean royal blue #2563EB step indicators, smooth spring transitions guiding attention.",
    tokens: {
      bg: "#f8fafc",
      surface: "#ffffff",
      ink: "#0f172a",
      muted: "#64748b",
      accent: "#2563eb",
      border: "rgba(15,23,42,0.09)",
      radius: 14,
      font: "Plus Jakarta",
      dark: false,
    },
  },
  {
    id: "things-calm",
    name: "Things · Calm",
    tagline: "Nhẹ nhàng kiểu native, khoảng trắng thoáng",
    category: "calm",
    vibe: "Danh sách việc cần làm, công cụ cá nhân mở mỗi ngày.",
    layout: "sidebar-app",
    blueprint: "dashboard",
    combo: "Klein Swiss",
    specimens: ["optimistic-ui", "empty-state", "spring-transition"],
    promptHint: "Things native-inspired calm UI: airy #F5F7FA backdrop, clean white lists, crisp #007AFF focus accent, generous whitespace, snappy optimistic interactions.",
    tokens: {
      bg: "#f5f7fa",
      surface: "#ffffff",
      ink: "#1c1e21",
      muted: "#6b7280",
      accent: "#007aff",
      border: "rgba(28,30,33,0.08)",
      radius: 12,
      font: "Plus Jakarta",
      dark: false,
    },
  },
];

export function getTemplate(id: string): DesignTemplate | undefined {
  return DESIGN_TEMPLATES.find((t) => t.id === id);
}

export function buildTemplateBrief(t: DesignTemplate): string {
  const lines = [
    `Thiết kế giao diện theo gu "${t.name}" (${t.tagline}).`,
    `Định hướng thẩm mỹ: ${t.promptHint}`,
    `Token gợi ý: --bg ${t.tokens.bg}, --surface ${t.tokens.surface}, --ink ${t.tokens.ink}, --accent ${t.tokens.accent}, --radius ${t.tokens.radius}px, font "${t.tokens.font}".`,
  ];
  // A rich gu replaces the generic "airy" line: a cockpit gu wants density, not air.
  const contract = buildGuContract(t.id, t.tokens);
  if (!contract) lines.push(`Giữ bố cục thoáng, ít chữ, đúng hệ token này và không thêm gradient hay màu ngoài bảng.`);
  else lines.push(`Hợp đồng gu (chốt trước khi dựng, phá luật cứng thì nói lý do):`, contract);
  return lines.join("\n");
}
