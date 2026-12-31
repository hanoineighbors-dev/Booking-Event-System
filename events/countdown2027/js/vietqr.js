/* Tạo nội dung mã VietQR (chuyển khoản nhanh NAPAS 247 tới số tài khoản) ngay trên máy, không cần gọi dịch vụ ngoài.
   Chuẩn EMVCo + NAPAS: mỗi trường là mã 2 số, độ dài 2 số, giá trị; cuối cùng là CRC-16/CCITT-FALSE.
   HNB.vietQr({ bin: '970432', account: '...' }, 900000, 'CDABC234') -> chuỗi để vẽ thành QR. Test: node test/vietqr.test.js */
(function (g) {
  "use strict";
  var HNB = g.HNB = g.HNB || {};
  function f(id, v) { v = String(v); return id + ("0" + v.length).slice(-2) + v; }
  function crc(s) {
    for (var c = 0xFFFF, i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (var k = 0; k < 8; k++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xFFFF; }
    return ("000" + c.toString(16).toUpperCase()).slice(-4);
  }
  HNB.vietQr = function (bank, amount, note) {
    note = String(note || "").replace(/[^A-Za-z0-9 ]/g, "").slice(0, 25);
    var s = f("00", "01") + f("01", "12") +
      f("38", f("00", "A000000727") + f("01", f("00", bank.bin) + f("01", bank.account)) + f("02", "QRIBFTTA")) +
      f("53", "704") + f("54", Math.round(amount)) + f("58", "VN") + (note ? f("62", f("08", note)) : "") + "6304";
    return s + crc(s);
  };
})(typeof window !== "undefined" ? window : globalThis);
