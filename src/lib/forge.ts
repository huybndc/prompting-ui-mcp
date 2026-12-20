import { SPECIMEN_MAP, matchSpecimensForText, normalize } from "@/data/specimens";
import { GLOSSARY, lookupTerm } from "@/data/glossary";
import { GUARDRAILS, guardrailText } from "@/data/guardrails";
import { resourceLine } from "@/data/ui-resources";
import type { ForgeAngle, ForgeFormat, ForgeRequest, ForgeResponse, Nudge, UpgradedTerm } from "./types";

export interface ForgeSections {
  intent: string;
  motionSpecs: string;
  guardrails: string;
  verification: string;
  upgradedTerms: UpgradedTerm[];
  suggestedSpecimenIds: string[];
  nudges: Nudge[];
  /** Images the user pasted, saved on disk for the agent. */
  referenceImages?: ReferenceImage[];
}

export interface ReferenceImage {
  path: string;
  /** Vision model description; empty when it could not be read. */
  note: string;
}

export const IMAGE_UNREAD = "Could not be read automatically; open the file to see it.";

export function referenceImagesMarkdown(images: ReferenceImage[] | undefined): string {
  if (!images?.length) return "";
  const lines = images.map((img, i) => `- Image ${i + 1}: \`${img.path}\` — ${img.note || IMAGE_UNREAD}`);
  return `## Reference Images\nOpen these files before starting; they show what the user means.\n${lines.join("\n")}`;
}

interface AngleDef {
  id: ForgeAngle;
  label: string;
  /** Instruction given to Groq. */
  instruction: string;
  intent: string;
  intentVi: string;
  guard: string[];
  guardVi: string[];
  verify: string[];
  verifyVi: string[];
}

export const ANGLES: AngleDef[] = [
  {
    id: "direct",
    label: "Thực thi thẳng",
    instruction: "Angle DIRECT: the agent should implement the change right away with a minimal, focused diff.",
    intent: "",
    intentVi: "",
    guard: [],
    guardVi: [],
    verify: [],
    verifyVi: [],
  },
  {
    id: "architect",
    label: "Phân tích & Plan",
    instruction:
      "Angle ARCHITECT: the agent must NOT edit code yet. It should read the relevant code, explain the current structure, propose 2-3 implementation options with trade-offs (effort, risk, maintainability), recommend one, and wait for approval. Write motionSpecs as the target behavior the plan must achieve; verification must check the plan's quality.",
    intent: "Analyze first and propose a plan; do not modify any code until the plan is approved.",
    intentVi: "Phân tích trước và đề xuất kế hoạch; không sửa mã cho tới khi kế hoạch được duyệt.",
    guard: [
      "Read-only: do not edit, create, or delete files in this step.",
      "Propose 2-3 options with trade-offs (effort, risk, maintainability) and recommend one.",
    ],
    guardVi: [
      "Chỉ đọc: không sửa, tạo hay xóa tệp ở bước này.",
      "Đề xuất 2–3 phương án kèm đánh đổi (công sức, rủi ro, dễ bảo trì) và chọn một.",
    ],
    verify: [
      "The plan lists every file it would touch and why.",
      "Each option states its main risk; the recommendation is justified in 1-2 sentences.",
    ],
    verifyVi: [
      "Kế hoạch liệt kê mọi tệp sẽ chạm tới và lý do.",
      "Mỗi phương án nêu rủi ro chính; lựa chọn đề xuất có lý do trong 1–2 câu.",
    ],
  },
  {
    id: "qa",
    label: "Edge-case & Test",
    instruction:
      "Angle QA: focus on edge cases and tests. motionSpecs must enumerate edge cases (empty, huge, slow network, error, concurrent actions, small viewport, keyboard-only, reduced motion) for this feature; verification must be concrete automated or manual test cases. The agent should write or update tests before or alongside the fix.",
    intent: "Harden this feature against edge cases and cover it with tests.",
    intentVi: "Gia cố tính năng trước các trường hợp biên và phủ bằng kiểm thử.",
    guard: [
      "Write or update tests for each edge case before changing behavior; do not delete existing tests.",
    ],
    guardVi: ["Viết hoặc cập nhật kiểm thử cho từng trường hợp biên trước khi đổi hành vi; không xóa kiểm thử cũ."],
    verify: [
      "Edge cases covered: empty state, very long content, slow network, request failure, double submit, 360px viewport, keyboard-only.",
      "All new and existing tests pass.",
    ],
    verifyVi: [
      "Đã phủ các trường hợp: trống, nội dung rất dài, mạng chậm, lỗi yêu cầu, bấm gửi hai lần, màn 360px, chỉ dùng bàn phím.",
      "Mọi kiểm thử mới và cũ đều đạt.",
    ],
  },
  {
    id: "review",
    label: "Review & Audit",
    instruction:
      "Angle REVIEW: the agent should audit the existing implementation instead of building. Cover UX, accessibility, security (input validation, secrets, XSS, auth), performance, and tech debt. motionSpecs = audit checklist; verification = a findings report ordered by severity with a concrete fix for each.",
    intent: "Audit the existing implementation for UX, accessibility, security, performance, and tech debt; report findings before fixing.",
    intentVi: "Rà soát phần đã làm về UX, trợ năng, bảo mật, hiệu năng và nợ kỹ thuật; báo cáo trước khi sửa.",
    guard: [
      "Do not refactor during the audit; only report findings with file and line references.",
      "Rank findings by severity (critical / major / minor) with a concrete fix for each.",
    ],
    guardVi: [
      "Không refactor khi đang rà soát; chỉ báo cáo kèm tệp và dòng.",
      "Xếp phát hiện theo mức độ (nghiêm trọng / lớn / nhỏ), mỗi mục có cách sửa cụ thể.",
    ],
    verify: [
      "Report covers UX, accessibility, security, performance, and tech debt.",
      "Every finding has a severity, a location, and a proposed fix.",
    ],
    verifyVi: [
      "Báo cáo phủ UX, trợ năng, bảo mật, hiệu năng và nợ kỹ thuật.",
      "Mỗi phát hiện có mức độ, vị trí và đề xuất sửa.",
    ],
  },
];

export const ANGLE_MAP = Object.fromEntries(ANGLES.map((a) => [a.id, a])) as Record<ForgeAngle, AngleDef>;

interface NudgeRule {
  match: RegExp;
  /** Skip when the user already answered it. */
  answered: RegExp;
  nudge: Nudge;
}

const NUDGE_RULES: NudgeRule[] = [
  {
    match: /(luu|persist|f5|tai lai|reload|du lieu|data|yeu thich|favorite|lich su|history)/,
    answered: /(localstorage|supabase|database|\bdb\b|server|indexeddb|cookie)/,
    nudge: { question: "Lưu dữ liệu ở đâu?", options: ["localStorage trên máy", "Supabase (đồng bộ nhiều máy)"] },
  },
  {
    match: /(nut|button|form|nhap|input|gui|submit|tim kiem|search|api|tai|load)/,
    answered: /(loi|error|retry|that bai|fail)/,
    nudge: { question: "Khi lỗi thì sao?", options: ["Báo lỗi tại chỗ + nút Thử lại", "Tự thử lại 2 lần rồi báo"] },
  },
  {
    match: /(giao dien|ui|man hinh|trang|layout|bo cuc|nut|popup|modal|menu)/,
    answered: /(mobile|dien thoai|ipad|desktop|laptop|360|responsive)/,
    nudge: { question: "Thiết bị ưu tiên?", options: ["Desktop trước", "Mobile trước (360px)"] },
  },
  {
    match: /(sua|fix|loi|bug|doi|thay)/,
    answered: /(chi sua|toi thieu|refactor|viet lai)/,
    nudge: { question: "Phạm vi sửa?", options: ["Chỉ sửa tối thiểu", "Được refactor phần liên quan"] },
  },
];

export function offlineNudges(rawInput: string): Nudge[] {
  const n = normalize(rawInput);
  return NUDGE_RULES.filter((r) => r.match.test(n) && !r.answered.test(n))
    .map((r) => r.nudge)
    .slice(0, 2);
}

export function sanitizeNudges(v: unknown): Nudge[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x) => ({
      question: typeof x.question === "string" ? x.question.trim().slice(0, 120) : "",
      options: Array.isArray(x.options)
        ? x.options.filter((o): o is string => typeof o === "string" && !!o.trim()).map((o) => o.trim().slice(0, 80)).slice(0, 3)
        : [],
    }))
    .filter((x) => x.question && x.options.length >= 2)
    .slice(0, 2);
}

interface Rule {
  vi: string[];
  match: RegExp;
  intent: string;
  specs: string[];
  verify: string[];
  terms: { from: string; term: string }[];
  /** Do not fire when this also matches (a more specific rule owns the request). */
  skip?: RegExp;
}

/** Ambition words: the user wants a showcase scroll effect, not a layout fix. */
const SCROLL_FX = /(parallax|cinematic|dien anh|scroll[- ]?(driven|trigger)|scrollytelling|hieu ung (khi |theo )?cuon|cuon (toi dau|den dau)|theo (tien do )?cuon|ghim (khoi|section|man)|pinned|\b3d\b|lenis|gsap)/;

/** Matched against diacritic-stripped, lowercased input. */
const RULES: Rule[] = [
  {
    vi: ["Giữ nút thao tác chính luôn hiển thị khi nội dung dài hoặc người dùng cuộn.","Chia bảng thành cột `flex`: đầu và chân `shrink-0`, thân `flex-1 min-h-0 overflow-y-auto`.","Chỉ cuộn phần thân (`inner scroll`), ghim chân bảng ở mọi chiều cao.","Nếu cần giữ đầu trang, dùng `position: sticky; top: 0` và viền mảnh khi cuộn.","Thêm hơn 50 mục, nút vẫn hiện mà không cần cuộn trang.","Thử 360×640 và 1440×900, kiểm tra nút và thanh cuộn kép."],
    match: /(mat nut|nut (bi )?(mat|bien mat|an)|khong thay nut|cuon|scroll|tran ra|bi tran|overflow)/,
    skip: SCROLL_FX,
    intent: "Fix the layout so primary action buttons never disappear when content grows or the user scrolls.",
    specs: [
      "Make the panel a flex column: header (shrink-0) / body (`flex-1 min-h-0 overflow-y-auto`) / footer (shrink-0).",
      "Only the inner body scrolls (inner scroll); the action footer stays pinned and visible at all viewport heights.",
      "If the page header must stay visible, use `position: sticky; top: 0` with a hairline border on scroll.",
    ],
    verify: [
      "Add 50+ items: the action buttons remain visible without scrolling the page.",
      "Resize to 360×640 and 1440×900: no clipped or hidden buttons, no double scrollbars.",
    ],
    terms: [
      { from: "mất nút khi cuộn", term: "overflow" },
      { from: "dính mép", term: "sticky" },
    ],
  },
  {
    vi: ["Giữ dữ liệu khi tải lại trang bằng F5.","Lưu `JSON` vào `localStorage` với khóa có phiên bản và `debounce` 300ms sau mỗi thay đổi.","Khôi phục trong `useEffect` để tránh lệch `hydration`, hiện `skeleton` trong lúc chờ.","Bọc `JSON.parse` bằng `try/catch`, dùng mặc định nếu dữ liệu cũ hoặc hỏng.","Điền dữ liệu rồi nhấn F5, kiểm tra mọi giá trị được khôi phục.","Mở cửa sổ riêng tư, kiểm tra giá trị mặc định và cảnh báo `console` hoặc `hydration`."],
    match: /(f5|reload|tai lai|refresh|mat du lieu|mat data|luu lai|persist)/,
    intent: "Persist user state so a page reload (F5) never loses data.",
    specs: [
      "Persist the relevant state to `localStorage` (versioned key, JSON) on every change, debounced 300ms.",
      "Rehydrate on mount inside `useEffect` to avoid SSR hydration mismatch; render a skeleton until rehydrated.",
      "Guard against corrupted/stale data: wrap JSON.parse in try/catch and fall back to defaults.",
    ],
    verify: [
      "Fill in data → press F5 → everything is restored exactly.",
      "Open in a private window: app starts cleanly with defaults, no console errors or hydration warnings.",
    ],
    terms: [
      { from: "F5 mất dữ liệu", term: "persist" },
      { from: "lưu trình duyệt", term: "localStorage" },
      { from: "lệch server/client", term: "hydration" },
    ],
  },
  {
    vi: ["Hiển thị trạng thái tải để giao diện không đứng hình hoặc nhảy bố cục.","Dùng `shimmer skeleton` cùng kích thước với nội dung cuối.","Chừa chỗ bằng `min-height` hoặc `aspect-ratio` để `CLS` dưới 0.1.","Khóa nút gửi khi chờ (`aria-busy`), hiện lỗi tại chỗ và nút `Retry`.","Thử `Slow 3G`, kiểm tra khung chờ hiện ngay và nội dung không nhảy.","Giả lập lỗi, kiểm tra `Retry` hoạt động và giữ dữ liệu đã nhập."],
    match: /(dang tai|\bloading\b|\bload\b|cho tai|cho lau|spinner|skeleton|\bxoay\b|dung hinh)/,
    intent: "Add a polished loading state so the UI never looks frozen or jumps when data arrives.",
    specs: [
      "Replace spinners with a shimmer skeleton that mirrors the final layout dimensions.",
      "Reserve space for async content (`min-height`/`aspect-ratio`) to keep layout shift (CLS) < 0.1.",
      "Disable the submit button while pending (`aria-busy`) and show an inline error state with Retry on failure.",
    ],
    verify: [
      "Throttle network to Slow 3G: skeleton appears instantly and content swaps in without jumping.",
      "Force the request to fail: an inline error with a working Retry button appears; user input is preserved.",
    ],
    terms: [
      { from: "đang tải", term: "skeleton" },
      { from: "giật khi tải xong", term: "layout shift" },
    ],
  },
  {
    vi: ["Thêm chuyển động tự nhiên và giữ hiệu năng tương tác.","Dùng `Framer Motion` với `type: spring`, `stiffness: 400`, `damping: 30` thay cho chuyển động tuyến tính.","Chỉ dùng `transform` và `opacity` để giữ 60fps.","Với `prefers-reduced-motion`, chỉ chuyển độ mờ.","Kiểm tra `Chrome DevTools Performance` đạt 60fps, không có `long task` hay `layout thrash`.","Bật `Reduce Motion` và kiểm tra hiệu ứng chỉ đổi độ mờ."],
    match: /(muot|hieu ung|animation|chuyen dong|dong mo|motion|transition|bouncy|spring)/,
    intent: "Add smooth, physical-feeling motion to the interaction without hurting performance.",
    specs: [
      "Use spring transitions (Framer Motion `type: \"spring\", stiffness: 400, damping: 30`) instead of linear/ease durations.",
      "Animate only `transform` and `opacity` to stay on the compositor at 60fps.",
      "Respect `prefers-reduced-motion`: fall back to opacity-only fades.",
    ],
    verify: [
      "Chrome DevTools Performance: no long tasks or layout thrash during the animation; steady 60fps.",
      "Enable Reduce Motion in the OS: animations become simple fades.",
    ],
    terms: [
      { from: "mượt, nảy", term: "spring" },
      { from: "giảm chuyển động", term: "reduced motion" },
    ],
  },
  {
    vi: ["Hiển thị nội dung trong `modal dialog` có hỗ trợ trợ năng.","Dùng `role=\"dialog\"`, `aria-modal` và `focus trap`, cho đóng bằng Esc hoặc nhấp nền.","Mở bằng `spring`, tăng `scale` 0.96→1 kết hợp đổi độ mờ và khóa cuộn trang.","Dùng Tab để kiểm tra tiêu điểm nằm trong hộp thoại, đóng bằng Esc và nhấp nền rồi kiểm tra tiêu điểm được trả lại."],
    match: /(popup|hop thoai|modal|dialog|cua so noi)/,
    intent: "Show the content in an accessible modal dialog.",
    specs: [
      "Modal dialog with `role=\"dialog\"`, `aria-modal`, focus trap, dismiss on backdrop click and Esc.",
      "Enter: scale 0.96→1 + fade with a spring; lock body scroll while open.",
    ],
    verify: ["Open, Tab through: focus never escapes the modal; Esc and backdrop click both close it and restore focus."],
    terms: [{ from: "hộp thoại", term: "modal" }],
  },
  {
    vi: ["Giữ tìm kiếm phản hồi nhanh và hạn chế gọi `API` liên tục.","Dùng `debounce` 300ms và `AbortController` để hủy yêu cầu cũ, tránh `race condition`.","Hiện báo tải nhẹ và trạng thái trống nếu không có kết quả.","Gõ nhanh ‘hello’, kiểm tra chỉ gửi một yêu cầu khi dừng gõ và kết quả cũ không xuất hiện lại."],
    match: /(tim kiem|search|go phim|goi api nhieu|spam api)/,
    intent: "Make search responsive without spamming the API.",
    specs: [
      "Debounce the search input by 300ms; cancel in-flight requests with AbortController to avoid race conditions.",
      "Show a subtle inline loading indicator, and an empty state when there are no results.",
    ],
    verify: ["Type 'hello' quickly: exactly one network request fires after typing stops; results never flicker back to stale data."],
    terms: [
      { from: "chờ gõ xong", term: "debounce" },
      { from: "kết quả cũ đè kết quả mới", term: "race condition" },
    ],
  },
  {
    vi: ["Dựng hiệu ứng chạy theo cuộn (`scroll-driven`) mượt, có điểm nhấn điện ảnh mà không làm chậm trang.","Gắn tiến độ hoạt ảnh với vị trí cuộn (`GSAP ScrollTrigger` với `scrub`, hoặc `useScroll` của `Framer Motion`); ghim khối chính bằng `pinned section` trong lúc nội dung đổi.","Bật `smooth scroll` (Lenis) một lần ở gốc app; chỉ hoạt ảnh `transform`/`opacity`; cảnh `Three.js`/`WebGL` tải lười và dừng khi ra khỏi màn hình.","Lấy sẵn từ Magic UI (https://magicui.design, MIT): `Text Reveal`, `Scroll Based Velocity`, `Blur Fade`; được chép, giữ ghi chú giấy phép.","Với `prefers-reduced-motion`: bỏ ghim, bỏ `scrub`, hiện nội dung tĩnh theo thứ tự.","Cuộn nhanh lên xuống: hoạt ảnh bám đúng vị trí, không giật, không nhảy bố cục.","Bật `Reduce Motion`: trang vẫn đọc được trọn nội dung, không có khối ghim."],
    match: SCROLL_FX,
    intent: "Build a cinematic scroll-driven effect that stays smooth and does not slow the page down.",
    specs: [
      "Tie animation progress to scroll position (GSAP `ScrollTrigger` with `scrub`, or Framer Motion `useScroll` + `useTransform`); hold the key block with a pinned section while its content changes.",
      "Enable smooth scroll (Lenis) once at the app root; animate only `transform`/`opacity`; lazy-load any Three.js/WebGL scene and pause it when off-screen (`IntersectionObserver`).",
      resourceLine("magicui", "start from Text Reveal, Scroll Based Velocity or Blur Fade instead of writing the effect from zero"),
      "With `prefers-reduced-motion`: drop pinning and scrub, show the content statically in reading order.",
    ],
    verify: [
      "Scroll fast up and down: animation tracks the scroll position exactly, no jank, no layout shift (Performance panel: no long tasks).",
      "Enable Reduce Motion: every piece of content is still readable, nothing is pinned.",
    ],
    terms: [
      { from: "hiệu ứng theo cuộn", term: "scroll-driven animation" },
      { from: "ghim khối khi cuộn", term: "pinned section" },
      { from: "cuộn mượt", term: "smooth scroll" },
    ],
  },
  {
    vi: ["Dựng trang giới thiệu (`landing page`) từ các khối rõ vai trò, đủ cho bản `MVP`.","Chia trang thành các khối theo thứ tự: `hero section` → `social proof` (logo) → tính năng (`bento grid` hoặc thẻ) → bảng giá → `FAQ` → `CTA` cuối → chân trang.","Mỗi khối là một component riêng, nhận nội dung qua props; không thêm thư viện chỉ để làm một hiệu ứng.","Lấy khối Tailwind ở HyperUI (https://www.hyperui.dev, MIT): `Announcements`, `CTAs`, `FAQs`, `Pricing`, `Logo Clouds`; được chép, giữ ghi chú giấy phép.","Ở 360px và 1440px: không tràn ngang, nút hành động chính trong `hero` nhìn thấy ngay.","`Lighthouse` (mobile): `Performance` ≥ 90, `CLS` < 0.1."],
    match: /(landing|trang gioi thieu|trang chu san pham|hero|bang gia|pricing|\bmvp\b|testimonial|loi chung thuc|ui block|khoi dung san)/,
    intent: "Build the landing page from clearly scoped blocks, good enough for an MVP launch.",
    specs: [
      "Compose the page in this order: hero section → social proof (logo strip) → features (bento grid or cards) → pricing → FAQ → final CTA → footer.",
      "One component per block, content passed as props; no new dependency just for a single effect.",
      resourceLine("hyperui", "copy the closest Announcements / CTAs / FAQs / Pricing / Logo Clouds blocks and restyle them with the project tokens"),
    ],
    verify: [
      "At 360px and 1440px: no horizontal overflow; the hero's primary CTA is visible without scrolling.",
      "Lighthouse (mobile): Performance ≥ 90 and CLS < 0.1.",
    ],
    terms: [
      { from: "khối đầu trang", term: "hero section" },
      { from: "lưới thẻ tính năng", term: "bento grid" },
    ],
  },
  {
    vi: ["Thêm nền chuyển động bằng `shader` mà không làm nóng máy hay che chữ.","Dùng một `WebGL2 fragment shader` vẽ vào `<canvas>` đặt sau nội dung (`position: absolute; inset: 0; z-index: -1`), lặp liền mạch (`seamless loop`).","Giới hạn `devicePixelRatio` ≤ 1.5, dừng `requestAnimationFrame` khi ra khỏi màn hình hoặc tab ẩn; khi không có WebGL hoặc bật `prefers-reduced-motion` thì dùng ảnh tĩnh/gradient CSS.","Dùng Paper Shaders (`npm i @paper-design/shaders-react`, Apache-2.0) thay vì tự viết GLSL: `MeshGradient`, `GrainGradient`, `Dithering`, `LiquidMetal`, `GodRays`, `Waves`.","Chữ trên nền đạt tương phản `WCAG AA` (4.5:1) ở mọi khung hình của vòng lặp.","Chuyển tab rồi quay lại: GPU về gần 0 khi ẩn; `Reduce Motion` chỉ còn nền tĩnh."],
    match: /(shader|webgl|nen (dong|chuyen dong|dong dong)|gradient (dong|chuyen dong|loang)|mesh gradient|aurora|cuc quang|\bgrain\b|hat nhieu|noise (texture|nen)|halftone|dither|liquid metal|kim loai long)/,
    intent: "Add an animated shader background that stays light on the GPU and never hurts text legibility.",
    specs: [
      "Render one WebGL2 fragment shader into a `<canvas>` behind the content (`position: absolute; inset: 0; z-index: -1`) as a seamless loop.",
      "Cap `devicePixelRatio` at 1.5; stop `requestAnimationFrame` when off-screen or the tab is hidden; fall back to a static image/CSS gradient without WebGL or under `prefers-reduced-motion`.",
      resourceLine("paper-shaders", "use MeshGradient, GrainGradient, Dithering, LiquidMetal, GodRays or Waves instead of hand-written GLSL"),
    ],
    verify: [
      "Text over the background meets WCAG AA contrast (4.5:1) at every frame of the loop.",
      "Switch tabs and back: GPU usage drops to ~0 while hidden; Reduce Motion shows only the static fallback.",
    ],
    terms: [
      { from: "nền chuyển động", term: "shader background" },
      { from: "dải màu loang", term: "mesh gradient" },
      { from: "hạt nhiễu", term: "film grain" },
    ],
  },
  {
    vi: ["Thiết kế lại thanh điều hướng theo một kiểu mẫu đã kiểm chứng trên trang thật.","Chọn đúng một kiểu: `static`, `dropdown`, `mega menu`, `full-screen menu` hoặc `side bar`; trên điện thoại đổi thành nút menu mở `full-screen menu` hoặc `drawer`.","Dính đầu trang (`position: sticky`), cân nhắc `hide on scroll`; liên kết hiện tại có `aria-current=\"page\"`; mở/đóng menu bằng bàn phím, Esc đóng và trả tiêu điểm.","Xem mẫu thật ở Navbar Gallery (https://navbar.gallery) theo đúng kiểu đã chọn trước khi dựng.","Dùng Tab đi hết navbar và menu con: thứ tự hợp lý, Esc đóng menu, tiêu điểm về nút mở.","Ở 360px: không tràn ngang, mọi liên kết vào được qua menu điện thoại."],
    match: /(navbar|nav bar|thanh dieu huong|thanh menu|menu (tren|dau trang|dieu huong)|mega ?menu|hamburger|menu dien thoai)/,
    intent: "Redesign the navbar around one proven pattern seen on real sites.",
    specs: [
      "Pick exactly one pattern: static, dropdown, mega menu, full-screen menu, or side bar; on phones collapse into a menu button that opens a full-screen menu or drawer.",
      "Stick it to the top (`position: sticky`), consider hide on scroll; mark the current link with `aria-current=\"page\"`; menus open/close by keyboard, Esc closes and returns focus.",
      resourceLine("navbar-gallery", "look at real examples of the chosen pattern before building"),
    ],
    verify: [
      "Tab through the navbar and its submenus: logical order, Esc closes, focus returns to the trigger.",
      "At 360px: no horizontal overflow and every link is reachable through the mobile menu.",
    ],
    terms: [
      { from: "menu nhiều cột", term: "mega menu" },
      { from: "ẩn khi cuộn xuống", term: "hide on scroll" },
      { from: "thanh dính đầu trang", term: "sticky" },
    ],
  },
  {
    vi: [
      "Chọn một bộ icon thống nhất hợp cá tính app thay vì trộn nhiều nét rời rạc.",
      "Khóa đúng 1 bộ và 1 kiểu nét xuyên suốt (sắc kỹ thuật: Lucide/Radix; có chiều sâu Duotone: Phosphor/Solar; bo tròn thân thiện: MingCute/Heroicons; phủ rộng/retro: Tabler/Pixelarticons), cùng kích thước và `stroke-width` đồng đều.",
      "Dùng Phosphor Icons (https://phosphoricons.com, MIT, `npm i @phosphor-icons/react`) hoặc bộ hợp gu nhất trong 8 bộ icon của Prompting; giữ ghi chú giấy phép trong `THIRD_PARTY_NOTICES.md`.",
      "Kiểm toàn màn hình: mọi icon cùng một bộ, không lệch độ dày nét, đủ tương phản ở cả chế độ sáng và tối.",
    ],
    match: /(icon|bieu tuong|duotone|bo icon|thu vien icon|phosphor|mingcute|tabler|heroicons|radix|pixelart)/,
    intent: "Standardize on one open-source icon pack that matches the app's personality instead of mixing stroke styles.",
    specs: [
      "Lock exactly one icon pack and one visual style across the screen (technical: Lucide/Radix; depth/duotone: Phosphor/Solar; friendly rounded: MingCute/Heroicons; broad/retro: Tabler/Pixelarticons) with consistent size and stroke width.",
      resourceLine("phosphor-icons", "pick one weight (Regular, Bold, Fill, or Duotone) — or switch to Lucide, Radix, Solar, MingCute, Heroicons, Tabler, or Pixelarticons to fit the app"),
    ],
    verify: [
      "Audit every icon on the screen: single pack, uniform optical weight and alignment, and WCAG AA contrast in both light and dark themes.",
    ],
    terms: [
      { from: "biểu tượng hai tông", term: "duotone icon" },
      { from: "độ dày nét", term: "stroke width" },
    ],
  },
];

function matchRules(n: string): Rule[] {
  return RULES.filter((r) => r.match.test(n) && !r.skip?.test(n));
}

function bullets(lines: string[]): string {
  return lines.map((l) => `- ${l}`).join("\n");
}

function checklist(lines: string[]): string {
  return lines.map((l) => `- [ ] ${l}`).join("\n");
}

/** A prompt both User and an agent can read in seconds: few details, one or two checks. */
export const LIMITS = { details: 4, extraGuardrails: 2, checks: 2 };

/** Checks the agent already runs from its own CLAUDE.md/AGENTS.md; repeating them makes it over-verify. */
const BOILERPLATE =
  /(npm run build|type-?check|console warning|all (new and existing )?tests pass|existing test suite|zero regressions|list the files you plan|summari[sz]e the diff|cảnh báo console|liệt kê tệp sẽ sửa|kiểm thử (mới và )?cũ đều đạt|bộ kiểm thử hiện có)/i;

/** Library lines carry a licence duty and the exact component names, so they survive the cut first. */
const MUST_KEEP = /(Source:|Visual reference|https?:\/\/|`npm i )/;

function keepLines(text: string, max: number): string {
  const lines = text.split("\n").filter((l) => l.trim() && !BOILERPLATE.test(l));
  return [...lines.filter((l) => MUST_KEEP.test(l)), ...lines.filter((l) => !MUST_KEEP.test(l))]
    .slice(0, max)
    .join("\n");
}

/** Cut every source (offline rules, angles, Groq) to the compact shape. Guardrails the user picked always stay. */
export function compactSections(s: ForgeSections, pickedGuardrails: number): ForgeSections {
  return {
    ...s,
    motionSpecs: keepLines(s.motionSpecs, LIMITS.details),
    guardrails: keepLines(s.guardrails, pickedGuardrails + LIMITS.extraGuardrails),
    verification: keepLines(s.verification, LIMITS.checks),
  };
}

export function toUpgradedTerm(from: string, term: string, extra?: Partial<UpgradedTerm>): UpgradedTerm {
  const g = lookupTerm(term);
  return {
    from,
    term: g?.term ?? term,
    specimenId: extra?.specimenId ?? g?.specimenId,
    ipa: extra?.ipa || g?.ipa || "",
    meaning: extra?.meaning || g?.meaning || "",
  };
}

export function specimenTerms(ids: string[]): UpgradedTerm[] {
  return ids
    .map((id) => SPECIMEN_MAP[id])
    .filter(Boolean)
    .map((s) => ({ from: s.nameVi, term: s.name, specimenId: s.id, ipa: s.ipa, meaning: s.description }));
}

export function dedupeTerms(terms: UpgradedTerm[]): UpgradedTerm[] {
  const seen = new Set<string>();
  return terms.filter((t) => {
    const k = t.term.toLowerCase();
    if (!t.term || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function offlineForge(req: ForgeRequest): ForgeSections {
  const n = normalize(req.rawInput);
  const rules = matchRules(n);
  const selected = req.selectedSpecimens.filter((id) => SPECIMEN_MAP[id]);

  const angle = ANGLE_MAP[req.angle ?? "direct"] ?? ANGLE_MAP.direct;
  const intentLines: string[] = [];
  if (angle.intent) intentLines.push(angle.intent);
  if (rules.length) intentLines.push(...rules.map((r) => r.intent));
  else if (angle.id === "direct" || angle.id === "qa") intentLines.push("Implement the change described in the original request below, keeping the diff minimal and focused.");
  intentLines.push(`Original request (Vietnamese): "${req.rawInput.trim()}"`);
  if (req.projectContext?.trim()) intentLines.push(`Project context: ${req.projectContext.trim()}`);

  const specLines = [
    ...selected.map((id) => SPECIMEN_MAP[id].promptSnippet),
    ...rules.flatMap((r) => r.specs),
  ];
  const guard = guardrailText(req.guardrails);
  guard.push(...angle.guard);

  const verifyLines = [...angle.verify, ...rules.flatMap((r) => r.verify)];

  const ruleTerms = rules.flatMap((r) => r.terms.map((t) => toUpgradedTerm(t.from, t.term)));
  const suggested = Array.from(new Set([...matchSpecimensForText(req.rawInput), ...rules.flatMap((r) => r.terms.map((t) => lookupTerm(t.term)?.specimenId).filter((x): x is string => Boolean(x)))]))
    .filter((id) => !selected.includes(id))
    .slice(0, 4);

  return compactSections(
    {
      intent: intentLines.join("\n"),
      motionSpecs: bullets(specLines),
      guardrails: bullets(guard),
      verification: checklist(verifyLines),
      upgradedTerms: dedupeTerms([...specimenTerms(selected), ...ruleTerms]),
      suggestedSpecimenIds: suggested,
      nudges: offlineNudges(req.rawInput),
    },
    req.guardrails.length,
  );
}

export function assembleMarkdown(s: ForgeSections, format: ForgeFormat = "standard"): string {
  const images = referenceImagesMarkdown(s.referenceImages);
  const body = assembleBody(s, format);
  return images ? `${body}\n\n${images}` : body;
}

function assembleBody(s: ForgeSections, format: ForgeFormat): string {
  if (format === "short") {
    const specs = s.motionSpecs.split("\n").filter(Boolean).slice(0, 6).join("\n");
    return `**Task:** ${s.intent.split("\n").filter(Boolean).join(" ")}\n\n${specs}\n${s.guardrails}\n\n**Done when:** ${s.verification
      .split("\n")
      .filter(Boolean)
      .map((l) => l.replace(/^- \[ \] /, ""))
      .join(" · ")}`;
  }
  if (format === "criteria") {
    const specsAsCriteria = s.motionSpecs
      .split("\n")
      .map((l) => l.replace(/^- /, "- [ ] "))
      .join("\n");
    return `# Task\n${s.intent}\n\n## Acceptance Criteria\n${specsAsCriteria}\n${s.verification}\n\n## Constraints\n${s.guardrails}`;
  }
  return [
    `## Goal\n${s.intent}`,
    s.motionSpecs.trim() ? `## Details\n${s.motionSpecs}` : "",
    s.guardrails.trim() ? `## Scope\n${s.guardrails}` : "",
    s.verification.trim() ? `## Done when\n${s.verification}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function buildResponse(
  s: ForgeSections,
  format: ForgeFormat | undefined,
  started: number,
  provider: ForgeResponse["provider"],
  markdownVi: string,
  angle: ForgeAngle = "direct",
): ForgeResponse {
  return {
    ...s,
    markdownVi,
    markdown: assembleMarkdown(s, format),
    angle,
    latencyMs: Date.now() - started,
    provider,
  };
}

export const GLOSSARY_TERM_LIST = GLOSSARY.map((g) => g.term);


export function offlineMarkdownVi(req: ForgeRequest, offline: ForgeSections): string {
  const rules = matchRules(normalize(req.rawInput));
  const specs = req.selectedSpecimens.flatMap(id => {
    const s = SPECIMEN_MAP[id];
    return s ? [`${s.description} (\`${s.name}\`: ${s.spec})`] : [];
  });
  specs.push(...rules.flatMap(r => r.vi.slice(1, 1 + r.specs.length)));
  const angle = ANGLE_MAP[req.angle ?? "direct"] ?? ANGLE_MAP.direct;
  const buildsCode = angle.id === "direct" || angle.id === "qa";
  const mirror = compactSections({
    ...offline,
    intent: [angle.intentVi, ...(rules.length ? rules.map(r => r.vi[0]) : buildsCode ? ["Triển khai yêu cầu sau với phạm vi thay đổi tối thiểu."] : []), req.rawInput, req.projectContext].filter(Boolean).join("\n"),
    motionSpecs: bullets(specs),
    guardrails: bullets([...req.guardrails.map(id => GUARDRAILS.find(g => g.id === id)?.vi ?? id), ...angle.guardVi]),
    verification: checklist([...angle.verifyVi, ...rules.flatMap(r => r.vi.slice(1 + r.specs.length))]),
  }, req.guardrails.length);
  return assembleMarkdown(mirror, req.format).replace(/^## Goal$/m, "## Mục tiêu").replace(/^## Details$/m, "## Chi tiết").replace(/^## Scope$/m, "## Phạm vi").replace(/^## Done when$/m, "## Xong khi").replace(/^# Task$/m, "# Nhiệm vụ").replace(/^## Acceptance Criteria$/m, "## Tiêu chí nghiệm thu").replace(/^## Constraints$/m, "## Giới hạn").replace("**Task:**", "**Nhiệm vụ:**").replace("**Done when:**", "**Hoàn tất khi:**");
}
