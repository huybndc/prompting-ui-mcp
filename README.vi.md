[English](README.md) | **Tiếng Việt**

# Prompting UI MCP (v0.5.0)

Prompting cung cấp hai máy chủ MCP chạy cục bộ cho coding agent làm giao diện: tra mẫu, đọc mã mẫu, chụp màn hình ở nhiều kích thước và tự chạy bộ kiểm tra bố cục/điện thoại mà không cần dựng sẵn web server.

![Prompting UI MCP với biểu đồ có nút chọn khoảng thời gian, các công tắc và hai mẫu hiệu ứng nền trong Catalog](docs/images/01-cover.png)

[![Prompting chuyển động - Khung ngắm tìm mẫu, ráp bốn app, rồi bắt chữ đè, nút quá nhỏ, tràn màn, dấu bị cắt và nhãn lệch tâm](docs/images/prompting-intro.webp)](docs/images/prompting-intro.mp4)

[Xem phim giới thiệu 43 giây có tiếng](docs/images/prompting-intro.mp4). Các mẫu lấy từ Catalog, và Studio bắt được cả năm lỗi cài sẵn. Prompting chỉ ra lỗi, agent của bạn là bên sửa.[^music]

- **prompting-catalog** tìm 37 bố cục, 161 mẫu tương tác, 29 bộ màn hình App Kit, 15 template và 12 tài nguyên UI bằng tiếng Việt hoặc tiếng Anh, gợi ý sang loại khác khi loại đang lọc trống, và trả kèm quy tắc hành vi (`behavior`) đã thử nghiệm cho 17 mẫu tương tác qua `ui_get`.[^behavior] Sau khi cài có thể chạy hoàn toàn offline.[^catalog]
- **prompting-studio** chụp trang ở 3 kích thước thiết bị, lưu từng phiên bản, kiểm độ phủ luồng và trả ảnh cho agent xem lại. **Chạy độc lập trong tiến trình trên Node.js 24** - không bắt buộc bật server Next.js (tự dùng `PROMPTING_URL` nếu giao diện `/studio` đang chạy).
- **`studio_check` và cổng kiểm CLI** quét trang bằng Impeccable + kiểm điện thoại (vùng bấm, cỡ chữ ô nhập, tràn ngang, chồng chữ, nhãn và biểu tượng lệch tâm, dấu tiếng Việt chạm dòng hoặc bị cắt, lỗi console), xếp hạng **3 việc cần sửa trước** theo độ nặng, và kèm cổng kiểm dòng lệnh `mcp/studio-gate.mjs` cho CI hoặc hook nghiệm thu.

## Kết nối Catalog

Cài Node.js 24. Nếu bạn chỉ cần dùng Catalog (không cần Next.js hay Playwright), chỉ cần cài 2 gói nhẹ trong thư mục `mcp/`:

```sh
cd mcp && npm install
```

Hoặc chạy `npm ci` ở thư mục gốc nếu bạn định dùng thêm Studio. Thêm máy chủ stdio vào cấu hình MCP của agent (không bắt buộc đặt thư mục làm việc khi dùng đường dẫn đầy đủ):

- Tên - `prompting-catalog`
- Lệnh - `node mcp/catalog.mjs`

Thử giao cho agent một việc.

> Tìm mẫu giữ thanh tiêu đề ở mép trên khi cuộn danh sách. Đọc mã mẫu rồi giải thích nên đặt vùng cuộn ở đâu. Chưa sửa code.

Agent gọi `ui_search` với `{"query":"sticky header"}` (hoặc thêm `"explore": true` để ưu tiên các mẫu ít dùng) rồi gọi `ui_get` với `{"id":"sticky-header"}`. Kết quả có thông số CSS, câu mô tả ngắn và `codePath` trỏ tới mã React mẫu. Nếu cần cả bộ màn hình, lấy mã bộ mẫu từ kết quả tìm kiếm rồi gọi `ui_kit`.

![Catalog trả về position: sticky và top: 0. Khi cuộn danh sách nhạc mẫu, bài Solar Echo dịch lên một hàng còn tiêu đề Track list vẫn ở nguyên vị trí.](docs/images/02-catalog.png)

## Kết nối thêm Studio (Chạy độc lập hoặc kèm giao diện `/studio`)

Cài gói ở thư mục gốc và Chromium headless shell (hoặc đặt `STUDIO_CHROMIUM` trỏ tới tệp Chromium có sẵn):

```sh
npm ci
npx playwright-core install --only-shell chromium
```

Thêm máy chủ stdio thứ hai vào cấu hình MCP (không bắt buộc đặt thư mục làm việc khi dùng đường dẫn đầy đủ):

- Tên - `prompting-studio`
- Lệnh - `node mcp/studio.mjs`
- **Không cần bật dev server:** trên Node.js 24, `prompting-studio` tự chạy trực tiếp trong tiến trình khi `PROMPTING_URL` chưa bật, kèm khóa tệp liên tiến trình trên `.studio/index.json` để nhiều agent chụp song song không mất ảnh.[^api]
- **Giao diện web `/studio` (tùy chọn):** nếu muốn mở trình duyệt xem lại thư viện ảnh hoặc duyệt mockup tại `/studio`, chạy `npm run dev -- --hostname 127.0.0.1` và đặt `PROMPTING_URL=http://127.0.0.1:3000`.

![Studio chụp cùng một danh sách nhạc ở ba kích thước 1280 × 720, 810 × 1080 và 402 × 874.](docs/images/03-studio.png)

Để so sánh trang trước và sau khi sửa, giữ nguyên `app`, `name`, `state` và thiết bị. Gọi `studio_list_screens` với `all: true` để lấy mã của cả hai phiên bản rồi dùng `studio_get_screen` để xem từng ảnh.

## Cổng kiểm CLI (`studio-gate.mjs`)

Chạy trực tiếp bộ kiểm `studio_check` từ terminal, hook pre-push hoặc CI (trả mã thoát `0` khi đạt, `1` khi có lỗi chặn hoặc HTTP 4xx/5xx, `2` khi lỗi tham số/môi trường):

```sh
node mcp/studio-gate.mjs --url http://127.0.0.1:5173/dashboard --fail-on error
```

## Quy trình gợi ý
1. Tra mẫu trước khi vẽ (`ui_search`, `ui_get`, `ui_kit`).
2. Sửa xong thì chụp đủ ba cỡ (`studio_capture`).
3. Chạy `studio_check` (hoặc `mcp/studio-gate.mjs`), sửa 3 việc ưu tiên hàng đầu rồi chụp lại.
4. Việc lớn thì nhờ thêm một agent khác xem ảnh.
5. Mockup cần duyệt thì để người duyệt, agent chỉ đọc kết quả (`studio_review_queue`).

## Dữ liệu và quyền truy cập

- Để duyệt mockup, lưu bộ mẫu hoặc đổi địa chỉ xem trước, mở Studio ngay trên máy Linux bằng trình duyệt cài cho toàn hệ thống, không bật tự động hóa hay gỡ lỗi từ xa. Studio kiểm tra kết nối qua `/proc` và chặn các thao tác này trên hệ điều hành khác hoặc qua proxy. MCP vẫn chụp ảnh và ghi nhận xét được. Nên chạy agent chưa tin cậy bằng tài khoản hệ điều hành riêng.
- Chỉ mở API và chụp các trang trên máy của bạn (hoặc host khai trong `STUDIO_ALLOWED_HOSTS`). Chỉ chụp trang bạn có quyền xem.
- Mặc định thư mục `.studio` trong repo lưu nhật ký, ảnh và nhận xét bất kể thư mục làm việc. Muốn đổi nơi lưu, đặt cùng một giá trị `STUDIO_DIR` cho cả hai máy chủ MCP và giao diện web (nếu bật).
- Xem đầy đủ danh mục tính năng và công cụ MCP tại `docs/prompting-features.md`.

## Giấy phép và ghi công

[Apache License 2.0](LICENSE) - [Thông báo bản quyền](NOTICE) - [Nguồn bên thứ ba](THIRD_PARTY_NOTICES.md)

## Tác giả

Quang Huy Dao at Chung-Ang University - huybndc@gmail.com

[^catalog]: Repo có sẵn `mcp/catalog.json` (được khóa định dạng và hash bằng `mcp/catalog-integrity.test.mjs`). Nếu sửa dữ liệu mẫu, chạy `npm run catalog` để cập nhật.
[^behavior]: Trong thử nghiệm của chúng tôi, trang do hai coding agent dựng đạt 97/124 phép kiểm kéo và vuốt khó khi không có quy tắc, và 124/124 khi có. Các phép kiểm nhắm đúng những tình huống mà quy tắc nhắc tới. Nhóm mẫu không đạt ngưỡng thì quy tắc không được đưa vào.
[^music]: Nhạc tạo bằng Google Lyria.
[^api]: Chế độ độc lập cần Node.js >= 22.15 (khuyên dùng Node 24). Bộ kiểm giao diện cần Chromium và Impeccable 4.1.0; nếu cài Impeccable ngoài bộ nhớ đệm npx, đặt `IMPECCABLE_CLI` trỏ tới tệp CLI.
