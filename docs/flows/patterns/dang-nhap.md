# Mẫu: Đăng nhập

Mã truy cập, mật khẩu hoặc OAuth (Google/GitHub). App gửi lên server và nhận: vào được, sai, bị khoá, hoặc lỗi.

## Chỗ trống

| Chỗ trống | Ý nghĩa |
|---|---|
| `{{url}}` | trang đăng nhập |
| `{{ô}}`, `{{nút}}` | ô nhập và nút gửi (OAuth: chỉ có nút) |
| `{{sai}}`, `{{đúng}}` | chuỗi nhập sai / đúng (giả) |
| `{{server}}` | đoạn URL API đăng nhập |
| `{{báo sai}}`, `{{báo khoá}}`, `{{đang vào}}`, `{{vào rồi}}`, `{{báo lỗi}}` | chữ app hiện |

## Nhánh chuẩn

```
BẮT ĐẦU {{url}}                                       → "Mặc định"
NHẬP {{sai}}, server 401          → THẤY {{báo sai}}  → "Sai mã"
NHẬP sai nhiều lần, server 429    → THẤY {{báo khoá}} → "Bị khoá"
NHẬP {{đúng}}, server treo        → THẤY {{đang vào}} → "Đang vào"
NHẬP {{đúng}}, server 200         → THẤY {{vào rồi}}  → "Vào được"
server 500 hoặc mất mạng          → THẤY {{báo lỗi}}  → "Server lỗi"
```

## Steps (mẫu cho nhánh có mock)

```jsonc
[{ "mock": "{{server}}", "status": 401, "body": "{\"error\":\"bad code\"}" },
 { "fill": "{{ô}}", "value": "{{sai}}" }, { "click": "{{nút}}" }, { "expect": "text={{báo sai}}" }]
```

Khi app đã có server thật chạy local (Desk), có thể chụp "Sai mã" không cần mock; dùng mock cho "Bị khoá", "Đang vào", "Server lỗi" để khỏi phải khoá thật.

## Kiểm khi review

- Sai mã có giữ lại chữ đã nhập không? Có báo còn mấy lần không?
- Bị khoá có nói bao lâu thì thử lại được không?
- Server lỗi có khác Sai mã không (đừng bắt người dùng nghi mã của mình)?
