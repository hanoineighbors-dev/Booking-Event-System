/**
 * Countdown 2027 · backend đặt vé (Google Apps Script gắn với một Google Sheet).
 * Cách cài: xem HUONG-DAN.md cùng thư mục.
 *
 * Sheet "Cấu hình": giá vé, số chỗ, tài khoản ngân hàng, PIN. Sửa ở đó, không cần sửa code.
 * Sheet "Đơn":      mỗi dòng một đơn. Kiểm tra tiền về rồi đổi cột Trạng thái thành "Đã xác nhận"
 *                   → hệ thống tự phát vé và gửi email cho khách.
 * Sheet "Vé":       mỗi dòng một vé (một người). Cửa quét mã QR sẽ ghi giờ vào đây.
 *
 * Code này chạy được cả khi gắn thẳng vào Sheet (Tiện ích mở rộng → Apps Script) lẫn khi là
 * dự án Apps Script riêng: khi đó thêm Script Property SHEET_ID = mã của Google Sheet.
 *
 * Thanh toán MoMo (tuỳ chọn, xem HUONG-DAN-MOMO.md): khoá MoMo nằm trong Thuộc tính tập lệnh
 * (MOMO_PARTNER_CODE, MOMO_ACCESS_KEY, MOMO_SECRET_KEY, MOMO_ENV, WEBAPP_URL), không nằm trong Sheet hay code.
 * Bật/tắt nút MoMo bằng khoá MOMO trong tab Cấu hình.
 */

var TYPES = ['ve', 'nhom4', 'nhom6'];
var ST = { WAIT: 'Chờ chuyển khoản', SENT: 'Khách báo đã chuyển', OK: 'Đã xác nhận', CANCEL: 'Đã huỷ', DOOR: 'Bán tại cửa' };
var TK = { WAIT: 'Chờ', OK: 'Hợp lệ', USED: 'Đã dùng', CANCEL: 'Huỷ' };
var ORDER_COLS = ['Mã đơn', 'Thời gian', 'Họ tên', 'Điện thoại', 'Email', 'Lời nhắn', 'Vé lẻ', 'Nhóm 4', 'Nhóm 6', 'Tổng tiền', 'Trạng thái', 'Giữ chỗ tới', 'Khách báo chuyển lúc', 'Xác nhận lúc', 'Ghi chú nội bộ', 'Gửi lại email (gõ x)', 'MoMo', 'MoMo mã giao dịch (hệ thống)', 'Ngôn ngữ', 'Nguồn khách'];
var TICKET_COLS = ['Mã vé', 'Mã đơn', 'Loại', 'Nhãn', 'Tên', 'Trạng thái', 'Token', 'Check-in lúc', 'Người check-in', 'Quà nhà mời'];
var DEFAULT_CFG = [
  ['GIA', 350000, 'Giá một vé online (đồng)'],
  ['GIA_CUA', 450000, 'Giá một vé mua ở cửa'],
  ['SO_CHO', 80, 'Số chỗ đặt trước online (vé lẻ và nhóm dùng chung)'],
  ['SO_CHO_CUA', 20, 'Số chỗ giữ cho khách mua tại cửa'],
  ['VE_TEN', 'Vé lẻ', ''],
  ['VE_TOI_DA', 8, 'Tối đa vé lẻ mỗi đơn'],
  ['VE_TAG', 'Rủ thêm bạn, nhà mời vé', 'Tag nhỏ trên thẻ vé'],
  ['VE_MO_TA', 'Một chỗ trong đêm đếm ngược, đã gồm 1 đồ uống. Cold Cut nhà mời từ 21:00 tới 23:00.', ''],
  ['NHOM4_TEN', 'Nhóm 4', ''],
  ['NHOM4_SO_NGUOI', 4, 'Số người (số vé QR) mỗi nhóm'],
  ['NHOM4_TRA', 3, 'Số vé phải trả (còn lại nhà mời)'],
  ['NHOM4_TOI_DA', 3, 'Tối đa nhóm mỗi đơn'],
  ['NHOM4_TAG', 'Đi 4 · nhà mời 1 vé', ''],
  ['NHOM4_QUA', '', 'Quà nhà mời kèm nhóm (để trống nếu không có)'],
  ['NHOM4_MO_TA', '4 người, chỉ trả 3 vé, mỗi người 1 đồ uống. Rủ đủ hội bạn thân, vé thứ tư nhà mời.', ''],
  ['NHOM6_TEN', 'Nhóm 6', ''],
  ['NHOM6_SO_NGUOI', 6, ''],
  ['NHOM6_TRA', 5, ''],
  ['NHOM6_TOI_DA', 2, ''],
  ['NHOM6_TAG', 'Nhà mời 1 vé + Nachos', ''],
  ['NHOM6_QUA', 'Nachos Xá Xíu Hầm', ''],
  ['NHOM6_MO_TA', '6 người, chỉ trả 5 vé, mỗi người 1 đồ uống, thêm một đĩa Nachos Xá Xíu Hầm nhà mời cho cả bàn.', ''],
  ['GIU_CHO_GIO', 12, 'Số giờ giữ chỗ chờ chuyển khoản'],
  ['DONG_ONLINE', '2026-12-30T00:00:00+07:00', 'Giờ đóng đặt vé online (ghi kèm +07:00)'],
  ['NGAN_HANG', 'VPBank', 'Tên ngân hàng hiện cho khách'],
  ['BIN', '970432', 'Mã BIN ngân hàng (VietQR)'],
  ['SO_TK', '112469834', 'Số tài khoản'],
  ['CHU_TK', '', 'Tên chủ tài khoản (không dấu, để trống thì ẩn)'],
  ['EMAIL_BAO', '', 'Email nhận báo khi khách bấm "đã chuyển khoản". Để trống = email chủ Sheet. Ghi "không" để tắt. Nhiều email cách nhau dấu phẩy'],
  ['PIN', '', 'PIN cho nhân viên cửa (4 đến 8 số). Để trống thì trang check-in không mở được'],
  ['PIN_QUAN_LY', '', 'PIN quản lý, phải khác PIN nhân viên'],
  ['MOMO', 'tắt', 'Ghi "bật" để hiện nút Trả bằng MoMo. Cần khoá MoMo trong Thuộc tính tập lệnh, xem HUONG-DAN-MOMO.md'],
  ['MOMO_MA_THU', '', 'Khi MOMO_ENV = sandbox: nút MoMo chỉ hiện ở link trang có ?momotest=<mã này>, khách thường không thấy'],
  ['LINK_TRANG', 'https://hanoineighbors.com/events/countdown2027/', 'Địa chỉ trang đặt vé (để tạo link vé trong email)'],
  ['TEN_SU_KIEN', 'Countdown Party 2027 · A Hug Through The Year', ''],
  ['KHI_NAO', 'Thứ Năm 31.12.2026 · Mở cửa 20:30', ''],
  ['O_DAU', 'Sincerely, Hanoi Neighbors · Tầng 6, 131 Hoàng Cầu, Hà Nội', ''],
  ['KHI_NAO_EN', 'Thursday, 31 Dec 2026 · Doors 8:30 pm', 'Dùng trong email vé tiếng Anh'],
  ['O_DAU_EN', 'Sincerely, Hanoi Neighbors · 6th floor, 131 Hoàng Cầu, Hanoi', 'Dùng trong email vé tiếng Anh']
];

/* ───────────── menu & cài đặt ───────────── */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Countdown 2027')
    .addItem('Xác nhận các đơn đang chọn', 'confirmSelected')
    .addItem('Gửi lại email vé cho đơn đang chọn', 'resendSelected')
    .addItem('Kiểm tra MoMo cho đơn đang chọn', 'momoCheckSelected')
    .addSeparator()
    .addItem('Cài đặt lần đầu', 'setup')
    .addToUi();
}

function setup() {
  var ss = book_();
  ss.setSpreadsheetTimeZone('Asia/Ho_Chi_Minh');
  var c = sheet_('Cấu hình');
  if (c.getLastRow() < 2) {
    c.getRange(1, 1, 1, 3).setValues([['Khoá', 'Giá trị', 'Ghi chú']]).setFontWeight('bold');
    // cột Giá trị để dạng chữ: giữ số 0 đầu của số tài khoản, PIN, và giờ đóng không bị đổi thành ngày
    c.getRange(2, 2, DEFAULT_CFG.length, 1).setNumberFormat('@');
    c.getRange(2, 1, DEFAULT_CFG.length, 3).setValues(DEFAULT_CFG.map(function (r) { return [r[0], String(r[1]), r[2]]; }));
    c.setFrozenRows(1); c.setColumnWidth(1, 150); c.setColumnWidth(2, 340);
  } else { // bản cũ thiếu khoá mới thì thêm vào cuối
    var have = {}; c.getRange(1, 1, c.getLastRow(), 1).getValues().forEach(function (r) { have[String(r[0]).trim()] = 1; });
    DEFAULT_CFG.forEach(function (r) { if (!have[r[0]]) { c.appendRow([r[0], String(r[1]), r[2]]); c.getRange(c.getLastRow(), 2).setNumberFormat('@'); } });
  }
  CacheService.getScriptCache().remove('cfg');
  var o = sheet_('Đơn');
  if (o.getLastRow() < 1) { o.getRange(1, 1, 1, ORDER_COLS.length).setValues([ORDER_COLS]).setFontWeight('bold'); o.setFrozenRows(1); }
  else ORDER_COLS.forEach(function (h, i) { if (!o.getRange(1, i + 1).getValue()) o.getRange(1, i + 1).setValue(h).setFontWeight('bold'); });
  // chỉ nhận đúng các trạng thái trong danh sách (gõ tay sai một chữ thì Sheet từ chối, tránh đơn "xác nhận" mà không phát vé)
  var rule = SpreadsheetApp.newDataValidation().requireValueInList([ST.WAIT, ST.SENT, ST.OK, ST.CANCEL, ST.DOOR], true)
    .setAllowInvalid(false).setHelpText('Bấm mũi tên ▾ trong ô và chọn trạng thái').build();
  o.getRange(2, 11, 2000, 1).setDataValidation(rule);
  var t = sheet_('Vé');
  if (t.getLastRow() < 1) { t.getRange(1, 1, 1, TICKET_COLS.length).setValues([TICKET_COLS]).setFontWeight('bold'); t.setFrozenRows(1); t.hideColumns(7); }
  // trigger khi sửa ô (để đổi Trạng thái → tự phát vé)
  var has = ScriptApp.getProjectTriggers().some(function (tr) { return tr.getHandlerFunction() === 'onEditInstalled'; });
  if (!has) ScriptApp.newTrigger('onEditInstalled').forSpreadsheet(ss).onEdit().create();
  var msg = 'Xong. Kiểm tra tab "Cấu hình", rồi Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).';
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); } // chạy từ trình soạn code thì không có hộp thoại
}

// Sheet chứa dữ liệu: Sheet đang gắn code, hoặc Sheet có mã trong Script Property SHEET_ID
function book_() {
  var ss = SpreadsheetApp.getActive(); if (ss) return ss;
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Chưa gắn Google Sheet: vào Cài đặt dự án → Thuộc tính tập lệnh, thêm SHEET_ID = mã Sheet.');
  return SpreadsheetApp.openById(String(id).trim());
}
function sheet_(name) { var ss = book_(); return ss.getSheetByName(name) || ss.insertSheet(name); }

function cfg_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('cfg');
  if (hit) return JSON.parse(hit);
  var rows = sheet_('Cấu hình').getDataRange().getValues(), m = {};
  for (var i = 1; i < rows.length; i++) if (rows[i][0]) m[String(rows[i][0]).trim()] = rows[i][1];
  var price = +m.GIA || 0, door = +m.GIA_CUA || price, tickets = {};
  [['ve', 'VE'], ['nhom4', 'NHOM4'], ['nhom6', 'NHOM6']].forEach(function (x) {
    var k = x[0], P = x[1], seats = k === 've' ? 1 : (+m[P + '_SO_NGUOI'] || 1), pay = k === 've' ? 1 : (+m[P + '_TRA'] || seats);
    tickets[k] = { name: String(m[P + '_TEN'] || k), seats: seats, pay: pay, max: +m[P + '_TOI_DA'] || 0, tag: String(m[P + '_TAG'] || ''), perk: String(m[P + '_QUA'] || ''),
      desc: String(m[P + '_MO_TA'] || ''), price: pay * price, door: pay * door, full: seats * price };
  });
  var c = {
    tickets: tickets, capSeats: +m.SO_CHO || 0, doorSeats: +m.SO_CHO_CUA || 0,
    hold: +m.GIU_CHO_GIO || 12,
    close: new Date(m.DONG_ONLINE instanceof Date ? m.DONG_ONLINE : String(m.DONG_ONLINE)).getTime(),
    bank: { name: String(m.NGAN_HANG || ''), bin: String(m.BIN || ''), account: String(m.SO_TK || ''), holder: String(m.CHU_TK || '') },
    momo: /^(bật|bat|on|có|co|yes)$/i.test(String(m.MOMO || '').trim()), momoTest: String(m.MOMO_MA_THU || '').trim(),
    pin: String(m.PIN || '').trim(), adminPin: String(m.PIN_QUAN_LY || '').trim(), notify: String(m.EMAIL_BAO || '').trim(),
    page: String(m.LINK_TRANG || ''), event: { name: m.TEN_SU_KIEN, when: m.KHI_NAO, where: m.O_DAU }, eventEn: { when: m.KHI_NAO_EN || dflt_('KHI_NAO_EN'), where: m.O_DAU_EN || dflt_('O_DAU_EN') }
  };
  cache.put('cfg', JSON.stringify(c), 60);
  return c;
}

function dflt_(k) { return DEFAULT_CFG.filter(function (r) { return r[0] === k; })[0][1]; } // Sheet cũ chưa có khoá này

/* ───────────── web app ───────────── */
function doGet(e) { return out_(route_(e.parameter || {})); }
function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'Dữ liệu không đọc được' }); }
  // MoMo gọi về (IPN): JSON có partnerCode + signature, không có action
  if ((e.parameter && e.parameter.action === 'momoIpn') || (!p.action && p.partnerCode && p.signature)) {
    try { momoIpn_(p); } catch (x) { console.error(x); }
    return ContentService.createTextOutput('');
  }
  return out_(route_(p));
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function route_(p) {
  try {
    switch (p.action || 'stats') {
      case 'stats': return info_(p);
      case 'create': return withLock_(function () { return create_(p); });
      case 'paid': return withLock_(function () { return paid_(p); });
      case 'status': return status_(p);
      case 'ticket': return ticket_(p);
      case 'lookup': return lookup_(p);
      case 'myorders': return myOrders_(p);
      case 'staff': return staff_(p);
      case 'momo': return withLock_(function () { return momoCreate_(p); });
      case 'momoCheck': return withLock_(function () { return momoCheck_(p); });
    }
    return { ok: false, error: 'Không rõ yêu cầu' };
  } catch (err) {
    console.error(err);
    return { ok: false, code: 'SYS', error: 'Hệ thống đang bận, bạn thử lại sau ít phút nhé.' };
  }
}
function withLock_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(20000)) return { ok: false, code: 'BUSY', error: 'Đang đông người đặt, bạn thử lại sau vài giây nhé.' };
  try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } // ghi xong xuống Sheet rồi mới nhường khoá, để đơn sau đếm đúng số chỗ
}

/* ───────────── dữ liệu ───────────── */
function orders_() {
  var sh = sheet_('Đơn'), v = sh.getDataRange().getValues(), list = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i]; if (!r[0]) continue;
    list.push({ row: i + 1, id: String(r[0]), at: r[1], name: r[2], phone: String(r[3]), email: r[4], note: r[5], items: { ve: +r[6] || 0, nhom4: +r[7] || 0, nhom6: +r[8] || 0 },
      total: +r[9] || 0, status: r[10], hold: r[11] ? new Date(r[11]).getTime() : 0, memo: String(r[14] || ''), momo: String(r[16] || ''), tries: String(r[17] || ''), lang: r[18] === 'en' ? 'en' : 'vi' });
  }
  return list;
}
function findOrder_(id) { return orders_().filter(function (o) { return o.id === String(id || '').trim(); })[0]; }
function holds_(o) {
  if (o.status === ST.OK || o.status === ST.SENT || o.status === ST.DOOR) return true;
  return o.status === ST.WAIT && o.hold > Date.now();
}
function oStatus_(o) { return (o.status === ST.WAIT && o.hold && o.hold < Date.now()) ? ST.CANCEL : o.status; }
function seatsOf_(c, items) { return TYPES.reduce(function (n, t) { return n + (items[t] || 0) * c.tickets[t].seats; }, 0); }
// online dùng tối đa SO_CHO; cửa dùng SO_CHO_CUA cộng chỗ online còn thừa
function pool_(c, list) {
  var on = 0, door = 0; (list || orders_()).forEach(function (o) { if (!holds_(o)) return; if (o.status === ST.DOOR) door += seatsOf_(c, o.items); else on += seatsOf_(c, o.items); });
  var total = c.capSeats + c.doorSeats;
  return { cap: c.capSeats, taken: on, left: Math.max(0, Math.min(c.capSeats - on, total - on - door)), doorCap: c.doorSeats, doorTaken: door, doorLeft: Math.max(0, total - on - door) };
}
function stats_(c, list, door) {
  var p = pool_(c, list), left = door ? p.doorLeft : p.left, s = {};
  TYPES.forEach(function (t) { var x = c.tickets[t]; s[t] = { name: x.name, price: x.price, door: x.door, full: x.full, seats: x.seats, pay: x.pay, tag: x.tag, perk: x.perk, desc: x.desc, left: Math.floor(left / x.seats) }; });
  return s;
}
function maxes_(c) { var m = {}; TYPES.forEach(function (t) { m[t] = c.tickets[t].max; }); return m; }
function total_(c, items, door) { return TYPES.reduce(function (s, t) { return s + (items[t] || 0) * (door ? c.tickets[t].door : c.tickets[t].price); }, 0); }
function clean_(c, items) { var r = {}, n = 0; TYPES.forEach(function (t) { r[t] = Math.max(0, Math.min(c.tickets[t].max, parseInt(items && items[t], 10) || 0)); n += r[t]; }); return n ? r : null; }
function safe_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function nguon_(v) { return safe_(String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, 100)); } // khách tới từ đâu, do trang đặt vé đoán (assets/js/nguon.js)
function rid_() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = 'CD-'; for (var i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
function tok_() { return Utilities.getUuid().replace(/-/g, ''); }
function fmt_(d) { return d ? Utilities.formatDate(new Date(d), 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM') : ''; }

function tickets_() {
  var sh = sheet_('Vé'), v = sh.getDataRange().getValues(), list = [];
  for (var i = 1; i < v.length; i++) { var r = v[i]; if (!r[0]) continue; list.push({ row: i + 1, id: r[0], order: r[1], type: r[2], label: r[3], name: r[4], status: r[5], token: r[6], checkinAt: r[7], perk: r[9] || '' }); }
  return list;
}
function tOut_(k, withTok) { var o = { id: k.id, order: k.order, type: k.type, label: k.label, perk: k.perk || '', name: k.name, status: k.status, checkinAt: fmt_(k.checkinAt) }; if (withTok) o.token = k.token; return o; }

/* ───────────── khách ───────────── */
function info_(p) {
  var c = cfg_();
  var list = orders_();
  return { ok: true, tickets: stats_(c, list), seats: pool_(c, list), online: Date.now() < c.close, closesAt: new Date(c.close).toISOString(), maxPerOrder: maxes_(c), holdHours: c.hold, bank: c.bank,
    momo: momoOpen_(c, p && p.momotest) ? { sandbox: momoKeys_().sandbox } : null, lookup: true, serverTime: new Date().toISOString() };
}

function create_(p) { return idem_(p, JSON.stringify([p.items, p.buyer]), function () { return make_(p); }); }
function make_(p) {
  var c = cfg_(), b = p.buyer || {}, en = p.lang === 'en';
  if (Date.now() >= c.close) return { ok: false, code: 'CLOSED', error: 'Cổng đặt vé online đã đóng. Hẹn bạn ở cửa nhé.' };
  var items = clean_(c, p.items);
  if (!items) return { ok: false, code: 'EMPTY', error: 'Bạn chọn ít nhất một vé giúp chúng mình.' };
  var name = String(b.name || '').trim().slice(0, 80), phone = String(b.phone || '').replace(/[^\d+]/g, '').slice(0, 16), email = String(b.email || '').trim().slice(0, 120);
  if (name.length < 2 || phone.length < 9 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, code: 'INPUT', error: 'Thông tin người đặt chưa đủ.' };
  var list = orders_(), pl = pool_(c, list);
  if (seatsOf_(c, items) > pl.left) return { ok: false, code: 'FULL', tickets: stats_(c, list), seats: pl, error: 'Nhà chỉ còn ' + pl.left + ' chỗ. Bạn chỉnh lại số lượng giúp nhé.' };
  var ids = {}; list.forEach(function (o) { ids[o.id] = 1; });
  var id; do { id = rid_(); } while (ids[id]);
  var now = new Date(), hold = new Date(Math.min(now.getTime() + c.hold * 36e5, c.close + 3 * 36e5)), amount = total_(c, items);
  sheet_('Đơn').appendRow([id, now, safe_(name), "'" + phone, safe_(email), safe_(String(b.note || '').slice(0, 300)), items.ve, items.nhom4, items.nhom6, amount, ST.WAIT, hold, '', '', '', '', '', '', en ? 'en' : '', nguon_(p.src)]);
  if (en) { var hd = sheet_('Đơn').getRange(1, 19); if (!hd.getValue()) hd.setValue('Ngôn ngữ'); } // Sheet cũ chưa có tiêu đề cột này
  var hn = sheet_('Đơn').getRange(1, 20); if (!hn.getValue()) hn.setValue('Nguồn khách');
  return { ok: true, orderId: id, amount: amount, transferNote: id.replace('-', ''), holdUntil: hold.toISOString(), items: items, bank: c.bank };
}

function paid_(p) {
  var o = findOrder_(p.orderId);
  if (!o) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy đơn' };
  if (oStatus_(o) === ST.CANCEL) return { ok: false, code: 'EXPIRED', error: 'Đơn đã quá hạn giữ chỗ.' };
  if (o.status === ST.WAIT) { var sh = sheet_('Đơn'); sh.getRange(o.row, 11).setValue(ST.SENT); sh.getRange(o.row, 13).setValue(new Date()); notify_(o); }
  return { ok: true, status: o.status === ST.WAIT ? ST.SENT : o.status };
}

// email cho quán (EMAIL_BAO, trống = chủ Sheet, "không" = tắt)
function alert_(subject, body) {
  var c = cfg_(); if (/^(không|khong|no|off)$/i.test(c.notify)) return;
  try {
    var to = c.notify || Session.getEffectiveUser().getEmail(); if (!to) return;
    MailApp.sendEmail({ to: to, subject: subject, body: body + '\n' + book_().getUrl(), name: 'Countdown 2027' });
  } catch (e) { console.error(e); }
}
function notify_(o) {
  var c = cfg_(); if (/^(không|khong|no|off)$/i.test(c.notify)) return;
  try {
    var to = c.notify || Session.getEffectiveUser().getEmail(); if (!to) return;
    var what = TYPES.filter(function (t) { return o.items[t]; }).map(function (t) { return o.items[t] + ' × ' + c.tickets[t].name; }).join(', ');
    MailApp.sendEmail({ to: to, subject: 'Countdown: ' + o.id + ' báo đã chuyển ' + o.total.toLocaleString('vi-VN') + 'đ',
      body: o.name + ' (' + o.phone + ') báo đã chuyển khoản ' + o.total + 'đ cho đơn ' + o.id + ': ' + what + '.\nNội dung chuyển khoản cần tìm: ' + o.id.replace('-', '') +
        '\nTiền về đúng thì mở Google Sheet, tab Đơn, đổi Trạng thái thành "Đã xác nhận".\n' + book_().getUrl(), name: 'Countdown 2027' });
  } catch (e) { console.error(e); }
}

function status_(p) {
  var o = findOrder_(p.orderId), c = cfg_();
  if (!o) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy đơn' };
  var r = { ok: true, orderId: o.id, status: oStatus_(o), expired: o.status === ST.WAIT && oStatus_(o) === ST.CANCEL, holdUntil: o.hold ? new Date(o.hold).toISOString() : '', amount: o.total, items: o.items, bank: c.bank };
  if (o.status === ST.OK) r.tickets = tickets_().filter(function (k) { return k.order === o.id; }).map(function (k) { return tOut_(k, true); });
  return r;
}

function ticket_(p) {
  var t = String(p.t || '');
  if (t.length < 16) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy vé' };
  var k = tickets_().filter(function (x) { return x.token === t; })[0];
  return k ? { ok: true, ticket: tOut_(k, true), event: cfg_().event, all: p.ca ? doorAll_(k).map(function (x) { return tOut_(x, true); }) : undefined } : { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy vé' };
}

/* ───────────── tìm lại đơn qua email ─────────────
 * lookup:   khách nhập email → nếu email đó có đơn thì gửi một link mở đơn (hạn 30 phút) về chính email đó.
 *           Câu trả lời luôn giống nhau, không cho biết email nào đã đặt vé.
 * myorders: trang mở từ link gửi mã trong link lên, nhận danh sách đơn của email đó.
 * Giới hạn: mỗi email 3 lần một giờ, cả hệ thống 40 lần một giờ, và luôn chừa lại hạn mức email trong ngày cho email vé. */
var FIND = { PER_EMAIL: 3, PER_HOUR: 40, KEEP_MAIL: 30, LIVE: 1800 };
function email_(v) { return String(v || '').trim().toLowerCase().slice(0, 120); }
function lookup_(p) {
  var email = email_(p.email), en = p.lang === 'en', cache = CacheService.getScriptCache();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, code: 'EMAIL', error: 'Email chưa đúng, bạn xem lại giúp nhé.' };
  var all = 'find_h' + Math.floor(Date.now() / 36e5), n = +cache.get(all) || 0;
  if (n >= FIND.PER_HOUR || MailApp.getRemainingDailyQuota() <= FIND.KEEP_MAIL) return { ok: false, code: 'BUSY', error: 'Nhà đang nhận nhiều yêu cầu quá, bạn nhắn cho Xóm để được giúp ngay nhé.' };
  var mine = 'find_' + email, m = +cache.get(mine) || 0;
  if (m < FIND.PER_EMAIL) {
    cache.put(all, String(n + 1), 3600); cache.put(mine, String(m + 1), 3600);
    if (byEmail_(email).length) {
      var tok = tok_(); cache.put('xem_' + tok, email, FIND.LIVE);
      try { mailFind_(email, tok, en); } catch (e) { console.error(e); }
    } else Utilities.sleep(600 + Math.floor(Math.random() * 700)); // trả lời chậm như lúc có gửi email
  }
  return { ok: true, sent: true, minutes: FIND.LIVE / 60 };
}
function byEmail_(email) { return orders_().filter(function (o) { return o.status !== ST.DOOR && email && email_(o.email) === email; }); }
function myOrders_(p) {
  var t = String(p.t || ''), email = /^[a-f0-9]{32}$/i.test(t) ? CacheService.getScriptCache().get('xem_' + t) : null;
  if (!email) return { ok: false, code: 'LINK', error: 'Link đã hết hạn. Bạn nhập email để nhận link mới nhé.' };
  return { ok: true, orders: byEmail_(email).sort(function (a, b) { return new Date(b.at) - new Date(a.at); }).slice(0, 20).map(function (o) {
    return { orderId: o.id, status: oStatus_(o), amount: o.total, holdUntil: o.hold ? new Date(o.hold).toISOString() : '', at: o.at ? new Date(o.at).toISOString() : '', items: o.items };
  }) };
}
function mailFind_(email, tok, en) {
  var link = cfg_().page.replace(/\/?$/, '/') + '?xem=' + tok + (en ? '&lang=en' : ''), min = FIND.LIVE / 60;
  var h = en ? ['Hi neighbor,', 'Here is the link to your ' + 'Countdown Party 2027' + ' booking. It works for ' + min + ' minutes.', 'Open my booking', 'Not you? Just ignore this email. Nothing has changed.', 'See you soon,<br>Hanoi Neighbors']
    : ['Chào bạn,', 'Đây là link mở đơn ' + 'Countdown Party 2027' + ' của bạn. Link dùng được trong ' + min + ' phút.', 'Mở đơn của mình', 'Nếu không phải bạn yêu cầu thì cứ bỏ qua email này, không có gì thay đổi cả.', 'Hẹn gặp bạn,<br>Hanoi Neighbors'];
  MailApp.sendEmail({ to: email, subject: (en ? 'Your booking · ' : 'Mở lại đơn · ') + 'Countdown Party 2027', name: 'Hanoi Neighbors',
    htmlBody: '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1A1A18;line-height:1.6"><p>' + h[0] + '</p><p>' + h[1] + '</p><p><a href="' + link + '" style="display:inline-block;background:#1A1A18;color:#FAF7F2;padding:14px 22px;text-decoration:none;font-weight:bold">' + h[2] + '</a></p><p style="color:#57524A">' + h[3] + '</p><p>' + h[4] + '</p></div>' });
}

/* ───────────── chống đơn trùng ─────────────
 * Trang gửi kèm `key`, mã riêng của một lần đặt. Mạng rớt rồi khách bấm lại thì nhận lại đúng đơn đã tạo. */
function idem_(p, sig, make) {
  var k = String(p.key || ''); if (!/^[\w-]{16,64}$/.test(k)) return make();
  var cache = CacheService.getScriptCache(), old = cache.get('dat_' + k);
  if (old) { old = JSON.parse(old); if (old.sig === sig) return old.res; }
  var res = make();
  if (res.ok) cache.put('dat_' + k, JSON.stringify({ sig: sig, res: res }), 21600);
  return res;
}

/* ───────────── phát vé khi xác nhận ───────────── */
function onEditInstalled(e) {
  var sh = e.range.getSheet();
  if (sh.getName() === 'Cấu hình') { CacheService.getScriptCache().remove('cfg'); return; }
  if (sh.getName() !== 'Đơn') return;
  var c1 = e.range.getColumn(), c2 = e.range.getLastColumn(), st = c1 <= 11 && c2 >= 11, re = c1 <= 16 && c2 >= 16;
  if (!st && !re) return;
  for (var r = e.range.getRow(); r <= e.range.getLastRow(); r++) {
    if (r < 2) continue;
    if (st) {
      var v = sh.getRange(r, 11).getValue();
      if (v === ST.OK) confirmRow_(r, true);
      else if (v === ST.CANCEL) cancelRow_(r);
    }
    if (re && sh.getRange(r, 16).getValue() !== '') resendRow_(r);
  }
}
// gõ bất kỳ gì vào cột "Gửi lại email" của một đơn đã xác nhận → gửi lại email vé
function resendRow_(row) {
  var o = orders_().filter(function (x) { return x.row === row; })[0], cell = sheet_('Đơn').getRange(row, 16);
  if (!o || o.status !== ST.OK || !o.email) { cell.setValue('Chưa gửi: đơn chưa xác nhận hoặc thiếu email'); return; }
  mail_(o); cell.setValue('Đã gửi lại ' + fmt_(new Date()));
}
// đơn bị đổi sang "Đã huỷ": vé chưa dùng của đơn đó thành Huỷ (đổi lại "Đã xác nhận" thì vé hợp lệ lại)
function cancelRow_(row) {
  var l = LockService.getScriptLock(); l.waitLock(20000);
  try {
    var o = orders_().filter(function (x) { return x.row === row; })[0]; if (!o) return;
    var ts = sheet_('Vé');
    tickets_().forEach(function (k) { if (k.order === o.id && k.status !== TK.USED && k.status !== TK.CANCEL) ts.getRange(k.row, 6).setValue(TK.CANCEL); });
  } finally { l.releaseLock(); }
}
function confirmSelected() {
  var sh = SpreadsheetApp.getActiveSheet(); if (sh.getName() !== 'Đơn') { SpreadsheetApp.getUi().alert('Mở sheet "Đơn" và chọn các dòng cần xác nhận.'); return; }
  var rg = sh.getActiveRange(), n = 0;
  for (var r = rg.getRow(); r <= rg.getLastRow(); r++) if (r > 1 && confirmRow_(r, true)) n++;
  book_().toast('Đã xác nhận ' + n + ' đơn và gửi email vé.');
}
function resendSelected() {
  var sh = SpreadsheetApp.getActiveSheet(), rg = sh.getActiveRange(), list = orders_(), n = 0;
  for (var r = rg.getRow(); r <= rg.getLastRow(); r++) { var o = list.filter(function (x) { return x.row === r; })[0]; if (o && o.status === ST.OK) { mail_(o); n++; } }
  book_().toast('Đã gửi lại ' + n + ' email.');
}
function confirmRow_(row, sendMail) {
  var l = LockService.getScriptLock(); l.waitLock(20000);
  try { return confirmCore_(row, sendMail); } finally { l.releaseLock(); }
}
// phần việc của confirmRow_, gọi khi đã giữ khoá (luồng MoMo chạy trong withLock_)
function confirmCore_(row, sendMail) {
  var o = orders_().filter(function (x) { return x.row === row; })[0]; if (!o) return false;
  var c = cfg_(), sh = sheet_('Đơn');
  var existing = tickets_().filter(function (k) { return k.order === o.id; });
  if (existing.length) { // đã phát rồi: chỉ đảm bảo vé ở trạng thái hợp lệ
    existing.forEach(function (k) { if (k.status === TK.WAIT || k.status === TK.CANCEL) sheet_('Vé').getRange(k.row, 6).setValue(TK.OK); });
    sh.getRange(row, 11).setValue(ST.OK); return true;
  }
  sh.getRange(row, 11).setValue(ST.OK); sh.getRange(row, 14).setValue(new Date());
  var rows = [], n = 0;
  TYPES.forEach(function (t) {
    var x = c.tickets[t];
    for (var u = 0; u < (o.items[t] || 0); u++) for (var s = 0; s < x.seats; s++) {
      n++; rows.push([o.id + '-' + n, o.id, t, label_(x, o.items[t], u, s), safe_(o.name), TK.OK, tok_(), '', '', s === 0 ? x.perk : '']);
    }
  });
  if (rows.length) { var ts = sheet_('Vé'); ts.getRange(ts.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows); }
  SpreadsheetApp.flush();
  if (sendMail) mail_(o);
  return true;
}
function label_(x, units, u, s) { return x.seats > 1 ? x.name + (units > 1 ? ' #' + (u + 1) : '') + ' · khách ' + (s + 1) + '/' + x.seats : x.name; }
function html_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
// nhãn vé trong Sheet luôn là tiếng Việt; email tiếng Anh đổi lại cho khách đọc
function labelEn_(k, x) { var m = /^.*?( #\d+)? · khách (\d+)\/(\d+)$/.exec(k.label); return m ? 'Group of ' + m[3] + (m[1] || '') + ' · guest ' + m[2] + '/' + m[3] : x && x.seats === 1 ? 'Single ticket' : k.label; }
function mail_(o) {
  if (!o.email) return;
  var c = cfg_(), en = o.lang === 'en', list = tickets_().filter(function (k) { return k.order === o.id; });
  var base = c.page.replace(/\/?$/, '/'), ev = (en && c.eventEn) || c.event;
  var links = list.map(function (k) { return '<li style="margin:6px 0"><a href="' + base + 've.html?t=' + k.token + (en ? '&lang=en' : '') + '" style="color:#B85C38;font-weight:bold">' + html_(en ? labelEn_(k, c.tickets[k.type]) : k.label) + '</a> · ' + k.id + (k.perk ? (en ? ' · with ' + html_(k.perk) + ' on the house' : ' · kèm ' + html_(k.perk) + ' nhà mời') : '') + '</li>'; }).join('');
  var T = en ? { eye: 'HANOI NEIGHBORS · NEW YEAR\'S EVE', hi: 'Hi ' + html_(o.name) + ',', got: 'We have received your transfer for booking <b>' + o.id + '</b>. Here are your tickets, one QR code per person:',
      when: 'When', where: 'Where', use: 'Send each ticket link to the person it is for, or have them open when you reach the door.', bye: 'See you on the last night of the year. Make yourself at home!<br>Your neighbors at Hanoi Neighbors', sub: 'Your Countdown Party 2027 tickets · booking ' + o.id }
    : { eye: 'HANOI NEIGHBORS · GIAO THỪA', hi: 'Chào ' + html_(o.name) + ',', got: 'Chúng mình đã nhận được chuyển khoản cho đơn <b>' + o.id + '</b>. Vé của bạn đây, mỗi người một mã QR:',
      when: 'Khi nào', where: 'Ở đâu', use: 'Bạn chuyển link vé cho từng người đi cùng, hoặc mở sẵn ở cửa là được.', bye: 'Hẹn bạn đêm cuối năm. Tự nhiên như ở nhà nhé!<br>Hàng xóm Hanoi Neighbors', sub: 'Vé Countdown Party 2027 · đơn ' + o.id };
  var html = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1A1A18">' +
    '<p style="letter-spacing:3px;color:#9b7a4a;font-size:12px">' + T.eye + '</p>' +
    '<h1 style="font-family:Arial Black,Arial,sans-serif;margin:4px 0 16px;color:#e2321f">A HUG THROUGH THE YEAR</h1>' +
    '<p>' + T.hi + '</p><p>' + T.got + '</p>' +
    '<ul>' + links + '</ul>' +
    '<p><b>' + T.when + ':</b> ' + html_(ev.when) + '<br><b>' + T.where + ':</b> ' + html_(ev.where) + '</p>' +
    '<p>' + T.use + '</p>' +
    '<p>' + T.bye + '</p></div>';
  MailApp.sendEmail({ to: o.email, subject: T.sub, htmlBody: html, name: 'Hanoi Neighbors' });
}

/* ───────────── nhân viên cửa ───────────── */
function staff_(p) {
  var c = cfg_(), pin = String(p.pin || '').trim(), admin = !!(pin && c.adminPin && pin === c.adminPin);
  if (!pin || !c.pin || (pin !== c.pin && !admin)) return { ok: false, code: 'PIN', error: 'Sai mã PIN' };
  var who = String(p.staff || '').slice(0, 40);
  switch (p.op) {
    case 'login': return { ok: true, admin: admin };
    case 'scan': case 'checkin': return withLock_(function () {
      var raw = String(p.code || ''), link = /\/ve\.html\?(?:.*&)?t=([a-f0-9]{32})\b/.exec(raw), code = link ? link[1] : raw.replace(/^CD27:/, ''), list = tickets_();
      var k = list.filter(function (x) { return p.op === 'scan' ? (code.length >= 16 && x.token === code) : x.id === p.id; })[0];
      if (!k) return { ok: true, result: 'notfound' };
      if (k.status === TK.USED) return { ok: true, result: 'used', ticket: tOut_(k) };
      if (k.status === TK.CANCEL) return { ok: true, result: 'cancelled', ticket: tOut_(k) };
      if (k.status === TK.WAIT) return { ok: true, result: 'pending', ticket: tOut_(k) };
      var now = new Date(); sheet_('Vé').getRange(k.row, 6, 1, 4).setValues([[TK.USED, k.token, now, who]]);
      k.status = TK.USED; k.checkinAt = now;
      return { ok: true, result: 'ok', ticket: tOut_(k) };
    });
    case 'search': {
      var q = plain_(p.q); if (q.length < 2) return { ok: true, items: [] };
      var om = {}; orders_().forEach(function (o) { om[o.id] = o; });
      return { ok: true, items: tickets_().filter(function (x) { var o = om[x.order] || {}; return plain_([x.id, x.name, o.phone, o.email].join(' ')).indexOf(q) >= 0; })
        .slice(0, 40).map(function (x) { var t = tOut_(x); t.phone = (om[x.order] || {}).phone; return t; }) };
    }
    case 'door': return withLock_(function () { return door_(c, p, who); });
    case 'doorList': return { ok: true, orders: doorList_() };
    case 'doorIn': return withLock_(function () {
      var o = findOrder_(p.orderId); if (!o || o.status !== ST.DOOR) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy đơn bán tại cửa này. Có thể đơn đã bị huỷ trong Sheet.' };
      var at = new Date(), n = 0, sh = sheet_('Vé'), ks = tickets_().filter(function (k) { return k.order === o.id; });
      ks.forEach(function (k) { if (k.status !== TK.OK) return; sh.getRange(k.row, 6, 1, 4).setValues([[TK.USED, k.token, at, who]]); k.status = TK.USED; k.checkinAt = at; n++; });
      return { ok: true, entered: n, order: doorOut_(o, ks) };
    });
    case 'stats': {
      var list = orders_(), om2 = {}, d = { sold: 0, inside: 0, pending: 0, door: 0, revenue: 0 };
      list.forEach(function (o) { om2[o.id] = o; if (o.status === ST.OK || o.status === ST.DOOR) d.revenue += o.total; if (o.status === ST.SENT || (o.status === ST.WAIT && o.hold > Date.now())) d.pending++; });
      d.perks = 0;
      tickets_().forEach(function (x) { if (x.perk && (x.status === TK.OK || x.status === TK.USED)) d.perks++; if (x.status === TK.OK || x.status === TK.USED) d.sold++; if (x.status === TK.USED) d.inside++; if ((om2[x.order] || {}).status === ST.DOOR) d.door++; });
      return { ok: true, tickets: stats_(c, list, true), seats: pool_(c, list), detail: d, doorQr: true, bank: c.bank, maxPerOrder: maxes_(c) };
    }
  }
  return { ok: false, error: 'Không rõ thao tác' };
}

/* ───────────── bán vé tại cửa ─────────────
 * Tab Bán vé ở checkin.html gửi: id (mã đơn trang tự tạo, cũng là nội dung chuyển khoản), items, pay ('tm' tiền mặt, 'ck' chuyển khoản), qr: 1.
 * Vé phát ra ở trạng thái "Hợp lệ" để quét ở cửa như vé đặt trước. Không có qr: 1 (trang cũ) thì vé tính là đã vào luôn.
 * Mạng rớt rồi bấm lại với cùng id: trả về đúng đơn đã ghi, không bán hai lần. */
var PAY = { tm: 'Tiền mặt', ck: 'Chuyển khoản' };
function door_(c, p, who) {
  var items = clean_(c, p.items); if (!items) return { ok: false, error: 'Chọn số vé' };
  var list = orders_(), by = {}; list.forEach(function (o) { by[o.id] = o; });
  var id = /^CD-[A-HJ-NP-Z2-9]{6}$/.test(String(p.id || '')) ? String(p.id) : '', o = by[id];
  if (o && !(o.status === ST.DOOR && JSON.stringify(o.items) === JSON.stringify(items))) o = id = '';
  if (!o) {
    if (seatsOf_(c, items) > pool_(c, list).doorLeft) return { ok: false, code: 'FULL', tickets: stats_(c, list, true), seats: pool_(c, list), error: 'Không còn đủ chỗ cho số vé này.' };
    if (!id) do { id = rid_(); } while (by[id]);
    var at = new Date(), name = String(p.name || '').trim().slice(0, 80) || 'Khách tại cửa';
    var memo = PAY[p.pay] ? PAY[p.pay] + (p.pay === 'ck' ? ' · nội dung ' + (String(p.id || id)).replace(/[^A-Z0-9]/g, '').slice(0, 12) : '') : '';
    sheet_('Đơn').appendRow([id, at, safe_(name), "'" + String(p.phone || '').replace(/[^\d+]/g, '').slice(0, 15), '', safe_('Bán tại cửa bởi ' + who), items.ve, items.nhom4, items.nhom6, total_(c, items, true), ST.DOOR, '', '', at, memo]);
    SpreadsheetApp.flush();
    o = findOrder_(id);
  }
  var ks = tickets_().filter(function (k) { return k.order === o.id; });
  if (!ks.length) {
    var rows = [], n = 0, now = new Date(), used = !p.qr;
    TYPES.forEach(function (t) { var x = c.tickets[t]; for (var u = 0; u < items[t]; u++) for (var k = 0; k < x.seats; k++) { n++; rows.push([o.id + '-' + n, o.id, t, label_(x, items[t], u, k), safe_(o.name), used ? TK.USED : TK.OK, tok_(), used ? now : '', used ? who : '', k === 0 ? x.perk : '']); } });
    var ts = sheet_('Vé'); ts.getRange(ts.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    SpreadsheetApp.flush();
    ks = tickets_().filter(function (k) { return k.order === o.id; });
  }
  return { ok: true, orderId: o.id, total: o.total, order: doorOut_(o, ks), seats: pool_(c) };
}
function doorOut_(o, ks) {
  var by = /^Bán tại cửa bởi (.*)$/.exec(String(o.note || ''));
  return { orderId: o.id, at: o.at ? new Date(o.at).toISOString() : '', name: o.name, phone: o.phone, total: o.total, items: o.items, by: by ? by[1] : '',
    pay: o.memo.indexOf(PAY.tm) === 0 ? 'tm' : o.memo.indexOf(PAY.ck) === 0 ? 'ck' : '', tickets: ks.map(function (k) { return tOut_(k, true); }) };
}
function doorList_() {
  var m = {}; tickets_().forEach(function (k) { (m[k.order] = m[k.order] || []).push(k); });
  return orders_().filter(function (o) { return o.status === ST.DOOR; }).reverse().map(function (o) { return doorOut_(o, m[o.id] || []); });
}
// khách mua nhiều vé tại cửa: một link mở được mọi vé của đơn. Chỉ áp dụng cho đơn bán tại cửa, đơn đặt trước vẫn mỗi vé một link.
function doorAll_(k) {
  var o = findOrder_(k.order); if (!o || o.status !== ST.DOOR) return [k];
  return tickets_().filter(function (x) { return x.order === k.order && x.status !== TK.CANCEL; });
}
function plain_(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); }

/* ───────────── thanh toán MoMo (cổng thanh toán, ví MoMo) ─────────────
 * Luồng: khách bấm "Trả bằng MoMo" → momoCreate_ gọi MoMo tạo giao dịch đúng số tiền của đơn trong Sheet → khách trả trong app MoMo
 * → MoMo gọi IPN về Web app (momoIpn_, có kiểm chữ ký) và đưa khách về trang (trang gọi momoCheck_, hỏi thẳng MoMo).
 * Hai đường đều dẫn tới momoPaid_: ghi cột MoMo, tự xác nhận đơn, phát vé, gửi email. Gọi lặp không phát vé hai lần.
 * Tài liệu: developers.momo.vn/v3/docs/payment/api/wallet/onetime, …/payment-api/query, …/result-handling/notification */
var MOMO_COL = 17, MOMO_TRIES_COL = 18;
function momoKeys_() {
  var p = PropertiesService.getScriptProperties(), g = function (k) { return String(p.getProperty(k) || '').trim(); };
  var env = g('MOMO_ENV').toLowerCase() === 'production' ? 'production' : 'sandbox';
  var k = { partner: g('MOMO_PARTNER_CODE'), access: g('MOMO_ACCESS_KEY'), secret: g('MOMO_SECRET_KEY'), env: env, sandbox: env !== 'production',
    host: env === 'production' ? 'https://payment.momo.vn' : 'https://test-payment.momo.vn', webapp: g('WEBAPP_URL') };
  k.ok = !!(k.partner && k.access && k.secret && k.webapp);
  return k;
}
// nút MoMo chỉ mở khi: Sheet ghi MOMO = bật, đủ khoá; nếu đang sandbox thì phải kèm đúng mã thử (khách thường không trả bằng tiền thử được)
function momoOpen_(c, test) {
  if (!c.momo) return false;
  var k = momoKeys_(); if (!k.ok) return false;
  return !k.sandbox || (!!c.momoTest && String(test || '') === c.momoTest);
}
function hmac_(raw, secret) {
  return Utilities.computeHmacSha256Signature(raw, secret, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function momoPost_(k, path, body) {
  var res = UrlFetchApp.fetch(k.host + path, { method: 'post', contentType: 'application/json; charset=UTF-8', payload: JSON.stringify(body), muteHttpExceptions: true });
  try { return JSON.parse(res.getContentText()); } catch (e) { return { resultCode: -1, message: 'HTTP ' + res.getResponseCode() }; }
}
function momoBase_(momoOrderId) { var m = /^(CD-[A-Z0-9]{6})-M[A-Z0-9]+$/.exec(String(momoOrderId || '')); return m ? m[1] : ''; }
function vnd_(n) { return Number(n || 0).toLocaleString('vi-VN') + 'đ'; }

function momoCreate_(p) {
  var c = cfg_();
  if (!momoOpen_(c, p.momotest)) return { ok: false, code: 'OFF', error: 'Thanh toán MoMo đang tạm đóng, bạn chuyển khoản ngân hàng giúp chúng mình nhé.' };
  var o = findOrder_(p.orderId);
  if (!o || o.status === ST.DOOR) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy đơn' };
  var st = oStatus_(o);
  if (st === ST.OK) return { ok: false, code: 'PAID', error: 'Đơn này đã xác nhận rồi.' };
  if (st === ST.CANCEL) return { ok: false, code: 'EXPIRED', error: 'Đơn đã quá hạn giữ chỗ.' };
  if (o.total < 1000 || o.total > 50000000) return { ok: false, error: 'Số tiền ngoài hạn mức MoMo, bạn chuyển khoản ngân hàng giúp nhé.' };
  var k = momoKeys_(), mid = o.id + '-M' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase(); // mỗi lần tạo một mã mới (MoMo cấm trùng)
  var redirect = c.page + (c.page.indexOf('?') >= 0 ? '&' : '?') + 'order=' + encodeURIComponent(o.id) + '&momo=1';
  var ipn = k.webapp + (k.webapp.indexOf('?') >= 0 ? '&' : '?') + 'action=momoIpn';
  var info = 'Ve Countdown 2027 ' + o.id, extra = '', type = 'captureWallet';
  var raw = 'accessKey=' + k.access + '&amount=' + o.total + '&extraData=' + extra + '&ipnUrl=' + ipn + '&orderId=' + mid + '&orderInfo=' + info +
    '&partnerCode=' + k.partner + '&redirectUrl=' + redirect + '&requestId=' + mid + '&requestType=' + type;
  var j = momoPost_(k, '/v2/gateway/api/create', { partnerCode: k.partner, requestType: type, ipnUrl: ipn, redirectUrl: redirect, orderId: mid, amount: o.total,
    orderInfo: info, requestId: mid, extraData: extra, lang: 'vi', autoCapture: true, signature: hmac_(raw, k.secret) });
  if (j.resultCode !== 0 || !j.payUrl) {
    console.error('MoMo create ' + mid + ': ' + j.resultCode + ' ' + j.message);
    return { ok: false, error: 'MoMo chưa tạo được giao dịch (' + (j.message || j.resultCode) + '). Bạn thử lại hoặc chuyển khoản ngân hàng nhé.' };
  }
  var tries = o.tries ? o.tries.split(',') : []; tries.push(mid);
  sheet_('Đơn').getRange(o.row, MOMO_TRIES_COL).setValue(tries.slice(-5).join(','));
  return { ok: true, payUrl: j.payUrl, deeplink: j.deeplink || '', momoOrderId: mid };
}

// khách quay lại từ MoMo (hoặc trang đang chờ): hỏi thẳng MoMo trạng thái các lần thử của đơn, rồi trả về như status_
function momoCheck_(p) {
  var o = findOrder_(p.orderId), last = null;
  if (!o) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy đơn' };
  if (o.status !== ST.OK && o.tries) last = momoSync_(o);
  var r = status_(p);
  if (last) r.momo = { resultCode: last.resultCode, message: last.message || '' };
  return r;
}
function momoSync_(o) {
  var k = momoKeys_(); if (!k.partner || !k.access || !k.secret) return null;
  var tries = o.tries.split(',').filter(String).reverse().slice(0, 3), last = null;
  for (var i = 0; i < tries.length; i++) {
    var mid = tries[i], rq = mid + 'Q' + Date.now().toString(36).toUpperCase();
    var j = momoPost_(k, '/v2/gateway/api/query', { partnerCode: k.partner, requestId: rq, orderId: mid, lang: 'vi',
      signature: hmac_('accessKey=' + k.access + '&orderId=' + mid + '&partnerCode=' + k.partner + '&requestId=' + rq, k.secret) });
    if (!last) last = j;
    if (j.resultCode === 0 && j.partnerCode === k.partner && j.orderId === mid) {
      if (+j.amount !== o.total) { momoMismatch_(o, mid, j.transId, j.amount); return j; }
      momoPaid_(o, { mid: mid, transId: j.transId, amount: +j.amount, sandbox: k.sandbox });
      return j;
    }
  }
  return last;
}

// MoMo gọi về server-to-server. Chỉ tin khi chữ ký đúng, đúng partnerCode, đúng mã thử của đơn và đúng số tiền.
function momoIpn_(p) {
  var k = momoKeys_(); if (!k.partner || !k.secret) return;
  var raw = 'accessKey=' + k.access + '&amount=' + p.amount + '&extraData=' + (p.extraData || '') + '&message=' + p.message + '&orderId=' + p.orderId +
    '&orderInfo=' + p.orderInfo + '&orderType=' + p.orderType + '&partnerCode=' + p.partnerCode + '&payType=' + p.payType + '&requestId=' + p.requestId +
    '&responseTime=' + p.responseTime + '&resultCode=' + p.resultCode + '&transId=' + p.transId;
  if (hmac_(raw, k.secret) !== String(p.signature)) { console.error('MoMo IPN sai chữ ký ' + p.orderId); return; }
  if (p.partnerCode !== k.partner || +p.resultCode !== 0) return;
  var base = momoBase_(p.orderId); if (!base) return;
  withLock_(function () {
    var o = findOrder_(base);
    if (!o || o.tries.split(',').indexOf(String(p.orderId)) < 0) { console.error('MoMo IPN không khớp đơn ' + p.orderId); return; }
    if (+p.amount !== o.total) { momoMismatch_(o, p.orderId, p.transId, p.amount); return; }
    momoPaid_(o, { mid: p.orderId, transId: p.transId, amount: +p.amount, sandbox: k.sandbox });
  });
}

// đã chắc chắn nhận tiền MoMo cho đơn o (đang giữ khoá). Gọi lặp an toàn.
function momoPaid_(o, x) {
  var sh = sheet_('Đơn'), tag = 'mã GD ' + x.transId;
  if (o.momo.indexOf(tag) >= 0) return;
  sh.getRange(o.row, MOMO_COL).setValue('Đã trả ' + vnd_(x.amount) + ' · ' + tag + ' · ' + fmt_(new Date()) + (x.sandbox ? ' · THỬ (sandbox)' : ''));
  if (!sh.getRange(o.row, 13).getValue()) sh.getRange(o.row, 13).setValue(new Date());
  var st = oStatus_(o), c = cfg_();
  if (st === ST.WAIT || st === ST.SENT) { confirmCore_(o.row, true); return; }
  if (st === ST.CANCEL && o.status === ST.WAIT && seatsOf_(c, o.items) <= pool_(c).left) { confirmCore_(o.row, true); return; } // quá hạn giữ chỗ nhưng còn chỗ
  var why = st === ST.OK ? 'Đơn đã xác nhận trước đó (có thể khách trả hai lần)' : 'Đơn đã huỷ hoặc hết chỗ';
  sh.getRange(o.row, 15).setValue(safe_(why + ': MoMo đã nhận ' + vnd_(x.amount) + ', cần liên hệ khách và hoàn tiền trên MoMo Business.'));
  alert_('Countdown: ' + o.id + ' trả MoMo cần xử lý', why + '. MoMo đã nhận ' + vnd_(x.amount) + ' (' + tag + ') cho đơn ' + o.id + ' của ' + o.name + ' (' + o.phone + ').\nCần liên hệ khách, hoàn tiền trên MoMo Business nếu không còn chỗ.');
}
function momoMismatch_(o, mid, transId, amount) {
  var sh = sheet_('Đơn'), tag = 'mã GD ' + transId;
  if (o.momo.indexOf(tag) >= 0) return;
  sh.getRange(o.row, MOMO_COL).setValue('Lệch tiền: MoMo ' + vnd_(amount) + ', đơn ' + vnd_(o.total) + ' · ' + tag);
  alert_('Countdown: ' + o.id + ' trả MoMo lệch tiền', 'MoMo báo ' + vnd_(amount) + ' cho đơn ' + o.id + ' (' + mid + '), đơn cần ' + vnd_(o.total) + '. Đơn chưa được xác nhận tự động, quán kiểm tra giúp.');
}
// menu: hỏi lại MoMo cho các đơn đang chọn (khi khách báo đã trả mà vé chưa hiện)
function momoCheckSelected() {
  var sh = SpreadsheetApp.getActiveSheet(); if (sh.getName() !== 'Đơn') { SpreadsheetApp.getUi().alert('Mở tab "Đơn" và chọn các dòng cần kiểm tra.'); return; }
  var rg = sh.getActiveRange(), n = 0;
  withLock_(function () {
    orders_().forEach(function (o) { if (o.row >= rg.getRow() && o.row <= rg.getLastRow() && o.tries && o.status !== ST.OK) { var j = momoSync_(o); if (j && j.resultCode === 0) n++; } });
  });
  book_().toast(n ? 'MoMo đã nhận tiền cho ' + n + ' đơn, đã xác nhận.' : 'MoMo chưa ghi nhận thanh toán nào cho các đơn đang chọn.');
}
