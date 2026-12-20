# Notes: kịch bản luồng

URL chạy local: `http://localhost:5173/`.

## Nhập mã Gemini

```
LUỒNG Nhập mã Gemini  DÙNG MẪU nhap-ma-bi-mat
  {{mở}}           = [{ "click": "role=button[name=\"Thêm mã\"] >> visible=true" }]
  {{hộp}}          = "#keyDlg"
  {{ô}}            = "#keyDlg input"
  {{mã sai dạng}}  = "abc123"
  {{mã đúng dạng}} = "<AIza + 35 ký tự giả>"
  {{server}}       = "generativelanguage.googleapis.com"
  {{chờ}}          = "Đang kiểm…"
  {{báo đúng}}     = "✓ Mã dùng được"
  {{báo sai}}      = "✕ Mã chưa đúng"
  {{chưa rõ}}      = "Chưa kiểm được"
  {{lưu}}          = "#keySave"
  {{đã lưu}}       = role=button[name="Quản lý"]  (sau khi mở Cài đặt: #sideOpen optional → #gear)

```


| Nhánh chuẩn (`nhap-ma-bi-mat`) | Tên `state` trong Xưởng UI | Mock |
|---|---|---|
| Hộp trống | `Hộp trống` | — |
| Mã sai dạng | `Mã sai dạng` | — |
| Đang kiểm | `Đang kiểm` | `status: 200, delay: 10000` |
| Mã đúng | `Mã đúng` | `status: 200` |
| Bị từ chối | `Google từ chối` | `status: 403` |
| Chưa kiểm được | `Chưa kiểm được` | `abort: true` |
| Đã lưu | `Đã lưu` | `status: 200` + lưu + mở Cài đặt |

Ví dụ gọi `POST /api/studio/capture` cho nhánh **Đã lưu**:

```json
{
  "app": "Notes",
  "name": "Nhập mã Gemini",
  "state": "Đã lưu",
  "url": "http://localhost:5173/",
  "devices": ["iphone", "ipad"],
  "steps": [
    { "mock": "generativelanguage.googleapis.com", "status": 200, "body": "{\"models\":[]}" },
    { "click": "role=button[name=\"Thêm mã\"] >> visible=true" },
    { "fill": "#keyDlg input", "value": "<AIza + 35 ký tự giả>" },
    { "expect": "text=✓ Mã dùng được" },
    { "click": "#keySave" },
    { "click": "#sideOpen", "optional": true },
    { "click": "#gear" },
    { "wait": 500 },
    { "expect": "role=button[name=\"Quản lý\"]" }
  ]
}
```

- Nhánh `Mã sai dạng` và `Google từ chối` hiện cùng chữ `"✕ Mã chưa đúng"`.

## Dàn ý các luồng khác

- **Đăng nhập** *(gắn mẫu `dang-nhap`)*: Google/GitHub → về app có tên; huỷ giữa chừng → về màn chính, không lỗi; Worker không trả lời → băng lỗi.
- **Ghi âm khi chưa có mã** *(gắn mẫu `quyen-thiet-bi`)*: bấm ghi → vẫn ghi, băng `"Chưa có mã Gemini"` kèm `"Âm thanh buổi này vẫn được lưu"`.
- **Hết lượt trong ngày** *(gắn mẫu `het-han-muc`, `gemini.daily`)*: băng hết lượt → gợi ý thêm mã từ tài khoản khác.
