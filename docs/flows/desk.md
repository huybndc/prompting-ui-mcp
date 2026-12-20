# Desk: kịch bản luồng

## Đăng nhập

```
LUỒNG Đăng nhập  DÙNG MẪU dang-nhap
  {{url}}       = "http://localhost:5180/login"
  {{ô}}         = "#token"
  {{nút}}       = "role=button[name=\"Đăng nhập\"]"
  {{sai}}       = "sai-ma-demo"
  {{đúng}}      = "demo"
  {{server}}    = "/auth/login"
  {{báo sai}}   = "Sai mã. Còn 7 lần thử trong 10 phút."
  {{báo khoá}}  = "Nhập sai 10 lần. Địa chỉ 192.0.2.5 bị khóa, thử lại sau 8 phút."
  {{vào rồi}}   = màn Phiên ("/")
  bỏ: "Đang vào", "Server lỗi"
```

### Trạng thái mẫu

| Nhánh chuẩn (`dang-nhap`) | Tên `state` trong Xưởng UI | Cách mở trên `:5180` |
|---|---|---|
| Mặc định | `Mặc định` | `/login` |
| Sai mã | `Sai mã` | `/login?demo=wrong` (hoặc fill `#token` + click `"Đăng nhập"`) |
| Bị khoá | `Bị khóa` | `/login?demo=locked` |
| Đang vào | *(chưa chụp)* | Chờ nối API `/auth/login` + mock `delay: 10000` |
| Vào được | *(dùng trang `Phiên / Mặc định`)* | `/` |
| Server lỗi | *(chưa chụp)* | Chờ nối API `/auth/login` + mock `status: 500` |
