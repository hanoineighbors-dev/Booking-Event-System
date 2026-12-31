(function () {
'use strict';
var C = window.CD_CONFIG, E = C.EVENT, API = window.CD_API, t = HNB.t, money = HNB.money, esc = HNB.esc, pad = HNB.pad, dich = window.EV_CHU.dich;
var $ = function (s, r) { return (r || document).querySelector(s); };
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var state = { info: null, qty: {}, touched: '', sending: false, begun: false };
function en() { return HNB.lang === 'en'; }

/* ───── thông tin sự kiện ───── */
$('#fMap').href = E.mapUrl;
$('#fanLink').href = E.inbox;
if (API.demo) { var dm = document.createElement('div'); dm.className = 'demo'; dm.id = 'demoTag'; document.body.appendChild(dm); }

/* ───── đồng hồ đếm ngược ───── */
var target = new Date(E.midnight).getTime(), ended = new Date(E.end).getTime();
function clock() {
  var now = Date.now(), d = Math.max(0, target - now), s = Math.floor(d / 1000);
  $('#cD').textContent = pad(Math.floor(s / 86400));
  $('#cH').textContent = pad(Math.floor(s % 86400 / 3600));
  $('#cM').textContent = pad(Math.floor(s % 3600 / 60));
  $('#cS').textContent = pad(s % 60);
  if (d === 0) { $('#clock').classList.add('zero'); burst = now < ended; }
}
function clockNote() { var now = Date.now(); $('#clockNote').textContent = t(now < target ? 'toiKhoanh' : now < ended ? 'namMoi' : 'henSau'); }
clock(); setInterval(function () { clock(); if (Date.now() >= target) clockNote(); }, 1000);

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
// hiện ngay khi mở trang, trong lúc chờ số thật từ Google Sheet
function demoInfo() {
  var D = C.DEMO, T = D.TICKETS, out = {};
  Object.keys(T).forEach(function (k) { var x = T[k]; out[k] = { name: x.name, seats: x.seats, pay: x.pay, tag: x.tag, perk: x.perk, desc: x.desc, price: x.pay * D.PRICE, door: x.pay * D.DOOR, full: x.seats * D.PRICE, left: Math.floor(D.CAP_SEATS / x.seats) }; });
  return { tickets: out, seats: { cap: D.CAP_SEATS, left: D.CAP_SEATS }, online: null, maxPerOrder: D.MAX_PER_ORDER, holdHours: D.HOLD_HOURS, bank: D.BANK, placeholder: true };
}
function types() { return Object.keys(state.info.tickets); }
function name(k) { var x = state.info.tickets[k]; return !en() ? x.name : x.seats > 1 ? t('nhom', { n: x.seats }) : t('veLe'); }
function perk(p) { return en() ? dich.perk(p) : p; }
function tag(x) { return !en() ? x.tag : x.seats > 1 ? t('tag', { n: x.seats, moi: x.seats - x.pay }) : t('tag1'); }
function desc(x) { return !en() ? x.desc : x.seats > 1 ? t('desc', { n: x.seats, tra: x.pay }) + (x.perk ? t('descPerk', { qua: perk(x.perk) }) : '') : t('desc1'); }
function seatsLeft() { return state.info.seats ? state.info.seats.left : 999; }
function sum() { return HNB.summary(state.info, state.qty); }
function maxOf(k) { return Math.min(state.info.maxPerOrder[k] || 0, (state.qty[k] || 0) + Math.floor(Math.max(0, seatsLeft() - sum().people) / state.info.tickets[k].seats)); }
// chưa có số thật thì chỉ dựa vào giờ đóng bán, không đoán còn bao nhiêu chỗ ở cửa
function evState() { var i = state.info, s = i.seats || {}; return HNB.eventState({ end: E.end, close: C.DEMO.CLOSE_ONLINE }, { online: i.online, left: seatsLeft(), cap: s.cap, door: s.doorLeft }); }
function selling() { return /^(open|low)$/.test(evState()); }

// dựng thẻ vé một lần, sau đó chỉ sửa số để nút đang bấm không mất tiêu điểm
function buildTickets() {
  var g = $('#tgrid'), offer = $('#offer');
  g.querySelectorAll('.tk').forEach(function (e) { e.remove(); });
  types().forEach(function (k, i) {
    var x = state.info.tickets[k], a = document.createElement('article');
    a.className = 'tk' + (x.seats > 1 ? ' grp' : ''); a.dataset.k = k; a.style.order = (i + 1) * 10;
    a.innerHTML = (tag(x) ? '<span class="tag">' + esc(tag(x)) + '</span>' : '') +
      '<h3 class="nm">' + esc(name(k)) + '</h3><div class="pr">' + money(x.price) + ' <small>' + (x.seats > 1 ? t('vennguoi', { n: x.seats }) : t('venguoi')) + '</small></div>' +
      (x.full > x.price ? '<div class="was"><s>' + money(x.full) + '</s> · ' + t('veMoi', { n: x.seats - x.pay }) + (x.perk ? ' + ' + esc(perk(x.perk)) : '') + '</div>' : '') +
      '<p class="ds">' + esc(desc(x)) + '</p>' + (x.door && x.door !== x.price ? '<div class="door">' + t('cua', { tien: money(x.door) }) + '</div>' : '') +
      '<div class="left" id="left-' + k + '"></div><div class="step" role="group" aria-label="' + esc(t('soLuong', { ten: name(k) })) + '" aria-describedby="left-' + k + '">' +
      '<button type="button" data-d="-1" aria-label="' + esc(t('bot') + ' ' + name(k)) + '">−</button><output aria-live="polite">0</output><button type="button" data-d="1" aria-label="' + esc(t('them') + ' ' + name(k)) + '">+</button></div>';
    g.insertBefore(a, offer);
  });
  state.sig = sig();
}
function sig() { return JSON.stringify([HNB.lang, state.info.tickets]); }
function off(b, dis) { // nút vừa bấm mà hết tác dụng thì chuyển tiêu điểm sang nút bên cạnh
  if (dis && document.activeElement === b) { b.disabled = true; var o = b.parentNode.querySelector('button:not(:disabled)'); if (o) o.focus({ preventScroll: true }); }
  b.disabled = dis;
}
function render() {
  var inf = state.info, st = evState(), sell = selling(), left = seatsLeft(), s = sum(), low = !inf.placeholder && st === 'low';
  if (state.sig !== sig()) buildTickets();
  types().forEach(function (k) {
    var x = inf.tickets[k], a = $('.tk[data-k="' + k + '"]'), q = state.qty[k] || 0, none = x.seats > left, max = maxOf(k), b = a.querySelectorAll('.step button');
    a.classList.toggle('on', q > 0); a.classList.toggle('soldout', !sell || none);
    var note = !sell || inf.placeholder ? '' : none ? t('hetCho', { n: x.seats }) : q && q >= (inf.maxPerOrder[k] || 0) ? t(x.seats > 1 ? 'toiDaNhom' : 'toiDa', { n: inf.maxPerOrder[k] }) : low || q >= max ? t('conIt', { n: left }) : '';
    var l = $('.left', a); l.textContent = note; l.classList.toggle('low', !!note);
    $('output', a).textContent = q; $('.step', a).hidden = !sell;
    b[1].disabled = false; b[0].disabled = false; off(b[1], q >= max || !sell); off(b[0], q <= 0 || !sell);
  });
  var box = $('#closedBox'), door = inf.seats && inf.seats.doorLeft, single = inf.tickets.ve || {}, gia = en() ? money : HNB.k;
  HNB.theoVe(st, { left: left, door: door, cap: inf.seats && inf.seats.cap, gia: gia(single.price), giaCua: gia(single.door) });
  box.hidden = sell; $('#buyer').hidden = !sell;
  if (!sell) box.innerHTML = st === 'door' ? '<b>' + t('cuaH', { n: door }) + '</b>' + t(left > 0 ? 'cuaDong' : 'cuaHet') + ' ' + t('cuaP', { tien: money(single.door) })
    : st === 'full' ? '<b>' + t('sachH') + '</b>' + t('sachP') : t(st === 'past' ? 'boxQua' : inf.placeholder && !state.noNet ? 'boxCho' : 'boxDong', { tien: money(single.door) });
  $('#chips').hidden = !sell;
  var c = { past: 'ctaQua', door: 'ctaDiem', full: 'ctaHet', closed: 'ctaCua' }[st] || 'ctaDat';
  $('#topCta').textContent = t(c); $('#heroCta').textContent = t(c + 'To', { tien: HNB.k(single.price), n: door });
  $('#topCta').href = $('#heroCta').href = st === 'past' ? (en() ? '/en/events/' : '/events/') : '#ve';
  if ($('#holdH')) $('#holdH').textContent = inf.holdHours || 12;
  renderSum(s); renderOffer(s); renderBar();
}
$('#tgrid').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-d]'); if (!b) return;
  var k = b.closest('.tk').dataset.k, d = +b.dataset.d, was = state.qty[k] || 0;
  state.qty[k] = Math.max(0, Math.min(d > 0 ? maxOf(k) : was - 1, was + d)); state.touched = k; state.done = '';
  setErr('form', ''); render();
  if (d > 0 && state.qty[k] > was) HNB.track('select_ticket', { event_id: E.slug, ticket_type: k, ticket_quantity: state.qty[k], order_value: sum().total, currency: 'VND' });
});

/* ───── gợi ý đi theo nhóm: nằm ngay dưới thẻ vé khách vừa chạm ───── */
function itemsText(items, forOffer) {
  var grp = types().filter(function (k) { return items && items[k] && state.info.tickets[k].seats > 1; }), one = types().filter(function (k) { return items && items[k] && state.info.tickets[k].seats === 1; });
  return grp.concat(one).map(function (k) { return (items[k] > 1 || !forOffer ? items[k] + ' × ' : one.indexOf(k) >= 0 ? items[k] + ' ' : '') + (forOffer && one.indexOf(k) >= 0 ? name(k).toLowerCase() : name(k)); }).join(t('va'));
}
function offerLine(o, s) {
  var it = itemsText(o.items, true), ten = '<b>' + esc(!en() && /^Nhóm/.test(it) ? 'vé ' + it : it) + '</b>', extra = {};
  types().forEach(function (k) { var p = state.info.tickets[k].perk, n = (o.items[k] || 0) - (state.qty[k] || 0); if (p && n > 0) extra[p] = (extra[p] || 0) + n; });
  var qua = Object.keys(extra).map(function (p) { return (extra[p] > 1 ? extra[p] + ' ' : '') + esc(perk(p)); }).join(', '), tail = (qua ? t('kemQua', { qua: qua }) : '') + '.';
  if (o.more) return t('themNguoi', { ten: ten, tien: t(o.save ? 'tienConLai' : 'tienGiu', { tien: money(o.total) }) }) + tail;
  return (o.save ? t('doiTk', { ten: ten, tien: money(o.save) }) : t('doiQua', { ten: ten, nguoi: o.people })) + tail;
}
function renderOffer(s) {
  var box = $('#offer'), h = '', of = selling() ? HNB.offers(state.info, state.qty) : [];
  if (state.done) h = '<p id="offerDone" tabindex="-1">' + esc(state.done) + '</p>';
  if (of.length) {
    h += '<p class="oh">' + t('vuiHon') + '</p>' + of.map(function (o, i) {
      var ten = itemsText(o.items, true);
      return '<div class="or1"><span>' + offerLine(o, s) + '</span><button type="button" class="btn gold sm" data-offer="' + i + '">' +
        esc(of.length === 1 && !o.more ? t('nutNhom') : o.more && of.length === 1 ? t('nutThem') : t('nutDoi', { ten: ten })) + '</button></div>';
    }).join('');
  } else if (!h && selling() && s.people && s.people < 3 && !s.gift && state.info.tickets.nhom4 && seatsLeft() >= 4) h = '<p>' + t('goiY') + '</p>';
  state.offers = of; box.hidden = !h; if (box.innerHTML !== h) box.innerHTML = h;
  var card = state.touched && $('.tk[data-k="' + state.touched + '"]');
  box.style.setProperty('--sau', card ? +card.style.order + 1 : 11); // CSS dùng số này khi thẻ xếp một cột
}
$('#offer').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-offer]'), o = b && state.offers[+b.dataset.offer]; if (!o) return;
  types().forEach(function (k) { state.qty[k] = o.items[k] || 0; });
  state.done = t('doiXong', { ten: itemsText(o.items, true), nguoi: o.people, tien: money(o.total) });
  setErr('form', ''); render(); $('#offerDone').focus({ preventScroll: true });
  HNB.track('accept_group_offer', { event_id: E.slug, ticket_type: types().filter(function (k) { return o.items[k]; }).join('+'), ticket_quantity: o.people, order_value: o.total, currency: 'VND' });
});

/* ───── tổng đơn ───── */
function renderSum(s) {
  var h = '', gifts = [];
  types().forEach(function (k) { var q = state.qty[k] || 0, x = state.info.tickets[k]; if (q) h += '<div class="ln"><span>' + q + ' × ' + esc(name(k)) + '</span><span>' + money(q * x.price) + '</span></div>'; });
  if (s.gift) gifts.push(t('veN', { n: s.gift }));
  Object.keys(s.perkNames).forEach(function (p) { gifts.push((s.perkNames[p] > 1 ? s.perkNames[p] + ' ' : '') + esc(perk(p))); });
  if (s.units) h += '<div class="ln"><span>' + t('nguoi', { n: s.people }) + '</span><span>' + t('gom') + '</span></div>' + (gifts.length ? '<div class="ln gift"><span>' + t('nhaMoi') + '</span><em>' + gifts.join(' + ') + '</em></div>' : '');
  $('#sumLines').innerHTML = h || '<p class="muted">' + t('chuaChon') + '</p>';
  $('#sumTot').textContent = money(s.total);
}
/* thanh tóm tắt ở đáy: có khi đã chọn vé mà phần tổng tiền chưa ở trong màn hình; ẩn khi đang gõ form hoặc đang xem đơn */
var seen = false, typing = false;
function renderBar() {
  var s = sum(), show = s.units > 0 && selling() && !seen && !typing && $('#sheet').hidden, bar = $('#bar');
  $('#barWho').textContent = t('thanhNguoi', { n: s.people }) + (s.gift ? t('thanhMoi', { n: s.gift }) : ''); $('#barTot').textContent = money(s.total); $('#barGo').textContent = t('tiepTuc');
  bar.hidden = !show; document.documentElement.style.setProperty('--thanh-duoi', show ? bar.offsetHeight + 'px' : '0px');
}
if (window.IntersectionObserver) new IntersectionObserver(function (l) { seen = l[l.length - 1].isIntersecting; renderBar(); }, { rootMargin: '0px 0px -40px' }).observe($('#sum')); else seen = true;
$('#buyer').addEventListener('focusin', function (e) { if (/INPUT|TEXTAREA/.test(e.target.tagName)) { typing = true; renderBar(); begin(); } });
$('#buyer').addEventListener('focusout', function () { typing = false; setTimeout(renderBar, 150); });
document.addEventListener('hnb:sheet', renderBar);
$('#barGo').addEventListener('click', function () { $('#buyer').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); $('#bName').focus({ preventScroll: true }); });
function begin() { var s = sum(); if (state.begun || !s.units) return; state.begun = true; HNB.track('begin_checkout', { event_id: E.slug, ticket_quantity: s.people, order_value: s.total, currency: 'VND' }); }

/* ───── đếm chỗ hàng xóm đã giữ ───── */
var slotShown = -1;
function renderSlots() {
  var inf = state.info, s = inf.seats; if (!s || inf.placeholder || s.taken == null) { $('#slotLeft').textContent = state.noNet ? t(selling() ? 'loiLoad' : 'loiCua') : '\u00a0'; return; }
  var cap = s.cap || 0, taken = Math.max(0, Math.min(cap, s.taken)), left = s.left, st = evState();
  $('#slotCap').textContent = cap; $('#slotBar').setAttribute('aria-valuemax', cap); $('#slotBar').setAttribute('aria-valuenow', taken);
  $('#slotBar i').style.width = (taken ? Math.max(2, cap ? taken / cap * 100 : 0) : 0) + '%';
  var last = inf.closesAt ? new Date(new Date(inf.closesAt).getTime() - 1000) : new Date('2026-12-29T16:59:59Z');
  var d = new Date(last.getTime() + 7 * 36e5), ngay = en() ? d.getUTCDate() + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.getUTCMonth()] : pad(d.getUTCDate()) + '.' + pad(d.getUTCMonth() + 1);
  $('#slotLeft').innerHTML = st === 'past' ? t('hetNam') : st === 'closed' ? t('dongRoi') : st === 'full' ? t('sachH') + '.' : st === 'door' ? t(left > 0 ? 'cuaDong' : 'cuaHet') + ' ' + t('cuaCon', { n: s.doorLeft }) : left <= 15 ? t('conNong', { n: left }) : t('con', { n: left, ngay: ngay });
  $('#slotBox').classList.toggle('hot', selling() && left <= 15);
  var el = $('#slotTaken'), from = slotShown < 0 ? 0 : slotShown; slotShown = taken;
  if (from === taken || reduce) { el.textContent = taken; return; }
  var t0 = performance.now(), dur = 1200;
  (function step(x) { var k = Math.min(1, Math.max(0, x - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (taken - from) * e); if (k < 1) requestAnimationFrame(step); })(t0);
}
var QS = new URLSearchParams(location.search), MOMO_TEST = QS.get('momotest') || '', loadedAt = 0, tries = 0, again = 0;
function load() {
  clearTimeout(again);
  var q = { action: 'stats' }; if (MOMO_TEST) q.momotest = MOMO_TEST;
  return API.get(q).then(function (r) {
    if (!r || !r.ok) throw new Error('stats');
    var had = !!state.info.momo; state.info = r; state.noNet = false; loadedAt = Date.now(); tries = 0; render(); renderSlots();
    if (!had && r.momo && don.isOpen() && don.current().stage === 'pay') don.rerender(); // nút MoMo hiện khi dữ liệu tới sau
  }).catch(function () { // mạng yếu: thử lại vài lần, thưa dần
    if (state.info.placeholder) { state.noNet = true; render(); renderSlots(); }
    if (tries++ < 4) again = setTimeout(load, 4000 * tries);
  });
}
setInterval(function () { if (!document.hidden && Date.now() - loadedAt > 12e4) load(); }, 6e4);
document.addEventListener('visibilitychange', function () { if (!document.hidden && loadedAt && Date.now() - loadedAt > 6e4) load(); });
addEventListener('online', load);

/* ───── form ───── */
var FIELDS = { name: '#bName', phone: '#bPhone', email: '#bEmail' }, errs = {};
function setErr(f, k, v) { // nhớ khoá câu lỗi để đổi tiếng thì lỗi cũng đổi theo
  errs[f] = k ? [k, v] : null; var m = k ? t(k, v) : '';
  if (f === 'form') { $('#formErr').textContent = m; return; }
  $('.ferr[data-for="' + f + '"]').textContent = m; $(FIELDS[f]).classList.toggle('bad', !!m); $(FIELDS[f]).setAttribute('aria-invalid', m ? 'true' : 'false');
}
Object.keys(FIELDS).forEach(function (f) { $(FIELDS[f]).addEventListener('input', function () { setErr(f, ''); }); });
function buyer() { return { name: $('#bName').value.trim(), phone: $('#bPhone').value.trim(), email: $('#bEmail').value.trim(), note: $('#bNote').value.trim() }; }
function validate(b) {
  var bad = [];
  if (b.name.length < 2) { setErr('name', 'loiTen'); bad.push('name'); }
  if (!HNB.phoneOk(b.phone)) { setErr('phone', 'loiSdt'); bad.push('phone'); }
  if (!HNB.emailOk(b.email)) { setErr('email', 'loiEmail'); bad.push('email'); }
  if (!sum().units) { setErr('form', 'loiVe'); if (!bad.length) { $('#tgrid').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); $('.tk .step button[data-d="1"]:not(:disabled)').focus({ preventScroll: true }); } return false; }
  if (bad.length) $(FIELDS[bad[0]]).focus();
  return !bad.length;
}
$('#buyer').addEventListener('submit', function (e) {
  e.preventDefault(); if (state.sending) return;
  setErr('form', ''); var b = buyer(); if (!validate(b)) return;
  var items = {}; types().forEach(function (k) { items[k] = state.qty[k] || 0; });
  var p = { action: 'create', buyer: b, items: items, lang: HNB.lang, src: HNB.nguon ? HNB.nguon() : '' }, s = sum(); p.key = HNB.bookingKey(E.slug, [b, items]);
  var btn = $('#submitBtn'); begin(); state.sending = true; btn.disabled = true; btn.textContent = t('dangGiu');
  API.post(p).then(function (r) {
    if (!r || !r.ok) {
      if (r && r.tickets) { state.info.tickets = r.tickets; if (r.seats) state.info.seats = r.seats; render(); renderSlots(); }
      var c = HNB.errCode(r), k = { FULL: 'loiFull', CLOSED: 'loiClosed', BUSY: 'loiBusy', EMPTY: 'loiVe' }[c] || 'loiChung';
      setErr('form', k, { n: seatsLeft() });
      if (c === 'CLOSED') load();
      return;
    }
    HNB.bookingDone(E.slug);
    HNB.track('booking_created', { event_id: E.slug, ticket_type: types().filter(function (k) { return items[k]; }).join('+'), ticket_quantity: s.people, order_value: r.amount, currency: 'VND' });
    types().forEach(function (k) { state.qty[k] = 0; }); state.done = ''; state.touched = ''; state.begun = false;
    render(); load(); don.start(r, b.email);
  }).catch(function () { setErr('form', 'loiMang'); })
    .then(function () { state.sending = false; btn.disabled = false; btn.textContent = t('giuCho'); });
});

/* ───── đơn vé: tờ thanh toán, trạng thái, vé QR (assets/js/don-ve.js) ───── */
var don = HNB.donVe({
  slug: E.slug, mau: 'CD-ABC234', storeKey: 'cd27_order', api: API, E: Object.assign({ title: 'Countdown Party 2027' }, E), demo: API.demo, qr: 'js/vendor/qrcode.js', qrPrefix: 'CD27:',
  cls: { main: 'btn gold big wide', ghost: 'btn ghost wide' },
  what: function (o) { return o.items ? itemsText(o.items) : ''; },
  when: function () { return t('khiNao'); }, where: function () { return t('oDau'); },
  ticketName: function (k) { return en() ? dich.label(k.label) : k.label; }, ticketNote: function (k) { return k.perk ? t('veQua', { qua: perk(k.perk) }) : ''; },
  bank: function () { return state.info.bank; }, pickOrder: function (r) { return r.items ? { items: r.items } : {}; },
  trackOrder: function (o) { var q = o.items || {}; return { ticket_type: types().filter(function (k) { return q[k]; }).join('+'), ticket_quantity: HNB.summary(state.info, q).people }; },
  afterStatus: function (o, r) { var m = r.momo; o.momoMsg = m && m.resultCode !== 0 && m.resultCode !== 1000 && r.status === 'Chờ chuyển khoản' ? 1 : 0; },
  onNew: function () { $('#ve').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); },
  pay: { // nút MoMo, chỉ hiện khi Sheet bật MoMo
    html: function (o) {
      var m = state.info.momo; if (!m) return '';
      return (o.momoMsg ? '<p class="momo-msg" role="status">' + t('momoChua') + '</p>' : '') + '<button type="button" class="btn momo big wide" id="momoBtn"><span class="mm" aria-hidden="true">MoMo</span>' + t('momoNut') + (m.sandbox ? ' <small>(test)</small>' : '') + '</button><p class="momo-sub">' + t('momoP') + '</p><p class="or"><span>' + t('momoHoac') + '</span></p>';
    },
    bind: function (o) { if ($('#momoBtn')) $('#momoBtn').addEventListener('click', function () { payMomo(o); }); }
  }
});
function payMomo(o) {
  var b = $('#momoBtn'); b.disabled = true; b.lastChild.textContent = ' ' + t('momoMo');
  var bad = function () { don.rerender(); don.fail(t('momoLoi')); };
  API.post({ action: 'momo', orderId: o.orderId, momotest: MOMO_TEST }).then(function (r) {
    if (r && r.ok && r.payUrl) { o.momo = true; o.momoMsg = 0; don.save(); location.href = r.payUrl; return; }
    if (r && (r.code === 'PAID' || r.code === 'EXPIRED')) return don.check();
    bad();
  }).catch(bad);
}
var tim = HNB.timVe({ theme: 'cd', inbox: E.inbox, don: don, what: function (o) { return itemsText(o.items); }, nights: [{ slug: E.slug, name: 'Countdown Party 2027', subject: 'Vé Countdown Party 2027', api: API, storeKey: 'cd27_order' }] });

/* ───── chữ do JavaScript hiện, chạy lại mỗi lần đổi tiếng ───── */
function texts() {
  $('#fWhen').textContent = t('khiNao'); $('#fMap').textContent = t('oDau'); clockNote();
  if (API.demo) $('#demoTag').textContent = t('banThu');
  $('#submitBtn').textContent = t(state.sending ? 'dangGiu' : 'giuCho'); state.done = '';
  render(); renderSlots(); Object.keys(errs).forEach(function (f) { if (errs[f]) setErr(f, errs[f][0], errs[f][1]); });
}
state.info = demoInfo(); types().forEach(function (k) { state.qty[k] = 0; }); texts(); load();
document.addEventListener('hnb:lang', texts);

/* quay lại trang: đơn đã lưu, ?order=CD-XXXXXX từ link, ?xem=… từ email tìm lại vé */
if (!tim.viaLink) {
  var momo = QS.get('order') && QS.get('momo') === '1';
  if (momo) try { var u = new URL(location.href); ['demo', 'order', 'lang'].reduce(function (keep, k) { if (u.searchParams.has(k)) keep.push([k, u.searchParams.get(k)]); return keep; }, []).forEach(function (x, i) { if (!i) u.search = ''; u.searchParams.set(x[0], x[1]); }); history.replaceState(null, '', u.href); } catch (e) { } // bỏ các tham số MoMo gắn thêm
  don.resume(momo ? { momo: true } : null);
}
HNB.track('view_event', { event_id: E.slug });
})();
