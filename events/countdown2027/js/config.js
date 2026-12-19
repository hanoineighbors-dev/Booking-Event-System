/* Cấu hình trang Countdown 2027.
   - Sau khi deploy Apps Script (xem backend/HUONG-DAN.md), dán URL Web App vào API_URL.
   - Để trống API_URL (hoặc thêm ?demo=1 vào địa chỉ trang) thì trang chạy chế độ thử:
     dữ liệu giả lưu trong trình duyệt, đi được hết luồng đặt vé → chuyển khoản → nhận vé → check-in.
   - Giá vé, số chỗ, tài khoản ngân hàng THẬT nằm ở sheet "Cấu hình" của Google Sheet.
     Phần TICKETS dưới đây chỉ dùng cho chế độ thử và để trang hiện trước khi tải xong dữ liệu. */
window.CD_CONFIG = {
  API_URL: '',
  EVENT: {
    name: 'Countdown 2027',
    start: '2026-12-31T21:00:00+07:00',
    midnight: '2027-01-01T00:00:00+07:00',
    end: '2027-01-01T02:00:00+07:00',
    whenText: 'Thứ Năm 31.12.2026 · Mở cửa 21:00',
    where: 'Sincerely, Hanoi Neighbors',
    address: 'Tầng 6, 131 Hoàng Cầu, Hà Nội',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Hanoi+Neighbors+131+Ho%C3%A0ng+C%E1%BA%A7u+H%C3%A0+N%E1%BB%99i',
    fanpage: '' // link fanpage/Messenger để khách nhắn khi cần, để trống thì ẩn
  },
  // Chế độ thử dùng các số này. Bản thật đọc từ sheet "Cấu hình".
  DEMO: {
    TICKETS: {
      ve:  { name: 'Vé hàng xóm', price: 300000, door: 350000, cap: 120, seats: 1,
             desc: 'Một chỗ trong đêm đếm ngược, kèm một ly chào năm mới nhà mời.' },
      ban: { name: 'Bàn nhà mình', price: 2000000, door: 2000000, cap: 8, seats: 6,
             desc: 'Một bàn giữ riêng cho 6 người, 6 vé vào cửa và một chai vang nhà mời lúc giao thừa.' }
    },
    MAX_PER_ORDER: { ve: 8, ban: 2 },
    HOLD_HOURS: 12,
    CLOSE_ONLINE: '2026-12-31T18:00:00+07:00',
    BANK: { name: 'VPBank', bin: '970432', account: '112469834', holder: '' },
    PIN: '2027', ADMIN_PIN: '9999'
  }
};
