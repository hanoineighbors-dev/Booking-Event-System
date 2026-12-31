// Chạy: node test/dat-ve.test.js  (Node 18+, không cần cài gì)
const HNB = require('../assets/js/dat-ve.js');
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? '  ✓' : '  ✗', m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' | có ' + JSON.stringify(a) + ' | cần ' + JSON.stringify(b)));
const P = 350000;
const info = left => ({
  tickets: { ve: { price: P, seats: 1, pay: 1, perk: '' }, nhom4: { price: 3 * P, seats: 4, pay: 3, perk: '' }, nhom6: { price: 5 * P, seats: 6, pay: 5, perk: 'Nachos' } },
  maxPerOrder: { ve: 8, nhom4: 3, nhom6: 2 }, seats: { left }
});
// viết gọn một gợi ý: [vé lẻ, nhóm 4, nhóm 6, tiết kiệm (nghìn), thêm người]
const see = (q, left = 80) => HNB.offers(info(left), { ve: q[0], nhom4: q[1] || 0, nhom6: q[2] || 0 }).map(o => [o.items.ve, o.items.nhom4, o.items.nhom6, o.save / 1000, o.more]);

console.log('gợi ý vé nhóm: chỉ chọn vé lẻ');
eq(see([0]), [], '0 người: không gợi ý');
eq(see([1]), [], '1 người: không gợi ý');
eq(see([2]), [], '2 người: không gợi ý');
eq(see([3]), [[0, 1, 0, 0, 1]], '3 người: Nhóm 4, giá không đổi, thêm 1 người');
eq(see([4]), [[0, 1, 0, 350, 0]], '4 người: Nhóm 4, bớt 350k');
eq(see([5]), [[1, 1, 0, 350, 0], [0, 0, 1, 0, 1]], '5 người: Nhóm 4 + 1 vé bớt 350k, hoặc Nhóm 6 cùng giá thêm 1 người và Nachos');
eq(see([6]), [[0, 0, 1, 350, 0]], '6 người: Nhóm 6, bớt 350k, có Nachos');
eq(see([7]), [[1, 0, 1, 350, 0], [0, 2, 0, 350, 1]], '7 người: Nhóm 6 + 1 vé, hoặc hai Nhóm 4 cho 8 người');
eq(see([8]), [[0, 2, 0, 700, 0], [2, 0, 1, 350, 0]], '8 người: hai Nhóm 4 bớt 700k, hoặc Nhóm 6 + 2 vé có Nachos');

console.log('gợi ý vé nhóm: chọn lẫn');
eq(see([6, 1]), [[0, 1, 1, 350, 0]], '10 người (6 lẻ + Nhóm 4): Nhóm 4 + Nhóm 6');
eq(see([8, 1]), [[0, 3, 0, 700, 0], [0, 0, 2, 350, 0]], '12 người (8 lẻ + Nhóm 4): ba Nhóm 4, hoặc hai Nhóm 6 có 2 đĩa Nachos');
eq(see([0, 3]), [], '12 người đã là ba Nhóm 4: không gợi ý cách đắt hơn');
eq(see([0, 0, 2]), [], '12 người đã là hai Nhóm 6: không gợi ý cách mất quà');
eq(see([1, 1]), [], '5 người đã là Nhóm 4 + 1 vé: thôi gợi ý');
eq(see([3, 1]), [[1, 0, 1, 0, 0], [0, 2, 0, 0, 1]], '7 người (3 lẻ + Nhóm 4): cùng giá có Nachos, hoặc thêm 1 người');

console.log('giới hạn chỗ và số vé');
eq(see([3], 3), [], 'còn 3 chỗ: không rủ thêm người thứ 4');
eq(see([5], 5), [[1, 1, 0, 350, 0]], 'còn 5 chỗ: không gợi ý Nhóm 6');
eq(see([4], 3), [], 'chọn nhiều hơn số chỗ còn: không gợi ý');
{
  const i = info(80); i.maxPerOrder.nhom6 = 0;
  eq(HNB.offers(i, { ve: 6 }).map(o => o.items), [{ ve: 2, nhom4: 1, nhom6: 0 }], 'Sheet đặt tối đa Nhóm 6 = 0: chỉ gợi ý Nhóm 4');
  const j = info(80); j.tickets.nhom4.pay = 4; j.tickets.nhom4.price = 4 * P;
  eq(HNB.offers(j, { ve: 4 }), [], 'Sheet bỏ ưu đãi Nhóm 4: không tự bịa ưu đãi');
}
{ // vét cạn: không gợi ý nào đắt hơn, mất quà, vượt chỗ, vượt số vé tối đa
  let n = 0, bad = 0;
  for (let left = 1; left <= 34; left++) for (let a = 0; a <= 8; a++) for (let b = 0; b <= 3; b++) for (let c = 0; c <= 2; c++) {
    const i = info(left), q = { ve: a, nhom4: b, nhom6: c }, cur = HNB.summary(i, q), os = HNB.offers(i, q); n++;
    if (os.length > 2) bad++;
    os.forEach(o => {
      const s = HNB.summary(i, o.items);
      if (s.total !== o.total || s.total > cur.total || s.perks < cur.perks || s.people > left || s.people < cur.people || s.people > cur.people + 1 || o.save !== cur.total - s.total ||
        (s.total === cur.total && s.perks === cur.perks && s.people === cur.people) || Object.keys(o.items).some(k => o.items[k] > i.maxPerOrder[k])) bad++;
    });
    if (os[0] && !os[0].more) { // nhận gợi ý đầu rồi thì không còn cách nào rẻ hơn nữa
      if (HNB.offers(i, os[0].items).some(o => o.save > 0)) bad++;
    }
  }
  ok(bad === 0, 'thử ' + n + ' tổ hợp: gợi ý luôn hợp lệ và là cách rẻ nhất' + (bad ? ' (sai ' + bad + ')' : ''));
}

console.log('trạng thái sự kiện (giờ Hà Nội)');
const E = { open: '2026-12-20T10:00:00+07:00', close: '2026-12-30T00:00:00+07:00', start: '2026-12-31T20:30:00+07:00', end: '2027-01-01T02:00:00+07:00' };
const at = s => new Date(s).getTime();
const st = (when, live, e = E) => HNB.eventState(e, live, at(when));
eq(st('2026-12-20T09:59:00+07:00'), 'soon', 'trước giờ mở bán');
eq(st('2026-12-20T10:00:00+07:00'), 'open', 'đúng giờ mở bán');
eq(st('2026-12-29T23:59:59+07:00'), 'open', 'phút cuối ngày 29.12');
eq(st('2026-12-30T00:00:00+07:00'), 'closed', '0:00 ngày 30.12: đóng bán trước');
eq(st('2026-12-29T17:00:00Z'), 'closed', 'cùng thời điểm đó, viết theo giờ UTC');
eq(st('2026-12-23T12:00:00+07:00', { online: true, left: 35, cap: 80 }), 'open', 'còn 35 chỗ');
eq(st('2026-12-23T12:00:00+07:00', { online: true, left: 12, cap: 80 }), 'low', 'còn 12/80 chỗ: sắp hết');
eq(st('2026-12-23T12:00:00+07:00', { online: true, left: 0, cap: 80 }), 'full', 'hết chỗ');
eq(st('2026-12-23T12:00:00+07:00', { online: false, left: 10, cap: 80 }), 'closed', 'quán đóng bán sớm trong Sheet');
eq(st('2026-12-30T12:00:00+07:00', { online: true, left: 10, cap: 60 }), 'low', 'quán dời giờ đóng trong Sheet: tin Sheet');
eq(st('2027-01-01T01:59:00+07:00'), 'closed', 'đang diễn ra');
// có bán tại điểm (door = số chỗ tại điểm còn lại)
eq(st('2026-12-23T12:00:00+07:00', { online: true, left: 35, cap: 80, door: 55 }), 'open', 'còn đặt trước: chưa nói tới vé tại điểm');
eq(st('2026-12-23T12:00:00+07:00', { online: true, left: 0, cap: 80, door: 20 }), 'door', 'hết đặt trước, còn 20 chỗ tại điểm');
eq(st('2026-12-31T12:00:00+07:00', { online: false, left: 0, cap: 80, door: 5 }), 'door', 'đã đóng đặt trước, còn 5 chỗ tại điểm');
eq(st('2026-12-31T12:00:00+07:00', { online: false, left: 0, cap: 80, door: 0 }), 'full', 'hết sạch, dù đã đóng đặt trước');
eq(st('2026-12-31T12:00:00+07:00', { online: false, left: 3, cap: 80, door: 3 }), 'door', 'đóng đặt trước mà còn thừa chỗ: bán tại điểm');
eq(st('2027-01-01T03:00:00+07:00', { online: false, left: 0, cap: 80, door: 0 }), 'past', 'qua rồi thì không báo hết vé nữa');
eq(st('2027-01-01T02:00:00+07:00', { online: true, left: 5 }), 'past', 'đã diễn ra');
const S = (when, sessions) => HNB.eventState({}, { sessions }, at(when));
eq(S('2026-12-23T12:00:00+07:00', []), 'none', 'theo buổi: chưa có lịch');
eq(S('2026-12-23T12:00:00+07:00', [{ iso: '2026-06-27', open: true }]), 'none', 'theo buổi: chỉ còn buổi đã qua');
eq(S('2026-12-23T12:00:00+07:00', [{ iso: '2027-01-10', open: false }]), 'soon', 'theo buổi: sắp mở');
eq(S('2026-12-23T18:00:00Z', [{ iso: '2026-12-23', open: true }]), 'none', '1 giờ sáng 24.12 ở Hà Nội: buổi 23.12 đã qua');
eq(S('2026-12-22T18:00:00Z', [{ iso: '2026-12-23', open: true }]), 'open', '1 giờ sáng 23.12 ở Hà Nội: buổi hôm nay còn mở');

console.log('số điện thoại, email, tiền, lỗi');
['0912345678', '0912 345 678', '+84 912 345 678', '84912345678', '+65 9123 4567', '+44 7700 900123', '(+1) 415-555-0132'.replace('(', '').replace(')', ''), '0044 7700 900123', '02438221234'].forEach(p => ok(HNB.phoneOk(p), 'nhận ' + p));
['', '123', '091234567', 'abc0912345678', '+1234567890123456', '0912345678x'].forEach(p => ok(!HNB.phoneOk(p), 'từ chối "' + p + '"'));
ok(HNB.emailOk('a@b.co') && HNB.emailOk(' a.b+c@mail.example.com ') && !HNB.emailOk('a@b') && !HNB.emailOk('a b@c.vn'), 'email');
eq([HNB.money(1750000), HNB.money(0), HNB.money(350000)], ['1.750.000đ', '0đ', '350.000đ'], 'định dạng tiền');
eq(HNB.stage('Khách báo đã chuyển') + HNB.stage('Đã xác nhận') + HNB.stage('Đã huỷ') + HNB.stage('Chờ chuyển khoản'), 'waitdonecancelpay', 'trạng thái đơn');
eq([HNB.errCode({ error: 'Không tìm thấy đơn' }), HNB.errCode({ code: 'FULL' }), HNB.errCode({ error: 'Đang đông người đặt, bạn thử lại' }), HNB.errCode(null)], ['NOT_FOUND', 'FULL', 'BUSY', 'SYS'], 'mã lỗi, kể cả backend cũ');
console.log(fails ? '\n' + fails + ' LỖI' : '\nTẤT CẢ ĐẠT'); process.exit(fails ? 1 : 0);
