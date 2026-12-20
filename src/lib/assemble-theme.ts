/**
 * Pure helpers shared by the Lắp ráp preview, the PNG export, the token export and the Forge brief,
 * so all four describe the same screen.
 */

/** Surface tokens a template brings on top of the selected combo. */
export interface ThemeOverride {
  name: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  border: string;
}

export interface PaletteColors {
  bg: string;
  fg: string;
  card: string;
  mut: string;
  line: string;
  soft: string;
}

function rgb(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function withAlpha(hex: string, alpha: number): string {
  const c = rgb(hex);
  return c ? `rgba(${c[0]},${c[1]},${c[2]},${alpha})` : hex;
}

/** White stays the button label colour unless it would fall under 3:1 on the accent. */
export function readableOn(accent: string): "#ffffff" | "#111318" {
  const c = rgb(accent);
  if (!c) return "#ffffff";
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05) >= 3 ? "#ffffff" : "#111318";
}

export function applyTheme<T extends PaletteColors>(base: T, theme: ThemeOverride | undefined, accent: string): T {
  if (!theme) return base;
  return {
    ...base,
    bg: theme.bg,
    card: theme.surface,
    fg: theme.ink,
    mut: theme.muted,
    line: theme.border,
    soft: withAlpha(accent, 0.12),
  };
}

export interface PreviewCopyInput {
  app: string;
  blueprint: "dashboard" | "workspace" | "auth" | "settings";
  hint: string;
  look: string;
  radius: number;
}

export function previewCopy({ app, blueprint, hint, look, radius }: PreviewCopyInput) {
  const auth = blueprint === "auth";
  return {
    heading: auth
      ? `Đăng nhập · ${app || "Desk"}`
      : blueprint === "workspace"
        ? `${app || "Desk"} · Phiên đang chạy`
        : blueprint === "dashboard"
          ? `${app || "Prompting"} · Tổng quan`
          : `${app || "Notes"} · Cài đặt`,
    bannerTitle: auth ? "Xác thực an toàn · chỉ tài khoản được cấp" : "Trạng thái ổn định · 0 lỗi gần đây",
    bannerSub: hint,
    metrics: [
      { label: "Đang chạy", value: "4 phiên", accent: false },
      { label: "Độ phủ UI", value: "92%", accent: true },
      { label: "Phản hồi", value: "1.4s", accent: false },
    ],
    panes: [
      { title: "Phiên #1 · Claude", sub: "tsc 0 lỗi · build đạt" },
      { title: "Phiên #2 · Antigravity", sub: "68/68 tests · sẵn sàng" },
    ],
    rows: [
      { title: "Hạng mục chính", sub: "Đã cập nhật vừa xong", action: "Mở", accent: true },
      { title: "Cấu hình giao diện", sub: `Combo ${look} · r=${radius}px`, action: "Sửa", accent: false },
      { title: "Kiểm thử tự động", sub: "68/68 đạt · 0 cảnh báo", action: "Chi tiết", accent: true },
    ],
    placeholder: auth ? "Nhập mật khẩu hoặc mã truy cập…" : "Nhập lệnh hoặc ghi chú nhanh…",
    button: auth ? "Tiếp tục" : "Thực hiện",
    tabs: ["Tổng quan", "Luồng", "Cài đặt"],
  };
}
