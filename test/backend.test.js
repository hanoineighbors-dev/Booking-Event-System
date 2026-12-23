// Chạy: node test/backend.test.js  (Node 18+, không cần cài gì)
// Phần giống nhau của hai backend đặt vé: chống đơn trùng, giữ đúng số chỗ, tìm lại đơn qua email, email hai thứ tiếng.
const path = require('path'), ROOT = path.join(__dirname, '..');
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log(c ? '  ✓' : '  ✗', m, !c && x !== undefined ? JSON.stringify(x) : ''); };
const EV = [
  { slug: 'countdown2027', st: 11, hold: 12, lang: 19, one: { items: { ve: 1 } }, two: { items: { ve: 2 } }, group: { items: { nhom6: 1 } }, close: '2026-12-30' },
  { slug: 'jazzbenxom2026', st: 9, hold: 10, lang: 16, one: { qty: 1 }, two: { qty: 2 }, group: { qty: 2, wine: 1 }, close: '2026-12-24' }
];
for (const E of EV) {
  console.log('== ' + E.slug);
  const dir = path.join(ROOT, 'events', E.slug, 'backend'), { makeGas } = require(path.join(dir, 'test/gas-mock.js'));
  const make = (o = {}) => { const G = makeGas({ code: path.join(dir, 'Code.gs'), editor: true, ...o }); G.g.setup(); const c = G.sheet('Cấu hình'); G.cfg = (k, v) => { c.d.find(r => r[0] === k)[1] = v; G.cache.delete('cfg'); }; G.cfg('DONG_ONLINE', '2099-01-01T00:00:00+07:00'); G.cfg('EMAIL_BAO', 'không'); return G; };
  const G = make(), D = G.sheet('Đơn'), n = () => D.getLastRow() - 1;
  const buyer = { name: 'Khách Thử', phone: '+65 9123 4567', email: 'Khach@Example.com', note: '' }, key = 'a'.repeat(32);
  const book = (x, o) => G.call({ action: 'create', buyer, ...x, ...o });

  const a = book(E.two, { key }), b = book(E.two, { key });
  ok(a.ok && a.orderId === b.orderId && n() === 1, 'gửi lại cùng một lần đặt: vẫn một đơn');
  const c = book(E.one, { key }); ok(c.ok && c.orderId !== a.orderId && n() === 2, 'cùng mã nhưng đổi số vé: đơn mới');
  ok(book(E.one).orderId !== book(E.one).orderId && n() === 4, 'trang cũ không gửi mã: vẫn đặt được như trước');
  ok(D.get(2, 4) === '+6591234567', 'giữ số điện thoại quốc tế');
  ok(book(E.one, { key: '<x>' }).ok, 'mã lạ thì bỏ qua, không lỗi');
  {
    const F = make(); F.cfg('SO_CHO', 3); if (E.slug === 'countdown2027') F.cfg('SO_CHO_CUA', 0);
    const r = [1, 2, 3, 4, 5].map(i => F.call({ action: 'create', buyer, ...E.one, key: String(i).repeat(32) }));
    ok(r.filter(x => x.ok).length === 3 && r[3].code === 'FULL' && F.get({ action: 'stats' }).seats.left === 0, 'năm người đặt 3 chỗ cuối: đúng 3 đơn được nhận');
    const again = F.call({ action: 'create', buyer, ...E.one, key: '1'.repeat(32) }); ok(again.ok && again.orderId === r[0].orderId, 'hết chỗ rồi nhưng gửi lại lần đặt cũ thì vẫn nhận lại đơn của mình');
    ok(/flush\(\); l\.releaseLock/.test(require('fs').readFileSync(path.join(dir, 'Code.gs'), 'utf8')), 'ghi xuống Sheet trước khi nhường khoá');
    const L = F.g.LockService.getScriptLock; F.g.LockService.getScriptLock = () => ({ tryLock: () => false, releaseLock() { } });
    ok(F.call({ action: 'create', buyer, ...E.one }).code === 'BUSY', 'đang đông thì báo BUSY, không tạo đơn'); F.g.LockService.getScriptLock = L;
  }
  ok(G.call({ action: 'create', buyer: { name: 'A' }, ...E.one }).code === 'INPUT' && G.call({ action: 'create', buyer, items: {}, qty: 0 }).code === 'EMPTY' && G.get({ action: 'status', orderId: 'X' }).code === 'NOT_FOUND', 'lỗi nào cũng có mã để dịch');

  D.d[1][E.hold - 1] = new Date(Date.now() - 1000);
  let s = G.get({ action: 'status', orderId: a.orderId }); ok(s.status === 'Đã huỷ' && s.expired === true, 'quá giờ giữ: expired');
  G.edit('Đơn', 3, E.st, 'Đã huỷ'); s = G.get({ action: 'status', orderId: c.orderId }); ok(s.status === 'Đã huỷ' && s.expired === false, 'quán huỷ: không phải expired');

  console.log('  email hai thứ tiếng');
  const en = book(E.group, { lang: 'en', key: 'e'.repeat(32) }), row = D.getLastRow(); ok(D.get(row, E.lang) === 'en' && D.get(1, E.lang) === 'Ngôn ngữ' && D.get(2, E.lang) === '', 'ghi ngôn ngữ của đơn');
  G.mails.length = 0; G.edit('Đơn', row, E.st, 'Đã xác nhận');
  const m = G.mails[0]; ok(m && /We have received your transfer/.test(m.htmlBody) && /&lang=en/.test(m.htmlBody) && !/Chào|Chúng mình|khách \d|Khi nào|ly vang/.test(m.htmlBody) && /^Your /.test(m.subject), 'đơn tiếng Anh nhận email tiếng Anh', m && m.htmlBody);
  G.edit('Đơn', 4, E.st, 'Đã xác nhận'); ok(/Chúng mình đã nhận được/.test(G.mails[1].htmlBody) && !/lang=en/.test(G.mails[1].htmlBody), 'đơn cũ, đơn tiếng Việt nhận email tiếng Việt');
  { const x = G.call({ action: 'create', buyer: { ...buyer, name: '<img src=x>' }, ...E.one }), r = D.getLastRow(); G.edit('Đơn', r, E.st, 'Đã xác nhận'); ok(x.ok && !/<img src=x>/.test(G.mails.at(-1).htmlBody), 'tên khách trong email được mã hoá'); }

  console.log('  tìm lại đơn');
  G.mails.length = 0;
  ok(G.get({ action: 'stats' }).lookup === true, 'stats báo có hỗ trợ tìm vé');
  const f1 = G.call({ action: 'lookup', email: ' khach@example.COM ' }), f2 = G.call({ action: 'lookup', email: 'nguoila@example.com' });
  ok(JSON.stringify(f1) === JSON.stringify(f2) && f1.ok, 'email có đơn và không có đơn: trả lời y hệt nhau', [f1, f2]);
  ok(G.mails.length === 1 && G.mails[0].to === 'khach@example.com', 'chỉ gửi link về chính email đã đặt');
  ok(!/(CD|JZ)-[A-Z0-9]{6}|ve\.html/.test(G.mails[0].htmlBody), 'email tìm vé không chứa mã đơn hay vé');
  const tok = /[?&]xem=([a-f0-9]{32})/.exec(G.mails[0].htmlBody)[1];
  const mine = G.call({ action: 'myorders', t: tok }); ok(mine.ok && mine.orders.length === n() && mine.orders.some(o => o.orderId === en.orderId && o.status === 'Đã xác nhận') && !JSON.stringify(mine).match(/token|phone|Khách|@/i), 'link mở đúng các đơn, không kèm token hay thông tin cá nhân', mine.orders[0]);
  ok(G.call({ action: 'myorders', t: 'f'.repeat(32) }).code === 'LINK' && G.call({ action: 'myorders', t: '' }).code === 'LINK' && G.call({ action: 'myorders', t: 'khach@example.com' }).code === 'LINK', 'mã sai, mã trống, đưa email thay mã: không xem được');
  G.cache.delete('xem_' + tok); ok(G.call({ action: 'myorders', t: tok }).code === 'LINK', 'link hết hạn');
  G.call({ action: 'lookup', email: 'khach@example.com' }); G.call({ action: 'lookup', email: 'khach@example.com', lang: 'en' }); ok(/Open my booking/.test(G.mails.at(-1).htmlBody) && /lang=en/.test(G.mails.at(-1).htmlBody), 'bản tiếng Anh');
  const k = G.mails.length, f5 = G.call({ action: 'lookup', email: 'khach@example.com' }); ok(G.mails.length === k && JSON.stringify(f5) === JSON.stringify(f1), 'quá 3 lần một giờ: thôi gửi, câu trả lời không đổi');
  ok(G.call({ action: 'lookup', email: 'abc' }).code === 'EMAIL', 'email sai định dạng');
  let last; for (let i = 0; i < 60; i++) last = G.call({ action: 'lookup', email: 'x' + i + '@example.com' }); ok(last.code === 'BUSY', 'dò hàng loạt bị chặn');
  { const Q = make({ quota: 20 }); ok(Q.call({ action: 'lookup', email: 'a@b.co' }).code === 'BUSY' && !Q.mails.filter(x => /đơn/.test(x.subject) && x.to === 'a@b.co').length, 'sắp hết hạn mức email: nhường cho email vé'); }
  { // đơn bán tại cửa không có email: không lộ khi tìm bằng ô trống
    const M = make(); ok(M.call({ action: 'lookup', email: '' }).code === 'EMAIL', 'ô trống không tìm ra đơn bán tại cửa'); }
  const errs = G.logs.filter(l => String(l).startsWith('ERR')); ok(!errs.length, 'không có lỗi trong log', errs);
}
{ // Sheet đang chạy thật tạo từ bản code trước: dùng code mới không cần chạy lại setup
  console.log('== nâng cấp trên Sheet đang chạy');
  const { execSync } = require('child_process'), fs = require('fs');
  for (const E of EV) {
    const dir = path.join(ROOT, 'events', E.slug, 'backend'), { makeGas } = require(path.join(dir, 'test/gas-mock.js'));
    const old = '/tmp/hnb-cu-' + E.slug + '.gs'; let src; try { src = execSync('git show 829631d:events/' + E.slug + '/backend/Code.gs', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { console.log('  (bỏ qua: không có lịch sử git)'); break; }
    fs.writeFileSync(old, src);
    const A = makeGas({ code: old, editor: true }); A.g.setup(); const cf = A.sheet('Cấu hình'); cf.d.find(r => r[0] === 'DONG_ONLINE')[1] = '2099-01-01T00:00:00+07:00'; cf.d.find(r => r[0] === 'EMAIL_BAO')[1] = 'không'; A.cache.clear();
    const buyer = { name: 'Khách Cũ', phone: '0912345678', email: 'cu@example.com' }, x = A.call({ action: 'create', buyer, ...E.two }), y = A.call({ action: 'create', buyer, ...E.one });
    A.edit('Đơn', 2, E.st, 'Đã xác nhận'); const t0 = A.get({ action: 'status', orderId: x.orderId }).tickets[0].token;
    require('vm').runInContext(fs.readFileSync(path.join(dir, 'Code.gs'), 'utf8'), A.g); // dán code mới, giữ nguyên Sheet và cache
    const s = A.get({ action: 'status', orderId: x.orderId });
    ok(s.status === 'Đã xác nhận' && s.tickets[0].token === t0 && A.get({ action: 'ticket', t: t0 }).ok && A.get({ action: 'status', orderId: y.orderId }).status === 'Chờ chuyển khoản', E.slug + ': đơn cũ, vé cũ, mã QR cũ còn nguyên');
    const z = A.call({ action: 'create', buyer, ...E.one, lang: 'en', key: 'z'.repeat(32) }), r = A.sheet('Đơn').getLastRow(); A.edit('Đơn', r, E.st, 'Đã xác nhận');
    ok(z.ok && A.sheet('Đơn').get(1, E.lang) === 'Ngôn ngữ' && /We have received/.test(A.mails.at(-1).htmlBody) && !/undefined/.test(A.mails.at(-1).htmlBody), E.slug + ': đơn mới tiếng Anh chạy ngay, tự thêm tiêu đề cột');
  }
}
console.log(fails ? '\n' + fails + ' LỖI' : '\nTẤT CẢ ĐẠT'); process.exit(fails ? 1 : 0);
