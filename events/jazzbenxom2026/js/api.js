/* Gọi Apps Script (backend/Code.gs). Có ?demo=1 thì dùng backend giả trong trình duyệt để thử cả luồng. */
(function (g) {
  var C = g.JZ_CONFIG, DEMO = C.DEMO || /[?&]demo=1/.test(location.search);

  function real(method, p) {
    var url = C.API_URL, o = { redirect: 'follow' };
    if (method === 'GET') url += '?' + Object.keys(p).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&');
    else { o.method = 'POST'; o.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; o.body = JSON.stringify(p); } // text/plain để tránh preflight CORS với Apps Script
    return g.HNB && g.HNB.fetchJson ? g.HNB.fetchJson(url, o) : fetch(url, o).then(function (r) { return r.json(); }); // trang vé, trang đặt có giới hạn thời gian chờ
  }

  /* ───── backend giả, cùng cách trả lời với Code.gs ───── */
  var KEY = 'jz24_demo2', mem = null, PIN = '2412';
  var ST = { WAIT: 'Chờ chuyển khoản', SENT: 'Khách báo đã chuyển', OK: 'Đã xác nhận', CANCEL: 'Đã huỷ', DOOR: 'Bán tại cửa' };
  function rnd(A, n) { var s = ''; for (var i = 0; i < n; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
  function rid() { return 'JZ-' + rnd('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6); }
  function issue(d, o, used) { for (var n = 1; n <= o.qty; n++) d.tickets.push({ id: o.id + '-' + n, order: o.id, name: o.name, status: used ? 'Đã dùng' : 'Hợp lệ', wine: Math.floor(o.wine / o.qty) + (n <= o.wine % o.qty ? 1 : 0), token: rnd('abcdef0123456789', 32), checkinAt: used ? Date.now() : '' }); }
  function add(d, name, phone, qty, status, wine) { wine = wine || 0; var o = { id: rid(), name: name, phone: phone, qty: qty, wine: wine, total: qty * C.PRICE + wine * C.WINE_PRICE, status: status, hold: Date.now() + C.HOLD_HOURS * 36e5 }; d.orders.push(o); if (status === ST.OK || status === ST.DOOR) issue(d, o, status === ST.DOOR); return o; }
  function db() {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
    if (!mem) { mem = { orders: [], tickets: [] }; add(mem, 'Khách mẫu A', '0900000001', 4, ST.OK, 3); add(mem, 'Khách mẫu B', '0900000002', 2, ST.OK); add(mem, 'Khách mẫu C', '0900000003', 3, ST.SENT); }
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { } }
  function status(o) { return o.status === ST.WAIT && o.hold < Date.now() ? ST.CANCEL : o.status; }
  function seats(d) { var n = 0; d.orders.forEach(function (o) { if (status(o) !== ST.CANCEL) n += o.qty; }); return { cap: C.SEATS, taken: n, left: Math.max(0, C.SEATS - n), door: d.orders.reduce(function (m, o) { return m + (o.status === ST.DOOR ? o.qty : 0); }, 0) }; }
  function fmt(x) { return x ? new Date(x).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''; }
  function out(k) { return { id: k.id, order: k.order, name: k.name, status: k.status, wine: k.wine, token: k.token, checkinAt: fmt(k.checkinAt) }; }
  function by(list, key, v) { return list.filter(function (x) { return x[key] === v; })[0]; }
  function plain(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); }
  var bank = { name: 'Ngân hàng (thử)', bin: '', account: '0000000000', holder: '' };

  function fake(p) {
    var d = db(), s = seats(d), o, k;
    switch (p.action) {
      case 'stats': return { ok: true, price: C.PRICE, winePrice: C.WINE_PRICE, maxWine: C.MAX_WINE, seats: s, online: !/[?&]closed=1/.test(location.search), closesAt: '2026-12-24T18:00:00+07:00', maxPerOrder: C.MAX, holdHours: C.HOLD_HOURS, bank: bank };
      case 'create':
        if (p.qty > s.left) return { ok: false, code: 'FULL', seats: s, error: 'Nhà chỉ còn ' + s.left + ' chỗ. Bạn chỉnh lại số lượng giúp nhé.' };
        o = add(d, p.buyer.name, p.buyer.phone, p.qty, ST.WAIT, p.wine);
        return { ok: true, orderId: o.id, amount: o.total, transferNote: o.id.replace('-', ''), holdUntil: new Date(o.hold).toISOString(), qty: o.qty, wine: o.wine, bank: bank };
      case 'paid':
        o = by(d.orders, 'id', p.orderId); if (!o) return { ok: false, error: 'Không tìm thấy đơn' };
        o.status = ST.SENT; o.okAt = Date.now() + 4000; return { ok: true, status: o.status };
      case 'status':
        o = by(d.orders, 'id', p.orderId); if (!o) return { ok: false, error: 'Không tìm thấy đơn' };
        if (o.status === ST.SENT && o.okAt && o.okAt < Date.now()) { o.status = ST.OK; issue(d, o); } // giả vờ quán vừa xác nhận
        return { ok: true, orderId: o.id, status: status(o), holdUntil: new Date(o.hold).toISOString(), amount: o.total, qty: o.qty, wine: o.wine, bank: bank, tickets: o.status === ST.OK ? d.tickets.filter(function (x) { return x.order === o.id; }).map(out) : undefined };
      case 'ticket': k = by(d.tickets, 'token', p.t); return k ? { ok: true, ticket: out(k) } : { ok: false, error: 'Không tìm thấy vé' };
      case 'staff':
        if (p.pin !== PIN) return { ok: false, code: 'PIN', error: 'Sai mã PIN' };
        if (p.op === 'login') return { ok: true };
        if (p.op === 'scan' || p.op === 'checkin') {
          k = p.op === 'scan' ? by(d.tickets, 'token', String(p.code).replace(/^JZ24:/, '')) : by(d.tickets, 'id', p.id);
          if (!k) return { ok: true, result: 'notfound' };
          if (k.status === 'Đã dùng') return { ok: true, result: 'used', ticket: out(k) };
          k.status = 'Đã dùng'; k.checkinAt = Date.now(); return { ok: true, result: 'ok', ticket: out(k) };
        }
        if (p.op === 'search') return { ok: true, items: d.tickets.filter(function (x) { return plain(x.id + ' ' + x.name + ' ' + by(d.orders, 'id', x.order).phone).indexOf(plain(p.q)) >= 0; }).map(function (x) { var t = out(x); t.phone = by(d.orders, 'id', x.order).phone; return t; }) };
        if (p.op === 'door') { if (p.qty > s.left) return { ok: false, error: 'Chỉ còn ' + s.left + ' chỗ.' }; o = add(d, p.name || 'Khách tại cửa', p.phone, p.qty, ST.DOOR); return { ok: true, orderId: o.id, total: o.total }; }
        return { ok: true, price: C.PRICE, seats: s, detail: { valid: d.tickets.length, inside: d.tickets.filter(function (x) { return x.checkinAt; }).length, wine: d.tickets.reduce(function (n, x) { return n + x.wine; }, 0), wineIn: d.tickets.reduce(function (n, x) { return n + (x.checkinAt ? x.wine : 0); }, 0), pending: d.orders.filter(function (x) { return status(x) === ST.SENT || status(x) === ST.WAIT; }).length, revenue: d.orders.reduce(function (n, x) { return n + (x.status === ST.OK || x.status === ST.DOOR ? x.total : 0); }, 0) } };
    }
    return { ok: false, error: 'Không rõ yêu cầu' };
  }
  function call(method) {
    return function (p) {
      if (!DEMO) return C.API_URL ? real(method, p) : Promise.reject(new Error('Chưa có API_URL'));
      return new Promise(function (res) { setTimeout(function () { var r = fake(p); save(); res(r); }, 250); });
    };
  }
  g.JZ_API = { demo: DEMO, ready: DEMO || !!C.API_URL, demoPin: PIN, get: call('GET'), post: call('POST') };
})(window);
