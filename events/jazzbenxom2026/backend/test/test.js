// Chạy: node events/jazzbenxom2026/backend/test/test.js  (cần Node 18+, không cần cài gì thêm)
// Chạy Code.gs trên một Google Sheet giả lập và kiểm tra cả luồng: cài đặt, đặt vé, xác nhận, email, cửa, huỷ, hết chỗ, đóng.
const { makeGas } = require('./gas-mock');
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? '  ✓' : '  ✗', m); };
const G = makeGas({ code: require('path').join(__dirname, '..', 'Code.gs'), editor: true, loud: true, standalone: true });
const buyer = { name: 'Khách Thử', phone: '0900 000 001', email: 'khach@example.com', note: '' };

console.log('cài đặt');
G.g.setup();
const cfg = G.sheet('Cấu hình'), cv = k => (cfg.getDataRange().getValues().find(r => r[0] === k) || [])[1];
const setCfg = (k, v) => G.edit('Cấu hình', cfg.d.findIndex(r => r[0] === k) + 1, 2, v);
ok(G.props.SHEET_ID === 'SHEET123', 'tự tạo Google Sheet và nhớ mã');
ok(/^\d{6}$/.test(cv('PIN')), 'tự đặt PIN 6 số');
ok(G.mails.length === 1 && G.mails[0].to === 'chu-sheet@example.com' && G.mails[0].body.includes(cv('PIN')), 'gửi link Sheet và PIN cho chủ tài khoản');
const pin0 = cv('PIN'); G.g.setup();
ok(G.triggers.length === 1 && G.mails.length === 1 && cv('PIN') === pin0, 'chạy lại không trùng trigger, không đổi PIN');
G.mails.length = 0; setCfg('DONG_ONLINE', '2099-01-01T00:00:00+07:00'); setCfg('EMAIL_BAO', 'quan@example.com');

console.log('đặt vé');
let i = G.get({ action: 'stats' });
ok(i.ok && i.price === 100000 && i.seats.cap === 60 && i.seats.left === 60 && i.online, 'giá 100k, 60 chỗ, đang mở');
setCfg('CHO_INBOX', '10'); i = G.get({ action: 'stats' });
ok(i.seats.left === 50 && i.seats.taken === 10, 'trừ 10 chỗ đã chốt qua inbox');
ok(!G.call({ action: 'create', buyer: { name: 'A' }, qty: 1 }).ok && !G.call({ action: 'create', buyer, qty: 0 }).ok && !G.call({ action: 'create', buyer, qty: -3 }).ok, 'thiếu thông tin hoặc số vé sai thì báo lỗi');
const c1 = G.call({ action: 'create', buyer, qty: 3 }), D = G.sheet('Đơn');
ok(c1.ok && c1.amount === 300000 && /^JZ-[A-Z2-9]{6}$/.test(c1.orderId) && c1.transferNote === c1.orderId.replace('-', ''), '3 vé = 300.000đ');
ok(D.get(2, 4) === '0900000001' && D.get(2, 9) === 'Chờ chuyển khoản', 'SĐT giữ số 0 đầu, trạng thái chờ');
const c2 = G.call({ action: 'create', buyer: { ...buyer, name: '<b>X</b> Test' }, qty: 1 });
ok(G.get({ action: 'stats' }).seats.left === 46, 'giữ chỗ đúng (còn 46)');
ok(G.call({ action: 'paid', orderId: c1.orderId }).status === 'Khách báo đã chuyển' && G.mails.length === 1 && G.mails[0].to === 'quan@example.com', 'khách báo chuyển, quán nhận email');
ok(G.call({ action: 'paid', orderId: c1.orderId }).ok && G.mails.length === 1, 'bấm lại không báo trùng');
ok(!G.get({ action: 'status', orderId: c1.orderId }).tickets, 'chưa xác nhận thì chưa có vé');

ok(!G.mails[0].body.includes('vang'), 'đơn không đặt vang thì email không nhắc');

console.log('xác nhận và phát vé');
G.edit('Đơn', 2, 9, 'Đã xác nhận');
let s1 = G.get({ action: 'status', orderId: c1.orderId });
ok(s1.status === 'Đã xác nhận' && s1.tickets.length === 3 && s1.tickets[0].token.length === 32, 'phát 3 vé');
ok(G.mails.length === 2 && G.mails[1].to === 'khach@example.com' && G.mails[1].htmlBody.match(/jazzbenxom2026\/ve\.html\?t=/g).length === 3, 'email có 3 link vé');
G.edit('Đơn', 2, 9, 'Đã xác nhận'); ok(G.sheet('Vé').getLastRow() === 4 && G.mails.length === 2, 'xác nhận lại không phát trùng');
G.edit('Đơn', 3, 9, 'Đã xác nhận'); ok(!G.mails[2].htmlBody.includes('<b>X</b>'), 'tên khách trong email được mã hoá');
G.edit('Đơn', 2, 14, 'x'); ok(G.mails.length === 4 && /^Đã gửi lại/.test(D.get(2, 14)), 'gõ x thì gửi lại email');
const tok = s1.tickets[1].token;
ok(G.get({ action: 'ticket', t: tok }).ok && !G.get({ action: 'ticket', t: 'short' }).ok, 'trang vé đọc đúng token');

console.log('cửa');
const st = (op, x) => G.call({ action: 'staff', op, pin: pin0, staff: 'Ca thử', ...x });
ok(G.call({ action: 'staff', op: 'login', pin: '1' }).code === 'PIN' && st('login').ok, 'PIN sai bị chặn, đúng thì vào');
ok(st('scan', { code: 'JZ24:' + tok }).result === 'ok' && st('scan', { code: 'JZ24:' + tok }).result === 'used', 'quét lần 1 vào, lần 2 báo đã vào');
ok(st('scan', { code: 'CD27:' + tok.slice(1) }).result === 'notfound', 'mã lạ báo không có');
ok(st('search', { q: 'khach thu' }).items.length === 3 && st('search', { q: '000001' }).items.length === 4, 'tìm không dấu, tìm theo SĐT');
ok(st('door', { qty: 2 }).total === 200000, 'bán cửa 2 vé');
let z = st('stats'); ok(z.detail.valid === 6 && z.detail.inside === 3 && z.detail.revenue === 600000 && z.seats.left === 60 - 10 - 4 - 2, 'số liệu đúng');
G.edit('Đơn', 2, 9, 'Đã huỷ'); ok(st('scan', { code: s1.tickets[2].token }).result === 'cancelled' && st('scan', { code: tok }).result === 'used', 'huỷ đơn thì vé chưa dùng bị huỷ');
G.edit('Đơn', 2, 9, 'Đã xác nhận'); ok(st('scan', { code: s1.tickets[2].token }).result === 'ok', 'xác nhận lại thì vé dùng được');

console.log('đặt trước vang');
const w0 = st('stats').detail, cw = G.call({ action: 'create', buyer: { ...buyer, email: 'vang@example.com' }, qty: 2, wine: 3 }), rw = D.getLastRow();
ok(i.winePrice === 150000 && i.maxWine === 10 && cw.amount === 650000 && cw.wine === 3 && D.get(rw, 15) === 3, '2 vé + 3 ly = 650.000đ, ghi cột Ly vang');
G.call({ action: 'paid', orderId: cw.orderId }); ok(G.mails.at(-1).body.includes('3 ly vang nóng đầy'), 'email cho quán có số ly');
G.edit('Đơn', rw, 9, 'Đã xác nhận'); const sw = G.get({ action: 'status', orderId: cw.orderId });
ok(sw.wine === 3 && sw.tickets.map(k => k.wine).join() === '2,1' && G.mails.at(-1).htmlBody.includes('3 ly vang nóng đầy'), 'chia 2 và 1 ly cho hai vé, email khách có số ly');
ok(st('scan', { code: sw.tickets[0].token }).ticket.wine === 2, 'cửa quét thấy 2 ly');
const w1 = st('stats').detail; ok(w1.wine - w0.wine === 3 && w1.wineIn - w0.wineIn === 2 && w1.revenue - w0.revenue === 650000, 'số liệu vang đúng');
const c9 = G.call({ action: 'create', buyer, qty: 1, wine: 99 }), c0 = G.call({ action: 'create', buyer, qty: 1, wine: -5 });
ok(c9.wine === 10 && c0.wine === 0 && c0.amount === 100000, 'số ly bị chặn trong khoảng 0 đến 10');
setCfg('GIA_VANG', '0'); const cz = G.call({ action: 'create', buyer, qty: 1, wine: 2 }); ok(cz.amount === 100000 && cz.wine === 0, 'GIA_VANG = 0 thì tắt đặt vang');
[c9, c0, cz].forEach(c => G.edit('Đơn', D.d.findIndex(r => r[0] === c.orderId) + 1, 9, 'Đã huỷ')); G.edit('Đơn', rw, 9, 'Đã huỷ');
// Sheet tạo từ bản code trước khi có vang
['GIA_VANG', 'TOI_DA_VANG'].forEach(k => cfg.d.splice(cfg.d.findIndex(r => r[0] === k), 1)); D.d[0].length = 14; G.sheet('Vé').d[0].length = 7; G.g.setup();
ok(cv('GIA_VANG') === '150000' && cv('CHO_INBOX') === '10' && cv('PIN') === pin0 && D.get(1, 15) === 'Ly vang' && G.sheet('Vé').get(1, 8) === 'Ly vang', 'chạy lại setup trên Sheet cũ: thêm phần còn thiếu, giữ nguyên phần đã sửa');

console.log('hết giờ, hết chỗ, đóng');
const c3 = G.call({ action: 'create', buyer, qty: 5 }), r3 = D.getLastRow(); D.set(r3, 10, new Date(Date.now() - 1000));
ok(G.get({ action: 'status', orderId: c3.orderId }).status === 'Đã huỷ' && G.call({ action: 'paid', orderId: c3.orderId }).code === 'EXPIRED' && G.get({ action: 'stats' }).seats.left === 44, 'quá giờ giữ thì trả chỗ');
let last; do last = G.call({ action: 'create', buyer, qty: 8 }); while (last.ok);
i = G.get({ action: 'stats' }); ok(last.code === 'FULL' && i.seats.left === 4, 'không bán quá số chỗ (còn 4)');
ok(G.call({ action: 'create', buyer, qty: 4 }).ok && G.get({ action: 'stats' }).seats.left === 0 && st('door', { qty: 1 }).code === 'FULL', 'vừa đủ 60 thì cả cửa cũng dừng');
setCfg('DONG_ONLINE', '2026-01-01T00:00:00+07:00'); ok(G.call({ action: 'create', buyer, qty: 1 }).code === 'CLOSED', 'quá giờ đóng thì ngừng nhận');
const errs = G.logs.filter(l => String(l).startsWith('ERR')); ok(!errs.length, 'không có lỗi trong log ' + errs.join(' | '));
console.log(fails ? fails + ' KIỂM TRA LỖI' : 'TẤT CẢ ĐẠT'); process.exitCode = fails ? 1 : 0;
