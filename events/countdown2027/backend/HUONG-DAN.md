# Countdown 2027 · cài backend đặt vé

Trang đặt vé (`/events/countdown2027/`) chạy được ngay ở **chế độ thử** (dữ liệu giả trong trình duyệt). Để nhận đơn thật, làm một lần các bước sau (khoảng 5 phút, cần máy tính):

## 1. Google Sheet + dán code

1. Dùng Sheet **"Countdown 2027 · Đơn vé (bản chạy thật)"** trong Drive của Hanoi Neighbors (đã tạo sẵn tab Cấu hình, Đơn, Vé và tab Hướng dẫn). Nếu làm lại từ đầu thì tạo một Google Sheet trống cũng được, bước 3 sẽ tự tạo các tab.
2. Mở trên máy tính. Menu **Tiện ích mở rộng → Apps Script**. Xoá code mẫu, dán toàn bộ nội dung `Code.gs` ở thư mục này. Lưu.
   Nếu Chrome báo "Không tìm thấy trang" (hay gặp khi đăng nhập nhiều tài khoản Google): tạo dự án mới ở `script.google.com/u/1/home` (số sau `/u/` là thứ tự tài khoản của quán), dán code, rồi vào **Cài đặt dự án → Thuộc tính tập lệnh**, thêm `SHEET_ID` = mã Sheet (đoạn giữa `/d/` và `/edit` trong link Sheet). Bản Countdown 2027 đang chạy theo cách này, dự án tên **Countdown 2027 · Đặt vé**.
3. Trên thanh công cụ của Apps Script, chọn hàm **setup** rồi bấm **Chạy**. Google hỏi quyền: chọn tài khoản → *Nâng cao* → *Đi tới dự án (không an toàn)* → *Cho phép*. Cảnh báo này bình thường với code tự viết.
   `setup` đặt múi giờ Việt Nam, tạo các tab còn thiếu, bổ sung khoá cấu hình mới và bật trigger tự phát vé. Chạy lại bao nhiêu lần cũng được.
4. Mở tab **Cấu hình**, kiểm tra:
   - Giá vé (`GIA`, `GIA_CUA`), số chỗ đặt trước (`SO_CHO`, mặc định 80, vé lẻ và nhóm dùng chung), số chỗ tại cửa (`SO_CHO_CUA`, mặc định 20; chỗ đặt trước còn thừa cũng bán được ở cửa), giờ đóng đặt trước (`DONG_ONLINE`, mặc định hết 29.12).
   - Các gói Nhóm 4 / Nhóm 6 (số người, số vé phải trả, quà nhà mời, tag). Giá gói = số vé phải trả × giá vé (vd Nhóm 4 trả 3 vé = 1.050.000đ). Giá ở cửa tính tương tự với `GIA_CUA`.
   - Tài khoản ngân hàng (`SO_TK`, `CHU_TK`).
   - **`PIN` và `PIN_QUAN_LY`**: bắt buộc, 4 đến 8 số, hai mã khác nhau. Để trống thì trang check-in không mở được. Code trên GitHub không chứa PIN thật.
   - `EMAIL_BAO`: email nhận báo khi khách bấm "đã chuyển khoản". Để trống = email chủ Sheet, ghi `không` để tắt.
   Cột Giá trị để dạng chữ để giữ số 0 đầu của số tài khoản và PIN.

## 2. Deploy thành Web App

1. Trong Apps Script: **Deploy → New deployment → Web app**.
2. *Execute as*: **Me**. *Who has access*: **Anyone**. Bấm Deploy, chép URL có dạng `https://script.google.com/macros/s/.../exec`.
3. Mở `events/countdown2027/js/config.js`, dán URL vào `API_URL: '...'`. Commit lên nhánh mới, mở Pull Request, merge.

> Sửa `Code.gs` sau này thì phải **Deploy → Manage deployments → Edit → Version: New version** thì mới có hiệu lực (URL giữ nguyên).

Bản `Code.gs` có thêm (tháng 12/2026), trang web tự nhận ra và bật các phần này khi đã triển khai *New version*:

- **Tìm lại vé qua email.** Khách nhập email, hệ thống gửi một link dùng được 30 phút về đúng email đó. Mỗi email tối đa 3 link một giờ, cả hệ thống tối đa 40 link một giờ. Mỗi link tính vào số email Gmail cho gửi trong ngày.
- **Không tạo đơn trùng** khi khách bấm hai lần hoặc mạng rớt giữa chừng.
- **Email vé tiếng Anh** cho khách đặt ở bản tiếng Anh. Tab Đơn tự có thêm cột cuối **Ngôn ngữ** (`en` hoặc trống). Muốn đổi câu ngày giờ, địa điểm tiếng Anh thì thêm dòng `KHI_NAO_EN`, `O_DAU_EN` vào tab Cấu hình.
- **Nguồn khách**: tab Đơn tự có thêm cột cuối ghi khách tới từ quảng cáo, Facebook, Google hay vào thẳng. Link quảng cáo phải gắn `utm_source=facebook&utm_medium=paid&utm_campaign=<tên>` thì mới phân biệt được với link thường. Đơn cũ để trống.

Cập nhật từ bản đang chạy: dán đè `Code.gs`, lưu, rồi triển khai phiên bản mới. Không cần chạy lại `setup`. Đơn, vé, mã QR cũ giữ nguyên. Muốn quay lại: *Manage deployments → Edit*, chọn lại phiên bản trước.

## 3. Hằng ngày: xác nhận đơn

- Khách đặt xong, đơn hiện ở tab **Đơn** với trạng thái *Chờ chuyển khoản*. Khách bấm "Mình đã chuyển khoản" thì đổi thành *Khách báo đã chuyển*.
- Khách bấm "Mình đã chuyển khoản" thì `EMAIL_BAO` (mặc định chủ Sheet) nhận một email báo, có mã đơn và số tiền.
- Kiểm tra tài khoản ngân hàng, tìm nội dung chuyển khoản = mã đơn không có gạch (vd `CDAB12CD`).
- Tiền về đúng: đổi cột **Trạng thái** của đơn đó thành **Đã xác nhận** (hoặc chọn các dòng rồi menu *Countdown 2027 → Xác nhận các đơn đang chọn*).
  Hệ thống tự tạo vé ở tab **Vé** và gửi email có link vé cho khách. Trang của khách cũng tự hiện vé.
- Đơn quá giờ giữ chỗ mà chưa chuyển sẽ tự coi là huỷ và trả chỗ, không cần làm gì.
- Đổi Trạng thái sang **Đã huỷ** (vd khách xin huỷ, đã hoàn tiền) thì vé chưa dùng của đơn đó thành *Huỷ*, cửa quét sẽ báo đỏ. Đổi lại *Đã xác nhận* thì vé hợp lệ lại.
- Gmail thường cho gửi khoảng 100 email mỗi ngày từ Apps Script, đủ cho một đêm 100 khách.
- Khách báo không nhận được email: gõ `x` vào cột **Gửi lại email** của đơn đó, ô sẽ đổi thành "Đã gửi lại …".

## 4. Đêm sự kiện: cửa

- Nhân viên mở `hanoineighbors.com/events/countdown2027/checkin.html` trên điện thoại, nhập PIN (tab Cấu hình).
- **Quét**: bật camera, quét QR trên vé. Kết quả hiện thành pop-up: xanh = mời vào, vàng = chưa xác nhận chuyển khoản (gọi quản lý), đỏ = đã vào rồi / đã huỷ / không có vé. Bấm **Quét vé tiếp** để quét khách sau, camera vẫn bật. Mạng lỗi thì bấm **Thử lại**, không cần quét lại.
- **Tìm**: khách quên vé thì tìm theo tên, số điện thoại hoặc mã vé, bấm "Cho vào".
- Vé đầu tiên của mỗi Nhóm 6 có ghi **Nachos Xá Xíu Hầm**: quét tới vé đó, màn hình nhắc mang Nachos ra bàn. Tab Số liệu có tổng số đĩa phải ra.
- **Bán vé**: bán vé tại cửa và xuất mã QR cho khách, xem mục 5.
- **Số liệu**: số người đã vào, số vé đã bán, tiền đã thu.

## 5. Bán vé tại cửa

Tab **Bán vé** trong trang quét vé `hanoineighbors.com/events/countdown2027/checkin.html`.

1. Chọn số vé, cách trả tiền. Tên, số điện thoại không bắt buộc.
2. Chuyển khoản: đưa màn hình cho khách quét, mã đã có sẵn số tiền và nội dung (nội dung = mã đơn bỏ gạch). **Thấy tiền về tài khoản rồi mới bấm xuất vé.** Tiền mặt: máy tính sẵn tiền trả lại.
3. Khách quét mã trên màn hình để nhận vé về điện thoại. Mua nhiều vé thì một mã mở được mọi vé của đơn (`cac-ve.html`). Khách không có mạng thì bấm **In vé giấy** hoặc mở **Mã của từng vé** cho khách chụp.
4. Khách vào ngay: bấm **Cho khách vào luôn**. Khách vào sau: ra cửa quét như vé đặt trước.

- Chỉ bán vé lẻ theo `GIA_CUA`. Muốn bán loại khác thì sửa `LOAI` ở đầu `js/ban-ve.js`.
- Đơn ghi ở tab Đơn với trạng thái *Bán tại cửa*, cột *Ghi chú nội bộ* ghi Tiền mặt hoặc Chuyển khoản. Nút **Xem vé đã bán tại cửa** cộng sẵn tổng từng loại để đối soát.
- Bán nhầm: đổi Trạng thái của đơn sang **Đã huỷ**, vé hết dùng được và chỗ được trả lại.
- Mạng rớt lúc xuất vé thì bấm lại, cùng một đơn không bị ghi hai lần.
- Cần bản `Code.gs` có `doorQr`. Apps Script chưa cập nhật thì trang vẫn bán được nhưng không có mã QR, vé tính là đã vào.

## Thanh toán MoMo (tuỳ chọn)

Nút "Trả ngay bằng ví MoMo" tự xác nhận đơn và phát vé, mặc định tắt. Cách đăng ký, dán khoá và thử sandbox: xem [HUONG-DAN-MOMO.md](HUONG-DAN-MOMO.md).

## Thử trước khi chạy thật

Thêm `?demo=1` vào địa chỉ trang bất kỳ để chạy bằng dữ liệu giả, kể cả khi đã có `API_URL`. PIN cửa ở chế độ thử là `2027` (chỉ dùng cho bản thử, không mở được dữ liệu thật).

Người sửa code: `node events/countdown2027/backend/test/test.js` (và `test-momo.js` cho phần MoMo) chạy `Code.gs` trên một Google Sheet giả lập và kiểm tra cả luồng (đặt vé, báo chuyển, xác nhận, email, quét cửa, bán cửa, huỷ, hết chỗ, đóng online). Sửa xong nhớ *Deploy → Manage deployments → Edit → New version*.
