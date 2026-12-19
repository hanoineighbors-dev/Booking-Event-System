(function () {
'use strict';
var C = window.CD_CONFIG, E = C.EVENT, API = window.CD_API;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var ORDER_KEY = 'cd27_order';
var state = { info: null, qty: {}, order: null, poll: null, tick: null };

function money(n) { return Number(n || 0).toLocaleString('vi-VN').replace(/,/g, '.') + 'đ'; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function pad(n) { return (n < 10 ? '0' : '') + n; }
var store = {
  get: function () { try { return JSON.parse(localStorage.getItem(ORDER_KEY)); } catch (e) { return null; } },
  set: function (v) { try { localStorage.setItem(ORDER_KEY, JSON.stringify(v)); } catch (e) { } },
  del: function () { try { localStorage.removeItem(ORDER_KEY); } catch (e) { } }
};

/* ───── thông tin sự kiện ───── */
$('#fWhen').textContent = E.whenText;
$('#fMap').textContent = E.where + ' · ' + E.address;
$('#fMap').href = E.mapUrl;
if (E.fanpage) $('#fanLink').innerHTML = '· <a href="' + esc(E.fanpage) + '" target="_blank" rel="noopener">Nhắn cho chúng mình</a>';
if (API.demo) { var dm = document.createElement('div'); dm.className = 'demo'; dm.textContent = 'BẢN THỬ · dữ liệu giả'; document.body.appendChild(dm); }

/* ───── đồng hồ đếm ngược ───── */
var target = new Date(E.midnight).getTime(), ended = new Date(E.end).getTime();
function clock() {
  var now = Date.now(), d = Math.max(0, target - now), s = Math.floor(d / 1000);
  $('#cD').textContent = pad(Math.floor(s / 86400));
  $('#cH').textContent = pad(Math.floor(s % 86400 / 3600));
  $('#cM').textContent = pad(Math.floor(s % 3600 / 60));
  $('#cS').textContent = pad(s % 60);
  if (d === 0) {
    $('#clock').classList.add('zero');
    $('#clockNote').textContent = now < ended ? 'Chúc mừng năm mới, hàng xóm!' : 'Hẹn bạn ở lần đếm ngược sau.';
    burst = true;
  }
}
clock(); setInterval(clock, 1000);

/* ───── bầu trời: sao lấp lánh + pháo hoa nhỏ ───── */
var burst = false;
(function sky() {
  var cv = $('#sky'), x = cv.getContext('2d'), W, H, dpr = Math.min(2, window.devicePixelRatio || 1), stars = [], sparks = [], last = 0;
  function size() { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; stars = []; var n = Math.round(innerWidth * innerHeight / 9000); for (var i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * H * .8, r: (Math.random() * 1.2 + .3) * dpr, p: Math.random() * 6.28, s: .5 + Math.random() * 1.5 }); }
  size(); addEventListener('resize', size);
  var cols = ['#ecd3a6', '#D4B282', '#FAF7F2', '#B85C38', '#C8BFAF'];
  function firework() {
    var cx = W * (.15 + Math.random() * .7), cy = H * (.12 + Math.random() * .35), col = cols[Math.floor(Math.random() * cols.length)], n = 46 + Math.floor(Math.random() * 30);
    for (var i = 0; i < n; i++) { var a = i / n * 6.283, v = (1.2 + Math.random() * 1.8) * dpr; sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, col: col }); }
  }
  function frame(t) {
    x.clearRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) { var s = stars[i], o = reduce ? .6 : .35 + .35 * Math.sin(t / 1000 * s.s + s.p); x.globalAlpha = o; x.fillStyle = '#FAF7F2'; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 6.283); x.fill(); }
    if (!reduce) {
      var gap = burst ? 380 : 2600;
      if (t - last > gap && !document.hidden) { firework(); last = t; }
      for (var j = sparks.length - 1; j >= 0; j--) {
        var p = sparks[j]; p.x += p.vx; p.y += p.vy; p.vy += .025 * dpr; p.vx *= .985; p.vy *= .985; p.life -= .011;
        if (p.life <= 0) { sparks.splice(j, 1); continue; }
        x.globalAlpha = p.life * .85; x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, 1.6 * dpr, 0, 6.283); x.fill();
      }
    }
    x.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ───── vé ───── */
function demoInfo() {
  var T = C.DEMO.TICKETS, out = {};
  Object.keys(T).forEach(function (k) { out[k] = { name: T[k].name, price: T[k].price, door: T[k].door, seats: T[k].seats, desc: T[k].desc, cap: T[k].cap, left: T[k].cap }; });
  return { tickets: out, online: true, maxPerOrder: C.DEMO.MAX_PER_ORDER, holdHours: C.DEMO.HOLD_HOURS, bank: C.DEMO.BANK, placeholder: true };
}
function types() { return Object.keys(state.info.tickets); }
function renderTickets() {
  var inf = state.info, g = $('#tgrid'), h = '';
  types().forEach(function (k) {
    var t = inf.tickets[k], q = state.qty[k] || 0, max = Math.min(inf.maxPerOrder[k] || 0, t.left), sold = t.left <= 0;
    var leftTxt = inf.placeholder ? '&nbsp;' : sold ? 'Đã kín chỗ' : t.left <= Math.max(3, Math.ceil(t.cap * .15)) ? 'Chỉ còn ' + t.left + (t.seats > 1 ? ' bàn' : ' chỗ') : 'Còn ' + t.left + (t.seats > 1 ? ' bàn' : ' chỗ');
    h += '<article class="tk' + (q ? ' on' : '') + (sold ? ' soldout' : '') + '" data-k="' + k + '">' +
      '<div class="nm">' + esc(t.name) + '</div>' +
      '<div class="pr">' + money(t.price) + (t.seats > 1 ? ' <small>/ bàn ' + t.seats + ' người</small>' : ' <small>/ người</small>') + '</div>' +
      '<p class="ds">' + esc(t.desc) + '</p>' +
      (t.door && t.door !== t.price ? '<div class="door">Mua ở cửa (nếu còn): ' + money(t.door) + '</div>' : '') +
      '<div class="left' + (!sold && /Chỉ/.test(leftTxt) ? ' low' : '') + '">' + leftTxt + '</div>' +
      '<div class="step" role="group" aria-label="Số lượng ' + esc(t.name) + '">' +
        '<button type="button" data-d="-1" aria-label="Bớt"' + (q <= 0 || !inf.online ? ' disabled' : '') + '>−</button>' +
        '<output aria-live="polite">' + q + '</output>' +
        '<button type="button" data-d="1" aria-label="Thêm"' + (q >= max || !inf.online ? ' disabled' : '') + '>+</button></div>' +
      '</article>';
  });
  g.innerHTML = h;
  $('#closedBox').hidden = inf.online !== false;
  $('#buyer').hidden = inf.online === false;
  $('#holdH').textContent = inf.holdHours || 12;
  updateSum();
}
$('#tgrid').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-d]'); if (!b) return;
  var k = b.closest('.tk').dataset.k, t = state.info.tickets[k], max = Math.min(state.info.maxPerOrder[k] || 0, t.left);
  state.qty[k] = Math.max(0, Math.min(max, (state.qty[k] || 0) + (+b.dataset.d)));
  setErr('form', '');
  renderTickets();
});
function totals() {
  var tot = 0, n = 0, lines = [];
  types().forEach(function (k) { var q = state.qty[k] || 0, t = state.info.tickets[k]; if (q) { tot += q * t.price; n += q; lines.push('<div class="ln"><span>' + q + ' × ' + esc(t.name) + '</span><span>' + money(q * t.price) + '</span></div>'); } });
  return { tot: tot, n: n, lines: lines };
}
function updateSum() {
  var s = totals();
  $('#sumLines').innerHTML = s.n ? s.lines.join('') : '<p class="muted">Bạn chưa chọn vé nào.</p>';
  $('#sumTot').textContent = money(s.tot);
}
function load() {
  return API.get({ action: 'stats' }).then(function (r) {
    if (r && r.ok) { state.info = r; types().forEach(function (k) { state.qty[k] = Math.min(state.qty[k] || 0, r.tickets[k].left); }); renderTickets(); }
  }).catch(function () { });
}
state.info = demoInfo(); renderTickets(); load();

/* ───── form ───── */
function setErr(f, m) {
  if (f === 'form') { $('#formErr').textContent = m; return; }
  var p = $('.ferr[data-for="' + f + '"]'); if (p) p.textContent = m;
  var inp = { name: '#bName', phone: '#bPhone', email: '#bEmail' }[f]; if (inp) $(inp).classList.toggle('bad', !!m);
}
['name', 'phone', 'email'].forEach(function (f) { $({ name: '#bName', phone: '#bPhone', email: '#bEmail' }[f]).addEventListener('input', function () { setErr(f, ''); }); });
function validate() {
  var ok = true, first = null, n = $('#bName').value.trim(), ph = $('#bPhone').value.replace(/\D/g, ''), em = $('#bEmail').value.trim();
  if (n.length < 2) { setErr('name', 'Cho chúng mình biết tên bạn nhé'); ok = false; first = first || $('#bName'); }
  if (!/^(0|84)\d{9,10}$/.test(ph)) { setErr('phone', 'Số điện thoại chưa đúng'); ok = false; first = first || $('#bPhone'); }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setErr('email', 'Email chưa đúng, vé sẽ gửi về đây'); ok = false; first = first || $('#bEmail'); }
  if (!totals().n) { setErr('form', 'Bạn chọn ít nhất một vé ở trên giúp chúng mình.'); ok = false; }
  if (first) first.focus();
  return ok;
}
$('#buyer').addEventListener('submit', function (e) {
  e.preventDefault(); setErr('form', '');
  if (!validate()) return;
  var btn = $('#submitBtn'); btn.disabled = true; btn.textContent = 'Đang giữ chỗ…';
  var items = {}; types().forEach(function (k) { items[k] = state.qty[k] || 0; });
  API.post({ action: 'create', buyer: { name: $('#bName').value.trim(), phone: $('#bPhone').value.trim(), email: $('#bEmail').value.trim(), note: $('#bNote').value.trim() }, items: items })
    .then(function (r) {
      if (!r || !r.ok) {
        setErr('form', (r && r.error) || 'Có gì đó chưa ổn, bạn thử lại giúp nhé.');
        if (r && r.tickets) { state.info.tickets = r.tickets; renderTickets(); }
        if (r && r.code === 'CLOSED') load();
        return;
      }
      state.order = { orderId: r.orderId, amount: r.amount, note: r.transferNote, holdUntil: r.holdUntil, items: r.items, bank: r.bank || state.info.bank, email: $('#bEmail').value.trim(), stage: 'pay' };
      store.set(state.order);
      types().forEach(function (k) { state.qty[k] = 0; });
      renderTickets(); load();
      openSheet();
    })
    .catch(function () { setErr('form', 'Mạng chập chờn, bạn thử lại giúp nhé.'); })
    .then(function () { btn.disabled = false; btn.textContent = 'Giữ chỗ & chuyển khoản'; });
});

/* ───── tờ thanh toán ───── */
var lastFocus = null;
function qrUrl(o) { var b = o.bank; return 'https://img.vietqr.io/image/' + encodeURIComponent(b.bin) + '-' + encodeURIComponent(b.account) + '-compact2.png?amount=' + o.amount + '&addInfo=' + encodeURIComponent(o.note) + (b.holder ? '&accountName=' + encodeURIComponent(b.holder) : ''); }
function copyBtn(v) { return '<button type="button" class="copy" data-copy="' + esc(v) + '">Chép</button>'; }
function itemsText(items) { return types().filter(function (k) { return items && items[k]; }).map(function (k) { return items[k] + ' × ' + state.info.tickets[k].name; }).join(', '); }
function openSheet() {
  lastFocus = document.activeElement;
  $('#sheet').hidden = false; document.body.style.overflow = 'hidden';
  $('#resume').hidden = true;
  renderSheet();
}
function closeSheet() {
  $('#sheet').hidden = true; document.body.style.overflow = '';
  clearInterval(state.tick); clearTimeout(state.poll);
  showResume();
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
function renderSheet() {
  var o = state.order, s = $('#sheetIn'); clearInterval(state.tick); clearTimeout(state.poll);
  var x = '<button type="button" class="x" id="sheetX" aria-label="Đóng">×</button>';
  if (o.stage === 'pay') {
    s.innerHTML = x + '<h3 id="sheetTitle">Chuyển khoản để giữ chỗ</h3><p class="oid">Mã đơn <b>' + esc(o.orderId) + '</b>' + (o.items ? ' · ' + esc(itemsText(o.items)) : '') + '</p>' +
      '<div class="amount">' + money(o.amount) + '</div><p class="timer">Giữ chỗ còn <b id="hold">--:--:--</b></p>' +
      '<div class="qr"><img src="' + qrUrl(o) + '" alt="Mã VietQR chuyển khoản ' + money(o.amount) + '" width="280" height="280"></div>' +
      '<div class="bank">' +
        '<div class="r"><span>Ngân hàng</span><b>' + esc(o.bank.name) + '</b></div>' +
        '<div class="r"><span>Số tài khoản</span><b>' + esc(o.bank.account) + '</b>' + copyBtn(o.bank.account) + '</div>' +
        (o.bank.holder ? '<div class="r"><span>Chủ tài khoản</span><b>' + esc(o.bank.holder) + '</b></div>' : '') +
        '<div class="r"><span>Số tiền</span><b>' + money(o.amount) + '</b>' + copyBtn(String(o.amount)) + '</div>' +
        '<div class="r"><span>Nội dung</span><b class="note">' + esc(o.note) + '</b>' + copyBtn(o.note) + '</div>' +
      '</div>' +
      '<div class="warn">Ghi <b>đúng nội dung ' + esc(o.note) + '</b> để chúng mình nhận ra đơn của bạn. Chuyển xong, bấm nút bên dưới nhé.</div>' +
      '<div class="acts"><button type="button" class="btn gold big wide" id="paidBtn">Mình đã chuyển khoản</button>' +
      '<button type="button" class="btn ghost wide" id="laterBtn">Để sau, lưu đơn lại</button></div>';
    var end = new Date(o.holdUntil).getTime();
    var t = function () { var d = Math.max(0, end - Date.now()), z = Math.floor(d / 1000), el = $('#hold'); if (!el) return; el.textContent = pad(Math.floor(z / 3600)) + ':' + pad(Math.floor(z % 3600 / 60)) + ':' + pad(z % 60); if (!d) { clearInterval(state.tick); checkStatus(); } };
    t(); state.tick = setInterval(t, 1000);
    $('#paidBtn').addEventListener('click', markPaid);
    $('#laterBtn').addEventListener('click', closeSheet);
  } else if (o.stage === 'wait') {
    s.innerHTML = x + '<div class="wait"><div class="spin" aria-hidden="true"></div><h3 id="sheetTitle">Cảm ơn bạn, chúng mình đang kiểm tra</h3>' +
      '<p class="oid">Mã đơn <b>' + esc(o.orderId) + '</b> · ' + money(o.amount) + '</p>' +
      '<p class="muted" style="margin-top:12px">Khi tiền về, vé sẽ hiện ngay ở đây và gửi tới <b>' + esc(o.email || 'email của bạn') + '</b>. Bạn có thể đóng trang, lúc nào quay lại cũng xem được đơn.</p></div>' +
      '<div class="acts"><button type="button" class="btn ghost wide" id="laterBtn">Đóng</button></div>';
    $('#laterBtn').addEventListener('click', closeSheet);
    poll(API.demo ? 2500 : 15000);
  } else if (o.stage === 'done') {
    var list = (o.tickets || []).map(function (k) {
      return '<a href="ve.html?t=' + encodeURIComponent(k.token) + '" target="_blank" rel="noopener"><span><b>' + esc(k.label) + '</b><br><span>' + esc(k.id) + (k.status === 'Đã dùng' ? ' · đã vào cửa' : '') + '</span></span><i>Mở vé →</i></a>';
    }).join('');
    s.innerHTML = x + '<div class="center"><div class="okmark" aria-hidden="true">✓</div><h3 id="sheetTitle">Hẹn bạn đêm 31.12!</h3><p class="oid">Đơn <b>' + esc(o.orderId) + '</b> đã xác nhận.</p></div>' +
      '<p class="muted" style="margin-top:14px">Mỗi người một vé. Mở từng vé để lưu ảnh hoặc gửi cho bạn đi cùng. Ở cửa, chỉ cần đưa mã QR.</p>' +
      '<div class="tlist">' + list + '</div>' +
      '<div class="acts"><button type="button" class="btn ghost wide" id="laterBtn">Đóng</button><button type="button" class="btn ghost wide" id="newBtn">Đặt thêm đơn khác</button></div>';
    $('#laterBtn').addEventListener('click', closeSheet);
    $('#newBtn').addEventListener('click', function () { store.del(); state.order = null; closeSheet(); $('#ve').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
  } else if (o.stage === 'cancel') {
    s.innerHTML = x + '<h3 id="sheetTitle">Đơn đã hết hạn giữ chỗ</h3><p class="oid">Mã đơn <b>' + esc(o.orderId) + '</b></p>' +
      '<p class="muted" style="margin-top:12px">Chúng mình chưa nhận được chuyển khoản trong thời gian giữ chỗ nên đã trả chỗ lại. Nếu bạn đã chuyển rồi, nhắn chúng mình kèm mã đơn để được kiểm tra nhé.</p>' +
      '<div class="acts"><button type="button" class="btn gold wide" id="newBtn">Đặt đơn mới</button></div>';
    $('#newBtn').addEventListener('click', function () { store.del(); state.order = null; closeSheet(); $('#ve').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
  }
  $('#sheetX').addEventListener('click', closeSheet);
  setTimeout(function () { var f = $('#sheetIn h3'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); } }, 30);
}
$('#sheet').addEventListener('click', function (e) {
  if (e.target === $('#sheet')) closeSheet();
  var c = e.target.closest('.copy');
  if (c) {
    var v = c.dataset.copy, done = function () { c.textContent = 'Đã chép'; c.classList.add('done'); setTimeout(function () { c.textContent = 'Chép'; c.classList.remove('done'); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, done); else done();
  }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });

function markPaid() {
  var b = $('#paidBtn'); b.disabled = true; b.textContent = 'Đang gửi…';
  API.post({ action: 'paid', orderId: state.order.orderId }).then(function (r) {
    if (r && r.ok) { state.order.stage = 'wait'; store.set(state.order); renderSheet(); }
    else if (r && r.code === 'EXPIRED') { state.order.stage = 'cancel'; store.set(state.order); renderSheet(); }
    else { b.disabled = false; b.textContent = 'Mình đã chuyển khoản'; alertIn((r && r.error) || 'Chưa gửi được, bạn bấm lại giúp nhé.'); }
  }).catch(function () { b.disabled = false; b.textContent = 'Mình đã chuyển khoản'; alertIn('Mạng chập chờn, bạn bấm lại giúp nhé.'); });
}
function alertIn(m) { var a = $('#sheetIn .acts'); var p = $('.formerr', a) || document.createElement('p'); p.className = 'formerr'; p.textContent = m; a.insertBefore(p, a.firstChild); }

function checkStatus() {
  if (!state.order) return Promise.resolve();
  return API.get({ action: 'status', orderId: state.order.orderId }).then(function (r) {
    if (!r || !r.ok || !state.order) return;
    var o = state.order, prev = o.stage;
    o.amount = r.amount || o.amount; o.items = r.items || o.items; o.holdUntil = r.holdUntil || o.holdUntil; o.note = o.note || o.orderId.replace('-', ''); o.bank = r.bank || o.bank || state.info.bank;
    if (r.status === 'Đã xác nhận') { o.stage = 'done'; o.tickets = r.tickets; }
    else if (r.status === 'Đã huỷ') o.stage = 'cancel';
    else if (r.status === 'Khách báo đã chuyển') o.stage = 'wait';
    else o.stage = 'pay';
    store.set(o);
    if (!$('#sheet').hidden && (prev !== o.stage || o.stage === 'wait')) { if (prev !== o.stage) renderSheet(); else poll(API.demo ? 2500 : 15000); }
    showResume();
  }).catch(function () { if (!$('#sheet').hidden && state.order.stage === 'wait') poll(30000); });
}
function poll(ms) { clearTimeout(state.poll); state.poll = setTimeout(checkStatus, ms); }

function showResume() {
  var o = state.order;
  if (!o || !$('#sheet').hidden) { $('#resume').hidden = true; return; }
  $('#resumeId').textContent = o.orderId + (o.stage === 'done' ? ' · đã có vé' : o.stage === 'wait' ? ' · đang kiểm tra' : o.stage === 'cancel' ? ' · hết hạn' : ' · chờ chuyển khoản');
  $('#resume').hidden = false;
}
$('#resumeBtn').addEventListener('click', function () { openSheet(); checkStatus(); });
$('#resumeX').addEventListener('click', function () { $('#resume').hidden = true; });

/* quay lại trang: đọc đơn đã lưu, hoặc ?order=CD-XXXX từ email */
var qo = new URLSearchParams(location.search).get('order');
state.order = store.get();
if (qo && (!state.order || state.order.orderId !== qo)) state.order = { orderId: qo, stage: 'wait', amount: 0, bank: state.info.bank };
if (state.order) {
  if (qo) { openSheet(); }
  checkStatus().then(function () { if (!qo) showResume(); });
}
})();
