# Danh sách tính năng Prompting

Bản danh mục các tính năng đang hoạt động của Prompting (hướng MCP và thư viện `/studio`). Các trang web cũ (Forge UI, Specimens UI, Voice, Pronounce, About) đã được gỡ.

## Phần ứng dụng và API nền

| ID | Mô tả | Vị trí chính |
| --- | --- | --- |
| `studio` | Xưởng UI `/studio`: chụp, lưu và xem thư viện màn hình 3 thiết bị | `src/app/studio/`, `src/app/api/studio/` |
| `mockup-review` | Duyệt mockup trong `/studio` trên Linux, chọn bản, ghi lý do sửa và trả lời phiên nhận | `src/app/api/mockups/`, `src/components/studio/` |
| `mockup-filter` | Tìm việc theo tên và lọc theo thiết bị trong Duyệt mockup | `src/components/studio/MockupReviewTab.tsx` |
| `mockup-write` | Kiểm tra quyền ghi của trình duyệt cục bộ trên Linux khi duyệt, trả lời và dọn mockup | `src/lib/caller.ts`, `src/lib/mockups-store.ts` |
| `studio-live` | Xem app chạy thật hoặc mở bản HTML của UI Lab trong khung thiết bị | `src/app/api/studio/live/` |
| `forge` | API `POST /api/forge` biến ý thô thành prompt 4 lớp (giữ để phục vụ Assistant, không còn giao diện web Forge) | `src/app/api/forge/` |
| `groq-client` | Gọi Groq, đổi key dự phòng, tự chạy offline khi lỗi | `src/lib/groq.ts` |
| `project-scan` | Quét dự án để lấy ngữ cảnh cho API | `src/app/api/project-scan/` |
| `desk-handoff` | Ghi prompt vào SPEC hoặc mở phiên mới qua API Desk | `src/app/api/desk/` |
| `specimen-search` | Tìm specimen theo cảm giác và sinh nguồn `mcp/catalog.json` | `src/app/api/specimen-search/`, `src/data/specimens.ts` |
| `catalog-sources` | Nguồn mẫu, quy tắc và App Kit cho catalog | `src/data/`, `src/lib/appkit*.ts` |

## Công cụ cho agent (MCP và CLI)

Mỗi công cụ MCP nằm trong `mcp/` và được mô tả trong `AGENTS.md`.

| ID | Mô tả | Dấu hiệu trong code |
| --- | --- | --- |
| `mcp-ui-search` | Tra bố cục, gu, mẫu và App Kit. Dùng `explore: true` để ưu tiên mẫu ít mở | `"ui_search"` |
| `mcp-ui-recommend` | ĐANG THỬ: 2 thường dùng + 2 thử mới, điểm theo log/duyệt 30 ngày | `"ui_recommend"` |
| `mcp-ui-get` | Xem ngân sách mật độ của layout, phần nên gập và thao tác phải giữ ngoài. Mẫu có `codePath` và có thể kèm quy tắc thao tác `behavior` | `"ui_get"` |
| `mockup-patterns` | Kiểm khai mẫu đã dùng và cách làm khác giữa các bản gửi duyệt | `mcp/patterns.mjs` |
| `mcp-ui-kit` | Lấy màn, khối và brief 4 lớp của một App Kit | `"ui_kit"` |
| `mcp-studio-capture` | Đo mật độ sau bước cuối và chụp trên 3 thiết bị, nhận `screenId` làm mốc | `"studio_capture"` |
| `mcp-studio-upload` | Đưa ảnh tự chụp vào thư viện `/studio` | `"studio_upload"` |
| `mcp-studio-check` | Quét URL bằng Impeccable, kiểm điện thoại, cảnh báo chữ và biểu tượng lệch tâm, lọc theo `app`, đo mật độ, so mốc app thật và xếp hạng 3 việc cần sửa trước | `"studio_check"` |
| `mcp-studio-standalone` | Chạy `prompting-studio` MCP độc lập trong tiến trình không cần server Next.js cổng 3000 (kèm khóa tệp liên tiến trình) | `mcp/studio-standalone.mjs` |
| `mcp-studio-gate` | Cổng kiểm CLI `mcp/studio-gate.mjs` trả mã thoát `0`/`1`/`2` cho CI hoặc `accept.check` của Desk | `mcp/studio-gate.mjs` |
| `mcp-catalog-integrity` | Test khóa định dạng 1-space indent và hash SHA-256 chống lệch `mcp/catalog.json` | `mcp/catalog-integrity.test.mjs` |
| `mcp-studio-review` | Agent tự nhận xét màn đã chụp | `"studio_review"` |
| `mcp-studio-get-screen` | Xem lại ảnh đã lưu | `"studio_get_screen"` |
| `mcp-studio-list` | Liệt kê app và tìm màn đã lưu theo tên hoặc trạng thái | `"studio_list_apps"`, `"studio_list_screens"` |
| `mcp-studio-delete` | Xoá bản nháp hoặc ảnh hỏng | `"studio_delete"` |
| `mcp-studio-coverage` | Đối chiếu luồng với màn đã chụp, chỉ chỗ còn thiếu | `"studio_coverage"` |
| `mcp-studio-run-flow` | Chạy cả luồng nhiều nhánh bằng Playwright | `"studio_run_flow"` |
| `mcp-studio-review-queue` | Đọc hàng chờ duyệt, bản đã chọn, phản hồi và yêu cầu sửa | `"studio_review_queue"` |

- `ui_recommend` (ĐANG THỬ): MCP catalog gọi `mcp/recommend.mjs`, xếp 2 thường dùng + 2 thử mới theo điểm thuần.

### Đọc mật độ trong Studio

- `studio_capture` lưu số đo ngay trước mỗi PNG, kể cả khi chụp nhiều trạng thái hoặc toàn trang. Mỗi ảnh có mã riêng. Ảnh cũ hoặc ảnh tải lên chỉ có PNG sẽ không có số đo.
- `studio_check(url, app?, scope?, limit?, capturedId?, compareUrl?, screenId?)` luôn quét kỹ thuật trên URL, xếp hạng tối đa 3 việc cần sửa trước theo độ nặng rồi số chỗ. Kiểm vùng bấm 44 × 44 px, chữ ô nhập từ 16 px, tràn ngang, chồng chữ, dấu tiếng Việt chạm dòng khác hoặc bị khung cắt, và lỗi console ở 402 × 874 hoặc khổ CSS của ảnh iPhone (ưu tiên `capturedId`, rồi `screenId`). Mật độ mặc định đo ở 1280 × 800. Truyền `capturedId` để đọc đúng mật độ sau tương tác. Chọn một mốc app thật cùng màn, trạng thái và dữ liệu bằng `compareUrl` hoặc mã ảnh `screenId`. Khi đo URL với ảnh, Studio dùng kích thước của ảnh theo CSS. Hai số đo khác kích thước không được so với nhau.
- `center-text` và `center-icon` cảnh báo khi chữ hoặc biểu tượng SVG trong khung nhỏ lệch ít nhất 3 px và 7,5% chiều rộng hoặc chiều cao tương ứng. Riêng vòng tròn đường kính 20–32 px chứa một hoặc hai chữ số dùng sàn 2 px, vẫn cần đủ 7,5%. Studio đo nét chữ số, dùng chiều cao chữ hoa làm chuẩn cho nhãn có dấu hoặc chân chữ. Chỉ xét một nhãn ngắn trên một dòng hoặc một SVG. Kết quả ghi phần tử, khổ màn, hướng lệch và gợi ý sửa. Gate mặc định vẫn cho qua.
- Studio kiểm tâm khi quét toàn bộ hoặc chọn `layout`, trên điện thoại và khổ đo mật độ trực tiếp của URL cần kiểm. Khi dùng `capturedId`, Studio chỉ mở trang điện thoại. Ảnh lưu sẵn và trang đối chiếu không được kiểm tâm. Trường `centerMs` trong log và JSON của gate cộng thời gian đo từng khổ, bằng `null` khi không đo được khổ nào.
- `app` chọn bộ font và màu gốc của Assistant, Desk, Notes hoặc Prompting. Chỉ bỏ qua phát hiện trùng cả quy tắc và giá trị. Từ 20 lỗi còn lại cùng loại trong lần quét thành công đầu tiên theo URL, app và phạm vi, Studio nhắc kiểm tra khung dùng chung.
- Các số đo gồm khối có nền, viền hoặc bóng chiếm từ 2% màn hình, tỷ lệ diện tích khối phụ trước vùng chính sau khi gộp phần chồng nhau, số điều khiển ngang cấp, số cỡ chữ và màu nhấn. Dùng `data-primary` để chỉ rõ vùng chính. Studio cũng tìm ô nhập lớn nhất và vùng `main`.
- Khi phần phụ tăng và ô nhập hoặc nút chính ra ngoài màn hay bị che, Studio gợi ý thu gọn. `layoutWarnings` đếm cảnh báo riêng với lỗi kỹ thuật. Thiếu mốc vẫn xem được số đo và tình trạng thao tác. Cảnh báo không chặn chụp hoặc quét.
