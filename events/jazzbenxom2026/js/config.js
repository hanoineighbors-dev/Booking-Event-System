/* Cấu hình trang Jazz Bên Xóm.
   - Dán URL Web App của Apps Script (kết thúc bằng /exec, xem backend/HUONG-DAN.md) vào API_URL.
   - API_URL trống: trang vẫn hiện nhưng khoá phần đặt vé, mời khách nhắn tin.
   - Thêm ?demo=1 vào địa chỉ trang: chạy thử bằng dữ liệu giả trong trình duyệt.
   - Giá vé, giá vang, số chỗ, tài khoản ngân hàng THẬT nằm ở sheet "Cấu hình". */
window.JZ_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbwK9DZAUCwFwpydFp0tuAkzYDtNlvZ1Qc0J1-85_HKKiDlKVZ0wJrlzkpvzM7WXd8PyfQ/exec',
  DEMO: false, // true = luôn chạy thử (dùng cho bản xem trước)
  EVENT: {
    slug: 'jazzbenxom2026', // trùng với _data/events.yml
    title: 'Jazz Bên Xóm',
    start: '2026-12-24T20:30:00+07:00',
    end: '2026-12-24T22:00:00+07:00',
    ics: 'lich.ics', // file "Lưu vào lịch", giờ phải khớp start và end (giờ quốc tế, trừ 7 tiếng)
    // bao lâu Nhà xác nhận chuyển khoản, ví dụ { vi: 'trong ngày', en: 'transfers on the same day' }. Trống thì trang không hứa giờ nào.
    confirm: null,
    whenText: 'Thứ Năm 24.12.2026 · 20:30 tới 22:00',
    where: 'Sincerely, Hanoi Neighbors',
    address: 'Tầng 6, 131 Hoàng Cầu, Hà Nội',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Hanoi+Neighbors+131+Ho%C3%A0ng+C%E1%BA%A7u+H%C3%A0+N%E1%BB%99i',
    inbox: 'https://m.me/Hanoi.Neighbors'
  },
  PRICE: 100000, WINE_PRICE: 150000, MAX_WINE: 10, SEATS: 60, MAX: 8, HOLD_HOURS: 3 // hiện trước khi tải xong dữ liệu, và dùng cho chế độ thử
};
