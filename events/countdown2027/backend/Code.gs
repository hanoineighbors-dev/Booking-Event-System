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
 */

var TYPES = ['ve', 'nhom4', 'nhom6'];
var ST = { WAIT: 'Chờ chuyển khoản', SENT: 'Khách báo đã chuyển', OK: 'Đã xác nhận', CANCEL: 'Đã huỷ', DOOR: 'Bán tại cửa' };
var TK = { WAIT: 'Chờ', OK: 'Hợp lệ', USED: 'Đã dùng', CANCEL: 'Huỷ' };
var ORDER_COLS = ['Mã đơn', 'Thời gian', 'Họ tên', 'Điện thoại', 'Email', 'Lời nhắn', 'Vé lẻ', 'Nhóm 4', 'Nhóm 6', 'Tổng tiền', 'Trạng thái', 'Giữ chỗ tới', 'Khách báo chuyển lúc', 'Xác nhận lúc', 'Ghi chú nội bộ', 'Gửi lại email (gõ x)'];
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
  ['LINK_TRANG', 'https://hanoineighbors.com/events/countdown2027/', 'Địa chỉ trang đặt vé (để tạo link vé trong email)'],
  ['TEN_SU_KIEN', 'Countdown Party 2027 · A Hug Through The Year', ''],
  ['KHI_NAO', 'Thứ Năm 31.12.2026 · Mở cửa 20:30', ''],
  ['O_DAU', 'Sincerely, Hanoi Neighbors · Tầng 6, 131 Hoàng Cầu, Hà Nội', '']
];

/* ───────────── menu & cài đặt ───────────── */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Countdown 2027')
    .addItem('Xác nhận các đơn đang chọn', 'confirmSelected')
    .addItem('Gửi lại email vé cho đơn đang chọn', 'resendSelected')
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
  else if (!o.getRange(1, 16).getValue()) o.getRange(1, 16).setValue(ORDER_COLS[15]).setFontWeight('bold');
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
    pin: String(m.PIN || '').trim(), adminPin: String(m.PIN_QUAN_LY || '').trim(), notify: String(m.EMAIL_BAO || '').trim(),
    page: String(m.LINK_TRANG || ''), event: { name: m.TEN_SU_KIEN, when: m.KHI_NAO, where: m.O_DAU }
  };
  cache.put('cfg', JSON.stringify(c), 60);
  return c;
}

/* ───────────── web app ───────────── */
function doGet(e) { return out_(route_(e.parameter || {})); }
function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'Dữ liệu không đọc được' }); }
  return out_(route_(p));
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function route_(p) {
  try {
    switch (p.action || 'stats') {
      case 'stats': return info_();
      case 'create': return withLock_(function () { return create_(p); });
      case 'paid': return withLock_(function () { return paid_(p); });
      case 'status': return status_(p);
      case 'ticket': return ticket_(p);
      case 'staff': return staff_(p);
    }
    return { ok: false, error: 'Không rõ yêu cầu' };
  } catch (err) {
    console.error(err);
    return { ok: false, error: 'Hệ thống đang bận, bạn thử lại sau ít phút nhé.' };
  }
}
function withLock_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(20000)) return { ok: false, error: 'Đang đông người đặt, bạn thử lại sau vài giây nhé.' };
  try { return fn(); } finally { l.releaseLock(); }
}

/* ───────────── dữ liệu ───────────── */
function orders_() {
  var sh = sheet_('Đơn'), v = sh.getDataRange().getValues(), list = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i]; if (!r[0]) continue;
    list.push({ row: i + 1, id: String(r[0]), at: r[1], name: r[2], phone: String(r[3]), email: r[4], note: r[5], items: { ve: +r[6] || 0, nhom4: +r[7] || 0, nhom6: +r[8] || 0 },
      total: +r[9] || 0, status: r[10], hold: r[11] ? new Date(r[11]).getTime() : 0 });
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
function info_() {
  var c = cfg_();
  var list = orders_();
  return { ok: true, tickets: stats_(c, list), seats: pool_(c, list), online: Date.now() < c.close, closesAt: new Date(c.close).toISOString(), maxPerOrder: maxes_(c), holdHours: c.hold, bank: c.bank, serverTime: new Date().toISOString() };
}

function create_(p) {
  var c = cfg_(), b = p.buyer || {};
  if (Date.now() >= c.close) return { ok: false, code: 'CLOSED', error: 'Cổng đặt vé online đã đóng. Hẹn bạn ở cửa nhé.' };
  var items = clean_(c, p.items);
  if (!items) return { ok: false, error: 'Bạn chọn ít nhất một vé giúp chúng mình.' };
  var name = String(b.name || '').trim().slice(0, 80), phone = String(b.phone || '').replace(/[^\d+]/g, '').slice(0, 15), email = String(b.email || '').trim().slice(0, 120);
  if (name.length < 2 || phone.length < 9 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'Thông tin người đặt chưa đủ.' };
  var list = orders_(), pl = pool_(c, list);
  if (seatsOf_(c, items) > pl.left) return { ok: false, code: 'FULL', tickets: stats_(c, list), seats: pl, error: 'Nhà chỉ còn ' + pl.left + ' chỗ. Bạn chỉnh lại số lượng giúp nhé.' };
  var ids = {}; list.forEach(function (o) { ids[o.id] = 1; });
  var id; do { id = rid_(); } while (ids[id]);
  var now = new Date(), hold = new Date(Math.min(now.getTime() + c.hold * 36e5, c.close + 3 * 36e5)), amount = total_(c, items);
  sheet_('Đơn').appendRow([id, now, safe_(name), "'" + phone, safe_(email), safe_(String(b.note || '').slice(0, 300)), items.ve, items.nhom4, items.nhom6, amount, ST.WAIT, hold, '', '', '']);
  return { ok: true, orderId: id, amount: amount, transferNote: id.replace('-', ''), holdUntil: hold.toISOString(), items: items, bank: c.bank };
}

function paid_(p) {
  var o = findOrder_(p.orderId);
  if (!o) return { ok: false, error: 'Không tìm thấy đơn' };
  if (oStatus_(o) === ST.CANCEL) return { ok: false, code: 'EXPIRED', error: 'Đơn đã quá hạn giữ chỗ.' };
  if (o.status === ST.WAIT) { var sh = sheet_('Đơn'); sh.getRange(o.row, 11).setValue(ST.SENT); sh.getRange(o.row, 13).setValue(new Date()); notify_(o); }
  return { ok: true, status: o.status === ST.WAIT ? ST.SENT : o.status };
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
  if (!o) return { ok: false, error: 'Không tìm thấy đơn' };
  var r = { ok: true, orderId: o.id, status: oStatus_(o), holdUntil: o.hold ? new Date(o.hold).toISOString() : '', amount: o.total, items: o.items, bank: c.bank };
  if (o.status === ST.OK) r.tickets = tickets_().filter(function (k) { return k.order === o.id; }).map(function (k) { return tOut_(k, true); });
  return r;
}

function ticket_(p) {
  var t = String(p.t || '');
  if (t.length < 16) return { ok: false, error: 'Không tìm thấy vé' };
  var k = tickets_().filter(function (x) { return x.token === t; })[0];
  return k ? { ok: true, ticket: tOut_(k, true), event: cfg_().event } : { ok: false, error: 'Không tìm thấy vé' };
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
  try {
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
  } finally { l.releaseLock(); }
}
function label_(x, units, u, s) { return x.seats > 1 ? x.name + (units > 1 ? ' #' + (u + 1) : '') + ' · khách ' + (s + 1) + '/' + x.seats : x.name; }
function mail_(o) {
  if (!o.email) return;
  var c = cfg_(), list = tickets_().filter(function (k) { return k.order === o.id; });
  var base = c.page.replace(/\/?$/, '/');
  var links = list.map(function (k) { return '<li style="margin:6px 0"><a href="' + base + 've.html?t=' + k.token + '" style="color:#B85C38;font-weight:bold">' + k.label + '</a> · ' + k.id + (k.perk ? ' · kèm ' + k.perk + ' nhà mời' : '') + '</li>'; }).join('');
  var html = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1A1A18">' +
    '<p style="letter-spacing:3px;color:#9b7a4a;font-size:12px">HANOI NEIGHBORS · GIAO THỪA</p>' +
    '<h1 style="font-family:Arial Black,Arial,sans-serif;margin:4px 0 16px;color:#e2321f">A HUG THROUGH THE YEAR</h1>' +
    '<p>Chào ' + o.name + ',</p><p>Chúng mình đã nhận được chuyển khoản cho đơn <b>' + o.id + '</b>. Vé của bạn đây, mỗi người một mã QR:</p>' +
    '<ul>' + links + '</ul>' +
    '<p><b>Khi nào:</b> ' + c.event.when + '<br><b>Ở đâu:</b> ' + c.event.where + '</p>' +
    '<p>Bạn chuyển link vé cho từng người đi cùng, hoặc mở sẵn ở cửa là được.</p>' +
    '<p>Hẹn bạn đêm cuối năm. Tự nhiên như ở nhà nhé!<br>Hàng xóm Hanoi Neighbors</p></div>';
  MailApp.sendEmail({ to: o.email, subject: 'Vé Countdown Party 2027 · đơn ' + o.id, htmlBody: html, name: 'Hanoi Neighbors' });
}

/* ───────────── nhân viên cửa ───────────── */
function staff_(p) {
  var c = cfg_(), pin = String(p.pin || '').trim(), admin = !!(pin && c.adminPin && pin === c.adminPin);
  if (!pin || !c.pin || (pin !== c.pin && !admin)) return { ok: false, code: 'PIN', error: 'Sai mã PIN' };
  var who = String(p.staff || '').slice(0, 40);
  switch (p.op) {
    case 'login': return { ok: true, admin: admin };
    case 'scan': case 'checkin': return withLock_(function () {
      var code = String(p.code || '').replace(/^CD27:/, ''), list = tickets_();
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
    case 'door': return withLock_(function () {
      var items = clean_(c, p.items); if (!items) return { ok: false, error: 'Chọn số vé' };
      if (seatsOf_(c, items) > pool_(c).doorLeft) return { ok: false, code: 'FULL', tickets: stats_(c, null, true), error: 'Không còn đủ chỗ cho số vé này.' };
      var ids = {}; orders_().forEach(function (o) { ids[o.id] = 1; }); var id; do { id = rid_(); } while (ids[id]);
      var now = new Date(), tot = total_(c, items, true), name = String(p.name || '').trim().slice(0, 80) || 'Khách tại cửa';
      sheet_('Đơn').appendRow([id, now, safe_(name), "'" + String(p.phone || '').replace(/[^\d+]/g, '').slice(0, 15), '', safe_('Bán tại cửa bởi ' + who), items.ve, items.nhom4, items.nhom6, tot, ST.DOOR, '', '', now, '']);
      var rows = [], n = 0;
      TYPES.forEach(function (t) { var x = c.tickets[t]; for (var u = 0; u < items[t]; u++) for (var k = 0; k < x.seats; k++) { n++; rows.push([id + '-' + n, id, t, label_(x, items[t], u, k), safe_(name), TK.USED, tok_(), now, who, k === 0 ? x.perk : '']); } });
      var ts = sheet_('Vé'); ts.getRange(ts.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
      return { ok: true, orderId: id, total: tot };
    });
    case 'stats': {
      var list = orders_(), om2 = {}, d = { sold: 0, inside: 0, pending: 0, door: 0, revenue: 0 };
      list.forEach(function (o) { om2[o.id] = o; if (o.status === ST.OK || o.status === ST.DOOR) d.revenue += o.total; if (o.status === ST.SENT || (o.status === ST.WAIT && o.hold > Date.now())) d.pending++; });
      d.perks = 0;
      tickets_().forEach(function (x) { if (x.perk && (x.status === TK.OK || x.status === TK.USED)) d.perks++; if (x.status === TK.OK || x.status === TK.USED) d.sold++; if (x.status === TK.USED) d.inside++; if ((om2[x.order] || {}).status === ST.DOOR) d.door++; });
      return { ok: true, tickets: stats_(c, list, true), seats: pool_(c, list), detail: d };
    }
  }
  return { ok: false, error: 'Không rõ thao tác' };
}
function plain_(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); }
