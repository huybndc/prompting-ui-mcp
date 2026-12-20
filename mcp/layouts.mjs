// Build inputs only. The server never needs access to the local UI Lab archive.
// Count supporting groups visible before scrolling, excluding permanent app navigation.
// These are design suggestions to revisit when the primary task or approved screen changes.
const source = (project, title, variant) => ({ project, title, variant });
const budget = (secondaryBlocks, secondaryMenu) => ({
  scope: "Màn đầu trước khi cuộn, không tính điều hướng cố định",
  maxSecondaryBlocks: secondaryBlocks.length, secondaryBlocks, secondaryMenu,
});

export const collapseRules = {
  accordion: {
    when: "Gập phần giải thích dài khi người dùng chỉ cần đọc tiêu đề để chọn mục.",
    keepVisible: "Giữ tiêu đề, nút mở và trạng thái từng mục bên ngoài. Mở mục có lỗi và đặt lỗi cạnh ô cần sửa.",
  },
  popover: {
    when: "Gom các lệnh ít dùng cho một mục vào menu cạnh mục đó khi hàng nút bắt đầu xuống dòng.",
    keepVisible: "Giữ nút mở menu, thao tác chính và lỗi cần xử lý trên màn gốc kể cả khi menu đóng.",
  },
  chat: {
    when: "Khi bắt đầu nhập, gập các câu gợi ý và phần giải thích dài vào một menu cạnh ô nhập.",
    keepVisible: "Giữ ô nhập và nút Gửi ở đáy màn. Đặt lỗi gửi và nút Thử lại ngay cạnh ô nhập.",
  },
};

export const layouts = [
  {
    id: "layout-task", name: "Compact task input", nameVi: "Khung nhập việc gọn",
    aliases: ["khung nhập gọn", "nhập việc", "việc mới", "giao việc", "task input", "compact input"],
    source: source("Assistant", "Trợ lý cục bộ MVP (14-12)", "_Selected-laptop-03-Bản 1.png"),
    primary: "Nhập việc, chọn tệp và chạy ngay trong cùng một khung.",
    densityBudget: budget(["Một dòng trạng thái máy", "Kết quả gần nhất"], "Đưa lệnh mở thư mục và xem lịch sử vào menu của kết quả."),
    collapse: {
      when: "Khi đã có kết quả, gập nhật ký từng bước dưới tên tệp để ô nhập vẫn ở đầu màn.",
      keepVisible: "Giữ ô Việc mới, tệp đã chọn và nút Chạy việc mới cùng nhau. Hiện lỗi chạy tại đây.",
    },
  },
  {
    id: "layout-chat", name: "Compact chat", nameVi: "Chat với ô nhập cố định",
    aliases: ["chat", "khung chat", "gom gợi ý", "chat composer", "nhắn tin", "chat input", "group suggestions"],
    source: source("Desk", "Nghiên cứu Orca (13-12)", "_Selected-laptop-25-Chi tiết phiên - Bản chọn - Tối.png"),
    primary: "Đọc hội thoại trong một vùng cuộn và trả lời ở đáy màn.",
    densityBudget: budget(["Hàng chuyển phiên"], "Gom gợi ý vào menu cạnh ô nhập. Đưa lệnh quản lý phiên vào menu trên tiêu đề."),
    collapse: collapseRules.chat,
  },
  {
    id: "layout-list-detail", name: "List and detail", nameVi: "Danh sách và chi tiết",
    aliases: ["danh sách chi tiết", "danh sách kèm chi tiết", "list detail", "master detail", "split view", "đọc cạnh danh sách"],
    source: source("Desk", "Báo cáo phiên 4 - Laptop (14-12)", "_Selected-laptop-03-Bản 1.png"),
    primary: "Chọn báo cáo bên trái và đọc chi tiết bên phải mà vẫn giữ vị trí trong danh sách.",
    densityBudget: budget(["Danh sách báo cáo", "Hàng chuyển nhóm"], "Gom lọc và sắp xếp vào menu đầu danh sách."),
    collapse: {
      when: "Khi hai cột làm nội dung khó đọc, mở chi tiết thay cho danh sách và nhớ dòng đang chọn.",
      keepVisible: "Giữ tiêu đề và nút Xong ở đầu chi tiết. Khi chỉ còn một cột, luôn hiện nút về danh sách.",
    },
  },
  {
    id: "layout-sidebar", name: "Collapsible sidebar", nameVi: "Thanh bên gập",
    aliases: ["thanh bên", "gập thanh bên", "thu gọn thanh bên", "sidebar", "navigation rail"],
    source: source("Desk", "Nút thu gọn thanh bên (14-12)", "_Selected-laptop-04-Bản 1 - Thu gọn.png"),
    primary: "Giao việc ở giữa màn với thanh điều hướng thu thành một cột biểu tượng.",
    densityBudget: budget(["Danh sách phiên đang mở"], "Đưa thao tác từng phiên vào menu cuối dòng."),
    collapse: {
      when: "Thu thanh bên khi tên dự án chiếm chỗ của khung giao việc. Ẩn nhãn dài và cây phiên.",
      keepVisible: "Giữ nút mở lại, dấu chỉ mục đang chọn, ô nhập và nút Bắt đầu ở ngoài thanh gập.",
    },
  },
  {
    id: "layout-dashboard", name: "Compact dashboard", nameVi: "Bảng điều khiển nhỏ",
    aliases: ["dashboard", "bảng điều khiển", "tổng quan", "control panel", "overview"],
    source: source("Desk", "Trang Tổng quan mới (14-12)", "_Selected-laptop-03-Bản 1.png"),
    primary: "Bắt đầu việc ngay trên bảng phiên, chọn chế độ trong cùng khung nhập.",
    densityBudget: budget(["Dòng tổng số phiên và việc chờ duyệt", "Bảng phiên kèm báo cáo chờ nhận"], "Đưa tùy chọn ít dùng vào menu cạnh bộ chọn model và thao tác phiên vào menu cuối dòng."),
    collapse: {
      when: "Khi có nhiều báo cáo, gộp chúng thành một dòng đếm dưới bảng. Chỉ mở nội dung khi chọn báo cáo.",
      keepVisible: "Luôn hiện số việc chờ duyệt, ô giao việc và nút Bắt đầu phía trên vùng cuộn của bảng.",
    },
  },
  {
    id: "layout-widget", name: "Floating quick question", nameVi: "Widget nổi để hỏi nhanh",
    aliases: ["widget nổi", "floating widget", "hỏi nhanh", "quick question", "hộp nổi"],
    source: source("Desk", "Hỏi nhanh và gộp mở phiên (13-12)", "_Selected-laptop-07-Bản 1 - Hộp mở phiên, chọn Hỏi nhanh.png"),
    primary: "Đặt một câu hỏi trong hộp nổi trên màn đang làm, không mở thêm bảng bên cạnh.",
    densityBudget: budget(["Nhóm chọn agent", "Nhóm chọn tài khoản"], "Đặt tùy chọn thư mục và cấu hình nâng cao trong menu của hộp."),
    collapse: {
      when: "Khi đã chọn tài khoản, thu hai nhóm chọn thành một dòng tóm tắt nếu bàn phím che ô hỏi.",
      keepVisible: "Giữ tên tài khoản nhận câu hỏi, ô Câu hỏi, nút Mở hộp thoại và nút đóng trong vùng nhìn thấy.",
    },
  },
  {
    id: "layout-compare", name: "Side-by-side review", nameVi: "Duyệt và so sánh",
    aliases: ["duyệt so sánh", "duyệt mockup", "so sánh", "compare", "comparison", "mockup review"],
    source: source("Prompting", "Nút Trả lời (14-12)", "_Selected-laptop-03-Bản 1.html"),
    primary: "Xem ảnh so sánh ở giữa và trả lời trong cột phải mà vẫn thấy ảnh.",
    densityBudget: budget(["Dải ảnh thu nhỏ", "Cột trả lời"], "Gom lệnh sửa bằng công cụ khác và ẩn tệp vào menu của ảnh."),
    collapse: {
      when: "Khi cột phải làm ảnh quá nhỏ, chuyển phần trả lời xuống dưới ảnh và gập ghi chú chưa dùng.",
      keepVisible: "Giữ tên bản đang xem, lựa chọn bản, nơi nhận và nút Gửi cùng hiện khi cuộn ảnh.",
    },
  },
  {
    id: "layout-mobile-review", name: "Mobile review", nameVi: "Duyệt trên điện thoại",
    aliases: ["duyệt trên iphone", "duyệt điện thoại", "duyệt di động", "phone review", "review on mobile"],
    source: source("Desk", "Duyệt trong Desk 3 - Duyệt trên iPhone (14-12)", "_Selected-phone-04-Bản 2.png"),
    primary: "Xem một ảnh mỗi lần và chọn bản bằng thanh trả lời ở đáy màn.",
    densityBudget: budget(["Một hàng ảnh nhỏ cuộn ngang", "Thanh trả lời"], "Gom các lệnh phụ của việc vào menu ở góc trên."),
    collapse: {
      when: "Khi bàn phím mở, thu hàng ảnh nhỏ thành số thứ tự và cho vùng xem ảnh cuộn riêng.",
      keepVisible: "Giữ bản đang chọn và nút Gửi phía trên bàn phím. Luôn thấy ghi chú đang nhập và lỗi gửi.",
    },
  },
];
