// Gu "giàu" (đang thử, 14/12): mỗi gu có tinh thần, dấu hiệu nhận ra từ xa, ngữ pháp chuyển động,
// luật cứng và app thật làm chứng, để agent chốt một "hợp đồng gu" 5 dòng trước khi dựng.
// Cách làm học từ Taste Brain (taste-brain.eziominh.workers.dev): hợp đồng style 3-5 dòng, Don't là luật cứng,
// ghép X + Y thì X giữ nền còn Y chỉ góp một chiều. Chữ ở đây do Prompting tự viết, không chép spec của họ.
// Chỉ 3 gu thử trước; gu nào qua chấm mù mới làm tiếp cho gu khác.

export interface GuTaste {
  /** "trial" cho tới khi một vòng chấm mù cho thấy hợp đồng làm bản dựng đẹp hơn. */
  status: "trial";
  /** Một câu: gu này nghĩ thế nào, không chỉ trông thế nào. */
  essence: string;
  /** Từ agent hay gõ khi tìm gu này (Anh + Việt). */
  aliases: string[];
  useFor: string;
  avoidFor: string;
  /** Dấu hiệu nhìn từ xa vẫn nhận ra, theo 3 dòng của hợp đồng (viết thường, nối sau token). */
  look: { color: string; type: string; layout: string };
  motion: string;
  /** Luật cứng: phá thì phải nói lý do trong báo cáo. */
  donts: string[];
  /** App thật hoặc nguồn kiểm được, không phải ảnh cũ. */
  evidence: { name: string; where: string }[];
  /** Ghép X + Y: gu là X; mỗi specimen chỉ góp đúng một chiều. */
  mix: { specimen: string; gives: string }[];
}

export const GU_TASTE: Record<string, GuTaste> = {
  "braun-silver": {
    status: "trial",
    essence: "Ít mà tốt hơn: mỗi thứ trên màn là một nút trên máy, có chỗ cố định và làm đúng một việc; màu cam chỉ dành cho việc chính.",
    aliases: ["braun", "dieter rams", "industrial minimal", "swiss", "tối giản công nghiệp", "công cụ sáng", "xưởng làm việc"],
    useFor: "Công cụ làm việc nền sáng: xưởng duyệt, bảng điều khiển, form cài đặt, app mở ra để làm chứ không để ngắm.",
    avoidFor: "App giải trí cần ấm áp; trang quảng bá cần ảnh lớn; màn có hai hành động quan trọng ngang nhau (màu cam sẽ bị chia đôi).",
    look: {
      color: "đúng một điểm cam mỗi màn, nhìn từ xa vẫn biết bấm vào đâu; còn lại là bạc, trắng và mực.",
      type: "một họ chữ, vài độ đậm; số liệu dùng chữ số đều cột (tabular-nums), canh thẳng hàng như mặt đồng hồ đo.",
      layout: "lưới thẳng, chữ canh trái, mép phải để tự do; mỗi ô có khối rõ; khoảng trắng là một phần bố cục, không phải chỗ thừa.",
    },
    motion: "Bật như công tắc: một đường cong cubic-bezier(.7,0,.2,1), 120-180 ms, không nảy, không lò xo; thanh tiến độ và đường kẻ chạy tuyến tính.",
    donts: [
      "Không gradient, không bóng đổ lớn, không nhiễu hạt.",
      "Không quá một màu nhấn; đạt hay lỗi báo bằng màu chữ và nhãn, không tô cả khối.",
      "Không chia nhiều cột mảnh: mỗi ô phải có khối, nhìn ra bảng điều khiển chứ không ra biểu đồ.",
      "Không hiệu ứng nảy hay lò xo.",
    ],
    evidence: [
      { name: "Prompting, Xưởng UI", where: "http://127.0.0.1:3000/studio (app thật)" },
      { name: "Dieter Rams, 10 nguyên tắc thiết kế tốt", where: "https://www.vitsoe.com/us/about/good-design" },
    ],
    mix: [
      { specimen: "tactile-press", gives: "cảm giác bấm phím vật lý" },
      { specimen: "progress-bar", gives: "thanh tiến độ tuyến tính" },
      { specimen: "inner-scroll", gives: "cuộn trong ô, khung ngoài đứng yên" },
    ],
  },
  "vscode-desk": {
    status: "trial",
    essence: "Buồng lái: mọi ô đều đang chạy, mắt chỉ cần biết ô nào đang được chọn và ô nào đang chờ mình.",
    aliases: ["vs code", "vscode", "ide", "terminal", "cockpit", "multi pane", "agent dashboard", "desk", "buồng lái", "nhiều ô", "điều phối agent"],
    useFor: "Bảng điều phối agent, terminal nhiều phiên, log trực tiếp, công cụ cho người đã quen tay (như Desk).",
    avoidFor: "Người mới hoặc khách; màn đọc dài; điện thoại dùng một tay (ô chia quá nhỏ).",
    look: {
      color: "màu nhấn chỉ ở ô đang chọn và trạng thái; ô đang chọn nối liền vào nội dung, các ô khác lùi tối.",
      type: "chữ mono cho thanh trạng thái, số và log; nhãn ngắn, không câu dài.",
      layout: "nhiều ô sát nhau, vạch mảnh 1px và đường dóng thụt lề thay cho khung đậm; thanh trạng thái ở mép chứa số thay cho nút; không phí khoảng trống dọc.",
    },
    motion: "Gần như đứng yên: đổi ô tức thì (dưới 100 ms); chỉ trạng thái đang chờ có nhịp chậm 1,5-2 giây để mắt bắt được; không trượt cả màn.",
    donts: [
      "Không glow hay neon trang trí; màu sáng chỉ dành cho ô đang chọn và trạng thái.",
      "Không bo góc quá 8px, không thẻ nổi có bóng đổ.",
      "Không để header riêng ăn chiều cao: gộp vào thanh tab.",
      "Không báo 'đang chờ bạn' chỉ bằng màu; kèm chữ hoặc biểu tượng.",
    ],
    evidence: [
      { name: "Desk", where: "http://127.0.0.1:6856 (app thật)" },
      { name: "VS Code, bố cục cửa sổ", where: "https://code.visualstudio.com/docs/getstarted/userinterface" },
    ],
    mix: [
      { specimen: "split-pane", gives: "chia ô kéo được" },
      { specimen: "status-pulse", gives: "nhịp chậm cho trạng thái đang chờ" },
      { specimen: "inner-scroll", gives: "mỗi ô cuộn riêng" },
    ],
  },
  notion: {
    status: "trial",
    essence: "Trang để học và ghi: mắt ở trên chữ hàng chục phút, nên chữ là nhân vật chính và khung app chỉ hiện ra khi tay cần tới.",
    aliases: ["notion", "docs", "document", "reading", "notes", "study", "ghi chú", "tài liệu", "bài học", "trang đọc", "học tập"],
    useFor: "Ghi chú bài giảng, tài liệu học, wiki cá nhân, bài đọc dài (như Notes).",
    avoidFor: "Bảng số liệu dày, điều khiển thời gian thực, app cần nhiều nút luôn hiện.",
    look: {
      color: "mặt đọc trắng, thanh bên và nền phụ xám trung tính rất nhạt; một thang xám trung tính 4-5 bậc cho vạch kẻ và chữ phụ; ít màu vì mắt ở trên chữ lâu, màu nhấn chỉ để đánh dấu.",
      type: "dòng chữ 60-75 ký tự, cỡ đọc từ 16px; tiêu đề đậm, chữ bài nhạt hơn một bậc để phân tầng rõ; chữ mono chỉ cho nhãn phụ nhỏ (ngày, số bài), công thức và bảng dùng chữ thường của bài.",
      layout: "một cột đọc ở giữa; khối nội dung không viền, không bóng, phân tầng bằng tiêu đề và khoảng trắng; thanh công cụ chỉ hiện khi rê chuột.",
    },
    motion: "Chậm và êm: nút phụ hiện dần 150-200 ms ease-out khi rê chuột; không bao giờ xê dịch khối chữ đang được đọc.",
    donts: [
      "Không quá hai thanh công cụ luôn hiện quanh vùng đọc.",
      "Không nền vàng kem, giấy ấm hay thang xám ngả vàng.",
      "Không chữ mono cho công thức hay đoạn văn; không tách rời ký tự trong công thức.",
      "Không ô logo màu đậm làm lệch nhịp thanh bên.",
      "Không viền đậm hay thẻ bóng đổ quanh đoạn văn.",
      "Không dùng màu nhấn cho chữ thường; nhấn chỉ cho đánh dấu và một hành động chính.",
    ],
    evidence: [
      { name: "Notes (Notebook)", where: "app học tập: nền trắng, ít màu, một nhấn đỏ #D93A3A cho nút ghi (app thật)" },
          ],
    mix: [
      { specimen: "slide-over-drawer", gives: "ngăn kéo phụ không che vùng đọc" },
      { specimen: "sticky-header", gives: "tiêu đề bám khi cuộn" },
      { specimen: "empty-state", gives: "màn trống khi chưa có ghi chú" },
    ],
  },
};

/** Hợp đồng gu 5 dòng agent chốt trước khi dựng; null nếu gu chưa có phần giàu. */
export function buildGuContract(
  id: string,
  tokens: { bg: string; surface: string; ink: string; muted: string; accent: string; radius: number; font: string },
): string | null {
  const t = GU_TASTE[id];
  if (!t) return null;
  return [
    `Màu: nền ${tokens.bg}, mặt ${tokens.surface}, chữ ${tokens.ink}, chữ phụ ${tokens.muted}, nhấn ${tokens.accent}; ${t.look.color}`,
    `Chữ: ${tokens.font}; ${t.look.type}`,
    `Bố cục và chất liệu: bo ${tokens.radius}px; ${t.look.layout}`,
    `Chuyển động: ${t.motion}`,
    `Luật cứng: ${t.donts.join(" ")}`,
  ].join("\n");
}
