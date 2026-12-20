# Thanh toán MoMo cho trang Countdown 2027

Khách bấm **Trả ngay bằng ví MoMo** → app MoMo mở ra với số tiền điền sẵn → trả xong là trang tự hiện vé và email vé tự gửi. Quán không cần soát tay những đơn này. Chuyển khoản ngân hàng (VietQR) vẫn giữ nguyên bên dưới nút MoMo.

Phần code đã xong và mặc định **tắt**. Nút chỉ hiện khi bạn làm đủ các bước dưới đây.

## Khoá MoMo: đọc trước

- Có 3 khoá: **Partner Code**, **Access Key**, **Secret Key**. Secret Key giống mật khẩu: ai có nó là giả được thông báo "đã trả tiền".
- Chỉ dán khoá vào **Thuộc tính tập lệnh** của dự án Apps Script (bước 3). Không dán vào Sheet, vào code, vào chat hay gửi cho ai.
- Sandbox (thử) và production (thật) dùng **hai bộ khoá khác nhau**.

## 1. Đăng ký với MoMo (bạn làm, vài ngày)

1. Đăng nhập **MoMo Business** bằng tài khoản doanh nghiệp đã có QR, chọn đăng ký **tích hợp cổng thanh toán** (thanh toán qua ví MoMo trên website) cho `hanoineighbors.com`.
2. MoMo cấp **bộ khoá sandbox** để thử trước. Bộ khoá production chỉ có sau khi MoMo duyệt.
3. Tài liệu MoMo: [quy trình tích hợp](https://developers.momo.vn/v3/docs/payment/onboarding/integration-process/), [thanh toán một lần](https://developers.momo.vn/v3/docs/payment/api/wallet/onetime/).

Nếu MoMo hỏi thông tin kỹ thuật:

| MoMo hỏi | Điền |
|---|---|
| Loại tích hợp | Payment Gateway, `captureWallet` (ví MoMo) |
| Website | `https://hanoineighbors.com/events/countdown2027/` |
| IPN URL | Địa chỉ Web app (giống `API_URL` trong `js/config.js`) + `?action=momoIpn` |
| Redirect URL | `https://hanoineighbors.com/events/countdown2027/` |

## 2. Cập nhật code Apps Script

1. Vào `script.google.com/u/1/home`, mở dự án **Countdown 2027 · Đặt vé**.
2. Mở `Code.gs`, xoá hết, dán nội dung mới từ `events/countdown2027/backend/Code.gs`, rồi bấm **Lưu**.
3. Chọn hàm `setup`, bấm **Chạy**. Lệnh này thêm 2 khoá vào tab Cấu hình (`MOMO`, `MOMO_MA_THU`) và 2 cột vào tab Đơn (**MoMo**, **MoMo mã giao dịch**). Dữ liệu cũ giữ nguyên.
4. Google sẽ hỏi thêm quyền **"kết nối tới dịch vụ bên ngoài"**, để gọi được MoMo. Bấm cho phép.
5. **Triển khai → Quản lý tùy chọn triển khai → Chỉnh sửa (✎) → Phiên bản: Phiên bản mới → Triển khai.** Link Web app giữ nguyên.

Làm xong bước này thì trang vẫn chạy như cũ, nút MoMo chưa hiện.

## 3. Dán khoá sandbox (bạn tự dán)

Trong dự án Apps Script: **Cài đặt dự án (⚙) → Thuộc tính tập lệnh → Thêm thuộc tính**. Đã có sẵn `SHEET_ID`, thêm:

| Thuộc tính | Giá trị |
|---|---|
| `MOMO_PARTNER_CODE` | Partner Code sandbox |
| `MOMO_ACCESS_KEY` | Access Key sandbox |
| `MOMO_SECRET_KEY` | Secret Key sandbox |
| `MOMO_ENV` | `sandbox` |
| `WEBAPP_URL` | Link Web app, đuôi `/exec` (giống `API_URL`) |

Bấm **Lưu thuộc tính tập lệnh**.

## 4. Bật nút ở chế độ thử

Trong tab **Cấu hình** của Sheet:

- `MOMO` = `bật`
- `MOMO_MA_THU` = một mã chỉ bạn biết, ví dụ `thu2027`

Khi đang ở sandbox, nút MoMo **chỉ hiện** ở link có mã thử:
`https://hanoineighbors.com/events/countdown2027/?momotest=thu2027`

Khách mở trang bình thường sẽ không thấy nút, nên không ai trả được bằng tiền thử.

## 5. Thử trên sandbox

1. Mở link có `?momotest=...` trên điện thoại, đặt **1 vé lẻ**, bấm **Trả ngay bằng ví MoMo**.
2. Trả bằng app/ví thử mà MoMo cấp cho sandbox.
3. Kiểm tra:
   - Trang tự hiện vé, không cần bấm gì thêm.
   - Tab Đơn: Trạng thái **Đã xác nhận**. Cột MoMo ghi `Đã trả 350.000đ · mã GD … · THỬ (sandbox)`.
   - Email vé tới hộp thư bạn đã nhập.
4. Thử thêm một lần **huỷ trong app MoMo**. Trang sẽ báo "MoMo chưa nhận được thanh toán", đơn vẫn chờ.
5. Thử xong, xoá các dòng thử ở tab Đơn (Xóa nội dung hàng) và các vé tương ứng ở tab Vé.

## 6. Chạy thật

Khi MoMo đã duyệt production:

1. Trong Thuộc tính tập lệnh, thay 3 khoá bằng **khoá production** và đặt `MOMO_ENV` = `production`.
2. Từ lúc đó, nút MoMo hiện cho mọi khách, không cần mã thử nữa.
3. Muốn tắt nút bất cứ lúc nào: ghi `MOMO` = `tắt` trong tab Cấu hình. Có hiệu lực trong khoảng 1 phút.

## Vận hành hằng ngày

- **Cột MoMo** (tab Đơn) ghi số tiền và mã giao dịch MoMo. Dùng mã này để đối soát trên MoMo Business.
- **Khách báo đã trả mà vé chưa hiện:** chọn dòng đơn đó, vào menu **Countdown 2027 → Kiểm tra MoMo cho đơn đang chọn**. Hệ thống hỏi thẳng MoMo và tự xác nhận nếu tiền đã về.
- **Email "cần xử lý" hoặc "lệch tiền"** gửi về `EMAIL_BAO` (hoặc chủ Sheet) khi:
  - khách trả cho đơn quán đã huỷ, hoặc đơn đã hết chỗ;
  - khách trả hai lần;
  - số tiền không khớp với đơn.

  Những đơn này **không** tự phát vé. Cột Ghi chú nội bộ ghi lý do.
- **Hoàn tiền** làm trên MoMo Business. Code không tự hoàn tiền.

## Cách hệ thống tin một khoản trả

- Số tiền gửi sang MoMo lấy từ tab Đơn, không lấy từ trang, nên khách không sửa được giá.
- Đơn chỉ được xác nhận khi một trong hai điều sau đúng:
  1. MoMo gọi về Web app (IPN), chữ ký HMAC-SHA256 khớp Secret Key, đúng Partner Code, đúng mã giao dịch của đơn và đúng số tiền.
  2. Hệ thống tự hỏi MoMo bằng API tra cứu giao dịch (query) và MoMo trả lời đã thanh toán, đúng số tiền.
- Gọi lặp không phát vé hay gửi email hai lần.
- Apps Script không trả được mã HTTP 204 mà MoMo chờ, nên MoMo có thể gửi lại IPN vài lần. Việc này vô hại, và trang vẫn tự hỏi MoMo khi khách quay về.

## Kiểm thử code (cho người sửa code)

```
node events/countdown2027/backend/test/test.js
node events/countdown2027/backend/test/test-momo.js
```

`test-momo.js` chạy `Code.gs` với một MoMo giả lập. MoMo giả lập tự kiểm chữ ký theo tài liệu và từ chối khi sai, giống sandbox thật. Các trường hợp được kiểm:

- chữ ký, host sandbox/production, số tiền;
- IPN giả mạo, IPN lặp, chỉ có query mà không có IPN;
- trả thiếu, đơn đã huỷ, quá hạn giữ chỗ, MoMo lỗi;
- khoá bí mật không lọt ra ngoài.
