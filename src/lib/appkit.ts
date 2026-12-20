/** App Kit: whole sample apps as data, the edits you can make to them, and the 4-layer prompt for one app. */
import { BLOCKS, isLinkProp, PROP_LABELS, renderBlock, sanitizeProps, type BlockProps, type BlockType, type IconName, type PropValue } from "./appkit-blocks";
import { NEUTRALS, themeLabel, type Theme } from "./appkit-theme";

export type Platform = "web" | "phone";
export type Layout = "side" | "top" | "phone";

export interface Block {
  type: BlockType;
  props: BlockProps;
}

export interface KitScreen {
  id: string;
  name: string;
  /** `false` for full-page screens (sign in, sign up) without navigation. */
  chrome: boolean;
  blocks: Block[];
}

export interface NavMeta {
  icon?: IconName;
  badge?: string;
  /** Red dot: the screen shows a problem. */
  alert?: boolean;
  /** Heading printed above this entry. */
  group?: string;
  /** Screen this entry opens, in kits whose entries do not follow the screen order (`current`). */
  to?: string;
}

/** Progress card at the foot of the sidebar. */
export interface ShellFoot {
  title: string;
  value: string;
  percent: number;
  note: string;
  /** Colour of the bar; the accent when absent. */
  tone?: "good" | "bad";
}

/** Product chrome of a kit; kits without it use the plain `Orbit` shell. Not editable, so never stored. */
export interface KitShell {
  brand: string;
  /** Icon or single letter inside the brand square. */
  mark: IconName | { letter: string };
  /** Same order as `nav`. */
  nav: NavMeta[];
  foot?: ShellFoot;
  /** Screens whose foot card differs. */
  footByScreen?: Record<string, ShellFoot>;
  /** Button at the right end of a top bar. */
  action?: { label: string; to: string };
  /** Card at the foot of the sidebar that opens the item being played. */
  now?: { title: string; sub: string; to: string };
  /** Which entry is highlighted on each screen; screens that are not listed highlight none. */
  current?: Record<string, number>;
}

export interface Kit {
  shell?: KitShell;
  id: string;
  name: string;
  category: string;
  platform: Platform;
  layout: Layout;
  /** Other names an agent may search with (English + Vietnamese): app type or screen. Read by mcp/search.mjs. */
  aliases: string[];
  /** One sentence: when to pick this kit. Shown by the catalog MCP. */
  useWhen: string;
  /** Base kits (`base-web`, `base-phone`) whose shared screens `ui_kit` appends after this kit's own. */
  uses?: string[];
  nav: string[];
  screens: KitScreen[];
}

export function createBlock(type: BlockType, props: BlockProps = {}): Block {
  return { type, props: sanitizeProps(type, { ...BLOCKS[type].props, ...props }) };
}

const b = createBlock;
const screen = (id: string, name: string, blocks: Block[], chrome = true): KitScreen => ({ id, name, chrome, blocks });


/** Screens every app needs, shared by `uses`. `web` keeps the app chrome on signed-in screens. */
function baseScreens(platform: Platform): KitScreen[] {
  const phone = platform === "phone";
  const list = { title: "Danh sách", button: "" };
  return [
    phone
      ? screen("onboarding", "Giới thiệu lần đầu", [
          b("onboarding", { mode: "Ứng dụng", title: "Mọi việc hằng ngày trong một app", sub: "Ba bước ngắn để app hợp với bạn.", items: "Nhắc mỗi sáng, Nhắc khi đến hạn, Không nhắc", cta: "Tiếp tục", button: "Tạo tài khoản", to: "register", altTo: "login" }),
        ], false)
      : screen("onboarding", "Giới thiệu lần đầu", [
          b("hero", { title: "Mọi việc hằng ngày, gọn trong một chỗ.", sub: "Miễn phí, không cần thẻ.", cta: "Tạo tài khoản", to: "register" }),
          b("feats"),
        ], false),
    screen("login", "Đăng nhập", [b("login", { to: "profile", alt: "Tạo tài khoản", altTo: "register", forgotTo: "forgot" })], false),
    screen("register", "Đăng ký", [
      b("head", { title: "Tạo tài khoản", sub: "Miễn phí, mất chưa tới 1 phút", button: "" }),
      b("form", { mode: phone ? "" : "Đăng ký", fields: "Họ tên, Email, Mật khẩu (từ 8 ký tự)", button: "Tạo tài khoản", to: "profile", alt: "Đã có tài khoản", altTo: "login" }),
    ], false),
    screen("forgot", "Quên mật khẩu", [
      b("head", { title: "Quên mật khẩu", sub: "Nhập email đã đăng ký, mình gửi link đặt lại.", button: "" }),
      b("form", { mode: phone ? "" : "Quên mật khẩu", fields: "Email", button: "Gửi link đặt lại", to: "login", alt: "Quay lại đăng nhập", altTo: "login" }),
      b("banner", { icon: "clock", text: "Link dùng được trong 30 phút.", button: "" }),
    ], false),
    screen("profile", "Hồ sơ", [
      b("head", { title: "Hồ sơ", button: "Cài đặt", variant: "ghost", to: "settings" }),
      b("profile", { title: "Minh An", sub: "user@example.com · Gói miễn phí", badge: "Free" }),
      b("form", { mode: "Hồ sơ", fields: "Tên hiển thị, Email, Số điện thoại", button: "Lưu" }),
      b("banner", { icon: "crown", text: "Lên Pro để đồng bộ không giới hạn", button: "Xem gói", to: "paywall" }),
    ]),
    screen("settings", "Cài đặt", [
      b("head", { title: "Cài đặt", button: "Đăng xuất", variant: "ghost", to: "login" }),
      b("banner", { icon: "chime", text: "Thông báo và giờ yên lặng", sub: "Đang yên lặng 22:00 – 07:00", button: "Mở", to: "notify" }),
      b("settings", { mode: "Tài khoản" }),
    ]),
    screen("notify", "Thông báo", [
      b("head", { title: "Thông báo", sub: "Giờ yên lặng 22:00 – 07:00", button: "Xong", variant: "ghost", to: "settings" }),
      b("settings", { mode: "Thông báo" }),
      b("form", { mode: "Giờ yên lặng", fields: "Bắt đầu yên lặng, Kết thúc", button: "Lưu giờ yên lặng" }),
      b("list", { mode: "Thông báo", title: "Gần đây", rows: 3, to: "paywall" }),
    ]),
    phone
      ? screen("paywall", "Trả phí", [
          b("paywall", { title: "Nâng cấp Orbit Pro", sub: "Dùng thử 7 ngày, huỷ lúc nào cũng được.", items: "Đồng bộ mọi máy, Sao lưu mỗi ngày, Giao diện riêng, Không quảng cáo", cta: "Dùng thử 7 ngày miễn phí", to: "profile", backTo: "profile", altTo: "profile" }),
        ], false)
      : screen("paywall", "Trả phí", [
          b("head", { title: "Gói và thanh toán", sub: "Đang dùng gói Cá nhân · miễn phí", button: "" }),
          b("price"),
          b("banner", { icon: "shield", text: "Huỷ trước ngày gia hạn thì không bị trừ tiền.", button: "" }),
        ]),
    screen("empty", "Trạng thái trống", [b("head", list), b("empty", { icon: "folder", text: "Chưa có mục nào", sub: "Tạo mục đầu tiên hoặc nhập từ tệp.", button: "+ Tạo mục đầu tiên", to: "loading" })]),
    screen("loading", "Trạng thái đang tải", [b("head", { ...list, badge: "Đang tải", tone: "cam" }), b("skeleton", { label: "Đang tải danh sách…" })]),
    screen("error", "Trạng thái lỗi", [
      b("head", list),
      b("error", { icon: "alert", title: "Không tải được dữ liệu", sub: "Máy chủ đang bận, dữ liệu vẫn an toàn.", button: "Thử lại", to: "loading" }),
    ]),
    screen("offline", "Trạng thái mất mạng", [
      b("head", { ...list, badge: "Ngoại tuyến", tone: "đỏ" }),
      b("error", { icon: "wifiOff", title: "Bạn đang ngoại tuyến", sub: "Thay đổi lưu trên máy, tự đồng bộ khi có mạng.", button: "Thử kết nối lại", to: "loading" }),
      b("list", { mode: "Chờ đồng bộ", rows: 2 }),
    ]),
  ];
}

const BASE_ALIASES = ["login", "sign up", "forgot password", "user profile", "account settings", "notification settings", "quiet hours", "paywall", "màn nền tảng", "đăng ký", "quên mật khẩu", "giờ yên lặng"];
const BASE_CURRENT = { profile: 0, settings: 1, notify: 2, paywall: 3 };

export const KITS: Kit[] = [
  {
    id: "saas", name: "SaaS dashboard", category: "Web app", platform: "web", layout: "side",
    aliases: ["admin dashboard", "saas app", "web app", "b2b tool", "project list", "account settings", "trang quản trị", "ứng dụng web", "bảng điều khiển"],
    useWhen: "Web app có đăng nhập, trang tổng quan số liệu, danh sách, trang chi tiết và cài đặt.",
    uses: ["base-web"],
    nav: ["Tổng quan", "Dự án", "Khách hàng", "Cài đặt"],
    screens: [
      screen("login", "Đăng nhập", [b("login", { to: "dash" })], false),
      screen("dash", "Tổng quan", [b("head", { to: "list" }), b("kpis"), b("chart"), b("table", { rows: 3, to: "detail" })]),
      screen("list", "Dự án", [b("head", { title: "Dự án", to: "detail" }), b("search"), b("tabs"), b("table", { to: "detail" })]),
      screen("detail", "Chi tiết", [b("head", { title: "Orbit Web", button: "Lưu", to: "list" }), b("form", { fields: "Tên, Mô tả, Thành viên", to: "list" }), b("chart")]),
      screen("settings", "Cài đặt", [b("head", { title: "Cài đặt", button: "" }), b("profile"), b("settings")]),
    ],
  },
  {
    id: "shop", name: "Cửa hàng online", category: "Thương mại", platform: "web", layout: "top",
    aliases: ["ecommerce", "online store", "web shop", "product catalog", "product page", "checkout", "cửa hàng online", "bán hàng", "trang sản phẩm"],
    useWhen: "Website bán hàng: trang chủ, danh mục, trang sản phẩm, giỏ hàng và đặt hàng xong.",
    nav: ["Nam", "Nữ", "Phụ kiện", "Giảm giá"],
    screens: [
      screen("home", "Trang chủ", [b("hero", { title: "Đồ chạy bộ cho mùa mới", sub: "Nhẹ hơn, bền hơn, giao trong 2 giờ.", cta: "Mua ngay", to: "cat" }), b("cards", { cols: 3, to: "pd" })]),
      screen("cat", "Danh mục", [b("head", { title: "Tất cả sản phẩm", button: "" }), b("tabs", { items: "Mới nhất, Bán chạy, Giá tốt" }), b("cards", { cols: 3, to: "pd" })]),
      screen("pd", "Sản phẩm", [b("pd", { to: "cart" }), b("quote")]),
      screen("cart", "Giỏ hàng", [b("head", { title: "Giỏ hàng", button: "" }), b("cart", { to: "done" })]),
      screen("done", "Đặt xong", [b("empty", { text: "Đặt hàng thành công!", button: "Tiếp tục mua", to: "home" })]),
    ],
  },
  {
    id: "shopm", name: "Cửa hàng (app)", category: "Thương mại", platform: "phone", layout: "phone",
    aliases: ["shopping app", "mobile shop", "ecommerce app", "product detail", "cart", "mua sắm", "app bán hàng", "giỏ hàng"],
    useWhen: "App mua sắm trên điện thoại: trang chủ, sản phẩm, giỏ hàng và trang tài khoản.",
    uses: ["base-phone"],
    nav: ["Trang chủ", "Tìm", "Giỏ", "Tôi"],
    screens: [
      screen("home", "Trang chủ", [b("search", { ph: "Tìm sản phẩm…" }), b("banner", { text: "Giảm 20% đơn đầu" }), b("cards", { cols: 2, to: "pd" })]),
      screen("pd", "Sản phẩm", [b("pd", { to: "cart" })]),
      screen("cart", "Giỏ hàng", [b("head", { title: "Giỏ hàng", button: "" }), b("cart", { to: "home" })]),
      screen("me", "Tôi", [b("profile"), b("settings")]),
    ],
  },
  {
    id: "social", name: "Mạng xã hội", category: "Cộng đồng", platform: "phone", layout: "phone",
    aliases: ["social network", "social media app", "news feed", "direct messages", "user profile", "follow", "mạng xã hội", "bảng tin", "trang cá nhân"],
    useWhen: "App mạng xã hội trên điện thoại: bảng tin, tin nhắn riêng và trang cá nhân.",
    uses: ["base-phone"],
    nav: ["Bảng tin", "Khám phá", "Tin nhắn", "Tôi"],
    screens: [
      screen("feed", "Bảng tin", [b("tabs", { items: "Theo dõi, Dành cho bạn" }), b("post"), b("post")]),
      screen("msg", "Tin nhắn", [b("head", { title: "Tin nhắn", button: "" }), b("search"), b("list", { rows: 5 })]),
      screen("me", "Hồ sơ", [b("profile"), b("tabs", { items: "Bài viết, Ảnh, Đã lưu" }), b("post")]),
    ],
  },
  {
    id: "habit", name: "App thói quen", category: "Công cụ", platform: "phone", layout: "phone",
    aliases: ["habit tracker", "streak", "daily goals", "routine", "reminder", "thói quen", "mục tiêu hằng ngày", "chuỗi ngày"],
    useWhen: "App theo dõi thói quen hằng ngày có chuỗi ngày, chi tiết, thêm thói quen và màn lần đầu.",
    uses: ["base-phone"],
    nav: ["Hôm nay", "Thống kê", "Hồ sơ"],
    screens: [
      screen("today", "Hôm nay", [b("head", { title: "Hôm nay", button: "+", to: "add" }), b("week"), b("habits", { to: "detail" })]),
      screen("detail", "Chi tiết", [b("head", { title: "Đọc sách", button: "" }), b("chart"), b("settings")]),
      screen("add", "Thêm thói quen", [b("head", { title: "Thói quen mới", button: "" }), b("form", { fields: "Tên, Lặp lại, Nhắc lúc", to: "today" })]),
      screen("empty", "Lần đầu (trống)", [b("head", { title: "Hôm nay", button: "" }), b("empty", { text: "Chưa có thói quen", button: "+ Thêm", to: "add" })]),
    ],
  },
  {
    id: "bank", name: "Ví / ngân hàng", category: "Tài chính", platform: "phone", layout: "phone",
    aliases: ["banking app", "fintech", "wallet", "e-wallet", "account balance", "money transfer", "transaction history", "ví điện tử", "ngân hàng", "chuyển tiền"],
    useWhen: "App ví hoặc ngân hàng: số dư, lịch sử giao dịch và màn mất kết nối.",
    uses: ["base-phone"],
    nav: ["Trang chủ", "Lịch sử", "Thẻ", "Tôi"],
    screens: [
      screen("home", "Trang chủ", [b("balance"), b("kpis", { count: 2 }), b("list", { rows: 4, to: "tx" })]),
      screen("tx", "Giao dịch", [b("head", { title: "Chi tiết giao dịch", button: "" }), b("cart", { to: "home" })]),
      screen("err", "Mất kết nối", [b("balance"), b("error")]),
    ],
  },
  {
    id: "landing", name: "Landing sản phẩm", category: "Marketing", platform: "web", layout: "top",
    aliases: ["product landing page", "marketing site", "homepage", "hero section", "features section", "pricing section", "trang giới thiệu sản phẩm", "trang đích"],
    useWhen: "Trang giới thiệu một sản phẩm: hero, tính năng, cảm nhận khách, bảng giá và đăng ký.",
    nav: ["Tính năng", "Bảng giá", "Khách hàng"],
    screens: [
      screen("page", "Trang chủ (cuộn)", [b("hero", { to: "signup" }), b("feats"), b("quote"), b("price"), b("foot")]),
      screen("signup", "Đăng ký", [b("login", { title: "Tạo tài khoản", to: "page" })], false),
    ],
  },
  {
    id: "landing-saas", name: "Landing SaaS", category: "Marketing", platform: "web", layout: "top",
    aliases: ["saas landing page", "startup website", "pricing", "faq", "mega menu", "logo cloud", "mobile menu", "trang chủ saas", "bảng giá"],
    useWhen: "Trang chủ SaaS đầy đủ: thanh thông báo, menu lớn, logo khách, bảng giá, FAQ và menu điện thoại.",
    nav: ["Trang chủ", "Menu điện thoại", "Đăng ký"],
    screens: [
      screen("page", "Trang chủ (cuộn)", [b("announce"), b("navMega", { to: "signup" }), b("hero", { to: "signup" }), b("logos"), b("feats"), b("price"), b("faq"), b("ctaBand", { to: "signup" }), b("foot")], false),
      screen("menu", "Menu điện thoại", [b("navMobile", { to: "signup" })], false),
      screen("signup", "Đăng ký", [b("login", { title: "Tạo tài khoản", to: "page" })], false),
    ],
  },
  {
    id: "docs", name: "Blog / tài liệu", category: "Nội dung", platform: "web", layout: "side",
    aliases: ["documentation", "docs site", "blog", "article", "knowledge base", "document reader", "reading view", "tài liệu", "bài viết", "đọc tài liệu"],
    useWhen: "Trang đọc tài liệu hoặc blog: danh sách bài và màn đọc một bài dài.",
    uses: ["base-web"],
    nav: ["Bắt đầu", "Hướng dẫn", "API", "Thay đổi"],
    screens: [
      screen("post", "Bài viết", [b("article")]),
      screen("index", "Danh sách bài", [b("head", { title: "Hướng dẫn", button: "" }), b("search"), b("list", { rows: 5, to: "post" })]),
    ],
  },
  {
    id: "chat", name: "Chat AI", category: "Trợ lý AI", platform: "web", layout: "side",
    aliases: ["ai chat", "chatbot", "ai assistant", "chatgpt", "llm chat", "voice input", "streaming answer", "trợ lý ai", "hỏi đáp", "chat ai"],
    useWhen: "Giao diện chat với AI: chat mới, câu trả lời đang stream, danh sách hội thoại, đính kèm tệp, giọng nói và lỗi mạng.",
    uses: ["base-web"],
    nav: ["Chat mới", "Đang trả lời", "Hội thoại", "Tệp & Giọng nói"],
    screens: [
      screen("new", "Chat mới (trống)", [
        b("head", { title: "Chat mới", badge: "Orbit 4.5 · Nhanh", button: "Lịch sử", to: "threads" }),
        b("empty", { text: "Bạn muốn hỏi gì hôm nay?", sub: "Gõ câu hỏi, đính kèm PDF/ảnh hoặc nói trực tiếp.", button: "Tóm tắt báo cáo Q4", to: "chat" }),
        b("chatAttach", { count: 1, to: "voice" }),
        b("chatVoice", { to: "chat" }),
      ]),
      screen("chat", "Đang trả lời (stream)", [
        b("head", { title: "Tóm tắt báo cáo Q4", badge: "Đang kết nối", button: "+ Chat mới", to: "new" }),
        b("chatBubbles", { rows: 2, to: "voice" }),
        b("chatAttach", { count: 2, to: "voice" }),
        b("chatStream", { to: "error" }),
        b("chatVoice", { ph: "Hỏi tiếp về báo cáo hoặc bấm micro…", to: "chat" }),
      ]),
      screen("threads", "Danh sách hội thoại", [
        b("head", { title: "Danh sách hội thoại", badge: "12 cuộc trò chuyện", button: "+ Chat mới", to: "new" }),
        b("search", { ph: "Tìm theo tiêu đề, tin nhắn hoặc tệp…" }),
        b("tabs", { items: "Tất cả (12), Đã ghim (2), Có tệp (5), Giọng nói (3)" }),
        b("chatThreads", { rows: 5, to: "chat" }),
      ]),
      screen("voice", "Đính kèm & Giọng nói", [
        b("head", { title: "Ghi chú họp sản phẩm", badge: "Tệp & Giọng nói", button: "Về đoạn chat", to: "chat" }),
        b("chatBubbles", { rows: 1, text: "Thả tài liệu cần đối chiếu rồi bấm micro nói yêu cầu." }),
        b("chatAttach", { count: 3, button: "+ Thêm tệp", to: "voice" }),
        b("chatVoice", { status: "Đang ghi âm · 00:14", button: "Dừng & Gửi ngay", to: "chat" }),
      ]),
      screen("error", "Mất kết nối (lỗi)", [
        b("head", { title: "Phân tích mã nguồn API", badge: "Mất kết nối", button: "+ Chat mới", to: "new" }),
        b("chatBubbles", { rows: 1, text: "Kiểm tra lý do endpoint /api/orders trả về lỗi 504." }),
        b("error", { title: "Không nhận được phản hồi từ AI", sub: "Mạng chập chờn hoặc quá tải. Tin nhắn bạn vừa gửi vẫn được giữ nguyên.", button: "Thử lại", to: "chat" }),
        b("skeleton", { label: "Đang khôi phục lịch sử hội thoại cũ hơn…" }),
        b("chatVoice", { ph: "Soạn nháp câu hỏi tiếp theo…", button: "Gửi lại", to: "chat" }),
      ]),
    ],
  },
  {
    id: "study", name: "Học tập", category: "Giáo dục", platform: "web", layout: "side",
    aliases: ["study app", "learning app", "e-learning", "course", "lms", "flashcards", "spaced repetition", "weekly review", "mock exam", "học tập", "ôn thi", "khoá học"],
    useWhen: "App học và ôn thi: tổng quan tuần, flashcard, quiz, đề thi thử, tiến độ môn và kết quả.",
    uses: ["base-web"],
    nav: ["Tổng quan", "Flashcard", "Luyện Quiz", "Đề thi thử", "Tiến độ môn"],
    screens: [
      screen("overview", "Tổng quan", [
        b("head", { title: "Học tập hôm nay", button: "Ôn nhanh 12 thẻ", to: "flashcard" }),
        b("timer", { to: "flashcard" }),
        b("subjects", { count: 4, to: "flashcard" }),
        b("week"),
      ]),
      screen("flashcard", "Flashcard", [
        b("head", { title: "Flashcard · Cấu trúc dữ liệu", button: "Luyện Quiz", to: "quiz" }),
        b("tabs", { items: "Cần ôn (12), Đã thuộc (34), Đánh dấu khó (0)" }),
        b("flashcard", { to: "quiz" }),
      ]),
      screen("quiz", "Luyện Quiz", [
        b("head", { title: "Luyện Quiz · Giải tích 1", button: "Vào đề thi thử", to: "exam" }),
        b("quiz", { to: "exam" }),
      ]),
      screen("exam", "Đề thi thử", [
        b("head", { title: "Đề thi thử · Giữa kỳ CTDL", button: "Nộp bài (14/20)", to: "result" }),
        b("timer", { mode: "Đếm ngược 60p", title: "Mã đề CTDL-2026-04", button: "Tạm dừng" }),
        b("exam", { to: "result" }),
      ]),
      screen("progress", "Tiến độ môn", [
        b("head", { title: "Tiến độ theo môn", button: "Làm đề thi thử", to: "exam" }),
        b("kpis", { count: 4 }),
        b("subjects", { count: 4, to: "flashcard" }),
        b("chart"),
      ]),
      screen("result", "Kết quả thi", [
        b("head", { title: "Kết quả · Giữa kỳ CTDL", button: "Ôn lại 3 câu sai", to: "flashcard" }),
        b("kpis", { count: 4 }),
        b("table", { rows: 3, to: "flashcard" }),
      ]),
      screen("states", "Trống · Tải · Lỗi", [
        b("head", { title: "Trạng thái học tập", badge: "Trống · Tải · Lỗi", button: "Về Tổng quan", to: "overview" }),
        b("error", { title: "Không nộp được bài thi", sub: "Mạng chập chờn. Toàn bộ 14 đáp án đã lưu tạm an toàn trên máy.", button: "Thử nộp lại", to: "exam" }),
        b("skeleton", { label: "Đang tải bộ câu hỏi Giải tích 1 (10 câu)…" }),
        b("empty", { text: "Bạn đã ôn hết thẻ cần nhớ hôm nay", sub: "Không còn thẻ nào cần lặp lại. Sang Luyện Quiz hoặc tạo thẻ mới.", button: "Luyện Quiz ngay", to: "quiz" }),
      ]),
    ],
  },
  {
    id: "agent", name: "Điều phối agent", category: "Công cụ", platform: "web", layout: "side",
    aliases: ["ai agents", "coding agent", "agent orchestration", "developer tool", "professional tool", "devops console", "approval queue", "điều phối agent", "công cụ chuyên nghiệp", "giám sát phiên"],
    useWhen: "Bảng điều khiển công cụ chuyên nghiệp cho nhiều agent hoặc tiến trình: phiên chạy, duyệt lệnh, nhật ký, diff và hạn mức.",
    uses: ["base-web"],
    nav: ["Tổng quan", "Chi tiết phiên", "Hộp duyệt lệnh", "Nhật ký & Diff", "Hạn mức & Máy", "Trống · Tải · Lỗi"],
    screens: [
      screen("overview", "Tổng quan", [
        b("head", { title: "Điều phối agent", badge: "3 phiên hoạt động", button: "+ Giao việc mới", to: "states" }),
        b("kpis", { count: 4 }),
        b("sessions", { cols: 3, to: "session" }),
        b("approval", { to: "approvals" }),
        b("quota", { count: 3, to: "quota" }),
      ]),
      screen("session", "Chi tiết phiên", [
        b("head", { title: "claude-1", badge: "Đang chạy · 12p", button: "Xem diff (3 tệp)", to: "logs" }),
        b("tabs", { items: "Terminal, Nhật ký (18), Tệp thay đổi (3), Hạn mức phiên" }),
        b("approval", { to: "approvals" }),
        b("terminal", { rows: 5 }),
        b("agentLog", { title: "Nhật ký gần đây", rows: 3, to: "logs" }),
      ]),
      screen("approvals", "Hộp duyệt lệnh", [
        b("head", { title: "Hộp duyệt lệnh", badge: "2 lệnh đang chờ", button: "Duyệt lệnh an toàn", to: "session" }),
        b("tabs", { items: "Chờ duyệt (2), Đã duyệt (14), Đã từ chối (1)" }),
        b("approval", { title: "codex-2 · fix/api-rate-limit", risk: "Rủi ro cao", text: "git push origin fix/api-rate-limit --force-with-lease", button: "Từ chối lệnh", to: "overview" }),
        b("approval", { title: "claude-1 · feat/queue-dashboard", risk: "Cần xác nhận", text: "rm -rf .next/cache && npx tsc --noEmit && npm run build", button: "Cho phép chạy", to: "session" }),
        b("skeleton", { label: "copilot-3 · Đang xác minh đầu ra npm run lint…" }),
      ]),
      screen("logs", "Nhật ký & Diff", [
        b("head", { title: "Nhật ký & So sánh mã", badge: "3 tệp · +42 −5", button: "Duyệt thay đổi", to: "approvals" }),
        b("search", { ph: "Tìm theo agent, tệp hoặc mã lỗi…" }),
        b("diff", { to: "approvals" }),
        b("agentLog", { rows: 5, to: "session" }),
      ]),
      screen("quota", "Hạn mức & Máy", [
        b("head", { title: "Hạn mức gói AI & Máy chạy", button: "Kiểm tra kết nối", to: "states" }),
        b("banner", { text: "Codex đã dùng 78% hạn mức 5 giờ — tự dừng ở mốc 80%." }),
        b("quota", { count: 4 }),
        b("table", { rows: 4, to: "session" }),
      ]),
      screen("states", "Trống · Tải · Lỗi", [
        b("head", { title: "Phiên làm việc", badge: "Lỗi · Tải · Trống", button: "Về Tổng quan", to: "overview" }),
        b("error", { title: "Mất kết nối tới máy phụ node-02", sub: "api-proxy không phản hồi sau 10 giây. Các phiên cục bộ vẫn giữ nguyên.", button: "Thử kết nối lại", to: "overview" }),
        b("skeleton", { label: "Đang tải luồng terminal và đồng bộ git worktree…" }),
        b("empty", { text: "Chưa có phiên agent nào đang chạy", sub: "Chọn kho mã nguồn, tạo worktree riêng và giao nhiệm vụ đầu tiên.", button: "+ Giao việc đầu tiên", to: "overview" }),
      ]),
    ],
  },
  {
    id: "transcript", name: "Ghi âm và phụ đề", category: "Âm thanh", platform: "web", layout: "side",
    aliases: ["live transcript", "subtitles", "captions", "speech to text", "lecture recording", "record button", "audio recorder", "meeting notes", "ghi âm", "phụ đề", "chép lời", "ghi bài giảng"],
    useWhen: "App ghi âm và phụ đề trực tiếp: nút ghi, sóng âm, phụ đề hai ngôn ngữ, thư viện buổi ghi, tóm tắt và lỗi micro.",
    uses: ["base-web"],
    nav: ["Ghi trực tiếp", "Thư viện", "Chi tiết bản ghi", "Tóm tắt & Ghi chú", "Lần đầu (trống)", "Lỗi & Khôi phục"],
    screens: [
      screen("live", "Ghi trực tiếp", [
        b("head", { title: "Bài giảng tuần 9 · Hệ phân tán", badge: "Đang ghi · EN → VI", button: "Xem tóm tắt", to: "summary" }),
        b("waveform"),
        b("bilingual", { rows: 4, to: "detail" }),
        b("recbar", { to: "detail" }),
      ]),
      screen("library", "Thư viện buổi ghi", [
        b("head", { title: "Thư viện buổi ghi", badge: "24 buổi đã lưu", button: "+ Ghi buổi mới", to: "live" }),
        b("search", { ph: "Tìm theo tiêu đề buổi ghi, người nói hoặc phụ đề…" }),
        b("tabs", { items: "Tất cả (24), Bài giảng (14), Họp nhóm (7), Đã gắn sao (3)" }),
        b("kpis", { count: 3 }),
        b("table", { rows: 4, to: "detail" }),
      ]),
      screen("detail", "Chi tiết bản ghi", [
        b("head", { title: "Bài giảng tuần 9 · Hệ phân tán", badge: "48:15 · EN → VI", button: "Mở tóm tắt đầy đủ", to: "summary" }),
        b("waveform", { mode: "Phát lại · 1.25×", title: "4 mốc đánh dấu · 2 người nói", status: "12:40 / 48:15" }),
        b("summary", { count: 3, to: "summary" }),
        b("bilingual", { rows: 3, to: "summary" }),
      ]),
      screen("summary", "Tóm tắt & Ghi chú", [
        b("head", { title: "Tóm tắt & Ghi chú", badge: "Bài giảng tuần 9", button: "Về bản ghi gốc", to: "detail" }),
        b("tabs", { items: "Tóm tắt đầy đủ, Thuật ngữ (12), Việc cần làm (3), Xuất SRT" }),
        b("summary", { title: "Nội dung cốt lõi · Hệ phân tán tuần 9", count: 4, button: "Sao chép Markdown", to: "detail" }),
        b("skeleton", { label: "Đang tạo 5 câu hỏi ôn tập và trích xuất phụ đề .SRT…" }),
      ]),
      screen("empty", "Lần đầu (trống)", [
        b("head", { title: "Ghi âm và phụ đề", badge: "Chưa có buổi ghi", button: "Xem thư viện mẫu", to: "library" }),
        b("empty", { text: "Chưa có buổi ghi nào", sub: "Chọn micro hoặc âm thanh hệ thống rồi bấm Bắt đầu ghi.", button: "Bắt đầu ghi buổi đầu tiên", to: "live" }),
        b("recbar", { status: "Sẵn sàng", title: "Micro USB (-42 dB)", button: "Bắt đầu ghi", to: "live" }),
      ]),
      screen("error", "Lỗi & Khôi phục", [
        b("head", { title: "Ghi trực tiếp · Gián đoạn", badge: "Ngắt kết nối", button: "Quay lại ghi trực tiếp", to: "live" }),
        b("error", { title: "Không truy cập được micro và máy chủ dịch phụ đề", sub: "Trình duyệt chặn quyền ghi âm hoặc mất mạng. Bản nháp 18:42 đã lưu an toàn.", button: "Cấp quyền & thử lại", to: "live" }),
        b("waveform", { mode: "Ngắt tín hiệu micro", title: "Không tìm thấy nguồn đầu vào", status: "00:18:42 (tạm lưu)" }),
        b("skeleton", { label: "Đang chờ kết nối lại để đồng bộ 3 đoạn phụ đề cuối…" }),
        b("settings"),
      ]),
    ],
  },
  {
    id: "notes", name: "Ghi chú", category: "Nội dung", platform: "web", layout: "side",
    aliases: ["note taking", "notes app", "second brain", "markdown editor", "folder tree", "canvas board", "whiteboard", "ghi chú", "sổ tay", "soạn thảo"],
    useWhen: "App ghi chú: cây thư mục, trình soạn thảo, bảng canvas, tìm kiếm, thư mục trống và lỗi đồng bộ.",
    uses: ["base-web"],
    nav: ["Cây thư mục", "Soạn thảo", "Bảng Canvas", "Tìm kiếm", "Thư mục trống", "Lỗi đồng bộ"],
    shell: {
      brand: "Orbit Notes", mark: "note",
      nav: [{ badge: "28" }, {}, { badge: "5" }, {}, {}, { alert: true }],
      foot: { title: "Đã đồng bộ", value: "1,2 / 2 GB", percent: 64, note: "Vừa xong · 28 ghi chú", tone: "good" },
      footByScreen: { sync_err: { title: "Ngoại tuyến", value: "2 chờ", percent: 100, note: "Lưu an toàn trên máy", tone: "bad" } },
    },
    screens: [
      screen("tree", "Cây thư mục", [
        b("head", { title: "Kho ghi chú", badge: "28 ghi chú", alt: "Tìm nhanh ⌘K", altTo: "search", button: "+ Ghi chú mới", to: "editor" }),
        b("tabs", { items: "Tất cả, Đã ghim, Gần đây, Thư mục mới (0)", to: "empty" }),
        b("noteTree", { to: "editor", altTo: "empty" }),
      ]),
      screen("editor", "Soạn thảo", [
        b("head", { back: "← Dự án / Prompting", backTo: "tree", badge: "Đã lưu · 12 giây trước", tone: "xanh", alt: "Tìm trong kho", altTo: "search", button: "Mở trên Canvas", to: "canvas" }),
        b("noteEditor", { to: "canvas", altTo: "tree" }),
      ]),
      screen("canvas", "Bảng Canvas", [
        b("head", { title: "Bản đồ ý tưởng · Quý 4", badge: "5 thẻ · 4 liên kết", alt: "Về thư mục", altTo: "tree", button: "+ Thêm thẻ ghi chú", to: "editor" }),
        b("noteCanvas", { to: "editor", treeTo: "tree", searchTo: "search", syncTo: "sync_err" }),
      ]),
      screen("search", "Tìm kiếm", [
        b("head", { title: "Tìm kiếm ghi chú", alt: "Về cây thư mục", altTo: "tree", button: "+ Ghi chú mới", to: "editor" }),
        b("noteSearch", { to: "editor" }),
        b("skeleton", { label: "Đang lập chỉ mục 14 ghi chú lưu trữ cũ hơn…", status: "68%", count: 3 }),
      ]),
      screen("empty", "Thư mục trống", [
        b("head", { title: "Ý tưởng mới", badge: "0 ghi chú", tone: "xám", alt: "← Tất cả thư mục", altTo: "tree", button: "+ Ghi chú đầu tiên", to: "editor" }),
        b("tabs", { items: "Ghi chú (0), Bảng Canvas (0), Tệp đính kèm (0)" }),
        b("empty", { icon: "filePlus", text: "Thư mục này chưa có ghi chú nào", sub: "Bắt đầu viết ghi chú mới, mở một bảng Canvas kéo thả, hoặc chọn nhanh một khung mẫu bên dưới.", button: "+ Tạo ghi chú đầu tiên", to: "editor", alt: "Mở bảng Canvas trống", altTo: "canvas", mode: "Mẫu ghi chú" }),
      ]),
      screen("sync_err", "Lỗi đồng bộ", [
        b("head", { title: "Trạng thái đồng bộ", badge: "Ngoại tuyến", tone: "đỏ", button: "", alt: "Về cây thư mục", altTo: "tree" }),
        b("error", { icon: "alert", title: "Không thể đồng bộ lên đám mây", sub: "Mất kết nối lúc 16:08 · Mọi thay đổi vẫn được lưu an toàn trên máy, sẽ tự gửi lại khi có mạng.", button: "Thử đồng bộ lại", to: "tree" }),
        b("list", { mode: "Chờ đồng bộ", rows: 2, to: "editor", altTo: "canvas" }),
        b("skeleton", { label: "Đang thử kết nối lại máy chủ đồng bộ (lần thử 2/3)…", status: "Tự động sau 5 giây", count: 2 }),
      ]),
    ],
  },
  {
    id: "tasks", name: "Quản lý công việc", category: "Công cụ", platform: "web", layout: "side",
    aliases: ["task manager", "project management", "kanban", "todo", "timeline", "gantt", "issue tracker", "quản lý công việc", "việc cần làm", "dự án"],
    useWhen: "App quản lý công việc: bảng Kanban, lịch tháng, timeline, chi tiết việc, dự án trống và lỗi tải.",
    uses: ["base-web"],
    nav: ["Bảng Kanban", "Lịch tháng", "Timeline", "Chi tiết việc", "Dự án trống", "Đang tải & lỗi"],
    shell: {
      brand: "Orbit Tasks", mark: { letter: "O" },
      nav: [
        { icon: "board", badge: "11", group: "Chế độ xem" }, { icon: "calendar", badge: "T11" }, { icon: "timeline", badge: "5" }, { icon: "doc" },
        { icon: "dashed", badge: "0", group: "Trạng thái" }, { icon: "refresh", alert: true },
      ],
      foot: { title: "Sprint 11", value: "7 / 11", percent: 64, note: "Còn 2 ngày · 29/11 chốt" },
    },
    screens: [
      screen("board", "Bảng Kanban", [
        b("head", { title: "Bảng Kanban", sub: "Dự án Prompting · Sprint 11 (23/11 – 29/11)", alt: "Xem lịch tháng", altTo: "cal", button: "+ Tạo việc", to: "detail" }),
        b("tabs", { items: "Tất cả (11), Lộ trình Timeline, Hạn tuần này (5), Dự án mới (0)", to: "empty", note: "● Mất đồng bộ", altTo: "sync" }),
        b("kanban", { to: "detail" }),
      ]),
      screen("cal", "Lịch tháng", [
        b("head", { title: "Lịch tháng", sub: "Theo dõi hạn chót và lịch bàn giao theo tuần", alt: "Mở Timeline", altTo: "timeline", button: "+ Tạo việc", to: "detail" }),
        b("search", { ph: "Tìm công việc, mã CV-14 hoặc người phụ trách…", button: "Lọc: Tất cả thành viên", to: "board", alt: "Chưa có hạn (0)", altTo: "empty" }),
        b("monthCal", { to: "detail" }),
      ]),
      screen("timeline", "Timeline", [
        b("head", { title: "Timeline dự án", sub: "Lộ trình 4 tuần · tiến độ từng hạng mục và cột mốc bàn giao", alt: "Về Bảng Kanban", altTo: "board", button: "+ Tạo mốc", to: "detail" }),
        b("kpis", { mode: "Công việc" }),
        b("timeline", { rows: 5, to: "detail" }),
      ]),
      screen("detail", "Chi tiết việc", [
        b("head", { title: "Thiết kế khối Bảng Kanban 4 cột", sub: "CV-14 · Sprint 11 · Hạn hôm nay", badge: "Ưu tiên cao", tone: "đỏ", alt: "← Bảng Kanban", altTo: "board", button: "Lưu thay đổi", to: "board" }),
        b("form", { mode: "Chi tiết việc", fields: "Tên công việc, Trạng thái, Hạn chót, Người phụ trách, Hiển thị trên, Mô tả ngắn", button: "Lưu thay đổi", to: "board", alt: "Xem trên lịch tháng", altTo: "cal" }),
      ]),
      screen("empty", "Dự án trống", [
        b("head", { title: "Dự án mới · Q1/2027", sub: "Trạng thái trống khi chưa có công việc hoặc lọc không khớp", alt: "Quay về Sprint 11", altTo: "board", button: "+ Tạo việc", to: "detail" }),
        b("tabs", { items: "Bảng Kanban (0), Lịch tháng (0), Timeline (0)" }),
        b("empty", { icon: "board", text: "Chưa có công việc nào trong dự án này", sub: "Tạo đầu việc đầu tiên để tự động hiển thị đồng thời trên Bảng Kanban, Lịch tháng và lộ trình Timeline.", button: "+ Tạo việc đầu tiên", to: "detail", alt: "Mở dự án mẫu (11 việc)", altTo: "board" }),
      ]),
      screen("sync", "Đang tải & lỗi", [
        b("head", { title: "Đồng bộ công việc", sub: "Minh hoạ trạng thái lỗi kết nối và khung đang tải lại bảng việc", button: "", alt: "Về Bảng Kanban", altTo: "board" }),
        b("error", { icon: "alert", title: "Không đồng bộ được tiến độ mới nhất", sub: "Mạng chập chờn hoặc phiên đăng nhập vừa hết hạn. Dữ liệu thay đổi trên máy vẫn được giữ tạm.", button: "Thử lại", to: "board" }),
        b("skeleton", { mode: "Kanban", label: "Đang tải lại cột Kanban và mốc Timeline…", status: "Đang thử kết nối" }),
      ]),
    ],
  },
  {
    id: "booking", name: "Đặt lịch", category: "Dịch vụ", platform: "web", layout: "top",
    aliases: ["appointment booking", "reservation", "scheduling", "time slot", "salon", "clinic", "đặt lịch", "đặt chỗ", "lịch hẹn"],
    useWhen: "Web đặt lịch dịch vụ: chọn dịch vụ, chọn ngày giờ, xác nhận và danh sách lịch hẹn.",
    nav: ["Dịch vụ", "Chọn ngày giờ", "Xác nhận", "Lịch hẹn", "Trống", "Tải & lỗi"],
    shell: {
      brand: "Orbit Lịch", mark: "calendar",
      nav: [{}, {}, {}, { badge: "3" }, {}, { alert: true }],
      action: { label: "+ Đặt lịch mới", to: "schedule" },
    },
    screens: [
      screen("services", "Dịch vụ", [
        b("head", { title: "Chọn dịch vụ đặt lịch", sub: "Chọn buổi tư vấn, khám bệnh hoặc phòng họp để xem khung giờ trống theo thời gian thực.", button: "Lịch hẹn của tôi (3)", variant: "ghost", to: "appointments" }),
        b("tabs", { items: "Tất cả (6), Tư vấn 1-1, Khám tổng quát, Phòng họp" }),
        b("serviceCards", { cols: 3, to: "schedule" }),
      ]),
      screen("schedule", "Chọn ngày giờ", [
        b("head", { title: "Chọn ngày & giờ", sub: "Bước 2/3 · Chọn ngày còn trống và khung giờ phù hợp để tiếp tục xác nhận.", alt: "← Đổi dịch vụ", altTo: "services", button: "Xem thử lỗi trùng giờ", variant: "ghost", to: "states" }),
        b("slotPicker", { to: "confirm" }),
      ]),
      screen("confirm", "Xác nhận", [
        b("head", { title: "Xác nhận đặt lịch", sub: "Bước 3/3 · Kiểm tra lại phiếu hẹn, mã xác nhận và tuỳ chọn thêm vào lịch cá nhân.", button: "", alt: "← Đổi ngày giờ", altTo: "schedule" }),
        b("bookingConfirm", { to: "appointments", altTo: "schedule", cancelTo: "empty" }),
        b("banner", { icon: "chime", text: "Nhắc lịch đang bật: Nhận thông báo qua Email & Zalo trước 30 phút khi buổi hẹn bắt đầu.", button: "Quản lý lịch hẹn", to: "appointments" }),
      ]),
      screen("appointments", "Lịch hẹn", [
        b("head", { title: "Lịch hẹn của tôi", sub: "Theo dõi buổi hẹn sắp tới, đổi khung giờ nhanh hoặc xem lại phiếu xác nhận.", alt: "Xem trạng thái trống", altTo: "empty", button: "+ Đặt lịch mới", to: "services" }),
        b("kpis", { count: 3, mode: "Đặt lịch" }),
        b("tabs", { items: "Tất cả (4), Sắp tới (3), Đã xong (2), Đã huỷ (1)" }),
        b("appointments", { rows: 4, to: "confirm", altTo: "schedule" }),
      ]),
      screen("empty", "Lịch hẹn trống", [
        b("head", { title: "Lịch hẹn của tôi", sub: "Quản lý lịch hẹn sắp tới và lịch sử đặt lịch của bạn.", button: "+ Đặt lịch mới", to: "services" }),
        b("tabs", { items: "Sắp tới (0), Đã xong (0), Đã huỷ (0)" }),
        b("empty", { icon: "calendar", text: "Bạn chưa có lịch hẹn nào", sub: "Chọn một dịch vụ và khung giờ trống phù hợp. Hệ thống sẽ tự gửi thư mời và nhắc lịch trước buổi hẹn.", button: "+ Đặt lịch ngay", to: "services", alt: "Xem danh sách mẫu", altTo: "appointments" }),
      ]),
      screen("states", "Đang tải & lỗi", [
        b("head", { title: "Chọn ngày & giờ", sub: "Trạng thái xử lý xung đột khung giờ và tải lại lịch trống theo thời gian thực.", badge: "Đang đồng bộ lịch trống…", tone: "xám", button: "Quay về giờ trống", variant: "ghost", to: "schedule" }),
        b("error", { icon: "alert", title: "Khung giờ 10:30 · Thứ 6, 27/11 vừa hết chỗ", sub: "Có người khác vừa hoàn tất đặt lịch cách đây vài giây. Vui lòng tải lại để chọn khung giờ trống gần nhất.", button: "Tải lại giờ trống", to: "schedule" }),
        b("skeleton", { mode: "Lịch giờ" }),
      ]),
    ],
  },
  {
    id: "crm", name: "Quản trị và CRM", category: "Vận hành", platform: "web", layout: "side",
    aliases: ["crm", "sales pipeline", "customer management", "admin panel", "back office", "revenue report", "quản lý khách hàng", "quản trị", "doanh thu"],
    useWhen: "Trang quản trị và CRM: khách hàng, cơ hội bán hàng theo cột, báo cáo doanh thu và chi tiết khách.",
    uses: ["base-web"],
    nav: ["Khách hàng", "Cơ hội bán hàng", "Báo cáo doanh thu", "Chi tiết khách", "Kết quả trống", "Đang tải & lỗi"],
    shell: {
      brand: "Orbit CRM", mark: { letter: "C" },
      nav: [
        { icon: "users", badge: "48", group: "Quản trị & CRM" }, { icon: "briefcase", badge: "14" }, { icon: "bars", badge: "Q4" }, { icon: "idCard" },
        { icon: "dashed", badge: "0", group: "Trạng thái" }, { icon: "refresh", alert: true },
      ],
      foot: { title: "Mục tiêu Q4", value: "86%", percent: 86, note: "₫1,28 tỷ / ₫1,48 tỷ · Còn 34 ngày" },
    },
    screens: [
      screen("customers", "Khách hàng", [
        b("head", { title: "Khách hàng", badge: "48 tài khoản", sub: "Danh bạ doanh nghiệp B2B · Đồng bộ CRM lúc 16:32 hôm nay", alt: "Xem báo cáo", altTo: "reports", button: "+ Thêm khách", to: "detail" }),
        b("filterBar", { to: "empty" }),
        b("denseTable", { rows: 8, to: "detail" }),
      ]),
      screen("deals", "Cơ hội bán hàng", [
        b("head", { title: "Cơ hội bán hàng", sub: "Theo dõi pipeline quý 4/2026 · 14 cơ hội đang mở", alt: "Báo cáo doanh thu", altTo: "reports", button: "+ Tạo cơ hội", to: "detail" }),
        b("kpis", { mode: "Cơ hội" }),
        b("filterBar", { mode: "Cơ hội", ph: "Tìm tên cơ hội, khách hàng hoặc mã thương vụ…", items: "", to: "empty" }),
        b("denseTable", { mode: "Cơ hội", rows: 6, status: "", to: "detail" }),
      ]),
      screen("reports", "Báo cáo doanh thu", [
        b("head", { title: "Báo cáo doanh thu & chuyển đổi", sub: "Kỳ 6 tháng (06/2026 – 11/2026) · Toàn đội kinh doanh B2B", alt: "Thử tải lại / lỗi", altTo: "sync", button: "Xem danh sách khách", to: "customers" }),
        b("kpis", { mode: "Doanh thu" }),
        b("crmReport", { to: "deals" }),
      ]),
      screen("detail", "Chi tiết khách", [
        b("head", { title: "Công ty CP Sao Mai", badge: "Đàm phán", sub: "KH-1042 · Phân khúc Enterprise · Phụ trách: Minh An", alt: "← Về Khách hàng", altTo: "customers", button: "Lưu thay đổi", to: "customers" }),
        b("form", { mode: "Chi tiết khách", fields: "Người liên hệ chính, Email công việc, Số điện thoại, Giai đoạn CRM, Giá trị dự kiến / năm, Nhân sự phụ trách, Ghi chú chốt đơn", button: "" }),
        b("denseTable", { mode: "Báo giá", rows: 3, status: "", to: "deals" }),
      ]),
      screen("empty", "Kết quả trống", [
        b("head", { title: "Khách hàng", badge: "0 khớp bộ lọc", tone: "xám", sub: "Minh hoạ trạng thái trống khi điều kiện lọc không có bản ghi phù hợp", alt: "Xoá bộ lọc", altTo: "customers", button: "+ Thêm khách", to: "detail" }),
        b("filterBar", { mode: "Rỗng", items: "Từ khoá: “Logistics miền Trung”, Enterprise, Thu Hà, Chốt: Tuần này", status: "Khớp 0 / 48 khách hàng", to: "customers" }),
        b("empty", { icon: "filter", text: "Không tìm thấy khách hàng nào khớp bộ lọc", sub: "Hiện đang áp dụng 4 điều kiện lọc cùng lúc. Hãy gỡ bớt tiêu chí hoặc xoá bộ lọc để xem lại toàn bộ 48 khách hàng.", button: "Xoá toàn bộ bộ lọc", to: "customers", alt: "+ Thêm khách hàng mới", altTo: "detail" }),
      ]),
      screen("sync", "Đang tải & lỗi", [
        b("head", { title: "Đồng bộ dữ liệu CRM", sub: "Minh hoạ trạng thái lỗi máy chủ và khung đang tải lại bảng dày & báo cáo", alt: "Về Báo cáo", altTo: "reports", button: "Về Khách hàng", variant: "ghost", to: "customers" }),
        b("error", { icon: "alert", title: "Không tải được dữ liệu máy chủ CRM", sub: "Kho dữ liệu phản hồi quá thời gian chờ (15 giây). Bộ lọc và các thay đổi cục bộ của bạn vẫn được giữ an toàn.", button: "Thử lại", to: "reports" }),
        b("skeleton", { mode: "Bảng", label: "Đang tải lại chỉ số doanh thu và danh sách khách hàng…", status: "Đang thử kết nối lần 2" }),
      ]),
    ],
  },
  {
    id: "media", name: "Nghe nhạc và xem video", category: "Giải trí", platform: "web", layout: "side",
    aliases: ["music player", "video player", "streaming", "podcast", "playlist", "now playing", "nghe nhạc", "xem video", "danh sách phát"],
    useWhen: "App nghe nhạc và xem video: khám phá, đang phát, danh sách phát, podcast và thư viện trống.",
    uses: ["base-web"],
    nav: ["Khám phá", "Đang phát", "Danh sách phát", "Podcast", "Thư viện", "Tải & lỗi"],
    shell: {
      brand: "Orbit Media", mark: "disc",
      nav: [
        { icon: "compass", group: "Chính" }, { icon: "playCircle", badge: "HD" }, { icon: "listMusic", badge: "5" }, { icon: "mic", badge: "4" },
        { icon: "folder", group: "Cá nhân & trạng thái" }, { icon: "wifiOff", alert: true },
      ],
      now: { title: "Đêm Sài Gòn (Live)", sub: "Trạm Âm Thanh · 04:18", to: "player" },
    },
    screens: [
      screen("home", "Khám phá", [
        b("head", { title: "Khám phá hôm nay", sub: "Nhạc chọn lọc, video live và tập podcast mới cập nhật.", button: "Mở đang phát", to: "player" }),
        b("search", { ph: "Tìm bài hát, video, kênh podcast…", button: "Bộ lọc" }),
        b("tabs", { items: "Tất cả, Nhạc, Video, Podcast" }),
        b("playlist", { title: "Nghe nhiều tuần này", rows: 3, to: "player" }),
        b("podcast", { title: "Podcast mới lên sóng", rows: 1, to: "podcast" }),
      ]),
      screen("player", "Đang phát", [
        b("head", { title: "Đang phát", sub: "Chuyển nhanh giữa khung video 16:9 và chế độ nghe âm thanh.", button: "Danh sách phát", to: "playlist" }),
        b("player", { to: "playlist" }),
        b("playlist", { title: "Tiếp theo trong hàng đợi", mode: "Hàng đợi", rows: 3, to: "player" }),
      ]),
      screen("playlist", "Danh sách phát", [
        b("head", { title: "Danh sách phát", sub: "Gom nhạc tập trung, video đã lưu và bản tải nghe ngoại tuyến.", button: "+ Tạo mới", to: "empty" }),
        b("tabs", { items: "Tất cả, Nhạc tập trung, Video đã lưu, Ngoại tuyến" }),
        b("banner", { text: "Nghe nhạc Lossless và xem video 4K không quảng cáo — dùng thử 30 ngày.", button: "Dùng thử" }),
        b("playlist", { title: "Lập trình đêm khuya · Lo-fi & Synth", mode: "Tập trung", rows: 5, to: "player" }),
      ]),
      screen("podcast", "Podcast", [
        b("head", { title: "Podcast", sub: "Theo dõi kênh yêu thích, lưu mốc nghe dở và tải nghe ngoại tuyến.", button: "Nghe tiếp tập 42", to: "player" }),
        b("search", { ph: "Tìm tập podcast, chủ đề, khách mời…", button: "Bộ lọc" }),
        b("tabs", { items: "Đang theo dõi, Tập chưa nghe, Đã tải xuống" }),
        b("podcast", { rows: 4, to: "player" }),
      ]),
      screen("empty", "Thư viện trống", [
        b("head", { title: "Thư viện của tôi", sub: "Nơi lưu danh sách phát riêng, video yêu thích và tập tải ngoại tuyến.", button: "Khám phá", to: "home" }),
        b("tabs", { items: "Danh sách phát, Video đã thích, Tập đã tải" }),
        b("empty", { icon: "listMusic", text: "Chưa có danh sách phát nào", sub: "Tạo danh sách đầu tiên hoặc lưu một bản nhạc, video từ trang Khám phá để nghe lại nhanh.", button: "Khám phá ngay", to: "home", alt: "Xem danh sách mẫu", altTo: "playlist" }),
      ]),
      screen("status", "Đang tải & lỗi", [
        b("head", { title: "Đang phát", sub: "Minh hoạ trạng thái mất kết nối luồng phát và khung đang tải hàng đợi.", button: "Về khám phá", to: "home" }),
        b("error", { icon: "alert", title: "Không phát được nội dung", sub: "Mạng chập chờn hoặc nguồn video tạm gián đoạn. Bạn có thể thử lại hoặc nghe bản đã tải.", button: "Thử lại", to: "player", alt: "Nghe bản đã tải", altTo: "playlist" }),
        b("skeleton", { mode: "Luồng phát", label: "Đang tải hàng đợi tiếp theo…", status: "Đang tải 4 mục" }),
      ]),
    ],
  },
  {
    id: "health", name: "Sức khoẻ và thể thao", category: "Sức khoẻ", platform: "phone", layout: "phone",
    aliases: ["fitness app", "workout tracker", "health app", "step counter", "running", "activity rings", "sức khoẻ", "tập luyện", "thể thao"],
    useWhen: "App sức khoẻ trên điện thoại: chỉ số hôm nay, nhật ký và ghi buổi tập, tiến độ tuần, đồng bộ thiết bị.",
    uses: ["base-phone"],
    nav: ["Hôm nay", "Nhật ký", "Tiến độ", "Hồ sơ"],
    shell: {
      brand: "Orbit Fit", mark: "activity",
      nav: [{ icon: "clock", to: "today" }, { icon: "list", to: "workouts" }, { icon: "bars", to: "progress" }, { icon: "user", to: "states" }],
      current: { today: 0, workouts: 1, log_form: 1, progress: 2, empty: 0, states: 3 },
    },
    screens: [
      screen("today", "Hôm nay", [
        b("head", { title: "Hôm nay", sub: "Thứ 6, 27/11 · Chuỗi 6 ngày", button: "+ Ghi tập", to: "log_form" }),
        b("week", { mode: "Chấm" }),
        b("rings", { to: "progress" }),
        b("kpis", { count: 2, mode: "Sức khoẻ hôm nay", to: "progress" }),
        b("workoutLog", { to: "workouts", altTo: "workouts" }),
      ]),
      screen("workouts", "Nhật ký tập", [
        b("head", { title: "Nhật ký tập", sub: "Tháng 11 · 18 buổi · 6.840 kcal", button: "+ Ghi buổi", to: "log_form" }),
        b("tabs", { items: "Tất cả (5), Chạy bộ, Tập tạ, Đạp xe, Bơi (0)", to: "empty" }),
        b("search", { ph: "Tìm buổi tập, địa điểm…", button: "Chưa có", to: "empty" }),
        b("workoutLog", { title: "Tuần này · 5 buổi", button: "Tiến độ →", rows: 5, to: "log_form", altTo: "progress" }),
      ]),
      screen("log_form", "Ghi buổi tập", [
        b("head", { title: "Ghi buổi tập", sub: "Tự cộng vào vòng tiến độ hôm nay", button: "Đóng", variant: "ghost", to: "today" }),
        b("tabs", { items: "Chạy bộ, Tập tạ, Đạp xe, Yoga" }),
        b("form", { mode: "Buổi tập", fields: "Tên buổi tập, Thời lượng (phút), Quãng đường (km), Nhịp tim TB (bpm), Calo ước tính (kcal), Cảm nhận sau tập", button: "Lưu buổi tập", to: "workouts" }),
        b("banner", { text: "Tự đồng bộ Apple Health & đồng hồ ngay sau khi lưu.", button: "" }),
      ]),
      screen("progress", "Tiến độ tuần", [
        b("head", { title: "Tiến độ tuần", sub: "23/11 – 29/11 · Đạt 5/5 buổi", button: "Đồng bộ", variant: "ghost", to: "states" }),
        b("tabs", { items: "Tuần này, Tháng 11, 3 tháng" }),
        b("rings", { title: "Mục tiêu cả tuần", badge: "Tăng +14%", metrics: "Buổi tập:5/5 buổi; Calo đốt:2.450/2.800 kcal; Quãng đường:28,4/30 km", label: "Tuần cao nhất trong 6 tuần gần đây", button: "Xem nhật ký →", to: "workouts" }),
        b("chart", { mode: "Vận động", title: "Phút vận động · 12 ngày", sub: "TB 43 phút/ngày" }),
        b("kpis", { count: 2, mode: "Sức khoẻ tuần" }),
      ]),
      screen("empty", "Lần đầu (trống)", [
        b("head", { title: "Hôm nay", sub: "Thứ 6, 27/11 · Bắt đầu chuỗi mới", button: "" }),
        b("week", { mode: "Chưa tập" }),
        b("rings", { badge: "Chưa có dữ liệu", metrics: "Vận động:0/500 kcal; Tập luyện:0/45 phút; Bước chân:0/10.000", label: "Chưa kết nối cảm biến sức khoẻ", button: "Thiết lập →", to: "states" }),
        b("empty", { icon: "activity", text: "Chưa có buổi tập nào tuần này", sub: "Ghi buổi đầu tiên trong 15 giây hoặc kết nối Apple Health để tự động lấy số bước.", button: "+ Ghi buổi đầu tiên", to: "log_form", alt: "Kết nối đồng hồ", altTo: "states" }),
      ]),
      screen("states", "Hồ sơ & Đồng bộ", [
        b("head", { title: "Hồ sơ & Đồng bộ", sub: "Cảm biến & mục tiêu cá nhân", button: "Hôm nay", variant: "ghost", to: "today" }),
        b("profile", { title: "Minh An", sub: "Mục tiêu 500 kcal/ngày · 5 buổi/tuần" }),
        b("error", { title: "Không đồng bộ được với đồng hồ", sub: "Mất kết nối Bluetooth hoặc chưa cấp quyền đọc nhịp tim.", button: "Thử lại", to: "today" }),
        b("skeleton", { mode: "Đồng bộ sức khoẻ", label: "Đang tải nhịp tim & giấc ngủ hôm nay…", status: "SYNC" }),
        b("settings", { mode: "Sức khoẻ" }),
      ]),
    ],
  },
  {
    id: "delivery", name: "Bản đồ và giao hàng", category: "Giao nhận", platform: "phone", layout: "phone",
    aliases: ["food delivery", "ride hailing", "map tracking", "order tracking", "courier", "grab", "giao hàng", "đặt xe", "bản đồ"],
    useWhen: "App bản đồ, đặt xe hoặc giao hàng: bản đồ, đặt xe, theo dõi đơn trên bản đồ và lỗi GPS.",
    uses: ["base-phone"],
    nav: ["Bản đồ", "Đặt xe", "Theo dõi", "Đơn hàng"],
    shell: {
      brand: "Orbit Go", mark: "route",
      nav: [{ icon: "map", to: "map" }, { icon: "car", to: "book" }, { icon: "route", to: "track" }, { icon: "box", to: "orders" }],
      current: { map: 0, book: 1, track: 2, orders: 3, empty: 3, status: 1 },
    },
    screens: [
      screen("map", "Bản đồ", [
        b("search", { ph: "Tìm điểm đến, quán ăn, địa chỉ…", button: "Đặt nhanh", to: "book" }),
        b("map", { to: "book" }),
        b("tabs", { items: "Tất cả, Đặt xe, Giao nhanh, Đồ ăn" }),
        b("list", { mode: "Điểm đến", title: "Địa điểm hay đi", button: "Đặt xe →", rows: 3, to: "book", altTo: "book" }),
      ]),
      screen("book", "Đặt xe", [
        b("head", { title: "Đặt xe", sub: "Chọn tuyến & hạng xe phù hợp", button: "Đơn của tôi", variant: "ghost", to: "orders" }),
        b("map", { title: "Tuyến đề xuất · ít kẹt xe", eta: "4,8 km · 14 phút", mode: "Lộ trình", button: "", to: "track" }),
        b("rideBooking", { to: "track", altTo: "status" }),
      ]),
      screen("track", "Theo dõi đơn", [
        b("head", { title: "Theo dõi đơn", sub: "Vị trí tài xế cập nhật trực tiếp", button: "Bản đồ", variant: "ghost", to: "map" }),
        b("map", { title: "Trên đường Kim Mã", eta: "Còn 6 phút · 1,4 km", mode: "Theo dõi", pins: "Điểm lấy, Tài xế, Điểm giao", button: "", to: "map" }),
        b("orderTracking", { to: "orders" }),
      ]),
      screen("orders", "Đơn hàng", [
        b("head", { title: "Đơn hàng", sub: "Đang chạy và lịch sử chuyến đi", button: "+ Đặt mới", to: "book" }),
        b("tabs", { items: "Đang chạy (1), Đã xong, Đã huỷ" }),
        b("orderTracking", { mode: "Gọn", to: "track" }),
        b("list", { mode: "Lịch sử chuyến", title: "Lịch sử gần đây", button: "Trống →", rows: 3, to: "book", altTo: "empty" }),
      ]),
      screen("empty", "Chưa có đơn (trống)", [
        b("head", { title: "Đơn hàng", sub: "Chuyến đi và đơn giao của bạn", button: "" }),
        b("tabs", { items: "Đang chạy, Đã xong, Đã huỷ" }),
        b("empty", { icon: "route", text: "Chưa có chuyến đi hay đơn hàng nào", sub: "Đặt xe nhanh hoặc gửi đồ nội thành chỉ trong 1 phút.", button: "Đặt xe ngay", to: "book", alt: "Mở bản đồ", altTo: "map" }),
      ]),
      screen("status", "Tìm xe & Lỗi GPS", [
        b("head", { title: "Tìm tài xế", sub: "Trạng thái định vị & kết nối", button: "Quay lại", variant: "ghost", to: "book" }),
        b("error", { title: "Không xác định được vị trí GPS", sub: "Bật dịch vụ định vị hoặc nhập địa chỉ đón thủ công.", button: "Thử lại", to: "book" }),
        b("map", { title: "Đang dò lại tín hiệu GPS…", eta: "Tín hiệu yếu", mode: "Đang dò", pins: "Vị trí gần nhất", button: "" }),
        b("skeleton", { mode: "Tìm tài xế", label: "Đang tìm tài xế quanh 54 Liễu Giai…", status: "00:18", sub: "Đã quét 6 tài xế trong bán kính 2 km", button: "Huỷ tìm", to: "book" }),
      ]),
    ],
  },
  {
    id: "game", name: "Game, onboarding, trả phí", category: "Trò chơi", platform: "phone", layout: "phone",
    aliases: ["mobile game", "onboarding", "paywall", "subscription", "in-app purchase", "leaderboard", "trò chơi", "nâng cấp pro", "trả phí"],
    useWhen: "Game hoặc app điện thoại cần giới thiệu lần đầu, sảnh chơi, màn trả phí nâng cấp Pro và hồ sơ thanh toán.",
    uses: ["base-phone"],
    nav: ["Sảnh", "Chơi", "Gói Pro", "Hồ sơ"],
    shell: {
      brand: "Orbit Play", mark: "gamepad",
      nav: [{ icon: "home", to: "lobby" }, { icon: "gamepad", to: "game" }, { icon: "crown", to: "paywall" }, { icon: "user", to: "states" }],
      current: { lobby: 0, game: 1, paywall: 2, empty: 1, states: 3 },
    },
    screens: [
      screen("onboarding", "Giới thiệu (3 bước)", [b("onboarding", { to: "lobby", altTo: "states" })], false),
      screen("lobby", "Sảnh chơi", [
        b("head", { title: "Sảnh chơi", sub: "Thứ 6, 27/11 · Bản miễn phí", button: "Gói Pro", to: "paywall" }),
        b("banner", { icon: "bolt", text: "Thử thách 27/11 · Còn 2 lượt miễn phí", sub: "Hoàn thành để giữ chuỗi thắng 7 ngày", button: "Chơi ngay", to: "game" }),
        b("kpis", { count: 2, mode: "Chơi game" }),
        b("week", { mode: "Chấm" }),
        b("list", { mode: "Chế độ chơi", title: "Chế độ chơi", button: "Lịch sử →", rows: 3, to: "game", altTo: "empty", proTo: "paywall" }),
      ]),
      screen("game", "Màn chơi game", [b("gameBoard", { to: "paywall", backTo: "lobby", altTo: "empty" })], false),
      screen("paywall", "Nâng cấp Pro", [b("paywall", { to: "states", backTo: "lobby", altTo: "states" })], false),
      screen("empty", "Lịch sử trống", [
        b("head", { title: "Lịch sử chơi", button: "Chơi ngay", to: "game" }),
        b("tabs", { items: "Gần đây, Kỷ lục, Danh hiệu" }),
        b("empty", { icon: "grid", text: "Chưa có ván chơi nào", sub: "Hoàn thành ván đầu tiên để lưu kỷ lục, mở chuỗi ngày và góp mặt trên bảng xếp hạng tuần.", button: "Chơi ván đầu tiên", to: "game" }),
        b("banner", { icon: "bolt", text: "Cần xem lại cách chơi 3 bước?", sub: "Xem nhanh luật ghép cặp và cách giữ chuỗi", button: "Mở lại", to: "onboarding" }),
      ]),
      screen("states", "Hồ sơ & Thanh toán", [
        b("head", { title: "Hồ sơ", button: "Nâng cấp", to: "paywall" }),
        b("profile", { title: "Minh An", sub: "Cấp 4 · Bản miễn phí · 2/3 lượt hôm nay", badge: "Free" }),
        b("error", { icon: "alert", title: "Thanh toán chưa hoàn tất", sub: "Không kết nối được cổng App Store hoặc thẻ bị từ chối. Tài khoản của bạn chưa bị trừ tiền.", button: "Thử thanh toán lại", to: "paywall", alt: "Về sảnh", altTo: "lobby" }),
        b("skeleton", { mode: "Bảng xếp hạng", label: "Đang tải bảng xếp hạng tuần…", status: "Đồng bộ" }),
        b("settings", { mode: "Game" }),
      ]),
    ],
  },
  {
    id: "voice", name: "Trợ lý giọng nói", category: "Trợ lý AI", platform: "web", layout: "side",
    aliases: ["voice assistant", "voice ui", "wake word", "voice training", "speech assistant", "siri", "alexa", "trợ lý giọng nói", "luyện giọng", "ra lệnh bằng giọng nói", "chime"],
    useWhen: "Trợ lý ra lệnh bằng giọng nói: đang nghe, trả lời bằng giọng, lịch sử lệnh, luyện từ đánh thức theo bước, cài đặt giờ đêm và lỗi micro.",
    uses: ["base-web"],
    nav: ["Đang nghe", "Lịch sử", "Luyện giọng", "Cài đặt giọng nói"],
    shell: {
      brand: "Assistant", mark: "mic",
      nav: [{ icon: "mic", to: "listen" }, { icon: "list", to: "history" }, { icon: "activity", to: "train" }, { icon: "grid", to: "settings" }],
      current: { listen: 0, reply: 0, empty: 0, micerr: 0, history: 1, train: 2, settings: 3 },
    },
    screens: [
      screen("listen", "Đang nghe lệnh", [
        b("head", { title: "Assistant", sub: "Đang nghe · Micro USB", button: "Lịch sử", variant: "ghost", to: "history" }),
        b("voiceOrb", { to: "reply" }),
        b("voiceLog", { rows: 2, to: "history" }),
      ]),
      screen("reply", "Assistant đang trả lời", [
        b("head", { title: "Nhắc nộp bài", sub: "Assistant trả lời sau 1,2 giây", button: "Nói tiếp", to: "listen" }),
        b("voiceLog", { rows: 2, to: "history" }),
        b("voiceOrb", { mode: "Trả lời", status: "Đang nói", items: "Nhắc thêm 22:30, Không cần, Lịch tối nay", button: "Ngắt lời", to: "listen" }),
      ]),
      screen("history", "Lịch sử lệnh giọng nói", [
        b("head", { title: "Lịch sử", sub: "Chỉ lưu chữ, không lưu âm thanh", button: "Nói với Assistant", to: "listen" }),
        b("search", { ph: "Tìm theo lời bạn nói hoặc câu trả lời…", button: "" }),
        b("tabs", { items: "Tất cả, Nhắc việc, Desk, Nghe nhầm (1)" }),
        b("voiceLog", { mode: "Lịch sử", rows: 5, to: "reply" }),
      ]),
      screen("train", "Luyện giọng gọi Assistant", [
        b("head", { title: "Luyện giọng", sub: "Bước 2/3 · Hey Assistant", button: "Cài đặt", variant: "ghost", to: "settings" }),
        b("voiceTrain", { to: "train", altTo: "train" }),
        b("banner", { icon: "mic", text: "Xong 3 bước thì gọi thử “Assistant ơi”", sub: "Assistant nhận ra cả 5 lần là dùng được", button: "Thử gọi", to: "listen" }),
      ]),
      screen("settings", "Cài đặt giọng nói và giờ đêm", [
        b("head", { title: "Cài đặt giọng nói", button: "Luyện lại giọng", variant: "ghost", to: "train" }),
        b("banner", { icon: "volume", text: "Giọng đọc: Mẫu A", sub: "Nữ, miền Bắc · tốc độ 1.0×", button: "Nghe thử", to: "reply" }),
        b("settings", { mode: "Giọng nói" }),
      ]),
      screen("empty", "Lần đầu dùng Assistant (trống)", [
        b("head", { title: "Chào User", sub: "Assistant chưa biết giọng bạn" , button: "" }),
        b("empty", { icon: "mic", text: "Assistant chưa nghe giọng bạn lần nào", sub: "Luyện 2 phút để Assistant nhận ra “Assistant ơi”. Âm thanh chỉ nằm trong RAM, không lưu ra đĩa.", button: "Bắt đầu luyện giọng", to: "train", alt: "Gõ lệnh thay vì nói", altTo: "listen" }),
      ]),
      screen("micerr", "Không nghe được micro (lỗi)", [
        b("head", { title: "Assistant", sub: "Micro không phản hồi", button: "Cài đặt", variant: "ghost", to: "settings" }),
        b("error", { icon: "mic", title: "Assistant không nghe được micro", sub: "Windows đang chặn quyền micro hoặc tai nghe vừa rút ra. Lệnh nói dở chưa bị gửi.", button: "Mở quyền micro", to: "listen", alt: "Gõ lệnh", altTo: "listen" }),
        b("skeleton", { label: "Đang dò lại micro mỗi 5 giây…" }),
      ]),
    ],
  },
  {
    id: "messenger", name: "Nhắn tin", category: "Cộng đồng", platform: "phone", layout: "phone",
    aliases: ["messenger", "direct message", "messaging app", "chat app", "zalo", "whatsapp", "group chat", "nhắn tin", "tin nhắn", "chat nhóm", "chat với bạn"],
    useWhen: "App nhắn tin giữa người với người: danh sách đoạn chat, chat 1-1 có đã xem, nhóm, gửi ảnh và tệp, tìm tin nhắn, trống và gửi lỗi.",
    uses: ["base-phone"],
    nav: ["Đoạn chat", "Nhóm", "Tìm"],
    shell: {
      brand: "Orbit Chat", mark: "message",
      nav: [{ icon: "message", to: "inbox" }, { icon: "users", to: "group" }, { icon: "search", to: "search" }],
      current: { inbox: 0, dm: 0, files: 0, sendfail: 0, empty: 0, group: 1, search: 2 },
    },
    screens: [
      screen("inbox", "Danh sách đoạn chat", [
        b("head", { title: "Đoạn chat", sub: "2 đoạn chưa đọc", button: "Tìm", variant: "ghost", to: "search" }),
        b("tabs", { items: "Tất cả, Chưa đọc (2), Nhóm" }),
        b("dmList", { to: "dm", altTo: "group" }),
      ]),
      screen("dm", "Chat 1-1 với Minh Anh", [
        b("head", { title: "Minh Anh", sub: "Đang online · K24", button: "Đoạn chat", variant: "ghost", to: "inbox" }),
        b("dmChat", { to: "files", altTo: "sendfail" }),
      ]),
      screen("group", "Chat nhóm đồ án", [
        b("head", { title: "Nhóm đồ án", sub: "3 thành viên", button: "Đoạn chat", variant: "ghost", to: "inbox" }),
        b("dmChat", { mode: "Nhóm", status: "Đã xem", ph: "Nhắn cho nhóm…", to: "files" }),
      ]),
      screen("files", "Gửi ảnh và tệp trong chat", [
        b("head", { title: "Minh Anh", sub: "Ảnh và tệp", button: "Về chat", variant: "ghost", to: "dm" }),
        b("dmChat", { mode: "Ảnh & tệp", to: "dm" }),
      ]),
      screen("search", "Tìm tin nhắn cũ", [
        b("head", { title: "Tìm tin nhắn", button: "Huỷ", variant: "ghost", to: "inbox" }),
        b("search", { ph: "slide", button: "" }),
        b("tabs", { items: "Tin nhắn (3), Người, Tệp" }),
        b("dmList", { mode: "Tìm", rows: 3, to: "files" }),
      ]),
      screen("empty", "Chưa có đoạn chat nào (trống)", [
        b("head", { title: "Đoạn chat" , button: "" }),
        b("empty", { icon: "message", text: "Chưa có đoạn chat nào", sub: "Tìm bạn bằng số điện thoại hoặc quét mã QR để bắt đầu nhắn tin.", button: "Tìm bạn bè", to: "search", alt: "Tạo nhóm", altTo: "group" }),
      ]),
      screen("sendfail", "Tin nhắn gửi lỗi", [
        b("head", { title: "Minh Anh", sub: "Mất mạng · đang chờ", button: "Đoạn chat", variant: "ghost", to: "inbox" }),
        b("error", { icon: "wifiOff", title: "Tin nhắn chưa gửi được", sub: "Tin nhắn vẫn nằm trong máy, có mạng sẽ tự gửi.", button: "Gửi lại", to: "dm" }),
        b("dmChat", { mode: "Lỗi gửi", altTo: "dm" }),
      ]),
    ],
  },
  {
    id: "calendar", name: "Lịch và sự kiện", category: "Công cụ", platform: "web", layout: "side",
    aliases: ["calendar", "event calendar", "week view", "schedule", "agenda", "google calendar", "rsvp", "lịch", "sự kiện", "lịch tuần", "lời mời"],
    useWhen: "App lịch: lịch tuần, lịch trình sắp tới, chi tiết sự kiện có khách mời, tạo sự kiện, trả lời lời mời, ngày trống và lỗi đồng bộ.",
    uses: ["base-web"],
    nav: ["Lịch tuần", "Lịch trình", "Lời mời"],
    shell: {
      brand: "Orbit Lịch", mark: "calendar",
      nav: [{ icon: "calendar", to: "week" }, { icon: "list", to: "agenda" }, { icon: "mail", badge: "3", to: "invites" }],
      current: { week: 0, detail: 0, create: 0, empty: 0, error: 0, agenda: 1, invites: 2 },
    },
    screens: [
      screen("week", "Lịch tuần có sự kiện", [
        b("head", { title: "Lịch", sub: "Tuần 48 · 12 sự kiện · 1 chỗ trùng giờ", alt: "Lịch trình", altTo: "agenda", button: "+ Sự kiện", to: "create" }),
        b("weekCal", { to: "detail" }),
      ]),
      screen("agenda", "Lịch trình sắp tới", [
        b("head", { title: "Lịch trình", sub: "Hôm nay và 2 ngày tới", button: "+ Sự kiện", to: "create" }),
        b("tabs", { items: "Sắp tới, Đã qua" }),
        b("agendaList", { to: "detail" }),
      ]),
      screen("detail", "Chi tiết sự kiện và khách mời", [
        b("head", { title: "Chi tiết sự kiện", button: "Lịch tuần", variant: "ghost", to: "week" }),
        b("eventDetail", { to: "create", altTo: "week" }),
      ]),
      screen("create", "Tạo sự kiện mới", [
        b("head", { title: "Sự kiện mới", sub: "Lưu vào Học kỳ 2 · Google Calendar", button: "Lịch tuần", variant: "ghost", to: "week" }),
        b("form", { mode: "Sự kiện mới", fields: "Tên sự kiện, Ngày, Giờ, Địa điểm, Mời, Ghi chú", button: "Lưu sự kiện", to: "week", alt: "Huỷ", altTo: "week" }),
      ]),
      screen("invites", "Lời mời tham gia sự kiện", [
        b("head", { title: "Lời mời", sub: "3 lời mời chờ bạn trả lời" , button: "" }),
        b("agendaList", { mode: "Lời mời", rows: 3, to: "week", altTo: "agenda" }),
      ]),
      screen("empty", "Ngày trống không có sự kiện", [
        b("head", { title: "Lịch", sub: "Tuần 48 · Thứ 6 trống", button: "+ Sự kiện", to: "create" }),
        b("empty", { icon: "calendar", text: "Hôm nay chưa có sự kiện nào", sub: "Thêm lịch học, hạn nộp hoặc hẹn riêng. Assistant nhắc trước 30 phút.", button: "+ Thêm sự kiện", to: "create", alt: "Nhập từ Google Calendar", altTo: "error" }),
        b("weekCal", { mode: "Ngày trống", to: "detail" }),
      ]),
      screen("error", "Lỗi đồng bộ Google Calendar", [
        b("head", { title: "Lịch", sub: "Đồng bộ lần cuối 07:30" , button: "" }),
        b("error", { icon: "refresh", title: "Không đồng bộ được Google Calendar", sub: "Phiên đăng nhập Google hết hạn lúc 07:30. Sự kiện tạo trên máy vẫn được giữ.", button: "Đăng nhập lại", to: "week", alt: "Xem lịch trên máy", altTo: "agenda" }),
        b("skeleton", { label: "2 sự kiện mới đang chờ đưa lên Google…" }),
        b("agendaList", { rows: 2, to: "detail" }),
      ]),
    ],
  },
  {
    id: "mail", name: "Hộp thư", category: "Công cụ", platform: "web", layout: "side",
    aliases: ["email", "email inbox", "mail client", "gmail", "outlook", "compose email", "email reader", "hộp thư", "thư điện tử", "soạn thư", "email app"],
    useWhen: "App email: hộp thư đến có thư mục, đọc thư có tệp đính kèm, soạn thư, tìm thư, hộp thư trống và gửi thư lỗi.",
    uses: ["base-web"],
    nav: ["Hộp thư đến", "Soạn thư", "Tìm thư"],
    shell: {
      brand: "Orbit Mail", mark: "mail",
      nav: [{ icon: "mail", badge: "3", to: "inbox" }, { icon: "send", to: "compose" }, { icon: "search", to: "search" }],
      current: { inbox: 0, read: 0, empty: 0, compose: 1, sendfail: 1, search: 2 },
    },
    screens: [
      screen("inbox", "Hộp thư đến", [
        b("head", { title: "Hộp thư đến", sub: "3 thư chưa đọc · đồng bộ 08:15", button: "Soạn thư", to: "compose" }),
        b("search", { ph: "Tìm thư, người gửi, tệp…", button: "Tìm", to: "search" }),
        b("mailList", { to: "read", altTo: "compose" }),
      ]),
      screen("read", "Đọc thư có tệp đính kèm", [
        b("head", { title: "Đọc thư", button: "Hộp thư đến", variant: "ghost", to: "inbox" }),
        b("mailRead", { to: "compose" }),
      ]),
      screen("compose", "Soạn thư trả lời", [
        b("head", { title: "Soạn thư", sub: "Gửi Phòng Đào tạo", button: "Huỷ", variant: "ghost", to: "inbox" }),
        b("mailCompose", { to: "inbox", altTo: "inbox" }),
      ]),
      screen("search", "Tìm thư theo từ khoá", [
        b("head", { title: "Tìm thư", button: "Hộp thư đến", variant: "ghost", to: "inbox" }),
        b("search", { ph: "học kỳ 2", button: "Lọc" }),
        b("tabs", { items: "Tất cả, Có tệp (2), Từ trường" }),
        b("mailList", { mode: "Tìm", to: "read", altTo: "compose" }),
      ]),
      screen("empty", "Hộp thư trống, đã đọc hết", [
        b("head", { title: "Hộp thư đến", sub: "Không còn thư chưa đọc" , button: "" }),
        b("mailList", { mode: "Trống", altTo: "compose" }),
      ]),
      screen("sendfail", "Thư gửi không được (lỗi)", [
        b("head", { title: "Soạn thư", sub: "Chưa gửi · đang ở Nháp", button: "Hộp thư đến", variant: "ghost", to: "inbox" }),
        b("error", { icon: "wifiOff", title: "Thư chưa gửi được", sub: "Mất kết nối tới máy chủ thư lúc 21:07. Thư và tệp đính kèm vẫn nằm trong Nháp.", button: "Gửi lại", to: "inbox", alt: "Sửa thư", altTo: "compose" }),
        b("mailCompose", { status: "Lưu trong Nháp lúc 21:07", button: "", alt: "" }),
      ]),
    ],
  },
  {
    id: "files", name: "Quản lý file", category: "Công cụ", platform: "web", layout: "side",
    aliases: ["file manager", "cloud storage", "google drive", "dropbox", "file browser", "file upload", "share file", "quản lý file", "thư mục", "tải lên", "lưu trữ đám mây"],
    useWhen: "App quản lý tệp: cây thư mục và bảng tệp, xem trước, chia sẻ quyền, tải lên nhiều tệp, thùng rác, thư mục trống và hết dung lượng.",
    uses: ["base-web"],
    nav: ["Tệp của tôi", "Tải lên", "Thùng rác"],
    shell: {
      brand: "Orbit Drive", mark: "folder",
      nav: [{ icon: "folder", to: "browse" }, { icon: "upload", to: "upload" }, { icon: "trash", to: "trash" }],
      foot: { title: "Dung lượng", value: "13,8 / 15 GB", percent: 92, note: "Còn 1,2 GB", tone: "bad" },
      current: { browse: 0, preview: 0, share: 0, empty: 0, upload: 1, full: 1, trash: 2 },
    },
    screens: [
      screen("browse", "Tệp của tôi theo thư mục", [
        b("head", { title: "Tệp của tôi", sub: "Học kỳ 2 / Toán rời rạc", button: "Tải lên", to: "upload" }),
        b("fileBrowser", { to: "preview", altTo: "upload" }),
      ]),
      screen("preview", "Xem trước tệp PDF", [
        b("head", { title: "Xem trước", button: "Về thư mục", variant: "ghost", to: "browse" }),
        b("filePreview", { altTo: "share" }),
      ]),
      screen("share", "Chia sẻ tệp cho bạn học", [
        b("head", { title: "Chia sẻ tệp", sub: "De-cuong-on-tap-Toan-roi-rac.pdf", button: "Xong", to: "preview" }),
        b("filePreview", { mode: "Chia sẻ", button: "", to: "preview" }),
      ]),
      screen("upload", "Tải lên nhiều tệp", [
        b("head", { title: "Tải lên", button: "Về thư mục", variant: "ghost", to: "browse" }),
        b("uploadQueue", { to: "browse" }),
      ]),
      screen("trash", "Thùng rác khôi phục tệp", [
        b("head", { title: "Thùng rác", sub: "3 tệp · tự xoá sau 30 ngày", button: "Về thư mục", variant: "ghost", to: "browse" }),
        b("fileBrowser", { mode: "Thùng rác", rows: 3, to: "browse", altTo: "upload" }),
      ]),
      screen("empty", "Thư mục chưa có tệp (trống)", [
        b("head", { title: "Mạch logic", sub: "Thư mục trống", button: "Tải lên", to: "upload" }),
        b("fileBrowser", { mode: "Trống", title: "Tệp của tôi / Học kỳ 2 / Mạch logic", altTo: "upload" }),
      ]),
      screen("full", "Hết dung lượng lưu trữ (lỗi)", [
        b("head", { title: "Tải lên bị dừng", sub: "Ổ đầy 15/15 GB" , button: "" }),
        b("error", { icon: "alert", title: "Ổ lưu trữ đã đầy", sub: "Cần thêm 1,2 GB cho Ghi-hinh-buoi-9.mp4. Dọn thùng rác giải phóng 687 MB.", button: "Dọn thùng rác", to: "trash", alt: "Bỏ tệp lớn", altTo: "upload" }),
        b("uploadQueue", { mode: "Hết dung lượng", button: "", to: "upload" }),
      ]),
    ],
  },
  {
    id: "travel", name: "Du lịch và vé", category: "Du lịch", platform: "phone", layout: "phone",
    aliases: ["travel", "flight booking", "boarding pass", "ticket wallet", "travel itinerary", "trip planner", "airline", "du lịch", "vé máy bay", "ví vé", "lịch trình chuyến đi"],
    useWhen: "App du lịch: tìm và chọn chuyến bay, ví vé có thẻ lên máy bay, lịch trình theo ngày, chuyến bị trễ, chưa có chuyến và lỗi tải giá.",
    uses: ["base-phone"],
    nav: ["Tìm vé", "Ví vé", "Lịch trình"],
    shell: {
      brand: "Orbit Trip", mark: "plane",
      nav: [{ icon: "search", to: "search" }, { icon: "ticket", to: "wallet" }, { icon: "map", to: "plan" }],
      current: { search: 0, results: 0, error: 0, empty: 1, wallet: 1, delayed: 1, plan: 2 },
    },
    screens: [
      screen("search", "Tìm chuyến bay", [
        b("head", { title: "Chuyến bay", sub: "Khứ hồi · 4 người lớn" , button: "" }),
        b("flightResults", { mode: "Tìm", button: "Tìm chuyến bay", to: "results" }),
        b("banner", { icon: "ticket", text: "Sài Gòn 18/12 còn 3 tuần", sub: "Vé và lịch trình đã lưu trong Ví", button: "Xem vé", to: "wallet" }),
      ]),
      screen("results", "Kết quả chuyến bay theo giá", [
        b("head", { title: "HAN → SGN", sub: "Thứ 6, 18/12 · 4 chuyến", button: "Sửa", variant: "ghost", to: "search" }),
        b("flightResults", { rows: 4, to: "wallet" }),
      ]),
      screen("wallet", "Ví vé và thẻ lên máy bay", [
        b("head", { title: "Ví vé", sub: "Chuyến Sài Gòn · 4 vé", button: "Lịch trình", variant: "ghost", to: "plan" }),
        b("boardingPass", { to: "plan", button: "Xem lịch trình" }),
        b("list", { mode: "Ví vé", title: "Vé khác trong chuyến", rows: 3, to: "plan", proTo: "delayed" }),
      ]),
      screen("plan", "Lịch trình chuyến đi theo ngày", [
        b("head", { title: "Lịch trình", sub: "Còn 2 mục cần đặt", button: "Ví vé", variant: "ghost", to: "wallet" }),
        b("itinerary", { rows: 6, to: "wallet" }),
      ]),
      screen("empty", "Chưa có chuyến đi nào (trống)", [
        b("head", { title: "Ví vé" , button: "" }),
        b("empty", { icon: "plane", text: "Chưa có chuyến đi nào", sub: "Tìm vé máy bay hoặc dán email xác nhận đặt chỗ, vé tự vào Ví.", button: "Tìm chuyến bay", to: "search", alt: "Dán email đặt chỗ", altTo: "wallet" }),
      ]),
      screen("delayed", "Chuyến bay bị trễ giờ", [
        b("head", { title: "VN 213", sub: "Cập nhật lúc 05:52", button: "Ví vé", variant: "ghost", to: "wallet" }),
        b("boardingPass", { mode: "Trễ", step: 1, button: "Xem lịch trình", to: "plan" }),
      ]),
      screen("error", "Không tải được giá vé (lỗi)", [
        b("head", { title: "HAN → SGN", sub: "Thứ 6, 18/12", button: "Sửa", variant: "ghost", to: "search" }),
        b("error", { icon: "wifiOff", title: "Không tải được giá vé", sub: "Mạng yếu hoặc hãng bay đang bảo trì. Vé trong Ví vẫn mở được.", button: "Thử lại", to: "results", alt: "Mở Ví vé", altTo: "wallet" }),
        b("skeleton", { label: "Đang hỏi giá 3 hãng bay…" }),
      ]),
    ],
  },
  {
    id: "base-web", name: "Nền tảng (web)", category: "Nền tảng", platform: "web", layout: "side",
    aliases: BASE_ALIASES,
    useWhen: "Màn mọi web app đều cần: giới thiệu, đăng nhập, đăng ký, quên mật khẩu, hồ sơ, cài đặt, thông báo có giờ yên lặng, trả phí, trống, đang tải, lỗi, mất mạng.",
    nav: ["Hồ sơ", "Cài đặt", "Thông báo", "Gói và thanh toán"],
    shell: {
      brand: "Orbit", mark: { letter: "O" },
      nav: [{ icon: "user", to: "profile" }, { icon: "grid", to: "settings" }, { icon: "chime", badge: "3", to: "notify" }, { icon: "crown", to: "paywall" }],
      current: BASE_CURRENT,
    },
    screens: baseScreens("web"),
  },
  {
    id: "base-phone", name: "Nền tảng (app)", category: "Nền tảng", platform: "phone", layout: "phone",
    aliases: BASE_ALIASES,
    useWhen: "Màn mọi app điện thoại đều cần: giới thiệu lần đầu, đăng nhập, đăng ký, quên mật khẩu, hồ sơ, cài đặt, thông báo có giờ yên lặng, trả phí, trống, đang tải, lỗi, mất mạng.",
    nav: ["Hồ sơ", "Cài đặt", "Thông báo", "Pro"],
    shell: {
      brand: "Orbit", mark: { letter: "O" },
      nav: [{ icon: "user", to: "profile" }, { icon: "grid", to: "settings" }, { icon: "chime", to: "notify" }, { icon: "crown", to: "paywall" }],
      current: BASE_CURRENT,
    },
    screens: baseScreens("phone"),
  },
];

export const KIT_CATEGORIES = [...new Set(KITS.map((k) => k.category))];

export function getKit(id: string): Kit | undefined {
  return KITS.find((k) => k.id === id);
}

export function platformLabel(platform: Platform): string {
  return platform === "phone" ? "iPhone 402" : "Web 1280";
}

/** Navigation entries of a kit: where each one leads and which one is current. */
export function navItems(kit: Kit, screenIndex: number) {
  const routes = kit.shell?.current;
  if (routes) {
    const on = routes[kit.screens[screenIndex]?.id ?? ""];
    return kit.nav.map((label, i) => {
      const to = kit.shell!.nav[i]?.to;
      // A removed target falls back to another screen of the same entry, then to the first screen.
      const target = kit.screens.find((s) => s.id === to) ?? kit.screens.find((s) => routes[s.id] === i) ?? kit.screens[0];
      return { label, target: target.id, active: i === on };
    });
  }
  const offset = kit.screens[0]?.chrome === false ? 1 : 0;
  const last = kit.screens.length - 1;
  const current = Math.max(0, Math.min(screenIndex - offset, kit.nav.length - 1));
  return kit.nav.map((label, i) => ({ label, target: kit.screens[Math.min(i + offset, last)].id, active: i === current }));
}

/* ---------- Edits. Each returns a new kit (the input is never changed) and the block to select. ---------- */

export interface BlockEdit {
  kit: Kit;
  /** Index of the affected block afterwards; `null` when nothing is left to select. */
  index: number | null;
}

function withBlocks(kit: Kit, screenIndex: number, blocks: Block[]): Kit {
  return { ...kit, screens: kit.screens.map((s, i) => (i === screenIndex ? { ...s, blocks } : s)) };
}

const blocksOf = (kit: Kit, screenIndex: number) => kit.screens[screenIndex]?.blocks;
const unchanged = (kit: Kit): BlockEdit => ({ kit, index: null });

/** Gap to insert a newly added block: right below the selected block, or at the end when nothing is selected. */
export function blockInsertAt(blockCount: number, selected: number | null): number {
  const count = Math.max(0, blockCount);
  if (selected !== null && selected >= 0 && selected < count) return selected + 1;
  return count;
}

/** `at` is the gap the block lands in: 0 is before the first block, `length` after the last. */
export function insertBlock(kit: Kit, screenIndex: number, at: number, type: BlockType): BlockEdit {
  const blocks = blocksOf(kit, screenIndex);
  if (!blocks) return unchanged(kit);
  const index = Math.max(0, Math.min(at, blocks.length));
  return { kit: withBlocks(kit, screenIndex, [...blocks.slice(0, index), createBlock(type), ...blocks.slice(index)]), index };
}

/** Inserts a block right below `selected` (or at the end of the screen when nothing is selected) and selects it. */
export function insertBlockAfter(kit: Kit, screenIndex: number, selected: number | null, type: BlockType): BlockEdit {
  const blocks = blocksOf(kit, screenIndex);
  if (!blocks) return unchanged(kit);
  return insertBlock(kit, screenIndex, blockInsertAt(blocks.length, selected), type);
}

/** Moves block `from` into gap `gap`, counted before the block is lifted out. */
export function moveBlock(kit: Kit, screenIndex: number, from: number, gap: number): BlockEdit {
  const blocks = blocksOf(kit, screenIndex);
  if (!blocks?.[from]) return unchanged(kit);
  const clamped = Math.max(0, Math.min(gap, blocks.length));
  const index = from < clamped ? clamped - 1 : clamped;
  if (index === from) return { kit, index };
  const rest = blocks.filter((_, i) => i !== from);
  return { kit: withBlocks(kit, screenIndex, [...rest.slice(0, index), blocks[from], ...rest.slice(index)]), index };
}

/** Swaps a block with its neighbour above (-1) or below (1). */
export function shiftBlock(kit: Kit, screenIndex: number, index: number, delta: -1 | 1): BlockEdit {
  const blocks = blocksOf(kit, screenIndex);
  if (!blocks?.[index]) return unchanged(kit);
  if (!blocks[index + delta]) return { kit, index };
  return moveBlock(kit, screenIndex, index, delta < 0 ? index - 1 : index + 2);
}

export function duplicateBlock(kit: Kit, screenIndex: number, index: number): BlockEdit {
  const blocks = blocksOf(kit, screenIndex);
  const source = blocks?.[index];
  if (!blocks || !source) return unchanged(kit);
  const copy = { type: source.type, props: { ...source.props } };
  return { kit: withBlocks(kit, screenIndex, [...blocks.slice(0, index + 1), copy, ...blocks.slice(index + 1)]), index: index + 1 };
}

export interface RemoveBlockResult extends BlockEdit {
  removed: Block | null;
}

export function removeBlockAt(kit: Kit, screenIndex: number, index: number): RemoveBlockResult {
  const blocks = blocksOf(kit, screenIndex);
  const removed = blocks?.[index];
  if (!blocks || !removed) return { kit, index: null, removed: null };
  return { kit: withBlocks(kit, screenIndex, blocks.filter((_, i) => i !== index)), index: null, removed };
}

export function removeBlock(kit: Kit, screenIndex: number, index: number): BlockEdit {
  const { kit: next, index: nextIndex } = removeBlockAt(kit, screenIndex, index);
  return { kit: next, index: nextIndex };
}

export function setBlockProp(kit: Kit, screenIndex: number, index: number, key: string, value: PropValue): BlockEdit {
  const blocks = blocksOf(kit, screenIndex);
  const block = blocks?.[index];
  if (!blocks || !block) return unchanged(kit);
  const next = { type: block.type, props: sanitizeProps(block.type, { ...block.props, [key]: value }) };
  return { kit: withBlocks(kit, screenIndex, blocks.map((x, i) => (i === index ? next : x))), index };
}

export const SCREEN_NAME_MAX = 80;

export function addScreen(kit: Kit): { kit: Kit; screenIndex: number } {
  const number = kit.screens.length + 1;
  let n = number;
  while (kit.screens.some((s) => s.id === `s${n}`)) n++;
  return { kit: { ...kit, screens: [...kit.screens, screen(`s${n}`, `Màn mới ${number}`, [])] }, screenIndex: kit.screens.length };
}

export function renameScreen(kit: Kit, screenIndex: number, rawName: string): { kit: Kit; screenIndex: number } {
  const target = kit.screens[screenIndex];
  if (!target) return { kit, screenIndex };
  const name = rawName.trim().slice(0, SCREEN_NAME_MAX);
  if (!name || name === target.name) return { kit, screenIndex };
  return {
    kit: { ...kit, screens: kit.screens.map((s, i) => (i === screenIndex ? { ...s, name } : s)) },
    screenIndex,
  };
}

export interface RemoveScreenResult {
  kit: Kit;
  /** Screen index to keep active afterwards. */
  screenIndex: number;
  /** Removed screen, or `null` when removal was refused (last screen or invalid index). */
  removed: KitScreen | null;
  /** Count of blocks on remaining screens whose `Click dẫn tới` link was cleared. */
  clearedLinks: number;
}

/** Removes a screen (refuses if it is the last screen) and clears any `to` links pointing at it. */
export function removeScreen(kit: Kit, screenIndex: number, activeIndex: number = screenIndex): RemoveScreenResult {
  const safeActive = Math.max(0, Math.min(activeIndex, kit.screens.length - 1));
  const target = kit.screens[screenIndex];
  if (!target || kit.screens.length <= 1) {
    return { kit, screenIndex: safeActive, removed: null, clearedLinks: 0 };
  }
  let clearedLinks = 0;
  const screens = kit.screens
    .filter((_, i) => i !== screenIndex)
    .map((s) => {
      let touched = false;
      const blocks = s.blocks.map((block) => {
        const linked = Object.keys(block.props).filter((key) => isLinkProp(key) && block.props[key] === target.id);
        if (!linked.length) return block;
        touched = true;
        clearedLinks += linked.length;
        return { ...block, props: { ...block.props, ...Object.fromEntries(linked.map((key) => [key, ""])) } };
      });
      return touched ? { ...s, blocks } : s;
    });

  let nextActive = safeActive;
  if (safeActive > screenIndex) nextActive = safeActive - 1;
  else if (safeActive === screenIndex) nextActive = Math.min(screenIndex, screens.length - 1);
  nextActive = Math.max(0, Math.min(nextActive, screens.length - 1));

  return { kit: { ...kit, screens }, screenIndex: nextActive, removed: target, clearedLinks };
}

/** Picks which screen to show after resetting a kit to its base screens. */
export function resolveRestoredScreenIndex(baseKit: Kit, currentScreenId?: string): number {
  if (!currentScreenId) return 0;
  const idx = baseKit.screens.findIndex((s) => s.id === currentScreenId);
  return idx >= 0 ? idx : 0;
}

/** Which gap a pointer at `y` falls in, given the vertical middle of each block. */
export function dropGap(middles: number[], y: number): number {
  const i = middles.findIndex((middle) => y < middle);
  return i === -1 ? middles.length : i;
}

export type AppKitShortcut =
  | { type: "dismiss-reset" }
  | { type: "prev-screen" }
  | { type: "next-screen" }
  | { type: "move-block"; delta: -1 | 1 }
  | { type: "delete-block" }
  | { type: "send-to-forge" }
  | null;

export interface AppKitShortcutInput {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  repeat: boolean;
  mode: "edit" | "play";
  selected: number | null;
  confirmReset: boolean;
  inInput: boolean;
  inPaletteBlock: boolean;
  tabbedOnButton: boolean;
}

/** Pure keyboard shortcut resolver for the App Kit editor. */
export function resolveAppKitShortcut(input: AppKitShortcutInput): AppKitShortcut {
  if (input.inInput || input.ctrlKey || input.metaKey) return null;
  if (input.altKey) {
    if (input.mode === "edit" && input.selected !== null) {
      if (input.key === "ArrowUp") return { type: "move-block", delta: -1 };
      if (input.key === "ArrowDown") return { type: "move-block", delta: 1 };
    }
    return null;
  }
  if (input.key === "Escape" && input.confirmReset) return { type: "dismiss-reset" };
  if (input.key === "ArrowLeft") return { type: "prev-screen" };
  if (input.key === "ArrowRight") return { type: "next-screen" };
  if ((input.key === "Delete" || input.key === "Backspace") && input.mode === "edit" && input.selected !== null) {
    return { type: "delete-block" };
  }
  if (input.key === "Enter" && !input.repeat) {
    if (input.confirmReset || input.inPaletteBlock || input.tabbedOnButton) return null;
    return { type: "send-to-forge" };
  }
  return null;
}

/* ---------- Prompt ---------- */

/** `/api/forge` keeps only this many characters of the input. */
export const FORGE_INPUT_LIMIT = 4000;

const LAYOUT_LABEL: Record<Layout, string> = { side: "thanh bên trái", top: "thanh trên", phone: "tab bar dưới" };

/** The block name, plus the wording and counts that differ from the library default. */
function describeBlock(block: Block, details: boolean): string {
  const def = BLOCKS[block.type];
  if (!details) return def.name;
  const changed = Object.entries(block.props)
    .filter(([key, value]) => !isLinkProp(key) && value !== def.props[key])
    .map(([key, value]) => `${PROP_LABELS[key] ?? key}: ${value === "" ? "không có" : typeof value === "string" ? `"${value}"` : value}`);
  return changed.length ? `${def.name} (${changed.join("; ")})` : def.name;
}

export function kitFlows(kit: Kit): string[] {
  return kit.screens.flatMap((from) =>
    from.blocks.flatMap((block) => {
      const html = renderBlock(block);
      const targets = Object.entries(block.props).flatMap(([key, value]) => {
        const target = isLinkProp(key) ? kit.screens.find((s) => s.id === value) : undefined;
        // A block whose button was emptied has nothing to click, so it is not a flow.
        return target && html.includes(`data-go="${target.id}"`) ? [target] : [];
      });
      return [...new Set(targets)].map((target) => `${from.name} → ${target.name} (${BLOCKS[block.type].name})`);
    }),
  );
}

export function buildAppPrompt(kit: Kit, theme: Theme, { details = true }: { details?: boolean } = {}): string {
  const neutral = NEUTRALS[theme.neutral];
  const count = kit.screens.length;
  const gu = themeLabel(theme);
  const screens = kit.screens.map((s, i) => `${i + 1}. ${s.name}: ${s.blocks.map((x) => describeBlock(x, details)).join(" → ") || "(trống)"}`);
  const flows = kitFlows(kit);
  return [
    "## 1. Intent",
    `Dựng ${kit.name.toLowerCase()} (${kit.category}), ${kit.platform === "phone" ? "iOS 402×874" : "web 1280×720"}, ${count} màn.`,
    "",
    "## 2. UI & Motion Specs",
    `Gu: ${gu} · nền ${neutral.bg} · chữ ${neutral.ink}`,
    `Nhấn ${theme.accent} · bo ${theme.radius}px · chữ ${theme.font} / tiêu đề ${theme.display}`,
    `Bố cục: ${LAYOUT_LABEL[kit.layout]}`,
    ...screens,
    "Luồng:",
    ...(flows.length ? flows.map((f) => `  ${f}`) : ["  (chưa nối)"]),
    "",
    "## 3. Scope & Guardrails",
    "Chỉ dùng token trên. Mỗi màn có trạng thái đang tải,",
    "trống, lỗi. Không thêm màn ngoài danh sách.",
    "",
    "## 4. Verification",
    `Chụp ${count} màn vào Xưởng UI, so với App Kit`,
    `"${kit.name}" gu ${gu}; click thử mọi luồng.`,
  ].join("\n");
}

/** The prompt Forge receives: block wording is dropped first when the app is too big for Forge. */
export function forgePrompt(kit: Kit, theme: Theme): { text: string; shortened: boolean; overLimit: boolean } {
  const full = buildAppPrompt(kit, theme);
  if (full.length <= FORGE_INPUT_LIMIT) return { text: full, shortened: false, overLimit: false };
  const short = buildAppPrompt(kit, theme, { details: false });
  return { text: short, shortened: true, overLimit: short.length > FORGE_INPUT_LIMIT };
}
