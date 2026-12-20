export interface GlossaryTerm {
  term: string;
  ipa: string;
  /** One plain-Vietnamese sentence. */
  meaning: string;
  /** Common Vietnamese mispronunciation warning. */
  hayDocNham: string;
  aliases?: string[];
  specimenId?: string;
}

export const GLOSSARY: GlossaryTerm[] = [
  { term: "race condition", ipa: "/reɪs kənˈdɪʃən/", meaning: "Lỗi xảy ra khi hai tác vụ chạy song song tranh nhau sửa cùng dữ liệu và kết quả phụ thuộc vào ai xong trước.", hayDocNham: "Đọc 'race' là /reɪs/ (rây-s), không phải 'ra-xe'." },
  { term: "debounce", ipa: "/diːˈbaʊns/", meaning: "Trì hoãn gọi hàm cho đến khi người dùng ngừng thao tác một khoảng thời gian.", hayDocNham: "Nhấn âm thứ hai: di-BAUNS, không đọc 'đề-bao-nờ'.", specimenId: "debounce" },
  { term: "throttle", ipa: "/ˈθrɑːtl̩/", meaning: "Giới hạn một hàm chỉ chạy tối đa một lần trong mỗi khoảng thời gian.", hayDocNham: "'th' là âm /θ/ (lưỡi giữa răng), không đọc 'tờ-rốt-tồ'." },
  { term: "optimistic UI", ipa: "/ˌɑːptɪˈmɪstɪk ˌjuːˈaɪ/", meaning: "Cập nhật giao diện ngay lập tức như thể server đã thành công, nếu lỗi thì hoàn tác.", hayDocNham: "Nhấn âm 'MIS': op-ti-MIS-tic, không nhấn âm đầu.", aliases: ["optimistic update", "optimistic"], specimenId: "optimistic-ui" },
  { term: "cache", ipa: "/kæʃ/", meaning: "Bộ nhớ đệm lưu tạm kết quả để lần sau lấy nhanh hơn, không phải tính/tải lại.", hayDocNham: "Đọc là /kæʃ/ (két-sh) như 'cash', KHÔNG đọc 'cát-chê' hay 'ca-chê'.", aliases: ["caching", "cached"] },
  { term: "hydration", ipa: "/haɪˈdreɪʃən/", meaning: "Bước React gắn sự kiện và state vào HTML đã render sẵn từ server để trang trở nên tương tác.", hayDocNham: "hai-ĐRÂY-shần, không đọc 'hi-đra-tion'.", aliases: ["hydration error", "hydration mismatch"] },
  { term: "z-index", ipa: "/ziː ˈɪndɛks/", meaning: "Thuộc tính CSS quyết định phần tử nào nằm đè lên phần tử nào.", hayDocNham: "Tiếng Mỹ đọc chữ Z là /ziː/ (zi), không phải 'zét'." },
  { term: "stacking context", ipa: "/ˈstækɪŋ ˈkɑːntɛkst/", meaning: "Một 'tầng' độc lập trong CSS; z-index chỉ so sánh được với các phần tử cùng tầng.", hayDocNham: "CON-text nhấn âm đầu, không đọc 'con-TẾCH'.", aliases: ["z-index stacking context"] },
  { term: "idempotent", ipa: "/ˌaɪdɛmˈpoʊtənt/", meaning: "Gọi một lần hay nhiều lần đều cho cùng kết quả, không gây tác dụng phụ lặp lại.", hayDocNham: "ai-đem-POU-tần, không đọc 'i-đem-pô-tăng'." },
  { term: "stale data", ipa: "/steɪl ˈdeɪtə/", meaning: "Dữ liệu cũ đã lỗi thời so với server nhưng vẫn đang hiển thị.", hayDocNham: "'data' giọng Mỹ là /ˈdeɪtə/ hoặc /ˈdætə/ — 'stale' đọc 'xtêu', không phải 'xta-lê'.", aliases: ["stale"] },
  { term: "memory leak", ipa: "/ˈmɛməri liːk/", meaning: "Bộ nhớ bị chiếm mà không được giải phóng, khiến app ngày càng chậm.", hayDocNham: "'leak' đọc /liːk/ (li-k dài), khác 'lick'." },
  { term: "middleware", ipa: "/ˈmɪdlˌwɛr/", meaning: "Lớp xử lý chạy chen giữa request và response, ví dụ kiểm tra đăng nhập.", hayDocNham: "MIĐ-đồ-qua, không đọc 'mi-đơ-oa-rê'." },
  { term: "endpoint", ipa: "/ˈɛndpɔɪnt/", meaning: "Một địa chỉ API cụ thể mà client gọi tới để lấy hoặc gửi dữ liệu.", hayDocNham: "Nhấn âm đầu: EN-point." },
  { term: "payload", ipa: "/ˈpeɪloʊd/", meaning: "Phần dữ liệu chính được gửi đi trong một request hoặc response.", hayDocNham: "PÂY-lâu-đ, không đọc 'pay-lô-át'." },
  { term: "latency", ipa: "/ˈleɪtənsi/", meaning: "Độ trễ — thời gian từ lúc gửi yêu cầu đến khi nhận phản hồi.", hayDocNham: "LÂY-tần-si, không đọc 'la-ten-xi'." },
  { term: "timeout", ipa: "/ˈtaɪmaʊt/", meaning: "Giới hạn thời gian chờ; quá hạn thì huỷ yêu cầu và báo lỗi.", hayDocNham: "TAI-mao-t, nhấn âm đầu." },
  { term: "rate limit", ipa: "/reɪt ˈlɪmɪt/", meaning: "Giới hạn số lần được gọi API trong một khoảng thời gian.", hayDocNham: "'rate' là /reɪt/ (rây-t), không đọc 'ra-tê'.", aliases: ["rate limiting", "429"] },
  { term: "retry", ipa: "/ˌriːˈtraɪ/", meaning: "Tự động thử lại một thao tác vừa thất bại.", hayDocNham: "ri-TRAI, nhấn âm sau." },
  { term: "fallback", ipa: "/ˈfɔːlbæk/", meaning: "Phương án dự phòng được dùng khi cách chính thất bại.", hayDocNham: "FOL-bek, không đọc 'phan-bách'." },
  { term: "state", ipa: "/steɪt/", meaning: "Dữ liệu hiện tại mà component ghi nhớ và dùng để hiển thị.", hayDocNham: "/steɪt/ (xtây-t), không đọc 'xta-tê'.", aliases: ["state management"] },
  { term: "props", ipa: "/prɑːps/", meaning: "Dữ liệu component cha truyền xuống component con.", hayDocNham: "/prɑːps/ — 'práps', không đọc 'prốp'." },
  { term: "re-render", ipa: "/ˌriːˈrɛndər/", meaning: "Component vẽ lại giao diện khi state hoặc props thay đổi.", hayDocNham: "ri-REN-đờ.", aliases: ["rerender", "re-renders"] },
  { term: "dependency array", ipa: "/dɪˈpɛndənsi əˈreɪ/", meaning: "Danh sách giá trị mà useEffect theo dõi; đổi giá trị nào thì effect chạy lại.", hayDocNham: "đi-PEN-đần-xi ơ-RÂY." },
  { term: "localStorage", ipa: "/ˈloʊkəl ˈstɔːrɪdʒ/", meaning: "Kho lưu trữ trong trình duyệt giữ dữ liệu kể cả khi tải lại trang.", hayDocNham: "'storage' là STO-rịch, không đọc 'xto-ra-giơ'.", aliases: ["local storage"] },
  { term: "persist", ipa: "/pərˈsɪst/", meaning: "Lưu bền dữ liệu để không bị mất khi tải lại trang (F5) hoặc mở lại app.", hayDocNham: "pờ-XÍT-t, nhấn âm sau.", aliases: ["persistence", "persisted"] },
  { term: "async", ipa: "/ˈeɪsɪŋk/", meaning: "Bất đồng bộ — tác vụ chạy nền, code không phải đứng chờ nó xong.", hayDocNham: "ÂY-xinh-k, không đọc 'a-xinh'.", aliases: ["asynchronous", "await"] },
  { term: "promise", ipa: "/ˈprɑːmɪs/", meaning: "Đối tượng đại diện cho một kết quả sẽ có trong tương lai (thành công hoặc lỗi).", hayDocNham: "PRÁ-mịt-s, không đọc 'prô-mai'." },
  { term: "null", ipa: "/nʌl/", meaning: "Giá trị rỗng có chủ đích — 'không có gì'.", hayDocNham: "/nʌl/ (nân), không đọc 'nun' hay 'nu-lờ'.", aliases: ["undefined", "null pointer"] },
  { term: "TypeError", ipa: "/taɪp ˈɛrər/", meaning: "Lỗi khi dùng một giá trị sai kiểu, ví dụ gọi hàm trên undefined.", hayDocNham: "'error' là E-rờ, không đọc 'ơ-ro'." },
  { term: "CORS", ipa: "/kɔːrz/", meaning: "Cơ chế trình duyệt chặn gọi API sang domain khác nếu server không cho phép.", hayDocNham: "Đọc một âm 'korz', không đánh vần C-O-R-S." },
  { term: "environment variable", ipa: "/ɪnˈvaɪrənmənt ˈvɛriəbl̩/", meaning: "Biến cấu hình (như API key) đặt ngoài code để giữ bí mật và dễ đổi.", hayDocNham: "in-VAI-rần-mần-t, VE-ri-ơ-bồ.", aliases: ["env", ".env", "env var"] },
  { term: "build", ipa: "/bɪld/", meaning: "Bước biên dịch và đóng gói code thành bản chạy được.", hayDocNham: "/bɪld/ (biu-đ), không đọc 'bui'." },
  { term: "deploy", ipa: "/dɪˈplɔɪ/", meaning: "Đưa phiên bản mới của ứng dụng lên server để người dùng sử dụng.", hayDocNham: "đi-PLOI, nhấn âm sau.", aliases: ["deployment"] },
  { term: "refactor", ipa: "/riːˈfæktər/", meaning: "Viết lại cấu trúc code cho gọn hơn mà không đổi hành vi.", hayDocNham: "ri-FÉC-tờ." },
  { term: "regression", ipa: "/rɪˈɡrɛʃən/", meaning: "Lỗi mới xuất hiện ở chức năng vốn đang chạy tốt sau khi sửa code.", hayDocNham: "ri-GRÉ-shần." },
  { term: "edge case", ipa: "/ɛdʒ keɪs/", meaning: "Tình huống biên hiếm gặp dễ làm code lỗi, như danh sách rỗng hay mạng chậm.", hayDocNham: "'edge' là /ɛdʒ/ (ét-ch), không đọc 'ét-gờ'." },
  { term: "layout shift", ipa: "/ˈleɪaʊt ʃɪft/", meaning: "Nội dung bị xô lệch khi phần tử khác tải xong và chiếm chỗ.", hayDocNham: "LÂY-ao-t.", aliases: ["CLS", "cumulative layout shift"], specimenId: "layout-shift" },
  { term: "skeleton", ipa: "/ˈskɛlɪtn̩/", meaning: "Khung xương giữ chỗ có hình dạng giống nội dung thật trong lúc tải.", hayDocNham: "SKE-lơ-tần.", aliases: ["skeleton loader", "shimmer"], specimenId: "shimmer-skeleton" },
  { term: "spring", ipa: "/sprɪŋ/", meaning: "Kiểu chuyển động mô phỏng lò xo vật lý, có quán tính và nảy nhẹ.", hayDocNham: "/sprɪŋ/ — không thêm 'ơ' sau 's'.", aliases: ["spring animation", "stiffness", "damping"], specimenId: "spring-transition" },
  { term: "modal", ipa: "/ˈmoʊdl̩/", meaning: "Hộp thoại nổi chặn tương tác với phần phía sau cho tới khi đóng.", hayDocNham: "MÂU-đồ, không đọc 'mô-đan'.", aliases: ["modal dialog", "dialog"], specimenId: "modal-dialog" },
  { term: "bottom sheet", ipa: "/ˈbɑːtəm ʃiːt/", meaning: "Tấm nội dung trượt lên từ cạnh dưới màn hình.", hayDocNham: "'sheet' /ʃiːt/ kéo dài 'i', khác 'shit'.", specimenId: "bottom-sheet" },
  { term: "drawer", ipa: "/drɔːr/", meaning: "Panel trượt ra từ cạnh màn hình như ngăn kéo.", hayDocNham: "/drɔːr/ một âm tiết 'đrooa', không đọc 'đra-oơ'.", aliases: ["slide-over"], specimenId: "slide-over-drawer" },
  { term: "popover", ipa: "/ˈpɑːpˌoʊvər/", meaning: "Khung nổi nhỏ neo vào nút kích hoạt.", hayDocNham: "PÓP-âu-vờ.", specimenId: "popover" },
  { term: "tooltip", ipa: "/ˈtuːltɪp/", meaning: "Chú thích nhỏ hiện ra khi rê chuột hoặc focus.", hayDocNham: "TUU-tịp.", specimenId: "tooltip" },
  { term: "command palette", ipa: "/kəˈmænd ˈpælət/", meaning: "Hộp tìm lệnh nhanh mở bằng phím tắt ⌘K.", hayDocNham: "'palette' là PÉ-lịt, không đọc 'pa-lét-tê'.", specimenId: "command-palette" },
  { term: "empty state", ipa: "/ˈɛmpti steɪt/", meaning: "Giao diện hiển thị khi chưa có dữ liệu, kèm hướng dẫn hành động.", hayDocNham: "EM-ti xtây-t.", specimenId: "empty-state" },
  { term: "error state", ipa: "/ˈɛrər steɪt/", meaning: "Giao diện báo lỗi rõ ràng và cho phép thử lại.", hayDocNham: "E-rờ, không đọc 'ơ-ro'.", specimenId: "error-state-retry" },
  { term: "disabled state", ipa: "/dɪsˈeɪbl̩d steɪt/", meaning: "Trạng thái nút/ô nhập bị vô hiệu, không tương tác được.", hayDocNham: "đít-ÂY-bồ-đ.", aliases: ["disabled"], specimenId: "disabled-state-tooltip" },
  { term: "overflow", ipa: "/ˌoʊvərˈfloʊ/", meaning: "Khi nội dung lớn hơn khung chứa; overflow-y: auto cho phép cuộn bên trong.", hayDocNham: "âu-vờ-FLÂU, nhấn âm cuối khi là động từ.", aliases: ["overflow-y", "inner scroll", "scroll container"], specimenId: "inner-scroll" },
  { term: "sticky", ipa: "/ˈstɪki/", meaning: "position: sticky giúp phần tử dính lại ở mép khi cuộn qua.", hayDocNham: "XTÍ-ki.", aliases: ["sticky header", "position: sticky"], specimenId: "sticky-header" },
  { term: "scroll snap", ipa: "/skroʊl snæp/", meaning: "Cuộn tự khớp vào từng mục khi thả tay.", hayDocNham: "'scroll' là /skroʊl/ (xcrâu), không đọc 'xcrôn'.", specimenId: "scroll-snap" },
  { term: "scroll-driven animation", ipa: "/skroʊl ˈdrɪvən ˌænɪˈmeɪʃən/", meaning: "Hiệu ứng chạy theo vị trí cuộn chứ không theo thời gian: cuộn tới đâu, cảnh chạy tới đó.", hayDocNham: "'driven' là /ˈdrɪvən/ (ĐRÍ-vần), không đọc 'đrai-ven'.", aliases: ["scroll-driven", "scroll-triggered", "scroll animation", "scrollytelling"], specimenId: "scroll-parallax" },
  { term: "pinned section", ipa: "/pɪnd ˈsɛkʃən/", meaning: "Khối được ghim đứng yên trên màn hình trong lúc người dùng cuộn qua, nội dung bên trong đổi theo tiến độ cuộn.", hayDocNham: "'pinned' một âm tiết /pɪnd/ (pin-đ), không đọc 'pin-nét'.", aliases: ["pinned", "pin section", "scroll pinning"] },
  { term: "smooth scroll", ipa: "/smuːð skroʊl/", meaning: "Cuộn có quán tính mượt (thường dùng thư viện Lenis) để hiệu ứng theo cuộn không giật.", hayDocNham: "'smooth' tận cùng /ð/ (lưỡi giữa răng), không đọc 'xmút'.", aliases: ["lenis", "inertia scroll"] },
  { term: "shader background", ipa: "/ˈʃeɪdər ˈbækɡraʊnd/", meaning: "Nền chuyển động vẽ bằng GPU (WebGL fragment shader), ví dụ dải màu loang, hạt nhiễu, kim loại lỏng.", hayDocNham: "SHÂY-đờ, không đọc 'sa-đơ'.", aliases: ["shader", "webgl background", "fragment shader"] },
  { term: "mesh gradient", ipa: "/mɛʃ ˈɡreɪdiənt/", meaning: "Dải màu loang nhiều điểm màu hòa vào nhau, mềm hơn gradient tuyến tính.", hayDocNham: "GRÂY-đi-ần, không đọc 'gra-đi-ăng'.", aliases: ["animated gradient", "grain gradient"], specimenId: "gradient-mesh" },
  { term: "film grain", ipa: "/fɪlm ɡreɪn/", meaning: "Lớp hạt nhiễu mịn phủ lên nền để màu bớt phẳng, có cảm giác phim.", hayDocNham: "'grain' là /ɡreɪn/ (grây-n).", aliases: ["grain", "noise texture", "dither"], specimenId: "noise-grain" },
  { term: "mega menu", ipa: "/ˈmɛɡə ˈmɛnjuː/", meaning: "Menu thả xuống cỡ lớn chia nhiều cột, có tiêu đề nhóm, mô tả ngắn và đôi khi ảnh.", hayDocNham: "MÉ-gờ MÉN-niu, không đọc 'mê-ga mơ-nu'.", aliases: ["megamenu"], specimenId: "dropdown-menu" },
  { term: "hide on scroll", ipa: "/haɪd ɑːn skroʊl/", meaning: "Thanh điều hướng ẩn khi cuộn xuống và hiện lại khi cuộn lên để nhường chỗ cho nội dung.", hayDocNham: "'hide' là /haɪd/ (hai-đ).", aliases: ["hide-on-scroll navbar", "headroom"], specimenId: "hide-on-scroll-navbar" },
  { term: "announcement bar", ipa: "/əˈnaʊnsmənt bɑːr/", meaning: "Dải thông báo mỏng nằm trên navbar, có thể đóng lại.", hayDocNham: "ơ-NAO-xmần, nhấn âm hai." },
  { term: "hero section", ipa: "/ˈhɪroʊ ˈsɛkʃən/", meaning: "Khối đầu tiên của landing page: tiêu đề lớn, câu phụ và nút hành động chính.", hayDocNham: "HÍA-râu, không đọc 'hê-rô'.", aliases: ["hero"] },
  { term: "padding", ipa: "/ˈpædɪŋ/", meaning: "Khoảng đệm bên trong một khung, giữa viền và nội dung.", hayDocNham: "PÉ-đing (âm 'æ' bẹt), không đọc 'pa-đinh'.", specimenId: "padding-vs-gap" },
  { term: "gap", ipa: "/ɡæp/", meaning: "Khoảng cách giữa các phần tử con trong flex/grid.", hayDocNham: "/ɡæp/ (ghép), âm 'æ' bẹt.", specimenId: "padding-vs-gap" },
  { term: "glassmorphism", ipa: "/ɡlæsˈmɔːrfɪzəm/", meaning: "Hiệu ứng kính mờ: nền trong suốt và làm mờ nội dung phía sau.", hayDocNham: "glas-MOR-phi-zầm.", aliases: ["backdrop-filter", "backdrop blur"], specimenId: "glassmorphism" },
  { term: "spotlight", ipa: "/ˈspɑːtlaɪt/", meaning: "Quầng sáng bám theo con trỏ trên bề mặt.", hayDocNham: "XPÁT-lai-t.", aliases: ["border beam"], specimenId: "spotlight-border-beam" },
  { term: "reduced motion", ipa: "/rɪˈduːst ˈmoʊʃən/", meaning: "Cài đặt hệ thống yêu cầu giảm hiệu ứng chuyển động cho người dễ chóng mặt.", hayDocNham: "ri-ĐUUS-t MÂU-shần.", aliases: ["prefers-reduced-motion"], specimenId: "reduced-motion" },
  { term: "stagger", ipa: "/ˈstæɡər/", meaning: "Cho các phần tử xuất hiện lần lượt với độ trễ nhỏ.", hayDocNham: "XTÉ-gờ.", aliases: ["staggered", "staggerChildren"], specimenId: "staggered-reveal" },
  { term: "magnetic", ipa: "/mæɡˈnɛtɪk/", meaning: "Hiệu ứng nút bị hút về phía con trỏ.", hayDocNham: "mag-NÉ-tic, nhấn âm giữa.", aliases: ["magnetic button"], specimenId: "magnetic-button" },
  { term: "tactile", ipa: "/ˈtæktaɪl/", meaning: "Cảm giác vật lý khi bấm — nút lún nhẹ.", hayDocNham: "TÉC-tai-l (giọng Mỹ cũng có /ˈtæktl̩/).", aliases: ["tactile press", "whileTap"], specimenId: "tactile-press" },
  { term: "accessibility", ipa: "/əkˌsɛsəˈbɪləti/", meaning: "Khả năng tiếp cận — đảm bảo mọi người kể cả người khuyết tật dùng được app.", hayDocNham: "ăc-xe-xơ-BI-lơ-ti, nhấn âm thứ tư.", aliases: ["a11y", "aria"] },
  { term: "focus trap", ipa: "/ˈfoʊkəs træp/", meaning: "Giữ phím Tab chỉ di chuyển bên trong modal đang mở.", hayDocNham: "FÂU-cợt-s, không đọc 'phô-cút'." },
  { term: "server component", ipa: "/ˈsɜːrvər kəmˈpoʊnənt/", meaning: "Component React chạy trên server, không gửi JS xuống trình duyệt.", hayDocNham: "cầm-PÂU-nần-t, nhấn âm giữa.", aliases: ["RSC", "client component", "use client"] },
  { term: "route handler", ipa: "/raʊt ˈhændlər/", meaning: "Hàm xử lý API trong thư mục app/api của Next.js.", hayDocNham: "Giọng Mỹ thường đọc 'route' là /raʊt/ (rao-t).", aliases: ["api route"] },
  { term: "SSR", ipa: "/ˌɛsɛsˈɑːr/", meaning: "Server-side rendering — render HTML trên server trước khi gửi xuống trình duyệt.", hayDocNham: "Đánh vần 'es-es-ar', chữ R Mỹ là /ɑːr/.", aliases: ["server-side rendering"] },
  { term: "webhook", ipa: "/ˈwɛbhʊk/", meaning: "URL mà dịch vụ khác tự gọi tới để báo có sự kiện mới.", hayDocNham: "QUÉP-húc." },
  { term: "migration", ipa: "/maɪˈɡreɪʃən/", meaning: "Script thay đổi cấu trúc database theo từng phiên bản.", hayDocNham: "mai-GRÂY-shần." },
  { term: "schema", ipa: "/ˈskiːmə/", meaning: "Bản mô tả cấu trúc dữ liệu: có những trường nào, kiểu gì.", hayDocNham: "XKI-mơ, KHÔNG đọc 'sê-ma' hay 'sche-ma'." },
  { term: "query", ipa: "/ˈkwɪri/", meaning: "Câu truy vấn để lấy hoặc lọc dữ liệu.", hayDocNham: "QUÍ-ri, không đọc 'que-ri'." },
  { term: "mutation", ipa: "/mjuːˈteɪʃən/", meaning: "Thao tác thay đổi dữ liệu trên server (tạo, sửa, xoá).", hayDocNham: "miu-TÂY-shần." },
  { term: "invalidate", ipa: "/ɪnˈvælɪdeɪt/", meaning: "Đánh dấu cache là cũ để buộc tải lại dữ liệu mới.", hayDocNham: "in-VÉ-li-đây-t.", aliases: ["revalidate", "cache invalidation"] },
  { term: "token", ipa: "/ˈtoʊkən/", meaning: "Chuỗi mã dùng để xác thực, hoặc đơn vị chữ mà mô hình AI xử lý.", hayDocNham: "TÂU-cần, không đọc 'tô-ken'." },
  { term: "authentication", ipa: "/ɔːˌθɛntɪˈkeɪʃən/", meaning: "Xác thực — kiểm tra người dùng là ai.", hayDocNham: "o-then-ti-KÂY-shần, 'th' là /θ/.", aliases: ["auth", "authorization"] },
];

const INDEX: { key: string; entry: GlossaryTerm }[] = GLOSSARY.flatMap((g) =>
  [g.term, ...(g.aliases ?? [])].map((k) => ({ key: k.toLowerCase(), entry: g })),
).sort((a, b) => b.key.length - a.key.length);

export function lookupTerm(word: string): GlossaryTerm | undefined {
  const w = word.toLowerCase().trim();
  return INDEX.find((i) => i.key === w)?.entry;
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Find glossary terms that appear in free text (longest match first). */
export function extractLocalTerms(text: string, limit = 24): GlossaryTerm[] {
  const found = new Map<string, GlossaryTerm>();
  const lower = text.toLowerCase();
  for (const { key, entry } of INDEX) {
    if (found.has(entry.term)) continue;
    if (key.length < 3 && !/^\d+$/.test(key)) continue;
    const re = new RegExp(`(^|[^a-z0-9])${escapeRegex(key)}(?=$|[^a-z0-9])`, "i");
    if (re.test(lower)) found.set(entry.term, entry);
    if (found.size >= limit) break;
  }
  return [...found.values()];
}
