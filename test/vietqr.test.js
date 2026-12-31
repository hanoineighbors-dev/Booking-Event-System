// Chạy: node test/vietqr.test.js. Kiểm tra chuỗi VietQR tạo trên trang bán vé tại cửa.
require('../events/countdown2027/js/vietqr.js');
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log(c ? '  ✓' : '  ✗', m, !c && x !== undefined ? JSON.stringify(x) : ''); };
// chuỗi mẫu của thư viện vietnam-qr-pay (ACB, 1.000đ, "Chuyen tien")
const mau = HNB.vietQr({ bin: '970416', account: '257678859' }, 1000, 'Chuyen tien');
ok(mau === '00020101021238530010A0000007270123000697041601092576788590208QRIBFTTA5303704540410005802VN62150811Chuyen tien6304BBB8', 'khớp chuỗi mẫu đã công bố, đúng cả CRC', mau);
const doc = s => { const o = {}; for (let i = 0; i < s.length;) { const n = +s.slice(i + 2, i + 4); o[s.slice(i, i + 2)] = s.slice(i + 4, i + 4 + n); i += 4 + n; } return o; };
const q = doc(HNB.vietQr({ bin: '970432', account: '112469834' }, 900000, 'CD-ABC234')), tk = doc(doc(q['38'])['01']);
ok(tk['00'] === '970432' && tk['01'] === '112469834' && q['54'] === '900000' && q['53'] === '704' && doc(q['62'])['08'] === 'CDABC234', 'đúng ngân hàng, số tài khoản, số tiền, nội dung', q);
ok(HNB.vietQr({ bin: '1', account: '2' }, 1, 'Đặt vé').indexOf('Đ') < 0, 'bỏ ký tự có dấu khỏi nội dung');
console.log(fails ? fails + ' LỖI' : 'TẤT CẢ ĐẠT'); process.exitCode = fails ? 1 : 0;
