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

/* ───── bầu trời: sao lấp lánh + pháo hoa nhỏ, mảnh ─────
   Mỗi quả: một vệt sáng bay lên, nổ thành các tia mảnh có đuôi mờ, cuối cùng lấp lánh rồi tắt.
   Thưa (4 đến 7 giây một quả, tối đa 2 quả cùng lúc), nhỏ hơn trên điện thoại, tắt khi máy bật giảm chuyển động. */
var burst = false, skyBurst = function () { };
(function sky() {
  var cv = $('#sky'), x = cv.getContext('2d'), W, H, dpr = Math.min(2, window.devicePixelRatio || 1), stars = [], rockets = [], sparks = [], next = 1200, prevT = 0;
  function size() { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; stars = []; var n = Math.round(innerWidth * innerHeight / 9000); for (var i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * H * .8, r: (Math.random() * 1.2 + .3) * dpr, p: Math.random() * 6.28, s: .5 + Math.random() * 1.5 }); }
  size(); addEventListener('resize', size);
  var cols = ['#ffd23f', '#f2e4c7', '#3ddc97', '#ff9ce9', '#8fd8ff'];
  function scale() { return Math.min(1, Math.max(.55, innerWidth / 1100)); }
  function launch(cx, cy) {
    cx = cx != null ? cx : W * (.12 + Math.random() * .76); cy = cy != null ? cy : H * (.1 + Math.random() * .28);
    rockets.push({ x: cx + (Math.random() - .5) * 40 * dpr, y: H * .92, tx: cx, ty: cy, col: cols[Math.floor(Math.random() * cols.length)] });
  }
  function explode(r) {
    var n = 34 + Math.floor(Math.random() * 18), sc = scale(), col2 = Math.random() < .35 ? cols[Math.floor(Math.random() * cols.length)] : r.col;
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.283 + Math.random() * .12, v = (1.5 + Math.random() * 1.1) * dpr * sc * 2;
      sparks.push({ x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: .007 + Math.random() * .005, col: i % 3 ? r.col : col2, tw: Math.random() < .4 });
    }
  }
  skyBurst = function (fx, fy) { if (!reduce) launch(fx != null ? W * fx : null, fy != null ? H * fy : null); };
  function frame(t) {
    var dt = Math.min(48, t - prevT || 16) / 16.7; prevT = t;
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) { var s = stars[i], o = reduce ? .6 : .35 + .35 * Math.sin(t / 1000 * s.s + s.p); x.globalAlpha = o; x.fillStyle = '#FAF7F2'; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 6.283); x.fill(); }
    if (!reduce) {
      if (t > next && !document.hidden && rockets.length + (sparks.length ? 1 : 0) < 2) { launch(); next = t + (burst ? 450 : 4000 + Math.random() * 3000); }
      x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
      for (var k = rockets.length - 1; k >= 0; k--) {
        var r = rockets[k], dy = r.ty - r.y; r.px = r.x; r.py = r.y; r.y += dy * .045 * dt; r.x += (r.tx - r.x) * .04 * dt;
        x.globalAlpha = .7; x.strokeStyle = r.col; x.lineWidth = 1.4 * dpr; x.beginPath(); x.moveTo(r.x, r.y + 14 * dpr); x.lineTo(r.x, r.y); x.stroke();
        if (Math.abs(dy) < 6 * dpr) { explode(r); rockets.splice(k, 1); }
      }
      for (var j = sparks.length - 1; j >= 0; j--) {
        var p = sparks[j]; p.px = p.x; p.py = p.y; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .018 * dpr * dt; p.vx *= Math.pow(.976, dt); p.vy *= Math.pow(.976, dt); p.life -= p.decay * dt;
        if (p.life <= 0) { sparks.splice(j, 1); continue; }
        var al = p.life * (p.tw && p.life < .45 ? (Math.sin(t / 45 + j) > 0 ? .9 : .15) : .8);
        x.globalAlpha = al; x.strokeStyle = p.col; x.lineWidth = (.6 + p.life) * dpr; x.beginPath(); x.moveTo(p.px - p.vx * 2.2, p.py - p.vy * 2.2); x.lineTo(p.x, p.y); x.stroke();
      }
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ───── intro ───── */
(function intro() {
  var root = document.documentElement, el = $('#intro');
  if (!el) return;
  if (!root.classList.contains('intro-on')) { el.remove(); return; }
  try { sessionStorage.setItem('cd27_intro', '1'); } catch (e) { }
  var done = false, timer = setTimeout(end, 2900);
  function end() {
    if (done) return; done = true; clearTimeout(timer);
    el.classList.add('out'); root.classList.remove('intro-on');
    el.style.display = 'grid'; // giữ lớp phủ trong lúc mờ dần
    setTimeout(function () { el.remove(); }, 480);
    skyBurst(.3, .2); setTimeout(function () { skyBurst(.72, .16); }, 500);
  }
  el.addEventListener('pointerdown', end);
  $('#introSkip').addEventListener('click', end);
  addEventListener('keydown', function k(e) { end(); removeEventListener('keydown', k); });
})();

/* ───── vé ───── */
function demoInfo() {
  var D = C.DEMO, T = D.TICKETS, out = {};
  Object.keys(T).forEach(function (k) { var x = T[k]; out[k] = { name: x.name, seats: x.seats, pay: x.pay, tag: x.tag, perk: x.perk, desc: x.desc, price: x.pay * D.PRICE, door: x.pay * D.DOOR, full: x.seats * D.PRICE, left: Math.floor(D.CAP_SEATS / x.seats) }; });
  return { tickets: out, seats: { cap: D.CAP_SEATS, left: D.CAP_SEATS }, online: true, maxPerOrder: C.DEMO.MAX_PER_ORDER, holdHours: C.DEMO.HOLD_HOURS, bank: C.DEMO.BANK, placeholder: true };
}
function types() { return Object.keys(state.info.tickets); }
function seatsLeftNow() {
  // chỗ còn lại sau khi trừ những gói bạn đang chọn
  var used = 0; types().forEach(function (k) { used += (state.qty[k] || 0) * state.info.tickets[k].seats; });
  return Math.max(0, (state.info.seats ? state.info.seats.left : 999) - used);
}
function renderTickets() {
  var inf = state.info, g = $('#tgrid'), h = '', free = seatsLeftNow(), cap = inf.seats ? inf.seats.cap : 0, totalLeft = inf.seats ? inf.seats.left : 0;
  var low = !inf.placeholder && totalLeft > 0 && totalLeft <= Math.max(10, Math.ceil(cap * .15));
  types().forEach(function (k) {
    var t = inf.tickets[k], q = state.qty[k] || 0, sold = t.seats > totalLeft;
    var max = Math.min(inf.maxPerOrder[k] || 0, q + Math.floor(free / t.seats));
    var leftTxt = inf.placeholder ? '&nbsp;' : sold ? 'Không còn đủ chỗ cho ' + (t.seats > 1 ? 'nhóm ' + t.seats : 'vé lẻ') : low ? 'Nhà chỉ còn ' + totalLeft + ' chỗ' : '&nbsp;';
    h += '<article class="tk' + (q ? ' on' : '') + (sold ? ' soldout' : '') + (t.seats > 1 ? ' grp' : '') + '" data-k="' + k + '">' +
      (t.tag ? '<span class="tag">' + esc(t.tag) + '</span>' : '') +
      '<div class="nm">' + esc(t.name) + '</div>' +
      '<div class="pr">' + money(t.price) + (t.seats > 1 ? ' <small>/ ' + t.seats + ' người</small>' : ' <small>/ người</small>') + '</div>' +
      (t.full > t.price ? '<div class="was"><s>' + money(t.full) + '</s> · ' + (t.seats - t.pay) + ' vé nhà mời' + (t.perk ? ' + ' + esc(t.perk) : '') + '</div>' : '') +
      '<p class="ds">' + esc(t.desc) + '</p>' +
      (t.door && t.door !== t.price ? '<div class="door">Mua ở cửa (nếu còn): ' + money(t.door) + '</div>' : '') +
      '<div class="left' + (low || sold ? ' low' : '') + '">' + leftTxt + '</div>' +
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
  var k = b.closest('.tk').dataset.k, t = state.info.tickets[k], max = Math.min(state.info.maxPerOrder[k] || 0, (state.qty[k] || 0) + Math.floor(seatsLeftNow() / t.seats));
  state.qty[k] = Math.max(0, Math.min(max, (state.qty[k] || 0) + (+b.dataset.d)));
  setErr('form', '');
  renderTickets();
});
function totals() {
  var tot = 0, n = 0, people = 0, gift = 0, lines = [];
  types().forEach(function (k) {
    var q = state.qty[k] || 0, t = state.info.tickets[k]; if (!q) return;
    tot += q * t.price; n += q; people += q * t.seats; gift += q * (t.seats - t.pay);
    lines.push('<div class="ln"><span>' + q + ' × ' + esc(t.name) + (t.perk ? ' <em>+ ' + esc(t.perk) + '</em>' : '') + '</span><span>' + money(q * t.price) + '</span></div>');
  });
  return { tot: tot, n: n, people: people, gift: gift, lines: lines };
}
/* gợi ý rủ thêm bạn: đang chọn vé lẻ mà sắp đủ nhóm thì nhắc */
function nudge() {
  var T = state.info.tickets, v = state.qty.ve || 0, free = seatsLeftNow();
  if (!T.ve || !v) return '';
  if (T.nhom6 && v >= 5 && free + v >= 6) return { to: 'nhom6', from: 6, msg: v === 5 ? 'Thêm 1 người nữa là thành <b>Nhóm 6</b>: nhà mời 1 vé và một đĩa Nachos Xá Xíu Hầm.' : 'Gộp 6 vé lẻ thành <b>Nhóm 6</b>: rẻ hơn ' + money(6 * T.ve.price - T.nhom6.price) + ', thêm đĩa Nachos Xá Xíu Hầm.' };
  if (T.nhom4 && v >= 3 && free + v >= 4) return { to: 'nhom4', from: 4, msg: v === 3 ? 'Rủ thêm 1 người là thành <b>Nhóm 4</b>: người thứ tư nhà mời.' : 'Gộp 4 vé lẻ thành <b>Nhóm 4</b>: rẻ hơn ' + money(4 * T.ve.price - T.nhom4.price) + '.' };
  if (T.nhom4 && v >= 1 && v < 3) return { msg: 'Đi 4 người thì chọn <b>Nhóm 4</b>, nhà mời 1 vé. Đi 6 người còn có thêm Nachos Xá Xíu Hầm.' };
  return '';
}
function updateSum() {
  var s = totals(), n = nudge();
  $('#sumLines').innerHTML = s.n ? s.lines.join('') + (s.people > 1 ? '<div class="ln"><span>Tổng ' + s.people + ' người' + (s.gift ? ', ' + s.gift + ' vé nhà mời' : '') + '</span><span></span></div>' : '') : '<p class="muted">Bạn chưa chọn vé nào.</p>';
  $('#sumTot').textContent = money(s.tot);
  var box = $('#nudge');
  if (n) { box.innerHTML = '<span>' + n.msg + '</span>' + (n.to ? '<button type="button" class="btn gold sm" data-to="' + n.to + '" data-from="' + n.from + '">' + ((state.qty.ve || 0) === n.from - 1 ? 'Thêm 1 người, giá không đổi' : 'Đổi sang ' + esc(state.info.tickets[n.to].name)) + '</button>' : ''); box.hidden = false; }
  else box.hidden = true;
}
$('#nudge').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-to]'); if (!b) return;
  var from = +b.dataset.from, to = b.dataset.to;
  state.qty.ve = Math.max(0, (state.qty.ve || 0) - from);
  state.qty[to] = (state.qty[to] || 0) + 1;
  renderTickets();
});
/* ───── đếm chỗ hàng xóm đã giữ (như trang Halloween) ───── */
var slotShown = -1;
function renderSlots() {
  var inf = state.info, s = inf && inf.seats; if (!s || inf.placeholder || s.taken == null) return;
  var cap = s.cap || 0, taken = Math.max(0, Math.min(cap, s.taken)), left = s.left, pct = cap ? taken / cap * 100 : 0;
  $('#slotCap').textContent = cap; $('#slotBar').setAttribute('aria-valuemax', cap); $('#slotBar').setAttribute('aria-valuenow', taken);
  $('#slotBar i').style.width = (taken ? Math.max(2, pct) : 0) + '%';
  var door = s.doorCap ? ' Nhà vẫn giữ ' + s.doorCap + ' chỗ cho khách tới cửa.' : '';
  $('#slotLeft').innerHTML = !inf.online ? 'Vé đặt trước đã đóng.' + door
    : left <= 0 ? 'Chỗ đặt trước đã kín.' + door
    : 'Còn <b>' + left + ' chỗ</b> đặt trước' + (left <= 15 ? ', bạn rủ hội nhanh tay nhé.' : ', nhận tới hết 29.12.');
  $('#slotBox').classList.toggle('hot', inf.online && left > 0 && left <= 15);
  var el = $('#slotTaken'), from = slotShown < 0 ? 0 : slotShown; slotShown = taken;
  if (from === taken || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = taken; return; }
  var t0 = performance.now(), dur = 1200;
  (function step(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (taken - from) * e); if (k < 1) requestAnimationFrame(step); })(t0);
}
var QS = new URLSearchParams(location.search), MOMO_TEST = QS.get('momotest') || '';
function load() {
  return API.get({ action: 'stats', momotest: MOMO_TEST }).then(function (r) {
    if (r && r.ok) {
      var hadMomo = !!(state.info && state.info.momo); state.info = r; types().forEach(function (k) { state.qty[k] = state.qty[k] || 0; }); renderTickets(); renderSlots();
      if (!hadMomo && r.momo && state.order && state.order.stage === 'pay' && !$('#sheet').hidden) renderSheet(); // nút MoMo hiện khi dữ liệu tới sau
    }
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
        if (r && r.tickets) { state.info.tickets = r.tickets; if (r.seats) state.info.seats = r.seats; renderTickets(); renderSlots(); }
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
    s.innerHTML = x + '<h3 id="sheetTitle">' + (state.info && state.info.momo ? 'Thanh toán để giữ chỗ' : 'Chuyển khoản để giữ chỗ') + '</h3><p class="oid">Mã đơn <b>' + esc(o.orderId) + '</b>' + (o.items ? ' · ' + esc(itemsText(o.items)) : '') + '</p>' +
      '<div class="amount">' + money(o.amount) + '</div><p class="timer">Giữ chỗ còn <b id="hold">--:--:--</b></p>' +
      (state.info && state.info.momo ?
        (o.momoMsg ? '<p class="momo-msg" role="status">' + esc(o.momoMsg) + '</p>' : '') +
        '<button type="button" class="btn momo big wide" id="momoBtn"><span class="mm" aria-hidden="true">MoMo</span>Trả ngay bằng ví MoMo' + (state.info.momo.sandbox ? ' <small>(thử)</small>' : '') + '</button>' +
        '<p class="momo-sub">Mở app MoMo, số tiền điền sẵn. Trả xong là vé hiện ngay, không cần chờ quán kiểm tra.</p>' +
        '<p class="or"><span>hoặc chuyển khoản ngân hàng</span></p>' : '') +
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
    if ($('#momoBtn')) $('#momoBtn').addEventListener('click', payMomo);
    if (o.momo && (state.momoPolls = (state.momoPolls || 0) + 1) < 40) poll(API.demo ? 2500 : 15000); // đã mở MoMo (có thể trả trên máy khác): hỏi lại định kỳ, tối đa ~10 phút
  } else if (o.stage === 'wait') {
    s.innerHTML = x + '<div class="wait"><div class="spin" aria-hidden="true"></div><h3 id="sheetTitle">Cảm ơn bạn, chúng mình đang kiểm tra</h3>' +
      '<p class="oid">Mã đơn <b>' + esc(o.orderId) + '</b> · ' + money(o.amount) + '</p>' +
      '<p class="muted" style="margin-top:12px">Khi tiền về, vé sẽ hiện ngay ở đây và gửi tới <b>' + esc(o.email || 'email của bạn') + '</b>. Bạn có thể đóng trang, lúc nào quay lại cũng xem được đơn.</p></div>' +
      '<div class="acts"><button type="button" class="btn ghost wide" id="laterBtn">Đóng</button></div>';
    $('#laterBtn').addEventListener('click', closeSheet);
    poll(API.demo ? 2500 : 15000);
  } else if (o.stage === 'done') {
    var list = (o.tickets || []).map(function (k) {
      return '<a href="ve.html?t=' + encodeURIComponent(k.token) + '" target="_blank" rel="noopener"><span><b>' + esc(k.label) + '</b>' + (k.perk ? ' · <em>+ ' + esc(k.perk) + '</em>' : '') + '<br><span>' + esc(k.id) + (k.status === 'Đã dùng' ? ' · đã vào cửa' : '') + '</span></span><i>Mở vé →</i></a>';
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
function payMomo() {
  var b = $('#momoBtn'), o = state.order; b.disabled = true; b.innerHTML = '<span class="mm" aria-hidden="true">MoMo</span>Đang mở MoMo…';
  var reset = function (m) { renderSheet(); if (m) alertIn(m); };
  API.post({ action: 'momo', orderId: o.orderId, momotest: MOMO_TEST }).then(function (r) {
    if (r && r.ok && r.payUrl) { o.momo = true; o.momoMsg = ''; store.set(o); location.href = r.payUrl; return; }
    if (r && r.code === 'PAID') { checkStatus(); return; }
    if (r && r.code === 'EXPIRED') { o.stage = 'cancel'; store.set(o); renderSheet(); return; }
    reset((r && r.error) || 'MoMo chưa mở được, bạn thử lại hoặc chuyển khoản ngân hàng nhé.');
  }).catch(function () { reset('Mạng chập chờn, bạn bấm lại giúp nhé.'); });
}
function alertIn(m) { var a = $('#sheetIn .acts'); var p = $('.formerr', a) || document.createElement('p'); p.className = 'formerr'; p.textContent = m; a.insertBefore(p, a.firstChild); }

function checkStatus() {
  if (!state.order) return Promise.resolve();
  var o0 = state.order, viaMomo = o0.momo && o0.stage !== 'done';
  // đơn đã mở MoMo: hỏi backend, backend hỏi thẳng MoMo (không cần chờ quán)
  return (viaMomo ? API.post({ action: 'momoCheck', orderId: o0.orderId }) : API.get({ action: 'status', orderId: o0.orderId })).then(function (r) {
    if (!r || !r.ok || !state.order) return;
    var o = state.order, prev = o.stage, prevMsg = o.momoMsg;
    o.momoMsg = (r.momo && r.momo.resultCode !== 0 && r.status === 'Chờ chuyển khoản' && r.momo.resultCode !== 1000) ? 'MoMo chưa nhận được thanh toán' + (r.momo.message ? ' (' + r.momo.message + ')' : '') + '. Bạn thử lại hoặc chuyển khoản ngân hàng nhé.' : '';
    o.amount = r.amount || o.amount; o.items = r.items || o.items; o.holdUntil = r.holdUntil || o.holdUntil; o.note = o.note || o.orderId.replace('-', ''); o.bank = r.bank || o.bank || state.info.bank;
    if (r.status === 'Đã xác nhận') { o.stage = 'done'; o.tickets = r.tickets; }
    else if (r.status === 'Đã huỷ') o.stage = 'cancel';
    else if (r.status === 'Khách báo đã chuyển') o.stage = 'wait';
    else o.stage = 'pay';
    store.set(o);
    if (!$('#sheet').hidden && (prev !== o.stage || prevMsg !== o.momoMsg || o.stage === 'wait' || (o.momo && o.stage === 'pay' && state.momoPolls < 40))) { if (prev !== o.stage || prevMsg !== o.momoMsg) renderSheet(); else poll(API.demo ? 2500 : 15000); }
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
var qo = QS.get('order');
state.order = store.get();
if (qo && (!state.order || state.order.orderId !== qo)) state.order = { orderId: qo, stage: 'wait', amount: 0, bank: state.info.bank };
if (qo && QS.get('momo') === '1') { // quay về từ MoMo: bỏ các tham số MoMo gắn thêm khỏi địa chỉ
  state.order.momo = true;
  try { history.replaceState(null, '', location.pathname + '?' + (API.demo && /[?&]demo=1/.test(location.search) ? 'demo=1&' : '') + 'order=' + encodeURIComponent(qo)); } catch (e) { }
}
if (state.order) {
  if (qo) { openSheet(); }
  checkStatus().then(function () { if (!qo) showResume(); });
}
})();
