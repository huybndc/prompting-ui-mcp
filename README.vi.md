[English](README.md) | **Tiếng Việt**

# Prompting UI MCP

Prompting cung cấp hai máy chủ MCP chạy trên máy của bạn. Agent có thể tìm mẫu giao diện, đọc mã mẫu rồi chụp màn hình dự án ở nhiều kích thước để kiểm tra kết quả.

![Prompting UI MCP với biểu đồ có nút chọn khoảng thời gian, các công tắc và hai mẫu hiệu ứng nền trong Catalog](docs/images/01-cover.png)

- **prompting-catalog** tìm bố cục, hiệu ứng và bộ màn hình bằng tiếng Việt hoặc tiếng Anh. Sau khi cài, bạn có thể tra mẫu khi mất mạng.[^catalog]
- **prompting-studio** chụp trang, lưu từng phiên bản và trả ảnh cho agent xem lại. Bạn có thể kết nối thêm khi cần kiểm tra dự án đang chạy.
- Chụp xong, agent có thể gọi `studio_check` để quét trang đang chạy bằng Impeccable và kiểm tra vùng bấm, cỡ chữ trong ô nhập và phần tràn ngang trên điện thoại.

## Kết nối Catalog

Cài Node.js 24. Nếu bạn chỉ cần dùng Catalog (không cần Next.js hay Playwright), chỉ cần cài 2 gói nhẹ trong thư mục `mcp/`:

```sh
cd mcp && npm install
```

Hoặc chạy `npm ci` ở thư mục gốc nếu bạn định dùng thêm Studio. Thêm máy chủ kiểu stdio vào cấu hình MCP của agent (không bắt buộc đặt thư mục làm việc khi dùng đường dẫn đầy đủ):

- Tên - `prompting-catalog`
- Lệnh - `node mcp/catalog.mjs` (hoặc dùng đường dẫn đầy đủ mà không cần đặt thư mục làm việc)

Thử giao cho agent một việc.

> Tìm mẫu giữ thanh tiêu đề ở mép trên khi cuộn danh sách. Đọc mã mẫu rồi giải thích nên đặt vùng cuộn ở đâu. Chưa sửa code.

Agent có thể gọi `ui_search` với `{"query":"sticky header"}` (hoặc thêm `"explore": true` để ưu tiên các mẫu ít dùng, tránh lặp lại lối mòn) rồi gọi `ui_get` với `{"id":"sticky-header"}`. Kết quả có thông số CSS, câu mô tả ngắn và `codePath` trỏ tới mã React mẫu. Nếu cần cả bộ màn hình, lấy mã bộ mẫu từ kết quả tìm kiếm rồi gọi `ui_kit`.

![Catalog trả về position: sticky và top: 0. Khi cuộn danh sách nhạc mẫu, bài Solar Echo dịch lên một hàng còn tiêu đề Track list vẫn ở nguyên vị trí.](docs/images/02-catalog.png)

## Kết nối thêm Studio

Để chụp màn hình, mở terminal riêng tại thư mục gốc của repo và chạy API cục bộ. Trên Linux, cài Chromium bằng lệnh đầu tiên hoặc đặt `STUDIO_CHROMIUM` trỏ tới tệp chạy Chromium có sẵn.

```sh
npx playwright-core install --only-shell chromium
npm run dev -- --hostname 127.0.0.1
```

Thêm máy chủ stdio thứ hai (không bắt buộc đặt thư mục làm việc khi dùng đường dẫn đầy đủ).

- Tên - `prompting-studio`
- Lệnh - `node mcp/studio.mjs` (hoặc dùng đường dẫn đầy đủ mà không cần đặt thư mục làm việc)
- Đặt `PROMPTING_URL` là `http://127.0.0.1:3000` trong cấu hình MCP. Khi gọi `studio_capture`, truyền địa chỉ trang của dự án cần kiểm tra.[^api]

Yêu cầu agent chụp trang của bạn ở cả ba kích thước. Trong ví dụ dưới đây, khi màn hình hẹp lại, trình phát nhạc chuyển từ bên trái lên trên danh sách bài hát.

![Studio chụp cùng một danh sách nhạc ở ba kích thước 1280 × 720, 810 × 1080 và 402 × 874.](docs/images/03-studio.png)

Để so sánh trang trước và sau khi sửa, giữ nguyên `app`, `name`, `state` và thiết bị. Gọi `studio_list_screens` với `all: true` để lấy mã của cả hai phiên bản rồi dùng `studio_get_screen` để xem từng ảnh.

## Quy trình gợi ý
1. Tra mẫu trước khi vẽ.
2. Sửa xong thì chụp đủ ba cỡ.
3. Chạy `studio_check`, sửa lỗi rồi chụp lại.
4. Việc lớn thì nhờ thêm một agent khác xem ảnh.
5. Mockup cần duyệt thì để người duyệt, agent chỉ đọc kết quả.

## Dữ liệu và quyền truy cập

- Chỉ mở API trên máy của bạn. Chỉ chụp trang bạn có quyền xem. Agent có thể gửi ảnh và kết quả gọi công cụ tới nhà cung cấp dịch vụ.
- Mặc định, thư mục `.studio` lưu nhật ký, ảnh và nhận xét. Muốn đổi nơi lưu, đặt cùng một giá trị `STUDIO_DIR` cho API và cả hai máy chủ MCP.
- Dùng tài khoản bạn có quyền sử dụng và tuân thủ điều khoản của từng nhà cung cấp.

## Giấy phép và ghi công

[Apache License 2.0](LICENSE) - [Thông báo bản quyền](NOTICE) - [Nguồn bên thứ ba](THIRD_PARTY_NOTICES.md)

## Tác giả

Quang Huy Dao at Chung-Ang University - huybndc@gmail.com

[^catalog]: Repo có sẵn dữ liệu tìm kiếm. Nếu sửa dữ liệu mẫu, chạy `npm run catalog` để cập nhật.
[^api]: Catalog chạy độc lập. Studio cần API để chụp và lưu ảnh. Để kiểm tra giao diện trên máy, bạn cần Chromium và Impeccable 4.1.0. Nếu cài Impeccable ngoài bộ nhớ đệm của npx, đặt `IMPECCABLE_CLI` trỏ tới tệp CLI đã cài.
