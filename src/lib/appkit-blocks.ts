/**
 * The block library of App Kit. Every block is data: group, name, default props and a pure `render`
 * returning preview HTML. `render` escapes every prop, because props are typed by hand and restored
 * from `localStorage`. Class names are prefixed `ak-` and styled in `appkit.css`.
 */

export const BLOCK_GROUPS = [
  "Bố cục",
  "Landing & Điều hướng",
  "Dữ liệu",
  "Nội dung",
  "Form",
  "Trạng thái",
  "Chat AI",
  "Học tập",
  "Điều phối",
  "Ghi âm",
  "Ghi chú",
  "Công việc",
  "Đặt lịch",
  "Quản trị & CRM",
  "Giải trí",
  "Sức khoẻ",
  "Bản đồ & Giao hàng",
  "Game & Trả phí",
  "Giọng nói",
  "Nhắn tin",
  "Lịch",
  "Hộp thư",
  "Tệp",
  "Du lịch",
] as const;
export type BlockGroup = (typeof BLOCK_GROUPS)[number];

export type PropValue = string | number;
export type BlockProps = Record<string, PropValue>;

export interface BlockDef {
  group: BlockGroup;
  name: string;
  props: BlockProps;
  /** Overrides `NUMBER_RANGE` for a block that ships more sample data. */
  range?: Record<string, [number, number]>;
  render: (props: BlockProps) => string;
}

export const PROP_LABELS: Record<string, string> = {
  title: "Tiêu đề",
  sub: "Mô tả",
  cta: "Nút chính",
  button: "Nút",
  to: "Click dẫn tới",
  rows: "Số dòng",
  cols: "Số cột",
  count: "Số ô",
  items: "Các mục (phẩy)",
  fields: "Các trường (phẩy)",
  text: "Chữ",
  ph: "Gợi ý ô",
  badge: "Nhãn",
  status: "Trạng thái",
  mode: "Chế độ",
  risk: "Mức rủi ro",
  label: "Ghi chú",
  alt: "Nút phụ",
  altTo: "Nút phụ dẫn tới",
  back: "Nút quay lại",
  backTo: "Nút quay lại dẫn tới",
  cancelTo: "Nút huỷ dẫn tới",
  treeTo: "Thẻ cây thư mục dẫn tới",
  searchTo: "Thẻ tìm kiếm dẫn tới",
  syncTo: "Thẻ ngoại tuyến dẫn tới",
  variant: "Kiểu nút (ghost)",
  tone: "Màu nhãn",
  note: "Chú thích bên phải",
  icon: "Biểu tượng",
  duration: "Thời lượng",
  metrics: "Chỉ tiêu (chấm phẩy)",
  pins: "Nhãn điểm (phẩy)",
  eta: "Thời gian dự kiến",
  pickup: "Điểm đón",
  dropoff: "Điểm đến",
  driver: "Thông tin tài xế",
  step: "Bước hiện tại",
  lives: "Số mạng",
  proTo: "Dòng Pro dẫn tới",
  forgotTo: "Quên mật khẩu dẫn tới",
  brand: "Thương hiệu",
  mega: "Mục có mega menu",
  logos: "Các logo (phẩy)",
  link: "Chữ liên kết",
};

/** `to` and every `…To` prop point at a screen id: edited with a picker and cleared with their screen. */
export const isLinkProp = (key: string) => key === "to" || key.endsWith("To");

/** Limits of the numeric props, matching how much sample data each block has. */
export const NUMBER_RANGE: Record<string, [number, number]> = {
  rows: [1, 5],
  cols: [1, 6],
  count: [1, 4],
};

export type IconName = keyof typeof AK_ICONS;

export function escapeHtml(value: PropValue): string {
  return String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function splitList(value: PropValue): string[] {
  return String(value)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

/** Attribute that makes an element jump to another screen in Xem thử. */
const go = (p: BlockProps, key = "to") => (p[key] ? ` data-go="${escapeHtml(p[key])}"` : "");
const button = (p: BlockProps, label: PropValue, cls = "", key = "to") =>
  `<button type="button" class="ak-btn${cls}"${go(p, key)}>${escapeHtml(label)}</button>`;
const TONES: Record<string, string> = { xanh: " ak-good", cam: " ak-warn", "đỏ": " ak-bad", "xám": "", "": " ak-accent" };
const toneClass = (tone: PropValue) => TONES[String(tone)] ?? " ak-accent";
const splitWords = (value: PropValue) => String(value).split(/\s+/).filter(Boolean);
const mute = (text: string) => `<div class="ak-mute ak-small">${text}</div>`;

const line = (body: string) =>
  `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const solid = (body: string) => `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">${body}</svg>`;
const HEART = `<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.8 1.1-1.1a5.5 5.5 0 0 0-.1-7.7z"/>`;
const BOX3D = `<path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>`;

export const AK_ICONS = {
  folder: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  note: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  canvas: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>`,
  search: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  check: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  checkLg: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
  clock: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`,
  video: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>`,
  globe: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  user: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>`,
  filePlus: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15h6"/></svg>`,
  board: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="10" rx="1"/><rect x="17" y="4" width="4" height="13" rx="1"/></svg>`,
  calendar: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  timeline: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M8 12h12M4 18h9"/></svg>`,
  doc: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>`,
  dashed: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3" stroke-dasharray="4 3"/></svg>`,
  refresh: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>`,
  users: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="4"/><path d="M17 21a8 8 0 0 0-16 0M16 4a4 4 0 0 1 0 8M23 21a7 7 0 0 0-5-6.7"/></svg>`,
  briefcase: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/></svg>`,
  bars: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>`,
  idCard: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16a3 3 0 0 1 6 0M15 10h3M15 14h3"/></svg>`,
  filter: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18l-7 8v6l-4 2v-8z"/></svg>`,
  alert: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v5M12 16.5v.01"/></svg>`,
  chime: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>`,
  disc: line(`<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>`),
  compass: line(`<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>`),
  playCircle: line(`<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>`),
  listMusic: line(`<path d="M21 15V6M12 12H3M16 6H3M12 18H3"/><circle cx="18.5" cy="15.5" r="2.5"/>`),
  mic: line(`<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>`),
  wifiOff: line(`<path d="m2 2 20 20M8.5 16.5a5 5 0 0 1 7 0M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5c4-.4 8.1.9 11.3 3.8M12 20h.01"/>`),
  play: solid(`<path d="M6 4l14 8-14 8z"/>`),
  pause: solid(`<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>`),
  prev: solid(`<path d="M19 20 9 12l10-8z"/><rect x="5" y="5" width="2" height="14"/>`),
  next: solid(`<path d="m5 4 10 8-10 8z"/><rect x="17" y="5" width="2" height="14"/>`),
  volume: line(`<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7"/>`),
  shuffle: line(`<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>`),
  music: line(`<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>`),
  download: line(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>`),
  activity: line(`<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>`),
  run: line(`<circle cx="15" cy="5" r="2"/><path d="m9 19 2-5 3 2v5M7 11l4-2 3 2 3-1"/>`),
  dumbbell: line(`<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>`),
  bike: line(`<circle cx="6.5" cy="16.5" r="3.5"/><circle cx="17.5" cy="16.5" r="3.5"/><path d="M6.5 16.5 10 9h4l3.5 7.5M10 9 8 6h3"/>`),
  yoga: line(`<circle cx="12" cy="6" r="2"/><path d="M6 19c2-2 4-3 6-3s4 1 6 3M7 12l5-1 5 1M12 11v5"/>`),
  list: line(`<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>`),
  map: line(`<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>`),
  car: line(`<path d="M5 17h14v-5l-2-5H7l-2 5zM7 17v2M17 17v2"/><path d="M8 13.5h.01M16 13.5h.01"/>`),
  route: line(`<circle cx="6" cy="19" r="2.5"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="2.5"/>`),
  box: line(BOX3D),
  home: line(`<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>`),
  plane: line(`<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2l-1.4 1.5L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 4.3 5.6 1.5-1.4z"/>`),
  phoneCall: line(`<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2.1z"/>`),
  message: line(`<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`),
  crosshair: line(`<circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>`),
  swap: line(`<path d="m7 16-3 3-3-3M4 19V5M17 8l3-3 3 3M20 5v14"/>`),
  back: line(`<path d="m15 18-6-6 6-6"/>`),
  close: line(`<path d="M18 6 6 18M6 6l12 12"/>`),
  bolt: line(`<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>`),
  diamond: line(`<path d="m12 2 9 10-9 10-9-10z"/>`),
  triangle: line(`<path d="m12 3 9 17H3z"/>`),
  hex: line(`<path d="m12 2 9 5v10l-9 5-9-5V7z"/>`),
  star: line(`<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>`),
  shield: line(`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`),
  target: line(`<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>`),
  heart: solid(HEART),
  heartEmpty: line(HEART),
  crown: line(`<path d="M3 18h18L19 8l-4.5 4L12 5l-2.5 7L5 8z"/>`),
  spark: line(`<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>`),
  gamepad: line(`<rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>`),
  trophy: line(`<path d="M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4M6 4h12v6a6 6 0 0 1-12 0zM12 16v4M8 20h8"/>`),
  mail: line(`<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>`),
  send: line(`<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>`),
  ticket: line(`<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M13 6v2M13 11v2M13 16v2"/>`),
  upload: line(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>`),
  trash: line(`<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>`),
  pin: line(`<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>`),
  bed: line(`<path d="M2 20V6M2 16h20M22 20v-8a3 3 0 0 0-3-3h-8v7M6.5 12.5h.01"/>`),
  grid: line(`<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>`),
} as const;

const icon = (name: PropValue) => (Object.hasOwn(AK_ICONS, String(name)) ? AK_ICONS[String(name) as keyof typeof AK_ICONS] : "");

/* ---------- Sample data picked by the `mode` prop of shared blocks ---------- */

/** Label, value, badge, note, badge tone. */
type Kpi = readonly [string, string, string, string, string];
const KPI_SETS: Record<string, readonly Kpi[]> = {
  "Công việc": [
    ["Tổng công việc", "11", "Sprint 11", "", " ak-accent"],
    ["Đang làm & chờ", "5", "3 ưu tiên cao", "", " ak-warn"],
    ["Tiến độ Sprint", "64%", "+14% tuần này", "", " ak-good"],
    ["Cần chú ý", "1", "Trễ 1 ngày", "", " ak-bad"],
  ],
  "Đặt lịch": [
    ["Sắp tới", "3", "Hôm nay · 1", "", " ak-good"],
    ["Chờ xác nhận", "1", "Phản hồi < 2h", "", " ak-warn"],
    ["Hoàn thành tháng này", "6", "Đúng giờ 100%", "", ""],
  ],
  "Cơ hội": [
    ["Tổng pipeline mở", "₫1,84 tỷ", "+14%", "14 thương vụ hoạt động", " ak-good"],
    ["Chờ ký trong tuần", "₫615tr", "4 đơn", "Xác suất TB 78%", " ak-warn"],
    ["Đã chốt tháng 11", "₫486tr", "+21%", "Đạt 91% mục tiêu tháng", " ak-good"],
    ["Cơ hội quá hạn", "₫154tr", "2 đơn", "Cần gọi lại hôm nay", " ak-bad"],
  ],
  "Doanh thu": [
    ["Doanh thu quý 4", "₫1,28 tỷ", "+18,4%", "Mục tiêu quý: ₫1,48 tỷ (86%)", " ak-good"],
    ["Tỉ lệ chuyển đổi", "34,1%", "+3,2%", "Từ báo giá → ký hợp đồng", " ak-good"],
    ["Giá trị TB / hợp đồng", "₫41,2tr", "B2B", "31 hợp đồng đã ký", " ak-accent"],
    ["Chu kỳ chốt TB", "18 ngày", "-2 ngày", "Nhanh hơn quý trước", " ak-warn"],
  ],
  "Sức khoẻ hôm nay": [
    ["Nhịp tim nghỉ", "58 bpm", "Ổn định · -2", "", " ak-good"],
    ["Giấc ngủ đêm qua", "7g 35p", "Sâu 24%", "", " ak-good"],
  ],
  "Sức khoẻ tuần": [
    ["Quãng đường tuần", "28,4 km", "+14% tuần trước", "", " ak-good"],
    ["Tổng thời lượng", "3g 58p", "5 buổi đạt chuẩn", "", " ak-good"],
  ],
  "Chơi game": [
    ["Chuỗi thắng", "6 ngày", "+1 hôm nay", "", " ak-good"],
    ["Hạng tuần", "#14", "Top 8%", "", " ak-accent"],
  ],
};
/** Sets whose badge stays under the value instead of in the card corner. */
const KPI_STACKED = new Set(["Công việc", "Sức khoẻ hôm nay", "Sức khoẻ tuần", "Chơi game"]);

/** Leading mark (icon name, `check`, `todo` or initial), title, detail, badge. */
const LIST_SETS: Record<string, ReadonlyArray<readonly [string, string, string, string]>> = {
  "Chờ đồng bộ": [
    ["note", "Ghi chú cuộc họp 27/11", "Dự án / Prompting · Sửa trên máy 4 phút trước · 182 từ", "Chờ đồng bộ"],
    ["canvas", "Bản đồ ý tưởng · Quý 4", "Dự án / Prompting · Thêm 1 thẻ mới trên máy · 2 phút trước", "Chờ đồng bộ"],
  ],
};

/** List with a header link and a value on the right. `pro` rows lead to `proTo`. */
interface RichRow {
  icon: keyof typeof AK_ICONS;
  title: string;
  badge: string;
  tone: string;
  sub: string;
  right: string;
  meta?: string;
  pro?: boolean;
}
const RICH_LISTS: Record<string, readonly RichRow[]> = {
  "Ví vé": [
    { icon: "plane", title: "VN 248 · SGN → HAN", badge: "Chiều về", tone: " ak-accent", sub: "CN, 20/12 · 19:40 → 21:50 · Ghế 22C", right: "Mở vé", pro: true },
    { icon: "bed", title: "Khách sạn Liberty Bến Thành", badge: "Đã cọc", tone: " ak-good", sub: "18–20/12 · 2 phòng đôi · Mã LBT-5521", right: "2 đêm", meta: "Nhận 14:00" },
    { icon: "ticket", title: "Bảo tàng Chứng tích Chiến tranh", badge: "Vé điện tử", tone: " ak-warn", sub: "Thứ 7, 19/12 · 4 vé người lớn", right: "160.000đ", meta: "Quét QR" },
  ],
  "Điểm đến": [
    { icon: "home", title: "Nhà riêng", badge: "Đã lưu", tone: " ak-good", sub: "54 Liễu Giai, Cống Vị, Ba Đình", right: "0,2 km", meta: "2 phút" },
    { icon: "briefcase", title: "Văn phòng · Keangnam 72", badge: "Hay đi", tone: " ak-good", sub: "Phạm Hùng, Mễ Trì, Nam Từ Liêm", right: "4,8 km", meta: "14 phút" },
    { icon: "plane", title: "Sân bay Nội Bài · T1", badge: "Đặt trước", tone: " ak-warn", sub: "Sóc Sơn, Hà Nội", right: "24,6 km", meta: "35 phút" },
  ],
  "Lịch sử chuyến": [
    { icon: "box", title: "Giao tài liệu", badge: "Hoàn tất", tone: " ak-good", sub: "54 Liễu Giai → Duy Tân · Hôm nay, 14:20", right: "35.000đ", meta: "Giao hỏa tốc" },
    { icon: "car", title: "Ô tô 4 chỗ · Hồ Tây", badge: "Hoàn tất", tone: " ak-good", sub: "Liễu Giai → Trích Sài · Hôm qua, 19:05", right: "74.000đ", meta: "5,2 km" },
    { icon: "box", title: "Cà phê muối × 2", badge: "Đã giao", tone: " ak-warn", sub: "Phố Huế → 54 Liễu Giai · 25/11", right: "92.000đ", meta: "Đồ ăn" },
  ],
  "Chế độ chơi": [
    { icon: "diamond", title: "Ghép cặp · Cấp 4", badge: "Đang chơi", tone: " ak-accent", sub: "Lưới 4×4 · Kỷ lục 1.640 điểm", right: "Chơi" },
    { icon: "bolt", title: "Phản xạ 60 giây", badge: "Mới", tone: " ak-good", sub: "Tốc độ tăng dần · Hệ số ×5", right: "Bắt đầu" },
    { icon: "trophy", title: "Đấu hạng tuần", badge: "Pro", tone: " ak-warn", sub: "Bảng 50 người · Chốt Chủ nhật", right: "Mở Pro", pro: true },
  ],
  "Thông báo": [
    { icon: "chime", title: "Nhắc việc buổi sáng", badge: "Mới", tone: " ak-accent", sub: "3 việc đến hạn hôm nay", right: "08:00", meta: "Hôm nay" },
    { icon: "shield", title: "Đăng nhập trên máy mới", badge: "Bảo mật", tone: " ak-warn", sub: "Chrome trên Windows · Hà Nội", right: "21:14", meta: "Hôm qua" },
    { icon: "crown", title: "Dùng thử Pro còn 3 ngày", badge: "Gói", tone: " ak-good", sub: "Huỷ lúc nào cũng được trong Cài đặt", right: "Xem gói" },
  ],
};

/** Label and whether the switch is on. */
const SETTING_SETS: Record<string, ReadonlyArray<readonly [string, boolean]>> = {
  "Giọng nói": [
    ["Nghe từ đánh thức “Assistant ơi” khi máy mở", true],
    ["Giờ đêm: nói nhỏ, không đọc thông báo (22:30 – 06:30)", true],
    ["Đọc thông báo Desk khi agent xong việc", true],
    ["Lưu bản ghi âm ra đĩa (mặc định chỉ giữ trong RAM)", false],
  ],
  "Sức khoẻ": [
    ["Nhắc vận động mỗi giờ", true],
    ["Tự đồng bộ Apple Health", true],
    ["Cảnh báo nhịp tim cao (&gt;175 bpm)", false],
  ],
  "Tài khoản": [
    ["Chế độ tối", false],
    ["Xác thực 2 lớp", true],
    ["Chỉ đồng bộ khi có Wi-Fi", true],
    ["Gửi báo lỗi ẩn danh", false],
  ],
  "Thông báo": [
    ["Thông báo đẩy", true],
    ["Email tóm tắt mỗi tuần", false],
    ["Giờ yên lặng (22:00 – 07:00)", true],
    ["Vẫn báo việc khẩn trong giờ yên lặng", false],
  ],
  "Game": [
    ["Âm thanh hiệu ứng", true],
    ["Rung phản hồi khi ghép cặp", true],
    ["Nhắc giữ chuỗi lúc 20:00", false],
  ],
};

interface FormPreset {
  values: readonly string[];
  /** Fields that take a whole row. */
  wide: readonly number[];
  /** Hint of the fields that start empty. */
  hints?: Record<number, string>;
  side?: { title: string; badge: string; tone: string; rows: ReadonlyArray<readonly [string, string, string]> };
}
const FORM_PRESETS: Record<string, FormPreset> = {
  "Sự kiện mới": {
    values: ["Họp nhóm đồ án Mạch logic", "Thứ 7, 28/11/2026", "14:00 – 15:30", "Phòng C205 · Toà C", "Minh Anh, Tuấn Kiệt", ""],
    wide: [0, 5],
    hints: { 5: "Ghi chú cho mọi người, VD: mang laptop có Logisim…" },
    side: {
      title: "Kiểm tra trước khi lưu",
      badge: "Không trùng",
      tone: " ak-good",
      rows: [
        ["check", "Không trùng lịch học", "Thứ 7 chiều trống, ca Đại số kết thúc 11:30"],
        ["check", "Khách mời đều rảnh", "Minh Anh và Tuấn Kiệt chưa có lịch 14:00"],
        ["todo", "Đặt phòng C205", "Cần xác nhận với thư viện trước 17:00 hôm nay"],
      ],
    },
  },
  "Hồ sơ": {
    values: ["Minh An", "user@example.com", ""],
    wide: [1],
    hints: { 2: "Thêm số để lấy lại tài khoản" },
  },
  "Giờ yên lặng": {
    values: ["22:00", "07:00"],
    wide: [],
  },
  "Đăng ký": {
    values: ["", "", ""],
    wide: [0],
    hints: { 0: "Nguyễn Văn A", 1: "ban@example.com", 2: "Ít nhất 8 ký tự" },
    side: {
      title: "Gói Cá nhân có sẵn",
      badge: "Miễn phí",
      tone: " ak-good",
      rows: [
        ["check", "Đồng bộ trên 2 máy", "Điện thoại và máy tính"],
        ["check", "Mời 3 người cùng xem", "Thêm người sau, không cần làm lại"],
        ["todo", "Đồng bộ không giới hạn", "Có trong gói Nhóm"],
      ],
    },
  },
  "Quên mật khẩu": {
    values: [""],
    wide: [0],
    hints: { 0: "ban@example.com" },
    side: {
      title: "Các bước đặt lại",
      badge: "3 bước",
      tone: "",
      rows: [
        ["1", "Nhập email đã đăng ký", "Mình gửi link ngay"],
        ["2", "Mở link trong thư", "Link dùng được 30 phút"],
        ["3", "Đặt mật khẩu mới", "Các máy khác sẽ phải đăng nhập lại"],
      ],
    },
  },
  "Buổi tập": {
    values: ["Chạy nhẹ chiều công viên Thống Nhất", "35", "5,5", "148", "360", ""],
    wide: [0, 5],
    hints: { 5: "VD: Nhịp thở đều, chân nhẹ ở km cuối…" },
  },
  "Chi tiết việc": {
    values: [
      "Thiết kế khối Bảng Kanban 4 cột",
      "Đang làm",
      "27/11/2026",
      "Minh An",
      "Kanban · Lịch tháng · Timeline",
      "Mỗi cột hiện số lượng thẻ, thẻ gồm mã việc, ưu tiên, hạn và avatar phụ trách; đổi màu mượt theo 12 gu App Kit.",
    ],
    wide: [0, 5],
    side: {
      title: "Việc con & kiểm tra",
      badge: "3 / 4 xong",
      tone: " ak-good",
      rows: [
        ["check", "Chốt 4 cột trạng thái mặc định", "Cần làm · Đang làm · Chờ duyệt · Hoàn thành"],
        ["check", "Gắn data-go bấm thẻ sang Chi tiết", "Tương thích chế độ Xem thử"],
        ["check", "Dùng thuần CSS token --a-*", "Không hardcode màu nền hay viền"],
        ["todo", "Kiểm tra độ gọn khi thu về 3 cột", "Chỉnh bằng prop Số cột (2–4)"],
      ],
    },
  },
  "Chi tiết khách": {
    values: [
      "Nguyễn Minh Khoa (Giám đốc CNTT)",
      "khoa@example.com",
      "09xx xxx xxx",
      "Đàm phán hợp đồng (80%)",
      "₫320.000.000",
      "Minh An",
      "Bổ sung phụ lục SSO và cam kết SLA 99,9% trước ngày 30/11 để trình ký.",
    ],
    wide: [6],
    side: {
      title: "Lịch sử tương tác gần đây",
      badge: "3 hoạt động",
      tone: "",
      rows: [
        ["G", "Gửi bản nháp hợp đồng v2 · 14 phút trước", "Minh An gửi phụ lục bảo mật và lịch triển khai 3 tuần qua email."],
        ["H", "Họp demo quyền quản trị · Hôm qua, 15:00", "4 thành viên bên Sao Mai tham dự, chốt dùng 120 tài khoản năm đầu."],
        ["Đ", "Cuộc gọi xác nhận ngân sách · 23/11/2026", "Ngân sách quý 4 đã duyệt, ưu tiên hoàn tất trước 30/11."],
      ],
    },
  },
};

const EMPTY_TILES: Record<string, ReadonlyArray<readonly [string, string]>> = {
  "Mẫu ghi chú": [
    ["Ghi chú cuộc họp", "Mục tiêu, quyết định chính và danh sách việc cần làm."],
    ["Tóm tắt bài học", "Ý chính, ví dụ mã nguồn và câu hỏi cần ôn lại."],
    ["Sơ đồ ý tưởng", "Khung nhóm và các thẻ nối mũi tên trên lưới chấm."],
  ],
};

/** Group, title, preview, tag, tag class, time. */
const VOICE_HISTORY: ReadonlyArray<readonly [string, string, string, string, string, string]> = [
  ["Hôm nay", "Nhắc nộp bài Toán rời rạc", "Assistant: 21:00 nhắc bạn nộp bài trên e-Class.", "Nhắc việc", "ak-accent", "20:41"],
  ["Hôm nay", "Desk xong việc chưa?", "Assistant: Agent kit-dot-1 xong 3/4 bước, còn chụp ảnh.", "Desk", "ak-good", "18:05"],
  ["Hôm nay", "Hẹn giờ 25 phút học bài", "Assistant: Bắt đầu 25 phút, mình báo lúc 15:10.", "Hẹn giờ", "", "14:45"],
  ["Hôm qua", "Lịch học thứ 6", "Assistant: 09:00 Đại số tuyến tính, 13:00 Mạch logic.", "Lịch", "", "22:10"],
  ["Hôm qua", "Không nghe rõ", "Assistant: Mình chưa nghe rõ, bạn nói lại giúp mình.", "Nghe nhầm", "ak-warn", "07:32"],
];
/** Speaker, text, meta. */
const VOICE_TURNS: ReadonlyArray<readonly [string, string, string]> = [
  ["User", "Assistant ơi, 9 giờ tối nhắc tôi nộp bài Toán rời rạc.", ""],
  ["Assistant", "Được rồi. 21:00 tối nay mình nhắc bạn nộp bài trên e-Class.", "20:41 · 1,2 giây"],
  ["User", "Desk xong việc chưa?", ""],
  ["Assistant", "Agent <b>kit-dot-1</b> xong 3/4 bước, đang chờ chụp ảnh. Mình báo khi xong nhé.", "20:42 · 0,9 giây"],
  ["User", "Ừ, rồi tắt nhạc giúp tôi.", ""],
];
/** Name, initials, preview, time, unread count, tag. */
const DM_THREADS: ReadonlyArray<readonly [string, string, string, string, string, string]> = [
  ["Minh Anh", "MA", "Oke, mình gửi trước câu 4 để bạn xem.", "21:05", "2", "Đang online"],
  ["Nhóm đồ án Mạch logic", "ĐA", "Tuấn Kiệt: Mình mang mạch đếm 4 bit đã cắm sẵn.", "20:58", "5", "3 người"],
  ["Mẹ", "M", "Cuối tuần con có về ăn cơm không?", "19:30", "", ""],
  ["Tuấn Kiệt", "TK", "Bạn: Gửi mình file Logisim nhé.", "Hôm qua", "", ""],
  ["Ngọc Hân", "NH", "Ảnh · Bảng ôn tập chương 5", "T4", "", ""],
];
const DM_FOUND: ReadonlyArray<readonly [string, string, string, string, string, string]> = [
  ["Minh Anh", "MA", "Gửi bạn slide buổi 9 với ảnh bảng hôm nay nè.", "21:03", "", ""],
  ["Nhóm đồ án Mạch logic", "ĐA", "Ai còn giữ slide tuần 7 không?", "T3", "", ""],
  ["Ngọc Hân", "NH", "Slide thầy đổi rồi, xem bản mới trên e-Class.", "12/11", "", ""],
];
/** Weekday, date, events (time, label, class). */
const WEEK_DAYS: ReadonlyArray<readonly [string, string, ReadonlyArray<readonly [string, string, string]>]> = [
  ["T2", "23", [["09:00", "Toán rời rạc", ""], ["19:00", "Chạy bộ", "ak-ev-good"]]],
  ["T3", "24", [["10:30", "Đại số tuyến tính", ""]]],
  ["T4", "25", [["13:00", "Mạch logic", ""], ["23:59", "Nộp lab 6", "ak-ev-warn"]]],
  ["T5", "26", [["09:00", "Toán rời rạc", ""], ["15:00", "Họp CLB", "ak-ev-bad"], ["15:00", "Gặp thầy", "ak-ev-bad"]]],
  ["T6", "27", [["09:00", "Đại số", ""], ["19:30", "Ôn thi Toán", ""], ["21:00", "Nộp bài", "ak-ev-warn"]]],
  ["T7", "28", [["14:00", "Họp đồ án", "ak-ev-good"]]],
  ["CN", "29", [["11:00", "Ăn trưa nhà", "ak-ev-good"]]],
];
/** Weekday, day, today, title, time, place, tag, tag class. */
const AGENDA_ROWS: ReadonlyArray<readonly [string, string, boolean, string, string, string, string, string]> = [
  ["T6", "27", true, "Ôn thi cuối kỳ Toán rời rạc", "19:30 – 21:00", "Thư viện · P302", "Lịch học", "ak-accent"],
  ["T6", "27", true, "Nộp bài tập Toán rời rạc", "21:00", "e-Class", "Hạn nộp", "ak-warn"],
  ["T7", "28", false, "Họp nhóm đồ án Mạch logic", "14:00 – 15:30", "Phòng C205", "Cá nhân", "ak-good"],
  ["CN", "29", false, "Ăn trưa cùng gia đình", "11:00 – 13:00", "Nhà", "Cá nhân", "ak-good"],
];
const AGENDA_INVITES: ReadonlyArray<readonly [string, string, boolean, string, string, string, string, string]> = [
  ["T7", "28", false, "Họp nhóm đồ án Mạch logic · Minh Anh mời", "14:00 – 15:30", "Phòng C205", "Không trùng", "ak-good"],
  ["T2", "30", false, "Tổng kết CLB Lập trình · Ban chủ nhiệm mời", "18:00 – 20:00", "Hội trường B", "Trùng Chạy bộ", "ak-warn"],
  ["T4", "02", false, "Phỏng vấn trợ giảng · Phòng Đào tạo mời", "10:00 – 10:30", "Google Meet", "Không trùng", "ak-good"],
];
/** Folder, count, icon. */
const MAIL_FOLDERS: ReadonlyArray<readonly [string, string, IconName]> = [
  ["Hộp thư đến", "3", "mail"],
  ["Có gắn sao", "4", "star"],
  ["Đã gửi", "", "send"],
  ["Nháp", "1", "note"],
  ["Khuyến mãi", "12", "box"],
  ["Thùng rác", "", "trash"],
];
/** From, initials, subject, preview, time, has file, unread. */
const MAIL_ROWS: ReadonlyArray<readonly [string, string, string, string, string, boolean, boolean]> = [
  ["Phòng Đào tạo", "PĐ", "Lịch thi cuối kỳ học kỳ 2", "Môn Toán rời rạc thi 09:00 ngày 15/12…", "08:12", true, true],
  ["Minh Anh", "MA", "Re: Báo cáo đồ án Mạch logic", "Mình sửa phần 3 rồi, bạn xem lại nhé", "07:45", false, true],
  ["Phòng Tài chính", "TC", "Nhắc đóng học phí học kỳ 2", "Hạn đóng học phí là 10/12, chuyển khoản…", "Hôm qua", true, true],
  ["GitHub", "GH", "[acme/app] Đã gộp nhánh agent/kit", "2 tệp thay đổi, 0 lỗi kiểm tra", "Hôm qua", false, false],
  ["Thư viện trường", "TV", "Sách sắp đến hạn trả", "Discrete Mathematics (Rosen) đến hạn 30/11", "T3", false, false],
];
/** Name, depth, count, icon. */
const FILE_TREE: ReadonlyArray<readonly [string, number, string, IconName]> = [
  ["Tệp của tôi", 0, "", "folder"],
  ["Học kỳ 2", 1, "3", "folder"],
  ["Toán rời rạc", 2, "5", "folder"],
  ["Đại số tuyến tính", 2, "8", "folder"],
  ["Mạch logic", 2, "4", "folder"],
  ["Được chia sẻ với tôi", 0, "6", "users"],
  ["Gần đây", 0, "", "clock"],
  ["Thùng rác", 0, "3", "trash"],
];
/** Extension, name, owner or deleted time, modified or auto-delete, size. */
const FILE_ROWS: ReadonlyArray<readonly [string, string, string, string, string]> = [
  ["PDF", "De-cuong-on-tap-Toan-roi-rac.pdf", "Tôi", "21:40 hôm qua", "1,8 MB"],
  ["PDF", "Slide-buoi-9-Do-thi.pdf", "Minh Anh", "27/11", "3,2 MB"],
  ["DOCX", "Bai-tap-tuan-12.docx", "Tôi", "26/11", "84 KB"],
  ["JPG", "Anh-bang-27-11.jpg", "Tôi", "27/11", "2,4 MB"],
  ["XLSX", "Diem-giua-ky.xlsx", "Ngọc Hân", "20/11", "36 KB"],
];
const FILE_TRASH: ReadonlyArray<readonly [string, string, string, string, string]> = [
  ["PDF", "Slide-buoi-8-ban-cu.pdf", "Hôm nay, 09:14", "30 ngày", "2,9 MB"],
  ["MP4", "Ghi-hinh-buoi-7.mp4", "25/11", "28 ngày", "684 MB"],
  ["DOCX", "Bai-tap-tuan-10-nhap.docx", "12/11", "15 ngày", "62 KB"],
];
/** Extension, name, size, percent, state. */
const UPLOAD_ITEMS: ReadonlyArray<readonly [string, string, string, number, string]> = [
  ["PDF", "De-thi-giua-ky-2025.pdf", "1,1 MB", 100, ""],
  ["MP4", "Ghi-hinh-buoi-9.mp4", "1,2 GB", 46, ""],
  ["ZIP", "Lab6-Logisim.zip", "18 MB", 12, ""],
  ["DOCX", "Bai-tap-tuan-12.docx", "84 KB", 0, "Trùng tên"],
];
/** Airline, code, times, info, price, tag. */
const FLIGHTS: ReadonlyArray<readonly [string, string, string, string, string, string]> = [
  ["Vietjet Air", "VJ 123", "06:00 → 08:10", "Bay thẳng 2g10", "1.290.000đ", "Rẻ nhất"],
  ["Vietnam Airlines", "VN 213", "06:15 → 08:20", "Bay thẳng 2g05 · 23 kg", "1.890.000đ", "Còn 4 ghế"],
  ["Bamboo Airways", "QH 201", "09:30 → 11:40", "Bay thẳng 2g10", "1.560.000đ", "Đổi miễn phí"],
  ["Vietjet Air", "VJ 133", "21:05 → 23:15", "Bay thẳng 2g10", "1.190.000đ", "Bay đêm"],
];
/** Icon, time, title, sub, tag, tone. */
const ITINERARY: ReadonlyArray<readonly [IconName, string, string, string, string, string]> = [
  ["plane", "06:15", "Bay HAN → SGN · VN 213", "Nội Bài T1 · Có mặt trước 05:15", "Đã có vé", " ak-good"],
  ["car", "08:40", "Taxi về khách sạn", "Tân Sơn Nhất → Quận 1 · khoảng 35 phút", "", ""],
  ["bed", "14:00", "Nhận phòng Liberty Bến Thành", "Mã LBT-5521 · 2 phòng đôi", "Đã cọc", " ak-good"],
  ["pin", "16:00", "Chợ Bến Thành & phố đi bộ Nguyễn Huệ", "Đi bộ 8 phút từ khách sạn", "", ""],
  ["map", "19:00", "Ăn tối cơm tấm Ba Ghiền", "Phú Nhuận · Chưa đặt bàn", "Cần đặt", " ak-warn"],
  ["ticket", "21:00", "Xem rối nước Rồng Vàng", "4 vé · Chưa thanh toán", "Cần đặt", " ak-warn"],
];

const sk = (w: string, h = 9) => `<i class="ak-sk" style="width:${w};height:${h}px"></i>`;
const times = (n: number, html: (i: number) => string) => Array.from({ length: n }, (_, i) => html(i)).join("");
const skelHead = (p: BlockProps, extra = "") =>
  p.label || p.status ? `<div class="ak-skel-head"><span>${extra}${escapeHtml(p.label)}</span>${p.status ? `<span class="ak-badge">${escapeHtml(p.status)}</span>` : ""}</div>` : "";
const skRows = (n: number, mark: string, tail = "") => times(n, () => `<div class="ak-sk-row">${mark}<div>${sk("68%", 11)}${sk("46%", 9)}</div>${tail}</div>`);
/** Loading placeholders shaped like the screen they stand in for. `head` is the shared label line. */
const SKELETON_SHAPES: Record<string, (head: string, p: BlockProps) => string> = {
  Kanban: (head) =>
    `${head}<div class="ak-sk-kanban">${[3, 2, 2, 3]
      .map((n) => `<div class="ak-card ak-sk-col">${sk("55%", 12)}${times(n, () => `<div class="ak-sk-task">${sk("18%")}${sk("88%", 12)}${sk("64%", 12)}${sk("22%")}</div>`)}</div>`)
      .join("")}</div>`,
  "Lịch giờ": (head) =>
    `${head}<div class="ak-card ak-sk-slots"><div>${sk("34%", 18)}${sk("85%", 22)}${sk("70%", 13)}${sk("62%", 13)}${sk("76%", 13)}${sk("100%", 60)}</div><div>${sk("24%", 17)}<div class="ak-sk-days">${times(28, () => sk("100%", 38))}</div></div><div>${sk("48%", 17)}<div class="ak-sk-times">${times(8, () => sk("100%", 36))}</div>${sk("100%", 36)}</div></div>`,
  "Bảng": (head) =>
    `${head}<div class="ak-sk-kpis">${times(4, () => `<div class="ak-card">${sk("55%", 11)}${sk("70%", 16)}${sk("82%", 11)}</div>`)}</div><div class="ak-card ak-sk-table">${times(6, (i) => `<div>${sk("14px", 14)}${sk("6%")}${sk(i % 2 ? "22%" : "19%")}${sk("11%")}${sk("11%")}${sk("10%")}${sk("8%")}</div>`)}</div>`,
  "Luồng phát": (_, p) =>
    `<div class="ak-buffering"><div class="ak-spinner"></div><b>Đang đệm luồng phát…</b><span class="ak-mute ak-small">Tự động chuyển sang 720p nếu đường truyền chậm hơn 3 Mbps.</span></div><div class="ak-card ak-sk-card">${skelHead(p)}${skRows(4, sk("38px", 38), sk("44px", 11))}</div>`,
  "Đồng bộ sức khoẻ": (_, p) => `<div class="ak-card ak-sk-card">${skelHead(p, `<i class="ak-sk-pulse"></i>`)}${skRows(1, `<i class="ak-sk ak-sk-round"></i>`)}${sk("92%", 11)}${sk("58%", 11)}</div>`,
  "Tìm tài xế": (_, p) =>
    `<div class="ak-card ak-sk-card">${skelHead(p, `<i class="ak-sk-pulse"></i>`)}${skRows(1, `<i class="ak-sk ak-sk-round"></i>`)}${sk("94%", 11)}${sk("74%", 11)}<div class="ak-sk-foot"><span>${escapeHtml(p.sub)}</span>${p.button ? button(p, p.button, " ak-ghost ak-sm") : ""}</div></div>`,
  "Bảng xếp hạng": (_, p) => `<div class="ak-card ak-sk-card">${skelHead(p)}${skRows(3, sk("30px", 30))}</div>`,
};

const TABLE_ROWS = [
  ["Orbit Web", "User", "Đang chạy", "g", "2 phút"],
  ["Ứng dụng iOS", "Lan", "Chờ duyệt", "w", "1 giờ"],
  ["Landing Q1", "Minh", "Đang chạy", "g", "hôm qua"],
  ["Báo cáo", "User", "Nháp", "", "3 ngày"],
  ["CRM nội bộ", "Tú", "Đang chạy", "g", "tuần trước"],
];
const PEOPLE = ["Lan Anh", "Minh Tú", "Minh An", "Thu Hà", "Bảo Ngọc"];
const PRODUCTS = ["Áo khoác gió", "Giày chạy", "Balo 20L", "Bình nước", "Mũ lưỡi trai", "Kính râm"];
const KPIS = [
  ["Doanh thu", "₫482tr", "+12%"],
  ["Người dùng", "8.214", "+4%"],
  ["Đơn mới", "1.209", "+9%"],
  ["Tỉ lệ giữ", "71%", "+2%"],
];

const CHAT_ATTACH_FILES = [
  ["PDF", "Bao-cao-Q4.pdf", "2,4 MB", "Đã đọc 18 trang", 100],
  ["XLSX", "So-lieu-thang11.xlsx", "640 KB", "3 bảng dữ liệu", 100],
  ["M4A", "ghi-am-cuoc-hop.m4a", "Đang tải lên · 68%", "", 68],
  ["PNG", "anh-chup-man-hinh.png", "920 KB", "Sẵn sàng", 100],
] as const;

const CHAT_THREADS = [
  ["Hôm nay", "Tóm tắt báo cáo Q4", "Đang trả lời: chi phí máy chủ tăng 19% vào khung giờ cao điểm…", "Đang stream", "ak-accent", "2 tệp PDF/XLSX", "Vừa xong"],
  ["Hôm nay", "Ghi chú họp sản phẩm tuần 48", "Đã chuyển giọng nói 00:42 thành 4 đầu việc và phân công cho nhóm.", "Giọng nói", "ak-good", "1 file M4A", "18 phút trước"],
  ["Hôm nay", "Phân tích mã nguồn API thanh toán", "Mất kết nối giữa chừng — tin nhắn đã lưu, bấm để thử lại.", "Cần thử lại", "ak-warn", "Lỗi mạng", "1 giờ trước"],
  ["Hôm qua", "Lên dàn ý bài thuyết trình CSDL", "Gồm 8 trang trình chiếu: bài toán, lược đồ quan hệ, chỉ mục B-Tree…", "Đã ghim", "", "14 tin nhắn", "Hôm qua"],
  ["Hôm qua", "Dịch tài liệu kỹ thuật sang tiếng Việt", "Giữ nguyên thuật ngữ chuyên ngành và thêm chú thích ngắn cuối đoạn.", "PDF", "", "1 tệp PDF", "Hôm qua"],
] as const;

const STUDY_SUBJECTS = [
  ["Giải tích 1", 78, "", "42/54 thẻ · Quiz 8,5 đ TB", "Còn 6 ngày thi"],
  ["Cấu trúc dữ liệu", 62, "", "34/46 thẻ · Quiz 7,8 đ TB", "Còn 11 ngày thi"],
  ["Tiếng Anh học thuật", 90, "ak-good", "108/120 thẻ · Quiz 9,1 đ TB", "Đạt mục tiêu"],
  ["Hệ điều hành", 35, "ak-warn", "14/40 thẻ · Chưa thi thử", "Cần ưu tiên"],
] as const;

const AGENT_SESSIONS = [
  ["CL", "", "claude-1", "Claude Code · node-01", "Đang chạy", "ak-good", "feat/queue-dashboard", "Đang chạy kiểm thử queue.test.ts (14/16)…", "12 phút · 84k token", "Mở terminal →"],
  ["CX", "ak-av-warn", "codex-2", "Codex CLI · node-01", "Chờ duyệt", "ak-warn", "fix/api-rate-limit", "Tạm dừng: cần duyệt lệnh đẩy nhánh từ xa", "6 phút · 39k token", "Duyệt lệnh →"],
  ["CP", "ak-av-good", "copilot-3", "Copilot CLI · node-02", "Đã xong", "ak-good", "chore/theme-tokens", "Đã tạo diff +42 −5 (3 tệp), kiểm tra kiểu đạt", "18 phút · 26k token", "Xem diff →"],
] as const;

const TERM_LINES = [
  ["t-cmd", "$ git status -sb"],
  ["t-mute", "## feat/queue-dashboard  (M src/core/queue.ts, M src/core/blocks.ts)"],
  ["t-cmd", "$ npx vitest run src/core/queue.test.ts"],
  ["t-ok", "✓ queue-blocks: kiểm tra 6 khối điều phối (14 tests) 86ms"],
  ["t-warn", "! chờ bạn duyệt bước kiểm tra biên dịch tsc --noEmit…"],
] as const;

const AGENT_LOGS = [
  ["13:34:24", "LỆNH", "", "claude-1", "Tạm dừng trước lệnh npx tsc --noEmit — đã gửi vào Hộp duyệt lệnh"],
  ["13:34:19", "CẢNH BÁO", "ak-warn", "codex-2", "Hạn mức Codex 5 giờ đạt 78% — tự động tạm dừng ở mốc 80%"],
  ["13:33:51", "LỖI", "ak-bad", "ssh-node02", "Quá thời gian kết nối api-proxy (198.51.100.24:8080)"],
  ["13:33:12", "OK", "ak-good", "copilot-3", "Kiểm tra tương phản màu sáng/tối đạt 12/12 bộ giao diện"],
  ["13:31:40", "LỆNH", "", "runner", "Đã tạo worktree riêng tại orbit-app.worktrees/feat-queue-dashboard"],
] as const;

const QUOTA_ITEMS = [
  ["Claude Code · 5 giờ", 62, "", "31 / 50 lượt nặng", "Đặt lại sau 2g 14p", false],
  ["Codex · 5 giờ (trần 80%)", 78, "ak-warn", "Vạch đỏ = trần tự dừng 80%", "Còn 2% an toàn", true],
  ["LLM API · key-primary", 24, "ak-good", "demo-llm-70b", "Dự phòng: key-backup", false],
  ["Copilot CLI · Gói chuẩn", 31, "ak-good", "Gia hạn ngày 01/05/2026", "2 phiên tuần này", false],
] as const;

const WAVE_LIVE = [16, 24, 38, 28, 44, 34, 20, 46, 50, 32, 26, 42, 48, 36, 22, 30, 44, 38, 24, 18, 36, 48, 42, 30, 24, 40, 46, 34, 26, 42, 50, 44, 32, 20, 38, 46, 34, 28, 44, 38, 26, 34, 46, 40, 28, 20, 34, 42, 26, 18, 24, 16];
const WAVE_PLAY = [14, 22, 32, 26, 40, 48, 30, 22, 36, 44, 38, 24, 18, 34, 46, 42, 28, 20, 38, 48, 44, 30, 24, 42, 36, 28, 46, 38, 26, 22, 40, 48, 34, 24, 36, 44, 30, 20, 32, 46, 38, 26, 18, 30, 42, 36, 24, 20, 34, 40, 28, 22];

const BILINGUAL_ROWS = [
  ["17:48", "Giảng viên", "ak-accent", false, "In Raft, every server starts in the follower state and waits for a heartbeat from the leader.", "Trong Raft, mọi máy chủ đều bắt đầu ở trạng thái follower và chờ tín hiệu sống từ nút trưởng."],
  ["18:05", "Giảng viên", "ak-accent", false, "If an election timeout elapses without hearing from a leader, the node increments its term and requests votes.", "Nếu hết thời gian chờ bầu chọn mà chưa thấy nút trưởng, nút đó tăng nhiệm kỳ và gửi yêu cầu bỏ phiếu."],
  ["18:22", "Minh", "ak-good", false, "Does split vote happen often when two nodes time out at the exact same millisecond?", "Tình trạng chia phiếu có hay xảy ra khi hai nút cùng hết thời gian chờ ở đúng một mili-giây không ạ?"],
  ["18:36", "Giảng viên", "ak-accent", true, "Great question — Raft solves this by choosing randomized election timeouts between 150 and 300ms…", "Câu hỏi rất hay — Raft xử lý bằng cách chọn ngẫu nhiên thời gian chờ bầu chọn trong khoảng 150 đến 300ms…"],
] as const;

const SUMMARY_BULLETS = [
  ["04:18", "Raft tách bài toán đồng thuận thành 3 phần độc lập: bầu nút trưởng, sao chép nhật ký và đảm bảo an toàn."],
  ["12:40", "Thời gian chờ bầu chọn ngẫu nhiên (150–300ms) giúp tránh lặp vòng chia phiếu khi hai nút cùng hết giờ."],
  ["24:50", "Khôi phục sau phân vùng mạng: nút trưởng cũ ở nhóm thiểu số tự lùi về follower khi thấy nhiệm kỳ cao hơn."],
  ["38:15", "Bài tập tuần này yêu cầu cài đặt hàm RequestVote và kiểm thử kịch bản rớt gói 20%."],
] as const;

const SUMMARY_TERMS = [
  ["Consensus", "Đồng thuận"],
  ["Heartbeat", "Tín hiệu sống"],
  ["Split vote", "Chia phiếu"],
  ["Quorum", "Đa số tối thiểu"],
] as const;

const NOTE_ITEMS = [
  ["Đặc tả App Kit Ghi chú", "Đã đồng bộ", "ak-good", "Chốt 4 khối mới (Cây thư mục, Trình soạn thảo, Bảng Canvas, Tìm kiếm ghi chú) cùng bố cục web 1280×720 cho Xưởng UI.", "#app-kit", "#uu-tien", "12 phút trước · 384 từ"],
  ["Bản đồ ý tưởng · Quý 4", "Canvas · 5 thẻ", "ak-accent", "Sơ đồ nối từ thu thập nhanh → phân loại theo thư mục → tổng hợp ý tưởng trên bảng kéo thả.", "#canvas", "#lo-trinh", "Hôm nay, 14:20"],
  ["Quy tắc màu & phông chữ tiếng Việt", "Nháp", "", "Giữ bộ chữ Inter, Plus Jakarta Sans và Newsreader đầy đủ dấu tiếng Việt; tránh nền kem quá bão hoà.", "#design-token", "", "Hôm qua · 215 từ"],
  ["Ghi chú cuộc họp 27/11", "Chờ đồng bộ", "ak-warn", "Rà lại phản hồi về trải nghiệm đọc nhanh và tách rõ trạng thái trống, đang tải, lỗi đồng bộ trên desktop.", "#hop-nhanh", "", "27/11, 16:04 · Lưu trên máy"],
  ["Tóm tắt tài liệu hệ phân tán", "Đã đồng bộ", "ak-good", "Tổng hợp 3 cơ chế đồng thuận Raft và ghi chú các câu hỏi cần ôn trước kỳ thi giữa kỳ.", "#hoc-tap", "", "25/11 · 512 từ"],
] as const;

const NOTE_SEARCH_RESULTS = [
  ["Đặc tả App Kit Ghi chú", "#app-kit", "ak-accent", "Dự án / Prompting · Cập nhật 12 phút trước", "…chốt 4 khối mới cùng ", " web 1280×720 có thanh bên trái để cây thư mục và trình soạn thảo có đủ không gian…"],
  ["Bản đồ ý tưởng · Quý 4", "#canvas", "", "Dự án / Prompting · Hôm nay, 14:20", "…sắp xếp ", " thẻ theo 2 nhóm: Luồng ghi chú cốt lõi bên trái và Đầu ra tài liệu ở cột phải…"],
  ["Quy tắc màu & phông chữ tiếng Việt", "#design-token", "", "Dự án / Prompting · Hôm qua", "…tránh ", " chèn quá nhiều thanh bên; mỗi màn chỉ giữ một sân khấu trọng tâm rõ ràng…"],
  ["Ghi chú cuộc họp 27/11", "#hop-nhanh", "ak-warn", "Dự án / Prompting · 27/11, 16:04", "…rà soát ", " màn lỗi đồng bộ ngoại tuyến và hiển thị rõ hàng đợi lưu cục bộ…"],
  ["Nhật ký tuần 48", "#nhat-ky", "", "Nhật ký tuần · 24/11", "…cập nhật ", " tổng quan dự án và liên kết ngược sang các ghi chú kỹ thuật…"],
] as const;

const KANBAN_COLS = [
  {
    name: "Cần làm",
    dot: "",
    cards: [
      ["CV-18", "Cao", "ak-bad", "Chốt 3 khối mới cho App Kit Công việc", "28/11", "", "H", ""],
      ["CV-19", "Trung bình", "ak-warn", "Bổ sung bộ lọc theo người phụ trách", "29/11", "", "L", "ak-av-g"],
      ["CV-21", "Thấp", "", "Viết ghi chú bàn giao mockup UI Lab", "30/11", "", "M", "ak-av-w"],
    ],
  },
  {
    name: "Đang làm",
    dot: "ak-dot-acc",
    cards: [
      ["CV-14", "Cao", "ak-bad", "Thiết kế khối Bảng Kanban 4 cột", "Hôm nay", "ak-accent", "H", ""],
      ["CV-15", "Cao", "ak-bad", "Dựng lưới Lịch tháng 11/2026 chuẩn T2–CN", "Hôm nay", "ak-accent", "L", "ak-av-g"],
      ["CV-16", "Trung bình", "ak-warn", "Thêm thanh tiến độ và vạch hôm nay cho Timeline", "28/11", "", "M", "ak-av-w"],
    ],
  },
  {
    name: "Chờ duyệt",
    dot: "ak-dot-warn",
    cards: [
      ["CV-11", "Cao", "ak-bad", "Kiểm tra độ tương phản trên gu tối Linear", "Quá hạn", "ak-bad", "T", "ak-av-w"],
      ["CV-12", "Trung bình", "ak-warn", "So khớp trạng thái trống, đang tải và lỗi", "27/11", "", "H", ""],
    ],
  },
  {
    name: "Hoàn thành",
    dot: "ak-dot-good",
    cards: [
      ["CV-08", "Đã xong", "ak-good", "Chốt nền tảng chính Web 1280×720", "25/11", "", "H", ""],
      ["CV-09", "Đã xong", "ak-good", "Rà soát font tiếng Việt đầy đủ dấu", "26/11", "", "L", "ak-av-g"],
      ["CV-10", "Đã xong", "ak-good", "Gắn luồng bấm giữa 6 màn hình", "26/11", "", "M", "ak-av-w"],
    ],
  },
] as const;

const MONTH_CAL_DAYS: ReadonlyArray<{ d: string; out?: boolean; today?: boolean; ev?: ReadonlyArray<readonly [string, string]> }> = [
  { d: "26/10", out: true }, { d: "27", out: true }, { d: "28", out: true }, { d: "29", out: true }, { d: "30", out: true }, { d: "31", out: true }, { d: "1/11", ev: [["Khởi động Sprint 10", "ak-ev-good"]] },
  { d: "2" }, { d: "3", ev: [["CV-05 · Khảo sát App Kit", "ak-ev-good"]] }, { d: "4" }, { d: "5", ev: [["CV-06 · Chốt kiến trúc khối", "ak-ev-good"]] }, { d: "6" }, { d: "7" }, { d: "8" },
  { d: "9", ev: [["Họp đầu tuần · 09:30", ""]] }, { d: "10" }, { d: "11", ev: [["CV-07 · Bộ màu sáng/tối", "ak-ev-good"]] }, { d: "12" }, { d: "13", ev: [["Duyệt nháp đợt 1", "ak-ev-warn"]] }, { d: "14" }, { d: "15" },
  { d: "16", ev: [["Mở Sprint 11", ""]] }, { d: "17" }, { d: "18", ev: [["CV-08 · Chọn Web 1280", "ak-ev-good"]] }, { d: "19" }, { d: "20", ev: [["CV-09 · Kiểm font tiếng Việt", "ak-ev-good"]] }, { d: "21" }, { d: "22" },
  { d: "23", ev: [["CV-10 · Nối 6 màn thử", "ak-ev-good"]] },
  { d: "24", ev: [["CV-11 · Duyệt gu Linear", "ak-ev-bad"]] },
  { d: "25", ev: [["CV-12 · So trạng thái lỗi", "ak-ev-warn"]] },
  { d: "26", ev: [["CV-13 · Chốt token màu", "ak-ev-good"]] },
  { d: "27", today: true, ev: [["CV-14 · Khối Kanban", ""], ["CV-15 · Khối Lịch tháng", "ak-ev-bad"]] },
  { d: "28", ev: [["CV-16 · Khối Timeline", ""], ["CV-18 · User duyệt mockup", "ak-ev-warn"]] },
  { d: "29", ev: [["◆ Phát hành App Kit v1", "ak-ev-good"]] },
];

const TIMELINE_ROWS = [
  ["1. Chốt cấu trúc 6 màn Web", "User · 02/11 – 12/11", "H", "", 2, 34, 100, "ak-tl-good", "Hoàn thành · 100%"],
  ["2. Khối Bảng Kanban 4 cột", "User · 10/11 – 27/11", "H", "", 28, 58, 80, "", "Đang làm · 80%"],
  ["3. Khối Lịch tháng 11/2026", "Lan Anh · 14/11 – 28/11", "L", "ak-av-g", 42, 49, 65, "", "Đang làm · 65%"],
  ["4. Kiểm thử sáng/tối & lỗi", "Minh Tú · 18/11 – 26/11", "M", "ak-av-w", 56, 29, 50, "ak-tl-bad", "Chờ duyệt · Trễ 1 ngày"],
  ["5. Ghi chú & đóng gói UI Lab", "Thu Hà · 22/11 – 29/11", "T", "ak-av-w", 70, 27, 40, "ak-tl-warn", "Đang rà · 40%"],
] as const;

/** Kind, price, name, description, length, place, host initials, host. */
const SERVICES = [
  ["Tư vấn 1-1", "Miễn phí", "Tư vấn thiết kế UI 1-1", "Rà soát luồng màn hình, hệ token màu và phản hồi trực tiếp trên Figma.", "45 phút", "Google Meet", "MT", "Minh Tú"],
  ["Khám tổng quát", "350.000đ", "Khám nội tổng quát", "Tư vấn kết quả xét nghiệm, đo huyết áp và theo dõi chỉ số định kỳ.", "30 phút", "Cơ sở Quận 1", "TH", "BS. Thu Hà"],
  ["Phòng họp", "200.000đ", "Phòng họp Studio B", "Phòng 8 chỗ có màn hình 4K, bảng trắng và micro hội nghị.", "60 phút", "Tầng 4 · Khu B", "LA", "Quản lý Lan Anh"],
  ["Tư vấn 1-1", "500.000đ", "Review kiến trúc hệ thống", "Gỡ nút thắt hiệu năng, tối ưu truy vấn và kế hoạch triển khai.", "60 phút", "Google Meet", "QH", "Minh An"],
  ["Khám tổng quát", "420.000đ", "Chăm sóc nha khoa định kỳ", "Kiểm tra tổng quát, lấy cao răng nhẹ nhàng và tư vấn chăm sóc.", "45 phút", "Cơ sở Quận 3", "BN", "BS. Bảo Ngọc"],
  ["Phòng họp", "650.000đ", "Studio chụp sản phẩm", "Không gian ánh sáng mềm kèm phông nền xám, trắng và đèn LED.", "90 phút", "Tầng 2 · Studio", "KT", "Hỗ trợ kỹ thuật"],
] as const;

/** "10:30" plus 45 → "11:15"; anything that is not a clock time comes back unchanged. */
function addMinutes(time: string, minutes: number): string {
  const [, h, m] = /^(\d{1,2}):(\d{2})$/.exec(time) ?? [];
  if (h === undefined) return time;
  const total = (Number(h) * 60 + Number(m) + minutes) % 1440;
  return [Math.floor(total / 60), total % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

const APPOINTMENT_ROWS = [
  ["T6", "27", "Th11", true, "Tư vấn thiết kế UI 1-1", "#DL-2711", "10:30 – 11:15", "Minh Tú", "Google Meet", "Đã xác nhận", "ak-good"],
  ["T7", "28", "Th11", false, "Khám nội tổng quát", "#DL-2804", "09:00 – 09:30", "BS. Thu Hà", "Cơ sở Quận 1", "Chờ xác nhận", "ak-warn"],
  ["T2", "30", "Th11", false, "Phòng họp Studio B", "#DL-3012", "14:00 – 15:00", "Quản lý Lan Anh", "Tầng 4 · Khu B", "Đã xác nhận", "ak-good"],
  ["T4", "25", "Th11", false, "Review kiến trúc hệ thống", "#DL-2509", "15:30 – 16:30", "Minh An", "Google Meet", "Đã huỷ", "ak-bad"],
  ["T5", "03", "Th12", false, "Chăm sóc nha khoa định kỳ", "#DL-0312", "16:00 – 16:45", "BS. Bảo Ngọc", "Cơ sở Quận 3", "Đã xác nhận", "ak-good"],
] as const;

const CRM_CUSTOMERS = [
  [true, "KH-1042", "Công ty CP Sao Mai", "Nguyễn Minh Khoa · khoa@example.com", "Enterprise", "Đàm phán", "ak-accent", "₫320.000.000", "Minh An", "H", "14 phút trước"],
  [true, "KH-1039", "Tập đoàn Vận tải Bắc Nam", "Trần Thuỷ Tiên · tien@example.com", "Enterprise", "Gửi báo giá", "ak-warn", "₫245.000.000", "Minh An", "H", "2 giờ trước"],
  [false, "KH-1036", "Công nghệ Hạ tầng An Phú", "Lê Hoàng Nam · nam@example.com", "Mid-market", "Đã chốt", "ak-good", "₫148.000.000", "Lan Anh", "L", "Hôm nay, 10:15"],
  [false, "KH-1031", "Chuỗi Bán lẻ Xanh Việt", "Phạm Bảo Ngọc · ngoc@example.com", "Enterprise", "Đàm phán", "ak-accent", "₫410.000.000", "Minh An", "H", "Hôm qua"],
  [false, "KH-1028", "Dược phẩm Minh Tâm", "Đặng Quốc Bảo · bao@example.com", "Mid-market", "Chờ ký", "ak-warn", "₫185.000.000", "Minh Tú", "T", "25/11/2026"],
  [false, "KH-1024", "Học viện Kỹ năng Số", "Vũ Hồng Nhung · nhung@example.com", "SMB", "Đã chốt", "ak-good", "₫72.000.000", "Thu Hà", "A", "24/11/2026"],
  [false, "KH-1019", "Nội thất Thủ công Á Đông", "Bùi Đức Mạnh · manh@example.com", "SMB", "Nguy cơ huỷ", "ak-bad", "₫64.000.000", "Minh Tú", "T", "21/11/2026"],
  [false, "KH-1015", "Kho vận Tân Cảng Miền Tây", "Ngô Thanh Tùng · tung@example.com", "Mid-market", "Đàm phán", "ak-accent", "₫210.000.000", "Minh An", "H", "19/11/2026"],
] as const;

const CRM_DEALS = [
  ["CH-208", "Gói Enterprise 120 tài khoản", "Công ty CP Sao Mai", "Đàm phán hợp đồng", "ak-accent", 80, "₫320.000.000", "30/11/2026", "Minh An", "H"],
  ["CH-205", "Triển khai CRM kho miền Bắc", "Tập đoàn Vận tải Bắc Nam", "Gửi báo giá", "ak-warn", 65, "₫245.000.000", "04/12/2026", "Minh An", "H"],
  ["CH-201", "Gia hạn & mở rộng 18 cửa hàng", "Chuỗi Bán lẻ Xanh Việt", "Đàm phán hợp đồng", "ak-accent", 75, "₫410.000.000", "06/12/2026", "Lan Anh", "L"],
  ["CH-198", "Hệ thống quản lý đại lý thuốc", "Dược phẩm Minh Tâm", "Chờ ký", "ak-good", 90, "₫185.000.000", "29/11/2026", "Minh Tú", "T"],
  ["CH-194", "Đồng bộ tổng đài CSKH", "Kho vận Tân Cảng Miền Tây", "Khảo sát kỹ thuật", "ak-warn", 45, "₫210.000.000", "12/12/2026", "Minh An", "H"],
  ["CH-189", "Gói đào tạo & báo cáo nội bộ", "Nội thất Thủ công Á Đông", "Quá hạn 3 ngày", "ak-bad", 35, "₫90.000.000", "24/11/2026", "Thu Hà", "A"],
] as const;

const CRM_QUOTES = [
  ["BG-2026-88", "Gói Enterprise · 120 tài khoản + tích hợp SSO", "Đang đàm phán", "ak-accent", "₫320.000.000", "27/11/2026"],
  ["BG-2026-41", "Đào tạo vận hành nội bộ (2 buổi)", "Đã duyệt", "ak-good", "₫24.000.000", "18/11/2026"],
  ["BG-2025-19", "Gói dùng thử Pilot 25 tài khoản (3 tháng)", "Hoàn tất", "", "₫36.000.000", "02/09/2026"],
] as const;

interface FilterPreset {
  /** Text already typed into the search box. */
  query: string;
  /** Label, value, highlighted. */
  selects: ReadonlyArray<readonly [string, string, boolean]>;
  last: string;
  clear: string;
  /** Says how many filters are on. */
  counted?: boolean;
}
const FILTER_DEFAULT: FilterPreset = {
  query: "",
  selects: [["Giai đoạn", "Đàm phán", true], ["Phụ trách", "Minh An", true], ["Phân khúc", "Tất cả", false]],
  last: "Thử lọc rỗng →",
  clear: "Xoá lọc",
};
const FILTER_PRESETS: Record<string, FilterPreset> = {
  "Cơ hội": {
    query: "",
    selects: [["Kỳ chốt", "Tháng 11–12", true], ["Xác suất", "≥ 40%", false], ["Phụ trách", "Cả nhóm (4)", false]],
    last: "Thử không có kết quả",
    clear: "Xoá lọc",
  },
  "Rỗng": {
    query: "Logistics miền Trung",
    selects: [["Phân khúc", "Enterprise", true], ["Phụ trách", "Thu Hà", true], ["Chốt", "Tuần này", true]],
    last: "",
    clear: "Xoá toàn bộ lọc",
    counted: true,
  },
};

const CRM_MONTHS = [
  ["T06", 64, 56, "₫185tr", false],
  ["T07", 70, 68, "₫220tr", false],
  ["T08", 76, 62, "₫204tr", false],
  ["T09", 82, 86, "₫298tr", false],
  ["T10", 90, 94, "₫342tr", false],
  ["T11", 98, 112, "₫486tr", true],
] as const;

const CRM_FUNNEL = [
  ["1. Khách tiếp cận mới", "420", "100%", 100],
  ["2. Đủ điều kiện tư vấn", "186", "44,3%", 68],
  ["3. Đã gửi báo giá chi tiết", "91", "21,7%", 46],
  ["4. Chốt ký hợp đồng", "31", "7,4% tổng · 34,1% báo giá", 26],
] as const;

/** Title, artist, album, badge, badge tone, length, playing. */
type Song = readonly [string, string, string, string, string, string, boolean];
const SONG_SETS: Record<string, { songs: readonly Song[]; total: (n: number) => string }> = {
  "Thịnh hành": {
    total: (n) => `${n} bài · 25 phút · Cập nhật hôm nay`,
    songs: [
      ["Đêm Sài Gòn (Live Acoustic Session)", "Trạm Âm Thanh", "Acoustic 2026", "Video 1080p", " ak-accent", "12:45", true],
      ["Mưa Trên Phố Cũ", "Minh Quân · Bảo Ngọc", "Nhịp Thở Thành Phố", "Lossless", " ak-good", "04:12", false],
      ["Cà Phê Sáng & Synthpop", "Lofi Hà Nội", "Tập Trung Sâu", "Đã tải", "", "03:48", false],
      ["Hành Trình Qua Miền Gió (Official MV)", "Sóng Trẻ Band", "Single 2026", "Video 4K", " ak-accent", "05:06", false],
      ["Đèn Vàng Ga Cuối", "Thu Hà", "Đĩa Than Đêm", "Lossless", " ak-good", "04:31", false],
    ],
  },
  "Tập trung": {
    total: (n) => `${n} bài · 25 phút · Cập nhật hôm nay`,
    songs: [
      ["Nhịp Gõ Bàn Phím 2AM", "Tần Số Xám", "Lập Trình Đêm Khuya", "Lossless", " ak-good", "03:54", true],
      ["Mưa Rơi Cửa Sổ Kính", "Lofi Hà Nội", "Tập Trung Sâu", "Đã tải", "", "04:20", false],
      ["Cầu Ánh Sao (Ambient Mix)", "Minh An Beats", "Đêm Không Ngủ", "Lossless", " ak-good", "05:11", false],
      ["Bản Thu Phòng Lab · Session 08", "Trạm Âm Thanh", "Live Video", "Video 1080p", " ak-accent", "08:30", false],
      ["Tín Hiệu Cuối Tuần", "Minh Tú", "Synth Analog", "Đã tải", "", "03:29", false],
    ],
  },
  "Hàng đợi": {
    total: (n) => `${n} mục tiếp theo · 13 phút`,
    songs: [
      ["Mưa Trên Phố Cũ", "Minh Quân · Bảo Ngọc", "Tiếp theo", "Lossless", " ak-good", "04:12", false],
      ["Cà Phê Sáng & Synthpop", "Lofi Hà Nội", "Tập Trung Sâu", "Đã tải", "", "03:48", false],
      ["Hành Trình Qua Miền Gió (MV)", "Sóng Trẻ Band", "Single 2026", "Video 4K", " ak-accent", "05:06", false],
    ],
  },
};

/** Number, date, title, summary, progress, remaining, length, downloaded. */
const EPISODES = [
  ["Tập 42", "Hôm nay", "Thiết kế giao diện ứng dụng âm thanh ít gây nhiễu", "Bàn về nhịp tương phản, điều khiển một chạm và trải nghiệm nghe kéo dài.", 68, "Còn 14 phút", "44 phút", true],
  ["Tập 41", "3 ngày trước", "Hậu trường thu âm live acoustic tại phòng nhỏ", "Cách đặt micro, xử lý dội âm và giữ cảm xúc mộc mạc khi phát trực tuyến.", 25, "Còn 29 phút", "38 phút", true],
  ["Tập 40", "Tuần trước", "Xây hệ thống phát video mượt khi mạng chập chờn", "Tối ưu bộ đệm, tự hạ độ phân giải và chuyển sang bản tải sẵn không ngắt nhịp.", 0, "Chưa nghe", "51 phút", false],
  ["Tập 39", "2 tuần trước", "Vì sao podcast ngắn 20 phút được nghe trọn vẹn hơn", "Số liệu giữ chân người nghe và cách chia chương rõ ràng theo chủ đề.", 100, "Đã nghe xong", "24 phút", false],
] as const;

const PLAYER_SPEEDS = ["1.0×", "1.25×", "1.5×", "2.0×"];
const PLAYER_WAVE = [14, 26, 36, 20, 40, 28, 16, 34, 42, 24, 18, 30, 22, 36, 16];

/** Icon, name, detail, kcal, when, badge, tone. */
const WORKOUTS = [
  ["run", "Chạy sáng Hồ Tây", "6,2 km · 34 phút · 152 bpm", "412 kcal", "Hôm nay, 06:15", "Nhịp đều", "ak-good"],
  ["dumbbell", "Tập tạ thân trên", "6 bài · 48 phút · 18 hiệp", "325 kcal", "Hôm qua, 18:10", "Cao", "ak-warn"],
  ["bike", "Đạp xe ven sông Hồng", "14,8 km · 42 phút · 141 bpm", "388 kcal", "T4, 25/11", "Sức bền", "ak-accent"],
  ["run", "Chạy biến tốc 400m × 6", "5,4 km · 29 phút · 164 bpm", "390 kcal", "T3, 24/11", "Cao", "ak-warn"],
  ["yoga", "Giãn cơ & phục hồi tối", "25 phút · 96 bpm", "115 kcal", "T2, 23/11", "Nhẹ nhàng", "ak-good"],
] as const;

const RING_COLORS = ["var(--a-accent)", "var(--a-good)", "var(--a-warn)"];
const RING_RADII = [47, 36.5, 26];

/** "2.450" is 2450 and "28,4" is 28.4. */
const viNumber = (text: string) => Number(text.trim().split(/\s+/)[0]?.replace(/\./g, "").replace(",", "."));

/** "Vận động:420/500 kcal; …" → label, done, goal and percent of up to three rings. */
export function parseRings(value: PropValue) {
  return String(value)
    .split(";")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, RING_RADII.length)
    .map((row) => {
      const [label = "", rest = ""] = row.split(":");
      const [current = "", goal = ""] = rest.split("/");
      const ratio = viNumber(current) / viNumber(goal);
      const percent = Number.isFinite(ratio) && ratio > 0 ? Math.min(100, Math.round(ratio * 100)) : 0;
      return { label: label.trim(), current: current.trim(), goal: goal.trim(), percent };
    });
}

/** City blocks and roads shared by every map mode. */
const MAP_BASE = (() => {
  const plain = "var(--a-surface)";
  const rects: ReadonlyArray<readonly [number, number, number, number, string]> = [
    [16, 18, 76, 52, plain], [112, 14, 96, 44, plain], [228, 16, 124, 56, "color-mix(in srgb, var(--a-good) 16%, var(--a-surface))"],
    [18, 88, 84, 62, plain], [122, 76, 86, 58, plain], [226, 92, 126, 62, plain],
    [20, 168, 110, 48, "color-mix(in srgb, var(--a-accent) 11%, var(--a-surface))"], [148, 152, 98, 62, plain], [262, 170, 94, 46, plain],
  ];
  const roads = "M0 78H370M0 160H370M104 0V230M216 0V230";
  const names: ReadonlyArray<readonly [number, number, string, string]> = [[242, 48, "good", "Công viên Thủ Lệ"], [114, 74, "mute", "Đường Kim Mã"], [24, 156, "mute", "Liễu Giai"]];
  return `<rect width="370" height="230" fill="var(--a-hover)"/>${rects.map(([x, y, w, h, fill]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" opacity="${fill === plain ? 0.65 : 1}"/>`).join("")}<path d="${roads}" stroke="var(--a-bg)" stroke-width="9" fill="none"/><path d="${roads}" stroke="var(--a-line)" fill="none"/><path d="M46 0L170 230" stroke="var(--a-bg)" stroke-width="5" opacity="0.85" fill="none"/>${names.map(([x, y, tone, name]) => `<text x="${x}" y="${y}" font-size="9" font-weight="600" fill="var(--a-${tone})">${name}</text>`).join("")}`;
})();

/** White tag centred on `x`; `text` must already be escaped. */
const mapTag = (x: number, y: number, width: number, text: string, fill = "var(--a-surface)", ink = "var(--a-ink)") =>
  `<rect x="${x - width / 2}" y="${y}" width="${width}" height="18" rx="9" fill="${fill}" stroke="var(--a-line)"/><text x="${x}" y="${y + 12}" text-anchor="middle" font-size="9" font-weight="700" fill="${ink}">${text}</text>`;
const mapDot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="var(--a-surface)" stroke-width="2"/>`;
const mapRoute = (d: string) =>
  `<path d="${d}" stroke="var(--a-accent)" stroke-width="8" stroke-linecap="round" opacity="0.18" fill="none"/><path d="${d}" stroke="var(--a-accent)" stroke-width="3.6" stroke-linecap="round" fill="none"/>`;

interface MapMode {
  id: "explore" | "route" | "track" | "loading";
  height: number;
  draw: (pins: string[]) => string;
}
const MAP_MODES: Record<string, MapMode> = {
  "Khám phá": {
    id: "explore",
    height: 222,
    draw: () =>
      `${MAP_BASE}<circle cx="176" cy="122" r="24" fill="var(--a-accent)" opacity="0.16"/>${mapDot(176, 122, 9, "var(--a-accent)")}${mapTag(88, 50, 58, "2 phút")}${mapTag(274, 74, 58, "3 phút")}${mapTag(234, 152, 68, "Quán gần")}`,
  },
  "Lộ trình": {
    id: "route",
    height: 172,
    draw: (pins) =>
      `${MAP_BASE}${mapRoute("M68 128C104 128 108 78 170 78L254 78C276 78 286 84 286 98")}${mapDot(68, 128, 6, "var(--a-accent)")}${mapTag(68, 139, 82, pins[0] ?? "")}${mapDot(286, 98, 7, "var(--a-warn)")}${mapTag(284, 110, 98, pins[1] ?? "")}`,
  },
  "Theo dõi": {
    id: "track",
    height: 214,
    draw: (pins) =>
      `${MAP_BASE}<path d="M58 160H104V78H194" stroke="var(--a-mute)" stroke-width="3" stroke-dasharray="5 5" opacity="0.55" fill="none"/>${mapRoute("M194 78L288 78C304 78 306 94 306 134")}${mapDot(58, 160, 5, "var(--a-mute)")}${mapTag(58, 170, 62, pins[0] ?? "", "var(--a-surface)", "var(--a-mute)")}<circle cx="194" cy="78" r="20" fill="var(--a-accent)" opacity="0.2"/>${mapDot(194, 78, 12, "var(--a-accent)")}<path d="M191 73L201 78L191 83L193.5 78Z" fill="var(--a-on)"/>${mapTag(194, 42, 92, `${pins[1] ?? ""} · 1,4 km`, "var(--a-ink)", "var(--a-bg)")}${mapDot(306, 134, 7, "var(--a-good)")}${mapTag(306, 146, 76, pins[2] ?? "")}`,
  },
  "Đang dò": {
    id: "loading",
    height: 158,
    draw: () =>
      `<g opacity="0.45">${MAP_BASE}</g><circle cx="185" cy="86" r="52" fill="none" stroke="var(--a-accent)" stroke-width="1.5" stroke-dasharray="5 5" opacity="0.45"/><circle cx="185" cy="86" r="30" fill="var(--a-accent)" opacity="0.12"/>${mapDot(185, 86, 8, "var(--a-warn)")}`,
  },
};

/** Icon and line under each vehicle, in order. */
const RIDE_TIERS = [
  ["bike", "Gọn nhanh giờ cao điểm"],
  ["car", "Máy lạnh · 4 chỗ ngồi"],
  ["box", "Nhận & giao nội thành 25 phút"],
] as const;

/** Badge, title, description of the three onboarding steps; step 1 takes the typed title and description. */
const ONBOARD_STEPS = [
  ["Bước 1 / 3 · Mục tiêu", "", ""],
  ["Bước 2 / 3 · Luật chơi", "Lật đúng cặp, nhân chuỗi điểm", "Mỗi lượt ghép liên tiếp nhân hệ số điểm ×2, ×4. Hết 3 mạng vẫn có thể dùng Gợi ý."],
  ["Bước 3 / 3 · Sẵn sàng", "Giữ chuỗi 7 ngày, nhận danh hiệu", "Mỗi ngày 1 thử thách mới lúc 07:00. Bạn có thể bật nhắc nhẹ hoặc tắt bất cứ lúc nào."],
] as const;
const ONBOARD_GOALS = ["1 ván khởi động mỗi sáng", "2 ván + giữ chuỗi thắng mỗi ngày", "Thử thách tốc độ và bảng xếp hạng tuần"];

interface OnboardSet {
  steps: ReadonlyArray<readonly [string, string, string]>;
  goals: readonly string[];
  tiles: ReadonlyArray<readonly [IconName, string]>;
  tags: readonly [string, string];
  /** Line above the link that `altTo` opens, and the link. */
  foot: readonly [string, string];
}
/** Content picked by the `mode` prop of the onboarding block; "" is the game. */
const ONBOARD_SETS: Record<string, OnboardSet> = {
  "": {
    steps: ONBOARD_STEPS,
    goals: ONBOARD_GOALS,
    tiles: [["bolt", " ak-ok"], ["target", ""], ["diamond", " ak-hit"], ["shield", ""], ["diamond", " ak-hit"], ["bolt", " ak-ok"]],
    tags: ["Chuỗi ×4", "Không cần đăng ký ngay"],
    foot: ["Đã có gói Pro?", "Khôi phục tài khoản"],
  },
  "Ứng dụng": {
    steps: [
      ["Bước 1 / 3 · Mục tiêu", "", ""],
      ["Bước 2 / 3 · Thông báo", "Chỉ nhắc khi bạn muốn", "Chọn giờ nhận nhắc và giờ yên lặng. Ban đêm app không làm phiền."],
      ["Bước 3 / 3 · Sẵn sàng", "Dữ liệu theo bạn sang máy khác", "Tạo tài khoản để đồng bộ. Muốn dùng thử trước thì bấm Bỏ qua."],
    ],
    goals: ["Một lần lúc 08:00 sáng", "Chỉ khi có việc sắp đến hạn", "Không nhắc, tự mở app khi cần"],
    tiles: [["check", " ak-ok"], ["chime", ""], ["calendar", " ak-hit"], ["user", ""], ["shield", " ak-hit"], ["star", " ak-ok"]],
    tags: ["Miễn phí", "Không cần thẻ"],
    foot: ["Đã có tài khoản?", "Đăng nhập"],
  },
};

/** Icon and state of the sixteen tiles: matched, open, hinted or hidden. */
const BOARD_TILES = [
  ["bolt", "ok"], ["shield", ""], ["hex", "ok"], ["diamond", "open"],
  ["target", ""], ["bolt", "ok"], ["star", "ok"], ["triangle", ""],
  ["triangle", "ok"], ["diamond", "open"], ["hex", "ok"], ["target", ""],
  ["star", "ok"], ["shield", "hint"], ["triangle", "ok"], ["bolt", ""],
] as const;

/** Id, name, price, line under the price, badge, renewal text. */
const PLANS = [
  ["year", "Gói Năm", "499.000đ", "~41.500đ / tháng", "Tiết kiệm 42%", "499.000đ/năm"],
  ["month", "Gói Tháng", "72.000đ", "Gia hạn hằng tháng", "Linh hoạt", "72.000đ/tháng"],
] as const;

/** `data-pick="group:value"` switches the `data-group` of the surrounding block in Xem thử; no screen change. */
const pick = (group: string, value: string | number) => ` data-pick="${group}:${value}"`;

const defs = {
  head: {
    group: "Bố cục",
    name: "Tiêu đề trang",
    props: { title: "Tổng quan", badge: "", button: "+ Tạo mới", to: "", sub: "", tone: "", alt: "", altTo: "", variant: "", back: "", backTo: "" },
    render: (p) => {
      const lead = p.back ? button(p, p.back, " ak-ghost ak-sm", "backTo") : `<h1 class="ak-disp">${escapeHtml(p.title)}</h1>`;
      const badge = p.badge ? `<span class="ak-badge${toneClass(p.tone)}">${escapeHtml(p.badge)}</span>` : "";
      const alt = p.alt ? button(p, p.alt, " ak-ghost", "altTo") : "";
      const main = p.button ? button(p, p.button, p.variant === "ghost" ? " ak-ghost" : "") : "";
      const title = p.sub ? `<div class="ak-head-copy"><div class="ak-head-line">${lead}${badge}</div><span class="ak-head-sub">${escapeHtml(p.sub)}</span></div>` : `${lead}${badge}`;
      return `<div class="ak-head">${title}${alt || main ? `<div class="ak-head-acts">${alt}${main}</div>` : ""}</div>`;
    },
  },

  hero: {
    group: "Bố cục",
    name: "Hero",
    props: { title: "Quản lý dự án, không còn rối.", sub: "Một bảng cho cả đội: việc, tiến độ và số liệu.", cta: "Bắt đầu miễn phí", to: "" },
    render: (p) =>
      `<div class="ak-hero"><div><span class="ak-badge">Mới · 2.0</span><h1 class="ak-disp">${escapeHtml(p.title)}</h1><p class="ak-mute ak-lead">${escapeHtml(p.sub)}</p><div class="ak-row">${button(p, p.cta)}<button type="button" class="ak-btn ak-ghost">Xem demo</button></div></div><div class="ak-ph"></div></div>`,
  },
  tabs: {
    group: "Bố cục",
    name: "Tab",
    props: { items: "Tất cả, Đang chạy, Đã xong", to: "", note: "", altTo: "" },
    render: (p) => {
      const items = splitList(p.items);
      const tabs = items.map((x, i) => `<span class="${i ? "" : "ak-on"}"${i && i === items.length - 1 ? go(p) : ""}>${escapeHtml(x)}</span>`).join("");
      const note = p.note ? `<button type="button" class="ak-tab-note"${go(p, "altTo")}>${escapeHtml(p.note)}</button>` : "";
      return `<div class="ak-tabs">${tabs}${note}</div>`;
    },
  },

  search: {
    group: "Bố cục",
    name: "Tìm kiếm",
    props: { ph: "Tìm…", button: "Lọc", to: "", alt: "", altTo: "" },
    render: (p) =>
      `<div class="ak-search"><input class="ak-in" aria-label="Tìm kiếm" placeholder="${escapeHtml(p.ph)}">${p.button ? button(p, p.button, " ak-ghost") : ""}${p.alt ? button(p, p.alt, " ak-ghost", "altTo") : ""}</div>`,
  },

  banner: {
    group: "Bố cục",
    name: "Thông báo",
    props: { text: "Bạn còn 3 ngày dùng thử.", button: "Nâng cấp", to: "", icon: "", sub: "" },
    render: (p) => {
      const mark = icon(p.icon) || "<b>●</b>";
      if (p.sub) {
        return `<div class="ak-card ak-banner ak-banner-two">${mark}<div class="ak-banner-copy"><b>${escapeHtml(p.text)}</b><span>${escapeHtml(p.sub)}</span></div>${p.button ? button(p, p.button, " ak-sm ak-end") : ""}</div>`;
      }
      return `<div class="ak-card ak-banner">${mark}${escapeHtml(p.text)}${p.button ? button(p, p.button, p.icon ? " ak-ghost ak-sm ak-end" : " ak-end") : ""}</div>`;
    },
  },

  foot: {
    group: "Bố cục",
    name: "Chân trang",
    props: {},
    render: () => `<div class="ak-foot"><b>Orbit</b><span>Sản phẩm</span><span>Bảng giá</span><span>Liên hệ</span><span class="ak-end">© 2026</span></div>`,
  },

  /* Landing & Điều hướng — patterns from HyperUI (MIT); navbar types follow Navbar Gallery. */
  announce: {
    group: "Landing & Điều hướng",
    name: "Thanh thông báo",
    props: { text: "Ra mắt Orbit 2.0 — báo cáo theo thời gian thực", link: "Xem ngay", to: "" },
    render: (p) =>
      `<div class="ak-announce"><span>${escapeHtml(p.text)}</span>${p.link ? `<a class="ak-announce-link"${go(p)}>${escapeHtml(p.link)}</a>` : ""}<button type="button" class="ak-announce-x" aria-label="Đóng">✕</button></div>`,
  },
  navMega: {
    group: "Landing & Điều hướng",
    name: "Navbar mega menu",
    props: { brand: "Orbit", items: "Sản phẩm, Giải pháp, Bảng giá, Tài liệu", mega: "Sản phẩm", button: "Dùng thử", to: "" },
    render: (p) => {
      const items = splitList(p.items);
      const mega = String(p.mega);
      const links = items
        .map((x) => (x === mega ? `<span class="ak-nav-item ak-on" tabindex="0" data-pick="mega:open">${escapeHtml(x)} ▾</span>` : `<span class="ak-nav-item">${escapeHtml(x)}</span>`))
        .join("");
      const cols = [
        [["Bảng việc", "Kanban cho cả đội"], ["Báo cáo", "Số liệu theo giờ"], ["Tự động hoá", "Quy tắc không cần code"]],
        [["Tích hợp", "Slack, GitHub, Drive"], ["API", "REST và webhook"], ["Bảo mật", "SSO, nhật ký truy cập"]],
      ]
        .map((col) => `<div>${col.map(([t, d]) => `<div class="ak-mega-item"><b>${t}</b><span>${d}</span></div>`).join("")}</div>`)
        .join("");
      const panel = items.includes(mega) ? `<div class="ak-mega">${cols}<div class="ak-mega-feat"><b>Mới: ${escapeHtml(p.brand)} AI</b><span>Tóm tắt tiến độ mỗi sáng.</span><em>Tìm hiểu →</em></div></div>` : "";
      return `<div class="ak-navbar" data-picks="mega"><b class="ak-nav-brand">${escapeHtml(p.brand)}</b>${links}${p.button ? button(p, p.button, " ak-sm ak-end") : ""}${panel}</div>`;
    },
  },
  navMobile: {
    group: "Landing & Điều hướng",
    name: "Navbar điện thoại",
    props: { brand: "Orbit", items: "Sản phẩm, Giải pháp, Bảng giá, Tài liệu", button: "Dùng thử", to: "" },
    render: (p) =>
      `<div class="ak-navsheet"><div class="ak-navsheet-bar"><b>${escapeHtml(p.brand)}</b><span aria-label="Đóng menu">✕</span></div><ul>${splitList(p.items)
        .map((x, i) => `<li class="${i ? "" : "ak-on"}">${escapeHtml(x)}</li>`)
        .join("")}</ul>${p.button ? button(p, p.button, " ak-wide") : ""}</div>`,
  },
  logos: {
    group: "Landing & Điều hướng",
    name: "Dải logo khách hàng",
    props: { title: "Được 2.000 đội tin dùng", logos: "Northwind, Lumen, Kite, Atlas, Vela" },
    render: (p) =>
      `<div class="ak-logos"><span class="ak-mute ak-small">${escapeHtml(p.title)}</span><div>${splitList(p.logos)
        .map((x) => `<b>${escapeHtml(x)}</b>`)
        .join("")}</div></div>`,
  },
  faq: {
    group: "Landing & Điều hướng",
    name: "Câu hỏi thường gặp",
    props: { title: "Câu hỏi thường gặp", items: "Có bản miễn phí không?, Đổi gói giữa chừng được không?, Dữ liệu lưu ở đâu?" },
    render: (p) => {
      const answers = ["Có, tối đa 5 thành viên và 3 dự án.", "Được, phần chênh lệch tính theo ngày.", "Máy chủ tại Singapore, mã hoá khi lưu."];
      const rows = splitList(p.items)
        .map((q, i) => `<details${i ? "" : " open"}><summary>${escapeHtml(q)}</summary><p class="ak-mute">${answers[i % answers.length]}</p></details>`)
        .join("");
      return `<div class="ak-faq"><h2>${escapeHtml(p.title)}</h2>${rows}</div>`;
    },
  },
  ctaBand: {
    group: "Landing & Điều hướng",
    name: "Kêu gọi cuối trang",
    props: { title: "Sẵn sàng thử Orbit?", sub: "14 ngày miễn phí, không cần thẻ.", button: "Bắt đầu", to: "" },
    render: (p) =>
      `<div class="ak-ctaband"><div><b>${escapeHtml(p.title)}</b><span>${escapeHtml(p.sub)}</span></div>${p.button ? button(p, p.button, " ak-end") : ""}</div>`,
  },

  kpis: {
    group: "Dữ liệu",
    name: "Chỉ số",
    props: { count: 4, mode: "", to: "" },
    render: (p) => {
      const set = KPI_SETS[String(p.mode)];
      const rows: ReadonlyArray<readonly string[]> = (set ?? KPIS.map(([label, value, delta]) => [label, value, delta, "", " ak-good"])).slice(0, Number(p.count));
      const corner = set && !KPI_STACKED.has(String(p.mode)) ? " ak-kpi-corner" : "";
      return `<div class="ak-kpis${corner}" style="grid-template-columns:repeat(${rows.length},1fr)">${rows
        .map(([label, value, delta, note, tone]) => `<div class="ak-card"${go(p)}><span class="ak-mute">${label}</span><b>${value}</b><span class="ak-badge${tone}">${delta}</span>${note ? mute(note) : ""}</div>`)
        .join("")}</div>`;
    },
  },

  chart: {
    group: "Dữ liệu",
    name: "Biểu đồ",
    props: { mode: "", title: "", sub: "" },
    render: (p) => {
      if (p.mode !== "Vận động") {
        return `<div class="ak-card ak-chart">${[40, 62, 48, 80, 70, 95, 88, 110, 96, 130, 118, 150].map((h) => `<i style="height:${h}px"></i>`).join("")}</div>`;
      }
      const bars = [32, 54, 40, 72, 60, 86, 28, 48, 78, 92, 84, 70]
        .map((h, i) => `<span class="${i === 9 || i === 11 ? "ak-peak" : ""}"><i style="height:${h}%"></i><em>${i + 16}</em></span>`)
        .join("");
      return `<div class="ak-card ak-days-card"><div class="ak-days-head"><b>${escapeHtml(p.title)}</b><span class="ak-mute ak-small">${escapeHtml(p.sub)}</span></div><div class="ak-days">${bars}</div></div>`;
    },
  },
  table: {
    group: "Dữ liệu",
    name: "Bảng",
    props: { rows: 5, to: "" },
    render: (p) =>
      `<div class="ak-card ak-clip"><table class="ak-table"><tr><th>Tên</th><th>Chủ</th><th>Trạng thái</th><th>Cập nhật</th></tr>${TABLE_ROWS.slice(0, Number(p.rows))
        .map(
          ([name, owner, status, tone, when]) =>
            `<tr${go(p)}><td><b>${name}</b></td><td class="ak-mute">${owner}</td><td><span class="ak-badge${tone === "g" ? " ak-good" : tone === "w" ? " ak-warn" : ""}">${status}</span></td><td class="ak-mute">${when}</td></tr>`,
        )
        .join("")}</table></div>`,
  },
  list: {
    group: "Dữ liệu",
    name: "Danh sách",
    props: { rows: 4, to: "", mode: "", altTo: "", title: "", button: "", proTo: "" },
    render: (p) => {
      const rich = RICH_LISTS[String(p.mode)];
      if (rich) {
        const head = p.title || p.button ? `<div class="ak-rl-head"><b>${escapeHtml(p.title)}</b>${p.button ? `<button type="button"${go(p, "altTo")}>${escapeHtml(p.button)}</button>` : ""}</div>` : "";
        const body = rich
          .slice(0, Number(p.rows))
          .map(
            (r) =>
              `<div class="ak-rl-row"${go(p, r.pro && p.proTo ? "proTo" : "to")}><span class="ak-rl-icon${r.tone === " ak-warn" ? " ak-warn" : ""}">${icon(r.icon)}</span><div class="ak-rl-body"><div class="ak-rl-title"><span>${r.title}</span><span class="ak-badge${r.tone}">${r.badge}</span></div><div class="ak-rl-sub">${r.sub}</div></div><div class="ak-rl-right${r.meta ? "" : " ak-rl-link"}"><b>${r.right}</b>${r.meta ? `<span>${r.meta}</span>` : ""}</div></div>`,
          )
          .join("");
        return `<div class="ak-card ak-rl">${head}${body}</div>`;
      }
      const set = LIST_SETS[String(p.mode)];
      const rows = set
        ? set.slice(0, Number(p.rows)).map(
            ([mark, title, detail, badge], i) =>
              `<div class="ak-li"${go(p, i && p.altTo ? "altTo" : "to")}><span class="ak-li-icon">${icon(mark)}</span><div><b>${title}</b>${mute(detail)}</div><span class="ak-badge ak-warn ak-end">${badge}</span></div>`,
          )
        : PEOPLE.slice(0, Number(p.rows)).map(
            (name, i) =>
              `<div class="ak-li"${go(p)}><span class="ak-av" style="opacity:${(0.4 + i * 0.15).toFixed(2)}"></span><div><b>${name}</b>${mute(`Đã gửi một tin nhắn · ${i + 2} phút`)}</div><span class="ak-badge ak-end">${i + 1}</span></div>`,
          );
      return `<div class="ak-card ak-list">${rows.join("")}</div>`;
    },
  },

  cards: {
    group: "Dữ liệu",
    name: "Lưới sản phẩm",
    props: { cols: 3, to: "" },
    render: (p) =>
      `<div class="ak-cards" style="grid-template-columns:repeat(${Number(p.cols)},1fr)">${PRODUCTS.slice(0, Number(p.cols) * 2)
        .map(
          (name, i) =>
            `<div class="ak-card ak-prod"${go(p)}><div class="ak-ph" style="filter:hue-rotate(${i * 35}deg)"></div><b>${name}</b><span class="ak-mute">${(i + 3) * 149}.000đ</span></div>`,
        )
        .join("")}</div>`,
  },
  post: {
    group: "Dữ liệu",
    name: "Bài đăng",
    props: {},
    render: () =>
      `<div class="ak-card ak-post"><div class="ak-who"><span class="ak-av"></span><div><b>Lan Anh</b>${mute("2 giờ trước")}</div></div><div>Sáng nay chạy 10km quanh hồ Tây.</div><div class="ak-ph"></div><div class="ak-mute">♥ 128 · 24 bình luận</div></div>`,
  },
  balance: {
    group: "Dữ liệu",
    name: "Số dư",
    props: {},
    render: () => `<div class="ak-balance"><span class="ak-soft">Số dư khả dụng</span><b>24.580.000đ</b><div class="ak-acts"><span>Chuyển</span><span>Nạp</span><span>Quét QR</span></div></div>`,
  },
  week: {
    group: "Dữ liệu",
    name: "Tuần",
    props: { mode: "" },
    render: (p) => {
      const fresh = p.mode === "Chưa tập";
      const dots = fresh || p.mode === "Chấm";
      return `<div class="ak-week${dots ? " ak-week-dots" : ""}">${["T2", "T3", "T4", "T5", "T6", "T7", "CN"]
        .map((d, i) => `<span class="${fresh ? (i === 4 ? "ak-today" : "") : i < 5 ? "ak-on" : ""}">${d}${dots ? "<i></i>" : ""}</span>`)
        .join("")}</div>`;
    },
  },
  habits: {
    group: "Dữ liệu",
    name: "Thói quen",
    props: { to: "" },
    render: (p) =>
      [
        ["Đọc sách", "20 phút", "ak-on"],
        ["Uống nước", "6/8 cốc", ""],
        ["Chạy bộ", "3 km", "ak-on"],
      ]
        .map(([title, meta, done]) => `<div class="ak-card ak-habit"${go(p)}><div class="ak-ring"></div><div><b>${title}</b>${mute(meta)}</div><div class="ak-check ${done}"></div></div>`)
        .join(""),
  },

  article: {
    group: "Nội dung",
    name: "Bài viết",
    props: { title: "Cách viết prompt cho agent" },
    render: (p) =>
      `<div class="ak-article"><span class="ak-badge">Hướng dẫn · 6 phút đọc</span><h1 class="ak-disp">${escapeHtml(p.title)}</h1><p class="ak-mute">Một prompt tốt cho agent gồm 4 lớp: mục tiêu, đặc tả giao diện, phạm vi và cách kiểm chứng.</p><div class="ak-ph"></div><p>Bắt đầu từ kết quả bạn muốn thấy, rồi mô tả ràng buộc. Agent làm tốt nhất khi biết khi nào thì "xong".</p></div>`,
  },
  feats: {
    group: "Nội dung",
    name: "Tính năng",
    props: {},
    render: () =>
      `<div class="ak-feats">${[
        ["Đồng bộ tức thì", "Mọi thay đổi hiện ngay."],
        ["Báo cáo tự động", "Số liệu tuần gửi email."],
        ["Bảo mật", "SSO, phân quyền."],
      ]
        .map(([title, body]) => `<div class="ak-card"><div class="ak-icon"></div><b>${title}</b><p class="ak-mute">${body}</p></div>`)
        .join("")}</div>`,
  },
  price: {
    group: "Nội dung",
    name: "Bảng giá",
    props: {},
    render: () =>
      `<div class="ak-price">${[
        ["Cá nhân", "0đ", ""],
        ["Nhóm", "199k", "ak-hot"],
        ["Doanh nghiệp", "Liên hệ", ""],
      ]
        .map(([plan, price, hot]) => `<div class="ak-card ${hot}"><span class="ak-mute">${plan}</span><b>${price}</b><button type="button" class="ak-btn ak-wide${hot ? "" : " ak-ghost"}">Chọn gói</button></div>`)
        .join("")}</div>`,
  },
  quote: {
    group: "Nội dung",
    name: "Cảm nhận",
    props: {},
    render: () => `<div class="ak-card ak-quote ak-disp">“Đội tôi bỏ 3 công cụ để dùng mỗi Orbit.”<div class="ak-mute">— Minh, CTO tại Nova</div></div>`,
  },
  pd: {
    group: "Nội dung",
    name: "Chi tiết sản phẩm",
    props: { to: "" },
    render: (p) =>
      `<div class="ak-pd"><div class="ak-ph"></div><div class="ak-pdinfo"><span class="ak-badge">Bán chạy</span><h1 class="ak-disp">Áo khoác gió</h1><b>447.000đ</b><p class="ak-mute">Nhẹ, chống nước, gấp gọn trong túi.</p><div class="ak-sizes">${["S", "M", "L", "XL"]
        .map((s, i) => `<span class="ak-badge${i === 1 ? " ak-on" : ""}">${s}</span>`)
        .join("")}</div>${button(p, "Thêm vào giỏ")}</div></div>`,
  },
  cart: {
    group: "Nội dung",
    name: "Giỏ hàng",
    props: { to: "" },
    render: (p) =>
      `<div class="ak-card ak-cart"><div class="ak-line"><span>Áo khoác gió × 1</span><b>447.000đ</b></div><div class="ak-line"><span>Giày chạy × 1</span><b>745.000đ</b></div><div class="ak-line ak-mute"><span>Vận chuyển</span><span>Miễn phí</span></div><div class="ak-line ak-total"><b>Tổng</b><b>1.192.000đ</b></div>${button(p, "Thanh toán")}</div>`,
  },

  login: {
    group: "Form",
    name: "Đăng nhập",
    props: { title: "Chào mừng trở lại", to: "", alt: "", altTo: "", forgotTo: "" },
    render: (p) => {
      // Links to the forgot-password and sign-up screens show only when they lead somewhere.
      const links = [p.forgotTo ? button(p, "Quên mật khẩu?", " ak-ghost ak-sm", "forgotTo") : "", p.alt ? button(p, p.alt, " ak-ghost ak-sm", "altTo") : ""].join("");
      return `<div class="ak-login"><div class="ak-card"><h1 class="ak-disp">${escapeHtml(p.title)}</h1><span class="ak-mute">Đăng nhập để tiếp tục</span><input class="ak-in" aria-label="Email" placeholder="Email"><input class="ak-in" aria-label="Mật khẩu" placeholder="Mật khẩu" type="password" autocomplete="off">${button(p, "Đăng nhập")}<button type="button" class="ak-btn ak-ghost">Tiếp tục với Google</button>${links ? `<div class="ak-row">${links}</div>` : ""}</div></div>`;
    },
  },
  form: {
    group: "Form",
    name: "Form",
    props: { fields: "Tên, Mô tả, Hạn chót", button: "Lưu", to: "", mode: "", alt: "", altTo: "" },
    render: (p) => {
      const preset = FORM_PRESETS[String(p.mode)];
      const fields = splitList(p.fields)
        .map((f, i) => {
          const value = preset?.values[i];
          const hint = preset?.hints?.[i];
          const control = !value
            ? `<input class="ak-in"${hint ? ` placeholder="${hint}"` : ""}>`
            : value.length > 80
              ? `<textarea class="ak-in" rows="2" readonly>${escapeHtml(value)}</textarea>`
              : `<input class="ak-in" value="${escapeHtml(value)}" readonly>`;
          return `<label class="ak-mute ak-small${preset?.wide.includes(i) ? " ak-wide" : ""}">${escapeHtml(f)}${control}</label>`;
        })
        .join("");
      const actions = `${button(p, p.button)}${p.alt ? button(p, p.alt, " ak-ghost", "altTo") : ""}`;
      if (!preset) return `<div class="ak-card ak-form">${fields}${actions}</div>`;
      const footer = p.button || p.alt ? `<div class="ak-form-acts ak-wide">${p.button ? button(p, p.button) : ""}${p.alt ? button(p, p.alt, " ak-ghost", "altTo") : ""}</div>` : "";
      if (!preset.side) return `<div class="ak-card ak-form ak-form-2">${fields}${footer}</div>`;
      const { title, badge, tone, rows } = preset.side;
      const side = rows
        .map(([mark, head, detail]) => {
          const box = mark === "check" || mark === "todo" ? `<span class="ak-ed-box${mark === "check" ? " ak-done" : ""}">${mark === "check" ? AK_ICONS.check : ""}</span>` : `<span class="ak-li-icon">${mark}</span>`;
          return `<div class="ak-fs-row">${box}<div><b>${head}</b>${mute(detail)}</div></div>`;
        })
        .join("");
      return `<div class="ak-form-split"><div class="ak-card ak-form ak-form-2">${fields}${footer}</div><div class="ak-card ak-fs"><div class="ak-fs-head"><b>${title}</b><span class="ak-badge${tone}">${badge}</span></div>${side}</div></div>`;
    },
  },

  settings: {
    group: "Form",
    name: "Cài đặt",
    props: { mode: "" },
    render: (p) =>
      `<div class="ak-card ak-settings">${(
        SETTING_SETS[String(p.mode)] ?? [
          ["Thông báo", true],
          ["Chế độ tối", false],
          ["Xác thực 2 lớp", true],
        ]
      )
        .map(([label, on]) => `<div class="ak-setrow"><span>${label}</span><span class="ak-toggle ${on ? "" : "ak-off"}"></span></div>`)
        .join("")}</div>`,
  },
  profile: {
    group: "Form",
    name: "Hồ sơ",
    props: { title: "", sub: "", badge: "" },
    render: (p) => {
      const initials = splitWords(p.title).slice(-2).map((w) => w[0]).join("").toUpperCase();
      const avatar = initials ? `<span class="ak-av ak-av-text">${escapeHtml(initials)}</span>` : `<span class="ak-av"></span>`;
      const end = p.badge ? `<span class="ak-badge ak-end">${escapeHtml(p.badge)}</span>` : `<button type="button" class="ak-btn ak-ghost ak-end">Sửa</button>`;
      return `<div class="ak-card ak-profile">${avatar}<div><b>${escapeHtml(p.title || "User")}</b><div class="ak-mute">${escapeHtml(p.sub || "Thành viên từ 11/2026")}</div></div>${end}</div>`;
    },
  },

  empty: {
    group: "Trạng thái",
    name: "Trống",
    props: { text: "Chưa có gì ở đây", sub: "Bắt đầu bằng mục đầu tiên.", button: "+ Tạo mới", to: "", icon: "", alt: "", altTo: "", mode: "" },
    render: (p) => {
      const main = p.button ? button(p, p.button) : "";
      const actions = p.alt ? `<div class="ak-empty-acts">${main}${button(p, p.alt, " ak-ghost", "altTo")}</div>` : main;
      const tiles = (EMPTY_TILES[String(p.mode)] ?? []).map(([title, detail]) => `<div class="ak-empty-tile"${go(p)}><b>${title}</b>${mute(detail)}</div>`).join("");
      const rich = icon(p.icon);
      return `<div class="ak-card ak-empty${rich ? " ak-empty-rich" : ""}"><i>${rich}</i><b>${escapeHtml(p.text)}</b><span class="ak-mute">${escapeHtml(p.sub)}</span>${actions}${tiles ? `<div class="ak-empty-tiles">${tiles}</div>` : ""}</div>`;
    },
  },

  error: {
    group: "Trạng thái",
    name: "Lỗi",
    props: { title: "Không tải được dữ liệu", sub: "Mạng chập chờn hoặc máy chủ lỗi.", button: "Thử lại", to: "", icon: "", alt: "", altTo: "" },
    render: (p) => {
      const main = p.button ? button(p, p.button, p.alt ? "" : " ak-end") : "";
      const actions = p.alt ? `<div class="ak-err-acts">${button(p, p.alt, " ak-ghost", "altTo")}${main}</div>` : main;
      return `<div class="ak-error${p.alt ? " ak-error-two" : ""}">${icon(p.icon)}<div class="ak-err-copy"><b>${escapeHtml(p.title)}</b><span>${escapeHtml(p.sub)}</span></div>${actions}</div>`;
    },
  },

  skeleton: {
    group: "Trạng thái",
    name: "Đang tải",
    props: { label: "", mode: "", status: "", count: 4, sub: "", button: "", to: "" },
    render: (p) => {
      const head = p.label
        ? `<div class="ak-skel-head"><span>${escapeHtml(p.label)}</span>${p.status ? `<span class="ak-badge${p.mode ? " ak-accent" : ""}">${escapeHtml(p.status)}</span>` : `<span class="ak-badge ak-warn">Đang tải</span>`}</div>`
        : "";
      const shape = SKELETON_SHAPES[String(p.mode)];
      if (shape) return `<div class="ak-sk-shape">${shape(head, p)}</div>`;
      const lines = head ? [92, 78, 64, 85].slice(0, Number(p.count)).map((w) => `<i style="width:${w}%"></i>`).join("") : "<i></i>".repeat(5);
      return `<div class="ak-card ak-skeleton">${head}${lines}</div>`;
    },
  },


  /* ---------- Chat AI (5 khối) ---------- */
  chatBubbles: {
    group: "Chat AI",
    name: "Bong bóng chat",
    props: { rows: 2, text: "", to: "" },
    render: (p) => {
      const count = Number(p.rows);
      const userText = String(p.text || "Đọc giúp mình 2 tệp đính kèm bên dưới, rút ra 3 điểm tăng trưởng nổi bật của Q4 và so với mục tiêu đầu quý.");
      const userHtml = `<div class="ak-msg ak-user"><div class="ak-bubble">${escapeHtml(userText)}</div></div>`;
      const aiHtml = `<div class="ak-msg ak-ai"><div class="ak-msg-av">AI</div><div class="ak-bubble">Mình đã đọc xong <b>Bao-cao-Q4.pdf</b> (18 trang) và bảng số liệu tháng 11:<ul class="ak-bullet-list"><li><b>Doanh thu thuần:</b> 482 triệu đồng (+14,2% so với Q3, vượt 6% mục tiêu).</li><li><b>Tỉ lệ giữ chân tuần 4:</b> đạt 71%, tăng rõ ở nhóm người dùng mới.</li></ul><div class="ak-bubble-meta"><span>13:24 · 2 nguồn trích dẫn</span><div class="ak-bubble-acts"><button type="button">Sao chép</button><button type="button"${go(p)}>Hỏi bằng giọng nói</button></div></div></div></div>`;
      const followHtml = `<div class="ak-msg ak-user"><div class="ak-bubble">Tóm tắt thêm rủi ro chính cho tháng 12 giúp mình nhé.</div></div>`;
      if (count <= 1 && p.text) {
        return `<div class="ak-bubbles">${userHtml}</div>`;
      }
      return `<div class="ak-bubbles">${[userHtml, aiHtml, followHtml].slice(0, Math.min(count, 3)).join("")}</div>`;
    },
  },
  chatStream: {
    group: "Chat AI",
    name: "Trả lời stream",
    props: { status: "Đang trả lời · 42 từ/giây", button: "Dừng tạo", to: "" },
    render: (p) =>
      `<div class="ak-stream-box"><div class="ak-msg-av">AI</div><div class="ak-stream-card"><div class="ak-stream-top"><span class="ak-pulse-dot"></span><b>${escapeHtml(p.status)}</b>${p.button ? button(p, p.button, " ak-ghost ak-sm ak-end") : ""}</div><div>Về rủi ro cần theo dõi trong tháng 12: chi phí máy chủ tăng 19% vào khung giờ cao điểm buổi tối. Đề xuất ưu tiên bộ nhớ đệm cho các truy vấn lặp lại<span class="ak-cursor"></span></div><div class="ak-stream-tail" aria-hidden="true"><i style="width:86%"></i><i style="width:54%"></i></div><div class="ak-stream-foot"><span>Đang sinh phần khuyến nghị hành động</span><span class="ak-end ak-mono">2,8s</span></div></div></div>`,
  },
  chatAttach: {
    group: "Chat AI",
    name: "Đính kèm file",
    props: { count: 2, button: "+ Đính kèm", to: "" },
    render: (p) => {
      const count = Number(p.count);
      if (count === 1) {
        return `<div class="ak-card ak-attach"><div class="ak-attach-head"><span class="ak-mute ak-small">Chưa có tệp đính kèm · Hỗ trợ PDF, PNG, CSV, M4A (tối đa 25 MB)</span>${p.button ? button(p, p.button, " ak-ghost ak-sm") : ""}</div></div>`;
      }
      const files = CHAT_ATTACH_FILES.slice(0, count);
      const chips = files
        .map(
          ([ext, name, meta, ok, pct]) =>
            `<div class="ak-file-chip${pct < 100 ? " ak-uploading" : ""}"><div class="ak-file-ext">${ext}</div><div class="ak-file-info"><div class="ak-file-name">${name}</div><div class="ak-file-meta"><span>${meta}</span>${ok ? ` · <span class="ak-good-text">${ok}</span>` : ""}</div>${pct < 100 ? `<div class="ak-prog-track"><div class="ak-prog-fill" style="width:${pct}%"></div></div>` : ""}</div></div>`,
        )
        .join("");
      const head =
        count >= 3
          ? `<div class="ak-attach-head"><div><b>Tệp đính kèm (${count})</b> <span class="ak-mute ak-small">2 tệp sẵn sàng · 1 tệp đang tải lên</span></div>${p.button ? button(p, p.button, " ak-ghost ak-sm") : ""}</div>`
          : "";
      const drop =
        count >= 3
          ? `<div class="ak-dropzone"><b>Kéo thả thêm tệp vào đây</b> <span class="ak-mute">hoặc dán ảnh chụp màn hình (Ctrl+V)</span></div>`
          : "";
      return `<div class="ak-card ak-attach">${head}<div class="ak-attach-list">${chips}${count < 3 && p.button ? button(p, p.button, " ak-ghost ak-sm ak-end") : ""}</div>${drop}</div>`;
    },
  },
  chatVoice: {
    group: "Chat AI",
    name: "Nút giọng nói",
    props: { status: "Sẵn sàng", ph: "Nhập câu hỏi hoặc bấm micro để nói…", button: "Gửi", to: "" },
    render: (p) => {
      const recording = String(p.status).toLowerCase().includes("ghi");
      if (recording) {
        const bars = [8, 16, 11, 22, 14, 24, 18, 10, 20, 15, 22, 12, 19, 9, 17, 13, 21, 10];
        return `<div class="ak-voice-live"><div class="ak-voice-top"><span class="ak-mic-btn ak-rec">${escapeHtml(p.status)}</span><div class="ak-cv-wave" aria-hidden="true">${bars.map((h) => `<i style="height:${h}px"></i>`).join("")}</div><span class="ak-badge ak-end">Tiếng Việt · Tự nhận diện</span></div><div class="ak-voice-transcript">“Tóm tắt 3 quyết định chính trong tài liệu đính kèm rồi lập bảng việc cần làm trong tuần này…”<span class="ak-cursor"></span></div><div class="ak-voice-foot"><span class="ak-mute ak-small">Bấm gửi ngay để chạy cùng tệp đã sẵn sàng</span><button type="button" class="ak-btn ak-ghost ak-sm ak-end">Huỷ ghi</button>${button(p, p.button || "Dừng & Gửi ngay", " ak-sm")}</div></div>`;
      }
      return `<div class="ak-card ak-composer"><div class="ak-composer-row"><input class="ak-in" aria-label="Nhập câu hỏi" placeholder="${escapeHtml(p.ph)}"><button type="button" class="ak-mic-btn">Giọng nói</button>${button(p, p.button || "Gửi")}</div></div>`;
    },
  },
  chatThreads: {
    group: "Chat AI",
    name: "Danh sách hội thoại",
    props: { rows: 5, to: "" },
    render: (p) => {
      const items = CHAT_THREADS.slice(0, Number(p.rows));
      let lastGroup = "";
      const body = items
        .map(([group, title, preview, tag, tagCls, meta, time]) => {
          const header = group !== lastGroup ? `<div class="ak-thread-group">${group}</div>` : "";
          lastGroup = group;
          return `${header}<div class="ak-thread-row"${go(p)}><div class="ak-thread-body"><div class="ak-thread-title"><b>${title}</b><span class="ak-badge ${tagCls}">${tag}</span></div><div class="ak-thread-preview">${preview}</div></div><div class="ak-thread-right"><span class="ak-mute ak-small">${time}</span><span class="ak-mute ak-small">${meta}</span></div></div>`;
        })
        .join("");
      return `<div class="ak-card ak-threads">${body}</div>`;
    },
  },

  /* ---------- Học tập (5 khối) ---------- */
  timer: {
    group: "Học tập",
    name: "Đồng hồ giờ",
    props: { mode: "Pomodoro 25p", title: "Giải tích 1", button: "Bắt đầu", to: "" },
    render: (p) => {
      const isCountdown = String(p.mode).toLowerCase().includes("ngược");
      if (isCountdown) {
        return `<div class="ak-card ak-timer ak-timer-compact"><div class="ak-timer-clock"><span class="ak-timer-digits">42:18</span><span class="ak-badge ak-warn">${escapeHtml(p.mode)}</span></div><div class="ak-timer-meta"><div class="ak-timer-row"><b>${escapeHtml(p.title)}</b><span class="ak-mono ak-mute ak-small">70% thời gian còn lại</span></div><div class="ak-prog-track"><div class="ak-prog-fill ak-warn" style="width:70%"></div></div></div>${p.button ? button(p, p.button, " ak-ghost ak-sm") : ""}</div>`;
      }
      return `<div class="ak-card ak-timer"><div class="ak-timer-clock"><span class="ak-timer-digits">20:42</span><span class="ak-badge ak-on">Phiên 2 / 4</span></div><div class="ak-timer-meta"><div class="ak-timer-row"><b>Đang tập trung · ${escapeHtml(p.title)}</b><span class="ak-mono ak-mute ak-small">${escapeHtml(p.mode)}</span></div><div class="ak-prog-track"><div class="ak-prog-fill" style="width:24%"></div></div><div class="ak-timer-modes"><span class="ak-on">Tập trung 25p</span><span>Nghỉ ngắn 5p</span><span>Nghỉ dài 15p</span></div></div><div class="ak-timer-acts">${p.button ? button(p, p.button) : ""}<button type="button" class="ak-btn ak-ghost">Đặt lại</button></div></div>`;
    },
  },
  subjects: {
    group: "Học tập",
    name: "Tiến độ môn",
    props: { count: 4, to: "" },
    render: (p) =>
      `<div class="ak-subjects">${STUDY_SUBJECTS.slice(0, Number(p.count))
        .map(
          ([name, pct, tone, stats, due]) =>
            `<div class="ak-card ak-subj"${go(p)}><div class="ak-subj-top"><div><div class="ak-subj-name">${name}</div><div class="ak-mute ak-small">${stats}</div></div><span class="ak-subj-pct">${pct}%</span></div><div class="ak-prog-track"><div class="ak-prog-fill ${tone}" style="width:${pct}%"></div></div><div class="ak-subj-foot"><span class="ak-badge ${tone}">${due}</span><span class="ak-small ak-mute">Bấm để ôn →</span></div></div>`,
        )
        .join("")}</div>`,
  },
  flashcard: {
    group: "Học tập",
    name: "Flashcard",
    props: { title: "Cấu trúc dữ liệu", sub: "Thẻ 4 / 12 · Cây nhị phân", to: "" },
    render: (p) =>
      `<div class="ak-fc-wrap"><div class="ak-fc-bar"><span>${escapeHtml(p.title)} · <b>${escapeHtml(p.sub)}</b></span><div class="ak-prog-track ak-flex1"><div class="ak-prog-fill" style="width:33%"></div></div><span class="ak-mono">33%</span></div><div class="ak-card ak-fc-card"><div class="ak-fc-top"><span class="ak-badge">Cây nhị phân · BST</span><span class="ak-badge ak-good">Mặt sau · Đáp án</span></div><div class="ak-fc-body"><div class="ak-fc-q ak-disp">Độ phức tạp tìm kiếm trung bình của Binary Search Tree cân bằng là bao nhiêu?</div><div class="ak-fc-ans-box"><div class="ak-fc-ans">O(log n)</div><div class="ak-mute">Mỗi bước so sánh loại bỏ một nửa số nút còn lại; thực tế dùng AVL hoặc Red-Black Tree để tránh suy biến O(n).</div></div></div><div class="ak-fc-foot"><span>Phím tắt: Space để lật · 1–4 để đánh giá</span><button type="button" class="ak-btn ak-ghost ak-sm">Xem mặt trước</button></div></div><div class="ak-fc-rate"><button type="button" class="ak-rate-btn ak-r-bad"${go(p)}>Quên<small>1 phút</small></button><button type="button" class="ak-rate-btn ak-r-warn"${go(p)}>Khó<small>10 phút</small></button><button type="button" class="ak-rate-btn ak-r-accent"${go(p)}>Nhớ<small>1 ngày</small></button><button type="button" class="ak-rate-btn ak-r-good"${go(p)}>Dễ<small>4 ngày</small></button></div></div>`,
  },
  quiz: {
    group: "Học tập",
    name: "Quiz",
    props: { title: "Giải tích 1", sub: "Câu 3 / 10 · Đạo hàm hợp", button: "Câu tiếp theo →", to: "" },
    render: (p) =>
      `<div class="ak-card ak-quiz"><div class="ak-quiz-top"><span class="ak-badge ak-on">${escapeHtml(p.sub)}</span><span class="ak-badge">${escapeHtml(p.title)}</span><span class="ak-badge ak-good ak-end">Đúng 3 / 3</span></div><div class="ak-prog-track"><div class="ak-prog-fill" style="width:30%"></div></div><div class="ak-quiz-q ak-disp">Tính đạo hàm của hàm số f(x) = sin(x²) + 3x theo biến x:</div><div class="ak-choices"><div class="ak-choice"><span class="ak-opt-k">A</span><span>f'(x) = 2x · cos(x²)</span></div><div class="ak-choice ak-is-right"><span class="ak-opt-k">B</span><span>f'(x) = 2x · cos(x²) + 3</span><span class="ak-badge ak-good ak-end">Đáp án đúng</span></div><div class="ak-choice"><span class="ak-opt-k">C</span><span>f'(x) = cos(x²) + 3x</span></div><div class="ak-choice"><span class="ak-opt-k">D</span><span>f'(x) = -2x · sin(x²) + 3</span></div></div><div class="ak-explain"><b>Giải thích nhanh</b>Quy tắc đạo hàm hợp: (sin(x²))' = 2x · cos(x²), cộng thêm đạo hàm của 3x là 3.</div><div class="ak-quiz-foot"><span class="ak-small ak-mute">Chọn A–D để kiểm tra ngay</span>${p.button ? button(p, p.button, " ak-sm") : ""}</div></div>`,
  },
  exam: {
    group: "Học tập",
    name: "Đề thi thử",
    props: { title: "Giữa kỳ Cấu trúc dữ liệu", sub: "Câu 14 / 20 · Ngăn xếp & Hàng đợi", button: "Nộp bài & xem điểm", to: "" },
    render: (p) => {
      const qnums = Array.from({ length: 20 }, (_, i) => {
        const n = i + 1;
        const cls = n === 14 ? " ak-q-cur" : n === 15 || n === 16 ? " ak-q-flag" : n <= 14 ? " ak-q-done" : "";
        return `<span class="ak-qnum${cls}">${n}</span>`;
      }).join("");
      return `<div class="ak-exam"><div class="ak-card ak-exam-main"><div class="ak-quiz-top"><span class="ak-badge ak-on">${escapeHtml(p.sub)}</span><span class="ak-badge">${escapeHtml(p.title)}</span><span class="ak-badge ak-warn ak-end">Xem lại (2)</span></div><div class="ak-quiz-q ak-disp">Cho ngăn xếp S rỗng. Thực hiện: push(4), push(7), pop(), push(9), push(2), pop(). Đỉnh ngăn xếp là gì?</div><div class="ak-exam-code">S = [] → push(4) → push(7) → pop() → push(9) → push(2) → pop()</div><div class="ak-choices"><div class="ak-choice"><span class="ak-opt-k">A</span><span>4</span></div><div class="ak-choice"><span class="ak-opt-k">B</span><span>7</span></div><div class="ak-choice ak-is-picked"><span class="ak-opt-k">C</span><span>9</span></div><div class="ak-choice"><span class="ak-opt-k">D</span><span>2</span></div></div></div><div class="ak-card ak-exam-side"><div class="ak-timer-row"><b>Bản đồ câu hỏi</b><span class="ak-mono ak-mute ak-small">14/20</span></div><div class="ak-qmap">${qnums}</div><div class="ak-legend"><span><i class="ak-lg-cur"></i>Đang xem</span><span><i class="ak-lg-done"></i>Đã làm (14)</span><span><i class="ak-lg-flag"></i>Xem lại (2)</span><span><i class="ak-lg-todo"></i>Chưa làm (4)</span></div>${p.button ? button(p, p.button, " ak-wide") : ""}</div></div>`;
    },
  },

  /* ---------- Điều phối agent (6 khối) ---------- */
  sessions: {
    group: "Điều phối",
    name: "Thẻ phiên",
    props: { cols: 3, to: "" },
    render: (p) => {
      const cols = Math.min(Number(p.cols), 3);
      return `<div class="ak-sessions" style="grid-template-columns:repeat(${cols},1fr)">${AGENT_SESSIONS.slice(0, cols)
        .map(
          ([abbr, avCls, name, meta, status, tone, branch, step, foot, link]) =>
            `<div class="ak-card ak-sess"${go(p)}><div class="ak-sess-top"><div class="ak-agent-id"><span class="ak-agent-av ${avCls}">${abbr}</span><div><div class="ak-sess-title">${name}</div><div class="ak-mute ak-small">${meta}</div></div></div><span class="ak-badge ${tone}">${status}</span></div><div class="ak-sess-branch">${branch}</div><div class="ak-sess-step">${step}</div><div class="ak-sess-foot"><span>${foot}</span><span class="ak-sess-link">${link}</span></div></div>`,
        )
        .join("")}</div>`;
    },
  },
  approval: {
    group: "Điều phối",
    name: "Hộp duyệt lệnh",
    props: { title: "claude-1 · feat/queue-dashboard", risk: "Cần xác nhận", text: "npx vitest run src/core/queue.test.ts && npx tsc --noEmit", button: "Cho phép chạy", to: "" },
    render: (p) => {
      const high = String(p.risk).toLowerCase().includes("cao");
      return `<div class="ak-card ak-approval${high ? " ak-is-high" : ""}"><div class="ak-app-top"><span class="ak-badge ${high ? "ak-bad" : "ak-warn"}">${escapeHtml(p.risk)}</span><span class="ak-app-who">${escapeHtml(p.title)}</span><span class="ak-app-when">vừa xong</span></div><div class="ak-app-cmd"><span class="ak-prompt-sig">$</span><span>${escapeHtml(p.text)}</span></div><div class="ak-app-acts">${p.button ? button(p, p.button, high ? " ak-danger ak-sm" : " ak-sm") : ""}<button type="button" class="ak-btn ak-ghost ak-sm">Từ chối</button><span class="ak-sess-link ak-end"${go(p)}>Hàng đợi duyệt (2) →</span></div></div>`;
    },
  },
  terminal: {
    group: "Điều phối",
    name: "Terminal",
    props: { title: "tmux · claude-1 · ~/workspace/orbit-app", status: "Đang phát trực tiếp", rows: 5 },
    render: (p) =>
      `<div class="ak-card ak-term"><div class="ak-term-bar"><div class="ak-term-dots"><i></i><i></i><i></i></div><span class="ak-term-title">${escapeHtml(p.title)}</span><span class="ak-badge ak-good">${escapeHtml(p.status)}</span></div><div class="ak-term-body">${TERM_LINES.slice(0, Number(p.rows))
        .map(([cls, line], i, arr) => `<div class="ak-term-line"><span class="${cls}">${line}</span>${i === arr.length - 1 ? `<span class="ak-cursor"></span>` : ""}</div>`)
        .join("")}</div><div class="ak-term-input"><span>❯</span>Nhập lệnh hoặc gửi chỉ dẫn nhanh cho agent…</div></div>`,
  },
  agentLog: {
    group: "Điều phối",
    name: "Nhật ký",
    props: { title: "Nhật ký sự kiện", rows: 5, to: "" },
    render: (p) =>
      `<div class="ak-card ak-log"><div class="ak-log-head"><b>${escapeHtml(p.title)}</b><div class="ak-log-filters"><span class="ak-chip ak-on">Tất cả</span><span class="ak-chip">Lỗi</span><span class="ak-chip">Cảnh báo</span><span class="ak-chip">Lệnh</span></div></div>${AGENT_LOGS.slice(0, Number(p.rows))
        .map(
          ([time, level, tone, src, msg]) =>
            `<div class="ak-log-row"${go(p)}><span class="ak-log-time">${time}</span><span class="ak-badge ${tone}">${level}</span><span class="ak-log-src">${src}</span><span class="ak-log-msg">${msg}</span></div>`,
        )
        .join("")}</div>`,
  },
  diff: {
    group: "Điều phối",
    name: "So sánh mã",
    props: { title: "src/core/blocks.ts", status: "+42 −5 · 3 tệp", to: "" },
    render: (p) =>
      `<div class="ak-card ak-diff"${go(p)}><div class="ak-diff-head"><span class="ak-diff-file">${escapeHtml(p.title)}</span><span class="ak-diff-file ak-muted-file">src/core/queue.ts</span><span class="ak-diff-file ak-muted-file">panel.css</span><span class="ak-diff-stat">${escapeHtml(p.status)}</span></div><div class="ak-diff-body"><div class="ak-diff-hunk">@@ -7,3 +7,5 @@ export const PANEL_GROUPS</div><div class="ak-dline ak-is-del"><span class="ak-ln">7</span><span class="ak-sg">−</span><span>export const PANEL_GROUPS = ["Bố cục", "Dữ liệu", "Trạng thái"];</span></div><div class="ak-dline ak-is-add"><span class="ak-ln">7</span><span class="ak-sg">+</span><span>export const PANEL_GROUPS = ["Điều phối", "Bố cục", "Dữ liệu", "Trạng thái"];</span></div><div class="ak-dline ak-is-add"><span class="ak-ln">8</span><span class="ak-sg">+</span><span>terminal: { group: "Điều phối", name: "Terminal", rows: 5 },</span></div></div></div>`,
  },
  quota: {
    group: "Điều phối",
    name: "Thanh hạn mức",
    props: { count: 3, to: "" },
    render: (p) => {
      const count = Number(p.count);
      const cols = count === 4 ? 2 : count;
      return `<div class="ak-quota-grid" style="grid-template-columns:repeat(${cols},1fr)">${QUOTA_ITEMS.slice(0, count)
        .map(
          ([label, pct, tone, left, right, cap]) =>
            `<div class="ak-card ak-qcard"${go(p)}><div class="ak-qtop"><b>${label}</b><span class="ak-qpct ${tone}">${pct}%</span></div><div class="ak-qtrack"><div class="ak-qfill ${tone}" style="width:${pct}%"></div>${cap ? `<span class="ak-qcap" title="Trần 80%"></span>` : ""}</div><div class="ak-qmeta"><span>${left}</span><span>${right}</span></div></div>`,
        )
        .join("")}</div>`;
    },
  },

  /* ---------- Ghi âm và phụ đề (4 khối) ---------- */
  waveform: {
    group: "Ghi âm",
    name: "Sóng âm",
    props: { mode: "Đang thu trực tiếp", title: "Micro USB + Âm hệ thống · 48 kHz", status: "00:18:42" },
    render: (p) => {
      const modeLower = String(p.mode).toLowerCase();
      const isPlay = modeLower.includes("phát");
      const isErr = modeLower.includes("ngắt") || modeLower.includes("lỗi");
      const heights = isPlay ? WAVE_PLAY : WAVE_LIVE;
      const playIdx = Math.round(heights.length * 0.36);
      const bars = heights
        .map((h, i) => {
          if (isErr) return `<i class="ak-flat"></i>`;
          const cls = isPlay ? (i <= playIdx ? "ak-on" : "") : i >= 34 && i <= 44 ? "ak-hot" : i < 45 ? "ak-on" : "";
          return `<i class="${cls}" style="height:${h}px"></i>`;
        })
        .join("");
      const badgeTone = isPlay ? "ak-accent" : "ak-bad";
      const footLeft = isPlay
        ? `<span class="ak-play-mini"><span class="ak-play-dot">▶</span>Tua nhanh -10s / +10s</span>`
        : `<span>${isErr ? "Mất luồng đầu vào" : "Tự tách câu · Độ trễ dịch 0,4 giây"}</span>`;
      const footRight = isPlay ? "00:00 · 12:40 (Raft) · 48:15" : isErr ? "Tự nối lại sau 5 giây…" : "Mốc đã gắn: 06:15 · 14:22";
      return `<div class="ak-card ak-wave"><div class="ak-wave-top"><span class="ak-badge ${badgeTone}">${escapeHtml(p.mode)}</span><span class="ak-mute">${escapeHtml(p.title)}</span><span class="ak-wave-time">${escapeHtml(p.status)}</span></div><div class="ak-wave-bars">${bars}${isPlay ? `<span class="ak-playhead" style="left:36%"></span>` : ""}</div><div class="ak-wave-foot">${footLeft}<span>${footRight}</span></div></div>`;
    },
  },
  bilingual: {
    group: "Ghi âm",
    name: "Bản ghi song ngữ",
    props: { title: "EN → VI", rows: 4, to: "" },
    render: (p) =>
      `<div class="ak-card ak-bi"><div class="ak-bi-head"><b>Bản ghi song ngữ</b><span class="ak-badge ak-accent">${escapeHtml(p.title)}</span><span class="ak-badge">Song song 2 cột</span><span class="ak-mute ak-small ak-end">142 đoạn · tự cuộn</span></div><div class="ak-bi-cols"><span>Mốc · Người nói</span><span>Bản gốc (Tiếng Anh)</span><span>Phụ đề tiếng Việt</span></div>${BILINGUAL_ROWS.slice(0, Number(p.rows))
        .map(
          ([ts, spk, tone, live, en, vi]) =>
            `<div class="ak-bi-row${live ? " ak-is-live" : ""}"${go(p)}><div class="ak-bi-meta"><span class="ak-bi-ts">${ts}</span><span class="ak-badge ${tone}">${spk}</span></div><div class="ak-bi-src">${en}</div><div class="ak-bi-vi"><span class="${live ? "ak-sub-live" : ""}">${vi}</span>${live ? `<span class="ak-cursor"></span>` : ""}</div></div>`,
        )
        .join("")}</div>`,
  },
  summary: {
    group: "Ghi âm",
    name: "Khung tóm tắt",
    props: { title: "Tóm tắt nhanh", count: 3, button: "Xem đầy đủ & xuất", to: "" },
    render: (p) => {
      const count = Number(p.count);
      const bullets = SUMMARY_BULLETS.slice(0, count)
        .map(([ts, text]) => `<li><span class="ak-sum-dot"></span><span class="ak-ts-chip">${ts}</span><span>${text}</span></li>`)
        .join("");
      const terms = SUMMARY_TERMS.slice(0, Math.min(count, 4))
        .map(([en, vi]) => `<span class="ak-term-chip"><b>${en}</b> <span>· ${vi}</span></span>`)
        .join("");
      const todos =
        count >= 4
          ? `<div class="ak-sum-todos"><div class="ak-todo"><span class="ak-todo-box ak-done"></span><div><b>Đọc mục 5.1–5.4 bài báo gốc Raft</b><div class="ak-mute ak-small">Đã xem lại mốc 12:40</div></div></div><div class="ak-todo"><span class="ak-todo-box"></span><div><b>Nộp bài lab RequestVote trên GitHub</b><div class="ak-mute ak-small">Hạn: Thứ Sáu 23:59</div></div></div></div>`
          : "";
      return `<div class="ak-card ak-sum"><div class="ak-sum-head"><b>${escapeHtml(p.title)}</b><span class="ak-badge ak-accent">${count} ý chính · AI</span><div class="ak-sum-acts"><button type="button" class="ak-btn ak-ghost ak-sm">Tạo lại</button>${p.button ? button(p, p.button, " ak-sm") : ""}</div></div><ul class="ak-sum-list">${bullets}</ul><div class="ak-sum-tags">${terms}</div>${todos}</div>`;
    },
  },
  recbar: {
    group: "Ghi âm",
    name: "Nút ghi",
    props: { status: "Đang ghi", title: "Micro + Hệ thống", text: "EN → VI", button: "Dừng & lưu", to: "" },
    render: (p) => {
      const ready = String(p.status).toLowerCase().includes("sẵn sàng");
      return `<div class="ak-card ak-recbar"><div class="ak-rec-group"><span class="ak-rec-pill"><b>Nguồn:</b> ${escapeHtml(p.title)}</span><span class="ak-rec-pill"><b>Dịch:</b> ${escapeHtml(p.text)}</span></div><div class="ak-rec-group"><button type="button" class="ak-btn ak-ghost ak-sm">${ready ? "Nhập tệp" : "Tạm dừng"}</button><button type="button" class="ak-rec-primary${ready ? " ak-ready" : ""}"${go(p)}><span class="ak-rec-dot"></span><span>${escapeHtml(p.button || "Dừng & lưu")}</span></button><button type="button" class="ak-btn ak-ghost ak-sm">${ready ? "Kiểm tra micro" : "Đánh dấu mốc"}</button></div></div>`;
    },
  },

  /* ---------- Ghi chú (4 khối) ---------- */
  noteTree: {
    group: "Ghi chú",
    name: "Cây thư mục",
    props: { title: "Dự án / Prompting", items: "Học tập · Trường, Dự án, Ý tưởng mới, Nhật ký tuần, Lưu trữ", rows: 4, to: "", altTo: "" },
    render: (p) => {
      const folders = splitList(p.items);
      const count = Number(p.rows);
      const treeRows = folders
        .map((folder, idx) => {
          if (idx === 1) {
            return `<div class="ak-trow ak-on">▾ ${AK_ICONS.folder}<span>${escapeHtml(folder)}</span><span class="ak-tcnt">8</span></div><div class="ak-trow ak-indent-1 ak-on">▾ ${AK_ICONS.folder}<span>Prompting</span><span class="ak-tcnt">${count}</span></div><div class="ak-trow ak-indent-2 ak-on"${go(p)}>${AK_ICONS.note}<span>Đặc tả App Kit Ghi chú</span></div><div class="ak-trow ak-indent-2"${go(p)}>${AK_ICONS.canvas}<span>Bản đồ ý tưởng · Quý 4</span></div><div class="ak-trow ak-indent-2"${go(p)}>${AK_ICONS.note}<span>Quy tắc màu &amp; phông chữ</span></div><div class="ak-trow ak-indent-1">▸ ${AK_ICONS.folder}<span>Notes · Notebook</span><span class="ak-tcnt">2</span></div><div class="ak-trow ak-indent-1">▸ ${AK_ICONS.folder}<span>Desk · Workspace</span><span class="ak-tcnt">2</span></div><div class="ak-tree-sep"></div>`;
          }
          const badge = idx === 0 ? "12" : idx === 2 ? "0" : idx === 3 ? "5" : "3";
          return `<div class="ak-trow">▸ ${AK_ICONS.folder}<span>${escapeHtml(folder)}</span><span class="ak-tcnt">${badge}</span></div>`;
        })
        .join("");
      const notesHtml = NOTE_ITEMS.slice(0, count)
        .map(
          ([title, badge, tone, excerpt, tag1, tag2, meta]) =>
            `<div class="ak-note-row"${go(p)}><div class="ak-note-row-top"><b>${title}</b><span class="ak-badge ${tone}">${badge}</span></div><div class="ak-note-excerpt">${excerpt}</div><div class="ak-note-meta"><span class="ak-badge ak-accent">${tag1}</span>${tag2 ? `<span class="ak-badge">${tag2}</span>` : ""}<span class="ak-end">${meta}</span></div></div>`,
        )
        .join("");
      return `<div class="ak-card ak-tree-wrap"><div class="ak-tree-pane"><div class="ak-tree-top"><span>Thư mục</span>${button(p, "+ Thư mục", " ak-ghost ak-sm", "altTo")}</div><div class="ak-tree-list">${treeRows}</div></div><div class="ak-tree-notes"><div class="ak-tree-notes-head"><div class="ak-crumb"><b>${escapeHtml(p.title)}</b><span>· ${count} mục</span></div><span class="ak-mute ak-small">Sắp xếp: Vừa sửa</span></div>${notesHtml}</div></div>`;
    },
  },
  noteEditor: {
    group: "Ghi chú",
    name: "Trình soạn thảo",
    props: { title: "Đặc tả App Kit Ghi chú", items: "#app-kit, #uu-tien, #ban-nhap", status: "Đã đồng bộ đám mây", to: "", altTo: "" },
    render: (p) => {
      const tags = splitList(p.items)
        .map((t, i) => `<span class="ak-badge${i === 0 ? " ak-accent" : ""}">${escapeHtml(t)}</span>`)
        .join("");
      return `<div class="ak-card ak-editor"><div class="ak-ed-bar"><span class="ak-ed-tool ak-on">H1</span><span class="ak-ed-tool">H2</span><span class="ak-ed-div"></span><span class="ak-ed-tool"><b>B</b></span><span class="ak-ed-tool"><i>I</i></span><span class="ak-ed-tool">Danh sách</span><span class="ak-ed-tool">Việc cần làm</span><span class="ak-ed-tool">&lt;/&gt; Mã</span><span class="ak-ed-div"></span><button type="button" class="ak-ed-tool"${go(p)}>[[ Liên kết ]]</button><span class="ak-ed-status"><i></i>${escapeHtml(p.status)}</span></div><div class="ak-ed-body"><div class="ak-ed-tags">${tags}<span class="ak-mute ak-small">Cập nhật bởi User · 27/11/2026</span></div><h1 class="ak-disp ak-ed-title">${escapeHtml(p.title)}</h1><p class="ak-ed-p">Bộ mẫu <b>Ghi chú</b> giúp người dùng tổ chức kiến thức liền mạch từ lúc ghi nháp nhanh, sắp xếp theo phân cấp thư mục cho đến kéo thả ý tưởng trực quan trên <button type="button" class="ak-ed-link"${go(p)}>[[ Bản đồ ý tưởng · Quý 4 ]]</button>. Toàn bộ giao diện dùng chung hệ màu và bo góc của App Kit để đổi gu trong một lần bấm.</p><div class="ak-ed-callout"><b>Ghi chú thiết kế:</b> Chọn nền tảng Web 1280×720 làm mặc định để cây thư mục, trang viết và bảng Canvas có đủ không gian thở; giữ trạng thái trống, đang tải và lỗi đồng bộ rõ ràng.</div><div class="ak-ed-checks"><div class="ak-ed-check ak-done"><span class="ak-ed-box ak-done">${AK_ICONS.check}</span><span>Thiết kế khối Cây thư mục phân cấp kèm danh sách bài</span></div><div class="ak-ed-check ak-done"><span class="ak-ed-box ak-done">${AK_ICONS.check}</span><span>Hoàn thiện Trình soạn thảo hỗ trợ checklist và liên kết ngược</span></div><div class="ak-ed-check"><span class="ak-ed-box"></span><span>Bổ sung Bảng Canvas có khung nhóm và mũi tên nối thẻ</span></div><div class="ak-ed-check"><span class="ak-ed-box"></span><span>Kiểm tra trạng thái ngoại tuyến và khôi phục đồng bộ</span></div></div><div class="ak-ed-code">token: --a-bg · --a-surface · --a-side · --a-accent · --a-display (Newsreader)</div></div><div class="ak-ed-foot"><span>384 từ · 2 phút đọc</span><div class="ak-backlinks"><span>2 liên kết ngược:</span>${button(p, "Bản đồ ý tưởng", " ak-ghost ak-sm")}${button(p, "Cây thư mục", " ak-ghost ak-sm", "altTo")}</div></div></div>`;
    },
  },
  noteCanvas: {
    group: "Ghi chú",
    name: "Bảng Canvas",
    props: { title: "Luồng ghi chú cốt lõi", status: "100%", to: "", treeTo: "", searchTo: "", syncTo: "" },
    render: (p) =>
      `<div class="ak-card ak-canvas-wrap"><div class="ak-canvas-bar"><div class="ak-canvas-tools"><span class="ak-ctool ak-on">Chọn</span><button type="button" class="ak-ctool"${go(p)}>+ Thẻ ghi chú</button><span class="ak-ctool">Khung nhóm</span><span class="ak-ctool">Nối mũi tên</span><span class="ak-ctool">Chèn ảnh</span></div><div class="ak-canvas-tools"><span class="ak-ctool">Căn giữa</span><span class="ak-ctool ak-on">${escapeHtml(p.status)}</span></div></div><svg class="ak-canvas-svg" viewBox="0 0 1004 530" preserveAspectRatio="none"><defs><marker id="ak-arr-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--a-mute)"/></marker><marker id="ak-arr-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--a-accent)"/></marker></defs><path d="M 278 170 C 314 170, 314 170, 344 170" fill="none" stroke="var(--a-accent)" stroke-width="2" marker-end="url(#ak-arr-a)"/><path d="M 578 170 C 632 170, 622 198, 676 198" fill="none" stroke="var(--a-accent)" stroke-width="2" marker-end="url(#ak-arr-a)"/><path d="M 167 242 C 167 282, 232 280, 232 308" fill="none" stroke="var(--a-mute)" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#ak-arr-m)"/><path d="M 468 372 C 560 372, 598 372, 676 372" fill="none" stroke="var(--a-mute)" stroke-width="1.6" marker-end="url(#ak-arr-m)"/></svg><div class="ak-canvas-group"><span class="ak-canvas-group-label">${escapeHtml(p.title)}</span></div><div class="ak-cnode ak-focus" style="left:52px;top:102px;width:222px"${go(p)}><span class="ak-badge ak-accent">Bước 1 · Nhập nhanh</span><b>Thu thập ý tưởng</b><span class="ak-cnode-p">Ghi nhanh tiêu đề, checklist và gắn thẻ ngay khi nảy ý mới.</span><div class="ak-cnode-foot"><span>#inbox</span><span>Mở bài →</span></div></div><div class="ak-cnode" style="left:344px;top:102px;width:230px"${go(p, "treeTo")}><span class="ak-badge">Bước 2 · Tổ chức</span><b>Phân loại cây thư mục</b><span class="ak-cnode-p">Gom theo Học tập, Dự án và ghim tài liệu dùng thường xuyên.</span><div class="ak-cnode-foot"><span>Dự án / Prompting</span><span>Xem cây →</span></div></div><div class="ak-cnode" style="left:172px;top:312px;width:292px"${go(p, "searchTo")}><span class="ak-badge ak-good">Tìm kiếm tức thì</span><b>Truy hồi bằng từ khoá &amp; thẻ</b><span class="ak-cnode-p">Lọc theo thư mục, đánh dấu đoạn khớp và nhảy thẳng vào vị trí đoạn viết.</span><div class="ak-cnode-foot"><span>⌘K · 28 ghi chú</span><span>Mở tìm kiếm →</span></div></div><div class="ak-cnode" style="left:678px;top:126px;width:270px"${go(p)}><span class="ak-badge ak-accent">Đầu ra</span><b>Đặc tả App Kit Ghi chú</b><span class="ak-cnode-p">Bản chốt 6 màn tương tác dùng bộ token màu sáng/tối thống nhất cho Xưởng UI.</span><div class="ak-cnode-foot"><span>384 từ · Đã lưu</span><span>Đọc bài →</span></div></div><div class="ak-cnode" style="left:678px;top:308px;width:270px"${go(p, "syncTo")}><span class="ak-badge ak-warn">Lưu ý ngoại tuyến</span><b>Ghi chú cuộc họp 27/11</b><span class="ak-cnode-p">Ưu tiên lưu cục bộ trước, báo rõ hàng đợi khi mất mạng để không mất chữ.</span><div class="ak-cnode-foot"><span>Chờ đồng bộ</span><span>Kiểm tra →</span></div></div><div class="ak-canvas-minimap"><span>Lưới 20px</span><span>·</span><span>Click thẻ để mở ghi chú</span></div></div>`,
  },
  noteSearch: {
    group: "Ghi chú",
    name: "Tìm kiếm ghi chú",
    props: { text: "bố cục", items: "Tất cả (3), Thư mục: Dự án, Thẻ: #app-kit, Có bảng Canvas, 7 ngày qua", rows: 3, to: "" },
    render: (p) => {
      const q = escapeHtml(p.text || "bố cục");
      const chips = splitList(p.items)
        .map((c, i) => `<span class="ak-chip${i === 0 ? " ak-on" : ""}">${escapeHtml(c)}</span>`)
        .join("");
      const results = NOTE_SEARCH_RESULTS.slice(0, Number(p.rows))
        .map(
          ([title, tag, tone, path, before, after]) =>
            `<div class="ak-ns-row"${go(p)}><div class="ak-ns-row-top"><b>${title}</b><span class="ak-badge ${tone}">${tag}</span></div><span class="ak-ns-path">${path}</span><div class="ak-ns-snippet">${before}<span class="ak-mark">${q}</span>${after}</div></div>`,
        )
        .join("");
      return `<div class="ak-card ak-ns-wrap"><div class="ak-ns-top"><div class="ak-ns-input-row">${AK_ICONS.search}<span class="ak-ns-query">${q}</span><span class="ak-ns-kbd">⌘K</span></div><div class="ak-ns-filters">${chips}<span class="ak-ns-meta">Tìm trong 0,04 giây</span></div></div><div class="ak-ns-results">${results}</div></div>`;
    },
  },

  /* ---------- Quản lý công việc (3 khối) ---------- */
  kanban: {
    group: "Công việc",
    name: "Bảng Kanban",
    props: { cols: 4, items: "Cần làm, Đang làm, Chờ duyệt, Hoàn thành", to: "" },
    render: (p) => {
      const count = Math.min(Number(p.cols), 4);
      const customNames = splitList(p.items);
      const colsHtml = KANBAN_COLS.slice(0, count)
        .map((col, idx) => {
          const title = customNames[idx] ? escapeHtml(customNames[idx]) : col.name;
          const cards = col.cards
            .map(
              ([code, prio, pCls, text, due, dueCls, av, avCls]) =>
                `<div class="ak-card ak-task"${go(p)}><div class="ak-task-top"><span class="ak-task-code">${code}</span><span class="ak-badge ${pCls}">${prio}</span></div><div class="ak-task-title">${text}</div><div class="ak-task-meta"><span class="${dueCls ? `ak-badge ${dueCls}` : ""}">${due}</span><span class="ak-kb-av ${avCls}">${av}</span></div></div>`,
            )
            .join("");
          return `<div class="ak-kb-col"><div class="ak-kb-head"><span class="ak-kb-dot ${col.dot}"></span><span>${title}</span><span class="ak-badge ak-end">${col.cards.length}</span></div>${cards}<button type="button" class="ak-kb-add"${go(p)}>+ Thêm việc</button></div>`;
        })
        .join("");
      return `<div class="ak-kanban" style="grid-template-columns:repeat(${count},minmax(0,1fr))">${colsHtml}</div>`;
    },
  },
  monthCal: {
    group: "Công việc",
    name: "Lịch tháng",
    props: { title: "Tháng 11, 2026", status: "Hôm nay · 27/11", to: "" },
    render: (p) => {
      const cells = MONTH_CAL_DAYS.map(
        (day) =>
          `<div class="ak-mcal-day${day.out ? " ak-out" : ""}${day.today ? " ak-today" : ""}"><span class="ak-mcal-num">${day.d}</span>${(day.ev ?? [])
            .map(([label, cls]) => `<button type="button" class="ak-mcal-ev ${cls}"${go(p)}>${label}</button>`)
            .join("")}</div>`,
      ).join("");
      return `<div class="ak-card ak-clip ak-mcal"><div class="ak-mcal-top"><b class="ak-disp ak-mcal-title">${escapeHtml(p.title)}</b><span class="ak-btn ak-ghost ak-sm">‹</span><span class="ak-btn ak-ghost ak-sm">${escapeHtml(p.status)}</span><span class="ak-btn ak-ghost ak-sm">›</span><div class="ak-mcal-legend"><span><i class="ak-kb-dot ak-dot-bad"></i>Ưu tiên cao</span><span><i class="ak-kb-dot ak-dot-acc"></i>Đang làm</span><span><i class="ak-kb-dot ak-dot-warn"></i>Chờ duyệt</span><span><i class="ak-kb-dot ak-dot-good"></i>Hoàn thành</span></div></div><div class="ak-mcal-wk"><div>T2</div><div>T3</div><div>T4</div><div>T5</div><div>T6</div><div>T7</div><div>CN</div></div><div class="ak-mcal-grid">${cells}</div></div>`;
    },
  },
  timeline: {
    group: "Công việc",
    name: "Timeline",
    props: { title: "Hôm nay · 27/11", rows: 5, to: "" },
    render: (p) => {
      const rowsHtml = TIMELINE_ROWS.slice(0, Number(p.rows))
        .map(
          ([title, sub, av, avCls, left, width, fill, cls, label]) =>
            `<div class="ak-tl-row"${go(p)}><div class="ak-tl-meta"><span class="ak-kb-av ${avCls}">${av}</span><div class="ak-tl-copy"><b>${title}</b><span class="ak-mute ak-small">${sub}</span></div></div><div class="ak-tl-track"><div class="ak-tl-cell"></div><div class="ak-tl-cell"></div><div class="ak-tl-cell"></div><div class="ak-tl-cell"></div><div class="ak-tl-today-line"></div><div class="ak-tl-bar ${cls}" style="left:${left}%;width:${width}%"><div class="ak-tl-fill" style="width:${fill}%"></div><span>${label}</span></div></div></div>`,
        )
        .join("");
      const milestone = `<div class="ak-tl-row"${go(p)}><div class="ak-tl-meta"><span class="ak-kb-av">◆</span><div class="ak-tl-copy"><b>Mốc: Duyệt &amp; phát hành v1</b><span class="ak-mute ak-small">User · 29/11/2026</span></div></div><div class="ak-tl-track"><div class="ak-tl-cell"></div><div class="ak-tl-cell"></div><div class="ak-tl-cell"></div><div class="ak-tl-cell"></div><div class="ak-tl-today-line"></div><div class="ak-tl-milestone" style="left:94%"><span class="ak-badge ak-accent">29/11 · Chốt v1</span><span class="ak-tl-diamond"></span></div></div></div>`;
      return `<div class="ak-card ak-clip ak-tl"><div class="ak-tl-head"><div class="ak-tl-hleft">Hạng mục &amp; phụ trách</div><div class="ak-tl-weeks"><div>Tuần 1 · 02–08/11</div><div>Tuần 2 · 09–15/11</div><div>Tuần 3 · 16–22/11</div><div>Tuần 4 · 23–29/11</div><span class="ak-tl-today-pill">${escapeHtml(p.title)}</span></div></div><div class="ak-tl-body">${rowsHtml}${milestone}</div></div>`;
    },
  },

  /* ---------- Đặt lịch (4 khối) ---------- */
  serviceCards: {
    group: "Đặt lịch",
    name: "Lưới dịch vụ",
    props: { cols: 3, button: "Chọn giờ →", to: "" },
    render: (p) =>
      `<div class="ak-svcs" style="grid-template-columns:repeat(${Number(p.cols)},minmax(0,1fr))">${SERVICES.slice(0, Number(p.cols) * 2)
        .map(
          ([tag, price, title, detail, length, place, mark, host]) =>
            `<div class="ak-card ak-svc"><div class="ak-svc-top"><span class="ak-badge ak-accent">${tag}</span><b>${price}</b></div><strong>${title}</strong><span class="ak-svc-desc">${detail}</span><div class="ak-svc-meta"><span>${AK_ICONS.clock} ${length}</span><span>${AK_ICONS.video} ${place}</span></div><div class="ak-svc-foot"><span class="ak-li-icon">${mark}</span><span>${host}</span>${p.button ? button(p, p.button, " ak-sm ak-end") : ""}</div></div>`,
        )
        .join("")}</div>`,
  },
  slotPicker: {
    group: "Đặt lịch",
    name: "Chọn ngày giờ",
    props: { title: "Tư vấn thiết kế UI 1-1", sub: "45 phút · Miễn phí", items: "09:00, 09:30, 10:30, 11:00, 14:00, 14:30, 15:30, 16:30", button: "Tiếp tục xác nhận →", to: "" },
    render: (p) => {
      const days: string[] = [];
      for (let i = 0; i < 6; i++) days.push(`<div></div>`);
      for (let d = 1; d <= 30; d++) {
        const cls = d === 27 ? "ak-bday ak-on" : d < 27 ? "ak-bday ak-past" : d === 29 ? "ak-bday ak-full" : "ak-bday ak-avail";
        days.push(`<span class="${cls}">${d}</span>`);
      }
      for (let nd = 1; nd <= 6; nd++) {
        days.push(`<span class="${nd === 6 ? "ak-bday ak-full" : "ak-bday ak-avail"}">${nd}/12</span>`);
      }
      const allSlots = splitList(p.items);
      const half = Math.ceil(allSlots.length / 2);
      const renderSlot = (t: string, i: number) => {
        if (i === 3) return `<span class="ak-slot-btn ak-booked"><span>${escapeHtml(t)}</span><small>Hết chỗ</small></span>`;
        const on = i === 2 ? " ak-on" : "";
        return `<span class="ak-slot-btn${on}"><span>${escapeHtml(t)}</span><small>${on ? "Đang chọn" : "Trống"}</small></span>`;
      };
      const morning = allSlots.slice(0, half).map((t, i) => renderSlot(t, i)).join("");
      const afternoon = allSlots.slice(half).map((t, i) => renderSlot(t, i + half)).join("");
      const picked = escapeHtml(allSlots[2] ?? allSlots[0] ?? "10:30");
      return `<div class="ak-card ak-slot-picker"><div class="ak-sp-col ak-sp-summary"><span class="ak-badge ak-accent">Tư vấn 1-1</span><div class="ak-sp-title">${escapeHtml(p.title)}</div><div class="ak-sp-meta"><div>${AK_ICONS.user}<span>Minh Tú</span></div><div>${AK_ICONS.clock}<span>${escapeHtml(p.sub)}</span></div><div>${AK_ICONS.video}<span>Google Meet</span></div><div>${AK_ICONS.globe}<span>GMT+7 · Giờ Việt Nam</span></div></div><div class="ak-sp-note">Đổi hoặc huỷ lịch miễn phí trước giờ hẹn ít nhất 2 tiếng. Link họp tự động gửi qua email sau khi xác nhận.</div></div><div class="ak-sp-col"><div class="ak-bcal-head"><span class="ak-bcal-month">Tháng 11, 2026</span><div class="ak-bcal-nav"><span>‹</span><span>›</span></div></div><div class="ak-bcal-dow"><span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span></div><div class="ak-bcal-grid">${days.join("")}</div><div class="ak-bcal-legend"><span><i class="ak-kb-dot ak-dot-acc"></i>Còn giờ trống</span><span><i class="ak-kb-dot"></i>Hết chỗ (29/11)</span><span class="ak-end">Hôm nay: 27/11</span></div></div><div class="ak-sp-col ak-slots-col"><div class="ak-slots-head"><b>Thứ 6, 27/11</b><span class="ak-badge">24h</span></div><div class="ak-slot-sec">Buổi sáng</div><div class="ak-slot-grid">${morning}</div><div class="ak-slot-sec">Buổi chiều</div><div class="ak-slot-grid">${afternoon}</div><div class="ak-slots-foot"><div class="ak-selected-line"><span>Khung giờ đã chọn</span><b>${picked} – ${escapeHtml(addMinutes(allSlots[2] ?? allSlots[0] ?? "10:30", 45))}</b></div>${p.button ? button(p, p.button, " ak-wide") : ""}</div></div></div>`;
    },
  },
  bookingConfirm: {
    group: "Đặt lịch",
    name: "Xác nhận",
    props: { title: "Tư vấn thiết kế UI 1-1", status: "Đặt lịch thành công", badge: "#DL-2711", button: "Xem lịch hẹn của tôi", to: "", altTo: "", cancelTo: "" },
    render: (p) =>
      `<div class="ak-bkc-grid"><div class="ak-card ak-bkc-card"><div class="ak-bkc-banner"><div class="ak-bkc-icon">${AK_ICONS.checkLg}</div><div><b>${escapeHtml(p.status)}</b><div class="ak-mute ak-small">Thư mời lịch (.ics) đã được gửi tới user@example.com</div></div><span class="ak-bkc-code">${escapeHtml(p.badge)}</span></div><div class="ak-bkc-details"><div class="ak-bkc-box"><span>Dịch vụ</span><b>${escapeHtml(p.title)}</b></div><div class="ak-bkc-box"><span>Thời gian</span><b>10:30 – 11:15 · Thứ 6, 27/11/2026</b></div><div class="ak-bkc-box"><span>Chuyên viên phụ trách</span><b>Minh Tú</b></div><div class="ak-bkc-box"><span>Địa điểm / Liên kết</span><b>Google Meet · meet.orbit.app/dl-2711</b></div></div><div class="ak-bkc-note"><b>Ghi chú người đặt:</b> Rà soát luồng đặt lịch 6 màn trên web, kiểm tra trạng thái trống và xử lý lỗi trùng khung giờ.</div><div class="ak-bkc-acts">${p.button ? button(p, p.button) : ""}${button(p, "Đổi ngày giờ", " ak-ghost", "altTo")}<button type="button" class="ak-btn ak-ghost">Thêm vào Google Calendar</button></div></div><div class="ak-card ak-bkc-side"><b>Trước buổi hẹn</b><div class="ak-bkc-list"><div class="ak-bkc-item"><span class="ak-bkc-dot">${AK_ICONS.check}</span><div><b>Nhắc lịch tự động</b>Gửi thông báo qua Email và SMS trước 30 phút (10:00 · 27/11).</div></div><div class="ak-bkc-item"><span class="ak-bkc-dot">${AK_ICONS.check}</span><div><b>Tài liệu đính kèm</b>Bạn có thể gửi trước liên kết bản mẫu hoặc câu hỏi trong trang Lịch hẹn.</div></div><div class="ak-bkc-item"><span class="ak-bkc-dot">${AK_ICONS.check}</span><div><b>Chính sách đổi &amp; huỷ</b>Miễn phí đổi giờ hoặc huỷ lịch trước 08:30 ngày 27/11.</div></div></div><div class="ak-bkc-cancel">${button(p, "Huỷ lịch hẹn này", " ak-ghost ak-wide ak-cancel", "cancelTo")}</div></div></div>`,
  },
  appointments: {
    group: "Đặt lịch",
    name: "Danh sách lịch hẹn",
    props: { rows: 4, button: "Xem phiếu", to: "", altTo: "" },
    render: (p) =>
      `<div class="ak-card ak-appts">${APPOINTMENT_ROWS.slice(0, Number(p.rows))
        .map(
          ([dow, day, mon, today, title, code, time, host, mode, status, tone]) =>
            `<div class="ak-appt-row"><div class="ak-date-box${today ? " ak-today" : ""}"><small>${dow} · ${mon}</small><b>${day}</b></div><div class="ak-appt-info"><div class="ak-appt-top"><span class="ak-appt-title">${title}</span><span class="ak-appt-code">${code}</span><span class="ak-badge ${tone}">${status}</span></div><div class="ak-appt-meta"><span>${AK_ICONS.clock} ${time}</span><span>${AK_ICONS.user} ${host}</span><span>${AK_ICONS.video} ${mode}</span></div></div><div class="ak-appt-acts">${button(p, tone === "ak-bad" ? "Đặt lại" : "Đổi giờ", " ak-ghost ak-sm", "altTo")}${p.button ? button(p, p.button, " ak-sm") : ""}</div></div>`,
        )
        .join("")}</div>`,
  },

  /* ---------- Quản trị & CRM (3 khối) ---------- */
  filterBar: {
    group: "Quản trị & CRM",
    name: "Bộ lọc",
    props: { ph: "Tìm theo tên công ty, mã KH, số điện thoại hoặc email…", items: "Giai đoạn: Đàm phán, Phụ trách: Minh An, Giá trị ≥ 50tr/năm", status: "Khớp 8 / 48 khách hàng", to: "", mode: "" },
    render: (p) => {
      const preset = FILTER_PRESETS[String(p.mode)] ?? FILTER_DEFAULT;
      const selects = preset.selects.map(([label, value, on]) => `<span class="ak-fb-sel${on ? " ak-on" : ""}"><span>${label}:</span> <b>${value}</b> ▾</span>`).join("");
      const chips = splitList(p.items);
      const chipsRow = chips.length
        ? `<div class="ak-fb-chips"><span class="ak-mute">Đang lọc${preset.counted ? ` (${chips.length})` : ""}:</span>${chips
            .map((c) => `<button type="button" class="ak-fb-chip"${go(p)}>${escapeHtml(c)} <span>×</span></button>`)
            .join("")}<button type="button" class="ak-fb-clear"${go(p)}>${preset.clear}</button><span class="ak-fb-meta">${escapeHtml(p.status)}</span></div>`
        : "";
      return `<div class="ak-card ak-fb"><div class="ak-fb-top"><div class="ak-fb-search">${AK_ICONS.search}<input class="ak-in" aria-label="Tìm khách hàng" placeholder="${escapeHtml(p.ph)}"${preset.query ? ` value="${preset.query}" readonly` : ""}></div>${selects}${preset.last ? `<button type="button" class="ak-fb-sel"${go(p)}>${preset.last}</button>` : ""}</div>${chipsRow}</div>`;
    },
  },
  denseTable: {
    group: "Quản trị & CRM",
    name: "Bảng dày",
    props: { mode: "Khách hàng", rows: 5, status: "Đã chọn 2 khách hàng", to: "" },
    range: { rows: [1, 8] },
    render: (p) => {
      const count = Number(p.rows);
      const modeLower = String(p.mode).toLowerCase();
      if (modeLower.includes("báo giá")) {
        const body = CRM_QUOTES.slice(0, Math.min(count, 3))
          .map(
            ([code, name, status, tone, val, when]) =>
              `<tr${go(p)}><td class="ak-mono ak-mute">${code}</td><td><b>${name}</b></td><td><span class="ak-badge${tone ? ` ak-dotted ${tone}` : ""}">${status}</span></td><td class="ak-num ak-mono"><b>${val}</b></td><td class="ak-num ak-mute">${when}</td></tr>`,
          )
          .join("");
        return `<div class="ak-card ak-dt-wrap"><table class="ak-dt"><thead><tr><th>Mã báo giá</th><th>Hạng mục gói dịch vụ</th><th>Trạng thái</th><th class="ak-num">Giá trị</th><th class="ak-num">Cập nhật</th></tr></thead><tbody>${body}</tbody></table></div>`;
      }
      if (modeLower.includes("cơ hội")) {
        const body = CRM_DEALS.slice(0, count)
          .map(
            ([id, title, co, stage, tone, prob, val, due, owner, av]) =>
              `<tr${go(p)}><td class="ak-mono ak-mute">${id}</td><td><div class="ak-dt-main"><b>${title}</b><span>${co}</span></div></td><td><span class="ak-badge ak-dotted ${tone}">${stage}</span></td><td><span class="ak-prob"><span class="ak-prob-bar"><i style="width:${prob}%"></i></span>${prob}%</span></td><td class="ak-num ak-mono"><b>${val}</b></td><td class="ak-num ak-mono ${tone === "ak-bad" ? "ak-overdue" : "ak-mute"}">${due}</td><td><span class="ak-dt-owner"><span class="ak-dt-av">${av}</span>${owner}</span></td></tr>`,
          )
          .join("");
        return `<div class="ak-card ak-dt-wrap"><table class="ak-dt"><thead><tr><th>Mã</th><th>Thương vụ &amp; Khách hàng</th><th>Giai đoạn</th><th>Xác suất</th><th class="ak-num">Giá trị ↓</th><th class="ak-num">Hạn chốt</th><th>Phụ trách</th></tr></thead><tbody>${body}</tbody></table><div class="ak-dt-foot"><span>Hiển thị <b>${Math.min(count, CRM_DEALS.length)}</b> trong <b>14</b> cơ hội mở · Giá trị dự kiến có trọng số: <b>₫982.500.000</b></span><div class="ak-dt-pages"><span class="ak-pg ak-on">1</span><span class="ak-pg">2</span><span class="ak-pg">3</span></div></div></div>`;
      }
      const bulk = p.status
        ? `<div class="ak-bulkbar"><span class="ak-dt-chk ak-on">✓</span><span><b>${escapeHtml(p.status)}</b></span><div class="ak-bulk-acts"><button type="button" class="ak-btn ak-ghost ak-sm">Đổi giai đoạn</button><button type="button" class="ak-btn ak-ghost ak-sm">Gán phụ trách</button><button type="button" class="ak-btn ak-ghost ak-sm">Xuất mục chọn</button></div><span class="ak-fb-meta">Tổng giá trị chọn: ₫565.000.000</span></div>`
        : "";
      const body = CRM_CUSTOMERS.slice(0, count)
        .map(
          ([chk, id, name, sub, seg, stage, tone, val, owner, av, last]) =>
            `<tr class="${chk ? "ak-checked" : ""}"${go(p)}><td><span class="ak-dt-chk${chk ? " ak-on" : ""}">${chk ? "✓" : ""}</span></td><td class="ak-mono ak-mute">${id}</td><td><div class="ak-dt-main"><b>${name}</b><span>${sub}</span></div></td><td><span class="ak-badge">${seg}</span></td><td><span class="ak-badge ak-dotted ${tone}">${stage}</span></td><td class="ak-num ak-mono"><b>${val}</b></td><td><span class="ak-dt-owner"><span class="ak-dt-av">${av}</span>${owner}</span></td><td class="ak-num ak-mute">${last}</td></tr>`,
        )
        .join("");
      return `<div class="ak-card ak-dt-wrap">${bulk}<table class="ak-dt"><thead><tr><th><span class="ak-dt-chk ak-on">–</span></th><th>Mã ↕</th><th>Khách hàng &amp; Liên hệ chính ↕</th><th>Phân khúc</th><th>Giai đoạn ↕</th><th class="ak-num">Giá trị / năm ↓</th><th>Phụ trách</th><th class="ak-num">Liên hệ cuối</th></tr></thead><tbody>${body}</tbody></table><div class="ak-dt-foot"><span>Hiển thị <b>1–${Math.min(count, CRM_CUSTOMERS.length)}</b> trên <b>48</b> khách hàng · Chế độ mật độ gọn</span><div class="ak-dt-pages"><span class="ak-pg">Trước</span><span class="ak-pg ak-on">1</span><span class="ak-pg">2</span><span class="ak-pg">3</span><span class="ak-pg">6</span><span class="ak-pg">Sau</span></div></div></div>`;
    },
  },
  crmReport: {
    group: "Quản trị & CRM",
    name: "Báo cáo",
    props: { title: "Doanh thu thực đạt theo tháng", badge: "Quý 4/2026", to: "" },
    render: (p) => {
      const bars = CRM_MONTHS.map(
        ([m, target, actual, lbl, peak]) =>
          `<div class="ak-bar-col"><span class="ak-bar-val">${lbl}</span><div class="ak-bar-pair"><div class="ak-bar-target" style="height:${target}px"></div><div class="ak-bar-actual${peak ? " ak-peak" : ""}" style="height:${actual}px"></div></div><span class="ak-bar-lbl">${m}</span></div>`,
      ).join("");
      const funnel = CRM_FUNNEL.map(
        ([name, count, pct, w], idx) =>
          `<div class="ak-fn-row"${go(p)}><div class="ak-fn-top"><span>${name}</span><span><b>${count}</b> <span class="ak-mute">(${pct})</span></span></div><div class="ak-fn-track"><div class="ak-fn-fill" style="width:${w}%;opacity:${(0.45 + idx * 0.18).toFixed(2)}"></div></div></div>`,
      ).join("");
      return `<div class="ak-rep"><div class="ak-rep-grid"><div class="ak-card ak-rep-card"><div class="ak-rep-head"><b>${escapeHtml(p.title)}</b><div class="ak-rep-legend"><span><i class="ak-leg-sw ak-target"></i>Mục tiêu</span><span><i class="ak-leg-sw"></i>Thực đạt</span></div></div><div class="ak-barchart">${bars}</div></div><div class="ak-card ak-rep-card"><div class="ak-rep-head"><b>Phễu chuyển đổi CRM</b><span class="ak-badge ak-accent">${escapeHtml(p.badge)}</span></div><div class="ak-funnel">${funnel}</div></div></div><div class="ak-rep-summary"><div class="ak-card ak-channel"${go(p)}><div class="ak-channel-l"><b>Giới thiệu từ khách cũ</b><span>14 hợp đồng · 45% tỉ trọng</span></div><div class="ak-channel-r"><b>₫576tr</b><span class="ak-badge ak-good">+24%</span></div></div><div class="ak-card ak-channel"${go(p)}><div class="ak-channel-l"><b>Tìm kiếm tự nhiên &amp; Demo</b><span>11 hợp đồng · 36% tỉ trọng</span></div><div class="ak-channel-r"><b>₫462tr</b><span class="ak-badge ak-good">+15%</span></div></div><div class="ak-card ak-channel"${go(p)}><div class="ak-channel-l"><b>Hội thảo &amp; Đối tác kênh</b><span>6 hợp đồng · 19% tỉ trọng</span></div><div class="ak-channel-r"><b>₫242tr</b><span class="ak-badge ak-warn">-4%</span></div></div></div></div>`;
    },
  },

  /* ---------- Giải trí (3 khối) ---------- */
  player: {
    group: "Giải trí",
    name: "Trình phát",
    props: { mode: "Video 16:9", title: "Đêm Sài Gòn (Live Acoustic Session)", sub: "Trạm Âm Thanh · 1080p HD · Chương 2/5", duration: "04:18 / 12:45", button: "Hàng đợi", to: "" },
    render: (p) => {
      const view = String(p.mode).toLowerCase().includes("âm") ? "audio" : "video";
      const [now = "", total = ""] = String(p.duration).split("/").map((x) => escapeHtml(x.trim()));
      const modes = `<div class="ak-mode-switch"><button type="button" class="ak-to-video"${pick("view", "video")}>Video 16:9</button><button type="button" class="ak-to-audio"${pick("view", "audio")}>Âm thanh</button></div>`;
      const wave = (from: number, to: number) => `<div class="ak-wave-deco">${PLAYER_WAVE.slice(from, to).map((h) => `<i style="height:${h}px"></i>`).join("")}</div>`;
      const toggle = (cls: string, withText: boolean) =>
        `<button type="button" class="${cls} ak-when-on" aria-label="Tạm dừng"${pick("play", "off")}>${AK_ICONS.pause}${withText ? " Tạm dừng" : ""}</button><button type="button" class="${cls} ak-when-off" aria-label="Phát"${pick("play", "on")}>${AK_ICONS.play}${withText ? " Phát" : ""}</button>`;
      const stage = `<div class="ak-player-stage ak-if-video"><div class="ak-player-top"><span class="ak-player-pill">${AK_ICONS.video} 1080p HD · 60fps</span>${modes}</div><div class="ak-player-center">${wave(0, 7)}${toggle("ak-play-fab", false)}${wave(7, 15)}</div><div class="ak-player-bottom"><div class="ak-chapter-row"><span>Chương 2/5 · Đêm Sài Gòn (Acoustic)</span><span class="ak-mono">${escapeHtml(p.duration)}</span></div><div class="ak-scrub"><i class="ak-scrub-buf"></i><i class="ak-scrub-fill"></i><b style="left:22%"></b><b style="left:48%"></b><b style="left:74%"></b></div></div></div>`;
      const audio = `<div class="ak-player-audio ak-if-audio"><div class="ak-audio-art">${AK_ICONS.music}<span class="ak-mono">LOSSLESS</span></div><div class="ak-audio-info"><div class="ak-audio-top"><span class="ak-badge ak-accent">Âm thanh · 24-bit</span>${modes}</div><b class="ak-disp">${escapeHtml(p.title)}</b><span class="ak-mute ak-small">${escapeHtml(p.sub)}</span><div class="ak-prog-track"><div class="ak-prog-fill" style="width:44%"></div></div><div class="ak-audio-times"><span>${now}</span><span>Chương 2: Phố lên đèn</span><span>${total}</span></div></div></div>`;
      const speeds = PLAYER_SPEEDS.map((s, i) => `<button type="button" class="ak-ic-btn ak-mono" data-speed-at="${i}" title="Tốc độ phát"${pick("speed", (i + 1) % PLAYER_SPEEDS.length)}>${s}</button>`).join("");
      return `<div class="ak-card ak-player" data-picks="view play speed" data-view="${view}" data-play="on" data-speed="0">${stage}${audio}<div class="ak-player-bar"><div class="ak-player-meta"><b class="ak-disp">${escapeHtml(p.title)}</b><span>${escapeHtml(p.sub)}</span></div><div class="ak-controls"><button type="button" class="ak-ic-btn" title="Bài trước">${AK_ICONS.prev}</button>${toggle("ak-ic-btn ak-primary", true)}<button type="button" class="ak-ic-btn" title="Bài tiếp">${AK_ICONS.next}</button>${speeds}<button type="button" class="ak-ic-btn" title="Phụ đề">CC</button><span class="ak-vol">${AK_ICONS.volume}<i><b></b></i></span>${p.button ? `<button type="button" class="ak-ic-btn"${go(p)}>${escapeHtml(p.button)}</button>` : ""}</div></div></div>`;
    },
  },
  playlist: {
    group: "Giải trí",
    name: "Danh sách phát",
    props: { title: "Nghe nhiều tuần này", mode: "Thịnh hành", rows: 3, to: "" },
    render: (p) => {
      const set = SONG_SETS[String(p.mode)] ?? SONG_SETS["Thịnh hành"];
      const songs = set.songs.slice(0, Number(p.rows));
      const rows = songs
        .map(
          ([title, artist, album, badge, tone, length, playing], i) =>
            `<div class="ak-song${playing ? " ak-playing" : ""}"${go(p)}><span class="ak-song-num">${playing ? `<span class="ak-eq"><i></i><i></i><i></i></span>` : `0${i + 1}`}</span><span class="ak-song-thumb" style="filter:hue-rotate(${i * 34}deg)">${badge.startsWith("Video") ? AK_ICONS.video : AK_ICONS.music}</span><div class="ak-song-main"><b>${title}</b><span>${artist}</span></div><span class="ak-song-album">${album}</span><span class="ak-badge${tone}">${badge}</span><span class="ak-song-len">${length}</span></div>`,
        )
        .join("");
      return `<div class="ak-card ak-pl"><div class="ak-pl-head"><span class="ak-pl-cover">${AK_ICONS.music}</span><div><b>${escapeHtml(p.title)}</b><span>${set.total(songs.length)}</span></div><div class="ak-pl-acts"><button type="button" class="ak-btn ak-ghost ak-sm">${AK_ICONS.shuffle} Trộn bài</button><button type="button" class="ak-btn ak-sm"${go(p)}>${AK_ICONS.play} Phát tất cả</button></div></div>${rows}</div>`;
    },
  },
  podcast: {
    group: "Giải trí",
    name: "Podcast",
    props: { title: "Kỹ sư kể chuyện · Mùa 3", rows: 4, to: "" },
    range: { rows: [1, 4] },
    render: (p) => {
      const rows = EPISODES.slice(0, Number(p.rows))
        .map(
          ([num, date, title, summary, progress, remaining, length, saved], i) =>
            `<div class="ak-ep${i ? "" : " ak-on"}"${go(p)}><span class="ak-ep-play">${AK_ICONS.play}</span><div class="ak-ep-body"><div class="ak-ep-top"><span class="ak-badge">${num}</span><b>${title}</b></div><div class="ak-ep-desc">${summary}</div><div class="ak-ep-prog"><div class="ak-prog-track"><div class="ak-prog-fill" style="width:${progress}%"></div></div><span class="ak-mute ak-small">${remaining}</span></div></div><div class="ak-ep-meta"><span class="ak-mono ak-mute ak-small">${length}</span>${saved ? `<span class="ak-badge ak-good">${AK_ICONS.download} Đã tải</span>` : `<span class="ak-mute ak-small">${date}</span>`}</div></div>`,
        )
        .join("");
      return `<div class="ak-card ak-pod"><div class="ak-pod-show"><span class="ak-pod-art">${AK_ICONS.mic}</span><div class="ak-pod-info"><span class="ak-badge ak-accent">Podcast · Thiết kế &amp; Công nghệ</span><b class="ak-disp">${escapeHtml(p.title)}</b><span>Dẫn bởi Minh An &amp; Minh Tú · 42 tập · Phát thứ 3 &amp; thứ 6</span></div><button type="button" class="ak-btn ak-ghost ak-sm">Đang theo dõi</button><button type="button" class="ak-btn ak-sm"${go(p)}>${AK_ICONS.play} Tập mới nhất</button></div>${rows}</div>`;
    },
  },

  /* ---------- Sức khoẻ (2 khối) ---------- */
  rings: {
    group: "Sức khoẻ",
    name: "Vòng tiến độ",
    props: { title: "Mục tiêu hôm nay", badge: "Còn 80 kcal", metrics: "Vận động:420/500 kcal; Tập luyện:38/45 phút; Bước chân:7.840/10.000", label: "Đồng bộ Apple Health · 2 phút trước", button: "Xem tuần →", to: "" },
    render: (p) => {
      const rows = parseRings(p.metrics);
      const average = rows.length ? Math.round(rows.reduce((sum, r) => sum + r.percent, 0) / rows.length) : 0;
      const circles = rows
        .map((r, i) => {
          const length = 2 * Math.PI * RING_RADII[i];
          const arc = r.percent ? `<circle cx="56" cy="56" r="${RING_RADII[i]}" stroke="${RING_COLORS[i]}" stroke-linecap="round" stroke-dasharray="${length.toFixed(1)}" stroke-dashoffset="${(length * (1 - r.percent / 100)).toFixed(1)}"/>` : "";
          return `<circle cx="56" cy="56" r="${RING_RADII[i]}" stroke="var(--a-line)" opacity="0.7"/>${arc}`;
        })
        .join("");
      const legend = rows
        .map(
          (r, i) =>
            `<div class="ak-ring-stat"><i style="background:${RING_COLORS[i]}"></i><div><div class="ak-ring-top"><span class="ak-mute">${escapeHtml(r.label)}</span><b style="color:${r.percent ? RING_COLORS[i] : "var(--a-mute)"}">${r.percent}%</b></div><div class="ak-ring-val">${escapeHtml(r.current)} <span>/ ${escapeHtml(r.goal)}</span></div></div></div>`,
        )
        .join("");
      const tone = average >= 80 ? " ak-good" : average ? " ak-accent" : "";
      return `<div class="ak-card ak-rings"${go(p)}><div class="ak-rings-top"><b>${escapeHtml(p.title)}</b>${p.badge ? `<span class="ak-badge${tone}">${escapeHtml(p.badge)}</span>` : ""}</div><div class="ak-rings-body"><div class="ak-rings-svg"><svg viewBox="0 0 112 112" fill="none" stroke-width="6.8">${circles}</svg><strong>${average}%</strong></div><div class="ak-rings-legend">${legend}</div></div><div class="ak-rings-foot"><span>${escapeHtml(p.label)}</span><b>${escapeHtml(p.button)}</b></div></div>`;
    },
  },
  workoutLog: {
    group: "Sức khoẻ",
    name: "Nhật ký tập",
    props: { title: "Nhật ký gần đây", button: "Tất cả (5) →", rows: 2, to: "", altTo: "" },
    render: (p) => {
      const head = p.title || p.button ? `<div class="ak-rl-head"><b>${escapeHtml(p.title)}</b>${p.button ? `<button type="button"${go(p, "altTo")}>${escapeHtml(p.button)}</button>` : ""}</div>` : "";
      const rows = WORKOUTS.slice(0, Number(p.rows))
        .map(
          ([mark, name, detail, kcal, when, badge, tone]) =>
            `<div class="ak-wlog-row"${go(p)}><span class="ak-wlog-icon ${tone}">${icon(mark)}</span><div class="ak-wlog-info"><div class="ak-wlog-title"><span>${name}</span><span class="ak-badge ${tone}">${badge}</span></div><div class="ak-wlog-sub">${detail}</div></div><div class="ak-wlog-right"><b>${kcal}</b><span>${when}</span></div></div>`,
        )
        .join("");
      return `<div class="ak-card ak-rl">${head}${rows}</div>`;
    },
  },

  /* ---------- Bản đồ & Giao hàng (3 khối) ---------- */
  map: {
    group: "Bản đồ & Giao hàng",
    name: "Bản đồ",
    props: { title: "Ba Đình · 3 tài xế gần bạn", eta: "2–4 phút", mode: "Khám phá", pins: "54 Liễu Giai, Keangnam 72", button: "Đặt ngay", to: "" },
    render: (p) => {
      const mode = MAP_MODES[String(p.mode)] ?? MAP_MODES["Khám phá"];
      const weak = mode.id === "loading" ? " ak-warn" : "";
      const bar =
        mode.id === "explore" && p.button
          ? `<div class="ak-map-bar"><div><b>Gần 54 Liễu Giai, Ba Đình</b><span>3 xe máy · 2 ô tô sẵn sàng trong 3 phút</span></div>${button(p, p.button, " ak-sm")}</div>`
          : "";
      return `<div class="ak-card ak-map"${go(p)}><div class="ak-map-canvas" style="height:${mode.height}px"><svg viewBox="0 0 370 ${mode.height}" preserveAspectRatio="xMidYMid slice">${mode.draw(splitList(p.pins).map(escapeHtml))}</svg><span class="ak-map-pill${weak}"><i></i>${escapeHtml(p.title)}</span>${p.eta ? `<span class="ak-map-eta${weak}">${escapeHtml(p.eta)}</span>` : ""}<span class="ak-map-locate">${AK_ICONS.crosshair}</span></div>${bar}</div>`;
    },
  },
  rideBooking: {
    group: "Bản đồ & Giao hàng",
    name: "Đặt xe",
    props: { pickup: "54 Liễu Giai, Ba Đình", dropoff: "Keangnam Landmark 72", items: "Xe máy:28.000đ:3 phút, Ô tô 4 chỗ:68.000đ:4 phút, Giao hỏa tốc:35.000đ:5 phút", cta: "Đặt xe ngay", to: "", altTo: "" },
    render: (p) => {
      const tiers = splitList(p.items)
        .slice(0, RIDE_TIERS.length)
        .map((row) => row.split(":").map((x) => escapeHtml(x.trim())));
      const list = tiers
        .map(
          ([name = "", price = "", eta = ""], i) =>
            `<button type="button" class="ak-tier"${pick("tier", i)}><span class="ak-tier-icon">${icon(RIDE_TIERS[i][0])}</span><span class="ak-tier-info"><b>${name}</b><span>${RIDE_TIERS[i][1]}</span></span><span class="ak-tier-price"><b>${price}</b><span>${eta}</span></span></button>`,
        )
        .join("");
      const prices = tiers.map(([, price = ""], i) => `<span data-tier-at="${i}">${price ? ` · ${price}` : ""}</span>`).join("");
      return `<div class="ak-card ak-ride" data-picks="tier" data-tier="0"><div class="ak-route"><span class="ak-route-rail"><i></i><i></i><i></i></span><div><div><small>Điểm đón</small><b>${escapeHtml(p.pickup)}</b></div><div><small>Điểm đến</small><b>${escapeHtml(p.dropoff)}</b></div></div><span class="ak-route-swap">${AK_ICONS.swap}</span></div>${list}<div class="ak-ride-pay"><span class="ak-badge ak-good">Ví điện tử · Giảm 10k</span><span class="ak-mute ak-small"${go(p, "altTo")}>Kiểm tra GPS →</span></div><button type="button" class="ak-btn ak-wide"${go(p)}>${escapeHtml(p.cta)}${prices}</button></div>`;
    },
  },
  orderTracking: {
    group: "Bản đồ & Giao hàng",
    name: "Theo dõi đơn",
    props: { title: "Đơn #GH-2841 · Giao hỏa tốc", step: 3, items: "Đã nhận, Lấy hàng, Đang giao, Hoàn tất", driver: "Nguyễn Minh Quân · 4,9★ · 29B1-842.19", eta: "Còn 6 phút", mode: "Đầy đủ", to: "" },
    range: { step: [1, 4] },
    render: (p) => {
      const steps = splitList(p.items);
      const current = Math.max(1, Math.min(steps.length, Number(p.step)));
      const [name = "", ...rest] = String(p.driver).split("·").map((x) => x.trim());
      const compact = p.mode === "Gọn";
      const stepper = steps
        .map((label, i) => {
          const cls = i + 1 < current ? " ak-done" : i + 1 === current ? " ak-now" : "";
          return `<div class="ak-ostep${cls}"><i>${i + 1 < current ? "✓" : i + 1}</i><span>${escapeHtml(label)}</span></div>`;
        })
        .join("");
      const initials = splitWords(name).slice(-2).map((w) => w[0]).join("").toUpperCase();
      const detail = compact
        ? ""
        : `<div class="ak-driver"><span class="ak-av ak-av-text">${escapeHtml(initials)}</span><div><b>${escapeHtml(name)}</b><span>${escapeHtml(rest.join(" · "))}</span></div><span class="ak-circle" aria-label="Nhắn tin">${AK_ICONS.message}</span><span class="ak-circle ak-on" aria-label="Gọi tài xế">${AK_ICONS.phoneCall}</span></div><div class="ak-order-foot"><span>Giao tới 54 Liễu Giai · Thu hộ 0đ</span><b${go(p)}>Chi tiết đơn →</b></div>`;
      return `<div class="ak-card ak-order"${compact ? go(p) : ""}><div class="ak-order-top"><div><b>${escapeHtml(p.title)}</b><span>${compact ? escapeHtml(name) : "Dự kiến giao lúc 17:58"} · ${escapeHtml(p.eta)}</span></div><span class="ak-badge ak-good">${escapeHtml(steps[current - 1] ?? "")}</span></div><div class="ak-stepper" style="grid-template-columns:repeat(${Math.max(1, steps.length)},minmax(0,1fr))">${stepper}</div>${detail}</div>`;
    },
  },

  /* ---------- Game & Trả phí (3 khối) ---------- */
  onboarding: {
    group: "Game & Trả phí",
    name: "Giới thiệu",
    props: { step: 1, title: "Luyện trí nhớ 3 phút mỗi ngày", sub: "Ghép nhanh các cặp ký hiệu, giữ chuỗi thắng và mở khoá cấp độ tốc độ mới.", items: "3 phút · Nhẹ nhàng, 5 phút · Đều đặn, 10 phút · Leo hạng", cta: "Tiếp tục", button: "Bắt đầu chơi", to: "", altTo: "", mode: "" },
    range: { step: [1, 3] },
    render: (p) => {
      const set = ONBOARD_SETS[String(p.mode)] ?? ONBOARD_SETS[""];
      const panes = set.steps.map(([badge, title, sub], i) => ({ n: i + 1, badge, title: i ? title : escapeHtml(p.title), sub: i ? sub : escapeHtml(p.sub) }));
      const bars = panes.map(({ n }) => `<button type="button" aria-label="Bước ${n}"${pick("step", n)}></button>`).join("");
      const grid = set.tiles.map(([mark, cls]) => `<span class="ak-ob-tile${cls}">${icon(mark)}</span>`).join("");
      const badges = panes.map(({ n, badge }) => `<span class="ak-badge ak-accent" data-step-at="${n}">${badge}</span>`).join("");
      const copy = panes.map(({ n, title, sub }) => `<div class="ak-ob-copy" data-step-at="${n}"><h1 class="ak-disp">${title}</h1><p>${sub}</p></div>`).join("");
      const goals = splitList(p.items)
        .slice(0, set.goals.length)
        .map((goal, i) => `<button type="button" class="ak-ob-goal"${pick("goal", i)}><i></i><span><b>${escapeHtml(goal)}</b><span>${set.goals[i]}</span></span>${i === 1 ? `<span class="ak-badge ak-accent">Phổ biến</span>` : ""}</button>`)
        .join("");
      const actions = panes
        .map(({ n }) =>
          n < panes.length
            ? `<button type="button" class="ak-btn ak-wide" data-step-at="${n}"${pick("step", n + 1)}>${escapeHtml(p.cta)} →</button>`
            : `<button type="button" class="ak-btn ak-wide" data-step-at="${n}"${go(p)}>${escapeHtml(p.button)} →</button>`,
        )
        .join("");
      return `<div class="ak-fill ak-onboard" data-picks="step goal" data-step="${Number(p.step)}" data-goal="1"><div class="ak-ob-top"><div class="ak-ob-bars">${bars}</div><button type="button" class="ak-ob-skip"${go(p)}>Bỏ qua</button></div><div class="ak-ob-stage">${badges}<div class="ak-ob-grid">${grid}</div><div class="ak-ob-tags"><span class="ak-badge ak-good">${set.tags[0]}</span><span class="ak-badge">${set.tags[1]}</span></div></div>${copy}<div class="ak-ob-goals">${goals}</div><div class="ak-ob-foot">${actions}<div>${set.foot[0]} <button type="button"${go(p, "altTo")}>${set.foot[1]}</button></div></div></div>`;
    },
  },
  gameBoard: {
    group: "Game & Trả phí",
    name: "Màn game",
    props: { title: "Ghép cặp · Cấp 4", sub: "Chế độ Tốc độ", cols: 4, lives: 3, button: "Gợi ý · Pro", to: "", backTo: "", altTo: "" },
    range: { cols: [3, 4], lives: [1, 5] },
    render: (p) => {
      const cols = Number(p.cols);
      const lives = Number(p.lives);
      const left = Math.max(1, lives - 1);
      const tiles = BOARD_TILES.slice(0, cols * 4);
      const pairs = tiles.length / 2;
      const matched = Math.floor(tiles.filter(([, state]) => state === "ok").length / 2);
      const percent = Math.round((matched / pairs) * 100);
      const hearts = times(lives, (i) => `<span class="${i < left ? "ak-on" : ""}">${i < left ? AK_ICONS.heart : AK_ICONS.heartEmpty}</span>`);
      const board = tiles.map(([mark, state], i) => `<button type="button" class="ak-tile ak-tile-${state || "hid"}" aria-label="Ô ${i + 1}"${state === "ok" ? "" : " data-flip"}>${icon(mark)}</button>`).join("");
      return `<div class="ak-fill ak-game"><div class="ak-game-hud"><button type="button" class="ak-square" aria-label="Về sảnh"${go(p, "backTo")}>${AK_ICONS.back}</button><div><b class="ak-disp">${escapeHtml(p.title)}</b><span>${escapeHtml(p.sub)} · ${cols}×4</span></div><span class="ak-hearts" aria-label="Còn ${left} trên ${lives} mạng">${hearts}</span></div><div class="ak-game-stats">${[["Điểm", "1.280"], ["Chuỗi", "×4"], ["Thời gian", "01:24"]].map(([label, value]) => `<div class="ak-card"><span>${label}</span><b class="ak-disp">${value}</b></div>`).join("")}</div><div><div class="ak-game-meta"><span>Tiến độ màn</span><b>${matched} / ${pairs} cặp (${percent}%)</b></div><div class="ak-prog-track"><div class="ak-prog-fill" style="width:${percent}%"></div></div></div><div class="ak-card ak-board" style="grid-template-columns:repeat(${cols},1fr)">${board}</div><div class="ak-card ak-game-tip"><span class="ak-badge ak-good">Khớp cặp!</span><span class="ak-mute">+240 điểm · tiếp tục giữ chuỗi</span><span class="ak-badge ak-warn ak-end">Còn 1 gợi ý</span></div><div class="ak-game-acts"><button type="button" class="ak-btn ak-ghost"${go(p, "altTo")}>${AK_ICONS.shuffle} Xáo lại</button>${p.button ? `<button type="button" class="ak-btn"${go(p)}>${AK_ICONS.spark} ${escapeHtml(p.button)}</button>` : ""}</div></div>`;
    },
  },
  paywall: {
    group: "Game & Trả phí",
    name: "Paywall",
    props: { title: "Mở khoá toàn bộ thử thách", sub: "Dùng thử 7 ngày miễn phí, huỷ bất cứ lúc nào chỉ với 1 chạm.", items: "Không giới hạn lượt chơi mỗi ngày, Gợi ý thông minh khi bí màn khó, Chế độ Vô tận & bảng xếp hạng tuần, Không quảng cáo xen giữa các ván", cta: "Dùng thử 7 ngày miễn phí", to: "", backTo: "", altTo: "" },
    render: (p) => {
      const perks = splitList(p.items)
        .map((item) => `<div><i>${AK_ICONS.check}</i><span>${escapeHtml(item)}</span></div>`)
        .join("");
      const plans = PLANS.map(
        ([id, name, price, line2, badge]) =>
          `<button type="button" class="ak-plan"${pick("plan", id)}><span class="ak-badge${id === "year" ? " ak-on" : ""}">${badge}</span><span>${name}</span><b class="ak-disp">${price}</b><span>${line2}</span></button>`,
      ).join("");
      const notes = PLANS.map(([id, , , , , renew]) => `<span data-plan-at="${id}">Sau 7 ngày tự gia hạn ${renew}</span>`).join("");
      return `<div class="ak-fill ak-pw" data-picks="plan" data-plan="year"><div class="ak-pw-top"><span class="ak-badge ak-on">${AK_ICONS.crown} GÓI PRO</span><button type="button" class="ak-square" aria-label="Đóng"${go(p, "backTo")}>${AK_ICONS.close}</button></div><div class="ak-pw-hero"><span class="ak-badge ak-good">Dùng thử 7 ngày · 0đ hôm nay</span><h1 class="ak-disp">${escapeHtml(p.title)}</h1><p>${escapeHtml(p.sub)}</p></div><div class="ak-card ak-pw-perks">${perks}</div><div class="ak-pw-plans">${plans}</div><div class="ak-pw-foot"><button type="button" class="ak-btn ak-wide"${go(p)}>${escapeHtml(p.cta)}</button><div>${notes} · Nhắc trước 2 ngày khi sắp hết thử.</div><div class="ak-pw-links"><button type="button"${go(p, "altTo")}>Khôi phục giao dịch</button><button type="button"${go(p, "backTo")}>Để sau</button></div></div></div>`;
    },
  },
  /* ---------- Giọng nói (3 khối) ---------- */
  voiceOrb: {
    group: "Giọng nói",
    name: "Đang nghe / đang nói",
    props: { status: "Đang nghe", text: "Assistant ơi, 9 giờ tối nhắc tôi nộp bài Toán rời rạc", items: "Lịch hôm nay, Desk xong chưa?, Đặt hẹn giờ 25 phút", button: "Dừng nghe", to: "", mode: "" },
    render: (p) => {
      const speaking = p.mode === "Trả lời";
      const bars = speaking ? [6, 10, 14, 9, 12, 16, 11, 8, 13, 10, 7, 12] : [8, 16, 11, 22, 14, 24, 18, 10, 20, 15, 22, 12, 19, 9, 17, 13];
      const chips = splitList(p.items).map((x) => `<span class="ak-chip">${escapeHtml(x)}</span>`).join("");
      const said = speaking
        ? `<div class="ak-voice-transcript"><b>Assistant:</b> Được rồi. 21:00 tối nay mình nhắc bạn nộp bài Toán rời rạc trên e-Class. Bạn có muốn nhắc thêm lần nữa lúc 22:30 không?<span class="ak-cursor"></span></div>`
        : `<div class="ak-voice-transcript">“${escapeHtml(p.text)}”<span class="ak-cursor"></span></div>`;
      const badge = speaking ? "Giọng Mẫu A · 1.0×" : "Tiếng Việt · Âm thanh chỉ trong RAM";
      return `<div class="ak-voice-live"><div class="ak-voice-top"><span class="ak-mic-btn ak-rec">${AK_ICONS.mic} ${escapeHtml(p.status)}</span><div class="ak-cv-wave" aria-hidden="true">${bars.map((h) => `<i style="height:${h}px"></i>`).join("")}</div><span class="ak-badge ak-end">${badge}</span></div>${said}<div class="ak-voice-foot"><div class="ak-attach-list">${chips}</div>${p.button ? button(p, p.button, " ak-ghost ak-sm ak-end") : ""}</div></div>`;
    },
  },
  voiceTrain: {
    group: "Giọng nói",
    name: "Luyện giọng theo bước",
    props: { title: "Luyện giọng gọi Assistant", items: "Assistant ơi, Hey Assistant, Thử gọi", step: 2, status: "Đang ghi lần 3/5", button: "Ghi lần tiếp", to: "", altTo: "" },
    range: { step: [1, 3] },
    render: (p) => {
      const steps = splitList(p.items);
      const current = Math.max(1, Math.min(steps.length, Number(p.step)));
      const stepper = steps
        .map((label, i) => {
          const cls = i + 1 < current ? " ak-done" : i + 1 === current ? " ak-now" : "";
          return `<div class="ak-ostep${cls}"><i>${i + 1 < current ? "✓" : i + 1}</i><span>${escapeHtml(label)}</span></div>`;
        })
        .join("");
      const rows = steps
        .map((label, i) => {
          const done = i + 1 < current ? 5 : i + 1 === current ? 2 : 0;
          const tone = done === 5 ? " ak-good" : "";
          const sub = i === steps.length - 1 ? "Gọi thử 5 lần, Assistant phải nhận ra cả 5" : `Nói rõ “${escapeHtml(label)}” 5 lần, cách nhau 2 giây`;
          return `<div class="ak-rl-row"><span class="ak-rl-icon${done === 5 ? "" : " ak-warn"}">${done === 5 ? AK_ICONS.check : AK_ICONS.mic}</span><div class="ak-rl-body"><div class="ak-rl-title"><span>${escapeHtml(label)}</span></div><div class="ak-rl-sub">${sub}</div><div class="ak-qtrack"><div class="ak-qfill${tone}" style="width:${done * 20}%"></div></div></div><div class="ak-rl-right"><b>${done}/5</b><span>${done === 5 ? "Xong" : done ? "Đang ghi" : "Chưa ghi"}</span></div></div>`;
        })
        .join("");
      return `<div class="ak-card ak-order"><div class="ak-order-top"><div><b>${escapeHtml(p.title)}</b><span>Mất khoảng 2 phút · Ngồi chỗ yên tĩnh, cách micro 30–50 cm</span></div><span class="ak-badge ak-accent">${escapeHtml(p.status)}</span></div><div class="ak-stepper" style="grid-template-columns:repeat(${Math.max(1, steps.length)},minmax(0,1fr))">${stepper}</div><div class="ak-card ak-rl">${rows}</div><div class="ak-voice-foot"><span class="ak-mute ak-small">Mẫu giọng chỉ dùng để nhận ra bạn, không gửi lên máy chủ.</span>${button(p, "Ghi lại lần trước", " ak-ghost ak-sm ak-end", "altTo")}${p.button ? button(p, p.button, " ak-sm") : ""}</div></div>`;
    },
  },
  voiceLog: {
    group: "Giọng nói",
    name: "Nhật ký trò chuyện",
    props: { rows: 4, mode: "", to: "" },
    render: (p) => {
      const count = Number(p.rows);
      if (p.mode === "Lịch sử") {
        const items = VOICE_HISTORY.slice(0, count);
        let lastGroup = "";
        const body = items
          .map(([group, title, preview, tag, tone, time]) => {
            const header = group !== lastGroup ? `<div class="ak-thread-group">${group}</div>` : "";
            lastGroup = group;
            return `${header}<div class="ak-thread-row"${go(p)}><span class="ak-rl-icon">${AK_ICONS.mic}</span><div class="ak-thread-body"><div class="ak-thread-title"><b>${title}</b><span class="ak-badge ${tone}">${tag}</span></div><div class="ak-thread-preview">${preview}</div></div><div class="ak-thread-right"><span class="ak-mute ak-small">${time}</span></div></div>`;
          })
          .join("");
        return `<div class="ak-card ak-threads">${body}</div>`;
      }
      const turns = VOICE_TURNS.slice(0, count)
        .map(([who, text, meta]) =>
          who === "User"
            ? `<div class="ak-msg ak-user"><div class="ak-bubble">${text}</div></div>`
            : `<div class="ak-msg ak-ai"><div class="ak-msg-av">B</div><div class="ak-bubble">${text}<div class="ak-bubble-meta"><span>${meta}</span><div class="ak-bubble-acts"><button type="button"${go(p)}>Nghe lại</button></div></div></div></div>`,
        )
        .join("");
      return `<div class="ak-bubbles">${turns}</div>`;
    },
  },

  /* ---------- Nhắn tin (2 khối) ---------- */
  dmList: {
    group: "Nhắn tin",
    name: "Danh sách đoạn chat",
    props: { rows: 5, mode: "", to: "", altTo: "" },
    render: (p) => {
      const search = p.mode === "Tìm";
      const rows = (search ? DM_FOUND : DM_THREADS).slice(0, Number(p.rows));
      const body = rows
        .map(([name, initials, preview, time, unread, tag], i) => {
          const right = `<span class="ak-mute ak-small">${time}</span>${unread ? `<span class="ak-badge ak-accent">${unread}</span>` : ""}`;
          const badge = tag ? `<span class="ak-badge${tag === "Đang online" ? " ak-good" : ""}">${tag}</span>` : "";
          return `<div class="ak-thread-row"${go(p, i === 1 && p.altTo ? "altTo" : "to")}><span class="ak-av ak-av-text">${initials}</span><div class="ak-thread-body"><div class="ak-thread-title"><b>${name}</b>${badge}</div><div class="ak-thread-preview">${preview}</div></div><div class="ak-thread-right">${right}</div></div>`;
        })
        .join("");
      const head = search ? `<div class="ak-thread-group">Tin nhắn khớp “slide” · 3 kết quả</div>` : `<div class="ak-thread-group">Đã ghim</div>`;
      return `<div class="ak-card ak-threads">${head}${body}</div>`;
    },
  },
  dmChat: {
    group: "Nhắn tin",
    name: "Khung chat",
    props: { mode: "", status: "Đã xem 21:14", ph: "Nhắn cho Minh Anh…", to: "", altTo: "" },
    render: (p) => {
      const group = p.mode === "Nhóm";
      const files = p.mode === "Ảnh & tệp";
      const failed = p.mode === "Lỗi gửi";
      const left = (av: string, text: string, meta = "") =>
        `<div class="ak-msg ak-ai"><div class="ak-msg-av">${av}</div><div class="ak-bubble">${text}${meta ? `<div class="ak-bubble-meta"><span>${meta}</span></div>` : ""}</div></div>`;
      const right = (text: string) => `<div class="ak-msg ak-user"><div class="ak-bubble">${text}</div></div>`;
      const note = (text: string) => `<div class="ak-msg ak-user"><span class="ak-mute ak-small">${text}</span></div>`;
      let body: string;
      if (group) {
        body = `${left("MA", "<b>Minh Anh</b><br>Mai 14:00 họp đồ án ở C205 nha cả nhóm.", "20:52 · 3 người đã xem")}${left("TK", "<b>Tuấn Kiệt</b><br>Ok, mình mang mạch đếm 4 bit đã cắm sẵn.")}${right("Mình làm phần báo cáo, tối nay gửi bản nháp lên nhóm.")}${note(`${escapeHtml(p.status)} · Minh Anh, Tuấn Kiệt`)}`;
      } else if (files) {
        body = `${left("MA", "Gửi bạn slide buổi 9 với ảnh bảng hôm nay nè.")}<div class="ak-msg ak-ai"><div class="ak-msg-av">MA</div><div class="ak-attach-list"><div class="ak-file-chip"><div class="ak-file-ext">PDF</div><div class="ak-file-info"><div class="ak-file-name">Slide-buoi-9-Do-thi.pdf</div><div class="ak-file-meta">3,2 MB · 42 trang</div></div></div><div class="ak-file-chip"><div class="ak-file-ext">JPG</div><div class="ak-file-info"><div class="ak-file-name">Anh-bang-27-11.jpg</div><div class="ak-file-meta">2,4 MB · Bấm để xem</div></div></div></div></div>${right("Cảm ơn nha, để mình tải về ôn luôn.")}<div class="ak-msg ak-user"><div class="ak-file-chip ak-uploading"><div class="ak-file-ext">DOCX</div><div class="ak-file-info"><div class="ak-file-name">Bao-cao-do-an-nhap.docx</div><div class="ak-file-meta">Đang gửi · 68%</div><div class="ak-prog-track"><div class="ak-prog-fill" style="width:68%"></div></div></div></div></div>`;
      } else {
        body = `${left("MA", "Tối nay bạn có ôn Toán rời rạc không? Mình kẹt bài đồ thị Euler.", "21:02")}${right("Có, 9 giờ mình nộp bài xong rồi gọi bạn nhé.")}${left("MA", "Oke, mình gửi trước câu 4 để bạn xem.", "21:05 · ♥ 1")}${right(failed ? "Câu 4 dùng định lý bậc chẵn là ra, để mình chụp lời giải." : "Câu 4 dùng định lý bậc chẵn là ra nè.")}${
          failed
            ? `<div class="ak-msg ak-user"><span class="ak-badge ak-bad">Chưa gửi được · Mất mạng</span>${button(p, "Gửi lại", " ak-ghost ak-sm", "altTo")}</div>`
            : note(escapeHtml(p.status))
        }`;
      }
      return `<div class="ak-bubbles"><div class="ak-thread-group">Hôm nay</div>${body}<div class="ak-card ak-composer"><div class="ak-composer-row"><button type="button" class="ak-mic-btn"${go(p)}>+ Ảnh/tệp</button><input class="ak-in" aria-label="Soạn tin nhắn" placeholder="${escapeHtml(p.ph)}"><button type="button" class="ak-btn">${AK_ICONS.send}</button></div></div></div>`;
    },
  },

  /* ---------- Lịch (3 khối) ---------- */
  weekCal: {
    group: "Lịch",
    name: "Lịch tuần",
    props: { title: "Tuần 48 · 23–29/11/2026", status: "Hôm nay", mode: "", to: "" },
    render: (p) => {
      const free = p.mode === "Ngày trống";
      const cells = WEEK_DAYS.map(([dow, d, events], i) => {
        const today = i === 4;
        const list = today && free ? [] : events;
        const evs = list.map(([time, label, cls]) => `<button type="button" class="ak-mcal-ev ${cls}"${go(p)}>${time} ${label}</button>`).join("");
        const hint = today && free ? `<span class="ak-mute ak-small">Trống cả ngày</span>` : "";
        return `<div class="ak-mcal-day${today ? " ak-today" : ""}"><span class="ak-mcal-num">${d}</span>${evs}${hint}</div>`;
      }).join("");
      const head = WEEK_DAYS.map(([dow]) => `<div>${dow}</div>`).join("");
      return `<div class="ak-card ak-clip ak-mcal"><div class="ak-mcal-top"><b class="ak-disp ak-mcal-title">${escapeHtml(p.title)}</b><span class="ak-btn ak-ghost ak-sm">‹</span><span class="ak-btn ak-ghost ak-sm">${escapeHtml(p.status)}</span><span class="ak-btn ak-ghost ak-sm">›</span><div class="ak-mcal-legend"><span><i class="ak-kb-dot ak-dot-acc"></i>Lịch học</span><span><i class="ak-kb-dot ak-dot-good"></i>Cá nhân</span><span><i class="ak-kb-dot ak-dot-warn"></i>Hạn nộp</span><span><i class="ak-kb-dot ak-dot-bad"></i>Trùng giờ</span></div></div><div class="ak-mcal-wk">${head}</div><div class="ak-mcal-grid">${cells}</div></div>`;
    },
  },
  eventDetail: {
    group: "Lịch",
    name: "Chi tiết sự kiện",
    props: { title: "Ôn thi cuối kỳ Toán rời rạc", status: "Thứ 6, 27/11 · 19:30 – 21:00", button: "Sửa sự kiện", to: "", altTo: "" },
    render: (p) => {
      const guests = [
        ["MA", "Minh Anh", "Đồng ý", "ak-good"],
        ["TK", "Tuấn Kiệt", "Chưa trả lời", "ak-warn"],
        ["NH", "Ngọc Hân", "Từ chối · bận đi làm", ""],
      ]
        .map(([av, name, rsvp, tone]) => `<div class="ak-bkc-item"><span class="ak-kb-av">${av}</span><div><b>${name}</b><span class="ak-badge ${tone}">${rsvp}</span></div></div>`)
        .join("");
      return `<div class="ak-bkc-grid"><div class="ak-card ak-bkc-card"><div class="ak-order-top"><div><b>${escapeHtml(p.title)}</b><span>${escapeHtml(p.status)}</span></div><span class="ak-badge ak-accent">Lịch học</span></div><div class="ak-bkc-details"><div class="ak-bkc-box"><span>Địa điểm</span><b>Thư viện tầng 3 · Phòng 302</b></div><div class="ak-bkc-box"><span>Nhắc trước</span><b>30 phút · Thông báo và Assistant</b></div><div class="ak-bkc-box"><span>Lặp lại</span><b>Không lặp</b></div><div class="ak-bkc-box"><span>Lịch</span><b>Học kỳ 2 · Google Calendar</b></div></div><div class="ak-bkc-note"><b>Ghi chú:</b> Làm lại đề giữa kỳ câu 3–5, mang theo slide buổi 9 về đồ thị Euler và Hamilton.</div><div class="ak-bkc-acts">${p.button ? button(p, p.button) : ""}${button(p, "Xoá sự kiện", " ak-ghost", "altTo")}<button type="button" class="ak-btn ak-ghost">Sao chép link mời</button></div></div><div class="ak-card ak-bkc-side"><b>Khách mời · 1/3 đồng ý</b><div class="ak-bkc-list">${guests}</div></div></div>`;
    },
  },
  agendaList: {
    group: "Lịch",
    name: "Lịch trình theo ngày",
    props: { rows: 4, mode: "", to: "", altTo: "" },
    range: { rows: [1, 4] },
    render: (p) => {
      const invites = p.mode === "Lời mời";
      const rows = (invites ? AGENDA_INVITES : AGENDA_ROWS).slice(0, Number(p.rows));
      return `<div class="ak-card ak-appts">${rows
        .map(([dow, day, today, title, time, place, tag, tone]) => {
          const acts = invites
            ? `${button(p, "Từ chối", " ak-ghost ak-sm", "altTo")}${button(p, "Đồng ý", " ak-sm")}`
            : `<span class="ak-badge ${tone}">${tag}</span>`;
          return `<div class="ak-appt-row"${invites ? "" : go(p)}><div class="ak-date-box${today ? " ak-today" : ""}"><small>${dow}</small><b>${day}</b></div><div class="ak-appt-info"><div class="ak-appt-top"><span class="ak-appt-title">${title}</span>${invites ? `<span class="ak-badge ${tone}">${tag}</span>` : ""}</div><div class="ak-appt-meta"><span>${AK_ICONS.clock} ${time}</span><span>${AK_ICONS.pin} ${place}</span></div></div><div class="ak-appt-acts">${acts}</div></div>`;
        })
        .join("")}</div>`;
    },
  },

  /* ---------- Hộp thư (3 khối) ---------- */
  mailList: {
    group: "Hộp thư",
    name: "Hộp thư hai cột",
    props: { title: "Hộp thư đến", rows: 5, mode: "", to: "", altTo: "" },
    render: (p) => {
      const empty = p.mode === "Trống";
      const search = p.mode === "Tìm";
      const folders = MAIL_FOLDERS.map(
        ([name, n, ic], i) => `<div class="ak-trow${i === 0 ? " ak-on" : ""}">${icon(ic)}<span>${name}</span><span class="ak-tcnt">${empty && i === 0 ? "0" : n}</span></div>`,
      ).join("");
      const mails = (search ? MAIL_ROWS.filter((m) => m[5]) : MAIL_ROWS).slice(0, Number(p.rows));
      const list = empty
        ? `<div class="ak-empty ak-empty-rich"><i>${AK_ICONS.checkLg}</i><b>Đã đọc hết thư</b><span class="ak-mute">Thư mới sẽ hiện ở đây. Thư quảng cáo tự vào mục Khuyến mãi.</span>${button(p, "Soạn thư", "", "altTo")}</div>`
        : mails
            .map(
              ([from, av, subject, preview, time, hit, unread]) =>
                `<div class="ak-thread-row"${go(p)}><span class="ak-kb-av">${av}</span><div class="ak-thread-body"><div class="ak-thread-title">${unread ? `<b>${from}</b><i class="ak-kb-dot ak-dot-acc"></i>` : `<span>${from}</span>`}</div><div class="ak-thread-preview">${unread ? `<b>${subject}</b>` : subject} · ${preview}</div></div><div class="ak-thread-right"><span class="ak-mute ak-small">${time}</span>${hit ? `<span class="ak-badge">Có tệp</span>` : ""}</div></div>`,
            )
            .join("");
      const crumb = search ? `<b>Kết quả cho “học kỳ 2”</b><span>· ${mails.length} thư</span>` : `<b>${escapeHtml(p.title)}</b><span>· ${empty ? 0 : 3} chưa đọc</span>`;
      return `<div class="ak-card ak-tree-wrap"><div class="ak-tree-pane"><div class="ak-tree-top"><span>Thư mục</span></div><div class="ak-tree-list">${folders}</div></div><div class="ak-tree-notes"><div class="ak-tree-notes-head"><div class="ak-crumb">${crumb}</div><span class="ak-mute ak-small">Mới nhất trước</span></div><div class="ak-threads">${list}</div></div></div>`;
    },
  },
  mailRead: {
    group: "Hộp thư",
    name: "Đọc thư",
    props: { title: "Lịch thi cuối kỳ học kỳ 2 năm học 2026", button: "Trả lời", to: "", altTo: "" },
    render: (p) =>
      `<div class="ak-card ak-bkc-card"><div class="ak-order-top"><div><b>${escapeHtml(p.title)}</b><span>Hộp thư đến · Trường</span></div><span class="ak-badge ak-warn">Quan trọng</span></div><div class="ak-driver"><span class="ak-av ak-av-text">PĐ</span><div><b>Phòng Đào tạo</b><span>daotao@school.example.edu → user@school.example.edu · Thứ 6, 27/11, 08:12</span></div></div><div class="ak-mute">Chào các bạn sinh viên,<br><br>Phòng Đào tạo gửi lịch thi cuối kỳ học kỳ 2. Môn <b>Toán rời rạc</b> thi lúc 09:00 ngày 15/12 tại giảng đường 310. Sinh viên mang thẻ và có mặt trước 15 phút. Mọi thắc mắc gửi trước ngày 05/12.</div><div class="ak-attach-list"><div class="ak-file-chip"><div class="ak-file-ext">PDF</div><div class="ak-file-info"><div class="ak-file-name">Lich-thi-HK2-2026.pdf</div><div class="ak-file-meta">412 KB</div></div></div><div class="ak-file-chip"><div class="ak-file-ext">XLSX</div><div class="ak-file-info"><div class="ak-file-name">Phong-thi-theo-lop.xlsx</div><div class="ak-file-meta">88 KB</div></div></div></div><div class="ak-bkc-acts">${p.button ? button(p, p.button) : ""}<button type="button" class="ak-btn ak-ghost">Chuyển tiếp</button>${button(p, "Thêm vào lịch", " ak-ghost", "altTo")}<button type="button" class="ak-btn ak-ghost">Lưu trữ</button></div></div>`,
  },
  mailCompose: {
    group: "Hộp thư",
    name: "Soạn thư",
    props: { status: "Đã lưu nháp lúc 21:05", button: "Gửi", to: "", alt: "Lưu nháp", altTo: "" },
    render: (p) =>
      `<div class="ak-card ak-form"><label class="ak-mute ak-small">Đến<div class="ak-attach-list"><span class="ak-chip ak-on">Phòng Đào tạo &lt;daotao@school.example.edu&gt;</span><span class="ak-chip">+ Cc</span></div></label><label class="ak-mute ak-small">Chủ đề<input class="ak-in" value="Xin đổi phòng thi môn Toán rời rạc" readonly></label><label class="ak-mute ak-small">Nội dung<textarea class="ak-in" rows="5" readonly>Kính gửi Phòng Đào tạo,&#10;Em là User, lớp K24. Ngày 15/12 em trùng lịch thi Đại số tuyến tính ở toà khác. Em xin được thi môn Toán rời rạc ở ca chiều.&#10;Em cảm ơn ạ.</textarea></label><div class="ak-attach-list"><div class="ak-file-chip"><div class="ak-file-ext">PDF</div><div class="ak-file-info"><div class="ak-file-name">Lich-thi-ca-nhan.pdf</div><div class="ak-file-meta">96 KB · Đã đính kèm</div></div></div><button type="button" class="ak-btn ak-ghost ak-sm">+ Đính kèm</button></div><div class="ak-voice-foot"><span class="ak-mute ak-small">${escapeHtml(p.status)}</span>${p.alt ? button(p, p.alt, " ak-ghost ak-end", "altTo") : ""}${p.button ? button(p, p.button, p.alt ? "" : " ak-end") : ""}</div></div>`,
  },

  /* ---------- Tệp (3 khối) ---------- */
  fileBrowser: {
    group: "Tệp",
    name: "Trình duyệt tệp",
    props: { title: "Tệp của tôi / Học kỳ 2 / Toán rời rạc", rows: 5, mode: "", to: "", altTo: "" },
    render: (p) => {
      const trash = p.mode === "Thùng rác";
      const empty = p.mode === "Trống";
      const tree = FILE_TREE.map(([name, depth, n, ic], i) => {
        const on = trash ? i === FILE_TREE.length - 1 : i === (empty ? 4 : 2);
        const count = empty && i === 4 ? "" : n;
        return `<div class="ak-trow${depth ? ` ak-indent-${depth}` : ""}${on ? " ak-on" : ""}">${icon(ic)}<span>${name}</span>${count ? `<span class="ak-tcnt">${count}</span>` : ""}</div>`;
      }).join("");
      const rows = (trash ? FILE_TRASH : FILE_ROWS).slice(0, Number(p.rows));
      const body = empty
        ? `<div class="ak-empty ak-empty-rich"><i>${AK_ICONS.folder}</i><b>Thư mục này chưa có tệp</b><span class="ak-mute">Kéo tệp từ máy vào đây hoặc bấm Tải lên. Tệp tối đa 2 GB.</span>${button(p, "Tải lên", "", "altTo")}</div>`
        : `<table class="ak-dt"><thead><tr><th>Tên</th><th>${trash ? "Xoá lúc" : "Chủ sở hữu"}</th><th>${trash ? "Tự xoá sau" : "Sửa lần cuối"}</th><th class="ak-num">Kích thước</th></tr></thead><tbody>${rows
            .map(
              ([ext, name, owner, when, size]) =>
                `<tr${go(p)}><td><span class="ak-dt-owner"><span class="ak-file-ext">${ext}</span><b>${name}</b></span></td><td class="ak-mute">${owner}</td><td class="ak-mute">${when}</td><td class="ak-num ak-mono">${size}</td></tr>`,
            )
            .join("")}</tbody></table>${trash ? `<div class="ak-dt-foot"><span>Tệp trong thùng rác tự xoá sau 30 ngày</span>${button(p, "Khôi phục mục chọn", " ak-ghost ak-sm")}</div>` : ""}`;
      return `<div class="ak-card ak-tree-wrap"><div class="ak-tree-pane"><div class="ak-tree-top"><span>Ổ của User</span></div><div class="ak-tree-list">${tree}</div><div class="ak-tree-sep"></div><div class="ak-mute ak-small">Đã dùng 13,8 / 15 GB</div><div class="ak-prog-track"><div class="ak-prog-fill ak-warn" style="width:92%"></div></div></div><div class="ak-tree-notes"><div class="ak-tree-notes-head"><div class="ak-crumb"><b>${escapeHtml(trash ? "Thùng rác" : p.title)}</b><span>· ${empty ? 0 : rows.length} mục</span></div><span class="ak-mute ak-small">Sắp xếp: Sửa gần nhất</span></div>${body}</div></div>`;
    },
  },
  filePreview: {
    group: "Tệp",
    name: "Xem trước & chia sẻ",
    props: { title: "De-cuong-on-tap-Toan-roi-rac.pdf", mode: "", button: "Chia sẻ", to: "", altTo: "" },
    render: (p) => {
      const share = p.mode === "Chia sẻ";
      const people = [
        ["H", "User (bạn)", "Chủ sở hữu"],
        ["MA", "Minh Anh · minhanh@school.example.edu", "Có thể sửa"],
        ["TK", "Tuấn Kiệt · kiet.t@school.example.edu", "Chỉ xem"],
      ]
        .map(([av, name, role]) => `<div class="ak-bkc-item"><span class="ak-kb-av">${av}</span><div><b>${name}</b>${role}</div></div>`)
        .join("");
      const sharePanel = `<div class="ak-search"><input class="ak-in" aria-label="Thêm người" placeholder="Thêm người bằng email hoặc tên…">${button(p, "Mời", " ak-ghost", "to")}</div><div class="ak-bkc-list">${people}</div><div class="ak-setrow"><span>Ai có link đều xem được</span><span class="ak-toggle ak-off"></span></div>`;
      const info = `<div class="ak-bkc-list"><div class="ak-bkc-item"><span class="ak-bkc-dot">${AK_ICONS.doc}</span><div><b>PDF · 1,8 MB · 12 trang</b>Trong Học kỳ 2 / Toán rời rạc</div></div><div class="ak-bkc-item"><span class="ak-bkc-dot">${AK_ICONS.clock}</span><div><b>Sửa 21:40 hôm qua</b>Minh Anh thêm 2 trang bài tập đồ thị</div></div></div>`;
      const page = `<div class="ak-card ak-bkc-card"><div class="ak-order-top"><div><b>${escapeHtml(p.title)}</b><span>Trang 1 / 12</span></div>${p.button ? button(p, p.button, " ak-sm", "altTo") : ""}</div><div class="ak-bkc-box"><b>Đề cương ôn tập · Chương 5: Đồ thị</b><div class="ak-stream-tail" aria-hidden="true"><i style="width:96%"></i><i style="width:88%"></i><i style="width:92%"></i><i style="width:64%"></i></div><b>Bài 1.</b> Chứng minh đồ thị liên thông có chu trình Euler khi và chỉ khi mọi đỉnh bậc chẵn.<div class="ak-stream-tail" aria-hidden="true"><i style="width:90%"></i><i style="width:76%"></i><i style="width:84%"></i></div></div><div class="ak-bkc-acts"><button type="button" class="ak-btn ak-ghost">Tải về</button><button type="button" class="ak-btn ak-ghost">Đổi tên</button><button type="button" class="ak-btn ak-ghost">Chuyển vào thùng rác</button></div></div>`;
      return `<div class="ak-bkc-grid">${page}<div class="ak-card ak-bkc-side"><b>${share ? "Chia sẻ với 2 người" : "Thông tin tệp"}</b>${share ? sharePanel : `${info}<b>Người có quyền</b><div class="ak-bkc-list">${people}</div>`}</div></div>`;
    },
  },
  uploadQueue: {
    group: "Tệp",
    name: "Hàng chờ tải lên",
    props: { count: 4, mode: "", button: "Huỷ tất cả", to: "", altTo: "" },
    render: (p) => {
      const full = p.mode === "Hết dung lượng";
      const items = UPLOAD_ITEMS.slice(0, Number(p.count))
        .map(([ext, name, size, pct, state]) => {
          const failed = full && pct < 100;
          const meta = failed ? `<span class="ak-badge ak-bad">Hết dung lượng</span>` : state === "Trùng tên" ? `<span class="ak-badge ak-warn">Trùng tên · Giữ cả hai?</span>` : `${size} · ${pct === 100 ? `<span class="ak-good-text">Xong</span>` : `${pct}%`}`;
          const bar = pct < 100 && !failed && state !== "Trùng tên" ? `<div class="ak-prog-track"><div class="ak-prog-fill" style="width:${pct}%"></div></div>` : "";
          return `<div class="ak-file-chip${bar ? " ak-uploading" : ""}"><div class="ak-file-ext">${ext}</div><div class="ak-file-info"><div class="ak-file-name">${name}</div><div class="ak-file-meta">${meta}</div>${bar}</div></div>`;
        })
        .join("");
      const head = full ? "Dừng tải: ổ còn 210 MB, cần thêm 1,2 GB" : "Đang tải 2 tệp · còn khoảng 40 giây";
      return `<div class="ak-card ak-attach"><div class="ak-attach-head"><div><b>${head}</b> <span class="ak-mute ak-small">vào Học kỳ 2 / Toán rời rạc</span></div>${p.button ? button(p, p.button, " ak-ghost ak-sm") : ""}</div><div class="ak-dropzone"${go(p, "altTo")}><b>Kéo thả thêm tệp vào đây</b> <span class="ak-mute">hoặc bấm để chọn từ máy · tối đa 2 GB mỗi tệp</span></div><div class="ak-attach-list">${items}</div></div>`;
    },
  },

  /* ---------- Du lịch (3 khối) ---------- */
  flightResults: {
    group: "Du lịch",
    name: "Tìm & chọn chuyến bay",
    props: { title: "Hà Nội (HAN), TP.HCM (SGN)", status: "Thứ 6, 18/12 · 4 người lớn", rows: 3, mode: "", button: "Chọn chuyến", to: "" },
    range: { rows: [1, 4] },
    render: (p) => {
      const [from = "", to = ""] = splitList(p.title);
      const route = `<div class="ak-route"><div class="ak-route-rail"><i></i><i></i><i></i></div><div><div><small>Từ</small><b>${escapeHtml(from)}</b></div><div><small>Đến</small><b>${escapeHtml(to)}</b></div></div><span class="ak-route-swap">${AK_ICONS.swap}</span></div>`;
      if (p.mode === "Tìm") {
        return `<div class="ak-card ak-ride">${route}<div class="ak-bkc-details"><div class="ak-bkc-box"><span>Ngày đi</span><b>Thứ 6, 18/12</b></div><div class="ak-bkc-box"><span>Ngày về</span><b>CN, 20/12</b></div><div class="ak-bkc-box"><span>Hành khách</span><b>4 người lớn</b></div><div class="ak-bkc-box"><span>Hạng ghế</span><b>Phổ thông</b></div></div>${p.button ? button(p, p.button, " ak-wide") : ""}</div>`;
      }
      const tiers = FLIGHTS.slice(0, Number(p.rows))
        .map(([airline, code, time, info, price, tag], i) => `<button type="button" class="ak-tier" data-pick="tier:${Math.min(i, 2)}"><span class="ak-tier-icon">${AK_ICONS.plane}</span><span class="ak-tier-info"><b>${time}</b><span>${airline} ${code} · ${info}</span></span><span class="ak-tier-price"><b>${price}</b><span>${tag}</span></span></button>`)
        .join("");
      const days = ["T5 17/12 · 1,49tr", "T6 18/12 · 1,29tr", "T7 19/12 · 1,62tr"].map((d, i) => `<span class="ak-chip${i === 1 ? " ak-on" : ""}">${d}</span>`).join("");
      return `<div class="ak-card ak-ride" data-picks="tier" data-tier="0"><div class="ak-order-top"><div><b>${escapeHtml(from)} → ${escapeHtml(to)}</b><span>${escapeHtml(p.status)}</span></div><span class="ak-badge">Rẻ nhất trước</span></div><div class="ak-attach-list">${days}</div>${tiers}<div class="ak-ride-pay"><span class="ak-mute ak-small">Giá/người, đã gồm thuế phí · 7 kg xách tay</span>${p.button ? button(p, p.button, " ak-sm") : ""}</div></div>`;
    },
  },
  boardingPass: {
    group: "Du lịch",
    name: "Thẻ lên máy bay",
    props: { title: "Vietnam Airlines · VN 213", step: 2, mode: "", button: "Thêm vào Ví", to: "" },
    range: { step: [1, 4] },
    render: (p) => {
      const late = p.mode === "Trễ";
      const steps = ["Check-in", "Qua an ninh", "Lên máy bay", "Cất cánh"];
      const current = Number(p.step);
      const stepper = steps
        .map((label, i) => {
          const cls = i + 1 < current ? " ak-done" : i + 1 === current ? " ak-now" : "";
          return `<div class="ak-ostep${cls}"><i>${i + 1 < current ? "✓" : i + 1}</i><span>${label}</span></div>`;
        })
        .join("");
      const qr = Array.from({ length: 49 }, (_, i) => ((i * 7 + (i % 5) * 3) % 4 < 2 || [0, 1, 7, 8, 5, 6, 12, 13, 35, 36, 42, 43].includes(i) ? `<rect x="${(i % 7) * 4}" y="${Math.floor(i / 7) * 4}" width="4" height="4"/>` : "")).join("");
      const boxes = [
        ["Hành khách", "NGUYEN MINH AN"],
        ["Ghế", "14A · Cửa sổ"],
        ["Cửa", late ? "D5 → D9" : "D5"],
        ["Lên máy bay", late ? "06:20 (trễ 45 phút)" : "05:35"],
      ]
        .map(([k, v]) => `<div class="ak-bkc-box"><span>${k}</span><b>${v}</b></div>`)
        .join("");
      const warn = late ? `<div class="ak-error"><div class="ak-err-copy"><b>Chuyến bay trễ 45 phút</b><span>Cất cánh dự kiến 07:00, đổi sang cửa D9. Mình sẽ báo nếu đổi tiếp.</span></div></div>` : "";
      return `<div class="ak-card ak-order"><div class="ak-order-top"><div><b>${escapeHtml(p.title)}</b><span>Thứ 6, 18/12 · Mã đặt chỗ K7QX2M</span></div><span class="ak-badge${late ? " ak-warn" : " ak-good"}">${late ? "Trễ 45 phút" : "Đúng giờ"}</span></div><div class="ak-route"><div class="ak-route-rail"><i></i><i></i><i></i></div><div><div><small>Hà Nội · Nội Bài T1</small><b>HAN ${late ? "07:00" : "06:15"}</b></div><div><small>TP.HCM · Tân Sơn Nhất T1</small><b>SGN ${late ? "09:05" : "08:20"}</b></div></div><span class="ak-mute ak-small">2g05</span></div>${warn}<div class="ak-bkc-details">${boxes}</div><div class="ak-stepper" style="grid-template-columns:repeat(4,minmax(0,1fr))">${stepper}</div><div class="ak-driver"><svg width="56" height="56" viewBox="0 0 28 28" fill="currentColor" aria-label="Mã QR lên máy bay">${qr}</svg><div><b>Đưa mã này ở cửa ${late ? "D9" : "D5"}</b><span>Mở được khi không có mạng</span></div></div><div class="ak-order-foot"><span>Hành lý ký gửi 23 kg · 1 kiện</span>${p.button ? `<b${go(p)}>${escapeHtml(p.button)}</b>` : ""}</div></div>`;
    },
  },
  itinerary: {
    group: "Du lịch",
    name: "Lịch trình chuyến đi",
    props: { title: "Sài Gòn 3 ngày 2 đêm", status: "18–20/12 · 4 người", rows: 5, to: "" },
    range: { rows: [1, 6] },
    render: (p) => {
      const days = ["Ngày 1 · 18/12", "Ngày 2 · 19/12", "Ngày 3 · 20/12"].map((d, i) => `<span class="ak-chip${i === 0 ? " ak-on" : ""}">${d}</span>`).join("");
      const rows = ITINERARY.slice(0, Number(p.rows))
        .map(
          ([ic, time, title, sub, tag, tone]) =>
            `<div class="ak-wlog-row"${go(p)}><span class="ak-wlog-icon${tone}">${icon(ic)}</span><div class="ak-wlog-info"><div class="ak-wlog-title"><span>${title}</span>${tag ? `<span class="ak-badge${tone}">${tag}</span>` : ""}</div><div class="ak-wlog-sub">${sub}</div></div><div class="ak-wlog-right"><b>${time}</b></div></div>`,
        )
        .join("");
      return `<div class="ak-card ak-rl"><div class="ak-rl-head"><div><b>${escapeHtml(p.title)}</b><div class="ak-mute ak-small">${escapeHtml(p.status)}</div></div><span class="ak-badge">Đã đặt 4/5</span></div><div class="ak-rl-row"><div class="ak-attach-list">${days}</div></div>${rows}</div>`;
    },
  },
} satisfies Record<string, BlockDef>;

export type BlockType = keyof typeof defs;
export const BLOCKS: Record<BlockType, BlockDef> = defs;
export const BLOCK_TYPES = Object.keys(BLOCKS) as BlockType[];

export function isBlockType(value: unknown): value is BlockType {
  return typeof value === "string" && Object.hasOwn(BLOCKS, value);
}

export function numberRange(type: BlockType, key: string): [number, number] {
  return BLOCKS[type].range?.[key] ?? NUMBER_RANGE[key] ?? [1, 6];
}

/** Keeps only the props the block declares, with the declared type and range; the rest fall back to defaults. */
export function sanitizeProps(type: BlockType, raw: unknown): BlockProps {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(
    Object.entries(BLOCKS[type].props).map(([key, fallback]) => {
      const value = Object.hasOwn(input, key) ? input[key] : undefined;
      if (typeof fallback === "number") {
        const [min, max] = numberRange(type, key);
        return [key, typeof value === "number" && Number.isFinite(value) ? Math.round(Math.max(min, Math.min(max, value))) : fallback];
      }
      return [key, typeof value === "string" ? value.slice(0, 200) : fallback];
    }),
  );
}

export function renderBlock(block: { type: BlockType; props: BlockProps }): string {
  return BLOCKS[block.type].render(sanitizeProps(block.type, block.props));
}
