(function () {
'use strict';
var C = window.JZ_CONFIG, E = C.EVENT, API = window.JZ_API, t = HNB.t, money = HNB.money;
var $ = function (s, r) { return (r || document).querySelector(s); };
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var KEY = API.demo ? 'jz24_order_demo2' : 'jz24_order';
var S = { info: { price: C.PRICE, winePrice: C.WINE_PRICE, maxWine: C.MAX_WINE, seats: null, online: true, maxPerOrder: C.MAX, holdHours: C.HOLD_HOURS }, qty: 1, wine: 0, sending: false, begun: false };

$('#fMap').href = E.mapUrl;
document.querySelectorAll('[data-inbox]').forEach(function (a) { a.href = E.inbox; });
if (API.demo) { var dm = document.createElement('div'); dm.className = 'demo'; dm.id = 'demoTag'; document.body.appendChild(dm); }

/* ───── số chỗ và số lượng ───── */
function maxQty() { return Math.min(S.info.maxPerOrder, S.info.seats ? S.info.seats.left : S.info.maxPerOrder); }
function total() { return S.qty * S.info.price + S.wine * S.info.winePrice; }
function off(b, dis) { // nút vừa bấm mà hết tác dụng thì chuyển tiêu điểm sang nút bên cạnh
  if (dis && document.activeElement === b) { var o = b.parentNode.querySelector('button:not(#' + b.id + ')'); o.disabled = false; o.focus({ preventScroll: true }); }
  b.disabled = dis;
}
function evState() { var s = S.info.seats; return HNB.eventState({ end: E.end }, { online: S.info.online, left: s ? s.left : null, cap: s && s.cap }); }
function render() {
  var i = S.info, s = i.seats, st = evState(), open = API.ready && /^(open|low)$/.test(st);
  S.qty = Math.max(1, Math.min(S.qty, Math.max(1, maxQty())));
  S.wine = i.winePrice ? Math.max(0, Math.min(S.wine, i.maxWine)) : 0;
  $('#qty').textContent = S.qty; $('#wine').textContent = S.wine;
  off($('#minus'), S.qty <= 1); off($('#plus'), S.qty >= maxQty()); off($('#wMinus'), S.wine <= 0); off($('#wPlus'), S.wine >= i.maxWine);
  $('#wineRow').hidden = !i.winePrice;
  $('#price').textContent = HNB.k(i.price); $('#winePrice').textContent = HNB.k(i.winePrice);
  $('#sumSeat').innerHTML = '<span>' + t('veVao', { n: S.qty }) + '<small>' + t('kemNem', { n: S.qty }) + '</small></span><span>' + money(S.qty * i.price) + '</span>';
  $('#sumWine').hidden = !S.wine; $('#sumWine').innerHTML = '<span>' + t('lyDay', { n: S.wine }) + '</span><span>' + money(S.wine * i.winePrice) + '</span>';
  $('#total').textContent = money(total());
  if ($('#holdH')) $('#holdH').textContent = i.holdHours;
  $('#buyer').hidden = !open; $('#closed').hidden = open;
  $('#closedMsg').textContent = t(!API.ready ? 'boxCho' : { full: 'boxKin', past: 'boxQua' }[st] || 'boxDong');
  var c = st === 'past' ? 'ctaQua' : open || !API.ready ? 'ctaDat' : 'ctaKin';
  $('#topCta').textContent = t(c); $('#heroCta').textContent = t(c + 'To');
  $('#topCta').href = $('#heroCta').href = st === 'past' ? (HNB.lang === 'en' ? '/en/events/' : '/events/') : '#ve';
  $('#slots').hidden = !s || st === 'past';
  if (s) {
    $('#taken').textContent = s.taken; $('#cap').textContent = s.cap; $('#slotLbl').textContent = t('daGiu');
    $('#bar').style.width = (s.cap ? s.taken / s.cap * 100 : 0) + '%';
    $('#left').textContent = s.left <= 0 ? t('kin') : t('con', { n: s.left });
  }
}
function step(id, k, d) {
  $(id).addEventListener('click', function () {
    S[k] += d; setErr('form', ''); render();
    if (d > 0) HNB.track('select_ticket', { event_id: E.slug, ticket_type: k === 'qty' ? 've' : 'vang_nong', ticket_quantity: S[k], order_value: total(), currency: 'VND' });
  });
}
step('#minus', 'qty', -1); step('#plus', 'qty', 1); step('#wMinus', 'wine', -1); step('#wPlus', 'wine', 1);
var tries = 0, again = 0;
function load() {
  clearTimeout(again);
  return API.get({ action: 'stats' }).then(function (r) { if (!r || !r.ok) throw new Error('stats'); S.info = r; tries = 0; render(); })
    .catch(function () { if (API.ready && tries++ < 4) again = setTimeout(load, 4000 * tries); });
}
setInterval(function () { if (!document.hidden && API.ready) load(); }, 60000);
addEventListener('online', load);

/* ───── form ───── */
var FIELDS = { name: '#bName', phone: '#bPhone', email: '#bEmail' }, errs = {};
function setErr(f, k, v) { // nhớ khoá câu lỗi để đổi tiếng thì lỗi cũng đổi theo
  errs[f] = k ? [k, v] : null; var m = k ? t(k, v) : '';
  if (f === 'form') { $('#formErr').textContent = m; return; }
  var inp = $(FIELDS[f]); $('#' + inp.id + 'Err').textContent = m; inp.setAttribute('aria-invalid', m ? 'true' : 'false');
}
Object.keys(FIELDS).forEach(function (f) { $(FIELDS[f]).addEventListener('input', function () { setErr(f, ''); }); });
function begin() { if (S.begun) return; S.begun = true; HNB.track('begin_checkout', { event_id: E.slug, ticket_quantity: S.qty, order_value: total(), currency: 'VND' }); }
$('#buyer').addEventListener('focusin', function (e) { if (/INPUT|TEXTAREA/.test(e.target.tagName)) begin(); });
function validate(b) {
  var bad = [];
  if (b.name.length < 2) { setErr('name', 'loiTen'); bad.push('name'); }
  if (!HNB.phoneOk(b.phone)) { setErr('phone', 'loiSdt'); bad.push('phone'); }
  if (!HNB.emailOk(b.email)) { setErr('email', 'loiEmail'); bad.push('email'); }
  if (bad.length) $(FIELDS[bad[0]]).focus();
  return !bad.length;
}
$('#buyer').addEventListener('submit', function (e) {
  e.preventDefault(); if (S.sending) return;
  setErr('form', '');
  var b = { name: $('#bName').value.trim(), phone: $('#bPhone').value.trim(), email: $('#bEmail').value.trim(), note: $('#bNote').value.trim() };
  if (!validate(b)) return;
  var p = { action: 'create', buyer: b, qty: S.qty, wine: S.wine, lang: HNB.lang }, btn = $('#submitBtn');
  p.key = HNB.bookingKey(E.slug, [b, p.qty, p.wine]);
  begin(); S.sending = true; btn.disabled = true; btn.textContent = t('dangGiu');
  API.post(p).then(function (r) {
    if (!r || !r.ok) {
      if (r && r.seats) { S.info.seats = r.seats; render(); }
      var c = HNB.errCode(r);
      setErr('form', { FULL: 'loiFull', CLOSED: 'loiClosed', BUSY: 'loiBusy' }[c] || 'loiChung', { n: S.info.seats ? S.info.seats.left : 0 });
      if (c === 'CLOSED') load();
      return;
    }
    HNB.bookingDone(E.slug);
    HNB.track('booking_created', { event_id: E.slug, ticket_type: p.wine ? 've+vang_nong' : 've', ticket_quantity: p.qty, order_value: r.amount, currency: 'VND' });
    S.qty = 1; S.wine = 0; S.begun = false; render(); load(); don.start(r, b.email);
  }).catch(function () { setErr('form', 'loiMang'); })
    .then(function () { S.sending = false; btn.disabled = false; btn.textContent = t('giuCho'); });
});

/* ───── đơn vé: tờ thanh toán, trạng thái, vé QR (assets/js/don-ve.js) ───── */
function what(o) { return o.qty ? t('cho', { n: o.qty }) + (o.wine ? t('ly', { n: o.wine }) : '') : ''; }
var don = HNB.donVe({
  slug: E.slug, mau: 'JZ-ABC234', storeKey: KEY, api: API, E: E, demo: API.demo, qr: 'js/vendor/qrcode.js', qrPrefix: 'JZ24:',
  cls: { main: 'btn wide', ghost: 'btn ghost wide' }, what: what,
  when: function () { return t('khiNao'); }, where: function () { return t('oDau'); },
  ticketName: function (k, i) { return t('ve', { n: i + 1 }); }, ticketNote: function (k) { return k.wine ? t('kemLy', { n: k.wine }) : ''; },
  bank: function () { return S.info.bank || {}; }, pickOrder: function (r) { return r.qty ? { qty: r.qty, wine: r.wine } : {}; },
  trackOrder: function (o) { return { ticket_type: o.wine ? 've+vang_nong' : 've', ticket_quantity: o.qty }; },
  onNew: function () { $('#ve').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
});
var tim = HNB.timVe({ theme: 'jz', inbox: E.inbox, don: don, what: what, nights: [{ slug: E.slug, name: 'Jazz Bên Xóm', subject: 'Vé Jazz Bên Xóm', api: API, storeKey: KEY }] });

/* ───── chữ do JavaScript hiện, chạy lại mỗi lần đổi tiếng ───── */
function texts() {
  if (API.demo) $('#demoTag').textContent = t('banThu');
  $('#submitBtn').textContent = t(S.sending ? 'dangGiu' : 'giuCho');
  render(); Object.keys(errs).forEach(function (f) { if (errs[f]) setErr(f, errs[f][0], errs[f][1]); });
}
texts(); load();
document.addEventListener('hnb:lang', texts);
if (!tim.viaLink) don.resume(); // đơn đã lưu, hoặc ?order=JZ-XXXXXX từ link
HNB.track('view_event', { event_id: E.slug });
})();
