/* Cấu hình trang Countdown 2027.
   - Sau khi deploy Apps Script (xem backend/HUONG-DAN.md), dán URL Web App vào API_URL.
   - Để trống API_URL (hoặc thêm ?demo=1 vào địa chỉ trang) thì trang chạy chế độ thử:
     dữ liệu giả lưu trong trình duyệt, đi được hết luồng đặt vé → chuyển khoản → nhận vé → check-in.
   - Giá vé, số chỗ, tài khoản ngân hàng THẬT nằm ở sheet "Cấu hình" của Google Sheet.
     Phần TICKETS dưới đây chỉ dùng cho chế độ thử và để trang hiện trước khi tải xong dữ liệu. */
window.EV_SLUG = 'countdown2027'; // mã sự kiện, trùng với _data/events.yml
window.CD_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbwOO3REABtnwvFQ9DyFWAFgpHYtCOpOJmqB4dqDwDVI8DVFmqGQdiaPUjn4F9-UnXJP0Q/exec',
  EVENT: {
    slug: window.EV_SLUG,
    // true = báo hết vé đặt trước dù Sheet có trả lại chỗ (đơn bị huỷ). Mở bán lại: đổi thành false, và bỏ het_ve ở _data/events.yml
    hetVe: true,
    name: 'Countdown Party 2027 · A Hug Through The Year',
    start: '2026-12-31T20:30:00+07:00',
    midnight: '2027-01-01T00:00:00+07:00',
    end: '2027-01-01T02:00:00+07:00',
    whenText: 'Thứ Năm 31.12.2026 · Mở cửa 20:30',
    where: 'Sincerely, Hanoi Neighbors',
    address: 'Tầng 6, 131 Hoàng Cầu, Hà Nội',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Hanoi+Neighbors+131+Ho%C3%A0ng+C%E1%BA%A7u+H%C3%A0+N%E1%BB%99i',
    inbox: 'https://m.me/Hanoi.Neighbors', // Messenger để khách nhắn khi cần
    ics: 'lich.ics', // file "Lưu vào lịch", giờ phải khớp start và end (giờ quốc tế, trừ 7 tiếng)
    // bao lâu Nhà xác nhận chuyển khoản. Hiện ở màn hình thanh toán, phải khớp với câu trả lời trong phần Hỏi nhanh.
    confirm: { vi: 'trong ngày, thường chỉ vài tiếng', en: 'transfers on the same day, usually within a few hours' }
  },
  // Chế độ thử dùng các số này. Bản thật đọc từ sheet "Cấu hình".
  // Mỗi gói có `seats` người; `pay` = số vé phải trả (còn lại nhà mời). Giá gói = pay × giá vé.
  DEMO: {
    PRICE: 350000, DOOR: 450000,
    CAP_SEATS: 80,  // số chỗ đặt trước online, các gói dùng chung
    DOOR_SEATS: 20, // số chỗ giữ cho khách mua tại cửa
    TICKETS: {
      ve:    { name: 'Vé lẻ', seats: 1, pay: 1, tag: 'Rủ thêm bạn, nhà mời vé',
               desc: 'Một chỗ trong đêm đếm ngược, đã gồm 1 đồ uống. Cold Cut nhà mời từ 21:00 tới 23:00.' },
      nhom4: { name: 'Nhóm 4', seats: 4, pay: 3, tag: 'Đi 4 · nhà mời 1 vé',
               desc: '4 người, chỉ trả 3 vé, mỗi người 1 đồ uống. Rủ đủ hội bạn thân, vé thứ tư nhà mời.' },
      nhom6: { name: 'Nhóm 6', seats: 6, pay: 5, tag: 'Nhà mời 1 vé + Nachos', perk: 'Nachos Xá Xíu Hầm',
               desc: '6 người, chỉ trả 5 vé, mỗi người 1 đồ uống, thêm một đĩa Nachos Xá Xíu Hầm nhà mời cho cả bàn.' }
    },
    MAX_PER_ORDER: { ve: 8, nhom4: 3, nhom6: 2 },
    HOLD_HOURS: 12,
    CLOSE_ONLINE: '2026-12-30T00:00:00+07:00', // đặt trước tới hết 29.12
    BANK: { name: 'VPBank', bin: '970432', account: '112469834', holder: '' },
    PIN: '2027', ADMIN_PIN: '9999'
  }
};
