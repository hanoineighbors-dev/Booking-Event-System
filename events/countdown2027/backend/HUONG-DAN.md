# Countdown 2027 · cài backend đặt vé

Trang đặt vé (`/events/countdown2027/`) chạy được ngay ở **chế độ thử** (dữ liệu giả trong trình duyệt). Để nhận đơn thật, làm một lần các bước sau (khoảng 10 phút):

## 1. Tạo Google Sheet + dán code

1. Tạo một Google Sheet mới, đặt tên vd "Countdown 2027 · Đơn vé".
2. Menu **Tiện ích mở rộng → Apps Script**. Xoá code mẫu, dán toàn bộ nội dung `Code.gs` ở thư mục này. Lưu.
3. Quay lại Sheet, tải lại trang. Menu **Countdown 2027 → Cài đặt lần đầu** (lần đầu Google sẽ hỏi quyền, bấm cho phép).
   Sheet sẽ có 3 tab: **Cấu hình**, **Đơn**, **Vé**.
4. Mở tab **Cấu hình**, kiểm tra giá vé (`GIA`, `GIA_CUA`), số chỗ đặt trước (`SO_CHO`, mặc định 80, vé lẻ và nhóm dùng chung), số chỗ tại cửa (`SO_CHO_CUA`, mặc định 20; chỗ đặt trước còn thừa cũng bán được ở cửa), giờ đóng đặt trước (`DONG_ONLINE`, mặc định hết 29.12), các gói Nhóm 4 / Nhóm 6 (số người, số vé phải trả, quà nhà mời, tag), tài khoản ngân hàng, PIN cửa.
   Giá gói = số vé phải trả × giá vé (vd Nhóm 4 trả 3 vé = 1.050.000đ). Giá ở cửa tính tương tự với `GIA_CUA`.

## 2. Deploy thành Web App

1. Trong Apps Script: **Deploy → New deployment → Web app**.
2. *Execute as*: **Me**. *Who has access*: **Anyone**. Bấm Deploy, chép URL có dạng `https://script.google.com/macros/s/.../exec`.
3. Mở `events/countdown2027/js/config.js`, dán URL vào `API_URL: '...'`. Commit lên nhánh mới, mở Pull Request, merge.

> Sửa `Code.gs` sau này thì phải **Deploy → Manage deployments → Edit → Version: New version** thì mới có hiệu lực (URL giữ nguyên).

## 3. Hằng ngày: xác nhận đơn

- Khách đặt xong, đơn hiện ở tab **Đơn** với trạng thái *Chờ chuyển khoản*. Khách bấm "Mình đã chuyển khoản" thì đổi thành *Khách báo đã chuyển*.
- Kiểm tra tài khoản ngân hàng, tìm nội dung chuyển khoản = mã đơn không có gạch (vd `CDAB12CD`).
- Tiền về đúng: đổi cột **Trạng thái** của đơn đó thành **Đã xác nhận** (hoặc chọn các dòng rồi menu *Countdown 2027 → Xác nhận các đơn đang chọn*).
  Hệ thống tự tạo vé ở tab **Vé** và gửi email có link vé cho khách. Trang của khách cũng tự hiện vé.
- Đơn quá giờ giữ chỗ mà chưa chuyển sẽ tự coi là huỷ và trả chỗ, không cần làm gì.
- Khách báo không nhận được email: chọn dòng đơn → *Gửi lại email vé cho đơn đang chọn*.

## 4. Đêm sự kiện: cửa

- Nhân viên mở `hanoineighbors.com/events/countdown2027/checkin.html` trên điện thoại, nhập PIN (tab Cấu hình).
- **Quét**: bật camera, quét QR trên vé. Xanh = mời vào, đỏ = đã vào rồi / không hợp lệ.
- **Tìm**: khách quên vé thì tìm theo tên, số điện thoại hoặc mã vé, bấm "Cho vào".
- Vé đầu tiên của mỗi Nhóm 6 có ghi **Nachos Xá Xíu Hầm**: quét tới vé đó, màn hình nhắc mang Nachos ra bàn. Tab Số liệu có tổng số đĩa phải ra.
- **Bán cửa**: thu tiền xong mới bấm xác nhận.
- **Số liệu**: số người đã vào, số vé đã bán, tiền đã thu.

## Thử trước khi chạy thật

Thêm `?demo=1` vào địa chỉ trang bất kỳ để chạy bằng dữ liệu giả, kể cả khi đã có `API_URL`. PIN cửa ở chế độ thử là `2027`.
