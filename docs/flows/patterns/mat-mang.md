# Mẫu: Mất mạng / server lỗi

Bất kỳ màn nào tải dữ liệu từ server. Mẫu này gắn vào **một màn** (không phải một hành động), nên app gắn nó cho nhiều màn.

## Chỗ trống

| Chỗ trống | Ý nghĩa |
|---|---|
| `{{màn}}` | url hoặc các bước mở màn |
| `{{server}}` | đoạn URL dữ liệu của màn |
| `{{báo mất mạng}}`, `{{báo lỗi}}`, `{{đang tải}}` | chữ app hiện |

## Nhánh chuẩn

```
server abort            → THẤY {{báo mất mạng}}   → "Mất mạng"
server 500              → THẤY {{báo lỗi}}        → "Server lỗi"
server treo 10 giây     → THẤY {{đang tải}}       → "Chậm"
(abort rồi bấm thử lại với 200 — cần mock theo lượt, chưa hỗ trợ)  → "Có lại mạng"
```

## Steps

```jsonc
[{ "mock": "{{server}}", "abort": true }, ...{{màn}}, { "expect": "text={{báo mất mạng}}" }]
[{ "mock": "{{server}}", "status": 500, "body": "{}" }, ...{{màn}}, { "expect": "text={{báo lỗi}}" }]
[{ "mock": "{{server}}", "status": 200, "delay": 10000, "body": "{}" }, ...{{màn}}, { "expect": "text={{đang tải}}" }]
```

## Kiểm khi review

- Có nút "Thử lại" không? Dữ liệu cũ còn hiện không, hay màn trắng?
- Chữ có nói lỗi ở đâu (mạng của bạn hay server) không?
