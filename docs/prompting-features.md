# Danh sách tính năng prompting

Nguồn cho `npm run check:prompting` (`scripts/checkPrompting.ts`). Mỗi dòng bảng là một tính năng:

- **ID**: tên ngắn, không trùng.
- **Dấu hiệu trong code**: chuỗi tìm trong `.agents`, `.claude`, `.studio`, `mcp`, `src/app`, `src/components`. Khớp một chuỗi là tính "Used".
- **Từ khoá tài liệu**: chuỗi tìm (không phân biệt hoa thường) trong `docs/**/*.md` (trừ file này), `AGENTS.md` và `src/data/glossary.ts`. Bỏ trống thì dùng ID.

Báo cáo ghi ra `reports/prompting-audit.md` và `reports/missing-prompting-features.json`.

| ID | Mô tả | Dấu hiệu trong code | Từ khoá tài liệu |
| --- | --- | --- | --- |
| `forge` | Forge: biến ý thô tiếng Việt thành prompt 4 lớp | `api/forge` | `Forge` |
| `forge-images` | Gửi tối đa 3 ảnh vào Forge | `forge-image-client` | `gửi ảnh` |
| `forge-draft` | Lưu nháp ô nhập Forge | `forge-draft` | `nháp` |
| `forge-history` | Lịch sử 30 lượt Forge | `lib/history` | `lịch sử` |
| `guardrails` | Bộ guardrail chọn sẵn cho prompt | `data/guardrails` | `guardrail` |
| `prompt-templates` | Template dự án dùng trong Forge (IdeaBuilder) và brief của Gu App Kit | `data/templates` | `template` |
| `idea-builder` | Dựng ý tưởng sản phẩm thành đầu vào Forge | `idea-builder` | `idea builder`, `IdeaBuilder` |
| `groq-client` | Gọi Groq, đổi key dự phòng, chạy offline khi lỗi | `lib/groq` | `Groq` |
| `project-scan` | Quét dự án để thêm ngữ cảnh vào prompt | `api/project-scan` | `project-scan` |
| `desk-handoff` | Gửi prompt sang Desk | `api/desk` | `Desk` |
| `pronounce` | Phát âm Mỹ cho thuật ngữ | `usePronounce`, `api/pronounce` | `pronounce` |
| `specimen-search` | Tìm specimen theo cảm giác | `api/specimen-search` | `specimen` |
| `mockup-review` | Duyệt mockup và sửa bằng Forge | `api/mockups` | `Duyệt mockup` |
| `studio` | Xưởng UI: chụp và lưu màn hình | `api/studio` | `studio` |
| `voice` | Nói thay gõ, chép lời rồi đưa vào Forge | `api/voice` | `voice` |
| `glossary` | Từ điển thuật ngữ, IPA, lỗi đọc hay gặp | `data/glossary` | `glossary` |

## Công cụ cho agent (MCP)

Phần agent tự làm giao diện. Mỗi công cụ phải có trong `mcp/` và được mô tả trong `AGENTS.md`.

| ID | Mô tả | Dấu hiệu trong code | Từ khoá tài liệu |
| --- | --- | --- | --- |
| `mcp-ui-search` | Tra layout theo tên màn hoặc mật độ trước khi tìm specimen, App Kit và nguồn UI | `"ui_search"` | `ui_search` |
| `mcp-ui-recommend` | ĐANG THỬ: 2 thường dùng + 2 thử mới, điểm theo log/duyệt 30 ngày | `"ui_recommend"` | `ui_recommend` |
| `mcp-ui-get` | Xem ngân sách mật độ của layout, phần nên gập và thao tác phải giữ ngoài. Specimen có `codePath` | `"ui_get"` | `ui_get` |
| `mcp-ui-kit` | Lấy màn, khối và brief 4 lớp của một App Kit | `"ui_kit"` | `ui_kit` |
| `mcp-studio-capture` | Đo mật độ sau bước cuối và chụp trên 3 thiết bị, nhận `screenId` làm mốc | `"studio_capture"` | `studio_capture` |
| `mcp-studio-upload` | Đưa ảnh tự chụp vào thư viện `/studio` | `"studio_upload"` | `studio_upload` |
| `mcp-studio-check` | Quét URL bằng Impeccable, kiểm điện thoại, lọc theo `app`, đo mật độ và so mốc app thật | `"studio_check"` | `studio_check` |
| `mcp-studio-review` | Agent tự nhận xét màn đã chụp | `"studio_review"` | `studio_review(` |
| `mcp-studio-get-screen` | Xem lại ảnh đã lưu | `"studio_get_screen"` | `studio_get_screen` |
| `mcp-studio-list` | Liệt kê app và màn đã lưu | `"studio_list_screens"` | `studio_list_screens` |
| `mcp-studio-delete` | Xoá bản nháp hoặc ảnh hỏng | `"studio_delete"` | `studio_delete` |
| `mcp-studio-coverage` | Đối chiếu luồng với màn đã chụp, chỉ chỗ còn thiếu | `"studio_coverage"` | `studio_coverage` |
| `mcp-studio-run-flow` | Chạy cả luồng nhiều nhánh bằng Playwright | `"studio_run_flow"` | `studio_run_flow` |
| `mcp-studio-review-queue` | Đọc mockup User đã duyệt và yêu cầu sửa | `"studio_review_queue"` | `studio_review_queue` |

- `ui_recommend` (ĐANG THỬ): MCP catalog gọi `mcp/recommend.mjs`, xếp 2 thường dùng + 2 thử mới theo điểm thuần.

### Đọc mật độ trong Studio

- `studio_capture` lưu số đo ngay trước mỗi PNG, kể cả khi chụp nhiều trạng thái hoặc toàn trang. Mỗi ảnh có mã riêng. Ảnh cũ hoặc ảnh tải lên chỉ có PNG sẽ không có số đo.
- `studio_check(url, app?, scope?, limit?, capturedId?, compareUrl?, screenId?)` luôn quét kỹ thuật trên URL. Kiểm vùng bấm 44 × 44 px, chữ ô nhập từ 16 px, tràn ngang, chồng chữ và lỗi console ở 402 × 874 hoặc khổ CSS của ảnh iPhone (ưu tiên `capturedId`, rồi `screenId`). Mật độ mặc định đo ở 1280 × 800. Truyền `capturedId` để đọc đúng mật độ sau tương tác. Chọn một mốc app thật cùng màn, trạng thái và dữ liệu bằng `compareUrl` hoặc mã ảnh `screenId`. Khi đo URL với ảnh, Studio dùng kích thước của ảnh theo CSS. Hai số đo khác kích thước không được so với nhau.
- `app` chọn bộ font và màu gốc của Assistant, Desk, Notes hoặc Prompting. Chỉ bỏ qua phát hiện trùng cả quy tắc và giá trị. Từ 20 lỗi còn lại cùng loại trong lần quét thành công đầu tiên theo URL, app và phạm vi, Studio nhắc kiểm tra khung dùng chung.
- Các số đo gồm khối có nền, viền hoặc bóng chiếm từ 2% màn hình, tỷ lệ diện tích khối phụ trước vùng chính sau khi gộp phần chồng nhau, số điều khiển ngang cấp, số cỡ chữ và màu nhấn. Dùng `data-primary` để chỉ rõ vùng chính. Studio cũng tìm ô nhập lớn nhất và vùng `main`.
- Khi phần phụ tăng và ô nhập hoặc nút chính ra ngoài màn hay bị che, Studio gợi ý thu gọn. `layoutWarnings` đếm cảnh báo riêng với lỗi kỹ thuật. Thiếu mốc vẫn xem được số đo và tình trạng thao tác. Cảnh báo không chặn chụp hoặc quét.
