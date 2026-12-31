// Chạy: node events/countdown2027/backend/test/test.js  (cần Node 18+, không cần cài gì thêm)
// Chạy Code.gs trên một Google Sheet giả lập và kiểm tra toàn bộ luồng: đặt vé, báo chuyển, xác nhận, email, cửa, huỷ, hết chỗ, đóng online.
require('./ngay');
const { makeGas } = require('./gas-mock');
const CODE = require('path').join(__dirname, '..', 'Code.gs');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  ✗', m); } else console.log('  ✓', m); };
const STANDALONE = process.argv.includes('--standalone');
console.log(STANDALONE ? '== Dự án Apps Script riêng (SHEET_ID trong Script Properties) ==' : '== Apps Script gắn thẳng vào Sheet ==');
if (STANDALONE) { const N = makeGas({ code: CODE, editor: true, standalone: true }); let err = ''; try { N.g.setup(); } catch (e) { err = e.message; } ok(/SHEET_ID/.test(err), 'chưa đặt SHEET_ID thì báo rõ cách sửa'); }
const G = makeGas({ code: CODE, editor: true, loud: true, standalone: STANDALONE, props: STANDALONE ? { SHEET_ID: 'SHEET123' } : {} });
const buyer = { name: 'Phạm Trung', phone: '0912 345 678', email: 'khach@example.com', note: '' };
console.log('setup (chạy từ trình soạn code)');
G.g.setup();
const cfg = G.sheet('Cấu hình');
const cv = k => { const v = cfg.getDataRange().getValues(); return (v.find(r => r[0] === k) || [])[1]; };
ok(cv('BIN') === '970432' && cv('SO_TK') === '112469834' && cv('PIN') === '' && cv('DONG_ONLINE') === '2026-12-30T00:00:00+07:00', 'cấu hình giữ dạng chữ (BIN, PIN, giờ đóng)');
ok(G.ss.tz === 'Asia/Ho_Chi_Minh', 'múi giờ sheet là Việt Nam');
ok(G.triggers.length === 1, 'tạo 1 trigger onEdit');
G.g.setup(); ok(G.triggers.length === 1, 'chạy setup lần 2 không tạo trùng trigger');
ok(G.sheet('Đơn').getRange(1, 1, 1, 15).getValues()[0][10] === 'Trạng thái', 'tab Đơn có tiêu đề');
ok(G.sheet('Đơn').validation.strict === true && G.sheet('Đơn').validation.list.includes('Đã xác nhận'), 'cột Trạng thái chỉ nhận giá trị trong danh sách');
cfg.set(2 + 0, 2, 'x'); cfg.set(2, 2, '350000');
// thêm khoá mới khi sheet cũ thiếu: xoá EMAIL_BAO rồi setup lại
const rows = cfg.d; const ix = rows.findIndex(r => r[0] === 'EMAIL_BAO'); rows.splice(ix, 1); G.g.setup();
ok(cv('EMAIL_BAO') === '', 'setup lại bổ sung khoá EMAIL_BAO còn thiếu');

ok(G.call({ action: 'staff', op: 'login', pin: '2027' }).code === 'PIN' && G.call({ action: 'staff', op: 'login', pin: '' }).code === 'PIN', 'chưa đặt PIN thì check-in khoá');
const setCfg = (k, v) => { cfg.d.find(r => r[0] === k)[1] = v; G.cache.clear(); };
setCfg('PIN', '2027'); setCfg('PIN_QUAN_LY', '9999');
console.log('thông tin vé');
let i = G.get({ action: 'stats' });
ok(i.ok && i.tickets.ve.price === 350000 && i.tickets.nhom4.price === 1050000 && i.tickets.nhom6.price === 1750000, 'giá: 350k / 1.050k / 1.750k');
ok(i.tickets.nhom4.door === 1350000 && i.tickets.nhom6.perk === 'Nachos Xá Xíu Hầm', 'giá cửa nhóm 4 1.350k, nhóm 6 có Nachos');
ok(i.seats.left === 80 && i.seats.doorLeft === 100 && i.online === true, 'còn 80 chỗ online, đang mở');
ok(i.bank.account === '112469834' && i.maxPerOrder.nhom6 === 2, 'ngân hàng + tối đa mỗi đơn');

console.log('tạo đơn');
ok(!G.call({ action: 'create', buyer: { name: 'A' }, items: { ve: 1 } }).ok, 'thiếu thông tin thì báo lỗi');
ok(!G.call({ action: 'create', buyer, items: {} }).ok, 'không chọn vé thì báo lỗi');
let c1 = G.call({ action: 'create', buyer, items: { ve: 1, nhom6: 1 } });
ok(c1.ok && c1.amount === 2100000 && /^CD-[A-Z2-9]{6}$/.test(c1.orderId) && c1.transferNote === c1.orderId.replace('-', ''), 'đơn 1 vé + nhóm 6 = 2.100.000đ');
const o1 = G.sheet('Đơn').getRange(2, 1, 1, 15).getValues()[0];
ok(o1[3] === '0912345678' && o1[10] === 'Chờ chuyển khoản', 'SĐT giữ số 0 đầu, trạng thái chờ');
let evil = G.call({ action: 'create', buyer: { name: '=IMPORTXML("http://x","//a")', phone: '0900000000', email: '=a@b.co', note: '+cmd' }, items: { ve: 1 } });
const o2 = G.sheet('Đơn').getRange(3, 1, 1, 15).getValues()[0];
ok(evil.ok && o2[2].startsWith('=IMPORTXML') && o2[4] === '=a@b.co' && o2[5] === '+cmd', 'tên bắt đầu bằng = được lưu là chữ, không thành công thức');
i = G.get({ action: 'stats' }); ok(i.seats.left === 80 - 7 - 1, 'chỗ giữ trừ đúng (còn 72)');

console.log('khách báo đã chuyển');
let pz = G.call({ action: 'paid', orderId: evil.orderId }); ok(G.mails.length === 1 && G.mails[0].to === 'chu-sheet@example.com', 'EMAIL_BAO trống thì báo cho chủ Sheet');
G.mails.length = 0; G.sheet('Đơn').set(3, 11, 'Chờ chuyển khoản');
setCfg('EMAIL_BAO', 'không'); G.call({ action: 'paid', orderId: evil.orderId }); ok(G.mails.length === 0, 'EMAIL_BAO = không thì tắt'); G.sheet('Đơn').set(3, 11, 'Chờ chuyển khoản');
setCfg('EMAIL_BAO', 'quan@example.com');
let p1 = G.call({ action: 'paid', orderId: c1.orderId });
ok(p1.ok && p1.status === 'Khách báo đã chuyển', 'trạng thái → Khách báo đã chuyển');
ok(G.mails.length === 1 && G.mails[0].to === 'quan@example.com' && /CD[A-Z2-9]{6}/.test(G.mails[0].body), 'email báo quán có nội dung chuyển khoản cần tìm');
ok(G.call({ action: 'paid', orderId: c1.orderId }).ok && G.mails.length === 1, 'bấm lại không gửi báo trùng');
let s1 = G.get({ action: 'status', orderId: c1.orderId }); ok(s1.status === 'Khách báo đã chuyển' && !s1.tickets, 'chưa xác nhận thì chưa có vé');

console.log('quán xác nhận (đổi cột Trạng thái)');
G.edit('Đơn', 2, 11, 'Đã xác nhận');
const tv = G.sheet('Vé').getDataRange().getValues().slice(1);
ok(tv.length === 7, 'phát 7 vé (1 lẻ + 6 nhóm)');
ok(tv.filter(r => r[9] === 'Nachos Xá Xíu Hầm').length === 1 && tv[1][3] === 'Nhóm 6 · khách 1/6' && tv[1][9] === 'Nachos Xá Xíu Hầm', 'Nachos ghi ở vé khách 1/6');
const m = G.mails[1]; ok(m && m.to === 'khach@example.com' && (m.htmlBody.match(/ve\.html\?t=/g) || []).length === 7, 'email vé gửi khách với 7 link');
G.edit('Đơn', 2, 11, 'Đã xác nhận'); ok(G.sheet('Vé').getLastRow() === 8 && G.mails.length === 2, 'xác nhận lại không phát trùng vé, không gửi trùng email');
s1 = G.get({ action: 'status', orderId: c1.orderId }); ok(s1.status === 'Đã xác nhận' && s1.tickets.length === 7 && s1.tickets[0].token.length === 32, 'trang khách thấy 7 vé');
const tok = s1.tickets[1].token;
G.edit('Đơn', 2, 16, 'x'); ok(G.mails.length === 3 && G.mails[2].to === 'khach@example.com' && /^Đã gửi lại/.test(G.sheet('Đơn').get(2, 16)), 'gõ x vào cột Gửi lại email thì gửi lại vé');
G.edit('Đơn', 3, 16, 'x'); ok(G.mails.length === 3 && /^Chưa gửi/.test(G.sheet('Đơn').get(3, 16)), 'đơn chưa xác nhận thì không gửi lại');
ok(G.sheet('Đơn').get(1, 16) === 'Gửi lại email (gõ x)', 'tab Đơn có cột Gửi lại email');
let t1 = G.get({ action: 'ticket', t: tok }); ok(t1.ok && t1.ticket.perk === 'Nachos Xá Xíu Hầm' && t1.event.when.includes('20:30'), 'trang vé đọc được vé + Nachos');
ok(!G.get({ action: 'ticket', t: 'short' }).ok, 'token sai thì không thấy vé');

console.log('cửa');
ok(G.call({ action: 'staff', op: 'login', pin: '1111' }).code === 'PIN', 'sai PIN bị chặn');
ok(G.call({ action: 'staff', op: 'login', pin: '9999' }).admin === true, 'PIN quản lý');
let sc = G.call({ action: 'staff', op: 'scan', pin: '2027', staff: 'Lan', code: 'CD27:' + tok });
ok(sc.result === 'ok' && sc.ticket.perk === 'Nachos Xá Xíu Hầm' && /^\d\d:\d\d \d\d\/\d\d$/.test(sc.ticket.checkinAt), 'quét vé hợp lệ, nhắc Nachos');
ok(G.call({ action: 'staff', op: 'scan', pin: '2027', code: 'CD27:' + tok }).result === 'used', 'quét lại báo đã vào');
ok(G.sheet('Vé').getRange(3, 7).getValue() === tok, 'quét không làm mất token');
let se = G.call({ action: 'staff', op: 'search', pin: '2027', q: 'pham trung' }); ok(se.items.length === 7 && se.items[0].phone === '0912345678', 'tìm không dấu theo tên');
ok(G.call({ action: 'staff', op: 'search', pin: '2027', q: '345678' }).items.length === 7, 'tìm theo SĐT');
let ck = G.call({ action: 'staff', op: 'checkin', pin: '2027', id: s1.tickets[0].id }); ok(ck.result === 'ok', 'cho vào bằng mã vé');
let dr = G.call({ action: 'staff', op: 'door', pin: '2027', staff: 'Lan', items: { nhom4: 1 } }); ok(dr.ok && dr.total === 1350000, 'bán cửa nhóm 4 = 1.350.000đ');
let st = G.call({ action: 'staff', op: 'stats', pin: '2027' });
ok(st.detail.sold === 11 && st.detail.inside === 6 && st.detail.door === 4 && st.detail.perks === 1 && st.detail.revenue === 2100000 + 1350000, 'số liệu: bán 11, đã vào 6, cửa 4, 1 đĩa Nachos, doanh thu đúng');
ok(st.seats.taken === 8 && st.seats.doorTaken === 4, 'chỗ: online 8, cửa 4');

console.log('huỷ đơn');
G.edit('Đơn', 2, 11, 'Đã huỷ');
ok(G.call({ action: 'staff', op: 'scan', pin: '2027', code: s1.tickets[3].token }).result === 'cancelled', 'đơn huỷ thì vé chưa dùng báo huỷ');
ok(G.call({ action: 'staff', op: 'scan', pin: '2027', code: tok }).result === 'used', 'vé đã vào vẫn giữ Đã dùng');
G.edit('Đơn', 2, 11, 'Đã xác nhận');
ok(G.call({ action: 'staff', op: 'scan', pin: '2027', code: s1.tickets[3].token }).result === 'ok', 'xác nhận lại thì vé hợp lệ lại');

console.log('hết giờ giữ chỗ');
G.sheet('Đơn').set(3, 12, new Date(Date.now() - 60000));
ok(G.get({ action: 'status', orderId: evil.orderId }).status === 'Đã huỷ', 'quá giờ giữ → Đã huỷ');
ok(G.call({ action: 'paid', orderId: evil.orderId }).code === 'EXPIRED', 'báo chuyển sau hạn → EXPIRED');

console.log('hết chỗ');
let n = 0, last; while (true) { last = G.call({ action: 'create', buyer, items: { nhom6: 2 } }); if (!last.ok) break; n++; }
i = G.get({ action: 'stats' });
ok(last.code === 'FULL' && i.seats.left < 12 && i.seats.left >= 0, 'đầy thì báo FULL (đặt thêm ' + n + ' đơn, còn ' + i.seats.left + ')');
ok(G.call({ action: 'create', buyer, items: { ve: i.seats.left } }).ok, 'đặt vừa đủ chỗ còn lại vẫn được');
i = G.get({ action: 'stats' }); ok(i.seats.left === 0 && i.tickets.ve.left === 0 && i.seats.doorLeft === 20 - 4, 'online hết, cửa còn 16');


console.log('đóng đặt trước');
G.edit('Cấu hình', cfg.d.findIndex(r => r[0] === 'DONG_ONLINE') + 1, 2, '2026-01-01T00:00:00+07:00');
ok(G.get({ action: 'stats' }).online === false && G.call({ action: 'create', buyer, items: { ve: 1 } }).code === 'CLOSED', 'sửa giờ đóng trong sheet có hiệu lực ngay, đặt online bị đóng');
ok(G.call({ action: 'staff', op: 'door', pin: '2027', items: { ve: 2 } }).ok, 'cửa vẫn bán được');

console.log('trang bán vé tại cửa (ban-ve.html)');
{
  const H = makeGas({ code: CODE, editor: true, loud: true, standalone: STANDALONE, props: STANDALONE ? { SHEET_ID: 'SHEET123' } : {} }); H.g.setup();
  const set = (k, v) => { H.sheet('Cấu hình').d.find(r => r[0] === k)[1] = v; H.cache.clear(); }; set('PIN', '2027'); set('SO_CHO', '0');
  const st = (op, x) => H.call({ action: 'staff', op, pin: '2027', staff: 'An', ...x }), D = H.sheet('Đơn'), V = H.sheet('Vé'), don = () => D.getLastRow() - 1, ve = () => V.getLastRow() - 1;
  const s0 = st('stats'); ok(s0.doorQr === true && s0.bank.bin === '970432' && s0.maxPerOrder.ve === 8 && s0.tickets.ve.door === 450000 && s0.seats.doorLeft === 20, 'trang biết backend xuất được QR, có tài khoản nhận tiền, còn 20 chỗ');
  ok(H.call({ action: 'staff', op: 'door', pin: '1', id: 'CD-AAAAAA', items: { ve: 1 }, qr: 1 }).code === 'PIN' && H.call({ action: 'staff', op: 'doorList', pin: '1' }).code === 'PIN' && H.call({ action: 'staff', op: 'doorIn', pin: '1' }).code === 'PIN' && don() === 0, 'sai PIN: không bán, không xem được đơn');
  const x = { id: 'CD-ABC234', items: { ve: 2 }, pay: 'ck', qr: 1, name: '=cong thuc', phone: '0912 345 678' }, a = st('door', x);
  ok(a.ok && a.orderId === 'CD-ABC234' && a.total === 900000 && a.order.tickets.length === 2 && a.order.tickets.every(k => k.status === 'Hợp lệ' && /^[a-f0-9]{32}$/.test(k.token)) && a.seats.doorLeft === 18, 'bán 2 vé: giữ mã đơn của trang, có mã QR từng vé, vé chưa vào cửa');
  const r = D.d[1]; ok(r[2] === '=cong thuc' && r[3] === '0912345678' && r[5] === 'Bán tại cửa bởi An' && r[10] === 'Bán tại cửa' && r[14] === 'Chuyển khoản · nội dung CDABC234', 'Sheet ghi người bán, cách trả tiền, nội dung chuyển khoản');
  const b = st('door', x); ok(b.ok && b.orderId === a.orderId && don() === 1 && ve() === 2 && b.order.tickets[0].token === a.order.tickets[0].token, 'mạng rớt bấm lại: đúng đơn cũ, không bán hai lần');
  const c = st('door', { ...x, items: { ve: 1 } }); ok(c.ok && c.orderId !== a.orderId && don() === 2, 'cùng mã nhưng khác số vé: đơn mới');
  const cash = st('door', { id: 'CD-CASH22', items: { ve: 3 }, pay: 'tm', qr: 1 }); ok(cash.ok && D.d[3][14] === 'Tiền mặt' && D.d[3][2] === 'Khách tại cửa' && cash.order.pay === 'tm', 'tiền mặt, không cần tên');
  const t0 = a.order.tickets[0].token, t1 = a.order.tickets[1].token;
  ok(H.get({ action: 'ticket', t: t0 }).all === undefined && H.get({ action: 'ticket', t: t0, ca: '1' }).all.length === 2, 'một link mở được mọi vé của đơn bán tại cửa');
  ok(st('scan', { code: 'https://hanoineighbors.com/events/countdown2027/ve.html?t=' + t0 }).result === 'ok' && st('scan', { code: 'CD27:' + t0 }).result === 'used', 'quét mã link vé cũng nhận, không vào được hai lần');
  const vao = st('doorIn', { orderId: a.orderId }); ok(vao.ok && vao.entered === 1 && vao.order.tickets.every(k => k.status === 'Đã dùng' && k.checkinAt) && st('scan', { code: 'CD27:' + t1 }).result === 'used', 'cho cả đơn vào: chỉ tính vé chưa vào');
  ok(V.d[1][6] === t0 && V.d[2][8] === 'An', 'cho vào không làm mất token, ghi tên người cho vào');
  ok(!st('doorIn', { orderId: 'CD-KHONG2' }).ok, 'không có đơn thì báo lỗi');
  const l = st('doorList').orders; ok(l.length === 3 && l[0].orderId === 'CD-CASH22' && l[2].pay === 'ck' && l[2].by === 'An' && l[2].tickets.length === 2, 'danh sách đã bán, mới nhất ở trên');
  H.edit('Đơn', 4, 11, 'Đã huỷ'); const l2 = st('doorList').orders; ok(l2.length === 2 && st('scan', { code: 'CD27:' + cash.order.tickets[0].token }).result === 'cancelled' && st('stats').seats.doorLeft === 17, 'huỷ trong Sheet: vé hết dùng được, trả lại chỗ');
  while (st('stats').seats.doorLeft > 1) st('door', { items: { ve: 1 }, pay: 'tm', qr: 1 });
  const full = st('door', { id: 'CD-HETCHO', items: { ve: 2 }, pay: 'ck', qr: 1 }); ok(full.code === 'FULL' && full.seats.doorLeft === 1, 'còn 1 chỗ mà bán 2 thì chặn');
  ok(st('door', { ...x }).orderId === a.orderId, 'hết chỗ vẫn mở lại được đơn đã bán');
  const cu = st('door', { items: { ve: 1 } }); ok(cu.ok && cu.order.tickets[0].status === 'Đã dùng' && st('stats').seats.doorLeft === 0, 'trang cũ không gửi qr: vẫn tính là đã vào');
  { // đơn đặt trước: mỗi vé một link, không lộ vé của người khác trong đơn
    set('SO_CHO', '80'); const o = H.call({ action: 'create', buyer, items: { ve: 2 } }); H.edit('Đơn', D.d.findIndex(r => r[0] === o.orderId) + 1, 11, 'Đã xác nhận');
    const k = H.get({ action: 'status', orderId: o.orderId }).tickets[0]; ok(H.get({ action: 'ticket', t: k.token, ca: '1' }).all.length === 1 && !st('doorIn', { orderId: o.orderId }).ok, 'đơn đặt trước không mở gộp, không cho vào gộp');
  }
  const e = H.logs.filter(l => l.startsWith('ERR')); ok(!e.length, 'không có lỗi trong log ' + e.join(' | '));
}

const errs = G.logs.filter(l => l.startsWith('ERR')); ok(!errs.length, 'không có lỗi trong log ' + errs.join(' | '));
console.log(fails ? fails + ' KIỂM TRA LỖI' : 'TẤT CẢ ĐẠT');
