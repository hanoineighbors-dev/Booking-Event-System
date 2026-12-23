# Jazz Bên Xóm · bật phần nhận đơn

Trang: `hanoineighbors.com/events/jazzbenxom2026/`. Khi `API_URL` trong `js/config.js` còn trống, trang khoá phần đặt vé và mời khách nhắn tin. Thêm `?demo=1` để chạy thử bằng dữ liệu giả (PIN cửa bản thử: `2412`).

## Bật một lần (khoảng 5 phút)

1. Mở `script.google.com` bằng tài khoản Google của quán, tạo dự án mới, dán toàn bộ `Code.gs`, lưu.
2. Chọn hàm **setup**, bấm **Chạy**, cho phép quyền (*Nâng cao → Đi tới dự án → Cho phép*). Code tự tạo Google Sheet "Jazz Bên Xóm 24.12 · Đơn vé", tự đặt PIN, rồi gửi link Sheet và PIN về email của tài khoản đó.
3. **Triển khai → Triển khai mới → Ứng dụng web**. Thực thi với tư cách: *Tôi*. Quyền truy cập: *Bất kỳ ai*. Chép URL kết thúc bằng `/exec`.
4. Dán URL vào `API_URL` trong `js/config.js`, đưa lên nhánh `main`.
5. Trong Sheet, tab **Cấu hình**: điền `CHO_INBOX` = số chỗ đã chốt cho khách nhắn tin.

Sửa `Code.gs` sau này: **Triển khai → Quản lý các bản triển khai → Chỉnh sửa → Phiên bản mới** (URL giữ nguyên).

Đã dán bản cũ trước ngày thêm đặt vang? Dán đè bản `Code.gs` mới, chạy lại **setup** (tự thêm ô và cột còn thiếu, giữ nguyên đơn, PIN), rồi triển khai **Phiên bản mới**.

Bản `Code.gs` có thêm (tháng 12/2026), trang web tự nhận ra và bật các phần này khi đã triển khai *New version*:

- **Tìm lại vé qua email.** Khách nhập email, hệ thống gửi một link dùng được 30 phút về đúng email đó. Mỗi email tối đa 3 link một giờ, cả hệ thống tối đa 40 link một giờ. Mỗi link tính vào số email Gmail cho gửi trong ngày.
- **Không tạo đơn trùng** khi khách bấm hai lần hoặc mạng rớt giữa chừng.
- **Email vé tiếng Anh** cho khách đặt ở bản tiếng Anh. Tab Đơn tự có thêm cột cuối **Ngôn ngữ** (`en` hoặc trống). Muốn đổi câu ngày giờ, địa điểm tiếng Anh thì thêm dòng `KHI_NAO_EN`, `O_DAU_EN` vào tab Cấu hình.

Cập nhật từ bản đang chạy: dán đè `Code.gs`, lưu, rồi triển khai phiên bản mới. Không cần chạy lại `setup`. Đơn, vé, mã QR cũ giữ nguyên. Muốn quay lại: *Manage deployments → Edit*, chọn lại phiên bản trước.

## Giá

Tab **Cấu hình**: `GIA` là vé vào (100000, gồm 1 ly vang nhỏ nếm thử), `GIA_VANG` là ly vang nóng đầy đặt trước (150000, ghi `0` để tắt phần này), `TOI_DA_VANG` là số ly tối đa mỗi đơn.

## Hằng ngày

- Khách bấm "Mình đã chuyển khoản" thì quán nhận email có mã đơn và số tiền.
- Tiền về đúng: tab **Đơn**, đổi **Trạng thái** thành **Đã xác nhận**. Vé tự phát và gửi email.
- Đơn quá 3 tiếng chưa chuyển tự trả chỗ. Khách chốt qua inbox thì tăng `CHO_INBOX`.
- Khách không thấy email: gõ `x` vào cột **Gửi lại email**.
- Trang tự đóng đặt trước lúc 18:00 ngày 24.12 (`DONG_ONLINE`).

## Ở cửa

Mở `hanoineighbors.com/events/jazzbenxom2026/checkin.html`, nhập PIN. **Quét** mã QR (vé có đặt trước vang thì màn hình báo số ly cần mang ra), **Tìm** theo tên hoặc số điện thoại, **Bán cửa** khi còn chỗ, **Số liệu** để xem số người đã vào.

Người sửa code: `node events/jazzbenxom2026/backend/test/test.js`.
