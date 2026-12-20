# Mẫu: Nhập mã bí mật

Người dùng dán một mã (API key, token) vào ô; app kiểm hình dạng tại chỗ, rồi hỏi server xem mã có dùng được không.

## Chỗ trống

| Chỗ trống | Ý nghĩa |
|---|---|
| `{{mở}}` | các bước mở hộp nhập từ màn chính |
| `{{hộp}}` | selector của hộp, để `expect` |
| `{{ô}}` | selector ô nhập |
| `{{mã sai dạng}}` | chuỗi chắc chắn sai hình dạng |
| `{{mã đúng dạng}}` | chuỗi đúng hình dạng (giả, không phải mã thật) |
| `{{server}}` | đoạn URL app gọi để kiểm mã |
| `{{chờ}}`, `{{báo đúng}}`, `{{báo sai}}`, `{{chưa rõ}}` | chữ app hiện cho từng kết quả |
| `{{lưu}}`, `{{đã lưu}}` | nút lưu và dấu hiệu đã lưu |

## Nhánh chuẩn

```
BẮT ĐẦU  {{mở}}  → THẤY {{hộp}}                                   → "Hộp trống"
DÁN {{mã sai dạng}}            → THẤY {{báo sai}}                  → "Mã sai dạng"
DÁN {{mã đúng dạng}}, server treo  → THẤY {{chờ}}                  → "Đang kiểm"
  server 200                   → THẤY {{báo đúng}}                 → "Mã đúng"
  server 400/401/403           → THẤY {{báo sai}}                  → "Bị từ chối"
  mất mạng / 5xx / quá giờ     → THẤY {{chưa rõ}}                  → "Chưa kiểm được"
  server 200, bấm {{lưu}}      → THẤY {{đã lưu}}                   → "Đã lưu"
```

## Steps

```jsonc
// Hộp trống
[...{{mở}}, { "expect": "{{hộp}}" }]
// Mã sai dạng
[...{{mở}}, { "fill": "{{ô}}", "value": "{{mã sai dạng}}" }, { "expect": "text={{báo sai}}" }]
// Đang kiểm: delay dài hơn lúc chụp
[{ "mock": "{{server}}", "status": 200, "delay": 10000, "body": "{}" }, ...{{mở}},
 { "fill": "{{ô}}", "value": "{{mã đúng dạng}}" }, { "expect": "text={{chờ}}" }]
// Mã đúng / Bị từ chối / Chưa kiểm được: đổi mock thành status 200 / 403 / abort:true
[{ "mock": "{{server}}", "status": 403, "body": "{}" }, ...{{mở}},
 { "fill": "{{ô}}", "value": "{{mã đúng dạng}}" }, { "expect": "text={{báo sai}}" }]
// Đã lưu
[{ "mock": "{{server}}", "status": 200, "body": "{}" }, ...{{mở}},
 { "fill": "{{ô}}", "value": "{{mã đúng dạng}}" }, { "expect": "text={{báo đúng}}" },
 { "click": "{{lưu}}" }, { "expect": "{{đã lưu}}" }]
```

## Kiểm khi review

- "Mã sai dạng" và "Bị từ chối" có cùng chữ không? Nếu cùng, người dùng không biết nên dán lại hay đổi tài khoản.
- "Chưa kiểm được" có cho lưu không? Có thì phải nói rõ sẽ kiểm lại khi dùng.
- Mã đã lưu có bị che không (`AIza••••Qk`)?
