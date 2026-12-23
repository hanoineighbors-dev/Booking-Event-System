/**
 * Jazz Bên Xóm · 24.12.2026 · backend đặt vé (Google Apps Script + Google Sheet).
 * Dựng gọn lại từ hệ thống vé Countdown 2027: một loại vé, không nhóm, không MoMo. Cách cài: xem HUONG-DAN.md.
 *
 * Chạy hàm setup() một lần: tự tạo Google Sheet, tự đặt PIN, bật trigger, gửi link Sheet và PIN về email chủ tài khoản.
 *
 * Sheet "Cấu hình": giá vé, giá ly vang đặt trước, số chỗ, số chỗ đã chốt qua inbox, tài khoản ngân hàng, PIN. Sửa ở đó, không cần sửa code.
 * Sheet "Đơn":      mỗi dòng một đơn. Tiền về thì đổi cột Trạng thái thành "Đã xác nhận" → tự phát vé và gửi email.
 * Sheet "Vé":       mỗi dòng một vé (một người). Cửa quét mã QR sẽ ghi giờ vào đây.
 */

var ST = { WAIT: 'Chờ chuyển khoản', SENT: 'Khách báo đã chuyển', OK: 'Đã xác nhận', CANCEL: 'Đã huỷ', DOOR: 'Bán tại cửa' };
var TK = { OK: 'Hợp lệ', USED: 'Đã dùng', CANCEL: 'Huỷ' };
var ORDER_COLS = ['Mã đơn', 'Thời gian', 'Họ tên', 'Điện thoại', 'Email', 'Lời nhắn', 'Số vé', 'Tổng tiền', 'Trạng thái', 'Giữ chỗ tới', 'Khách báo chuyển lúc', 'Xác nhận lúc', 'Ghi chú nội bộ', 'Gửi lại email (gõ x)', 'Ly vang', 'Ngôn ngữ'];
var COL = { STATUS: 9, HOLD: 10, SENT_AT: 11, OK_AT: 12, RESEND: 14, WINE: 15, LANG: 16 }; // vị trí cột trong tab Đơn, tính từ 1
var TICKET_COLS = ['Mã vé', 'Mã đơn', 'Tên', 'Trạng thái', 'Token', 'Check-in lúc', 'Người check-in', 'Ly vang'];
var DEFAULT_CFG = [
  ['GIA', 100000, 'Giá một vé (đồng), trên trang và tại cửa như nhau'],
  ['GIA_VANG', 150000, 'Giá một ly vang nóng đầy đặt trước (đồng). Ghi 0 để tắt phần đặt vang. Vé vào cửa đã gồm 1 ly nhỏ nếm thử, không tính ở đây'],
  ['TOI_DA_VANG', 10, 'Tối đa số ly vang đặt trước mỗi đơn'],
  ['SO_CHO', 60, 'Tổng số chỗ của đêm nhạc'],
  ['CHO_INBOX', 0, 'Số chỗ đã chốt cho khách nhắn tin. Trang tự trừ số này, chốt thêm khách qua inbox thì tăng lên'],
  ['TOI_DA', 8, 'Tối đa số vé mỗi đơn'],
  ['GIU_CHO_GIO', 3, 'Số giờ giữ chỗ chờ chuyển khoản'],
  ['DONG_ONLINE', '2026-12-24T18:00:00+07:00', 'Giờ đóng đặt vé trên trang (ghi kèm +07:00)'],
  ['NGAN_HANG', 'VPBank', 'Tên ngân hàng hiện cho khách'],
  ['BIN', '970432', 'Mã BIN ngân hàng (VietQR)'],
  ['SO_TK', '112469834', 'Số tài khoản'],
  ['CHU_TK', '', 'Tên chủ tài khoản (không dấu, để trống thì ẩn)'],
  ['EMAIL_BAO', '', 'Email nhận báo khi khách bấm "đã chuyển khoản". Để trống = chủ Sheet. Ghi "không" để tắt. Nhiều email cách nhau dấu phẩy'],
  ['PIN', '', 'PIN cho nhân viên cửa (4 đến 8 số). Để trống thì trang check-in không mở được'],
  ['LINK_TRANG', 'https://hanoineighbors.com/events/jazzbenxom2026/', 'Địa chỉ trang đặt vé (để tạo link vé trong email)'],
  ['TEN_SU_KIEN', 'Jazz Bên Xóm', ''],
  ['KHI_NAO', 'Thứ Năm 24.12.2026 · 20:30 tới 22:00', ''],
  ['O_DAU', 'Sincerely, Hanoi Neighbors · Tầng 6, 131 Hoàng Cầu, Hà Nội', ''],
  ['KHI_NAO_EN', 'Thursday, 24 Dec 2026 · 8:30 to 10 pm', 'Dùng trong email vé tiếng Anh'],
  ['O_DAU_EN', 'Sincerely, Hanoi Neighbors · 6th floor, 131 Hoàng Cầu, Hanoi', 'Dùng trong email vé tiếng Anh']
];

/* ───────────── cài đặt ───────────── */
function setup() {
  var props = PropertiesService.getScriptProperties(), ss = SpreadsheetApp.getActive(), first = false;
  if (!ss && !props.getProperty('SHEET_ID')) {
    ss = SpreadsheetApp.create('Jazz Bên Xóm 24.12 · Đơn vé');
    props.setProperty('SHEET_ID', ss.getId()); first = true;
  }
  ss = ss || book_();
  ss.setSpreadsheetTimeZone('Asia/Ho_Chi_Minh');
  var c = sheet_('Cấu hình');
  if (c.getLastRow() < 2) {
    c.getRange(1, 1, 1, 3).setValues([['Khoá', 'Giá trị', 'Ghi chú']]).setFontWeight('bold');
    // cột Giá trị để dạng chữ: giữ số 0 đầu của số tài khoản, PIN, và giờ đóng không bị đổi thành ngày
    c.getRange(2, 2, DEFAULT_CFG.length, 1).setNumberFormat('@');
    c.getRange(2, 1, DEFAULT_CFG.length, 3).setValues(DEFAULT_CFG.map(function (r) {
      return [r[0], r[0] === 'PIN' ? String(100000 + Math.floor(Math.random() * 900000)) : String(r[1]), r[2]]; }));
    c.setFrozenRows(1); c.setColumnWidth(1, 150); c.setColumnWidth(2, 340);
  } else { // Sheet tạo từ bản code cũ: thêm những khoá còn thiếu, không đụng tới giá trị đã sửa
    var have = c.getDataRange().getValues().map(function (r) { return String(r[0]).trim(); });
    DEFAULT_CFG.forEach(function (r) {
      if (have.indexOf(r[0]) >= 0) return;
      var n = c.getLastRow() + 1; c.getRange(n, 2).setNumberFormat('@'); c.getRange(n, 1, 1, 3).setValues([[r[0], String(r[1]), r[2]]]);
    });
  }
  CacheService.getScriptCache().remove('cfg');
  var o = sheet_('Đơn');
  o.getRange(1, 1, 1, ORDER_COLS.length).setValues([ORDER_COLS]).setFontWeight('bold'); o.setFrozenRows(1);
  // chỉ nhận đúng các trạng thái trong danh sách (gõ tay sai một chữ thì Sheet từ chối, tránh đơn "xác nhận" mà không phát vé)
  o.getRange(2, COL.STATUS, 900, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([ST.WAIT, ST.SENT, ST.OK, ST.CANCEL, ST.DOOR], true)
    .setAllowInvalid(false).setHelpText('Bấm mũi tên ▾ trong ô và chọn trạng thái').build());
  var t = sheet_('Vé');
  t.getRange(1, 1, 1, TICKET_COLS.length).setValues([TICKET_COLS]).setFontWeight('bold'); t.setFrozenRows(1); t.hideColumns(5);
  // trigger khi sửa ô (để đổi Trạng thái → tự phát vé)
  var has = ScriptApp.getProjectTriggers().some(function (tr) { return tr.getHandlerFunction() === 'onEditInstalled'; });
  if (!has) ScriptApp.newTrigger('onEditInstalled').forSpreadsheet(ss).onEdit().create();
  var cfg = cfg_(), msg = 'Google Sheet nhận đơn: ' + ss.getUrl() + '\nPIN trang cửa: ' + cfg.pin + '\nTrang cửa: ' + cfg.page.replace(/\/?$/, '/') + 'checkin.html';
  Logger.log(msg + '\n\nXong bước cài. Tiếp theo: Triển khai → Triển khai mới → Ứng dụng web (Thực thi: Tôi, Quyền truy cập: Bất kỳ ai).');
  if (first) try { MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: 'Jazz Bên Xóm: link Sheet đơn vé và PIN cửa', body: msg, name: 'Jazz Bên Xóm' }); } catch (e) { console.error(e); }
}

// Sheet chứa dữ liệu: Sheet đang gắn code, hoặc Sheet do setup() tạo (mã nằm trong Script Property SHEET_ID)
function book_() {
  var ss = SpreadsheetApp.getActive(); if (ss) return ss;
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Chưa có Google Sheet: chọn hàm setup rồi bấm Chạy một lần.');
  return SpreadsheetApp.openById(String(id).trim());
}
function sheet_(name) { var ss = book_(); return ss.getSheetByName(name) || ss.insertSheet(name); }

function cfg_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('cfg');
  if (hit) return JSON.parse(hit);
  var rows = sheet_('Cấu hình').getDataRange().getValues(), m = {};
  for (var i = 1; i < rows.length; i++) if (rows[i][0]) m[String(rows[i][0]).trim()] = rows[i][1];
  var c = {
    price: +m.GIA || 0, winePrice: num_(m.GIA_VANG, 150000), maxWine: num_(m.TOI_DA_VANG, 10), cap: +m.SO_CHO || 0, inbox: Math.max(0, +m.CHO_INBOX || 0), max: +m.TOI_DA || 1, hold: +m.GIU_CHO_GIO || 3,
    close: new Date(m.DONG_ONLINE instanceof Date ? m.DONG_ONLINE : String(m.DONG_ONLINE)).getTime(),
    bank: { name: String(m.NGAN_HANG || ''), bin: String(m.BIN || ''), account: String(m.SO_TK || ''), holder: String(m.CHU_TK || '') },
    pin: String(m.PIN || '').trim(), notify: String(m.EMAIL_BAO || '').trim(),
    page: String(m.LINK_TRANG || ''), event: { name: m.TEN_SU_KIEN, when: m.KHI_NAO, where: m.O_DAU }, eventEn: { when: m.KHI_NAO_EN || dflt_('KHI_NAO_EN'), where: m.O_DAU_EN || dflt_('O_DAU_EN') }
  };
  cache.put('cfg', JSON.stringify(c), 60);
  return c;
}

// ô trống hoặc chưa có khoá thì lấy số mặc định; ghi 0 thì hiểu là 0
function num_(v, d) { return v == null || String(v).trim() === '' || isNaN(+v) ? d : Math.max(0, +v); }

function dflt_(k) { return DEFAULT_CFG.filter(function (r) { return r[0] === k; })[0][1]; } // Sheet cũ chưa có khoá này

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
      case 'lookup': return lookup_(p);
      case 'myorders': return myOrders_(p);
      case 'staff': return staff_(p);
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
  var v = sheet_('Đơn').getDataRange().getValues(), list = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i]; if (!r[0]) continue;
    list.push({ row: i + 1, id: String(r[0]), at: r[1], name: r[2], phone: String(r[3]), email: r[4], note: r[5], qty: +r[6] || 0,
      total: +r[7] || 0, status: r[COL.STATUS - 1], hold: r[COL.HOLD - 1] ? new Date(r[COL.HOLD - 1]).getTime() : 0, wine: +r[COL.WINE - 1] || 0, lang: r[COL.LANG - 1] === 'en' ? 'en' : 'vi' });
  }
  return list;
}
function findOrder_(id) { return orders_().filter(function (o) { return o.id === String(id || '').trim(); })[0]; }
function holds_(o) {
  if (o.status === ST.OK || o.status === ST.SENT || o.status === ST.DOOR) return true;
  return o.status === ST.WAIT && o.hold > Date.now();
}
function oStatus_(o) { return (o.status === ST.WAIT && o.hold && o.hold < Date.now()) ? ST.CANCEL : o.status; }
// một nguồn chỗ dùng chung: tổng SO_CHO, trừ chỗ đã chốt qua inbox (CHO_INBOX), vé trên trang và vé bán ở cửa
function pool_(c, list) {
  var on = 0, door = 0;
  (list || orders_()).forEach(function (o) { if (!holds_(o)) return; if (o.status === ST.DOOR) door += o.qty; else on += o.qty; });
  var taken = Math.min(c.cap, c.inbox + on + door);
  return { cap: c.cap, taken: taken, left: c.cap - taken, inbox: c.inbox, online: on, door: door };
}
function qty_(c, v) { return Math.max(0, Math.min(c.max, parseInt(v, 10) || 0)); }
function wine_(c, v) { return c.winePrice ? Math.max(0, Math.min(c.maxWine, parseInt(v, 10) || 0)) : 0; }
// chia số ly đặt trước của đơn cho các vé, để cửa quét vé nào biết mang ra mấy ly
function share_(wine, qty, n) { return Math.floor(wine / qty) + (n <= wine % qty ? 1 : 0); }
function safe_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function rid_() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = 'JZ-'; for (var i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
function tok_() { return Utilities.getUuid().replace(/-/g, ''); }
function fmt_(d) { return d ? Utilities.formatDate(new Date(d), 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM') : ''; }

function tickets_() {
  var sh = sheet_('Vé'), v = sh.getDataRange().getValues(), list = [];
  for (var i = 1; i < v.length; i++) { var r = v[i]; if (!r[0]) continue; list.push({ row: i + 1, id: r[0], order: r[1], name: r[2], status: r[3], token: r[4], checkinAt: r[5], wine: +r[7] || 0 }); }
  return list;
}
function tOut_(k, withTok) { var o = { id: k.id, order: k.order, name: k.name, status: k.status, wine: k.wine, checkinAt: fmt_(k.checkinAt) }; if (withTok) o.token = k.token; return o; }

/* ───────────── khách ───────────── */
function info_() {
  var c = cfg_();
  return { ok: true, price: c.price, winePrice: c.winePrice, maxWine: c.maxWine, seats: pool_(c), online: Date.now() < c.close, closesAt: new Date(c.close).toISOString(), maxPerOrder: c.max, holdHours: c.hold, bank: c.bank, lookup: true };
}

function create_(p) { return idem_(p, JSON.stringify([p.qty, p.wine, p.buyer]), function () { return make_(p); }); }
function make_(p) {
  var c = cfg_(), b = p.buyer || {}, en = p.lang === 'en';
  if (Date.now() >= c.close) return { ok: false, code: 'CLOSED', error: 'Đặt trước đã đóng rồi. Bạn nhắn cho Xóm để hỏi chỗ còn lại nhé.' };
  var qty = qty_(c, p.qty), wine = wine_(c, p.wine);
  if (!qty) return { ok: false, code: 'EMPTY', error: 'Bạn chọn ít nhất một chỗ giúp chúng mình.' };
  var name = String(b.name || '').trim().slice(0, 80), phone = String(b.phone || '').replace(/[^\d+]/g, '').slice(0, 16), email = String(b.email || '').trim().slice(0, 120);
  if (name.length < 2 || phone.length < 9 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, code: 'INPUT', error: 'Thông tin người đặt chưa đủ.' };
  var list = orders_(), pl = pool_(c, list);
  if (qty > pl.left) return { ok: false, code: 'FULL', seats: pl, error: pl.left ? 'Nhà chỉ còn ' + pl.left + ' chỗ. Bạn chỉnh lại số lượng giúp nhé.' : 'Nhà vừa kín chỗ mất rồi.' };
  var ids = {}; list.forEach(function (o) { ids[o.id] = 1; });
  var id; do { id = rid_(); } while (ids[id]);
  var now = new Date(), hold = new Date(Math.min(now.getTime() + c.hold * 36e5, c.close + 36e5)), amount = qty * c.price + wine * c.winePrice;
  sheet_('Đơn').appendRow([id, now, safe_(name), "'" + phone, safe_(email), safe_(String(b.note || '').slice(0, 300)), qty, amount, ST.WAIT, hold, '', '', '', '', wine, en ? 'en' : '']);
  if (en) { var hd = sheet_('Đơn').getRange(1, COL.LANG); if (!hd.getValue()) hd.setValue('Ngôn ngữ'); } // Sheet cũ chưa có tiêu đề cột này
  return { ok: true, orderId: id, amount: amount, transferNote: id.replace('-', ''), holdUntil: hold.toISOString(), qty: qty, wine: wine, bank: c.bank };
}

function paid_(p) {
  var o = findOrder_(p.orderId);
  if (!o) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy đơn' };
  if (oStatus_(o) === ST.CANCEL) return { ok: false, code: 'EXPIRED', error: 'Đơn đã quá hạn giữ chỗ.' };
  if (o.status === ST.WAIT) { var sh = sheet_('Đơn'); sh.getRange(o.row, COL.STATUS).setValue(ST.SENT); sh.getRange(o.row, COL.SENT_AT).setValue(new Date()); notify_(o); }
  return { ok: true, status: o.status === ST.WAIT ? ST.SENT : o.status };
}

// email cho quán (EMAIL_BAO, trống = chủ Sheet, "không" = tắt)
function notify_(o) {
  var c = cfg_(); if (/^(không|khong|no|off)$/i.test(c.notify)) return;
  try {
    var to = c.notify || Session.getEffectiveUser().getEmail(); if (!to) return;
    MailApp.sendEmail({ to: to, subject: 'Jazz: ' + o.id + ' báo đã chuyển ' + o.total.toLocaleString('vi-VN') + 'đ',
      body: o.name + ' (' + o.phone + ') báo đã chuyển khoản ' + o.total + 'đ cho đơn ' + o.id + ': ' + o.qty + ' chỗ' + (o.wine ? ', đặt trước ' + o.wine + ' ly vang nóng đầy' : '') + '.\nNội dung chuyển khoản cần tìm: ' + o.id.replace('-', '') +
        '\nTiền về đúng thì mở Google Sheet, tab Đơn, đổi Trạng thái thành "Đã xác nhận".\n' + book_().getUrl(), name: 'Jazz Bên Xóm' });
  } catch (e) { console.error(e); }
}

function status_(p) {
  var o = findOrder_(p.orderId), c = cfg_();
  if (!o) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy đơn' };
  var r = { ok: true, orderId: o.id, status: oStatus_(o), expired: o.status === ST.WAIT && oStatus_(o) === ST.CANCEL, holdUntil: o.hold ? new Date(o.hold).toISOString() : '', amount: o.total, qty: o.qty, wine: o.wine, bank: c.bank };
  if (o.status === ST.OK) r.tickets = tickets_().filter(function (k) { return k.order === o.id; }).map(function (k) { return tOut_(k, true); });
  return r;
}

function ticket_(p) {
  var t = String(p.t || '');
  if (t.length < 16) return { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy vé' };
  var k = tickets_().filter(function (x) { return x.token === t; })[0];
  return k ? { ok: true, ticket: tOut_(k, true), event: cfg_().event } : { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy vé' };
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
    return { orderId: o.id, status: oStatus_(o), amount: o.total, holdUntil: o.hold ? new Date(o.hold).toISOString() : '', at: o.at ? new Date(o.at).toISOString() : '', qty: o.qty, wine: o.wine };
  }) };
}
function mailFind_(email, tok, en) {
  var link = cfg_().page.replace(/\/?$/, '/') + '?xem=' + tok + (en ? '&lang=en' : ''), min = FIND.LIVE / 60;
  var h = en ? ['Hi neighbor,', 'Here is the link to your ' + 'Jazz Bên Xóm' + ' booking. It works for ' + min + ' minutes.', 'Open my booking', 'Not you? Just ignore this email. Nothing has changed.', 'See you soon,<br>Hanoi Neighbors']
    : ['Chào bạn,', 'Đây là link mở đơn ' + 'Jazz Bên Xóm' + ' của bạn. Link dùng được trong ' + min + ' phút.', 'Mở đơn của mình', 'Nếu không phải bạn yêu cầu thì cứ bỏ qua email này, không có gì thay đổi cả.', 'Hẹn gặp bạn,<br>Hanoi Neighbors'];
  MailApp.sendEmail({ to: email, subject: (en ? 'Your booking · ' : 'Mở lại đơn · ') + 'Jazz Bên Xóm', name: 'Hanoi Neighbors',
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
  var c1 = e.range.getColumn(), c2 = e.range.getLastColumn();
  var st = c1 <= COL.STATUS && c2 >= COL.STATUS, re = c1 <= COL.RESEND && c2 >= COL.RESEND;
  if (!st && !re) return;
  for (var r = Math.max(2, e.range.getRow()); r <= e.range.getLastRow(); r++) {
    if (st) {
      var v = sh.getRange(r, COL.STATUS).getValue();
      if (v === ST.OK) confirmRow_(r);
      else if (v === ST.CANCEL) cancelRow_(r);
    }
    if (re && sh.getRange(r, COL.RESEND).getValue() !== '') resendRow_(r);
  }
}
// gõ bất kỳ gì vào cột "Gửi lại email" của một đơn đã xác nhận → gửi lại email vé
function resendRow_(row) {
  var o = orders_().filter(function (x) { return x.row === row; })[0], cell = sheet_('Đơn').getRange(row, COL.RESEND);
  if (!o || o.status !== ST.OK || !o.email) { cell.setValue('Chưa gửi: đơn chưa xác nhận hoặc thiếu email'); return; }
  mail_(o); cell.setValue('Đã gửi lại ' + fmt_(new Date()));
}
// đơn bị đổi sang "Đã huỷ": vé chưa dùng của đơn đó thành Huỷ (đổi lại "Đã xác nhận" thì vé hợp lệ lại)
function cancelRow_(row) {
  var l = LockService.getScriptLock(); l.waitLock(20000);
  try {
    var o = orders_().filter(function (x) { return x.row === row; })[0]; if (!o) return;
    var ts = sheet_('Vé');
    tickets_().forEach(function (k) { if (k.order === o.id && k.status !== TK.USED && k.status !== TK.CANCEL) ts.getRange(k.row, 4).setValue(TK.CANCEL); });
  } finally { l.releaseLock(); }
}
function confirmRow_(row) {
  var l = LockService.getScriptLock(); l.waitLock(20000);
  try {
    var o = orders_().filter(function (x) { return x.row === row; })[0]; if (!o) return;
    var sh = sheet_('Đơn'), ts = sheet_('Vé'), old = tickets_().filter(function (k) { return k.order === o.id; });
    if (old.length) { // đã phát rồi: chỉ đảm bảo vé ở trạng thái hợp lệ, không gửi email lần nữa
      old.forEach(function (k) { if (k.status === TK.CANCEL) ts.getRange(k.row, 4).setValue(TK.OK); });
      return;
    }
    sh.getRange(row, COL.OK_AT).setValue(new Date());
    var rows = [];
    for (var n = 1; n <= o.qty; n++) rows.push([o.id + '-' + n, o.id, safe_(o.name), TK.OK, tok_(), '', '', share_(o.wine, o.qty, n)]);
    if (rows.length) ts.getRange(ts.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    SpreadsheetApp.flush();
    mail_(o);
  } finally { l.releaseLock(); }
}
function html_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function mail_(o) {
  if (!o.email) return;
  var c = cfg_(), en = o.lang === 'en', ev = (en && c.eventEn) || c.event, base = c.page.replace(/\/?$/, '/');
  var links = tickets_().filter(function (k) { return k.order === o.id; }).map(function (k, i) {
    return '<li style="margin:8px 0"><a href="' + base + 've.html?t=' + k.token + (en ? '&lang=en' : '') + '" style="color:#c8102e;font-weight:bold">' + (en ? 'Ticket ' : 'Vé ') + (i + 1) + '</a> · ' + k.id + (k.wine ? (en ? ' · with ' + k.wine + ' full glass' + (k.wine > 1 ? 'es' : '') + ' of mulled wine' : ' · kèm ' + k.wine + ' ly vang nóng đầy') : '') + '</li>'; }).join('');
  var T = en ? { hi: 'Hi ', got: 'We have received your transfer for booking <b>' + o.id + '</b>. Here are your tickets, one QR code per person:', when: 'When', where: 'Where',
      use: 'Send each ticket link to the person it is for, or have them open when you reach the door. The night is for neighbors aged 18 and over. If you have been drinking, please do not drive.',
      inc: 'Each ticket comes with one small tasting glass of mulled wine. Other drinks are not included, so please order something once you are upstairs.', wine: ' You have also pre-ordered <b>' + o.wine + ' full glass' + (o.wine > 1 ? 'es' : '') + ' of mulled wine</b>. We will see it when we scan your ticket at the door.',
      bye: 'See you on Christmas Eve. Make yourself at home!<br>Hanoi Neighbors', sub: 'Your Jazz Bên Xóm tickets, 24 Dec · booking ' + o.id }
    : { hi: 'Chào ', got: 'Chúng mình đã nhận được chuyển khoản cho đơn <b>' + o.id + '</b>. Vé của bạn đây, mỗi người một mã QR:', when: 'Khi nào', where: 'Ở đâu',
      use: 'Bạn gửi link vé cho từng người đi cùng, hoặc mở sẵn khi tới cửa là được. Đêm nhạc dành cho hàng xóm từ 18 tuổi, đã uống vang thì không lái xe nhé.',
      inc: 'Mỗi vé gồm 1 ly vang nhỏ để nếm thử. Đồ uống khác chưa gồm trong vé, lên nhà bạn gọi thêm giúp chúng mình nhé.', wine: ' Bạn đã đặt trước <b>' + o.wine + ' ly vang nóng đầy</b>, chúng mình thấy số ly khi quét vé ở cửa.',
      bye: 'Hẹn bạn đêm Giáng sinh. Tự nhiên như ở nhà nhé!<br>Hanoi Neighbors', sub: 'Vé Jazz Bên Xóm 24.12 · đơn ' + o.id };
  var html = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1c1511;line-height:1.6">' +
    '<h1 style="font-family:Arial Black,Arial,sans-serif;margin:4px 0 16px;color:#218a57">JAZZ BÊN XÓM</h1>' +
    '<p>' + T.hi + html_(o.name) + ',</p><p>' + T.got + '</p>' +
    '<ul>' + links + '</ul>' +
    '<p><b>' + T.when + ':</b> ' + html_(ev.when) + '<br><b>' + T.where + ':</b> ' + html_(ev.where) + '</p>' +
    '<p>' + T.use + '</p>' +
    '<p>' + T.inc + (o.wine ? T.wine : '') + '</p>' +
    '<p>' + T.bye + '</p></div>';
  MailApp.sendEmail({ to: o.email, subject: T.sub, htmlBody: html, name: 'Hanoi Neighbors' });
}

/* ───────────── nhân viên cửa ───────────── */
function staff_(p) {
  var c = cfg_(), pin = String(p.pin || '').trim();
  if (!pin || !c.pin || pin !== c.pin) return { ok: false, code: 'PIN', error: 'Sai mã PIN' };
  var who = String(p.staff || '').slice(0, 40);
  switch (p.op) {
    case 'login': return { ok: true };
    case 'scan': case 'checkin': return withLock_(function () {
      var code = String(p.code || '').replace(/^JZ24:/, ''), list = tickets_();
      var k = list.filter(function (x) { return p.op === 'scan' ? (code.length >= 16 && x.token === code) : x.id === p.id; })[0];
      if (!k) return { ok: true, result: 'notfound' };
      if (k.status === TK.USED) return { ok: true, result: 'used', ticket: tOut_(k) };
      if (k.status === TK.CANCEL) return { ok: true, result: 'cancelled', ticket: tOut_(k) };
      var now = new Date(); sheet_('Vé').getRange(k.row, 4, 1, 4).setValues([[TK.USED, k.token, now, safe_(who)]]);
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
      var qty = qty_(c, p.qty), list = orders_(), pl = pool_(c, list);
      if (!qty) return { ok: false, error: 'Chọn số vé' };
      if (qty > pl.left) return { ok: false, code: 'FULL', seats: pl, error: 'Chỉ còn ' + pl.left + ' chỗ.' };
      var ids = {}; list.forEach(function (o) { ids[o.id] = 1; }); var id; do { id = rid_(); } while (ids[id]);
      var now = new Date(), tot = qty * c.price, name = String(p.name || '').trim().slice(0, 80) || 'Khách tại cửa', rows = [];
      sheet_('Đơn').appendRow([id, now, safe_(name), "'" + String(p.phone || '').replace(/[^\d+]/g, '').slice(0, 15), '', safe_('Bán tại cửa bởi ' + who), qty, tot, ST.DOOR, '', '', now, '', '', 0]);
      for (var n = 1; n <= qty; n++) rows.push([id + '-' + n, id, safe_(name), TK.USED, tok_(), now, safe_(who), 0]);
      var ts = sheet_('Vé'); ts.getRange(ts.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
      return { ok: true, orderId: id, total: tot };
    });
    case 'stats': {
      var all = orders_(), d = { valid: 0, inside: 0, pending: 0, revenue: 0, wine: 0, wineIn: 0 };
      all.forEach(function (o) { if (o.status === ST.OK || o.status === ST.DOOR) d.revenue += o.total; if (o.status === ST.SENT || (o.status === ST.WAIT && o.hold > Date.now())) d.pending++; });
      tickets_().forEach(function (x) { if (x.status === TK.OK || x.status === TK.USED) { d.valid++; d.wine += x.wine; } if (x.status === TK.USED) { d.inside++; d.wineIn += x.wine; } });
      return { ok: true, price: c.price, seats: pool_(c, all), detail: d };
    }
  }
  return { ok: false, error: 'Không rõ thao tác' };
}
function plain_(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); }
