# Thư viện mẫu luồng

Luồng của các app lặp lại cùng vài kiểu: nhập mã, đăng nhập, form báo lỗi, mất mạng, hết hạn mức… Thay vì viết lại kịch bản cho từng app, mỗi kiểu là **một mẫu** viết một lần. App chỉ **gắn** chữ, selector và URL của mình vào mẫu.

```
mẫu (viết 1 lần)  ×  gắn cho app (vài dòng)  =  luồng của app  →  N trạng thái chụp vào Xưởng UI
```

## Cách viết một mẫu

- Tên file: `<slug>.md`. Mở đầu bằng bảng **Chỗ trống** (`{{tên}}`): chữ, selector, URL mạng mà app phải điền.
- Thân là các **nhánh chuẩn**. Mỗi nhánh có tên trạng thái cố định (để mọi app dùng cùng tên, Xưởng UI xếp cạnh nhau được) và một khối `steps` dùng chỗ trống.
- Nhánh phụ thuộc server thì dùng bước `mock` (xem dưới), không cần mạng thật hay mã thật.
- Nhánh nào app không có thì bỏ, ghi `bỏ: <lý do>` trong phần gắn.

## Cách gắn mẫu cho app

Trong `docs/flows/<app>.md`:

```
LUỒNG <tên trong app>  DÙNG MẪU <slug>
  {{mở}}        = click "Thêm mã"
  {{ô}}         = "#keyDlg input"
  {{báo sai}}   = "✕ Mã chưa đúng"
  ...
  bỏ: "Bị khoá" (app không khoá sau nhiều lần sai)
  thêm: "<nhánh riêng>" ...
```

Agent đọc mẫu + phần gắn, thay chỗ trống rồi gọi `studio_capture` cho từng nhánh.

## Bước `mock` (giả lập mạng)

```json
{ "mock": "generativelanguage.googleapis.com", "status": 403, "body": "{}" }
{ "mock": "/api/login", "status": 200, "body": "{\"ok\":true}", "delay": 9000 }
{ "mock": "/api/", "abort": true }
```

- `mock` là một đoạn của URL; mọi request có URL chứa đoạn đó bị chặn và trả lời giả.
- `status` 100–599 (mặc định 200), `body` ≤ 20000 ký tự, `delay` 0–10000 ms (để chụp trạng thái "đang chờ"), `abort: true` giả mất mạng.
- Đặt mock ở bất kỳ đâu trong `steps`; nó được cài trước khi mở trang. Tự trả lời preflight CORS.

## Danh sách mẫu

| Mẫu | Nhánh chuẩn | App dùng |
|---|---|---|
| [nhap-ma-bi-mat](nhap-ma-bi-mat.md) | Hộp trống · Sai dạng · Đang kiểm · Đúng · Bị từ chối · Chưa kiểm được · Đã lưu | Notes (mã Gemini) |
| [dang-nhap](dang-nhap.md) | Mặc định · Sai mã · Bị khoá · Đang vào · Vào được · Server lỗi | Desk (mã truy cập), Notes (Google/GitHub) |
| [mat-mang](mat-mang.md) | Mất mạng · Server lỗi · Chậm · Có lại mạng | Desk, Notes, Prompting |
| form-co-loi | Trống · Thiếu ô bắt buộc · Sai định dạng · Đang gửi · Gửi xong | Desk (Cài đặt), Prompting (Forge) |
| quyen-thiet-bi | Chưa hỏi · Đang hỏi · Bị chặn · Cho phép | Notes (mic), Prompting (mic) |
| het-han-muc | Gần hết · Hết · Gợi ý cách khác | Notes (gemini.daily), Desk |
| trang-thai-rong | Rỗng lần đầu · Rỗng sau lọc · Đang tải · Có dữ liệu | Desk (Phiên), Notes (Thư viện), Prompting (Specimens) |
| xac-nhan-xoa | Hỏi lại · Huỷ · Đã xoá · Hoàn tác | Desk (workspace), Prompting (Xưởng UI) |

Mẫu không có link là mới có dàn ý (tên nhánh), viết đủ khi app đầu tiên cần.
