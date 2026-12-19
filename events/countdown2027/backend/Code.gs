/**
 * Countdown 2027 · backend đặt vé (Google Apps Script gắn với một Google Sheet).
 * Cách cài: xem HUONG-DAN.md cùng thư mục.
 *
 * Sheet "Cấu hình": giá vé, số chỗ, tài khoản ngân hàng, PIN. Sửa ở đó, không cần sửa code.
 * Sheet "Đơn":      mỗi dòng một đơn. Kiểm tra tiền về rồi đổi cột Trạng thái thành "Đã xác nhận"
 *                   → hệ thống tự phát vé và gửi email cho khách.
 * Sheet "Vé":       mỗi dòng một vé (một người). Cửa quét mã QR sẽ ghi giờ vào đây.
 */

var TYPES = ['ve', 'ban'];
var ST = { WAIT: 'Chờ chuyển khoản', SENT: 'Khách báo đã chuyển', OK: 'Đã xác nhận', CANCEL: 'Đã huỷ', DOOR: 'Bán tại cửa' };
var TK = { WAIT: 'Chờ', OK: 'Hợp lệ', USED: 'Đã dùng', CANCEL: 'Huỷ' };
var ORDER_COLS = ['Mã đơn', 'Thời gian', 'Họ tên', 'Điện thoại', 'Email', 'Lời nhắn', 'Số vé lẻ', 'Số bàn', 'Tổng tiền', 'Trạng thái', 'Giữ chỗ tới', 'Khách báo chuyển lúc', 'Xác nhận lúc', 'Ghi chú nội bộ'];
var TICKET_COLS = ['Mã vé', 'Mã đơn', 'Loại', 'Nhãn', 'Tên', 'Trạng thái', 'Token', 'Check-in lúc', 'Người check-in'];
var DEFAULT_CFG = [
  ['VE_TEN', 'Vé hàng xóm', 'Tên vé lẻ'],
  ['VE_GIA', 300000, 'Giá vé lẻ online (đồng)'],
  ['VE_GIA_CUA', 350000, 'Giá vé lẻ mua ở cửa'],
  ['VE_SO_CHO', 120, 'Tổng số vé lẻ'],
  ['VE_TOI_DA', 8, 'Tối đa vé lẻ mỗi đơn'],
  ['VE_MO_TA', 'Một chỗ trong đêm đếm ngược, kèm một ly chào năm mới nhà mời.', 'Mô tả hiện trên trang'],
  ['BAN_TEN', 'Bàn nhà mình', 'Tên loại bàn'],
  ['BAN_GIA', 2000000, 'Giá một bàn online'],
  ['BAN_GIA_CUA', 2000000, 'Giá một bàn ở cửa'],
  ['BAN_SO_BAN', 8, 'Tổng số bàn'],
  ['BAN_SO_NGUOI', 6, 'Số người (số vé) mỗi bàn'],
  ['BAN_TOI_DA', 2, 'Tối đa bàn mỗi đơn'],
  ['BAN_MO_TA', 'Một bàn giữ riêng cho 6 người, 6 vé vào cửa và một chai vang nhà mời lúc giao thừa.', 'Mô tả hiện trên trang'],
  ['GIU_CHO_GIO', 12, 'Số giờ giữ chỗ chờ chuyển khoản'],
  ['DONG_ONLINE', '2026-12-31T18:00:00+07:00', 'Giờ đóng đặt vé online (ghi kèm +07:00)'],
  ['NGAN_HANG', 'VPBank', 'Tên ngân hàng hiện cho khách'],
  ['BIN', '970432', 'Mã BIN ngân hàng (VietQR)'],
  ['SO_TK', '112469834', 'Số tài khoản'],
  ['CHU_TK', '', 'Tên chủ tài khoản (không dấu, để trống thì ẩn)'],
  ['PIN', '2027', 'PIN cho nhân viên cửa'],
  ['PIN_QUAN_LY', '9999', 'PIN quản lý'],
  ['LINK_TRANG', 'https://hanoineighbors.com/events/countdown2027/', 'Địa chỉ trang đặt vé (để tạo link vé trong email)'],
  ['TEN_SU_KIEN', 'Countdown 2027', ''],
  ['KHI_NAO', 'Thứ Năm 31.12.2026 · Mở cửa 21:00', ''],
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
  var ss = SpreadsheetApp.getActive();
  var c = sheet_('Cấu hình');
  if (c.getLastRow() < 2) { c.getRange(1, 1, 1, 3).setValues([['Khoá', 'Giá trị', 'Ghi chú']]).setFontWeight('bold'); c.getRange(2, 1, DEFAULT_CFG.length, 3).setValues(DEFAULT_CFG); c.setColumnWidth(1, 150); c.setColumnWidth(2, 340); }
  var o = sheet_('Đơn');
  if (o.getLastRow() < 1) { o.getRange(1, 1, 1, ORDER_COLS.length).setValues([ORDER_COLS]).setFontWeight('bold'); o.setFrozenRows(1); }
  var rule = SpreadsheetApp.newDataValidation().requireValueInList([ST.WAIT, ST.SENT, ST.OK, ST.CANCEL, ST.DOOR], true).build();
  o.getRange(2, 10, 2000, 1).setDataValidation(rule);
  var t = sheet_('Vé');
  if (t.getLastRow() < 1) { t.getRange(1, 1, 1, TICKET_COLS.length).setValues([TICKET_COLS]).setFontWeight('bold'); t.setFrozenRows(1); t.hideColumns(7); }
  // trigger khi sửa ô (để đổi Trạng thái → tự phát vé)
  var has = ScriptApp.getProjectTriggers().some(function (tr) { return tr.getHandlerFunction() === 'onEditInstalled'; });
  if (!has) ScriptApp.newTrigger('onEditInstalled').forSpreadsheet(ss).onEdit().create();
  SpreadsheetApp.getUi().alert('Xong. Kiểm tra sheet "Cấu hình", rồi Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).');
}

function sheet_(name) { var ss = SpreadsheetApp.getActive(); return ss.getSheetByName(name) || ss.insertSheet(name); }

function cfg_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('cfg');
  if (hit) return JSON.parse(hit);
  var rows = sheet_('Cấu hình').getDataRange().getValues(), m = {};
  for (var i = 1; i < rows.length; i++) if (rows[i][0]) m[String(rows[i][0]).trim()] = rows[i][1];
  var c = {
    tickets: {
      ve: { name: m.VE_TEN, price: +m.VE_GIA, door: +m.VE_GIA_CUA, cap: +m.VE_SO_CHO, seats: 1, max: +m.VE_TOI_DA, desc: m.VE_MO_TA },
      ban: { name: m.BAN_TEN, price: +m.BAN_GIA, door: +m.BAN_GIA_CUA, cap: +m.BAN_SO_BAN, seats: +m.BAN_SO_NGUOI || 1, max: +m.BAN_TOI_DA, desc: m.BAN_MO_TA }
    },
    hold: +m.GIU_CHO_GIO || 12,
    close: new Date(m.DONG_ONLINE instanceof Date ? m.DONG_ONLINE : String(m.DONG_ONLINE)).getTime(),
    bank: { name: String(m.NGAN_HANG || ''), bin: String(m.BIN || ''), account: String(m.SO_TK || ''), holder: String(m.CHU_TK || '') },
    pin: String(m.PIN || ''), adminPin: String(m.PIN_QUAN_LY || ''),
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
    list.push({ row: i + 1, id: String(r[0]), at: r[1], name: r[2], phone: String(r[3]), email: r[4], note: r[5], items: { ve: +r[6] || 0, ban: +r[7] || 0 },
      total: +r[8] || 0, status: r[9], hold: r[10] ? new Date(r[10]).getTime() : 0 });
  }
  return list;
}
function findOrder_(id) { return orders_().filter(function (o) { return o.id === String(id || '').trim(); })[0]; }
function holds_(o) {
  if (o.status === ST.OK || o.status === ST.SENT || o.status === ST.DOOR) return true;
  return o.status === ST.WAIT && o.hold > Date.now();
}
function oStatus_(o) { return (o.status === ST.WAIT && o.hold && o.hold < Date.now()) ? ST.CANCEL : o.status; }
function stats_(c, list) {
  var s = {};
  TYPES.forEach(function (t) { var x = c.tickets[t]; s[t] = { name: x.name, price: x.price, door: x.door, seats: x.seats, desc: x.desc, cap: x.cap, taken: 0 }; });
  (list || orders_()).forEach(function (o) { if (holds_(o)) TYPES.forEach(function (t) { s[t].taken += o.items[t] || 0; }); });
  TYPES.forEach(function (t) { s[t].left = Math.max(0, s[t].cap - s[t].taken); });
  return s;
}
function maxes_(c) { var m = {}; TYPES.forEach(function (t) { m[t] = c.tickets[t].max; }); return m; }
function total_(c, items, door) { return TYPES.reduce(function (s, t) { return s + (items[t] || 0) * (door ? c.tickets[t].door : c.tickets[t].price); }, 0); }
function clean_(c, items) { var r = {}, n = 0; TYPES.forEach(function (t) { r[t] = Math.max(0, Math.min(c.tickets[t].max, parseInt(items && items[t], 10) || 0)); n += r[t]; }); return n ? r : null; }
function rid_() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = 'CD-'; for (var i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
function tok_() { return Utilities.getUuid().replace(/-/g, ''); }
function fmt_(d) { return d ? Utilities.formatDate(new Date(d), 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM') : ''; }

function tickets_() {
  var sh = sheet_('Vé'), v = sh.getDataRange().getValues(), list = [];
  for (var i = 1; i < v.length; i++) { var r = v[i]; if (!r[0]) continue; list.push({ row: i + 1, id: r[0], order: r[1], type: r[2], label: r[3], name: r[4], status: r[5], token: r[6], checkinAt: r[7] }); }
  return list;
}
function tOut_(k, withTok) { var o = { id: k.id, order: k.order, type: k.type, label: k.label, name: k.name, status: k.status, checkinAt: fmt_(k.checkinAt) }; if (withTok) o.token = k.token; return o; }

/* ───────────── khách ───────────── */
function info_() {
  var c = cfg_();
  return { ok: true, tickets: stats_(c), online: Date.now() < c.close, closesAt: new Date(c.close).toISOString(), maxPerOrder: maxes_(c), holdHours: c.hold, bank: c.bank, serverTime: new Date().toISOString() };
}

function create_(p) {
  var c = cfg_(), b = p.buyer || {};
  if (Date.now() >= c.close) return { ok: false, code: 'CLOSED', error: 'Cổng đặt vé online đã đóng. Hẹn bạn ở cửa nhé.' };
  var items = clean_(c, p.items);
  if (!items) return { ok: false, error: 'Bạn chọn ít nhất một vé giúp chúng mình.' };
  var name = String(b.name || '').trim().slice(0, 80), phone = String(b.phone || '').replace(/[^\d+]/g, '').slice(0, 15), email = String(b.email || '').trim().slice(0, 120);
  if (name.length < 2 || phone.length < 9 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'Thông tin người đặt chưa đủ.' };
  var list = orders_(), s = stats_(c, list);
  var short = TYPES.filter(function (t) { return items[t] > s[t].left; });
  if (short.length) return { ok: false, code: 'FULL', short: short, tickets: s, error: short.map(function (t) { return c.tickets[t].name + ' chỉ còn ' + s[t].left; }).join(', ') + '. Bạn chỉnh lại số lượng giúp nhé.' };
  var ids = {}; list.forEach(function (o) { ids[o.id] = 1; });
  var id; do { id = rid_(); } while (ids[id]);
  var now = new Date(), hold = new Date(Math.min(now.getTime() + c.hold * 36e5, c.close + 3 * 36e5)), amount = total_(c, items);
  sheet_('Đơn').appendRow([id, now, name, "'" + phone, email, String(b.note || '').slice(0, 300), items.ve, items.ban, amount, ST.WAIT, hold, '', '', '']);
  return { ok: true, orderId: id, amount: amount, transferNote: id.replace('-', ''), holdUntil: hold.toISOString(), items: items, bank: c.bank };
}

function paid_(p) {
  var o = findOrder_(p.orderId);
  if (!o) return { ok: false, error: 'Không tìm thấy đơn' };
  if (oStatus_(o) === ST.CANCEL) return { ok: false, code: 'EXPIRED', error: 'Đơn đã quá hạn giữ chỗ.' };
  if (o.status === ST.WAIT) { var sh = sheet_('Đơn'); sh.getRange(o.row, 10).setValue(ST.SENT); sh.getRange(o.row, 12).setValue(new Date()); }
  return { ok: true, status: o.status === ST.WAIT ? ST.SENT : o.status };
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
  if (sh.getName() !== 'Đơn' || e.range.getColumn() > 10 || e.range.getLastColumn() < 10) return;
  for (var r = e.range.getRow(); r <= e.range.getLastRow(); r++) if (r > 1 && sh.getRange(r, 10).getValue() === ST.OK) confirmRow_(r, true);
}
function confirmSelected() {
  var sh = SpreadsheetApp.getActiveSheet(); if (sh.getName() !== 'Đơn') { SpreadsheetApp.getUi().alert('Mở sheet "Đơn" và chọn các dòng cần xác nhận.'); return; }
  var rg = sh.getActiveRange(), n = 0;
  for (var r = rg.getRow(); r <= rg.getLastRow(); r++) if (r > 1 && confirmRow_(r, true)) n++;
  SpreadsheetApp.getActive().toast('Đã xác nhận ' + n + ' đơn và gửi email vé.');
}
function resendSelected() {
  var sh = SpreadsheetApp.getActiveSheet(), rg = sh.getActiveRange(), list = orders_(), n = 0;
  for (var r = rg.getRow(); r <= rg.getLastRow(); r++) { var o = list.filter(function (x) { return x.row === r; })[0]; if (o && o.status === ST.OK) { mail_(o); n++; } }
  SpreadsheetApp.getActive().toast('Đã gửi lại ' + n + ' email.');
}
function confirmRow_(row, sendMail) {
  var l = LockService.getScriptLock(); l.waitLock(20000);
  try {
    var o = orders_().filter(function (x) { return x.row === row; })[0]; if (!o) return false;
    var c = cfg_(), sh = sheet_('Đơn');
    var existing = tickets_().filter(function (k) { return k.order === o.id; });
    if (existing.length) { // đã phát rồi: chỉ đảm bảo vé ở trạng thái hợp lệ
      existing.forEach(function (k) { if (k.status === TK.WAIT) sheet_('Vé').getRange(k.row, 6).setValue(TK.OK); });
      sh.getRange(row, 10).setValue(ST.OK); return true;
    }
    sh.getRange(row, 10).setValue(ST.OK); sh.getRange(row, 13).setValue(new Date());
    var rows = [], n = 0;
    TYPES.forEach(function (t) {
      var x = c.tickets[t];
      for (var u = 0; u < (o.items[t] || 0); u++) for (var s = 0; s < x.seats; s++) {
        n++; rows.push([o.id + '-' + n, o.id, t, x.seats > 1 ? x.name + ' ' + (u + 1) + ' · khách ' + (s + 1) + '/' + x.seats : x.name, o.name, TK.OK, tok_(), '', '']);
      }
    });
    if (rows.length) { var ts = sheet_('Vé'); ts.getRange(ts.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows); }
    SpreadsheetApp.flush();
    if (sendMail) mail_(o);
    return true;
  } finally { l.releaseLock(); }
}
function mail_(o) {
  if (!o.email) return;
  var c = cfg_(), list = tickets_().filter(function (k) { return k.order === o.id; });
  var base = c.page.replace(/\/?$/, '/');
  var links = list.map(function (k) { return '<li style="margin:6px 0"><a href="' + base + 've.html?t=' + k.token + '" style="color:#B85C38;font-weight:bold">' + k.label + '</a> · ' + k.id + '</li>'; }).join('');
  var html = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1A1A18">' +
    '<p style="letter-spacing:3px;color:#9b7a4a;font-size:12px">HANOI NEIGHBORS · GIAO THỪA</p>' +
    '<h1 style="font-family:Georgia,serif;font-weight:normal;margin:4px 0 16px">Countdown 2027</h1>' +
    '<p>Chào ' + o.name + ',</p><p>Chúng mình đã nhận được chuyển khoản cho đơn <b>' + o.id + '</b>. Vé của bạn đây, mỗi người một mã QR:</p>' +
    '<ul>' + links + '</ul>' +
    '<p><b>Khi nào:</b> ' + c.event.when + '<br><b>Ở đâu:</b> ' + c.event.where + '</p>' +
    '<p>Bạn chuyển link vé cho từng người đi cùng, hoặc mở sẵn ở cửa là được.</p>' +
    '<p>Hẹn bạn đêm cuối năm. Tự nhiên như ở nhà nhé!<br>Hàng xóm Hanoi Neighbors</p></div>';
  MailApp.sendEmail({ to: o.email, subject: 'Vé Countdown 2027 · đơn ' + o.id, htmlBody: html, name: 'Hanoi Neighbors' });
}

/* ───────────── nhân viên cửa ───────────── */
function staff_(p) {
  var c = cfg_(), pin = String(p.pin || ''), admin = pin && pin === c.adminPin;
  if (!pin || (pin !== c.pin && !admin)) return { ok: false, code: 'PIN', error: 'Sai mã PIN' };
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
      var s = stats_(c);
      if (TYPES.some(function (t) { return items[t] > s[t].left; })) return { ok: false, code: 'FULL', tickets: s, error: 'Không còn đủ chỗ cho số vé này.' };
      var ids = {}; orders_().forEach(function (o) { ids[o.id] = 1; }); var id; do { id = rid_(); } while (ids[id]);
      var now = new Date(), tot = total_(c, items, true), name = String(p.name || '').trim() || 'Khách tại cửa';
      sheet_('Đơn').appendRow([id, now, name, "'" + String(p.phone || ''), '', 'Bán tại cửa bởi ' + who, items.ve, items.ban, tot, ST.DOOR, '', '', now, '']);
      var rows = [], n = 0;
      TYPES.forEach(function (t) { var x = c.tickets[t]; for (var u = 0; u < items[t]; u++) for (var k = 0; k < x.seats; k++) { n++; rows.push([id + '-' + n, id, t, x.seats > 1 ? x.name + ' ' + (u + 1) + ' · khách ' + (k + 1) + '/' + x.seats : x.name, name, TK.USED, tok_(), now, who]); } });
      var ts = sheet_('Vé'); ts.getRange(ts.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
      return { ok: true, orderId: id, total: tot };
    });
    case 'stats': {
      var list = orders_(), om2 = {}, d = { sold: 0, inside: 0, pending: 0, door: 0, revenue: 0 };
      list.forEach(function (o) { om2[o.id] = o; if (o.status === ST.OK || o.status === ST.DOOR) d.revenue += o.total; if (o.status === ST.SENT || (o.status === ST.WAIT && o.hold > Date.now())) d.pending++; });
      tickets_().forEach(function (x) { if (x.status === TK.OK || x.status === TK.USED) d.sold++; if (x.status === TK.USED) d.inside++; if ((om2[x.order] || {}).status === ST.DOOR) d.door++; });
      return { ok: true, tickets: stats_(c, list), detail: d };
    }
  }
  return { ok: false, error: 'Không rõ thao tác' };
}
function plain_(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); }
