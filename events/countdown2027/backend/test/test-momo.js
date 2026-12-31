// Chạy: node events/countdown2027/backend/test/test-momo.js
// Kiểm tra phần thanh toán MoMo của Code.gs với một "MoMo giả lập" chạy trong Node.
// MoMo giả lập tự tính chữ ký theo tài liệu developers.momo.vn (độc lập với Code.gs) và từ chối khi sai,
// giống sandbox thật. Khoá dưới đây là chuỗi giả, không phải khoá MoMo nào cả.
const crypto = require('crypto');
require('./ngay');
const { makeGas } = require('./gas-mock');
const CODE = require('path').join(__dirname, '..', 'Code.gs');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  ✗', m); } else console.log('  ✓', m); };

const KEYS = { MOMO_PARTNER_CODE: 'TESTPARTNER', MOMO_ACCESS_KEY: 'test-access-key', MOMO_SECRET_KEY: 'test-secret-key-khong-that', WEBAPP_URL: 'https://script.google.com/macros/s/TEST/exec' };
const sign = (raw, key = KEYS.MOMO_SECRET_KEY) => crypto.createHmac('sha256', key).update(raw, 'utf8').digest('hex');

// ───── MoMo giả lập ─────
const momo = { tx: {}, seen: [], down: false };
function fakeMomo(url, b) {
  momo.seen.push(url);
  if (momo.down) return { resultCode: 98, message: 'Hệ thống MoMo đang bận' };
  const host = url.startsWith('https://test-payment.momo.vn/') ? 'sandbox' : url.startsWith('https://payment.momo.vn/') ? 'production' : 'bad';
  if (host === 'bad') return { resultCode: 99, message: 'sai host' };
  if (url.endsWith('/v2/gateway/api/create')) {
    const raw = `accessKey=${KEYS.MOMO_ACCESS_KEY}&amount=${b.amount}&extraData=${b.extraData}&ipnUrl=${b.ipnUrl}&orderId=${b.orderId}&orderInfo=${b.orderInfo}` +
      `&partnerCode=${b.partnerCode}&redirectUrl=${b.redirectUrl}&requestId=${b.requestId}&requestType=${b.requestType}`;
    if (b.partnerCode !== KEYS.MOMO_PARTNER_CODE || b.signature !== sign(raw)) return { resultCode: 11, message: 'Sai chữ ký' };
    if (!/^[0-9a-zA-Z]([-_.]*[0-9a-zA-Z]+)*$/.test(b.orderId) || b.orderId.length > 200 || b.requestId.length > 50) return { resultCode: 20, message: 'orderId/requestId sai định dạng' };
    if (!(b.amount >= 1000 && b.amount <= 50000000) || !Number.isInteger(b.amount)) return { resultCode: 22, message: 'Số tiền không hợp lệ' };
    if (momo.tx[b.orderId]) return { resultCode: 41, message: 'Trùng orderId' };
    momo.tx[b.orderId] = { ...b, host, state: 'new', transId: 4000000000 + Object.keys(momo.tx).length };
    return { partnerCode: b.partnerCode, orderId: b.orderId, requestId: b.requestId, amount: b.amount, resultCode: 0, message: 'Thành công.',
      payUrl: `https://${host === 'sandbox' ? 'test-payment' : 'payment'}.momo.vn/v2/gateway/pay?t=${b.orderId}`, deeplink: 'momo://app?action=payWithApp&orderId=' + b.orderId };
  }
  if (url.endsWith('/v2/gateway/api/query')) {
    const raw = `accessKey=${KEYS.MOMO_ACCESS_KEY}&orderId=${b.orderId}&partnerCode=${b.partnerCode}&requestId=${b.requestId}`;
    if (b.signature !== sign(raw)) return { resultCode: 11, message: 'Sai chữ ký' };
    const t = momo.tx[b.orderId]; if (!t) return { resultCode: 42, message: 'Không tìm thấy giao dịch', orderId: b.orderId, partnerCode: b.partnerCode };
    const code = t.state === 'paid' ? 0 : t.state === 'failed' ? 1006 : 1000;
    return { partnerCode: b.partnerCode, orderId: b.orderId, requestId: b.requestId, amount: t.paidAmount || t.amount, transId: code === 0 ? t.transId : 0, resultCode: code, message: code === 0 ? 'Thành công.' : code === 1006 ? 'Người dùng từ chối' : 'Chờ người dùng xác nhận' };
  }
  return { resultCode: 99, message: 'không rõ API' };
}
// khách trả trong app MoMo → MoMo tạo IPN đã ký
function pay(mid, opt = {}) {
  const t = momo.tx[mid]; t.state = opt.fail ? 'failed' : 'paid'; if (opt.amount) t.paidAmount = opt.amount;
  const p = { partnerCode: t.partnerCode, orderId: mid, requestId: t.requestId, amount: opt.amount || t.amount, orderInfo: t.orderInfo, orderType: 'momo_wallet', transId: t.transId,
    resultCode: opt.fail ? 1006 : 0, message: opt.fail ? 'Người dùng từ chối' : 'Thành công.', payType: 'qr', responseTime: Date.now(), extraData: t.extraData };
  const raw = `accessKey=${KEYS.MOMO_ACCESS_KEY}&amount=${p.amount}&extraData=${p.extraData}&message=${p.message}&orderId=${p.orderId}&orderInfo=${p.orderInfo}&orderType=${p.orderType}` +
    `&partnerCode=${p.partnerCode}&payType=${p.payType}&requestId=${p.requestId}&responseTime=${p.responseTime}&resultCode=${p.resultCode}&transId=${p.transId}`;
  p.signature = sign(raw, opt.badKey || KEYS.MOMO_SECRET_KEY);
  return p;
}

const G = makeGas({ code: CODE, editor: true, momo: fakeMomo, props: {} });
G.g.setup();
const cfg = G.sheet('Cấu hình'), don = G.sheet('Đơn');
const setCfg = (k, v) => { cfg.d.find(r => r[0] === k)[1] = v; G.cache.clear(); };
const row = id => don.d.findIndex(r => r[0] === id) + 1;
const cell = (id, col) => don.get(row(id), col);
const buyer = { name: 'Phạm Trung', phone: '0912345678', email: 'khach@example.com' };
setCfg('PIN', '2027');

console.log('mặc định tắt');
ok(don.get(1, 17) === 'MoMo' && don.get(1, 18).startsWith('MoMo mã'), 'tab Đơn có cột MoMo');
ok(cfg.d.some(r => r[0] === 'MOMO' && r[1] === 'tắt'), 'Cấu hình có khoá MOMO = tắt');
let a = G.call({ action: 'create', buyer, items: { nhom4: 1 } });
ok(G.get({ action: 'stats' }).momo === null, 'chưa bật: trang không hiện MoMo');
ok(G.call({ action: 'momo', orderId: a.orderId }).code === 'OFF' && !G.fetches.length, 'chưa bật: không gọi MoMo');
setCfg('MOMO', 'bật');
ok(G.get({ action: 'stats' }).momo === null, 'bật nhưng chưa có khoá: vẫn ẩn');
Object.assign(G.props, KEYS);
ok(G.get({ action: 'stats' }).momo === null, 'sandbox mà chưa đặt mã thử: khách thường không thấy');
setCfg('MOMO_MA_THU', 'thu123');
ok(G.get({ action: 'stats', momotest: 'sai' }).momo === null && G.call({ action: 'momo', orderId: a.orderId, momotest: 'sai' }).code === 'OFF', 'sai mã thử: ẩn và chặn');
let st = G.get({ action: 'stats', momotest: 'thu123' });
ok(st.momo && st.momo.sandbox === true, 'đúng mã thử: hiện nút MoMo (sandbox)');

console.log('tạo giao dịch');
let m1 = G.call({ action: 'momo', orderId: a.orderId, momotest: 'thu123' });
const sent = G.fetches[G.fetches.length - 1];
ok(m1.ok && /^https:\/\/test-payment\.momo\.vn\//.test(m1.payUrl), 'MoMo nhận chữ ký, trả link thanh toán sandbox');
ok(sent.url === 'https://test-payment.momo.vn/v2/gateway/api/create' && sent.body.amount === 1050000 && sent.body.requestType === 'captureWallet', 'gửi đúng host sandbox, số tiền lấy từ Sheet (1.050.000đ)');
ok(sent.body.ipnUrl === KEYS.WEBAPP_URL + '?action=momoIpn' && sent.body.redirectUrl === 'https://hanoineighbors.com/events/countdown2027/?order=' + a.orderId + '&momo=1', 'ipnUrl về Web app, redirectUrl về trang đơn');
ok(new RegExp('^' + a.orderId + '-M[A-Z0-9]+$').test(m1.momoOrderId) && cell(a.orderId, 18) === m1.momoOrderId, 'mã giao dịch MoMo riêng, ghi vào cột 18');
ok(G.call({ action: 'momo', orderId: a.orderId, momotest: 'thu123', amount: 1000 }).ok && G.fetches[G.fetches.length - 1].body.amount === 1050000, 'trang gửi số tiền khác cũng bị bỏ qua');
const mids = String(cell(a.orderId, 18)).split(','); ok(mids.length === 2 && mids[0] !== mids[1], 'tạo lại link: mã mới, giữ cả hai');

console.log('khách quay lại khi chưa trả');
let c0 = G.call({ action: 'momoCheck', orderId: a.orderId });
ok(c0.ok && c0.status === 'Chờ chuyển khoản' && c0.momo.resultCode === 1000 && !c0.tickets, 'chưa trả: vẫn chờ, chưa có vé');
pay(mids[1], { fail: true });
ok(G.call({ action: 'momoCheck', orderId: a.orderId }).momo.resultCode === 1006, 'khách huỷ trong app: báo lại cho trang');

console.log('IPN');
G.mails.length = 0;
let bad = pay(mids[0], { badKey: 'khoa-gia-mao' }); momo.tx[mids[0]].state = 'new';
G.ipn(bad); ok(cell(a.orderId, 11) === 'Chờ chuyển khoản' && !G.mails.length, 'IPN sai chữ ký: bỏ qua');
let forged = pay(mids[0]); forged.amount = 1000; G.ipn(forged); momo.tx[mids[0]].state = 'new';
ok(cell(a.orderId, 11) === 'Chờ chuyển khoản', 'sửa số tiền sau khi ký: chữ ký không khớp, bỏ qua');
let good = pay(mids[0]);
const out = G.ipn(good);
ok(out === '' && cell(a.orderId, 11) === 'Đã xác nhận', 'IPN đúng: đơn tự xác nhận');
ok(/^Đã trả 1\.050\.000đ · mã GD \d+ .*THỬ \(sandbox\)$/.test(cell(a.orderId, 17)), 'cột MoMo ghi số tiền, mã GD, đánh dấu THỬ');
const vé = G.sheet('Vé').d.filter(r => r[1] === a.orderId);
ok(vé.length === 4 && vé.every(r => r[5] === 'Hợp lệ') && G.mails.length === 1 && G.mails[0].to === buyer.email, 'phát 4 vé và gửi email vé cho khách');
G.ipn(good); G.ipn(good);
ok(G.sheet('Vé').d.filter(r => r[1] === a.orderId).length === 4 && G.mails.length === 1, 'MoMo gửi IPN lặp: không phát vé, không gửi email thêm');
let s = G.call({ action: 'momoCheck', orderId: a.orderId });
ok(s.status === 'Đã xác nhận' && s.tickets.length === 4, 'trang hỏi lại: thấy vé ngay');
ok(!G.lock.held, 'không kẹt khoá');

console.log('chỉ dựa vào trang (IPN không tới)');
let b = G.call({ action: 'create', buyer, items: { ve: 1 } });
let mb = G.call({ action: 'momo', orderId: b.orderId, momotest: 'thu123' }); pay(mb.momoOrderId);
let sb = G.call({ action: 'momoCheck', orderId: b.orderId });
ok(sb.status === 'Đã xác nhận' && sb.tickets.length === 1, 'hỏi thẳng MoMo (query) cũng xác nhận được');
G.ipn(pay(mb.momoOrderId)); ok(G.sheet('Vé').d.filter(r => r[1] === b.orderId).length === 1, 'IPN tới muộn sau đó không phát trùng');

console.log('trường hợp lệch');
let d = G.call({ action: 'create', buyer, items: { ve: 2 } });
let md = G.call({ action: 'momo', orderId: d.orderId, momotest: 'thu123' }); G.mails.length = 0;
G.ipn(pay(md.momoOrderId, { amount: 350000 }));
ok(cell(d.orderId, 11) === 'Chờ chuyển khoản' && /^Lệch tiền/.test(cell(d.orderId, 17)) && G.mails.length === 1 && /lệch tiền/.test(G.mails[0].subject), 'trả thiếu tiền: không xác nhận, báo quán');
let e = G.call({ action: 'create', buyer, items: { ve: 1 } });
let me = G.call({ action: 'momo', orderId: e.orderId, momotest: 'thu123' });
G.edit('Đơn', row(e.orderId), 11, 'Đã huỷ'); G.mails.length = 0;
G.ipn(pay(me.momoOrderId));
ok(cell(e.orderId, 11) === 'Đã huỷ' && /hoàn tiền/.test(cell(e.orderId, 15)) && G.mails.length === 1, 'đơn quán đã huỷ mà khách vẫn trả: không phát vé, ghi chú cần hoàn tiền, báo quán');
let f = G.call({ action: 'create', buyer, items: { ve: 1 } });
let mf = G.call({ action: 'momo', orderId: f.orderId, momotest: 'thu123' });
don.set(row(f.orderId), 12, new Date(Date.now() - 60000));
ok(G.call({ action: 'momo', orderId: f.orderId, momotest: 'thu123' }).code === 'EXPIRED', 'quá hạn giữ chỗ: không tạo link mới');
G.ipn(pay(mf.momoOrderId));
ok(cell(f.orderId, 11) === 'Đã xác nhận', 'trả đúng lúc vừa quá hạn mà còn chỗ: vẫn xác nhận');
ok(G.call({ action: 'momo', orderId: f.orderId, momotest: 'thu123' }).code === 'PAID', 'đơn đã xác nhận: không tạo link nữa');
momo.tx['CD-ZZZZZZ-MABC'] = { ...momo.tx[mf.momoOrderId] }; const before = JSON.stringify(don.d); G.ipn(pay('CD-ZZZZZZ-MABC'));
momo.tx[a.orderId + '-MFAKE'] = { ...momo.tx[mids[0]], amount: 1050000 }; G.ipn(pay(a.orderId + '-MFAKE'));
ok(JSON.stringify(don.d) === before && G.logs.filter(l => /không khớp đơn/.test(l)).length === 2, 'IPN ký đúng nhưng mã đơn lạ hoặc mã MoMo không do mình tạo: bỏ qua');
momo.down = true;
let g2 = G.call({ action: 'create', buyer, items: { ve: 1 } });
let mg = G.call({ action: 'momo', orderId: g2.orderId, momotest: 'thu123' });
ok(!mg.ok && /chuyển khoản ngân hàng/.test(mg.error), 'MoMo lỗi: trang mời chuyển khoản ngân hàng');
momo.down = false;

console.log('chạy thật (production)');
G.props.MOMO_ENV = 'production';
ok(G.get({ action: 'stats' }).momo && G.get({ action: 'stats' }).momo.sandbox === false, 'production: khách nào cũng thấy nút, không cần mã thử');
let h = G.call({ action: 'create', buyer, items: { nhom6: 1 } });
let mh = G.call({ action: 'momo', orderId: h.orderId });
ok(mh.ok && G.fetches[G.fetches.length - 1].url === 'https://payment.momo.vn/v2/gateway/api/create' && G.fetches[G.fetches.length - 1].body.amount === 1750000, 'production gọi payment.momo.vn, đúng số tiền nhóm 6');
G.ipn(pay(mh.momoOrderId));
ok(cell(h.orderId, 11) === 'Đã xác nhận' && !/THỬ/.test(cell(h.orderId, 17)), 'production: xác nhận, không đánh dấu THỬ');
setCfg('MOMO', 'tắt'); ok(G.get({ action: 'stats' }).momo === null, 'ghi MOMO = tắt trong Sheet là ẩn nút ngay');

const secretLeak = JSON.stringify([G.get({ action: 'stats' }), s, sb, mh]).includes(KEYS.MOMO_SECRET_KEY) || JSON.stringify(don.d).includes(KEYS.MOMO_SECRET_KEY);
ok(!secretLeak, 'khoá bí mật không lọt ra trang hay Sheet');
const errs = G.logs.filter(l => l.startsWith('ERR') && !/sai chữ ký|không khớp đơn|MoMo create/.test(l)); ok(!errs.length, 'không có lỗi lạ trong log ' + errs.join(' | '));
console.log(fails ? fails + ' KIỂM TRA LỖI' : 'TẤT CẢ ĐẠT');
process.exit(fails ? 1 : 0);
