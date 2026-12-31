/* Gọi Apps Script (backend/Code.gs). Không có API_URL hoặc có ?demo=1 thì dùng backend giả
   trong trình duyệt, mô phỏng đúng logic của Code.gs để thử toàn bộ luồng trước khi deploy. */
(function (g) {
  var C = g.CD_CONFIG || {};
  var DEMO = !C.API_URL || /[?&]demo=1/.test(location.search);

  // có giới hạn thời gian chờ nếu trang đã nạp dat-ve.js (trang quét vé thì không)
  var J = g.HNB && g.HNB.fetchJson || function (u, o) { return fetch(u, o).then(function (r) { return r.json(); }); };
  function real(method, payload) {
    if (method === 'GET') {
      var q = Object.keys(payload).map(function (k) { return k + '=' + encodeURIComponent(payload[k]); }).join('&');
      return J(C.API_URL + '?' + q, { redirect: 'follow' });
    }
    // text/plain để tránh preflight CORS với Apps Script
    return J(C.API_URL, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
  }

  // ───────────── Backend giả (giống Code.gs) ─────────────
  var D = C.DEMO || {}, T = {}, TYPES = Object.keys(D.TICKETS || {});
  // giá gói = số vé phải trả × giá một vé
  TYPES.forEach(function (k) { var x = D.TICKETS[k]; T[k] = { name: x.name, seats: x.seats, pay: x.pay, tag: x.tag, perk: x.perk || '', desc: x.desc, price: x.pay * D.PRICE, door: x.pay * D.DOOR, full: x.seats * D.PRICE }; });
  var KEY = 'cd27_demo_db_v1';
  var ST = { WAIT: 'Chờ chuyển khoản', SENT: 'Khách báo đã chuyển', OK: 'Đã xác nhận', CANCEL: 'Đã huỷ', DOOR: 'Bán tại cửa' };

  function db() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d) return d; } catch (e) { }
    var d0 = { orders: {}, tickets: [] };
    seed(d0, 'Nguyễn Minh Anh', { ve: 3 }, ST.OK);
    seed(d0, 'Trần Bảo Ngọc', { nhom6: 1 }, ST.OK);
    seed(d0, 'Lê Quang Huy', { ve: 2 }, ST.SENT);
    save(d0); return d0;
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } }
  function rid() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = 'CD-'; for (var i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
  function tok() { var s = ''; for (var i = 0; i < 32; i++) s += 'abcdef0123456789'[Math.floor(Math.random() * 16)]; return s; }
  function total(items, door) { return TYPES.reduce(function (s, t) { return s + (items[t] || 0) * (door ? T[t].door : T[t].price); }, 0); }
  function issue(d, o, status, checked) {
    var n = 0;
    TYPES.forEach(function (t) {
      for (var u = 0; u < (o.items[t] || 0); u++) for (var s = 0; s < T[t].seats; s++) {
        n++;
        d.tickets.push({ id: o.id + '-' + n, order: o.id, type: t, label: T[t].seats > 1 ? T[t].name + (o.items[t] > 1 ? ' #' + (u + 1) : '') + ' · khách ' + (s + 1) + '/' + T[t].seats : T[t].name,
          perk: s === 0 && T[t].perk ? T[t].perk : '', name: o.name, status: status, token: tok(), checkinAt: checked ? Date.now() : '' });
      }
    });
  }
  function seed(d, name, items, status) {
    var id = rid(), now = Date.now();
    var o = d.orders[id] = { id: id, at: now, name: name, phone: '0912345678', email: 'demo@example.com', note: '', items: items, total: total(items), status: status, hold: now + 864e5 };
    issue(d, o, status === ST.OK ? 'Hợp lệ' : 'Chờ');
  }
  function holds(o) {
    if (o.status === ST.OK || o.status === ST.SENT || o.status === ST.DOOR) return true;
    return o.status === ST.WAIT && o.hold > Date.now();
  }
  function seatsOf(items) { return TYPES.reduce(function (n, t) { return n + (items[t] || 0) * T[t].seats; }, 0); }
  // online dùng tối đa CAP_SEATS; cửa dùng DOOR_SEATS cộng chỗ online còn thừa
  function takenBy(d, door) { var n = 0; Object.keys(d.orders).forEach(function (k) { var o = d.orders[k]; if (holds(o) && (o.status === ST.DOOR) === door) n += seatsOf(o.items); }); return n; }
  function taken(d) { return takenBy(d, false) + takenBy(d, true); }
  function onlineLeft(d) { var total = D.CAP_SEATS + (D.DOOR_SEATS || 0); return Math.max(0, Math.min(D.CAP_SEATS - takenBy(d, false), total - taken(d))); }
  function doorLeft(d) { return Math.max(0, D.CAP_SEATS + (D.DOOR_SEATS || 0) - taken(d)); }
  function stats(d, door) {
    var seatsLeft = door ? doorLeft(d) : onlineLeft(d), s = {};
    TYPES.forEach(function (t) { var x = T[t]; s[t] = { name: x.name, price: x.price, door: x.door, full: x.full, seats: x.seats, pay: x.pay, tag: x.tag, perk: x.perk, desc: x.desc, left: Math.floor(seatsLeft / x.seats) }; });
    return s;
  }
  function pool(d) { return { cap: D.CAP_SEATS, taken: takenBy(d, false), left: onlineLeft(d), doorCap: D.DOOR_SEATS || 0, doorTaken: takenBy(d, true), doorLeft: doorLeft(d) }; }
  function online() { return Date.now() < new Date(D.CLOSE_ONLINE).getTime() && !/[?&]closed=1/.test(location.search); }
  function info(d) {
    return { ok: true, tickets: stats(d), seats: pool(d), online: online(), closesAt: new Date(D.CLOSE_ONLINE).toISOString(), maxPerOrder: D.MAX_PER_ORDER,
      holdHours: D.HOLD_HOURS, bank: D.BANK, momo: { sandbox: true }, serverTime: new Date().toISOString(), demo: true };
  }
  function fmt(x) { var t = new Date(x); return ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ' ' + ('0' + t.getDate()).slice(-2) + '/' + ('0' + (t.getMonth() + 1)).slice(-2); }
  function tOut(k, withTok) { var o = { id: k.id, order: k.order, type: k.type, label: k.label, perk: k.perk || '', name: k.name, status: k.status, checkinAt: k.checkinAt ? fmt(k.checkinAt) : '' }; if (withTok) o.token = k.token; return o; }
  function plain(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); }
  function oStatus(o) { return (o.status === ST.WAIT && o.hold < Date.now()) ? ST.CANCEL : o.status; }
  function ev() { var E = C.EVENT || {}; return { name: E.name, when: E.whenText, where: E.where + ' · ' + E.address }; }
  function clean(items) { var r = {}, n = 0; TYPES.forEach(function (t) { r[t] = Math.max(0, Math.min(D.MAX_PER_ORDER[t] || 0, parseInt(items && items[t], 10) || 0)); n += r[t]; }); return n ? r : null; }

  function ofOrder(d, id) { return d.tickets.filter(function (x) { return x.order === id && x.status !== 'Huỷ'; }); }
  function doorOut(d, o) { return { orderId: o.id, at: new Date(o.at).toISOString(), name: o.name, phone: o.phone, total: o.total, items: o.items, by: o.by || '', pay: o.pay || '', tickets: ofOrder(d, o.id).map(function (k) { return tOut(k, true); }) }; }

  function mock(method, p) {
    var d = db(), r, act = p.action || 'stats';
    if (act === 'stats') r = info(d);
    else if (act === 'create') {
      var items = clean(p.items), s = stats(d);
      if (!online()) r = { ok: false, code: 'CLOSED', error: 'Cổng đặt vé online đã đóng. Hẹn bạn ở cửa nhé.' };
      else if (!items) r = { ok: false, error: 'Bạn chọn ít nhất một vé giúp chúng mình.' };
      else {
        var left = pool(d).left;
        if (seatsOf(items) > left) r = { ok: false, code: 'FULL', tickets: s, seats: pool(d), error: 'Nhà chỉ còn ' + left + ' chỗ. Bạn chỉnh lại số lượng giúp nhé.' };
        else {
          var id = rid(), now = Date.now(), hold = Math.min(now + D.HOLD_HOURS * 36e5, new Date(D.CLOSE_ONLINE).getTime() + 3 * 36e5);
          var b = p.buyer || {};
          d.orders[id] = { id: id, at: now, name: b.name, phone: b.phone, email: b.email, note: b.note || '', items: items, total: total(items), status: ST.WAIT, hold: hold };
          save(d);
          r = { ok: true, orderId: id, amount: d.orders[id].total, transferNote: id.replace('-', ''), holdUntil: new Date(hold).toISOString(), items: items, bank: D.BANK };
        }
      }
    } else if (act === 'paid') {
      var o = d.orders[p.orderId];
      if (!o) r = { ok: false, error: 'Không tìm thấy đơn' };
      else if (oStatus(o) === ST.CANCEL) r = { ok: false, code: 'EXPIRED', error: 'Đơn đã quá hạn giữ chỗ.' };
      else {
        if (o.status === ST.WAIT) { o.status = ST.SENT; save(d); }
        // chế độ thử: tự "xác nhận" sau 6 giây như thể quản lý đã kiểm tra tài khoản
        setTimeout(function () { var d2 = db(), o2 = d2.orders[p.orderId]; if (o2 && o2.status === ST.SENT) { o2.status = ST.OK; issue(d2, o2, 'Hợp lệ'); save(d2); } }, 6000);
        r = { ok: true, status: o.status };
      }
    } else if (act === 'momo') {
      // chế độ thử: "MoMo" là quay lại chính trang này như thể khách đã trả xong trong app
      var om = d.orders[p.orderId];
      if (!om) r = { ok: false, error: 'Không tìm thấy đơn' };
      else if (om.status === ST.OK) r = { ok: false, code: 'PAID', error: 'Đơn này đã xác nhận rồi.' };
      else if (oStatus(om) === ST.CANCEL) r = { ok: false, code: 'EXPIRED', error: 'Đơn đã quá hạn giữ chỗ.' };
      else { om.momoTry = true; save(d); r = { ok: true, payUrl: location.pathname + '?demo=1&order=' + encodeURIComponent(om.id) + '&momo=1&resultCode=0', momoOrderId: om.id + '-MDEMO' }; }
    } else if (act === 'status' || act === 'momoCheck') {
      var o3 = d.orders[p.orderId];
      if (o3 && act === 'momoCheck' && o3.momoTry && (o3.status === ST.WAIT || o3.status === ST.SENT)) { o3.status = ST.OK; issue(d, o3, 'Hợp lệ'); save(d); }
      r = o3 ? { ok: true, orderId: o3.id, status: oStatus(o3), holdUntil: new Date(o3.hold).toISOString(), amount: o3.total, items: o3.items, bank: D.BANK,
        tickets: o3.status === ST.OK ? d.tickets.filter(function (k) { return k.order === o3.id; }).map(function (k) { return tOut(k, true); }) : undefined } : { ok: false, error: 'Không tìm thấy đơn' };
      if (o3 && act === 'momoCheck' && o3.momoTry) r.momo = { resultCode: 0, message: 'Thành công.' };
    } else if (act === 'ticket') {
      var k = d.tickets.filter(function (x) { return x.token === p.t; })[0];
      r = k ? { ok: true, ticket: tOut(k, true), event: ev(), all: p.ca ? ((d.orders[k.order] || {}).status === ST.DOOR ? ofOrder(d, k.order) : [k]).map(function (x) { return tOut(x, true); }) : undefined } : { ok: false, error: 'Không tìm thấy vé' };
    } else if (act === 'staff') {
      var adm = String(p.pin) === D.ADMIN_PIN;
      if (String(p.pin) !== D.PIN && !adm) r = { ok: false, code: 'PIN', error: 'Sai mã PIN (bản thử: ' + D.PIN + ')' };
      else if (p.op === 'login') r = { ok: true, admin: adm };
      else if (p.op === 'scan' || p.op === 'checkin') {
        var raw = String(p.code || ''), link = /\/ve\.html\?(?:.*&)?t=([a-f0-9]{32})\b/.exec(raw), code = link ? link[1] : raw.replace(/^CD27:/, '');
        var kk = d.tickets.filter(function (x) { return p.op === 'scan' ? x.token === code : x.id === p.id; })[0];
        if (!kk) r = { ok: true, result: 'notfound' };
        else if (kk.status === 'Đã dùng') r = { ok: true, result: 'used', ticket: tOut(kk) };
        else if (kk.status === 'Huỷ') r = { ok: true, result: 'cancelled', ticket: tOut(kk) };
        else if (kk.status === 'Chờ') r = { ok: true, result: 'pending', ticket: tOut(kk) };
        else { kk.status = 'Đã dùng'; kk.checkinAt = Date.now(); save(d); r = { ok: true, result: 'ok', ticket: tOut(kk) }; }
      } else if (p.op === 'search') {
        var q = plain(p.q);
        r = { ok: true, items: q.length < 2 ? [] : d.tickets.filter(function (x) { var o4 = d.orders[x.order] || {}; return plain([x.id, x.name, o4.phone, o4.email].join(' ')).indexOf(q) >= 0; })
          .slice(0, 40).map(function (x) { var t = tOut(x); t.phone = (d.orders[x.order] || {}).phone; return t; }) };
      } else if (p.op === 'door') {
        var it = clean(p.items), o5 = d.orders[p.id];
        if (o5 && !(o5.status === ST.DOOR && JSON.stringify(o5.items) === JSON.stringify(it))) o5 = null;
        if (!it) r = { ok: false, error: 'Chọn số vé' };
        else if (!o5 && seatsOf(it) > doorLeft(d)) r = { ok: false, code: 'FULL', tickets: stats(d, true), seats: pool(d), error: 'Không còn đủ chỗ cho số vé này.' };
        else {
          if (!o5) {
            var id2 = p.id && !d.orders[p.id] ? p.id : rid();
            o5 = d.orders[id2] = { id: id2, at: Date.now(), name: p.name || 'Khách tại cửa', phone: p.phone || '', email: '', note: '', by: p.staff || '', pay: p.pay || '', items: it, total: total(it, true), status: ST.DOOR, hold: 0 };
            issue(d, o5, p.qr ? 'Hợp lệ' : 'Đã dùng', !p.qr); save(d);
          }
          r = { ok: true, orderId: o5.id, total: o5.total, order: doorOut(d, o5), seats: pool(d) };
        }
      } else if (p.op === 'doorIn') {
        var o7 = d.orders[p.orderId], vao = 0;
        if (!o7 || o7.status !== ST.DOOR) r = { ok: false, code: 'NOT_FOUND', error: 'Không tìm thấy đơn bán tại cửa này. Có thể đơn đã bị huỷ trong Sheet.' };
        else { ofOrder(d, o7.id).forEach(function (x) { if (x.status === 'Hợp lệ') { x.status = 'Đã dùng'; x.checkinAt = Date.now(); vao++; } }); save(d); r = { ok: true, entered: vao, order: doorOut(d, o7) }; }
      } else if (p.op === 'doorList') {
        r = { ok: true, orders: Object.keys(d.orders).map(function (k) { return d.orders[k]; }).filter(function (x) { return x.status === ST.DOOR; }).sort(function (a, b) { return b.at - a.at; }).map(function (x) { return doorOut(d, x); }) };
      } else if (p.op === 'stats') {
        var det = { sold: 0, inside: 0, pending: 0, door: 0, revenue: 0 };
        Object.keys(d.orders).forEach(function (k) { var o6 = d.orders[k]; if (o6.status === ST.OK || o6.status === ST.DOOR) det.revenue += o6.total; if (o6.status === ST.SENT || (o6.status === ST.WAIT && o6.hold > Date.now())) det.pending++; });
        d.tickets.forEach(function (x) { if (x.status === 'Hợp lệ' || x.status === 'Đã dùng') det.sold++; if (x.status === 'Đã dùng') det.inside++; if ((d.orders[x.order] || {}).status === ST.DOOR) det.door++; });
        det.perks = d.tickets.filter(function (x) { return x.perk && (x.status === 'Hợp lệ' || x.status === 'Đã dùng'); }).length;
        r = { ok: true, tickets: stats(d, true), seats: pool(d), detail: det, doorQr: true, bank: D.BANK, maxPerOrder: D.MAX_PER_ORDER };
      } else r = { ok: false, error: 'Không rõ thao tác' };
    } else r = { ok: false, error: 'Không rõ yêu cầu' };
    return new Promise(function (res) { setTimeout(function () { res(JSON.parse(JSON.stringify(r))); }, 300 + Math.random() * 350); });
  }

  g.CD_API = {
    demo: DEMO,
    get: function (p) { return DEMO ? mock('GET', p) : real('GET', p); },
    post: function (p) { return DEMO ? mock('POST', p) : real('POST', p); },
    resetDemo: function () { localStorage.removeItem(KEY); }
  };
})(window);
