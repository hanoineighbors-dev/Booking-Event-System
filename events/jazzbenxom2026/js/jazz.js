(function () {
'use strict';
var C = window.JZ_CONFIG, E = C.EVENT, API = window.JZ_API;
var $ = function (s, r) { return (r || document).querySelector(s); };
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var ORDER_KEY = API.demo ? 'jz24_order_demo2' : 'jz24_order', POLL = API.demo ? 1500 : 15000;
var S = { info: { price: C.PRICE, winePrice: C.WINE_PRICE, maxWine: C.MAX_WINE, seats: null, online: true, maxPerOrder: C.MAX, holdHours: C.HOLD_HOURS }, qty: 1, wine: 0, order: null, poll: 0, tick: 0 };

function money(n) { return Number(n || 0).toLocaleString('vi-VN').replace(/,/g, '.') + 'đ'; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function k(n) { return n % 1000 ? money(n) : n / 1000 + 'k'; }
function what(o) { return o.qty + ' chỗ' + (o.wine ? ', ' + o.wine + ' ly vang đầy' : ''); }
function pad(n) { return (n < 10 ? '0' : '') + n; }
var store = {
  get: function () { try { return JSON.parse(localStorage.getItem(ORDER_KEY)); } catch (e) { return null; } },
  set: function (v) { try { localStorage.setItem(ORDER_KEY, JSON.stringify(v)); } catch (e) { } },
  del: function () { try { localStorage.removeItem(ORDER_KEY); } catch (e) { } }
};

$('#fMap').href = E.mapUrl;
document.querySelectorAll('[data-inbox]').forEach(function (a) { a.href = E.inbox; });
if (API.demo) { var dm = document.createElement('div'); dm.className = 'demo'; dm.textContent = 'BẢN XEM TRƯỚC · dữ liệu giả'; document.body.appendChild(dm); }

/* ───── số chỗ và số lượng ───── */
function maxQty() { return Math.min(S.info.maxPerOrder, S.info.seats ? S.info.seats.left : S.info.maxPerOrder); }
function render() {
  var i = S.info, s = i.seats, full = !!(s && s.left <= 0), open = API.ready && i.online !== false && !full;
  S.qty = Math.max(1, Math.min(S.qty, Math.max(1, maxQty())));
  $('#qty').textContent = S.qty;
  $('#minus').disabled = S.qty <= 1; $('#plus').disabled = S.qty >= maxQty();
  S.wine = i.winePrice ? Math.max(0, Math.min(S.wine, i.maxWine)) : 0;
  $('#wineRow').hidden = !i.winePrice; $('#wine').textContent = S.wine;
  $('#wMinus').disabled = S.wine <= 0; $('#wPlus').disabled = S.wine >= i.maxWine;
  $('#price').textContent = k(i.price); $('#winePrice').textContent = k(i.winePrice);
  $('#sumSeat').innerHTML = '<span>' + S.qty + ' vé vào cửa</span><span>' + money(S.qty * i.price) + '</span>';
  $('#sumWine').hidden = !S.wine; $('#sumWine').innerHTML = '<span>' + S.wine + ' ly vang nóng đầy</span><span>' + money(S.wine * i.winePrice) + '</span>';
  $('#total').textContent = money(S.qty * i.price + S.wine * i.winePrice);
  $('#holdH').textContent = i.holdHours;
  $('#buyer').hidden = !open; $('#closed').hidden = open;
  $('#closedMsg').textContent = !API.ready ? 'Trang đặt vé sắp mở. Trong lúc chờ, bạn nhắn cho Xóm để giữ chỗ nhé.'
    : full ? 'Nhà đã kín chỗ cho đêm nhạc này rồi. Bạn nhắn cho Xóm để hỏi chỗ trống phút cuối nhé.'
    : 'Đặt trước đã đóng rồi. Bạn nhắn cho Xóm để hỏi chỗ còn lại nhé.';
  $('#slots').hidden = !s;
  if (s) {
    $('#taken').textContent = s.taken; $('#cap').textContent = s.cap;
    $('#bar').style.width = (s.cap ? s.taken / s.cap * 100 : 0) + '%';
    $('#left').textContent = full ? 'Đã kín chỗ' : 'Còn ' + s.left + ' chỗ';
  }
}
$('#minus').addEventListener('click', function () { S.qty--; render(); });
$('#plus').addEventListener('click', function () { S.qty++; render(); });
$('#wMinus').addEventListener('click', function () { S.wine--; render(); });
$('#wPlus').addEventListener('click', function () { S.wine++; render(); });
function load() { return API.get({ action: 'stats' }).then(function (r) { if (r && r.ok) { S.info = r; render(); } }).catch(function () { }); }
render(); load();
setInterval(function () { if (!document.hidden && API.ready) load(); }, 60000);

/* ───── form ───── */
var FIELDS = { name: '#bName', phone: '#bPhone', email: '#bEmail' };
function setErr(f, m) {
  if (f === 'form') { $('#formErr').textContent = m; return; }
  var inp = $(FIELDS[f]); $('#' + inp.id + 'Err').textContent = m; inp.setAttribute('aria-invalid', m ? 'true' : 'false');
}
Object.keys(FIELDS).forEach(function (f) { $(FIELDS[f]).addEventListener('input', function () { setErr(f, ''); }); });
function validate(b) {
  var bad = [];
  if (b.name.length < 2) { setErr('name', 'Cho chúng mình biết tên bạn nhé'); bad.push('name'); }
  if (!/^\+?\d{9,14}$/.test(b.phone.replace(/[\s.()-]/g, ''))) { setErr('phone', 'Số điện thoại chưa đúng'); bad.push('phone'); }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(b.email)) { setErr('email', 'Email chưa đúng, vé sẽ gửi về đây'); bad.push('email'); }
  if (bad.length) $(FIELDS[bad[0]]).focus();
  return !bad.length;
}
$('#buyer').addEventListener('submit', function (e) {
  e.preventDefault(); setErr('form', '');
  var b = { name: $('#bName').value.trim(), phone: $('#bPhone').value.trim(), email: $('#bEmail').value.trim(), note: $('#bNote').value.trim() };
  if (!validate(b)) return;
  var btn = $('#submitBtn'), txt = btn.textContent; btn.disabled = true; btn.textContent = 'Đang giữ chỗ…';
  API.post({ action: 'create', buyer: b, qty: S.qty, wine: S.wine }).then(function (r) {
    if (!r || !r.ok) {
      setErr('form', (r && r.error) || 'Có gì đó chưa ổn, bạn thử lại giúp nhé.');
      if (r && r.seats) { S.info.seats = r.seats; render(); }
      if (r && r.code === 'CLOSED') load();
      return;
    }
    S.order = { orderId: r.orderId, amount: r.amount, note: r.transferNote, holdUntil: r.holdUntil, qty: r.qty, wine: r.wine, bank: r.bank, email: b.email, stage: 'pay' };
    store.set(S.order); S.qty = 1; S.wine = 0; load(); openSheet();
  }).catch(function () { setErr('form', 'Mạng chập chờn, bạn thử lại giúp nhé.'); })
    .then(function () { btn.disabled = false; btn.textContent = txt; });
});

/* ───── tờ thanh toán ───── */
var lastFocus = null;
function openSheet() {
  lastFocus = document.activeElement;
  $('#sheet').hidden = false; document.body.style.overflow = 'hidden'; $('#resume').hidden = true;
  renderSheet();
}
function closeSheet() {
  $('#sheet').hidden = true; document.body.style.overflow = '';
  clearInterval(S.tick); clearTimeout(S.poll); showResume();
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
function newOrder() { store.del(); S.order = null; closeSheet(); $('#ve').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
function qrImg(o) {
  if (API.demo) return '<p class="fakeqr">Mã VietQR<br>hiện ở đây khi chạy thật</p>';
  var b = o.bank;
  return '<img src="https://img.vietqr.io/image/' + encodeURIComponent(b.bin) + '-' + encodeURIComponent(b.account) + '-compact2.png?amount=' + o.amount + '&addInfo=' + encodeURIComponent(o.note) +
    (b.holder ? '&accountName=' + encodeURIComponent(b.holder) : '') + '" alt="Mã VietQR chuyển ' + money(o.amount) + '" width="280" height="280">';
}
function row(k, v, copy) { return '<div class="r"><span>' + k + '</span><b>' + esc(v) + '</b>' + (copy ? '<button type="button" class="copy" data-copy="' + esc(copy) + '" aria-label="Chép ' + k.toLowerCase() + '">Chép</button>' : '') + '</div>'; }
function renderSheet() {
  var o = S.order, h = ''; clearInterval(S.tick); clearTimeout(S.poll);
  var oid = '<p class="oid">Mã đơn <b>' + esc(o.orderId) + '</b>' + (o.qty ? ' · ' + what(o) : '') + '</p>';
  if (o.stage === 'pay') {
    h = '<h3 id="sheetTitle" tabindex="-1">Chuyển khoản để giữ chỗ</h3>' + oid + '<p class="amount">' + money(o.amount) + '</p><p class="timer">Chỗ được giữ thêm <b id="hold">--:--:--</b></p>' +
      '<div class="qr">' + qrImg(o) + '</div><div class="bank">' + row('Ngân hàng', o.bank.name) + row('Số tài khoản', o.bank.account, o.bank.account) + (o.bank.holder ? row('Chủ tài khoản', o.bank.holder) : '') +
      row('Số tiền', money(o.amount), String(o.amount)) + row('Nội dung', o.note, o.note) + '</div>' +
      '<p class="warn">Bạn ghi đúng nội dung <b>' + esc(o.note) + '</b> để chúng mình nhận ra đơn. Chuyển xong thì bấm nút bên dưới.</p>' +
      '<div class="acts"><p class="formerr" id="sheetErr" role="alert"></p><button type="button" class="btn wide" id="paidBtn">Mình đã chuyển khoản</button><button type="button" class="btn ghost wide" data-close>Để sau, lưu đơn lại</button></div>';
  } else if (o.stage === 'wait') {
    h = '<h3 id="sheetTitle" tabindex="-1">Cảm ơn bạn, chúng mình đang kiểm tra</h3>' + oid +
      '<p class="msg">Khi tiền về, vé hiện ngay ở đây và gửi tới <b>' + esc(o.email || 'email của bạn') + '</b>. Bạn đóng trang cũng được, lúc nào quay lại vẫn xem được đơn.</p><div class="acts"><button type="button" class="btn ghost wide" data-close>Đóng</button></div>';
  } else if (o.stage === 'done') {
    h = '<h3 id="sheetTitle" tabindex="-1">Hẹn bạn đêm Giáng sinh!</h3>' + oid + '<p class="msg">Mỗi người một vé. Bạn mở từng vé để lưu ảnh hoặc gửi cho người đi cùng, tới cửa chỉ cần đưa mã QR.</p><div class="tlist">' +
      (o.tickets || []).map(function (k, i) { return '<a href="ve.html?t=' + encodeURIComponent(k.token) + (API.demo ? '&demo=1' : '') + '" target="_blank" rel="noopener"><span><b>Vé ' + (i + 1) + '</b> ' + esc(k.id) + (k.wine ? ' · kèm ' + k.wine + ' ly vang' : '') + (k.status === 'Đã dùng' ? ' · đã vào cửa' : '') + '</span><i>Mở vé</i></a>'; }).join('') +
      '</div><div class="acts"><button type="button" class="btn ghost wide" data-close>Đóng</button><button type="button" class="btn ghost wide" data-new>Đặt thêm đơn khác</button></div>';
  } else {
    h = '<h3 id="sheetTitle" tabindex="-1">Đơn đã hết giờ giữ chỗ</h3>' + oid + '<p class="msg">Chúng mình chưa nhận được chuyển khoản nên đã trả chỗ lại. Nếu bạn đã chuyển rồi, <a href="' + esc(E.inbox) + '" target="_blank" rel="noopener">nhắn cho Xóm</a> kèm mã đơn nhé.</p>' +
      '<div class="acts"><button type="button" class="btn wide" data-new>Đặt đơn mới</button></div>';
  }
  $('#sheetIn').innerHTML = '<button type="button" class="x" data-close aria-label="Đóng">×</button>' + h;
  if (o.stage === 'pay') {
    var end = new Date(o.holdUntil).getTime(), t = function () {
      var z = Math.max(0, Math.floor((end - Date.now()) / 1000)); $('#hold').textContent = pad(Math.floor(z / 3600)) + ':' + pad(Math.floor(z % 3600 / 60)) + ':' + pad(z % 60);
      if (!z) { clearInterval(S.tick); checkStatus(); }
    };
    t(); S.tick = setInterval(t, 1000);
    $('#paidBtn').addEventListener('click', markPaid);
  }
  if (o.stage === 'wait') poll();
  $('#sheetTitle').focus({ preventScroll: true });
}
$('#sheet').addEventListener('click', function (e) {
  if (e.target === this || e.target.closest('[data-close]')) return closeSheet();
  if (e.target.closest('[data-new]')) return newOrder();
  var c = e.target.closest('.copy'); if (!c) return;
  var show = function (m) { c.textContent = m; setTimeout(function () { c.textContent = 'Chép'; }, 1600); };
  if (navigator.clipboard) navigator.clipboard.writeText(c.dataset.copy).then(function () { show('Đã chép'); }, function () { show('Chưa được'); }); else show('Chưa được');
});
document.addEventListener('keydown', function (e) {
  if ($('#sheet').hidden) return;
  if (e.key === 'Escape') return closeSheet();
  if (e.key !== 'Tab') return; // giữ tiêu điểm trong tờ thanh toán
  var f = $('#sheetIn').querySelectorAll('button,a[href]'), a = document.activeElement;
  if (e.shiftKey && (a === f[0] || a === $('#sheetTitle'))) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});
function markPaid() {
  var b = $('#paidBtn'), fail = function (m) { b.disabled = false; b.textContent = 'Mình đã chuyển khoản'; $('#sheetErr').textContent = m; };
  b.disabled = true; b.textContent = 'Đang gửi…';
  API.post({ action: 'paid', orderId: S.order.orderId }).then(function (r) {
    if (r && r.ok) S.order.stage = 'wait'; else if (r && r.code === 'EXPIRED') S.order.stage = 'cancel'; else return fail((r && r.error) || 'Chưa gửi được, bạn bấm lại giúp nhé.');
    store.set(S.order); if (!$('#sheet').hidden) renderSheet(); else showResume();
  }).catch(function () { fail('Mạng chập chờn, bạn bấm lại giúp nhé.'); });
}
function poll() { clearTimeout(S.poll); S.poll = setTimeout(checkStatus, POLL); }
function checkStatus() {
  var o = S.order; if (!o) return Promise.resolve();
  return API.get({ action: 'status', orderId: o.orderId }).then(function (r) {
    if (!r || !r.ok || S.order !== o) return;
    var prev = o.stage;
    o.amount = r.amount; o.qty = r.qty; o.wine = r.wine; o.holdUntil = r.holdUntil; o.bank = r.bank; o.tickets = r.tickets;
    o.stage = { 'Đã xác nhận': 'done', 'Đã huỷ': 'cancel', 'Khách báo đã chuyển': 'wait' }[r.status] || 'pay';
    store.set(o);
    if ($('#sheet').hidden) showResume(); else if (prev !== o.stage) renderSheet();
  }).catch(function () { }).then(function () { if (S.order === o && o.stage === 'wait' && !$('#sheet').hidden) poll(); });
}
function showResume() {
  var o = S.order; $('#resume').hidden = !o || !$('#sheet').hidden; if (!o) return;
  $('#resumeId').textContent = o.orderId + { done: ' · đã có vé', wait: ' · đang kiểm tra', cancel: ' · hết giờ giữ chỗ', pay: ' · chờ chuyển khoản' }[o.stage];
}
$('#resumeBtn').addEventListener('click', function () { openSheet(); checkStatus(); });
$('#resumeX').addEventListener('click', function () { $('#resume').hidden = true; });
S.order = store.get();
if (S.order) checkStatus().then(showResume);
})();
